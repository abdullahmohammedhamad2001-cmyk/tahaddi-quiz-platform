import "server-only";
// The public leaderboard on the landing page: the leading section of each
// grade in each school, best first. Read with the server key because visitors
// are not signed in, so only the fields below ever leave the server.
import { Query } from "node-appwrite";
import { createAdminClient, isAppwriteConfigured } from "./appwrite/server";
import { DATABASE_ID, TABLES } from "./appwrite/ids";
import { parseParticipants, type Participant } from "./participants";
import { schoolApproved, type Grade, type School, type Section, type SectionStat } from "./types";

export type PublicChampion = {
  key: string;
  schoolName: string;
  place: string;
  gradeName: string;
  letter: string;
  color: string;
  points: number;
  wins: number;
  played: number;
  /** empty when the school chose to hide student names */
  participants: Participant[];
  namesHidden: boolean;
};

const MAX_CARDS = 6;

export async function getPublicChampions(): Promise<PublicChampion[]> {
  if (!isAppwriteConfigured()) return [];
  try {
    const { db } = await createAdminClient();
    const { rows: stats } = await db.listRows<SectionStat>({
      databaseId: DATABASE_ID,
      tableId: TABLES.sectionStats,
      queries: [Query.greaterThan("played", 0), Query.orderDesc("totalPoints"), Query.limit(200)],
    });
    if (!stats.length) return [];

    // best section of each grade (stats are already sorted by points)
    const leaders = new Map<string, SectionStat>();
    for (const st of stats) {
      const cur = leaders.get(st.gradeId);
      if (!cur || st.totalPoints > cur.totalPoints || (st.totalPoints === cur.totalPoints && st.wins > cur.wins)) leaders.set(st.gradeId, st);
    }
    const top = [...leaders.values()]
      .sort((a, b) => b.totalPoints - a.totalPoints || b.wins - a.wins)
      .slice(0, MAX_CARDS);

    const ids = (key: (s: SectionStat) => string) => [...new Set(top.map(key))];
    const [sections, grades, schools] = await Promise.all([
      db.listRows<Section>({ databaseId: DATABASE_ID, tableId: TABLES.sections, queries: [Query.equal("$id", ids((s) => s.sectionId)), Query.limit(MAX_CARDS)] }),
      db.listRows<Grade>({ databaseId: DATABASE_ID, tableId: TABLES.grades, queries: [Query.equal("$id", ids((s) => s.gradeId)), Query.limit(MAX_CARDS)] }),
      db.listRows<School>({ databaseId: DATABASE_ID, tableId: TABLES.schools, queries: [Query.equal("$id", ids((s) => s.schoolId)), Query.limit(MAX_CARDS)] }),
    ]);
    const section = new Map(sections.rows.map((r) => [r.$id, r]));
    const grade = new Map(grades.rows.map((r) => [r.$id, r]));
    const school = new Map(schools.rows.map((r) => [r.$id, r]));

    return top.flatMap((st) => {
      const sec = section.get(st.sectionId);
      const gr = grade.get(st.gradeId);
      const sc = school.get(st.schoolId);
      if (!sec || !gr || !sc || !schoolApproved(sc)) return [];
      const namesHidden = sc.showPublicNames === false;
      return [
        {
          key: sec.$id,
          schoolName: sc.name,
          place: [sc.governorate, sc.city].filter(Boolean).join(" · "),
          gradeName: gr.name,
          letter: sec.letter,
          color: sec.color,
          points: st.totalPoints,
          wins: st.wins,
          played: st.played,
          participants: namesHidden ? [] : parseParticipants(sec.participants),
          namesHidden,
        },
      ];
    });
  } catch {
    return [];
  }
}

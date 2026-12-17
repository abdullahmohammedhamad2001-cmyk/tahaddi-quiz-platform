// The "classico" of each grade: its sections ranked side by side, the leader
// crowned, with the leader's students under it.
import { ShieldPreview } from "@/components/shield-preview";
import { StudentAvatar } from "@/components/student-avatar";
import { parseParticipants } from "@/lib/participants";
import type { GradeBoard } from "@/lib/stats";

export function GradeBoards({ boards }: { boards: GradeBoard[] }) {
  if (!boards.length) return null;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {boards.map((b, bi) => {
        const people = b.leader ? parseParticipants(b.leader.section.participants) : [];
        return (
          <article key={b.grade.$id} className="champion-frame rise" style={{ animationDelay: `${bi * 120}ms` }}>
            <div className="champion-inner p-5">
              <header className="mb-4 flex items-center justify-between gap-3">
                <h3 className="font-display text-2xl gold-text">{b.grade.name}</h3>
                <span className="rounded-full bg-gold/15 px-3 py-0.5 text-xs text-gold">{b.rows.length} شعب</span>
              </header>
              <ol className="grid gap-2">
                {b.rows.map((r, i) => {
                  const lead = b.leader?.section.$id === r.section.$id;
                  return (
                    <li
                      key={r.section.$id}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 ${lead ? "bg-gold/15 ring-1 ring-gold/60" : "bg-white/[.04]"}`}
                    >
                      <span className="w-6 text-center font-display text-xl text-white/60">{lead ? <span className="crown-bounce inline-block">👑</span> : i + 1}</span>
                      <span className="w-9 shrink-0">
                        <ShieldPreview color={r.section.color} letter={r.section.letter} gradeName={b.grade.name} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block truncate">شعبة {r.section.letter}</b>
                        <span className="text-xs text-white/55">
                          {r.played ? `${r.wins} فوز · ${r.losses} خسارة · ${r.draws} تعادل` : "لم تلعب بعد"}
                        </span>
                      </span>
                      <span className="font-display text-2xl tabular-nums text-gold">{r.points}</span>
                    </li>
                  );
                })}
              </ol>
              {b.leader ? (
                people.length > 0 && (
                  <div className="mt-4 border-t border-white/10 pt-3">
                    <p className="mb-2 text-xs text-white/55">أبطال شعبة {b.leader.section.letter}</p>
                    <ul className="flex flex-wrap gap-2">
                      {people.map((p, i) => (
                        <li key={i} className="flex items-center gap-1.5 rounded-full bg-white/5 py-0.5 pe-3 ps-0.5 text-xs">
                          <StudentAvatar gender={p.gender} className="h-7 w-7" />
                          {p.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              ) : (
                <p className="mt-3 text-center text-xs text-white/50">الصدارة تتحدد بعد أول مسابقة في هذا الصف.</p>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

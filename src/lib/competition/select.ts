// Picks a competition's questions. Pure, so the server action, the wizard's
// live counts and the demo all use the same rules.
import type { CompetitionSettings, Difficulty, Grade, Question } from "../types";

export type QuestionMeta = Pick<Question, "$id" | "type" | "subjectId" | "chapter" | "category" | "level" | "stream" | "difficulty">;

/** The question columns the selection needs (for Query.select). */
export const META_FIELDS = ["$id", "type", "subjectId", "chapter", "category", "level", "stream", "difficulty"] as const;

const sameStream = (q: QuestionMeta, grade: Pick<Grade, "stream">) =>
  !q.stream || q.stream === "general" || grade.stream === "general" || q.stream === grade.stream;

/**
 * Does this question fit the competition?
 * - curriculum / exam: same level and stream as the grade, then the chosen subjects (and chapters).
 * - general: the chosen categories; a question tied to another level is skipped.
 * - competitive: any, unless tied to another level.
 * A type that was not chosen is never included, so curriculum questions only
 * come in when the teacher picks "curriculum".
 */
export function matchesSettings(q: QuestionMeta, grade: Pick<Grade, "level" | "stream">, s: Pick<CompetitionSettings, "questionTypes" | "subjectIds" | "chapters" | "categories">) {
  if (!s.questionTypes.includes(q.type)) return false;
  const levelOk = q.level === null || q.level === grade.level;
  switch (q.type) {
    case "curriculum":
      return (
        q.level === grade.level &&
        sameStream(q, grade) &&
        (s.subjectIds.length === 0 || (!!q.subjectId && s.subjectIds.includes(q.subjectId))) &&
        (s.chapters.length === 0 || (!!q.chapter && s.chapters.includes(q.chapter)))
      );
    case "exam":
      return q.level === grade.level && sameStream(q, grade) && (s.subjectIds.length === 0 || (!!q.subjectId && s.subjectIds.includes(q.subjectId)));
    case "general":
      return levelOk && (s.categories.length === 0 || (!!q.category && s.categories.includes(q.category)));
    case "competitive":
      return levelOk;
  }
}

export type SelectedQuestion = { questionId: string; round: number; order: number };

const RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 };
const rank = (q: QuestionMeta) => RANK[q.difficulty ?? "medium"];

function shuffle<T>(list: T[], random: () => number) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Picks `count` questions plus one reserve for a tie (round = rounds + 1).
 * No repeats; questions neither section has seen come first; each round gets
 * a similar mix of easy, medium and hard, ordered easy to hard.
 */
export function selectQuestions(
  pool: QuestionMeta[],
  grade: Pick<Grade, "level" | "stream">,
  s: CompetitionSettings,
  seen: Set<string> = new Set(),
  random: () => number = Math.random,
): { ok: true; picks: SelectedQuestion[]; available: number } | { ok: false; available: number } {
  const unique = new Map<string, QuestionMeta>();
  for (const q of pool) if (matchesSettings(q, grade, s)) unique.set(q.$id, q);
  const matching = [...unique.values()];
  if (matching.length < s.count) return { ok: false, available: matching.length };

  const shuffled = shuffle(matching, random);
  const ordered = [...shuffled.filter((q) => !seen.has(q.$id)), ...shuffled.filter((q) => seen.has(q.$id))];
  const chosen = ordered.slice(0, s.count);
  const reserve = ordered[s.count] ?? null;

  // deal easy -> hard across the rounds, so each round gets the same spread
  const byDifficulty = [...chosen].sort((a, b) => rank(a) - rank(b));
  const rounds: QuestionMeta[][] = Array.from({ length: s.rounds }, () => []);
  byDifficulty.forEach((q, i) => rounds[i % s.rounds].push(q));

  const picks: SelectedQuestion[] = [];
  rounds.forEach((list, r) => list.forEach((q) => picks.push({ questionId: q.$id, round: r + 1, order: picks.length })));
  if (reserve) picks.push({ questionId: reserve.$id, round: s.rounds + 1, order: picks.length });
  return { ok: true, picks, available: matching.length };
}

/** How many questions fit, for the wizard's live count. */
export const countMatching = (pool: QuestionMeta[], grade: Pick<Grade, "level" | "stream">, s: Parameters<typeof matchesSettings>[2]) =>
  pool.filter((q) => matchesSettings(q, grade, s)).length;

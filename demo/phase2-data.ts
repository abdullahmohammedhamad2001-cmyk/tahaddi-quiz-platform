// Phase 2 demo tables: the shared subjects and the 100 sample questions,
// built from the same lists the seed script uses.
import type { Question, Subject } from "@/lib/types";
import { SAMPLE_QUESTIONS, samplePoints, sampleTime } from "../scripts/data/sample-questions";
import { SUBJECTS } from "../scripts/data/subjects";
import { addSeed, getState, row, type DemoState } from "./store";

/** The subjects and questions, built fresh (phase 3 needs them for its own seed). */
export function buildPhase2() {
  const subjects: Subject[] = SUBJECTS.flatMap((sub, i) =>
    sub.levels.map((level) => row({ name: sub.name, level, stream: sub.stream }, `sub-${i}-${level}`)),
  );
  const base = Date.now();
  const questions: Question[] = SAMPLE_QUESTIONS.map((q, i) => {
    const subject = q.subject && subjects.find((s) => s.name === q.subject!.name && s.level === q.subject!.level && s.stream === q.subject!.stream);
    const r = row(
      {
        type: q.type,
        subjectId: subject ? subject.$id : null,
        chapter: q.chapter ?? null,
        category: q.category ?? null,
        level: subject ? subject.level : null,
        stream: subject ? subject.stream : null,
        text: q.text,
        options: [...q.options],
        correctIndex: q.answer,
        difficulty: q.difficulty,
        timeLimit: sampleTime(q),
        points: samplePoints(q),
        mediaFileId: null,
        schoolId: null,
      },
      `q${i + 1}`,
    ) as Question;
    // newest first, in list order
    const t = new Date(base - i * 60_000).toISOString();
    return { ...r, $createdAt: t, $updatedAt: t };
  });
  return { subjects, questions };
}
addSeed(buildPhase2);

export const demoSubjects = (s: DemoState = getState()) => (s.subjects as Subject[] | undefined) ?? [];
export const demoQuestions = (s: DemoState = getState()) => (s.questions as Question[] | undefined) ?? [];

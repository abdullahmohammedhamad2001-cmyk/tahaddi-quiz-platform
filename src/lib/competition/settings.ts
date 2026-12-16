// The competition wizard's input, checked the same way in the browser and on the server.
import { z } from "zod";
import { CATEGORIES, COMPETITION_LIMITS, QUESTION_TYPES } from "../constants";
import type { CompetitionSettings } from "../types";

const id = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,35}$/, { error: "اختيار غير صحيح" });
const intIn = (min: number, max: number, msg: string) => z.coerce.number({ error: msg }).int({ error: msg }).min(min, { error: msg }).max(max, { error: msg });
const auto = (min: number, max: number, msg: string) =>
  z.union([z.literal("auto").transform(() => null), z.null(), intIn(min, max, msg)]);

export const competitionInputSchema = z
  .object({
    name: z.string().trim().min(3, { error: "اسم المسابقة 3 أحرف على الأقل" }).max(128, { error: "اسم المسابقة طويل جداً" }),
    gradeId: id,
    teamASectionId: id,
    teamBSectionId: id,
    questionTypes: z.array(z.enum(QUESTION_TYPES)).min(1, { error: "اختر نوعاً واحداً من الأسئلة على الأقل" }).max(4),
    subjectIds: z.array(id).max(50).default([]),
    chapters: z.array(z.string().trim().min(1).max(64)).max(30).default([]),
    categories: z.array(z.enum(CATEGORIES)).max(7).default([]),
    count: intIn(COMPETITION_LIMITS.minCount, COMPETITION_LIMITS.maxCount, `عدد الأسئلة من ${COMPETITION_LIMITS.minCount} إلى ${COMPETITION_LIMITS.maxCount}`),
    rounds: intIn(1, COMPETITION_LIMITS.maxRounds, `عدد الجولات من 1 إلى ${COMPETITION_LIMITS.maxRounds}`),
    timer: auto(5, 300, "الوقت من 5 إلى 300 ثانية"),
    points: auto(1, 1000, "النقاط من 1 إلى 1000"),
    fiftyFifty: intIn(0, COMPETITION_LIMITS.maxLifelines, `المساعدات من 0 إلى ${COMPETITION_LIMITS.maxLifelines}`),
    extraTime: intIn(0, COMPETITION_LIMITS.maxLifelines, `المساعدات من 0 إلى ${COMPETITION_LIMITS.maxLifelines}`),
    challenge: z.boolean().default(true),
    allowSteal: z.boolean().default(true),
  })
  .refine((v) => v.teamASectionId !== v.teamBSectionId, { error: "اختر شعبتين مختلفتين", path: ["teamBSectionId"] })
  .refine((v) => v.count >= v.rounds, { error: "عدد الأسئلة أقل من عدد الجولات", path: ["count"] });

export type CompetitionInput = z.input<typeof competitionInputSchema>;
export type CompetitionValues = z.output<typeof competitionInputSchema>;

export function toSettings(v: CompetitionValues): CompetitionSettings {
  const usesSubjects = v.questionTypes.includes("curriculum") || v.questionTypes.includes("exam");
  return {
    questionTypes: v.questionTypes,
    subjectIds: usesSubjects ? v.subjectIds : [],
    chapters: v.questionTypes.includes("curriculum") ? v.chapters : [],
    categories: v.questionTypes.includes("general") ? v.categories : [],
    count: v.count,
    rounds: v.rounds,
    timer: v.timer,
    points: v.points,
    lifelines: { fiftyFifty: v.fiftyFifty, extraTime: v.extraTime },
    challenge: v.challenge,
    allowSteal: v.allowSteal,
  };
}

export function parseSettings(json: string | null): CompetitionSettings | null {
  try {
    const s = JSON.parse(json || "null") as CompetitionSettings | null;
    return s && Array.isArray(s.questionTypes) ? s : null;
  } catch {
    return null;
  }
}

export const DEFAULT_INPUT: Omit<CompetitionInput, "name" | "gradeId" | "teamASectionId" | "teamBSectionId"> = {
  questionTypes: ["general", "competitive"],
  subjectIds: [],
  chapters: [],
  categories: [],
  count: 12,
  rounds: 3,
  timer: "auto",
  points: "auto",
  fiftyFifty: 1,
  extraTime: 1,
  challenge: true,
  allowSteal: true,
};

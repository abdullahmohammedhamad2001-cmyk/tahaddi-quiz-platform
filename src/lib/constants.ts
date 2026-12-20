import type { Stream } from "./types";

export const GOVERNORATES = [
  "بغداد", "البصرة", "نينوى", "أربيل", "النجف", "كربلاء", "الأنبار", "ديالى", "صلاح الدين",
  "كركوك", "بابل", "واسط", "ذي قار", "ميسان", "المثنى", "القادسية", "دهوك", "السليمانية", "حلبجة",
] as const;

export const LEVELS: { value: number; label: string }[] = [
  { value: 1, label: "الأول" },
  { value: 2, label: "الثاني" },
  { value: 3, label: "الثالث" },
  { value: 4, label: "الرابع" },
  { value: 5, label: "الخامس" },
  { value: 6, label: "السادس" },
];

export const STREAM_LABELS: Record<Stream, string> = {
  scientific: "العلمي",
  literary: "الأدبي",
  general: "المتوسط",
};

/** e.g. (5, scientific) -> "الخامس العلمي", (2, general) -> "الثاني المتوسط" */
export function gradeName(level: number, stream: Stream) {
  const l = LEVELS.find((x) => x.value === level)?.label ?? String(level);
  return `${l} ${STREAM_LABELS[stream]}`;
}

export const SECTION_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و", "ز", "ح", "ط", "ي"] as const;

export const SECTION_COLORS = [
  "#1E88E5", "#E53935", "#43A047", "#8E24AA", "#FB8C00", "#00ACC1", "#D81B60", "#3949AB", "#6D4C41", "#546E7A",
];

export const MAX_LOGO_BYTES = 5 * 1024 * 1024;
export const LOGO_TYPES = ["image/png", "image/jpeg", "image/webp"];

// ---- Question bank
export const QUESTION_TYPES = ["curriculum", "general", "exam", "competitive"] as const;
export const CATEGORIES = ["poets", "history", "science", "geography", "culture", "religion", "sports"] as const;
export const DIFFICULTIES = ["easy", "medium", "hard"] as const;
export const STREAMS = ["scientific", "literary", "general"] as const;

export const QUESTION_TYPE_LABELS: Record<(typeof QUESTION_TYPES)[number], string> = {
  curriculum: "منهجي",
  general: "عام",
  exam: "وزاري",
  competitive: "تنافسي",
};

export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  poets: "شعراء",
  history: "تاريخ",
  science: "علوم",
  geography: "جغرافيا",
  culture: "ثقافة عامة",
  religion: "دين",
  sports: "رياضة",
};

export const DIFFICULTY_LABELS: Record<(typeof DIFFICULTIES)[number], string> = {
  easy: "سهل",
  medium: "متوسط",
  hard: "صعب",
};

/** Answer letters shown on the options, in order. */
export const OPTION_LETTERS = ["أ", "ب", "ج", "د"] as const;

export const DEFAULT_TIME_LIMIT = 30;
export const DEFAULT_POINTS = 10;
export const MAX_IMPORT_ROWS = 1000;
export const QUESTIONS_PER_PAGE = 20;

// ---- Competitions
export const COMPETITION_STATUS_LABELS = { draft: "مسودة", live: "جارية", paused: "متوقفة مؤقتاً", finished: "انتهت" } as const;
export const LIFELINE_LABELS = { fiftyFifty: "حذف إجابتين", extraTime: "وقت إضافي" } as const;
export const EXTRA_TIME_SECONDS = 15;
/** Each team's time to answer once the host picks it, when the competition sets none. */
export const TURN_SECONDS = 60;
/** What one press of "extra time" (E) on the host screen adds. */
export const HOST_EXTRA_SECONDS = 15;
export const CHALLENGE_MULTIPLIER = 2;
export const COMPETITION_LIMITS = { minCount: 4, maxCount: 60, maxRounds: 6, maxLifelines: 3 } as const;

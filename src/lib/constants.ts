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

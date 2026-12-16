// The shared list of subjects (one row per subject, level and stream).
import type { Stream } from "../../src/lib/types";

export const SUBJECTS: { name: string; levels: number[]; stream: Stream }[] = [
  // المتوسطة
  { name: "الرياضيات", levels: [1, 2, 3], stream: "general" },
  { name: "العلوم", levels: [1, 2, 3], stream: "general" },
  { name: "اللغة العربية", levels: [1, 2, 3], stream: "general" },
  { name: "اللغة الإنكليزية", levels: [1, 2, 3], stream: "general" },
  { name: "التربية الإسلامية", levels: [1, 2, 3], stream: "general" },
  { name: "الاجتماعيات", levels: [1, 2, 3], stream: "general" },
  // الإعدادية: العلمي
  { name: "الرياضيات", levels: [4, 5, 6], stream: "scientific" },
  { name: "الفيزياء", levels: [4, 5, 6], stream: "scientific" },
  { name: "الكيمياء", levels: [4, 5, 6], stream: "scientific" },
  { name: "الأحياء", levels: [4, 5, 6], stream: "scientific" },
  { name: "اللغة العربية", levels: [4, 5, 6], stream: "scientific" },
  { name: "اللغة الإنكليزية", levels: [4, 5, 6], stream: "scientific" },
  { name: "التربية الإسلامية", levels: [4, 5, 6], stream: "scientific" },
  // الإعدادية: الأدبي
  { name: "اللغة العربية", levels: [4, 5, 6], stream: "literary" },
  { name: "التاريخ", levels: [4, 5, 6], stream: "literary" },
  { name: "الجغرافية", levels: [4, 5, 6], stream: "literary" },
  { name: "الاقتصاد", levels: [5, 6], stream: "literary" },
  { name: "الرياضيات", levels: [4, 5, 6], stream: "literary" },
  { name: "اللغة الإنكليزية", levels: [4, 5, 6], stream: "literary" },
  { name: "التربية الإسلامية", levels: [4, 5, 6], stream: "literary" },
];

import type { Models } from "node-appwrite";

export type Stream = "scientific" | "literary" | "general";

export type School = Models.Row & {
  name: string;
  logoFileId: string | null;
  governorate: string;
  city: string;
  principal: string | null;
  phone: string | null;
  colorPrimary: string | null;
  colorSecondary: string | null;
  teamId: string;
  createdBy: string | null;
};

export type Grade = Models.Row & {
  schoolId: string;
  name: string;
  stream: Stream;
  level: number;
};

export type Section = Models.Row & {
  schoolId: string;
  gradeId: string;
  letter: string;
  displayName: string;
  color: string;
  logoFileId: string | null;
  logoSource: "generated" | "manual" | null;
};

export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
};

export type Member = {
  membershipId: string;
  userId: string;
  name: string;
  email: string;
  roles: string[];
  confirmed: boolean;
};

export type QuestionType = "curriculum" | "general" | "exam" | "competitive";
export type Category = "poets" | "history" | "science" | "geography" | "culture" | "religion" | "sports";
export type Difficulty = "easy" | "medium" | "hard";

export type Subject = Models.Row & {
  name: string;
  level: number;
  stream: Stream;
};

export type Question = Models.Row & {
  type: QuestionType;
  subjectId: string | null;
  chapter: string | null;
  category: Category | null;
  level: number | null;
  stream: Stream | null;
  text: string;
  options: string[];
  correctIndex: number;
  difficulty: Difficulty | null;
  timeLimit: number | null;
  points: number | null;
  mediaFileId: string | null;
  /** null = shared bank for every school */
  schoolId: string | null;
};

export type ImportReport = {
  ok?: boolean;
  error?: string;
  imported: number;
  /** spreadsheet row numbers skipped because the same question already exists */
  duplicates: number[];
  errors: { row: number; messages: string[] }[];
};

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
  /** null or missing counts as true */
  showPublicNames?: boolean | null;
  /** platform review; null or missing counts as approved (schools from before the review) */
  status?: SchoolStatus | null;
  reviewedAt?: string | null;
};

export type SchoolStatus = "pending" | "approved" | "rejected";

/** Schools from before the review have no status: they count as approved. */
export function schoolApproved(s: Pick<School, "status">) {
  return !s.status || s.status === "approved";
}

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
  /** JSON list, read it with parseParticipants() */
  participants?: string | null;
};

export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** What was typed, so a form can show it again after an error. */
  values?: Record<string, string>;
};

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  /** Signed up with a real email that has not been confirmed with the emailed code yet. */
  needsEmailCode: boolean;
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

export type CompetitionStatus = "draft" | "live" | "paused" | "finished";
export type CompetitionPhase = "intro" | "round_title" | "question" | "reveal" | "leaderboard" | "winner";
export type Team = "A" | "B";
export type LifelineKind = "fiftyFifty" | "extraTime";

/** What the teacher chose when creating the competition (stored as JSON). */
export type CompetitionSettings = {
  questionTypes: QuestionType[];
  subjectIds: string[];
  chapters: string[];
  categories: Category[];
  count: number;
  rounds: number;
  /** seconds for every question; null = each question's own time */
  timer: number | null;
  /** points for every question; null = each question's own points */
  points: number | null;
  /** uses per team */
  lifelines: Record<LifelineKind, number>;
  /** last question of the last round counts double */
  challenge: boolean;
  /** after a wrong answer the other team may answer */
  allowSteal: boolean;
};

export type Competition = Models.Row & {
  schoolId: string;
  name: string;
  gradeId: string;
  teamASectionId: string;
  teamBSectionId: string;
  settings: string | null;
  status: CompetitionStatus;
  phase: CompetitionPhase;
  currentRound: number;
  currentQuestionIndex: number;
  hostUserId: string | null;
  scoreA: number;
  scoreB: number;
  liveState: string | null;
  winnerSectionId: string | null;
  startedAt: string | null;
  finishedAt: string | null;
};

export type CompetitionQuestion = Models.Row & {
  competitionId: string;
  questionId: string;
  order: number;
  /** rounds + 1 marks the reserve (tie-breaker) question */
  round: number;
};

export type CompetitionEvent = Models.Row & {
  competitionId: string;
  schoolId: string;
  questionId: string | null;
  sectionId: string | null;
  isCorrect: boolean;
  points: number;
  responseTimeMs: number | null;
  lifelineUsed: string | null;
};

export type SectionStat = Models.Row & {
  sectionId: string;
  schoolId: string;
  gradeId: string;
  totalPoints: number;
  wins: number;
  losses: number;
  played: number;
};

export type DemoRequest = Models.Row & {
  name: string;
  schoolName: string;
  phone: string;
  email: string | null;
  governorate: string | null;
  message: string | null;
  status: string;
  replyText?: string | null;
  repliedAt?: string | null;
};

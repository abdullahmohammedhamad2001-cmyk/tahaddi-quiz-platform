// Full data model for "تحدي" — tables (Appwrite TablesDB = collections), columns,
// indexes, buckets and functions. The setup script reads this file.
import { BUCKETS, FUNCTIONS, TABLES } from "../src/lib/appwrite/ids";
import { CATEGORIES, DIFFICULTIES, QUESTION_TYPES, STREAMS } from "../src/lib/constants";

export type ColumnDef =
  | { key: string; type: "varchar"; size: number; required?: boolean; default?: string; array?: boolean }
  | { key: string; type: "text"; required?: boolean; default?: string }
  | { key: string; type: "integer"; required?: boolean; min?: number; max?: number; default?: number }
  | { key: string; type: "float"; required?: boolean; min?: number; max?: number; default?: number }
  | { key: string; type: "boolean"; required?: boolean; default?: boolean }
  | { key: string; type: "enum"; elements: string[]; required?: boolean; default?: string }
  | { key: string; type: "datetime"; required?: boolean };

export type IndexDef = {
  key: string;
  type: "key" | "unique" | "fulltext";
  columns: string[];
  orders?: ("asc" | "desc")[];
};

export type TableDef = {
  id: string;
  name: string;
  /** Table-level permissions. Empty = only row permissions (and server API keys) apply. */
  permissions: string[];
  columns: ColumnDef[];
  indexes: IndexDef[];
};

const ID = 36; // Appwrite ids are up to 36 chars

export const COMPETITION_STATUS = ["draft", "live", "paused", "finished"] as const;
export const COMPETITION_PHASE = ["intro", "round_title", "question", "reveal", "leaderboard", "winner"] as const;

export const tables: TableDef[] = [
  {
    id: TABLES.schools,
    name: "المدارس",
    permissions: [],
    columns: [
      { key: "name", type: "varchar", size: 128, required: true },
      { key: "logoFileId", type: "varchar", size: ID },
      { key: "governorate", type: "varchar", size: 64, required: true },
      { key: "city", type: "varchar", size: 64, required: true },
      { key: "principal", type: "varchar", size: 128 },
      { key: "phone", type: "varchar", size: 32 },
      { key: "colorPrimary", type: "varchar", size: 7, default: "#0B1026" },
      { key: "colorSecondary", type: "varchar", size: 7, default: "#F5B700" },
      { key: "teamId", type: "varchar", size: ID, required: true },
      { key: "createdBy", type: "varchar", size: ID },
      // show the names of winning students on the public landing page
      { key: "showPublicNames", type: "boolean", default: true },
      // platform review: new schools wait as "pending" until the superadmin approves them
      { key: "status", type: "varchar", size: 16, default: "approved" },
      { key: "reviewedAt", type: "varchar", size: 32 },
    ],
    indexes: [
      { key: "uniq_team", type: "unique", columns: ["teamId"] },
      { key: "idx_governorate", type: "key", columns: ["governorate"] },
      { key: "idx_name", type: "key", columns: ["name"] },
    ],
  },
  {
    id: TABLES.grades,
    name: "الصفوف",
    permissions: [],
    columns: [
      { key: "schoolId", type: "varchar", size: ID, required: true },
      { key: "name", type: "varchar", size: 64, required: true },
      { key: "stream", type: "enum", elements: [...STREAMS], required: true },
      { key: "level", type: "integer", required: true, min: 1, max: 6 },
    ],
    indexes: [
      { key: "idx_school", type: "key", columns: ["schoolId"] },
      { key: "uniq_school_name", type: "unique", columns: ["schoolId", "name"] },
    ],
  },
  {
    id: TABLES.sections,
    name: "الشعب",
    permissions: [],
    columns: [
      { key: "schoolId", type: "varchar", size: ID, required: true },
      { key: "gradeId", type: "varchar", size: ID, required: true },
      { key: "letter", type: "varchar", size: 4, required: true },
      { key: "displayName", type: "varchar", size: 96, required: true },
      { key: "color", type: "varchar", size: 7, required: true },
      { key: "logoFileId", type: "varchar", size: ID },
      { key: "logoSource", type: "enum", elements: ["generated", "manual"] },
      // JSON list of the students who play for this section: [{ name, gender: "boy" | "girl" }]
      { key: "participants", type: "text" },
    ],
    indexes: [
      { key: "idx_school", type: "key", columns: ["schoolId"] },
      { key: "idx_grade", type: "key", columns: ["gradeId"] },
      { key: "uniq_grade_letter", type: "unique", columns: ["gradeId", "letter"] },
    ],
  },
  {
    id: TABLES.subjects,
    name: "المواد",
    // Shared list of subjects: any signed-in user can read.
    permissions: ['read("users")'],
    columns: [
      { key: "name", type: "varchar", size: 96, required: true },
      { key: "level", type: "integer", required: true, min: 1, max: 6 },
      { key: "stream", type: "enum", elements: [...STREAMS], required: true },
    ],
    indexes: [{ key: "idx_level_stream", type: "key", columns: ["level", "stream"] }],
  },
  {
    id: TABLES.questions,
    name: "الأسئلة",
    permissions: [],
    columns: [
      { key: "type", type: "enum", elements: [...QUESTION_TYPES], required: true },
      { key: "subjectId", type: "varchar", size: ID },
      { key: "chapter", type: "varchar", size: 128 },
      { key: "category", type: "enum", elements: [...CATEGORIES] },
      { key: "level", type: "integer", min: 1, max: 6 },
      { key: "stream", type: "enum", elements: [...STREAMS] },
      { key: "text", type: "text", required: true },
      { key: "options", type: "varchar", size: 512, array: true, required: true },
      { key: "correctIndex", type: "integer", required: true, min: 0, max: 3 },
      { key: "difficulty", type: "enum", elements: [...DIFFICULTIES], default: "medium" },
      { key: "timeLimit", type: "integer", min: 5, max: 300, default: 30 },
      { key: "points", type: "integer", min: 0, max: 1000, default: 10 },
      { key: "mediaFileId", type: "varchar", size: ID },
      // empty / null = shared global bank
      { key: "schoolId", type: "varchar", size: ID },
    ],
    indexes: [
      { key: "idx_type", type: "key", columns: ["type"] },
      { key: "idx_level_stream", type: "key", columns: ["level", "stream"] },
      { key: "idx_subject_chapter", type: "key", columns: ["subjectId", "chapter"] },
      { key: "idx_category", type: "key", columns: ["category"] },
      { key: "idx_school", type: "key", columns: ["schoolId"] },
      { key: "idx_difficulty", type: "key", columns: ["difficulty"] },
    ],
  },
  {
    id: TABLES.competitions,
    name: "المسابقات",
    permissions: [],
    columns: [
      { key: "schoolId", type: "varchar", size: ID, required: true },
      { key: "name", type: "varchar", size: 128, required: true },
      { key: "gradeId", type: "varchar", size: ID, required: true },
      { key: "teamASectionId", type: "varchar", size: ID, required: true },
      { key: "teamBSectionId", type: "varchar", size: ID, required: true },
      { key: "settings", type: "text" },
      { key: "status", type: "enum", elements: [...COMPETITION_STATUS], default: "draft" },
      { key: "phase", type: "enum", elements: [...COMPETITION_PHASE], default: "intro" },
      { key: "currentRound", type: "integer", min: 0, max: 100, default: 0 },
      { key: "currentQuestionIndex", type: "integer", min: 0, max: 10000, default: 0 },
      { key: "hostUserId", type: "varchar", size: ID },
      // live state so a reloaded display resumes exactly where it was
      { key: "scoreA", type: "integer", default: 0 },
      { key: "scoreB", type: "integer", default: 0 },
      { key: "liveState", type: "text" },
      { key: "winnerSectionId", type: "varchar", size: ID },
      { key: "startedAt", type: "datetime" },
      { key: "finishedAt", type: "datetime" },
    ],
    indexes: [
      { key: "idx_school_status", type: "key", columns: ["schoolId", "status"] },
      { key: "idx_grade", type: "key", columns: ["gradeId"] },
      { key: "idx_status", type: "key", columns: ["status"] },
    ],
  },
  {
    id: TABLES.competitionQuestions,
    name: "أسئلة المسابقة",
    permissions: [],
    columns: [
      { key: "competitionId", type: "varchar", size: ID, required: true },
      { key: "questionId", type: "varchar", size: ID, required: true },
      { key: "order", type: "integer", required: true, min: 0, max: 10000 },
      { key: "round", type: "integer", required: true, min: 1, max: 100 },
    ],
    indexes: [
      { key: "idx_competition_order", type: "key", columns: ["competitionId", "order"] },
      { key: "uniq_comp_question", type: "unique", columns: ["competitionId", "questionId"] },
    ],
  },
  {
    id: TABLES.competitionEvents,
    name: "أحداث المسابقة",
    permissions: [],
    columns: [
      { key: "competitionId", type: "varchar", size: ID, required: true },
      { key: "schoolId", type: "varchar", size: ID, required: true },
      { key: "questionId", type: "varchar", size: ID },
      { key: "sectionId", type: "varchar", size: ID },
      { key: "isCorrect", type: "boolean", default: false },
      { key: "points", type: "integer", default: 0 },
      { key: "responseTimeMs", type: "integer", min: 0 },
      { key: "lifelineUsed", type: "varchar", size: 32 },
    ],
    indexes: [
      { key: "idx_competition", type: "key", columns: ["competitionId"] },
      { key: "idx_section", type: "key", columns: ["sectionId"] },
      { key: "idx_section_question", type: "key", columns: ["sectionId", "questionId"] },
    ],
  },
  {
    id: TABLES.sectionStats,
    name: "إحصائيات الشعب",
    permissions: [],
    columns: [
      { key: "sectionId", type: "varchar", size: ID, required: true },
      { key: "schoolId", type: "varchar", size: ID, required: true },
      { key: "gradeId", type: "varchar", size: ID, required: true },
      { key: "totalPoints", type: "integer", default: 0 },
      { key: "wins", type: "integer", min: 0, default: 0 },
      { key: "losses", type: "integer", min: 0, default: 0 },
      { key: "played", type: "integer", min: 0, default: 0 },
    ],
    indexes: [
      { key: "uniq_section", type: "unique", columns: ["sectionId"] },
      { key: "idx_school_points", type: "key", columns: ["schoolId", "totalPoints"], orders: ["asc", "desc"] },
      { key: "idx_grade", type: "key", columns: ["gradeId"] },
      { key: "idx_points", type: "key", columns: ["totalPoints"], orders: ["desc"] },
    ],
  },
  {
    // Landing page "request a demo" form. Written only by the server.
    id: TABLES.demoRequests,
    name: "طلبات العرض التجريبي",
    permissions: [],
    columns: [
      { key: "name", type: "varchar", size: 120, required: true },
      { key: "schoolName", type: "varchar", size: 160, required: true },
      { key: "phone", type: "varchar", size: 32, required: true },
      { key: "email", type: "varchar", size: 160 },
      { key: "governorate", type: "varchar", size: 60 },
      { key: "message", type: "text" },
      { key: "status", type: "varchar", size: 16, default: "new" },
      { key: "replyText", type: "text" },
      { key: "repliedAt", type: "datetime" },
      // sha256 of the sender's IP, for the per-device rate limit (raw IP never stored)
      { key: "ipHash", type: "varchar", size: 64 },
    ],
    indexes: [{ key: "ipHash_idx", type: "key", columns: ["ipHash"] }],
  },
  {
    // Sign-up email codes sent from the platform's own domain (Resend).
    // One row per user (row id = user id). Server only: no permissions.
    id: TABLES.emailCodes,
    name: "أكواد تأكيد البريد",
    permissions: [],
    columns: [
      { key: "hash", type: "varchar", size: 64, required: true },
      { key: "expiresAt", type: "datetime", required: true },
      { key: "sentAt", type: "datetime", required: true },
      { key: "attempts", type: "integer", min: 0, max: 100, default: 0 },
    ],
    indexes: [],
  },
];

export type BucketDef = {
  id: string;
  name: string;
  maximumFileSize: number;
  allowedFileExtensions: string[];
};

const separateBuckets: BucketDef[] = [
  { id: BUCKETS.schoolLogos, name: "شعارات المدارس", maximumFileSize: 5 * 1024 * 1024, allowedFileExtensions: ["png", "jpg", "jpeg", "webp"] },
  { id: BUCKETS.sectionLogos, name: "شعارات الشعب", maximumFileSize: 5 * 1024 * 1024, allowedFileExtensions: ["png", "jpg", "jpeg", "webp"] },
  { id: BUCKETS.questionMedia, name: "وسائط الأسئلة", maximumFileSize: 20 * 1024 * 1024, allowedFileExtensions: ["png", "jpg", "jpeg", "webp", "mp3", "mp4"] },
];

const SHARED_BUCKET = process.env.APPWRITE_BUCKET_ID || process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID;

/** One bucket holding every kind of file (for the Free plan's one-bucket limit), or three separate ones. */
export const buckets: BucketDef[] = SHARED_BUCKET
  ? [
      {
        id: SHARED_BUCKET,
        name: "ملفات المنصة",
        maximumFileSize: Math.max(...separateBuckets.map((b) => b.maximumFileSize)),
        allowedFileExtensions: [...new Set(separateBuckets.flatMap((b) => b.allowedFileExtensions))],
      },
    ]
  : separateBuckets;

export const functions = [
  {
    id: FUNCTIONS.generateSectionLogo,
    name: "توليد شعار الشعبة",
    dir: "appwrite/functions/generate-section-logo",
    entrypoint: "src/main.js",
    commands: "npm install --omit=dev",
    timeout: 30,
    scopes: ["rows.read", "rows.write", "files.read", "files.write"],
  },
] as const;

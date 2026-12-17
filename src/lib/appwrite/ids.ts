// IDs shared by the app, the setup script and the seed script.
export const DATABASE_ID = process.env.APPWRITE_DATABASE_ID || "tahaddi";

export const TABLES = {
  schools: "schools",
  grades: "grades",
  sections: "sections",
  subjects: "subjects",
  questions: "questions",
  competitions: "competitions",
  competitionQuestions: "competition_questions",
  competitionEvents: "competition_events",
  sectionStats: "section_stats",
  demoRequests: "demo_requests",
  emailCodes: "email_codes",
} as const;

/**
 * Appwrite's Free plan allows one storage bucket per project. Set
 * APPWRITE_BUCKET_ID to keep every file (school logos, section logos, question
 * media) in that one bucket; file ids are unique, so they never clash.
 * Without it, each kind of file gets its own bucket.
 */
const SHARED_BUCKET = process.env.APPWRITE_BUCKET_ID || process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID;

export const BUCKETS = {
  schoolLogos: SHARED_BUCKET || "school-logos",
  sectionLogos: SHARED_BUCKET || "section-logos",
  questionMedia: SHARED_BUCKET || "question-media",
} as const;

export const FUNCTIONS = {
  generateSectionLogo: "generate-section-logo",
} as const;

/** Team roles inside one school team. Appwrite adds "owner" to whoever creates a team. */
export const SCHOOL_ROLES = {
  admin: "admin",
  teacher: "teacher",
} as const;

export const SUPER_ADMIN_LABEL = "superadmin";

export type BucketId = string;

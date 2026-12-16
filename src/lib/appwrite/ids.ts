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
} as const;

export const BUCKETS = {
  schoolLogos: "school-logos",
  sectionLogos: "section-logos",
  questionMedia: "question-media",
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

export type BucketId = (typeof BUCKETS)[keyof typeof BUCKETS];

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

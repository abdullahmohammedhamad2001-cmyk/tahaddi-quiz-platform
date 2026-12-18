import type { Metadata } from "next";
import { requireSchoolAdmin } from "@/lib/auth";
import { listMembers } from "@/lib/data";
import { TeachersView } from "./teachers-view";

export const metadata: Metadata = { title: "المعلمون والمدرسون" };

export default async function TeachersPage() {
  const { school, user } = await requireSchoolAdmin();
  const members = await listMembers(school.teamId);
  return <TeachersView members={members} currentUserId={user.id} principal={school.principal} />;
}

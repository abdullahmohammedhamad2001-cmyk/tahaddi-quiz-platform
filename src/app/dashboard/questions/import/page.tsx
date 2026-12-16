import type { Metadata } from "next";
import { requireQuestionAccess } from "@/lib/auth";
import { listSubjects } from "@/lib/data";
import { ImportView } from "./import-view";

export const metadata: Metadata = { title: "استيراد الأسئلة" };

export default async function ImportQuestionsPage() {
  const { who } = await requireQuestionAccess();
  return <ImportView subjects={await listSubjects()} who={who} />;
}

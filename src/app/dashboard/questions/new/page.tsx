import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { requireQuestionAccess } from "@/lib/auth";
import { listSubjects } from "@/lib/data";
import { QuestionForm } from "../question-form";

export const metadata: Metadata = { title: "سؤال جديد" };

export default async function NewQuestionPage() {
  const { who } = await requireQuestionAccess();
  const subjects = await listSubjects();
  return (
    <div className="rise">
      <PageHeader title="سؤال جديد" subtitle="بعد الإضافة يبقى النوع والمادة والفصل كما هي، حتى تكتب السؤال التالي بسرعة." />
      <QuestionForm subjects={subjects} who={who} />
    </div>
  );
}

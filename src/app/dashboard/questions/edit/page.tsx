import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { requireQuestionAccess } from "@/lib/auth";
import { getQuestion, listSubjects } from "@/lib/data";
import { fileUrl } from "@/lib/files";
import { canEditQuestion } from "@/lib/questions";
import { QuestionForm } from "../question-form";

export const metadata: Metadata = { title: "تعديل سؤال" };

export default async function EditQuestionPage({ searchParams }: PageProps<"/dashboard/questions/edit">) {
  const { who } = await requireQuestionAccess();
  const { id } = await searchParams;
  const question = typeof id === "string" && /^[a-zA-Z0-9._-]{1,36}$/.test(id) ? await getQuestion(id) : null;
  if (!question || !canEditQuestion(question, who)) redirect("/dashboard/questions");
  const subjects = await listSubjects();
  return (
    <div className="rise">
      <PageHeader title="تعديل سؤال" />
      <QuestionForm
        subjects={subjects}
        who={who}
        question={question}
        mediaUrl={question.mediaFileId ? fileUrl("question-media", question.mediaFileId) : null}
      />
    </div>
  );
}

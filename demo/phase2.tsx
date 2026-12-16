// Phase 2 demo pages: the question bank, add/edit and import.
import { PageHeader } from "@/components/ui";
import { QUESTIONS_PER_PAGE } from "@/lib/constants";
import { fileUrl } from "@/lib/files";
import { canEditQuestion, normalizeArabic, parseQuestionFilters, type QuestionFilters } from "@/lib/questions";
import type { Question } from "@/lib/types";
import { QuestionsView } from "@/app/dashboard/questions/questions-view";
import { QuestionForm } from "@/app/dashboard/questions/question-form";
import { ImportView } from "@/app/dashboard/questions/import/import-view";
import { addRoutes } from "./app";
import { demoQuestions, demoSubjects } from "./phase2-data";
import type { DemoState } from "./store";

const who = (s: DemoState) => ({ schoolId: s.school?.$id ?? null, isTeacher: true, isSuperAdmin: s.user.isSuperAdmin });

/** The same filtering the Appwrite query does, over the demo rows. */
function filterQuestions(all: Question[], schoolId: string | null, f: QuestionFilters) {
  const q = f.q ? normalizeArabic(f.q) : "";
  const rows = all.filter(
    (x) =>
      (f.bank === "school" ? x.schoolId === schoolId : f.bank === "global" ? x.schoolId === null : x.schoolId === null || x.schoolId === schoolId) &&
      (!f.type || x.type === f.type) &&
      (!f.subjectId || x.subjectId === f.subjectId) &&
      (!f.chapter || x.chapter === f.chapter) &&
      (!f.category || x.category === f.category) &&
      (!f.level || x.level === f.level) &&
      (!f.stream || x.stream === f.stream) &&
      (!f.difficulty || x.difficulty === f.difficulty) &&
      (!q || normalizeArabic(x.text).includes(q)),
  );
  const start = (f.page - 1) * QUESTIONS_PER_PAGE;
  return { rows: rows.slice(start, start + QUESTIONS_PER_PAGE), total: rows.length };
}

addRoutes([
  {
    path: "/dashboard/questions",
    kind: "dashboard",
    title: "بنك الأسئلة",
    render: (s, query) => {
      const filters = parseQuestionFilters(query);
      const w = who(s);
      const { rows, total } = filterQuestions(demoQuestions(s), w.schoolId, filters);
      return <QuestionsView questions={rows} total={total} filters={filters} subjects={demoSubjects(s)} who={w} />;
    },
  },
  {
    path: "/dashboard/questions/new",
    kind: "dashboard",
    title: "سؤال جديد",
    render: (s) => (
      <div className="rise">
        <PageHeader title="سؤال جديد" subtitle="بعد الإضافة يبقى النوع والمادة والفصل كما هي، حتى تكتب السؤال التالي بسرعة." />
        <QuestionForm subjects={demoSubjects(s)} who={who(s)} />
      </div>
    ),
  },
  {
    path: "/dashboard/questions/edit",
    kind: "dashboard",
    title: "تعديل سؤال",
    render: (s, query) => {
      const question = demoQuestions(s).find((q) => q.$id === query.get("id"));
      if (!question || !canEditQuestion(question, who(s))) {
        return <PageHeader title="السؤال غير موجود" subtitle="ارجع لبنك الأسئلة واختر سؤالاً آخر." />;
      }
      return (
        <div className="rise">
          <PageHeader title="تعديل سؤال" />
          <QuestionForm
            key={question.$id}
            subjects={demoSubjects(s)}
            who={who(s)}
            question={question}
            mediaUrl={question.mediaFileId ? fileUrl("question-media", question.mediaFileId) : null}
          />
        </div>
      );
    },
  },
  {
    path: "/dashboard/questions/import",
    kind: "dashboard",
    title: "استيراد الأسئلة",
    render: (s) => <ImportView subjects={demoSubjects(s)} who={who(s)} />,
  },
]);

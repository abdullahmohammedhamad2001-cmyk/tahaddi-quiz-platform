import Link from "next/link";
import { deleteQuestion } from "@/app/actions/questions";
import { ActionButton } from "@/components/action-button";
import { OPTION_LETTERS } from "@/lib/constants";
import { fileUrl } from "@/lib/files";
import { CATEGORY_LABELS, DIFFICULTY_LABELS, QUESTION_TYPE_LABELS, canEditQuestion, subjectLabel } from "@/lib/questions";
import type { Question, Subject } from "@/lib/types";

export type Who = { schoolId: string | null; isTeacher: boolean; isSuperAdmin: boolean };

const TYPE_TONE: Record<Question["type"], string> = {
  curriculum: "bg-sky-500/15 text-sky-200",
  general: "bg-emerald-500/15 text-emerald-200",
  exam: "bg-rose-500/15 text-rose-200",
  competitive: "bg-gold/15 text-gold",
};

function Badge({ children, className = "bg-white/8 text-white/70" }: { children: React.ReactNode; className?: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

export function QuestionCard({ q, subject, who }: { q: Question; subject?: Subject; who: Who }) {
  const editable = canEditQuestion(q, who);
  return (
    <article className="glass p-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge className={TYPE_TONE[q.type]}>{QUESTION_TYPE_LABELS[q.type]}</Badge>
        {subject && <Badge>{subjectLabel(subject)}</Badge>}
        {q.chapter && <Badge>{q.chapter}</Badge>}
        {q.category && <Badge>{CATEGORY_LABELS[q.category]}</Badge>}
        {q.difficulty && <Badge>{DIFFICULTY_LABELS[q.difficulty]}</Badge>}
        <Badge>{q.timeLimit ?? 30} ثانية · {q.points ?? 10} نقطة</Badge>
        <Badge className={q.schoolId ? "bg-white/8 text-white/70" : "bg-violet-500/15 text-violet-200"}>
          {q.schoolId ? "بنك المدرسة" : "البنك العام"}
        </Badge>
      </div>

      <div className="mt-3 flex gap-4">
        <p dir="auto" className="flex-1 text-lg font-semibold leading-relaxed">{q.text}</p>
        {q.mediaFileId && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={fileUrl("question-media", q.mediaFileId)} alt="صورة السؤال" className="h-20 w-28 shrink-0 rounded-lg object-cover" />
        )}
      </div>

      <ol className="mt-3 grid gap-2 sm:grid-cols-2">
        {q.options.map((o, i) => (
          <li
            key={i}
            className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${
              i === q.correctIndex ? "border border-emerald-400/50 bg-emerald-500/15 font-bold text-emerald-100" : "bg-white/5 text-white/75"
            }`}
          >
            <span className="font-display text-lg">{OPTION_LETTERS[i]}</span>
            <span dir="auto" className="flex-1">{o}</span>
            {i === q.correctIndex && <span aria-label="الإجابة الصحيحة">✓</span>}
          </li>
        ))}
      </ol>

      {editable && (
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <Link href={`/dashboard/questions/edit?id=${q.$id}`} className="btn btn-ghost text-sm">تعديل</Link>
          <ActionButton action={deleteQuestion} arg={q.$id} className="btn btn-danger text-sm" confirmText="حذف هذا السؤال؟">
            حذف
          </ActionButton>
        </div>
      )}
    </article>
  );
}

"use client";
// The saved competition: teams, settings and every question by round, with
// the answers. Start from here, or change the questions while it is a draft.
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteCompetition, rematchCompetition, reshuffleCompetition } from "@/app/actions/competitions";
import { SectionLogo } from "@/components/section-logo";
import { PageHeader, Spinner } from "@/components/ui";
import type { StageInfo } from "@/components/competition/stage";
import { CATEGORY_LABELS, COMPETITION_STATUS_LABELS, DIFFICULTY_LABELS, LIFELINE_LABELS, OPTION_LETTERS, QUESTION_TYPE_LABELS } from "@/lib/constants";
import { pointsOf, secondsOf, type FullQuestion } from "@/lib/competition/engine";
import { openDisplay } from "@/lib/competition/use-live";
import type { Competition, CompetitionSettings, LifelineKind } from "@/lib/types";

export function CompetitionDetail({ competition: c, info, settings, questions }: { competition: Competition; info: StageInfo; settings: CompetitionSettings; questions: FullQuestion[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const run = (fn: () => Promise<{ ok?: boolean; id?: string; error?: string }>, after: (id?: string) => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.ok) after(r.id);
      else setError(r.error ?? "تعذر تنفيذ الطلب");
    });

  const rounds = Array.from({ length: settings.rounds }, (_, i) => i + 1);
  const reserve = questions.filter((q) => q.round > settings.rounds);
  const lifelines = (Object.keys(LIFELINE_LABELS) as LifelineKind[]).filter((k) => settings.lifelines[k] > 0);
  const winner = c.winnerSectionId === info.teamA.$id ? info.teamA : c.winnerSectionId === info.teamB.$id ? info.teamB : null;

  const QuestionRow = ({ q, n }: { q: FullQuestion; n: number }) => (
    <li className="rounded-xl border border-white/10 bg-white/[.03] p-3">
      <div className="mb-1 flex flex-wrap gap-2 text-xs text-white/55">
        <span>{n}.</span>
        <span>{QUESTION_TYPE_LABELS[q.type]}</span>
        {q.subject && <span>· {q.subject}</span>}
        {q.category && <span>· {CATEGORY_LABELS[q.category]}</span>}
        {q.difficulty && <span>· {DIFFICULTY_LABELS[q.difficulty]}</span>}
        <span>· {secondsOf(q, settings)} ث · {pointsOf(q, settings)} نقطة</span>
      </div>
      <p dir="auto" className="font-semibold">{q.text}</p>
      <p className="mt-1 text-sm text-emerald-300">
        {OPTION_LETTERS[q.correctIndex]}: <bdi>{q.options[q.correctIndex]}</bdi>
      </p>
    </li>
  );

  let n = 0;
  return (
    <div className="rise">
      <PageHeader title={c.name} subtitle={`${info.gradeName} · ${COMPETITION_STATUS_LABELS[c.status]}`}>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/competitions" className="btn btn-ghost text-sm">كل المسابقات</Link>
          {c.status !== "finished" && (
            <>
              <button type="button" className="btn btn-ghost" onClick={() => openDisplay(c.$id)}>📺 افتح شاشة العرض</button>
              <Link href={`/host/${c.$id}`} className="btn btn-gold">{c.status === "draft" ? "▶ ابدأ (شاشة المقدم)" : "🎛 تحكم المقدم"}</Link>
            </>
          )}
        </div>
      </PageHeader>

      <div className="mb-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="glass flex items-center justify-around gap-4 p-5">
          {[info.teamA, info.teamB].map((s, i) => (
            <div key={s.$id} className="flex w-28 flex-col items-center gap-1 text-center">
              <SectionLogo section={s} gradeName={info.gradeName} />
              <p className="font-bold">شعبة {s.letter}</p>
              <p className="text-xs text-white/50">الفريق {i + 1}</p>
              {c.status !== "draft" && <p className="font-display text-3xl tabular-nums">{i === 0 ? c.scoreA : c.scoreB}</p>}
            </div>
          ))}
        </div>
        <div className="glass p-5 text-sm leading-8">
          <p><b>الأنواع:</b> {settings.questionTypes.map((t) => QUESTION_TYPE_LABELS[t]).join("، ")}</p>
          {settings.categories.length > 0 && <p><b>الفئات:</b> {settings.categories.map((x) => CATEGORY_LABELS[x]).join("، ")}</p>}
          {settings.chapters.length > 0 && <p><b>الفصول:</b> {settings.chapters.join("، ")}</p>}
          <p><b>الأسئلة:</b> {settings.count} في {settings.rounds} جولات{reserve.length ? " + سؤال حسم احتياطي" : ""}</p>
          <p><b>الوقت:</b> {settings.timer ? `${settings.timer} ثانية` : "حسب كل سؤال"} · <b>النقاط:</b> {settings.points ?? "حسب كل سؤال"}</p>
          <p>
            <b>المساعدات:</b> {lifelines.length ? lifelines.map((k) => `${LIFELINE_LABELS[k]} ×${settings.lifelines[k]}`).join("، ") : "بدون"}
            {settings.challenge && " · سؤال تحدي بنقاط مضاعفة"}
            {settings.allowSteal && " · فرصة للفريق الآخر"}
          </p>
          {c.status === "finished" && <p className="mt-2 font-bold text-gold">{winner ? `الفائز: شعبة ${winner.letter}` : "انتهت بالتعادل"}</p>}
        </div>
      </div>

      {error && <p className="mb-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-100" role="alert">{error}</p>}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {c.status === "draft" && (
          <>
            <button type="button" className="btn btn-ghost text-sm" disabled={pending} onClick={() => run(() => reshuffleCompetition(c.$id), () => router.refresh())}>
              {pending && <Spinner />} 🔀 اختر أسئلة أخرى
            </button>
            {confirmDelete ? (
              <span className="inline-flex items-center gap-2 rounded-xl bg-white/5 px-2 py-1 text-sm">
                حذف المسودة؟
                <button type="button" className="btn btn-danger px-3 py-1 text-sm" onClick={() => run(() => deleteCompetition(c.$id), () => router.push("/dashboard/competitions"))}>نعم</button>
                <button type="button" className="btn btn-ghost px-3 py-1 text-sm" onClick={() => setConfirmDelete(false)}>لا</button>
              </span>
            ) : (
              <button type="button" className="btn btn-danger text-sm" onClick={() => setConfirmDelete(true)}>حذف</button>
            )}
          </>
        )}
        {c.status === "finished" && (
          <Link href={`/dashboard/competitions/report?id=${c.$id}`} className="btn btn-ghost text-sm">
            📄 التقرير (PDF)
          </Link>
        )}
        {c.status === "finished" && (
          <button type="button" className="btn btn-gold text-sm" disabled={pending} onClick={() => run(() => rematchCompetition(c.$id), (id) => router.push(`/dashboard/competitions/view?id=${id}`))}>
            {pending && <Spinner />} 🔁 مباراة إعادة بأسئلة جديدة
          </button>
        )}
      </div>

      {questions.length === 0 ? (
        <p className="glass p-5 text-white/70">لا توجد أسئلة محفوظة لهذه المسابقة.</p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {rounds.map((r) => (
            <section key={r} className="glass p-5">
              <h2 className="mb-3 font-display text-2xl text-gold">الجولة {r}</h2>
              <ol className="flex flex-col gap-2">
                {questions.filter((q) => q.round === r).map((q) => <QuestionRow key={q.$id} q={q} n={++n} />)}
              </ol>
            </section>
          ))}
          {reserve.length > 0 && (
            <section className="glass p-5">
              <h2 className="mb-1 font-display text-2xl text-gold">سؤال الحسم</h2>
              <p className="mb-3 text-xs text-white/55">يُستخدم فقط إذا تعادلت الشعبتان في النهاية.</p>
              <ol className="flex flex-col gap-2">
                {reserve.map((q) => <QuestionRow key={q.$id} q={q} n={++n} />)}
              </ol>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

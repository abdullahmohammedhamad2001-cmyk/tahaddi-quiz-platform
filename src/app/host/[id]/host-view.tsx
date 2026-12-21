"use client";
// The teacher's control screen: big buttons, keyboard shortcuts, the correct
// answer (only here), and a small copy of what the projector shows.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { hostCommand, rematchCompetition } from "@/app/actions/competitions";
import { Stage, type StageInfo } from "@/components/competition/stage";
import { COMPETITION_STATUS_LABELS, HOST_EXTRA_SECONDS, LIFELINE_LABELS, OPTION_LETTERS } from "@/lib/constants";
import { parseLive, remainingMs, type Command, type FullQuestion } from "@/lib/competition/engine";
import { liveVersion, type LiveRow } from "@/lib/competition/live";
import { hostKeyOf, keysChannelName, type HostKey, type KeysMessage } from "@/lib/competition/host-keys";
import { openDisplay, useLiveCompetition, useTicker } from "@/lib/competition/use-live";
import { useRemoteMute } from "@/lib/audio/use-show-audio";
import { useRouter } from "next/navigation";
import type { CompetitionSettings, LifelineKind, Team } from "@/lib/types";

const PHASE_LABELS = {
  intro: "الافتتاح",
  round_title: "عنوان الجولة",
  question: "السؤال",
  reveal: "كشف الإجابة",
  leaderboard: "النتائج",
  winner: "الفائز",
} as const;

function Key({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-white/25 bg-black/30 px-1.5 py-0.5 font-mono text-xs">{children}</kbd>;
}

function BigButton({
  label,
  hotkey,
  onClick,
  disabled,
  tone = "ghost",
  style,
}: {
  label: ReactNode;
  hotkey: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: "ghost" | "gold" | "green" | "red";
  style?: React.CSSProperties;
}) {
  const tones = {
    ghost: "btn-ghost",
    gold: "btn-gold",
    green: "border border-emerald-400/60 bg-emerald-500/20 text-emerald-100",
    red: "border border-red-400/60 bg-red-500/20 text-red-100",
  };
  return (
    <button type="button" onClick={onClick} disabled={disabled} style={style} className={`btn ${tones[tone]} min-h-20 flex-col gap-1 text-lg`}>
      <span>{label}</span>
      <Key>{hotkey}</Key>
    </button>
  );
}

export function HostView({
  info,
  settings,
  questions,
  initial,
  serverNow: initialNow,
}: {
  info: StageInfo;
  settings: CompetitionSettings;
  questions: FullQuestion[];
  initial: LiveRow;
  serverNow: number;
}) {
  const { row, accept, serverNow, connection } = useLiveCompetition(initial, initialNow);
  const router = useRouter();
  const live = parseLive(row.liveState);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lifelineMenu, setLifelineMenu] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [popupBlocked, setPopupBlocked] = useState(false);
  useTicker(!!live?.timer?.running && row.status === "live", 250);

  const send = useCallback(
    async (cmd: Command) => {
      if (busy) return;
      setBusy(true);
      setError(null);
      try {
        const res = await hostCommand(row.$id, cmd, liveVersion(row) < 0 ? undefined : liveVersion(row));
        if (res.row) accept(res.row, res.serverNow);
        if (!res.ok) setError(res.error);
      } catch {
        setError("انقطع الاتصال. تأكد من الإنترنت وأعد المحاولة.");
      } finally {
        setBusy(false);
      }
    },
    [row, accept, busy],
  );

  const playing = row.status === "live";
  const inQuestion = playing && row.phase === "question";
  const answering = live?.answering ?? null;
  const canPick = (t: Team) => inQuestion && !answering && !live?.attempts.includes(t);
  const canLifeline = (t: Team, k: LifelineKind) =>
    inQuestion &&
    !live!.attempts.includes(t) &&
    live!.used[t][k] < settings.lifelines[k] &&
    !(k === "fiftyFifty" && live!.hidden.length > 0) &&
    !(k === "extraTime" && answering !== t);
  const left = live?.timer ? Math.ceil(remainingMs(live.timer, serverNow()) / 1000) : null;
  // the answering team's 60 seconds are over: the host gives more time or ends their turn
  const timeUp = inQuestion && !!answering && left === 0;
  const rival: Team | null = answering ? (answering === "A" ? "B" : "A") : null;
  const rivalCanAnswer = !!rival && !live?.attempts.includes(rival);
  const anyLifeline = (["A", "B"] as Team[]).some((t) => canLifeline(t, "fiftyFifty") || canLifeline(t, "extraTime"));

  // one handler for keys pressed here and keys passed on from the projector window
  const onHostKey = useRef<(k: HostKey) => void>(() => {});
  useEffect(() => {
    onHostKey.current = (k: HostKey) => {
      const map: Record<HostKey, () => void> = {
        " ": () => send(row.status === "draft" ? { type: "start" } : timeUp ? { type: "timeout" } : { type: "next" }),
        "1": () => send({ type: "team", team: "A" }),
        "2": () => send({ type: "team", team: "B" }),
        t: () => send({ type: "judge", correct: true }),
        f: () => send({ type: "judge", correct: false }),
        e: () => send({ type: "extend" }),
        n: () => send({ type: "timeout" }),
        l: () => anyLifeline && setLifelineMenu(true),
        p: () => send({ type: "pause" }),
        z: () => send({ type: "undo" }),
      };
      if (lifelineMenu) return;
      map[k]();
    };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (lifelineMenu) {
        if (e.key === "Escape") setLifelineMenu(false);
        return;
      }
      const k = hostKeyOf(e.key);
      if (!k) return;
      e.preventDefault();
      onHostKey.current(k);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [lifelineMenu]);

  // keys pressed while the projector window has the focus
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(keysChannelName(row.$id));
    ch.onmessage = (ev: MessageEvent<KeysMessage>) => {
      const m = ev.data;
      if (m?.type !== "key") return;
      ch.postMessage({ type: "ack", id: m.id } satisfies KeysMessage);
      onHostKey.current(m.key);
    };
    return () => ch.close();
  }, [row.$id]);

  const current = live && live.question ? questions.find((q) => q.$id === live.question!.id) : null;
  const team = (t: Team) => (t === "A" ? info.teamA : info.teamB);
  const nextLabel =
    row.status === "draft"
      ? "ابدأ المسابقة"
      : row.phase === "intro"
        ? "الجولة الأولى"
        : row.phase === "round_title"
          ? "اعرض السؤال"
          : row.phase === "question"
            ? timeUp
              ? rivalCanAnswer
                ? "انتهى وقتهم"
                : "لم يجب أحد"
              : "اكشف الإجابة"
            : row.phase === "reveal"
              ? "التالي"
              : row.phase === "leaderboard"
                ? "متابعة"
                : "انتهت";

  const open = () => setPopupBlocked(!openDisplay(row.$id));
  const sound = useRemoteMute(row.$id);

  return (
    <main dir="rtl" className="min-h-screen p-4 lg:p-6">
      <header className="mb-4 flex flex-wrap items-center gap-3">
        <Link href={`/dashboard/competitions/view?id=${row.$id}`} className="btn btn-ghost text-sm">
          → رجوع
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-2xl gold-text">{info.name}</h1>
          <p className="text-xs text-white/60">
            {info.gradeName} · {COMPETITION_STATUS_LABELS[row.status]} · {PHASE_LABELS[row.phase]}
            <span className={`mx-2 inline-block h-2 w-2 rounded-full ${connection === "live" ? "bg-emerald-400" : "bg-amber-400"}`} />
            {connection === "live" ? "متصل مباشرة" : "تحديث دوري"}
          </p>
        </div>
        <button type="button" className="btn btn-gold" onClick={open}>
          📺 افتح شاشة العرض
        </button>
        {sound.seen && (
          <button
            type="button"
            className="btn btn-ghost text-sm"
            title={sound.unlocked ? "صوت شاشة العرض" : "اضغط تشغيل العرض مع الصوت في نافذة العرض"}
            onClick={() => sound.setMuted(!sound.muted)}
          >
            {sound.muted ? "🔇 الصوت مكتوم" : sound.unlocked ? "🔊 الصوت يعمل" : "🔈 الصوت لم يبدأ"}
          </button>
        )}
        {sound.seen && (
          <button
            type="button"
            className="btn btn-ghost text-sm"
            title="المعلق الصوتي في شاشة العرض"
            onClick={() => sound.setVoice(!sound.voiceOn)}
          >
            {sound.voiceOn ? "🎙️ التعليق الصوتي يعمل" : "🎙️ التعليق الصوتي مكتوم"}
          </button>
        )}
        {row.status !== "finished" && row.status !== "draft" && (
          <button type="button" className="btn btn-danger text-sm" onClick={() => setConfirmFinish(true)}>
            إنهاء المسابقة
          </button>
        )}
      </header>
      {popupBlocked && (
        <p className="mb-3 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-sm text-amber-100">
          المتصفح منع فتح نافذة جديدة. اسمح بالنوافذ المنبثقة لهذا الموقع، أو افتح الرابط يدوياً:{" "}
          <Link className="font-bold text-gold underline" href={`/display/${row.$id}`} target="_blank" rel="noreferrer">
            شاشة العرض
          </Link>
        </p>
      )}

      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <section className="flex flex-col gap-4">
          {/* scores */}
          <div className="grid grid-cols-2 gap-4">
            {(["A", "B"] as Team[]).map((t) => (
              <div
                key={t}
                className={`glass flex items-center justify-between p-4 ${answering === t ? "ring-2 ring-gold" : ""}`}
                style={{ borderColor: team(t).color }}
              >
                <div>
                  <p className="text-sm text-white/60">الفريق {t === "A" ? "1" : "2"}</p>
                  <p className="text-xl font-bold" style={{ color: team(t).color }}>
                    {team(t).displayName}
                  </p>
                  {live && (
                    <p className="mt-1 text-xs text-white/60">
                      {(Object.keys(LIFELINE_LABELS) as LifelineKind[])
                        .filter((k) => settings.lifelines[k] > 0)
                        .map((k) => `${LIFELINE_LABELS[k]}: ${settings.lifelines[k] - live.used[t][k]}`)
                        .join(" · ") || "بدون وسائل مساعدة"}
                    </p>
                  )}
                </div>
                <p className="font-display text-5xl tabular-nums">{t === "A" ? row.scoreA : row.scoreB}</p>
              </div>
            ))}
          </div>

          {/* the question, privately with its answer */}
          <div className="glass p-5">
            {current && live?.question ? (
              <>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-white/60">
                  <span>{live.tieBreaker ? "سؤال الحسم" : `الجولة ${live.round} · السؤال ${live.inRound} من ${live.roundSize}`}</span>
                  <span>· {live.question.points * (live.challenge ? 2 : 1)} نقطة</span>
                  {live.challenge && <span className="rounded-full bg-red-500/20 px-2 text-red-200">سؤال التحدي × 2</span>}
                  {left !== null && row.phase === "question" && (
                    <span className={`ms-auto font-display text-3xl ${answering && left <= 5 ? "text-red-400" : answering ? "text-gold" : "text-white/40"}`}>
                      {answering && <span className="me-2 align-middle font-sans text-sm" style={{ color: team(answering).color }}>{team(answering).displayName}</span>}
                      {left}
                    </span>
                  )}
                </div>
                <p dir="auto" className="mb-4 text-2xl font-bold leading-relaxed">{current.text}</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {current.options.map((o, i) => (
                    <div
                      key={i}
                      className={`rounded-xl border px-3 py-2 ${i === current.correctIndex ? "border-emerald-400 bg-emerald-500/20 font-bold" : "border-white/10 bg-white/5"} ${live.hidden.includes(i) ? "opacity-40 line-through" : ""}`}
                    >
                      <span className="me-2 text-gold">{OPTION_LETTERS[i]}</span>
                      <bdi>{o}</bdi>
                      {i === current.correctIndex && <span className="ms-2 text-xs text-emerald-200">✓ الصحيحة (لك فقط)</span>}
                    </div>
                  ))}
                </div>
                {timeUp && answering ? (
                  <div className="mt-3 rounded-xl border border-red-400/50 bg-red-500/15 p-3 text-sm text-red-50">
                    <p className="mb-1 text-base font-bold">انتهى وقت {team(answering).displayName}.</p>
                    <p>
                      اضغط <Key>E</Key> لإعطائهم {HOST_EXTRA_SECONDS} ثانية إضافية، أو <Key>N</Key> (أو المسافة){" "}
                      {rivalCanAnswer ? `لينتقل السؤال إلى ${team(rival!).displayName} مع وقت جديد.` : "ليُحسب أن الفريقين لم يجيبا وتظهر الإجابة."}
                      {" "}وإذا أجابوا على الجرس استعمل <Key>T</Key> أو <Key>F</Key>.
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-white/70">
                    {answering
                      ? `${team(answering).displayName} تجيب الآن والعداد يعد. اضغط T إذا كانت صحيحة أو F إذا كانت خاطئة.`
                      : row.phase === "question"
                        ? live.attempts.length
                          ? "الفريق الآخر يستطيع الإجابة الآن (1 أو 2)، أو اكشف الإجابة بالمسافة."
                          : "من يجيب؟ اضغط 1 أو 2 ويبدأ عداد الفريق."
                        : "الإجابة ظاهرة على الشاشة. اضغط المسافة للمتابعة."}
                  </p>
                )}
              </>
            ) : (
              <p className="py-6 text-center text-lg text-white/70">
                {row.status === "draft"
                  ? "افتح شاشة العرض على البروجكتر، ثم اضغط المسافة لبدء المسابقة."
                  : row.phase === "winner"
                    ? "انتهت المسابقة."
                    : `على الشاشة الآن: ${PHASE_LABELS[row.phase]}. اضغط المسافة للمتابعة.`}
              </p>
            )}
          </div>

          {error && <p className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-100">{error}</p>}

          {/* controls */}
          {row.status === "finished" ? (
            <div className="glass flex flex-wrap items-center justify-center gap-3 p-5">
              <p className="w-full text-center text-lg">
                {row.scoreA === row.scoreB ? "انتهت بالتعادل" : `الفائز: ${(row.scoreA > row.scoreB ? info.teamA : info.teamB).displayName}`} ({row.scoreA} - {row.scoreB})
              </p>
              <button
                type="button"
                className="btn btn-gold"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  const r = await rematchCompetition(row.$id);
                  setBusy(false);
                  if (r.ok && r.id) router.push(`/dashboard/competitions/view?id=${r.id}`);
                  else setError(r.error ?? "تعذر إنشاء مباراة الإعادة");
                }}
              >
                🔁 مباراة إعادة بأسئلة جديدة
              </button>
              <Link href="/dashboard/competitions" className="btn btn-ghost">
                كل المسابقات
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              <BigButton
                label={nextLabel}
                hotkey="Space"
                tone="gold"
                disabled={busy || row.status === "paused"}
                onClick={() => send(row.status === "draft" ? { type: "start" } : timeUp ? { type: "timeout" } : { type: "next" })}
              />
              <BigButton label={info.teamA.displayName} hotkey="1" disabled={busy || !canPick("A")} onClick={() => send({ type: "team", team: "A" })} style={{ borderColor: info.teamA.color }} />
              <BigButton label={info.teamB.displayName} hotkey="2" disabled={busy || !canPick("B")} onClick={() => send({ type: "team", team: "B" })} style={{ borderColor: info.teamB.color }} />
              <BigButton label="✓ صحيحة" hotkey="T" tone="green" disabled={busy || !inQuestion || !answering} onClick={() => send({ type: "judge", correct: true })} />
              <BigButton label="✗ خاطئة" hotkey="F" tone="red" disabled={busy || !inQuestion || !answering} onClick={() => send({ type: "judge", correct: false })} />
              <BigButton
                label={`⏱ وقت إضافي +${HOST_EXTRA_SECONDS}`}
                hotkey="E"
                tone={timeUp ? "gold" : "ghost"}
                disabled={busy || !inQuestion || !answering}
                onClick={() => send({ type: "extend" })}
              />
              <BigButton
                label={rivalCanAnswer || !answering ? "⏭ انتهى وقتهم، للفريق الآخر" : "⏭ انتهى وقتهم، لم يجب أحد"}
                hotkey="N"
                tone={timeUp ? "red" : "ghost"}
                disabled={busy || !inQuestion || !answering}
                onClick={() => send({ type: "timeout" })}
              />
              <BigButton label="🛟 وسيلة مساعدة" hotkey="L" disabled={busy || !anyLifeline} onClick={() => setLifelineMenu(true)} />
              <BigButton
                label={row.status === "paused" ? "▶ متابعة" : "⏸ إيقاف مؤقت"}
                hotkey="P"
                disabled={busy || row.status === "draft"}
                onClick={() => send({ type: "pause" })}
              />
              <BigButton label="↶ تراجع" hotkey="Z" disabled={busy || row.status === "draft"} onClick={() => send({ type: "undo" })} />
            </div>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <div>
            <p className="mb-2 text-sm text-white/60">ما يظهر على البروجكتر</p>
            <div className="overflow-hidden rounded-xl border border-white/15">
              <Stage info={info} row={row} serverNow={serverNow} quiet />
            </div>
          </div>
          <details className="glass p-4 text-sm" open>
            <summary className="cursor-pointer font-bold">الأسئلة والإجابات ({questions.length})</summary>
            <ol className="mt-3 flex max-h-[45vh] flex-col gap-2 overflow-y-auto">
              {questions.map((q, i) => {
                const isNow = live?.question?.id === q.$id;
                const done = live && (live.tieBreaker ? q.round <= settings.rounds : i < live.index || (i === live.index && row.phase !== "question"));
                return (
                  <li key={q.$id} className={`rounded-lg px-2 py-1 ${isNow ? "bg-gold/15 ring-1 ring-gold" : done ? "opacity-45" : ""}`}>
                    <span className="text-white/50">{q.round > settings.rounds ? "حسم" : `ج${q.round}`} · </span>
                    <bdi>{q.text}</bdi>
                    <span className="block text-xs text-emerald-300">
                      {OPTION_LETTERS[q.correctIndex]}: <bdi>{q.options[q.correctIndex]}</bdi>
                    </span>
                  </li>
                );
              })}
            </ol>
          </details>
          <div className="glass p-4 text-xs leading-7 text-white/70">
            <p className="mb-1 font-bold text-white">الاختصارات</p>
            <Key>Space</Key> التالي · <Key>1</Key>/<Key>2</Key> الفريق الذي يجيب (يبدأ عداده) · <Key>T</Key> صحيحة · <Key>F</Key> خاطئة · <Key>E</Key> وقت إضافي · <Key>N</Key> انتهى وقتهم · <Key>L</Key> مساعدة · <Key>P</Key> إيقاف · <Key>Z</Key> تراجع
            <p className="mt-1">تشتغل حتى وأنت على نافذة العرض، ما دامت هذه الشاشة مفتوحة.</p>
          </div>
        </aside>
      </div>

      {lifelineMenu && live && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4" onClick={() => setLifelineMenu(false)}>
          <div className="glass w-full max-w-lg p-5" onClick={(e) => e.stopPropagation()}>
            <p className="mb-4 text-lg font-bold">أي فريق يستخدم وسيلة المساعدة؟</p>
            <div className="grid grid-cols-2 gap-3">
              {(["A", "B"] as Team[]).flatMap((t) =>
                (Object.keys(LIFELINE_LABELS) as LifelineKind[]).map((k) => (
                  <button
                    key={t + k}
                    type="button"
                    className="btn btn-ghost flex-col"
                    style={{ borderColor: team(t).color }}
                    disabled={busy || !canLifeline(t, k)}
                    onClick={() => {
                      setLifelineMenu(false);
                      void send({ type: "lifeline", kind: k, team: t });
                    }}
                  >
                    <span>{LIFELINE_LABELS[k]}</span>
                    <span className="text-xs text-white/60">
                      {team(t).displayName} · باقي {settings.lifelines[k] - live.used[t][k]}
                    </span>
                  </button>
                )),
              )}
            </div>
            <button type="button" className="btn btn-ghost mt-4 w-full" onClick={() => setLifelineMenu(false)}>
              إلغاء (Esc)
            </button>
          </div>
        </div>
      )}

      {confirmFinish && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="glass w-full max-w-md p-5 text-center">
            <p className="mb-2 text-lg font-bold">إنهاء المسابقة الآن؟</p>
            <p className="mb-4 text-sm text-white/70">تُحسب النتيجة الحالية ويُعلن الفائز. لا يمكن التراجع بعدها.</p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setConfirmFinish(false);
                  void send({ type: "finish" });
                }}
              >
                نعم، أنهِ المسابقة
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmFinish(false)}>
                لا
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

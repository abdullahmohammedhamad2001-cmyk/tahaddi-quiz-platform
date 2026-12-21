"use client";
// The projector window: the stage, filling the screen, with its sound.
// Browsers only play sound after a click, so the first screen is a button
// that starts the sound and goes full screen.
import { useEffect, useState } from "react";
import { Stage, type StageInfo } from "@/components/competition/stage";
import { getAudio } from "@/lib/audio/manager";
import { useShowAudio } from "@/lib/audio/use-show-audio";
import type { LiveRow } from "@/lib/competition/live";
import { useLiveCompetition } from "@/lib/competition/use-live";
import { hostKeyOf, keysChannelName, type KeysMessage } from "@/lib/competition/host-keys";

export function DisplayView({ info, initial, serverNow: initialNow }: { info: StageInfo; initial: LiveRow; serverNow: number }) {
  const { row, serverNow, connection } = useLiveCompetition(initial, initialNow);
  const { onCue, muted, unlocked, voiceOn } = useShowAudio(row);
  const [idle, setIdle] = useState(false);
  const [silent, setSilent] = useState(false);
  const [noHost, setNoHost] = useState(false);

  // start loading the sounds right away
  useEffect(() => getAudio()?.preload(), []);

  // hide the cursor and the controls when the mouse rests
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(t);
      t = setTimeout(() => setIdle(true), 2500);
    };
    wake();
    addEventListener("mousemove", wake);
    // the host's keys (Space, 1, 2, T, F, E, N, ...) go to the host screen, which may be behind this window
    const ch = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(keysChannelName(initial.$id));
    const waiting = new Map<number, ReturnType<typeof setTimeout>>();
    let seq = 0;
    let hideHint: ReturnType<typeof setTimeout> | undefined;
    if (ch)
      ch.onmessage = (ev: MessageEvent<KeysMessage>) => {
        if (ev.data?.type !== "ack") return;
        clearTimeout(waiting.get(ev.data.id));
        waiting.delete(ev.data.id);
        setNoHost(false);
      };
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        toggleFullscreen();
        return;
      }
      const hostKey = hostKeyOf(e.key);
      if (hostKey) {
        e.preventDefault();
        const id = ++seq;
        ch?.postMessage({ type: "key", key: hostKey, id } satisfies KeysMessage);
        waiting.set(
          id,
          setTimeout(() => {
            waiting.delete(id);
            setNoHost(true);
            clearTimeout(hideHint);
            hideHint = setTimeout(() => setNoHost(false), 6000);
          }, 1200),
        );
        return;
      }
      if (e.key === "m" || e.key === "M" || e.key === "ة") {
        const a = getAudio();
        a?.setMuted(!a.isMuted);
      }
      if (e.key === "v" || e.key === "V" || e.key === "ر") {
        const a = getAudio();
        a?.setVoiceOn(!a.isVoiceOn);
      }
    };
    addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      clearTimeout(hideHint);
      waiting.forEach(clearTimeout);
      ch?.close();
      removeEventListener("mousemove", wake);
      removeEventListener("keydown", onKey);
    };
  }, [initial.$id]);

  const start = async (withSound: boolean) => {
    if (withSound) await getAudio()?.unlock();
    else setSilent(true);
    toggleFullscreen(true);
  };

  return (
    <main className={`flex h-screen w-screen items-center justify-center overflow-hidden bg-black ${idle ? "cursor-none" : ""}`}>
      <div className="w-[min(100vw,177.78vh)]">
        <Stage info={info} row={row} serverNow={serverNow} onCue={unlocked ? onCue : undefined} />
      </div>
      {!unlocked && !silent && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/70 backdrop-blur-sm" dir="rtl">
          <button type="button" className="btn btn-gold px-10 py-5 text-2xl" onClick={() => void start(true)}>
            ▶ ابدأ العرض مع الصوت
          </button>
          <button type="button" className="text-sm text-white/60 underline" onClick={() => void start(false)}>
            عرض بدون صوت
          </button>
          <p className="max-w-md text-center text-xs text-white/50">المتصفح لا يسمح بالصوت قبل الضغط على زر. اضغط مرة واحدة على هذه الشاشة قبل بدء المسابقة.</p>
        </div>
      )}
      {noHost && (
        <div className="fixed inset-x-0 bottom-6 z-50 flex justify-center" dir="rtl">
          <p className="rounded-xl border border-amber-400/50 bg-black/85 px-5 py-3 text-lg text-amber-100">
            شاشة المقدم غير مفتوحة بهذا المتصفح. افتحها حتى تتحكم بالمسابقة من هنا أو من هناك.
          </p>
        </div>
      )}
      <div className={`fixed left-3 top-3 flex items-center gap-2 transition-opacity ${idle ? "opacity-0" : "opacity-100"}`} dir="rtl">
        <button type="button" className="btn btn-ghost text-sm" onClick={() => toggleFullscreen()}>
          ملء الشاشة (Enter)
        </button>
        {unlocked ? (
          <button type="button" className="btn btn-ghost text-sm" onClick={() => getAudio()?.setMuted(!muted)}>
            {muted ? "🔇 تشغيل الصوت (M)" : "🔊 كتم الصوت (M)"}
          </button>
        ) : (
          silent && (
            <button type="button" className="btn btn-ghost text-sm" onClick={() => void getAudio()?.unlock()}>
              🔈 تشغيل الصوت
            </button>
          )
        )}
        {unlocked && (
          <button type="button" className="btn btn-ghost text-sm" onClick={() => getAudio()?.setVoiceOn(!voiceOn)}>
            {voiceOn ? "🎙️ إيقاف التعليق (V)" : "🎙️ تشغيل التعليق (V)"}
          </button>
        )}
        <span
          title={connection === "live" ? "متصل مباشرة" : "تحديث دوري"}
          className={`h-3 w-3 rounded-full ${connection === "live" ? "bg-emerald-400" : connection === "polling" ? "bg-amber-400" : "bg-white/30"}`}
        />
      </div>
    </main>
  );
}

function toggleFullscreen(enterOnly = false) {
  if (document.fullscreenElement) {
    if (!enterOnly) void document.exitFullscreen();
  } else void document.documentElement.requestFullscreen?.().catch(() => {});
}

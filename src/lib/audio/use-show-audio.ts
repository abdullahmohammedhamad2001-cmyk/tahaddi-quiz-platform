"use client";
// Sound for the projector window: picks the music for each phase, lowers it
// during questions, and lets the host screen mute the projector from another
// window of the same browser.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { LiveRow } from "@/lib/competition/live";
import type { SfxCue } from "./cues";
import { getAudio } from "./manager";

type AudioSnapshot = { muted: boolean; unlocked: boolean };
const SERVER: AudioSnapshot = { muted: false, unlocked: false };
let last: AudioSnapshot = SERVER;

function snapshot(): AudioSnapshot {
  const a = getAudio();
  if (!a) return SERVER;
  if (last.muted !== a.isMuted || last.unlocked !== a.isUnlocked) last = { muted: a.isMuted, unlocked: a.isUnlocked };
  return last;
}

/** Mute and unlock state of the shared audio manager. */
export function useAudioState() {
  return useSyncExternalStore((fn) => getAudio()?.subscribe(fn) ?? (() => {}), snapshot, () => SERVER);
}

const channelName = (competitionId: string) => `tahaddi-audio-${competitionId}`;
type Msg = { type: "mute"; muted: boolean } | { type: "ask" } | { type: "state"; muted: boolean; unlocked: boolean };

/** Runs the projector's sound for one competition. Returns the cue player for the stage. */
export function useShowAudio(row: LiveRow) {
  const { muted, unlocked } = useAudioState();
  const phase = row.status === "draft" ? "draft" : row.phase;
  const paused = row.status === "paused";

  // music for the phase
  useEffect(() => {
    const a = getAudio();
    if (!a || !unlocked) return;
    if (phase === "winner") a.playMusic("victory");
    else if (phase === "intro") a.playMusic("opening-theme");
    else a.playMusic("bg-loop");
  }, [phase, unlocked]);

  // lower the music while a question is up
  useEffect(() => {
    getAudio()?.duck(phase === "question" || phase === "reveal");
  }, [phase, unlocked]);

  useEffect(() => {
    const a = getAudio();
    if (!a || !unlocked) return;
    if (paused) a.pauseMusic();
    else a.resumeMusic();
  }, [paused, unlocked]);

  // the host screen's mute button
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(channelName(row.$id));
    ch.onmessage = (e: MessageEvent<Msg>) => {
      if (e.data.type === "mute") getAudio()?.setMuted(e.data.muted);
      if (e.data.type === "ask") {
        const a = getAudio();
        ch.postMessage({ type: "state", muted: !!a?.isMuted, unlocked: !!a?.isUnlocked } satisfies Msg);
      }
    };
    ch.postMessage({ type: "state", muted, unlocked } satisfies Msg);
    return () => ch.close();
  }, [row.$id, muted, unlocked]);

  const onCue = useCallback((cue: SfxCue) => getAudio()?.playSfx(cue), []);
  return { onCue, muted, unlocked };
}

/** For the host screen: the projector's mute state, and a way to change it. */
export function useRemoteMute(competitionId: string) {
  const [state, setState] = useState({ muted: false, unlocked: false, seen: false });
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(channelName(competitionId));
    ch.onmessage = (e: MessageEvent<Msg>) => {
      if (e.data.type === "state") setState({ muted: e.data.muted, unlocked: e.data.unlocked, seen: true });
    };
    ch.postMessage({ type: "ask" } satisfies Msg);
    return () => ch.close();
  }, [competitionId, setState]);
  const setMuted = useCallback(
    (muted: boolean) => {
      if (typeof BroadcastChannel === "undefined") return;
      const ch = new BroadcastChannel(channelName(competitionId));
      ch.postMessage({ type: "mute", muted } satisfies Msg);
      ch.close();
      setState((s) => ({ ...s, muted }));
    },
    [competitionId, setState],
  );
  return { ...state, setMuted };
}

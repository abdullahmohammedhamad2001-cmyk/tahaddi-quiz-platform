"use client";
// Sound for the projector window: picks the music for each phase, lowers it
// during questions, and lets the host screen mute the projector from another
// window of the same browser, and turn the spoken commentary on or off.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { LiveRow } from "@/lib/competition/live";
import type { Cue } from "./cues";
import { getAudio } from "./manager";

type AudioSnapshot = { muted: boolean; unlocked: boolean; voiceOn: boolean };
const SERVER: AudioSnapshot = { muted: false, unlocked: false, voiceOn: true };
let last: AudioSnapshot = SERVER;

function snapshot(): AudioSnapshot {
  const a = getAudio();
  if (!a) return SERVER;
  if (last.muted !== a.isMuted || last.unlocked !== a.isUnlocked || last.voiceOn !== a.isVoiceOn)
    last = { muted: a.isMuted, unlocked: a.isUnlocked, voiceOn: a.isVoiceOn };
  return last;
}

/** Mute and unlock state of the shared audio manager. */
export function useAudioState() {
  return useSyncExternalStore((fn) => getAudio()?.subscribe(fn) ?? (() => {}), snapshot, () => SERVER);
}

const channelName = (competitionId: string) => `tahaddi-audio-${competitionId}`;
type Msg =
  | { type: "mute"; muted: boolean }
  | { type: "voice"; on: boolean }
  | { type: "ask" }
  | { type: "state"; muted: boolean; unlocked: boolean; voiceOn: boolean };

/** Runs the projector's sound for one competition. Returns the cue player for the stage. */
export function useShowAudio(row: LiveRow) {
  const { muted, unlocked, voiceOn } = useAudioState();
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
      if (e.data.type === "voice") getAudio()?.setVoiceOn(e.data.on);
      if (e.data.type === "ask") {
        const a = getAudio();
        ch.postMessage({ type: "state", muted: !!a?.isMuted, unlocked: !!a?.isUnlocked, voiceOn: a?.isVoiceOn ?? true } satisfies Msg);
      }
    };
    ch.postMessage({ type: "state", muted, unlocked, voiceOn } satisfies Msg);
    return () => ch.close();
  }, [row.$id, muted, unlocked, voiceOn]);

  const onCue = useCallback((cue: Cue) => getAudio()?.play(cue), []);
  return { onCue, muted, unlocked, voiceOn };
}

/** For the host screen: the projector's mute and commentary state, and a way to change them. */
export function useRemoteMute(competitionId: string) {
  const [state, setState] = useState({ muted: false, unlocked: false, voiceOn: true, seen: false });
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const ch = new BroadcastChannel(channelName(competitionId));
    ch.onmessage = (e: MessageEvent<Msg>) => {
      if (e.data.type === "state") setState({ muted: e.data.muted, unlocked: e.data.unlocked, voiceOn: e.data.voiceOn, seen: true });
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
  const setVoice = useCallback(
    (on: boolean) => {
      if (typeof BroadcastChannel === "undefined") return;
      const ch = new BroadcastChannel(channelName(competitionId));
      ch.postMessage({ type: "voice", on } satisfies Msg);
      ch.close();
      setState((s) => ({ ...s, voiceOn: on }));
    },
    [competitionId, setState],
  );
  return { ...state, setMuted, setVoice };
}

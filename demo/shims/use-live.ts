// Demo stand-in for @/lib/competition/use-live: the row comes straight from the
// demo store, and other windows of the demo (the projector) follow it through
// the browser's storage event instead of Appwrite Realtime.
import { useEffect, useState } from "react";
import { toLiveRow, type LiveRow } from "@/lib/competition/live";
import { demoCompetitions } from "../phase3-data";
import { navigate } from "../router";
import { useDemo } from "../store";

export type LiveConnection = "connecting" | "live" | "polling";

export function useLiveCompetition(initial: LiveRow, _initialServerNow: number) {
  void _initialServerNow;
  const s = useDemo();
  const c = demoCompetitions(s).find((x) => x.$id === initial.$id);
  return {
    row: c ? toLiveRow(c) : initial,
    accept: (_next: LiveRow | null, _serverNow?: number) => void [_next, _serverNow],
    serverNow: () => Date.now(),
    connection: "live" as LiveConnection,
  };
}

/** Opens the projector in a second window; inside a frame that refuses pop-ups, shows it here instead. */
export function openDisplay(competitionId: string) {
  let w: Window | null = null;
  try {
    w = window.open(`${location.href.split("#")[0]}#display-${competitionId}`, `tahaddi-display-${competitionId}`, "popup,width=1280,height=720");
  } catch {
    w = null;
  }
  if (w) {
    w.focus();
    return true;
  }
  navigate(`/display/${competitionId}`);
  return true;
}

export function useTicker(active: boolean, ms = 200) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [active, ms]);
}

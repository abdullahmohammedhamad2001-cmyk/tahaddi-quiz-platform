"use client";
// Keeps a competition row fresh in the browser: Appwrite Realtime pushes each
// change, and a slow poll covers reconnects and sleeping laptops. Updates
// older than what is already shown are ignored.
import { useCallback, useEffect, useState } from "react";
import { pollCompetition, realtimeToken } from "@/app/actions/competitions";
import { liveVersion, toLiveRow, type LiveRow } from "./live";

export type LiveConnection = "connecting" | "live" | "polling";

export function useLiveCompetition(initial: LiveRow, initialServerNow: number) {
  const [row, setRow] = useState(initial);
  const [offset, setOffset] = useState(0);
  const [connection, setConnection] = useState<LiveConnection>("connecting");
  const id = initial.$id;

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock offset is only known in the browser
    setOffset(initialServerNow - Date.now());
  }, [initialServerNow]);

  const accept = useCallback((next: LiveRow | null, serverNow?: number) => {
    if (serverNow) setOffset(serverNow - Date.now());
    if (!next) return;
    setRow((cur) => (liveVersion(next) >= liveVersion(cur) ? next : cur));
  }, []);

  // Realtime: one subscription to this competition's row only.
  useEffect(() => {
    let cancelled = false;
    let close: (() => Promise<void>) | null = null;
    let renew: ReturnType<typeof setTimeout> | undefined;
    async function connect() {
      const cfg = await realtimeToken(id).catch(() => null);
      if (cancelled) return;
      if (!cfg) return setConnection("polling");
      try {
        const { Client, Realtime, Channel } = await import("appwrite");
        const client = new Client().setEndpoint(cfg.endpoint).setProject(cfg.project).setJWT(cfg.jwt);
        const realtime = new Realtime(client);
        const sub = await realtime.subscribe(Channel.tablesdb(cfg.databaseId).table(cfg.tableId).row(id), (event) => {
          accept(toLiveRow(event.payload as LiveRow));
        });
        if (cancelled) return void sub.close();
        close = () => sub.close();
        setConnection("live");
        // the token lasts an hour; reconnect with a fresh one before that
        renew = setTimeout(() => {
          void close?.();
          void connect();
        }, 50 * 60_000);
      } catch {
        setConnection("polling");
      }
    }
    void connect();
    return () => {
      cancelled = true;
      clearTimeout(renew);
      void close?.();
    };
  }, [id, accept]);

  // Poll: often when realtime is down, rarely as a safety net.
  useEffect(() => {
    const poll = () => pollCompetition(id).then((r) => accept(r.row, r.serverNow)).catch(() => {});
    const every = connection === "live" ? 15_000 : 3_000;
    const t = setInterval(poll, every);
    const onVisible = () => document.visibilityState === "visible" && poll();
    document.addEventListener("visibilitychange", onVisible);
    addEventListener("online", poll);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
      removeEventListener("online", poll);
    };
  }, [id, accept, connection]);

  const serverNow = useCallback(() => Date.now() + offset, [offset]);
  return { row, accept, serverNow, connection };
}

/** Opens the projector window for this competition. */
export function openDisplay(competitionId: string) {
  const w = window.open(`/display/${competitionId}`, `tahaddi-display-${competitionId}`, "popup,width=1280,height=720");
  w?.focus();
  return !!w;
}

/** Re-renders every `ms` while `active`, for countdowns. */
export function useTicker(active: boolean, ms = 200) {
  const [, setTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(t);
  }, [active, ms]);
}

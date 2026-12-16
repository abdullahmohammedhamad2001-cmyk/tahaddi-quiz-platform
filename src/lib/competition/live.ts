// What the host and the display receive about a running competition.
import type { Competition } from "../types";

export type LiveRow = Pick<Competition, "$id" | "status" | "phase" | "currentRound" | "scoreA" | "scoreB" | "liveState" | "winnerSectionId">;

export const toLiveRow = (c: LiveRow): LiveRow => ({
  $id: c.$id,
  status: c.status,
  phase: c.phase,
  currentRound: c.currentRound,
  scoreA: c.scoreA,
  scoreB: c.scoreB,
  liveState: c.liveState,
  winnerSectionId: c.winnerSectionId,
});

/** Version of the live state, to drop updates older than what is shown. */
export function liveVersion(r: Pick<LiveRow, "liveState"> | null) {
  if (!r?.liveState) return -1;
  const m = /"v":(\d+)/.exec(r.liveState);
  return m ? Number(m[1]) : -1;
}

export type HostResult = { ok: true; row: LiveRow; serverNow: number } | { ok: false; error: string; row?: LiveRow; serverNow?: number };

export type RealtimeConfig = { endpoint: string; project: string; databaseId: string; tableId: string; jwt: string } | null;

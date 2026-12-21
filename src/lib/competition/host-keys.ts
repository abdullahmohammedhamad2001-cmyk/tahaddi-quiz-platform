// The host's keyboard shortcuts, shared by the host screen and the projector
// window. The projector window often has the focus (the teacher clicks it to
// start the sound), so it passes the host's keys on to the host screen over a
// BroadcastChannel; the host screen answers so the projector knows it heard.

/** Canonical host keys. */
export type HostKey = " " | "1" | "2" | "t" | "f" | "e" | "n" | "l" | "p" | "z";

const KEYS = new Set<string>([" ", "1", "2", "t", "f", "e", "n", "l", "p", "z"]);
/** Arabic keyboard layout: the same physical keys. */
const ARABIC: Record<string, HostKey> = { "ف": "t", "ب": "f", "ث": "e", "ى": "n", "م": "l", "ح": "p", "ئ": "z", "١": "1", "٢": "2" };

/** The host key a key press stands for, or null. */
export function hostKeyOf(key: string): HostKey | null {
  const k = key.toLowerCase();
  if (KEYS.has(k)) return k as HostKey;
  return ARABIC[key] ?? null;
}

export const keysChannelName = (competitionId: string) => `tahaddi-keys-${competitionId}`;

export type KeysMessage = { type: "key"; key: HostKey; id: number } | { type: "ack"; id: number };

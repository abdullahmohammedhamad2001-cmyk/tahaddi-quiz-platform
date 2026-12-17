// The students who play for a section, kept as a small JSON list on the
// section row. Shared by the server actions and the client editor.
export type Gender = "boy" | "girl";
export type Participant = { name: string; gender: Gender };

export const MAX_PARTICIPANTS = 20;
export const MAX_NAME = 40;

/** Never throws: anything that is not a clean list becomes []. */
export function parseParticipants(raw: string | null | undefined): Participant[] {
  if (!raw) return [];
  try {
    return cleanParticipants(JSON.parse(raw));
  } catch {
    return [];
  }
}

/** Keeps only valid entries with a name, trimmed, at most MAX_PARTICIPANTS. */
export function cleanParticipants(value: unknown): Participant[] {
  if (!Array.isArray(value)) return [];
  const out: Participant[] = [];
  for (const v of value) {
    if (!v || typeof v !== "object") continue;
    const name = String((v as { name?: unknown }).name ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
    const gender: Gender = (v as { gender?: unknown }).gender === "girl" ? "girl" : "boy";
    if (name) out.push({ name, gender });
    if (out.length >= MAX_PARTICIPANTS) break;
  }
  return out;
}

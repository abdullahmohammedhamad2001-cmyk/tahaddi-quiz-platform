"use client";

// Students who play for a section: pick how many, then type each name and
// choose boy or girl. Saved as one list on the section.
import { useActionState, useState } from "react";
import { saveParticipants } from "@/app/actions/sections";
import { FormMessage, SubmitButton } from "@/components/ui";
import { StudentAvatar } from "@/components/student-avatar";
import { MAX_NAME, MAX_PARTICIPANTS, type Gender, type Participant } from "@/lib/participants";
import type { ActionState } from "@/lib/types";

const COUNTS = Array.from({ length: MAX_PARTICIPANTS }, (_, i) => i + 1);

export function ParticipantList({ list }: { list: Participant[] }) {
  if (!list.length) return <p className="text-center text-xs text-white/45">لم تُضف أسماء المشاركين بعد</p>;
  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {list.map((p, i) => (
        <li key={i} className="flex items-center gap-1.5 rounded-full bg-white/5 py-0.5 pe-3 ps-0.5 text-xs">
          <StudentAvatar gender={p.gender} className="h-6 w-6" />
          {p.name}
        </li>
      ))}
    </ul>
  );
}

export function ParticipantsEditor({ sectionId, initial }: { sectionId: string; initial: Participant[] }) {
  const [state, action] = useActionState<ActionState, FormData>(saveParticipants, {});
  const [rows, setRows] = useState<Participant[]>(initial.length ? initial : [{ name: "", gender: "boy" }]);

  const setCount = (n: number) =>
    setRows((r) => (n <= r.length ? r.slice(0, n) : [...r, ...Array.from({ length: n - r.length }, () => ({ name: "", gender: r.at(-1)?.gender ?? "boy" }) as Participant)]));
  const update = (i: number, patch: Partial<Participant>) => setRows((r) => r.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const filled = rows.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), gender: p.gender }));

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="sectionId" value={sectionId} />
      <input type="hidden" name="participants" value={JSON.stringify(filled)} />
      <label className="flex items-center justify-between gap-2 text-sm text-white/75">
        عدد المشاركين
        <select className="input w-24" value={rows.length} onChange={(e) => setCount(Number(e.target.value))}>
          {COUNTS.map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>
      <ol className="grid gap-2">
        {rows.map((p, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-5 text-center text-xs text-white/45">{i + 1}</span>
            <input
              className="input min-w-0 flex-1 py-1.5 text-sm"
              value={p.name}
              maxLength={MAX_NAME}
              placeholder="الاسم الأول واللقب"
              aria-label={`اسم المشارك ${i + 1}`}
              onChange={(e) => update(i, { name: e.target.value })}
            />
            {(["boy", "girl"] as Gender[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => update(i, { gender: g })}
                aria-pressed={p.gender === g}
                title={g === "boy" ? "طالب" : "طالبة"}
                className={`shrink-0 rounded-full p-0.5 transition ${p.gender === g ? "ring-2 ring-gold" : "opacity-40 hover:opacity-80"}`}
              >
                <StudentAvatar gender={g} className="h-8 w-8" />
              </button>
            ))}
          </li>
        ))}
      </ol>
      <FormMessage state={state} />
      <SubmitButton className="btn btn-gold text-sm" pendingText="جارٍ الحفظ…">حفظ المشاركين</SubmitButton>
    </form>
  );
}

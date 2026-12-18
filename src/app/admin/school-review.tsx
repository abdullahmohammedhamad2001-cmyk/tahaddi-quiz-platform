"use client";

import { useState, useTransition } from "react";
import { approveSchool, rejectSchool } from "@/app/actions/school-review";
import type { School } from "@/lib/types";

/** Approve / refuse buttons for one school waiting for the platform review. */
export function SchoolReviewButtons({ school }: { school: Pick<School, "$id" | "name" | "status"> }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok?: boolean; text: string } | null>(null);

  function run(approve: boolean) {
    if (!approve && !window.confirm(`ترفض طلب «${school.name}»؟`)) return;
    start(async () => {
      const r = await (approve ? approveSchool(school.$id) : rejectSchool(school.$id));
      setResult({ ok: r.ok, text: r.message || r.error || "" });
    });
  }

  if (result?.ok) return <span className="text-sm text-emerald-300">{result.text}</span>;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="btn btn-gold px-4 py-1.5 text-sm" disabled={pending} onClick={() => run(true)}>
        {pending ? "لحظة…" : "قبول"}
      </button>
      {school.status !== "rejected" && (
        <button type="button" className="btn btn-danger px-4 py-1.5 text-sm" disabled={pending} onClick={() => run(false)}>
          رفض
        </button>
      )}
      {result && !result.ok && <span className="text-xs text-red-300">{result.text}</span>}
    </div>
  );
}

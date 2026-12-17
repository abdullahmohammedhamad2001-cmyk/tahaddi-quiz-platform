"use client";

import { useActionState, useState } from "react";
import { deleteSection, regenerateSectionLogo, replaceSectionLogo, updateSection } from "@/app/actions/sections";
import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { FormMessage, SubmitButton } from "@/components/ui";
import type { ActionState } from "@/lib/types";
import type { Participant } from "@/lib/participants";
import { ParticipantList, ParticipantsEditor } from "./participants-editor";

export function SectionCard({
  section,
  gradeName,
  logo,
  canEdit,
}: {
  section: { id: string; displayName: string; color: string; letter: string; logoSource: string | null; hasLogo: boolean; participants: Participant[] };
  gradeName: string;
  logo: React.ReactNode;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [editingPeople, setEditingPeople] = useState(false);
  const [editState, editAction] = useActionState<ActionState, FormData>(updateSection, {});
  const [replaceState, replaceAction] = useActionState<ActionState, FormData>(replaceSectionLogo, {});

  return (
    <div className="glass flex flex-col gap-3 p-4" style={{ boxShadow: `inset 0 3px 0 ${section.color}` }}>
      <div className="mx-auto w-40">{logo}</div>
      <div className="text-center">
        <p className="font-display text-2xl">{section.displayName}</p>
        <p className="text-xs text-white/50">
          {gradeName} · {section.hasLogo ? (section.logoSource === "manual" ? "شعار مرفوع يدوياً" : "شعار مولّد") : "بدون شعار محفوظ بعد"}
        </p>
      </div>

      <div className="grid gap-2 rounded-xl bg-black/15 p-3">
        <p className="text-center text-sm font-bold text-gold">المشاركون ({section.participants.length})</p>
        {editingPeople && canEdit ? (
          <ParticipantsEditor sectionId={section.id} initial={section.participants} />
        ) : (
          <ParticipantList list={section.participants} />
        )}
        {canEdit && (
          <button type="button" className="text-xs text-white/60 hover:text-gold" onClick={() => setEditingPeople((v) => !v)}>
            {editingPeople ? "إغلاق" : section.participants.length ? "تعديل المشاركين" : "+ أضف المشاركين"}
          </button>
        )}
      </div>

      <Link href={`/dashboard/sections/history?id=${section.id}`} className="text-center text-sm text-gold hover:underline">
        سجل المسابقات والنتائج
      </Link>

      {canEdit && (
        <>
          <div className="flex flex-wrap justify-center gap-2">
            <ActionButton action={regenerateSectionLogo} arg={section.id} pendingText="جارٍ التوليد…">إعادة التوليد</ActionButton>
            <button type="button" className="btn btn-ghost text-sm" onClick={() => setEditing((v) => !v)}>
              {editing ? "إغلاق" : "تعديل"}
            </button>
            <ActionButton action={deleteSection} arg={section.id} className="btn btn-danger text-sm" confirmText={`حذف ${section.displayName}؟`}>
              حذف
            </ActionButton>
          </div>

          {editing && (
            <div className="grid gap-3 border-t border-white/10 pt-3">
              <form action={editAction} className="grid gap-2">
                <input type="hidden" name="sectionId" value={section.id} />
                <input name="displayName" defaultValue={section.displayName} className="input" aria-label="اسم الشعبة" />
                <div className="flex items-center gap-2">
                  <input type="color" name="color" defaultValue={section.color} className="h-9 w-12 rounded-lg border border-white/20 bg-transparent" aria-label="لون الشعبة" />
                  <SubmitButton className="btn btn-gold text-sm">حفظ</SubmitButton>
                </div>
                <FormMessage state={editState} />
              </form>
              <form action={replaceAction} className="grid gap-2">
                <input type="hidden" name="sectionId" value={section.id} />
                <label className="text-sm text-white/70">
                  استبدال الشعار بصورة من جهازك
                  <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block w-full text-xs file:me-2 file:rounded-lg file:border-0 file:bg-white/15 file:px-2 file:py-1 file:text-white" />
                </label>
                <SubmitButton className="btn btn-ghost text-sm" pendingText="جارٍ الرفع…">رفع الشعار</SubmitButton>
                <FormMessage state={replaceState} />
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { replyToDemoRequest } from "@/app/actions/demo-requests";
import { Field, FormMessage, SubmitButton } from "@/components/ui";
import type { ActionState, DemoRequest } from "@/lib/types";

/** The "رد" button on a demo request: opens a box to write the reply, then emails it. */
export function DemoReply({ request }: { request: DemoRequest }) {
  const [open, setOpen] = useState(false);
  const [state, action] = useActionState<ActionState, FormData>(replyToDemoRequest.bind(null, request.$id), {});
  const replied = request.status === "replied" || state.ok;

  if (!request.email) return <span className="text-xs text-white/50">بلا بريد</span>;

  return (
    <div className="flex min-w-48 flex-col gap-2">
      {replied && !open && (
        <span className="text-xs text-emerald-300">
          تم الرد
          {request.repliedAt && ` ${new Date(request.repliedAt).toLocaleDateString("ar-IQ")}`}
        </span>
      )}
      {!open ? (
        <button type="button" className="btn btn-ghost px-4 py-1.5 text-sm" onClick={() => setOpen(true)}>
          {replied ? "رد مرة ثانية" : "رد"}
        </button>
      ) : (
        <form action={action} className="flex flex-col gap-2">
          <Field label={`الرد إلى ${request.email}`} name="body" errors={state.fieldErrors}>
            <textarea id={`body-${request.$id}`} name="body" rows={5} maxLength={5000} className="input min-h-28 py-2 leading-relaxed" required autoFocus />
          </Field>
          <FormMessage state={state} />
          <div className="flex gap-2">
            <SubmitButton pendingText="جارٍ الإرسال…">رد</SubmitButton>
            <button type="button" className="btn btn-ghost px-4" onClick={() => setOpen(false)}>
              إغلاق
            </button>
          </div>
        </form>
      )}
      {request.replyText && !open && <p className="line-clamp-2 text-xs text-white/55">{request.replyText}</p>}
    </div>
  );
}

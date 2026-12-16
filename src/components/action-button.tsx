"use client";

import { useState, useTransition } from "react";
import type { ActionState } from "@/lib/types";
import { Spinner } from "./ui";

/**
 * A button that runs a server action with one argument. With confirmText it
 * asks first, inline (browser confirm dialogs are blocked in some frames).
 */
export function ActionButton({
  action,
  arg,
  children,
  confirmText,
  className = "btn btn-ghost text-sm",
  pendingText,
}: {
  action: (arg: string) => Promise<ActionState>;
  arg: string;
  children: React.ReactNode;
  confirmText?: string;
  className?: string;
  pendingText?: string;
}) {
  const [pending, start] = useTransition();
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<ActionState | null>(null);
  const run = () => {
    setAsking(false);
    start(async () => setResult(await action(arg)));
  };

  if (asking) {
    return (
      <span className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-white/5 px-2 py-1" role="group">
        <span className="text-sm font-semibold">{confirmText}</span>
        <button type="button" className="btn btn-danger px-3 py-1 text-sm" onClick={run}>نعم</button>
        <button type="button" className="btn btn-ghost px-3 py-1 text-sm" onClick={() => setAsking(false)}>لا</button>
      </span>
    );
  }

  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        className={className}
        disabled={pending}
        onClick={() => (confirmText ? setAsking(true) : run())}
      >
        {pending && <Spinner />}
        {pending && pendingText ? pendingText : children}
      </button>
      {result?.error && <span role="alert" className="text-xs font-semibold text-red-300">{result.error}</span>}
    </span>
  );
}

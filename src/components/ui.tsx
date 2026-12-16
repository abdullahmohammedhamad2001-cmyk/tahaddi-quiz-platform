"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import type { ActionState } from "@/lib/types";

export function Field({
  label,
  name,
  errors,
  hint,
  children,
}: {
  label: string;
  name: string;
  errors?: Record<string, string[] | undefined>;
  hint?: string;
  children: ReactNode;
}) {
  const err = errors?.[name]?.[0];
  return (
    <label className="flex flex-col gap-1.5" htmlFor={name}>
      <span className="text-sm font-semibold text-white/85">{label}</span>
      {children}
      {hint && !err && <span className="text-xs text-white/50">{hint}</span>}
      {err && (
        <span className="text-xs font-semibold text-red-300" role="alert">
          {err}
        </span>
      )}
    </label>
  );
}

export function SubmitButton({
  children,
  pendingText = "جارٍ الحفظ…",
  className = "btn btn-gold",
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending}>
      {pending && <Spinner />}
      {pending ? pendingText : children}
    </button>
  );
}

export function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (state.error) {
    return (
      <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-200">
        {state.error}
      </p>
    );
  }
  if (state.ok && state.message) {
    return (
      <p role="status" className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-200">
        {state.message}
      </p>
    );
  }
  return null;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-4xl leading-tight gold-text">{title}</h1>
        {subtitle && <p className="mt-1 text-white/60">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="glass flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="font-display text-2xl text-gold">{title}</p>
      {children && <div className="text-white/60">{children}</div>}
    </div>
  );
}

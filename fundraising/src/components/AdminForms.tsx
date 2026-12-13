"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/admin/actions";

type Action = (s: FormState, fd: FormData) => Promise<FormState>;

export function ActionForm({ action, children, className }: { action: Action; children: React.ReactNode; className?: string }) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form action={run} className={className}>
      {children}
      <button disabled={pending} className="btn btn-navy !min-h-[44px] mt-3 disabled:opacity-60">{pending ? "…" : "שמירה"}</button>
      <span aria-live="polite" className="ms-3 text-sm">
        {state?.error && <span className="text-red-700">{state.error}</span>}
        {state?.ok && <span className="text-green-700">✓ {state.ok}</span>}
      </span>
    </form>
  );
}

export function InlineAction({ action, label, children, danger }: { action: Action; label: string; children?: React.ReactNode; danger?: boolean }) {
  const [state, run, pending] = useActionState(action, undefined);
  return (
    <form action={run} className="flex flex-wrap items-center gap-2">
      {children}
      <button disabled={pending} className={`rounded-lg px-3 py-1.5 text-sm font-bold text-white disabled:opacity-60 ${danger ? "bg-red-700" : "bg-navy-700"}`}>{pending ? "…" : label}</button>
      <span aria-live="polite" className="text-xs">{state?.error && <span className="text-red-700">{state.error}</span>}{state?.ok && <span className="text-green-700">✓ {state.ok}</span>}</span>
    </form>
  );
}

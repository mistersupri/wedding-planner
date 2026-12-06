"use client";

import { useFormStatus } from "react-dom";
import { Button } from "./button";
import { useActionFormPending } from "./action-form";
import type { ActionState } from "@/lib/action-result";

export function SubmitButton({ children, pendingLabel = "Menyimpan…", variant = "primary", className = "" }: { children: React.ReactNode; pendingLabel?: string; variant?: "primary" | "secondary" | "danger"; className?: string }) {
  const status = useFormStatus();
  const pending = useActionFormPending() || status.pending;
  return (
    <Button type="submit" variant={variant} disabled={pending} aria-disabled={pending} className={className}>
      {pending ? pendingLabel : children}
    </Button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (!state.message) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`rounded-[var(--radius-control)] border px-3 py-2 text-sm ${state.ok ? "border-ok/30 bg-ok-soft text-ok" : "border-danger/30 bg-danger-soft text-danger"}`}>
      {state.message}
    </p>
  );
}

export function FormActions({ onCancel, children }: { onCancel?: () => void; children: React.ReactNode }) {
  return (
    <div className="mt-2 flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
      {onCancel ? (
        <Button variant="ghost" onClick={onCancel}>
          Batal
        </Button>
      ) : null}
      {children}
    </div>
  );
}

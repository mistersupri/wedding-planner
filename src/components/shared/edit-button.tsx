"use client";

import { Pencil } from "lucide-react";

/** Explicit edit affordance for a table row or list item. Title links still open the same editor. */
export function EditButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Ubah ${label}`}
      title="Ubah"
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-sunken hover:text-ink sm:size-9"
    >
      <Pencil className="size-4" aria-hidden />
    </button>
  );
}

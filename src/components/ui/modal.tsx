"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

/**
 * Native <dialog> as a modal: the browser handles focus trapping, Escape to
 * close and the inert background, so keyboard use works without extra code.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] ${wide ? "max-w-2xl" : "max-w-lg"} overflow-y-auto rounded-[var(--radius-card)] border border-line bg-surface p-0 text-ink`}
    >
      {open ? (
        <div className="flex flex-col">
          <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-line bg-surface px-5 py-4">
            <div>
              <h2 id={titleId} className="font-display text-2xl leading-tight">
                {title}
              </h2>
              {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-2 inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-sunken hover:text-ink"
              aria-label="Tutup"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="px-5 py-5">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/form-bits";

/** A destructive action behind an explicit confirmation step. */
export function ConfirmAction({
  action,
  id,
  label,
  title,
  body,
  confirmLabel = "Hapus",
  size = "sm",
  fieldName = "id",
}: {
  action: (fd: FormData) => Promise<void>;
  id: string;
  label: React.ReactNode;
  title: string;
  body: React.ReactNode;
  confirmLabel?: string;
  size?: "sm" | "md";
  fieldName?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="danger" size={size} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={title}>
        <div className="text-sm text-muted">{body}</div>
        <form
          action={async (fd) => {
            await action(fd);
            setOpen(false);
          }}
          className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"
        >
          <input type="hidden" name={fieldName} value={id} />
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Batal
          </Button>
          <SubmitButton variant="danger" pendingLabel="Menghapus…">
            {confirmLabel}
          </SubmitButton>
        </form>
      </Modal>
    </>
  );
}

"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, FileSpreadsheet, FileText, Upload } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { SubmitButton } from "@/components/ui/form-bits";
import { ActionForm } from "@/components/ui/action-form";
import { importExcelAction } from "@/server/actions/import";
import type { ImportState } from "@/server/io/types";

const initial: ImportState = {};

/** Export to Excel / PDF as plain links (the browser downloads the file) and an Excel import dialog. */
export function IoMenu({ entity, noun, canImport = true }: { entity: string; noun: string; canImport?: boolean }) {
  const [open, setOpen] = useState(false);
  const base = `/api/io/${entity}`;
  return (
    <>
      <a href={`${base}?format=xlsx`} className={buttonClass("secondary")} download>
        <FileSpreadsheet className="size-4" aria-hidden /> Ekspor Excel
      </a>
      <a href={`${base}?format=pdf`} className={buttonClass("secondary")} download>
        <FileText className="size-4" aria-hidden /> Ekspor PDF
      </a>
      {canImport ? (
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <Upload className="size-4" aria-hidden /> Impor Excel
        </Button>
      ) : null}
      {canImport ? <ImportDialog entity={entity} noun={noun} open={open} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function ImportDialog({ entity, noun, open, onClose }: { entity: string; noun: string; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [state, action] = useActionState(importExcelAction.bind(null, entity), initial);
  const [key, setKey] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state, router]);

  const close = () => {
    onClose();
    setKey((k) => k + 1); // fresh form next time
  };

  return (
    <Modal open={open} onClose={close} title={`Impor ${noun} dari Excel`} description="Unduh templat, isi datanya, lalu unggah kembali.">
      {state.ok ? (
        <div className="flex flex-col gap-4">
          <p role="status" className="rounded-[var(--radius-control)] border border-ok/30 bg-ok-soft px-3 py-2 text-sm text-ok">
            {state.message}
          </p>
          <div className="flex justify-end">
            <Button onClick={close}>Selesai</Button>
          </div>
        </div>
      ) : (
        <ActionForm key={key} action={action} className="flex flex-col gap-4">
          <a href={`/api/io/${entity}?format=template`} download className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-medium text-accent underline underline-offset-4">
            <Download className="size-4" aria-hidden /> Unduh templat Excel
          </a>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`import-${entity}`} className="text-[13px] font-medium">
              File Excel (.xlsx, maksimal 5 MB)
            </label>
            <input
              ref={fileRef}
              id={`import-${entity}`}
              name="file"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              required
              className="min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 py-2 text-sm file:mr-3 file:rounded-[3px] file:border-0 file:bg-sunken file:px-3 file:py-1.5 file:text-sm"
            />
            <p className="text-[13px] text-muted">Semua baris dicek dulu. Bila ada yang salah, tidak ada yang diimpor. Impor menambah data baru dan tidak menimpa yang sudah ada.</p>
          </div>
          {state.message ? (
            <div role="alert" className="rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
              <p>{state.message}</p>
              {state.errors?.length ? (
                <ul className="mt-1 list-disc pl-5">
                  {state.errors.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={close}>
              Batal
            </Button>
            <SubmitButton pendingLabel="Mengimpor…">Impor</SubmitButton>
          </div>
        </ActionForm>
      )}
    </Modal>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { SelectField, TextField } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-bits";

type Opt = { id: string; name: string };

export function UploadDialog({ vendors = [], transactions = [], fixedVendorId, label = "Unggah dokumen" }: { vendors?: Opt[]; transactions?: Opt[]; fixedVendorId?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/documents", { method: "POST", body: new FormData(e.currentTarget) });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error ?? "Gagal mengunggah.");
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button variant="secondary" onClick={() => { setError(null); setOpen(true); }}>
        <Upload className="size-4" aria-hidden /> {label}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Unggah dokumen" description="Kontrak, invoice, bukti transfer, atau berkas KUA. Maksimal 10 MB. File hanya bisa dibuka oleh kalian berdua.">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="f-file" className="text-[13px] font-medium">
              File
            </label>
            <input
              id="f-file"
              name="file"
              type="file"
              required
              accept=".pdf,.jpg,.jpeg,.png,.webp,.heic,.doc,.docx,.xls,.xlsx,.txt"
              className="min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface p-2 text-sm file:mr-3 file:rounded-[3px] file:border-0 file:bg-sunken file:px-3 file:py-1.5 file:text-sm file:text-ink"
            />
          </div>
          <TextField label="Nama dokumen" name="name" placeholder="Kosongkan untuk memakai nama file" />
          {fixedVendorId ? (
            <input type="hidden" name="vendorId" value={fixedVendorId} />
          ) : vendors.length ? (
            <SelectField label="Terkait vendor" name="vendorId" options={vendors.map((v) => ({ value: v.id, label: v.name }))} placeholder="Tidak terkait vendor" />
          ) : null}
          {transactions.length ? (
            <SelectField label="Bukti untuk transaksi" name="transactionId" options={transactions.map((v) => ({ value: v.id, label: v.name }))} placeholder="Bukan bukti pembayaran" />
          ) : null}
          <TextField label="Keterangan" name="description" />
          {error ? (
            <p role="alert" className="rounded-[var(--radius-control)] border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
              {error}
            </p>
          ) : null}
          <FormActions onCancel={() => setOpen(false)}>
            <Button type="submit" disabled={pending}>
              {pending ? "Mengunggah…" : "Unggah"}
            </Button>
          </FormActions>
        </form>
      </Modal>
    </>
  );
}

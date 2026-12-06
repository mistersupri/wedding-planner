"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { formatBytes, formatDate } from "@/lib/format";

export type DocRow = {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  createdAt: string;
  uploader: string;
  vendor: string | null;
  transaction: string | null;
  description: string | null;
};

function DeleteDoc({ doc }: { doc: DocRow }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className="text-danger">
        Hapus
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Hapus dokumen?">
        <p className="text-sm text-muted">“{doc.name}” dan filenya akan dihapus permanen.</p>
        {error ? <p role="alert" className="mt-3 text-sm text-danger">{error}</p> : null}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setOpen(false)}>Batal</Button>
          <Button
            variant="danger"
            onClick={async () => {
              const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
              if (!res.ok) return setError("Gagal menghapus. Coba lagi.");
              setOpen(false);
              router.refresh();
            }}
          >
            Hapus dokumen
          </Button>
        </div>
      </Modal>
    </>
  );
}

export function DocumentList({ docs }: { docs: DocRow[] }) {
  return (
    <ul className="divide-y divide-line">
      {docs.map((d) => {
        const viewable = d.mimeType.startsWith("image/") || d.mimeType === "application/pdf";
        return (
          <li key={d.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{d.name}</p>
              <p className="text-[13px] text-muted">
                <span className="num">{formatBytes(d.size)}</span> · {d.uploader} · <span className="num">{formatDate(d.createdAt)}</span>
                {d.vendor ? ` · ${d.vendor}` : ""}
                {d.transaction ? ` · bukti “${d.transaction}”` : ""}
              </p>
              {d.description ? <p className="text-[13px] text-muted">{d.description}</p> : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {viewable ? (
                <a href={`/api/documents/${d.id}?view=1`} target="_blank" rel="noopener" className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] px-3 text-[13px] font-medium hover:bg-sunken">
                  <Eye className="size-4" aria-hidden /> Lihat
                </a>
              ) : null}
              <a href={`/api/documents/${d.id}`} className="inline-flex min-h-11 sm:min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] px-3 text-[13px] font-medium hover:bg-sunken">
                <Download className="size-4" aria-hidden /> Unduh
              </a>
              <DeleteDoc doc={d} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

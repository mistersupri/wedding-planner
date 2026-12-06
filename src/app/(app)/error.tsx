"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="max-w-lg rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft p-6">
      <h1 className="font-display text-2xl text-danger">Halaman ini gagal dimuat</h1>
      <p className="mt-2 text-sm text-ink">Data tidak hilang. Biasanya karena koneksi ke server terputus sesaat. Coba muat ulang.</p>
      <Button className="mt-4" onClick={reset}>
        Muat ulang halaman
      </Button>
    </div>
  );
}

"use client";

import { createContext, useCallback, useContext, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { bulkDeleteAction, type BulkEntity } from "@/server/actions/bulk";

type Ctx = {
  entity: BulkEntity;
  noun: string;
  /** Checkboxes are shown always, or only after "Pilih" was pressed (pages that already use a checkbox for done/not done). */
  visible: boolean;
  toggleMode: boolean;
  setActive: (on: boolean) => void;
  selected: Set<string>;
  toggle: (id: string) => void;
  setMany: (ids: string[], on: boolean) => void;
  clear: () => void;
};

const BulkContext = createContext<Ctx | null>(null);

function useBulk() {
  const c = useContext(BulkContext);
  if (!c) throw new Error("Bulk components must sit inside <BulkProvider>");
  return c;
}

/** Wraps a list or table so rows can be selected and deleted together. `noun` is the plural shown to people ("tamu", "transaksi"). */
export function BulkProvider({ entity, noun, toggleMode = false, children }: { entity: BulkEntity; noun: string; toggleMode?: boolean; children: React.ReactNode }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [active, setActiveState] = useState(false);
  const toggle = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const setMany = useCallback((ids: string[], on: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }, []);
  const clear = useCallback(() => setSelected(new Set()), []);
  const setActive = useCallback((on: boolean) => {
    setActiveState(on);
    if (!on) setSelected(new Set());
  }, []);
  const visible = !toggleMode || active;
  const value = useMemo(
    () => ({ entity, noun, visible, toggleMode, setActive, selected, toggle, setMany, clear }),
    [entity, noun, visible, toggleMode, setActive, selected, toggle, setMany, clear],
  );
  return <BulkContext.Provider value={value}>{children}</BulkContext.Provider>;
}

const box = "size-[18px] cursor-pointer accent-accent";

/** Tap target stays 44px while the visible box is small. */
export function RowCheck({ id, label }: { id: string; label: string }) {
  const { selected, toggle, visible } = useBulk();
  if (!visible) return null;
  return (
    <label className="-m-2.5 inline-flex size-11 cursor-pointer items-center justify-center">
      <input type="checkbox" className={box} checked={selected.has(id)} onChange={() => toggle(id)} aria-label={`Pilih ${label}`} />
    </label>
  );
}

export function SelectAll({ ids, label = "semua" }: { ids: string[]; label?: string }) {
  const { selected, setMany, visible } = useBulk();
  const count = ids.filter((id) => selected.has(id)).length;
  const all = ids.length > 0 && count === ids.length;
  if (!visible) return null;
  return (
    <label className="-m-2.5 inline-flex size-11 cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        className={box}
        checked={all}
        ref={(el) => {
          if (el) el.indeterminate = count > 0 && !all;
        }}
        onChange={() => setMany(ids, !all)}
        aria-label={`Pilih ${label}`}
      />
    </label>
  );
}

/** Only rendered in toggleMode; switches the row checkboxes on and off. */
export function SelectToggle() {
  const { toggleMode, visible, setActive } = useBulk();
  if (!toggleMode) return null;
  return (
    <Button variant="secondary" aria-pressed={visible} onClick={() => setActive(!visible)}>
      {visible ? "Selesai memilih" : "Pilih beberapa"}
    </Button>
  );
}

export function BulkBar() {
  const { entity, noun, selected, clear } = useBulk();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  if (selected.size === 0) return null;

  return (
    <>
      <div role="region" aria-label="Aksi untuk data terpilih" className="sticky top-2 z-20 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-line-strong bg-surface px-4 py-2 shadow-sm">
        <p className="num text-sm font-medium" aria-live="polite">
          {selected.size} {noun} dipilih
        </p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={clear}>
            Batal pilih
          </Button>
          <Button variant="danger" size="sm" onClick={() => { setError(null); setOpen(true); }}>
            <Trash2 className="size-4" aria-hidden /> Hapus terpilih
          </Button>
        </div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={`Hapus ${selected.size} ${noun}?`}>
        <p className="text-sm text-muted">Data yang dihapus tidak bisa dikembalikan.</p>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Batal
          </Button>
          <Button
            variant="danger"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await bulkDeleteAction(entity, [...selected]);
                if (!res.ok) return setError(res.message);
                setOpen(false);
                clear();
                router.refresh();
              })
            }
          >
            {pending ? "Menghapus…" : `Hapus ${selected.size} ${noun}`}
          </Button>
        </div>
      </Modal>
    </>
  );
}

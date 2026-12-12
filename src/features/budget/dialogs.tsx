"use client";

import { ActionForm } from "@/components/ui/action-form";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { MoneyField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { FormActions, FormMessage, SubmitButton } from "@/components/ui/form-bits";
import { useActionModal } from "@/components/shared/use-action-modal";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { EditButton } from "@/components/shared/edit-button";
import { saveCategoryAction, saveTransactionAction, updateTotalBudgetAction, deleteCategoryAction, deleteTransactionAction } from "@/server/actions/budget";
import { enumOptions, txStatusLabel, txTypeLabel } from "@/lib/labels";
import { toDateInput } from "@/lib/format";

type Opt = { id: string; name: string };
const money = (n: number | null | undefined) => (n == null ? "" : n.toLocaleString("id-ID"));

export function TotalBudgetDialog({ value }: { value: number | null }) {
  const m = useActionModal(updateTotalBudgetAction);
  return (
    <>
      <Button variant="secondary" onClick={m.show}>
        {value == null ? "Isi total anggaran" : "Ubah total anggaran"}
      </Button>
      <Modal open={m.open} onClose={m.close} title="Total anggaran" description="Batas dana keseluruhan. Sisa anggaran dihitung dari angka ini dikurangi pengeluaran yang sudah dibayar.">
        <ActionForm key={m.formKey} action={m.formAction} className="flex flex-col gap-4" noValidate>
          <MoneyField label="Total anggaran (Rp)" name="totalBudget" defaultValue={money(value)} error={m.state.fieldErrors?.totalBudget} autoFocus />
          <FormMessage state={m.state} />
          <FormActions onCancel={m.close}>
            <SubmitButton>Simpan</SubmitButton>
          </FormActions>
        </ActionForm>
      </Modal>
    </>
  );
}

export type CategoryValues = { id: string; name: string; description: string | null; plannedAmount: number; txCount: number };

export function CategoryDialog({ category }: { category?: CategoryValues }) {
  const m = useActionModal(saveCategoryAction);
  const fe = m.state.fieldErrors ?? {};
  return (
    <>
      {category ? (
        <button type="button" onClick={m.show} className="text-left font-medium hover:text-accent hover:underline underline-offset-4">
          {category.name}
        </button>
      ) : (
        <Button variant="secondary" onClick={m.show}>
          <Plus className="size-4" aria-hidden /> Kategori
        </Button>
      )}
      <Modal open={m.open} onClose={m.close} title={category ? "Ubah kategori" : "Kategori baru"}>
        <ActionForm key={m.formKey} action={m.formAction} className="flex flex-col gap-4" noValidate>
          {category ? <input type="hidden" name="id" value={category.id} /> : null}
          <TextField label="Nama kategori" name="name" defaultValue={category?.name} error={fe.name} required autoFocus />
          <MoneyField label="Rencana anggaran (Rp)" name="plannedAmount" defaultValue={money(category?.plannedAmount ?? 0)} error={fe.plannedAmount} />
          <TextAreaField label="Keterangan" name="description" defaultValue={category?.description ?? ""} rows={2} />
          <FormMessage state={m.state} />
          <FormActions onCancel={m.close}>
            <SubmitButton>Simpan kategori</SubmitButton>
          </FormActions>
        </ActionForm>
        {category ? (
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-[13px] text-muted">{category.txCount} transaksi tetap tersimpan tanpa kategori.</p>
            <ConfirmAction action={deleteCategoryAction} id={category.id} label="Hapus" title={`Hapus kategori ${category.name}?`} body="Transaksi di dalamnya tidak ikut terhapus, hanya kehilangan kategori." />
          </div>
        ) : null}
      </Modal>
    </>
  );
}

export type TxValues = {
  id: string;
  title: string;
  description: string | null;
  type: string;
  status: string;
  amount: number;
  categoryId: string | null;
  vendorId: string | null;
  dueDate: string | null;
  paidAt: string | null;
  paymentMethod: string | null;
  referenceNumber: string | null;
  budgetAmount: number | null;
  billedAmount: number | null;
  dpAmount: number | null;
};

export function TransactionDialog({
  tx,
  categories,
  vendors,
  defaults,
  trigger = "button",
  label,
}: {
  tx?: TxValues;
  categories: Opt[];
  vendors: Opt[];
  defaults?: Partial<TxValues>;
  /** button: primary add; add: small add (inside a category); title: title link; icon: pencil. */
  trigger?: "button" | "add" | "title" | "icon";
  label?: string;
}) {
  const m = useActionModal(saveTransactionAction);
  const fe = m.state.fieldErrors ?? {};
  const v = { ...defaults, ...tx };
  return (
    <>
      {trigger === "title" && tx ? (
        <button type="button" onClick={m.show} className="text-left font-medium hover:text-accent hover:underline underline-offset-4">
          {tx.title}
        </button>
      ) : trigger === "icon" && tx ? (
        <EditButton onClick={m.show} label={tx.title} />
      ) : trigger === "add" ? (
        <Button variant="secondary" size="sm" onClick={m.show}>
          <Plus className="size-4" aria-hidden /> {label ?? "Tambah"}
        </Button>
      ) : (
        <Button onClick={m.show}>
          <Plus className="size-4" aria-hidden /> {label ?? "Catat transaksi"}
        </Button>
      )}
      <Modal open={m.open} onClose={m.close} title={tx ? "Ubah transaksi" : "Catat transaksi"} description="DP, cicilan, pelunasan, atau pengeluaran lain. Hanya nominal transaksi berstatus Dibayar yang mengurangi sisa anggaran; anggaran, tagihan, dan DP adalah catatan." wide>
        <ActionForm key={m.formKey} action={m.formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
          {tx ? <input type="hidden" name="id" value={tx.id} /> : null}
          <TextField label="Judul" name="title" defaultValue={v.title} placeholder="Contoh: DP paket all-in" error={fe.title} required className="sm:col-span-2" autoFocus />
          <MoneyField label="Nominal anggaran (Rp)" name="budgetAmount" defaultValue={money(v.budgetAmount)} error={fe.budgetAmount} hint="Rencana dana untuk item ini." />
          <MoneyField label="Nominal tagihan (Rp)" name="billedAmount" defaultValue={money(v.billedAmount)} error={fe.billedAmount} hint="Total tagihan dari vendor." />
          <MoneyField label="Nominal DP (Rp)" name="dpAmount" defaultValue={money(v.dpAmount)} error={fe.dpAmount} hint="Uang muka yang disepakati." />
          <MoneyField label="Nominal transaksi (Rp)" name="amount" defaultValue={money(v.amount)} error={fe.amount} required hint="Jumlah yang dibayar atau akan dibayar." />
          <SelectField label="Status" name="status" options={enumOptions(txStatusLabel)} defaultValue={v.status ?? "PLANNED"} />
          <SelectField label="Kategori" name="categoryId" options={categories.map((c) => ({ value: c.id, label: c.name }))} placeholder="Tanpa kategori" defaultValue={v.categoryId ?? ""} />
          <SelectField label="Vendor" name="vendorId" options={vendors.map((c) => ({ value: c.id, label: c.name }))} placeholder="Bukan pembayaran vendor" defaultValue={v.vendorId ?? ""} />
          <TextField label="Jatuh tempo" name="dueDate" type="date" defaultValue={toDateInput(v.dueDate)} error={fe.dueDate} />
          <TextField label="Tanggal bayar" name="paidAt" type="date" defaultValue={toDateInput(v.paidAt)} hint="Kosongkan untuk hari ini bila status Dibayar." error={fe.paidAt} />
          <TextField label="Metode bayar" name="paymentMethod" defaultValue={v.paymentMethod ?? ""} placeholder="Transfer, tunai, e-wallet" />
          <TextField label="No. referensi" name="referenceNumber" defaultValue={v.referenceNumber ?? ""} />
          <SelectField label="Jenis" name="type" options={enumOptions(txTypeLabel)} defaultValue={v.type ?? "EXPENSE"} hint="Pemasukan untuk dana dari keluarga atau hadiah." />
          <TextAreaField label="Keterangan" name="description" defaultValue={v.description ?? ""} rows={2} className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <FormMessage state={m.state} />
            <FormActions onCancel={m.close}>
              <SubmitButton>Simpan transaksi</SubmitButton>
            </FormActions>
          </div>
        </ActionForm>
        {tx ? (
          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-[13px] text-muted">Hapus hanya bila salah catat.</p>
            <ConfirmAction action={deleteTransactionAction} id={tx.id} label="Hapus" title="Hapus transaksi ini?" body={<>“{tx.title}” akan hilang dari riwayat keuangan.</>} />
          </div>
        ) : null}
      </Modal>
    </>
  );
}

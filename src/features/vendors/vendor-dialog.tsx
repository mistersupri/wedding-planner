"use client";

import { ActionForm } from "@/components/ui/action-form";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { MoneyField, SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { FormActions, FormMessage, SubmitButton } from "@/components/ui/form-bits";
import { useActionModal } from "@/components/shared/use-action-modal";
import { EditButton } from "@/components/shared/edit-button";
import { saveVendorAction } from "@/server/actions/vendors";
import { enumOptions, vendorStatusLabel } from "@/lib/labels";
import { toDateInput } from "@/lib/format";

export type VendorValues = {
  id: string;
  name: string;
  category: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  packageName: string | null;
  agreedPrice: number | null;
  status: string;
  contractDate: string | null;
  notes: string | null;
};

export function VendorDialog({ vendor, categories, trigger = "button" }: { vendor?: VendorValues; categories: string[]; trigger?: "button" | "icon" }) {
  const m = useActionModal(saveVendorAction);
  const fe = m.state.fieldErrors ?? {};
  return (
    <>
      {vendor && trigger === "icon" ? (
        <EditButton onClick={m.show} label={vendor.name} />
      ) : (
        <Button variant={vendor ? "secondary" : "primary"} onClick={m.show}>
          {vendor ? (
            "Ubah data vendor"
          ) : (
            <>
              <Plus className="size-4" aria-hidden /> Tambah vendor
            </>
          )}
        </Button>
      )}
      <Modal open={m.open} onClose={m.close} title={vendor ? `Ubah ${vendor.name}` : "Vendor baru"} wide>
        <ActionForm key={m.formKey} action={m.formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
          {vendor ? <input type="hidden" name="id" value={vendor.id} /> : null}
          <TextField label="Nama vendor" name="name" defaultValue={vendor?.name} error={fe.name} required autoFocus />
          <TextField label="Kategori" name="category" defaultValue={vendor?.category} error={fe.category} required list="vendor-categories" hint="Misal: Katering, Dokumentasi, Souvenir" />
          <datalist id="vendor-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <SelectField label="Status" name="status" options={enumOptions(vendorStatusLabel)} defaultValue={vendor?.status ?? "PROSPECT"} />
          <MoneyField label="Harga kesepakatan (Rp)" name="agreedPrice" defaultValue={vendor?.agreedPrice?.toLocaleString("id-ID") ?? ""} error={fe.agreedPrice} />
          <TextField label="Paket" name="packageName" defaultValue={vendor?.packageName ?? ""} className="sm:col-span-2" />
          <TextField label="Nama kontak" name="contactName" defaultValue={vendor?.contactName ?? ""} />
          <TextField label="No. HP / WhatsApp" name="phone" type="tel" defaultValue={vendor?.phone ?? ""} />
          <TextField label="Instagram" name="instagram" defaultValue={vendor?.instagram ?? ""} placeholder="tanpa @" />
          <TextField label="Email" name="email" type="email" defaultValue={vendor?.email ?? ""} error={fe.email} />
          <TextField label="Website" name="website" defaultValue={vendor?.website ?? ""} />
          <TextField label="Tanggal kontrak" name="contractDate" type="date" defaultValue={toDateInput(vendor?.contractDate)} />
          <TextAreaField label="Catatan" name="notes" defaultValue={vendor?.notes ?? ""} className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <FormMessage state={m.state} />
            <FormActions onCancel={m.close}>
              <SubmitButton>Simpan vendor</SubmitButton>
            </FormActions>
          </div>
        </ActionForm>
      </Modal>
    </>
  );
}

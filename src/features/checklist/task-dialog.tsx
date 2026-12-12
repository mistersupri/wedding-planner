"use client";

import { ActionForm } from "@/components/ui/action-form";
import { useActionState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { SelectField, TextAreaField, TextField } from "@/components/ui/field";
import { FormActions, FormMessage, SubmitButton } from "@/components/ui/form-bits";
import { useActionModal } from "@/components/shared/use-action-modal";
import { ConfirmAction } from "@/components/shared/confirm-action";
import { EditButton } from "@/components/shared/edit-button";
import { saveTaskAction, deleteTaskAction, createReminderAction } from "@/server/actions/tasks";
import { enumOptions, taskCategoryLabel, taskPriorityLabel, taskStatusLabel } from "@/lib/labels";
import { initialState } from "@/lib/action-result";
import { toDateInput } from "@/lib/format";

export type TaskValues = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  status: string;
  priority: string;
  dueDate: string | null;
  assigneeId: string | null;
};

type Member = { id: string; name: string };

export function TaskDialog({ task, members, triggerLabel }: { task?: TaskValues; members: Member[]; triggerLabel?: string }) {
  const m = useActionModal(saveTaskAction);
  const fe = m.state.fieldErrors ?? {};
  return (
    <>
      {task ? (
        <div className="flex items-start justify-between gap-2">
          <button type="button" onClick={m.show} className="text-left text-sm leading-snug font-medium hover:text-accent hover:underline underline-offset-4">
            {task.title}
          </button>
          <EditButton onClick={m.show} label={task.title} />
        </div>
      ) : (
        <Button onClick={m.show}>
          <Plus className="size-4" aria-hidden />
          {triggerLabel ?? "Tambah tugas"}
        </Button>
      )}
      <Modal open={m.open} onClose={m.close} title={task ? "Ubah tugas" : "Tugas baru"} wide>
        <ActionForm key={m.formKey} action={m.formAction} className="grid gap-4 sm:grid-cols-2" noValidate>
          {task ? <input type="hidden" name="id" value={task.id} /> : null}
          <TextField label="Judul" name="title" defaultValue={task?.title} required error={fe.title} className="sm:col-span-2" autoFocus />
          <SelectField label="Kategori" name="category" options={enumOptions(taskCategoryLabel)} defaultValue={task?.category ?? "OTHER"} error={fe.category} />
          <SelectField label="PIC" name="assigneeId" options={members.map((x) => ({ value: x.id, label: x.name }))} placeholder="Belum ditentukan" defaultValue={task?.assigneeId ?? ""} />
          <SelectField label="Prioritas" name="priority" options={enumOptions(taskPriorityLabel)} defaultValue={task?.priority ?? "MEDIUM"} />
          <SelectField label="Status" name="status" options={enumOptions(taskStatusLabel)} defaultValue={task?.status ?? "TODO"} />
          <TextField label="Tenggat" name="dueDate" type="date" defaultValue={toDateInput(task?.dueDate)} error={fe.dueDate} />
          <TextAreaField label="Catatan" name="description" defaultValue={task?.description ?? ""} className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <FormMessage state={m.state} />
            <FormActions onCancel={m.close}>
              <SubmitButton>{task ? "Simpan perubahan" : "Tambah tugas"}</SubmitButton>
            </FormActions>
          </div>
        </ActionForm>
        {task ? (
          <div className="mt-6 flex flex-col gap-4 border-t border-line pt-5">
            <ReminderForm taskId={task.id} title={task.title} defaultDate={task.dueDate} />
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] text-muted">Tugas yang dihapus tidak bisa dikembalikan.</p>
              <ConfirmAction action={deleteTaskAction} id={task.id} label="Hapus tugas" title="Hapus tugas ini?" body={<>“{task.title}” akan dihapus dari checklist.</>} />
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

function ReminderForm({ taskId, title, defaultDate }: { taskId: string; title: string; defaultDate: string | null }) {
  const [state, action] = useActionState(createReminderAction, initialState);
  return (
    <ActionForm action={action} className="flex flex-col gap-2">
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="title" value={title} />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <TextField label="Ingatkan saya pada" name="remindAt" type="date" defaultValue={toDateInput(defaultDate)} error={state.fieldErrors?.remindAt} className="sm:flex-1" />
        <SubmitButton variant="secondary" pendingLabel="Memasang…">
          Pasang pengingat
        </SubmitButton>
      </div>
      <FormMessage state={state} />
    </ActionForm>
  );
}

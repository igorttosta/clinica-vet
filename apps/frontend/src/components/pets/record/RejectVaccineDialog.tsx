"use client";

import { Field } from "./Field";
import { FormBody, FormDialog } from "./FormDialog";
import { useRecordForm } from "./useRecordForm";

interface Props {
  open: boolean;
  vaccineName?: string;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}

export function RejectVaccineDialog({ open, ...rest }: Props) {
  return (
    <FormDialog open={open} onClose={rest.onClose}>
      <RejectForm {...rest} />
    </FormDialog>
  );
}

function RejectForm({
  vaccineName,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open">) {
  const form = useRecordForm({ reason: "" }, (values) => ({
    reason: values.reason.trim() ? undefined : "Informe o motivo da recusa.",
  }));

  return (
    <FormBody
      title="Recusar vacina"
      subtitle={vaccineName}
      submitLabel="Recusar"
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(() => onSubmit(form.values.reason.trim()))}
      onClose={onClose}
    >
      <Field
        label="Motivo"
        value={form.values.reason}
        onChange={(v) => form.set("reason", v)}
        error={form.error("reason")}
        helperText="A recepção vê o motivo e pode corrigir e reenviar. O tutor não vê a vacina recusada."
        multiline
        rows={2}
        maxLength={300}
        required
        autoFocus
      />
    </FormBody>
  );
}

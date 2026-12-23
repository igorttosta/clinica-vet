"use client";

import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import Switch from "@mui/material/Switch";
import type { PetCondition, PetConditionInput } from "shared-types";
import { pastDateError, todayDateOnly } from "@/lib/clinical";
import { emptyToNull, Field } from "./Field";
import { FormBody, FormDialog } from "./FormDialog";
import { useRecordForm } from "./useRecordForm";

interface Props {
  open: boolean;
  record: PetCondition | null; // null = cadastrar
  petName: string;
  birthDate: string | null;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: PetConditionInput) => void;
  onClose: () => void;
}

export function ConditionDialog({ open, ...rest }: Props) {
  return (
    <FormDialog open={open} onClose={rest.onClose}>
      <ConditionForm {...rest} />
    </FormDialog>
  );
}

function ConditionForm({
  record,
  petName,
  birthDate,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open">) {
  const form = useRecordForm(
    {
      description: record?.description ?? "",
      diagnosedOn: record?.diagnosedOn ?? "",
      notes: record?.notes ?? "",
      active: record?.active ?? true,
    },
    (values) => ({
      description: values.description.trim() ? undefined : "Informe a condição clínica.",
      diagnosedOn: pastDateError(values.diagnosedOn, birthDate),
    })
  );

  const send = () =>
    onSubmit({
      description: form.values.description.trim(),
      diagnosedOn: form.values.diagnosedOn || null,
      notes: emptyToNull(form.values.notes),
      active: form.values.active,
    });

  return (
    <FormBody
      title={record ? "Editar condição clínica" : "Registrar condição clínica"}
      subtitle={petName}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        label="Condição, doença ou antecedente"
        value={form.values.description}
        onChange={(v) => form.set("description", v)}
        error={form.error("description")}
        maxLength={250}
        required
        autoFocus
      />
      <Field
        size={6}
        type="date"
        label="Data do diagnóstico"
        value={form.values.diagnosedOn}
        onChange={(v) => form.set("diagnosedOn", v)}
        error={form.error("diagnosedOn")}
        min={birthDate ?? undefined}
        max={todayDateOnly()}
      />
      <Field
        label="Observações"
        value={form.values.notes}
        onChange={(v) => form.set("notes", v)}
        multiline
        rows={2}
        maxLength={2000}
      />
      {record && (
        <Grid size={12}>
          <FormControlLabel
            control={
              <Switch
                checked={form.values.active}
                onChange={(event) => form.set("active", event.target.checked)}
              />
            }
            label="Condição ativa (desligue quando for resolvida)"
          />
        </Grid>
      )}
    </FormBody>
  );
}

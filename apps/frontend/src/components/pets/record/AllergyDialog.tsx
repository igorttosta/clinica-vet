"use client";

import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import type { AllergySeverity, PetAllergy, PetAllergyInput } from "shared-types";
import { SEVERITY } from "@/lib/clinical";
import { emptyToNull, Field } from "./Field";
import { FormBody, FormDialog } from "./FormDialog";
import { useRecordForm } from "./useRecordForm";

interface Props {
  open: boolean;
  record: PetAllergy | null; // null = cadastrar
  petName: string;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: PetAllergyInput) => void;
  onClose: () => void;
}

export function AllergyDialog({ open, ...rest }: Props) {
  return (
    <FormDialog open={open} onClose={rest.onClose}>
      <AllergyForm {...rest} />
    </FormDialog>
  );
}

function AllergyForm({
  record,
  petName,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open">) {
  const form = useRecordForm(
    {
      description: record?.description ?? "",
      severity: record?.severity ?? "",
      notes: record?.notes ?? "",
      active: record?.active ?? true,
    },
    (values) => ({
      description: values.description.trim() ? undefined : "Informe a alergia ou sensibilidade.",
    })
  );

  const send = () =>
    onSubmit({
      description: form.values.description.trim(),
      severity: (form.values.severity || null) as AllergySeverity | null,
      notes: emptyToNull(form.values.notes),
      active: form.values.active,
    });

  return (
    <FormBody
      title={record ? "Editar alergia" : "Registrar alergia"}
      subtitle={petName}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        label="Alergia ou sensibilidade"
        value={form.values.description}
        onChange={(v) => form.set("description", v)}
        error={form.error("description")}
        maxLength={250}
        required
        autoFocus
      />
      <Field
        select
        size={6}
        label="Gravidade"
        value={form.values.severity}
        onChange={(v) => form.set("severity", v)}
      >
        <MenuItem value="">Não informada</MenuItem>
        {(Object.keys(SEVERITY) as AllergySeverity[]).map((key) => (
          <MenuItem key={key} value={key}>
            {SEVERITY[key].label}
          </MenuItem>
        ))}
      </Field>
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
            label="Alergia ativa (desligue quando deixar de valer)"
          />
        </Grid>
      )}
    </FormBody>
  );
}

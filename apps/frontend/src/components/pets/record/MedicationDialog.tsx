"use client";

import MenuItem from "@mui/material/MenuItem";
import type { PetMedication, PetMedicationInput, PetProfile } from "shared-types";
import { useMedicationCatalog } from "@/hooks/useClinical";
import type { VeterinarianOptions } from "@/hooks/useVeterinarians";
import { pastDateError, todayDateOnly } from "@/lib/clinical";
import { emptyToNull, Field } from "./Field";
import { FormBody, FormDialog } from "./FormDialog";
import { useRecordForm } from "./useRecordForm";
import {
  initialVeterinarianId,
  VeterinarianField,
  WithVeterinarians,
} from "./VeterinarianField";

interface Props {
  open: boolean;
  record: PetMedication | null; // null = registrar novo tratamento
  pet: Pick<PetProfile, "name" | "birthDate">;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: PetMedicationInput) => void;
  onClose: () => void;
}

export function MedicationDialog({ open, ...rest }: Props) {
  return (
    <FormDialog open={open} onClose={rest.onClose}>
      <WithVeterinarians onClose={rest.onClose}>
        {(options) => <MedicationForm options={options} {...rest} />}
      </WithVeterinarians>
    </FormDialog>
  );
}

function MedicationForm({
  options,
  record,
  pet,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open"> & { options: VeterinarianOptions }) {
  const catalog = useMedicationCatalog();
  // Enquanto o catálogo carrega, a edição mostra o medicamento do próprio registro.
  // Desativados saem das opções, menos o que o registro já usa.
  const medications =
    catalog.data?.filter((m) => m.active || m.id === record?.medication.id) ??
    (record ? [record.medication] : []);

  const form = useRecordForm(
    {
      medicationId: record?.medication.id ?? "",
      veterinarianId: initialVeterinarianId(options, record?.veterinarian, !!record),
      dosage: record?.dosage ?? "",
      frequency: record?.frequency ?? "",
      route: record?.route ?? "",
      startedOn: record?.startedOn ?? todayDateOnly(),
      endedOn: record?.endedOn ?? "",
      instructions: record?.instructions ?? "",
    },
    (values) => ({
      medicationId: values.medicationId ? undefined : "Escolha o medicamento.",
      startedOn: pastDateError(values.startedOn, pet.birthDate),
      endedOn:
        values.endedOn && values.startedOn && values.endedOn < values.startedOn
          ? "O término não pode ser antes do início."
          : undefined,
    })
  );

  const send = () =>
    onSubmit({
      medicationId: form.values.medicationId,
      veterinarianId: form.values.veterinarianId || null,
      dosage: emptyToNull(form.values.dosage),
      frequency: emptyToNull(form.values.frequency),
      route: emptyToNull(form.values.route),
      startedOn: form.values.startedOn || null,
      endedOn: form.values.endedOn || null,
      instructions: emptyToNull(form.values.instructions),
    });

  return (
    <FormBody
      title={record ? "Editar tratamento" : "Registrar tratamento"}
      subtitle={pet.name}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        select
        label="Medicamento"
        value={form.values.medicationId}
        onChange={(v) => form.set("medicationId", v)}
        error={form.error("medicationId")}
        helperText={
          catalog.isError ? "Não foi possível carregar o catálogo de medicamentos." : undefined
        }
        required
        autoFocus
      >
        {medications.map((medication) => (
          <MenuItem key={medication.id} value={medication.id}>
            {medication.name}
          </MenuItem>
        ))}
      </Field>

      <VeterinarianField
        options={options}
        value={form.values.veterinarianId}
        onChange={(v) => form.set("veterinarianId", v)}
        label="Prescrito por"
        noneLabel="Prescrito fora da clínica"
      />

      <Field
        size={6}
        label="Dose"
        value={form.values.dosage}
        onChange={(v) => form.set("dosage", v)}
        helperText="Ex.: 1 comprimido, 0,1 mg/kg"
        maxLength={100}
      />
      <Field
        size={6}
        label="Frequência"
        value={form.values.frequency}
        onChange={(v) => form.set("frequency", v)}
        helperText="Ex.: 2 vezes ao dia"
        maxLength={100}
      />
      <Field
        label="Via de administração"
        value={form.values.route}
        onChange={(v) => form.set("route", v)}
        helperText="Ex.: via oral, tópica, injetável"
        maxLength={80}
      />
      <Field
        size={6}
        type="date"
        label="Início"
        value={form.values.startedOn}
        onChange={(v) => form.set("startedOn", v)}
        error={form.error("startedOn")}
        min={pet.birthDate ?? undefined}
        max={todayDateOnly()}
      />
      <Field
        size={6}
        type="date"
        label="Término"
        value={form.values.endedOn}
        onChange={(v) => form.set("endedOn", v)}
        error={form.error("endedOn")}
        helperText={form.error("endedOn") ? undefined : "Em branco = uso contínuo"}
        min={form.values.startedOn || undefined}
      />
      <Field
        label="Orientações ao tutor"
        value={form.values.instructions}
        onChange={(v) => form.set("instructions", v)}
        multiline
        rows={2}
        maxLength={2000}
      />
    </FormBody>
  );
}

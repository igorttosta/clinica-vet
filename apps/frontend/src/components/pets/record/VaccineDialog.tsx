"use client";

import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import type { PetProfile, PetVaccine, PetVaccineInput, Vaccine } from "shared-types";
import { useVaccineCatalog } from "@/hooks/useClinical";
import { pastDateError, todayDateOnly } from "@/lib/clinical";
import { emptyToNull, Field, FormSection } from "./Field";
import { FormBody, FormDialog } from "./FormDialog";
import { useRecordForm } from "./useRecordForm";
import {
  initialVeterinarianId,
  VeterinarianField,
  WithVeterinarians,
} from "./VeterinarianField";
import type { VeterinarianOptions } from "@/hooks/useVeterinarians";

interface Props {
  open: boolean;
  record: PetVaccine | null; // null = registrar nova aplicação
  pet: Pick<PetProfile, "name" | "speciesId" | "birthDate">;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: PetVaccineInput) => void;
  onClose: () => void;
}

export function VaccineDialog({ open, ...rest }: Props) {
  return (
    <FormDialog open={open} onClose={rest.onClose}>
      <WithVeterinarians onClose={rest.onClose}>
        {(options) => <VaccineForm options={options} {...rest} />}
      </WithVeterinarians>
    </FormDialog>
  );
}

function VaccineForm({
  options,
  record,
  pet,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open"> & { options: VeterinarianOptions }) {
  const catalog = useVaccineCatalog();

  // Só as vacinas indicadas para a espécie do pet. Enquanto o catálogo carrega, a edição
  // mostra a vacina do próprio registro, para o campo nunca ficar com valor fora das opções.
  const vaccines: Pick<Vaccine, "id" | "name" | "defaultManufacturer">[] =
    catalog.data?.filter((v) => v.speciesId === null || v.speciesId === pet.speciesId) ??
    (record ? [{ ...record.vaccine, defaultManufacturer: null }] : []);

  const form = useRecordForm(
    {
      vaccineId: record?.vaccine.id ?? "",
      outsideClinic: record?.outsideClinic ?? false,
      // Mesmo ao editar uma vacina de fora, já deixa um veterinário pronto caso passe a ser da clínica.
      veterinarianId: record?.veterinarian?.id ?? initialVeterinarianId(options, null, false),
      outsideProvider: record?.outsideProvider ?? "",
      appliedOn: record?.appliedOn ?? todayDateOnly(),
      doseNumber: record?.doseNumber?.toString() ?? "",
      nextDoseOn: record?.nextDoseOn ?? "",
      batch: record?.batch ?? "",
      manufacturer: record?.manufacturer ?? "",
      batchExpiresOn: record?.batchExpiresOn ?? "",
      applicationSite: record?.applicationSite ?? "",
      notes: record?.notes ?? "",
    },
    (values) => {
      const dose = values.doseNumber ? Number(values.doseNumber) : null;
      return {
        vaccineId: values.vaccineId ? undefined : "Escolha a vacina.",
        veterinarianId:
          !values.outsideClinic && !values.veterinarianId
            ? "Escolha o veterinário que aplicou."
            : undefined,
        appliedOn: pastDateError(values.appliedOn, pet.birthDate, true),
        doseNumber:
          dose !== null && (!Number.isInteger(dose) || dose < 1 || dose > 20)
            ? "Informe um número de 1 a 20."
            : undefined,
        nextDoseOn:
          values.nextDoseOn && values.appliedOn && values.nextDoseOn <= values.appliedOn
            ? "Deve ser depois da aplicação."
            : undefined,
        batchExpiresOn:
          values.batchExpiresOn && values.appliedOn && values.batchExpiresOn < values.appliedOn
            ? "O lote estava vencido na aplicação."
            : undefined,
      };
    }
  );

  const handleVaccineChange = (vaccineId: string) => {
    form.set("vaccineId", vaccineId);
    // Sugere o fabricante da vacina, sem sobrescrever o que a pessoa já digitou.
    const manufacturer = vaccines.find((v) => v.id === vaccineId)?.defaultManufacturer;
    if (!form.values.manufacturer && manufacturer) form.set("manufacturer", manufacturer);
  };

  const send = () =>
    onSubmit({
      vaccineId: form.values.vaccineId,
      outsideClinic: form.values.outsideClinic,
      veterinarianId: form.values.outsideClinic ? null : form.values.veterinarianId || null,
      outsideProvider: form.values.outsideClinic ? emptyToNull(form.values.outsideProvider) : null,
      appliedOn: form.values.appliedOn,
      nextDoseOn: form.values.nextDoseOn || null,
      doseNumber: form.values.doseNumber ? Number(form.values.doseNumber) : null,
      batch: emptyToNull(form.values.batch),
      manufacturer: emptyToNull(form.values.manufacturer),
      batchExpiresOn: form.values.batchExpiresOn || null,
      applicationSite: emptyToNull(form.values.applicationSite),
      notes: emptyToNull(form.values.notes),
    });

  return (
    <FormBody
      title={record ? "Editar vacina" : "Registrar vacina"}
      subtitle={pet.name}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        select
        label="Vacina"
        value={form.values.vaccineId}
        onChange={handleVaccineChange}
        error={form.error("vaccineId")}
        helperText={catalog.isError ? "Não foi possível carregar o catálogo de vacinas." : undefined}
        required
        autoFocus
      >
        {vaccines.map((vaccine) => (
          <MenuItem key={vaccine.id} value={vaccine.id}>
            {vaccine.name}
          </MenuItem>
        ))}
      </Field>

      <Grid size={12}>
        <FormControlLabel
          control={
            <Switch
              checked={form.values.outsideClinic}
              onChange={(event) => form.set("outsideClinic", event.target.checked)}
            />
          }
          label="Aplicada fora desta clínica"
        />
        <FormHelperText sx={{ mt: -0.5, ml: 0 }}>
          Para completar o histórico com vacinas de outra clínica (ex.: da caderneta do tutor).
        </FormHelperText>
      </Grid>

      {form.values.outsideClinic ? (
        <Field
          label="Quem aplicou"
          value={form.values.outsideProvider}
          onChange={(v) => form.set("outsideProvider", v)}
          helperText="Clínica ou veterinário que aplicou. Opcional."
          maxLength={150}
        />
      ) : (
        <VeterinarianField
          options={options}
          value={form.values.veterinarianId}
          onChange={(v) => form.set("veterinarianId", v)}
          error={form.error("veterinarianId")}
          label="Aplicada por"
        />
      )}

      <Field
        size={6}
        type="date"
        label="Data da aplicação"
        value={form.values.appliedOn}
        onChange={(v) => form.set("appliedOn", v)}
        error={form.error("appliedOn")}
        min={pet.birthDate ?? undefined}
        max={todayDateOnly()}
        required
      />
      <Field
        size={6}
        label="Dose"
        value={form.values.doseNumber}
        onChange={(v) => form.set("doseNumber", v.replace(/\D/g, ""))}
        error={form.error("doseNumber")}
        helperText="Ex.: 1 para a primeira dose"
        inputMode="numeric"
        maxLength={2}
      />
      <Field
        size={6}
        type="date"
        label="Próxima dose"
        value={form.values.nextDoseOn}
        onChange={(v) => form.set("nextDoseOn", v)}
        error={form.error("nextDoseOn")}
        min={form.values.appliedOn || undefined}
      />

      <FormSection>Lote</FormSection>
      <Field
        size={6}
        label="Lote"
        value={form.values.batch}
        onChange={(v) => form.set("batch", v)}
        maxLength={80}
      />
      <Field
        size={6}
        label="Fabricante"
        value={form.values.manufacturer}
        onChange={(v) => form.set("manufacturer", v)}
        maxLength={120}
      />
      <Field
        size={6}
        type="date"
        label="Validade do lote"
        value={form.values.batchExpiresOn}
        onChange={(v) => form.set("batchExpiresOn", v)}
        error={form.error("batchExpiresOn")}
      />
      <Field
        size={6}
        label="Via e região do corpo"
        value={form.values.applicationSite}
        onChange={(v) => form.set("applicationSite", v)}
        helperText="Ex.: subcutânea, região dorsal"
        maxLength={150}
      />
      <Field
        label="Observações"
        value={form.values.notes}
        onChange={(v) => form.set("notes", v)}
        multiline
        rows={2}
        maxLength={2000}
      />
    </FormBody>
  );
}

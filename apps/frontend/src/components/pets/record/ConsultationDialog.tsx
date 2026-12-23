"use client";

import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import type { Consultation, ConsultationInput, PetProfile } from "shared-types";
import type { VeterinarianOptions } from "@/hooks/useVeterinarians";
import {
  decimalToText,
  isoToLocalInput,
  localInputToIso,
  nowLocalInput,
  todayDateOnly,
} from "@/lib/clinical";
import { emptyToNull, Field, FormSection, parseDecimal } from "./Field";
import { FormBody, FormDialog } from "./FormDialog";
import { useRecordForm } from "./useRecordForm";
import {
  initialVeterinarianId,
  VeterinarianField,
  WithVeterinarians,
} from "./VeterinarianField";

interface Props {
  open: boolean;
  record: Consultation | null; // null = nova consulta
  pet: Pick<PetProfile, "name" | "birthDate">;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: ConsultationInput) => void;
  onClose: () => void;
}

export function ConsultationDialog({ open, ...rest }: Props) {
  return (
    <FormDialog open={open} onClose={rest.onClose}>
      <WithVeterinarians onClose={rest.onClose}>
        {(options) => <ConsultationForm options={options} {...rest} />}
      </WithVeterinarians>
    </FormDialog>
  );
}

const FIVE_MINUTES = 5 * 60_000;

// Número opcional dentro de limites: vazio é aceito; fora do limite devolve a mensagem.
function rangeError(text: string, min: number, max: number, message: string, integer = false) {
  const value = parseDecimal(text);
  if (value === null) return undefined;
  if (Number.isNaN(value) || value < min || value > max) return message;
  if (integer && !Number.isInteger(value)) return message;
  return undefined;
}

function ConsultationForm({
  options,
  record,
  pet,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open"> & { options: VeterinarianOptions }) {
  const form = useRecordForm(
    {
      veterinarianId: initialVeterinarianId(options, record?.veterinarian, !!record),
      consultedAt: record ? isoToLocalInput(record.consultedAt) : nowLocalInput(),
      reason: record?.reason ?? "",
      anamnesis: record?.anamnesis ?? "",
      temperature: decimalToText(record?.temperature ?? null),
      weight: decimalToText(record?.weightKg ?? null),
      heartRate: record?.heartRate?.toString() ?? "",
      respiratoryRate: record?.respiratoryRate?.toString() ?? "",
      diagnosis: record?.diagnosis ?? "",
      conduct: record?.conduct ?? "",
      returnOn: record?.returnOn ?? "",
    },
    (values) => {
      const at = Date.parse(values.consultedAt);
      let consultedAtError: string | undefined;
      if (!values.consultedAt || Number.isNaN(at)) consultedAtError = "Informe a data e a hora.";
      else if (at > Date.now() + FIVE_MINUTES) consultedAtError = "A consulta não pode estar no futuro.";
      else if (pet.birthDate && values.consultedAt.slice(0, 10) < pet.birthDate) {
        consultedAtError = "A consulta não pode ser anterior ao nascimento do pet.";
      }

      return {
        veterinarianId: values.veterinarianId ? undefined : "Escolha o veterinário responsável.",
        consultedAt: consultedAtError,
        reason: values.reason.trim() ? undefined : "Informe o motivo da consulta.",
        temperature: rangeError(values.temperature, 30, 45, "Entre 30 e 45 °C."),
        weight: rangeError(values.weight, 0.01, 500, "Entre 0,01 e 500 kg."),
        heartRate: rangeError(values.heartRate, 20, 400, "Entre 20 e 400 bpm.", true),
        respiratoryRate: rangeError(values.respiratoryRate, 5, 200, "Entre 5 e 200 mpm.", true),
        returnOn:
          values.returnOn && values.consultedAt && values.returnOn < values.consultedAt.slice(0, 10)
            ? "O retorno não pode ser antes da consulta."
            : undefined,
      };
    }
  );

  const send = () =>
    onSubmit({
      veterinarianId: form.values.veterinarianId,
      consultedAt: localInputToIso(form.values.consultedAt),
      reason: form.values.reason.trim(),
      anamnesis: emptyToNull(form.values.anamnesis),
      diagnosis: emptyToNull(form.values.diagnosis),
      conduct: emptyToNull(form.values.conduct),
      temperature: parseDecimal(form.values.temperature),
      heartRate: parseDecimal(form.values.heartRate),
      respiratoryRate: parseDecimal(form.values.respiratoryRate),
      weightKg: parseDecimal(form.values.weight),
      returnOn: form.values.returnOn || null,
    });

  return (
    <FormBody
      title={record ? "Editar consulta" : "Nova consulta"}
      subtitle={pet.name}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <VeterinarianField
        options={options}
        value={form.values.veterinarianId}
        onChange={(v) => form.set("veterinarianId", v)}
        error={form.error("veterinarianId")}
      />
      <Field
        size={6}
        type="datetime-local"
        label="Data e hora"
        value={form.values.consultedAt}
        onChange={(v) => form.set("consultedAt", v)}
        error={form.error("consultedAt")}
        max={nowLocalInput()}
        required
      />

      <Field
        label="Motivo da consulta"
        value={form.values.reason}
        onChange={(v) => form.set("reason", v)}
        error={form.error("reason")}
        maxLength={300}
        required
        autoFocus
      />
      <Field
        label="Anamnese"
        value={form.values.anamnesis}
        onChange={(v) => form.set("anamnesis", v)}
        helperText="O que o tutor relata e o histórico recente."
        multiline
        rows={3}
        maxLength={5000}
      />

      <FormSection>Sinais vitais</FormSection>
      <Field
        size={6}
        label="Peso"
        value={form.values.weight}
        onChange={(v) => form.set("weight", v)}
        error={form.error("weight")}
        unit="kg"
        inputMode="decimal"
      />
      <Field
        size={6}
        label="Temperatura"
        value={form.values.temperature}
        onChange={(v) => form.set("temperature", v)}
        error={form.error("temperature")}
        unit="°C"
        inputMode="decimal"
      />
      <Field
        size={6}
        label="Freq. cardíaca"
        value={form.values.heartRate}
        onChange={(v) => form.set("heartRate", v.replace(/\D/g, ""))}
        error={form.error("heartRate")}
        unit="bpm"
        inputMode="numeric"
        maxLength={3}
      />
      <Field
        size={6}
        label="Freq. respiratória"
        value={form.values.respiratoryRate}
        onChange={(v) => form.set("respiratoryRate", v.replace(/\D/g, ""))}
        error={form.error("respiratoryRate")}
        unit="mpm"
        inputMode="numeric"
        maxLength={3}
      />

      <FormSection>Conclusão</FormSection>
      <Field
        label="Diagnóstico"
        value={form.values.diagnosis}
        onChange={(v) => form.set("diagnosis", v)}
        multiline
        rows={2}
        maxLength={5000}
      />
      <Field
        label="Conduta"
        value={form.values.conduct}
        onChange={(v) => form.set("conduct", v)}
        helperText="Tratamento, exames pedidos e orientações."
        multiline
        rows={3}
        maxLength={5000}
      />
      <Field
        size={6}
        type="date"
        label="Retorno"
        value={form.values.returnOn}
        onChange={(v) => form.set("returnOn", v)}
        error={form.error("returnOn")}
        min={form.values.consultedAt.slice(0, 10) || todayDateOnly()}
      />

      <Grid size={12}>
        <Typography variant="caption" color="text.secondary">
          A consulta fica em andamento até ser finalizada. Depois de finalizada, só o
          administrador pode reabri-la para editar.
        </Typography>
      </Grid>
    </FormBody>
  );
}

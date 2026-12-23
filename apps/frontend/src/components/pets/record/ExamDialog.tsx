"use client";

import MenuItem from "@mui/material/MenuItem";
import type {
  ExamStatus,
  PetExam,
  PetExamInput,
  PetProfile,
} from "shared-types";
import { useExamTypeCatalog } from "@/hooks/useClinical";
import type { VeterinarianOptions } from "@/hooks/useVeterinarians";
import { EXAM_STATUS, pastDateError, todayDateOnly } from "@/lib/clinical";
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
  record: PetExam | null; // null = solicitar/registrar novo exame
  pet: Pick<PetProfile, "name" | "birthDate">;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: PetExamInput) => void;
  onClose: () => void;
}

export function ExamDialog({ open, ...rest }: Props) {
  return (
    <FormDialog open={open} onClose={rest.onClose}>
      <WithVeterinarians onClose={rest.onClose}>
        {(options) => <ExamForm options={options} {...rest} />}
      </WithVeterinarians>
    </FormDialog>
  );
}

// Realizado não volta a ser solicitado nem é cancelado; cancelado não se altera.
function statusOptions(record: PetExam | null): ExamStatus[] {
  if (!record) return ["SOLICITADO", "REALIZADO"];
  if (record.status === "REALIZADO") return ["REALIZADO"];
  return ["SOLICITADO", "REALIZADO", "CANCELADO"];
}

function ExamForm({
  options,
  record,
  pet,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open"> & { options: VeterinarianOptions }) {
  const catalog = useExamTypeCatalog();
  // Enquanto o catálogo carrega, a edição mostra o tipo do próprio registro.
  const examTypes =
    catalog.data?.filter((t) => t.active || t.id === record?.examType.id) ??
    (record ? [record.examType] : []);

  const form = useRecordForm(
    {
      examTypeId: record?.examType.id ?? "",
      veterinarianId: initialVeterinarianId(options, record?.veterinarian, !!record),
      status: (record?.status ?? "SOLICITADO") as ExamStatus,
      requestedOn: record ? (record.requestedOn ?? "") : todayDateOnly(),
      performedOn: record?.performedOn ?? "",
      laboratory: record?.laboratory ?? "",
      resultText: record?.resultText ?? "",
      notes: record?.notes ?? "",
    },
    (values) => {
      const done = values.status === "REALIZADO";
      return {
        examTypeId: values.examTypeId ? undefined : "Escolha o tipo de exame.",
        requestedOn: pastDateError(values.requestedOn, pet.birthDate),
        performedOn: done
          ? pastDateError(values.performedOn, pet.birthDate, true) ||
            (values.requestedOn && values.performedOn < values.requestedOn
              ? "A realização não pode ser antes da solicitação."
              : undefined)
          : undefined,
      };
    }
  );

  const done = form.values.status === "REALIZADO";
  const options_ = statusOptions(record);

  const handleStatusChange = (value: string) => {
    form.set("status", value as ExamStatus);
    // Ao marcar como realizado, sugere hoje como data de realização.
    if (value === "REALIZADO" && !form.values.performedOn) {
      form.set("performedOn", todayDateOnly());
    }
  };

  const send = () =>
    onSubmit({
      examTypeId: form.values.examTypeId,
      veterinarianId: form.values.veterinarianId || null,
      requestedOn: form.values.requestedOn || null,
      performedOn: done ? form.values.performedOn : null,
      laboratory: emptyToNull(form.values.laboratory),
      resultText: done ? emptyToNull(form.values.resultText) : null,
      notes: emptyToNull(form.values.notes),
      status: form.values.status,
    });

  return (
    <FormBody
      title={record ? "Editar exame" : "Registrar exame"}
      subtitle={pet.name}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        select
        label="Tipo de exame"
        value={form.values.examTypeId}
        onChange={(v) => form.set("examTypeId", v)}
        error={form.error("examTypeId")}
        helperText={
          catalog.isError ? "Não foi possível carregar os tipos de exame." : undefined
        }
        required
        autoFocus
      >
        {examTypes.map((type) => (
          <MenuItem key={type.id} value={type.id}>
            {type.name}
          </MenuItem>
        ))}
      </Field>

      <VeterinarianField
        options={options}
        value={form.values.veterinarianId}
        onChange={(v) => form.set("veterinarianId", v)}
        label="Solicitado por"
        noneLabel="Sem veterinário (exame trazido pelo tutor)"
      />

      <Field
        select
        size={6}
        label="Situação"
        value={form.values.status}
        onChange={handleStatusChange}
        disabled={options_.length === 1}
        helperText={
          form.values.status === "CANCELADO"
            ? "Um exame cancelado não pode ser alterado depois."
            : undefined
        }
      >
        {options_.map((status) => (
          <MenuItem key={status} value={status}>
            {EXAM_STATUS[status].label}
          </MenuItem>
        ))}
      </Field>
      <Field
        size={6}
        type="date"
        label="Data da solicitação"
        value={form.values.requestedOn}
        onChange={(v) => form.set("requestedOn", v)}
        error={form.error("requestedOn")}
        min={pet.birthDate ?? undefined}
        max={todayDateOnly()}
      />

      {done && (
        <>
          <Field
            size={6}
            type="date"
            label="Data da realização"
            value={form.values.performedOn}
            onChange={(v) => form.set("performedOn", v)}
            error={form.error("performedOn")}
            min={form.values.requestedOn || pet.birthDate || undefined}
            max={todayDateOnly()}
            required
          />
          <Field
            size={6}
            label="Laboratório ou local"
            value={form.values.laboratory}
            onChange={(v) => form.set("laboratory", v)}
            maxLength={150}
          />
          <Field
            label="Resultado"
            value={form.values.resultText}
            onChange={(v) => form.set("resultText", v)}
            helperText="O laudo em PDF ou imagem é anexado depois de salvar."
            multiline
            rows={3}
            maxLength={10000}
          />
        </>
      )}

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

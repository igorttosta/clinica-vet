"use client";

import type { PetWeight, PetWeightInput } from "shared-types";
import { decimalToText, pastDateError, todayDateOnly } from "@/lib/clinical";
import { Field, parseDecimal } from "./Field";
import { FormBody, FormDialog } from "./FormDialog";
import { useRecordForm } from "./useRecordForm";

interface Props {
  open: boolean;
  record: PetWeight | null; // null = registrar nova medição
  petName: string;
  birthDate: string | null;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: PetWeightInput) => void;
  onClose: () => void;
}

export function WeightDialog({ open, ...rest }: Props) {
  return (
    <FormDialog open={open} onClose={rest.onClose}>
      <WeightForm {...rest} />
    </FormDialog>
  );
}

function WeightForm({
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
      weight: decimalToText(record?.weightKg ?? null),
      measuredOn: record?.measuredOn ?? todayDateOnly(),
    },
    (values) => {
      const kg = parseDecimal(values.weight);
      return {
        weight:
          kg === null || Number.isNaN(kg) || kg <= 0 || kg > 500
            ? "Informe um peso entre 0,01 e 500 kg."
            : undefined,
        measuredOn: pastDateError(values.measuredOn, birthDate, true),
      };
    }
  );

  const send = () =>
    onSubmit({
      weightKg: parseDecimal(form.values.weight)!,
      measuredOn: form.values.measuredOn,
    });

  return (
    <FormBody
      title={record ? "Editar peso" : "Registrar peso"}
      subtitle={petName}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        size={6}
        label="Peso"
        value={form.values.weight}
        onChange={(v) => form.set("weight", v)}
        error={form.error("weight")}
        unit="kg"
        inputMode="decimal"
        required
        autoFocus
      />
      <Field
        size={6}
        type="date"
        label="Data da medição"
        value={form.values.measuredOn}
        onChange={(v) => form.set("measuredOn", v)}
        error={form.error("measuredOn")}
        min={birthDate ?? undefined}
        max={todayDateOnly()}
        required
      />
    </FormBody>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { ClinicSettings } from "shared-types";
import { ErrorState } from "@/components/common/ErrorState";
import { Field, FormSection } from "@/components/pets/record/Field";
import { useClinicSettings, useSaveClinicSettings } from "@/hooks/useAgendaConfig";
import { formatPhone, onlyDigits } from "@/lib/masks";
import { dayHoursError } from "@/lib/schedule";
import { WeekHoursEditor } from "./WeekHoursEditor";

const NUMBER_FIELDS = [
  { key: "boxCount", label: "Boxes de banho e tosa", min: 0, max: 50, unit: undefined, help: "Atendimentos de banho e tosa ao mesmo tempo, no máximo." },
  { key: "confirmationNoticeMinutes", label: "Confirmar até", min: 0, max: 2880, unit: "min antes", help: "Sem confirmação nesse prazo, a recepção é avisada e decide." },
  { key: "cancellationNoticeMinutes", label: "Cancelar pelo site até", min: 0, max: 2880, unit: "min antes", help: "Depois disso, o cancelamento é só pela recepção." },
  { key: "warningLimit", label: "Limite de advertências", min: 1, max: 20, unit: undefined, help: "Ao atingir, o cliente fica sem marcar pelo site." },
  { key: "blockDays", label: "Duração do bloqueio", min: 1, max: 365, unit: "dias", help: "Tempo sem marcar pelo site." },
  { key: "onlineMinAdvanceMinutes", label: "Antecedência mínima pelo site", min: 0, max: 10080, unit: "min", help: "Em cima da hora, só pela recepção." },
  { key: "onlineMaxAdvanceDays", label: "Marcar pelo site até", min: 1, max: 365, unit: "dias", help: "Quanto à frente o cliente enxerga a agenda." },
] as const;

type NumberKey = (typeof NUMBER_FIELDS)[number]["key"];

export function ClinicTab() {
  const query = useClinicSettings();

  if (query.isPending) {
    return (
      <Box className="flex justify-center py-10">
        <CircularProgress />
      </Box>
    );
  }
  if (query.isError) {
    return <ErrorState message="Erro ao carregar as configurações." onRetry={() => query.refetch()} />;
  }
  return <ClinicForm initial={query.data} />;
}

function ClinicForm({ initial }: { initial: ClinicSettings }) {
  const save = useSaveClinicSettings();
  const [hours, setHours] = useState(initial.openingHours);
  const [numbers, setNumbers] = useState<Record<NumberKey, string>>(
    () =>
      Object.fromEntries(NUMBER_FIELDS.map((f) => [f.key, String(initial[f.key])])) as Record<
        NumberKey,
        string
      >
  );
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [submitted, setSubmitted] = useState(false);
  const phoneError =
    phone && phone.length < 10 ? "Informe o telefone com DDD." : undefined;

  const numberError = (field: (typeof NUMBER_FIELDS)[number]) => {
    const value = Number(numbers[field.key]);
    return numbers[field.key] === "" || value < field.min || value > field.max
      ? `Informe de ${field.min} a ${field.max}.`
      : undefined;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (hours.some((d) => dayHoursError(d)) || NUMBER_FIELDS.some((f) => numberError(f))) return;
    if (phoneError) return;
    save.mutate({
      openingHours: hours,
      boxCount: Number(numbers.boxCount),
      confirmationNoticeMinutes: Number(numbers.confirmationNoticeMinutes),
      cancellationNoticeMinutes: Number(numbers.cancellationNoticeMinutes),
      warningLimit: Number(numbers.warningLimit),
      blockDays: Number(numbers.blockDays),
      onlineMinAdvanceMinutes: Number(numbers.onlineMinAdvanceMinutes),
      onlineMaxAdvanceDays: Number(numbers.onlineMaxAdvanceDays),
      phone: phone || null,
    });
  };

  return (
    <Box component="form" noValidate onSubmit={handleSubmit} className="flex flex-col gap-3">
      <Paper variant="outlined" className="p-3 sm:p-4">
        <Typography variant="h6" component="h2" gutterBottom>
          Horário de funcionamento
        </Typography>
        <WeekHoursEditor
          days={hours}
          onChange={(days) => {
            setHours(days);
            save.reset();
          }}
          showErrors={submitted}
        />
      </Paper>

      <Paper variant="outlined" className="p-3 sm:p-4">
        <Grid container spacing={2}>
          <FormSection>Capacidade e regras de agendamento</FormSection>
          {NUMBER_FIELDS.map((field) => (
            <Field
              key={field.key}
              size={6}
              label={field.label}
              value={numbers[field.key]}
              onChange={(value) => {
                setNumbers((previous) => ({ ...previous, [field.key]: value.replace(/\D/g, "") }));
                save.reset();
              }}
              error={submitted ? numberError(field) : undefined}
              helperText={field.help}
              unit={field.unit}
              inputMode="numeric"
              maxLength={5}
              required
            />
          ))}
          <Field
            size={6}
            label="Telefone da recepção"
            value={formatPhone(phone)}
            onChange={(value) => {
              setPhone(onlyDigits(value).slice(0, 11));
              save.reset();
            }}
            error={submitted ? phoneError : undefined}
            helperText="Aparece para o cliente quando ele precisa ligar."
            inputMode="numeric"
          />
        </Grid>
      </Paper>

      {save.error && <Alert severity="error">{save.error.message}</Alert>}
      {save.isSuccess && <Alert severity="success">Configurações salvas.</Alert>}

      <Button type="submit" variant="contained" loading={save.isPending} sx={{ alignSelf: "flex-end" }}>
        Salvar
      </Button>
    </Box>
  );
}

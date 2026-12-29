"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import type { ClinicSettings, MyAppointment } from "shared-types";
import { DetailLines, RecordCard } from "@/components/pets/record/RecordCard";
import { useClinic } from "@/hooks/useClinic";
import {
  clientCanCancel,
  clientCanConfirm,
  formatTime,
  isUpcoming,
  STATUS_COLORS,
  STATUS_LABELS,
} from "@/lib/appointments";
import { MINUTE } from "@/lib/availability";
import { formatDateTime } from "@/lib/format";
import { formatPhone } from "@/lib/masks";

interface Props {
  appointment: MyAppointment;
  settings: ClinicSettings | undefined;
  isConfirming: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function MyAppointmentCard({
  appointment,
  settings,
  isConfirming,
  onConfirm,
  onCancel,
}: Props) {
  const { status, petName, serviceName, startsAt } = appointment;
  const { data: clinic } = useClinic();
  const start = new Date(startsAt);
  const day = start.toLocaleDateString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "2-digit",
  });
  const when = `${day} às ${formatTime(startsAt)}`;

  const upcoming = isUpcoming(appointment);
  const open = status === "PENDENTE" || status === "CONFIRMADO";
  const waiting = upcoming && open;
  // Horário que já passou sem a clínica atualizar: não faz sentido pedir confirmação.
  const expired = !upcoming && open;
  const canConfirm = !!settings && clientCanConfirm(appointment, settings.confirmationNoticeMinutes);
  const canCancel = !!settings && clientCanCancel(appointment, settings.cancellationNoticeMinutes);

  const phone = clinic?.phone ? ` ${formatPhone(clinic.phone)}` : "";
  const confirmUntil =
    settings &&
    formatDateTime(
      new Date(start.getTime() - settings.confirmationNoticeMinutes * MINUTE).toISOString()
    );

  // Explica o que fazer quando o botão não aparece (ou até quando ele vale).
  let hint: string | null = null;
  if (waiting && settings) {
    if (status === "PENDENTE") {
      hint = canConfirm
        ? `Confirme a presença até ${confirmUntil}.`
        : `O prazo para confirmar pelo site acabou. Ligue para a clínica${phone}.`;
    }
    if (!canCancel) {
      hint = `${hint ? `${hint} ` : ""}Para cancelar agora, ligue para a clínica${hint ? "" : phone}.`;
    }
  }

  return (
    <RecordCard
      title={`${when} · ${petName}`}
      subtitle={`${serviceName} · ${appointment.professionalName}`}
      dimmed={!upcoming}
      chips={
        <Chip
          size="small"
          label={expired ? "Horário passado" : STATUS_LABELS[status]}
          color={expired ? "default" : STATUS_COLORS[status]}
        />
      }
    >
      <DetailLines
        items={[
          { label: "Seu recado", value: appointment.clientNotes },
          { label: "Motivo do cancelamento", value: appointment.cancellationReason },
        ]}
      />
      {hint && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {hint}
        </Typography>
      )}
      {(canConfirm || canCancel) && (
        <Box className="mt-2 flex flex-wrap justify-end gap-1">
          {canCancel && (
            <Button
              size="small"
              color="error"
              aria-label={`Cancelar: ${serviceName} de ${petName}, ${when}`}
              onClick={onCancel}
            >
              Cancelar
            </Button>
          )}
          {canConfirm && (
            <Button
              size="small"
              variant="contained"
              loading={isConfirming}
              aria-label={`Confirmar presença: ${serviceName} de ${petName}, ${when}`}
              onClick={onConfirm}
            >
              Confirmar presença
            </Button>
          )}
        </Box>
      )}
    </RecordCard>
  );
}

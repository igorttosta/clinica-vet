"use client";

import NextLink from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import MuiLink from "@mui/material/Link";
import type { AppointmentDetails, AppointmentStatus } from "shared-types";
import { DetailLines, RecordCard } from "@/components/pets/record/RecordCard";
import { formatTime, STATUS_COLORS, STATUS_LABELS } from "@/lib/appointments";
import { isOccupying } from "@/lib/availability";
import { formatPhone } from "@/lib/masks";

const ACTIONS: Partial<Record<AppointmentStatus, string>> = {
  CONFIRMADO: "Confirmar",
  EM_ATENDIMENTO: "Iniciar",
  CONCLUIDO: "Concluir",
  NAO_COMPARECEU: "Não compareceu",
  CANCELADO: "Cancelar",
};

interface Props {
  appointment: AppointmentDetails;
  actions: AppointmentStatus[]; // o que este usuário pode fazer agora
  overdue: boolean; // passou do prazo de confirmação
  pendingStatus?: AppointmentStatus; // ação em andamento neste cartão
  petHref?: string;
  clientHref?: string;
  onAction: (status: AppointmentStatus) => void;
}

export function AppointmentCard({
  appointment,
  actions,
  overdue,
  pendingStatus,
  petHref,
  clientHref,
  onAction,
}: Props) {
  const { petName, ownerName, ownerPhone, status } = appointment;
  const time = `${formatTime(appointment.startsAt)}–${formatTime(appointment.endsAt)}`;

  const link = (href: string | undefined, text: string) =>
    href ? (
      <MuiLink component={NextLink} href={href} color="inherit">
        {text}
      </MuiLink>
    ) : (
      text
    );

  return (
    <RecordCard
      title={
        <>
          {time} · {link(petHref, petName)}
        </>
      }
      subtitle={[
        appointment.serviceName,
        appointment.professionalName,
        appointment.box && `Box ${appointment.box}`,
      ]
        .filter(Boolean)
        .join(" · ")}
      dimmed={!isOccupying(status)}
      chips={
        <>
          <Chip size="small" label={STATUS_LABELS[status]} color={STATUS_COLORS[status]} />
          {overdue && <Chip size="small" color="warning" label="Confirmação atrasada: ligar" />}
          {appointment.blockedBy && (
            <Chip size="small" color="warning" label={`Bloqueio: ${appointment.blockedBy}`} />
          )}
          {appointment.origin === "SITE" && (
            <Chip size="small" variant="outlined" label="Marcado pelo site" />
          )}
          {appointment.warned && <Chip size="small" color="error" label="Gerou advertência" />}
        </>
      }
    >
      <DetailLines
        items={[
          { label: "Tutor", value: link(clientHref, ownerName) },
          {
            label: "Telefone",
            value: ownerPhone && (
              <MuiLink href={`tel:${ownerPhone}`}>{formatPhone(ownerPhone)}</MuiLink>
            ),
          },
          { label: "Recado do cliente", value: appointment.clientNotes },
          { label: "Observações", value: appointment.notes },
          { label: "Motivo do cancelamento", value: appointment.cancellationReason },
        ]}
      />
      {actions.length > 0 && (
        <Box className="mt-2 flex flex-wrap justify-end gap-1">
          {actions.map((action) => {
            const negative = action === "CANCELADO" || action === "NAO_COMPARECEU";
            return (
              <Button
                key={action}
                size="small"
                variant={negative ? "text" : "outlined"}
                color={negative ? "error" : "primary"}
                loading={pendingStatus === action}
                aria-label={`${ACTIONS[action]}: ${petName} às ${formatTime(appointment.startsAt)}`}
                onClick={() => onAction(action)}
              >
                {ACTIONS[action]}
              </Button>
            );
          })}
        </Box>
      )}
    </RecordCard>
  );
}

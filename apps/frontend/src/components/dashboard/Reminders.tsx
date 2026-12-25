"use client";

import NextLink from "next/link";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import MuiLink from "@mui/material/Link";
import type { OwnerContact } from "shared-types";
import { RecordCard } from "@/components/pets/record/RecordCard";
import { useReminders } from "@/hooks/useDashboard";
import { formatTime, toDateOnly } from "@/lib/appointments";
import { daysUntil, DUE_COLOR, dueLabel } from "@/lib/clinical";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/masks";
import { DashboardList } from "./DashboardList";

// "Tutor: Ana · (11) 99999-9999", com o telefone clicável.
function Contact({ ownerName, ownerPhone }: OwnerContact) {
  return (
    <>
      Tutor: {ownerName}
      {ownerPhone && (
        <>
          {" · "}
          <MuiLink href={`tel:${ownerPhone}`} sx={{ whiteSpace: "nowrap" }}>
            {formatPhone(ownerPhone)}
          </MuiLink>
        </>
      )}
    </>
  );
}

const scheduledLabel = (what: string, startsAt: string) =>
  `${what} para ${formatDate(toDateOnly(startsAt))} às ${formatTime(startsAt)}`;

function PetButton({ petId, tab, label }: { petId: string; tab: string; label: string }) {
  return (
    <Button
      component={NextLink}
      href={`/admin/pets/${petId}?aba=${tab}`}
      size="small"
      variant="outlined"
      aria-label={label}
    >
      Ver pet
    </Button>
  );
}

export function VaccineReminders() {
  const { data, isError, refetch } = useReminders();

  return (
    <DashboardList
      title="Vacinas vencidas ou a vencer"
      items={data?.vaccines}
      isError={isError}
      onRetry={refetch}
      emptyText="Nenhuma vacina vencida ou vencendo nos próximos 30 dias."
      errorText="Erro ao carregar as vacinas a vencer."
      renderItem={(item) => {
        const days = daysUntil(item.dueOn);
        const due = { kind: days < 0 ? "overdue" : "soon", days: Math.abs(days) } as const;
        return (
          <RecordCard
            key={item.id}
            title={`${item.petName} · ${item.vaccineName}`}
            subtitle={<Contact {...item} />}
            actions={
              <PetButton
                petId={item.petId}
                tab="vacinas"
                label={`Ver vacinas de ${item.petName}`}
              />
            }
            chips={
              <>
                <Chip size="small" color={DUE_COLOR[due.kind]} label={dueLabel(due)} />
                {item.scheduledFor && (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={scheduledLabel("Vacinação marcada", item.scheduledFor)}
                  />
                )}
              </>
            }
          />
        );
      }}
    />
  );
}

export function ReturnReminders() {
  const { data, isError, refetch } = useReminders();

  return (
    <DashboardList
      title="Retornos nos próximos 7 dias"
      items={data?.returns}
      isError={isError}
      onRetry={refetch}
      emptyText="Nenhum retorno previsto para os próximos 7 dias."
      errorText="Erro ao carregar os retornos."
      renderItem={(item) => (
        <RecordCard
          key={item.id}
          title={`${item.petName} · retorno em ${formatDate(item.returnOn)}`}
          subtitle={<Contact {...item} />}
          actions={
            <PetButton
              petId={item.petId}
              tab="consultas"
              label={`Ver consultas de ${item.petName}`}
            />
          }
          chips={
            item.scheduledFor ? (
              <Chip
                size="small"
                variant="outlined"
                label={scheduledLabel("Consulta marcada", item.scheduledFor)}
              />
            ) : (
              <Chip size="small" color="warning" label="Sem horário marcado" />
            )
          }
        >
          {`${item.veterinarianName}: ${item.reason}`}
        </RecordCard>
      )}
    />
  );
}

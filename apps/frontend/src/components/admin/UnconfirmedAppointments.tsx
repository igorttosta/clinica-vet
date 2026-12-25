"use client";

import NextLink from "next/link";
import Button from "@mui/material/Button";
import { DashboardList } from "@/components/dashboard/DashboardList";
import { RecordCard } from "@/components/pets/record/RecordCard";
import { useUnconfirmedAppointments } from "@/hooks/useAppointments";
import { formatTime, toDateOnly } from "@/lib/appointments";
import { formatDate } from "@/lib/format";
import { formatPhone } from "@/lib/masks";

// Fila da recepção: clientes que passaram do prazo de confirmação.
export function UnconfirmedAppointments() {
  const { data, isError, refetch } = useUnconfirmedAppointments();

  return (
    <DashboardList
      title="Confirmações atrasadas"
      items={data}
      isError={isError}
      onRetry={refetch}
      emptyText="Nenhum cliente para ligar agora."
      errorText="Erro ao carregar as confirmações."
      renderItem={(item) => {
        const day = toDateOnly(item.startsAt);
        return (
          <RecordCard
            key={item.id}
            title={`${formatDate(day)} às ${formatTime(item.startsAt)} · ${item.petName}`}
            subtitle={[
              `Tutor: ${item.ownerName}`,
              item.ownerPhone && formatPhone(item.ownerPhone),
              item.serviceName,
            ]
              .filter(Boolean)
              .join(" · ")}
            actions={
              <Button
                component={NextLink}
                href={`/admin/agenda?data=${day}`}
                size="small"
                variant="outlined"
                aria-label={`Ver na agenda: ${item.petName} às ${formatTime(item.startsAt)}`}
              >
                Ver na agenda
              </Button>
            }
          />
        );
      }}
    />
  );
}

"use client";

import NextLink from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import type { AppointmentDetails } from "shared-types";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState, SectionHeader } from "@/components/pets/record/RecordList";
import { useDayAppointments } from "@/hooks/useAppointments";
import { useProfessionals } from "@/hooks/useProfessionals";
import { formatTime, STATUS_COLORS, STATUS_LABELS } from "@/lib/appointments";
import { todayDateOnly } from "@/lib/clinical";
import { useAuthStore } from "@/store/authStore";
import { StatTile } from "./StatTile";

const QUEUE_LIMIT = 5;

// Os atendimentos de hoje: da clínica toda ou só os do profissional logado.
export function TodaySection({ ownOnly }: { ownOnly: boolean }) {
  const userId = useAuthStore((s) => s.user?.id);
  const appointments = useDayAppointments(todayDateOnly());
  const professionals = useProfessionals();
  const mine = professionals.data?.find((p) => p.user.id === userId && p.active);

  const ready = !!appointments.data && (!ownOnly || !!professionals.data);
  const items = ready
    ? appointments.data!.filter((a) => !ownOnly || a.professionalId === mine?.id)
    : undefined;
  const failed = !ready && (appointments.isError || (ownOnly && professionals.isError));

  const count = (status: AppointmentDetails["status"]) =>
    items?.filter((a) => a.status === status).length;
  const pending = count("PENDENTE");
  const queue = items?.filter((a) =>
    ["PENDENTE", "CONFIRMADO", "EM_ATENDIMENTO"].includes(a.status)
  );

  return (
    <Box>
      <SectionHeader title={ownOnly ? "Seus atendimentos de hoje" : "Hoje na clínica"}>
        <Button component={NextLink} href="/admin/agenda" size="small" variant="outlined">
          Abrir agenda
        </Button>
      </SectionHeader>

      {failed ? (
        <ErrorState
          message="Erro ao carregar os atendimentos de hoje."
          onRetry={() => {
            appointments.refetch();
            professionals.refetch();
          }}
        />
      ) : (
        <>
          <Box className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5 [&>*:first-child]:col-span-2 lg:[&>*:first-child]:col-span-1">
            <StatTile
              label="Atendimentos"
              value={items?.filter((a) => a.status !== "CANCELADO").length}
              hint={pending ? `${pending} a confirmar` : undefined}
            />
            <StatTile label="Confirmados" value={count("CONFIRMADO")} />
            <StatTile label="Em atendimento" value={count("EM_ATENDIMENTO")} />
            <StatTile label="Concluídos" value={count("CONCLUIDO")} />
            <StatTile label="Faltas" value={count("NAO_COMPARECEU")} />
          </Box>

          <Box className="mt-3">
            {!queue ? (
              <Box className="flex justify-center py-6">
                <CircularProgress />
              </Box>
            ) : queue.length === 0 ? (
              <EmptyState>Nenhum atendimento na fila de hoje.</EmptyState>
            ) : (
              <Paper variant="outlined">
                <Typography variant="subtitle2" component="h3" className="px-3 pt-3">
                  Fila de hoje
                </Typography>
                <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
                  {queue.slice(0, QUEUE_LIMIT).map((item) => (
                    <Box
                      component="li"
                      key={item.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2"
                      sx={{ borderTop: 1, borderColor: "divider", "&:first-of-type": { border: 0 } }}
                    >
                      <Typography sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                        {formatTime(item.startsAt)}
                      </Typography>
                      <Box className="min-w-40 flex-1">
                        <Typography variant="body2">
                          {item.petName} · {item.serviceName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {ownOnly ? `Tutor: ${item.ownerName}` : item.professionalName}
                        </Typography>
                      </Box>
                      <Chip
                        size="small"
                        label={STATUS_LABELS[item.status]}
                        color={STATUS_COLORS[item.status]}
                      />
                    </Box>
                  ))}
                </Box>
                {queue.length > QUEUE_LIMIT && (
                  <Typography variant="body2" color="text.secondary" className="px-3 pb-3">
                    Mais {queue.length - QUEUE_LIMIT} na agenda.
                  </Typography>
                )}
              </Paper>
            )}
          </Box>
        </>
      )}
    </Box>
  );
}

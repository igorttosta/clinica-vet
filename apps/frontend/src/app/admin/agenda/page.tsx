"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import type { AppointmentDetails, AppointmentStatus } from "shared-types";
import { RequireRole } from "@/components/admin/RequireRole";
import { AppointmentCard } from "@/components/agenda/AppointmentCard";
import { CancelDialog, type CancelTarget } from "@/components/agenda/CancelDialog";
import { NewAppointmentDialog } from "@/components/agenda/NewAppointmentDialog";
import { PageHeader } from "@/components/common/PageHeader";
import { CardList } from "@/components/pets/record/RecordCard";
import { RecordList } from "@/components/pets/record/RecordList";
import { useRecordDialog } from "@/components/pets/record/useRecordForm";
import { useClinicSettings } from "@/hooks/useAgendaConfig";
import { useDayAppointments, useUpdateAppointmentStatus } from "@/hooks/useAppointments";
import { useProfessionals } from "@/hooks/useProfessionals";
import { addDays, allowedTransitions, isConfirmationOverdue, toDateOnly } from "@/lib/appointments";
import { todayDateOnly } from "@/lib/clinical";
import { ADMIN_AREA_ROLES, PET_EDITOR_ROLES, PET_VIEWER_ROLES } from "@/lib/permissions";
import { WEEKDAY_NAMES } from "@/lib/schedule";
import { useAuthStore } from "@/store/authStore";
import { isAttending } from "@/lib/professionals";

const ALL = "todos";

export default function AgendaPage() {
  return (
    <RequireRole roles={ADMIN_AREA_ROLES}>
      <Suspense>
        <Agenda />
      </Suspense>
    </RequireRole>
  );
}

function Agenda() {
  const user = useAuthStore((s) => s.user);
  const params = useSearchParams();

  const [date, setDate] = useState(() => params.get("data") || todayDateOnly());
  const [filter, setFilter] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState<{ severity: "success" | "warning"; text: string } | null>(
    null
  );
  const cancelDialog = useRecordDialog<CancelTarget>();

  const query = useDayAppointments(date);
  const professionals = useProfessionals();
  const settings = useClinicSettings();
  const update = useUpdateAppointmentStatus();

  // Quem marca, confirma e cancela. Os demais só iniciam e concluem os próprios atendimentos.
  const manages = !!user && PET_EDITOR_ROLES.includes(user.role);
  const mine = professionals.data?.find((p) => p.user.id === user?.id && p.active);
  const selected = filter ?? mine?.id ?? ALL;

  const actionsFor = (appointment: AppointmentDetails): AppointmentStatus[] => {
    const all = allowedTransitions(appointment);
    if (manages) return all;
    if (appointment.professionalId !== mine?.id) return [];
    return all.filter((s) => s === "EM_ATENDIMENTO" || s === "CONCLUIDO");
  };

  const handleAction = (appointment: AppointmentDetails, status: AppointmentStatus) => {
    setNotice(null);
    update.reset();
    if (status === "CANCELADO" || status === "NAO_COMPARECEU") {
      cancelDialog.show({ appointment, status });
    } else {
      update.mutate({ id: appointment.id, status });
    }
  };

  const changeDate = (value: string) => {
    if (!value) return;
    setNotice(null);
    update.reset();
    setDate(value);
  };

  const weekday = new Date(`${date}T12:00:00`).getDay();
  const closed = settings.data?.openingHours.find((d) => d.weekday === weekday)?.open === false;
  const items = query.data?.filter((a) => selected === ALL || a.professionalId === selected);
  // Quem não atende mais só aparece no filtro quando há horário dele no dia.
  const filterOptions = professionals.data?.filter(
    (p) =>
      isAttending(p) || p.id === selected || query.data?.some((a) => a.professionalId === p.id)
  );

  return (
    <Box sx={{ maxWidth: 800 }}>
      <PageHeader
        title="Agenda"
        actions={
          manages && (
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setCreating(true)}>
              Novo agendamento
            </Button>
          )
        }
      />

      <Box className="mb-3 flex flex-wrap items-center gap-2">
        <Box className="flex items-center gap-1">
          <IconButton aria-label="Dia anterior" onClick={() => changeDate(addDays(date, -1))}>
            <ChevronLeftIcon />
          </IconButton>
          <TextField
            type="date"
            size="small"
            value={date}
            onChange={(event) => changeDate(event.target.value)}
            slotProps={{ htmlInput: { "aria-label": "Dia da agenda" } }}
          />
          <IconButton aria-label="Próximo dia" onClick={() => changeDate(addDays(date, 1))}>
            <ChevronRightIcon />
          </IconButton>
          <Button
            size="small"
            disabled={date === todayDateOnly()}
            onClick={() => changeDate(todayDateOnly())}
          >
            Hoje
          </Button>
        </Box>
        <TextField
          select
          size="small"
          label="Profissional"
          value={selected}
          onChange={(event) => setFilter(event.target.value)}
          sx={{ minWidth: 200, flexGrow: { xs: 1, sm: 0 } }}
        >
          <MenuItem value={ALL}>Todos</MenuItem>
          {filterOptions?.map((p) => (
            <MenuItem key={p.id} value={p.id}>
              {p.user.name}
              {!isAttending(p) && " (não atende mais)"}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Typography color="text.secondary" sx={{ mb: 2 }}>
        {WEEKDAY_NAMES[weekday]}
        {closed && " · a clínica não abre"}
      </Typography>

      {notice && (
        <Alert severity={notice.severity} onClose={() => setNotice(null)} sx={{ mb: 2 }}>
          {notice.text}
        </Alert>
      )}
      {update.error && !cancelDialog.open && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {update.error.message}
        </Alert>
      )}

      <RecordList
        query={query}
        emptyText="Nenhum agendamento nesse dia."
        errorText="Erro ao carregar a agenda."
      >
        {() =>
          items!.length === 0 ? (
            <Typography color="text.secondary">
              Nenhum agendamento para esse profissional nesse dia.
            </Typography>
          ) : (
            <CardList>
              {items!.map((appointment) => (
                <AppointmentCard
                  key={appointment.id}
                  appointment={appointment}
                  actions={actionsFor(appointment)}
                  overdue={
                    !!settings.data &&
                    isConfirmationOverdue(appointment, settings.data.confirmationNoticeMinutes)
                  }
                  pendingStatus={
                    update.isPending && update.variables?.id === appointment.id
                      ? update.variables.status
                      : undefined
                  }
                  petHref={
                    user && PET_VIEWER_ROLES.includes(user.role)
                      ? `/admin/pets/${appointment.petId}`
                      : undefined
                  }
                  clientHref={manages ? `/admin/clientes/${appointment.clientId}` : undefined}
                  onAction={(status) => handleAction(appointment, status)}
                />
              ))}
            </CardList>
          )
        }
      </RecordList>

      <NewAppointmentDialog
        open={creating}
        initialDate={date}
        onClose={() => setCreating(false)}
        onCreated={(appointment) => {
          setCreating(false);
          setDate(toDateOnly(appointment.startsAt));
          setFilter(ALL);
          setNotice({
            severity: "success",
            text: `Agendado: ${appointment.petName} com ${appointment.professionalName}.`,
          });
        }}
      />

      <CancelDialog
        open={cancelDialog.open}
        target={cancelDialog.record}
        onClose={cancelDialog.close}
        onDone={({ clientBlockedUntil }) => {
          cancelDialog.close();
          if (clientBlockedUntil) {
            setNotice({
              severity: "warning",
              text: `Limite de advertências atingido: o cliente fica sem marcar pelo site até ${new Date(clientBlockedUntil).toLocaleDateString("pt-BR")}.`,
            });
          }
        }}
      />
    </Box>
  );
}

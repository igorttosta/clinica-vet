"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import type { MyAppointment } from "shared-types";
import { BookingDialog } from "@/components/client/BookingDialog";
import { CancelMyAppointmentDialog } from "@/components/client/CancelMyAppointmentDialog";
import { MyAppointmentCard } from "@/components/client/MyAppointmentCard";
import { CardList } from "@/components/pets/record/RecordCard";
import { EmptyState, RecordList } from "@/components/pets/record/RecordList";
import { useRecordDialog } from "@/components/pets/record/useRecordForm";
import { useClinicSettings } from "@/hooks/useAgendaConfig";
import { useClinic } from "@/hooks/useClinic";
import {
  useConfirmMyAppointment,
  useMyAppointments,
  useMyBookingStatus,
} from "@/hooks/useMyAppointments";
import { useMyPets } from "@/hooks/useMyPets";
import { isUpcoming } from "@/lib/appointments";
import { formatDateTime } from "@/lib/format";
import { formatPhone } from "@/lib/masks";

export default function MeusAgendamentosPage() {
  const appointments = useMyAppointments();
  const booking = useMyBookingStatus();
  const pets = useMyPets();
  const settings = useClinicSettings();
  const clinic = useClinic();
  const confirm = useConfirmMyAppointment();
  const cancelDialog = useRecordDialog<MyAppointment>();
  const [creating, setCreating] = useState(false);
  const [booked, setBooked] = useState<MyAppointment | null>(null);

  const blockedUntil = booking.data?.blockedUntil;
  const noPets = pets.data?.length === 0;
  const ready = !!pets.data && !!settings.data && !!booking.data;
  const phone = clinic.data?.phone ? ` ${formatPhone(clinic.data.phone)}` : "";

  const card = (appointment: MyAppointment) => (
    <MyAppointmentCard
      key={appointment.id}
      appointment={appointment}
      settings={settings.data}
      isConfirming={confirm.isPending && confirm.variables === appointment.id}
      onConfirm={() => {
        setBooked(null);
        confirm.mutate(appointment.id);
      }}
      onCancel={() => {
        setBooked(null);
        confirm.reset();
        cancelDialog.show(appointment);
      }}
    />
  );

  return (
    <Box className="flex flex-col gap-4">
      <Box className="flex flex-wrap items-center justify-between gap-2">
        <Typography variant="h5" component="h1">
          Agendamentos
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          disabled={!ready || noPets || !!blockedUntil}
          onClick={() => {
            setBooked(null);
            setCreating(true);
          }}
        >
          Agendar
        </Button>
      </Box>

      {blockedUntil ? (
        <Alert severity="error">
          Por causa de advertências, o agendamento pelo site está bloqueado até{" "}
          {new Date(blockedUntil).toLocaleDateString("pt-BR")}. Para marcar, ligue para a clínica
          {phone}.
        </Alert>
      ) : (
        !!booking.data?.activeWarnings && (
          <Alert severity="warning">
            Você tem {booking.data.activeWarnings} de {booking.data.warningLimit} advertências por
            falta ou cancelamento em cima da hora. No limite, o agendamento pelo site fica
            bloqueado por um tempo.
          </Alert>
        )
      )}
      {noPets && (
        <Alert severity="info">
          Para agendar, seu pet precisa estar cadastrado. Fale com a clínica{phone}.
        </Alert>
      )}
      {booked && (
        <Alert severity="success" onClose={() => setBooked(null)}>
          Horário reservado: {booked.serviceName} de {booked.petName},{" "}
          {formatDateTime(booked.startsAt)}.
          {booked.status === "PENDENTE" && " Lembre de confirmar a presença."}
        </Alert>
      )}
      {confirm.error && <Alert severity="error">{confirm.error.message}</Alert>}

      <RecordList
        query={appointments}
        emptyText="Você ainda não tem agendamentos."
        errorText="Erro ao carregar seus agendamentos."
      >
        {(items) => {
          const upcoming = items.filter((a) => isUpcoming(a));
          // Histórico: do mais recente para o mais antigo.
          const past = items.filter((a) => !isUpcoming(a)).reverse();
          return (
            <Box className="flex flex-col gap-4">
              <Box>
                <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
                  Próximos
                </Typography>
                {upcoming.length === 0 ? (
                  <EmptyState>Nenhum horário marcado.</EmptyState>
                ) : (
                  <CardList>{upcoming.map(card)}</CardList>
                )}
              </Box>
              {past.length > 0 && (
                <Box>
                  <Typography variant="h6" component="h2" sx={{ mb: 1 }}>
                    Histórico
                  </Typography>
                  <CardList>{past.map(card)}</CardList>
                </Box>
              )}
            </Box>
          );
        }}
      </RecordList>

      {settings.data && (
        <BookingDialog
          open={creating}
          pets={pets.data ?? []}
          settings={settings.data}
          onClose={() => setCreating(false)}
          onBooked={(appointment) => {
            setCreating(false);
            setBooked(appointment);
          }}
        />
      )}
      <CancelMyAppointmentDialog
        open={cancelDialog.open}
        appointment={cancelDialog.record}
        onClose={cancelDialog.close}
      />
    </Box>
  );
}

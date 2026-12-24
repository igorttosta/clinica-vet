"use client";

import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { AppointmentDetails, UpdateAppointmentStatusResult } from "shared-types";
import { useClinicSettings } from "@/hooks/useAgendaConfig";
import { useBookingStatus, useUpdateAppointmentStatus } from "@/hooks/useAppointments";
import { formatTime, isLateCancellation } from "@/lib/appointments";

export interface CancelTarget {
  appointment: AppointmentDetails;
  status: "CANCELADO" | "NAO_COMPARECEU";
}

interface Props {
  open: boolean;
  target: CancelTarget | null;
  onClose: () => void;
  onDone: (result: UpdateAppointmentStatusResult) => void;
}

export function CancelDialog({ open, target, ...props }: Props) {
  return (
    <Dialog open={open} onClose={props.onClose} maxWidth="xs" fullWidth>
      {target && <CancelForm target={target} {...props} />}
    </Dialog>
  );
}

// Cancelamento ou falta, com a advertência quando couber.
function CancelForm({
  target,
  onClose,
  onDone,
}: {
  target: CancelTarget;
  onClose: () => void;
  onDone: (result: UpdateAppointmentStatusResult) => void;
}) {
  const { appointment, status } = target;
  const noShow = status === "NAO_COMPARECEU";

  const settings = useClinicSettings();
  const booking = useBookingStatus(appointment.clientId);
  const update = useUpdateAppointmentStatus();
  const [reason, setReason] = useState("");
  const [warn, setWarn] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const late =
    !noShow &&
    !!settings.data &&
    isLateCancellation(appointment.startsAt, settings.data.cancellationNoticeMinutes);
  const canWarn = noShow || late;
  const missingReason = !noShow && !reason.trim();
  const blocks =
    warn && booking.data && booking.data.activeWarnings + 1 >= booking.data.warningLimit;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (missingReason) return;
    update.mutate(
      { id: appointment.id, status, reason: reason.trim() || undefined, warn: canWarn && warn },
      { onSuccess: onDone }
    );
  };

  return (
    <Box component="form" noValidate onSubmit={submit}>
      <DialogTitle>{noShow ? "Registrar falta" : "Cancelar agendamento"}</DialogTitle>
      <DialogContent className="flex flex-col gap-3">
        <Typography color="text.secondary">
          {appointment.petName} ({appointment.ownerName}) · {appointment.serviceName} às{" "}
          {formatTime(appointment.startsAt)}
        </Typography>

        <TextField
          label="Motivo"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          required={!noShow}
          error={submitted && missingReason}
          helperText={submitted && missingReason ? "Informe o motivo." : undefined}
          multiline
          minRows={2}
          autoFocus
          sx={{ mt: 1 }}
          slotProps={{ htmlInput: { maxLength: 300 } }}
        />

        {late && <Alert severity="warning">Cancelamento em cima da hora.</Alert>}
        {canWarn && (
          <Box>
            <FormControlLabel
              control={
                <Checkbox checked={warn} onChange={(event) => setWarn(event.target.checked)} />
              }
              label="Registrar advertência ao cliente"
            />
            {booking.data && (
              <Typography variant="body2" color="text.secondary">
                Hoje são {booking.data.activeWarnings} de {booking.data.warningLimit}.
                {blocks &&
                  ` Com esta, o cliente fica sem marcar pelo site por ${settings.data?.blockDays} dias.`}
              </Typography>
            )}
          </Box>
        )}
        {update.error && <Alert severity="error">{update.error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Voltar</Button>
        <Button type="submit" variant="contained" color="error" loading={update.isPending}>
          {noShow ? "Registrar falta" : "Cancelar agendamento"}
        </Button>
      </DialogActions>
    </Box>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { MyAppointment } from "shared-types";
import { useCancelMyAppointment } from "@/hooks/useMyAppointments";
import { formatDateTime } from "@/lib/format";

interface Props {
  open: boolean;
  appointment: MyAppointment | null;
  onClose: () => void;
}

export function CancelMyAppointmentDialog({ open, appointment, onClose }: Props) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      {appointment && <CancelForm appointment={appointment} onClose={onClose} />}
    </Dialog>
  );
}

function CancelForm({ appointment, onClose }: { appointment: MyAppointment; onClose: () => void }) {
  const cancel = useCancelMyAppointment();
  const [reason, setReason] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const missing = submitted && !reason.trim();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!reason.trim()) return;
    cancel.mutate({ id: appointment.id, reason: reason.trim() }, { onSuccess: onClose });
  };

  return (
    <Box component="form" noValidate onSubmit={submit}>
      <DialogTitle>Cancelar agendamento</DialogTitle>
      <DialogContent className="flex flex-col gap-3">
        <Typography color="text.secondary">
          {appointment.serviceName} de {appointment.petName},{" "}
          {formatDateTime(appointment.startsAt)}
        </Typography>
        <TextField
          label="Motivo"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          required
          error={missing}
          helperText={missing ? "Informe o motivo." : undefined}
          multiline
          minRows={2}
          autoFocus
          sx={{ mt: 1 }}
          slotProps={{ htmlInput: { maxLength: 300 } }}
        />
        {cancel.error && <Alert severity="error">{cancel.error.message}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Voltar</Button>
        <Button type="submit" variant="contained" color="error" loading={cancel.isPending}>
          Cancelar agendamento
        </Button>
      </DialogActions>
    </Box>
  );
}

"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { useBookingStatus } from "@/hooks/useAppointments";
import { formatDateTime } from "@/lib/format";

// Advertências do cliente por cancelar em cima da hora ou faltar.
export function BookingStatusPanel({ clientId }: { clientId: string }) {
  const { data } = useBookingStatus(clientId);
  if (!data || (data.warnings.length === 0 && !data.blockedUntil)) return null;

  return (
    <Paper variant="outlined" className="mb-6 p-4">
      <Box className="mb-2 flex flex-wrap items-center gap-2">
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          Advertências: {data.activeWarnings} de {data.warningLimit}
        </Typography>
        {data.blockedUntil && (
          <Chip
            size="small"
            color="error"
            label={`Sem marcar pelo site até ${new Date(data.blockedUntil).toLocaleDateString("pt-BR")}`}
          />
        )}
      </Box>
      {data.warnings.map((warning) => (
        <Typography key={warning.id} variant="body2" color="text.secondary">
          {formatDateTime(warning.createdAt)} · {warning.reason} (por {warning.createdByName})
        </Typography>
      ))}
    </Paper>
  );
}

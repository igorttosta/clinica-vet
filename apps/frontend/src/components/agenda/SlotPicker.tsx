"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import FormHelperText from "@mui/material/FormHelperText";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import type { UseQueryResult } from "@tanstack/react-query";
import type { AvailabilitySlot } from "shared-types";
import { formatTime } from "@/lib/appointments";

interface Props {
  query: UseQueryResult<AvailabilitySlot[], Error>;
  ready: boolean; // já dá para buscar (serviço e dia escolhidos)
  value: string; // startsAt escolhido
  onChange: (startsAt: string) => void;
  emptyText: string;
  error?: string;
}

// Horários livres como botões, dentro de um formulário.
export function SlotPicker({ query, ready, value, onChange, emptyText, error }: Props) {
  return (
    <Grid size={12}>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
        Horários livres
      </Typography>
      {!ready ? (
        <Typography variant="body2" color="text.secondary">
          Escolha o serviço e o dia.
        </Typography>
      ) : query.isPending ? (
        <CircularProgress size={24} />
      ) : query.isError ? (
        <Alert severity="error">Erro ao buscar os horários.</Alert>
      ) : query.data.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          {emptyText}
        </Typography>
      ) : (
        <Box
          role="group"
          aria-label="Horários livres"
          className="flex flex-wrap gap-1"
          sx={{ maxHeight: 180, overflowY: "auto" }}
        >
          {query.data.map((slot) => (
            <Button
              key={slot.startsAt}
              size="small"
              variant={slot.startsAt === value ? "contained" : "outlined"}
              aria-pressed={slot.startsAt === value}
              onClick={() => onChange(slot.startsAt)}
            >
              {formatTime(slot.startsAt)}
            </Button>
          ))}
        </Box>
      )}
      {error && <FormHelperText error>{error}</FormHelperText>}
    </Grid>
  );
}

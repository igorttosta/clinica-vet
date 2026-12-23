"use client";

import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import type { DayHours } from "shared-types";
import { dayHoursError, WEEKDAY_NAMES, WEEKDAY_ORDER } from "@/lib/schedule";

const TIME_FIELDS = [
  { key: "start", label: "Início" },
  { key: "end", label: "Fim" },
  { key: "breakStart", label: "Intervalo de" },
  { key: "breakEnd", label: "Até" },
] as const;

interface Props {
  days: DayHours[];
  onChange: (days: DayHours[]) => void;
  showErrors: boolean; // depois da primeira tentativa de salvar
  // Aviso por dia (ex.: fora do horário da clínica); impede salvar.
  extraError?: (day: DayHours) => string | null;
}

export function WeekHoursEditor({ days, onChange, showErrors, extraError }: Props) {
  const update = (weekday: number, changes: Partial<DayHours>) =>
    onChange(days.map((day) => (day.weekday === weekday ? { ...day, ...changes } : day)));

  return (
    <Box className="flex flex-col gap-2">
      {WEEKDAY_ORDER.map((weekday) => {
        const day = days.find((d) => d.weekday === weekday);
        if (!day) return null;
        const name = WEEKDAY_NAMES[weekday];
        const error = showErrors ? (dayHoursError(day) ?? extraError?.(day) ?? null) : null;

        return (
          <Box key={weekday}>
            <FormControlLabel
              control={
                <Switch
                  checked={day.open}
                  onChange={(event) => update(weekday, { open: event.target.checked })}
                />
              }
              label={day.open ? name : `${name} (fechado)`}
            />
            {day.open && (
              <Box className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {TIME_FIELDS.map((field) => (
                  <TextField
                    key={field.key}
                    type="time"
                    size="small"
                    label={field.label}
                    value={day[field.key] ?? ""}
                    onChange={(event) => update(weekday, { [field.key]: event.target.value || null })}
                    error={!!error}
                    slotProps={{
                      inputLabel: { shrink: true },
                      htmlInput: { "aria-label": `${name}: ${field.label}` },
                    }}
                  />
                ))}
              </Box>
            )}
            {error && <FormHelperText error>{error}</FormHelperText>}
          </Box>
        );
      })}
    </Box>
  );
}

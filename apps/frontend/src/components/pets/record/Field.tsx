"use client";

import type { ReactNode } from "react";
import Grid from "@mui/material/Grid";
import InputAdornment from "@mui/material/InputAdornment";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  // Largura a partir de telas pequenas (no celular todo campo ocupa a linha).
  size?: 4 | 6 | 8 | 12;
  type?: "text" | "date" | "datetime-local" | "password";
  error?: string;
  helperText?: string;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  select?: boolean;
  children?: ReactNode; // opções do select
  inputMode?: "decimal" | "numeric" | "text";
  maxLength?: number;
  unit?: string; // ex.: "kg", "°C"
  min?: string; // limites de campos de data
  max?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

// Campo de formulário padrão dos cadastros clínicos.
export function Field({
  label,
  value,
  onChange,
  size = 12,
  type = "text",
  error,
  helperText,
  required,
  multiline,
  rows,
  select,
  children,
  inputMode,
  maxLength,
  unit,
  min,
  max,
  autoFocus,
  disabled,
}: FieldProps) {
  const isDate = type === "date" || type === "datetime-local";

  return (
    <Grid size={{ xs: 12, sm: size }}>
      <TextField
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        type={select ? undefined : type}
        select={select}
        error={!!error}
        helperText={error ?? helperText}
        required={required}
        multiline={multiline}
        minRows={rows}
        autoFocus={autoFocus}
        disabled={disabled}
        fullWidth
        slotProps={{
          inputLabel: isDate ? { shrink: true } : undefined,
          htmlInput: { maxLength, inputMode, min, max },
          input: unit
            ? { endAdornment: <InputAdornment position="end">{unit}</InputAdornment> }
            : undefined,
        }}
      >
        {children}
      </TextField>
    </Grid>
  );
}

// Título de bloco dentro do formulário.
export function FormSection({ children }: { children: ReactNode }) {
  return (
    <Grid size={12}>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 1, mb: 0.5 }}>
        {children}
      </Typography>
      <Divider />
    </Grid>
  );
}

// "32,4" ou "32.4" -> 32.4. Vazio -> null. Texto inválido -> NaN (a validação trata).
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  return Number(trimmed.replace(",", "."));
}

export const emptyToNull = (text: string): string | null => text.trim() || null;

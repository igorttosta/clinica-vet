"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import MenuItem from "@mui/material/MenuItem";
import type { VeterinarianRef } from "shared-types";
import { ErrorState } from "@/components/common/ErrorState";
import { useVeterinarians, type VeterinarianOptions } from "@/hooks/useVeterinarians";
import { useAuthStore } from "@/store/authStore";
import { Field } from "./Field";

// Segura o formulário até a lista de veterinários chegar: assim o campo já abre com o
// valor certo (o próprio veterinário logado) em vez de mudar depois.
export function WithVeterinarians({
  onClose,
  children,
}: {
  onClose: () => void;
  children: (options: VeterinarianOptions) => ReactNode;
}) {
  const veterinarians = useVeterinarians();

  if (veterinarians.isPending) {
    return (
      <DialogContent>
        <Box className="flex justify-center py-10">
          <CircularProgress />
        </Box>
      </DialogContent>
    );
  }

  if (veterinarians.isError) {
    return (
      <>
        <DialogContent>
          <ErrorState
            message="Não foi possível carregar os veterinários."
            onRetry={() => veterinarians.refetch()}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Fechar</Button>
        </DialogActions>
      </>
    );
  }

  return <>{children({ vets: veterinarians.vets, ownId: veterinarians.ownId })}</>;
}

// Veterinário que o formulário começa selecionado: ao editar, o do registro;
// ao cadastrar, o próprio veterinário logado (ou o único da clínica).
export function initialVeterinarianId(
  options: VeterinarianOptions,
  existing: VeterinarianRef | null | undefined,
  isEditing: boolean
): string {
  if (isEditing) return existing?.id ?? "";
  if (options.ownId) return options.ownId;
  const available = options.vets.filter((vet) => vet.available);
  return available.length === 1 ? available[0].id : "";
}

interface Props {
  options: VeterinarianOptions;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  // Registros que podem não ter veterinário (ex.: vacina aplicada em outra clínica).
  noneLabel?: string;
  label?: string;
}

export function VeterinarianField({
  options,
  value,
  onChange,
  error,
  noneLabel,
  label = "Veterinário responsável",
}: Props) {
  const role = useAuthStore((s) => s.user?.role);
  // O veterinário registra sempre em nome dele, a não ser quando o registro pode ficar sem veterinário.
  const locked = role === "VETERINARIO" && !noneLabel;

  return (
    <Field
      select
      label={label}
      value={value}
      onChange={onChange}
      error={error}
      required={!noneLabel}
      disabled={locked}
    >
      {noneLabel && <MenuItem value="">{noneLabel}</MenuItem>}
      {/* Quem não atende mais só aparece nos registros que já eram dele. */}
      {options.vets.filter((vet) => vet.available || vet.id === value).map((vet) => (
        <MenuItem key={vet.id} value={vet.id}>
          {vet.name}
          {vet.crmv && ` · CRMV ${vet.crmv}`}
        </MenuItem>
      ))}
    </Field>
  );
}

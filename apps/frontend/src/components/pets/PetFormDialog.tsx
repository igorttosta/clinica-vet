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
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import type { CreatePetInput, PetProfile, PetSex } from "shared-types";
import { useBreeds, useSpecies } from "@/hooks/usePetOptions";
import { onlyDigits } from "@/lib/masks";

interface Props {
  open: boolean;
  pet: PetProfile | null; // null = cadastrar novo; preenchido = editar
  ownerName?: string;
  isPending: boolean;
  errorMessage?: string | null;
  // "active" só vale na edição; ao cadastrar o pet nasce ativo.
  onSubmit: (data: CreatePetInput, active: boolean) => void;
  onClose: () => void;
}

export function PetFormDialog({ open, pet, ownerName, ...rest }: Props) {
  return (
    <Dialog open={open} onClose={rest.onClose} maxWidth="sm" fullWidth>
      {/* O Dialog desmonta o conteúdo ao fechar, então o formulário nasce limpo a cada abertura. */}
      <PetForm pet={pet} ownerName={ownerName} {...rest} />
    </Dialog>
  );
}

type NeuteredOption = "" | "SIM" | "NAO";

interface FormState {
  name: string;
  speciesId: string;
  breedId: string;
  sex: PetSex;
  birthDate: string;
  approximateBirthDate: boolean;
  color: string;
  neutered: NeuteredOption;
  microchip: string;
  notes: string;
  active: boolean;
}

function toFormState(pet: PetProfile | null): FormState {
  return {
    name: pet?.name ?? "",
    speciesId: pet?.speciesId ?? "",
    breedId: pet?.breedId ?? "",
    sex: pet?.sex ?? "NAO_INFORMADO",
    birthDate: pet?.birthDate ?? "",
    approximateBirthDate: pet?.approximateBirthDate ?? false,
    color: pet?.color ?? "",
    neutered: pet?.neutered == null ? "" : pet.neutered ? "SIM" : "NAO",
    microchip: pet?.microchip ?? "",
    notes: pet?.notes ?? "",
    active: pet?.active ?? true,
  };
}

function nullIfEmpty(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function validate(form: FormState) {
  const errors: Partial<Record<"name" | "speciesId" | "birthDate" | "microchip", string>> = {};
  if (!form.name.trim()) errors.name = "Informe o nome do pet.";
  if (!form.speciesId) errors.speciesId = "Escolha a espécie.";
  if (form.birthDate && form.birthDate > new Date().toLocaleDateString("sv")) {
    errors.birthDate = "A data não pode ser futura.";
  }
  if (form.microchip && form.microchip.length !== 15) {
    errors.microchip = "O microchip tem 15 dígitos.";
  }
  return errors;
}

function PetForm({
  pet,
  ownerName,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open">) {
  const [form, setForm] = useState<FormState>(() => toFormState(pet));
  const [submitted, setSubmitted] = useState(false);
  const isEditing = pet !== null;

  const species = useSpecies();
  const breeds = useBreeds(form.speciesId);

  // Enquanto as listas carregam, a edição usa a espécie/raça atuais do pet como
  // única opção, para o campo nunca ficar com valor fora das opções.
  const speciesOptions = species.data ?? (pet ? [pet.species] : []);
  const breedOptions = breeds.data ?? (pet?.breed && form.breedId === pet.breed.id ? [pet.breed] : []);

  const errors = validate(form);
  const showError = (field: keyof typeof errors) => (submitted ? errors[field] : undefined);

  const setField = <K extends keyof FormState>(field: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;

    const base: CreatePetInput = {
      name: form.name.trim(),
      speciesId: form.speciesId,
      breedId: form.breedId || null,
      sex: form.sex,
      birthDate: nullIfEmpty(form.birthDate),
      approximateBirthDate: !!form.birthDate && form.approximateBirthDate,
      color: nullIfEmpty(form.color),
      neutered: form.neutered === "" ? null : form.neutered === "SIM",
      microchip: nullIfEmpty(form.microchip),
      notes: nullIfEmpty(form.notes),
    };
    onSubmit(base, form.active);
  };

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      <DialogTitle>
        {isEditing ? `Editar ${pet.name}` : "Cadastrar pet"}
        {ownerName && (
          <Box component="span" sx={{ display: "block", fontSize: 14, color: "text.secondary", fontWeight: 400 }}>
            Tutor: {ownerName}
          </Box>
        )}
      </DialogTitle>

      <DialogContent>
        <Grid container spacing={2} className="pt-2">
          <Grid size={12}>
            <TextField
              label="Nome do pet"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              error={!!showError("name")}
              helperText={showError("name")}
              required
              fullWidth
              autoFocus
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Espécie"
              value={form.speciesId}
              onChange={(e) => {
                // Raças dependem da espécie: trocar a espécie limpa a raça.
                setForm((prev) => ({ ...prev, speciesId: e.target.value, breedId: "" }));
              }}
              error={!!showError("speciesId")}
              helperText={showError("speciesId")}
              required
              fullWidth
            >
              {speciesOptions.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Raça"
              value={form.breedId}
              onChange={(e) => setField("breedId", e.target.value)}
              disabled={!form.speciesId}
              helperText={!form.speciesId ? "Escolha a espécie primeiro." : undefined}
              fullWidth
            >
              <MenuItem value="">Não informada</MenuItem>
              {breedOptions.map((b) => (
                <MenuItem key={b.id} value={b.id}>
                  {b.name}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Sexo"
              value={form.sex}
              onChange={(e) => setField("sex", e.target.value as PetSex)}
              fullWidth
            >
              <MenuItem value="MACHO">Macho</MenuItem>
              <MenuItem value="FEMEA">Fêmea</MenuItem>
              <MenuItem value="NAO_INFORMADO">Não informado</MenuItem>
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Castrado(a)"
              value={form.neutered}
              onChange={(e) => setField("neutered", e.target.value as NeuteredOption)}
              fullWidth
            >
              <MenuItem value="">Não informado</MenuItem>
              <MenuItem value="SIM">Sim</MenuItem>
              <MenuItem value="NAO">Não</MenuItem>
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Data de nascimento"
              type="date"
              value={form.birthDate}
              onChange={(e) => setField("birthDate", e.target.value)}
              error={!!showError("birthDate")}
              helperText={showError("birthDate")}
              fullWidth
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }} className="flex items-center">
            <FormControlLabel
              control={
                <Checkbox
                  checked={form.approximateBirthDate}
                  onChange={(e) => setField("approximateBirthDate", e.target.checked)}
                  disabled={!form.birthDate}
                />
              }
              label="Data aproximada"
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Pelagem/cor"
              value={form.color}
              onChange={(e) => setField("color", e.target.value)}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Microchip"
              value={form.microchip}
              onChange={(e) => setField("microchip", onlyDigits(e.target.value).slice(0, 15))}
              error={!!showError("microchip")}
              helperText={showError("microchip") ?? "15 dígitos (opcional)"}
              fullWidth
              slotProps={{ htmlInput: { inputMode: "numeric" } }}
            />
          </Grid>

          <Grid size={12}>
            <TextField
              label="Observações"
              value={form.notes}
              onChange={(e) => setField("notes", e.target.value)}
              multiline
              minRows={2}
              fullWidth
            />
          </Grid>

          {isEditing && (
            <Grid size={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={form.active}
                    onChange={(e) => setField("active", e.target.checked)}
                  />
                }
                label={form.active ? "Pet ativo" : "Pet inativo (não aparece para o tutor)"}
              />
            </Grid>
          )}
        </Grid>

        {errorMessage && (
          <Alert severity="error" className="mt-4">
            {errorMessage}
          </Alert>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="contained" loading={isPending}>
          {isEditing ? "Salvar alterações" : "Cadastrar pet"}
        </Button>
      </DialogActions>
    </Box>
  );
}

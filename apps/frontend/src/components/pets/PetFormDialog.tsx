"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import type { CreatePetInput, PetProfile, PetSex } from "shared-types";
import type { PhotoChange } from "@/hooks/usePetEditor";
import { useBreeds, useSpecies } from "@/hooks/usePetOptions";
import { formatDate } from "@/lib/format";
import { onlyDigits } from "@/lib/masks";
import { addYears } from "@/lib/pets";
import { PetAvatar } from "./PetAvatar";
import { PetPhotoActions } from "./PetPhotoActions";

interface Props {
  open: boolean;
  pet: PetProfile | null; // null = cadastrar novo; preenchido = editar
  ownerName?: string;
  notice?: string; // aviso no topo (ex.: cliente recém-cadastrado)
  isPending: boolean;
  errorMessage?: string | null;
  // "active" só vale na edição; ao cadastrar o pet nasce ativo.
  onSubmit: (data: CreatePetInput, active: boolean, photo: PhotoChange) => void;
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
  neuteredDate: string;
  hasMicrochip: boolean;
  microchip: string;
  microchipImplantDate: string;
  microchipLocation: string;
  microchipBrand: string;
  microchipDurationYears: string;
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
    neuteredDate: pet?.neuteredDate ?? "",
    hasMicrochip: !!pet?.microchip,
    microchip: pet?.microchip ?? "",
    microchipImplantDate: pet?.microchipImplantDate ?? "",
    microchipLocation: pet?.microchipLocation ?? "",
    microchipBrand: pet?.microchipBrand ?? "",
    microchipDurationYears: pet?.microchipDurationYears?.toString() ?? "",
    notes: pet?.notes ?? "",
    active: pet?.active ?? true,
  };
}

function nullIfEmpty(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

type ErrorField =
  | "name"
  | "speciesId"
  | "birthDate"
  | "neuteredDate"
  | "microchip"
  | "microchipImplantDate"
  | "microchipDurationYears";

// Data opcional que não pode ser futura nem anterior ao nascimento do pet.
function dateError(value: string, birthDate: string): string | undefined {
  if (!value) return undefined;
  if (value > new Date().toLocaleDateString("sv")) return "A data não pode ser futura.";
  if (birthDate && value < birthDate) return "A data não pode ser anterior ao nascimento.";
  return undefined;
}

function validate(form: FormState) {
  const errors: Partial<Record<ErrorField, string>> = {};
  if (!form.name.trim()) errors.name = "Informe o nome do pet.";
  if (!form.speciesId) errors.speciesId = "Escolha a espécie.";
  if (form.birthDate && form.birthDate > new Date().toLocaleDateString("sv")) {
    errors.birthDate = "A data não pode ser futura.";
  }

  // Só valida o que está aparecendo: campos escondidos não são enviados.
  if (form.neutered === "SIM") {
    const error = dateError(form.neuteredDate, form.birthDate);
    if (error) errors.neuteredDate = error;
  }
  if (form.hasMicrochip) {
    if (form.microchip.length !== 15) errors.microchip = "O microchip tem 15 dígitos.";
    const error = dateError(form.microchipImplantDate, form.birthDate);
    if (error) errors.microchipImplantDate = error;
    const years = Number(form.microchipDurationYears);
    if (form.microchipDurationYears && (years < 1 || years > 50)) {
      errors.microchipDurationYears = "Informe de 1 a 50 anos.";
    }
  }
  return errors;
}

function Section({ children }: { children: ReactNode }) {
  return (
    <Grid size={12}>
      <Typography variant="subtitle2" color="text.secondary" sx={{ mt: 1, mb: 0.5 }}>
        {children}
      </Typography>
      <Divider />
    </Grid>
  );
}

function PetForm({
  pet,
  ownerName,
  notice,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: Omit<Props, "open">) {
  const [form, setForm] = useState<FormState>(() => toFormState(pet));
  const [submitted, setSubmitted] = useState(false);
  const isEditing = pet !== null;

  // Foto: nada é enviado até "Salvar". `photo` guarda a escolha e `preview` mostra a imagem nova.
  const [photo, setPhoto] = useState<PhotoChange>(null);
  const [preview, setPreview] = useState<string | null>(null);
  // Enquanto a imagem é recortada, "Salvar" espera: senão o formulário sairia sem a foto.
  const [photoProcessing, setPhotoProcessing] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview]
  );

  const species = useSpecies();
  const breeds = useBreeds(form.speciesId);

  // Enquanto as listas carregam, a edição usa a espécie/raça atuais do pet como
  // única opção, para o campo nunca ficar com valor fora das opções.
  const speciesOptions = species.data ?? (pet ? [pet.species] : []);
  const breedOptions = breeds.data ?? (pet?.breed && form.breedId === pet.breed.id ? [pet.breed] : []);

  const errors = validate(form);
  const showError = (field: ErrorField) => (submitted ? errors[field] : undefined);

  const setField = <K extends keyof FormState>(field: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const currentPhotoUrl =
    photo?.kind === "set" ? preview : photo?.kind === "remove" ? null : (pet?.photoUrl ?? null);

  const handlePhotoSelect = (file: File) => {
    setPhoto({ kind: "set", file });
    setPreview(URL.createObjectURL(file));
  };

  const handlePhotoRemove = () => {
    if (photo?.kind === "set") {
      // Desfaz a foto recém-escolhida e volta à que o pet já tinha (se tinha).
      setPhoto(null);
      setPreview(null);
    } else if (pet?.photoUrl) {
      setPhoto({ kind: "remove" });
    }
  };

  const renewalDate =
    form.hasMicrochip &&
    form.microchipImplantDate &&
    Number(form.microchipDurationYears) >= 1 &&
    Number(form.microchipDurationYears) <= 50
      ? addYears(form.microchipImplantDate, Number(form.microchipDurationYears))
      : null;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;

    const neutered = form.neutered === "SIM";
    const chip = form.hasMicrochip;
    const base: CreatePetInput = {
      name: form.name.trim(),
      speciesId: form.speciesId,
      breedId: form.breedId || null,
      sex: form.sex,
      birthDate: nullIfEmpty(form.birthDate),
      approximateBirthDate: !!form.birthDate && form.approximateBirthDate,
      color: nullIfEmpty(form.color),
      neutered: form.neutered === "" ? null : neutered,
      neuteredDate: neutered ? nullIfEmpty(form.neuteredDate) : null,
      microchip: chip ? form.microchip : null,
      microchipImplantDate: chip ? nullIfEmpty(form.microchipImplantDate) : null,
      microchipLocation: chip ? nullIfEmpty(form.microchipLocation) : null,
      microchipBrand: chip ? nullIfEmpty(form.microchipBrand) : null,
      microchipDurationYears:
        chip && form.microchipDurationYears ? Number(form.microchipDurationYears) : null,
      notes: nullIfEmpty(form.notes),
    };
    onSubmit(base, form.active, photo);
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
        {notice && <Alert severity="success">{notice}</Alert>}
        <Grid container spacing={2} className="pt-2">
          <Grid size={12} className="flex items-center gap-4">
            <PetAvatar
              name={form.name || "Pet"}
              photoUrl={currentPhotoUrl}
              speciesName={speciesOptions.find((s) => s.id === form.speciesId)?.name}
              sex={form.sex}
              size={88}
            />
            <Box>
              <PetPhotoActions
                hasPhoto={!!currentPhotoUrl}
                onSelect={handlePhotoSelect}
                onRemove={handlePhotoRemove}
                onProcessingChange={setPhotoProcessing}
              />
              <Typography variant="caption" color="text.secondary" component="p">
                {photo
                  ? "A alteração da foto é salva junto com o cadastro."
                  : "JPG, PNG ou WebP, até 5 MB. A foto é recortada em quadrado."}
              </Typography>
            </Box>
          </Grid>

          <Section>Identificação</Section>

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
              label="Pelagem/cor"
              value={form.color}
              onChange={(e) => setField("color", e.target.value)}
              fullWidth
            />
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

          <Section>Saúde</Section>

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
          {form.neutered === "SIM" && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                label="Data da castração"
                type="date"
                value={form.neuteredDate}
                onChange={(e) => setField("neuteredDate", e.target.value)}
                error={!!showError("neuteredDate")}
                helperText={showError("neuteredDate") ?? "Opcional"}
                fullWidth
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
          )}

          <Grid size={12}>
            <FormControlLabel
              control={
                <Switch
                  checked={form.hasMicrochip}
                  onChange={(e) => setField("hasMicrochip", e.target.checked)}
                />
              }
              label="Tem microchip"
            />
          </Grid>

          {form.hasMicrochip && (
            <>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Número do microchip"
                  value={form.microchip}
                  onChange={(e) => setField("microchip", onlyDigits(e.target.value).slice(0, 15))}
                  error={!!showError("microchip")}
                  helperText={showError("microchip") ?? "15 dígitos"}
                  required
                  fullWidth
                  slotProps={{ htmlInput: { inputMode: "numeric" } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Data de implantação"
                  type="date"
                  value={form.microchipImplantDate}
                  onChange={(e) => setField("microchipImplantDate", e.target.value)}
                  error={!!showError("microchipImplantDate")}
                  helperText={showError("microchipImplantDate") ?? "Opcional"}
                  fullWidth
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Local do implante"
                  value={form.microchipLocation}
                  onChange={(e) => setField("microchipLocation", e.target.value)}
                  helperText="Ex.: entre as escápulas"
                  fullWidth
                  slotProps={{ htmlInput: { maxLength: 80 } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Fabricante/marca"
                  value={form.microchipBrand}
                  onChange={(e) => setField("microchipBrand", e.target.value)}
                  fullWidth
                  slotProps={{ htmlInput: { maxLength: 80 } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  label="Duração do chip (anos)"
                  value={form.microchipDurationYears}
                  onChange={(e) =>
                    setField("microchipDurationYears", onlyDigits(e.target.value).slice(0, 2))
                  }
                  error={!!showError("microchipDurationYears")}
                  helperText={
                    showError("microchipDurationYears") ??
                    (renewalDate
                      ? `Nova implantação prevista em ${formatDate(renewalDate)}`
                      : "Tempo até a nova implantação (opcional)")
                  }
                  fullWidth
                  slotProps={{ htmlInput: { inputMode: "numeric" } }}
                />
              </Grid>
            </>
          )}

          <Section>Observações</Section>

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
        <Button type="submit" variant="contained" loading={isPending} disabled={photoProcessing}>
          {isEditing ? "Salvar alterações" : "Cadastrar pet"}
        </Button>
      </DialogActions>
    </Box>
  );
}

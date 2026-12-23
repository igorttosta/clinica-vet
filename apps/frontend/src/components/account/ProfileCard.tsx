"use client";

import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import EditIcon from "@mui/icons-material/Edit";
import type { Address, AuthUser } from "shared-types";
import { useUpdateMyProfile } from "@/hooks/useUpdateMyProfile";
import { formatAddress, formatDate } from "@/lib/format";
import { formatCep, formatCpf, formatPhone, onlyDigits } from "@/lib/masks";

export function ProfileCard({ user }: { user: AuthUser }) {
  const [isEditing, setIsEditing] = useState(false);
  const [saved, setSaved] = useState(false);

  return (
    <>
      {isEditing ? (
        <ProfileForm
          user={user}
          onCancel={() => setIsEditing(false)}
          onSaved={() => {
            setIsEditing(false);
            setSaved(true);
          }}
        />
      ) : (
        <ProfileView user={user} onEdit={() => setIsEditing(true)} />
      )}

      <Snackbar
        open={saved}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        autoHideDuration={4000}
        onClose={() => setSaved(false)}
        message="Dados atualizados."
      />
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" component="div">
        {label}
      </Typography>
      <Typography>{value}</Typography>
    </Box>
  );
}

function ProfileView({ user, onEdit }: { user: AuthUser; onEdit: () => void }) {
  return (
    <Paper variant="outlined" className="p-4 sm:p-6">
      <Box className="mb-4 flex items-center justify-between gap-2">
        <Typography variant="h6" component="h2">
          Dados pessoais
        </Typography>
        <Button startIcon={<EditIcon />} onClick={onEdit}>
          Editar
        </Button>
      </Box>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Field label="Nome completo" value={user.name} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Field label="E-mail" value={user.email} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Field label="CPF" value={formatCpf(user.cpf)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Field label="Data de nascimento" value={formatDate(user.birthDate)} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Field
            label="Telefone"
            value={user.phone ? formatPhone(user.phone) : "Não informado"}
          />
        </Grid>
        <Grid size={12}>
          <Field label="Endereço" value={formatAddress(user.address) ?? "Não informado"} />
        </Grid>
      </Grid>
    </Paper>
  );
}

type AddressForm = Record<keyof Address, string>;

interface FormState {
  name: string;
  birthDate: string;
  phone: string;
  address: AddressForm;
}

function toFormState(user: AuthUser): FormState {
  return {
    name: user.name,
    birthDate: user.birthDate ?? "",
    phone: user.phone ?? "",
    address: {
      zipCode: user.address.zipCode ?? "",
      street: user.address.street ?? "",
      number: user.address.number ?? "",
      complement: user.address.complement ?? "",
      neighborhood: user.address.neighborhood ?? "",
      city: user.address.city ?? "",
      state: user.address.state ?? "",
    },
  };
}

function nullIfEmpty(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function validate(form: FormState) {
  const errors: Partial<Record<"name" | "phone" | "zipCode" | "state" | "birthDate", string>> = {};
  if (!form.name.trim()) errors.name = "Informe o seu nome.";
  if (form.phone && !/^\d{10,11}$/.test(form.phone)) {
    errors.phone = "Informe DDD + número (10 ou 11 dígitos).";
  }
  if (form.address.zipCode && form.address.zipCode.length !== 8) {
    errors.zipCode = "O CEP tem 8 dígitos.";
  }
  if (form.address.state && form.address.state.length !== 2) {
    errors.state = "Use a sigla (ex.: SP).";
  }
  if (form.birthDate && form.birthDate > new Date().toISOString().slice(0, 10)) {
    errors.birthDate = "A data não pode ser futura.";
  }
  return errors;
}

function ProfileForm({
  user,
  onCancel,
  onSaved,
}: {
  user: AuthUser;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormState>(() => toFormState(user));
  const [submitted, setSubmitted] = useState(false);
  const update = useUpdateMyProfile();

  const errors = validate(form);
  const showError = (field: keyof typeof errors) =>
    submitted ? errors[field] : undefined;

  const setField = (field: "name" | "birthDate" | "phone", value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const setAddressField = (field: keyof Address, value: string) =>
    setForm((prev) => ({ ...prev, address: { ...prev.address, [field]: value } }));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;

    update.mutate(
      {
        name: form.name.trim(),
        birthDate: nullIfEmpty(form.birthDate),
        phone: nullIfEmpty(form.phone),
        address: {
          zipCode: nullIfEmpty(form.address.zipCode),
          street: nullIfEmpty(form.address.street),
          number: nullIfEmpty(form.address.number),
          complement: nullIfEmpty(form.address.complement),
          neighborhood: nullIfEmpty(form.address.neighborhood),
          city: nullIfEmpty(form.address.city),
          state: nullIfEmpty(form.address.state)?.toUpperCase() ?? null,
        },
      },
      { onSuccess: onSaved }
    );
  };

  return (
    <Paper variant="outlined" className="p-4 sm:p-6">
      <Typography variant="h6" component="h2" sx={{ mb: 2 }}>
        Editar dados pessoais
      </Typography>

      <Box component="form" onSubmit={handleSubmit} noValidate>
        <Grid container spacing={2}>
          <Grid size={12}>
            <TextField
              label="Nome completo"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              error={!!showError("name")}
              helperText={showError("name")}
              required
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="E-mail"
              value={user.email}
              disabled
              fullWidth
              helperText="Para trocar o e-mail, fale com a clínica."
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="CPF"
              value={formatCpf(user.cpf)}
              disabled
              fullWidth
              helperText="O CPF identifica a sua conta e não pode ser alterado."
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
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              label="Telefone"
              value={formatPhone(form.phone)}
              onChange={(e) => setField("phone", onlyDigits(e.target.value).slice(0, 11))}
              error={!!showError("phone")}
              helperText={showError("phone")}
              fullWidth
              slotProps={{ htmlInput: { inputMode: "numeric" } }}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              label="CEP"
              value={formatCep(form.address.zipCode)}
              onChange={(e) =>
                setAddressField("zipCode", onlyDigits(e.target.value).slice(0, 8))
              }
              error={!!showError("zipCode")}
              helperText={showError("zipCode")}
              fullWidth
              slotProps={{ htmlInput: { inputMode: "numeric" } }}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 8 }}>
            <TextField
              label="Rua"
              value={form.address.street}
              onChange={(e) => setAddressField("street", e.target.value)}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <TextField
              label="Número"
              value={form.address.number}
              onChange={(e) => setAddressField("number", e.target.value)}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <TextField
              label="Complemento"
              value={form.address.complement}
              onChange={(e) => setAddressField("complement", e.target.value)}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 5 }}>
            <TextField
              label="Bairro"
              value={form.address.neighborhood}
              onChange={(e) => setAddressField("neighborhood", e.target.value)}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 8, sm: 9 }}>
            <TextField
              label="Cidade"
              value={form.address.city}
              onChange={(e) => setAddressField("city", e.target.value)}
              fullWidth
            />
          </Grid>
          <Grid size={{ xs: 4, sm: 3 }}>
            <TextField
              label="UF"
              value={form.address.state}
              onChange={(e) =>
                setAddressField(
                  "state",
                  e.target.value.replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase()
                )
              }
              error={!!showError("state")}
              helperText={showError("state")}
              fullWidth
            />
          </Grid>
        </Grid>

        {update.isError && (
          <Alert severity="error" className="mt-4">
            {update.error instanceof Error
              ? update.error.message
              : "Não foi possível salvar os dados."}
          </Alert>
        )}

        <Box className="mt-4 flex justify-end gap-2">
          <Button onClick={onCancel} disabled={update.isPending}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" loading={update.isPending}>
            Salvar alterações
          </Button>
        </Box>
      </Box>
    </Paper>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useChangePassword } from "@/hooks/useChangePassword";
import { MIN_PASSWORD_LENGTH } from "@/lib/password";
const emptyForm = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function ChangePasswordCard() {
  const [form, setForm] = useState(emptyForm);
  const [submitted, setSubmitted] = useState(false);
  const changePassword = useChangePassword();

  const errors = {
    newPassword:
      form.newPassword.length < MIN_PASSWORD_LENGTH
        ? `A nova senha deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres.`
        : form.newPassword === form.currentPassword
          ? "A nova senha deve ser diferente da atual."
          : undefined,
    confirmPassword:
      form.confirmPassword !== form.newPassword
        ? "As senhas não coincidem."
        : undefined,
  };

  const handleChange =
    (field: keyof typeof emptyForm) => (value: string) => {
      if (changePassword.isSuccess || changePassword.isError) changePassword.reset();
      setForm((prev) => ({ ...prev, [field]: value }));
    };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (errors.newPassword || errors.confirmPassword) return;

    changePassword.mutate(
      { currentPassword: form.currentPassword, newPassword: form.newPassword },
      {
        onSuccess: () => {
          setForm(emptyForm);
          setSubmitted(false);
        },
      }
    );
  };

  return (
    <Paper variant="outlined" className="p-4 sm:p-6">
      <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
        Alterar senha
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Informe a senha atual e escolha uma nova.
      </Typography>

      <Box component="form" onSubmit={handleSubmit} noValidate className="flex max-w-sm flex-col gap-4">
        <TextField
          label="Senha atual"
          type="password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={(e) => handleChange("currentPassword")(e.target.value)}
          required
          fullWidth
        />
        <TextField
          label="Nova senha"
          type="password"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={(e) => handleChange("newPassword")(e.target.value)}
          error={submitted && !!errors.newPassword}
          helperText={submitted ? errors.newPassword : `Mínimo de ${MIN_PASSWORD_LENGTH} caracteres.`}
          required
          fullWidth
        />
        <TextField
          label="Confirmar nova senha"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={(e) => handleChange("confirmPassword")(e.target.value)}
          error={submitted && !!errors.confirmPassword}
          helperText={submitted ? errors.confirmPassword : undefined}
          required
          fullWidth
        />

        {changePassword.isError && (
          <Alert severity="error">
            {changePassword.error instanceof Error
              ? changePassword.error.message
              : "Não foi possível alterar a senha."}
          </Alert>
        )}
        {changePassword.isSuccess && (
          <Alert severity="success">Senha alterada com sucesso.</Alert>
        )}

        <Box>
          <Button type="submit" variant="contained" loading={changePassword.isPending}>
            Alterar senha
          </Button>
        </Box>
      </Box>
    </Paper>
  );
}

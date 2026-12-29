"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import type { AuthUser, UpdateUserInput } from "shared-types";
import { emptyToNull, Field, FormSection } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordForm } from "@/components/pets/record/useRecordForm";
import { usersApi } from "@/lib/api/users";
import { formatCep, formatCpf, formatPhone, onlyDigits } from "@/lib/masks";
import { onlyState, profileErrors } from "@/lib/profile";
import { useAuthStore } from "@/store/authStore";

interface Props {
  open: boolean;
  user: AuthUser | null;
  // Observações da clínica sobre o cliente. Sem a prop, o campo não aparece.
  notes?: string | null;
  onSaved: () => void;
  onClose: () => void;
}

// Edição dos dados de qualquer conta (só admin), inclusive CPF e e-mail.
export function EditUserDialog({ open, user, notes, onSaved, onClose }: Props) {
  return (
    <FormDialog open={open} onClose={onClose}>
      {user && <UserForm user={user} notes={notes} onSaved={onSaved} onClose={onClose} />}
    </FormDialog>
  );
}

function UserForm({
  user,
  notes,
  onSaved,
  onClose,
}: Omit<Props, "open" | "user"> & { user: AuthUser }) {
  const queryClient = useQueryClient();
  const currentId = useAuthStore((s) => s.user?.id);
  const setUser = useAuthStore((s) => s.setUser);

  const update = useMutation({
    mutationFn: (data: UpdateUserInput) => usersApi.update(user.id, data),
    onSuccess: (saved) => {
      if (saved.id === currentId) setUser(saved);
      // Nome, contato e CPF aparecem em várias telas (e o CPF muda o código dos pets).
      queryClient.invalidateQueries();
      onSaved();
    },
  });

  const form = useRecordForm(
    {
      name: user.name,
      cpf: user.cpf,
      email: user.email,
      birthDate: user.birthDate ?? "",
      phone: user.phone ?? "",
      zipCode: user.address.zipCode ?? "",
      street: user.address.street ?? "",
      number: user.address.number ?? "",
      complement: user.address.complement ?? "",
      neighborhood: user.address.neighborhood ?? "",
      city: user.address.city ?? "",
      state: user.address.state ?? "",
      notes: notes ?? "",
      password: "",
    },
    (values) => ({
      ...profileErrors(values),
      cpf: values.cpf.length === 11 ? undefined : "O CPF deve ter 11 números.",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
        ? undefined
        : "Informe um e-mail válido.",
      password:
        identityChanged(values) && !values.password ? "Confirme com a sua senha." : undefined,
    })
  );

  // CPF e e-mail identificam a conta: mudar qualquer um pede a senha de quem está mudando.
  function identityChanged(values: { cpf: string; email: string }) {
    return (
      values.cpf !== user.cpf || values.email.trim().toLowerCase() !== user.email.toLowerCase()
    );
  }

  const send = () => {
    const v = form.values;
    update.mutate({
      name: v.name.trim(),
      cpf: v.cpf,
      email: v.email.trim(),
      birthDate: emptyToNull(v.birthDate),
      phone: emptyToNull(v.phone),
      address: {
        zipCode: emptyToNull(v.zipCode),
        street: emptyToNull(v.street),
        number: emptyToNull(v.number),
        complement: emptyToNull(v.complement),
        neighborhood: emptyToNull(v.neighborhood),
        city: emptyToNull(v.city),
        state: emptyToNull(v.state),
      },
      notes: notes === undefined ? undefined : emptyToNull(v.notes),
      confirmPassword: identityChanged(v) ? v.password : undefined,
    });
  };

  return (
    <FormBody
      title="Editar dados"
      subtitle={user.name}
      isPending={update.isPending}
      errorMessage={update.error?.message}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        label="Nome completo"
        value={form.values.name}
        onChange={(v) => form.set("name", v)}
        error={form.error("name")}
        maxLength={120}
        required
      />
      <Field
        size={6}
        label="CPF"
        value={formatCpf(form.values.cpf)}
        onChange={(v) => form.set("cpf", onlyDigits(v).slice(0, 11))}
        error={form.error("cpf")}
        helperText={
          notes !== undefined && form.values.cpf !== user.cpf
            ? "O código dos pets muda junto."
            : undefined
        }
        inputMode="numeric"
        required
      />
      <Field
        size={6}
        type="date"
        label="Data de nascimento"
        value={form.values.birthDate}
        onChange={(v) => form.set("birthDate", v)}
        error={form.error("birthDate")}
      />
      <Field
        size={6}
        label="E-mail"
        value={form.values.email}
        onChange={(v) => form.set("email", v)}
        error={form.error("email")}
        maxLength={160}
        required
      />
      <Field
        size={6}
        label="Telefone"
        value={formatPhone(form.values.phone)}
        onChange={(v) => form.set("phone", onlyDigits(v).slice(0, 11))}
        error={form.error("phone")}
        inputMode="numeric"
      />

      <FormSection>Endereço</FormSection>
      <Field
        size={4}
        label="CEP"
        value={formatCep(form.values.zipCode)}
        onChange={(v) => form.set("zipCode", onlyDigits(v).slice(0, 8))}
        error={form.error("zipCode")}
        inputMode="numeric"
      />
      <Field size={8} label="Rua" value={form.values.street} onChange={(v) => form.set("street", v)} />
      <Field size={4} label="Número" value={form.values.number} onChange={(v) => form.set("number", v)} />
      <Field
        size={4}
        label="Complemento"
        value={form.values.complement}
        onChange={(v) => form.set("complement", v)}
      />
      <Field
        size={4}
        label="Bairro"
        value={form.values.neighborhood}
        onChange={(v) => form.set("neighborhood", v)}
      />
      <Field size={8} label="Cidade" value={form.values.city} onChange={(v) => form.set("city", v)} />
      <Field
        size={4}
        label="UF"
        value={form.values.state}
        onChange={(v) => form.set("state", onlyState(v))}
        error={form.error("state")}
      />

      {notes !== undefined && (
        <Field
          label="Observações da clínica"
          value={form.values.notes}
          onChange={(v) => form.set("notes", v)}
          maxLength={500}
          multiline
          rows={2}
        />
      )}

      {identityChanged(form.values) && (
        <>
          <Grid size={12}>
            <Alert severity="warning">
              CPF e e-mail identificam a conta. Confirme a mudança com a sua senha.
            </Alert>
          </Grid>
          <Field
            type="password"
            label="Sua senha"
            value={form.values.password}
            onChange={(v) => form.set("password", v)}
            error={form.error("password")}
            required
          />
        </>
      )}
    </FormBody>
  );
}

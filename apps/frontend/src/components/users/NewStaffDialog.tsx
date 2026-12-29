"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import MenuItem from "@mui/material/MenuItem";
import type { AuthUser, CreateStaffInput } from "shared-types";
import { Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordForm } from "@/components/pets/record/useRecordForm";
import { usersApi } from "@/lib/api/users";
import { formatCpf, formatPhone, onlyDigits } from "@/lib/masks";
import { ROLE_LABELS } from "@/lib/roles";

interface Props {
  open: boolean;
  onCreated: (user: AuthUser) => void;
  onClose: () => void;
}

export function NewStaffDialog({ open, onCreated, onClose }: Props) {
  return (
    <FormDialog open={open} onClose={onClose}>
      <StaffForm onCreated={onCreated} onClose={onClose} />
    </FormDialog>
  );
}

function StaffForm({ onCreated, onClose }: Omit<Props, "open">) {
  const queryClient = useQueryClient();
  const create = useMutation({
    mutationFn: (data: CreateStaffInput) => usersApi.createStaff(data),
    onSuccess: (user) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["professionals"] });
      onCreated(user);
    },
  });

  const form = useRecordForm(
    { name: "", cpf: "", email: "", phone: "", role: "", crmv: "", groomerType: "", password: "" },
    (values) => ({
      name: values.name.trim() ? undefined : "Informe o nome.",
      cpf: values.cpf.length === 11 ? undefined : "O CPF deve ter 11 números.",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
        ? undefined
        : "Informe um e-mail válido.",
      phone: values.phone.length >= 10 ? undefined : "Informe o telefone com DDD.",
      role: values.role ? undefined : "Escolha o perfil.",
      crmv:
        values.role !== "VETERINARIO" || /^[A-Z]{2}-\d{3,6}$/.test(values.crmv)
          ? undefined
          : "Use o formato UF-número (ex.: SP-12345).",
      groomerType:
        values.role !== "BANHO_TOSA" || values.groomerType ? undefined : "Escolha a função.",
      password: values.password ? undefined : "Confirme com a sua senha.",
    })
  );

  const send = () =>
    create.mutate({
      name: form.values.name.trim(),
      cpf: form.values.cpf,
      email: form.values.email.trim(),
      phone: form.values.phone,
      role: form.values.role as CreateStaffInput["role"],
      crmv: form.values.role === "VETERINARIO" ? form.values.crmv : undefined,
      groomerType:
        form.values.role === "BANHO_TOSA"
          ? (form.values.groomerType as CreateStaffInput["groomerType"])
          : undefined,
      confirmPassword: form.values.password,
    });

  return (
    <FormBody
      title="Novo funcionário"
      submitLabel="Cadastrar"
      isPending={create.isPending}
      errorMessage={create.error?.message}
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
        autoFocus
      />
      <Field
        size={6}
        label="CPF"
        value={formatCpf(form.values.cpf)}
        onChange={(v) => form.set("cpf", onlyDigits(v).slice(0, 11))}
        error={form.error("cpf")}
        inputMode="numeric"
        required
      />
      <Field
        size={6}
        label="Telefone"
        value={formatPhone(form.values.phone)}
        onChange={(v) => form.set("phone", onlyDigits(v).slice(0, 11))}
        error={form.error("phone")}
        inputMode="numeric"
        required
      />
      <Field
        label="E-mail"
        value={form.values.email}
        onChange={(v) => form.set("email", v)}
        error={form.error("email")}
        maxLength={160}
        required
      />
      <Field
        size={6}
        label="Perfil"
        value={form.values.role}
        onChange={(v) => form.set("role", v)}
        error={form.error("role")}
        select
        required
      >
        {(["ADMIN", "ATENDENTE", "VETERINARIO", "BANHO_TOSA"] as const).map((role) => (
          <MenuItem key={role} value={role}>
            {ROLE_LABELS[role]}
          </MenuItem>
        ))}
      </Field>
      {form.values.role === "VETERINARIO" && (
        <Field
          size={6}
          label="CRMV"
          value={form.values.crmv}
          onChange={(v) => form.set("crmv", v.toUpperCase())}
          error={form.error("crmv")}
          helperText="Ex.: SP-12345"
          maxLength={9}
          required
        />
      )}
      {form.values.role === "BANHO_TOSA" && (
        <Field
          size={6}
          label="Função"
          value={form.values.groomerType}
          onChange={(v) => form.set("groomerType", v)}
          error={form.error("groomerType")}
          select
          required
        >
          <MenuItem value="BANHISTA">Banhista</MenuItem>
          <MenuItem value="TOSADOR">Tosador(a)</MenuItem>
        </Field>
      )}
      <Field
        label="Sua senha"
        type="password"
        value={form.values.password}
        onChange={(v) => form.set("password", v)}
        error={form.error("password")}
        helperText="Para confirmar que é você."
        required
      />
    </FormBody>
  );
}

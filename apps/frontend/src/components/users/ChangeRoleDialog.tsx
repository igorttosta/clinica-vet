"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Alert from "@mui/material/Alert";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import type { AuthUser, ProfessionalProfile, Role, UpdateUserRoleInput } from "shared-types";
import { Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordForm } from "@/components/pets/record/useRecordForm";
import { usersApi } from "@/lib/api/users";
import { upcomingWarning } from "@/lib/professionals";
import { ROLE_LABELS, ROLES } from "@/lib/roles";
import { PROFESSIONAL_TYPE_LABELS } from "@/lib/schedule";
import { useAuthStore } from "@/store/authStore";

interface Props {
  open: boolean;
  user: AuthUser | null;
  // Cadastros profissionais da pessoa, para preencher o que ela já tinha.
  records: ProfessionalProfile[];
  onClose: () => void;
}

export function ChangeRoleDialog({ open, user, records, onClose }: Props) {
  return (
    <FormDialog open={open} onClose={onClose}>
      {user && <RoleForm user={user} records={records} onClose={onClose} />}
    </FormDialog>
  );
}

function RoleForm({ user, records, onClose }: Omit<Props, "open" | "user"> & { user: AuthUser }) {
  const queryClient = useQueryClient();
  const actingUserId = useAuthStore((s) => s.user?.id) ?? "";
  const update = useMutation({
    mutationFn: (data: UpdateUserRoleInput) => usersApi.updateRole(user.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["professionals"] });
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      onClose();
    },
  });

  const vet = records.find((p) => p.type === "VETERINARIO");
  const groomer = records.find((p) => p.type !== "VETERINARIO");

  const form = useRecordForm(
    {
      role: user.role as string,
      crmv: vet?.crmv ?? "",
      groomerType: groomer?.type ?? "",
      password: "",
    },
    (values) => ({
      crmv:
        values.role !== "VETERINARIO" || /^[A-Z]{2}-\d{3,6}$/.test(values.crmv)
          ? undefined
          : "Use o formato UF-número (ex.: SP-12345).",
      groomerType:
        values.role !== "BANHO_TOSA" || values.groomerType ? undefined : "Escolha a função.",
      password: values.password ? undefined : "Confirme com a sua senha.",
    })
  );

  const role = form.values.role as Role;
  // Só há o que avisar quando a pessoa deixa de atender como atendia.
  const leaving = records.find((p) => p.active);
  const keeps =
    leaving && role === (leaving.type === "VETERINARIO" ? "VETERINARIO" : "BANHO_TOSA");

  const send = () =>
    update.mutate({
      actingUserId,
      role,
      crmv: role === "VETERINARIO" ? form.values.crmv : undefined,
      groomerType:
        role === "BANHO_TOSA"
          ? (form.values.groomerType as UpdateUserRoleInput["groomerType"])
          : undefined,
      confirmPassword: form.values.password,
    });

  return (
    <FormBody
      title="Alterar perfil"
      subtitle={user.name}
      isPending={update.isPending}
      errorMessage={update.error?.message}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field select label="Perfil" value={role} onChange={(v) => form.set("role", v)}>
        {ROLES.map((option) => (
          <MenuItem key={option} value={option}>
            {ROLE_LABELS[option]}
          </MenuItem>
        ))}
      </Field>
      {role === "VETERINARIO" && (
        <Field
          label="CRMV"
          value={form.values.crmv}
          onChange={(v) => form.set("crmv", v.toUpperCase())}
          error={form.error("crmv")}
          helperText="Ex.: SP-12345"
          maxLength={9}
          required
        />
      )}
      {role === "BANHO_TOSA" && (
        <Field
          select
          label="Função"
          value={form.values.groomerType}
          onChange={(v) => form.set("groomerType", v)}
          error={form.error("groomerType")}
          required
        >
          <MenuItem value="BANHISTA">{PROFESSIONAL_TYPE_LABELS.BANHISTA}</MenuItem>
          <MenuItem value="TOSADOR">{PROFESSIONAL_TYPE_LABELS.TOSADOR}</MenuItem>
        </Field>
      )}
      {leaving && !keeps && leaving.upcomingAppointments > 0 && (
        <Grid size={12}>
          <Alert severity="warning">
            {upcomingWarning(user.name, leaving.upcomingAppointments)}
          </Alert>
        </Grid>
      )}
      <Field
        type="password"
        label="Sua senha"
        value={form.values.password}
        onChange={(v) => form.set("password", v)}
        error={form.error("password")}
        required
      />
    </FormBody>
  );
}

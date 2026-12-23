"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import type { AuthUser, Role } from "shared-types";
import { RequireRole } from "@/components/admin/RequireRole";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountStatusChip } from "@/components/admin/AccountStatusChip";
import { ConfirmWithPasswordDialog } from "@/components/common/ConfirmWithPasswordDialog";
import { DataView } from "@/components/common/DataView";
import { EntityCard } from "@/components/common/EntityCard";
import { PageHeader } from "@/components/common/PageHeader";
import { ViewToggle } from "@/components/common/ViewToggle";
import { useUsersList } from "@/hooks/useUsersList";
import { useUpdateUserRole } from "@/hooks/useUpdateUserRole";
import { useViewMode } from "@/hooks/useViewMode";
import { useAuthStore } from "@/store/authStore";
import { formatCpf } from "@/lib/masks";

const ROLE_OPTIONS: Role[] = [
  "ADMIN",
  "VETERINARIO",
  "ATENDENTE",
  "BANHO_TOSA",
  "CLIENTE",
];

export default function UsuariosPage() {
  return (
    <RequireRole roles={["ADMIN"]}>
      <UsuariosList />
    </RequireRole>
  );
}

function UsuariosList() {
  const { data, isLoading, isError, refetch } = useUsersList();
  const currentUser = useAuthStore((s) => s.user);
  const updateRole = useUpdateUserRole();
  const [view, setView] = useViewMode("usuarios");

  const [editingUser, setEditingUser] = useState<AuthUser | null>(null);
  const [newRole, setNewRole] = useState<Role>("CLIENTE");

  const openEditor = (user: AuthUser) => {
    setEditingUser(user);
    setNewRole(user.role);
    updateRole.reset();
  };

  const handleConfirm = (password: string) => {
    if (!editingUser || !currentUser) return;
    updateRole.mutate(
      {
        id: editingUser.id,
        actingUserId: currentUser.id,
        role: newRole,
        confirmPassword: password,
      },
      { onSuccess: () => setEditingUser(null) }
    );
  };

  // Chip de perfil: clicável para abrir o editor, exceto na própria linha.
  const renderRole = (u: AuthUser) => {
    const isSelf = u.id === currentUser?.id;
    const chip = (
      <Chip
        label={u.role}
        size="small"
        onClick={isSelf ? undefined : () => openEditor(u)}
        className={isSelf ? "" : "cursor-pointer"}
      />
    );
    return isSelf ? (
      <Tooltip title="Você não pode alterar seu próprio perfil">{chip}</Tooltip>
    ) : (
      chip
    );
  };

  return (
    <Box>
      <PageHeader title="Usuários" actions={<ViewToggle value={view} onChange={setView} />} />

      {isLoading && (
        <Box className="flex justify-center py-12">
          <CircularProgress />
        </Box>
      )}

      {isError && (
        <ErrorState message="Erro ao carregar usuários." onRetry={() => refetch()} />
      )}

      {data && (
        <DataView
          items={data}
          view={view}
          getKey={(u) => u.id}
          columns={[
            { header: "Nome", render: (u) => u.name },
            { header: "CPF", render: (u) => formatCpf(u.cpf) },
            { header: "E-mail", render: (u) => u.email },
            { header: "Perfil", render: renderRole },
            { header: "Status", render: (u) => <AccountStatusChip status={u.accountStatus} /> },
          ]}
          renderCard={(u) => (
            <EntityCard
              title={u.name}
              subtitle={u.email}
              badges={
                <>
                  {renderRole(u)}
                  <AccountStatusChip status={u.accountStatus} />
                </>
              }
              details={[{ label: "CPF", value: formatCpf(u.cpf) }]}
            />
          )}
        />
      )}

      <ConfirmWithPasswordDialog
        open={!!editingUser}
        title="Alterar perfil"
        description={`Você está prestes a mudar o perfil de ${editingUser?.name}.`}
        confirmLabel="Salvar"
        isPending={updateRole.isPending}
        errorMessage={
          updateRole.isError && updateRole.error instanceof Error
            ? updateRole.error.message
            : null
        }
        onConfirm={handleConfirm}
        onClose={() => setEditingUser(null)}
      >
        <TextField
          select
          label="Novo perfil"
          value={newRole}
          onChange={(e) => setNewRole(e.target.value as Role)}
          fullWidth
        >
          {ROLE_OPTIONS.map((role) => (
            <MenuItem key={role} value={role}>
              {role}
            </MenuItem>
          ))}
        </TextField>
      </ConfirmWithPasswordDialog>
    </Box>
  );
}

"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Tooltip from "@mui/material/Tooltip";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import BlockIcon from "@mui/icons-material/Block";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import EditIcon from "@mui/icons-material/Edit";
import KeyOutlinedIcon from "@mui/icons-material/KeyOutlined";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import type { AuthUser } from "shared-types";
import { AccessLinkDialog } from "@/components/access/AccessLinkDialog";
import { RequireRole } from "@/components/admin/RequireRole";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountStatusChip } from "@/components/admin/AccountStatusChip";
import { DataView } from "@/components/common/DataView";
import { EntityCard } from "@/components/common/EntityCard";
import { PageHeader } from "@/components/common/PageHeader";
import { ViewToggle } from "@/components/common/ViewToggle";
import { useRecordDialog } from "@/components/pets/record/useRecordForm";
import { ChangeRoleDialog } from "@/components/users/ChangeRoleDialog";
import { EditUserDialog } from "@/components/users/EditUserDialog";
import { NewStaffDialog } from "@/components/users/NewStaffDialog";
import { StaffStatusDialog } from "@/components/users/StaffStatusDialog";
import { UserActionsMenu, type UserAction } from "@/components/users/UserActionsMenu";
import { useProfessionals } from "@/hooks/useProfessionals";
import { useUsersList } from "@/hooks/useUsersList";
import { useViewMode } from "@/hooks/useViewMode";
import { useAuthStore } from "@/store/authStore";
import { formatCpf } from "@/lib/masks";
import { ROLE_LABELS } from "@/lib/roles";

export default function UsuariosPage() {
  return (
    <RequireRole roles={["ADMIN"]}>
      <UsuariosList />
    </RequireRole>
  );
}

function UsuariosList() {
  const { data, isLoading, isError, refetch } = useUsersList();
  const professionals = useProfessionals();
  const currentUser = useAuthStore((s) => s.user);
  const [view, setView] = useViewMode("usuarios");

  const editDialog = useRecordDialog<AuthUser>();
  const roleDialog = useRecordDialog<AuthUser>();
  const statusDialog = useRecordDialog<AuthUser>();
  const [creating, setCreating] = useState(false);
  const [linkFor, setLinkFor] = useState<AuthUser | null>(null);

  const recordsOf = (u: AuthUser | null) =>
    professionals.data?.filter((p) => p.userId === u?.id) ?? [];

  // Perfil e acesso não valem para a própria conta; o bloqueio de cliente fica no cadastro dele.
  const actionsFor = (u: AuthUser): UserAction[] => {
    const isSelf = u.id === currentUser?.id;
    const inactive = u.accountStatus === "INATIVO";
    const actions: UserAction[] = [
      { label: "Editar dados", icon: <EditIcon fontSize="small" />, onClick: () => editDialog.show(u) },
    ];
    if (isSelf) return actions;

    actions.push({
      label: "Alterar perfil",
      icon: <BadgeOutlinedIcon fontSize="small" />,
      onClick: () => roleDialog.show(u),
    });
    if (!inactive) {
      actions.push({
        label: "Enviar link de senha",
        icon: <KeyOutlinedIcon fontSize="small" />,
        onClick: () => setLinkFor(u),
      });
    }
    if (u.role !== "CLIENTE") {
      actions.push({
        label: inactive ? "Reativar acesso" : "Desativar acesso",
        icon: inactive ? (
          <CheckCircleOutlinedIcon fontSize="small" />
        ) : (
          <BlockIcon fontSize="small" />
        ),
        onClick: () => statusDialog.show(u),
      });
    }
    return actions;
  };

  // Chip de perfil: clicável para abrir o editor, exceto na própria linha.
  const renderRole = (u: AuthUser) => {
    const isSelf = u.id === currentUser?.id;
    const chip = (
      <Chip
        label={ROLE_LABELS[u.role]}
        size="small"
        onClick={isSelf ? undefined : () => roleDialog.show(u)}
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
      <PageHeader
        title="Usuários"
        actions={
          <Box className="flex items-center gap-2">
            <ViewToggle value={view} onChange={setView} />
            <Button
              variant="contained"
              startIcon={<PersonAddAlt1Icon />}
              onClick={() => setCreating(true)}
            >
              Novo funcionário
            </Button>
          </Box>
        }
      />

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
            {
              header: "Status",
              render: (u) => (
                // O menu fica junto do status: uma coluna a mais não cabe em tela média.
                <Box className="flex items-center gap-1">
                  <AccountStatusChip status={u.accountStatus} />
                  <UserActionsMenu name={u.name} actions={actionsFor(u)} />
                </Box>
              ),
            },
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
              actions={
                <>
                  <Button size="small" startIcon={<EditIcon />} onClick={() => editDialog.show(u)}>
                    Editar dados
                  </Button>
                  <UserActionsMenu name={u.name} actions={actionsFor(u)} />
                </>
              }
            />
          )}
        />
      )}

      <NewStaffDialog
        open={creating}
        onClose={() => setCreating(false)}
        // Cadastrou: já abre o envio do link.
        onCreated={(user) => {
          setCreating(false);
          setLinkFor(user);
        }}
      />

      <AccessLinkDialog user={linkFor} onClose={() => setLinkFor(null)} />

      <EditUserDialog
        open={editDialog.open}
        user={editDialog.record}
        onSaved={editDialog.close}
        onClose={editDialog.close}
      />

      <ChangeRoleDialog
        open={roleDialog.open}
        user={roleDialog.record}
        records={recordsOf(roleDialog.record)}
        onClose={roleDialog.close}
      />

      <StaffStatusDialog
        open={statusDialog.open}
        user={statusDialog.record}
        upcomingAppointments={
          recordsOf(statusDialog.record).find((p) => p.active)?.upcomingAppointments ?? 0
        }
        onClose={statusDialog.close}
      />
    </Box>
  );
}

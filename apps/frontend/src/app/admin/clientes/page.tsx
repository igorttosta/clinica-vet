"use client";

import { useState } from "react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import MenuItem from "@mui/material/MenuItem";
import MuiLink from "@mui/material/Link";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import type { ClientProfile } from "shared-types";
import { useClients } from "@/hooks/useClients";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useUpdateClientStatus } from "@/hooks/useUpdateClientStatus";
import { useViewMode } from "@/hooks/useViewMode";
import { formatCpf } from "@/lib/masks";
import { useAuthStore } from "@/store/authStore";
import { RequireRole } from "@/components/admin/RequireRole";
import { RegisterClientFlow } from "@/components/clients/RegisterClientFlow";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountStatusChip } from "@/components/admin/AccountStatusChip";
import { ConfirmWithPasswordDialog } from "@/components/common/ConfirmWithPasswordDialog";
import { DataView } from "@/components/common/DataView";
import { EntityCard } from "@/components/common/EntityCard";
import { PageHeader } from "@/components/common/PageHeader";
import { ViewToggle } from "@/components/common/ViewToggle";

export default function ClientesPage() {
  return (
    <RequireRole roles={["ADMIN", "ATENDENTE"]}>
      <ClientesList />
    </RequireRole>
  );
}

function ClientesList() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const { data, isPending, isFetching, isError, refetch } = useClients(debouncedSearch);

  const currentUser = useAuthStore((s) => s.user);
  const updateStatus = useUpdateClientStatus();
  const [view, setView] = useViewMode("clientes");
  const [registering, setRegistering] = useState(false);
  const router = useRouter();

  const [editingClient, setEditingClient] = useState<ClientProfile | null>(null);
  const [newStatus, setNewStatus] = useState<"ATIVO" | "BLOQUEADO">("ATIVO");
  const [reason, setReason] = useState("");

  const openEditor = (client: ClientProfile) => {
    setEditingClient(client);
    setNewStatus(client.user.accountStatus === "ATIVO" ? "BLOQUEADO" : "ATIVO");
    setReason(client.blockedReason ?? "");
    updateStatus.reset();
  };

  const handleConfirm = (password: string) => {
    if (!editingClient || !currentUser) return;
    updateStatus.mutate(
      {
        id: editingClient.id,
        actingUserId: currentUser.id,
        status: newStatus,
        reason: newStatus === "BLOQUEADO" ? reason : undefined,
        confirmPassword: password,
      },
      { onSuccess: () => setEditingClient(null) }
    );
  };

  // Chip de status: clicar abre o editor de bloqueio/desbloqueio.
  const renderStatus = (client: ClientProfile) => (
    <Box onClick={() => openEditor(client)} className="inline-block cursor-pointer">
      <AccountStatusChip
        status={client.user.accountStatus}
        clientInactivation={
          client.inactivationType
            ? { type: client.inactivationType, reason: client.blockedReason }
            : null
        }
      />
    </Box>
  );

  return (
    <Box>
      <PageHeader
        title="Clientes"
        actions={
          <Box className="flex items-center gap-2">
            <ViewToggle value={view} onChange={setView} />
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => setRegistering(true)}>
              Novo cliente
            </Button>
          </Box>
        }
      />

      <Box className="mb-6 flex w-full items-center gap-2 sm:w-80">
        <TextField
          label="Buscar por nome ou CPF"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          fullWidth
        />
        {isFetching && !isPending && <CircularProgress size={20} />}
      </Box>

      {isPending && (
        <Box className="flex justify-center py-12">
          <CircularProgress />
        </Box>
      )}

      {isError && (
        <ErrorState message="Erro ao carregar clientes." onRetry={() => refetch()} />
      )}

      {data && data.items.length > 0 && (
        <DataView
          items={data.items}
          view={view}
          getKey={(c) => c.id}
          columns={[
            {
              header: "Nome",
              render: (c) => (
                <MuiLink component={NextLink} href={`/admin/clientes/${c.id}`} underline="hover">
                  {c.user.name}
                </MuiLink>
              ),
            },
            { header: "CPF", render: (c) => formatCpf(c.user.cpf) },
            { header: "E-mail", render: (c) => c.user.email },
            { header: "Cidade", render: (c) => c.user.address.city ?? "—" },
            { header: "Status", render: renderStatus },
          ]}
          renderCard={(c) => (
            <EntityCard
              title={c.user.name}
              href={`/admin/clientes/${c.id}`}
              subtitle={c.user.email}
              badges={renderStatus(c)}
              details={[
                { label: "CPF", value: formatCpf(c.user.cpf) },
                { label: "Cidade", value: c.user.address.city ?? "—" },
              ]}
            />
          )}
        />
      )}

      {data && data.items.length === 0 && (
        <Typography color="text.secondary">
          Nenhum cliente encontrado.
        </Typography>
      )}

      {registering && (
        <RegisterClientFlow
          onCancel={() => setRegistering(false)}
          onDone={(client) => router.push(`/admin/clientes/${client.id}`)}
        />
      )}

      <ConfirmWithPasswordDialog
        open={!!editingClient}
        title="Alterar status do cliente"
        description={`Você está prestes a alterar o status de ${editingClient?.user.name}.`}
        confirmLabel="Salvar"
        isPending={updateStatus.isPending}
        errorMessage={
          updateStatus.isError && updateStatus.error instanceof Error
            ? updateStatus.error.message
            : null
        }
        onConfirm={handleConfirm}
        onClose={() => setEditingClient(null)}
      >
        <TextField
          select
          label="Novo status"
          value={newStatus}
          onChange={(e) => setNewStatus(e.target.value as "ATIVO" | "BLOQUEADO")}
          fullWidth
        >
          <MenuItem value="ATIVO">Ativo</MenuItem>
          <MenuItem value="BLOQUEADO">Bloqueado</MenuItem>
        </TextField>
        {newStatus === "BLOQUEADO" && (
          <TextField
            label="Motivo do bloqueio"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            multiline
            minRows={2}
            fullWidth
          />
        )}
      </ConfirmWithPasswordDialog>
    </Box>
  );
}

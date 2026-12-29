"use client";

import { useState } from "react";
import NextLink from "next/link";
import { useParams } from "next/navigation";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditIcon from "@mui/icons-material/Edit";
import type { CreatePetInput, PetProfile } from "shared-types";
import { AccountStatusChip } from "@/components/admin/AccountStatusChip";
import { RequireRole } from "@/components/admin/RequireRole";
import { AccessPanel } from "@/components/clients/AccessPanel";
import { BookingStatusPanel } from "@/components/clients/BookingStatusPanel";
import { DataView } from "@/components/common/DataView";
import { ErrorState } from "@/components/common/ErrorState";
import { InfoField } from "@/components/common/InfoField";
import { PageHeader } from "@/components/common/PageHeader";
import { ViewToggle } from "@/components/common/ViewToggle";
import { useRecordDialog } from "@/components/pets/record/useRecordForm";
import { EditUserDialog } from "@/components/users/EditUserDialog";
import { PetCard } from "@/components/pets/PetCard";
import { PetFormDialog } from "@/components/pets/PetFormDialog";
import { PetNameCell } from "@/components/pets/PetNameCell";
import { PetRecordButton } from "@/components/pets/PetRecordButton";
import { ApiError } from "@/lib/api/base";
import { useClient } from "@/hooks/useClient";
import { useClientPets } from "@/hooks/useClientPets";
import { usePetEditor, type PhotoChange } from "@/hooks/usePetEditor";
import { useViewMode } from "@/hooks/useViewMode";
import { formatAge, formatAddress, formatDate } from "@/lib/format";
import { formatCpf, formatPhone } from "@/lib/masks";
import { neuteredLabel, sexLabel, speciesAndBreed } from "@/lib/pets";
import { useAuthStore } from "@/store/authStore";

export default function ClienteDetalhePage() {
  return (
    <RequireRole roles={["ADMIN", "ATENDENTE"]}>
      <ClienteDetalhe />
    </RequireRole>
  );
}

function ClienteDetalhe() {
  const { id } = useParams<{ id: string }>();
  const client = useClient(id);
  const pets = useClientPets(id);
  const editor = usePetEditor(id);
  const [view, setView] = useViewMode("pets-do-cliente");
  // Os dados da conta só o próprio cliente e o admin alteram.
  const isAdmin = useAuthStore((s) => s.user?.role === "ADMIN");
  const accountDialog = useRecordDialog<true>();

  // null = fechado; { pet: null } = cadastrando; { pet } = editando.
  const [dialog, setDialog] = useState<{ pet: PetProfile | null } | null>(null);

  const openDialog = (pet: PetProfile | null) => {
    editor.reset();
    setDialog({ pet });
  };

  const handleSubmit = (data: CreatePetInput, active: boolean, photo: PhotoChange) => {
    editor.save(
      { pet: dialog?.pet ?? null, data, active, photo },
      { onSuccess: () => setDialog(null) }
    );
  };

  const backLink = (
    <Button
      component={NextLink}
      href="/admin/clientes"
      startIcon={<ArrowBackIcon />}
      size="small"
      sx={{ mb: 1 }}
    >
      Clientes
    </Button>
  );

  if (client.isPending) {
    return (
      <Box className="flex justify-center py-12">
        <CircularProgress />
      </Box>
    );
  }

  if (client.isError) {
    const notFound = client.error instanceof ApiError && client.error.status === 404;
    return (
      <Box>
        {backLink}
        <ErrorState
          message={notFound ? "Cliente não encontrado." : "Erro ao carregar o cliente."}
          onRetry={() => client.refetch()}
        />
      </Box>
    );
  }

  const { user } = client.data;

  const editButton = (pet: PetProfile) => (
    <IconButton aria-label={`Editar ${pet.name}`} size="small" onClick={() => openDialog(pet)}>
      <EditIcon fontSize="small" />
    </IconButton>
  );

  return (
    <Box>
      {backLink}
      <PageHeader
        title={user.name}
        actions={
          <Box className="flex items-center gap-2">
            <AccountStatusChip
              status={user.accountStatus}
              clientInactivation={
                client.data.inactivationType
                  ? { type: client.data.inactivationType, reason: client.data.blockedReason }
                  : null
              }
            />
            {isAdmin && (
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => accountDialog.show(true)}
              >
                Editar dados
              </Button>
            )}
          </Box>
        }
      />

      <Paper variant="outlined" className="mb-6 p-4 sm:p-6">
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <InfoField label="CPF" value={formatCpf(user.cpf)} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <InfoField label="E-mail" value={user.email} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <InfoField
              label="Telefone"
              value={user.phone ? formatPhone(user.phone) : "Não informado"}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <InfoField label="Data de nascimento" value={formatDate(user.birthDate)} />
          </Grid>
          <Grid size={12}>
            <InfoField
              label="Endereço"
              value={formatAddress(user.address) ?? "Não informado"}
            />
          </Grid>
          {client.data.notes && (
            <Grid size={12}>
              <InfoField label="Observações da clínica" value={client.data.notes} />
            </Grid>
          )}
        </Grid>
      </Paper>

      <AccessPanel user={user} />

      <BookingStatusPanel clientId={id} />

      <Box className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Typography variant="h5" component="h2">
          Pets
        </Typography>
        <Box className="flex items-center gap-2">
          <ViewToggle value={view} onChange={setView} />
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => openDialog(null)}>
            Cadastrar pet
          </Button>
        </Box>
      </Box>

      {pets.isPending && (
        <Box className="flex justify-center py-8">
          <CircularProgress />
        </Box>
      )}

      {pets.isError && (
        <ErrorState message="Erro ao carregar os pets." onRetry={() => pets.refetch()} />
      )}

      {pets.data && pets.data.length === 0 && (
        <Paper variant="outlined" className="p-6 text-center">
          <Typography color="text.secondary">
            Este cliente ainda não tem pets cadastrados.
          </Typography>
        </Paper>
      )}

      {pets.data && pets.data.length > 0 && (
        <DataView
          items={pets.data}
          view={view}
          getKey={(p) => p.id}
          columns={[
            { header: "Nome", render: (p) => <PetNameCell pet={p} href={`/admin/pets/${p.id}`} /> },
            { header: "Espécie / raça", render: speciesAndBreed },
            { header: "Sexo", render: (p) => sexLabel(p.sex) ?? "—" },
            {
              header: "Idade",
              render: (p) => formatAge(p.birthDate, p.approximateBirthDate),
            },
            { header: "Castração", render: (p) => neuteredLabel(p) ?? "—" },
            { header: "Código", render: (p) => p.publicCode },
            {
              header: "Status",
              render: (p) =>
                p.active ? (
                  <Chip label="Ativo" size="small" color="success" />
                ) : (
                  <Chip label="Inativo" size="small" />
                ),
            },
            {
              header: "Ações",
              render: (p) => (
                <Box className="flex items-center gap-1">
                  <PetRecordButton href={`/admin/pets/${p.id}`} petName={p.name} />
                  {editButton(p)}
                </Box>
              ),
            },
          ]}
          rowHref={(p) => `/admin/pets/${p.id}`}
          renderCard={(p) => (
            <PetCard pet={p} href={`/admin/pets/${p.id}`} actions={editButton(p)} />
          )}
        />
      )}

      <EditUserDialog
        open={accountDialog.open}
        user={accountDialog.record ? user : null}
        notes={client.data.notes}
        onSaved={accountDialog.close}
        onClose={accountDialog.close}
      />

      <PetFormDialog
        open={!!dialog}
        pet={dialog?.pet ?? null}
        ownerName={user.name}
        isPending={editor.isPending}
        errorMessage={editor.error?.message ?? null}
        onSubmit={handleSubmit}
        onClose={() => setDialog(null)}
      />
    </Box>
  );
}

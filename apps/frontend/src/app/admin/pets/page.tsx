"use client";

import { useState } from "react";
import NextLink from "next/link";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import MuiLink from "@mui/material/Link";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import EditIcon from "@mui/icons-material/Edit";
import type { PetListItem } from "shared-types";
import { RequireRole } from "@/components/admin/RequireRole";
import { DataView, type DataColumn } from "@/components/common/DataView";
import { ErrorState } from "@/components/common/ErrorState";
import { PageHeader } from "@/components/common/PageHeader";
import { ViewToggle } from "@/components/common/ViewToggle";
import { PetCard } from "@/components/pets/PetCard";
import { PetFormDialog } from "@/components/pets/PetFormDialog";
import { PetNameCell } from "@/components/pets/PetNameCell";
import { PetRecordButton } from "@/components/pets/PetRecordButton";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useSpecies } from "@/hooks/usePetOptions";
import { usePets } from "@/hooks/usePets";
import { usePetEditor } from "@/hooks/usePetEditor";
import { useViewMode } from "@/hooks/useViewMode";
import type { PetStatusFilter } from "@/lib/api/pets";
import { formatAge } from "@/lib/format";
import { canEditPets, PET_VIEWER_ROLES } from "@/lib/permissions";
import { neuteredLabel, sexLabel, speciesAndBreed } from "@/lib/pets";
import { useAuthStore } from "@/store/authStore";

export default function PetsPage() {
  return (
    <RequireRole roles={PET_VIEWER_ROLES}>
      <PetsList />
    </RequireRole>
  );
}

function PetsList() {
  const [search, setSearch] = useState("");
  const [speciesId, setSpeciesId] = useState("");
  const [status, setStatus] = useState<PetStatusFilter>("ativos");
  const debouncedSearch = useDebouncedValue(search);

  const { data, isPending, isFetching, isError, refetch } = usePets({
    search: debouncedSearch || undefined,
    speciesId: speciesId || undefined,
    status,
  });
  const species = useSpecies();
  const editor = usePetEditor();
  const [view, setView] = useViewMode("pets");

  const role = useAuthStore((s) => s.user?.role);
  const canEdit = canEditPets(role);
  const [editingPet, setEditingPet] = useState<PetListItem | null>(null);

  const openEditor = (pet: PetListItem) => {
    editor.reset();
    setEditingPet(pet);
  };

  // Só quem edita pets também abre o cadastro do tutor (VETERINARIO não acessa Clientes).
  const renderOwner = (pet: PetListItem) =>
    canEdit ? (
      <MuiLink component={NextLink} href={`/admin/clientes/${pet.owner.clientId}`} underline="hover">
        {pet.owner.name}
      </MuiLink>
    ) : (
      pet.owner.name
    );

  const renderEdit = (pet: PetListItem) => (
    <IconButton aria-label={`Editar ${pet.name}`} size="small" onClick={() => openEditor(pet)}>
      <EditIcon fontSize="small" />
    </IconButton>
  );

  const columns: DataColumn<PetListItem>[] = [
    { header: "Nome", render: (p) => <PetNameCell pet={p} href={`/admin/pets/${p.id}`} /> },
    { header: "Espécie / raça", render: speciesAndBreed },
    { header: "Sexo", render: (p) => sexLabel(p.sex) ?? "—" },
    { header: "Idade", render: (p) => formatAge(p.birthDate, p.approximateBirthDate) },
    { header: "Castração", render: (p) => neuteredLabel(p) ?? "—" },
    { header: "Tutor", render: renderOwner },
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
          {canEdit && renderEdit(p)}
        </Box>
      ),
    },
  ];

  return (
    <Box>
      <PageHeader title="Pets" actions={<ViewToggle value={view} onChange={setView} />} />

      <Box className="mb-4 flex flex-wrap items-center gap-2">
        <TextField
          label="Buscar por pet, tutor, código ou microchip"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          className="w-full sm:w-96"
        />
        <TextField
          select
          label="Espécie"
          value={speciesId}
          onChange={(e) => setSpeciesId(e.target.value)}
          size="small"
          sx={{ minWidth: 160 }}
        >
          <MenuItem value="">Todas</MenuItem>
          {species.data?.map((s) => (
            <MenuItem key={s.id} value={s.id}>
              {s.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as PetStatusFilter)}
          size="small"
          sx={{ minWidth: 140 }}
        >
          <MenuItem value="ativos">Ativos</MenuItem>
          <MenuItem value="inativos">Inativos</MenuItem>
          <MenuItem value="todos">Todos</MenuItem>
        </TextField>
        {isFetching && !isPending && <CircularProgress size={20} />}
      </Box>

      {isPending && (
        <Box className="flex justify-center py-12">
          <CircularProgress />
        </Box>
      )}

      {isError && <ErrorState message="Erro ao carregar pets." onRetry={() => refetch()} />}

      {data && data.items.length > 0 && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {data.total} {data.total === 1 ? "pet" : "pets"}
          </Typography>
          <DataView
            items={data.items}
            view={view}
            getKey={(p) => p.id}
            columns={columns}
            rowHref={(p) => `/admin/pets/${p.id}`}
            renderCard={(p) => (
              <PetCard
                pet={p}
                href={`/admin/pets/${p.id}`}
                owner={renderOwner(p)}
                actions={canEdit ? renderEdit(p) : undefined}
              />
            )}
          />
        </>
      )}

      {data && data.items.length === 0 && (
        <Typography color="text.secondary">Nenhum pet encontrado.</Typography>
      )}

      <PetFormDialog
        open={!!editingPet}
        pet={editingPet}
        ownerName={editingPet?.owner.name}
        isPending={editor.isPending}
        errorMessage={editor.error?.message ?? null}
        onSubmit={(data, active, photo) =>
          editor.save(
            { pet: editingPet, data, active, photo },
            { onSuccess: () => setEditingPet(null) }
          )
        }
        onClose={() => setEditingPet(null)}
      />
    </Box>
  );
}

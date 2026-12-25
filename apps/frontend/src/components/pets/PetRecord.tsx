"use client";

import { useState } from "react";
import NextLink from "next/link";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import EditIcon from "@mui/icons-material/Edit";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import type { PetListItem, PetProfile } from "shared-types";
import { ErrorState } from "@/components/common/ErrorState";
import { ApiError } from "@/lib/api/base";
import { usePetAllergies } from "@/hooks/useClinical";
import { usePet, type PetAudience } from "@/hooks/usePet";
import { usePetEditor } from "@/hooks/usePetEditor";
import { SEVERITY } from "@/lib/clinical";
import { canEditClinical, canEditPets } from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";
import { PetDetailHeader } from "./PetDetailHeader";
import { PetFormDialog } from "./PetFormDialog";
import { PetReportButton } from "./PetReportButton";
import { ConsultationsTab } from "./record/ConsultationsTab";
import { ExamsTab } from "./record/ExamsTab";
import { MedicationsTab } from "./record/MedicationsTab";
import { SummaryTab, type TabKey } from "./record/SummaryTab";
import { VaccinesTab } from "./record/VaccinesTab";
import { WeightsTab } from "./record/WeightsTab";

const TABS: { key: TabKey; label: string }[] = [
  { key: "resumo", label: "Resumo" },
  { key: "consultas", label: "Consultas" },
  { key: "vacinas", label: "Vacinas" },
  { key: "exames", label: "Exames" },
  { key: "medicamentos", label: "Medicamentos" },
  { key: "peso", label: "Peso" },
];

interface Props {
  petId: string;
  // "staff" = a clínica (vê tudo); "owner" = o tutor (só leitura; exames só depois de liberados).
  audience: PetAudience;
  initialTab?: string | null; // aba pedida pelo endereço (?aba=vacinas)
}

const isListItem = (pet: PetListItem | PetProfile): pet is PetListItem => "owner" in pet;

export function PetRecord({ petId, audience, initialTab }: Props) {
  const role = useAuthStore((s) => s.user?.role);
  const query = usePet(petId, audience);
  const [tab, setTab] = useState<TabKey>(
    () => TABS.find((t) => t.key === initialTab)?.key ?? "resumo"
  );
  const [editingPet, setEditingPet] = useState(false);
  const editor = usePetEditor();

  const backHref = audience === "staff" ? "/admin/pets" : "/minha-conta/pets";
  const back = (
    <Button
      component={NextLink}
      href={backHref}
      startIcon={<ArrowBackIcon />}
      sx={{ alignSelf: "flex-start" }}
    >
      {audience === "staff" ? "Pets" : "Meus pets"}
    </Button>
  );

  if (query.isPending) {
    return (
      <Box className="flex justify-center py-12">
        <CircularProgress />
      </Box>
    );
  }

  if (query.isError) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <Box className="flex flex-col gap-3">
        {back}
        {notFound ? (
          <Alert severity="warning">Pet não encontrado.</Alert>
        ) : (
          <ErrorState message="Erro ao carregar o pet." onRetry={() => query.refetch()} />
        )}
      </Box>
    );
  }

  const pet = query.data;
  const staff = audience === "staff";
  // Quem registra dados clínicos (ADMIN, VETERINARIO); o tutor e o atendente só consultam.
  const canEdit = staff && canEditClinical(role);

  return (
    <Box className="flex flex-col gap-3">
      {back}

      <PetDetailHeader
        pet={pet}
        owner={
          isListItem(pet)
            ? {
                name: pet.owner.name,
                // Só quem edita pets abre o cadastro do tutor (VETERINARIO não acessa Clientes).
                href: canEditPets(role) ? `/admin/clientes/${pet.owner.clientId}` : undefined,
              }
            : undefined
        }
        actions={
          <Box className="flex flex-wrap gap-2">
            <PetReportButton petId={pet.id} />
            {staff && canEditPets(role) && (
              <Button
                variant="outlined"
                startIcon={<EditIcon />}
                onClick={() => {
                  editor.reset();
                  setEditingPet(true);
                }}
              >
                Editar cadastro
              </Button>
            )}
          </Box>
        }
      />

      <AllergyBanner petId={pet.id} />

      <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Tabs
          value={tab}
          onChange={(_, value: TabKey) => setTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
          aria-label="Seções do prontuário"
        >
          {TABS.map((item) => (
            <Tab
              key={item.key}
              value={item.key}
              label={item.label}
              id={`tab-${item.key}`}
              aria-controls="pet-record-panel"
            />
          ))}
        </Tabs>
      </Box>

      <Box id="pet-record-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "resumo" && <SummaryTab pet={pet} canEdit={canEdit} onOpenTab={setTab} />}
        {tab === "consultas" && <ConsultationsTab pet={pet} canEdit={canEdit} audience={audience} />}
        {tab === "vacinas" && <VaccinesTab pet={pet} canEdit={canEdit} />}
        {tab === "exames" && <ExamsTab pet={pet} canEdit={canEdit} audience={audience} />}
        {tab === "medicamentos" && <MedicationsTab pet={pet} canEdit={canEdit} />}
        {tab === "peso" && <WeightsTab pet={pet} canEdit={canEdit} />}
      </Box>

      {staff && (
        <PetFormDialog
          open={editingPet}
          pet={pet}
          ownerName={isListItem(pet) ? pet.owner.name : undefined}
          isPending={editor.isPending}
          errorMessage={editor.error?.message ?? null}
          onSubmit={(data, active, photo) =>
            editor.save({ pet, data, active, photo }, { onSuccess: () => setEditingPet(false) })
          }
          onClose={() => setEditingPet(false)}
        />
      )}
    </Box>
  );
}

// Alergias ativas ficam sempre à vista, em qualquer aba: é o que mais importa antes de medicar.
function AllergyBanner({ petId }: { petId: string }) {
  const { data } = usePetAllergies(petId);
  const active = data?.filter((a) => a.active) ?? [];
  if (active.length === 0) return null;

  return (
    <Alert severity="warning" icon={<WarningAmberIcon />}>
      <strong>Alergias:</strong>{" "}
      {active
        .map((a) => (a.severity ? `${a.description} (${SEVERITY[a.severity].label.toLowerCase()})` : a.description))
        .join(" · ")}
    </Alert>
  );
}

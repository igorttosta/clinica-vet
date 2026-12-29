"use client";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import EditIcon from "@mui/icons-material/Edit";
import type { ProfessionalProfile } from "shared-types";
import { RequireRole } from "@/components/admin/RequireRole";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountStatusChip } from "@/components/admin/AccountStatusChip";
import { DataView } from "@/components/common/DataView";
import { EntityCard } from "@/components/common/EntityCard";
import { PageHeader } from "@/components/common/PageHeader";
import { ViewToggle } from "@/components/common/ViewToggle";
import { useRecordDialog } from "@/components/pets/record/useRecordForm";
import { EditProfessionalDialog } from "@/components/users/EditProfessionalDialog";
import { useProfessionals } from "@/hooks/useProfessionals";
import { useViewMode } from "@/hooks/useViewMode";
import { formatPhone } from "@/lib/masks";
import { PROFESSIONAL_TYPE_LABELS } from "@/lib/schedule";

export default function ProfissionaisPage() {
  return (
    <RequireRole roles={["ADMIN"]}>
      <ProfissionaisList />
    </RequireRole>
  );
}

function ProfissionaisList() {
  const { data, isLoading, isError, refetch } = useProfessionals();
  const [view, setView] = useViewMode("profissionais");
  const dialog = useRecordDialog<ProfessionalProfile>();
  // Quem mudou de função sai da lista (o histórico continua com o nome da pessoa).
  const current = data?.filter((p) => p.active);

  return (
    <Box>
      <PageHeader
        title="Profissionais"
        actions={<ViewToggle value={view} onChange={setView} />}
      />

      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Para mudar o perfil ou desativar o acesso de alguém, use a tela Usuários.
      </Typography>

      {isLoading && (
        <Box className="flex justify-center py-12">
          <CircularProgress />
        </Box>
      )}

      {isError && (
        <ErrorState message="Erro ao carregar profissionais." onRetry={() => refetch()} />
      )}

      {current && (
        <DataView
          items={current}
          view={view}
          getKey={(p) => p.id}
          columns={[
            { header: "Nome", render: (p) => p.user.name },
            { header: "Tipo", render: (p) => <Chip label={PROFESSIONAL_TYPE_LABELS[p.type]} size="small" /> },
            { header: "CRMV", render: (p) => p.crmv ?? "—" },
            {
              header: "Telefone",
              render: (p) => (p.user.phone ? formatPhone(p.user.phone) : "—"),
            },
            {
              header: "Status",
              render: (p) => (
                <Box className="flex items-center gap-1">
                  <AccountStatusChip status={p.user.accountStatus} />
                  <IconButton
                    size="small"
                    aria-label={`Editar ${p.user.name}`}
                    onClick={() => dialog.show(p)}
                  >
                    <EditIcon fontSize="small" />
                  </IconButton>
                </Box>
              ),
            },
          ]}
          renderCard={(p) => (
            <EntityCard
              title={p.user.name}
              subtitle={p.user.email}
              badges={
                <>
                  <Chip label={PROFESSIONAL_TYPE_LABELS[p.type]} size="small" />
                  <AccountStatusChip status={p.user.accountStatus} />
                </>
              }
              details={[
                { label: "CRMV", value: p.crmv ?? "—" },
                {
                  label: "Telefone",
                  value: p.user.phone ? formatPhone(p.user.phone) : "—",
                },
              ]}
              actions={
                <Button size="small" startIcon={<EditIcon />} onClick={() => dialog.show(p)}>
                  Editar
                </Button>
              }
            />
          )}
        />
      )}

      <EditProfessionalDialog
        open={dialog.open}
        professional={dialog.record}
        onClose={dialog.close}
      />
    </Box>
  );
}

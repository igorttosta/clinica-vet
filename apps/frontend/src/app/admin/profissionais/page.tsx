"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import { RequireRole } from "@/components/admin/RequireRole";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountStatusChip } from "@/components/admin/AccountStatusChip";
import { DataView } from "@/components/common/DataView";
import { EntityCard } from "@/components/common/EntityCard";
import { PageHeader } from "@/components/common/PageHeader";
import { ViewToggle } from "@/components/common/ViewToggle";
import { useProfessionals } from "@/hooks/useProfessionals";
import { useViewMode } from "@/hooks/useViewMode";
import { formatPhone } from "@/lib/masks";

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

  return (
    <Box>
      <PageHeader
        title="Profissionais"
        actions={<ViewToggle value={view} onChange={setView} />}
      />

      {isLoading && (
        <Box className="flex justify-center py-12">
          <CircularProgress />
        </Box>
      )}

      {isError && (
        <ErrorState message="Erro ao carregar profissionais." onRetry={() => refetch()} />
      )}

      {data && (
        <DataView
          items={data}
          view={view}
          getKey={(p) => p.id}
          columns={[
            { header: "Nome", render: (p) => p.user.name },
            { header: "Tipo", render: (p) => <Chip label={p.type} size="small" /> },
            { header: "CRMV", render: (p) => p.crmv ?? "—" },
            {
              header: "Telefone",
              render: (p) => (p.user.phone ? formatPhone(p.user.phone) : "—"),
            },
            {
              header: "Status",
              render: (p) => <AccountStatusChip status={p.user.accountStatus} />,
            },
          ]}
          renderCard={(p) => (
            <EntityCard
              title={p.user.name}
              subtitle={p.user.email}
              badges={
                <>
                  <Chip label={p.type} size="small" />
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
            />
          )}
        />
      )}
    </Box>
  );
}

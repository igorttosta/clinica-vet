"use client";

import NextLink from "next/link";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import { RecordCard } from "@/components/pets/record/RecordCard";
import { useClinicalPending } from "@/hooks/useDashboard";
import { formatDate, formatDateTime } from "@/lib/format";
import { DashboardList } from "./DashboardList";

function OpenButton({ href, label }: { href: string; label: string }) {
  return (
    <Button component={NextLink} href={href} size="small" variant="outlined" aria-label={label}>
      Abrir
    </Button>
  );
}

export function OpenConsultations() {
  const { data, isError, refetch } = useClinicalPending();

  return (
    <DashboardList
      title="Consultas em aberto"
      items={data?.openConsultations}
      isError={isError}
      onRetry={refetch}
      emptyText="Nenhuma consulta em aberto."
      errorText="Erro ao carregar as consultas em aberto."
      renderItem={(item) => (
        <RecordCard
          key={item.id}
          title={`${item.petName} · ${item.reason}`}
          subtitle={`${formatDateTime(item.consultedAt)} · ${item.veterinarianName}`}
          actions={
            <OpenButton
              href={`/admin/pets/${item.petId}?aba=consultas`}
              label={`Abrir consulta de ${item.petName}`}
            />
          }
        />
      )}
    />
  );
}

export function PendingExams() {
  const { data, isError, refetch } = useClinicalPending();

  return (
    <DashboardList
      title="Exames pendentes"
      items={data?.exams}
      isError={isError}
      onRetry={refetch}
      emptyText="Nenhum exame pendente."
      errorText="Erro ao carregar os exames pendentes."
      renderItem={(item) => {
        const waiting = item.stage === "SEM_RESULTADO";
        return (
          <RecordCard
            key={item.id}
            title={`${item.petName} · ${item.examName}`}
            subtitle={`${waiting ? "Pedido" : "Realizado"} em ${formatDate(item.since)}`}
            actions={
              <OpenButton
                href={`/admin/pets/${item.petId}?aba=exames`}
                label={`Abrir exame ${item.examName} de ${item.petName}`}
              />
            }
            chips={
              <Chip
                size="small"
                color={waiting ? "info" : "warning"}
                label={waiting ? "Sem resultado" : "Não liberado ao tutor"}
              />
            }
          />
        );
      }}
    />
  );
}

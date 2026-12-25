"use client";

import NextLink from "next/link";
import Button from "@mui/material/Button";
import { DashboardList } from "@/components/dashboard/DashboardList";
import { RecordCard } from "@/components/pets/record/RecordCard";
import { usePendingVaccines } from "@/hooks/useClinical";
import { formatDate } from "@/lib/format";

// Fila do veterinário: vacinas de fora registradas pela recepção.
export function PendingVaccines() {
  const { data, isError, refetch } = usePendingVaccines();

  return (
    <DashboardList
      title="Vacinas aguardando confirmação"
      items={data}
      isError={isError}
      onRetry={refetch}
      emptyText="Nenhuma vacina aguardando confirmação."
      errorText="Erro ao carregar as vacinas pendentes."
      renderItem={(item) => (
        <RecordCard
          key={item.id}
          title={`${item.petName} · ${item.vaccine.name}`}
          subtitle={[
            `Tutor: ${item.ownerName}`,
            `aplicada em ${formatDate(item.appliedOn)}`,
            item.outsideProvider,
            item.photos.length > 0 ? "com foto" : "sem foto",
          ]
            .filter(Boolean)
            .join(" · ")}
          actions={
            <Button
              component={NextLink}
              href={`/admin/pets/${item.petId}?aba=vacinas`}
              size="small"
              variant="outlined"
              aria-label={`Revisar vacina ${item.vaccine.name} de ${item.petName}`}
            >
              Revisar
            </Button>
          }
        />
      )}
    />
  );
}

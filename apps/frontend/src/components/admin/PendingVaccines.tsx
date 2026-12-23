"use client";

import NextLink from "next/link";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { CardList, RecordCard } from "@/components/pets/record/RecordCard";
import { RecordList, SectionHeader } from "@/components/pets/record/RecordList";
import { usePendingVaccines } from "@/hooks/useClinical";
import { formatDate } from "@/lib/format";

// Fila do veterinário: vacinas de fora registradas pela recepção.
export function PendingVaccines() {
  const query = usePendingVaccines();

  return (
    <Box>
      <SectionHeader title="Vacinas aguardando confirmação" />
      <RecordList
        query={query}
        emptyText="Nenhuma vacina aguardando confirmação."
        errorText="Erro ao carregar as vacinas pendentes."
      >
        {(pending) => (
          <CardList>
            {pending.map((item) => (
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
            ))}
          </CardList>
        )}
      </RecordList>
    </Box>
  );
}

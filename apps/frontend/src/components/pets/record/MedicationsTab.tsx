"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import type { PetMedication, PetProfile } from "shared-types";
import { usePetMedications, useSaveMedication } from "@/hooks/useClinical";
import { isMedicationActive } from "@/lib/clinical";
import { formatDate } from "@/lib/format";
import { MedicationDialog } from "./MedicationDialog";
import { CardList, DetailLines, EditButton, RecordCard } from "./RecordCard";
import { RecordList, SectionHeader } from "./RecordList";
import { useRecordDialog } from "./useRecordForm";

interface Props {
  pet: PetProfile;
  canEdit: boolean;
}

export function MedicationsTab({ pet, canEdit }: Props) {
  const query = usePetMedications(pet.id);
  const save = useSaveMedication(pet.id);
  const dialog = useRecordDialog<PetMedication>();

  const open = (record: PetMedication | null) => {
    save.reset();
    dialog.show(record);
  };

  return (
    <Box>
      <SectionHeader
        title="Medicamentos e tratamentos"
        addLabel="Registrar tratamento"
        onAdd={canEdit ? () => open(null) : undefined}
      />

      <RecordList query={query} emptyText="Nenhum medicamento registrado.">
        {(medications) => {
          const current = medications.filter(isMedicationActive);
          const past = medications.filter((m) => !isMedicationActive(m));
          const render = (list: PetMedication[]) => (
            <CardList>
              {list.map((medication) => (
                <MedicationCard
                  key={medication.id}
                  medication={medication}
                  onEdit={canEdit ? () => open(medication) : undefined}
                />
              ))}
            </CardList>
          );

          return (
            <Box className="flex flex-col gap-4">
              {current.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                    Em uso
                  </Typography>
                  {render(current)}
                </Box>
              )}
              {past.length > 0 && (
                <Box>
                  <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                    Concluídos
                  </Typography>
                  {render(past)}
                </Box>
              )}
            </Box>
          );
        }}
      </RecordList>

      <MedicationDialog
        open={dialog.open}
        record={dialog.record}
        pet={pet}
        isPending={save.isPending}
        errorMessage={save.error?.message}
        onSubmit={(input) =>
          save.mutate({ id: dialog.record?.id, input }, { onSuccess: dialog.close })
        }
        onClose={dialog.close}
      />
    </Box>
  );
}

function periodLabel(medication: PetMedication): string | null {
  const { startedOn, endedOn } = medication;
  if (startedOn && endedOn) return `${formatDate(startedOn)} a ${formatDate(endedOn)}`;
  if (startedOn) return `Desde ${formatDate(startedOn)} (uso contínuo)`;
  if (endedOn) return `Até ${formatDate(endedOn)}`;
  return null;
}

function MedicationCard({
  medication,
  onEdit,
}: {
  medication: PetMedication;
  onEdit?: () => void;
}) {
  const active = isMedicationActive(medication);

  return (
    <RecordCard
      title={medication.medication.name}
      subtitle={[medication.dosage, medication.frequency, medication.route]
        .filter(Boolean)
        .join(" · ")}
      dimmed={!active}
      chips={
        <Chip
          size="small"
          color={active ? "success" : "default"}
          label={active ? "Em uso" : "Concluído"}
        />
      }
      actions={
        onEdit && <EditButton label={`Editar ${medication.medication.name}`} onClick={onEdit} />
      }
    >
      <DetailLines
        items={[
          { label: "Período", value: periodLabel(medication) },
          { label: "Orientações", value: medication.instructions },
          {
            label: "Prescrito por",
            value: medication.veterinarian
              ? medication.veterinarian.name
              : "Fora da clínica",
          },
        ]}
      />
    </RecordCard>
  );
}

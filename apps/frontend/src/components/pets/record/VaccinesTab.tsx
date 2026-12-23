"use client";

import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import type { PetProfile, PetVaccine } from "shared-types";
import { usePetVaccines, useSaveVaccine } from "@/hooks/useClinical";
import { DUE_COLOR, dueLabel, vaccineDue } from "@/lib/clinical";
import { formatDate } from "@/lib/format";
import { VaccineDialog } from "./VaccineDialog";
import { CardList, DetailLines, EditButton, RecordCard } from "./RecordCard";
import { RecordList, SectionHeader } from "./RecordList";
import { useRecordDialog } from "./useRecordForm";

interface Props {
  pet: PetProfile;
  canEdit: boolean;
}

export function VaccinesTab({ pet, canEdit }: Props) {
  const query = usePetVaccines(pet.id);
  const save = useSaveVaccine(pet.id);
  const dialog = useRecordDialog<PetVaccine>();

  const open = (record: PetVaccine | null) => {
    save.reset();
    dialog.show(record);
  };

  return (
    <Box>
      <SectionHeader
        title="Vacinas"
        addLabel="Registrar vacina"
        onAdd={canEdit ? () => open(null) : undefined}
      />

      <RecordList query={query} emptyText="Nenhuma vacina registrada.">
        {(vaccines) => (
          <CardList>
            {vaccines.map((vaccine) => (
              <VaccineCard
                key={vaccine.id}
                vaccine={vaccine}
                all={vaccines}
                onEdit={canEdit ? () => open(vaccine) : undefined}
              />
            ))}
          </CardList>
        )}
      </RecordList>

      <VaccineDialog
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

function VaccineCard({
  vaccine,
  all,
  onEdit,
}: {
  vaccine: PetVaccine;
  all: PetVaccine[];
  onEdit?: () => void;
}) {
  const due = vaccineDue(vaccine, all);
  const label = dueLabel(due);

  return (
    <RecordCard
      title={vaccine.vaccine.name}
      subtitle={[
        `Aplicada em ${formatDate(vaccine.appliedOn)}`,
        vaccine.doseNumber && `${vaccine.doseNumber}ª dose`,
      ]
        .filter(Boolean)
        .join(" · ")}
      chips={
        <>
          {label && due.kind !== "none" && (
            <Chip size="small" color={DUE_COLOR[due.kind]} label={label} />
          )}
          {vaccine.outsideClinic && (
            <Chip size="small" variant="outlined" label="Aplicada fora da clínica" />
          )}
        </>
      }
      actions={onEdit && <EditButton label={`Editar vacina ${vaccine.vaccine.name}`} onClick={onEdit} />}
    >
      <DetailLines
        items={[
          { label: "Próxima dose", value: vaccine.nextDoseOn && formatDate(vaccine.nextDoseOn) },
          {
            label: "Aplicada por",
            value: vaccine.outsideClinic
              ? vaccine.outsideProvider
              : vaccine.veterinarian &&
                `${vaccine.veterinarian.name}${vaccine.veterinarian.crmv ? ` · CRMV ${vaccine.veterinarian.crmv}` : ""}`,
          },
          {
            label: "Lote",
            value: [vaccine.batch, vaccine.batchExpiresOn && `validade ${formatDate(vaccine.batchExpiresOn)}`]
              .filter(Boolean)
              .join(" · "),
          },
          { label: "Fabricante", value: vaccine.manufacturer },
          { label: "Via e região do corpo", value: vaccine.applicationSite },
          { label: "Observações", value: vaccine.notes },
        ]}
      />
    </RecordCard>
  );
}

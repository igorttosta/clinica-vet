"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import type { PetProfile, PetVaccine } from "shared-types";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import {
  usePetVaccines,
  useSaveVaccine,
  useVaccineFileAction,
  useVaccineReview,
} from "@/hooks/useClinical";
import { DUE_COLOR, dueLabel, vaccineDue } from "@/lib/clinical";
import { formatDate } from "@/lib/format";
import { canRegisterOutsideVaccineOnly } from "@/lib/permissions";
import { useAuthStore } from "@/store/authStore";
import { RejectVaccineDialog } from "./RejectVaccineDialog";
import { VaccineDialog } from "./VaccineDialog";
import { VaccineFiles } from "./VaccineFiles";
import { CardList, DetailLines, EditButton, RecordCard } from "./RecordCard";
import { RecordList, SectionHeader } from "./RecordList";
import { useRecordDialog } from "./useRecordForm";

interface Props {
  pet: PetProfile;
  canEdit: boolean; // ADMIN e VETERINARIO: registram tudo e confirmam as de fora
}

export function VaccinesTab({ pet, canEdit }: Props) {
  const role = useAuthStore((s) => s.user?.role);
  const reception = canRegisterOutsideVaccineOnly(role);
  const query = usePetVaccines(pet.id);
  const save = useSaveVaccine(pet.id);
  const review = useVaccineReview(pet.id);
  // Envio da foto escolhida no próprio registro (as demais são anexadas pelo cartão).
  const newPhoto = useVaccineFileAction(pet.id);
  const dialog = useRecordDialog<PetVaccine>();
  const confirming = useRecordDialog<PetVaccine>();
  const rejecting = useRecordDialog<PetVaccine>();

  const open = (record: PetVaccine | null) => {
    save.reset();
    newPhoto.reset();
    dialog.show(record);
  };

  // A recepção só mexe no que veio de fora e ainda não foi confirmado.
  const editable = (vaccine: PetVaccine) =>
    canEdit || (reception && vaccine.outsideClinic && vaccine.confirmation !== "CONFIRMADA");

  return (
    <Box>
      <SectionHeader
        title="Vacinas"
        addLabel={reception ? "Registrar vacina de fora" : "Registrar vacina"}
        onAdd={canEdit || reception ? () => open(null) : undefined}
      />

      {newPhoto.error && (
        <Alert severity="error" onClose={newPhoto.reset} sx={{ mb: 1 }}>
          A vacina foi registrada, mas a foto não foi anexada ({newPhoto.error.message}). Anexe pelo
          cartão dela.
        </Alert>
      )}

      <RecordList query={query} emptyText="Nenhuma vacina registrada.">
        {(vaccines) => (
          <CardList>
            {vaccines.map((vaccine) => (
              <VaccineCard
                key={vaccine.id}
                petId={pet.id}
                vaccine={vaccine}
                all={vaccines}
                onEdit={editable(vaccine) ? () => open(vaccine) : undefined}
                onConfirm={
                  canEdit && vaccine.confirmation !== "CONFIRMADA"
                    ? () => {
                        review.reset();
                        confirming.show(vaccine);
                      }
                    : undefined
                }
                onReject={
                  canEdit && vaccine.confirmation === "PENDENTE"
                    ? () => {
                        review.reset();
                        rejecting.show(vaccine);
                      }
                    : undefined
                }
              />
            ))}
          </CardList>
        )}
      </RecordList>

      <VaccineDialog
        open={dialog.open}
        record={dialog.record}
        pet={pet}
        outsideOnly={reception}
        isPending={save.isPending}
        errorMessage={save.error?.message}
        onSubmit={(input, photo) =>
          save.mutate(
            { id: dialog.record?.id, input },
            {
              onSuccess: (saved) => {
                dialog.close();
                if (photo) newPhoto.mutate({ type: "upload", id: saved.id, files: [photo] });
              },
            }
          )
        }
        onClose={dialog.close}
      />

      <ConfirmDialog
        open={confirming.open}
        title="Confirmar vacina"
        description={
          confirming.record &&
          `${confirming.record.vaccine.name}, aplicada em ${formatDate(confirming.record.appliedOn)}. ${confirming.record.photos.length === 0 ? "Nenhuma foto foi anexada. " : ""}Depois de confirmada, ela passa a valer na carteira e não volta a pendente.`
        }
        isPending={review.isPending}
        errorMessage={review.error?.message}
        onConfirm={() => {
          if (!confirming.record) return;
          review.mutate(
            { type: "confirm", id: confirming.record.id },
            { onSuccess: confirming.close }
          );
        }}
        onClose={confirming.close}
      />

      <RejectVaccineDialog
        open={rejecting.open}
        vaccineName={rejecting.record?.vaccine.name}
        isPending={review.isPending}
        errorMessage={review.error?.message}
        onSubmit={(reason) => {
          if (!rejecting.record) return;
          review.mutate(
            { type: "reject", id: rejecting.record.id, reason },
            { onSuccess: rejecting.close }
          );
        }}
        onClose={rejecting.close}
      />
    </Box>
  );
}

function VaccineCard({
  petId,
  vaccine,
  all,
  onEdit,
  onConfirm,
  onReject,
}: {
  petId: string;
  vaccine: PetVaccine;
  all: PetVaccine[];
  onEdit?: () => void;
  onConfirm?: () => void;
  onReject?: () => void;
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
          {vaccine.confirmation === "PENDENTE" && (
            <Chip size="small" color="warning" label="Aguardando confirmação do veterinário" />
          )}
          {vaccine.confirmation === "RECUSADA" && (
            <Chip size="small" color="error" label="Recusada pelo veterinário" />
          )}
          {label && due.kind !== "none" && (
            <Chip size="small" color={DUE_COLOR[due.kind]} label={label} />
          )}
          {vaccine.outsideClinic && (
            <Chip size="small" variant="outlined" label="Aplicada fora da clínica" />
          )}
        </>
      }
      actions={onEdit && <EditButton label={`Editar vacina ${vaccine.vaccine.name}`} onClick={onEdit} />}
      dimmed={vaccine.confirmation === "RECUSADA"}
    >
      {vaccine.rejectionReason && (
        <Alert severity="error" variant="outlined" sx={{ mb: 1 }}>
          Motivo da recusa: {vaccine.rejectionReason}
        </Alert>
      )}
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
          {
            label: "Confirmada por",
            value:
              vaccine.outsideClinic &&
              vaccine.confirmation === "CONFIRMADA" &&
              vaccine.reviewedByName,
          },
        ]}
      />
      {(vaccine.photos.length > 0 || (vaccine.outsideClinic && onEdit)) && (
        <Box className="mt-2 flex flex-col gap-2">
          <Divider />
          <VaccineFiles vaccine={vaccine} petId={petId} canEdit={!!onEdit} />
        </Box>
      )}

      {(onConfirm || onReject) && (
        <Box className="mt-2 flex flex-wrap gap-2">
          {onConfirm && (
            <Button size="small" variant="contained" onClick={onConfirm}>
              Confirmar
            </Button>
          )}
          {onReject && (
            <Button size="small" variant="outlined" color="error" onClick={onReject}>
              Recusar
            </Button>
          )}
        </Box>
      )}
    </RecordCard>
  );
}

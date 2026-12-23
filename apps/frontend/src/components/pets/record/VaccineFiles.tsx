"use client";

import { VACCINE_PHOTO_MAX_COUNT, type PetVaccine } from "shared-types";
import { useVaccineFileAction } from "@/hooks/useClinical";
import { vaccinesApi } from "@/lib/api/clinical";
import { RecordFiles } from "./RecordFiles";

interface Props {
  vaccine: PetVaccine;
  petId: string;
  canEdit: boolean; // anexar e remover
}

// Foto da vacina (selo ou etiqueta): o comprovante que o veterinário confere.
export function VaccineFiles({ vaccine, petId, canEdit }: Props) {
  const action = useVaccineFileAction(petId);
  const type = action.variables?.type;

  return (
    <RecordFiles
      files={vaccine.photos}
      title="Foto da vacina"
      attachLabel="Anexar foto"
      emptyText="Nenhuma foto anexada."
      maxCount={VACCINE_PHOTO_MAX_COUNT}
      limitMessage={`Cada vacina aceita até ${VACCINE_PHOTO_MAX_COUNT} arquivos.`}
      removedFrom="do registro da vacina"
      inputTestId={`vaccine-file-input-${vaccine.id}`}
      canAttach={canEdit && vaccine.outsideClinic}
      canRemove={canEdit}
      isUploading={action.isPending && type === "upload"}
      isRemoving={action.isPending && type === "removeFile"}
      actionError={action.error?.message}
      onResetAction={action.reset}
      onUpload={(files) => action.mutate({ type: "upload", id: vaccine.id, files })}
      onRemove={(fileId, onDone) =>
        action.mutate({ type: "removeFile", id: vaccine.id, fileId }, { onSuccess: onDone })
      }
      download={(fileId) => vaccinesApi.downloadFile(vaccine.id, fileId)}
    />
  );
}

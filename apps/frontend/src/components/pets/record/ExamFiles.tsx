"use client";

import { EXAM_FILE_MAX_COUNT, type PetExam } from "shared-types";
import { useExamAction } from "@/hooks/useClinical";
import { examsApi } from "@/lib/api/clinical";
import { RecordFiles } from "./RecordFiles";

interface Props {
  exam: PetExam;
  petId: string;
  canEdit: boolean; // anexar e remover
}

// Laudos do exame.
export function ExamFiles({ exam, petId, canEdit }: Props) {
  const action = useExamAction(petId);
  const type = action.variables?.type;

  return (
    <RecordFiles
      files={exam.files}
      title="Arquivos"
      attachLabel="Anexar arquivo"
      emptyText="Nenhum arquivo anexado."
      maxCount={EXAM_FILE_MAX_COUNT}
      limitMessage={`Cada exame aceita até ${EXAM_FILE_MAX_COUNT} arquivos.`}
      removedFrom="do exame"
      inputTestId={`exam-file-input-${exam.id}`}
      canAttach={canEdit && exam.status !== "CANCELADO"}
      canRemove={canEdit}
      isUploading={action.isPending && type === "upload"}
      isRemoving={action.isPending && type === "removeFile"}
      actionError={action.error?.message}
      onResetAction={action.reset}
      onUpload={(files) => action.mutate({ type: "upload", id: exam.id, files })}
      onRemove={(fileId, onDone) =>
        action.mutate({ type: "removeFile", id: exam.id, fileId }, { onSuccess: onDone })
      }
      download={(fileId) => examsApi.downloadFile(exam.id, fileId)}
    />
  );
}

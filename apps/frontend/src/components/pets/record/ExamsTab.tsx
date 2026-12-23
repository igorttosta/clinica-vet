"use client";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import type { PetExam, PetProfile } from "shared-types";
import { useExamAction, usePetExams, useSaveExam } from "@/hooks/useClinical";
import type { PetAudience } from "@/hooks/usePet";
import { EXAM_STATUS } from "@/lib/clinical";
import { formatDate } from "@/lib/format";
import { ExamDialog } from "./ExamDialog";
import { ExamFiles } from "./ExamFiles";
import { CardList, DetailLines, EditButton, RecordCard } from "./RecordCard";
import { RecordList, SectionHeader } from "./RecordList";
import { useRecordDialog } from "./useRecordForm";

interface Props {
  pet: PetProfile;
  canEdit: boolean;
  audience: PetAudience;
}

export function ExamsTab({ pet, canEdit, audience }: Props) {
  const query = usePetExams(pet.id);
  const save = useSaveExam(pet.id);
  const action = useExamAction(pet.id);
  const dialog = useRecordDialog<PetExam>();

  const open = (record: PetExam | null) => {
    save.reset();
    dialog.show(record);
  };

  return (
    <Box>
      <SectionHeader
        title="Exames"
        addLabel="Registrar exame"
        onAdd={canEdit ? () => open(null) : undefined}
      />

      {audience === "owner" && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Aqui aparecem os exames que a clínica liberou para você.
        </Alert>
      )}

      {action.error && action.variables?.type === "visibility" && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={action.reset}>
          {action.error.message}
        </Alert>
      )}

      <RecordList
        query={query}
        emptyText={
          audience === "owner"
            ? "A clínica ainda não liberou nenhum exame."
            : "Nenhum exame registrado."
        }
      >
        {(exams) => (
          <CardList>
            {exams.map((exam) => (
              <ExamCard
                key={exam.id}
                exam={exam}
                petId={pet.id}
                audience={audience}
                canEdit={canEdit}
                visibilityBusy={action.isPending && action.variables?.type === "visibility"}
                onEdit={() => open(exam)}
                onVisibility={(shared) => {
                  action.reset();
                  action.mutate({ type: "visibility", id: exam.id, shared });
                }}
              />
            ))}
          </CardList>
        )}
      </RecordList>

      <ExamDialog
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

interface CardProps {
  exam: PetExam;
  petId: string;
  audience: PetAudience;
  canEdit: boolean;
  visibilityBusy: boolean;
  onEdit: () => void;
  onVisibility: (shared: boolean) => void;
}

function ExamCard({
  exam,
  petId,
  audience,
  canEdit,
  visibilityBusy,
  onEdit,
  onVisibility,
}: CardProps) {
  const status = EXAM_STATUS[exam.status];
  const isStaff = audience === "staff";
  const cancelled = exam.status === "CANCELADO";

  return (
    <RecordCard
      title={exam.examType.name}
      subtitle={[
        exam.requestedOn && `Solicitado em ${formatDate(exam.requestedOn)}`,
        exam.performedOn && `Realizado em ${formatDate(exam.performedOn)}`,
      ]
        .filter(Boolean)
        .join(" · ")}
      dimmed={cancelled}
      chips={
        <>
          <Chip size="small" color={status.color} label={status.label} />
          {isStaff && !cancelled && (
            <Chip
              size="small"
              variant="outlined"
              icon={exam.sharedWithOwner ? <VisibilityIcon /> : <VisibilityOffIcon />}
              label={exam.sharedWithOwner ? "Visível ao tutor" : "Oculto do tutor"}
            />
          )}
        </>
      }
      actions={
        canEdit &&
        !cancelled && <EditButton label={`Editar exame ${exam.examType.name}`} onClick={onEdit} />
      }
    >
      <Box className="flex flex-col gap-3">
        <DetailLines
          items={[
            { label: "Laboratório ou local", value: exam.laboratory },
            { label: "Solicitado por", value: exam.veterinarian?.name },
            { label: "Resultado", value: exam.resultText },
            { label: "Observações", value: exam.notes },
          ]}
        />

        {(exam.files.length > 0 || (canEdit && !cancelled)) && (
          <>
            <Divider />
            <ExamFiles exam={exam} petId={petId} canEdit={canEdit} />
          </>
        )}

        {isStaff && canEdit && !cancelled && (
          <Box>
            <FormControlLabel
              control={
                <Switch
                  checked={exam.sharedWithOwner}
                  disabled={visibilityBusy}
                  onChange={(event) => onVisibility(event.target.checked)}
                />
              }
              label="Liberar para o tutor"
            />
            <Typography variant="caption" color="text.secondary" component="p">
              Quando liberado, o tutor vê o resultado e os arquivos deste exame.
            </Typography>
          </Box>
        )}
      </Box>
    </RecordCard>
  );
}

"use client";

import { useState } from "react";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import type { Consultation, PetProfile } from "shared-types";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ConfirmWithPasswordDialog } from "@/components/common/ConfirmWithPasswordDialog";
import {
  useConsultationAction,
  usePetConsultations,
  useSaveConsultation,
} from "@/hooks/useClinical";
import type { PetAudience } from "@/hooks/usePet";
import { useVeterinarians } from "@/hooks/useVeterinarians";
import { CONSULTATION_STATUS, formatWeight } from "@/lib/clinical";
import { formatDate, formatDateTime } from "@/lib/format";
import { useAuthStore } from "@/store/authStore";
import { ConsultationDialog } from "./ConsultationDialog";
import { RecordList, SectionHeader } from "./RecordList";
import { CardList } from "./RecordCard";
import { useRecordDialog } from "./useRecordForm";

interface Props {
  pet: PetProfile;
  canEdit: boolean;
  audience: PetAudience;
}

export function ConsultationsTab({ pet, canEdit, audience }: Props) {
  const role = useAuthStore((s) => s.user?.role);
  const { ownId } = useVeterinarians();
  const query = usePetConsultations(pet.id);
  const save = useSaveConsultation(pet.id);
  const action = useConsultationAction(pet.id);
  const dialog = useRecordDialog<Consultation>();

  const [pending, setPending] = useState<{
    type: "cancel" | "reopen";
    consultation: Consultation;
  } | null>(null);

  const openForm = (record: Consultation | null) => {
    save.reset();
    dialog.show(record);
  };

  const runAction = (
    payload: Parameters<typeof action.mutate>[0],
    onSuccess?: () => void
  ) => {
    action.reset();
    action.mutate(payload, { onSuccess });
  };

  const closePending = () => {
    action.reset();
    setPending(null);
  };

  return (
    <Box>
      <SectionHeader
        title="Consultas"
        addLabel="Nova consulta"
        onAdd={canEdit ? () => openForm(null) : undefined}
      />

      {audience === "owner" && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Aqui aparecem as consultas já finalizadas pelo veterinário.
        </Alert>
      )}

      {action.error && !pending && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={action.reset}>
          {action.error.message}
        </Alert>
      )}

      <RecordList
        query={query}
        emptyText={
          audience === "owner"
            ? "Nenhuma consulta finalizada até agora."
            : "Nenhuma consulta registrada."
        }
      >
        {(consultations) => (
          <CardList>
            {consultations.map((consultation) => (
              <ConsultationCard
                key={consultation.id}
                consultation={consultation}
                audience={audience}
                // Só o veterinário responsável (ou o ADMIN) mexe na consulta.
                canHandle={
                  canEdit && (role === "ADMIN" || consultation.veterinarian.id === ownId)
                }
                isAdmin={role === "ADMIN"}
                busy={action.isPending}
                onEdit={() => openForm(consultation)}
                onFinalize={() => runAction({ type: "finalize", id: consultation.id })}
                onCancel={() => setPending({ type: "cancel", consultation })}
                onReopen={() => setPending({ type: "reopen", consultation })}
              />
            ))}
          </CardList>
        )}
      </RecordList>

      <ConsultationDialog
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

      <ConfirmDialog
        open={pending?.type === "cancel"}
        title="Cancelar a consulta?"
        description="A consulta cancelada não pode mais ser editada, e o peso registrado nela sai do histórico."
        confirmLabel="Cancelar consulta"
        destructive
        isPending={action.isPending}
        errorMessage={action.error?.message}
        onConfirm={() =>
          pending && runAction({ type: "cancel", id: pending.consultation.id }, closePending)
        }
        onClose={closePending}
      />

      <ConfirmWithPasswordDialog
        open={pending?.type === "reopen"}
        title="Reabrir consulta finalizada"
        description="A consulta volta a ficar em andamento e deixa de aparecer para o tutor até ser finalizada de novo. Confirme com a sua senha."
        confirmLabel="Reabrir"
        isPending={action.isPending}
        errorMessage={action.error?.message}
        onConfirm={(password) =>
          pending &&
          runAction({ type: "reopen", id: pending.consultation.id, password }, closePending)
        }
        onClose={closePending}
      />
    </Box>
  );
}

interface CardProps {
  consultation: Consultation;
  audience: PetAudience;
  canHandle: boolean;
  isAdmin: boolean;
  busy: boolean;
  onEdit: () => void;
  onFinalize: () => void;
  onCancel: () => void;
  onReopen: () => void;
}

function TextBlock({ label, text }: { label: string; text: string | null }) {
  if (!text) return null;
  return (
    <Box>
      <Typography variant="caption" color="text.secondary" component="div">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ whiteSpace: "pre-wrap" }}>
        {text}
      </Typography>
    </Box>
  );
}

function ConsultationCard({
  consultation,
  audience,
  canHandle,
  isAdmin,
  busy,
  onEdit,
  onFinalize,
  onCancel,
  onReopen,
}: CardProps) {
  // Consulta em andamento já abre expandida. O estado é controlado: ao finalizar, o cartão
  // continua aberto em vez de mudar sozinho.
  const [expanded, setExpanded] = useState(consultation.status === "ABERTA");
  const status = CONSULTATION_STATUS[consultation.status];
  const isStaff = audience === "staff";
  const finalized = consultation.status === "FINALIZADA";

  const vitals = [
    consultation.weightKg !== null && `Peso ${formatWeight(consultation.weightKg)}`,
    consultation.temperature !== null &&
      `Temperatura ${consultation.temperature.toLocaleString("pt-BR")} °C`,
    consultation.heartRate !== null && `FC ${consultation.heartRate} bpm`,
    consultation.respiratoryRate !== null && `FR ${consultation.respiratoryRate} mpm`,
  ].filter((v): v is string => !!v);

  return (
    <Accordion
      variant="outlined"
      disableGutters
      expanded={expanded}
      onChange={(_, isExpanded) => setExpanded(isExpanded)}
      sx={{ "&::before": { display: "none" }, borderRadius: 1 }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon />}>
        <Box className="min-w-0 flex-1 pr-2">
          <Typography variant="caption" color="text.secondary" component="div">
            {formatDateTime(consultation.consultedAt)} · {consultation.veterinarian.name}
          </Typography>
          <Typography sx={{ fontWeight: 600 }}>{consultation.reason}</Typography>
          {isStaff && (
            <Box className="mt-1 flex flex-wrap gap-1">
              <Chip size="small" color={status.color} label={status.label} />
            </Box>
          )}
        </Box>
      </AccordionSummary>

      <AccordionDetails className="flex flex-col gap-3">
        {vitals.length > 0 && (
          <Box className="flex flex-wrap gap-1">
            {vitals.map((vital) => (
              <Chip key={vital} size="small" variant="outlined" label={vital} />
            ))}
          </Box>
        )}

        <TextBlock label="Anamnese" text={consultation.anamnesis} />
        <TextBlock label="Diagnóstico" text={consultation.diagnosis} />
        <TextBlock label="Conduta" text={consultation.conduct} />
        {consultation.returnOn && (
          <TextBlock label="Retorno" text={formatDate(consultation.returnOn)} />
        )}

        {isStaff && consultation.status === "ABERTA" && (
          <Typography variant="caption" color="text.secondary">
            Em andamento: o tutor só vê esta consulta depois que ela for finalizada.
          </Typography>
        )}

        {isStaff && consultation.status === "ABERTA" && canHandle && (
          <Box className="flex flex-wrap gap-2">
            <Button variant="contained" size="small" disabled={busy} onClick={onFinalize}>
              Finalizar consulta
            </Button>
            <Button size="small" onClick={onEdit}>
              Editar
            </Button>
            <Button size="small" color="error" onClick={onCancel}>
              Cancelar consulta
            </Button>
          </Box>
        )}

        {isStaff && finalized && (
          <Box className="flex flex-wrap items-center gap-2">
            <Typography variant="caption" color="text.secondary">
              Consulta finalizada em {formatDateTime(consultation.finalizedAt)}: somente leitura. O
              tutor já vê esta consulta.
            </Typography>
            {isAdmin && (
              <Button size="small" onClick={onReopen}>
                Reabrir para edição
              </Button>
            )}
          </Box>
        )}
      </AccordionDetails>
    </Accordion>
  );
}

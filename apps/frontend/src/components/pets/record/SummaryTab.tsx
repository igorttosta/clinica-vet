"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import type { UseQueryResult } from "@tanstack/react-query";
import type { PetAllergy, PetCondition, PetProfile } from "shared-types";
import { ErrorState } from "@/components/common/ErrorState";
import {
  useSaveAllergy,
  useSaveCondition,
  usePetAllergies,
  usePetConditions,
  usePetConsultations,
  usePetMedications,
  usePetVaccines,
  usePetWeights,
} from "@/hooks/useClinical";
import {
  DUE_COLOR,
  dueLabel,
  formatWeight,
  formatWeightChange,
  isMedicationActive,
  SEVERITY,
  todayDateOnly,
  vaccineDue,
  weightChange,
} from "@/lib/clinical";
import { formatDate, formatDateTime } from "@/lib/format";
import { AllergyDialog } from "./AllergyDialog";
import { ConditionDialog } from "./ConditionDialog";
import { EditButton } from "./RecordCard";
import { useRecordDialog } from "./useRecordForm";

export type TabKey = "resumo" | "consultas" | "vacinas" | "exames" | "medicamentos" | "peso";

interface Props {
  pet: PetProfile;
  canEdit: boolean;
  onOpenTab: (tab: TabKey) => void;
}

export function SummaryTab({ pet, canEdit, onOpenTab }: Props) {
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <AllergiesCard pet={pet} canEdit={canEdit} />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <ConditionsCard pet={pet} canEdit={canEdit} />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <WeightCard petId={pet.id} onOpenTab={onOpenTab} />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <ConsultationCard petId={pet.id} onOpenTab={onOpenTab} />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <VaccinesCard petId={pet.id} onOpenTab={onOpenTab} />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <MedicationsCard petId={pet.id} onOpenTab={onOpenTab} />
      </Grid>
    </Grid>
  );
}

// ── Estrutura comum ──────────────────────────────────────────────────────────

function SummaryCard({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Paper variant="outlined" className="flex h-full flex-col gap-2 p-3 sm:p-4">
      <Box className="flex items-center justify-between gap-2">
        <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {action}
      </Box>
      {children}
    </Paper>
  );
}

function Loaded<T>({
  query,
  children,
}: {
  query: UseQueryResult<T, Error>;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <CircularProgress size={20} />;
  if (query.isError) {
    return <ErrorState message="Erro ao carregar." onRetry={() => query.refetch()} />;
  }
  return <>{children(query.data)}</>;
}

function Muted({ children }: { children: ReactNode }) {
  return (
    <Typography variant="body2" color="text.secondary">
      {children}
    </Typography>
  );
}

function SeeAll({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button size="small" onClick={onClick} sx={{ alignSelf: "flex-start", mt: "auto" }}>
      {label}
    </Button>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button size="small" startIcon={<AddIcon />} onClick={onClick}>
      {label}
    </Button>
  );
}

// ── Alergias e condições (cadastro direto no resumo) ─────────────────────────

function AllergiesCard({ pet, canEdit }: { pet: PetProfile; canEdit: boolean }) {
  const query = usePetAllergies(pet.id);
  const save = useSaveAllergy(pet.id);
  const dialog = useRecordDialog<PetAllergy>();

  const open = (record: PetAllergy | null) => {
    save.reset();
    dialog.show(record);
  };

  return (
    <SummaryCard
      title="Alergias"
      action={canEdit && <AddButton label="Adicionar" onClick={() => open(null)} />}
    >
      <Loaded query={query}>
        {(allergies) =>
          allergies.length === 0 ? (
            <Muted>Nenhuma alergia registrada.</Muted>
          ) : (
            <Box className="flex flex-col gap-2">
              {allergies.map((allergy) => (
                <Box key={allergy.id} className="flex items-start gap-2" sx={{ opacity: allergy.active ? 1 : 0.6 }}>
                  <Box className="min-w-0 flex-1">
                    <Box className="flex flex-wrap items-center gap-1">
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {allergy.description}
                      </Typography>
                      {allergy.severity && (
                        <Chip
                          size="small"
                          color={SEVERITY[allergy.severity].color}
                          label={SEVERITY[allergy.severity].label}
                        />
                      )}
                      {!allergy.active && <Chip size="small" variant="outlined" label="Inativa" />}
                    </Box>
                    {allergy.notes && <Muted>{allergy.notes}</Muted>}
                  </Box>
                  {canEdit && (
                    <EditButton label={`Editar alergia ${allergy.description}`} onClick={() => open(allergy)} />
                  )}
                </Box>
              ))}
            </Box>
          )
        }
      </Loaded>

      <AllergyDialog
        open={dialog.open}
        record={dialog.record}
        petName={pet.name}
        isPending={save.isPending}
        errorMessage={save.error?.message}
        onSubmit={(input) =>
          save.mutate({ id: dialog.record?.id, input }, { onSuccess: dialog.close })
        }
        onClose={dialog.close}
      />
    </SummaryCard>
  );
}

function ConditionsCard({ pet, canEdit }: { pet: PetProfile; canEdit: boolean }) {
  const query = usePetConditions(pet.id);
  const save = useSaveCondition(pet.id);
  const dialog = useRecordDialog<PetCondition>();

  const open = (record: PetCondition | null) => {
    save.reset();
    dialog.show(record);
  };

  return (
    <SummaryCard
      title="Condições clínicas"
      action={canEdit && <AddButton label="Adicionar" onClick={() => open(null)} />}
    >
      <Loaded query={query}>
        {(conditions) =>
          conditions.length === 0 ? (
            <Muted>Nenhuma condição registrada.</Muted>
          ) : (
            <Box className="flex flex-col gap-2">
              {conditions.map((condition) => (
                <Box key={condition.id} className="flex items-start gap-2" sx={{ opacity: condition.active ? 1 : 0.6 }}>
                  <Box className="min-w-0 flex-1">
                    <Box className="flex flex-wrap items-center gap-1">
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {condition.description}
                      </Typography>
                      {!condition.active && <Chip size="small" variant="outlined" label="Resolvida" />}
                    </Box>
                    {condition.diagnosedOn && (
                      <Muted>Diagnóstico em {formatDate(condition.diagnosedOn)}</Muted>
                    )}
                    {condition.notes && <Muted>{condition.notes}</Muted>}
                  </Box>
                  {canEdit && (
                    <EditButton label={`Editar condição ${condition.description}`} onClick={() => open(condition)} />
                  )}
                </Box>
              ))}
            </Box>
          )
        }
      </Loaded>

      <ConditionDialog
        open={dialog.open}
        record={dialog.record}
        petName={pet.name}
        birthDate={pet.birthDate}
        isPending={save.isPending}
        errorMessage={save.error?.message}
        onSubmit={(input) =>
          save.mutate({ id: dialog.record?.id, input }, { onSuccess: dialog.close })
        }
        onClose={dialog.close}
      />
    </SummaryCard>
  );
}

// ── Cartões de leitura ───────────────────────────────────────────────────────

function WeightCard({ petId, onOpenTab }: { petId: string; onOpenTab: (tab: TabKey) => void }) {
  const query = usePetWeights(petId);

  return (
    <SummaryCard title="Peso atual">
      <Loaded query={query}>
        {(weights) => {
          if (weights.length === 0) return <Muted>Nenhuma medição registrada.</Muted>;
          const change = weightChange(weights, 0);
          return (
            <>
              <Typography variant="h5" component="p" sx={{ fontWeight: 600 }}>
                {formatWeight(weights[0].weightKg)}
              </Typography>
              <Muted>
                Medido em {formatDate(weights[0].measuredOn)}
                {change !== null && ` · ${formatWeightChange(change)} desde a medição anterior`}
              </Muted>
            </>
          );
        }}
      </Loaded>
      <SeeAll label="Ver histórico de peso" onClick={() => onOpenTab("peso")} />
    </SummaryCard>
  );
}

function ConsultationCard({
  petId,
  onOpenTab,
}: {
  petId: string;
  onOpenTab: (tab: TabKey) => void;
}) {
  const query = usePetConsultations(petId);

  return (
    <SummaryCard title="Consultas">
      <Loaded query={query}>
        {(consultations) => {
          const last = consultations.find((c) => c.status !== "CANCELADA");
          // Retorno mais próximo que ainda não passou.
          const returns = consultations
            .filter((c) => c.status !== "CANCELADA" && c.returnOn && c.returnOn >= todayDateOnly())
            .map((c) => c.returnOn!)
            .sort();

          if (!last) return <Muted>Nenhuma consulta para mostrar.</Muted>;
          return (
            <>
              <Muted>Última consulta: {formatDateTime(last.consultedAt)}</Muted>
              <Typography variant="body2">{last.reason}</Typography>
              {returns[0] && (
                <Chip
                  size="small"
                  color="info"
                  sx={{ alignSelf: "flex-start" }}
                  label={`Retorno previsto em ${formatDate(returns[0])}`}
                />
              )}
            </>
          );
        }}
      </Loaded>
      <SeeAll label="Ver consultas" onClick={() => onOpenTab("consultas")} />
    </SummaryCard>
  );
}

function VaccinesCard({ petId, onOpenTab }: { petId: string; onOpenTab: (tab: TabKey) => void }) {
  const query = usePetVaccines(petId);

  return (
    <SummaryCard title="Vacinas">
      <Loaded query={query}>
        {(vaccines) => {
          if (vaccines.length === 0) return <Muted>Nenhuma vacina registrada.</Muted>;

          // Só o que pede atenção: doses atrasadas e as que vencem em breve.
          const attention = vaccines
            .map((vaccine) => ({ vaccine, due: vaccineDue(vaccine, vaccines) }))
            .filter(({ due }) => due.kind === "overdue" || due.kind === "soon")
            .sort((a, b) => {
              const dayA = a.due.kind === "overdue" ? -a.due.days : a.due.kind === "soon" ? a.due.days : 0;
              const dayB = b.due.kind === "overdue" ? -b.due.days : b.due.kind === "soon" ? b.due.days : 0;
              return dayA - dayB;
            });

          const pending = vaccines.filter((v) => v.confirmation === "PENDENTE").length;
          const upToDate =
            attention.length === 0 && vaccines.some((v) => v.confirmation === "CONFIRMADA");

          return (
            <Box className="flex flex-col gap-1">
              {upToDate && (
                <Chip size="small" color="success" label="Vacinas em dia" sx={{ alignSelf: "flex-start" }} />
              )}
              {pending > 0 && (
                <Chip
                  size="small"
                  variant="outlined"
                  color="warning"
                  label={`${pending} aguardando confirmação`}
                  sx={{ alignSelf: "flex-start" }}
                />
              )}
              {attention.map(({ vaccine, due }) => (
                <Box key={vaccine.id} className="flex flex-wrap items-center gap-1">
                  <Typography variant="body2">{vaccine.vaccine.name}</Typography>
                  {due.kind !== "none" && (
                    <Chip size="small" color={DUE_COLOR[due.kind]} label={dueLabel(due)} />
                  )}
                </Box>
              ))}
            </Box>
          );
        }}
      </Loaded>
      <SeeAll label="Ver vacinas" onClick={() => onOpenTab("vacinas")} />
    </SummaryCard>
  );
}

function MedicationsCard({
  petId,
  onOpenTab,
}: {
  petId: string;
  onOpenTab: (tab: TabKey) => void;
}) {
  const query = usePetMedications(petId);

  return (
    <SummaryCard title="Tratamentos em uso">
      <Loaded query={query}>
        {(medications) => {
          const current = medications.filter(isMedicationActive);
          if (current.length === 0) return <Muted>Nenhum tratamento em uso.</Muted>;
          return (
            <Box className="flex flex-col gap-1">
              {current.map((medication) => (
                <Box key={medication.id}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {medication.medication.name}
                  </Typography>
                  <Muted>
                    {[medication.dosage, medication.frequency].filter(Boolean).join(" · ") ||
                      "Sem dose informada"}
                  </Muted>
                </Box>
              ))}
            </Box>
          );
        }}
      </Loaded>
      <SeeAll label="Ver medicamentos" onClick={() => onOpenTab("medicamentos")} />
    </SummaryCard>
  );
}

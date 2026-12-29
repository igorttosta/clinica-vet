"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Grid from "@mui/material/Grid";
import Typography from "@mui/material/Typography";
import type { DayHours, ProfessionalProfile } from "shared-types";
import { AccountStatusChip } from "@/components/admin/AccountStatusChip";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { CardList, EditButton, RecordCard } from "@/components/pets/record/RecordCard";
import { RecordList, SectionHeader } from "@/components/pets/record/RecordList";
import { useRecordDialog } from "@/components/pets/record/useRecordForm";
import { useClinicSettings, useSaveSchedule, useSchedules } from "@/hooks/useAgendaConfig";
import { useProfessionals } from "@/hooks/useProfessionals";
import {
  dayHoursError,
  outsideClinicHours,
  PROFESSIONAL_TYPE_LABELS,
  summarizeWeek,
  WEEKDAY_NAMES,
} from "@/lib/schedule";
import { isAttending } from "@/lib/professionals";
import { WeekHoursEditor } from "./WeekHoursEditor";

const OUTSIDE = "Fora do horário de funcionamento da clínica.";

export function TeamTab() {
  const professionals = useProfessionals();
  const schedules = useSchedules();
  const settings = useClinicSettings();
  const save = useSaveSchedule();
  const dialog = useRecordDialog<ProfessionalProfile>();

  const scheduleOf = (id: string) => schedules.data?.find((s) => s.professionalId === id)?.days;
  const clinicDay = (day: DayHours) =>
    settings.data?.openingHours.find((d) => d.weekday === day.weekday);
  const outside = (day: DayHours) => (outsideClinicHours(day, clinicDay(day)) ? OUTSIDE : null);

  const ready = schedules.data && settings.data;

  return (
    <Box>
      <SectionHeader title="Horários da equipe" />
      <RecordList query={professionals} emptyText="Nenhum profissional cadastrado.">
        {(list) => (
          <CardList>
            {list.filter(isAttending).map((professional) => {
              const days = scheduleOf(professional.id);
              const summary = days ? summarizeWeek(days) : "";
              const outsideDays = days?.filter((d) => outside(d)) ?? [];

              return (
                <RecordCard
                  key={professional.id}
                  title={professional.user.name}
                  subtitle={PROFESSIONAL_TYPE_LABELS[professional.type]}
                  chips={
                    <>
                      {professional.user.accountStatus !== "ATIVO" && (
                        <AccountStatusChip status={professional.user.accountStatus} />
                      )}
                      {settings.data && outsideDays.length > 0 && (
                        <Chip
                          size="small"
                          color="warning"
                          label={`Fora do horário da clínica: ${outsideDays.map((d) => WEEKDAY_NAMES[d.weekday]).join(", ")}`}
                        />
                      )}
                    </>
                  }
                  actions={
                    ready && (
                      <EditButton
                        label={`Editar horário de ${professional.user.name}`}
                        onClick={() => {
                          save.reset();
                          dialog.show(professional);
                        }}
                      />
                    )
                  }
                >
                  <Typography variant="body2" color="text.secondary">
                    {schedules.data ? summary || "Sem horário definido: não recebe agendamentos." : "…"}
                  </Typography>
                </RecordCard>
              );
            })}
          </CardList>
        )}
      </RecordList>

      <FormDialog open={dialog.open} onClose={dialog.close}>
        {dialog.record && settings.data && (
          <ScheduleForm
            name={dialog.record.user.name}
            // Sem grade ainda: parte do horário da clínica.
            initial={scheduleOf(dialog.record.id) ?? settings.data.openingHours}
            extraError={outside}
            isPending={save.isPending}
            errorMessage={save.error?.message}
            onSubmit={(days) =>
              save.mutate(
                { professionalId: dialog.record!.id, days },
                { onSuccess: dialog.close }
              )
            }
            onClose={dialog.close}
          />
        )}
      </FormDialog>
    </Box>
  );
}

function ScheduleForm({
  name,
  initial,
  extraError,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: {
  name: string;
  initial: DayHours[];
  extraError: (day: DayHours) => string | null;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (days: DayHours[]) => void;
  onClose: () => void;
}) {
  const [days, setDays] = useState(initial);
  const [submitted, setSubmitted] = useState(false);

  return (
    <FormBody
      title="Horário de trabalho"
      subtitle={name}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={() => {
        setSubmitted(true);
        if (!days.some((d) => dayHoursError(d) || extraError(d))) onSubmit(days);
      }}
      onClose={onClose}
    >
      <Grid size={12}>
        <WeekHoursEditor
          days={days}
          onChange={setDays}
          showErrors={submitted}
          extraError={extraError}
        />
      </Grid>
    </FormBody>
  );
}

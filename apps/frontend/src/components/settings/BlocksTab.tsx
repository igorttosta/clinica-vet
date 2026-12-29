"use client";

import { useState } from "react";
import Box from "@mui/material/Box";
import FormControlLabel from "@mui/material/FormControlLabel";
import Grid from "@mui/material/Grid";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import type { ScheduleBlock, ScheduleBlockInput } from "shared-types";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { CardList, RecordCard } from "@/components/pets/record/RecordCard";
import { RecordList, SectionHeader } from "@/components/pets/record/RecordList";
import { useRecordDialog, useRecordForm } from "@/components/pets/record/useRecordForm";
import { useCreateBlock, useDeleteBlock, useScheduleBlocks } from "@/hooks/useAgendaConfig";
import { useProfessionals } from "@/hooks/useProfessionals";
import { todayDateOnly } from "@/lib/clinical";
import { formatDateTime } from "@/lib/format";
import { isAttending } from "@/lib/professionals";

const WHOLE_CLINIC = "clinica";

const who = (block: ScheduleBlock) => block.professionalName ?? "Clínica inteira";

// Dias inteiros aparecem só com a data; o resto, com os horários.
function period(block: ScheduleBlock): string {
  const start = new Date(block.startsAt);
  const end = new Date(block.endsAt);
  const allDay =
    start.getHours() === 0 && start.getMinutes() === 0 && end.getHours() === 23 && end.getMinutes() === 59;
  const day = (date: Date) => date.toLocaleDateString("pt-BR");

  if (allDay) return day(start) === day(end) ? day(start) : `${day(start)} a ${day(end)}`;
  return `${formatDateTime(block.startsAt)} até ${formatDateTime(block.endsAt)}`;
}

export function BlocksTab() {
  const query = useScheduleBlocks();
  const create = useCreateBlock();
  const remove = useDeleteBlock();
  const dialog = useRecordDialog<ScheduleBlock>();
  const removing = useRecordDialog<ScheduleBlock>();

  return (
    <Box>
      <SectionHeader
        title="Bloqueios de agenda"
        addLabel="Novo bloqueio"
        onAdd={() => {
          create.reset();
          dialog.show(null);
        }}
      />

      <RecordList query={query} emptyText="Nenhum bloqueio futuro.">
        {(blocks) => (
          <CardList>
            {blocks.map((block) => (
              <RecordCard
                key={block.id}
                title={block.reason ?? "Bloqueio"}
                subtitle={`${who(block)} · ${period(block)}`}
                actions={
                  <IconButton
                    size="small"
                    aria-label={`Remover o bloqueio de ${who(block)}, ${period(block)}`}
                    onClick={() => {
                      remove.reset();
                      removing.show(block);
                    }}
                  >
                    <DeleteOutlinedIcon fontSize="small" />
                  </IconButton>
                }
              />
            ))}
          </CardList>
        )}
      </RecordList>

      <FormDialog open={dialog.open} onClose={dialog.close}>
        <BlockForm
          isPending={create.isPending}
          errorMessage={create.error?.message}
          onSubmit={(input) => create.mutate(input, { onSuccess: dialog.close })}
          onClose={dialog.close}
        />
      </FormDialog>

      <ConfirmDialog
        open={removing.open}
        title="Remover o bloqueio?"
        description={
          removing.record &&
          `${who(removing.record)}, ${period(removing.record)}. O período volta a aceitar agendamentos.`
        }
        confirmLabel="Remover"
        destructive
        isPending={remove.isPending}
        errorMessage={remove.error?.message}
        onConfirm={() =>
          removing.record && remove.mutate(removing.record.id, { onSuccess: removing.close })
        }
        onClose={removing.close}
      />
    </Box>
  );
}

function BlockForm({
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: {
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: ScheduleBlockInput) => void;
  onClose: () => void;
}) {
  const professionals = useProfessionals();
  const [allDay, setAllDay] = useState(true);

  // "2026-12-24" (dia inteiro) ou "2026-12-24T14:00", sempre no fuso local.
  const instant = (value: string, endOfDay: boolean) =>
    new Date(allDay ? `${value.slice(0, 10)}T${endOfDay ? "23:59" : "00:00"}` : value);

  const form = useRecordForm(
    { professionalId: WHOLE_CLINIC, start: "", end: "", reason: "" },
    (values) => ({
      start: values.start ? undefined : "Informe o início.",
      end: !values.end
        ? "Informe o fim."
        : values.start && instant(values.end, true) <= instant(values.start, false)
          ? "Deve ser depois do início."
          : undefined,
    })
  );

  const toggleAllDay = (checked: boolean) => {
    setAllDay(checked);
    // Mantém as datas ao trocar o tipo de campo.
    for (const key of ["start", "end"] as const) {
      const value = form.values[key];
      if (value) form.set(key, checked ? value.slice(0, 10) : `${value}T${key === "start" ? "08:00" : "18:00"}`);
    }
  };

  const send = () =>
    onSubmit({
      professionalId:
        form.values.professionalId === WHOLE_CLINIC ? null : form.values.professionalId,
      startsAt: instant(form.values.start, false).toISOString(),
      endsAt: instant(form.values.end, true).toISOString(),
      reason: form.values.reason.trim() || null,
    });

  const min = allDay ? todayDateOnly() : `${todayDateOnly()}T00:00`;

  return (
    <FormBody
      title="Novo bloqueio"
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        select
        label="Quem fica indisponível"
        value={form.values.professionalId}
        onChange={(v) => form.set("professionalId", v)}
      >
        <MenuItem value={WHOLE_CLINIC}>Clínica inteira (ex.: feriado)</MenuItem>
        {professionals.data?.filter(isAttending).map((p) => (
          <MenuItem key={p.id} value={p.id}>
            {p.user.name}
          </MenuItem>
        ))}
      </Field>

      <Grid size={12}>
        <FormControlLabel
          control={<Switch checked={allDay} onChange={(event) => toggleAllDay(event.target.checked)} />}
          label="Dia inteiro"
        />
      </Grid>

      <Field
        size={6}
        type={allDay ? "date" : "datetime-local"}
        label="Início"
        value={form.values.start}
        onChange={(v) => form.set("start", v)}
        error={form.error("start")}
        min={min}
        required
      />
      <Field
        size={6}
        type={allDay ? "date" : "datetime-local"}
        label="Fim"
        value={form.values.end}
        onChange={(v) => form.set("end", v)}
        error={form.error("end")}
        min={form.values.start || min}
        required
      />
      <Field
        label="Motivo"
        value={form.values.reason}
        onChange={(v) => form.set("reason", v)}
        helperText="Ex.: férias, feriado. Visível só para a equipe."
        maxLength={200}
      />
    </FormBody>
  );
}

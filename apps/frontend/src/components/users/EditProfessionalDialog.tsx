"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import MenuItem from "@mui/material/MenuItem";
import type { ProfessionalProfile, UpdateProfessionalInput } from "shared-types";
import { Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordForm } from "@/components/pets/record/useRecordForm";
import { professionalsApi } from "@/lib/api/professionals";
import { PROFESSIONAL_TYPE_LABELS } from "@/lib/schedule";

interface Props {
  open: boolean;
  professional: ProfessionalProfile | null;
  onClose: () => void;
}

export function EditProfessionalDialog({ open, professional, onClose }: Props) {
  return (
    <FormDialog open={open} onClose={onClose}>
      {professional && <ProfessionalForm professional={professional} onClose={onClose} />}
    </FormDialog>
  );
}

function ProfessionalForm({
  professional,
  onClose,
}: {
  professional: ProfessionalProfile;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const update = useMutation({
    mutationFn: (data: UpdateProfessionalInput) =>
      professionalsApi.update(professional.id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["professionals"] });
      onClose();
    },
  });

  const isVet = professional.type === "VETERINARIO";
  const form = useRecordForm(
    { crmv: professional.crmv ?? "", type: professional.type as string },
    (values) => ({
      crmv:
        !isVet || /^[A-Z]{2}-\d{3,6}$/.test(values.crmv)
          ? undefined
          : "Use o formato UF-número (ex.: SP-12345).",
    })
  );

  const send = () =>
    update.mutate(
      isVet
        ? { crmv: form.values.crmv }
        : { type: form.values.type as UpdateProfessionalInput["type"] }
    );

  return (
    <FormBody
      title="Editar profissional"
      subtitle={professional.user.name}
      isPending={update.isPending}
      errorMessage={update.error?.message}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      {isVet ? (
        <Field
          label="CRMV"
          value={form.values.crmv}
          onChange={(v) => form.set("crmv", v.toUpperCase())}
          error={form.error("crmv")}
          helperText="Ex.: SP-12345"
          maxLength={9}
          required
        />
      ) : (
        <Field select label="Função" value={form.values.type} onChange={(v) => form.set("type", v)}>
          <MenuItem value="BANHISTA">{PROFESSIONAL_TYPE_LABELS.BANHISTA}</MenuItem>
          <MenuItem value="TOSADOR">{PROFESSIONAL_TYPE_LABELS.TOSADOR}</MenuItem>
        </Field>
      )}
    </FormBody>
  );
}

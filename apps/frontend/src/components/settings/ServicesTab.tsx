"use client";

import Box from "@mui/material/Box";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import Grid from "@mui/material/Grid";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import Typography from "@mui/material/Typography";
import type { ProfessionalType, Service, ServiceInput, ServiceType } from "shared-types";
import { ActiveSwitch, CatalogList } from "@/components/catalogs/CatalogList";
import { emptyToNull, Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordDialog, useRecordForm } from "@/components/pets/record/useRecordForm";
import { useSaveService, useServices } from "@/hooks/useAgendaConfig";
import { PROFESSIONAL_TYPE_LABELS, SERVICE_TYPES } from "@/lib/schedule";

const PROFESSIONALS = Object.keys(PROFESSIONAL_TYPE_LABELS) as ProfessionalType[];

const describe = (service: Service) =>
  [
    SERVICE_TYPES[service.type].label,
    `${service.durationMinutes} min`,
    service.professionalTypes.map((t) => PROFESSIONAL_TYPE_LABELS[t]).join(" ou "),
    service.requiresBox && "usa box",
    !service.onlineBooking && "só pela recepção",
  ]
    .filter(Boolean)
    .join(" · ");

export function ServicesTab() {
  const query = useServices();
  const save = useSaveService();
  const dialog = useRecordDialog<Service>();

  const open = (item: Service | null) => {
    save.reset();
    dialog.show(item);
  };

  return (
    <>
      <CatalogList
        title="Serviços"
        addLabel="Novo serviço"
        emptyText="Nenhum serviço cadastrado."
        query={query}
        describe={describe}
        onAdd={() => open(null)}
        onEdit={open}
      />

      <FormDialog open={dialog.open} onClose={dialog.close}>
        <ServiceForm
          item={dialog.record}
          isPending={save.isPending}
          errorMessage={save.error?.message}
          onSubmit={(input) =>
            save.mutate({ id: dialog.record?.id, input }, { onSuccess: dialog.close })
          }
          onClose={dialog.close}
        />
      </FormDialog>
    </>
  );
}

function ServiceForm({
  item,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: {
  item: Service | null;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: ServiceInput) => void;
  onClose: () => void;
}) {
  const does = (type: ProfessionalType) => item?.professionalTypes.includes(type) ?? false;

  const form = useRecordForm(
    {
      name: item?.name ?? "",
      type: (item?.type ?? "") as string,
      description: item?.description ?? "",
      duration: item?.durationMinutes.toString() ?? "",
      VETERINARIO: does("VETERINARIO"),
      BANHISTA: does("BANHISTA"),
      TOSADOR: does("TOSADOR"),
      requiresBox: item?.requiresBox ?? false,
      onlineBooking: item?.onlineBooking ?? true,
      active: item?.active ?? true,
    },
    (values) => {
      const duration = Number(values.duration);
      return {
        name: values.name.trim() ? undefined : "Informe o nome.",
        type: values.type ? undefined : "Escolha o tipo.",
        duration: duration >= 5 && duration <= 480 ? undefined : "Informe de 5 a 480 minutos.",
        VETERINARIO: PROFESSIONALS.some((t) => values[t])
          ? undefined
          : "Escolha quem realiza o serviço.",
      };
    }
  );

  const changeType = (type: string) => {
    form.set("type", type);
    if (item) return; // ao editar, não sobrescreve o que já foi configurado
    const suggestion = SERVICE_TYPES[type as ServiceType];
    for (const t of PROFESSIONALS) form.set(t, suggestion.professionalTypes.includes(t));
    form.set("requiresBox", suggestion.requiresBox);
  };

  const send = () =>
    onSubmit({
      name: form.values.name.trim(),
      type: form.values.type as ServiceType,
      description: emptyToNull(form.values.description),
      durationMinutes: Number(form.values.duration),
      professionalTypes: PROFESSIONALS.filter((t) => form.values[t]),
      requiresBox: form.values.requiresBox,
      onlineBooking: form.values.onlineBooking,
      active: form.values.active,
    });

  return (
    <FormBody
      title={item ? "Editar serviço" : "Novo serviço"}
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        label="Nome"
        value={form.values.name}
        onChange={(v) => form.set("name", v)}
        error={form.error("name")}
        maxLength={120}
        required
        autoFocus
      />
      <Field
        select
        size={6}
        label="Tipo"
        value={form.values.type}
        onChange={changeType}
        error={form.error("type")}
        required
      >
        {Object.entries(SERVICE_TYPES).map(([value, { label }]) => (
          <MenuItem key={value} value={value}>
            {label}
          </MenuItem>
        ))}
      </Field>
      <Field
        size={6}
        label="Duração"
        value={form.values.duration}
        onChange={(v) => form.set("duration", v.replace(/\D/g, ""))}
        error={form.error("duration")}
        unit="min"
        inputMode="numeric"
        maxLength={3}
        required
      />

      <Grid size={12}>
        <Typography variant="subtitle2" color="text.secondary">
          Quem realiza
        </Typography>
        <Box className="flex flex-wrap">
          {PROFESSIONALS.map((type) => (
            <FormControlLabel
              key={type}
              control={
                <Checkbox
                  checked={form.values[type]}
                  onChange={(event) => form.set(type, event.target.checked)}
                />
              }
              label={PROFESSIONAL_TYPE_LABELS[type]}
            />
          ))}
        </Box>
        {form.error("VETERINARIO") && (
          <FormHelperText error>{form.error("VETERINARIO")}</FormHelperText>
        )}
      </Grid>

      <Grid size={12}>
        <FormControlLabel
          control={
            <Switch
              checked={form.values.requiresBox}
              onChange={(event) => form.set("requiresBox", event.target.checked)}
            />
          }
          label="Ocupa um box"
        />
        <FormControlLabel
          control={
            <Switch
              checked={form.values.onlineBooking}
              onChange={(event) => form.set("onlineBooking", event.target.checked)}
            />
          }
          label="Pode ser marcado pelo site"
        />
      </Grid>

      <Field
        label="Descrição"
        value={form.values.description}
        onChange={(v) => form.set("description", v)}
        helperText="Aparece para o cliente ao agendar. Opcional."
        multiline
        rows={2}
        maxLength={500}
      />
      <ActiveSwitch checked={form.values.active} onChange={(v) => form.set("active", v)} />
    </FormBody>
  );
}

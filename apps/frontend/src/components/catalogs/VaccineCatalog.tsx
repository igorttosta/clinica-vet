"use client";

import MenuItem from "@mui/material/MenuItem";
import type { Vaccine, VaccineCatalogInput } from "shared-types";
import { emptyToNull, Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordDialog, useRecordForm } from "@/components/pets/record/useRecordForm";
import { useSaveVaccineCatalog, useVaccineCatalog } from "@/hooks/useClinical";
import { useSpecies } from "@/hooks/usePetOptions";
import { ActiveSwitch, CatalogList } from "./CatalogList";

export function VaccineCatalog() {
  const query = useVaccineCatalog();
  const species = useSpecies();
  const save = useSaveVaccineCatalog();
  const dialog = useRecordDialog<Vaccine>();

  const open = (item: Vaccine | null) => {
    save.reset();
    dialog.show(item);
  };

  const speciesName = (id: string | null) =>
    id ? (species.data?.find((s) => s.id === id)?.name ?? "") : "Todas as espécies";

  return (
    <>
      <CatalogList
        title="Vacinas"
        addLabel="Nova vacina"
        emptyText="Nenhuma vacina no catálogo."
        query={query}
        describe={(v) => [speciesName(v.speciesId), v.defaultManufacturer].filter(Boolean).join(" · ")}
        onAdd={() => open(null)}
        onEdit={open}
      />

      <FormDialog open={dialog.open} onClose={dialog.close}>
        <VaccineItemForm
          item={dialog.record}
          species={species.data ?? []}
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

function VaccineItemForm({
  item,
  species,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: {
  item: Vaccine | null;
  species: { id: string; name: string }[];
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: VaccineCatalogInput) => void;
  onClose: () => void;
}) {
  const form = useRecordForm(
    {
      name: item?.name ?? "",
      // "all" = todas as espécies (o select não aceita bem valor vazio como opção).
      speciesId: item ? (item.speciesId ?? "all") : "",
      defaultManufacturer: item?.defaultManufacturer ?? "",
      active: item?.active ?? true,
    },
    (values) => ({
      name: values.name.trim() ? undefined : "Informe o nome.",
      speciesId: values.speciesId ? undefined : "Escolha a espécie.",
    })
  );

  const send = () =>
    onSubmit({
      name: form.values.name.trim(),
      speciesId: form.values.speciesId === "all" ? null : form.values.speciesId,
      defaultManufacturer: emptyToNull(form.values.defaultManufacturer),
      active: form.values.active,
    });

  return (
    <FormBody
      title={item ? "Editar vacina do catálogo" : "Nova vacina no catálogo"}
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
        label="Espécie"
        // Enquanto as espécies carregam, o valor pode ainda não estar entre as opções.
        value={
          form.values.speciesId === "all" || species.some((s) => s.id === form.values.speciesId)
            ? form.values.speciesId
            : ""
        }
        onChange={(v) => form.set("speciesId", v)}
        error={form.error("speciesId")}
        required
      >
        <MenuItem value="all">Todas as espécies</MenuItem>
        {species.map((s) => (
          <MenuItem key={s.id} value={s.id}>
            {s.name}
          </MenuItem>
        ))}
      </Field>
      <Field
        label="Fabricante sugerido"
        value={form.values.defaultManufacturer}
        onChange={(v) => form.set("defaultManufacturer", v)}
        helperText="Preenche o campo ao registrar a vacina. Opcional."
        maxLength={120}
      />
      <ActiveSwitch checked={form.values.active} onChange={(v) => form.set("active", v)} />
    </FormBody>
  );
}

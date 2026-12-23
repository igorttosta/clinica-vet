"use client";

import type { Medication, MedicationCatalogInput } from "shared-types";
import { emptyToNull, Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordDialog, useRecordForm } from "@/components/pets/record/useRecordForm";
import { useMedicationCatalog, useSaveMedicationCatalog } from "@/hooks/useClinical";
import { ActiveSwitch, CatalogList } from "./CatalogList";

export function MedicationCatalog() {
  const query = useMedicationCatalog();
  const save = useSaveMedicationCatalog();
  const dialog = useRecordDialog<Medication>();

  const open = (item: Medication | null) => {
    save.reset();
    dialog.show(item);
  };

  return (
    <>
      <CatalogList
        title="Medicamentos"
        addLabel="Novo medicamento"
        emptyText="Nenhum medicamento no catálogo."
        query={query}
        describe={(m) => [m.activeIngredient, m.presentation].filter(Boolean).join(" · ")}
        onAdd={() => open(null)}
        onEdit={open}
      />

      <FormDialog open={dialog.open} onClose={dialog.close}>
        <MedicationItemForm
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

function MedicationItemForm({
  item,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: {
  item: Medication | null;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: MedicationCatalogInput) => void;
  onClose: () => void;
}) {
  const form = useRecordForm(
    {
      name: item?.name ?? "",
      activeIngredient: item?.activeIngredient ?? "",
      presentation: item?.presentation ?? "",
      active: item?.active ?? true,
    },
    (values) => ({ name: values.name.trim() ? undefined : "Informe o nome." })
  );

  const send = () =>
    onSubmit({
      name: form.values.name.trim(),
      activeIngredient: emptyToNull(form.values.activeIngredient),
      presentation: emptyToNull(form.values.presentation),
      active: form.values.active,
    });

  return (
    <FormBody
      title={item ? "Editar medicamento" : "Novo medicamento"}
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
        label="Princípio ativo"
        value={form.values.activeIngredient}
        onChange={(v) => form.set("activeIngredient", v)}
        maxLength={150}
      />
      <Field
        label="Apresentação"
        value={form.values.presentation}
        onChange={(v) => form.set("presentation", v)}
        helperText="Ex.: comprimido, suspensão oral"
        maxLength={100}
      />
      <ActiveSwitch checked={form.values.active} onChange={(v) => form.set("active", v)} />
    </FormBody>
  );
}

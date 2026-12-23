"use client";

import type { ExamType, ExamTypeInput } from "shared-types";
import { emptyToNull, Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordDialog, useRecordForm } from "@/components/pets/record/useRecordForm";
import { useExamTypeCatalog, useSaveExamType } from "@/hooks/useClinical";
import { ActiveSwitch, CatalogList } from "./CatalogList";

export function ExamTypeCatalog() {
  const query = useExamTypeCatalog();
  const save = useSaveExamType();
  const dialog = useRecordDialog<ExamType>();

  const open = (item: ExamType | null) => {
    save.reset();
    dialog.show(item);
  };

  return (
    <>
      <CatalogList
        title="Tipos de exame"
        addLabel="Novo tipo"
        emptyText="Nenhum tipo de exame no catálogo."
        query={query}
        describe={(t) => t.description ?? ""}
        onAdd={() => open(null)}
        onEdit={open}
      />

      <FormDialog open={dialog.open} onClose={dialog.close}>
        <ExamTypeForm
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

function ExamTypeForm({
  item,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: {
  item: ExamType | null;
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (input: ExamTypeInput) => void;
  onClose: () => void;
}) {
  const form = useRecordForm(
    {
      name: item?.name ?? "",
      description: item?.description ?? "",
      active: item?.active ?? true,
    },
    (values) => ({ name: values.name.trim() ? undefined : "Informe o nome." })
  );

  const send = () =>
    onSubmit({
      name: form.values.name.trim(),
      description: emptyToNull(form.values.description),
      active: form.values.active,
    });

  return (
    <FormBody
      title={item ? "Editar tipo de exame" : "Novo tipo de exame"}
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
        label="Descrição"
        value={form.values.description}
        onChange={(v) => form.set("description", v)}
        helperText="Orientação para a equipe (ex.: preparo do animal). Opcional."
        multiline
        rows={2}
        maxLength={500}
      />
      <ActiveSwitch checked={form.values.active} onChange={(v) => form.set("active", v)} />
    </FormBody>
  );
}

"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Typography from "@mui/material/Typography";
import type { ClientProfile, CreateClientInput, PetProfile } from "shared-types";
import { SendAccessLink } from "@/components/access/SendAccessLink";
import { PetFormDialog } from "@/components/pets/PetFormDialog";
import { emptyToNull, Field } from "@/components/pets/record/Field";
import { FormBody, FormDialog } from "@/components/pets/record/FormDialog";
import { useRecordForm } from "@/components/pets/record/useRecordForm";
import { usePetEditor } from "@/hooks/usePetEditor";
import { clientsApi } from "@/lib/api/clients";
import { formatCpf, formatPhone, onlyDigits } from "@/lib/masks";

interface Props {
  // pet = null quando a recepção deixa o pet para depois.
  onDone: (client: ClientProfile, pet: PetProfile | null) => void;
  onCancel: () => void;
}

// Cadastro pela recepção: cliente, depois o pet e, por fim, o envio do link de acesso.
// Montar só quando for usar: cada montagem começa um cadastro novo.
export function RegisterClientFlow({ onDone, onCancel }: Props) {
  const queryClient = useQueryClient();
  const [client, setClient] = useState<ClientProfile | null>(null);
  const create = useMutation({
    mutationFn: (data: CreateClientInput) => clientsApi.create(data),
    onSuccess: (created) => {
      setClient(created);
      queryClient.invalidateQueries({ queryKey: ["clients"] });
    },
  });
  const editor = usePetEditor(client?.id);
  // Preenchido quando o passo do pet termina (com ou sem pet).
  const [petStep, setPetStep] = useState<{ pet: PetProfile | null } | null>(null);

  if (!client) {
    return (
      <FormDialog open onClose={onCancel}>
        <ClientForm
          isPending={create.isPending}
          errorMessage={create.error?.message}
          onSubmit={(data) => create.mutate(data)}
          onClose={onCancel}
        />
      </FormDialog>
    );
  }

  if (petStep) {
    const finish = () => onDone(client, petStep.pet);
    return (
      <Dialog open onClose={finish} maxWidth="xs" fullWidth>
        <DialogTitle>Enviar o link de acesso</DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            {client.user.name} precisa criar uma senha para usar o site. Envie o link:
          </Typography>
          <SendAccessLink user={client.user} />
        </DialogContent>
        <DialogActions>
          <Button onClick={finish}>Concluir</Button>
        </DialogActions>
      </Dialog>
    );
  }

  return (
    <PetFormDialog
      open
      pet={null}
      ownerName={client.user.name}
      notice="Cliente cadastrado. Agora o pet; se cancelar, o cliente continua salvo."
      isPending={editor.isPending}
      errorMessage={editor.error?.message ?? null}
      onSubmit={(data, active, photo) =>
        editor.save(
          { pet: null, data, active, photo },
          { onSuccess: (pet) => setPetStep({ pet }) }
        )
      }
      onClose={() => setPetStep({ pet: null })}
    />
  );
}

function ClientForm({
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: {
  isPending: boolean;
  errorMessage?: string | null;
  onSubmit: (data: CreateClientInput) => void;
  onClose: () => void;
}) {
  const form = useRecordForm(
    { name: "", cpf: "", email: "", phone: "", notes: "" },
    (values) => ({
      name: values.name.trim() ? undefined : "Informe o nome.",
      cpf: values.cpf.length === 11 ? undefined : "O CPF deve ter 11 números.",
      email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
        ? undefined
        : "Informe um e-mail válido.",
      // Pela recepção o telefone é obrigatório: é por ele que se confirma o horário.
      phone: values.phone.length >= 10 ? undefined : "Informe o telefone com DDD.",
    })
  );

  const send = () =>
    onSubmit({
      name: form.values.name.trim(),
      cpf: form.values.cpf,
      email: form.values.email.trim(),
      phone: form.values.phone,
      notes: emptyToNull(form.values.notes) ?? undefined,
    });

  return (
    <FormBody
      title="Novo cliente"
      submitLabel="Salvar cliente"
      isPending={isPending}
      errorMessage={errorMessage}
      onSubmit={form.submit(send)}
      onClose={onClose}
    >
      <Field
        label="Nome completo"
        value={form.values.name}
        onChange={(v) => form.set("name", v)}
        error={form.error("name")}
        maxLength={120}
        required
        autoFocus
      />
      <Field
        size={6}
        label="CPF"
        value={formatCpf(form.values.cpf)}
        onChange={(v) => form.set("cpf", onlyDigits(v).slice(0, 11))}
        error={form.error("cpf")}
        inputMode="numeric"
        required
      />
      <Field
        size={6}
        label="Telefone"
        value={formatPhone(form.values.phone)}
        onChange={(v) => form.set("phone", onlyDigits(v).slice(0, 11))}
        error={form.error("phone")}
        inputMode="numeric"
        required
      />
      <Field
        label="E-mail"
        value={form.values.email}
        onChange={(v) => form.set("email", v)}
        error={form.error("email")}
        helperText="É o login do cliente."
        maxLength={160}
        required
      />
      <Field
        label="Observações da clínica"
        value={form.values.notes}
        onChange={(v) => form.set("notes", v)}
        multiline
        rows={2}
        maxLength={500}
      />
    </FormBody>
  );
}

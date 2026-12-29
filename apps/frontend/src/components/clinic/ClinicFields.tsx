"use client";

import type { ClinicProfileInput } from "shared-types";
import { AddressFields } from "@/components/common/AddressFields";
import { emptyToNull, Field, FormSection } from "@/components/pets/record/Field";
import { useRecordForm } from "@/components/pets/record/useRecordForm";
import { formatCnpj, formatPhone, onlyDigits } from "@/lib/masks";

type ClinicValues = {
  name: string;
  tagline: string;
  about: string;
  cnpj: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram: string;
  facebook: string;
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
};

function toValues(clinic?: ClinicProfileInput): ClinicValues {
  return {
    name: clinic?.name ?? "",
    tagline: clinic?.tagline ?? "",
    about: clinic?.about ?? "",
    cnpj: clinic?.cnpj ?? "",
    phone: clinic?.phone ?? "",
    whatsapp: clinic?.whatsapp ?? "",
    email: clinic?.email ?? "",
    instagram: clinic?.instagram ?? "",
    facebook: clinic?.facebook ?? "",
    zipCode: clinic?.address.zipCode ?? "",
    street: clinic?.address.street ?? "",
    number: clinic?.address.number ?? "",
    complement: clinic?.address.complement ?? "",
    neighborhood: clinic?.address.neighborhood ?? "",
    city: clinic?.address.city ?? "",
    state: clinic?.address.state ?? "",
  };
}

const badPhone = (value: string) =>
  value && value.length < 10 ? "Informe o telefone com DDD." : undefined;

const badHandle = (value: string) =>
  value && !/^[A-Za-z0-9._-]+$/.test(value) ? "Só o nome de usuário, sem link." : undefined;

function errorsOf(values: ClinicValues) {
  return {
    name: values.name.trim() ? undefined : "Informe o nome da clínica.",
    cnpj: values.cnpj && values.cnpj.length !== 14 ? "O CNPJ tem 14 números." : undefined,
    phone: badPhone(values.phone),
    whatsapp: badPhone(values.whatsapp),
    email:
      values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())
        ? "Informe um e-mail válido."
        : undefined,
    instagram: badHandle(values.instagram),
    facebook: badHandle(values.facebook),
    zipCode: values.zipCode && values.zipCode.length !== 8 ? "O CEP tem 8 dígitos." : undefined,
    state: values.state && values.state.length !== 2 ? "Use a sigla (ex.: SP)." : undefined,
  };
}

export function useClinicForm(clinic?: ClinicProfileInput) {
  const form = useRecordForm(toValues(clinic), errorsOf);
  const v = form.values;
  const input: ClinicProfileInput = {
    name: v.name.trim(),
    tagline: emptyToNull(v.tagline),
    about: emptyToNull(v.about),
    cnpj: emptyToNull(v.cnpj),
    phone: emptyToNull(v.phone),
    whatsapp: emptyToNull(v.whatsapp),
    email: emptyToNull(v.email),
    instagram: emptyToNull(v.instagram),
    facebook: emptyToNull(v.facebook),
    address: {
      zipCode: emptyToNull(v.zipCode),
      street: emptyToNull(v.street),
      number: emptyToNull(v.number),
      complement: emptyToNull(v.complement),
      neighborhood: emptyToNull(v.neighborhood),
      city: emptyToNull(v.city),
      state: emptyToNull(v.state),
    },
  };
  return { ...form, input };
}

// Campos da identidade da clínica, usados na instalação e em Configurações.
export function ClinicFields({ form }: { form: ReturnType<typeof useClinicForm> }) {
  const { values, set, error } = form;

  return (
    <>
      <Field
        label="Nome da clínica"
        value={values.name}
        onChange={(v) => set("name", v)}
        error={error("name")}
        maxLength={80}
        required
      />
      <Field
        label="Frase de destaque"
        value={values.tagline}
        onChange={(v) => set("tagline", v)}
        helperText="Aparece em destaque na página inicial."
        maxLength={120}
      />
      <Field
        label="Sobre a clínica"
        value={values.about}
        onChange={(v) => set("about", v)}
        maxLength={1000}
        multiline
        rows={3}
      />

      <FormSection>Contato</FormSection>
      <Field
        size={6}
        label="Telefone da recepção"
        value={formatPhone(values.phone)}
        onChange={(v) => set("phone", onlyDigits(v).slice(0, 11))}
        error={error("phone")}
        inputMode="numeric"
      />
      <Field
        size={6}
        label="WhatsApp"
        value={formatPhone(values.whatsapp)}
        onChange={(v) => set("whatsapp", onlyDigits(v).slice(0, 11))}
        error={error("whatsapp")}
        inputMode="numeric"
      />
      <Field
        size={6}
        label="E-mail"
        value={values.email}
        onChange={(v) => set("email", v)}
        error={error("email")}
        maxLength={160}
      />
      <Field
        size={6}
        label="CNPJ"
        value={formatCnpj(values.cnpj)}
        onChange={(v) => set("cnpj", onlyDigits(v).slice(0, 14))}
        error={error("cnpj")}
        inputMode="numeric"
      />
      <Field
        size={6}
        label="Instagram"
        value={values.instagram}
        onChange={(v) => set("instagram", v.replace(/^@/, ""))}
        error={error("instagram")}
        helperText="Usuário, sem @"
        maxLength={60}
      />
      <Field
        size={6}
        label="Facebook"
        value={values.facebook}
        onChange={(v) => set("facebook", v)}
        error={error("facebook")}
        helperText="Nome de usuário da página"
        maxLength={60}
      />

      <FormSection>Endereço</FormSection>
      <AddressFields
        values={values}
        onChange={(key, value) => set(key, value)}
        zipCodeError={error("zipCode")}
        stateError={error("state")}
      />
    </>
  );
}

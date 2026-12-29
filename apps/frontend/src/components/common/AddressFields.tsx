import { Field } from "@/components/pets/record/Field";
import { formatCep, onlyDigits } from "@/lib/masks";
import { onlyState } from "@/lib/profile";

export interface AddressValues {
  zipCode: string; // só números
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
}

interface Props {
  values: AddressValues;
  onChange: (key: keyof AddressValues, value: string) => void;
  zipCodeError?: string;
  stateError?: string;
}

// Itens de uma grade de formulário (ver Field).
export function AddressFields({ values, onChange, zipCodeError, stateError }: Props) {
  return (
    <>
      <Field
        size={4}
        label="CEP"
        value={formatCep(values.zipCode)}
        onChange={(v) => onChange("zipCode", onlyDigits(v).slice(0, 8))}
        error={zipCodeError}
        inputMode="numeric"
      />
      <Field size={8} label="Rua" value={values.street} onChange={(v) => onChange("street", v)} />
      <Field size={4} label="Número" value={values.number} onChange={(v) => onChange("number", v)} />
      <Field
        size={4}
        label="Complemento"
        value={values.complement}
        onChange={(v) => onChange("complement", v)}
      />
      <Field
        size={4}
        label="Bairro"
        value={values.neighborhood}
        onChange={(v) => onChange("neighborhood", v)}
      />
      <Field size={8} label="Cidade" value={values.city} onChange={(v) => onChange("city", v)} />
      <Field
        size={4}
        label="UF"
        value={values.state}
        onChange={(v) => onChange("state", onlyState(v))}
        error={stateError}
      />
    </>
  );
}

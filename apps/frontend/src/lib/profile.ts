interface ProfileValues {
  name: string;
  birthDate: string;
  phone: string; // só números
  zipCode: string; // só números
  state: string;
}

// Regras dos dados pessoais, usadas por quem edita a própria conta e pelo admin.
export function profileErrors(values: ProfileValues) {
  const errors: Partial<Record<keyof ProfileValues, string>> = {};
  if (!values.name.trim()) errors.name = "Informe o nome.";
  if (values.phone && !/^\d{10,11}$/.test(values.phone)) {
    errors.phone = "Informe DDD + número (10 ou 11 dígitos).";
  }
  if (values.zipCode && values.zipCode.length !== 8) errors.zipCode = "O CEP tem 8 dígitos.";
  if (values.state && values.state.length !== 2) errors.state = "Use a sigla (ex.: SP).";
  if (values.birthDate && values.birthDate > new Date().toISOString().slice(0, 10)) {
    errors.birthDate = "A data não pode ser futura.";
  }
  return errors;
}

export const onlyState = (value: string) =>
  value.replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase();

import type { AuthUser, UpdateMyProfileInput } from "shared-types";

export function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

// Dados pessoais, alterados pelo próprio dono (/api/me) ou pelo admin (/api/users/:id).
export function profileError(data: UpdateMyProfileInput): string | null {
  if (!data.name?.trim()) return "Informe o nome.";
  if (data.phone && !/^\d{10,11}$/.test(data.phone)) {
    return "Telefone inválido. Use DDD + número.";
  }
  if (data.address.zipCode && !/^\d{8}$/.test(data.address.zipCode)) {
    return "CEP inválido.";
  }
  if (data.address.state && !/^[A-Za-z]{2}$/.test(data.address.state)) {
    return "UF inválida.";
  }
  if (data.birthDate) {
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(data.birthDate);
    if (!valid || data.birthDate > new Date().toISOString().slice(0, 10)) {
      return "Data de nascimento inválida.";
    }
  }
  return null;
}

export function applyProfile(user: AuthUser, data: UpdateMyProfileInput) {
  user.name = data.name.trim();
  user.birthDate = clean(data.birthDate);
  user.phone = clean(data.phone);
  user.address = {
    zipCode: clean(data.address.zipCode),
    street: clean(data.address.street),
    number: clean(data.address.number),
    complement: clean(data.address.complement),
    neighborhood: clean(data.address.neighborhood),
    city: clean(data.address.city),
    state: clean(data.address.state)?.toUpperCase() ?? null,
  };
}

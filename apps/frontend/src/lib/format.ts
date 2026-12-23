import type { Address } from "shared-types";
import { formatCep } from "./masks";

// Datas "YYYY-MM-DD" são lidas sem passar por Date(), para não sofrer
// deslocamento de fuso (new Date("2020-01-01") vira dia 31 no Brasil).
function parseDateOnly(value: string): { year: number; month: number; day: number } {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return { year, month, day };
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  const { year, month, day } = parseDateOnly(value);
  return `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
}

// Instante ISO no fuso do navegador: "22/12/2026 às 10:30".
export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `${date.toLocaleDateString("pt-BR")} às ${time}`;
}

export function formatAge(birthDate: string | null, approximate = false): string {
  if (!birthDate) return "Idade não informada";

  const { year, month, day } = parseDateOnly(birthDate);
  const today = new Date();

  let months =
    (today.getFullYear() - year) * 12 + (today.getMonth() + 1 - month);
  if (today.getDate() < day) months -= 1;
  months = Math.max(months, 0);

  const years = Math.floor(months / 12);
  const prefix = approximate ? "~" : "";

  if (years >= 1) return `${prefix}${years} ${years === 1 ? "ano" : "anos"}`;
  if (months >= 1) return `${prefix}${months} ${months === 1 ? "mês" : "meses"}`;
  return "Menos de 1 mês";
}

export function formatAddress(address: Address): string | null {
  const street = [address.street, address.number].filter(Boolean).join(", ");
  const streetLine = [street, address.complement].filter(Boolean).join(" — ");
  const cityLine = [address.city, address.state].filter(Boolean).join("/");
  const parts = [streetLine, address.neighborhood, cityLine].filter(Boolean);
  if (address.zipCode) parts.push(`CEP ${formatCep(address.zipCode)}`);
  return parts.length > 0 ? parts.join(" · ") : null;
}

// "Dr. Rafael Nunes" -> "RN"; nome único -> primeira letra.
export function getInitials(name: string): string {
  const words = name
    .replace(/^(dr|dra)\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : "";
  return (first + last).toUpperCase();
}

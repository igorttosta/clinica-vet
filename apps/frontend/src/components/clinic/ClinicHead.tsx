"use client";

import { useClinic } from "@/hooks/useClinic";

// Título da aba e ícone com os dados da clínica. O React leva essas tags para o <head>.
export function ClinicHead() {
  const { data } = useClinic();

  return (
    <>
      <title>{data ? data.name || "Instalação" : "Clínica"}</title>
      {data?.logoUrl && <link rel="icon" href={data.logoUrl} />}
    </>
  );
}

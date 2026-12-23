"use client";

import { useParams } from "next/navigation";
import { PetRecord } from "@/components/pets/PetRecord";

// O ClientLayout (da área do cliente) já barra quem não é tutor.
export default function MeuPetDetalhePage() {
  const { id } = useParams<{ id: string }>();

  return <PetRecord petId={id} audience="owner" />;
}

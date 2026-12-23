"use client";

import { Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { RequireRole } from "@/components/admin/RequireRole";
import { PetRecord } from "@/components/pets/PetRecord";
import { PET_VIEWER_ROLES } from "@/lib/permissions";

export default function PetDetalhePage() {
  return (
    <RequireRole roles={PET_VIEWER_ROLES}>
      {/* useSearchParams pede um Suspense por cima. */}
      <Suspense>
        <PetDetalhe />
      </Suspense>
    </RequireRole>
  );
}

function PetDetalhe() {
  const { id } = useParams<{ id: string }>();
  const aba = useSearchParams().get("aba");

  return <PetRecord petId={id} audience="staff" initialTab={aba} />;
}

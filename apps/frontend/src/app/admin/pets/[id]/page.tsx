"use client";

import { useParams } from "next/navigation";
import { RequireRole } from "@/components/admin/RequireRole";
import { PetRecord } from "@/components/pets/PetRecord";
import { PET_VIEWER_ROLES } from "@/lib/permissions";

export default function PetDetalhePage() {
  const { id } = useParams<{ id: string }>();

  return (
    <RequireRole roles={PET_VIEWER_ROLES}>
      <PetRecord petId={id} audience="staff" />
    </RequireRole>
  );
}

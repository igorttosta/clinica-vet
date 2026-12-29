"use client";

import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { ChangePasswordCard } from "@/components/account/ChangePasswordCard";
import { ProfileCard } from "@/components/account/ProfileCard";
import { ErrorState } from "@/components/common/ErrorState";
import { PageHeader } from "@/components/common/PageHeader";
import { useMe } from "@/hooks/useMe";

// A conta de quem é da equipe. O cliente tem a dele em /minha-conta.
export default function MeusDadosDaEquipePage() {
  const { data: user, isPending, isError, refetch } = useMe();

  return (
    <Box sx={{ maxWidth: 800 }}>
      <PageHeader title="Meus dados" />

      {isPending && (
        <Box className="flex justify-center py-12">
          <CircularProgress />
        </Box>
      )}

      {isError && <ErrorState message="Erro ao carregar seus dados." onRetry={() => refetch()} />}

      {user && (
        <Box className="flex flex-col gap-4">
          <ProfileCard user={user} />
          <ChangePasswordCard />
        </Box>
      )}
    </Box>
  );
}

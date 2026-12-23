"use client";

import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import { ProfileCard } from "@/components/account/ProfileCard";
import { ChangePasswordCard } from "@/components/account/ChangePasswordCard";
import { InactivateAccountCard } from "@/components/account/InactivateAccountCard";
import { ErrorState } from "@/components/common/ErrorState";
import { useMe } from "@/hooks/useMe";

export default function MeusDadosPage() {
  const { data: user, isPending, isError, refetch } = useMe();

  return (
    <Box className="flex flex-col gap-4">
      <Typography variant="h5" component="h1">
        Meus dados
      </Typography>

      {isPending && (
        <Box className="flex justify-center py-12">
          <CircularProgress />
        </Box>
      )}

      {isError && (
        <ErrorState message="Erro ao carregar seus dados." onRetry={() => refetch()} />
      )}

      {user && (
        <>
          <ProfileCard user={user} />
          <ChangePasswordCard />
          <InactivateAccountCard />
        </>
      )}
    </Box>
  );
}

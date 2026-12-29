"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { useClinic } from "@/hooks/useClinic";

// Sistema ainda não instalado: qualquer endereço leva para a instalação.
export function SetupGate({ children }: { children: ReactNode }) {
  const { data } = useClinic();
  const pathname = usePathname();
  const router = useRouter();
  const needsSetup = data?.configured === false && pathname !== "/instalacao";

  useEffect(() => {
    if (needsSetup) router.replace("/instalacao");
  }, [needsSetup, router]);

  if (needsSetup) {
    return (
      <Box className="flex min-h-screen items-center justify-center">
        <CircularProgress />
      </Box>
    );
  }

  return <>{children}</>;
}

"use client";

import { useEffect, useState } from "react";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClinicHead } from "@/components/clinic/ClinicHead";
import { SetupGate } from "@/components/clinic/SetupGate";
import { CLINIC_KEY } from "@/hooks/useClinic";
import { ApiError } from "@/lib/api/base";
import { useAuthStore } from "@/store/authStore";
import { theme } from "@/theme";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Erro 4xx (não encontrado, sem permissão) não muda ao repetir: mostra logo.
            // Só falhas de rede ou 5xx merecem nova tentativa.
            retry: (failureCount, error) =>
              !(error instanceof ApiError && error.status >= 400 && error.status < 500) &&
              failureCount < 2,
          },
        },
      })
  );

  // O mesmo recurso muda conforme quem pede (a equipe vê o prontuário inteiro, o tutor só
  // o que já pode ver). Ao trocar de usuário, ou sair, o cache vai embora: senão a pessoa
  // seguinte, no mesmo navegador, veria por um instante o que a anterior carregou.
  useEffect(
    () =>
      useAuthStore.subscribe((state, previous) => {
        if (state.user?.id === previous.user?.id) return;
        // A identidade da clínica é pública e igual para todos: não precisa recarregar.
        queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== CLINIC_KEY[0] });
        queryClient.getMutationCache().clear();
      }),
    [queryClient]
  );

  return (
    <AppRouterCacheProvider options={{ key: "mui" }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <QueryClientProvider client={queryClient}>
          <ClinicHead />
          <SetupGate>{children}</SetupGate>
        </QueryClientProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}

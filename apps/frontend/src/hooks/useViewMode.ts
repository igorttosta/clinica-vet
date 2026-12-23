"use client";

import { useTheme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useViewModeStore, type ViewMode } from "@/store/useViewModeStore";

// Modo de visualização de uma página. Enquanto o usuário não escolher,
// celular abre em grade (cards) e desktop em lista (tabela).
export function useViewMode(pageKey: string) {
  const theme = useTheme();
  // noSsr: estas telas ficam atrás do guard de login e nunca são renderizadas
  // no servidor, então já podemos ler a largura real no primeiro render.
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"), { noSsr: true });

  const saved = useViewModeStore((s) => s.modes[pageKey]);
  const setMode = useViewModeStore((s) => s.setMode);

  const mode: ViewMode = saved ?? (isDesktop ? "list" : "grid");
  const changeMode = (next: ViewMode) => setMode(pageKey, next);

  return [mode, changeMode] as const;
}

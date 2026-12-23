import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ViewMode = "list" | "grid";

interface ViewModeState {
  // Preferência por página (chave = nome da página). Sem entrada = usa o padrão responsivo.
  modes: Record<string, ViewMode>;
  setMode: (key: string, mode: ViewMode) => void;
}

export const useViewModeStore = create<ViewModeState>()(
  persist(
    (set) => ({
      modes: {},
      setMode: (key, mode) =>
        set((state) => ({ modes: { ...state.modes, [key]: mode } })),
    }),
    { name: "clinica-vet-view-mode" }
  )
);

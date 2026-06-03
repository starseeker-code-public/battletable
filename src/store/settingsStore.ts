import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { BoardSortKey } from "@/lib/boardListing";

export type ThemeMode = "dark" | "light" | "auto";

export interface SettingsStore {
  rosterHost: string;
  rosterToken: string;
  useMockRoster: boolean;
  /** When on, the canvas state is auto-saved a few seconds after each change. */
  autoSaveEnabled: boolean;
  /** Last-used sort order on the Saved-boards page. Persists across sessions. */
  boardsSortKey: BoardSortKey;
  /** True once the user has dismissed the first-launch onboarding overlay. */
  onboardingDismissed: boolean;
  /**
   * UI chrome theme. `"auto"` resolves to light during the day and dark in
   * the evening (boundaries live in src/lib/uiTheme.ts); the explicit
   * `"dark"` / `"light"` options pin the mode and disable the auto check.
   * Light mode swaps the chrome surfaces only — the Konva-rendered canvas
   * keeps its colours so the GW table palette is consistent across modes.
   */
  theme: ThemeMode;
  setRosterHost: (host: string) => void;
  setRosterToken: (token: string) => void;
  setUseMockRoster: (v: boolean) => void;
  setAutoSaveEnabled: (v: boolean) => void;
  setBoardsSortKey: (key: BoardSortKey) => void;
  setOnboardingDismissed: (v: boolean) => void;
  setTheme: (t: ThemeMode) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      rosterHost: "",
      rosterToken: "",
      useMockRoster: true,
      autoSaveEnabled: false,
      boardsSortKey: "recent",
      onboardingDismissed: false,
      theme: "auto",
      setRosterHost: (rosterHost) => set({ rosterHost }),
      setRosterToken: (rosterToken) => set({ rosterToken }),
      setUseMockRoster: (useMockRoster) => set({ useMockRoster }),
      setAutoSaveEnabled: (autoSaveEnabled) => set({ autoSaveEnabled }),
      setBoardsSortKey: (boardsSortKey) => set({ boardsSortKey }),
      setOnboardingDismissed: (onboardingDismissed) => set({ onboardingDismissed }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "battletable.settings",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

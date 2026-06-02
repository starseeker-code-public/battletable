import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { BoardSortKey } from "@/lib/boardListing";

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
  setRosterHost: (host: string) => void;
  setRosterToken: (token: string) => void;
  setUseMockRoster: (v: boolean) => void;
  setAutoSaveEnabled: (v: boolean) => void;
  setBoardsSortKey: (key: BoardSortKey) => void;
  setOnboardingDismissed: (v: boolean) => void;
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
      setRosterHost: (rosterHost) => set({ rosterHost }),
      setRosterToken: (rosterToken) => set({ rosterToken }),
      setUseMockRoster: (useMockRoster) => set({ useMockRoster }),
      setAutoSaveEnabled: (autoSaveEnabled) => set({ autoSaveEnabled }),
      setBoardsSortKey: (boardsSortKey) => set({ boardsSortKey }),
      setOnboardingDismissed: (onboardingDismissed) => set({ onboardingDismissed }),
    }),
    {
      name: "battletable.settings",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface SettingsStore {
  rosterHost: string;
  rosterToken: string;
  useMockRoster: boolean;
  /** When on, the canvas state is auto-saved a few seconds after each change. */
  autoSaveEnabled: boolean;
  setRosterHost: (host: string) => void;
  setRosterToken: (token: string) => void;
  setUseMockRoster: (v: boolean) => void;
  setAutoSaveEnabled: (v: boolean) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      rosterHost: "",
      rosterToken: "",
      useMockRoster: true,
      autoSaveEnabled: false,
      setRosterHost: (rosterHost) => set({ rosterHost }),
      setRosterToken: (rosterToken) => set({ rosterToken }),
      setUseMockRoster: (useMockRoster) => set({ useMockRoster }),
      setAutoSaveEnabled: (autoSaveEnabled) => set({ autoSaveEnabled }),
    }),
    {
      name: "battletable.settings",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

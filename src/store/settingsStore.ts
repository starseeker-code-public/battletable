import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export interface SettingsStore {
  rosterHost: string;
  rosterToken: string;
  useMockRoster: boolean;
  setRosterHost: (host: string) => void;
  setRosterToken: (token: string) => void;
  setUseMockRoster: (v: boolean) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      rosterHost: "",
      rosterToken: "",
      useMockRoster: true,
      setRosterHost: (rosterHost) => set({ rosterHost }),
      setRosterToken: (rosterToken) => set({ rosterToken }),
      setUseMockRoster: (useMockRoster) => set({ useMockRoster }),
    }),
    {
      name: "battletable.settings",
      storage: createJSONStorage(() => localStorage),
      version: 1,
    },
  ),
);

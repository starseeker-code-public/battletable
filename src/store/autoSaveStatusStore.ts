import { create } from "zustand";

export type AutoSaveStatus = "idle" | "saving" | "saved" | "error";

export interface AutoSaveStatusStore {
  status: AutoSaveStatus;
  /** epoch ms of the most recent successful save, or null. */
  lastSavedAt: number | null;
  /** Human-readable name of the board most recently auto-saved into. */
  lastSavedName: string | null;
  errorMessage: string | null;

  markSaving: () => void;
  markSaved: (name: string) => void;
  markError: (message: string) => void;
  reset: () => void;
}

export const useAutoSaveStatusStore = create<AutoSaveStatusStore>((set) => ({
  status: "idle",
  lastSavedAt: null,
  lastSavedName: null,
  errorMessage: null,
  markSaving: () => set({ status: "saving", errorMessage: null }),
  markSaved: (name) =>
    set({ status: "saved", lastSavedAt: Date.now(), lastSavedName: name, errorMessage: null }),
  markError: (message) => set({ status: "error", errorMessage: message }),
  reset: () =>
    set({ status: "idle", lastSavedAt: null, lastSavedName: null, errorMessage: null }),
}));

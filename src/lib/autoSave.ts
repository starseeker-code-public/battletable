import { useCanvasStore } from "@/store/canvasStore";
import { useSavedBoardsStore } from "@/store/savedBoardsStore";
import { useSyncStore } from "@/store/syncStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useAutoSaveStatusStore } from "@/store/autoSaveStatusStore";

export const AUTOSAVE_DRAFT_NAME = "Auto-save draft";
export const AUTOSAVE_DEBOUNCE_MS = 4_000;

interface SchedulerHandle {
  unsubscribeCanvas: () => void;
  unsubscribeSettings: () => void;
  timer: number | null;
}

let active: SchedulerHandle | null = null;

const scheduleSave = (handle: SchedulerHandle): void => {
  if (handle.timer != null) window.clearTimeout(handle.timer);
  handle.timer = window.setTimeout(() => {
    handle.timer = null;
    void runSave();
  }, AUTOSAVE_DEBOUNCE_MS);
};

const runSave = async (): Promise<void> => {
  const settings = useSettingsStore.getState();
  if (!settings.autoSaveEnabled) return;

  const sync = useSyncStore.getState();
  // Don't auto-save while applying a remote multiplayer state — the change
  // didn't come from this user.
  if (sync.applyingRemote) return;

  const canvas = useCanvasStore.getState();
  const tokens = canvas.tokens;
  const terrain = canvas.terrain;
  // Skip empty boards so we don't fill IndexedDB with empty draft entries.
  if (tokens.length === 0 && terrain.length === 0) return;

  const savedStore = useSavedBoardsStore.getState();
  const status = useAutoSaveStatusStore.getState();
  const sourceId = canvas.currentBoardSourceId;

  status.markSaving();
  try {
    if (sourceId) {
      // Update in place.
      await savedStore.update(sourceId, {
        name: canvas.boardConfig.name,
        config: canvas.boardConfig,
        tokens,
        terrain,
      });
      status.markSaved(canvas.boardConfig.name);
      return;
    }

    // No source yet — reuse a single dedicated draft entry so we don't
    // accumulate dozens of "Auto-save draft" rows.
    const existingDraft = savedStore.boards.find((b) => b.name === AUTOSAVE_DRAFT_NAME);
    if (existingDraft) {
      await savedStore.update(existingDraft.id, {
        config: canvas.boardConfig,
        tokens,
        terrain,
      });
      canvas.setCurrentBoardSourceId(existingDraft.id);
      status.markSaved(AUTOSAVE_DRAFT_NAME);
      return;
    }
    const created = await savedStore.save(
      AUTOSAVE_DRAFT_NAME,
      canvas.boardConfig,
      tokens,
      terrain,
      "Auto-save",
      undefined,
      canvas.background,
    );
    canvas.setCurrentBoardSourceId(created.id);
    status.markSaved(AUTOSAVE_DRAFT_NAME);
  } catch (e) {
    status.markError(e instanceof Error ? e.message : String(e));
  }
};

const subscribeWhenEnabled = (handle: SchedulerHandle): void => {
  handle.unsubscribeCanvas();
  handle.unsubscribeCanvas = useCanvasStore.subscribe((s, prev) => {
    if (s.historyIndex === prev.historyIndex) return;
    scheduleSave(handle);
  });
};

const stopCanvasSubscription = (handle: SchedulerHandle): void => {
  handle.unsubscribeCanvas();
  handle.unsubscribeCanvas = () => {};
  if (handle.timer != null) {
    window.clearTimeout(handle.timer);
    handle.timer = null;
  }
};

/**
 * Wires the auto-save subscription. Idempotent — safe to call once at boot.
 * Subscribes to settings.autoSaveEnabled and turns the canvas subscription
 * on/off as the user toggles it. Returns a teardown for tests.
 */
export const initAutoSave = (): (() => void) => {
  if (active) return () => stopAutoSave();
  const handle: SchedulerHandle = {
    unsubscribeCanvas: () => {},
    unsubscribeSettings: () => {},
    timer: null,
  };
  active = handle;

  if (useSettingsStore.getState().autoSaveEnabled) {
    subscribeWhenEnabled(handle);
  }

  handle.unsubscribeSettings = useSettingsStore.subscribe((s, prev) => {
    if (s.autoSaveEnabled === prev.autoSaveEnabled) return;
    if (s.autoSaveEnabled) subscribeWhenEnabled(handle);
    else stopCanvasSubscription(handle);
  });

  return stopAutoSave;
};

export const stopAutoSave = (): void => {
  if (!active) return;
  stopCanvasSubscription(active);
  active.unsubscribeSettings();
  active = null;
};

/** Test-only: forces an immediate save attempt, bypassing the debounce. */
export const __runAutoSaveNow = runSave;

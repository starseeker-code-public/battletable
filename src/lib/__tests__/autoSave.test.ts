import { afterEach, beforeEach, describe, expect, it } from "vitest";
import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import {
  __isAutoSaveInFlight,
  __runAutoSaveNow,
  __runAutoSaveSafelyNow,
  AUTOSAVE_DRAFT_NAME,
} from "../autoSave";
import { useCanvasStore } from "@/store/canvasStore";
import { useSettingsStore } from "@/store/settingsStore";
import { useSyncStore } from "@/store/syncStore";
import { useAutoSaveStatusStore } from "@/store/autoSaveStatusStore";
import {
  BattleTableDb,
  __setDbForTests,
} from "@/lib/boardDb";
import { initSavedBoardsStore, useSavedBoardsStore } from "@/store/savedBoardsStore";

const reset = async () => {
  globalThis.indexedDB = new IDBFactory();
  __setDbForTests(new BattleTableDb(`battletable-autosave-${Math.random()}`));
  localStorage.clear();
  useCanvasStore.getState().resetBoard();
  useSettingsStore.setState({ autoSaveEnabled: false });
  useSyncStore.setState({ applyingRemote: false });
  useAutoSaveStatusStore.getState().reset();
  useSavedBoardsStore.setState({
    boards: [],
    ready: false,
    error: null,
    migratedCount: 0,
  });
  await initSavedBoardsStore();
};

describe("auto-save scheduler (immediate trigger)", () => {
  beforeEach(async () => {
    await reset();
  });

  afterEach(() => {
    __setDbForTests(null);
  });

  it("does nothing while disabled", async () => {
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    await __runAutoSaveNow();
    expect(useSavedBoardsStore.getState().boards).toHaveLength(0);
  });

  it("skips empty boards even when enabled", async () => {
    useSettingsStore.getState().setAutoSaveEnabled(true);
    await __runAutoSaveNow();
    expect(useSavedBoardsStore.getState().boards).toHaveLength(0);
  });

  it("creates one draft entry when no source board is loaded", async () => {
    useSettingsStore.getState().setAutoSaveEnabled(true);
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    await __runAutoSaveNow();
    const state = useSavedBoardsStore.getState();
    expect(state.boards).toHaveLength(1);
    expect(state.boards[0].name).toBe(AUTOSAVE_DRAFT_NAME);
    expect(state.boards[0].tokens).toHaveLength(1);
    // The canvas store now points at the draft, so further saves go to it.
    expect(useCanvasStore.getState().currentBoardSourceId).toBe(state.boards[0].id);
  });

  it("updates the same draft on subsequent runs (no duplicate entries)", async () => {
    useSettingsStore.getState().setAutoSaveEnabled(true);
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    await __runAutoSaveNow();
    useCanvasStore.getState().placeToken({ x: 15, y: 5 });
    await __runAutoSaveNow();
    const state = useSavedBoardsStore.getState();
    expect(state.boards).toHaveLength(1);
    expect(state.boards[0].tokens).toHaveLength(2);
  });

  it("updates the explicit source board when one is loaded", async () => {
    // Mimic the production flow: the toolbar name field is what the user
    // types, and save() is called with that same string.
    useCanvasStore.getState().setBoardName("Explicit");
    const saved = await useSavedBoardsStore
      .getState()
      .save("Explicit", useCanvasStore.getState().boardConfig, [], []);
    useCanvasStore.getState().setCurrentBoardSourceId(saved.id);

    useSettingsStore.getState().setAutoSaveEnabled(true);
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    await __runAutoSaveNow();

    const state = useSavedBoardsStore.getState();
    // Still just the one explicit board, now with a token.
    expect(state.boards).toHaveLength(1);
    expect(state.boards[0].name).toBe("Explicit");
    expect(state.boards[0].tokens).toHaveLength(1);
  });

  it("updates the autoSaveStatusStore on success", async () => {
    useSettingsStore.getState().setAutoSaveEnabled(true);
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    await __runAutoSaveNow();
    const status = useAutoSaveStatusStore.getState();
    expect(status.status).toBe("saved");
    expect(status.lastSavedAt).not.toBeNull();
    expect(status.lastSavedName).toBe(AUTOSAVE_DRAFT_NAME);
  });

  it("does not touch the status store while disabled", async () => {
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    await __runAutoSaveNow();
    expect(useAutoSaveStatusStore.getState().status).toBe("idle");
  });

  it("skips when applyingRemote is true (avoids echoing multiplayer state)", async () => {
    useSettingsStore.getState().setAutoSaveEnabled(true);
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    useSyncStore.setState({ applyingRemote: true });
    await __runAutoSaveNow();
    expect(useSavedBoardsStore.getState().boards).toHaveLength(0);
  });

  it("backfills isAutoDraft when finding a legacy name-only draft", async () => {
    // Simulate a draft saved before the isAutoDraft flag existed: stored with
    // the legacy name, no flag set.
    const legacy = await useSavedBoardsStore
      .getState()
      .save(AUTOSAVE_DRAFT_NAME, useCanvasStore.getState().boardConfig, [], []);
    expect(legacy.isAutoDraft).toBeUndefined();

    useSettingsStore.getState().setAutoSaveEnabled(true);
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    await __runAutoSaveNow();

    const state = useSavedBoardsStore.getState();
    // Still one record, but now tagged so the name fallback won't match again.
    expect(state.boards).toHaveLength(1);
    expect(state.boards[0].id).toBe(legacy.id);
    expect(state.boards[0].isAutoDraft).toBe(true);
  });

  it("safe runner serializes concurrent invocations (no duplicate drafts)", async () => {
    useSettingsStore.getState().setAutoSaveEnabled(true);
    useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    // Fire two safe runners back to back. The second must NOT start a parallel
    // save; it either waits for the first OR sets the rerun flag (which spawns
    // a third run after the first finishes).
    const a = __runAutoSaveSafelyNow();
    expect(__isAutoSaveInFlight()).toBe(true);
    const b = __runAutoSaveSafelyNow();
    await Promise.all([a, b]);
    // The spawned rerun is fire-and-forget via `void`; wait for it.
    let safety = 0;
    while (__isAutoSaveInFlight() && safety++ < 100) {
      await new Promise((r) => setTimeout(r, 10));
    }
    expect(__isAutoSaveInFlight()).toBe(false);
    // The critical assertion: never two "Auto-save draft" rows.
    expect(useSavedBoardsStore.getState().boards).toHaveLength(1);
  });
});

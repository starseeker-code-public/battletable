import { beforeEach, describe, expect, it } from "vitest";
import { useCanvasStore } from "../canvasStore";
import { rectToPolygon } from "@/lib/geometry";
import type { BoardConfig, Terrain } from "@/types/board";

const resetStore = () => useCanvasStore.getState().resetBoard("60x44", "Test");

const wall = (cx: number, cy: number): Omit<Terrain, "id" | "boardId"> => ({
  kind: "wall",
  polygon: rectToPolygon(4, 4),
  position: { x: cx, y: cy },
  rotation: 0,
  heightTier: 2,
  blocksLos: true,
  providesCover: true,
});

describe("canvasStore", () => {
  beforeEach(() => {
    resetStore();
  });

  it("places a token and updates history", () => {
    const before = useCanvasStore.getState();
    expect(before.tokens).toHaveLength(0);
    const t = useCanvasStore.getState().placeToken({ x: 10, y: 10 });
    const after = useCanvasStore.getState();
    expect(after.tokens).toHaveLength(1);
    expect(after.tokens[0].id).toBe(t.id);
    expect(after.historyIndex).toBeGreaterThan(0);
  });

  it("clamps token placement to the board", () => {
    const t = useCanvasStore.getState().placeToken({ x: -50, y: 200 });
    expect(t.position.x).toBeGreaterThanOrEqual(0);
    expect(t.position.y).toBeLessThanOrEqual(44);
  });

  it("moves a token then undoes / redoes", () => {
    const t = useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    useCanvasStore.getState().moveToken(t.id, { x: 20, y: 20 });
    useCanvasStore.getState().pushHistory();
    let state = useCanvasStore.getState();
    const moved = state.tokens.find((x) => x.id === t.id)!;
    expect(moved.position.x).toBeCloseTo(20);

    useCanvasStore.getState().undo();
    state = useCanvasStore.getState();
    const reverted = state.tokens.find((x) => x.id === t.id)!;
    expect(reverted.position.x).toBeCloseTo(5);

    useCanvasStore.getState().redo();
    state = useCanvasStore.getState();
    const reapplied = state.tokens.find((x) => x.id === t.id)!;
    expect(reapplied.position.x).toBeCloseTo(20);
  });

  it("deletes selected tokens", () => {
    const t = useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    useCanvasStore.getState().deleteTokens([t.id]);
    expect(useCanvasStore.getState().tokens).toHaveLength(0);
  });

  it("adds and removes terrain", () => {
    useCanvasStore.getState().addTerrain({
      kind: "ruin",
      polygon: rectToPolygon(4, 4),
      position: { x: 20, y: 20 },
      rotation: 0,
      heightTier: 2,
      blocksLos: true,
      providesCover: true,
    });
    expect(useCanvasStore.getState().terrain).toHaveLength(1);
    const id = useCanvasStore.getState().terrain[0].id;
    useCanvasStore.getState().deleteTerrain([id]);
    expect(useCanvasStore.getState().terrain).toHaveLength(0);
  });

  it("new boards default to the 10th-edition ruleset", () => {
    expect(useCanvasStore.getState().boardConfig.rulesEdition).toBe("10ed");
  });

  it("setRulesEdition updates the active board's edition", () => {
    useCanvasStore.getState().setRulesEdition("11ed");
    expect(useCanvasStore.getState().boardConfig.rulesEdition).toBe("11ed");
  });

  describe("currentBoardSourceId", () => {
    const legacyConfig = {
      id: "cfg",
      name: "x",
      size: "60x44",
      widthIn: 60,
      heightIn: 44,
      pxPerInch: 14,
      gridInches: 6,
      rulesEdition: "10ed",
      createdAt: 0,
      updatedAt: 0,
    } as unknown as BoardConfig;

    it("starts null and is set by loadBoard with a sourceId", () => {
      expect(useCanvasStore.getState().currentBoardSourceId).toBeNull();
      useCanvasStore.getState().loadBoard(legacyConfig, [], [], null, "saved-board-1");
      expect(useCanvasStore.getState().currentBoardSourceId).toBe("saved-board-1");
    });

    it("loadBoard without a sourceId clears the field", () => {
      useCanvasStore.setState({ currentBoardSourceId: "previous" });
      useCanvasStore.getState().loadBoard(legacyConfig, [], []);
      expect(useCanvasStore.getState().currentBoardSourceId).toBeNull();
    });

    it("resetBoard clears the source id", () => {
      useCanvasStore.setState({ currentBoardSourceId: "previous" });
      useCanvasStore.getState().resetBoard();
      expect(useCanvasStore.getState().currentBoardSourceId).toBeNull();
    });

    it("setCurrentBoardSourceId updates it directly", () => {
      useCanvasStore.getState().setCurrentBoardSourceId("freshly-saved");
      expect(useCanvasStore.getState().currentBoardSourceId).toBe("freshly-saved");
      useCanvasStore.getState().setCurrentBoardSourceId(null);
      expect(useCanvasStore.getState().currentBoardSourceId).toBeNull();
    });
  });

  it("loadBoard migrates legacy boards (no rulesEdition field) to 10ed", () => {
    // Simulate a board saved before rulesEdition existed by omitting the field.
    const legacyConfig = {
      id: "legacy",
      name: "Legacy",
      size: "60x44",
      widthIn: 60,
      heightIn: 44,
      pxPerInch: 14,
      gridInches: 6,
      createdAt: 0,
      updatedAt: 0,
    } as unknown as BoardConfig;
    useCanvasStore.getState().loadBoard(legacyConfig, [], []);
    expect(useCanvasStore.getState().boardConfig.rulesEdition).toBe("10ed");
  });

  it("changes board size updates dimensions", () => {
    useCanvasStore.getState().setBoardSize("22x30");
    const cfg = useCanvasStore.getState().boardConfig;
    expect(cfg.widthIn).toBe(22);
    expect(cfg.heightIn).toBe(30);
  });

  describe("history grouping", () => {
    it("placing several tokens in quick succession collapses to one undo step", () => {
      const before = useCanvasStore.getState().historyIndex;
      useCanvasStore.getState().placeToken({ x: 10, y: 10 });
      useCanvasStore.getState().placeToken({ x: 15, y: 10 });
      useCanvasStore.getState().placeToken({ x: 20, y: 10 });
      const state = useCanvasStore.getState();
      expect(state.tokens).toHaveLength(3);
      // Only one new history entry, not three.
      expect(state.historyIndex).toBe(before + 1);
      // Single undo wipes the whole burst.
      useCanvasStore.getState().undo();
      expect(useCanvasStore.getState().tokens).toHaveLength(0);
    });

    it("a different operation type breaks the group", () => {
      const before = useCanvasStore.getState().historyIndex;
      useCanvasStore.getState().placeToken({ x: 10, y: 10 });
      // Adding terrain is a different group key.
      useCanvasStore.getState().addTerrain(wall(30, 30));
      useCanvasStore.getState().placeToken({ x: 15, y: 10 });
      // 3 distinct entries (token-burst, terrain, token-burst) since the terrain breaks
      // the run.
      expect(useCanvasStore.getState().historyIndex).toBe(before + 3);
    });

    it("an explicit pushHistory call resets the group key", () => {
      const before = useCanvasStore.getState().historyIndex;
      useCanvasStore.getState().placeToken({ x: 10, y: 10 });
      // Discrete commit (e.g. a token drag end).
      useCanvasStore.getState().pushHistory();
      // Next placement should NOT collapse with the prior token-burst.
      useCanvasStore.getState().placeToken({ x: 15, y: 10 });
      expect(useCanvasStore.getState().historyIndex).toBe(before + 3);
    });

    it("expiry of the time window prevents collapse", () => {
      const before = useCanvasStore.getState().historyIndex;
      useCanvasStore.getState().placeToken({ x: 10, y: 10 });
      // Simulate the window having passed by rewinding the timestamp.
      useCanvasStore.setState({ lastHistoryTimestamp: Date.now() - 5_000 });
      useCanvasStore.getState().placeToken({ x: 15, y: 10 });
      expect(useCanvasStore.getState().historyIndex).toBe(before + 2);
    });

    it("grouped pushes don't silently drop subscriber notifications (regression for the subscription-gate bug)", async () => {
      // Subscribers (autoSave, multiplayer sync) gate on EITHER historyIndex
      // OR lastHistoryTimestamp changing. The bug we're guarding against:
      // a burst of 5 placements collapses to one history entry, historyIndex
      // stays constant — and the OLD gate (`historyIndex !== prev.historyIndex`
      // only) silently dropped placements 2..5.
      let fires = 0;
      let prevIdx = useCanvasStore.getState().historyIndex;
      let prevTs = useCanvasStore.getState().lastHistoryTimestamp;
      const unsubscribe = useCanvasStore.subscribe((s) => {
        if (s.historyIndex === prevIdx && s.lastHistoryTimestamp === prevTs) {
          return;
        }
        fires++;
        prevIdx = s.historyIndex;
        prevTs = s.lastHistoryTimestamp;
      });
      try {
        useCanvasStore.getState().placeToken({ x: 5, y: 5 });
        // Make sure Date.now() advances between calls; jsdom is fast enough
        // to fire two `placeToken`s inside one millisecond.
        await new Promise((r) => setTimeout(r, 5));
        useCanvasStore.getState().placeToken({ x: 6, y: 6 });
        await new Promise((r) => setTimeout(r, 5));
        useCanvasStore.getState().placeToken({ x: 7, y: 7 });
      } finally {
        unsubscribe();
      }
      // Three placements → at least three subscriber fires under the new gate.
      // Under the old bug-gate this would be 1 (only the first non-collapsed
      // push advanced historyIndex).
      expect(fires).toBeGreaterThanOrEqual(3);
    });

    it("appendTokens (Roster bulk) is its own undo step regardless of window", () => {
      const before = useCanvasStore.getState().historyIndex;
      // Two non-adjacent appendTokens calls collapse if within the window.
      useCanvasStore
        .getState()
        .appendTokens([
          {
            id: "x",
            boardId: "b",
            position: { x: 5, y: 5 },
            rotation: 0,
            baseSize: "32mm-round",
            faction: "votann",
            unitName: "x",
            side: "blue",
          },
        ]);
      expect(useCanvasStore.getState().historyIndex).toBe(before + 1);
    });

    it("history grouping does not exceed the HISTORY_LIMIT cap", () => {
      // Each placeToken within the window collapses to one entry, so we won't
      // see 60 history entries — but verify the cap still holds when we
      // deliberately break the group between bursts.
      for (let i = 0; i < 60; i++) {
        useCanvasStore.getState().placeToken({ x: 10 + (i % 40), y: 10 + (i % 30) });
        // Manual pushHistory to break the group each time.
        useCanvasStore.getState().pushHistory();
      }
      const state = useCanvasStore.getState();
      expect(state.history.length).toBeLessThanOrEqual(50);
    });
  });

  it("caps the history at 50 entries (oldest is dropped)", () => {
    // Each placeToken pushes one history entry. Start from index 0 (one snapshot)
    // and push 60 more — total 61 written, history should be trimmed to 50.
    for (let i = 0; i < 60; i++) {
      useCanvasStore.getState().placeToken({ x: 10 + (i % 40), y: 10 + (i % 30) });
    }
    const state = useCanvasStore.getState();
    expect(state.history.length).toBeLessThanOrEqual(50);
    expect(state.historyIndex).toBe(state.history.length - 1);
    // Tokens placed should all be on the board (60 placeToken calls).
    expect(state.tokens.length).toBe(60);
  });

  it("clears LOS selection when the referenced token is deleted", () => {
    const a = useCanvasStore.getState().placeToken({ x: 10, y: 10 });
    const b = useCanvasStore.getState().placeToken({ x: 30, y: 10 });
    useCanvasStore.setState({ losFrom: a.id, losTo: b.id });
    useCanvasStore.getState().deleteTokens([a.id]);
    const state = useCanvasStore.getState();
    expect(state.losFrom).toBeNull();
    expect(state.losTo).toBe(b.id);
  });

  it("updateToken does not push history (transient edit)", () => {
    const t = useCanvasStore.getState().placeToken({ x: 5, y: 5 });
    const before = useCanvasStore.getState().historyIndex;
    useCanvasStore.getState().updateToken(t.id, { label: "a" });
    useCanvasStore.getState().updateToken(t.id, { label: "ab" });
    useCanvasStore.getState().updateToken(t.id, { label: "abc" });
    expect(useCanvasStore.getState().historyIndex).toBe(before);
    useCanvasStore.getState().pushHistory();
    expect(useCanvasStore.getState().historyIndex).toBe(before + 1);
  });

  it("updateTerrain does not push history (transient edit)", () => {
    useCanvasStore.getState().addTerrain(wall(20, 20));
    const id = useCanvasStore.getState().terrain[0].id;
    const before = useCanvasStore.getState().historyIndex;
    for (let r = -180; r <= 180; r += 5) {
      useCanvasStore.getState().updateTerrain(id, { rotation: r });
    }
    expect(useCanvasStore.getState().historyIndex).toBe(before);
  });

  it("applyDeployment adds 7 overlay pieces and keeps existing non-overlay terrain", () => {
    useCanvasStore.getState().addTerrain(wall(20, 20)); // 1 non-overlay
    useCanvasStore.getState().applyDeployment("crucible-of-battle");
    const state = useCanvasStore.getState();
    const overlays = state.terrain.filter(
      (t) =>
        t.kind === "deployment-zone" ||
        t.kind === "objective-marker" ||
        t.kind === "no-mans-land",
    );
    expect(overlays.length).toBe(7); // 2 zones + 5 objectives
    const nonOverlay = state.terrain.filter((t) => t.kind === "wall");
    expect(nonOverlay.length).toBe(1);
    expect(state.activeDeploymentId).toBe("crucible-of-battle");
  });

  it("applyDeployment twice does not duplicate overlays", () => {
    useCanvasStore.getState().applyDeployment("crucible-of-battle");
    const after1 = useCanvasStore.getState().terrain.length;
    useCanvasStore.getState().applyDeployment("hammer-and-anvil");
    const after2 = useCanvasStore.getState().terrain.length;
    expect(after2).toBe(after1);
    expect(useCanvasStore.getState().activeDeploymentId).toBe("hammer-and-anvil");
  });

  it("applyDeployment switches the board size to match the deployment map", () => {
    useCanvasStore.getState().setBoardSize("22x30");
    useCanvasStore.getState().applyDeployment("crucible-of-battle");
    const cfg = useCanvasStore.getState().boardConfig;
    expect(cfg.size).toBe("60x44");
    expect(cfg.widthIn).toBe(60);
    expect(cfg.heightIn).toBe(44);
  });

  it("clearDeployment removes only the overlay terrain", () => {
    useCanvasStore.getState().addTerrain(wall(20, 20));
    useCanvasStore.getState().applyDeployment("crucible-of-battle");
    useCanvasStore.getState().clearDeployment();
    const state = useCanvasStore.getState();
    expect(state.activeDeploymentId).toBeNull();
    expect(state.terrain.every((t) => t.kind === "wall")).toBe(true);
    expect(state.terrain.length).toBe(1);
  });

  describe("background image", () => {
    const stubBackground = () => ({
      dataUrl: "data:image/png;base64,iVBOR",
      pixelWidth: 1200,
      pixelHeight: 800,
      position: { x: 0, y: 0 },
      inchesPerImagePixel: 0.05,
      opacity: 0.5,
    });

    it("setBackground stores the image and pushes history", () => {
      const before = useCanvasStore.getState().historyIndex;
      useCanvasStore.getState().setBackground(stubBackground());
      const state = useCanvasStore.getState();
      expect(state.background).not.toBeNull();
      expect(state.background?.opacity).toBeCloseTo(0.5);
      expect(state.historyIndex).toBe(before + 1);
    });

    it("updateBackground edits transient fields without pushing history", () => {
      useCanvasStore.getState().setBackground(stubBackground());
      const before = useCanvasStore.getState().historyIndex;
      useCanvasStore.getState().updateBackground({ opacity: 0.2 });
      useCanvasStore.getState().updateBackground({ opacity: 0.3 });
      const state = useCanvasStore.getState();
      expect(state.background?.opacity).toBeCloseTo(0.3);
      expect(state.historyIndex).toBe(before);
    });

    it("finishCalibration rescales the image and pushes history", () => {
      useCanvasStore.getState().setBackground(stubBackground());
      useCanvasStore.getState().startCalibration();
      useCanvasStore.getState().addCalibrationPoint({ x: 0, y: 0 });
      useCanvasStore.getState().addCalibrationPoint({ x: 10, y: 0 });
      const before = useCanvasStore.getState().historyIndex;
      const ok = useCanvasStore.getState().finishCalibration(20);
      expect(ok).toBe(true);
      const state = useCanvasStore.getState();
      // 10" apparent should become 20" real → ratio doubles from 0.05 → 0.10.
      expect(state.background?.inchesPerImagePixel).toBeCloseTo(0.1);
      expect(state.calibrationPoints).toBeNull();
      expect(state.historyIndex).toBe(before + 1);
    });

    it("finishCalibration is a no-op if fewer than two points were picked", () => {
      useCanvasStore.getState().setBackground(stubBackground());
      useCanvasStore.getState().startCalibration();
      useCanvasStore.getState().addCalibrationPoint({ x: 0, y: 0 });
      const ok = useCanvasStore.getState().finishCalibration(20);
      expect(ok).toBe(false);
    });

    it("addCalibrationPoint silently drops the third point", () => {
      useCanvasStore.getState().setBackground(stubBackground());
      useCanvasStore.getState().startCalibration();
      useCanvasStore.getState().addCalibrationPoint({ x: 0, y: 0 });
      useCanvasStore.getState().addCalibrationPoint({ x: 10, y: 0 });
      useCanvasStore.getState().addCalibrationPoint({ x: 20, y: 0 });
      expect(useCanvasStore.getState().calibrationPoints).toHaveLength(2);
    });

    it("cancelCalibration clears the in-progress points", () => {
      useCanvasStore.getState().setBackground(stubBackground());
      useCanvasStore.getState().startCalibration();
      useCanvasStore.getState().addCalibrationPoint({ x: 1, y: 1 });
      useCanvasStore.getState().cancelCalibration();
      expect(useCanvasStore.getState().calibrationPoints).toBeNull();
    });

    it("resetBoard wipes the background image", () => {
      useCanvasStore.getState().setBackground(stubBackground());
      useCanvasStore.getState().resetBoard();
      expect(useCanvasStore.getState().background).toBeNull();
    });
  });

  it("replaceTerrain swaps the terrain set and pushes one history entry", () => {
    useCanvasStore.getState().addTerrain(wall(10, 10));
    const before = useCanvasStore.getState().historyIndex;
    useCanvasStore
      .getState()
      .replaceTerrain([{ ...wall(40, 30), id: "ignored", boardId: "ignored" } as Terrain]);
    const after = useCanvasStore.getState();
    expect(after.terrain.length).toBe(1);
    expect(after.terrain[0].position).toEqual({ x: 40, y: 30 });
    expect(after.historyIndex).toBe(before + 1);
  });
});

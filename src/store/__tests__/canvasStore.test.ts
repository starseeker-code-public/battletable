import { beforeEach, describe, expect, it } from "vitest";
import { useCanvasStore } from "../canvasStore";
import { rectToPolygon } from "@/lib/geometry";

const resetStore = () => useCanvasStore.getState().resetBoard("60x44", "Test");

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

  it("changes board size updates dimensions", () => {
    useCanvasStore.getState().setBoardSize("22x30");
    const cfg = useCanvasStore.getState().boardConfig;
    expect(cfg.widthIn).toBe(22);
    expect(cfg.heightIn).toBe(30);
  });
});

import { describe, expect, it } from "vitest";
import type { Terrain, Token } from "@/types/board";
import { computeLos, SAMPLE_COUNT, sampleTokenPerimeter } from "../los";
import { rectToPolygon } from "../geometry";

const tokenAt = (id: string, x: number, y: number): Token => ({
  id,
  boardId: "board-1",
  position: { x, y },
  rotation: 0,
  baseSize: "32mm-round",
  faction: "votann",
  unitName: "Hearthkyn Warriors",
  side: id === "a" ? "blue" : "red",
});

const blockingWall = (cx: number, cy: number, w: number, h: number): Terrain => ({
  id: `wall-${cx}-${cy}`,
  boardId: "board-1",
  kind: "wall",
  polygon: rectToPolygon(w, h),
  position: { x: cx, y: cy },
  rotation: 0,
  heightTier: 4,
  blocksLos: true,
  providesCover: false,
});

describe("sampleTokenPerimeter", () => {
  it("produces SAMPLE_COUNT points around the base", () => {
    const t = tokenAt("a", 10, 10);
    const pts = sampleTokenPerimeter(t);
    expect(pts).toHaveLength(SAMPLE_COUNT);
    for (const p of pts) {
      const d = Math.hypot(p.x - t.position.x, p.y - t.position.y);
      expect(d).toBeGreaterThan(0);
    }
  });
});

describe("computeLos", () => {
  it("reports fully-visible when no terrain blocks the path", () => {
    const a = tokenAt("a", 5, 10);
    const b = tokenAt("b", 25, 10);
    const result = computeLos(a, b, []);
    expect(result.status).toBe("fully-visible");
    expect(result.blockedCount).toBe(0);
    expect(result.visibleCount).toBe(SAMPLE_COUNT * SAMPLE_COUNT);
  });

  it("reports hidden when a tall wall completely blocks the line", () => {
    const a = tokenAt("a", 5, 10);
    const b = tokenAt("b", 25, 10);
    const wall = blockingWall(15, 10, 4, 20);
    const result = computeLos(a, b, [wall]);
    expect(result.status).toBe("hidden");
    expect(result.blockedCount).toBe(SAMPLE_COUNT * SAMPLE_COUNT);
  });

  it("reports partially-visible when only some rays are blocked", () => {
    const a = tokenAt("a", 5, 10);
    const b = tokenAt("b", 25, 10);
    // Wall covers only the middle vertical band, so rays through the top/bottom
    // of each base should still get through.
    const wall = blockingWall(15, 10, 1.5, 0.5);
    const result = computeLos(a, b, [wall]);
    expect(result.status).toBe("partially-visible");
    expect(result.blockedCount).toBeGreaterThan(0);
    expect(result.visibleCount).toBeGreaterThan(0);
  });

  it("ignores terrain with blocksLos=false", () => {
    const a = tokenAt("a", 5, 10);
    const b = tokenAt("b", 25, 10);
    const passable: Terrain = { ...blockingWall(15, 10, 4, 20), blocksLos: false };
    const result = computeLos(a, b, [passable]);
    expect(result.status).toBe("fully-visible");
  });

  it("recomputes correctly when the terrain array reference changes", () => {
    const a = tokenAt("a", 5, 10);
    const b = tokenAt("b", 25, 10);
    const wall = blockingWall(15, 10, 4, 20);

    // First call with terrain present: hidden.
    const blocked = computeLos(a, b, [wall]);
    expect(blocked.status).toBe("hidden");

    // New array (terrain removed) — the cache MUST NOT serve the stale entry
    // since the new reference produces a fresh empty index.
    const clear = computeLos(a, b, []);
    expect(clear.status).toBe("fully-visible");
  });

  it("returns identical results across calls with the same terrain reference", () => {
    const a = tokenAt("a", 5, 10);
    const b = tokenAt("b", 25, 10);
    const terrain = [blockingWall(15, 10, 4, 20)];
    const first = computeLos(a, b, terrain);
    const second = computeLos(a, b, terrain);
    expect(second.status).toBe(first.status);
    expect(second.blockedCount).toBe(first.blockedCount);
  });
});

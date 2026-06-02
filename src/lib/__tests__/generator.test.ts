import { describe, expect, it } from "vitest";
import {
  generateBattlefield,
  DEFAULT_GENERATOR_PARAMS,
  polygonFitsBoard,
} from "../generator";
import { transformPolygon, polygonBounds } from "../geometry";
import { TERRAIN_PRESETS } from "@/data/terrainPresets";

describe("generateBattlefield", () => {
  it("respects edge clearance", () => {
    const outcome = generateBattlefield("board-1", {
      ...DEFAULT_GENERATOR_PARAMS,
      widthIn: 60,
      heightIn: 44,
      seed: 12345,
    });
    expect(outcome.placedCount).toBeGreaterThan(0);
    for (const t of outcome.terrain) {
      const world = transformPolygon(t.polygon, t.position, t.rotation);
      const fits = polygonFitsBoard(
        world,
        60,
        44,
        DEFAULT_GENERATOR_PARAMS.edgeClearanceIn - 0.5,
      );
      expect(fits).toBe(true);
    }
  });

  it("produces no overlapping AABBs", () => {
    const outcome = generateBattlefield("board-1", {
      ...DEFAULT_GENERATOR_PARAMS,
      widthIn: 60,
      heightIn: 44,
      seed: 99,
    });
    const boxes = outcome.terrain.map((t) => {
      const world = transformPolygon(t.polygon, t.position, t.rotation);
      return polygonBounds(world);
    });
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const overlap = !(
          a.maxX < b.minX ||
          a.minX > b.maxX ||
          a.maxY < b.minY ||
          a.minY > b.maxY
        );
        if (overlap) {
          // Allow a small touching tolerance (0.25") same as the generator's gap.
          const touchOnly =
            Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) <= 0.3 ||
            Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY) <= 0.3;
          expect(touchOnly).toBe(true);
        }
      }
    }
  });

  it("is deterministic for a given seed", () => {
    const a = generateBattlefield("b", {
      ...DEFAULT_GENERATOR_PARAMS,
      widthIn: 60,
      heightIn: 44,
      seed: 42,
    });
    const b = generateBattlefield("b", {
      ...DEFAULT_GENERATOR_PARAMS,
      widthIn: 60,
      heightIn: 44,
      seed: 42,
    });
    expect(a.terrain.map((t) => t.position)).toEqual(b.terrain.map((t) => t.position));
  });

  it("hits at least 70% of the target density", () => {
    const outcome = generateBattlefield("b", {
      ...DEFAULT_GENERATOR_PARAMS,
      widthIn: 60,
      heightIn: 44,
      seed: 7,
    });
    expect(outcome.achievedAreaIn2).toBeGreaterThan(outcome.targetAreaIn2 * 0.7);
  });

  it("bails on tiny boards instead of looping forever", () => {
    // 22x30 board with a 12" edge clearance leaves a 1"x6" usable strip — most
    // presets won't fit; the loop must not hang.
    const t0 = Date.now();
    const outcome = generateBattlefield("b", {
      ...DEFAULT_GENERATOR_PARAMS,
      widthIn: 22,
      heightIn: 30,
      edgeClearanceIn: 12,
      seed: 1,
    });
    const elapsed = Date.now() - t0;
    expect(elapsed).toBeLessThan(2000);
    // Outcome is permitted to be empty — the point is it returns.
    expect(outcome.terrain.length).toBeGreaterThanOrEqual(0);
  });
});

describe("terrain presets", () => {
  it("provides enough presets per category", () => {
    const counts = TERRAIN_PRESETS.reduce<Record<string, number>>((acc, p) => {
      acc[p.category] = (acc[p.category] ?? 0) + 1;
      return acc;
    }, {});
    expect(Object.keys(counts).length).toBeGreaterThanOrEqual(5);
    expect(TERRAIN_PRESETS.length).toBeGreaterThanOrEqual(25);
  });

  it("all preset polygons have area > 0", () => {
    for (const p of TERRAIN_PRESETS) {
      expect(p.area).toBeGreaterThan(0);
    }
  });
});

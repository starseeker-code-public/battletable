import { describe, expect, it } from "vitest";
import type { Terrain, Token } from "@/types/board";
import { rectToPolygon } from "../geometry";
import {
  marqueeFromCorners,
  terrainInMarquee,
  tokensInMarquee,
} from "../marquee";

const tokenAt = (id: string, x: number, y: number): Token => ({
  id,
  boardId: "b",
  position: { x, y },
  rotation: 0,
  baseSize: "32mm-round",
  faction: "votann",
  unitName: id,
  side: "blue",
});

const ruin = (id: string, cx: number, cy: number, w: number, h: number): Terrain => ({
  id,
  boardId: "b",
  kind: "ruin",
  polygon: rectToPolygon(w, h),
  position: { x: cx, y: cy },
  rotation: 0,
  heightTier: 2,
  blocksLos: true,
  providesCover: true,
});

describe("marqueeFromCorners", () => {
  it("normalises corner order", () => {
    expect(marqueeFromCorners({ x: 10, y: 10 }, { x: 0, y: 0 })).toEqual({
      x1: 0,
      y1: 0,
      x2: 10,
      y2: 10,
    });
    expect(marqueeFromCorners({ x: 5, y: 20 }, { x: 15, y: 5 })).toEqual({
      x1: 5,
      y1: 5,
      x2: 15,
      y2: 20,
    });
  });
});

describe("tokensInMarquee", () => {
  const tokens = [
    tokenAt("a", 5, 5),
    tokenAt("b", 20, 20),
    tokenAt("c", 50, 50),
  ];

  it("returns tokens whose base AABB overlaps the marquee", () => {
    const hits = tokensInMarquee(tokens, { x1: 0, y1: 0, x2: 25, y2: 25 });
    expect(hits.sort()).toEqual(["a", "b"]);
  });

  it("excludes tokens fully outside the marquee", () => {
    const hits = tokensInMarquee(tokens, { x1: 100, y1: 100, x2: 200, y2: 200 });
    expect(hits).toEqual([]);
  });

  it("counts a token whose base only partially overlaps", () => {
    // Token base radius is ~0.63" for 32mm; one in marquee at (5,5)
    const hits = tokensInMarquee(tokens, { x1: 4.5, y1: 4.5, x2: 10, y2: 10 });
    expect(hits).toContain("a");
  });
});

describe("terrainInMarquee", () => {
  const terrain = [
    ruin("r1", 10, 10, 4, 4),
    ruin("r2", 30, 30, 4, 4),
    ruin("r3", 50, 50, 4, 4),
  ];

  it("returns terrain pieces whose AABB overlaps the marquee", () => {
    const hits = terrainInMarquee(terrain, { x1: 0, y1: 0, x2: 35, y2: 35 });
    expect(hits.sort()).toEqual(["r1", "r2"]);
  });
});

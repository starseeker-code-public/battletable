import { describe, expect, it } from "vitest";
import type { Terrain, Token } from "@/types/board";
import { rectToPolygon } from "../geometry";
import {
  baseToBaseDistance,
  computeTargeting,
  summariseTargeting,
} from "../targeting";

const tokenAt = (
  id: string,
  x: number,
  y: number,
  side: "blue" | "red",
  opts: Partial<Token> = {},
): Token => ({
  id,
  boardId: "b",
  position: { x, y },
  rotation: 0,
  baseSize: "32mm-round",
  faction: "votann",
  unitName: id,
  side,
  ...opts,
});

const wall = (cx: number, cy: number, w: number, h: number): Terrain => ({
  id: `wall-${cx}-${cy}`,
  boardId: "b",
  kind: "wall",
  polygon: rectToPolygon(w, h),
  position: { x: cx, y: cy },
  rotation: 0,
  heightTier: 4,
  blocksLos: true,
  providesCover: false,
});

describe("baseToBaseDistance", () => {
  it("subtracts the combined base radii from the centre distance", () => {
    const a = tokenAt("a", 0, 0, "blue");
    const b = tokenAt("b", 10, 0, "red");
    const d = baseToBaseDistance(a, b);
    // 10 - 2 * (1.26 / 2) ≈ 8.74
    expect(d).toBeCloseTo(10 - 1.26);
  });

  it("never returns negative for overlapping bases", () => {
    const a = tokenAt("a", 0, 0, "blue");
    const b = tokenAt("b", 0.1, 0, "red");
    expect(baseToBaseDistance(a, b)).toBe(0);
  });
});

describe("computeTargeting", () => {
  it("marks same-side tokens as ally", () => {
    const shooter = tokenAt("a", 10, 10, "blue", { weaponRange: 24 });
    const friend = tokenAt("b", 20, 10, "blue");
    const enemy = tokenAt("c", 30, 10, "red");
    const r = computeTargeting(shooter, [shooter, friend, enemy], []);
    expect(r.find((x) => x.target.id === "b")?.status).toBe("ally");
    expect(r.find((x) => x.target.id === "c")?.status).toBe("clear");
  });

  it("flags out-of-range when distance exceeds weaponRange", () => {
    const shooter = tokenAt("a", 0, 0, "blue", { weaponRange: 12 });
    const enemy = tokenAt("c", 50, 0, "red");
    const r = computeTargeting(shooter, [shooter, enemy], []);
    expect(r[0].status).toBe("out-of-range");
  });

  it("flags out-of-los when a wall fully blocks the path", () => {
    const shooter = tokenAt("a", 5, 10, "blue", { weaponRange: 30 });
    const enemy = tokenAt("c", 25, 10, "red");
    const wallPiece = wall(15, 10, 4, 20);
    const r = computeTargeting(shooter, [shooter, enemy], [wallPiece]);
    expect(r[0].status).toBe("out-of-los");
  });

  it("defaults to 24\" range when shooter has no weaponRange", () => {
    const shooter = tokenAt("a", 0, 0, "blue");
    const enemy1 = tokenAt("c", 20, 0, "red");
    const enemy2 = tokenAt("d", 30, 0, "red");
    const r = computeTargeting(shooter, [shooter, enemy1, enemy2], []);
    expect(r.find((x) => x.target.id === "c")?.status).toBe("clear");
    expect(r.find((x) => x.target.id === "d")?.status).toBe("out-of-range");
  });
});

describe("summariseTargeting", () => {
  it("counts each status bucket", () => {
    const shooter = tokenAt("a", 0, 0, "blue", { weaponRange: 30 });
    const e1 = tokenAt("c", 10, 0, "red"); // clear
    const e2 = tokenAt("d", 50, 0, "red"); // out of range
    const r = computeTargeting(shooter, [shooter, e1, e2], []);
    const s = summariseTargeting(r);
    expect(s.total).toBe(2);
    expect(s.clear).toBe(1);
    expect(s.outOfRange).toBe(1);
  });
});

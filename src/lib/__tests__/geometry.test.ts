import { describe, it, expect } from "vitest";
import {
  circleToPolygon,
  clampMovement,
  pathLength,
  rectToPolygon,
  transformPolygon,
  truncatePath,
  vAdd,
  vDistance,
  vLength,
  vRotate,
  vSub,
} from "../geometry";

describe("geometry", () => {
  it("vAdd / vSub / vLength", () => {
    expect(vAdd({ x: 1, y: 2 }, { x: 3, y: 4 })).toEqual({ x: 4, y: 6 });
    expect(vSub({ x: 3, y: 4 }, { x: 1, y: 2 })).toEqual({ x: 2, y: 2 });
    expect(vLength({ x: 3, y: 4 })).toBe(5);
  });

  it("vDistance returns Euclidean distance in inches", () => {
    expect(vDistance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
    expect(vDistance({ x: 1, y: 1 }, { x: 4, y: 5 })).toBe(5);
  });

  it("vRotate rotates 90° correctly", () => {
    const r = vRotate({ x: 1, y: 0 }, 90);
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeCloseTo(1);
  });

  it("circleToPolygon produces N segments at the given radius", () => {
    const poly = circleToPolygon(2, 16);
    expect(poly).toHaveLength(16);
    for (const p of poly) {
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(2, 5);
    }
  });

  it("rectToPolygon centres on origin", () => {
    const poly = rectToPolygon(4, 2);
    expect(poly).toEqual([
      { x: -2, y: -1 },
      { x: 2, y: -1 },
      { x: 2, y: 1 },
      { x: -2, y: 1 },
    ]);
  });

  it("pathLength sums segment distances", () => {
    expect(pathLength([{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 4 }])).toBe(7);
  });

  it("truncatePath caps total length", () => {
    const truncated = truncatePath(
      [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
      ],
      4,
    );
    expect(truncated).toHaveLength(2);
    expect(truncated[1]).toEqual({ x: 4, y: 0 });
  });

  describe("clampMovement", () => {
    it("returns the candidate unchanged when within the M characteristic", () => {
      const start = { x: 10, y: 10 };
      const candidate = { x: 12, y: 12 };
      expect(clampMovement(start, candidate, 5)).toEqual(candidate);
    });

    it("scales the candidate back to the limit when it exceeds M", () => {
      const start = { x: 0, y: 0 };
      const candidate = { x: 10, y: 0 };
      const clamped = clampMovement(start, candidate, 4);
      expect(clamped.x).toBeCloseTo(4);
      expect(clamped.y).toBeCloseTo(0);
    });

    it("preserves direction when clamping a diagonal movement", () => {
      const start = { x: 0, y: 0 };
      const candidate = { x: 6, y: 8 }; // distance 10
      const clamped = clampMovement(start, candidate, 5);
      const d = Math.hypot(clamped.x, clamped.y);
      expect(d).toBeCloseTo(5);
      expect(clamped.x / clamped.y).toBeCloseTo(6 / 8);
    });

    it("returns the candidate unchanged when no movement limit is given", () => {
      const candidate = { x: 99, y: 99 };
      expect(clampMovement({ x: 0, y: 0 }, candidate, undefined)).toEqual(candidate);
      expect(clampMovement({ x: 0, y: 0 }, candidate, null)).toEqual(candidate);
      expect(clampMovement({ x: 0, y: 0 }, candidate, 0)).toEqual(candidate);
    });
  });

  it("transformPolygon translates and rotates", () => {
    const tri = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ];
    const t = transformPolygon(tri, { x: 5, y: 5 }, 0);
    expect(t).toEqual([
      { x: 5, y: 5 },
      { x: 6, y: 5 },
      { x: 5, y: 6 },
    ]);
  });
});

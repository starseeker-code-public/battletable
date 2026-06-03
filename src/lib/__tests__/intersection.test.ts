import { describe, expect, it } from "vitest";
import {
  pointInPolygon,
  segmentIntersectsPolygon,
  segmentsIntersect,
} from "../intersection";

const square = [
  { x: 0, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 4 },
  { x: 0, y: 4 },
];

describe("segmentsIntersect", () => {
  it("detects crossing segments", () => {
    expect(
      segmentsIntersect({ x: 0, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }, { x: 4, y: 0 }),
    ).toBe(true);
  });
  it("returns false for non-touching parallel segments", () => {
    expect(
      segmentsIntersect({ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 1 }, { x: 4, y: 1 }),
    ).toBe(false);
  });
});

describe("pointInPolygon", () => {
  it("returns true for an interior point", () => {
    expect(pointInPolygon({ x: 2, y: 2 }, square)).toBe(true);
  });
  it("returns false for an exterior point", () => {
    expect(pointInPolygon({ x: 5, y: 5 }, square)).toBe(false);
  });
  it("does not throw when the polygon has horizontal edges", () => {
    // The pj.y === pi.y short-circuit must keep the divisor safe; this
    // characterises the documented "edge-on-vertex is undefined" behaviour
    // but asserts it does not blow up. The square's bottom edge runs from
    // y=0 to y=0; sampling at y=0 must produce a defined boolean.
    expect(() => pointInPolygon({ x: 2, y: 0 }, square)).not.toThrow();
    expect(typeof pointInPolygon({ x: 2, y: 0 }, square)).toBe("boolean");
  });
  it("pins the current answer for the bottom and top edge midpoints", () => {
    // Edge-on-vertex behaviour is documented as undefined. The strict
    // `>` comparison in the ray-cast happens to return true for the bottom
    // edge and false for the top edge (asymmetric — that's the nature of
    // the ambiguity). Pin both so a future refactor that flips either is
    // caught and reviewed deliberately.
    expect(pointInPolygon({ x: 2, y: 0 }, square)).toBe(true);
    expect(pointInPolygon({ x: 2, y: 4 }, square)).toBe(false);
  });
});

describe("segmentIntersectsPolygon", () => {
  it("returns true for a segment that crosses the polygon", () => {
    expect(
      segmentIntersectsPolygon({ x: -1, y: 2 }, { x: 5, y: 2 }, square),
    ).toBe(true);
  });
  it("returns false for a segment that passes outside", () => {
    expect(
      segmentIntersectsPolygon({ x: -1, y: 6 }, { x: 5, y: 6 }, square),
    ).toBe(false);
  });
  it("returns true when both endpoints are inside the polygon", () => {
    expect(
      segmentIntersectsPolygon({ x: 1, y: 1 }, { x: 3, y: 3 }, square),
    ).toBe(true);
  });
});

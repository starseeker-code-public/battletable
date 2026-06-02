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

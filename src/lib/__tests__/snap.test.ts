import { describe, it, expect } from "vitest";
import { clampToBoard, snapPoint, snapValue } from "../snap";

describe("snap", () => {
  it("snapValue rounds to the nearest multiple", () => {
    expect(snapValue(1.4, 1)).toBe(1);
    expect(snapValue(1.6, 1)).toBe(2);
    expect(snapValue(2.5, 0.5)).toBe(2.5);
    expect(snapValue(2.7, 0.5)).toBe(2.5);
  });

  it("snapValue passes through if step <= 0", () => {
    expect(snapValue(3.14, 0)).toBe(3.14);
  });

  it("snapPoint snaps both axes", () => {
    expect(snapPoint({ x: 1.7, y: 4.2 }, 0.5)).toEqual({ x: 1.5, y: 4 });
  });

  it("clampToBoard keeps positions inside the playable area", () => {
    expect(clampToBoard({ x: -5, y: 100 }, 60, 44)).toEqual({ x: 0, y: 44 });
    expect(clampToBoard({ x: 30, y: 22 }, 60, 44, 2, 1)).toEqual({ x: 30, y: 22 });
    expect(clampToBoard({ x: 59.5, y: 43.9 }, 60, 44, 1, 1)).toEqual({ x: 59, y: 43 });
  });
});

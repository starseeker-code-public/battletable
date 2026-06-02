import { describe, expect, it } from "vitest";
import {
  backgroundExtentIn,
  createBackground,
  defaultInchesPerPixel,
  recalibrateFromTwoPoints,
  repositionAroundAnchor,
} from "../background";

describe("defaultInchesPerPixel", () => {
  it("fits the image to the board width", () => {
    expect(defaultInchesPerPixel(1000, 60)).toBeCloseTo(0.06);
    expect(defaultInchesPerPixel(2000, 60)).toBeCloseTo(0.03);
  });

  it("falls back to 1 for invalid pixel widths", () => {
    expect(defaultInchesPerPixel(0, 60)).toBe(1);
    expect(defaultInchesPerPixel(-10, 60)).toBe(1);
  });
});

describe("createBackground", () => {
  it("produces a background sized to the board", () => {
    const bg = createBackground("data:abc", 1200, 800, 60);
    const extent = backgroundExtentIn(bg);
    expect(extent.widthIn).toBeCloseTo(60);
    expect(extent.heightIn).toBeCloseTo(40);
    expect(bg.opacity).toBeCloseTo(0.5);
    expect(bg.position).toEqual({ x: 0, y: 0 });
  });
});

describe("recalibrateFromTwoPoints", () => {
  it("doubles the ratio when the real distance is twice the apparent", () => {
    const { newRatio, scaleFactor } = recalibrateFromTwoPoints(
      { x: 10, y: 10 },
      { x: 20, y: 10 },
      20,
      0.06,
    );
    expect(scaleFactor).toBeCloseTo(2);
    expect(newRatio).toBeCloseTo(0.12);
  });

  it("halves the ratio when the real distance is half the apparent", () => {
    const { scaleFactor } = recalibrateFromTwoPoints(
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      5,
      0.1,
    );
    expect(scaleFactor).toBeCloseTo(0.5);
  });

  it("rejects coincident points", () => {
    expect(() =>
      recalibrateFromTwoPoints({ x: 5, y: 5 }, { x: 5, y: 5 }, 10, 0.06),
    ).toThrow();
  });

  it("rejects a non-positive real distance", () => {
    expect(() =>
      recalibrateFromTwoPoints({ x: 0, y: 0 }, { x: 10, y: 0 }, 0, 0.06),
    ).toThrow();
    expect(() =>
      recalibrateFromTwoPoints({ x: 0, y: 0 }, { x: 10, y: 0 }, -1, 0.06),
    ).toThrow();
  });
});

describe("repositionAroundAnchor", () => {
  it("leaves the anchor point in place after a uniform rescale", () => {
    const imageTopLeft = { x: 10, y: 5 };
    const anchor = { x: 20, y: 15 };
    const scaleFactor = 2;
    const newTopLeft = repositionAroundAnchor(imageTopLeft, anchor, scaleFactor);
    // After applying the scale around `anchor`, the anchor's screen
    // position is unchanged: scale * (anchor - topLeft_old) === anchor - topLeft_new
    const oldOffset = { x: anchor.x - imageTopLeft.x, y: anchor.y - imageTopLeft.y };
    const newOffset = { x: anchor.x - newTopLeft.x, y: anchor.y - newTopLeft.y };
    expect(newOffset.x).toBeCloseTo(oldOffset.x * scaleFactor);
    expect(newOffset.y).toBeCloseTo(oldOffset.y * scaleFactor);
  });

  it("is the identity when the scale factor is 1", () => {
    expect(
      repositionAroundAnchor({ x: 4, y: 4 }, { x: 10, y: 10 }, 1),
    ).toEqual({ x: 4, y: 4 });
  });
});

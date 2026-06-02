import { describe, expect, it } from "vitest";
import {
  midpoint,
  panDeltaIn,
  pinchDistance,
  updatePinch,
  type PinchState,
} from "../gestures";

describe("gesture helpers", () => {
  it("midpoint averages the two points", () => {
    expect(midpoint({ x: 0, y: 0 }, { x: 10, y: 4 })).toEqual({ x: 5, y: 2 });
  });

  it("pinchDistance is Euclidean", () => {
    expect(pinchDistance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });
});

describe("updatePinch — pure pinch (no midpoint shift)", () => {
  const boardOrigin = { x: 50, y: 50 };
  const pxPerInchBase = 14;

  it("doubling the finger spread doubles the zoom", () => {
    const state: PinchState = {
      initialDistance: 100,
      initialMidpoint: { x: 200, y: 200 },
      initialZoom: 1,
      initialPanIn: { x: 0, y: 0 },
    };
    // New fingers, same midpoint, double the distance.
    const a = { x: 150, y: 200 };
    const b = { x: 250, y: 200 };
    const update = updatePinch(state, a, b, boardOrigin, pxPerInchBase);
    expect(update.zoom).toBeCloseTo(1); // distance is still 100
    // Spread further:
    const a2 = { x: 100, y: 200 };
    const b2 = { x: 300, y: 200 };
    const update2 = updatePinch(state, a2, b2, boardOrigin, pxPerInchBase);
    expect(update2.zoom).toBeCloseTo(2);
  });

  it("keeps the pinch midpoint anchored after a rescale", () => {
    const state: PinchState = {
      initialDistance: 100,
      initialMidpoint: { x: 200, y: 200 },
      initialZoom: 1,
      initialPanIn: { x: 0, y: 0 },
    };
    // Spread without moving the midpoint.
    const a = { x: 100, y: 200 };
    const b = { x: 300, y: 200 };
    const update = updatePinch(state, a, b, boardOrigin, pxPerInchBase);

    // The board-inch coord that was under the midpoint pre-pinch should still
    // be under the midpoint post-pinch.
    const initialAnchorIn = {
      x: (state.initialMidpoint.x - boardOrigin.x) / (pxPerInchBase * state.initialZoom) -
        state.initialPanIn.x,
      y: (state.initialMidpoint.y - boardOrigin.y) / (pxPerInchBase * state.initialZoom) -
        state.initialPanIn.y,
    };
    const newMid = midpoint(a, b);
    const newAnchorIn = {
      x: (newMid.x - boardOrigin.x) / (pxPerInchBase * update.zoom) - update.panIn.x,
      y: (newMid.y - boardOrigin.y) / (pxPerInchBase * update.zoom) - update.panIn.y,
    };
    expect(newAnchorIn.x).toBeCloseTo(initialAnchorIn.x);
    expect(newAnchorIn.y).toBeCloseTo(initialAnchorIn.y);
  });

  it("respects the zoom clamp", () => {
    const state: PinchState = {
      initialDistance: 100,
      initialMidpoint: { x: 200, y: 200 },
      initialZoom: 1,
      initialPanIn: { x: 0, y: 0 },
    };
    const a = { x: -100, y: 200 };
    const b = { x: 500, y: 200 };
    const update = updatePinch(state, a, b, boardOrigin, pxPerInchBase, (z) =>
      Math.min(4, Math.max(0.25, z)),
    );
    expect(update.zoom).toBeLessThanOrEqual(4);
  });

  it("avoids divide-by-zero on an initial pinch distance of 0", () => {
    const state: PinchState = {
      initialDistance: 0,
      initialMidpoint: { x: 200, y: 200 },
      initialZoom: 1,
      initialPanIn: { x: 0, y: 0 },
    };
    const update = updatePinch(state, { x: 100, y: 100 }, { x: 200, y: 200 }, boardOrigin, 14);
    expect(Number.isFinite(update.zoom)).toBe(true);
    expect(Number.isFinite(update.panIn.x)).toBe(true);
  });
});

describe("panDeltaIn", () => {
  it("converts a midpoint delta in container px to inches", () => {
    const delta = panDeltaIn({ x: 100, y: 100 }, { x: 114, y: 114 }, 14, 1);
    expect(delta.x).toBeCloseTo(1);
    expect(delta.y).toBeCloseTo(1);
  });

  it("scales the delta down at higher zoom", () => {
    const delta = panDeltaIn({ x: 100, y: 100 }, { x: 128, y: 100 }, 14, 2);
    expect(delta.x).toBeCloseTo(1);
  });
});

import type { Vec2 } from "@/types/board";
import { vDistance } from "./geometry";

/**
 * Pure helpers for pinch-zoom and two-finger pan, separated from the canvas
 * component so the math can be unit-tested. Coordinates are in container-px
 * (relative to the canvas DOM element); the caller converts to board inches.
 */

export const midpoint = (a: Vec2, b: Vec2): Vec2 => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

/** Distance between two points; useful for pinch gestures. */
export const pinchDistance = (a: Vec2, b: Vec2): number => vDistance(a, b);

export interface PinchState {
  initialDistance: number;
  initialMidpoint: Vec2;
  initialZoom: number;
  initialPanIn: Vec2;
}

export interface PinchUpdate {
  /** New zoom multiplier, already clamped by the caller's policy. */
  zoom: number;
  /** New pan vector (board inches), keeping the pinch midpoint visually anchored. */
  panIn: Vec2;
}

/**
 * Given a starting pinch and a new finger pair, compute the resulting zoom
 * and pan. Anchors the pinch midpoint so the point under the user's fingers
 * stays put as they spread / pinch.
 *
 * @param state initial pinch capture from `beginPinch`
 * @param a current touch 0 position in container-px
 * @param b current touch 1 position in container-px
 * @param boardOriginInContainer where the board's (0,0) board-inch sits in
 *   container-px when zoom=1 and pan=(0,0). Same as BattleCanvas's offset.
 * @param pxPerInchAtZoomOne pxPerInch baseline (no zoom multiplier applied)
 * @param zoomClamp optional clamp on the resulting zoom value
 */
export const updatePinch = (
  state: PinchState,
  a: Vec2,
  b: Vec2,
  boardOriginInContainer: Vec2,
  pxPerInchAtZoomOne: number,
  zoomClamp: (z: number) => number = (z) => z,
): PinchUpdate => {
  const newDistance = pinchDistance(a, b);
  const safeInitial = state.initialDistance < 1 ? 1 : state.initialDistance;
  const ratio = newDistance / safeInitial;
  const newZoom = zoomClamp(state.initialZoom * ratio);

  // The midpoint in board-inches at the moment the pinch began.
  const oldEffectivePxPerIn = pxPerInchAtZoomOne * state.initialZoom;
  const anchorInches: Vec2 = {
    x:
      (state.initialMidpoint.x - boardOriginInContainer.x) / oldEffectivePxPerIn -
      state.initialPanIn.x,
    y:
      (state.initialMidpoint.y - boardOriginInContainer.y) / oldEffectivePxPerIn -
      state.initialPanIn.y,
  };

  // To keep `anchorInches` under the (possibly moved) midpoint after rescale,
  // solve for pan such that:
  //   midpoint = boardOrigin + (anchor + pan) * newEffectivePxPerIn
  const newMid = midpoint(a, b);
  const newEffectivePxPerIn = pxPerInchAtZoomOne * newZoom;
  const panIn: Vec2 = {
    x: (newMid.x - boardOriginInContainer.x) / newEffectivePxPerIn - anchorInches.x,
    y: (newMid.y - boardOriginInContainer.y) / newEffectivePxPerIn - anchorInches.y,
  };

  return { zoom: newZoom, panIn };
};

/**
 * For two-finger pan without a zoom change, the pan delta in inches is just
 * the midpoint delta in container-px divided by the current effective px/in.
 */
export const panDeltaIn = (
  oldMidpoint: Vec2,
  newMidpoint: Vec2,
  pxPerInchAtZoomOne: number,
  zoom: number,
): Vec2 => {
  const eff = pxPerInchAtZoomOne * zoom;
  return {
    x: (newMidpoint.x - oldMidpoint.x) / eff,
    y: (newMidpoint.y - oldMidpoint.y) / eff,
  };
};

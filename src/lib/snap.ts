import type { Vec2 } from "@/types/board";

/** Snap a coordinate to the nearest multiple of `step`. */
export const snapValue = (value: number, step: number): number => {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
};

export const snapPoint = (p: Vec2, step: number): Vec2 => ({
  x: snapValue(p.x, step),
  y: snapValue(p.y, step),
});

/**
 * Constrain a point to the board's playable area (in inches),
 * accounting for the half-extent of the placed object so its
 * footprint stays fully on the table.
 */
export const clampToBoard = (
  p: Vec2,
  boardWidthIn: number,
  boardHeightIn: number,
  halfWidth = 0,
  halfHeight = 0,
): Vec2 => ({
  x: Math.min(boardWidthIn - halfWidth, Math.max(halfWidth, p.x)),
  y: Math.min(boardHeightIn - halfHeight, Math.max(halfHeight, p.y)),
});

import type { BackgroundImage, Vec2 } from "@/types/board";
import { vDistance } from "./geometry";

/**
 * Compute a new `inchesPerImagePixel` so that the distance between two
 * board-inch points A and B on the canvas matches the user-supplied real
 * distance. Returns the rescale factor (newRatio / oldRatio) so the caller
 * can also reposition the image around an anchor.
 */
export const recalibrateFromTwoPoints = (
  pointA: Vec2,
  pointB: Vec2,
  realInches: number,
  currentRatio: number,
): { newRatio: number; scaleFactor: number } => {
  if (realInches <= 0) {
    throw new Error("Real distance must be positive");
  }
  const apparentInches = vDistance(pointA, pointB);
  if (apparentInches <= 0) {
    throw new Error("Calibration points must be distinct");
  }
  const scaleFactor = realInches / apparentInches;
  return {
    newRatio: currentRatio * scaleFactor,
    scaleFactor,
  };
};

/**
 * Default calibration when the user uploads an image: stretch the image to
 * fit the board's width. Returns the inches/pixel ratio.
 */
export const defaultInchesPerPixel = (
  pixelWidth: number,
  boardWidthIn: number,
): number => {
  if (pixelWidth <= 0) return 1;
  return boardWidthIn / pixelWidth;
};

/**
 * After a rescale by `scaleFactor`, the image's apparent extent in inches
 * changes by the same factor. To keep an anchor point (in board inches)
 * visually fixed, the image's top-left must shift accordingly.
 */
export const repositionAroundAnchor = (
  imageTopLeft: Vec2,
  anchorInches: Vec2,
  scaleFactor: number,
): Vec2 => {
  return {
    x: anchorInches.x - (anchorInches.x - imageTopLeft.x) * scaleFactor,
    y: anchorInches.y - (anchorInches.y - imageTopLeft.y) * scaleFactor,
  };
};

/** Convenience: produce a BackgroundImage that fits the board's width by default. */
export const createBackground = (
  dataUrl: string,
  pixelWidth: number,
  pixelHeight: number,
  boardWidthIn: number,
): BackgroundImage => ({
  dataUrl,
  pixelWidth,
  pixelHeight,
  position: { x: 0, y: 0 },
  inchesPerImagePixel: defaultInchesPerPixel(pixelWidth, boardWidthIn),
  opacity: 0.5,
});

/** Returns the image's apparent on-board extent in inches at the current calibration. */
export const backgroundExtentIn = (bg: BackgroundImage): { widthIn: number; heightIn: number } => ({
  widthIn: bg.pixelWidth * bg.inchesPerImagePixel,
  heightIn: bg.pixelHeight * bg.inchesPerImagePixel,
});

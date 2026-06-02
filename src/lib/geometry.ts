import type { Vec2 } from "@/types/board";

export const v = (x: number, y: number): Vec2 => ({ x, y });

export const vAdd = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
export const vSub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
export const vScale = (a: Vec2, s: number): Vec2 => ({ x: a.x * s, y: a.y * s });

export const vLength = (a: Vec2): number => Math.hypot(a.x, a.y);

export const vDistance = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);

export const vRotate = (a: Vec2, degrees: number): Vec2 => {
  const r = (degrees * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return { x: a.x * c - a.y * s, y: a.x * s + a.y * c };
};

export const inchesToPx = (inches: number, pxPerInch: number, zoom: number): number =>
  inches * pxPerInch * zoom;

export const pxToInches = (px: number, pxPerInch: number, zoom: number): number =>
  px / (pxPerInch * zoom);

export const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, n));

export const formatInches = (n: number, precision = 1): string => `${n.toFixed(precision)}"`;

/** Polygon (32-segment) approximating a circle of given radius at origin. */
export const circleToPolygon = (radius: number, segments = 32): Vec2[] => {
  const out: Vec2[] = [];
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    out.push({ x: Math.cos(t) * radius, y: Math.sin(t) * radius });
  }
  return out;
};

/** Axis-aligned rectangle centred at origin. */
export const rectToPolygon = (w: number, h: number): Vec2[] => [
  { x: -w / 2, y: -h / 2 },
  { x: w / 2, y: -h / 2 },
  { x: w / 2, y: h / 2 },
  { x: -w / 2, y: h / 2 },
];

/**
 * Clamp a movement vector so its length does not exceed `maxLength`.
 * If `maxLength` is undefined, null, or non-positive, the candidate is returned unchanged.
 * Used by the token drag handler to honour the M characteristic.
 */
export const clampMovement = (
  start: Vec2,
  candidate: Vec2,
  maxLength: number | undefined | null,
): Vec2 => {
  if (maxLength == null || maxLength <= 0) return candidate;
  const d = vDistance(start, candidate);
  if (d <= maxLength) return candidate;
  const t = maxLength / d;
  return {
    x: start.x + (candidate.x - start.x) * t,
    y: start.y + (candidate.y - start.y) * t,
  };
};

/** Total length of a multi-segment path in the same units as the points. */
export const pathLength = (points: Vec2[]): number => {
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    len += vDistance(points[i - 1], points[i]);
  }
  return len;
};

/**
 * Truncate a path so that its total length does not exceed `maxLength`.
 * The first point is always preserved.
 */
export const truncatePath = (points: Vec2[], maxLength: number): Vec2[] => {
  if (points.length === 0) return points;
  if (maxLength <= 0) return [points[0]];
  const out: Vec2[] = [points[0]];
  let remaining = maxLength;
  for (let i = 1; i < points.length; i++) {
    const seg = vSub(points[i], points[i - 1]);
    const segLen = vLength(seg);
    if (segLen <= remaining) {
      out.push(points[i]);
      remaining -= segLen;
    } else if (segLen > 0) {
      const t = remaining / segLen;
      out.push({ x: points[i - 1].x + seg.x * t, y: points[i - 1].y + seg.y * t });
      break;
    }
  }
  return out;
};

/** Returns the world-space polygon for a terrain piece (applies position + rotation). */
export const transformPolygon = (
  polygon: Vec2[],
  position: Vec2,
  rotationDeg: number,
): Vec2[] => {
  if (rotationDeg === 0) {
    return polygon.map((p) => ({ x: p.x + position.x, y: p.y + position.y }));
  }
  const r = (rotationDeg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return polygon.map((p) => ({
    x: position.x + p.x * c - p.y * s,
    y: position.y + p.x * s + p.y * c,
  }));
};

/** Axis-aligned bounding box of a polygon. */
export const polygonBounds = (
  polygon: Vec2[],
): { minX: number; minY: number; maxX: number; maxY: number } => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of polygon) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
};

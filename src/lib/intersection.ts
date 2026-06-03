import type { Vec2 } from "@/types/board";
import { transformPolygon } from "./geometry";
import type { Terrain } from "@/types/board";

/** Returns true if the closed segments AB and CD intersect (proper or touching). */
export const segmentsIntersect = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean => {
  const d1 = cross(b.x - a.x, b.y - a.y, c.x - a.x, c.y - a.y);
  const d2 = cross(b.x - a.x, b.y - a.y, d.x - a.x, d.y - a.y);
  const d3 = cross(d.x - c.x, d.y - c.y, a.x - c.x, a.y - c.y);
  const d4 = cross(d.x - c.x, d.y - c.y, b.x - c.x, b.y - c.y);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }
  if (d1 === 0 && onSegment(a, b, c)) return true;
  if (d2 === 0 && onSegment(a, b, d)) return true;
  if (d3 === 0 && onSegment(c, d, a)) return true;
  if (d4 === 0 && onSegment(c, d, b)) return true;
  return false;
};

const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;

const onSegment = (a: Vec2, b: Vec2, p: Vec2): boolean =>
  Math.min(a.x, b.x) <= p.x &&
  p.x <= Math.max(a.x, b.x) &&
  Math.min(a.y, b.y) <= p.y &&
  p.y <= Math.max(a.y, b.y);

/**
 * Returns true if point p is inside polygon (ray-casting, even-odd rule).
 *
 * Note: points that lie exactly on a polygon edge or vertex are not guaranteed
 * a consistent answer (the result depends on `>` vs `>=` at the comparison).
 * Acceptable for LOS sampling (sample points are continuous) but be wary if
 * using this for grid-snapped geometry where points coincide with edges.
 */
export const pointInPolygon = (p: Vec2, polygon: Vec2[]): boolean => {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const pi = polygon[i];
    const pj = polygon[j];
    // The outer `pi.y > p.y !== pj.y > p.y` short-circuit guarantees
    // pj.y !== pi.y, so the divisor cannot be zero here.
    const intersect =
      pi.y > p.y !== pj.y > p.y &&
      p.x < ((pj.x - pi.x) * (p.y - pi.y)) / (pj.y - pi.y) + pi.x;
    if (intersect) inside = !inside;
  }
  return inside;
};

/** Returns true if segment AB intersects (or is contained in) polygon. */
export const segmentIntersectsPolygon = (a: Vec2, b: Vec2, polygon: Vec2[]): boolean => {
  if (polygon.length < 2) return false;
  if (pointInPolygon(a, polygon) || pointInPolygon(b, polygon)) return true;
  for (let i = 0; i < polygon.length; i++) {
    const c = polygon[i];
    const d = polygon[(i + 1) % polygon.length];
    if (segmentsIntersect(a, b, c, d)) return true;
  }
  return false;
};

export interface WorldTerrain {
  id: string;
  polygon: Vec2[];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  blocksLos: boolean;
}

/** Bake a terrain piece's polygon into world space and compute its AABB. */
export const bakeTerrain = (t: Terrain): WorldTerrain => {
  const polygon = transformPolygon(t.polygon, t.position, t.rotation);
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of polygon) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { id: t.id, polygon, minX, minY, maxX, maxY, blocksLos: t.blocksLos };
};

/** Returns true if AABB of the segment overlaps the AABB of the terrain piece. */
export const segmentOverlapsAabb = (
  a: Vec2,
  b: Vec2,
  box: { minX: number; minY: number; maxX: number; maxY: number },
): boolean => {
  const sMinX = Math.min(a.x, b.x);
  const sMaxX = Math.max(a.x, b.x);
  const sMinY = Math.min(a.y, b.y);
  const sMaxY = Math.max(a.y, b.y);
  return !(sMaxX < box.minX || sMinX > box.maxX || sMaxY < box.minY || sMinY > box.maxY);
};

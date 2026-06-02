import type { Terrain, Token, Vec2 } from "@/types/board";
import { BASE_SIZE_IN } from "@/types/board";
import { transformPolygon, polygonBounds } from "./geometry";

export interface MarqueeRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Build a normalised rect (x1 ≤ x2, y1 ≤ y2) from two corner points. */
export const marqueeFromCorners = (a: Vec2, b: Vec2): MarqueeRect => ({
  x1: Math.min(a.x, b.x),
  y1: Math.min(a.y, b.y),
  x2: Math.max(a.x, b.x),
  y2: Math.max(a.y, b.y),
});

const aabbOverlap = (
  a: { minX: number; minY: number; maxX: number; maxY: number },
  b: MarqueeRect,
): boolean =>
  !(a.maxX < b.x1 || a.minX > b.x2 || a.maxY < b.y1 || a.minY > b.y2);

/** Returns token ids whose base AABB intersects the marquee. */
export const tokensInMarquee = (tokens: Token[], rect: MarqueeRect): string[] => {
  const hits: string[] = [];
  for (const t of tokens) {
    const base = BASE_SIZE_IN[t.baseSize];
    const aabb = {
      minX: t.position.x - base.w / 2,
      minY: t.position.y - base.h / 2,
      maxX: t.position.x + base.w / 2,
      maxY: t.position.y + base.h / 2,
    };
    if (aabbOverlap(aabb, rect)) hits.push(t.id);
  }
  return hits;
};

/** Returns terrain ids whose world-space AABB intersects the marquee. */
export const terrainInMarquee = (terrain: Terrain[], rect: MarqueeRect): string[] => {
  const hits: string[] = [];
  for (const t of terrain) {
    const world = transformPolygon(t.polygon, t.position, t.rotation);
    const aabb = polygonBounds(world);
    if (aabbOverlap(aabb, rect)) hits.push(t.id);
  }
  return hits;
};

/** Minimum pointer travel (in board inches) before a click becomes a marquee drag. */
export const MARQUEE_DRAG_THRESHOLD_IN = 0.5;

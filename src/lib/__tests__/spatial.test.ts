import { describe, expect, it } from "vitest";
import { buildTerrainIndex, queryAlongSegment } from "../spatial";
import type { WorldTerrain } from "../intersection";

const piece = (
  id: string,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): WorldTerrain => ({
  id,
  polygon: [
    { x: minX, y: minY },
    { x: maxX, y: minY },
    { x: maxX, y: maxY },
    { x: minX, y: maxY },
  ],
  minX,
  minY,
  maxX,
  maxY,
  blocksLos: true,
});

describe("spatial index", () => {
  const items: WorldTerrain[] = [
    piece("a", 0, 0, 4, 4),
    piece("b", 10, 10, 14, 14),
    piece("c", 30, 0, 34, 4),
  ];
  const bush = buildTerrainIndex(items);

  it("returns only pieces whose AABB overlaps the segment AABB", () => {
    const hits = queryAlongSegment(bush, { x: 1, y: 1 }, { x: 5, y: 5 });
    expect(hits.map((h) => h.id)).toEqual(["a"]);
  });

  it("returns multiple overlaps for a long segment", () => {
    const hits = queryAlongSegment(bush, { x: 0, y: 0 }, { x: 40, y: 40 });
    const ids = hits.map((h) => h.id).sort();
    expect(ids).toEqual(["a", "b", "c"].sort());
  });

  it("returns an empty list when nothing overlaps", () => {
    const hits = queryAlongSegment(bush, { x: 50, y: 50 }, { x: 60, y: 60 });
    expect(hits).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { isMissionOverlay, missionToTerrain } from "../missions";
import {
  DEPLOYMENT_MAPS,
  PRIMARY_MISSIONS,
} from "@/data/missions";
import { transformPolygon, polygonBounds } from "../geometry";
import { BOARD_SIZE_DIMENSIONS } from "@/types/board";

describe("missionToTerrain", () => {
  it("produces two deployment zones and five objectives per map", () => {
    for (const map of DEPLOYMENT_MAPS) {
      const out = missionToTerrain("b", map);
      const zones = out.filter((t) => t.kind === "deployment-zone");
      const objs = out.filter((t) => t.kind === "objective-marker");
      expect(zones).toHaveLength(2);
      expect(objs).toHaveLength(map.objectivePositions.length);
      expect(objs.length).toBe(5);
    }
  });

  it("deployment overlays are LOS-transparent and provide no cover", () => {
    for (const map of DEPLOYMENT_MAPS) {
      const out = missionToTerrain("b", map);
      for (const t of out) {
        expect(t.blocksLos).toBe(false);
        expect(t.providesCover).toBe(false);
      }
    }
  });

  it("every deployment polygon fits within its declared board size", () => {
    const tolerance = 0.5;
    for (const map of DEPLOYMENT_MAPS) {
      const dims = BOARD_SIZE_DIMENSIONS[map.boardSize];
      const out = missionToTerrain("b", map);
      for (const t of out) {
        const world = transformPolygon(t.polygon, t.position, t.rotation);
        const b = polygonBounds(world);
        expect(b.minX).toBeGreaterThanOrEqual(-tolerance);
        expect(b.minY).toBeGreaterThanOrEqual(-tolerance);
        expect(b.maxX).toBeLessThanOrEqual(dims.widthIn + tolerance);
        expect(b.maxY).toBeLessThanOrEqual(dims.heightIn + tolerance);
      }
    }
  });
});

describe("isMissionOverlay", () => {
  const make = (kind: import("@/types/board").TerrainKind): import("@/types/board").Terrain => ({
    id: "x",
    boardId: "b",
    kind,
    polygon: [],
    position: { x: 0, y: 0 },
    rotation: 0,
    heightTier: 1,
    blocksLos: false,
    providesCover: false,
  });

  it("matches the three overlay terrain kinds", () => {
    expect(isMissionOverlay(make("deployment-zone"))).toBe(true);
    expect(isMissionOverlay(make("no-mans-land"))).toBe(true);
    expect(isMissionOverlay(make("objective-marker"))).toBe(true);
    expect(isMissionOverlay(make("ruin"))).toBe(false);
  });
});

describe("PRIMARY_MISSIONS data", () => {
  it("has stable unique ids and non-empty descriptions", () => {
    const ids = new Set(PRIMARY_MISSIONS.map((p) => p.id));
    expect(ids.size).toBe(PRIMARY_MISSIONS.length);
    for (const p of PRIMARY_MISSIONS) {
      expect(p.description.length).toBeGreaterThan(20);
    }
  });
});

import { describe, expect, it } from "vitest";
import {
  TOURNAMENT_LAYOUTS,
  layoutToTerrain,
} from "@/data/tournamentLayouts";
import {
  TERRAIN_PRESET_INDEX,
  presetFootprint,
} from "@/data/terrainPresets";
import { BOARD_SIZE_DIMENSIONS } from "@/types/board";

describe("TOURNAMENT_LAYOUTS", () => {
  it("includes twelve named layouts", () => {
    expect(TOURNAMENT_LAYOUTS).toHaveLength(12);
    const numbers = TOURNAMENT_LAYOUTS.map((l) => l.number).sort((a, b) => a - b);
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it("references known terrain presets only", () => {
    for (const layout of TOURNAMENT_LAYOUTS) {
      for (const p of layout.placements) {
        expect(TERRAIN_PRESET_INDEX[p.presetId]).toBeDefined();
      }
    }
  });

  it("produces a non-empty terrain set when applied", () => {
    const layout = TOURNAMENT_LAYOUTS[0];
    const terrain = layoutToTerrain(layout, "board-1");
    expect(terrain.length).toBe(layout.placements.length);
  });

  it("every placement fits within its declared board size", () => {
    // Generous tolerance — pieces may touch the edge but a centre placed
    // wholly outside the board is a bug (caught by Phase 4 review).
    const tolerance = 0.5;
    for (const layout of TOURNAMENT_LAYOUTS) {
      const dims = BOARD_SIZE_DIMENSIONS[layout.boardSize];
      for (const placement of layout.placements) {
        const preset = TERRAIN_PRESET_INDEX[placement.presetId];
        expect(preset).toBeDefined();
        const footprint = presetFootprint(preset);
        expect(placement.position.x - footprint.widthIn / 2).toBeGreaterThanOrEqual(
          -tolerance,
        );
        expect(placement.position.y - footprint.heightIn / 2).toBeGreaterThanOrEqual(
          -tolerance,
        );
        expect(placement.position.x + footprint.widthIn / 2).toBeLessThanOrEqual(
          dims.widthIn + tolerance,
        );
        expect(placement.position.y + footprint.heightIn / 2).toBeLessThanOrEqual(
          dims.heightIn + tolerance,
        );
      }
    }
  });
});

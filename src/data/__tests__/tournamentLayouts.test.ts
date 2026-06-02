import { describe, expect, it } from "vitest";
import {
  TOURNAMENT_LAYOUTS,
  layoutToTerrain,
} from "@/data/tournamentLayouts";
import { TERRAIN_PRESET_INDEX } from "@/data/terrainPresets";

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
});

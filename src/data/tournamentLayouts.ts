import type { BoardSize, Vec2 } from "@/types/board";
import { TERRAIN_PRESET_INDEX, type TerrainPreset } from "./terrainPresets";

export interface LayoutPlacement {
  presetId: string;
  position: Vec2;
  rotation: number;
}

export interface TournamentLayout {
  id: string;
  number: number;
  name: string;
  description: string;
  boardSize: BoardSize;
  placements: LayoutPlacement[];
}

/**
 * Hand-crafted approximations of GW Tournament Companion layouts.
 * Coordinates are in inches relative to the top-left of a 60×44 board.
 * The brief notes the user has access to the official Companion for
 * fine-tuning; the layouts here are rotationally symmetric starting
 * points the user can edit.
 */

const mirror = (p: LayoutPlacement, widthIn = 60, heightIn = 44): LayoutPlacement => ({
  presetId: p.presetId,
  position: { x: widthIn - p.position.x, y: heightIn - p.position.y },
  rotation: (p.rotation + 180) % 360,
});

const buildSymmetric = (halves: LayoutPlacement[]): LayoutPlacement[] => [
  ...halves,
  ...halves.map((p) => mirror(p)),
];

const objectives60x44: LayoutPlacement[] = [
  { presetId: "objective", position: { x: 30, y: 22 }, rotation: 0 }, // centre
  { presetId: "objective", position: { x: 14, y: 14 }, rotation: 0 },
  { presetId: "objective", position: { x: 46, y: 30 }, rotation: 0 },
  { presetId: "objective", position: { x: 14, y: 30 }, rotation: 0 },
  { presetId: "objective", position: { x: 46, y: 14 }, rotation: 0 },
];

export const TOURNAMENT_LAYOUTS: TournamentLayout[] = [
  {
    id: "layout-1-hammer-and-anvil",
    number: 1,
    name: "Hammer and Anvil",
    description:
      "Long deployment edges. Two central ruins funnel approaches; flanking woods give cover for the run-up.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-large-l", position: { x: 22, y: 16 }, rotation: 0 },
        { presetId: "wood-medium", position: { x: 10, y: 22 }, rotation: 0 },
        { presetId: "ind-container-row", position: { x: 30, y: 10 }, rotation: 90 },
        { presetId: "fort-aegis", position: { x: 18, y: 30 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-2-dawn-of-war",
    number: 2,
    name: "Dawn of War",
    description: "Classic long-edge deployment. Tall ruins flank the centre, with hills on the diagonals.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-tower", position: { x: 24, y: 18 }, rotation: 0 },
        { presetId: "ruin-medium", position: { x: 12, y: 14 }, rotation: 0 },
        { presetId: "hill-medium", position: { x: 16, y: 30 }, rotation: 0 },
        { presetId: "fort-wall", position: { x: 30, y: 22 }, rotation: 90 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-3-search-and-destroy",
    number: 3,
    name: "Search and Destroy",
    description: "Quadrant-style. Each corner gets a dense ruin cluster; centre is open with one objective.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-large-l", position: { x: 14, y: 10 }, rotation: 45 },
        { presetId: "ruin-corner", position: { x: 14, y: 32 }, rotation: 0 },
        { presetId: "ind-pipework", position: { x: 26, y: 14 }, rotation: 0 },
        { presetId: "wood-small", position: { x: 22, y: 30 }, rotation: 0 },
      ]),
      { presetId: "objective", position: { x: 30, y: 22 }, rotation: 0 },
      { presetId: "objective", position: { x: 18, y: 14 }, rotation: 0 },
      { presetId: "objective", position: { x: 42, y: 30 }, rotation: 0 },
      { presetId: "objective", position: { x: 18, y: 30 }, rotation: 0 },
      { presetId: "objective", position: { x: 42, y: 14 }, rotation: 0 },
    ],
  },
  {
    id: "layout-4-crucible-of-battle",
    number: 4,
    name: "Crucible of Battle",
    description:
      "Tight diagonals. Compact bastions in the centre and channelled lanes for melee armies.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-bastion", position: { x: 22, y: 22 }, rotation: 0 },
        { presetId: "ruin-small", position: { x: 14, y: 14 }, rotation: 0 },
        { presetId: "fort-aegis", position: { x: 32, y: 14 }, rotation: 0 },
        { presetId: "rock-cluster", position: { x: 12, y: 28 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-5-tipping-point",
    number: 5,
    name: "Tipping Point",
    description: "Centre-heavy. One big bastion in the middle, supported by industrial cover on the flanks.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ind-generatorium", position: { x: 26, y: 16 }, rotation: 0 },
        { presetId: "ruin-medium", position: { x: 14, y: 22 }, rotation: 0 },
        { presetId: "wood-small", position: { x: 10, y: 12 }, rotation: 0 },
      ]),
      { presetId: "ruin-bastion", position: { x: 30, y: 22 }, rotation: 0 },
      ...objectives60x44,
    ],
  },
  {
    id: "layout-6-sweeping-engagement",
    number: 6,
    name: "Sweeping Engagement",
    description: "Long lanes of low cover with one tall LOS-blocker per side.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-tower", position: { x: 18, y: 14 }, rotation: 0 },
        { presetId: "fort-tanktrap", position: { x: 24, y: 22 }, rotation: 0 },
        { presetId: "wood-medium", position: { x: 12, y: 30 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-7-frontline-warfare",
    number: 7,
    name: "Frontline Warfare",
    description: "Symmetric line of ruins parallel to the front; classic infantry firefight setup.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-medium", position: { x: 14, y: 18 }, rotation: 0 },
        { presetId: "ruin-corner", position: { x: 30, y: 14 }, rotation: 0 },
        { presetId: "fort-wall-short", position: { x: 26, y: 28 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-8-no-mans-land",
    number: 8,
    name: "No Man's Land",
    description: "Open centre; cover stacked at the deployment edges to favour shooting armies.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-large-l", position: { x: 12, y: 10 }, rotation: 0 },
        { presetId: "ind-container-row", position: { x: 14, y: 30 }, rotation: 0 },
        { presetId: "fort-aegis", position: { x: 26, y: 14 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-9-priority-target",
    number: 9,
    name: "Priority Target",
    description: "Centre objective is dominated by a single tall tower visible from both sides.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-tower", position: { x: 30, y: 14 }, rotation: 0 },
        { presetId: "ruin-medium", position: { x: 14, y: 18 }, rotation: 0 },
        { presetId: "wood-small", position: { x: 20, y: 30 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-10-scorched-earth",
    number: 10,
    name: "Scorched Earth",
    description: "Burnt out promethium plant — craters and industrial debris everywhere.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "crater-large", position: { x: 16, y: 16 }, rotation: 0 },
        { presetId: "ind-promethium", position: { x: 26, y: 12 }, rotation: 0 },
        { presetId: "ind-pipework", position: { x: 14, y: 28 }, rotation: 0 },
        { presetId: "rock-cluster", position: { x: 24, y: 30 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-11-vital-ground",
    number: 11,
    name: "Vital Ground",
    description: "Five objectives spread across the board; cover keeps them contested.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-medium", position: { x: 18, y: 14 }, rotation: 0 },
        { presetId: "wood-medium", position: { x: 12, y: 26 }, rotation: 0 },
        { presetId: "fort-aegis-short", position: { x: 26, y: 22 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
  {
    id: "layout-12-supply-drop",
    number: 12,
    name: "Supply Drop",
    description: "Loose terrain centre, two heavy clusters at the flanks for advancing units.",
    boardSize: "60x44",
    placements: [
      ...buildSymmetric([
        { presetId: "ruin-corner", position: { x: 12, y: 12 }, rotation: 0 },
        { presetId: "ruin-corner", position: { x: 12, y: 32 }, rotation: 90 },
        { presetId: "ind-container-pair", position: { x: 26, y: 22 }, rotation: 0 },
      ]),
      ...objectives60x44,
    ],
  },
];

export const layoutToTerrain = (
  layout: TournamentLayout,
  boardId: string,
): Array<{
  preset: TerrainPreset;
  position: Vec2;
  rotation: number;
  boardId: string;
}> => {
  const out: Array<{
    preset: TerrainPreset;
    position: Vec2;
    rotation: number;
    boardId: string;
  }> = [];
  for (const p of layout.placements) {
    const preset = TERRAIN_PRESET_INDEX[p.presetId];
    if (!preset) continue;
    out.push({ preset, position: p.position, rotation: p.rotation, boardId });
  }
  return out;
};

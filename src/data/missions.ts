import type { BoardSize, Vec2 } from "@/types/board";

/**
 * 10th-edition GW deployment maps. Polygons are in board-inch coordinates
 * for a 60×44 board, with (0,0) at the top-left. Blue deploys towards the
 * top edge, red towards the bottom edge.
 */
export interface DeploymentMap {
  id: string;
  name: string;
  description: string;
  boardSize: BoardSize;
  blueZone: Vec2[];
  redZone: Vec2[];
  /** Five standard objective positions for the chapter-approved scoring missions. */
  objectivePositions: Vec2[];
}

const fiveObjectives60x44: Vec2[] = [
  { x: 30, y: 22 }, // centre
  { x: 14, y: 14 }, // blue-left
  { x: 46, y: 14 }, // blue-right
  { x: 14, y: 30 }, // red-left
  { x: 46, y: 30 }, // red-right
];

export const DEPLOYMENT_MAPS: DeploymentMap[] = [
  {
    id: "crucible-of-battle",
    name: "Crucible of Battle",
    description:
      "Long-edge deployment with a 6\" buffer along each long edge. Most generous deployment; favours shooting armies.",
    boardSize: "60x44",
    blueZone: [
      { x: 0, y: 0 },
      { x: 60, y: 0 },
      { x: 60, y: 12 },
      { x: 0, y: 12 },
    ],
    redZone: [
      { x: 0, y: 32 },
      { x: 60, y: 32 },
      { x: 60, y: 44 },
      { x: 0, y: 44 },
    ],
    objectivePositions: fiveObjectives60x44,
  },
  {
    id: "dawn-of-war",
    name: "Dawn of War",
    description:
      "Long-edge deployment, deeper than Crucible. Less no-man's land — armies engage earlier.",
    boardSize: "60x44",
    blueZone: [
      { x: 0, y: 0 },
      { x: 60, y: 0 },
      { x: 60, y: 15 },
      { x: 0, y: 15 },
    ],
    redZone: [
      { x: 0, y: 29 },
      { x: 60, y: 29 },
      { x: 60, y: 44 },
      { x: 0, y: 44 },
    ],
    objectivePositions: fiveObjectives60x44,
  },
  {
    id: "hammer-and-anvil",
    name: "Hammer and Anvil",
    description:
      "Short-edge deployment along the 44\" axis — a long board to cross. Favours fast and assault armies.",
    boardSize: "60x44",
    blueZone: [
      { x: 0, y: 0 },
      { x: 12, y: 0 },
      { x: 12, y: 44 },
      { x: 0, y: 44 },
    ],
    redZone: [
      { x: 48, y: 0 },
      { x: 60, y: 0 },
      { x: 60, y: 44 },
      { x: 48, y: 44 },
    ],
    objectivePositions: fiveObjectives60x44,
  },
  {
    id: "search-and-destroy",
    name: "Search and Destroy",
    description:
      "Diagonal quadrant deployment. Players occupy opposite quarters; the map favours flexible armies.",
    boardSize: "60x44",
    blueZone: [
      { x: 0, y: 0 },
      { x: 30, y: 0 },
      { x: 30, y: 6 },
      { x: 24, y: 12 },
      { x: 0, y: 12 },
    ],
    redZone: [
      { x: 60, y: 44 },
      { x: 30, y: 44 },
      { x: 30, y: 38 },
      { x: 36, y: 32 },
      { x: 60, y: 32 },
    ],
    objectivePositions: fiveObjectives60x44,
  },
  {
    id: "sweeping-engagement",
    name: "Sweeping Engagement",
    description:
      "Two opposing diagonal corner-cuts. Generous deployment with a narrow central no-man's land.",
    boardSize: "60x44",
    blueZone: [
      { x: 0, y: 0 },
      { x: 30, y: 0 },
      { x: 0, y: 16 },
    ],
    redZone: [
      { x: 60, y: 44 },
      { x: 30, y: 44 },
      { x: 60, y: 28 },
    ],
    objectivePositions: fiveObjectives60x44,
  },
  {
    id: "tipping-point",
    name: "Tipping Point",
    description:
      "Two opposing-corner deployment zones — pressure on the diagonal flanks, open centre.",
    boardSize: "60x44",
    blueZone: [
      { x: 0, y: 0 },
      { x: 18, y: 0 },
      { x: 0, y: 18 },
    ],
    redZone: [
      { x: 60, y: 44 },
      { x: 42, y: 44 },
      { x: 60, y: 26 },
    ],
    objectivePositions: fiveObjectives60x44,
  },
];

export const DEPLOYMENT_MAP_INDEX: Record<string, DeploymentMap> = Object.fromEntries(
  DEPLOYMENT_MAPS.map((m) => [m.id, m]),
);

/**
 * Tournament primaries shipped with the GW Leviathan / Pariah Nexus chapter
 * packs. These are descriptive only — BattleTable doesn't score; it just
 * tells the user what the primary asks for so they can plan around it.
 */
export interface PrimaryMission {
  id: string;
  name: string;
  shortName: string;
  description: string;
}

export const PRIMARY_MISSIONS: PrimaryMission[] = [
  {
    id: "take-and-hold",
    name: "Take and Hold",
    shortName: "Hold More",
    description:
      "Score 5 VP at the end of each command phase from the second battle round if you control more objectives than your opponent (10 VP for double).",
  },
  {
    id: "purge-the-enemy",
    name: "Purge the Enemy",
    shortName: "Body Count",
    description:
      "Score 5 VP at the end of each battle round for each enemy unit destroyed this round (max 15 VP per round).",
  },
  {
    id: "the-scouring",
    name: "The Scouring",
    shortName: "Hold Each",
    description:
      "Score 5 VP at the end of each command phase from the second battle round for each objective you control, up to 15 VP per turn.",
  },
  {
    id: "priority-targets",
    name: "Priority Targets",
    shortName: "Rolling Hold",
    description:
      "Score 5 VP at the end of each command phase from the second battle round for controlling each priority objective (rolled at the start of each battle round).",
  },
  {
    id: "supply-drop",
    name: "Supply Drop",
    shortName: "Hold + Score",
    description:
      "Score 5 VP at the end of each command phase from the second battle round for each Supply Drop objective you control, with bonuses for holding the centre.",
  },
];

export const PRIMARY_INDEX: Record<string, PrimaryMission> = Object.fromEntries(
  PRIMARY_MISSIONS.map((p) => [p.id, p]),
);

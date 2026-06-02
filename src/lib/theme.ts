import type { Faction, Side, TerrainKind } from "@/types/board";

export const SIDE_COLORS: Record<Side, { fill: string; stroke: string; label: string }> = {
  blue: { fill: "#2563eb", stroke: "#1d4ed8", label: "#dbeafe" },
  red: { fill: "#dc2626", stroke: "#991b1b", label: "#fee2e2" },
};

export const FACTION_NAMES: Record<Faction, string> = {
  votann: "Leagues of Votann",
  custodes: "Adeptus Custodes",
  "ad-mech": "Adeptus Mechanicus",
  tau: "T'au Empire",
  "other-imperium": "Other Imperium",
  "other-xenos": "Other Xenos",
};

export const FACTION_GLYPH: Record<Faction, string> = {
  votann: "V",
  custodes: "C",
  "ad-mech": "M",
  tau: "T",
  "other-imperium": "I",
  "other-xenos": "X",
};

export interface TerrainStyle {
  fill: string;
  stroke: string;
  label: string;
}

export const TERRAIN_STYLES: Record<TerrainKind, TerrainStyle> = {
  ruin: { fill: "rgba(120, 113, 108, 0.55)", stroke: "#57534e", label: "Ruin" },
  wood: { fill: "rgba(34, 197, 94, 0.35)", stroke: "#15803d", label: "Wood" },
  hill: { fill: "rgba(202, 138, 4, 0.35)", stroke: "#854d0e", label: "Hill" },
  wall: { fill: "rgba(82, 82, 91, 0.85)", stroke: "#27272a", label: "Wall" },
  hedge: { fill: "rgba(74, 222, 128, 0.55)", stroke: "#16a34a", label: "Hedge" },
  obstacle: { fill: "rgba(217, 119, 6, 0.65)", stroke: "#b45309", label: "Obstacle" },
  "objective-marker": {
    fill: "rgba(250, 204, 21, 0.8)",
    stroke: "#a16207",
    label: "Objective",
  },
  "deployment-zone": {
    fill: "rgba(59, 130, 246, 0.12)",
    stroke: "#2563eb",
    label: "Deployment",
  },
  "no-mans-land": {
    fill: "rgba(244, 63, 94, 0.12)",
    stroke: "#be123c",
    label: "No man's land",
  },
  barricade: { fill: "rgba(124, 45, 18, 0.7)", stroke: "#7c2d12", label: "Barricade" },
};

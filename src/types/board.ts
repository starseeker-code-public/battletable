export interface Vec2 {
  x: number;
  y: number;
}

export type BoardSize = "60x44" | "60x48" | "44x30" | "22x30";

/**
 * Re-exported here so consumers can import the type from a single place.
 * Defined in {@link "@/data/rules"} alongside the per-edition constants.
 */
export type RulesEdition = "10ed" | "11ed";

export interface BoardConfig {
  id: string;
  name: string;
  size: BoardSize;
  widthIn: number;
  heightIn: number;
  pxPerInch: number;
  gridInches: number;
  /** Which 40K rulebook edition's constants apply to this board. */
  rulesEdition: RulesEdition;
  createdAt: number;
  updatedAt: number;
}

export const BOARD_SIZE_DIMENSIONS: Record<BoardSize, { widthIn: number; heightIn: number }> = {
  "60x44": { widthIn: 60, heightIn: 44 },
  "60x48": { widthIn: 60, heightIn: 48 },
  "44x30": { widthIn: 44, heightIn: 30 },
  "22x30": { widthIn: 22, heightIn: 30 },
};

export type BaseSize =
  | "25mm-round"
  | "32mm-round"
  | "40mm-round"
  | "60mm-oval"
  | "75x42-oval"
  | "100mm-round"
  | "130mm-oval"
  | "170x105-oval"
  | "infantry-bar"
  | "vehicle-bar";

export const BASE_SIZE_IN: Record<BaseSize, { w: number; h: number; circle?: boolean }> = {
  "25mm-round": { w: 0.984, h: 0.984, circle: true },
  "32mm-round": { w: 1.26, h: 1.26, circle: true },
  "40mm-round": { w: 1.575, h: 1.575, circle: true },
  "60mm-oval": { w: 2.362, h: 1.575 },
  "75x42-oval": { w: 2.953, h: 1.654 },
  "100mm-round": { w: 3.937, h: 3.937, circle: true },
  "130mm-oval": { w: 5.118, h: 2.953 },
  "170x105-oval": { w: 6.693, h: 4.134 },
  "infantry-bar": { w: 1.26, h: 1.26, circle: true },
  "vehicle-bar": { w: 4.0, h: 2.5 },
};

export type Faction =
  | "votann"
  | "custodes"
  | "ad-mech"
  | "tau"
  | "other-imperium"
  | "other-xenos";

export type Side = "blue" | "red";

export interface Token {
  id: string;
  boardId: string;
  position: Vec2;
  rotation: number;
  baseSize: BaseSize;
  faction: Faction;
  unitName: string;
  modelName?: string;
  side: Side;
  color?: string;
  movement?: number;
  toughness?: number;
  save?: number;
  wounds?: number;
  /** Primary weapon range in inches; powers the "what can shoot what" feature. */
  weaponRange?: number;
  label?: string;
}

export type TerrainKind =
  | "ruin"
  | "wood"
  | "hill"
  | "wall"
  | "hedge"
  | "obstacle"
  | "objective-marker"
  | "deployment-zone"
  | "no-mans-land"
  | "barricade";

export interface Terrain {
  id: string;
  boardId: string;
  kind: TerrainKind;
  polygon: Vec2[];
  position: Vec2;
  rotation: number;
  heightTier: 1 | 2 | 3 | 4;
  blocksLos: boolean;
  providesCover: boolean;
  fillColor?: string;
  strokeColor?: string;
  label?: string;
}

export type CanvasTool =
  | "select"
  | "place-token"
  | "place-terrain"
  | "measure"
  | "los"
  | "shoot"
  | "pan";

export interface CanvasSnapshot {
  tokens: Token[];
  terrain: Terrain[];
  timestamp: number;
}

export interface BackgroundImage {
  /** Data URL (base64 PNG/JPEG). Persisted with the board. */
  dataUrl: string;
  /** Intrinsic image dimensions in image pixels (for sanity checks). */
  pixelWidth: number;
  pixelHeight: number;
  /** Top-left of the image in board inches. */
  position: Vec2;
  /** Calibration: how many board-inches each image pixel represents. */
  inchesPerImagePixel: number;
  /** 0..1, render alpha. */
  opacity: number;
}

export interface SavedBoard {
  id: string;
  name: string;
  config: BoardConfig;
  tokens: Token[];
  terrain: Terrain[];
  background?: BackgroundImage;
  notes?: string;
  thumbnail?: string;
  /**
   * Marks the single record the auto-save scheduler reuses when the canvas
   * has no `currentBoardSourceId` yet. Identified by this flag rather than
   * the user-visible name so that a manually-named board can't be silently
   * overwritten by the auto-saver.
   */
  isAutoDraft?: boolean;
  createdAt: number;
  updatedAt: number;
}

export type TerrainShapeKind = "rectangle" | "circle" | "polygon" | "preset";

export interface PendingTerrainDraft {
  shape: TerrainShapeKind;
  kind: TerrainKind;
  heightTier: 1 | 2 | 3 | 4;
  blocksLos: boolean;
  providesCover: boolean;
  presetId?: string;
}

export interface PendingTokenDraft {
  faction: Faction;
  unitName: string;
  baseSize: BaseSize;
  side: Side;
  movement?: number;
  toughness?: number;
  save?: number;
  wounds?: number;
  weaponRange?: number;
  label?: string;
}

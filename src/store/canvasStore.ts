import { create } from "zustand";
import { ulid } from "ulid";
import type {
  BackgroundImage,
  BoardConfig,
  BoardSize,
  CanvasSnapshot,
  CanvasTool,
  PendingTerrainDraft,
  PendingTokenDraft,
  Terrain,
  Token,
  Vec2,
} from "@/types/board";
import { BASE_SIZE_IN, BOARD_SIZE_DIMENSIONS } from "@/types/board";
import { clampToBoard } from "@/lib/snap";
import { DEPLOYMENT_MAP_INDEX } from "@/data/missions";
import { isMissionOverlay, missionToTerrain } from "@/lib/missions";
import { recalibrateFromTwoPoints, repositionAroundAnchor } from "@/lib/background";
import { DEFAULT_RULES_EDITION, type RulesEdition } from "@/data/rules";

const HISTORY_LIMIT = 50;
const DEFAULT_PX_PER_INCH = 14;
const DEFAULT_GRID_INCHES = 6;

/**
 * Time window (ms) inside which two successive grouped pushes with the same
 * group key collapse into a single undo step. Tuned so that placing tokens
 * one-after-the-other reads as one logical action, but a deliberate pause
 * between unrelated edits stays separate.
 */
export const HISTORY_GROUP_WINDOW_MS = 600;

const now = (): number => Date.now();

const createBoardConfig = (
  size: BoardSize = "60x44",
  name = "Untitled board",
  rulesEdition: RulesEdition = DEFAULT_RULES_EDITION,
): BoardConfig => {
  const dim = BOARD_SIZE_DIMENSIONS[size];
  return {
    id: ulid(),
    name,
    size,
    widthIn: dim.widthIn,
    heightIn: dim.heightIn,
    pxPerInch: DEFAULT_PX_PER_INCH,
    gridInches: DEFAULT_GRID_INCHES,
    rulesEdition,
    createdAt: now(),
    updatedAt: now(),
  };
};

const defaultTokenDraft: PendingTokenDraft = {
  faction: "votann",
  unitName: "Hearthkyn Warriors",
  baseSize: "32mm-round",
  side: "blue",
  movement: 5,
  toughness: 5,
  save: 4,
  wounds: 2,
};

const defaultTerrainDraft: PendingTerrainDraft = {
  shape: "rectangle",
  kind: "ruin",
  heightTier: 2,
  blocksLos: true,
  providesCover: true,
};

export interface CanvasStore {
  boardConfig: BoardConfig;
  tokens: Token[];
  terrain: Terrain[];

  tool: CanvasTool;
  selectedTokenIds: string[];
  selectedTerrainIds: string[];

  tokenDraft: PendingTokenDraft;
  terrainDraft: PendingTerrainDraft;

  measureStart?: Vec2;
  measureEnd?: Vec2;
  movementPath: Vec2[] | null;
  movementTokenId: string | null;

  losFrom: string | null;
  losTo: string | null;
  showLosRays: boolean;
  showChargeRange: boolean;

  shooterId: string | null;
  /** Toggleable deep-strike 9" exclusion overlay — null means hidden. */
  deepStrikeSide: "blue" | "red" | null;

  activeDeploymentId: string | null;
  activePrimaryId: string | null;
  showObjectiveRanges: boolean;

  /**
   * If the current canvas was loaded from a saved board, this is its id.
   * Used by the Save dialog to offer "Update existing" alongside "Save as new".
   * Cleared on resetBoard / when the user explicitly chooses Save-as-new.
   */
  currentBoardSourceId: string | null;

  background: BackgroundImage | null;
  /** Two-point calibration in progress (board-inch coords). */
  calibrationPoints: Vec2[] | null;

  zoom: number;
  pan: Vec2;
  snapToGrid: boolean;
  showGrid: boolean;

  history: CanvasSnapshot[];
  historyIndex: number;
  /** Group key of the most recent grouped push, or null if the last push was immediate. */
  lastHistoryGroup: string | null;
  /** Timestamp of the most recent push, used to gate group-collapse. */
  lastHistoryTimestamp: number;

  setTool: (tool: CanvasTool) => void;
  setZoom: (z: number) => void;
  setPan: (p: Vec2) => void;
  setShowGrid: (v: boolean) => void;
  setSnapToGrid: (v: boolean) => void;
  setShowLosRays: (v: boolean) => void;
  setShowChargeRange: (v: boolean) => void;
  setShowObjectiveRanges: (v: boolean) => void;

  pickLosTarget: (tokenId: string) => void;
  clearLos: () => void;

  setShooter: (tokenId: string | null) => void;
  setDeepStrikeSide: (side: "blue" | "red" | null) => void;

  applyDeployment: (mapId: string) => void;
  clearDeployment: () => void;
  setActivePrimary: (id: string | null) => void;

  setBackground: (background: BackgroundImage | null) => void;
  updateBackground: (patch: Partial<BackgroundImage>) => void;
  startCalibration: () => void;
  addCalibrationPoint: (p: Vec2) => void;
  cancelCalibration: () => void;
  finishCalibration: (realInches: number) => boolean;

  setBoardSize: (size: BoardSize) => void;
  setBoardName: (name: string) => void;
  setRulesEdition: (edition: RulesEdition) => void;

  setTokenDraft: (d: Partial<PendingTokenDraft>) => void;
  setTerrainDraft: (d: Partial<PendingTerrainDraft>) => void;

  placeToken: (position: Vec2) => Token;
  updateToken: (id: string, patch: Partial<Token>) => void;
  moveToken: (id: string, position: Vec2) => void;
  deleteTokens: (ids: string[]) => void;
  duplicateToken: (id: string) => void;
  appendTokens: (tokens: Token[]) => void;

  addTerrain: (terrain: Omit<Terrain, "id" | "boardId">) => Terrain;
  updateTerrain: (id: string, patch: Partial<Terrain>) => void;
  deleteTerrain: (ids: string[]) => void;
  replaceTerrain: (terrain: Terrain[]) => void;
  appendTerrain: (terrain: Terrain[]) => void;

  selectTokens: (ids: string[]) => void;
  selectTerrain: (ids: string[]) => void;
  clearSelection: () => void;

  startMeasure: (p: Vec2) => void;
  updateMeasure: (p: Vec2) => void;
  endMeasure: () => void;

  startMovement: (tokenId: string, from: Vec2) => void;
  updateMovement: (p: Vec2) => void;
  commitMovement: () => void;
  cancelMovement: () => void;

  pushHistory: () => void;
  /**
   * Push a snapshot tagged with a group key. If the previous push had the
   * same group key within HISTORY_GROUP_WINDOW_MS, the existing snapshot is
   * REPLACED with the new state instead of a new entry being appended.
   * Lets a burst of token placements collapse into a single undo step.
   */
  pushHistoryGrouped: (group: string, windowMs?: number) => void;
  undo: () => void;
  redo: () => void;
  resetBoard: (size?: BoardSize, name?: string) => void;
  loadBoard: (
    config: BoardConfig,
    tokens: Token[],
    terrain: Terrain[],
    background?: BackgroundImage | null,
    sourceId?: string | null,
  ) => void;

  setCurrentBoardSourceId: (id: string | null) => void;
}

const snapshotOf = (tokens: Token[], terrain: Terrain[]): CanvasSnapshot => ({
  tokens: tokens.map((t) => ({ ...t })),
  terrain: terrain.map((t) => ({ ...t, polygon: t.polygon.map((p) => ({ ...p })) })),
  timestamp: now(),
});

const initialConfig = createBoardConfig();

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  boardConfig: initialConfig,
  tokens: [],
  terrain: [],

  tool: "select",
  selectedTokenIds: [],
  selectedTerrainIds: [],

  tokenDraft: { ...defaultTokenDraft },
  terrainDraft: { ...defaultTerrainDraft },

  measureStart: undefined,
  measureEnd: undefined,
  movementPath: null,
  movementTokenId: null,

  losFrom: null,
  losTo: null,
  showLosRays: true,
  showChargeRange: false,

  shooterId: null,
  deepStrikeSide: null,

  activeDeploymentId: null,
  activePrimaryId: null,
  showObjectiveRanges: false,

  currentBoardSourceId: null,

  background: null,
  calibrationPoints: null,

  zoom: 1,
  pan: { x: 0, y: 0 },
  snapToGrid: false,
  showGrid: true,

  history: [snapshotOf([], [])],
  historyIndex: 0,
  lastHistoryGroup: null,
  lastHistoryTimestamp: 0,

  setTool: (tool) =>
    set((s) => ({
      tool,
      measureStart: undefined,
      measureEnd: undefined,
      movementPath: null,
      movementTokenId: null,
      losFrom: tool === "los" ? s.losFrom : null,
      losTo: tool === "los" ? s.losTo : null,
      shooterId: tool === "shoot" ? s.shooterId : null,
    })),
  setZoom: (zoom) => set({ zoom: Math.min(4, Math.max(0.25, zoom)) }),
  setPan: (pan) => set({ pan }),
  setShowGrid: (showGrid) => set({ showGrid }),
  setSnapToGrid: (snapToGrid) => set({ snapToGrid }),
  setShowLosRays: (showLosRays) => set({ showLosRays }),
  setShowChargeRange: (showChargeRange) => set({ showChargeRange }),
  setShowObjectiveRanges: (showObjectiveRanges) => set({ showObjectiveRanges }),

  pickLosTarget: (tokenId) =>
    set((s) => {
      if (!s.losFrom) return { losFrom: tokenId, losTo: null };
      if (s.losFrom === tokenId) return { losFrom: null, losTo: null };
      return { losTo: tokenId };
    }),
  clearLos: () => set({ losFrom: null, losTo: null }),

  setShooter: (shooterId) => set({ shooterId }),
  setDeepStrikeSide: (deepStrikeSide) => set({ deepStrikeSide }),

  applyDeployment: (mapId) => {
    const map = DEPLOYMENT_MAP_INDEX[mapId];
    if (!map) return;
    const state = get();
    // Switch board size if the deployment is sized for a different board so
    // overlay polygons land on the table.
    let cfg = state.boardConfig;
    if (cfg.size !== map.boardSize) {
      const dim = BOARD_SIZE_DIMENSIONS[map.boardSize];
      cfg = { ...cfg, size: map.boardSize, widthIn: dim.widthIn, heightIn: dim.heightIn };
    }
    const nonOverlay = state.terrain.filter((t) => !isMissionOverlay(t));
    const overlay = missionToTerrain(cfg.id, map);
    set({
      boardConfig: cfg,
      terrain: [...overlay, ...nonOverlay],
      activeDeploymentId: mapId,
      selectedTerrainIds: [],
    });
    get().pushHistory();
  },

  clearDeployment: () => {
    const state = get();
    const nonOverlay = state.terrain.filter((t) => !isMissionOverlay(t));
    set({
      terrain: nonOverlay,
      activeDeploymentId: null,
      selectedTerrainIds: [],
    });
    get().pushHistory();
  },

  setActivePrimary: (id) => set({ activePrimaryId: id }),

  setCurrentBoardSourceId: (currentBoardSourceId) => set({ currentBoardSourceId }),

  setBackground: (background) => {
    set({ background, calibrationPoints: null });
    get().pushHistory();
  },

  updateBackground: (patch) => {
    set((s) => (s.background ? { background: { ...s.background, ...patch } } : s));
  },

  startCalibration: () => set({ calibrationPoints: [] }),
  addCalibrationPoint: (p) =>
    set((s) => {
      if (s.calibrationPoints == null) return s;
      if (s.calibrationPoints.length >= 2) return s;
      return { calibrationPoints: [...s.calibrationPoints, p] };
    }),
  cancelCalibration: () => set({ calibrationPoints: null }),
  finishCalibration: (realInches) => {
    const state = get();
    if (!state.background) return false;
    const pts = state.calibrationPoints;
    if (!pts || pts.length !== 2) return false;
    try {
      const { newRatio, scaleFactor } = recalibrateFromTwoPoints(
        pts[0],
        pts[1],
        realInches,
        state.background.inchesPerImagePixel,
      );
      const newPosition = repositionAroundAnchor(
        state.background.position,
        pts[0],
        scaleFactor,
      );
      set({
        background: {
          ...state.background,
          inchesPerImagePixel: newRatio,
          position: newPosition,
        },
        calibrationPoints: null,
      });
      get().pushHistory();
      return true;
    } catch {
      return false;
    }
  },

  setBoardSize: (size) => {
    const dim = BOARD_SIZE_DIMENSIONS[size];
    const current = get().boardConfig;
    set({
      boardConfig: {
        ...current,
        size,
        widthIn: dim.widthIn,
        heightIn: dim.heightIn,
        updatedAt: now(),
      },
    });
  },

  setBoardName: (name) =>
    set((s) => ({ boardConfig: { ...s.boardConfig, name, updatedAt: now() } })),

  setRulesEdition: (rulesEdition) =>
    set((s) => ({
      boardConfig: { ...s.boardConfig, rulesEdition, updatedAt: now() },
    })),

  setTokenDraft: (d) => set((s) => ({ tokenDraft: { ...s.tokenDraft, ...d } })),
  setTerrainDraft: (d) => set((s) => ({ terrainDraft: { ...s.terrainDraft, ...d } })),

  placeToken: (position) => {
    const state = get();
    const draft = state.tokenDraft;
    const base = BASE_SIZE_IN[draft.baseSize];
    const clamped = clampToBoard(
      position,
      state.boardConfig.widthIn,
      state.boardConfig.heightIn,
      base.w / 2,
      base.h / 2,
    );
    const token: Token = {
      id: ulid(),
      boardId: state.boardConfig.id,
      position: clamped,
      rotation: 0,
      baseSize: draft.baseSize,
      faction: draft.faction,
      unitName: draft.unitName,
      side: draft.side,
      movement: draft.movement,
      toughness: draft.toughness,
      save: draft.save,
      wounds: draft.wounds,
      label: draft.label,
    };
    set({ tokens: [...state.tokens, token] });
    get().pushHistoryGrouped("place-token");
    return token;
  },

  updateToken: (id, patch) => {
    set((s) => ({
      tokens: s.tokens.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  },

  moveToken: (id, position) => {
    set((s) => {
      const t = s.tokens.find((x) => x.id === id);
      if (!t) return s;
      const base = BASE_SIZE_IN[t.baseSize];
      const clamped = clampToBoard(
        position,
        s.boardConfig.widthIn,
        s.boardConfig.heightIn,
        base.w / 2,
        base.h / 2,
      );
      return {
        tokens: s.tokens.map((x) => (x.id === id ? { ...x, position: clamped } : x)),
      };
    });
  },

  deleteTokens: (ids) => {
    const set0 = new Set(ids);
    set((s) => ({
      tokens: s.tokens.filter((t) => !set0.has(t.id)),
      selectedTokenIds: s.selectedTokenIds.filter((x) => !set0.has(x)),
      losFrom: s.losFrom && set0.has(s.losFrom) ? null : s.losFrom,
      losTo: s.losTo && set0.has(s.losTo) ? null : s.losTo,
      shooterId: s.shooterId && set0.has(s.shooterId) ? null : s.shooterId,
    }));
    get().pushHistory();
  },

  appendTokens: (tokens) => {
    const state = get();
    const rebound = tokens.map((t) => ({ ...t, boardId: state.boardConfig.id }));
    set({ tokens: [...state.tokens, ...rebound] });
    // Roster imports drop N tokens in one call; treat the whole batch as
    // one undo step that survives even outside the time window.
    get().pushHistoryGrouped("append-tokens");
  },

  duplicateToken: (id) => {
    const state = get();
    const original = state.tokens.find((t) => t.id === id);
    if (!original) return;
    const offset = 1.5;
    const base = BASE_SIZE_IN[original.baseSize];
    const newPosition = clampToBoard(
      { x: original.position.x + offset, y: original.position.y + offset },
      state.boardConfig.widthIn,
      state.boardConfig.heightIn,
      base.w / 2,
      base.h / 2,
    );
    const copy: Token = { ...original, id: ulid(), position: newPosition };
    set({ tokens: [...state.tokens, copy], selectedTokenIds: [copy.id] });
    get().pushHistoryGrouped("duplicate-token");
  },

  addTerrain: (data) => {
    const state = get();
    const terrain: Terrain = {
      ...data,
      id: ulid(),
      boardId: state.boardConfig.id,
    };
    set({ terrain: [...state.terrain, terrain] });
    get().pushHistoryGrouped("add-terrain");
    return terrain;
  },

  updateTerrain: (id, patch) => {
    set((s) => ({
      terrain: s.terrain.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  },

  deleteTerrain: (ids) => {
    const set0 = new Set(ids);
    set((s) => ({
      terrain: s.terrain.filter((t) => !set0.has(t.id)),
      selectedTerrainIds: s.selectedTerrainIds.filter((x) => !set0.has(x)),
    }));
    get().pushHistory();
  },

  replaceTerrain: (terrain) => {
    const state = get();
    const rebound = terrain.map((t) => ({
      ...t,
      boardId: state.boardConfig.id,
      polygon: t.polygon.map((p) => ({ ...p })),
    }));
    set({ terrain: rebound, selectedTerrainIds: [] });
    get().pushHistory();
  },

  appendTerrain: (terrain) => {
    const state = get();
    const rebound = terrain.map((t) => ({
      ...t,
      boardId: state.boardConfig.id,
      polygon: t.polygon.map((p) => ({ ...p })),
    }));
    set({ terrain: [...state.terrain, ...rebound] });
    get().pushHistory();
  },

  selectTokens: (ids) => set({ selectedTokenIds: ids, selectedTerrainIds: [] }),
  selectTerrain: (ids) => set({ selectedTerrainIds: ids, selectedTokenIds: [] }),
  clearSelection: () => set({ selectedTokenIds: [], selectedTerrainIds: [] }),

  startMeasure: (p) => set({ measureStart: p, measureEnd: p }),
  updateMeasure: (p) =>
    set((s) => (s.measureStart ? { measureEnd: p } : s)),
  endMeasure: () => set({ measureStart: undefined, measureEnd: undefined }),

  startMovement: (tokenId, from) =>
    set({ movementTokenId: tokenId, movementPath: [from, from] }),
  updateMovement: (p) =>
    set((s) =>
      s.movementPath && s.movementPath.length >= 1
        ? { movementPath: [s.movementPath[0], p] }
        : s,
    ),
  commitMovement: () => {
    const state = get();
    if (!state.movementTokenId || !state.movementPath || state.movementPath.length < 2) {
      set({ movementPath: null, movementTokenId: null });
      return;
    }
    const target = state.movementPath[state.movementPath.length - 1];
    get().moveToken(state.movementTokenId, target);
    set({ movementPath: null, movementTokenId: null });
    get().pushHistory();
  },
  cancelMovement: () => set({ movementPath: null, movementTokenId: null }),

  pushHistory: () => {
    // Note: boardConfig.updatedAt is NOT bumped here. The disk record's
    // updatedAt is the source of truth for "saved Ns ago" in the UI and is
    // updated by savedBoardsStore on actual writes. Bumping it on every
    // in-memory history push made the in-memory copy drift away from the
    // disk record and conflated edit-session activity with persistence time.
    const state = get();
    const snapshot = snapshotOf(state.tokens, state.terrain);
    const trimmed = state.history.slice(0, state.historyIndex + 1);
    trimmed.push(snapshot);
    const overflow = Math.max(0, trimmed.length - HISTORY_LIMIT);
    const next = overflow > 0 ? trimmed.slice(overflow) : trimmed;
    set({
      history: next,
      historyIndex: next.length - 1,
      lastHistoryGroup: null,
      lastHistoryTimestamp: now(),
    });
  },

  pushHistoryGrouped: (group, windowMs) => {
    const state = get();
    const window = windowMs ?? HISTORY_GROUP_WINDOW_MS;
    const ts = now();
    const canCollapse =
      state.lastHistoryGroup === group &&
      ts - state.lastHistoryTimestamp <= window &&
      state.historyIndex === state.history.length - 1;

    const snapshot = snapshotOf(state.tokens, state.terrain);
    if (canCollapse) {
      // Replace the top-of-stack snapshot in place so undo skips the burst.
      const next = state.history.slice(0, state.historyIndex);
      next.push(snapshot);
      set({
        history: next,
        historyIndex: next.length - 1,
        lastHistoryTimestamp: ts,
      });
      return;
    }
    const trimmed = state.history.slice(0, state.historyIndex + 1);
    trimmed.push(snapshot);
    const overflow = Math.max(0, trimmed.length - HISTORY_LIMIT);
    const next = overflow > 0 ? trimmed.slice(overflow) : trimmed;
    set({
      history: next,
      historyIndex: next.length - 1,
      lastHistoryGroup: group,
      lastHistoryTimestamp: ts,
    });
  },

  undo: () => {
    const state = get();
    if (state.historyIndex <= 0) return;
    const idx = state.historyIndex - 1;
    const snap = state.history[idx];
    set({
      tokens: snap.tokens.map((t) => ({ ...t })),
      terrain: snap.terrain.map((t) => ({ ...t, polygon: t.polygon.map((p) => ({ ...p })) })),
      historyIndex: idx,
    });
  },

  redo: () => {
    const state = get();
    if (state.historyIndex >= state.history.length - 1) return;
    const idx = state.historyIndex + 1;
    const snap = state.history[idx];
    set({
      tokens: snap.tokens.map((t) => ({ ...t })),
      terrain: snap.terrain.map((t) => ({ ...t, polygon: t.polygon.map((p) => ({ ...p })) })),
      historyIndex: idx,
    });
  },

  resetBoard: (size, name) => {
    const config = createBoardConfig(size ?? get().boardConfig.size, name ?? "Untitled board");
    set({
      boardConfig: config,
      tokens: [],
      terrain: [],
      selectedTokenIds: [],
      selectedTerrainIds: [],
      tool: "select",
      measureStart: undefined,
      measureEnd: undefined,
      movementPath: null,
      movementTokenId: null,
      losFrom: null,
      losTo: null,
      shooterId: null,
      deepStrikeSide: null,
      activeDeploymentId: null,
      activePrimaryId: null,
      currentBoardSourceId: null,
      background: null,
      calibrationPoints: null,
      history: [snapshotOf([], [])],
      historyIndex: 0,
      lastHistoryGroup: null,
      lastHistoryTimestamp: 0,
    });
  },

  loadBoard: (config, tokens, terrain, background, sourceId) => {
    // Boards saved before the `rulesEdition` field existed default to 10ed.
    const migratedConfig: BoardConfig = {
      ...config,
      rulesEdition: config.rulesEdition ?? DEFAULT_RULES_EDITION,
      updatedAt: now(),
    };
    set({
      boardConfig: migratedConfig,
      tokens: tokens.map((t) => ({ ...t, boardId: config.id })),
      terrain: terrain.map((t) => ({
        ...t,
        boardId: config.id,
        polygon: t.polygon.map((p) => ({ ...p })),
      })),
      selectedTokenIds: [],
      selectedTerrainIds: [],
      tool: "select",
      losFrom: null,
      losTo: null,
      shooterId: null,
      deepStrikeSide: null,
      activeDeploymentId: null,
      activePrimaryId: null,
      currentBoardSourceId: sourceId ?? null,
      background: background ?? null,
      calibrationPoints: null,
      history: [snapshotOf(tokens, terrain)],
      historyIndex: 0,
      lastHistoryGroup: null,
      lastHistoryTimestamp: 0,
    });
  },
}));

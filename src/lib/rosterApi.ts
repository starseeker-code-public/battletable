import { z } from "zod";
import type { BaseSize, Faction, Token, Vec2 } from "@/types/board";
import { BASE_SIZE_IN } from "@/types/board";
import { ulid } from "ulid";
import { clampToBoard } from "./snap";

/**
 * Schema for lists produced by PP4 Roster. This is intentionally permissive —
 * Roster may evolve fields over time, so unknown fields are dropped rather than
 * rejected.
 */

const FACTION_VALUES = [
  "votann",
  "custodes",
  "ad-mech",
  "tau",
  "other-imperium",
  "other-xenos",
] as const;

const BASE_VALUES = [
  "25mm-round",
  "32mm-round",
  "40mm-round",
  "60mm-oval",
  "75x42-oval",
  "100mm-round",
  "130mm-oval",
  "170x105-oval",
  "infantry-bar",
  "vehicle-bar",
] as const;

export const RosterUnitSchema = z.object({
  name: z.string(),
  baseSize: z.enum(BASE_VALUES).optional(),
  models: z.number().int().positive().default(1),
  movement: z.number().optional(),
  toughness: z.number().optional(),
  save: z.number().optional(),
  wounds: z.number().optional(),
});

export const RosterListSchema = z.object({
  id: z.string(),
  name: z.string(),
  faction: z.enum(FACTION_VALUES),
  points: z.number().int().nonnegative().optional(),
  units: z.array(RosterUnitSchema).default([]),
});

export const RosterListIndexSchema = z.object({
  lists: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      faction: z.enum(FACTION_VALUES),
      points: z.number().int().nonnegative().optional(),
    }),
  ),
});

export type RosterUnit = z.infer<typeof RosterUnitSchema>;
export type RosterList = z.infer<typeof RosterListSchema>;
export type RosterListIndexEntry = z.infer<typeof RosterListIndexSchema>["lists"][number];

/**
 * Validate a user-provided host. Rejects non-http(s) URLs (e.g. `javascript:`)
 * and empty strings. Returns the normalised origin with trailing slashes
 * stripped, or throws a friendly error.
 */
export const validateRosterHost = (host: string): string => {
  const trimmed = host.trim();
  if (trimmed === "") throw new Error("Roster host is empty");
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Roster host is not a valid URL");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Roster host must use http or https");
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
};

export interface RosterClientOptions {
  /** Optional bearer token sent as `Authorization: Bearer <token>`. */
  token?: string;
  /** Override the global fetch (used in tests). */
  fetchImpl?: typeof fetch;
}

export interface RosterClient {
  listLists: () => Promise<RosterListIndexEntry[]>;
  getList: (id: string) => Promise<RosterList>;
}

export const createRosterClient = (
  host: string,
  options: RosterClientOptions = {},
): RosterClient => {
  const base = validateRosterHost(host);
  const fetchImpl = options.fetchImpl ?? fetch;
  const token = options.token?.trim();
  const headers: HeadersInit = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  // Send cookies for same-origin / cookie-auth deployments where no bearer
  // token is configured.
  const credentials: RequestCredentials = token ? "omit" : "include";

  return {
    async listLists() {
      const res = await fetchImpl(`${base}/api/lists?owner=me`, {
        headers,
        credentials,
      });
      if (!res.ok) throw new Error(`Roster list index returned ${res.status}`);
      const json: unknown = await res.json();
      const parsed = RosterListIndexSchema.parse(json);
      return parsed.lists;
    },
    async getList(id: string) {
      const res = await fetchImpl(`${base}/api/lists/${encodeURIComponent(id)}`, {
        headers,
        credentials,
      });
      if (!res.ok) throw new Error(`Roster list ${id} returned ${res.status}`);
      const json: unknown = await res.json();
      return RosterListSchema.parse(json);
    },
  };
};

/** Sample data used until PP4 Roster ships; lets the UI be exercised offline. */
export const SAMPLE_LISTS: RosterList[] = [
  {
    id: "sample-votann-1500",
    name: "Votann — Strike Force",
    faction: "votann",
    points: 1500,
    units: [
      { name: "Einhyr Kâhl", baseSize: "32mm-round", models: 1, movement: 5, toughness: 5, save: 2, wounds: 5 },
      { name: "Brôkhyr Iron-master", baseSize: "32mm-round", models: 1, movement: 5, toughness: 5, save: 4, wounds: 5 },
      { name: "Hearthkyn Warriors", baseSize: "32mm-round", models: 10, movement: 5, toughness: 5, save: 4, wounds: 2 },
      { name: "Hearthkyn Warriors", baseSize: "32mm-round", models: 10, movement: 5, toughness: 5, save: 4, wounds: 2 },
      { name: "Einhyr Hearthguard", baseSize: "40mm-round", models: 5, movement: 4, toughness: 5, save: 2, wounds: 3 },
      { name: "Sagitaur", baseSize: "130mm-oval", models: 1, movement: 10, toughness: 9, save: 3, wounds: 10 },
      { name: "Hekaton Land Fortress", baseSize: "170x105-oval", models: 1, movement: 8, toughness: 12, save: 2, wounds: 22 },
    ],
  },
  {
    id: "sample-custodes-2000",
    name: "Custodes — Onslaught",
    faction: "custodes",
    points: 2000,
    units: [
      { name: "Trajann Valoris", baseSize: "40mm-round", models: 1, movement: 6, toughness: 7, save: 2, wounds: 7 },
      { name: "Shield-Captain on Dawneagle Jetbike", baseSize: "75x42-oval", models: 1, movement: 14, toughness: 7, save: 2, wounds: 8 },
      { name: "Custodian Guard", baseSize: "40mm-round", models: 5, movement: 6, toughness: 7, save: 2, wounds: 3 },
      { name: "Allarus Custodians", baseSize: "40mm-round", models: 3, movement: 5, toughness: 7, save: 2, wounds: 4 },
      { name: "Vertus Praetors", baseSize: "75x42-oval", models: 3, movement: 14, toughness: 7, save: 2, wounds: 4 },
      { name: "Caladius Grav-tank", baseSize: "170x105-oval", models: 1, movement: 12, toughness: 11, save: 2, wounds: 14 },
    ],
  },
];

export const createMockRosterClient = (lists: RosterList[] = SAMPLE_LISTS): RosterClient => {
  const map = new Map(lists.map((l) => [l.id, l]));
  return {
    async listLists() {
      return lists.map(({ id, name, faction, points }) => ({ id, name, faction, points }));
    },
    async getList(id) {
      const list = map.get(id);
      if (!list) throw new Error(`unknown list ${id}`);
      // Deep clone so callers don't mutate the sample data through their copy.
      return structuredClone(list);
    },
  };
};

export interface DeploymentParams {
  boardWidthIn: number;
  boardHeightIn: number;
  side: "blue" | "red";
  /** distance from the deployment edge (default 6") */
  marginIn?: number;
  /** vertical (along-the-edge) gap target (default 1") */
  gapIn?: number;
}

interface DeployItem {
  unit: RosterUnit;
  baseSize: BaseSize;
}

const expandUnits = (list: RosterList): DeployItem[] => {
  const out: DeployItem[] = [];
  for (const u of list.units) {
    const base: BaseSize = u.baseSize ?? "32mm-round";
    out.push({ unit: u, baseSize: base });
  }
  return out;
};

const fallbackBaseFor = (u: RosterUnit): BaseSize => u.baseSize ?? "32mm-round";

/**
 * Compute one token per unit, laid out along the player's deployment edge in
 * row-major order. Blue deploys along the top, red along the bottom. Wide
 * lists wrap to additional rows further from the edge.
 */
export const deployListToTokens = (
  list: RosterList,
  boardId: string,
  params: DeploymentParams,
): Token[] => {
  const margin = params.marginIn ?? 6;
  const gap = params.gapIn ?? 1;
  const items = expandUnits(list);
  if (items.length === 0) return [];

  const usableWidth = Math.max(1, params.boardWidthIn - margin * 2);
  const tokens: Token[] = [];

  let cursorX = margin;
  let rowOffset = 0;
  let rowMaxHeight = 0;

  const placeAt = (
    item: DeployItem,
    pos: Vec2,
  ): Token => ({
    id: ulid(),
    boardId,
    position: pos,
    rotation: 0,
    baseSize: item.baseSize,
    faction: list.faction as Faction,
    unitName: item.unit.name,
    side: params.side,
    movement: item.unit.movement,
    toughness: item.unit.toughness,
    save: item.unit.save,
    wounds: item.unit.wounds,
    label: item.unit.models > 1 ? `${item.unit.name} (×${item.unit.models})` : undefined,
  });

  for (const item of items) {
    const base = BASE_SIZE_IN[fallbackBaseFor(item.unit)];
    if (cursorX + base.w > params.boardWidthIn - margin) {
      // wrap row
      cursorX = margin;
      rowOffset += rowMaxHeight + gap;
      rowMaxHeight = 0;
    }
    const xCentre = cursorX + base.w / 2;
    const distanceFromEdge = margin + rowOffset + base.h / 2;
    const yCentre =
      params.side === "blue"
        ? distanceFromEdge
        : params.boardHeightIn - distanceFromEdge;

    const clamped = clampToBoard(
      { x: xCentre, y: yCentre },
      params.boardWidthIn,
      params.boardHeightIn,
      base.w / 2,
      base.h / 2,
    );
    tokens.push(placeAt(item, clamped));
    cursorX += base.w + gap;
    rowMaxHeight = Math.max(rowMaxHeight, base.h);

    // Don't push past usable width even if the next iteration won't wrap.
    if (cursorX - margin > usableWidth) {
      cursorX = margin;
      rowOffset += rowMaxHeight + gap;
      rowMaxHeight = 0;
    }
  }

  return tokens;
};

import { z } from "zod";
import type { BoardConfig, Terrain, Token } from "@/types/board";

/**
 * Wire protocol for the BattleTable real-time multiplayer relay.
 *
 * The model is intentionally minimal: each peer broadcasts the full
 * canvas state on every change (debounced upstream) and last-write-wins.
 * No CRDT, no operational transformation. For two collaborators planning
 * a deployment together this is plenty; for more sophisticated use the
 * protocol can be extended without breaking peers that don't understand
 * the new message types (unknown types are ignored).
 *
 * Background images are deliberately excluded from sync — each peer
 * loads its own photo locally to keep payloads small.
 *
 * Schema strictness: enum-typed fields (faction, baseSize, terrain kind…)
 * are accepted as bare strings so a peer running a future edition with
 * new factions or terrain kinds is not rejected by an older peer. The
 * structural fields (id, position, polygon, …) are checked exactly so a
 * malformed payload never lands in the canvas store.
 */

export const SYNC_PROTOCOL_VERSION = 1;

const Vec2Schema = z.object({ x: z.number(), y: z.number() });

// Schemas use Zod's default `.strip()` behaviour: structural fields are
// validated, unknown fields are silently dropped. That keeps the wire
// surface predictable — a future edition adding a new optional field
// won't accidentally smuggle data into older clients' canvas store.
const TokenSchema = z.object({
  id: z.string(),
  boardId: z.string(),
  position: Vec2Schema,
  rotation: z.number(),
  baseSize: z.string(),
  faction: z.string(),
  unitName: z.string(),
  side: z.string(),
  modelName: z.string().optional(),
  color: z.string().optional(),
  movement: z.number().optional(),
  toughness: z.number().optional(),
  save: z.number().optional(),
  wounds: z.number().optional(),
  weaponRange: z.number().optional(),
  label: z.string().optional(),
});

const TerrainSchema = z.object({
  id: z.string(),
  boardId: z.string(),
  kind: z.string(),
  polygon: z.array(Vec2Schema),
  position: Vec2Schema,
  rotation: z.number(),
  heightTier: z.number(),
  blocksLos: z.boolean(),
  providesCover: z.boolean(),
  fillColor: z.string().optional(),
  strokeColor: z.string().optional(),
  label: z.string().optional(),
});

const BoardConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  size: z.string(),
  widthIn: z.number(),
  heightIn: z.number(),
  pxPerInch: z.number(),
  gridInches: z.number(),
  // Optional so 10ed-saved configs roundtripping through an 11ed peer
  // still validate; loadBoard backfills the default.
  rulesEdition: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
});

export const StatePayloadSchema = z.object({
  v: z.literal(SYNC_PROTOCOL_VERSION),
  config: BoardConfigSchema,
  tokens: z.array(TokenSchema),
  terrain: z.array(TerrainSchema),
});

export const StateMessageSchema = z.object({
  type: z.literal("state"),
  /** Lamport-style monotonic counter local to the sender. */
  seq: z.number().int().nonnegative(),
  senderId: z.string(),
  payload: StatePayloadSchema,
});

export const HelloMessageSchema = z.object({
  type: z.literal("hello"),
  senderId: z.string(),
  displayName: z.string().max(40),
});

export const PresenceMessageSchema = z.object({
  type: z.literal("presence"),
  /** Server-broadcast list of currently-connected peers in the room. */
  peers: z.array(
    z.object({
      id: z.string(),
      displayName: z.string(),
    }),
  ),
});

export const ChatMessageSchema = z.object({
  type: z.literal("chat"),
  senderId: z.string(),
  text: z.string().max(500),
  at: z.number().int(),
});

export const SyncMessageSchema = z.discriminatedUnion("type", [
  HelloMessageSchema,
  StateMessageSchema,
  PresenceMessageSchema,
  ChatMessageSchema,
]);

export type StatePayload = z.infer<typeof StatePayloadSchema>;
export type StateMessage = z.infer<typeof StateMessageSchema>;
export type HelloMessage = z.infer<typeof HelloMessageSchema>;
export type PresenceMessage = z.infer<typeof PresenceMessageSchema>;
export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type SyncMessage = z.infer<typeof SyncMessageSchema>;

export const encodeMessage = (msg: SyncMessage): string => JSON.stringify(msg);

export const decodeMessage = (raw: string): SyncMessage | null => {
  try {
    const parsed = JSON.parse(raw);
    const result = SyncMessageSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
};

export const buildStateMessage = (
  senderId: string,
  seq: number,
  config: BoardConfig,
  tokens: Token[],
  terrain: Terrain[],
): StateMessage => ({
  type: "state",
  seq,
  senderId,
  payload: {
    v: SYNC_PROTOCOL_VERSION,
    config,
    tokens,
    terrain,
  },
});

/**
 * Final structural check on a state payload before handing it to the canvas
 * store. Re-runs the schema so callers that bypass `decodeMessage` (tests,
 * future transports) get the same guarantees.
 *
 * Accepts `unknown` rather than the typed `StatePayload` because the value
 * may come from JSON.parse before any schema has run.
 */
export const acceptStatePayload = (
  payload: unknown,
): { config: BoardConfig; tokens: Token[]; terrain: Terrain[] } | null => {
  const result = StatePayloadSchema.safeParse(payload);
  if (!result.success) return null;
  return {
    config: result.data.config as BoardConfig,
    tokens: result.data.tokens as Token[],
    terrain: result.data.terrain as Terrain[],
  };
};

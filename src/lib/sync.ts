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
 */

export const SYNC_PROTOCOL_VERSION = 1;

const TokenSchema = z.unknown(); // structural validation happens elsewhere
const TerrainSchema = z.unknown();
const BoardConfigSchema = z.unknown();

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
 * Validate a wire payload against the structural shape we expect.
 * Returns the typed config/tokens/terrain or null if the payload is malformed.
 */
export const acceptStatePayload = (
  payload: StatePayload,
): { config: BoardConfig; tokens: Token[]; terrain: Terrain[] } | null => {
  if (payload.v !== SYNC_PROTOCOL_VERSION) return null;
  if (typeof payload.config !== "object" || payload.config == null) return null;
  if (!Array.isArray(payload.tokens) || !Array.isArray(payload.terrain)) return null;
  return {
    config: payload.config as BoardConfig,
    tokens: payload.tokens as Token[],
    terrain: payload.terrain as Terrain[],
  };
};

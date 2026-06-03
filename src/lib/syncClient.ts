import {
  acceptStatePayload,
  buildStateMessage,
  decodeMessage,
  encodeMessage,
  type SyncMessage,
} from "./sync";
import { useCanvasStore } from "@/store/canvasStore";
import { useSyncStore } from "@/store/syncStore";

const OUTBOUND_DEBOUNCE_MS = 250;
const RECONNECT_INITIAL_MS = 1000;
const RECONNECT_MAX_MS = 15000;

interface ConnectionHandle {
  socket: WebSocket;
  url: string;
  unsubscribeCanvas: () => void;
  outboundTimer: number | null;
  /** Cleared on `disconnect()`. */
  alive: boolean;
}

// Module-level singletons: BattleTable supports exactly one active sync
// connection at a time. If concurrent rooms in a single tab are ever a
// requirement, this state needs to move onto the handle and these globals
// need to become a Map keyed by handle id.
let active: ConnectionHandle | null = null;
let reconnectDelayMs = RECONNECT_INITIAL_MS;
let intentionalDisconnect = false;
/**
 * The URL the user most recently asked to connect to. Used by reconnect
 * timers to verify they're still relevant — if the user disconnected and
 * reconnected to a different room, the stale timer must not resurrect the
 * old URL.
 */
let activeUrl: string | null = null;

const sendOnce = (socket: WebSocket, msg: SyncMessage) => {
  if (socket.readyState !== WebSocket.OPEN) return;
  socket.send(encodeMessage(msg));
};

const scheduleOutbound = (handle: ConnectionHandle) => {
  if (!handle.alive) return;
  if (handle.outboundTimer != null) return;
  handle.outboundTimer = window.setTimeout(() => {
    handle.outboundTimer = null;
    if (!handle.alive) return;
    if (handle.socket.readyState !== WebSocket.OPEN) return;
    const syncState = useSyncStore.getState();
    const canvasState = useCanvasStore.getState();
    const seq = syncState.bumpOutboundSeq();
    sendOnce(
      handle.socket,
      buildStateMessage(
        syncState.selfId,
        seq,
        canvasState.boardConfig,
        canvasState.tokens,
        canvasState.terrain,
      ),
    );
  }, OUTBOUND_DEBOUNCE_MS);
};

const subscribeToCanvasState = (handle: ConnectionHandle): (() => void) => {
  // Subscribe to history bumps. Two gates:
  //   1. Skip when the change came from an inbound remote message — otherwise
  //      each peer echoes the state back and seqs climb forever. This check
  //      runs at SUBSCRIBE time, not at TIMER time, because applyingRemote is
  //      cleared in a microtask before the 250 ms debounce fires.
  //   2. Skip when the historyIndex AND lastHistoryTimestamp both match prev
  //      — bursts that collapse via pushHistoryGrouped keep historyIndex
  //      stable but bump the timestamp.
  return useCanvasStore.subscribe((s, prev) => {
    if (
      s.historyIndex === prev.historyIndex &&
      s.lastHistoryTimestamp === prev.lastHistoryTimestamp
    ) {
      return;
    }
    if (useSyncStore.getState().applyingRemote) return;
    scheduleOutbound(handle);
  });
};

const handleIncoming = (raw: string) => {
  const msg = decodeMessage(raw);
  if (!msg) return;
  const sync = useSyncStore.getState();
  if (msg.type === "presence") {
    sync.setPeers(msg.peers);
    return;
  }
  if (msg.type === "state") {
    if (msg.senderId === sync.selfId) return; // own echo
    const accepted = acceptStatePayload(msg.payload);
    if (!accepted) return;
    if (!sync.recordInboundSeq(msg.senderId, msg.seq)) return;
    sync.setApplyingRemote(true);
    try {
      useCanvasStore.getState().loadBoard(accepted.config, accepted.tokens, accepted.terrain);
    } finally {
      // loadBoard pushes one history entry; release the suppression flag after
      // the microtask so the outbound subscriber doesn't re-broadcast it.
      queueMicrotask(() => sync.setApplyingRemote(false));
    }
    return;
  }
  // hello / chat — no-op for now (presence handles the visible state)
};

const scheduleReconnect = (url: string) => {
  if (intentionalDisconnect) return;
  const delay = reconnectDelayMs;
  reconnectDelayMs = Math.min(reconnectDelayMs * 2, RECONNECT_MAX_MS);
  window.setTimeout(() => {
    if (intentionalDisconnect) return;
    // The user may have disconnected then reconnected to a different room
    // while we waited — only resurrect this URL if it's still the one in use.
    if (activeUrl !== null && activeUrl !== url) return;
    connect(url, useSyncStore.getState().displayName).catch(() => {
      // surfaced via setStatus inside connect()
    });
  }, delay);
};

export const connect = async (url: string, displayName: string): Promise<void> => {
  disconnect(); // ensure single connection
  intentionalDisconnect = false;
  activeUrl = url;
  const sync = useSyncStore.getState();
  sync.setDisplayName(displayName);
  sync.setLastUrl(url);
  sync.setStatus("connecting");

  let socket: WebSocket;
  try {
    socket = new WebSocket(url);
  } catch (e) {
    sync.setStatus("error", e instanceof Error ? e.message : String(e));
    return;
  }

  const handle: ConnectionHandle = {
    socket,
    url,
    unsubscribeCanvas: () => {},
    outboundTimer: null,
    alive: true,
  };
  active = handle;
  handle.unsubscribeCanvas = subscribeToCanvasState(handle);

  socket.addEventListener("open", () => {
    if (!handle.alive) return;
    reconnectDelayMs = RECONNECT_INITIAL_MS;
    useSyncStore.getState().setStatus("connected");
    sendOnce(socket, {
      type: "hello",
      senderId: useSyncStore.getState().selfId,
      displayName: useSyncStore.getState().displayName,
    });
    // Send our current state right away so a freshly joined peer catches up.
    scheduleOutbound(handle);
  });
  socket.addEventListener("message", (e) => {
    if (typeof e.data === "string") handleIncoming(e.data);
  });
  socket.addEventListener("close", () => {
    if (!handle.alive) return;
    teardown(handle);
    useSyncStore.getState().setStatus("disconnected");
    scheduleReconnect(url);
  });
  socket.addEventListener("error", () => {
    if (!handle.alive) return;
    useSyncStore.getState().setStatus("error", "WebSocket error");
  });
};

const teardown = (handle: ConnectionHandle) => {
  handle.alive = false;
  if (handle.outboundTimer != null) window.clearTimeout(handle.outboundTimer);
  handle.unsubscribeCanvas();
  if (active === handle) active = null;
};

export const disconnect = (): void => {
  intentionalDisconnect = true;
  activeUrl = null;
  if (!active) return;
  const handle = active;
  try {
    handle.socket.close();
  } catch {
    // ignore
  }
  teardown(handle);
  useSyncStore.getState().reset();
};

export const isConnected = (): boolean =>
  active != null && active.socket.readyState === WebSocket.OPEN;

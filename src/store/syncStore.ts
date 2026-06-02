import { create } from "zustand";
import { ulid } from "ulid";

export type SyncStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "error";

export interface SyncPeer {
  id: string;
  displayName: string;
}

export interface SyncStore {
  status: SyncStatus;
  errorMessage: string | null;
  /** Last URL used; surfaces in the UI even after disconnect. */
  lastUrl: string;
  /** Stable identifier for this client across reconnects. */
  selfId: string;
  displayName: string;
  peers: SyncPeer[];
  /** Monotonic per-sender counter so peers can dedupe out-of-order messages. */
  outboundSeq: number;
  /** Last seq we accepted *per sender*, so we ignore stale state from a peer. */
  inboundSeq: Record<string, number>;
  /** True while we're applying a remote payload — used to suppress echo loops. */
  applyingRemote: boolean;

  setStatus: (status: SyncStatus, error?: string | null) => void;
  setLastUrl: (url: string) => void;
  setDisplayName: (name: string) => void;
  setPeers: (peers: SyncPeer[]) => void;
  bumpOutboundSeq: () => number;
  recordInboundSeq: (senderId: string, seq: number) => boolean;
  setApplyingRemote: (v: boolean) => void;
  reset: () => void;
}

const defaultDisplayName = (): string => `Player-${Math.floor(Math.random() * 1000)}`;

export const useSyncStore = create<SyncStore>((set, get) => ({
  status: "disconnected",
  errorMessage: null,
  lastUrl: "",
  selfId: ulid(),
  displayName: defaultDisplayName(),
  peers: [],
  outboundSeq: 0,
  inboundSeq: {},
  applyingRemote: false,

  setStatus: (status, error) =>
    set({ status, errorMessage: error ?? (status === "error" ? "unknown error" : null) }),
  setLastUrl: (lastUrl) => set({ lastUrl }),
  setDisplayName: (displayName) => set({ displayName }),
  setPeers: (peers) => set({ peers }),
  bumpOutboundSeq: () => {
    const next = get().outboundSeq + 1;
    set({ outboundSeq: next });
    return next;
  },
  recordInboundSeq: (senderId, seq) => {
    const current = get().inboundSeq[senderId] ?? -1;
    if (seq <= current) return false;
    set((s) => ({ inboundSeq: { ...s.inboundSeq, [senderId]: seq } }));
    return true;
  },
  setApplyingRemote: (applyingRemote) => set({ applyingRemote }),
  reset: () =>
    set({
      status: "disconnected",
      errorMessage: null,
      peers: [],
      inboundSeq: {},
      outboundSeq: 0,
      applyingRemote: false,
    }),
}));

import { beforeEach, describe, expect, it } from "vitest";
import { useSyncStore } from "../syncStore";

describe("syncStore", () => {
  beforeEach(() => {
    useSyncStore.getState().reset();
    useSyncStore.setState({ outboundSeq: 0, inboundSeq: {} });
  });

  it("bumpOutboundSeq is monotonically increasing", () => {
    expect(useSyncStore.getState().bumpOutboundSeq()).toBe(1);
    expect(useSyncStore.getState().bumpOutboundSeq()).toBe(2);
    expect(useSyncStore.getState().bumpOutboundSeq()).toBe(3);
  });

  it("recordInboundSeq accepts the first message and rejects stale ones", () => {
    expect(useSyncStore.getState().recordInboundSeq("peer-a", 5)).toBe(true);
    expect(useSyncStore.getState().recordInboundSeq("peer-a", 5)).toBe(false);
    expect(useSyncStore.getState().recordInboundSeq("peer-a", 4)).toBe(false);
    expect(useSyncStore.getState().recordInboundSeq("peer-a", 6)).toBe(true);
  });

  it("recordInboundSeq tracks each sender independently", () => {
    expect(useSyncStore.getState().recordInboundSeq("peer-a", 10)).toBe(true);
    expect(useSyncStore.getState().recordInboundSeq("peer-b", 1)).toBe(true);
    expect(useSyncStore.getState().recordInboundSeq("peer-a", 11)).toBe(true);
    expect(useSyncStore.getState().recordInboundSeq("peer-b", 1)).toBe(false);
  });

  it("setStatus to error populates the message field", () => {
    useSyncStore.getState().setStatus("error", "boom");
    expect(useSyncStore.getState().errorMessage).toBe("boom");
  });
});

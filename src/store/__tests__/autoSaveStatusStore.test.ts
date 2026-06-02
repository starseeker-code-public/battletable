import { beforeEach, describe, expect, it } from "vitest";
import { useAutoSaveStatusStore } from "../autoSaveStatusStore";

describe("autoSaveStatusStore", () => {
  beforeEach(() => {
    useAutoSaveStatusStore.getState().reset();
  });

  it("starts idle with no timestamp", () => {
    const s = useAutoSaveStatusStore.getState();
    expect(s.status).toBe("idle");
    expect(s.lastSavedAt).toBeNull();
    expect(s.lastSavedName).toBeNull();
    expect(s.errorMessage).toBeNull();
  });

  it("markSaving clears the error and sets status to saving", () => {
    useAutoSaveStatusStore.getState().markError("oops");
    useAutoSaveStatusStore.getState().markSaving();
    const s = useAutoSaveStatusStore.getState();
    expect(s.status).toBe("saving");
    expect(s.errorMessage).toBeNull();
  });

  it("markSaved records a timestamp and the name", () => {
    const before = Date.now();
    useAutoSaveStatusStore.getState().markSaved("My board");
    const s = useAutoSaveStatusStore.getState();
    expect(s.status).toBe("saved");
    expect(s.lastSavedAt).not.toBeNull();
    expect(s.lastSavedAt!).toBeGreaterThanOrEqual(before);
    expect(s.lastSavedName).toBe("My board");
  });

  it("markError records the message", () => {
    useAutoSaveStatusStore.getState().markError("quota exceeded");
    const s = useAutoSaveStatusStore.getState();
    expect(s.status).toBe("error");
    expect(s.errorMessage).toBe("quota exceeded");
  });

  it("reset clears everything", () => {
    useAutoSaveStatusStore.getState().markSaved("x");
    useAutoSaveStatusStore.getState().reset();
    const s = useAutoSaveStatusStore.getState();
    expect(s.status).toBe("idle");
    expect(s.lastSavedAt).toBeNull();
  });
});

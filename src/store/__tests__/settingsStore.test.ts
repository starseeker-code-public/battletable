import { beforeEach, describe, expect, it } from "vitest";
import { useSettingsStore } from "../settingsStore";

describe("settingsStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useSettingsStore.setState({
      rosterHost: "",
      rosterToken: "",
      useMockRoster: true,
      autoSaveEnabled: false,
      boardsSortKey: "recent",
    });
  });

  it("default boardsSortKey is 'recent'", () => {
    expect(useSettingsStore.getState().boardsSortKey).toBe("recent");
  });

  it("setBoardsSortKey mutates and the value sticks", () => {
    useSettingsStore.getState().setBoardsSortKey("name");
    expect(useSettingsStore.getState().boardsSortKey).toBe("name");
  });

  it("autoSaveEnabled flips on/off", () => {
    expect(useSettingsStore.getState().autoSaveEnabled).toBe(false);
    useSettingsStore.getState().setAutoSaveEnabled(true);
    expect(useSettingsStore.getState().autoSaveEnabled).toBe(true);
    useSettingsStore.getState().setAutoSaveEnabled(false);
    expect(useSettingsStore.getState().autoSaveEnabled).toBe(false);
  });
});

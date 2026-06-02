import { describe, expect, it } from "vitest";
import {
  DEFAULT_RULES_EDITION,
  EDITION_LABEL,
  RULES_EDITIONS,
  RULES_PROFILES,
  getRulesProfile,
} from "../rules";

describe("rules editions", () => {
  it("ships profiles for every declared edition", () => {
    for (const ed of RULES_EDITIONS) {
      expect(RULES_PROFILES[ed]).toBeDefined();
      expect(EDITION_LABEL[ed]).toBeTruthy();
    }
  });

  it("default edition is 10ed and produces the canonical 10ed constants", () => {
    expect(DEFAULT_RULES_EDITION).toBe("10ed");
    const profile = RULES_PROFILES["10ed"];
    expect(profile.objectiveControlRadiusIn).toBe(3);
    expect(profile.deepStrikeExclusionIn).toBe(9);
    expect(profile.chargeMaxIn).toBe(12);
    expect(profile.chargeTypicalIn).toBe(6);
    expect(profile.losSampleCount).toBe(9);
  });

  it("getRulesProfile falls back to the default edition for undefined input", () => {
    const profile = getRulesProfile(undefined);
    expect(profile).toEqual(RULES_PROFILES[DEFAULT_RULES_EDITION]);
  });

  it("11ed profile is present (placeholder is fine, just not missing)", () => {
    const profile = RULES_PROFILES["11ed"];
    expect(profile).toBeDefined();
    expect(profile.objectiveControlRadiusIn).toBeGreaterThan(0);
    expect(profile.deepStrikeExclusionIn).toBeGreaterThan(0);
  });
});

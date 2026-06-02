/**
 * Edition-keyed rule constants. Centralising the magic numbers here means
 * when 11th edition publishes, only this file (plus the layout / mission
 * data files) needs to change.
 *
 * Currently the 11th-edition values match 10th edition since GW hasn't
 * published a new ruleset. Update the `"11ed"` block as the rules drop.
 */

export type RulesEdition = "10ed" | "11ed";

export const RULES_EDITIONS: RulesEdition[] = ["10ed", "11ed"];

export interface RulesProfile {
  /** Distance in inches from which a unit controls an objective marker. */
  objectiveControlRadiusIn: number;
  /** Reinforcement-arrival exclusion zone around enemy models. */
  deepStrikeExclusionIn: number;
  /** Typical charge distance shown around selected tokens. */
  chargeTypicalIn: number;
  /** Maximum charge distance (post-Advance + average roll) shown around tokens. */
  chargeMaxIn: number;
  /**
   * Number of perimeter samples per token for the base-to-base LOS algorithm.
   * 10ed uses 9, giving 81 ray pairs. If 11ed changes the LOS rule
   * fundamentally (e.g. silhouette-based), this constant alone won't
   * suffice — see src/lib/los.ts.
   */
  losSampleCount: number;
}

export const RULES_PROFILES: Record<RulesEdition, RulesProfile> = {
  "10ed": {
    objectiveControlRadiusIn: 3,
    deepStrikeExclusionIn: 9,
    chargeTypicalIn: 6,
    chargeMaxIn: 12,
    losSampleCount: 9,
  },
  // PLACEHOLDER — update when GW publishes 11ed.
  "11ed": {
    objectiveControlRadiusIn: 3,
    deepStrikeExclusionIn: 9,
    chargeTypicalIn: 6,
    chargeMaxIn: 12,
    losSampleCount: 9,
  },
};

export const DEFAULT_RULES_EDITION: RulesEdition = "10ed";

export const EDITION_LABEL: Record<RulesEdition, string> = {
  "10ed": "10th edition",
  "11ed": "11th edition (placeholder)",
};

export const getRulesProfile = (edition: RulesEdition | undefined): RulesProfile =>
  RULES_PROFILES[edition ?? DEFAULT_RULES_EDITION];

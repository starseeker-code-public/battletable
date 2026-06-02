import type { Terrain, Token } from "@/types/board";
import { computeLos, type LosResult } from "./los";
import { vDistance } from "./geometry";
import { BASE_SIZE_IN } from "@/types/board";

export type TargetingStatus =
  | "clear" // in LOS + range
  | "partial-los" // partially visible, in range
  | "out-of-los" // hidden, in range
  | "out-of-range" // any LOS, but past weapon range
  | "ally"; // same side, never a target

export interface TargetingResult {
  target: Token;
  /** Centre-to-centre distance minus combined base radii (rough base-to-base). */
  distanceIn: number;
  los: LosResult | null;
  status: TargetingStatus;
}

const baseRadius = (token: Token): number => {
  const b = BASE_SIZE_IN[token.baseSize];
  // Average of width/height halves — close enough for range estimation.
  return (b.w + b.h) / 4;
};

/** Estimate base-to-base distance in inches (clamped at 0). */
export const baseToBaseDistance = (a: Token, b: Token): number => {
  const centreDist = vDistance(a.position, b.position);
  return Math.max(0, centreDist - baseRadius(a) - baseRadius(b));
};

/**
 * For each enemy token, compute whether the shooter can see and hit it given
 * a weapon-range value (default 24" if the shooter doesn't have one set).
 */
export const computeTargeting = (
  shooter: Token,
  tokens: Token[],
  terrain: Terrain[],
): TargetingResult[] => {
  const range = shooter.weaponRange ?? 24;
  const results: TargetingResult[] = [];
  for (const t of tokens) {
    if (t.id === shooter.id) continue;
    if (t.side === shooter.side) {
      results.push({ target: t, distanceIn: baseToBaseDistance(shooter, t), los: null, status: "ally" });
      continue;
    }
    const distance = baseToBaseDistance(shooter, t);
    if (distance > range) {
      results.push({ target: t, distanceIn: distance, los: null, status: "out-of-range" });
      continue;
    }
    const los = computeLos(shooter, t, terrain);
    let status: TargetingStatus;
    if (los.status === "hidden") status = "out-of-los";
    else if (los.status === "partially-visible") status = "partial-los";
    else status = "clear";
    results.push({ target: t, distanceIn: distance, los, status });
  }
  return results;
};

export interface TargetingSummary {
  total: number;
  clear: number;
  partial: number;
  outOfLos: number;
  outOfRange: number;
}

export const summariseTargeting = (results: TargetingResult[]): TargetingSummary => {
  let clear = 0,
    partial = 0,
    outOfLos = 0,
    outOfRange = 0;
  for (const r of results) {
    if (r.status === "clear") clear++;
    else if (r.status === "partial-los") partial++;
    else if (r.status === "out-of-los") outOfLos++;
    else if (r.status === "out-of-range") outOfRange++;
  }
  return {
    total: clear + partial + outOfLos + outOfRange,
    clear,
    partial,
    outOfLos,
    outOfRange,
  };
};

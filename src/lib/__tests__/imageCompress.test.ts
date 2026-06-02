import { describe, expect, it } from "vitest";
import {
  computeTargetDimensions,
  dataUrlByteSize,
  DEFAULT_MAX_LONG_EDGE_PX,
} from "../imageCompress";

describe("computeTargetDimensions", () => {
  it("returns the source dimensions unchanged when within the cap", () => {
    expect(computeTargetDimensions(1024, 768, 2048)).toEqual({
      width: 1024,
      height: 768,
      scale: 1,
    });
  });

  it("downscales the longer edge to the cap and scales the other proportionally", () => {
    const t = computeTargetDimensions(4096, 3072, 2048);
    expect(t.width).toBe(2048);
    expect(t.height).toBe(1536); // 3072 / 2
    expect(t.scale).toBeCloseTo(0.5);
  });

  it("respects the longer edge being the second dimension", () => {
    const t = computeTargetDimensions(1500, 4000, 2000);
    expect(t.height).toBe(2000);
    expect(t.width).toBe(750); // 1500 * 2000/4000
  });

  it("default long-edge cap is sensible for photo overlays", () => {
    expect(DEFAULT_MAX_LONG_EDGE_PX).toBeGreaterThanOrEqual(1024);
    expect(DEFAULT_MAX_LONG_EDGE_PX).toBeLessThanOrEqual(4096);
  });
});

describe("dataUrlByteSize", () => {
  it("returns the byte size of an empty base64 string", () => {
    expect(dataUrlByteSize("data:image/png;base64,")).toBe(0);
  });

  it("decodes single padding correctly", () => {
    // "Man" → "TWFu" (no padding) → 3 bytes
    expect(dataUrlByteSize("data:application/octet-stream;base64,TWFu")).toBe(3);
    // "Ma" → "TWE=" (one =) → 2 bytes
    expect(dataUrlByteSize("data:application/octet-stream;base64,TWE=")).toBe(2);
    // "M" → "TQ==" (two =) → 1 byte
    expect(dataUrlByteSize("data:application/octet-stream;base64,TQ==")).toBe(1);
  });

  it("returns 0 for a malformed input (no comma)", () => {
    expect(dataUrlByteSize("not a data url")).toBe(0);
  });
});

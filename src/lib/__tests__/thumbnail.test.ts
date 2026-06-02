import { describe, expect, it } from "vitest";
import { placeholderThumbnail, stageThumbnail } from "../thumbnail";

describe("thumbnail", () => {
  it("returns null when no stage is provided", () => {
    expect(stageThumbnail(null)).toBeNull();
  });

  it("placeholderThumbnail is a valid data url", () => {
    expect(placeholderThumbnail()).toMatch(/^data:image\/png;base64,/);
  });
});

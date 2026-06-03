import { describe, expect, it } from "vitest";
import { resolveAutoTheme, resolveTheme } from "../uiTheme";

const at = (h: number, m = 0): Date => {
  const d = new Date(2026, 0, 1, h, m, 0, 0);
  return d;
};

describe("resolveAutoTheme", () => {
  it("returns light for the daytime midpoint", () => {
    expect(resolveAutoTheme(at(13, 0))).toBe("light");
  });

  it("returns dark for the small hours of the morning", () => {
    expect(resolveAutoTheme(at(2, 15))).toBe("dark");
  });

  it("returns dark for late evening", () => {
    expect(resolveAutoTheme(at(22, 0))).toBe("dark");
  });

  it("is light at the inclusive start boundary 08:30", () => {
    expect(resolveAutoTheme(at(8, 30))).toBe("light");
  });

  it("is still dark one minute before the start at 08:29", () => {
    expect(resolveAutoTheme(at(8, 29))).toBe("dark");
  });

  it("is dark at the exclusive end boundary 19:30", () => {
    expect(resolveAutoTheme(at(19, 30))).toBe("dark");
  });

  it("is still light one minute before the end at 19:29", () => {
    expect(resolveAutoTheme(at(19, 29))).toBe("light");
  });
});

describe("resolveTheme", () => {
  it("passes through explicit dark / light unchanged", () => {
    expect(resolveTheme("dark", at(13, 0))).toBe("dark");
    expect(resolveTheme("light", at(3, 0))).toBe("light");
  });

  it("delegates to auto when mode is auto", () => {
    expect(resolveTheme("auto", at(10, 0))).toBe("light");
    expect(resolveTheme("auto", at(23, 0))).toBe("dark");
  });
});

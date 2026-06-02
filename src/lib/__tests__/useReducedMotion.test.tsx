import { describe, expect, it, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useReducedMotion } from "../useReducedMotion";

interface MockMQL {
  matches: boolean;
  listeners: Array<(e: MediaQueryListEvent) => void>;
  addEventListener: (type: "change", l: (e: MediaQueryListEvent) => void) => void;
  removeEventListener: (type: "change", l: (e: MediaQueryListEvent) => void) => void;
  // Older browsers
  addListener?: (l: (e: MediaQueryListEvent) => void) => void;
  removeListener?: (l: (e: MediaQueryListEvent) => void) => void;
}

const makeMql = (matches: boolean): MockMQL => {
  const listeners: Array<(e: MediaQueryListEvent) => void> = [];
  return {
    matches,
    listeners,
    addEventListener: (_type, l) => {
      listeners.push(l);
    },
    removeEventListener: (_type, l) => {
      const i = listeners.indexOf(l);
      if (i >= 0) listeners.splice(i, 1);
    },
  };
};

describe("useReducedMotion", () => {
  it("returns false when the media query is not matched", () => {
    const mql = makeMql(false);
    window.matchMedia = vi.fn(
      () => mql as unknown as MediaQueryList,
    ) as typeof window.matchMedia;
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });

  it("returns true when the media query is initially matched", () => {
    const mql = makeMql(true);
    window.matchMedia = vi.fn(
      () => mql as unknown as MediaQueryList,
    ) as typeof window.matchMedia;
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
  });

  it("updates when the OS preference changes", () => {
    const mql = makeMql(false);
    window.matchMedia = vi.fn(
      () => mql as unknown as MediaQueryList,
    ) as typeof window.matchMedia;
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
    act(() => {
      mql.matches = true;
      mql.listeners.forEach((l) =>
        l({ matches: true } as MediaQueryListEvent),
      );
    });
    expect(result.current).toBe(true);
  });
});

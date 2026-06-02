import "@testing-library/jest-dom";
// Provides IndexedDB to jsdom so Dexie can run inside vitest.
import "fake-indexeddb/auto";

if (typeof globalThis.ResizeObserver === "undefined") {
  class StubResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (globalThis as any).ResizeObserver = StubResizeObserver;
}

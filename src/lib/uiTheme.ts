import { useSettingsStore, type ThemeMode } from "@/store/settingsStore";

type ResolvedTheme = "dark" | "light";

/**
 * Auto mode: light during the day, dark in the evening. Boundaries are
 * inclusive at the start, exclusive at the end — 08:30 is light, 19:30 is
 * dark — so the transitions land on round half-hours.
 */
export const LIGHT_START_MINUTES = 8 * 60 + 30; // 08:30
export const LIGHT_END_MINUTES = 19 * 60 + 30; // 19:30

/** How often the auto resolver re-checks the wall clock. */
const AUTO_CHECK_INTERVAL_MS = 60_000;

export const resolveAutoTheme = (date: Date = new Date()): ResolvedTheme => {
  const minutes = date.getHours() * 60 + date.getMinutes();
  return minutes >= LIGHT_START_MINUTES && minutes < LIGHT_END_MINUTES
    ? "light"
    : "dark";
};

export const resolveTheme = (mode: ThemeMode, date?: Date): ResolvedTheme =>
  mode === "auto" ? resolveAutoTheme(date) : mode;

const applyTheme = (resolved: ResolvedTheme): void => {
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  // Hint the browser so form controls / scrollbars adopt the matching palette.
  root.style.colorScheme = resolved;
};

let autoTimer: number | null = null;
let lastApplied: ResolvedTheme | null = null;

const stopAutoTimer = (): void => {
  if (autoTimer != null) {
    window.clearInterval(autoTimer);
    autoTimer = null;
  }
};

const applyForMode = (mode: ThemeMode): void => {
  const resolved = resolveTheme(mode);
  if (resolved !== lastApplied) {
    applyTheme(resolved);
    lastApplied = resolved;
  }
};

const startAutoTimer = (): void => {
  stopAutoTimer();
  autoTimer = window.setInterval(() => {
    // Only the wall clock changes here — re-resolve and apply if it crossed
    // a boundary.
    if (useSettingsStore.getState().theme === "auto") {
      applyForMode("auto");
    }
  }, AUTO_CHECK_INTERVAL_MS);
};

/**
 * Apply the persisted theme on boot, then subscribe to changes so toggling
 * the Settings switch updates the chrome immediately. In auto mode, a
 * one-minute interval re-checks the wall clock and crosses the 08:30 /
 * 19:30 boundaries without needing a page reload. Safe to call once from
 * main.tsx — the subscription and timer live for the page session.
 */
export const initThemeSync = (): void => {
  const mode = useSettingsStore.getState().theme;
  applyForMode(mode);
  if (mode === "auto") startAutoTimer();

  useSettingsStore.subscribe((s, prev) => {
    if (s.theme === prev.theme) return;
    applyForMode(s.theme);
    if (s.theme === "auto") startAutoTimer();
    else stopAutoTimer();
  });
};

/** Test-only: stop the interval and forget the last-applied cache. */
export const __resetUiThemeForTests = (): void => {
  stopAutoTimer();
  lastApplied = null;
};

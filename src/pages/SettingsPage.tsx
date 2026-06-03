import { useMemo } from "react";
import { useSettingsStore } from "@/store/settingsStore";
import { validateRosterHost } from "@/lib/rosterApi";
import { AUTOSAVE_DEBOUNCE_MS, AUTOSAVE_DRAFT_NAME } from "@/lib/autoSave";

export const SettingsPage = () => {
  const rosterHost = useSettingsStore((s) => s.rosterHost);
  const rosterToken = useSettingsStore((s) => s.rosterToken);
  const useMockRoster = useSettingsStore((s) => s.useMockRoster);
  const autoSaveEnabled = useSettingsStore((s) => s.autoSaveEnabled);
  const theme = useSettingsStore((s) => s.theme);
  const setRosterHost = useSettingsStore((s) => s.setRosterHost);
  const setRosterToken = useSettingsStore((s) => s.setRosterToken);
  const setUseMockRoster = useSettingsStore((s) => s.setUseMockRoster);
  const setAutoSaveEnabled = useSettingsStore((s) => s.setAutoSaveEnabled);
  const setTheme = useSettingsStore((s) => s.setTheme);

  const hostError = useMemo(() => {
    if (rosterHost.trim() === "") return null;
    try {
      validateRosterHost(rosterHost);
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : String(e);
    }
  }, [rosterHost]);

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-6 text-slate-200">
      <h1 className="text-lg font-semibold">Settings</h1>

      <section className="space-y-2 rounded-md bg-slate-900/60 p-4 text-sm">
        <h2 className="text-sm font-semibold text-slate-100">Appearance</h2>
        <p className="text-xs text-slate-400">
          Auto (default) follows the local clock: light between 08:30 and 19:30,
          dark the rest of the day. Pin Dark or Light to opt out. The canvas
          itself keeps its colours either way.
        </p>
        <div
          role="radiogroup"
          aria-label="Theme"
          className="inline-flex overflow-hidden rounded-md ring-1 ring-slate-700"
        >
          <button
            type="button"
            role="radio"
            aria-checked={theme === "auto"}
            onClick={() => setTheme("auto")}
            title="Follow the local clock — light 08:30 to 19:30, dark otherwise"
            className={[
              "px-3 py-1 text-xs",
              theme === "auto"
                ? "bg-amber-500 text-slate-900"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700",
            ].join(" ")}
          >
            🕒 Auto
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={theme === "dark"}
            onClick={() => setTheme("dark")}
            title="Pin the chrome to dark mode"
            className={[
              "px-3 py-1 text-xs",
              theme === "dark"
                ? "bg-amber-500 text-slate-900"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700",
            ].join(" ")}
          >
            🌙 Dark
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={theme === "light"}
            onClick={() => setTheme("light")}
            title="Pin the chrome to light mode"
            className={[
              "px-3 py-1 text-xs",
              theme === "light"
                ? "bg-amber-500 text-slate-900"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700",
            ].join(" ")}
          >
            ☀ Light
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-3 min-[1080px]:grid-cols-2">
      <section className="space-y-3 rounded-md bg-slate-900/60 p-4 text-sm">
        <h2 className="text-sm font-semibold text-slate-100">PP4 Roster integration</h2>
        <p className="text-xs text-slate-400">
          Configure the host where PP4 Roster is served. Lists are fetched from{" "}
          <code className="rounded bg-slate-800 px-1">/api/lists?owner=me</code> on that
          host. Leave blank or check "use sample data" to test offline.
        </p>

        <label className="block">
          <span className="text-xs text-slate-400">Host</span>
          <input
            value={rosterHost}
            onChange={(e) => setRosterHost(e.target.value)}
            placeholder="https://roster.example.com"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className={[
              "mt-1 w-full rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 focus:ring-amber-400",
              hostError ? "ring-red-500" : "ring-slate-700",
            ].join(" ")}
          />
          {hostError ? (
            <span className="mt-1 block text-[11px] text-red-300">{hostError}</span>
          ) : null}
        </label>

        <label className="block">
          <span className="text-xs text-slate-400">
            Bearer token (optional — sent as <code>Authorization: Bearer …</code>)
          </span>
          <input
            type="password"
            value={rosterToken}
            onChange={(e) => setRosterToken(e.target.value)}
            placeholder="paste API token here"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700 focus:ring-amber-400"
          />
          <span className="mt-1 block text-[11px] text-slate-500">
            Without a token, the client sends cookies (<code>credentials: include</code>) so
            same-origin / SSO Roster deployments authenticate automatically.
          </span>
        </label>

        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={useMockRoster}
            onChange={(e) => setUseMockRoster(e.target.checked)}
            className="accent-amber-500"
          />
          Use sample data instead of calling Roster
        </label>
      </section>

      <section className="space-y-2 rounded-md bg-slate-900/60 p-4 text-sm">
        <h2 className="text-sm font-semibold text-slate-100">Auto-save</h2>
        <p className="text-xs text-slate-400">
          When enabled, BattleTable saves the canvas to IndexedDB about{" "}
          {Math.round(AUTOSAVE_DEBOUNCE_MS / 1000)} seconds after each change.
          If you've already saved or loaded a board it's updated in place;
          otherwise it creates a single shared draft named{" "}
          <code>{AUTOSAVE_DRAFT_NAME}</code> that subsequent edits keep
          updating until you explicitly save with a real name.
        </p>
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={autoSaveEnabled}
            onChange={(e) => setAutoSaveEnabled(e.target.checked)}
            className="accent-amber-500"
          />
          Auto-save changes
        </label>
      </section>

      <section className="rounded-md bg-slate-900/60 p-4 text-sm">
        <h2 className="text-sm font-semibold text-slate-100">Rules edition</h2>
        <p className="mt-1 text-xs text-slate-400">
          BattleTable supports per-board rules editions via the toolbar selector. Rule
          constants (objective control range, deep-strike exclusion, charge ranges, LOS
          sampling) are sourced from <code>src/data/rules.ts</code>. The 11th-edition entry
          is a placeholder copy of 10th — update those values as GW publishes the new
          ruleset. Boards saved under one edition keep their edition on reload.
        </p>
      </section>

      <section className="rounded-md bg-slate-900/60 p-4 text-sm">
        <h2 className="text-sm font-semibold text-slate-100">Offline / install</h2>
        <p className="mt-1 text-xs text-slate-400">
          BattleTable installs as a PWA — the service worker caches the app shell so it
          works at the FLGS with no Wi-Fi. To install on Chrome / Edge, click the
          install icon in the address bar; on iOS Safari, use Share &gt; Add to Home
          Screen.
        </p>
      </section>

      <section className="rounded-md bg-slate-900/60 p-4 text-sm">
        <h2 className="text-sm font-semibold text-slate-100">Cloudflare Pages deploy</h2>
        <p className="mt-1 text-xs text-slate-400">
          Static SPA. <code>npm run build</code> writes <code>dist/</code>; point
          Cloudflare Pages at it with build command <code>npm run build</code> and output
          directory <code>dist</code>. The <code>public/_redirects</code> file routes
          unknown paths back to <code>index.html</code> so React Router can handle them,
          and <code>public/_headers</code> sets long cache lifetimes on hashed assets +
          short cache on the HTML shell.
        </p>
      </section>

      <section className="rounded-md bg-slate-900/60 p-4 text-sm">
        <h2 className="text-sm font-semibold text-slate-100">Desktop build</h2>
        <p className="mt-1 text-xs text-slate-400">
          A Tauri 2 wrap is configured under <code>src-tauri/</code>. With the Rust
          toolchain installed, run <code>npm run tauri dev</code> for a hot-reloading
          window or <code>npm run tauri build</code> to produce a native installer.
        </p>
      </section>

      <section className="rounded-md bg-slate-900/60 p-4 text-sm">
        <h2 className="text-sm font-semibold text-slate-100">Keyboard shortcuts</h2>
        <ul className="mt-2 grid grid-cols-2 gap-y-1 text-xs text-slate-400">
          <li>
            <kbd className="rounded bg-slate-800 px-1">V</kbd> Select
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">T</kbd> Place token
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">R</kbd> Place terrain
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">M</kbd> Measure
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">L</kbd> Line of sight
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">S</kbd> What can shoot what
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">H</kbd> Pan
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">O</kbd> Mission dialog
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">P</kbd> Photo overlay
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">Del</kbd> Delete selection
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">Ctrl+Z</kbd> Undo
          </li>
          <li>
            <kbd className="rounded bg-slate-800 px-1">Ctrl+Shift+Z</kbd> Redo
          </li>
        </ul>
      </section>
      </div>
    </div>
  );
};

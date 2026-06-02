export const SettingsPage = () => {
  return (
    <div className="flex flex-1 flex-col gap-3 p-6 text-slate-200">
      <h1 className="text-lg font-semibold">Settings</h1>
      <p className="text-sm text-slate-400">
        Phase 1 keeps things minimal: tools live on the toolbar, the canvas state lives in this
        browser, and there is no backend. Phase 2 will introduce LOS, charge ranges, and PNG
        export.
      </p>
      <div className="rounded-md bg-slate-900/60 p-3 text-sm">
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
            <kbd className="rounded bg-slate-800 px-1">H</kbd> Pan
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
      </div>
    </div>
  );
};

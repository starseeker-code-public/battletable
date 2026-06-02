import { Dialog } from "./Dialog";

interface Props {
  open: boolean;
  onClose: () => void;
}

interface ToolEntry {
  shortcut: string;
  name: string;
  blurb: string;
}

const TOOLS: ToolEntry[] = [
  { shortcut: "V", name: "Select", blurb: "Click tokens / drag to move / drag empty space for a marquee." },
  { shortcut: "T", name: "Place token", blurb: "Pick faction + unit in the side panel; click to drop." },
  { shortcut: "R", name: "Place terrain", blurb: "Rectangle / circle / polygon / pick from the preset library." },
  { shortcut: "M", name: "Measure", blurb: "Drag from any point on the board to see the distance." },
  { shortcut: "L", name: "Line of sight", blurb: "Click two tokens — green rays are clear, red are blocked." },
  { shortcut: "S", name: "What can shoot what", blurb: "Pick a token, see every enemy in LOS and weapon range." },
  { shortcut: "H", name: "Pan", blurb: "Drag the canvas. Two-finger pinch also works on touch." },
];

const SHORTCUTS: Array<{ keys: string; action: string }> = [
  { keys: "Ctrl+Z", action: "Undo (bursts of placements collapse)" },
  { keys: "Ctrl+Shift+Z", action: "Redo" },
  { keys: "Del", action: "Delete selection" },
  { keys: "O", action: "Mission dialog (deployments + objectives)" },
  { keys: "P", action: "Photo overlay" },
];

export const OnboardingDialog = ({ open, onClose }: Props) => {
  return (
    <Dialog open={open} onClose={onClose} title="Welcome to BattleTable" widthClassName="w-[640px]">
      <div className="space-y-4 overflow-y-auto px-4 py-3 text-sm">
        <p className="text-xs text-slate-400">
          BattleTable is a planning + arbitration tool for Warhammer 40K. Drop tokens and
          terrain on a digital 60×44 board, settle line-of-sight arguments, and save
          layouts you've built. Nothing leaves your browser unless you turn on multiplayer.
        </p>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Toolbar
          </h3>
          <ul className="mt-2 space-y-1">
            {TOOLS.map((t) => (
              <li key={t.shortcut} className="flex items-baseline gap-2 text-xs">
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-amber-300">
                  {t.shortcut}
                </kbd>
                <span className="text-slate-200">{t.name}</span>
                <span className="text-slate-400">— {t.blurb}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Other shortcuts
          </h3>
          <ul className="mt-2 space-y-1">
            {SHORTCUTS.map((s) => (
              <li key={s.keys} className="flex items-baseline gap-2 text-xs">
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] text-amber-300">
                  {s.keys}
                </kbd>
                <span className="text-slate-400">{s.action}</span>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Tips
          </h3>
          <ul className="mt-2 list-inside list-disc space-y-1 text-xs text-slate-400">
            <li>
              <strong className="text-slate-200">Save</strong> writes to this browser's
              IndexedDB. Toggle auto-save in Settings to avoid losing work.
            </li>
            <li>
              <strong className="text-slate-200">Generate</strong> rolls a balanced
              battlefield or applies a GW Tournament Companion layout.
            </li>
            <li>
              <strong className="text-slate-200">Photo</strong> imports a snapshot of your
              physical board and calibrates inches against a known distance.
            </li>
            <li>
              You can install BattleTable as a PWA from the browser address bar for
              offline use at the FLGS.
            </li>
          </ul>
        </section>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-emerald-600 px-4 py-1 text-sm text-white hover:bg-emerald-500"
          >
            Got it
          </button>
        </div>
      </div>
    </Dialog>
  );
};

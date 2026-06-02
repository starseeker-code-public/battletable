import { useCanvasStore } from "@/store/canvasStore";
import { FACTION_NAMES } from "@/lib/theme";

export const TokenInspector = () => {
  const ids = useCanvasStore((s) => s.selectedTokenIds);
  const tokens = useCanvasStore((s) => s.tokens);
  const updateToken = useCanvasStore((s) => s.updateToken);
  const deleteTokens = useCanvasStore((s) => s.deleteTokens);
  const duplicateToken = useCanvasStore((s) => s.duplicateToken);
  const pushHistory = useCanvasStore((s) => s.pushHistory);
  const showChargeRange = useCanvasStore((s) => s.showChargeRange);
  const setShowChargeRange = useCanvasStore((s) => s.setShowChargeRange);

  if (ids.length === 0) return null;
  const token = tokens.find((t) => t.id === ids[0]);
  if (!token) return null;

  return (
    <div className="space-y-3 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Selected token
      </h3>
      <div className="rounded-md bg-slate-800/70 p-2">
        <div className="text-sm font-semibold text-slate-100">{token.unitName}</div>
        <div className="text-xs text-slate-400">{FACTION_NAMES[token.faction]}</div>
        <div className="mt-1 text-xs tabular-nums text-slate-300">
          M={token.movement ?? "?"}" · T={token.toughness ?? "?"} · Sv={token.save ?? "?"}+ · W=
          {token.wounds ?? "?"}
        </div>
        <div className="mt-1 text-[11px] tabular-nums text-slate-500">
          {token.position.x.toFixed(1)}", {token.position.y.toFixed(1)}" · {token.baseSize}
        </div>
      </div>

      <label className="block">
        <span className="text-xs text-slate-400">Label</span>
        <input
          value={token.label ?? ""}
          onChange={(e) => updateToken(token.id, { label: e.target.value || undefined })}
          onBlur={() => pushHistory()}
          className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 text-sm ring-1 ring-slate-700"
        />
      </label>

      <label className="block">
        <span className="text-xs text-slate-400">Weapon range (inches)</span>
        <input
          type="number"
          min={0}
          max={120}
          step={1}
          value={token.weaponRange ?? ""}
          placeholder="24"
          onChange={(e) => {
            const v = e.target.value;
            updateToken(token.id, {
              weaponRange: v === "" ? undefined : Number(v),
            });
          }}
          onBlur={() => pushHistory()}
          className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 text-sm ring-1 ring-slate-700"
        />
      </label>

      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={showChargeRange}
          onChange={(e) => setShowChargeRange(e.target.checked)}
          className="accent-amber-500"
        />
        Show charge range (6"/12")
      </label>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => duplicateToken(token.id)}
          className="flex-1 rounded-md bg-slate-700 px-2 py-1 text-xs hover:bg-slate-600"
        >
          Duplicate
        </button>
        <button
          type="button"
          onClick={() => deleteTokens([token.id])}
          className="flex-1 rounded-md bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-500"
        >
          Delete
        </button>
      </div>
    </div>
  );
};

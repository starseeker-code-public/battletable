import { useCanvasStore } from "@/store/canvasStore";
import { FACTION_NAMES } from "@/lib/theme";
import { FACTION_UNITS } from "@/data/factions";
import type { BaseSize, Faction, Side } from "@/types/board";

const BASE_OPTIONS: BaseSize[] = [
  "25mm-round",
  "32mm-round",
  "40mm-round",
  "60mm-oval",
  "75x42-oval",
  "100mm-round",
  "130mm-oval",
  "170x105-oval",
  "infantry-bar",
  "vehicle-bar",
];

const SIDES: Side[] = ["blue", "red"];

export const PlaceTokenForm = () => {
  const draft = useCanvasStore((s) => s.tokenDraft);
  const setDraft = useCanvasStore((s) => s.setTokenDraft);

  const units = FACTION_UNITS[draft.faction];

  return (
    <div className="space-y-3 text-sm">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
        Place token
      </h3>

      <label className="block">
        <span className="text-xs text-slate-400">Faction</span>
        <select
          value={draft.faction}
          onChange={(e) => {
            const faction = e.target.value as Faction;
            const first = FACTION_UNITS[faction][0];
            setDraft({
              faction,
              unitName: first.name,
              baseSize: first.baseSize,
              movement: first.movement,
              toughness: first.toughness,
              save: first.save,
              wounds: first.wounds,
            });
          }}
          className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 ring-1 ring-slate-700"
        >
          {Object.entries(FACTION_NAMES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-xs text-slate-400">Unit</span>
        <select
          value={draft.unitName}
          onChange={(e) => {
            const unit = units.find((u) => u.name === e.target.value);
            if (!unit) return;
            setDraft({
              unitName: unit.name,
              baseSize: unit.baseSize,
              movement: unit.movement,
              toughness: unit.toughness,
              save: unit.save,
              wounds: unit.wounds,
            });
          }}
          className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 ring-1 ring-slate-700"
        >
          {units.map((u) => (
            <option key={u.name} value={u.name}>
              {u.name}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="text-xs text-slate-400">Base</span>
        <select
          value={draft.baseSize}
          onChange={(e) => setDraft({ baseSize: e.target.value as BaseSize })}
          className="mt-1 w-full rounded-md bg-slate-800 px-2 py-1 ring-1 ring-slate-700"
        >
          {BASE_OPTIONS.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </label>

      <div>
        <span className="text-xs text-slate-400">Side</span>
        <div className="mt-1 flex gap-2">
          {SIDES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setDraft({ side: s })}
              className={[
                "flex-1 rounded-md px-2 py-1 text-xs uppercase tracking-wider",
                draft.side === s
                  ? s === "blue"
                    ? "bg-blue-600 text-white"
                    : "bg-red-600 text-white"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700",
              ].join(" ")}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2">
        <NumberField
          label="M"
          value={draft.movement}
          onChange={(v) => setDraft({ movement: v })}
        />
        <NumberField
          label="T"
          value={draft.toughness}
          onChange={(v) => setDraft({ toughness: v })}
        />
        <NumberField
          label="Sv"
          value={draft.save}
          onChange={(v) => setDraft({ save: v })}
        />
        <NumberField
          label="W"
          value={draft.wounds}
          onChange={(v) => setDraft({ wounds: v })}
        />
        <NumberField
          label="Rng"
          value={draft.weaponRange}
          onChange={(v) => setDraft({ weaponRange: v })}
        />
      </div>

      <p className="rounded-md bg-slate-800/60 px-2 py-1 text-xs text-slate-400">
        Click on the board to place. Switch to <strong>Select</strong> to drag and move.
      </p>
    </div>
  );
};

const NumberField = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
}) => (
  <label className="block">
    <span className="text-[10px] uppercase tracking-wider text-slate-500">{label}</span>
    <input
      type="number"
      value={value ?? ""}
      min={0}
      max={20}
      onChange={(e) => {
        const v = e.target.value;
        onChange(v === "" ? undefined : Number(v));
      }}
      className="mt-1 w-full rounded-md bg-slate-800 px-1.5 py-1 text-sm ring-1 ring-slate-700"
    />
  </label>
);

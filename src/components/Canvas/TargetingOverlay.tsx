import { Circle, Group, Line } from "react-konva";
import { BASE_SIZE_IN, type Token } from "@/types/board";
import type { TargetingResult } from "@/lib/targeting";

interface Props {
  shooter: Token;
  results: TargetingResult[];
  weaponRange: number;
  pxPerInch: number;
}

const STATUS_COLOR: Record<TargetingResult["status"], { stroke: string; fill: string }> = {
  clear: { stroke: "#22c55e", fill: "rgba(34, 197, 94, 0.18)" },
  "partial-los": { stroke: "#facc15", fill: "rgba(250, 204, 21, 0.18)" },
  "out-of-los": { stroke: "#ef4444", fill: "rgba(239, 68, 68, 0.18)" },
  "out-of-range": { stroke: "rgba(148, 163, 184, 0.6)", fill: "rgba(148, 163, 184, 0.06)" },
  ally: { stroke: "rgba(0,0,0,0)", fill: "rgba(0,0,0,0)" },
};

export const TargetingOverlay = ({ shooter, results, weaponRange, pxPerInch }: Props) => {
  const sx = shooter.position.x * pxPerInch;
  const sy = shooter.position.y * pxPerInch;
  return (
    <Group listening={false}>
      {/* Weapon range halo */}
      <Circle
        x={sx}
        y={sy}
        radius={weaponRange * pxPerInch}
        stroke="rgba(56, 189, 248, 0.55)"
        strokeWidth={1}
        dash={[8, 6]}
      />
      {results.map((r) => {
        if (r.status === "ally") return null;
        const tx = r.target.position.x * pxPerInch;
        const ty = r.target.position.y * pxPerInch;
        const base = BASE_SIZE_IN[r.target.baseSize];
        const rx = (base.w / 2 + 0.2) * pxPerInch;
        const ry = (base.h / 2 + 0.2) * pxPerInch;
        const radius = Math.max(rx, ry);
        const colors = STATUS_COLOR[r.status];
        return (
          <Group key={r.target.id}>
            <Circle
              x={tx}
              y={ty}
              radius={radius}
              stroke={colors.stroke}
              strokeWidth={2}
              fill={colors.fill}
            />
            {r.status === "clear" || r.status === "partial-los" ? (
              <Line
                points={[sx, sy, tx, ty]}
                stroke={
                  r.status === "clear" ? "rgba(34, 197, 94, 0.45)" : "rgba(250, 204, 21, 0.45)"
                }
                strokeWidth={1}
                dash={[4, 4]}
              />
            ) : null}
          </Group>
        );
      })}
    </Group>
  );
};

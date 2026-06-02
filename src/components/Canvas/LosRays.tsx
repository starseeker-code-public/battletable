import { Line, Group } from "react-konva";
import type { LosResult } from "@/lib/los";

interface Props {
  result: LosResult;
  pxPerInch: number;
}

export const LosRays = ({ result, pxPerInch }: Props) => {
  return (
    <Group listening={false}>
      {result.rays.map((r, i) => (
        <Line
          key={i}
          points={[
            r.from.x * pxPerInch,
            r.from.y * pxPerInch,
            r.to.x * pxPerInch,
            r.to.y * pxPerInch,
          ]}
          stroke={r.blocked ? "rgba(239, 68, 68, 0.55)" : "rgba(34, 197, 94, 0.55)"}
          strokeWidth={1}
        />
      ))}
    </Group>
  );
};

import { Circle, Group } from "react-konva";
import type { Token } from "@/types/board";

interface Props {
  token: Token;
  pxPerInch: number;
}

const CHARGE_MAX_IN = 12;
const CHARGE_TYPICAL_IN = 6;

export const ChargeRange = ({ token, pxPerInch }: Props) => {
  const cx = token.position.x * pxPerInch;
  const cy = token.position.y * pxPerInch;
  return (
    <Group listening={false}>
      <Circle
        x={cx}
        y={cy}
        radius={CHARGE_MAX_IN * pxPerInch}
        fill="rgba(250, 204, 21, 0.08)"
        stroke="rgba(250, 204, 21, 0.55)"
        strokeWidth={1}
        dash={[6, 4]}
      />
      <Circle
        x={cx}
        y={cy}
        radius={CHARGE_TYPICAL_IN * pxPerInch}
        fill="rgba(34, 197, 94, 0.08)"
        stroke="rgba(34, 197, 94, 0.7)"
        strokeWidth={1}
        dash={[4, 3]}
      />
    </Group>
  );
};

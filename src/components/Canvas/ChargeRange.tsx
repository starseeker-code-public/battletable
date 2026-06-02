import { Circle, Group } from "react-konva";
import type { Token } from "@/types/board";
import { getRulesProfile, type RulesEdition } from "@/data/rules";

interface Props {
  token: Token;
  pxPerInch: number;
  rulesEdition: RulesEdition;
}

export const ChargeRange = ({ token, pxPerInch, rulesEdition }: Props) => {
  const { chargeMaxIn, chargeTypicalIn } = getRulesProfile(rulesEdition);
  const cx = token.position.x * pxPerInch;
  const cy = token.position.y * pxPerInch;
  return (
    <Group listening={false}>
      <Circle
        x={cx}
        y={cy}
        radius={chargeMaxIn * pxPerInch}
        fill="rgba(250, 204, 21, 0.08)"
        stroke="rgba(250, 204, 21, 0.55)"
        strokeWidth={1}
        dash={[6, 4]}
      />
      <Circle
        x={cx}
        y={cy}
        radius={chargeTypicalIn * pxPerInch}
        fill="rgba(34, 197, 94, 0.08)"
        stroke="rgba(34, 197, 94, 0.7)"
        strokeWidth={1}
        dash={[4, 3]}
      />
    </Group>
  );
};

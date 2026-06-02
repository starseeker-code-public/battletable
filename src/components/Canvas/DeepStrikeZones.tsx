import { Circle, Group } from "react-konva";
import { BASE_SIZE_IN, type Token } from "@/types/board";
import { getRulesProfile, type RulesEdition } from "@/data/rules";

interface Props {
  tokens: Token[];
  /** "blue" means: show the zone around RED tokens (where blue can't deep-strike). */
  perspective: "blue" | "red";
  pxPerInch: number;
  rulesEdition: RulesEdition;
}

/**
 * 10th-edition Reinforcements rule: deep-striking units must arrive wholly
 * more than 9" from any enemy. Render a translucent red disc around every
 * enemy token (relative to the chosen perspective).
 */
export const DeepStrikeZones = ({
  tokens,
  perspective,
  pxPerInch,
  rulesEdition,
}: Props) => {
  const enemySide = perspective === "blue" ? "red" : "blue";
  const enemies = tokens.filter((t) => t.side === enemySide);
  const { deepStrikeExclusionIn } = getRulesProfile(rulesEdition);
  return (
    <Group listening={false}>
      {enemies.map((t) => {
        const base = BASE_SIZE_IN[t.baseSize];
        const baseRadius = (base.w + base.h) / 4;
        return (
          <Circle
            key={t.id}
            x={t.position.x * pxPerInch}
            y={t.position.y * pxPerInch}
            radius={(deepStrikeExclusionIn + baseRadius) * pxPerInch}
            fill="rgba(239, 68, 68, 0.07)"
            stroke="rgba(239, 68, 68, 0.55)"
            strokeWidth={1}
            dash={[5, 3]}
          />
        );
      })}
    </Group>
  );
};

import { Circle, Group } from "react-konva";
import type { Terrain } from "@/types/board";
import { getRulesProfile, type RulesEdition } from "@/data/rules";

interface Props {
  terrain: Terrain[];
  pxPerInch: number;
  rulesEdition: RulesEdition;
}

/**
 * 10th-edition objective-control range: a unit "controls" an objective marker
 * if at least one of its models is wholly within 3" of the marker. Render the
 * 3" disc around every objective on the board.
 */
export const ObjectiveRanges = ({ terrain, pxPerInch, rulesEdition }: Props) => {
  const objectives = terrain.filter((t) => t.kind === "objective-marker");
  const { objectiveControlRadiusIn } = getRulesProfile(rulesEdition);
  return (
    <Group listening={false}>
      {objectives.map((o) => (
        <Circle
          key={o.id}
          x={o.position.x * pxPerInch}
          y={o.position.y * pxPerInch}
          radius={objectiveControlRadiusIn * pxPerInch}
          fill="rgba(250, 204, 21, 0.06)"
          stroke="rgba(250, 204, 21, 0.5)"
          strokeWidth={1}
          dash={[3, 3]}
        />
      ))}
    </Group>
  );
};

import { Circle, Group } from "react-konva";
import type { Terrain } from "@/types/board";

const OBJECTIVE_CONTROL_RADIUS_IN = 3;

interface Props {
  terrain: Terrain[];
  pxPerInch: number;
}

/**
 * 10th-edition objective-control range: a unit "controls" an objective marker
 * if at least one of its models is wholly within 3" of the marker. Render the
 * 3" disc around every objective on the board.
 */
export const ObjectiveRanges = ({ terrain, pxPerInch }: Props) => {
  const objectives = terrain.filter((t) => t.kind === "objective-marker");
  return (
    <Group listening={false}>
      {objectives.map((o) => (
        <Circle
          key={o.id}
          x={o.position.x * pxPerInch}
          y={o.position.y * pxPerInch}
          radius={OBJECTIVE_CONTROL_RADIUS_IN * pxPerInch}
          fill="rgba(250, 204, 21, 0.06)"
          stroke="rgba(250, 204, 21, 0.5)"
          strokeWidth={1}
          dash={[3, 3]}
        />
      ))}
    </Group>
  );
};

import { Circle, Group, Line, Rect, Text } from "react-konva";
import type { Vec2 } from "@/types/board";
import { vDistance } from "@/lib/geometry";

interface Props {
  points: Vec2[];
  pxPerInch: number;
}

export const CalibrationMarkers = ({ points, pxPerInch }: Props) => {
  if (points.length === 0) return null;

  const labels = ["A", "B"];
  return (
    <Group listening={false}>
      {points.length === 2 ? (
        <>
          <Line
            points={[
              points[0].x * pxPerInch,
              points[0].y * pxPerInch,
              points[1].x * pxPerInch,
              points[1].y * pxPerInch,
            ]}
            stroke="#22d3ee"
            strokeWidth={2}
            dash={[4, 3]}
          />
          <ApparentDistanceLabel a={points[0]} b={points[1]} pxPerInch={pxPerInch} />
        </>
      ) : null}
      {points.map((p, i) => (
        <Group key={i} x={p.x * pxPerInch} y={p.y * pxPerInch}>
          <Circle radius={6} fill="#0e7490" stroke="#22d3ee" strokeWidth={2} />
          <Text
            text={labels[i] ?? `${i + 1}`}
            fontSize={10}
            fontStyle="bold"
            fill="#cffafe"
            offsetX={3}
            offsetY={5}
          />
        </Group>
      ))}
    </Group>
  );
};

const ApparentDistanceLabel = ({
  a,
  b,
  pxPerInch,
}: {
  a: Vec2;
  b: Vec2;
  pxPerInch: number;
}) => {
  const distance = vDistance(a, b);
  const midX = ((a.x + b.x) / 2) * pxPerInch;
  const midY = ((a.y + b.y) / 2) * pxPerInch;
  return (
    <Group>
      <Rect
        x={midX - 36}
        y={midY - 9}
        width={72}
        height={18}
        fill="rgba(15, 23, 42, 0.85)"
        cornerRadius={3}
      />
      <Text
        text={`now ${distance.toFixed(2)}"`}
        x={midX - 36}
        y={midY - 6}
        width={72}
        align="center"
        fontSize={11}
        fontStyle="bold"
        fill="#cffafe"
      />
    </Group>
  );
};

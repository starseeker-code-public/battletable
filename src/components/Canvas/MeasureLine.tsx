import { Group, Line, Rect, Text } from "react-konva";
import type { Vec2 } from "@/types/board";
import { vDistance } from "@/lib/geometry";

interface Props {
  start: Vec2;
  end: Vec2;
  pxPerInch: number;
  color?: string;
  maxLength?: number;
  label?: string;
}

export const MeasureLine = ({ start, end, pxPerInch, color, maxLength, label }: Props) => {
  const distance = vDistance(start, end);
  const overLimit = maxLength != null && distance > maxLength + 0.0001;
  const strokeColor = color ?? (overLimit ? "#ef4444" : "#facc15");

  const midX = ((start.x + end.x) / 2) * pxPerInch;
  const midY = ((start.y + end.y) / 2) * pxPerInch;

  const text = label ?? `${distance.toFixed(1)}"`;

  return (
    <Group listening={false}>
      <Line
        points={[
          start.x * pxPerInch,
          start.y * pxPerInch,
          end.x * pxPerInch,
          end.y * pxPerInch,
        ]}
        stroke={strokeColor}
        strokeWidth={2}
        dash={[6, 4]}
      />
      <Rect
        x={midX - 28}
        y={midY - 9}
        width={56}
        height={18}
        fill="rgba(15, 23, 42, 0.85)"
        cornerRadius={3}
      />
      <Text
        text={text}
        x={midX - 28}
        y={midY - 6}
        width={56}
        align="center"
        fontSize={11}
        fontStyle="bold"
        fill={overLimit ? "#fecaca" : "#fef9c3"}
      />
    </Group>
  );
};

import { Rect } from "react-konva";
import type { MarqueeRect } from "@/lib/marquee";

interface Props {
  rect: MarqueeRect;
  pxPerInch: number;
}

export const MarqueeBox = ({ rect, pxPerInch }: Props) => {
  const x = rect.x1 * pxPerInch;
  const y = rect.y1 * pxPerInch;
  const w = (rect.x2 - rect.x1) * pxPerInch;
  const h = (rect.y2 - rect.y1) * pxPerInch;
  return (
    <Rect
      x={x}
      y={y}
      width={w}
      height={h}
      stroke="rgba(56, 189, 248, 0.9)"
      strokeWidth={1}
      dash={[4, 3]}
      fill="rgba(56, 189, 248, 0.12)"
      listening={false}
    />
  );
};

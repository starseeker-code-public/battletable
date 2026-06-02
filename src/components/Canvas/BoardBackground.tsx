import { Rect } from "react-konva";

interface Props {
  widthPx: number;
  heightPx: number;
}

export const BoardBackground = ({ widthPx, heightPx }: Props) => {
  return (
    <>
      <Rect
        x={0}
        y={0}
        width={widthPx}
        height={heightPx}
        fill="#e7e1d3"
        listening={false}
      />
      <Rect
        x={0}
        y={0}
        width={widthPx}
        height={heightPx}
        stroke="#1f2937"
        strokeWidth={1.5}
        listening={false}
      />
    </>
  );
};

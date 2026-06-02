import { Line } from "react-konva";

interface Props {
  widthIn: number;
  heightIn: number;
  pxPerInch: number;
  gridInches: number;
  visible: boolean;
}

export const Grid = ({ widthIn, heightIn, pxPerInch, gridInches, visible }: Props) => {
  if (!visible) return null;
  const widthPx = widthIn * pxPerInch;
  const heightPx = heightIn * pxPerInch;
  const lines = [];
  for (let xi = gridInches; xi < widthIn; xi += gridInches) {
    const px = xi * pxPerInch;
    lines.push(
      <Line
        key={`v-${xi}`}
        points={[px, 0, px, heightPx]}
        stroke="#94a3b8"
        strokeWidth={0.5}
        opacity={0.55}
        listening={false}
      />,
    );
  }
  for (let yi = gridInches; yi < heightIn; yi += gridInches) {
    const py = yi * pxPerInch;
    lines.push(
      <Line
        key={`h-${yi}`}
        points={[0, py, widthPx, py]}
        stroke="#94a3b8"
        strokeWidth={0.5}
        opacity={0.55}
        listening={false}
      />,
    );
  }
  return <>{lines}</>;
};

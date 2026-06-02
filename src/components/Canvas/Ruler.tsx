import { Group, Line, Text } from "react-konva";

interface Props {
  widthIn: number;
  heightIn: number;
  pxPerInch: number;
}

const TICK_FONT_SIZE = 9;

export const Ruler = ({ widthIn, heightIn, pxPerInch }: Props) => {
  const elements = [];

  for (let i = 0; i <= widthIn; i++) {
    const px = i * pxPerInch;
    const major = i % 6 === 0;
    const tickLen = major ? 6 : 3;
    elements.push(
      <Line
        key={`tx-${i}`}
        points={[px, 0, px, tickLen]}
        stroke="#1f2937"
        strokeWidth={major ? 1 : 0.5}
        listening={false}
      />,
    );
    if (major && i !== 0 && i !== widthIn) {
      elements.push(
        <Text
          key={`lx-${i}`}
          x={px - 6}
          y={tickLen + 1}
          text={`${i}`}
          fontSize={TICK_FONT_SIZE}
          fill="#1f2937"
          listening={false}
        />,
      );
    }
  }

  for (let i = 0; i <= heightIn; i++) {
    const py = i * pxPerInch;
    const major = i % 6 === 0;
    const tickLen = major ? 6 : 3;
    elements.push(
      <Line
        key={`ty-${i}`}
        points={[0, py, tickLen, py]}
        stroke="#1f2937"
        strokeWidth={major ? 1 : 0.5}
        listening={false}
      />,
    );
    if (major && i !== 0 && i !== heightIn) {
      elements.push(
        <Text
          key={`ly-${i}`}
          x={tickLen + 1}
          y={py - TICK_FONT_SIZE / 2}
          text={`${i}`}
          fontSize={TICK_FONT_SIZE}
          fill="#1f2937"
          listening={false}
        />,
      );
    }
  }

  return <Group listening={false}>{elements}</Group>;
};

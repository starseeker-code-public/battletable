import { useCallback } from "react";
import { Line, Group, Text } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import type { Terrain } from "@/types/board";
import { TERRAIN_STYLES } from "@/lib/theme";
import { useCanvasStore } from "@/store/canvasStore";

interface Props {
  terrain: Terrain;
  pxPerInch: number;
  selected: boolean;
}

export const TerrainShape = ({ terrain, pxPerInch, selected }: Props) => {
  const style = TERRAIN_STYLES[terrain.kind];
  const points: number[] = [];
  for (const p of terrain.polygon) {
    points.push(p.x * pxPerInch, p.y * pxPerInch);
  }

  const tool = useCanvasStore((s) => s.tool);
  const selectTerrain = useCanvasStore((s) => s.selectTerrain);
  const updateTerrain = useCanvasStore((s) => s.updateTerrain);
  const pushHistory = useCanvasStore((s) => s.pushHistory);

  const handleClick = useCallback(
    (e: KonvaEventObject<MouseEvent | Event>) => {
      e.cancelBubble = true;
      if (tool === "select") selectTerrain([terrain.id]);
    },
    [tool, selectTerrain, terrain.id],
  );

  const handleDragEnd = useCallback(
    (e: KonvaEventObject<DragEvent>) => {
      const node = e.target;
      updateTerrain(terrain.id, {
        position: {
          x: node.x() / pxPerInch,
          y: node.y() / pxPerInch,
        },
      });
      pushHistory();
    },
    [pxPerInch, terrain.id, updateTerrain, pushHistory],
  );

  const draggable = tool === "select";
  const stroke = selected ? "#facc15" : (terrain.strokeColor ?? style.stroke);
  const strokeWidth = selected ? 2 : 1;

  return (
    <Group
      x={terrain.position.x * pxPerInch}
      y={terrain.position.y * pxPerInch}
      rotation={terrain.rotation}
      draggable={draggable}
      onClick={handleClick}
      onTap={handleClick}
      onDragEnd={handleDragEnd}
    >
      <Line
        points={points}
        closed
        fill={terrain.fillColor ?? style.fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        opacity={
          terrain.kind === "deployment-zone" || terrain.kind === "no-mans-land" ? 0.7 : 1
        }
      />
      {terrain.label ? (
        <Text
          text={terrain.label}
          fontSize={10}
          fill="#0f172a"
          listening={false}
          x={-30}
          y={-6}
          width={60}
          align="center"
        />
      ) : null}
    </Group>
  );
};

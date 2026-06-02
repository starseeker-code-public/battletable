import { useCallback, useRef } from "react";
import { Group, Ellipse, Text, Rect } from "react-konva";
import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { BASE_SIZE_IN, type Token, type Vec2 } from "@/types/board";
import { SIDE_COLORS, FACTION_GLYPH } from "@/lib/theme";
import { useCanvasStore } from "@/store/canvasStore";
import { clamp, vDistance } from "@/lib/geometry";

interface Props {
  token: Token;
  pxPerInch: number;
  selected: boolean;
}

export const TokenShape = ({ token, pxPerInch, selected }: Props) => {
  const base = BASE_SIZE_IN[token.baseSize];
  const widthPx = base.w * pxPerInch;
  const heightPx = base.h * pxPerInch;
  const colors = SIDE_COLORS[token.side];
  const groupRef = useRef<Konva.Group>(null);
  const dragStartRef = useRef<Vec2 | null>(null);

  const tool = useCanvasStore((s) => s.tool);
  const selectTokens = useCanvasStore((s) => s.selectTokens);
  const moveToken = useCanvasStore((s) => s.moveToken);
  const pushHistory = useCanvasStore((s) => s.pushHistory);
  const startMovement = useCanvasStore((s) => s.startMovement);
  const updateMovement = useCanvasStore((s) => s.updateMovement);
  const cancelMovement = useCanvasStore((s) => s.cancelMovement);
  const pickLosTarget = useCanvasStore((s) => s.pickLosTarget);

  const handleClick = useCallback(
    (e: KonvaEventObject<MouseEvent | Event>) => {
      e.cancelBubble = true;
      if (tool === "los") {
        pickLosTarget(token.id);
        return;
      }
      if (tool === "select") {
        selectTokens([token.id]);
      }
    },
    [tool, selectTokens, pickLosTarget, token.id],
  );

  const handleDragStart = useCallback(() => {
    dragStartRef.current = { ...token.position };
    selectTokens([token.id]);
    startMovement(token.id, token.position);
  }, [token.id, token.position, selectTokens, startMovement]);

  const handleDragMove = useCallback(
    (e: KonvaEventObject<DragEvent>) => {
      const node = e.target;
      const candidate = { x: node.x() / pxPerInch, y: node.y() / pxPerInch };
      updateMovement(candidate);
    },
    [pxPerInch, updateMovement],
  );

  const handleDragEnd = useCallback(
    (e: KonvaEventObject<DragEvent>) => {
      const node = e.target;
      const start = dragStartRef.current ?? token.position;
      let target: Vec2 = { x: node.x() / pxPerInch, y: node.y() / pxPerInch };
      const max = token.movement;
      if (max && max > 0) {
        const d = vDistance(start, target);
        if (d > max) {
          const t = max / d;
          target = {
            x: start.x + (target.x - start.x) * t,
            y: start.y + (target.y - start.y) * t,
          };
          node.position({ x: clamp(target.x * pxPerInch, 0, Infinity), y: clamp(target.y * pxPerInch, 0, Infinity) });
        }
      }
      moveToken(token.id, target);
      pushHistory();
      cancelMovement();
      dragStartRef.current = null;
    },
    [moveToken, pushHistory, pxPerInch, token.id, token.movement, token.position, cancelMovement],
  );

  const draggable = tool === "select";
  const stroke = selected ? "#facc15" : colors.stroke;
  const strokeWidth = selected ? 2 : 1;

  return (
    <Group
      ref={groupRef}
      x={token.position.x * pxPerInch}
      y={token.position.y * pxPerInch}
      rotation={token.rotation}
      draggable={draggable}
      onClick={handleClick}
      onTap={handleClick}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragEnd={handleDragEnd}
    >
      <Ellipse
        radiusX={widthPx / 2}
        radiusY={heightPx / 2}
        fill={token.color ?? colors.fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        shadowBlur={selected ? 6 : 0}
        shadowColor="#facc15"
      />
      <Text
        text={FACTION_GLYPH[token.faction]}
        fontSize={Math.max(10, heightPx * 0.45)}
        fontStyle="bold"
        fill={colors.label}
        align="center"
        verticalAlign="middle"
        width={widthPx}
        height={heightPx}
        offsetX={widthPx / 2}
        offsetY={heightPx / 2}
        listening={false}
      />
      {token.label || token.unitName ? (
        <Group offsetY={-heightPx / 2 - 2} listening={false}>
          <Rect
            x={-50}
            y={0}
            width={100}
            height={14}
            fill="rgba(15, 23, 42, 0.75)"
            cornerRadius={3}
          />
          <Text
            text={token.label ?? token.unitName}
            fontSize={10}
            fill="#f8fafc"
            align="center"
            width={100}
            x={-50}
            y={2}
          />
        </Group>
      ) : null}
    </Group>
  );
};

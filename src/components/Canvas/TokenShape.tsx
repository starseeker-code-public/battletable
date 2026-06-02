import { useCallback, useEffect, useRef } from "react";
import { Group, Ellipse, Text, Rect } from "react-konva";
import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { BASE_SIZE_IN, type Token, type Vec2 } from "@/types/board";
import { SIDE_COLORS, FACTION_GLYPH } from "@/lib/theme";
import { useCanvasStore } from "@/store/canvasStore";
import { clampMovement } from "@/lib/geometry";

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

  // Refs hold the latest props/state so that drag handlers can be stable
  // useCallbacks. Avoids rebuilding callbacks on every store update (which
  // happens once per frame during a drag).
  const tokenRef = useRef(token);
  const pxPerInchRef = useRef(pxPerInch);
  useEffect(() => {
    tokenRef.current = token;
    pxPerInchRef.current = pxPerInch;
  });

  const dragStartRef = useRef<Vec2 | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingPosRef = useRef<Vec2 | null>(null);

  const tool = useCanvasStore((s) => s.tool);
  const selectTokens = useCanvasStore((s) => s.selectTokens);
  const moveToken = useCanvasStore((s) => s.moveToken);
  const pushHistory = useCanvasStore((s) => s.pushHistory);
  const startMovement = useCanvasStore((s) => s.startMovement);
  const updateMovement = useCanvasStore((s) => s.updateMovement);
  const cancelMovement = useCanvasStore((s) => s.cancelMovement);
  const pickLosTarget = useCanvasStore((s) => s.pickLosTarget);
  const setShooter = useCanvasStore((s) => s.setShooter);

  const handleClick = useCallback(
    (e: KonvaEventObject<MouseEvent | Event>) => {
      e.cancelBubble = true;
      if (tool === "los") {
        pickLosTarget(tokenRef.current.id);
        return;
      }
      if (tool === "shoot") {
        setShooter(tokenRef.current.id);
        return;
      }
      if (tool === "select") {
        selectTokens([tokenRef.current.id]);
      }
    },
    [tool, selectTokens, pickLosTarget, setShooter],
  );

  const handleDragStart = useCallback(() => {
    const t = tokenRef.current;
    dragStartRef.current = { ...t.position };
    selectTokens([t.id]);
    startMovement(t.id, t.position);
  }, [selectTokens, startMovement]);

  const flushPendingMovement = useCallback(() => {
    rafRef.current = null;
    const p = pendingPosRef.current;
    pendingPosRef.current = null;
    if (p) updateMovement(p);
  }, [updateMovement]);

  const handleDragMove = useCallback(
    (e: KonvaEventObject<DragEvent>) => {
      const node = e.target;
      const px = pxPerInchRef.current;
      pendingPosRef.current = { x: node.x() / px, y: node.y() / px };
      if (rafRef.current == null) {
        rafRef.current = requestAnimationFrame(flushPendingMovement);
      }
    },
    [flushPendingMovement],
  );

  const handleDragEnd = useCallback(
    (e: KonvaEventObject<DragEvent>) => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        pendingPosRef.current = null;
      }
      const node = e.target;
      const t = tokenRef.current;
      const px = pxPerInchRef.current;
      const start = dragStartRef.current ?? t.position;
      const candidate: Vec2 = { x: node.x() / px, y: node.y() / px };
      const target = clampMovement(start, candidate, t.movement);
      if (target !== candidate) {
        // Snap the Konva node to the clamped position so the visual doesn't
        // flash past the M characteristic before the store update lands.
        node.position({ x: target.x * px, y: target.y * px });
      }
      moveToken(t.id, target);
      pushHistory();
      cancelMovement();
      dragStartRef.current = null;
    },
    [moveToken, pushHistory, cancelMovement],
  );

  // Cancel any pending RAF on unmount.
  useEffect(() => {
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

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

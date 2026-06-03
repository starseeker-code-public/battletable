import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Stage, Layer } from "react-konva";
import type Konva from "konva";
import type { KonvaEventObject } from "konva/lib/Node";
import { useCanvasStore } from "@/store/canvasStore";
import { BASE_SIZE_IN, type Vec2 } from "@/types/board";
import { BoardBackground } from "./BoardBackground";
import { Grid } from "./Grid";
import { Ruler } from "./Ruler";
import { TokenShape } from "./TokenShape";
import { TerrainShape } from "./TerrainShape";
import { MeasureLine } from "./MeasureLine";
import { LosRays } from "./LosRays";
import { ChargeRange } from "./ChargeRange";
import { ObjectiveRanges } from "./ObjectiveRanges";
import { BackgroundImageLayer } from "./BackgroundImageLayer";
import { CalibrationMarkers } from "./CalibrationMarkers";
import { TargetingOverlay } from "./TargetingOverlay";
import { DeepStrikeZones } from "./DeepStrikeZones";
import { MarqueeBox } from "./MarqueeBox";
import { computeTargeting } from "@/lib/targeting";
import {
  MARQUEE_DRAG_THRESHOLD_IN,
  marqueeFromCorners,
  terrainInMarquee,
  tokensInMarquee,
} from "@/lib/marquee";
import { circleToPolygon, rectToPolygon, vDistance } from "@/lib/geometry";
import { clampToBoard, snapPoint } from "@/lib/snap";
import { computeLos } from "@/lib/los";
import { TERRAIN_PRESET_INDEX } from "@/data/terrainPresets";
import {
  midpoint,
  pinchDistance,
  updatePinch,
  type PinchState,
} from "@/lib/gestures";

export interface BattleCanvasHandle {
  getStage: () => Konva.Stage | null;
}

const RULER_GUTTER = 22;

export const BattleCanvas = forwardRef<BattleCanvasHandle>((_props, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });

  useImperativeHandle(ref, () => ({ getStage: () => stageRef.current }), []);

  const boardConfig = useCanvasStore((s) => s.boardConfig);
  const tokens = useCanvasStore((s) => s.tokens);
  const terrain = useCanvasStore((s) => s.terrain);
  const tool = useCanvasStore((s) => s.tool);
  const tokenDraft = useCanvasStore((s) => s.tokenDraft);
  const terrainDraft = useCanvasStore((s) => s.terrainDraft);
  const measureStart = useCanvasStore((s) => s.measureStart);
  const measureEnd = useCanvasStore((s) => s.measureEnd);
  const movementPath = useCanvasStore((s) => s.movementPath);
  const movementTokenId = useCanvasStore((s) => s.movementTokenId);
  const selectedTokenIds = useCanvasStore((s) => s.selectedTokenIds);
  const selectedTerrainIds = useCanvasStore((s) => s.selectedTerrainIds);
  const zoom = useCanvasStore((s) => s.zoom);
  const pan = useCanvasStore((s) => s.pan);
  const snapToGrid = useCanvasStore((s) => s.snapToGrid);
  const showGrid = useCanvasStore((s) => s.showGrid);
  const losFrom = useCanvasStore((s) => s.losFrom);
  const losTo = useCanvasStore((s) => s.losTo);
  const showLosRays = useCanvasStore((s) => s.showLosRays);
  const showChargeRange = useCanvasStore((s) => s.showChargeRange);
  const showObjectiveRanges = useCanvasStore((s) => s.showObjectiveRanges);
  const background = useCanvasStore((s) => s.background);
  const calibrationPoints = useCanvasStore((s) => s.calibrationPoints);
  const addCalibrationPoint = useCanvasStore((s) => s.addCalibrationPoint);
  const shooterId = useCanvasStore((s) => s.shooterId);
  const deepStrikeSide = useCanvasStore((s) => s.deepStrikeSide);

  const placeToken = useCanvasStore((s) => s.placeToken);
  const addTerrain = useCanvasStore((s) => s.addTerrain);
  const setZoom = useCanvasStore((s) => s.setZoom);
  const setPan = useCanvasStore((s) => s.setPan);
  const clearSelection = useCanvasStore((s) => s.clearSelection);
  const startMeasure = useCanvasStore((s) => s.startMeasure);
  const updateMeasure = useCanvasStore((s) => s.updateMeasure);
  const endMeasure = useCanvasStore((s) => s.endMeasure);
  const cancelMovement = useCanvasStore((s) => s.cancelMovement);

  const [cursorIn, setCursorIn] = useState<Vec2 | null>(null);
  const [polyDraft, setPolyDraft] = useState<Vec2[] | null>(null);
  // Marquee state in board inches. `start` is set on pointer-down in Select
  // mode over empty space; `current` populates once the pointer crosses the
  // threshold, at which point the box renders.
  const marqueeStartRef = useRef<Vec2 | null>(null);
  const [marqueeBox, setMarqueeBox] = useState<{ start: Vec2; current: Vec2 } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const resize = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Multi-touch ref tracks whether the user currently has 2+ fingers down,
  // which suppresses the normal click / Konva-drag handlers below.
  const multiTouchRef = useRef(false);

  const pxPerInch = boardConfig.pxPerInch * zoom;
  const widthPx = boardConfig.widthIn * pxPerInch;
  const heightPx = boardConfig.heightIn * pxPerInch;

  const stageWidth = size.w;
  const stageHeight = size.h;

  const offsetX = useMemo(
    () => Math.max(RULER_GUTTER, (stageWidth - widthPx) / 2) + pan.x * pxPerInch,
    [stageWidth, widthPx, pan.x, pxPerInch],
  );
  const offsetY = useMemo(
    () => Math.max(RULER_GUTTER, (stageHeight - heightPx) / 2) + pan.y * pxPerInch,
    [stageHeight, heightPx, pan.y, pxPerInch],
  );

  // Refs feed live board / size values into the pinch handler without
  // forcing it to re-subscribe (and abort an in-progress gesture) on every
  // board-size change.
  const pinchSizeRef = useRef({
    stageWidth,
    stageHeight,
    boardWidthIn: boardConfig.widthIn,
    boardHeightIn: boardConfig.heightIn,
    pxPerInchBase: boardConfig.pxPerInch,
  });
  useEffect(() => {
    pinchSizeRef.current = {
      stageWidth,
      stageHeight,
      boardWidthIn: boardConfig.widthIn,
      boardHeightIn: boardConfig.heightIn,
      pxPerInchBase: boardConfig.pxPerInch,
    };
  });

  // Native two-finger gestures (pinch zoom + two-finger pan). Routed via raw
  // touch events on the container because Konva normalises everything down
  // to a single pointer.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let pinch: PinchState | null = null;
    const clampZoom = (z: number) => Math.min(4, Math.max(0.25, z));

    const touchToContainerPx = (t: Touch): Vec2 => {
      const rect = el.getBoundingClientRect();
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    };

    const computeBoardOrigin = (zoomNow: number): Vec2 => {
      const { stageWidth: sw, stageHeight: sh, boardWidthIn, boardHeightIn, pxPerInchBase } =
        pinchSizeRef.current;
      return {
        x: Math.max(RULER_GUTTER, (sw - boardWidthIn * pxPerInchBase * zoomNow) / 2),
        y: Math.max(RULER_GUTTER, (sh - boardHeightIn * pxPerInchBase * zoomNow) / 2),
      };
    };

    const onStart = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        if (e.touches.length === 0) multiTouchRef.current = false;
        pinch = null;
        return;
      }
      e.preventDefault();
      multiTouchRef.current = true;
      const a = touchToContainerPx(e.touches[0]);
      const b = touchToContainerPx(e.touches[1]);
      const store = useCanvasStore.getState();
      pinch = {
        initialDistance: pinchDistance(a, b),
        initialMidpoint: midpoint(a, b),
        initialZoom: store.zoom,
        initialPanIn: { ...store.pan },
      };
    };

    const onMove = (e: TouchEvent) => {
      if (!pinch || e.touches.length < 2) return;
      e.preventDefault();
      const a = touchToContainerPx(e.touches[0]);
      const b = touchToContainerPx(e.touches[1]);
      const store = useCanvasStore.getState();
      const boardOrigin = computeBoardOrigin(store.zoom);
      const next = updatePinch(
        pinch,
        a,
        b,
        boardOrigin,
        pinchSizeRef.current.pxPerInchBase,
        clampZoom,
      );
      store.setZoom(next.zoom);
      store.setPan(next.panIn);
    };

    const onEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
      if (e.touches.length === 0) {
        // Defer the clear so the trailing single touch isn't treated as a tap.
        window.setTimeout(() => {
          multiTouchRef.current = false;
        }, 50);
      }
    };

    el.addEventListener("touchstart", onStart, { passive: false });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
    // Subscribe ONCE. The pinchSizeRef effect keeps `computeBoardOrigin`
    // current without aborting an in-progress gesture on size change.
  }, []);

  const stageToBoardInches = useCallback(
    (sx: number, sy: number): Vec2 => ({
      x: (sx - offsetX) / pxPerInch,
      y: (sy - offsetY) / pxPerInch,
    }),
    [offsetX, offsetY, pxPerInch],
  );

  const pointerInches = useCallback((): Vec2 | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const ptr = stage.getPointerPosition();
    if (!ptr) return null;
    return stageToBoardInches(ptr.x, ptr.y);
  }, [stageToBoardInches]);

  const placeTerrainAt = useCallback(
    (p: Vec2) => {
      if (terrainDraft.shape === "rectangle") {
        const linear = terrainDraft.kind === "wall" || terrainDraft.kind === "hedge";
        const w = linear ? 4 : 5;
        const h = linear ? 0.5 : 4;
        addTerrain({
          kind: terrainDraft.kind,
          polygon: rectToPolygon(w, h),
          position: p,
          rotation: 0,
          heightTier: terrainDraft.heightTier,
          blocksLos: terrainDraft.blocksLos,
          providesCover: terrainDraft.providesCover,
        });
      } else if (terrainDraft.shape === "circle") {
        const r = terrainDraft.kind === "objective-marker" ? 0.78 : 3;
        addTerrain({
          kind: terrainDraft.kind,
          polygon: circleToPolygon(r),
          position: p,
          rotation: 0,
          heightTier: terrainDraft.heightTier,
          blocksLos: terrainDraft.blocksLos,
          providesCover: terrainDraft.providesCover,
        });
      } else if (terrainDraft.shape === "preset") {
        const preset = terrainDraft.presetId
          ? TERRAIN_PRESET_INDEX[terrainDraft.presetId]
          : undefined;
        if (!preset) return;
        addTerrain({
          kind: preset.kind,
          polygon: preset.polygon.map((q) => ({ ...q })),
          position: p,
          rotation: 0,
          heightTier: preset.heightTier,
          blocksLos: preset.blocksLos,
          providesCover: preset.providesCover,
          label: preset.name,
        });
      } else {
        setPolyDraft((cur) => [...(cur ?? []), p]);
      }
    },
    [addTerrain, terrainDraft],
  );

  const finishPolygon = useCallback(() => {
    if (!polyDraft || polyDraft.length < 3) {
      setPolyDraft(null);
      return;
    }
    const cx = polyDraft.reduce((acc, q) => acc + q.x, 0) / polyDraft.length;
    const cy = polyDraft.reduce((acc, q) => acc + q.y, 0) / polyDraft.length;
    const local = polyDraft.map((q) => ({ x: q.x - cx, y: q.y - cy }));
    addTerrain({
      kind: terrainDraft.kind,
      polygon: local,
      position: { x: cx, y: cy },
      rotation: 0,
      heightTier: terrainDraft.heightTier,
      blocksLos: terrainDraft.blocksLos,
      providesCover: terrainDraft.providesCover,
    });
    setPolyDraft(null);
  }, [polyDraft, addTerrain, terrainDraft]);

  const onPointerDown = useCallback(
    (e: KonvaEventObject<MouseEvent | TouchEvent>) => {
      // Suppress single-pointer logic while a pinch / two-finger gesture runs.
      if (multiTouchRef.current) return;
      const stage = stageRef.current;
      if (!stage) return;
      const clickedEmpty = e.target === stage || e.target.getAttr("name") === "board-bg";
      const p = pointerInches();
      if (!p) return;

      // Calibration consumes clicks anywhere on the canvas while active.
      if (calibrationPoints != null && calibrationPoints.length < 2) {
        addCalibrationPoint(p);
        return;
      }

      if (tool === "select" && clickedEmpty) {
        // Record the down position; we either treat this as a click (clear
        // selection) or as the start of a marquee drag, depending on whether
        // the pointer moves past the threshold before release.
        marqueeStartRef.current = p;
      } else if (tool === "place-token" && clickedEmpty) {
        let pos = p;
        if (snapToGrid) pos = snapPoint(p, boardConfig.gridInches / 2);
        const base = BASE_SIZE_IN[tokenDraft.baseSize];
        pos = clampToBoard(
          pos,
          boardConfig.widthIn,
          boardConfig.heightIn,
          base.w / 2,
          base.h / 2,
        );
        placeToken(pos);
      } else if (tool === "place-terrain" && clickedEmpty) {
        if (terrainDraft.shape === "polygon" && polyDraft && polyDraft.length >= 3) {
          if (vDistance(polyDraft[0], p) < 1) {
            finishPolygon();
            return;
          }
        }
        placeTerrainAt(p);
      } else if (tool === "measure" && clickedEmpty) {
        startMeasure(p);
      }
    },
    [
      pointerInches,
      tool,
      snapToGrid,
      tokenDraft.baseSize,
      boardConfig.gridInches,
      boardConfig.widthIn,
      boardConfig.heightIn,
      placeToken,
      terrainDraft.shape,
      polyDraft,
      finishPolygon,
      placeTerrainAt,
      startMeasure,
      calibrationPoints,
      addCalibrationPoint,
    ],
  );

  const onPointerMove = useCallback(() => {
    const p = pointerInches();
    if (!p) return;
    setCursorIn(p);
    if (tool === "measure" && measureStart) updateMeasure(p);
    if (tool === "select" && marqueeStartRef.current) {
      const start = marqueeStartRef.current;
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      if (Math.hypot(dx, dy) >= MARQUEE_DRAG_THRESHOLD_IN) {
        setMarqueeBox({ start, current: p });
      }
    }
  }, [pointerInches, tool, measureStart, updateMeasure]);

  const selectTokensAction = useCanvasStore((s) => s.selectTokens);
  const selectTerrainAction = useCanvasStore((s) => s.selectTerrain);

  const onPointerUp = useCallback(() => {
    if (tool === "measure" && measureStart) endMeasure();
    if (tool === "select" && marqueeStartRef.current) {
      const start = marqueeStartRef.current;
      marqueeStartRef.current = null;
      if (marqueeBox) {
        // Drag-up: commit the marquee selection.
        const rect = marqueeFromCorners(start, marqueeBox.current);
        const tokenIds = tokensInMarquee(tokens, rect);
        const terrainIds = terrainInMarquee(terrain, rect);
        // Tokens take priority; if any token is inside, select them. Otherwise
        // fall back to terrain.
        if (tokenIds.length > 0) {
          selectTokensAction(tokenIds);
        } else if (terrainIds.length > 0) {
          selectTerrainAction(terrainIds);
        } else {
          clearSelection();
        }
        setMarqueeBox(null);
      } else {
        // Click-up without drag: treat as clear-selection (matches the
        // pre-marquee behaviour).
        clearSelection();
      }
    }
  }, [
    tool,
    measureStart,
    endMeasure,
    marqueeBox,
    tokens,
    terrain,
    selectTokensAction,
    selectTerrainAction,
    clearSelection,
  ]);

  useEffect(() => {
    if (tool !== "place-terrain" || terrainDraft.shape !== "polygon") setPolyDraft(null);
  }, [tool, terrainDraft.shape]);

  useEffect(() => {
    // Abort any in-flight marquee on tool change.
    if (tool !== "select") {
      marqueeStartRef.current = null;
      setMarqueeBox(null);
    }
  }, [tool]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "Escape") {
        cancelMovement();
        setPolyDraft(null);
      }
      if (e.key === "Enter" && polyDraft) finishPolygon();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cancelMovement, finishPolygon, polyDraft]);

  const onWheel = useCallback(
    (e: KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const direction = e.evt.deltaY > 0 ? -1 : 1;
      const factor = 1 + direction * 0.1;
      setZoom(zoom * factor);
    },
    [setZoom, zoom],
  );

  // Split the shooter/target lookup from the LOS computation so dragging an
  // unrelated token doesn't trigger an 81-ray recompute. The inner memo only
  // recomputes when the actual shooter / target / terrain references change.
  // moveToken returns a new tokens array but reuses the same references for
  // untouched tokens, so `losShooter` stays stable when an unrelated token moves.
  const losShooter = useMemo(
    () => (losFrom ? tokens.find((t) => t.id === losFrom) ?? null : null),
    [losFrom, tokens],
  );
  const losTarget = useMemo(
    () => (losTo ? tokens.find((t) => t.id === losTo) ?? null : null),
    [losTo, tokens],
  );
  const losResult = useMemo(() => {
    if (!losShooter || !losTarget || losShooter.id === losTarget.id) return null;
    return computeLos(losShooter, losTarget, terrain);
  }, [losShooter, losTarget, terrain]);

  const chargeTokens = useMemo(
    () =>
      showChargeRange
        ? tokens.filter((t) => selectedTokenIds.includes(t.id))
        : [],
    [showChargeRange, tokens, selectedTokenIds],
  );

  const shooter = useMemo(
    () => (shooterId ? tokens.find((t) => t.id === shooterId) ?? null : null),
    [shooterId, tokens],
  );

  const targeting = useMemo(() => {
    if (!shooter) return null;
    return computeTargeting(shooter, tokens, terrain);
  }, [shooter, tokens, terrain]);

  const cursor = tool === "pan" ? "grab" : tool === "select" ? "default" : "crosshair";

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      style={{ cursor }}
      data-testid="battle-canvas"
    >
      <Stage
        ref={stageRef}
        width={stageWidth}
        height={stageHeight}
        onMouseDown={onPointerDown}
        onTouchStart={onPointerDown}
        onMouseMove={onPointerMove}
        onTouchMove={onPointerMove}
        onMouseUp={onPointerUp}
        onTouchEnd={onPointerUp}
        onWheel={onWheel}
        draggable={tool === "pan"}
        onDragEnd={(e) => {
          if (tool !== "pan") return;
          const stage = e.target as Konva.Stage;
          setPan({
            x: (stage.x() - Math.max(RULER_GUTTER, (stageWidth - widthPx) / 2)) / pxPerInch,
            y: (stage.y() - Math.max(RULER_GUTTER, (stageHeight - heightPx) / 2)) / pxPerInch,
          });
          stage.position({ x: 0, y: 0 });
        }}
      >
        <Layer x={offsetX} y={offsetY} listening={false}>
          <BoardBackground widthPx={widthPx} heightPx={heightPx} />
          {background ? (
            <BackgroundImageLayer background={background} pxPerInch={pxPerInch} />
          ) : null}
          <Grid
            widthIn={boardConfig.widthIn}
            heightIn={boardConfig.heightIn}
            pxPerInch={pxPerInch}
            gridInches={boardConfig.gridInches}
            visible={showGrid}
          />
        </Layer>

        <Layer x={offsetX} y={offsetY}>
          {terrain.map((t) => (
            <TerrainShape
              key={t.id}
              terrain={t}
              pxPerInch={pxPerInch}
              selected={selectedTerrainIds.includes(t.id)}
            />
          ))}
        </Layer>

        <Layer x={offsetX} y={offsetY} listening={false}>
          {deepStrikeSide ? (
            <DeepStrikeZones
              tokens={tokens}
              perspective={deepStrikeSide}
              pxPerInch={pxPerInch}
              rulesEdition={boardConfig.rulesEdition}
            />
          ) : null}
          {showObjectiveRanges ? (
            <ObjectiveRanges
              terrain={terrain}
              pxPerInch={pxPerInch}
              rulesEdition={boardConfig.rulesEdition}
            />
          ) : null}
          {chargeTokens.map((t) => (
            <ChargeRange
              key={t.id}
              token={t}
              pxPerInch={pxPerInch}
              rulesEdition={boardConfig.rulesEdition}
            />
          ))}
          {losResult && showLosRays ? (
            <LosRays result={losResult} pxPerInch={pxPerInch} />
          ) : null}
          {shooter && targeting ? (
            <TargetingOverlay
              shooter={shooter}
              results={targeting}
              weaponRange={shooter.weaponRange ?? 24}
              pxPerInch={pxPerInch}
            />
          ) : null}
        </Layer>

        <Layer x={offsetX} y={offsetY}>
          {tokens.map((t) => (
            <TokenShape
              key={t.id}
              token={t}
              pxPerInch={pxPerInch}
              selected={
                selectedTokenIds.includes(t.id) ||
                losFrom === t.id ||
                losTo === t.id
              }
            />
          ))}
        </Layer>

        <Layer x={offsetX} y={offsetY} listening={false}>
          {measureStart && measureEnd ? (
            <MeasureLine start={measureStart} end={measureEnd} pxPerInch={pxPerInch} />
          ) : null}
          {movementPath && movementPath.length === 2 ? (
            <MeasureLine
              start={movementPath[0]}
              end={movementPath[1]}
              pxPerInch={pxPerInch}
              maxLength={getMovementMax(tokens, movementTokenId)}
            />
          ) : null}
        </Layer>

        <Layer x={offsetX} y={offsetY - RULER_GUTTER + 4} listening={false}>
          <Ruler
            widthIn={boardConfig.widthIn}
            heightIn={boardConfig.heightIn}
            pxPerInch={pxPerInch}
          />
        </Layer>

        {calibrationPoints != null ? (
          <Layer x={offsetX} y={offsetY} listening={false}>
            <CalibrationMarkers points={calibrationPoints} pxPerInch={pxPerInch} />
          </Layer>
        ) : null}

        {marqueeBox ? (
          <Layer x={offsetX} y={offsetY} listening={false}>
            <MarqueeBox
              rect={marqueeFromCorners(marqueeBox.start, marqueeBox.current)}
              pxPerInch={pxPerInch}
            />
          </Layer>
        ) : null}
      </Stage>

      <div
        className="pointer-events-none absolute bottom-2 left-2 rounded bg-slate-900/85 px-2 py-1 text-xs text-slate-200"
        data-testid="status-bar"
        data-token-count={tokens.length}
        data-terrain-count={terrain.length}
      >
        {cursorIn
          ? `${cursorIn.x.toFixed(1)}", ${cursorIn.y.toFixed(1)}"`
          : `${boardConfig.widthIn}" × ${boardConfig.heightIn}"`}
        <span className="ml-2 text-slate-400">
          grid {boardConfig.gridInches}" · {tokens.length} tokens · {terrain.length} terrain
        </span>
      </div>

      {polyDraft && polyDraft.length > 0 ? (
        <div className="pointer-events-auto absolute bottom-2 right-2 rounded bg-slate-900/90 px-2 py-1 text-xs text-slate-200">
          Polygon: {polyDraft.length} pts
          <button
            type="button"
            onClick={finishPolygon}
            className="ml-2 rounded bg-amber-500 px-2 py-0.5 text-slate-900 hover:bg-amber-400"
          >
            Close (Enter)
          </button>
          <button
            type="button"
            onClick={() => setPolyDraft(null)}
            className="ml-1 rounded bg-slate-700 px-2 py-0.5 hover:bg-slate-600"
          >
            Cancel (Esc)
          </button>
        </div>
      ) : null}
    </div>
  );
});

BattleCanvas.displayName = "BattleCanvas";

const getMovementMax = (
  tokens: Array<{ id: string; movement?: number }>,
  tokenId: string | null,
): number | undefined => {
  if (!tokenId) return undefined;
  const t = tokens.find((x) => x.id === tokenId);
  return t?.movement;
};

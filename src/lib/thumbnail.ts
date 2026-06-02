import type Konva from "konva";

export interface ThumbnailOptions {
  width?: number;
  height?: number;
  pixelRatio?: number;
  mimeType?: string;
}

/**
 * Render the given stage to a data URL suitable for storing alongside a saved board.
 * Returns null if the stage is not available (e.g. during SSR or before mount).
 */
export const stageThumbnail = (
  stage: Konva.Stage | null | undefined,
  opts: ThumbnailOptions = {},
): string | null => {
  if (!stage) return null;
  const width = opts.width ?? 200;
  const height = opts.height ?? 147;
  const stageWidth = stage.width();
  const stageHeight = stage.height();
  if (stageWidth <= 0 || stageHeight <= 0) return null;
  const ratio = Math.min(width / stageWidth, height / stageHeight);
  return stage.toDataURL({
    pixelRatio: opts.pixelRatio ?? ratio,
    mimeType: opts.mimeType ?? "image/png",
  });
};

/** Tiny placeholder used by tests/saves when no stage is available. */
export const placeholderThumbnail = (): string =>
  // 1x1 transparent PNG
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

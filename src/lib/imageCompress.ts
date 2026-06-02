/**
 * Browser-side image compression for photo overlays. A user phone-camera shot
 * can easily be 4–6 MB at 4032×3024; we don't need anywhere near that
 * resolution to overlay a 60" board. Downscaling on import keeps the
 * IndexedDB payload (and any multiplayer sync) reasonable.
 *
 * Pure module: takes a Blob in, returns a {dataUrl, width, height, sizeBytes}
 * triple. No DOM globals beyond Image, HTMLCanvasElement, and FileReader —
 * which is also why this file is hard to fully unit-test under jsdom (no
 * native canvas-encoding). The decision helpers below are pure-function and
 * are covered by tests; the pixel encoding is exercised by Playwright.
 */

export interface CompressedImage {
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  mimeType: string;
}

export interface CompressOptions {
  /** Hard cap on the longest dimension. */
  maxLongEdgeIn?: number;
  /** JPEG quality 0..1 when re-encoding (PNGs ignore this). */
  jpegQuality?: number;
  /** If true, always convert to JPEG even if the input was PNG. Smaller files,
   *  no transparency. */
  forceJpeg?: boolean;
}

export const DEFAULT_MAX_LONG_EDGE_PX = 2048;
export const DEFAULT_JPEG_QUALITY = 0.85;

/**
 * Decide what dimensions to render the source image at given a long-edge cap.
 * Pure helper — testable without any canvas.
 */
export const computeTargetDimensions = (
  sourceWidth: number,
  sourceHeight: number,
  maxLongEdge: number,
): { width: number; height: number; scale: number } => {
  const longest = Math.max(sourceWidth, sourceHeight);
  if (longest <= maxLongEdge) {
    return { width: sourceWidth, height: sourceHeight, scale: 1 };
  }
  const scale = maxLongEdge / longest;
  return {
    width: Math.round(sourceWidth * scale),
    height: Math.round(sourceHeight * scale),
    scale,
  };
};

/**
 * Estimate the byte size of a base64 data URL without slicing the whole
 * string. Each 4 base64 chars decode to 3 bytes; padding `=` shaves a byte
 * each. Useful for surfacing "after compression: 0.8 MB" to the user.
 */
export const dataUrlByteSize = (dataUrl: string): number => {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx < 0) return 0;
  const b64 = dataUrl.slice(commaIdx + 1);
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.floor((b64.length * 3) / 4) - padding;
};

const readFileAsDataUrl = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.onload = () => {
      const out = reader.result;
      if (typeof out !== "string") {
        reject(new Error("Unexpected file reader output"));
        return;
      }
      resolve(out);
    };
    reader.readAsDataURL(file);
  });

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode the image"));
    img.src = src;
  });

/**
 * Compress an image Blob to a downscaled JPEG (or PNG when the input has
 * transparency and forceJpeg is false). Returns the resulting data URL plus
 * its dimensions and byte size.
 */
export const compressImage = async (
  file: Blob,
  options: CompressOptions = {},
): Promise<CompressedImage> => {
  const maxLongEdge = options.maxLongEdgeIn ?? DEFAULT_MAX_LONG_EDGE_PX;
  const quality = options.jpegQuality ?? DEFAULT_JPEG_QUALITY;
  const targetMime = options.forceJpeg
    ? "image/jpeg"
    : file.type === "image/png"
      ? "image/png"
      : "image/jpeg";

  const sourceDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(sourceDataUrl);
  const { width, height, scale } = computeTargetDimensions(
    img.naturalWidth,
    img.naturalHeight,
    maxLongEdge,
  );

  // No downscale needed AND no re-encode requested? Pass the original through.
  if (scale === 1 && targetMime === file.type) {
    return {
      dataUrl: sourceDataUrl,
      width,
      height,
      sizeBytes: dataUrlByteSize(sourceDataUrl),
      mimeType: targetMime,
    };
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not get a 2D canvas context");
  }
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL(targetMime, quality);
  return {
    dataUrl,
    width,
    height,
    sizeBytes: dataUrlByteSize(dataUrl),
    mimeType: targetMime,
  };
};

import { useCallback, useEffect, useState } from "react";
import { useCanvasStore } from "@/store/canvasStore";
import { createBackground, backgroundExtentIn } from "@/lib/background";

interface Props {
  open: boolean;
  onClose: () => void;
}

const MAX_BYTES = 3 * 1024 * 1024;

const readImage = (file: File): Promise<{ dataUrl: string; width: number; height: number }> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the file"));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== "string") {
        reject(new Error("Unexpected file reader output"));
        return;
      }
      const img = new window.Image();
      img.onload = () =>
        resolve({ dataUrl, width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error("Could not decode the image"));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });

export const BackgroundImageDialog = ({ open, onClose }: Props) => {
  const background = useCanvasStore((s) => s.background);
  const setBackground = useCanvasStore((s) => s.setBackground);
  const updateBackground = useCanvasStore((s) => s.updateBackground);
  const startCalibration = useCanvasStore((s) => s.startCalibration);
  const cancelCalibration = useCanvasStore((s) => s.cancelCalibration);
  const finishCalibration = useCanvasStore((s) => s.finishCalibration);
  const calibrationPoints = useCanvasStore((s) => s.calibrationPoints);
  const boardConfig = useCanvasStore((s) => s.boardConfig);

  const [error, setError] = useState<string | null>(null);
  const [realInches, setRealInches] = useState("12");

  useEffect(() => {
    if (!open) setError(null);
  }, [open]);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      if (file.size > MAX_BYTES) {
        setError(
          `Image is ${(file.size / 1024 / 1024).toFixed(1)} MB; keep it under 3 MB so it fits in localStorage.`,
        );
        return;
      }
      try {
        const { dataUrl, width, height } = await readImage(file);
        const bg = createBackground(dataUrl, width, height, boardConfig.widthIn);
        setBackground(bg);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [setBackground, boardConfig.widthIn],
  );

  if (!open) return null;

  const extent = background ? backgroundExtentIn(background) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-[520px] flex-col overflow-hidden rounded-lg border border-slate-700 bg-slate-900 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2">
          <h2 className="text-sm font-semibold text-slate-100">Photo overlay</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-4 py-3 text-sm">
          <p className="text-xs text-slate-400">
            Drop a photo of your physical board (or a GW battlefield mat) under the digital
            layer. After importing, calibrate using any known distance — the long edge of a
            tile, a 6&quot; rule on a Sector Imperialis kit, the width of an objective marker.
          </p>

          <label className="block">
            <span className="text-xs text-slate-400">Image (PNG / JPEG, &lt; 3 MB)</span>
            <input
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
              className="mt-1 block w-full text-xs text-slate-300"
            />
          </label>

          {error ? (
            <div className="rounded-md bg-red-900/40 p-2 text-xs text-red-200">{error}</div>
          ) : null}

          {background ? (
            <>
              <div className="rounded-md bg-slate-800/70 p-2 text-xs">
                <div className="text-slate-300">
                  {background.pixelWidth}×{background.pixelHeight}px ·{" "}
                  <span className="tabular-nums">
                    {extent
                      ? `${extent.widthIn.toFixed(1)}" × ${extent.heightIn.toFixed(1)}"`
                      : ""}
                  </span>{" "}
                  on board
                </div>
                <div className="text-slate-500">
                  {background.inchesPerImagePixel.toFixed(4)} in / image px
                </div>
              </div>

              <label className="block">
                <span className="text-xs text-slate-400">
                  Opacity{" "}
                  <span className="tabular-nums">
                    {Math.round(background.opacity * 100)}%
                  </span>
                </span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={background.opacity}
                  onChange={(e) =>
                    updateBackground({ opacity: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-amber-500"
                />
              </label>

              <div className="rounded-md bg-slate-800/60 p-2">
                <div className="text-xs font-semibold text-slate-200">Calibrate</div>
                {calibrationPoints == null ? (
                  <>
                    <p className="mt-1 text-xs text-slate-400">
                      Pick two points on a known feature, then enter the real distance.
                    </p>
                    <button
                      type="button"
                      onClick={startCalibration}
                      className="mt-2 rounded-md bg-cyan-600 px-3 py-1 text-xs text-white hover:bg-cyan-500"
                    >
                      Start calibration
                    </button>
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-xs text-slate-400">
                      Click {calibrationPoints.length === 0 ? "point A" : "point B"} on the
                      canvas. ({calibrationPoints.length}/2 picked)
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="number"
                        value={realInches}
                        onChange={(e) => setRealInches(e.target.value)}
                        min={0.1}
                        step={0.1}
                        className="w-20 rounded-md bg-slate-800 px-2 py-1 text-sm text-slate-100 ring-1 ring-slate-700"
                      />
                      <span className="text-xs text-slate-300">
                        " between A and B
                      </span>
                      <button
                        type="button"
                        disabled={calibrationPoints.length !== 2}
                        onClick={() => {
                          const ok = finishCalibration(Number(realInches));
                          if (!ok) setError("Calibration failed (zero distance or no points).");
                        }}
                        className="ml-auto rounded-md bg-emerald-600 px-3 py-1 text-xs text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        Apply
                      </button>
                      <button
                        type="button"
                        onClick={cancelCalibration}
                        className="rounded-md bg-slate-700 px-3 py-1 text-xs hover:bg-slate-600"
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Remove the background image?")) setBackground(null);
                  }}
                  className="rounded-md bg-red-600 px-3 py-1 text-xs text-white hover:bg-red-500"
                >
                  Remove image
                </button>
              </div>
            </>
          ) : (
            <p className="rounded-md bg-slate-800/60 px-2 py-1 text-xs text-slate-400">
              No image loaded. Pick a file to begin.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

import { useEffect, useState } from "react";
import { Image as KonvaImage } from "react-konva";
import type { BackgroundImage } from "@/types/board";

interface Props {
  background: BackgroundImage;
  pxPerInch: number;
}

/**
 * Renders the calibrated background image. Uses a plain HTMLImageElement to
 * feed Konva's <Image>, since Konva needs an image element (not just a URL).
 */
export const BackgroundImageLayer = ({ background, pxPerInch }: Props) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    if (!background.dataUrl) {
      setImage(null);
      return;
    }
    const img = new window.Image();
    img.src = background.dataUrl;
    let cancelled = false;
    img.onload = () => {
      if (!cancelled) setImage(img);
    };
    img.onerror = () => {
      if (!cancelled) setImage(null);
    };
    return () => {
      cancelled = true;
    };
  }, [background.dataUrl]);

  if (!image) return null;

  const widthIn = background.pixelWidth * background.inchesPerImagePixel;
  const heightIn = background.pixelHeight * background.inchesPerImagePixel;

  return (
    <KonvaImage
      image={image}
      x={background.position.x * pxPerInch}
      y={background.position.y * pxPerInch}
      width={widthIn * pxPerInch}
      height={heightIn * pxPerInch}
      opacity={background.opacity}
      listening={false}
    />
  );
};

"use client";

import { useRef, useEffect } from "react";
import type { Declaration } from "@arc-minds/shared-types";

interface Props {
  imageUrl: string;
  declarations: Declaration[];
  highlightField?: string; // field name to highlight on hover
}

export default function ImageViewer({ imageUrl, declarations, highlightField }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;
    imgRef.current = img;

    img.onload = () => {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      drawBoxes(ctx, img);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageUrl, declarations, highlightField]);

  function drawBoxes(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(img, 0, 0);

    for (const decl of declarations) {
      if (!decl.boundingBox) continue;
      const { x, y, w, h } = decl.boundingBox;
      const isHighlighted = decl.fieldName === highlightField;

      ctx.strokeStyle = isHighlighted ? "#2563eb" : "rgba(234,88,12,0.7)";
      ctx.lineWidth = isHighlighted ? 3 : 2;
      ctx.strokeRect(x, y, w, h);

      if (isHighlighted) {
        ctx.fillStyle = "rgba(37,99,235,0.15)";
        ctx.fillRect(x, y, w, h);
      }

      // Label
      ctx.fillStyle = isHighlighted ? "#2563eb" : "#ea580c";
      ctx.font = "bold 14px sans-serif";
      ctx.fillText(decl.fieldName, x + 2, y > 18 ? y - 4 : y + 16);
    }
  }

  return (
    <div className="rounded-xl overflow-hidden border border-gray-200 bg-gray-100">
      <canvas
        ref={canvasRef}
        style={{ maxWidth: "100%", display: "block" }}
      />
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";

type XY = { x: number; y: number };

type Props = {
  points: XY[];
  highlights: XY[];
  selected: XY | null;
};

const PADDING = 24;

export default function MapCanvas({ points, highlights, selected }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const all = points.length ? points : highlights;
      if (!all.length) return;
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of all) {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      }
      // One scale for both axes keeps distances honest.
      const k = Math.min(
        (width - 2 * PADDING) / (maxX - minX || 1),
        (height - 2 * PADDING) / (maxY - minY || 1),
      );
      const sx = (x: number) => width / 2 + (x - (minX + maxX) / 2) * k;
      const sy = (y: number) => height / 2 - (y - (minY + maxY) / 2) * k;

      const dot = (p: XY, r: number) => {
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), r, 0, Math.PI * 2);
        ctx.fill();
      };

      ctx.fillStyle = "rgba(255,255,255,0.25)";
      for (const p of points) dot(p, 1.2);

      ctx.fillStyle = "#fff";
      ctx.shadowColor = "#fff";
      ctx.shadowBlur = 8;
      for (const p of highlights) dot(p, 2.8);
      ctx.shadowBlur = 0;

      if (selected) {
        dot(selected, 3);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx(selected.x), sy(selected.y), 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [points, highlights, selected]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`Map of ${points.length} emails, ${highlights.length} highlighted`}
      className="absolute inset-0 size-full"
    />
  );
}

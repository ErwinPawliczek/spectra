"use client";

import { useEffect, useRef } from "react";

type XY = { x: number; y: number };
type Dot = XY & { id: number };

type Props = {
  points: Dot[];
  highlights: Dot[];
  selected: XY | null;
  /** Fade everything that is not highlighted. */
  dim: boolean;
  /** Dot to pulse (hovered result). */
  pulse: XY | null;
  /** A dot was tapped. */
  onPick: (id: number) => void;
};

const PADDING = 24;
const PICK_PX = 10;
const PULSE_MS = 900;

export default function MapCanvas({
  points,
  highlights,
  selected,
  dim,
  pulse,
  onPick,
}: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  // Data to screen coordinates, as last drawn; used for hit testing.
  const screen = useRef<((p: XY) => [number, number]) | null>(null);
  // The 3,960 backdrop dots, rendered once per size.
  const layer = useRef<{ key: string; points: Dot[]; canvas: HTMLCanvasElement } | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = performance.now();

    // Bounds come from the backdrop, so they don't move with the results.
    const all = points.length ? points : highlights;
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

    let frame = 0;
    const draw = (time: number) => {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(width * dpr);
      const h = Math.round(height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (!all.length) return;

      // One scale for both axes keeps distances honest.
      const k = Math.min(
        (width - 2 * PADDING) / (maxX - minX || 1),
        (height - 2 * PADDING) / (maxY - minY || 1),
      );
      const clamp = (n: number, max: number) =>
        Math.min(max - 8, Math.max(8, n));
      const sx = (x: number) =>
        clamp(width / 2 + (x - (minX + maxX) / 2) * k, width);
      const sy = (y: number) =>
        clamp(height / 2 - (y - (minY + maxY) / 2) * k, height);

      screen.current = (p) => [sx(p.x), sy(p.y)];

      const dot = (p: XY, r: number) => {
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), r, 0, Math.PI * 2);
        ctx.fill();
      };

      const key = `${w}x${h}:${dim}`;
      if (layer.current?.key !== key || layer.current.points !== points) {
        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const o = off.getContext("2d")!;
        o.setTransform(dpr, 0, 0, dpr, 0, 0);
        o.fillStyle = `rgba(255,255,255,${dim ? 0.12 : 0.4})`;
        for (const p of points) {
          o.beginPath();
          o.arc(sx(p.x), sy(p.y), 1.4, 0, Math.PI * 2);
          o.fill();
        }
        layer.current = { key, points, canvas: off };
      }
      ctx.drawImage(layer.current.canvas, 0, 0, width, height);

      ctx.shadowColor = "#fff";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#fff";
      for (const p of highlights) dot(p, 3.2);
      ctx.shadowBlur = 0;

      let moving = false;
      if (selected) {
        ctx.fillStyle = "#fff";
        dot(selected, 3);
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx(selected.x), sy(selected.y), 10, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (pulse) {
        const t = still ? 0.4 : (time % PULSE_MS) / PULSE_MS;
        ctx.fillStyle = "#fff";
        ctx.shadowBlur = 16;
        dot(pulse, 4.5);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = `rgba(255,255,255,${1 - t * 0.9})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx(pulse.x), sy(pulse.y), 6 + 16 * t, 0, Math.PI * 2);
        ctx.stroke();
        if (!still) moving = true;
      }

      cancelAnimationFrame(frame);
      if (moving) frame = requestAnimationFrame(draw);
    };

    draw(now);
    const observer = new ResizeObserver(() => draw(performance.now()));
    observer.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [points, highlights, selected, dim, pulse]);

  /** Nearest dot within PICK_PX; highlighted dots win over the backdrop. */
  function pick(e: React.MouseEvent<HTMLCanvasElement>) {
    const to = screen.current;
    if (!to) return null;
    const box = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - box.left;
    const my = e.clientY - box.top;
    for (const group of [highlights, points]) {
      let best: number | null = null;
      let min = PICK_PX;
      for (const p of group) {
        const [x, y] = to(p);
        const d = Math.hypot(x - mx, y - my);
        if (d <= min) {
          min = d;
          best = p.id;
        }
      }
      if (best !== null) return best;
    }
    return null;
  }

  return (
    <canvas
      ref={ref}
      role="img"
      onClick={(e) => {
        const id = pick(e);
        if (id !== null) onPick(id);
      }}
      onMouseMove={(e) => {
        e.currentTarget.style.cursor = pick(e) === null ? "default" : "pointer";
      }}
      aria-label={`Map of ${points.length} emails, ${highlights.length} highlighted`}
      className="absolute inset-0 size-full"
    />
  );
}

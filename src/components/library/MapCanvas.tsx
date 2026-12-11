"use client";

import { useEffect, useRef, useState } from "react";
import { mapClusters, type MapCluster } from "@/lib/api";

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
  // Topic labels; the map still works without them.
  const [clusters, setClusters] = useState<MapCluster[]>([]);
  useEffect(() => {
    mapClusters().then(setClusters, () => {});
  }, []);
  // Data to screen coordinates, as last drawn; used for hit testing.
  const screen = useRef<((p: XY) => [number, number]) | null>(null);
  // The 3,960 backdrop dots, rendered once per size.
  const layer = useRef<{ key: string; points: Dot[]; clusters: MapCluster[]; canvas: HTMLCanvasElement } | null>(null);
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
      if (
        layer.current?.key !== key ||
        layer.current.points !== points ||
        layer.current.clusters !== clusters
      ) {
        const off = document.createElement("canvas");
        off.width = w;
        off.height = h;
        const o = off.getContext("2d")!;
        o.setTransform(dpr, 0, 0, dpr, 0, 0);

        // Density glow: points are splatted into a coarse float grid with a
        // gaussian kernel, tone-mapped, then upscaled smoothly. Cheap on
        // phones and free of 8-bit banding.
        const cell = 3;
        const gw = Math.max(2, Math.ceil(width / cell));
        const gh = Math.max(2, Math.ceil(height / cell));
        const grid = new Float32Array(gw * gh);
        const sigma = Math.max(14, Math.min(30, Math.min(width, height) / 22)) / cell / 2;
        const rad = Math.ceil(sigma * 3);
        const kern: number[] = [];
        for (let j = -rad; j <= rad; j++)
          for (let i = -rad; i <= rad; i++) kern.push(Math.exp(-(i * i + j * j) / (2 * sigma * sigma)));
        for (const p of points) {
          const gx = Math.round(sx(p.x) / cell);
          const gy = Math.round(sy(p.y) / cell);
          let k = 0;
          for (let j = -rad; j <= rad; j++) {
            const yy = gy + j;
            for (let i = -rad; i <= rad; i++, k++) {
              const xx = gx + i;
              if (xx >= 0 && xx < gw && yy >= 0 && yy < gh) grid[yy * gw + xx] += kern[k];
            }
          }
        }
        const nz = Array.from(grid).filter((v) => v > 0.02).sort((u, v) => u - v);
        const ref = nz.length ? nz[Math.floor(nz.length * 0.97)] : 1;
        const glow = document.createElement("canvas");
        glow.width = gw;
        glow.height = gh;
        const g = glow.getContext("2d")!;
        const img = g.createImageData(gw, gh);
        const top = dim ? 0.5 : 0.9;
        for (let n = 0; n < grid.length; n++) {
          const v = Math.pow(Math.min(1, grid[n] / ref), 0.6);
          const o4 = n * 4;
          img.data[o4] = 70 + 165 * v;
          img.data[o4 + 1] = 78 + 162 * v;
          img.data[o4 + 2] = 100 + 155 * v;
          img.data[o4 + 3] = 255 * top * v;
        }
        g.putImageData(img, 0, 0);
        o.imageSmoothingEnabled = true;
        o.imageSmoothingQuality = "high";
        o.drawImage(glow, 0, 0, gw * cell, gh * cell);

        // Very faint tiny points.
        o.fillStyle = `rgba(255,255,255,${dim ? 0.1 : 0.22})`;
        for (const p of points) o.fillRect(sx(p.x) - 0.5, sy(p.y) - 0.5, 1, 1);

        // Topic labels at the cluster centers, largest first, skipping overlaps.
        const small = width < 640;
        const fs = small ? 8 : 10;
        o.font = `${fs}px var(--font-jetbrains), ui-monospace, monospace`;
        o.textBaseline = "middle";
        o.textAlign = "center";
        const placed: [number, number, number, number][] = [];
        for (const c of [...clusters].sort((p, q) => q.n - p.n)) {
          const text = c.label.toUpperCase();
          const lines = small && text.length > 14 ? text.split(" ").reduce<string[]>((acc, wd) => {
            const last = acc[acc.length - 1];
            if (last !== undefined && last.length + wd.length < 12) acc[acc.length - 1] = `${last} ${wd}`;
            else acc.push(wd);
            return acc;
          }, []) : [text];
          const cw = Math.max(...lines.map((t) => t.length)) * fs * 0.62 + (small ? 0 : lines[0].length * 1.2);
          const ch = lines.length * (fs + 3);
          const cx = Math.min(width - cw / 2 - 4, Math.max(cw / 2 + 4, sx(c.cx)));
          const cy = Math.min(height - ch / 2 - 4, Math.max(ch / 2 + 4, sy(c.cy)));
          const box: [number, number, number, number] = [cx - cw / 2 - 4, cy - ch / 2 - 2, cx + cw / 2 + 4, cy + ch / 2 + 2];
          if (placed.some((q) => box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1])) continue;
          placed.push(box);
          o.fillStyle = "rgba(255,255,255,0.95)";
          o.strokeStyle = "rgba(0,0,0,0.9)";
          o.lineWidth = 2.5;
          o.lineJoin = "round";
          lines.forEach((t, i) => {
            const y = cy + (i - (lines.length - 1) / 2) * (fs + 3);
            if (!small) {
              const sp = (o as unknown as { letterSpacing?: string });
              sp.letterSpacing = "1.2px";
            }
            o.strokeText(t, cx, y);
            o.fillText(t, cx, y);
          });
          (o as unknown as { letterSpacing?: string }).letterSpacing = "0px";
        }
        layer.current = { key, points, clusters, canvas: off };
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
  }, [points, highlights, selected, dim, pulse, clusters]);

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

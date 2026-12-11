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
const ISLAND_R = 40;
const ISLAND = "#0b0b0b";
const DOT_R = 1; // 2px diameter
const HOVER_R = 1.5; // 3px diameter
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
  const [hover, setHover] = useState<Dot | null>(null);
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
      const small0 = width < 640;
      const gutterL = small0 ? 76 : 170;
      const gutterR = small0 ? 76 : 170;
      const k = Math.min(
        (width - gutterL - gutterR - 2 * ISLAND_R * 0.5) / (maxX - minX || 1),
        (height - 2 * PADDING) / (maxY - minY || 1),
      );
      const cx0 = gutterL + (width - gutterL - gutterR) / 2;
      const clamp = (n: number, max: number) =>
        Math.min(max - 8, Math.max(8, n));
      const sx = (x: number) =>
        clamp(cx0 + (x - (minX + maxX) / 2) * k, width);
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

        // Clean dark island: a solid disc under every point hides the ASCII
        // background within ISLAND_R of any email.
        o.fillStyle = ISLAND;
        for (const p of points) {
          o.beginPath();
          o.arc(sx(p.x), sy(p.y), ISLAND_R, 0, Math.PI * 2);
          o.fill();
        }

        // Sharp crisp dots, no blur.
        o.fillStyle = dim ? "rgba(255,255,255,0.55)" : "#fff";
        for (const p of points) {
          o.beginPath();
          o.arc(sx(p.x), sy(p.y), DOT_R, 0, Math.PI * 2);
          o.fill();
        }

        // Callout labels: a column on the left and on the right, each sorted by
        // cluster y and spaced evenly, with a short vertical jog then a
        // horizontal run out past the island edge.
        const small = width < 640;
        const fs = small ? 7 : 10;
        o.font = `${fs}px var(--font-jetbrains), ui-monospace, monospace`;
        o.textBaseline = "middle";
        const charW = fs * 0.62 + (small ? 0 : 1);
        if (clusters.length && points.length) {
          const mid = (minX + maxX) / 2;
          const sides: Record<"l" | "r", MapCluster[]> = { l: [], r: [] };
          for (const c of clusters) sides[c.cx < mid ? "l" : "r"].push(c);
          const PAD = small ? 3 : 12;
          const GAP = small ? 4 : 8;
          // Island extent.
          let iL = Infinity, iR = -Infinity, iT = Infinity, iB = -Infinity;
          for (const p of points) {
            iL = Math.min(iL, sx(p.x)); iR = Math.max(iR, sx(p.x));
            iT = Math.min(iT, sy(p.y)); iB = Math.max(iB, sy(p.y));
          }
          iL -= ISLAND_R; iR += ISLAND_R; iT -= ISLAND_R; iB += ISLAND_R;
          for (const side of ["l", "r"] as const) {
            const list = sides[side].sort((p, q) => sy(p.cy) - sy(q.cy));
            if (!list.length) continue;
            const avail = (side === "l" ? iL : width - iR) - PAD - GAP - 6;
            const wrap = small && Math.max(...list.map((c) => o.measureText(c.label.toUpperCase()).width)) > avail;
            const linesOf = (c: MapCluster) => {
              const t = c.label.toUpperCase();
              if (!wrap) return [t];
              const words = t.split(" ");
              const out: string[] = [];
              for (const wd of words) {
                const last = out[out.length - 1];
                if (last !== undefined && (last + " " + wd).length <= 11) out[out.length - 1] = last + " " + wd;
                else out.push(wd);
              }
              return out;
            };
            const colW = Math.max(...list.map((c) => Math.max(...linesOf(c).map((t) => o.measureText(t).width + (small ? 0 : t.length)))));
            // Labels hug the viewport edge; the line ends just before the text.
            const endX = side === "l" ? PAD + colW + GAP : width - PAD - colW - GAP;
            // Label rows: evenly spaced, centered on the clusters' mean y.
            const lh = fs + 2;
            const blockH = list.map((c) => linesOf(c).length * lh);
            const step = Math.max(...blockH) + (small ? 5 : 10);
            // Rows sit at their cluster's y, pushed apart only where they collide.
            const ys = list.map((c) => sy(c.cy));
            for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + step);
            const over = ys[ys.length - 1] - (height - 12);
            if (over > 0) for (let i = 0; i < ys.length; i++) ys[i] -= over;
            for (let i = ys.length - 2; i >= 0; i--) ys[i] = Math.min(ys[i], ys[i + 1] - step);
            if (ys[0] < 12) { const d = 12 - ys[0]; for (let i = 0; i < ys.length; i++) ys[i] += d; }
            o.strokeStyle = "rgba(255,255,255,0.6)";
            o.lineWidth = 1;
            list.forEach((c, i) => {
              const ly = Math.round(ys[i]) + 0.5;
              const cx = sx(c.cx);
              const cy = sy(c.cy);
              o.beginPath();
              o.moveTo(cx, cy);
              if (Math.abs(ly - cy) > 0.6) o.lineTo(cx, ly);
              o.lineTo(endX, ly);
              o.stroke();
              o.fillStyle = "#fff";
              o.fillRect(cx - 1.5, cy - 1.5, 3, 3);
              o.textAlign = side === "l" ? "right" : "left";
              const tx = side === "l" ? endX - GAP : endX + GAP;
              const lines = linesOf(c);
              if (!small) (o as unknown as { letterSpacing?: string }).letterSpacing = "1px";
              lines.forEach((t, j) => o.fillText(t, tx, ly + (j - (lines.length - 1) / 2) * lh));
              (o as unknown as { letterSpacing?: string }).letterSpacing = "0px";
            });
          }
        }
        layer.current = { key, points, clusters, canvas: off };
      }
      ctx.drawImage(layer.current.canvas, 0, 0, width, height);

      // Search matches: brighter, larger, with a thin ring.
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1;
      for (const p of highlights) {
        dot(p, 2.6);
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.y), 5.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Hovered dot grows to 3px.
      if (hover) {
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(sx(hover.x), sy(hover.y), HOVER_R, 0, Math.PI * 2);
        ctx.fill();
      }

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
        dot(pulse, 4.5);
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
  }, [points, highlights, selected, dim, pulse, clusters, hover]);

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
        const id = pick(e);
        e.currentTarget.style.cursor = id === null ? "default" : "pointer";
        const p = id === null ? null : (points.find((q) => q.id === id) ?? highlights.find((q) => q.id === id) ?? null);
        setHover((h) => ((h?.id ?? null) === (p?.id ?? null) ? h : (p as Dot | null)));
      }}
      onMouseLeave={() => setHover(null)}
      aria-label={`Map of ${points.length} emails, ${highlights.length} highlighted`}
      className="absolute inset-0 size-full"
    />
  );
}

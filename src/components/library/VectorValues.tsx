"use client";

import { useEffect, useState } from "react";
import { Scrollable } from "@/components/ScrollIndicator";
import { getDirections, type Direction } from "@/lib/api";
import { dot, type Vec } from "@/lib/vec";

let cached: Promise<Direction[]> | null = null;

/** Signed score = the displayed vector · each direction, sorted by |score|. White-mode, monospace. */
export default function VectorValues({ vector }: { vector: Vec }) {
  const [dirs, setDirs] = useState<Direction[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rawOpen, setRawOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    cached ??= getDirections();
    cached
      .then((d) => alive && setDirs(d))
      .catch((e) => {
        cached = null;
        if (alive) setError(e instanceof Error ? e.message : String(e));
      });
    return () => {
      alive = false;
    };
  }, []);

  const rows = dirs
    ?.map((d) => ({ name: d.name, score: dot(vector, d.vec) }))
    .sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
  const signed = (x: number) => `${x < 0 ? "−" : "+"}${Math.abs(x).toFixed(3)}`;

  return (
    <section className="border border-[#ddd] bg-white font-mono text-[#111] [color-scheme:light]" aria-label="Vector values">
      <h3 className="border-b border-[#ddd] px-3 py-1.5 text-xs font-bold tracking-wide uppercase">Vector values</h3>
      {error ? (
        <p role="alert" className="px-3 py-2 text-xs text-red-700">
          Could not load directions: {error}
        </p>
      ) : !rows ? (
        <div className="shimmer m-2 h-24" />
      ) : (
        <Scrollable className="max-h-56">
          <dl className="divide-y divide-[#e5e5e5] text-xs">
            {rows.map((r) => (
              <div key={r.name} className="flex items-center justify-between gap-3 px-3 py-1">
                <dt>{r.name}</dt>
                <dd className="tabular-nums">{signed(r.score)}</dd>
              </div>
            ))}
          </dl>
        </Scrollable>
      )}
      <details
        className="border-t border-[#ddd]"
        open={rawOpen}
        onToggle={(e) => setRawOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="min-h-8 cursor-pointer px-3 py-1.5 text-xs text-gray-600">
          Raw embedding (384 dims)
        </summary>
        <p className="px-3 pb-2 text-[11px] leading-5 break-all text-gray-800">
          [{vector.slice(0, 16).map((x) => x.toFixed(4)).join(", ")}
          {vector.length > 16 ? `, … +${vector.length - 16} more]` : "]"}
        </p>
      </details>
    </section>
  );
}

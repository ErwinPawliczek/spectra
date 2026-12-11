"use client";

import { useState } from "react";
import PopButton from "@/components/PopButton";
import type { ItemScore } from "@/lib/api";
import { label } from "@/lib/format";

const TOP = 5;

/** The email's percentile on each direction. */
export default function ToneBars({ scores }: { scores: ItemScore[] }) {
  const [all, setAll] = useState(false);
  const sorted = [...scores].sort((a, b) => b.pct - a.pct);

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col gap-2 text-xs">
        {(all ? sorted : sorted.slice(0, TOP)).map((s) => (
          <li key={s.direction_id}>
            <div className="flex justify-between gap-3">
              <span className="truncate">{label(s.name)}</span>
              <span className="shrink-0 text-white/60">top {Math.max(1, Math.round((1 - s.pct) * 100))}%</span>
            </div>
            <div aria-hidden className="mt-1 h-1.5 bg-white/10">
              <span className="block h-full bg-white" style={{ width: `${Math.max(1, s.pct * 100)}%` }} />
            </div>
          </li>
        ))}
      </ul>
      {sorted.length > TOP && (
        <PopButton onClick={() => setAll(!all)} aria-expanded={all} className="self-start text-xs">
          {all ? "show less" : `show all (${sorted.length})`}
        </PopButton>
      )}
    </div>
  );
}

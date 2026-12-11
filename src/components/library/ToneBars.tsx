"use client";

import { useState } from "react";
import PopButton from "@/components/PopButton";
import type { ItemScore } from "@/lib/api";

type Props = {
  scores: ItemScore[];
  onFindCorrelations: (direction: ItemScore) => void;
};

const TOP = 8;

export default function ToneBars({ scores, onFindCorrelations }: Props) {
  const [all, setAll] = useState(false);
  const sorted = [...scores].sort((a, b) => b.pct - a.pct);

  return (
    <div className="flex flex-col gap-2">
      {(all ? sorted : sorted.slice(0, TOP)).map((s) => (
        <PopButton
          key={s.direction_id}
          onClick={() => onFindCorrelations(s)}
          title={`Find correlations for ${s.name}`}
          className="w-full flex-col !items-stretch gap-1.5 !px-3 text-xs"
        >
          <span className="flex justify-between gap-3">
            <span className="truncate">{s.name.replaceAll("_", " ")}</span>
            <span className="shrink-0 text-white/60">
              top {Math.max(1, Math.round((1 - s.pct) * 100))}%
            </span>
          </span>
          <span aria-hidden className="h-1.5 bg-white/10">
            <span
              className="block h-full bg-white"
              style={{ width: `${Math.max(1, s.pct * 100)}%` }}
            />
          </span>
        </PopButton>
      ))}
      {sorted.length > TOP && (
        <PopButton onClick={() => setAll(!all)} className="self-start text-xs">
          {all ? "show less" : `show all (${sorted.length})`}
        </PopButton>
      )}
    </div>
  );
}

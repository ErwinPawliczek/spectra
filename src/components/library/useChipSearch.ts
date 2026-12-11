"use client";

import { useRef, useState } from "react";
import { embed, searchChips, type ChipHit } from "@/lib/api";
import { add, normalize, type Vec } from "@/lib/vec";
import type { Chips, ChipType } from "./ChipBar";

const NONE: Chips = { kw: [], vec: [] };

/** Chips and their results. Every change searches immediately. */
export function useChipSearch() {
  const [chips, setChips] = useState<Chips>(NONE);
  const [results, setResults] = useState<ChipHit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  const cache = useRef(new Map<string, Vec>());

  async function run(next: Chips) {
    const mine = ++seq.current;
    setError(null);
    if (!next.kw.length && !next.vec.length) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const missing = next.vec.filter((t) => !cache.current.has(t));
      if (missing.length) {
        const vecs = await embed(missing);
        missing.forEach((t, i) => cache.current.set(t, vecs[i]));
      }
      const query = next.vec.length
        ? normalize(next.vec.map((t) => cache.current.get(t)!).reduce(add))
        : null;
      if (mine !== seq.current) return;
      const rows = await searchChips(next.kw, query, 20);
      if (mine !== seq.current) return;
      setResults(rows);
    } catch (e) {
      if (mine !== seq.current) return;
      setError(e instanceof Error ? e.message : String(e));
    }
    setLoading(false);
  }

  function update(next: Chips) {
    setChips(next);
    run(next);
  }

  return {
    chips,
    results,
    loading,
    error,
    active: chips.kw.length + chips.vec.length > 0,
    add(type: ChipType, term: string) {
      const lower = term.toLowerCase();
      if (chips[type].some((t) => t.toLowerCase() === lower)) return;
      update({ ...chips, [type]: [...chips[type], term] });
    },
    remove(type: ChipType, term: string) {
      update({ ...chips, [type]: chips[type].filter((t) => t !== term) });
    },
    retry: () => run(chips),
  };
}

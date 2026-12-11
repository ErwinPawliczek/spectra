"use client";

import { useRef, useState } from "react";
import AsciiVideo from "@/components/AsciiVideo";
import PopButton from "@/components/PopButton";
import { getItem, matchItems, rewrite, type Item } from "@/lib/api";
import type { Vec } from "@/lib/vec";
import { label, type SteerDirection } from "./useSteer";

type Props = {
  item: Item;
  direction: SteerDirection | null;
  alpha: number;
  v: Vec | null;
};

type Result = { text: string; model: string; heading: string };

export default function Rewrite({ item, direction, alpha, v }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);
  const running = useRef(false);

  async function run() {
    if (!direction || !v || running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    setResult(null);
    setCopied(false);
    try {
      // Fresh match: the list on screen may still be waiting on the debounce.
      const near = (await matchItems(v, 3))
        .filter((h) => h.id !== item.id)
        .slice(0, 2);
      const full = await Promise.all(near.map((h) => getItem(h.id)));
      const { name, pos_text, neg_text } = direction;
      const out = await rewrite({
        text: (item.body ?? "").slice(0, 1500),
        subject: item.subject ?? "",
        direction: { name, pos_text, neg_text },
        alpha,
        neighbors: full.map((n) => ({
          subject: n.subject ?? "",
          body: (n.body ?? "").slice(0, 800),
        })),
      });
      setResult({
        text: out.text,
        model: out.model,
        heading: `Rewritten ${alpha < 0 ? "away from" : "toward"} ${label(name)}`,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
    running.current = false;
    setBusy(false);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("could not copy");
    }
  }

  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      {direction && alpha !== 0 && (
        <PopButton
          onClick={run}
          disabled={busy}
          className="self-start text-sm disabled:pointer-events-none disabled:opacity-40"
        >
          {busy ? "Rewriting…" : "Rewrite"}
        </PopButton>
      )}
      {busy && (
        <div
          role="status"
          aria-label="Rewriting"
          className="shimmer relative h-40 overflow-hidden border border-white/20"
        >
          <AsciiVideo name="rewrite" className="absolute inset-0 size-full" />
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs text-white/70">
          Rewrite failed: {error}
        </p>
      )}
      {result && (
        <div className="anim-fade border border-white/40 bg-[#050505]/90 p-3">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="min-w-0 break-words">
              <h4 className="text-xs font-bold">Synthetic rewrite by Claude Haiku</h4>
              <p className="text-xs text-white/60">{result.heading}</p>
              <p className="text-[10px] text-white/40">{result.model}</p>
            </div>
            <PopButton onClick={() => copy(result.text)} className="shrink-0 text-xs">
              {copied ? "copied" : "copy"}
            </PopButton>
          </div>
          <p className="text-sm break-words whitespace-pre-wrap">{result.text}</p>
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import PopButton from "@/components/PopButton";
import { itemScores, type Item, type ItemScore } from "@/lib/api";
import { formatDate } from "@/lib/format";
import ToneBars from "./ToneBars";

type Props = {
  item: Item | null;
  id: number;
  error: string | null;
  onClose: () => void;
  onFindCorrelations: (direction: ItemScore) => void;
};

/** Mount with key={id} so tone state resets between emails. */
export default function EmailDetail({
  item,
  id,
  error,
  onClose,
  onFindCorrelations,
}: Props) {
  const [scores, setScores] = useState<ItemScore[] | null>(null);
  const [scoresFailed, setScoresFailed] = useState(false);

  useEffect(() => {
    let live = true;
    itemScores(id).then(
      (s) => live && setScores(s),
      () => live && setScoresFailed(true),
    );
    return () => {
      live = false;
    };
  }, [id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <section
      aria-label="Email"
      className="anim-sheet fixed inset-x-0 bottom-0 z-20 flex h-[55dvh] flex-col border-t border-white/30 bg-[#050505] md:absolute md:inset-y-0 md:right-auto md:h-auto md:w-[420px] md:border-t-0 md:border-r"
    >
      <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
        <h2 className="line-clamp-3 min-w-0 font-bold break-words">
          {item ? item.subject || "(no subject)" : "Loading…"}
        </h2>
        <PopButton onClick={onClose} aria-label="Close email" className="shrink-0">
          ✕
        </PopButton>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
        {error ? (
          <p role="alert" className="text-sm text-white/70">
            Could not load this email: {error}
          </p>
        ) : !item ? (
          <div className="shimmer h-48 border border-white/10" />
        ) : (
          <div className="anim-fade flex flex-col gap-6">
            <dl className="grid grid-cols-[3rem_minmax(0,1fr)] gap-y-1 text-xs">
              <dt className="text-white/50">from</dt>
              <dd className="truncate">{item.sender}</dd>
              <dt className="text-white/50">to</dt>
              <dd className="truncate" title={item.recipients ?? undefined}>
                {item.recipients}
              </dd>
              <dt className="text-white/50">date</dt>
              <dd>{formatDate(item.sent_at)}</dd>
            </dl>

            <div
              tabIndex={0}
              className="max-h-[40dvh] overflow-y-auto border border-white/10 p-3 text-sm break-words whitespace-pre-wrap"
            >
              {item.body}
            </div>

            <div>
              <h3 className="mb-2 text-sm font-bold">Tone</h3>
              {scores ? (
                <ToneBars scores={scores} onFindCorrelations={onFindCorrelations} />
              ) : scoresFailed ? (
                <p className="text-xs text-white/60">Tone scores unavailable.</p>
              ) : (
                <div className="shimmer h-40 border border-white/10" />
              )}
            </div>

            {/* ===== STEER PLACEHOLDER: next step goes here ===== */}
            <div data-slot="steer">
              <h3 className="mb-2 text-sm font-bold">Steer</h3>
              <p className="border border-dashed border-white/20 p-3 text-xs text-white/50">
                Coming next.
              </p>
            </div>
            {/* ===== END STEER PLACEHOLDER ===== */}
          </div>
        )}
      </div>
    </section>
  );
}

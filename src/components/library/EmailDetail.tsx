"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import PopButton from "@/components/PopButton";
import { Scrollable } from "@/components/ScrollIndicator";
import { itemScores, type Item, type ItemScore } from "@/lib/api";
import { formatDate } from "@/lib/format";
import Breadcrumbs from "./Breadcrumbs";
import Correlations from "./Correlations";
import SteerPanel from "./SteerPanel";
import ToneBars from "./ToneBars";
import type { Steer } from "./useSteer";

const VectorTerrain = dynamic(() => import("./VectorTerrain"), {
  ssr: false,
  loading: () => <div className="shimmer h-64 border border-white/10" />,
});

const READING_FONT = "Georgia, 'Iowan Old Style', serif";
const FIELD = "text-gray-500 [font-variant:small-caps]";

function Letter({ item }: { item: Item }) {
  return (
    <article
      style={{ fontFamily: READING_FONT }}
      className="border border-[#ddd] bg-white p-5 break-words text-[#111] [color-scheme:light]"
    >
      <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-2 gap-y-1 text-sm">
        <dt className={FIELD}>From</dt>
        <dd>{item.sender}</dd>
        <dt className={FIELD}>To</dt>
        <dd className="line-clamp-3" title={item.recipients ?? undefined}>
          {item.recipients}
        </dd>
        <dt className={FIELD}>Date</dt>
        <dd>{formatDate(item.sent_at)}</dd>
        <dt className={FIELD}>Subject</dt>
        <dd className="font-bold">{item.subject || "(no subject)"}</dd>
      </dl>
      <hr className="my-4 border-[#ddd]" />
      <div className="text-[15px] leading-[1.6] whitespace-pre-wrap">{item.body}</div>
    </article>
  );
}

type Props = {
  item: Item | null;
  id: number;
  error: string | null;
  onClose: () => void;
  steer: Steer;
  onOpen: (id: number) => void;
};

/** Mount with key={id} so tone state resets between emails. */
export default function EmailDetail({
  item,
  id,
  error,
  onClose,
  steer,
  onOpen,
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

  const [correlate, setCorrelate] = useState<ItemScore | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (correlate) setCorrelate(null);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, correlate]);

  return (
    <section
      aria-label="Email"
      className="anim-sheet fixed inset-x-0 bottom-0 z-20 flex h-[55dvh] flex-col border-t border-white/30 bg-[#050505] max-md:static max-md:h-auto max-md:min-w-0 max-md:flex-1 md:absolute md:inset-y-0 md:left-auto md:h-auto md:w-[400px] md:border-t-0 md:border-l lg:w-[min(1100px,90vw)]"
    >
      <div className="flex items-start gap-3 border-b border-white/10 p-4">
        <PopButton onClick={onClose} aria-label="Back" className="shrink-0 text-sm">
          ← Back
        </PopButton>
        <h2 className="line-clamp-3 min-w-0 font-bold break-words">
          {item ? item.subject || "(no subject)" : "Loading…"}
        </h2>
      </div>
      {/* The drawer covers the map's breadcrumbs on desktop. */}
      <div className="shrink-0 md:max-lg:hidden">
        <Breadcrumbs steer={steer} />
      </div>

      {error ? (
        <p role="alert" className="p-4 text-sm text-white/70">
          Could not load this email: {error}
        </p>
      ) : !item ? (
        <div className="shimmer m-4 h-48 border border-white/10" />
      ) : (
        // One scroller when stacked; one per column on desktop.
        <Scrollable
          className="flex-1"
          innerClassName="overscroll-contain lg:flex lg:flex-col lg:overflow-hidden"
        >
          <div className="anim-fade grid grid-cols-[minmax(0,1fr)] lg:min-h-0 lg:flex-1 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)]">
            <Scrollable innerClassName="p-4 lg:overscroll-contain">
              <Letter item={item} />
            </Scrollable>

            <Scrollable
              className="lg:border-l lg:border-white/10"
              innerClassName="flex flex-col gap-6 p-4 lg:overscroll-contain [&>*]:shrink-0"
            >
              {/* Pinned on tall desktops, so steering is seen morphing it. */}
              <div className="lg:[@media(min-height:800px)]:sticky lg:[@media(min-height:800px)]:-top-4 lg:[@media(min-height:800px)]:z-10 lg:[@media(min-height:800px)]:-my-4 lg:[@media(min-height:800px)]:bg-[#050505] lg:[@media(min-height:800px)]:py-4">
                <VectorTerrain vector={steer.v ?? item.embedding} />
              </div>

              <div>
                <h3 className="mb-2 text-sm font-bold">Tone</h3>
                {scores ? (
                  <ToneBars scores={scores} onFindCorrelations={setCorrelate} />
                ) : scoresFailed ? (
                  <p className="text-xs text-white/60">Tone scores unavailable.</p>
                ) : (
                  <div className="shimmer h-40 border border-white/10" />
                )}
              </div>

              <SteerPanel item={item} steer={steer} onOpen={onOpen} />
            </Scrollable>
          </div>
        </Scrollable>
      )}

      {correlate && item && (
        <Correlations
          key={correlate.direction_id}
          item={item}
          score={correlate}
          direction={steer.directions?.find((d) => d.id === correlate.direction_id) ?? null}
          directionsFailed={steer.directionsFailed}
          onBack={() => setCorrelate(null)}
          onOpen={onOpen}
        />
      )}
    </section>
  );
}

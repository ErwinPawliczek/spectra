"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import PopButton from "@/components/PopButton";
import { Scrollable } from "@/components/ScrollIndicator";
import type { Item } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { add, normalize, scale } from "@/lib/vec";
import Analysis from "./Analysis";
import Manipulate, { type VectorChip } from "./Manipulate";
import Popup from "./Popup";
import VectorValues from "./VectorValues";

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
  onOpen: (id: number) => void;
};

/** Mount with key={id} so manipulation state resets between emails. */
export default function EmailDetail({ item, id, error, onClose, onOpen }: Props) {
  const [chips, setChips] = useState<VectorChip[]>([]);
  // "closed" keeps it mounted, so a rewrite survives closing the popup.
  const [manipulate, setManipulate] = useState<"never" | "open" | "closed">("never");
  const [analyzing, setAnalyzing] = useState(false);

  const base = item?.embedding;
  const v = useMemo(
    () =>
      base && chips.length
        ? normalize(chips.reduce((sum, c) => add(sum, scale(c.vec, c.sign * c.strength)), base))
        : base,
    [base, chips],
  );

  const manipulating = manipulate === "open";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (analyzing) setAnalyzing(false);
      else if (manipulating) setManipulate("closed");
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, analyzing, manipulating]);

  const subject = item ? item.subject || "(no subject)" : "Loading…";

  return (
    <>
      <Popup
        name="email"
        label="Email"
        onClose={onClose}
        initial={() => ({ x: 12, y: 92 })}
        className="h-[92dvh] md:h-[min(700px,calc(100dvh-7rem))] md:w-[min(1010px,max(720px,calc(100vw-440px)))]"
        title={<h2 className="line-clamp-2 text-sm font-bold break-words">{subject}</h2>}
        actions={
          item && (
            <>
              <PopButton
                onClick={() => setManipulate(manipulating ? "closed" : "open")}
                aria-expanded={manipulating}
                className="text-xs aria-expanded:!border-white aria-expanded:!bg-white aria-expanded:!text-black"
              >
                Manipulate
              </PopButton>
              <PopButton onClick={() => setAnalyzing(true)} className="text-xs max-md:flex-1">
                Analyze vector in database
              </PopButton>
            </>
          )
        }
      >
        {error ? (
          <p role="alert" className="p-4 text-sm text-white/70">
            Could not load this email: {error}
          </p>
        ) : !item || !v ? (
          <div className="shimmer m-4 h-48 border border-white/10" />
        ) : (
          // One scroller when stacked; one per column on desktop.
          <Scrollable className="flex-1" innerClassName="overscroll-contain md:flex md:flex-col md:overflow-hidden">
            <div
              className={`grid grid-cols-[minmax(0,1fr)] md:min-h-0 md:flex-1 md:grid-cols-2 md:grid-rows-[minmax(0,1fr)] ${
                manipulating ? "max-md:pb-[55dvh]" : ""
              }`}
            >
              <Scrollable innerClassName="p-4 md:overscroll-contain">
                <Letter item={item} />
              </Scrollable>

              {/* On mobile the terrain moves up while manipulating, above the sheet. */}
              <div className={`flex min-w-0 flex-col gap-2 p-4 md:overflow-auto md:border-l md:border-white/10 ${manipulating ? "max-md:order-first max-md:py-2" : ""}`}>
                <VectorTerrain
                  vector={v}
                  className={manipulating ? "h-44 md:h-[min(420px,50dvh)]" : "h-64 md:h-[min(420px,50dvh)]"}
                />
                <p aria-live="polite" className="text-xs text-white/70">
                  {chips.length
                    ? `manipulated · ${chips.map((c) => `${c.sign > 0 ? "+" : "−"}${c.label} ${c.strength.toFixed(2)}`).join(" · ")}`
                    : "original vector"}
                </p>
                <VectorValues vector={v} />
              </div>
            </div>
          </Scrollable>
        )}
      </Popup>

      {manipulate !== "never" && item && v && (
        <Manipulate
          item={item}
          v={v}
          chips={chips}
          setChips={setChips}
          hidden={!manipulating}
          onClose={() => setManipulate("closed")}
        />
      )}

      {analyzing && item && (
        <Analysis key={id} item={item} onOpen={onOpen} onClose={() => setAnalyzing(false)} />
      )}
    </>
  );
}

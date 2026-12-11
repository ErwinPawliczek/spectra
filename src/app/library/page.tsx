"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsciiVideo from "@/components/AsciiVideo";
import Breadcrumbs from "@/components/library/Breadcrumbs";
import EmailDetail from "@/components/library/EmailDetail";
import MapCanvas from "@/components/library/MapCanvas";
import ResultsList, { ResultsSkeleton } from "@/components/library/ResultsList";
import { useSteer } from "@/components/library/useSteer";
import PopButton from "@/components/PopButton";
import {
  embed,
  getItem,
  mapPoints,
  searchItems,
  type Item,
  type ItemScore,
  type MapPoint,
  type SearchHit,
} from "@/lib/api";

const EXAMPLES = ["california power crisis", "raptor", "meeting tomorrow"];

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

// Stub: correlations are built in the next step.
function findCorrelations(direction: ItemScore) {
  console.log("find correlations", direction);
}

export default function Library() {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [keywordOnly, setKeywordOnly] = useState(false);

  const [points, setPoints] = useState<MapPoint[]>([]);
  const [mapError, setMapError] = useState(false);

  const [openId, setOpenId] = useState<number | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [itemError, setItemError] = useState<string | null>(null);

  const steer = useSteer(item);
  const resetSteer = steer.reset;

  const timer = useRef<number>(undefined);
  const searchSeq = useRef(0);
  const openSeq = useRef(0);
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mapPoints().then(setPoints, () => setMapError(true));
    return () => window.clearTimeout(timer.current);
  }, []);

  function search(q: string) {
    window.clearTimeout(timer.current);
    const seq = ++searchSeq.current;
    const text = q.trim();
    setSearchError(null);
    setLoading(!!text);
    if (!text) {
      setHits(null);
      return;
    }
    timer.current = window.setTimeout(async () => {
      try {
        const vec = await embed(text).catch(() => null);
        const rows = await searchItems(text, vec);
        if (seq !== searchSeq.current) return;
        setKeywordOnly(!vec);
        setHits(rows);
      } catch (e) {
        if (seq !== searchSeq.current) return;
        setHits(null);
        setSearchError(message(e));
      }
      setLoading(false);
    }, 350);
  }

  async function open(id: number) {
    const seq = ++openSeq.current;
    setOpenId(id);
    setItem(null);
    resetSteer();
    setItemError(null);
    // Mobile: bring the map above the bottom sheet so the ring is visible.
    if (window.matchMedia("(max-width: 767px)").matches) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      mapRef.current?.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    }
    try {
      const row = await getItem(id);
      if (seq === openSeq.current) setItem(row);
    } catch (e) {
      if (seq === openSeq.current) setItemError(message(e));
    }
  }

  const close = useCallback(() => {
    openSeq.current++;
    setOpenId(null);
    setItem(null);
    resetSteer();
  }, [resetSteer]);

  const highlights = useMemo(() => hits ?? [], [hits]);
  // The search hit has coordinates before the full email arrives.
  const selected = useMemo(
    () =>
      openId === null
        ? null
        : (item ?? highlights.find((h) => h.id === openId) ?? null),
    [openId, item, highlights],
  );

  return (
    <main
      className={`relative flex w-full flex-1 flex-col ${openId === null ? "" : "max-md:pb-[55dvh]"} md:grid md:h-[calc(100dvh-4.75rem)] md:flex-none md:grid-cols-[420px_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)] md:border-t md:border-white/10`}
    >
      <div aria-hidden className="fixed inset-0 -z-10">
        <AsciiVideo name="map" opacity={0.6} className="absolute inset-0 size-full motion-reduce:hidden" />
        <div className="absolute inset-0 bg-[#050505]/35" />
      </div>

      <div className="min-w-0 bg-[#050505]/90 p-4 md:col-start-1 md:row-start-1 md:border-r md:border-white/10">
        <form
          role="search"
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            search(query);
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search emails"
            placeholder="search the library"
            className="min-h-11 min-w-0 flex-1 border border-white/30 bg-transparent px-3 text-base outline-none focus:border-white"
          />
          <PopButton type="submit">Search</PopButton>
        </form>
        <div className="mt-2 flex gap-2 overflow-x-auto p-1.5 md:flex-wrap">
          {EXAMPLES.map((q) => (
            <PopButton
              key={q}
              onClick={() => {
                setQuery(q);
                search(q);
              }}
              className="shrink-0 text-xs whitespace-nowrap text-white/70"
            >
              {q}
            </PopButton>
          ))}
        </div>
      </div>

      <div
        ref={mapRef}
        className="relative flex h-[45vh] min-w-0 shrink-0 flex-col border-y border-white/10 bg-[#050505]/50 md:col-start-2 md:row-span-2 md:row-start-1 md:h-auto md:min-h-0 md:border-y-0"
      >
        {openId !== null && <Breadcrumbs steer={steer} />}
        <div className="relative min-h-0 flex-1">
          <MapCanvas
            points={points}
            highlights={highlights}
            selected={selected}
            cursor={steer.cursor}
            near={steer.near}
            trailKey={openId}
          />
          {!points.length && (
            <p role="status" className="absolute bottom-2 left-3 text-xs text-white/40">
              {mapError ? "map unavailable" : "loading map…"}
            </p>
          )}
        </div>
      </div>

      <div
        aria-live="polite"
        className="min-w-0 bg-[#050505]/90 p-4 md:col-start-1 md:row-start-2 md:overflow-y-auto md:border-r md:border-white/10 md:pt-2"
      >
        {loading ? (
          <ResultsSkeleton />
        ) : searchError ? (
          <p role="alert" className="text-sm text-white/70">
            Search failed: {searchError}
          </p>
        ) : hits?.length ? (
          <>
            <p className="mb-3 text-xs text-white/50">
              {hits.length} results{keywordOnly && " · keyword only"}
            </p>
            <ResultsList hits={hits} selectedId={openId} onOpen={open} />
          </>
        ) : (
          <div className="anim-fade flex flex-col items-center gap-4 py-6 text-center">
            <p className="text-sm text-white/60">
              {hits ? "No matches. " : ""}try: {EXAMPLES.join(", ")}
            </p>
          </div>
        )}
      </div>

      {openId !== null && (
        <EmailDetail
          key={openId}
          id={openId}
          item={item}
          error={itemError}
          onClose={close}
          onFindCorrelations={findCorrelations}
          steer={steer}
          onOpen={open}
        />
      )}
    </main>
  );
}

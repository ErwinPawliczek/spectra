"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsciiVideo from "@/components/AsciiVideo";
import Breadcrumbs from "@/components/library/Breadcrumbs";
import ChipBar, { type ChipType } from "@/components/library/ChipBar";
import EmailDetail from "@/components/library/EmailDetail";
import MapCanvas from "@/components/library/MapCanvas";
import ResultsList from "@/components/library/ResultsList";
import { useChipSearch } from "@/components/library/useChipSearch";
import { useSteer } from "@/components/library/useSteer";
import PopButton from "@/components/PopButton";
import { Scrollable } from "@/components/ScrollIndicator";
import {
  getItem,
  mapPoints,
  type ChipHit,
  type Item,
  type ItemScore,
  type MapPoint,
} from "@/lib/api";

const NO_HITS: ChipHit[] = [];

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

// Stub: correlations are built in the next step.
function findCorrelations(direction: ItemScore) {
  console.log("find correlations", direction);
}

const FADE =
  "absolute inset-0 transition-opacity duration-[800ms] motion-reduce:transition-none";

export default function Library() {
  const search = useChipSearch();
  const { results, loading, error, active } = search;

  const [points, setPoints] = useState<MapPoint[]>([]);
  const [mapError, setMapError] = useState(false);

  const [openId, setOpenId] = useState<number | null>(null);
  const [item, setItem] = useState<Item | null>(null);
  const [itemError, setItemError] = useState<string | null>(null);

  const [hoverId, setHoverId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(true); // mobile results sheet

  const steer = useSteer(item);
  const resetSteer = steer.reset;
  const openSeq = useRef(0);

  const loadMap = useCallback(() => {
    mapPoints().then(setPoints, () => setMapError(true));
  }, []);
  useEffect(loadMap, [loadMap]);

  async function open(id: number) {
    if (id === openId && !itemError) return;
    const seq = ++openSeq.current;
    setOpenId(id);
    setItem(null);
    setHoverId(null);
    resetSteer();
    setItemError(null);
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

  function addChip(type: ChipType, term: string) {
    setExpanded(true);
    setHoverId(null);
    search.add(type, term);
  }

  function removeChip(type: ChipType, term: string) {
    setHoverId(null);
    search.remove(type, term);
  }

  const highlights = results ?? NO_HITS;
  // Search hits and map dots have coordinates before the full email arrives.
  const selected = useMemo(
    () =>
      openId === null
        ? null
        : (item ??
          highlights.find((h) => h.id === openId) ??
          points.find((p) => p.id === openId) ??
          null),
    [openId, item, highlights, points],
  );
  const pulse = useMemo(
    () => highlights.find((h) => h.id === hoverId) ?? null,
    [highlights, hoverId],
  );

  const panel = active || openId !== null;
  // Keeps the map clear of the mobile bottom sheet.
  const inset =
    openId !== null || (active && expanded)
      ? "max-md:bottom-[55dvh]"
      : active
        ? "max-md:bottom-16"
        : "";

  return (
    <main className="relative flex h-[calc(100dvh-4.75rem)] w-full flex-col overflow-hidden border-t border-white/10 sm:h-[calc(100dvh-5rem)]">
      <h1 className="sr-only">Library</h1>
      <div aria-hidden className="fixed inset-0 -z-10">
        <div className={`${FADE} ${active ? "opacity-0" : "opacity-100"}`}>
          <AsciiVideo name="steer" opacity={0.6} className="absolute inset-0 size-full motion-reduce:hidden" />
        </div>
        <div className={`${FADE} ${active ? "opacity-100" : "opacity-0"}`}>
          <AsciiVideo name="timeline" opacity={0.6} className="absolute inset-0 size-full motion-reduce:hidden" />
        </div>
        <div className="absolute inset-0 bg-[#050505]/50" />
      </div>

      <ChipBar chips={search.chips} onAdd={addChip} onRemove={removeChip} />

      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <div
            className={`absolute inset-x-0 top-0 bottom-0 flex flex-col ${inset} ${
              // Keeps the map beside the desktop drawer (400px is the hidden list).
              openId !== null ? "lg:right-[calc(min(1100px,90vw)-400px)]" : ""
            }`}
          >
            {openId !== null && (
              <div className="shrink-0 lg:hidden">
                <Breadcrumbs steer={steer} />
              </div>
            )}
            <div className="relative min-h-0 flex-1">
              <MapCanvas
                points={points}
                highlights={highlights}
                selected={selected}
                cursor={steer.cursor}
                near={steer.near}
                trailKey={openId}
                dim={results !== null}
                pulse={pulse}
                onPick={open}
              />
              {!points.length &&
                (mapError ? (
                  <div role="alert" className="absolute bottom-3 left-3 flex items-center gap-3 text-xs">
                    Map unavailable.
                    <PopButton
                      onClick={() => {
                        setMapError(false);
                        loadMap();
                      }}
                    >
                      Retry
                    </PopButton>
                  </div>
                ) : (
                  <p role="status" className="absolute bottom-3 left-3 text-xs text-white/50">
                    loading map…
                  </p>
                ))}
            </div>
          </div>
        </div>

        {panel && (
          <aside
            aria-label="Top matches"
            className={`anim-sheet flex flex-col bg-[#050505] max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t max-md:border-white/30 md:w-[400px] md:shrink-0 md:border-l md:border-white/10 ${
              expanded ? "max-md:h-[55dvh]" : ""
            } ${openId !== null ? "invisible" : ""}`}
          >
            {active && (
              <>
                <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-2">
                  <h2 aria-live="polite" className="text-sm font-bold">
                    Top matches
                    <span className="ml-2 font-normal text-white/50">
                      {loading ? "searching…" : results ? results.length : ""}
                    </span>
                  </h2>
                  <PopButton
                    onClick={() => setExpanded(!expanded)}
                    aria-expanded={expanded}
                    className="text-xs md:!hidden"
                  >
                    {expanded ? "▼ hide" : "▲ show"}
                  </PopButton>
                </div>

                <Scrollable
                  className={`flex-1 ${expanded ? "" : "max-md:hidden"}`}
                  innerClassName="overscroll-contain px-4 pt-1.5 pb-4"
                >
                  {error && (
                    <div role="alert" className="mb-3 flex items-center justify-between gap-3 border border-white/40 p-3 text-xs">
                      <span className="min-w-0 break-words">Search failed: {error}</span>
                      <PopButton onClick={search.retry} className="shrink-0">
                        Retry
                      </PopButton>
                    </div>
                  )}
                  {results && (
                    <div
                      aria-busy={loading}
                      className={`transition-opacity motion-reduce:transition-none ${loading || error ? "opacity-50" : ""}`}
                    >
                      {results.length ? (
                        <ResultsList
                          hits={results}
                          selectedId={openId}
                          onOpen={open}
                          onHover={setHoverId}
                        />
                      ) : (
                        <p className="py-6 text-center text-sm text-white/60">
                          No emails match all keywords
                        </p>
                      )}
                    </div>
                  )}
                </Scrollable>
              </>
            )}
          </aside>
        )}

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
      </div>
    </main>
  );
}

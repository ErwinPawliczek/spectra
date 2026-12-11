"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AsciiVideo from "@/components/AsciiVideo";
import ChipBar, { type ChipType } from "@/components/library/ChipBar";
import EmailDetail from "@/components/library/EmailDetail";
import MapCanvas from "@/components/library/MapCanvas";
import ResultsList from "@/components/library/ResultsList";
import { useChipSearch } from "@/components/library/useChipSearch";
import PopButton from "@/components/PopButton";
import { Scrollable } from "@/components/ScrollIndicator";
import {
  getItem,
  mapPoints,
  type ChipHit,
  type Item,
  type MapPoint,
} from "@/lib/api";

const NO_HITS: ChipHit[] = [];

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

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
  }, []);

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
    active && expanded
      ? "max-md:bottom-[55dvh]"
      : active
        ? "max-md:bottom-16"
        : "";

  return (
    <main className="relative flex h-dvh w-full flex-col overflow-hidden">
      <h1 className="sr-only">Library</h1>
      <div aria-hidden className="fixed inset-0 -z-10">
        <div className={`${FADE} ${active ? "opacity-0" : "opacity-100"}`}>
          <AsciiVideo name="library" poster="/ascii/library.jpg" opacity={0.6} className="absolute inset-0 size-full motion-reduce:hidden" />
        </div>
        <div className={`${FADE} ${active ? "opacity-100" : "opacity-0"}`}>
          <AsciiVideo name="timeline" opacity={0.6} className="absolute inset-0 size-full motion-reduce:hidden" />
        </div>
        <div className="absolute inset-0 bg-[#050505]/50" />
      </div>

      <div className="flex items-start">
        <Link href="/" aria-label="Spectra home" className="flex min-h-11 shrink-0 items-center gap-2 px-3 pt-3 text-sm font-bold sm:pt-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" aria-hidden className="h-6 w-auto" />
          <span className="max-sm:hidden">Spectra</span>
        </Link>
        <div className="min-w-0 flex-1">
          <ChipBar chips={search.chips} onAdd={addChip} onRemove={removeChip} />
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <div className={`absolute inset-x-0 top-0 bottom-0 flex flex-col ${inset}`}>
            <div className="relative min-h-0 flex-1">
              <MapCanvas
                points={points}
                highlights={highlights}
                selected={selected}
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
            }`}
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
            onOpen={open}
          />
        )}
      </div>
    </main>
  );
}

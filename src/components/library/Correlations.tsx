"use client";

import { useEffect, useEffectEvent, useState, type ReactNode } from "react";
import AsciiVideo from "@/components/AsciiVideo";
import PopButton from "@/components/PopButton";
import { Scrollable } from "@/components/ScrollIndicator";
import {
  analyze,
  companions,
  echoes,
  trend,
  type Companion,
  type Direction,
  type Item,
  type ItemScore,
} from "@/lib/api";
import { formatDate } from "@/lib/format";
import TrendChart, { weeklyStats } from "./TrendChart";
import { label } from "./useSteer";

type Props = {
  item: Item;
  score: ItemScore;
  /** Null until the directions table has loaded. */
  direction: Direction | null;
  directionsFailed: boolean;
  onBack: () => void;
  onOpen: (id: number) => void;
};

type Load<T> = { data: T | null; error: string | null; retry: () => void };

/** One independent request, run when `key` is set or changes; null waits. */
function useLoad<T>(key: string | null, run: () => Promise<T>): Load<T> {
  const [state, setState] = useState<{ data: T | null; error: string | null }>({
    data: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);
  const request = useEffectEvent(run);
  useEffect(() => {
    if (key === null) return;
    let live = true;
    request().then(
      (data) => live && setState({ data, error: null }),
      (e) =>
        live &&
        setState({ data: null, error: e instanceof Error ? e.message : String(e) }),
    );
    return () => {
      live = false;
    };
  }, [key, attempt]);
  const retry = () => {
    setState({ data: null, error: null });
    setAttempt((n) => n + 1);
  };
  return { ...state, retry };
}

function Section<T>({
  title,
  load,
  height,
  children,
}: {
  title: string;
  load: Load<T>;
  height: string;
  children: (data: T) => ReactNode;
}) {
  return (
    <section className="border border-white/15 bg-[#050505]/85 p-3">
      <h3 className="mb-3 text-sm font-bold">{title}</h3>
      {load.error ? (
        <div role="alert" className="flex items-center justify-between gap-3 text-xs">
          <span className="min-w-0 break-words text-white/70">
            Could not load: {load.error}
          </span>
          <PopButton onClick={load.retry} className="shrink-0 text-xs">
            Retry
          </PopButton>
        </div>
      ) : load.data === null ? (
        <div className={`shimmer border border-white/10 ${height}`} />
      ) : (
        children(load.data)
      )}
    </section>
  );
}

// Notes are rate limited server side, so each stats payload is asked for once.
const notes = new Map<string, ReturnType<typeof analyze>>();

function note(json: string) {
  let pending = notes.get(json);
  if (!pending) {
    pending = analyze(JSON.parse(json));
    pending.catch(() => notes.delete(json));
    notes.set(json, pending);
  }
  return pending;
}

export default function Correlations({
  item,
  score,
  direction,
  directionsFailed,
  onBack,
  onOpen,
}: Props) {
  const vec = direction?.vec;
  const id = score.direction_id;
  const name = label(score.name);

  // The panel is keyed by direction (and its parent by email), so these run once.
  const ready = vec ? "ready" : null;
  const weeks = useLoad(ready, () => trend(vec!));
  const later = useLoad(ready, () => echoes(item.id, vec!, 8));
  const others = useLoad("ready", () => companions(id));

  const stats =
    weeks.data?.length && others.data
      ? JSON.stringify({
          direction: name,
          ...weeklyStats(weeks.data),
          top_companions: others.data
            .slice(0, 3)
            .map((c) => ({ name: label(c.name), r: Number(c.r.toFixed(2)) })),
        })
      : null;
  const analysis = useLoad(stats, () => note(stats!));

  // Without the direction vector, two of the sections can never load.
  const noVec = !direction && directionsFailed ? "direction unavailable" : null;
  const withVecError = <T,>(l: Load<T>) => (noVec ? { ...l, error: noVec } : l);

  return (
    <div
      role="dialog"
      aria-label={`Vector correlations: ${name}`}
      className="anim-fade fixed inset-0 z-[60] flex flex-col bg-[#050505] md:absolute md:z-30"
    >
      <AsciiVideo name="timeline" className="absolute inset-0 size-full motion-reduce:hidden" opacity={0.5} />
      <div aria-hidden className="absolute inset-0 bg-[#050505]/70" />

      <header className="relative flex shrink-0 items-center gap-3 border-b border-white/10 bg-[#050505]/90 p-4">
        <PopButton onClick={onBack} className="shrink-0 text-sm">
          ← Back
        </PopButton>
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold">{name}</h2>
          <p className="text-xs text-white/60">Find Vector Correlations</p>
        </div>
      </header>

      <Scrollable className="relative flex-1" innerClassName="overscroll-contain p-4">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <Section title="Weekly timeline" load={withVecError(weeks)} height="h-72">
              {(rows) =>
                rows.length ? (
                  <TrendChart rows={rows} sentAt={item.sent_at} />
                ) : (
                  <p className="text-xs text-white/60">No weekly data.</p>
                )
              }
            </Section>
          </div>

          <Section title="Echoes · later emails" load={withVecError(later)} height="h-64">
            {(rows) => {
              if (!rows.length) {
                return <p className="text-xs text-white/60">No later emails.</p>;
              }
              const lo = Math.min(...rows.map((r) => r.score));
              const span = Math.max(...rows.map((r) => r.score)) - lo;
              return (
                <ul className="flex flex-col gap-3 pl-1.5">
                  {rows.map((r) => (
                    <li key={r.id}>
                      <PopButton
                        onClick={() => onOpen(r.id)}
                        className="w-full flex-col !items-stretch gap-1 !px-3 text-left text-xs"
                      >
                        <span className="truncate font-bold">{r.subject || "(no subject)"}</span>
                        <span className="flex justify-between gap-3 text-white/60">
                          <span className="truncate">{r.sender}</span>
                          <span className="shrink-0">{formatDate(r.sent_at)}</span>
                        </span>
                        <span role="img" aria-label={`score ${r.score.toFixed(3)}`} className="h-0.5 bg-white/10">
                          <span
                            className="block h-full bg-white"
                            style={{ width: `${span ? 10 + (90 * (r.score - lo)) / span : 100}%` }}
                          />
                        </span>
                      </PopButton>
                    </li>
                  ))}
                </ul>
              );
            }}
          </Section>

          <div className="flex min-w-0 flex-col gap-4">
            <Section title="Companions" load={others} height="h-48">
              {(rows) => <Bars rows={rows.slice(0, 6)} />}
            </Section>

            <Section
              title="Analyst note · Claude Haiku"
              load={
                // The note needs both inputs; say so instead of waiting forever.
                weeks.error || others.error || noVec || weeks.data?.length === 0
                  ? { ...analysis, error: "needs the timeline and companions" }
                  : analysis
              }
              height="h-24"
            >
              {(out) => (
                <>
                  <p className="text-sm leading-relaxed break-words">{out.note}</p>
                  <p className="mt-2 text-[10px] text-white/40">{out.model}</p>
                </>
              )}
            </Section>
          </div>
        </div>
      </Scrollable>
    </div>
  );
}

/** Diverging bars around zero: positive right and white, negative left and gray. */
function Bars({ rows }: { rows: Companion[] }) {
  const max = Math.max(...rows.map((c) => Math.abs(c.r)), 0.01);
  return (
    <ul className="flex flex-col gap-2 text-xs">
      {rows.map((c) => (
        <li key={c.direction_id}>
          <div className="flex justify-between gap-3">
            <span className="truncate">{label(c.name)}</span>
            <span className="shrink-0 text-white/60">
              {c.r >= 0 ? "moves with" : "moves against"} · {c.r.toFixed(2)}
            </span>
          </div>
          <div aria-hidden className="relative mt-1 h-1.5 bg-white/10">
            <span
              className={`absolute inset-y-0 ${c.r >= 0 ? "left-1/2 bg-white" : "right-1/2 bg-gray-500"}`}
              style={{ width: `${(50 * Math.abs(c.r)) / max}%` }}
            />
            <span className="absolute -inset-y-0.5 left-1/2 w-px bg-white/50" />
          </div>
        </li>
      ))}
    </ul>
  );
}

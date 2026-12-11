"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  getDirections,
  getPca,
  matchItems,
  type Direction,
  type Item,
  type MatchHit,
} from "@/lib/api";
import { add, normalize, project, scale, type Pca, type Vec } from "@/lib/vec";

export type SteerDirection = Pick<
  Direction,
  "name" | "pos_text" | "neg_text" | "vec"
>;
export type Step = { name: string; alpha: number; v: Vec };

export const label = (name: string) => name.replaceAll("_", " ");

/** "+nervous 0.6" */
export const stepLabel = (name: string, alpha: number) =>
  `${alpha < 0 ? "−" : "+"}${label(name)} ${Number(Math.abs(alpha).toFixed(2))}`;

const NO_MATCHES: MatchHit[] = [];

/** Steering state for the open email. Call reset() when the email changes. */
export function useSteer(item: Item | null) {
  const [directions, setDirections] = useState<Direction[] | null>(null);
  const [directionsFailed, setDirectionsFailed] = useState(false);
  const [pca, setPca] = useState<Pca | null>(null);

  const [direction, setDirection] = useState<SteerDirection | null>(null);
  const [alpha, setAlpha] = useState(0);
  const [steps, setSteps] = useState<Step[]>([]);

  // `v` after the debounce, and its neighbors; both tagged with the email id.
  const [settled, setSettled] = useState<{ id: number; v: Vec } | null>(null);
  const [found, setFound] = useState<{ id: number; hits: MatchHit[] } | null>(
    null,
  );
  const [matchFailed, setMatchFailed] = useState(false);

  useEffect(() => {
    getDirections().then(setDirections, () => setDirectionsFailed(true));
    getPca().then(setPca, () => {}); // without it there is just no cursor
  }, []);

  const id = item?.id;
  const base = steps.at(-1)?.v ?? item?.embedding ?? null;
  const v = useMemo(
    () =>
      base && direction && alpha
        ? normalize(add(base, scale(direction.vec, alpha)))
        : base,
    [base, direction, alpha],
  );

  useEffect(() => {
    if (!v || id === undefined) return;
    let live = true;
    const timer = window.setTimeout(() => {
      setSettled({ id, v });
      matchItems(v, 9).then(
        (rows) => {
          if (!live) return;
          setMatchFailed(false);
          setFound({ id, hits: rows.filter((h) => h.id !== id).slice(0, 8) });
        },
        () => live && setMatchFailed(true),
      );
    }, 150);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [v, id]);

  const cursor = useMemo(() => {
    if (!pca || !settled || settled.id !== id) return null;
    const [x, y] = project(settled.v, pca);
    return { x, y };
  }, [pca, settled, id]);

  const lock = () => {
    if (!v || !direction || !alpha) return;
    setSteps([...steps, { name: direction.name, alpha, v }]);
    setAlpha(0);
  };

  /** Back to the first `count` locked steps (0 = origin). */
  const jump = (count: number) => {
    setSteps(steps.slice(0, count));
    setAlpha(0);
  };

  const reset = useCallback(() => {
    setDirection(null);
    setAlpha(0);
    setSteps([]);
    setMatchFailed(false);
  }, []);

  return {
    directions,
    directionsFailed,
    direction,
    setDirection,
    alpha,
    setAlpha,
    steps,
    v,
    cursor,
    matches: found && found.id === id ? found.hits : null,
    near: found && found.id === id ? found.hits : NO_MATCHES,
    matchFailed,
    lock,
    jump,
    reset,
  };
}

export type Steer = ReturnType<typeof useSteer>;

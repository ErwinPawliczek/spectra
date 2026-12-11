"use client";

import { useState, type RefObject } from "react";

export const SERIF = "Georgia, 'Iowan Old Style', serif";

export function useReducedMotion() {
  // Demos only mount after a click, so window is always there.
  const [reduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  return reduced;
}

/** Timeouts for a demo script. stop() clears them, leaving the script parked. */
export function timeline() {
  const timers = new Set<number>();
  let stopped = false;
  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      if (stopped) return;
      const id = window.setTimeout(() => {
        timers.delete(id);
        resolve();
      }, ms);
      timers.add(id);
    });
  const stop = () => {
    stopped = true;
    timers.forEach((id) => window.clearTimeout(id));
  };
  return { wait, stop };
}

export type Point = { x: number; y: number };

/** Middle of an element, in the coordinates of a positioned ancestor. */
export function centerOf(
  el: RefObject<HTMLElement | null>,
  box: RefObject<HTMLElement | null>,
): Point | null {
  if (!el.current || !box.current) return null;
  const a = el.current.getBoundingClientRect();
  const b = box.current.getBoundingClientRect();
  return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 };
}

/** Scroll only the popup body (never the page) so that el is in view. */
export function follow(el: HTMLElement | null) {
  let box = el?.parentElement;
  while (box && getComputedStyle(box).overflowY !== "auto") box = box.parentElement;
  if (!el || !box) return;
  const a = el.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (a.top >= b.top && a.bottom <= b.bottom) return;
  const by = Math.min(a.top - b.top - 12, a.bottom - b.bottom + 12);
  box.scrollBy({ top: by, behavior: "smooth" });
}

export function toTop(el: HTMLElement | null) {
  let box = el?.parentElement;
  while (box && getComputedStyle(box).overflowY !== "auto") box = box.parentElement;
  box?.scrollTo({ top: 0 });
}

export const PRESSED = {
  transform: "translate(2px, 2px)",
  boxShadow: "none",
  background: "#000",
  color: "#fff",
} as const;

export function FakeCursor({ at }: { at: Point | null }) {
  return (
    <svg
      aria-hidden
      width="20"
      height="24"
      viewBox="0 0 20 24"
      className="pointer-events-none absolute top-0 left-0 z-10 transition-[transform,opacity] duration-700 ease-in-out"
      style={{
        transform: at
          ? `translate(${at.x}px, ${at.y}px)`
          : "translate(calc(min(90vw, 900px)), 360px)",
        opacity: at ? 1 : 0,
      }}
    >
      <path d="M1 1v18l5-4 3 8 4-2-3-7h7z" fill="#000" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

export const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import PopButton from "@/components/PopButton";

type XY = { x: number; y: number };

// Positions survive closing a popup or switching emails.
const saved = new Map<string, XY>();
let front = 30;

type Props = {
  name: string;
  /** Accessible name of the dialog. */
  label: string;
  title: ReactNode;
  actions?: ReactNode;
  onClose: () => void;
  /** Desktop position before the first drag. */
  initial: (width: number, height: number) => XY;
  /** Size, per breakpoint. */
  className?: string;
  /** White popup instead of the dark one. */
  light?: boolean;
  hidden?: boolean;
  children: ReactNode;
};

/** Draggable by its top bar from 768px up; a bottom sheet below. */
export default function Popup({
  name,
  label,
  title,
  actions,
  onClose,
  initial,
  className = "",
  light,
  hidden,
  children,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const grab = useRef<XY | null>(null);
  // Only ever mounted after a click, so window exists.
  const [pos, setPos] = useState(() => saved.get(name) ?? initial(window.innerWidth, window.innerHeight));
  const [z, setZ] = useState(() => ++front);

  const raise = () => {
    if (z !== front) setZ(++front);
  };

  function place(p: XY) {
    const el = ref.current;
    if (!el?.offsetWidth) return;
    const x = Math.max(0, Math.min(p.x, window.innerWidth - el.offsetWidth));
    const y = Math.max(0, Math.min(p.y, window.innerHeight - el.offsetHeight));
    setPos((old) => (old.x === x && old.y === y ? old : { x, y }));
  }

  // Content and window size changes must not push the popup off screen.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const keep = () => {
      if (!el.offsetWidth) return;
      setPos((p) => {
        const x = Math.max(0, Math.min(p.x, window.innerWidth - el.offsetWidth));
        const y = Math.max(0, Math.min(p.y, window.innerHeight - el.offsetHeight));
        return p.x === x && p.y === y ? p : { x, y };
      });
    };
    const observer = new ResizeObserver(keep);
    observer.observe(el);
    window.addEventListener("resize", keep);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", keep);
    };
  }, []);

  useEffect(() => {
    saved.set(name, pos);
  }, [name, pos]);

  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || (e.target as Element).closest("button, input, a")) return;
    if (!window.matchMedia("(min-width: 768px)").matches) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
  }

  const drop = () => {
    grab.current = null;
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={label}
      onPointerDownCapture={raise}
      style={{ "--x": `${pos.x}px`, "--y": `${pos.y}px`, zIndex: z } as React.CSSProperties}
      className={`anim-fade fixed flex-col border max-md:inset-x-0 max-md:bottom-0 md:top-(--y) md:left-(--x) md:max-w-[calc(100vw-1rem)] md:shadow-[10px_10px_0_0_rgb(0_0_0/0.65)] ${
        light ? "border-black bg-white text-black [color-scheme:light]" : "border-white/60 bg-[#050505] text-white"
      } ${hidden ? "hidden" : "flex"} ${className}`}
    >
      <div
        data-testid={`${name}-bar`}
        onPointerDown={down}
        onPointerMove={(e) => grab.current && place({ x: e.clientX - grab.current.x, y: e.clientY - grab.current.y })}
        onPointerUp={drop}
        onPointerCancel={drop}
        className={`flex shrink-0 flex-wrap items-center gap-3 border-b px-3 py-2 md:cursor-move md:touch-none md:select-none ${
          light ? "border-black" : "border-white/20"
        }`}
      >
        <div className="min-w-0 flex-1">{title}</div>
        {actions && <div className="flex flex-wrap gap-3 max-md:order-last max-md:w-full">{actions}</div>}
        <PopButton
          onClick={onClose}
          aria-label={`Close ${label}`}
          className={`shrink-0 !px-0 ${light ? "btn-light" : ""}`}
        >
          ✕
        </PopButton>
      </div>
      {children}
    </div>
  );
}

"use client";

import {
  useEffect,
  useRef,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from "react";

const MIN_THUMB = 24;
const HIDE_MS = 800;

type Props = {
  /** Scrolling element; leave out to follow the window. */
  target?: RefObject<HTMLDivElement | null>;
};

/** Floating thumb standing in for the native scrollbar. */
export default function ScrollIndicator({ target }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; top: number } | null>(null);
  // Set by the effect, so drag handlers can reveal and release the thumb.
  const reveal = useRef<() => void>(() => {});

  const scroller = () =>
    target ? target.current : (document.documentElement as HTMLElement);

  useEffect(() => {
    const thumb = ref.current;
    const el = target ? target.current : document.documentElement;
    if (!thumb || !el) return;
    // Hovering the wrapper keeps the thumb visible; the page has no wrapper.
    const box = target ? el.parentElement! : thumb;
    let hover = false;
    let timer = 0;

    const update = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const range = scrollHeight - clientHeight;
      thumb.style.display = range > 1 ? "" : "none";
      if (range <= 1) return;
      const height = Math.max(
        MIN_THUMB,
        (clientHeight / scrollHeight) * clientHeight,
      );
      const top = Math.min(1, Math.max(0, scrollTop / range));
      thumb.style.height = `${height}px`;
      thumb.style.transform = `translateY(${top * (clientHeight - height)}px)`;
    };
    const show = () => {
      window.clearTimeout(timer);
      thumb.style.opacity = "1";
      timer = window.setTimeout(() => {
        if (!hover && !drag.current) thumb.style.opacity = "0";
      }, HIDE_MS);
    };
    reveal.current = show;

    const onScroll = () => {
      update();
      show();
    };
    const onEnter = () => {
      hover = true;
      update();
      show();
    };
    const onLeave = () => {
      hover = false;
      show();
    };

    const events: EventTarget = target ? el : window;
    events.addEventListener("scroll", onScroll, { passive: true });
    box.addEventListener("pointerenter", onEnter);
    box.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", update);

    // Content and size changes move the thumb without a scroll event.
    const content = target ? el : document.body;
    const resized = new ResizeObserver(update);
    resized.observe(content);
    const mutated = new MutationObserver(update);
    mutated.observe(content, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    update();

    return () => {
      window.clearTimeout(timer);
      events.removeEventListener("scroll", onScroll);
      box.removeEventListener("pointerenter", onEnter);
      box.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", update);
      resized.disconnect();
      mutated.disconnect();
    };
  }, [target]);

  function down(e: PointerEvent<HTMLDivElement>) {
    const el = scroller();
    if (!el || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, top: el.scrollTop };
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const el = scroller();
    if (!el || !drag.current) return;
    const free = el.clientHeight - e.currentTarget.offsetHeight;
    if (free <= 0) return;
    el.scrollTop =
      drag.current.top +
      ((e.clientY - drag.current.y) * (el.scrollHeight - el.clientHeight)) / free;
  }

  function up() {
    drag.current = null;
    reveal.current();
  }

  return (
    <div
      ref={ref}
      aria-hidden
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      style={{ opacity: 0 }}
      className={`pointer-events-none top-0 right-0 flex w-3 touch-none justify-end pr-0.5 transition-opacity duration-200 select-none pointer-fine:pointer-events-auto motion-reduce:transition-none ${
        target ? "absolute z-20" : "fixed z-50"
      }`}
    >
      <span className="h-full w-1 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.4)]" />
    </div>
  );
}

/** A scrolling panel with the floating indicator. */
export function Scrollable({
  children,
  className = "",
  innerClassName = "",
}: {
  children: ReactNode;
  /** Sizing and placement of the wrapper. */
  className?: string;
  /** Padding and layout of the scrolling element. */
  innerClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div className={`relative flex min-h-0 min-w-0 flex-col ${className}`}>
      <div ref={ref} className={`min-h-0 flex-auto overflow-auto ${innerClassName}`}>
        {children}
      </div>
      <ScrollIndicator target={ref} />
    </div>
  );
}

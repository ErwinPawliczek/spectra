"use client";

import { useEffect, type ReactNode } from "react";
import PopButton from "@/components/PopButton";
import { Scrollable } from "@/components/ScrollIndicator";

export default function DemoPopup({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="anim-fade fixed inset-0 z-[60] flex items-end justify-center bg-black/70 md:items-center"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="anim-sheet fixed inset-x-0 bottom-0 flex max-h-[90dvh] flex-col border border-[#ddd] bg-white text-left text-black shadow-[8px_8px_0_0_#000] md:static md:w-[min(960px,95vw)]"
      >
        <div className="flex items-center gap-3 border-b border-[#ddd] px-4 py-2">
          <span className="border border-black px-1.5 py-0.5 text-[10px] uppercase">Example</span>
          <h2 className="min-w-0 flex-1 text-sm font-bold">{title}</h2>
          <PopButton onClick={onClose} aria-label="Close" className="btn-light" autoFocus>
            ✕
          </PopButton>
        </div>
        <Scrollable className="flex-auto" innerClassName="overflow-x-hidden">
          {children}
        </Scrollable>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import PopButton from "@/components/PopButton";

export type ChipType = "kw" | "vec";
export type Chips = Record<ChipType, string[]>;

type Props = {
  chips: Chips;
  onAdd: (type: ChipType, term: string) => void;
  onRemove: (type: ChipType, term: string) => void;
};

const KINDS = [
  { type: "kw", label: "Keyword Search", placeholder: "keyword…" },
  { type: "vec", label: "Vector Search", placeholder: "meaning…" },
] as const;

export default function ChipBar({ chips, onAdd, onRemove }: Props) {
  return (
    <div className="relative z-10 flex shrink-0 flex-wrap items-center gap-x-4 border-b border-white/10 bg-[#050505]/90 px-2 py-1">
      {KINDS.map(({ type, label, placeholder }) => (
        <div key={type} className="flex max-w-full min-w-0 items-center gap-1">
          <MorphBox
            label={label}
            placeholder={placeholder}
            onAdd={(term) => onAdd(type, term)}
          />
          <ul
            aria-label={`${label} terms`}
            className="flex min-w-0 gap-3 overflow-x-auto p-1.5 empty:hidden"
          >
            {chips[type].map((term) => (
              <li
                key={term}
                className={`anim-fade flex shrink-0 items-center border border-white pl-3 text-sm whitespace-nowrap ${
                  type === "kw" ? "bg-white text-black" : "bg-[#050505] text-white"
                }`}
              >
                <span className="mr-1 opacity-60">{type}:</span>
                <span className="mr-2 max-w-48 truncate">{term}</span>
                <PopButton
                  onClick={() => onRemove(type, term)}
                  aria-label={`Remove ${label.split(" ")[0].toLowerCase()} ${term}`}
                  className="!border-0 !px-0 text-white"
                >
                  ×
                </PopButton>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** A button that morphs into a text input; Enter submits and keeps it open. */
function MorphBox({
  label,
  placeholder,
  onAdd,
}: {
  label: string;
  placeholder: string;
  onAdd: (term: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  return (
    <div
      className={`shrink-0 p-1.5 transition-[width] duration-200 ease-out motion-reduce:transition-none ${
        open ? "w-60 md:w-72" : "w-44"
      }`}
    >
      {open ? (
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              const term = value.trim();
              if (term) onAdd(term);
              setValue("");
            } else if (e.key === "Escape") {
              // Don't also close an open email.
              e.stopPropagation();
              if (value) setValue("");
              else setOpen(false);
            }
          }}
          onBlur={() => {
            if (!value.trim()) {
              setValue("");
              setOpen(false);
            }
          }}
          enterKeyHint="search"
          aria-label={label}
          placeholder={placeholder}
          className="block h-11 w-full min-w-0 border border-white/50 bg-[#050505] px-3 text-base outline-none focus:-translate-x-1 focus:-translate-y-1 focus:border-white focus:shadow-[6px_6px_0_0_#fff] motion-reduce:focus:translate-none"
        />
      ) : (
        <PopButton
          onClick={() => setOpen(true)}
          className="w-full text-sm whitespace-nowrap"
        >
          {label}
        </PopButton>
      )}
    </div>
  );
}

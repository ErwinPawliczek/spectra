"use client";

import { useRef, useState } from "react";
import PopButton from "@/components/PopButton";
import { embed, type Item } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { add, normalize, scale } from "@/lib/vec";
import Rewrite from "./Rewrite";
import { label, type Steer, type SteerDirection } from "./useSteer";

type Props = {
  item: Item;
  steer: Steer;
  onOpen: (id: number) => void;
};

const CHIP =
  "shrink-0 text-xs whitespace-nowrap aria-pressed:!border-white aria-pressed:!bg-white aria-pressed:!text-black";
const INPUT =
  "min-h-11 w-full min-w-0 border border-white/30 bg-[#050505] px-3 text-base outline-none focus:border-white";

export default function SteerPanel({ item, steer, onOpen }: Props) {
  const { directions, direction, setDirection, alpha, setAlpha } = steer;
  const [custom, setCustom] = useState(false);
  const [pos, setPos] = useState("");
  const [neg, setNeg] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  function pick(d: SteerDirection | null, isCustom = false) {
    seq.current++; // drop any custom embedding still in flight
    setBusy(false);
    setError(null);
    setCustom(isCustom);
    setDirection(d);
    if (!d) setAlpha(0);
  }

  async function applyCustom() {
    const p = pos.trim();
    const n = neg.trim();
    if (!p || !n) return setError("fill in both fields");
    const run = ++seq.current;
    setBusy(true);
    setError(null);
    try {
      const [a, b] = await embed([p, n]);
      if (run !== seq.current) return;
      setDirection({
        name: p,
        pos_text: p,
        neg_text: n,
        vec: normalize(add(a, scale(b, -1))),
      });
    } catch (e) {
      if (run !== seq.current) return;
      setError(e instanceof Error ? e.message : String(e));
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-sm font-bold">Steer</h3>

      <div className="flex gap-2 overflow-x-auto p-1.5">
        {directions?.map((d) => (
          <PopButton
            key={d.id}
            onClick={() => pick(d)}
            aria-pressed={!custom && direction?.name === d.name}
            className={CHIP}
          >
            {label(d.name)}
          </PopButton>
        ))}
        <PopButton
          onClick={() => !custom && pick(null, true)}
          aria-pressed={custom}
          className={CHIP}
        >
          custom
        </PopButton>
      </div>
      {!directions && (
        <p className="text-xs text-white/60">
          {steer.directionsFailed ? "Directions unavailable." : "loading directions…"}
        </p>
      )}

      {custom && (
        <form
          className="anim-fade flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            applyCustom();
          }}
        >
          <input
            value={pos}
            onChange={(e) => setPos(e.target.value)}
            aria-label="Toward"
            placeholder="toward…"
            className={INPUT}
          />
          <input
            value={neg}
            onChange={(e) => setNeg(e.target.value)}
            aria-label="Away from"
            placeholder="away from…"
            className={INPUT}
          />
          <PopButton type="submit" disabled={busy} className="self-start text-xs">
            {busy ? "embedding…" : "apply"}
          </PopButton>
        </form>
      )}
      {error && (
        <p role="alert" className="text-xs text-white/70">
          {error}
        </p>
      )}

      <div>
        <input
          type="range"
          min={-1}
          max={1}
          step={0.05}
          value={alpha}
          disabled={!direction}
          onChange={(e) => setAlpha(Number(e.target.value))}
          aria-label="Steering strength"
          className="steer-range"
        />
        <div className="flex justify-between text-xs text-white/60">
          <span>away ←</span>
          <span className="text-white">
            {direction ? `α ${alpha.toFixed(2)}` : "pick a direction"}
          </span>
          <span>→ toward</span>
        </div>
      </div>

      <PopButton
        onClick={steer.lock}
        disabled={!direction || !alpha}
        className="self-start text-xs disabled:pointer-events-none disabled:opacity-40"
      >
        Lock
      </PopButton>

      <h4 className="text-xs text-white/50">nearest emails</h4>
      {steer.matchFailed && (
        <p role="alert" className="text-xs text-white/70">
          Could not load nearest emails.
        </p>
      )}
      {steer.matches ? (
        <ul className="flex flex-col gap-3">
          {steer.matches.slice(0, 5).map((h) => (
            <li key={h.id} className="anim-fade">
              <PopButton
                onClick={() => onOpen(h.id)}
                className="w-full flex-col !items-stretch gap-1.5 !px-3 text-left text-xs"
              >
                <span className="truncate font-bold">
                  {h.subject || "(no subject)"}
                </span>
                <span className="flex justify-between gap-3 text-white/60">
                  <span className="truncate">{h.sender}</span>
                  <span className="shrink-0">{formatDate(h.sent_at)}</span>
                </span>
                <span
                  role="img"
                  aria-label={`similarity ${h.similarity.toFixed(2)}`}
                  className="h-1 bg-white/10"
                >
                  <span
                    className="block h-full bg-white"
                    style={{
                      width: `${Math.min(100, Math.max(1, h.similarity * 100))}%`,
                    }}
                  />
                </span>
              </PopButton>
            </li>
          ))}
        </ul>
      ) : (
        !steer.matchFailed && <div className="shimmer h-40 border border-white/10" />
      )}

      <Rewrite item={item} direction={direction} alpha={alpha} v={steer.v} />
    </div>
  );
}

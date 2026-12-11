import PopButton from "@/components/PopButton";
import type { ChipHit } from "@/lib/api";
import { formatDate } from "@/lib/format";

type Props = {
  hits: ChipHit[];
  selectedId: number | null;
  onOpen: (id: number) => void;
  onHover: (id: number | null) => void;
};

/** Renders <<…>> as <mark> through React text nodes, so no HTML is injected. */
function Headline({ text }: { text: string }) {
  // Start close to the first hit, so it survives the two-line clamp.
  const first = text.indexOf("<<");
  const shown = first > 60 ? `…${text.slice(first - 40)}` : text;
  // Odd parts are the captured hits.
  return shown.split(/<<([\s\S]*?)>>/).map((part, i) =>
    i % 2 ? (
      <mark key={i} className="bg-white text-black">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

export default function ResultsList({ hits, selectedId, onOpen, onHover }: Props) {
  const sims = hits.flatMap((h) => h.similarity ?? []);
  const min = Math.min(...sims);
  const span = Math.max(...sims) - min;
  // Scaled across the current results, so small differences stay visible.
  const width = (s: number) => (span ? 8 + (92 * (s - min)) / span : 100);

  return (
    <ul className="flex flex-col gap-3">
      {hits.map((h) => (
        <li key={h.id}>
          <PopButton
            onClick={() => onOpen(h.id)}
            onMouseEnter={() => onHover(h.id)}
            onMouseLeave={() => onHover(null)}
            onFocus={() => onHover(h.id)}
            onBlur={() => onHover(null)}
            aria-current={h.id === selectedId}
            className="w-full flex-col !items-stretch gap-1 !px-3 !py-3 text-left aria-[current=true]:!border-white"
          >
            <span className="truncate text-sm font-bold">
              {h.subject || "(no subject)"}
            </span>
            <span className="flex justify-between gap-3 text-xs text-white/60">
              <span className="truncate">{h.sender}</span>
              <span className="shrink-0">{formatDate(h.sent_at)}</span>
            </span>
            <span className="line-clamp-2 text-xs break-words text-white/60">
              {h.headline ? <Headline text={h.headline} /> : h.snippet}
            </span>
            {h.similarity !== null && (
              <span
                role="img"
                aria-label={`similarity ${h.similarity.toFixed(2)}`}
                className="mt-1 h-0.5 bg-white/10"
              >
                <span
                  className="block h-full bg-white"
                  style={{ width: `${width(h.similarity)}%` }}
                />
              </span>
            )}
          </PopButton>
        </li>
      ))}
    </ul>
  );
}

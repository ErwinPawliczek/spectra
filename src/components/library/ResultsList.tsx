import PopButton from "@/components/PopButton";
import type { SearchHit } from "@/lib/api";
import { formatDate } from "@/lib/format";

type Props = {
  hits: SearchHit[];
  selectedId: number | null;
  onOpen: (id: number) => void;
};

export function ResultsSkeleton() {
  return (
    <div role="status" aria-label="Searching" className="flex flex-col gap-3">
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="shimmer h-28 border border-white/10" />
      ))}
    </div>
  );
}

export default function ResultsList({ hits, selectedId, onOpen }: Props) {
  return (
    <ul className="anim-fade flex flex-col gap-3">
      {hits.map((h) => (
        <li key={h.id}>
          <PopButton
            onClick={() => onOpen(h.id)}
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
            <span className="line-clamp-2 text-xs break-words text-white/50">
              {h.snippet}
            </span>
          </PopButton>
        </li>
      ))}
    </ul>
  );
}

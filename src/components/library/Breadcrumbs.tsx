import PopButton from "@/components/PopButton";
import { stepLabel, type Steer } from "./useSteer";

export default function Breadcrumbs({ steer }: { steer: Steer }) {
  const { steps, direction, alpha, jump } = steer;
  const crumbs = ["origin", ...steps.map((s) => stepLabel(s.name, s.alpha))];
  const pending = direction && alpha ? stepLabel(direction.name, alpha) : null;

  return (
    <nav
      aria-label="Steering steps"
      className="shrink-0 overflow-x-auto border-b border-white/10 bg-[#050505]/90"
    >
      <ol className="flex w-max items-center gap-2 p-2 text-xs whitespace-nowrap">
        {crumbs.map((text, i) => (
          <li key={i} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>→</span>}
            <PopButton
              onClick={() => jump(i)}
              aria-current={!pending && i === steps.length ? "step" : undefined}
              className="text-xs aria-[current=step]:!border-white"
            >
              {text}
            </PopButton>
          </li>
        ))}
        {pending && (
          <li className="flex items-center gap-2">
            <span aria-hidden>→</span>
            <span className="border border-dashed border-white/40 px-3 py-2 text-white/70">
              {pending}
            </span>
          </li>
        )}
      </ol>
    </nav>
  );
}

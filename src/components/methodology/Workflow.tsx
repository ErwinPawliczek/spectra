import { Fragment, type CSSProperties } from "react";
import BrandLogo, { type Brand } from "./BrandLogo";
import "./workflow.css";

type Step = {
  title: string;
  detail: string;
  formula?: string;
  brands: Brand[];
};

const steps: Step[] = [
  {
    title: "Enron emails",
    detail: "3,960 emails, sampled 2000–2002",
    brands: [],
  },
  {
    title: "gte-small embeddings",
    detail: "384-d unit vectors, one per email",
    brands: ["huggingface"],
  },
  {
    title: "Supabase Postgres + pgvector",
    detail: "Vectors stored with an HNSW index",
    brands: ["supabase", "postgresql"],
  },
  {
    title: "Search",
    detail:
      "Keyword chips filter with Postgres full-text search. Vector chips: the Edge Function embeds the query with Supabase AI gte-small, then pgvector ranks by meaning",
    brands: ["postgresql", "supabase"],
  },
  {
    title: "Email popup",
    detail: "Open a match as a draggable popup: the email, its 3D vector and its tone scores",
    brands: ["threedotjs"],
  },
  {
    title: "Manipulate",
    detail:
      "+ Vector and − Vector chips with strengths. Claude Haiku writes a synthetic rewrite, then before/after tone scores are compared",
    brands: ["anthropic", "supabase"],
  },
  {
    title: "Analyze vector in database",
    detail:
      "SQL functions item_trend, item_echoes and sender_companions: weekly timeline with event lines, echoes, companions. Claude Haiku writes the analyst note",
    brands: ["supabase", "postgresql", "anthropic"],
  },
  {
    title: "Next.js on Vercel UI",
    detail: "Library map, search chips, email popup, Manipulate and Analyze",
    brands: ["nextdotjs", "vercel", "typescript", "tailwindcss", "threedotjs"],
  },
];

export const builtWith: Brand[] = [
  "supabase",
  "postgresql",
  "anthropic",
  "huggingface",
  "nextdotjs",
  "vercel",
  "typescript",
  "tailwindcss",
  "threedotjs",
];

type Dir = "right" | "left" | "down";

function Arrow({ dir }: { dir: Dir }) {
  if (dir === "down") {
    return (
      <svg viewBox="0 0 24 36" aria-hidden focusable="false">
        <line className="wf-line" pathLength={1} x1="12" y1="2" x2="12" y2="27" />
        <polygon className="wf-head" points="6,26 18,26 12,34" />
      </svg>
    );
  }
  if (dir === "left") {
    return (
      <svg viewBox="0 0 36 24" aria-hidden focusable="false">
        <line className="wf-line" pathLength={1} x1="34" y1="12" x2="9" y2="12" />
        <polygon className="wf-head" points="10,6 10,18 2,12" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 24" aria-hidden focusable="false">
      <line className="wf-line" pathLength={1} x1="2" y1="12" x2="27" y2="12" />
      <polygon className="wf-head" points="26,6 26,18 34,12" />
    </svg>
  );
}

// Desktop placement: row 1 left→right (steps 1–4), row 3 right→left (steps 5–8).
function boxPos(i: number): CSSProperties {
  const row = i < 4 ? 1 : 3;
  const col = i < 4 ? 1 + 2 * i : 1 + 2 * (7 - i);
  return { "--c": col, "--r": row } as CSSProperties;
}

function arrowPos(i: number): CSSProperties {
  // arrow after step i (0-based)
  if (i === 3) return { "--c": 7, "--r": 2 } as CSSProperties;
  if (i < 3) return { "--c": 2 + 2 * i, "--r": 1 } as CSSProperties;
  return { "--c": 2 + 2 * (6 - i), "--r": 3 } as CSSProperties;
}

function ArrowCell({ i }: { i: number }) {
  const desktop: Dir = i === 3 ? "down" : i < 3 ? "right" : "left";
  return (
    <div aria-hidden className="wf-arrow wf-cell" style={arrowPos(i)}>
      <span className="md:hidden">
        <Arrow dir="down" />
      </span>
      <span className={`hidden md:block ${desktop === "down" ? "" : "wf-arrow-h"}`}>
        <Arrow dir={desktop} />
      </span>
    </div>
  );
}

export default function Workflow() {
  return (
    <section className="mb-8 border border-white bg-[#050505]/90 p-4" aria-labelledby="wf-title">
      <h2 id="wf-title" className="mb-4 text-lg font-bold">
        Workflow
      </h2>
      <ol className="wf-grid">
        {steps.map((s, i) => (
          <Fragment key={s.title}>
            <li className="wf-box wf-cell flex flex-col" style={boxPos(i)}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs text-white/50">{String(i + 1).padStart(2, "0")}</span>
                {s.brands.length > 0 && (
                  <span className="flex flex-wrap justify-end gap-1.5">
                    {s.brands.map((b) => (
                      <BrandLogo key={b} brand={b} size={18} />
                    ))}
                  </span>
                )}
              </div>
              <h3 className="text-sm font-bold leading-5">{s.title}</h3>
              <p className="mt-1 text-xs leading-5 text-white/70">{s.detail}</p>
              {s.formula && (
                <code className="mt-2 block border border-white/15 px-2 py-1 text-xs">{s.formula}</code>
              )}
            </li>
            {i < steps.length - 1 && <ArrowCell i={i} />}
          </Fragment>
        ))}
      </ol>
    </section>
  );
}

export function BuiltWith() {
  return (
    <section className="border border-white/15 bg-[#050505]/90 p-4" aria-labelledby="built-with-title">
      <h2 id="built-with-title" className="mb-3 text-xs uppercase tracking-wider text-white/50">
        Built with
      </h2>
      <ul className="flex flex-wrap gap-x-5 gap-y-3">
        {builtWith.map((b) => (
          <li key={b}>
            <BrandLogo brand={b} size={20} label />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] leading-4 text-white/40">
        Logos are trademarks of their respective owners and are shown only to identify the tools used.
      </p>
    </section>
  );
}

import type { ReactNode } from "react";
import AsciiVideo from "@/components/AsciiVideo";
import Workflow from "@/components/methodology/Workflow";

const supabase: [string, string][] = [
  ["Postgres + pgvector", "384-d gte-small embeddings, HNSW index, inner-product (<#>) nearest-neighbor search."],
  ["Full-text search", "Generated tsvector + GIN index, fused with vector rank (reciprocal-rank fusion) for hybrid retrieval."],
  ["SQL RPC analysis", "match_items, search_items, item_scores, trend, echoes, companions run in-database, not in the browser."],
  ["Edge Functions", "embed runs Supabase AI's built-in gte-small at the edge (no external embedding API, cached in query_cache); rewrite/analyze call Claude Haiku."],
  ["Edge Function secrets", "The Anthropic key lives only as a Supabase secret, never in the client."],
  ["Row Level Security", "Publishable key via the Data API: anon is read-only; writes happen only through functions."],
  ["pg_cron + pg_net", "A cron job pings the embed function every 5 minutes so queries never hit a cold start."],
];

const sections: { title: string; body: ReactNode; formula?: string }[] = [
  {
    title: "Embeddings",
    body: "Each email is embedded with gte-small into a 384-dimensional unit vector and stored in Supabase pgvector.",
    formula: "e = embed(email),  e ∈ ℝ³⁸⁴,  ‖e‖ = 1",
  },
  {
    title: "Directions",
    body: "A direction is the difference between a positive and a negative phrase.",
    formula: "d = normalize(embed(positive) - embed(negative))",
  },
  {
    title: "Steering",
    body: "The query vector q is pushed along d by strength α, followed by nearest-neighbor search (HNSW, inner product).",
    formula: "v' = normalize(q + α · d)\nresults = argmax_e (e · v')",
  },
  {
    title: "Tone score",
    body: "The tone of an email along a direction is a dot product.",
    formula: "score(e, d) = e · d",
  },
  {
    title: "2D map",
    body: "The map is a PCA of all embeddings. Steered vectors are projected onto the same axes.",
    formula: "x = (v - mean) · pc1\ny = (v - mean) · pc2",
  },
  {
    title: "Find Vector Correlations",
    body: (
      <ul className="list-['-_'] space-y-2 pl-4">
        <li>
          Timeline: weekly average score over 2001, with event markers: Skilling
          resigns (Aug 14, 2001), Q3 loss (Oct 16, 2001), bankruptcy (Dec 2,
          2001).
        </li>
        <li>
          Echoes: later emails that score high on the direction and are close in
          meaning.
        </li>
        <li>
          Companions: Pearson correlation between direction scores across emails.
        </li>
      </ul>
    ),
    formula:
      "weekly(w, d) = mean{ e · d : e sent in week w }\ncompanion(d₁, d₂) = pearson(E · d₁, E · d₂)",
  },
  {
    title: "Rewrite and analyst note",
    body: "Both are written by Claude Haiku, grounded in the nearest real emails.",
  },
  {
    title: "Limits",
    body: "Scores are relative, not absolute. Correlation is not causation. The data is a sample of about 4k Enron emails.",
  },
];

export default function Methodology() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <div aria-hidden className="fixed inset-0 -z-10">
        <AsciiVideo name="steer" opacity={0.5} className="absolute inset-0 size-full motion-reduce:hidden" />
        <div className="absolute inset-0 bg-[#050505]/50" />
      </div>
      <h1 className="mb-8 text-3xl font-bold">Methodology</h1>
      <section className="mb-8 border border-white bg-[#050505]/90 p-4">
        <h2 className="mb-3 text-lg font-bold">Built on Supabase</h2>
        <ul className="space-y-2 text-sm leading-6 text-white/70">
          {supabase.map(([k, v]) => (
            <li key={k}>
              <b className="text-white">{k}</b>: {v}
            </li>
          ))}
        </ul>
      </section>
      <Workflow />
      <ol className="space-y-6">
        {sections.map(({ title, body, formula }, i) => (
          <li key={title} className="border border-white/15 bg-[#050505]/90 p-4">
            <h2 className="mb-2 text-lg font-bold">
              {i + 1}. {title}
            </h2>
            <div className="text-sm leading-6 text-white/70">{body}</div>
            {formula && (
              <pre className="mt-3 overflow-x-auto border border-white/15 p-3 text-sm">
                <code>{formula}</code>
              </pre>
            )}
          </li>
        ))}
      </ol>
    </main>
  );
}

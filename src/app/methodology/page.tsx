import type { ReactNode } from "react";
import AsciiVideo from "@/components/AsciiVideo";
import Workflow from "@/components/methodology/Workflow";

const supabase: [string, string][] = [
  ["Postgres + pgvector", "384-d gte-small embeddings, HNSW index, inner-product (<#>) nearest-neighbor search."],
  ["Full-text search", "Generated tsvector + GIN index, fused with vector rank (reciprocal-rank fusion) for hybrid retrieval."],
  ["SQL RPC analysis", "search_chips, match_items, item_scores, item_trend, item_echoes and sender_companions run in-database, not in the browser."],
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
    title: "Search",
    body: "Keyword chips filter to emails containing the terms with Postgres full-text search. Vector chips are embedded at the edge and ranked by cosine similarity with pgvector (HNSW, inner product). With both kinds of chip, the keyword matches constrain the vector ranking.",
    formula: "q = embed(vector chips)\nsimilarity(e, q) = e · q",
  },
  {
    title: "Email popup",
    body: "Opening a match shows the email as a draggable popup, next to a 3D view of its 384-dimensional vector and its tone scores: the email's percentile on each tone axis within the database.",
  },
  {
    title: "Manipulate",
    body: "+ Vector and − Vector chips, each with a strength, describe how the email should change. Claude Haiku writes a synthetic rewrite that moves the email toward the + criteria and away from the − criteria. The rewrite is embedded again and scored on the same tone axes, so the before/after tone scores show what changed.",
  },
  {
    title: "Analyze vector in database",
    body: (
      <ul className="list-['-_'] space-y-2 pl-4">
        <li>
          Over time (item_trend): the weekly average similarity of all emails to
          this email, with event lines for Skilling resigns (Aug 14, 2001), Q3
          loss (Oct 16, 2001) and bankruptcy (Dec 2, 2001).
        </li>
        <li>
          Echoes (item_echoes): the nearest emails in meaning that were sent at
          other times.
        </li>
        <li>
          Companions (sender_companions): the senders whose emails cluster
          closest to this one.
        </li>
        <li>
          Analyst note: Claude Haiku summarizes the timeline and companions.
        </li>
      </ul>
    ),
    formula: "weekly(w) = mean{ e · v : e sent in week w }",
  },
  {
    title: "Limits",
    body: "Scores are relative, not absolute. Similarity is not causation. Rewrites are synthetic, not real emails. The data is a sample of about 4k Enron emails.",
  },
];

export default function Methodology() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
      <div aria-hidden className="fixed inset-0 -z-10">
        <AsciiVideo name="library" poster="/ascii/library.jpg" opacity={0.5} className="absolute inset-0 size-full motion-reduce:hidden" />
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

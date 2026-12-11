import AsciiVideo from "@/components/AsciiVideo";
import Workflow, { BuiltWith } from "@/components/methodology/Workflow";

const supabase: [string, string][] = [
  ["pgvector + HNSW", "384-d gte-small embeddings with an HNSW index for nearest-neighbor search."],
  ["Postgres full-text search", "Keyword matching combined with vector ranking for hybrid keyword + vector search."],
  ["SQL functions", "Search and analysis (item_trend, item_echoes, sender_companions) run in the database."],
  ["Edge Functions", "Built-in Supabase AI gte-small embeds queries; rewrite and analyze call Claude Haiku."],
  ["Edge Function secrets", "The Anthropic key is stored only as a Supabase secret."],
  ["Row Level Security", "The publishable key gives read-only access; writes go only through functions."],
  ["pg_cron + pg_net", "Pings the embed function every 5 minutes to avoid cold starts."],
];

const sections: [string, string][] = [
  [
    "Search",
    "Keyword and vector chips re-rank the whole database: keywords match with Postgres full-text search, and vector chips are embedded at the edge and ranked by similarity in pgvector. The map is a UMAP layout of the 384-d embeddings with 12 topic clusters.",
  ],
  [
    "Manipulate",
    "+ Vector and − Vector chips, each with a strength, say how the email should change. Claude Haiku writes a synthetic rewrite toward the + criteria and away from the − criteria. Before/after tone scores show what changed.",
  ],
  [
    "Analyze vector in database",
    "SQL functions compute a weekly timeline of similarity to this email with event lines, its echoes at other times, and the senders it clusters with. Claude Haiku writes a short analyst note from those results.",
  ],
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
        <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-white/70">
          {supabase.map(([k, v]) => (
            <li key={k}>
              <b className="text-white">{k}</b>: {v}
            </li>
          ))}
        </ul>
      </section>
      <Workflow />
      <div className="mb-8 grid gap-4 md:grid-cols-3">
        {sections.map(([title, body]) => (
          <section key={title} className="border border-white/15 bg-[#050505]/90 p-4">
            <h2 className="mb-2 text-lg font-bold">{title}</h2>
            <p className="text-sm leading-6 text-white/70">{body}</p>
          </section>
        ))}
      </div>
      <BuiltWith />
    </main>
  );
}

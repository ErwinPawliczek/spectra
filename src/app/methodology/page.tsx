import type { ReactNode } from "react";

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
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6">
      <h1 className="mb-8 text-3xl font-bold">Methodology</h1>
      <ol className="space-y-8">
        {sections.map(({ title, body, formula }, i) => (
          <li key={title}>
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

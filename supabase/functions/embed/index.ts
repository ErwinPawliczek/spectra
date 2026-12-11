// POST {text} | {texts} -> {embedding} | {embeddings} (gte-small, 384d, unit norm). GET -> warm ping.
import { createClient } from "npm:@supabase/supabase-js@2";

// deno-lint-ignore no-explicit-any
declare const Supabase: any;

const MAX_TEXTS = 16;
const MAX_CHARS = 2000;

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Expose-Headers": "x-cache",
};

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json", ...extra },
  });

const session = new Supabase.ai.Session("gte-small");

const url = Deno.env.get("SUPABASE_URL");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const db = url && serviceKey
  ? createClient(url, serviceKey, { auth: { persistSession: false } })
  : null;

// The cache is best-effort: any failure falls through to the model.
async function embed(text: string): Promise<{ vec: number[]; cache: string }> {
  let cache = db ? "miss" : "off";
  if (db) {
    const { data, error } = await db.from("query_cache").select("embedding").eq("text", text).maybeSingle();
    if (error) {
      cache = "error";
      console.error("cache read failed:", error.message);
    } else if (data?.embedding) {
      const vec = typeof data.embedding === "string" ? JSON.parse(data.embedding) : data.embedding;
      return { vec, cache: "hit" };
    }
  }
  const vec = Array.from(await session.run(text, { mean_pool: true, normalize: true }) as number[]);
  if (db) {
    const { error } = await db.from("query_cache").upsert({ text, embedding: JSON.stringify(vec) }, { onConflict: "text" });
    if (error) {
      cache = "error";
      console.error("cache write failed:", error.message);
    }
  }
  return { vec, cache };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method === "GET") return json({ ok: true });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);

  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid JSON body" }, 400);
  }

  const single = typeof body?.text === "string";
  const input: unknown = single ? [body.text] : body?.texts;
  if (!Array.isArray(input) || input.length === 0) {
    return json({ error: "provide text (string) or texts (non-empty string[])" }, 400);
  }
  if (input.length > MAX_TEXTS) return json({ error: `max ${MAX_TEXTS} texts` }, 400);
  if (!input.every((t) => typeof t === "string" && t.trim())) {
    return json({ error: "every text must be a non-empty string" }, 400);
  }

  try {
    const results = [];
    // Sequential: the model is CPU-bound.
    for (const t of input as string[]) results.push(await embed(t.trim().slice(0, MAX_CHARS).trim()));
    const header = { "x-cache": results.map((r) => r.cache).join(",") };
    return single
      ? json({ embedding: results[0].vec }, 200, header)
      : json({ embeddings: results.map((r) => r.vec) }, 200, header);
  } catch (e) {
    console.error("embed failed:", e);
    return json({ error: "embedding failed" }, 500);
  }
});

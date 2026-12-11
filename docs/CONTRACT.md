# Spectra API contract (shared by backend + frontend)

Supabase project ref jbaqyhuzqmqsqqrztmee, URL from NEXT_PUBLIC_SUPABASE_URL, key NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (publishable, sb_publishable_...).
pgvector lives in the `extensions` schema: SQL functions use `set search_path = public, extensions`.

## Existing tables (already loaded, DO NOT recreate)
- items(id bigint pk, dataset_id text default 'enron', sender, recipients, subject, body text, sent_at timestamptz (2000-01..2002-02), x real, y real (PCA map coords, range ~-0.35..0.27), embedding vector(384) unit-norm gte-small, meta jsonb). ~3960 rows. Anon SELECT allowed.
- directions(id bigint, name text unique, pos_text, neg_text, vec vector(384) unit-norm). ~15 rows, MORE MAY BE ADDED: always read dynamically.
- pca_basis(id=1, mean, pc1, pc2 vector(384)): map(v) = ((v-mean)·pc1, (v-mean)·pc2).
- query_cache(text pk, embedding vector(384), created_at). Service role only.
PostgREST returns vector columns as strings like "[0.1,0.2,...]": parse with JSON.parse.

## SQL RPCs (call via supabase.rpc; vectors passed as JSON array string "[...]" or number[])
- search_items(q text, query_embedding vector(384) default null, dataset text default 'enron', k int default 30)
  -> (id bigint, sender text, subject text, sent_at timestamptz, x real, y real, snippet text, score float)
  Hybrid: reciprocal-rank fusion of full-text (websearch_to_tsquery on items.fts) and vector inner-product rank. If query_embedding null -> keyword only.
- match_items(query_embedding vector(384), dataset text default 'enron', k int default 20)
  -> (id, sender, subject, sent_at, x, y, snippet, similarity float)   (similarity = dot product)
- item_scores(item_id bigint) -> (direction_id bigint, name text, score float, z float, pct float)
  score = embedding·dir.vec; z = (score - corpus mean)/corpus std for that direction; pct = percentile 0..1 within corpus.
- trend(dir vector(384), dataset text default 'enron', threshold_z float default 1.0)
  -> (week date, avg_score float, n int, n_above int)   weekly (date_trunc week) 2000-2002; n_above = count with z-score above threshold_z.
- echoes(item_id bigint, dir vector(384), k int default 8)
  -> (id, sender, subject, sent_at, score float, similarity float)  later emails (sent_at > item's) ranked by score_z + similarity to the item.
- companions(direction_id bigint) -> (direction_id bigint, name text, r float)  Pearson corr of per-email scores between that direction and every other, sorted by |r| desc.
- map_points(dataset text default 'enron') -> (id, x, y, sent_at) for the backdrop (all rows, small payload).

## Edge Functions (deployed with --no-verify-jwt; call with headers apikey + Authorization: Bearer <publishable key>; CORS enabled)
- POST /functions/v1/embed  {text: string} | {texts: string[]}  -> {embedding: number[]} | {embeddings: number[][]}   (gte-small, mean_pool, normalize; cached in query_cache). GET -> {ok:true} (warm ping).
- POST /functions/v1/rewrite
  {mode:'rewrite', text, subject?, direction:{name,pos_text,neg_text}, alpha:number, neighbors:[{subject,body}]} -> {text, model}
  {mode:'analyze', stats: object} -> {note, model}   (two plain-English sentences)
  Model from env ANTHROPIC_MODEL default 'claude-haiku-5-5'; key from secret ANTHROPIC_API_KEY.

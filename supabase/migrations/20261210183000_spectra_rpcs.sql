-- Spectra RPCs (docs/CONTRACT.md). Tables items/directions already exist.
-- Direction statistics are computed inline (~4k rows x ~15 directions), so
-- newly added directions are picked up with nothing to refresh.
set search_path = public, extensions;

alter table items add column if not exists fts tsvector
  generated always as (to_tsvector('english', coalesce(subject,'') || ' ' || coalesce(body,''))) stored;

create index if not exists items_fts_idx on items using gin (fts);

-- Hybrid search: reciprocal-rank fusion of full-text and vector ranks.
create or replace function search_items(
  q text,
  query_embedding vector(384) default null,
  dataset text default 'enron',
  k int default 30
)
returns table (id bigint, sender text, subject text, sent_at timestamptz, x real, y real, snippet text, score float)
language sql stable
set search_path = public, extensions
as $$
  with kw as (
    select i.id,
           row_number() over (order by ts_rank_cd(i.fts, websearch_to_tsquery('english', q)) desc, i.id) as rnk
    from items i
    where i.dataset_id = dataset
      and i.fts @@ websearch_to_tsquery('english', q)
    order by rnk
    limit greatest(k * 3, 100)
  ),
  nearest as (
    select i.id, i.embedding <#> query_embedding as dist
    from items i
    where query_embedding is not null
      and i.dataset_id = dataset
    order by i.embedding <#> query_embedding
    limit greatest(k * 2, 40)
  ),
  vec as (
    select n.id, row_number() over (order by n.dist, n.id) as rnk from nearest n
  ),
  fused as (
    select u.id, sum(1.0 / (60 + u.rnk))::float8 as score
    from (select kw.id, kw.rnk from kw union all select vec.id, vec.rnk from vec) u
    group by u.id
  )
  select i.id, i.sender, i.subject, i.sent_at, i.x, i.y,
         left(btrim(regexp_replace(left(i.body, 600), '\s+', ' ', 'g')), 220),
         f.score
  from fused f
  join items i on i.id = f.id
  order by f.score desc, i.id
  limit k
$$;

create or replace function match_items(
  query_embedding vector(384),
  dataset text default 'enron',
  k int default 20
)
returns table (id bigint, sender text, subject text, sent_at timestamptz, x real, y real, snippet text, similarity float)
language sql stable
set search_path = public, extensions
as $$
  select i.id, i.sender, i.subject, i.sent_at, i.x, i.y,
         left(btrim(regexp_replace(left(i.body, 600), '\s+', ' ', 'g')), 220),
         (-(i.embedding <#> query_embedding))::float8
  from items i
  where i.dataset_id = dataset
  order by i.embedding <#> query_embedding
  limit k
$$;

create or replace function item_scores(item_id bigint)
returns table (direction_id bigint, name text, score float, z float, pct float)
language sql stable
set search_path = public, extensions
as $$
  with t as (
    select d.id as did, d.name as dname, d.vec as dvec, it.dataset_id as ds,
           (-(it.embedding <#> d.vec))::float8 as sc
    from items it
    cross join directions d
    where it.id = item_id
  )
  select t.did, t.dname, t.sc,
         coalesce((t.sc - avg(c.s)) / nullif(stddev_pop(c.s), 0), 0)::float8,
         (count(*) filter (where c.s <= t.sc))::float8 / count(*)
  from t
  cross join lateral (
    select (-(i.embedding <#> t.dvec))::float8 as s from items i where i.dataset_id = t.ds offset 0  -- offset 0: evaluate each dot product once
  ) c
  group by t.did, t.dname, t.sc
  order by 4 desc
$$;

create or replace function trend(
  dir vector(384),
  dataset text default 'enron',
  threshold_z float default 1.0
)
returns table (week date, avg_score float, n int, n_above int)
language sql stable
set search_path = public, extensions
as $$
  with s as (
    select date_trunc('week', i.sent_at at time zone 'UTC')::date as wk,
           (-(i.embedding <#> dir))::float8 as sc
    from items i
    where i.dataset_id = dataset
  ),
  st as (select avg(s.sc) as m, stddev_pop(s.sc) as sd from s)
  select s.wk,
         avg(s.sc)::float8,
         count(*)::int,
         (count(*) filter (where (s.sc - st.m) / nullif(st.sd, 0) > threshold_z))::int
  from s cross join st
  where s.wk is not null
  group by s.wk
  order by s.wk
$$;

-- Later emails ranked by direction z-score + similarity to the source email.
create or replace function echoes(
  item_id bigint,
  dir vector(384),
  k int default 8
)
returns table (id bigint, sender text, subject text, sent_at timestamptz, score float, similarity float)
language sql stable
set search_path = public, extensions
as $$
  with src as (
    select i.dataset_id, i.sent_at, i.embedding from items i where i.id = item_id
  ),
  s as (
    select i.id, i.sender, i.subject, i.sent_at,
           (-(i.embedding <#> dir))::float8 as sc,
           (-(i.embedding <#> src.embedding))::float8 as sim,
           i.sent_at > src.sent_at as is_later
    from items i
    join src on i.dataset_id = src.dataset_id
  ),
  st as (select avg(s.sc) as m, stddev_pop(s.sc) as sd from s)
  select s.id, s.sender, s.subject, s.sent_at, s.sc, s.sim
  from s cross join st
  where s.is_later
  order by coalesce((s.sc - st.m) / nullif(st.sd, 0), 0) + s.sim desc, s.id
  limit k
$$;

-- $1 = direction_id (the name is also an output column).
create or replace function companions(direction_id bigint)
returns table (direction_id bigint, name text, r float)
language sql stable
set search_path = public, extensions
as $$
  with a as (
    select i.id as iid, (-(i.embedding <#> d.vec))::float8 as sc
    from directions d
    cross join items i
    where d.id = $1
  )
  select d.id, d.name, corr(a.sc, (-(i.embedding <#> d.vec))::float8)
  from directions d
  cross join items i
  join a on a.iid = i.id
  where d.id <> $1
  group by d.id, d.name
  order by abs(corr(a.sc, (-(i.embedding <#> d.vec))::float8)) desc nulls last
$$;

-- Note: the API's max-rows setting (1000) applies; page with .range() (stable order by id).
create or replace function map_points(dataset text default 'enron')
returns table (id bigint, x real, y real, sent_at timestamptz)
language sql stable
set search_path = public, extensions
as $$
  select i.id, i.x, i.y, i.sent_at
  from items i
  where i.dataset_id = dataset
  order by i.id
$$;

grant execute on function
  search_items(text, vector, text, int),
  match_items(vector, text, int),
  item_scores(bigint),
  trend(vector, text, float),
  echoes(bigint, vector, int),
  companions(bigint),
  map_points(text)
to anon, authenticated;

notify pgrst, 'reload schema';

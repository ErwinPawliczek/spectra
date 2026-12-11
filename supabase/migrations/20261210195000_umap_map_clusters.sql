-- UMAP layout (cosine, n_neighbors 30, min_dist 0.1, seed 42; radially compressed so far-off
-- template islands do not squash the main mass). Old PCA coords are kept in x_pca / y_pca.
alter table items add column if not exists x_pca real, add column if not exists y_pca real, add column if not exists cluster int;
update items set x_pca = x, y_pca = y where x_pca is null;

create table if not exists map_clusters(id int primary key, label text not null, cx real not null, cy real not null, n int not null);
alter table map_clusters enable row level security;
drop policy if exists map_clusters_anon_read on map_clusters;
create policy map_clusters_anon_read on map_clusters for select to anon, authenticated using (true);
grant select on map_clusters to anon, authenticated;
-- items.x / y / cluster and map_clusters rows were loaded from the offline UMAP + k-means run (12 clusters).

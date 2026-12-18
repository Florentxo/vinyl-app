-- Discogs identity of the artist, so spellings of one artist can be grouped together.
alter table public.records
  add column if not exists discogs_artist_id bigint
  check (discogs_artist_id > 0),
  add column if not exists discogs_artist_name text;

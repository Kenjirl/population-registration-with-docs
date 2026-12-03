-- Speed-ups for the penduduk table. Run once in the Supabase SQL editor; safe to run again.

-- Search: nama/nik ilike '%term%' can't use a normal index; a trigram index can (terms of 3+ characters).
create extension if not exists pg_trgm;
create index if not exists penduduk_nama_trgm on penduduk using gin (nama gin_trgm_ops);
create index if not exists penduduk_nik_trgm on penduduk using gin (nik gin_trgm_ops);

-- Sorting and date filters on /penduduk. (nama, id) matches the list's order(nama).order(id).
create index if not exists penduduk_nama_id on penduduk (nama, id);
create index if not exists penduduk_tanggal_lahir on penduduk (tanggal_lahir);
create index if not exists penduduk_created_at on penduduk (created_at);

-- Counts for the landing-page charts and the /penduduk filter options, grouped in the database
-- instead of sending every row to the app. Age groups match lib/umur.ts (UTC "today", like the app).
create or replace function sebaran_penduduk()
returns table (agama text, jenis_kelamin text, umur text, jumlah int)
language sql stable
set search_path = public
as $$
  select p.agama, p.jenis_kelamin,
    case
      when p.tanggal_lahir is null then '-'
      when extract(year from age((now() at time zone 'utc')::date, p.tanggal_lahir)) < 18 then '0-17'
      when extract(year from age((now() at time zone 'utc')::date, p.tanggal_lahir)) < 60 then '18-59'
      else '60+'
    end,
    count(*)::int
  from penduduk p
  group by 1, 2, 3
$$;

-- Only the server (secret key) calls it; don't expose it to the public API keys.
revoke execute on function sebaran_penduduk() from public, anon, authenticated;

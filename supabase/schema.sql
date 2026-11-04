-- =====================================================================
-- Skema Perpustakaan Digital BPS Maros
-- Cara pakai: Supabase Dashboard -> SQL Editor -> New query -> tempel semua -> Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

create extension if not exists pg_trgm;

-- ---------- Tabel master ----------
create table if not exists public.publication_types (
  id          smallint generated always as identity primary key,
  slug        text not null unique,
  name        text not null,
  sort_order  smallint not null default 0
);

create table if not exists public.themes (
  id    smallint generated always as identity primary key,
  slug  text not null unique,
  name  text not null
);

-- ---------- Publikasi ----------
create table if not exists public.publications (
  id              uuid primary key default gen_random_uuid(),
  bps_pub_id      text unique,                 -- pub_id di BPS (kunci untuk sync)
  title           text not null,
  slug            text not null unique,
  abstract        text,
  issn            text,
  catalog_number  text,
  release_date    date,
  year            smallint,                    -- tahun terbit publikasi (dari judul, bisa diedit admin)
  region          text not null default 'Kabupaten Maros',  -- kecamatan / kabupaten
  type_id         smallint references public.publication_types(id) on delete set null,
  pdf_key         text,                        -- kunci objek di Backblaze, mis. pdf/<bps_pub_id>.pdf
  cover_key       text,                        -- mis. cover/<bps_pub_id>.png
  pdf_size_bytes  bigint,
  bps_updt_date   date,                        -- updt_date terakhir yang kita lihat dari BPS
  bps_has_update  boolean not null default false,  -- BPS punya versi lebih baru, menunggu keputusan admin
  view_count      integer not null default 0,
  download_count  integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  search          tsvector generated always as (
                    to_tsvector('simple',
                      coalesce(title,'') || ' ' || coalesce(abstract,'') || ' ' ||
                      coalesce(catalog_number,'') || ' ' || coalesce(issn,'') || ' ' || coalesce(region,''))
                  ) stored
);

create index if not exists publications_year_idx   on public.publications (year desc);
create index if not exists publications_release_idx on public.publications (release_date desc);
create index if not exists publications_type_idx   on public.publications (type_id);
create index if not exists publications_region_idx on public.publications (region);
create index if not exists publications_title_idx  on public.publications (lower(title));
create index if not exists publications_title_trgm on public.publications using gin (title gin_trgm_ops);
create index if not exists publications_search_idx on public.publications using gin (search);

create table if not exists public.publication_themes (
  publication_id uuid not null references public.publications(id) on delete cascade,
  theme_id       smallint not null references public.themes(id) on delete cascade,
  primary key (publication_id, theme_id)
);

-- Publikasi yang sengaja dihapus admin: tidak boleh muncul lagi sebagai "baru" saat sync
create table if not exists public.deleted_publications (
  bps_pub_id  text primary key,
  title       text,
  deleted_at  timestamptz not null default now()
);

-- Statistik kunjungan (anonim)
create table if not exists public.visit_events (
  id             bigint generated always as identity primary key,
  publication_id uuid references public.publications(id) on delete cascade,
  event          text not null check (event in ('visit','read','download')),
  source         text not null default 'web' check (source in ('qr','kiosk','web')),
  created_at     timestamptz not null default now()
);
create index if not exists visit_events_created_idx on public.visit_events (created_at desc);
create index if not exists visit_events_pub_idx     on public.visit_events (publication_id);

-- Daftar akun admin (mengacu ke auth.users)
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------- Fungsi ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists publications_updated_at on public.publications;
create trigger publications_updated_at before update on public.publications
  for each row execute function public.set_updated_at();

-- Pencatatan kunjungan/baca/unduh oleh pengunjung anonim (satu-satunya jalan tulis untuk publik)
create or replace function public.track_event(p_publication uuid, p_event text, p_source text default 'web')
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_event not in ('visit','read','download') then return; end if;
  if p_source not in ('qr','kiosk','web') then p_source := 'web'; end if;
  insert into public.visit_events (publication_id, event, source) values (p_publication, p_event, p_source);
  if p_publication is not null then
    if p_event = 'read' then
      update public.publications set view_count = view_count + 1 where id = p_publication;
    elsif p_event = 'download' then
      update public.publications set download_count = download_count + 1 where id = p_publication;
    end if;
  end if;
end $$;
revoke all on function public.track_event(uuid, text, text) from public;
grant execute on function public.track_event(uuid, text, text) to anon, authenticated;

-- ---------- Keamanan (RLS) ----------
alter table public.publication_types  enable row level security;
alter table public.themes             enable row level security;
alter table public.publications       enable row level security;
alter table public.publication_themes enable row level security;
alter table public.deleted_publications enable row level security;
alter table public.visit_events       enable row level security;
alter table public.admins             enable row level security;

-- Publik: hanya baca katalog
drop policy if exists "public read types"  on public.publication_types;
drop policy if exists "public read themes" on public.themes;
drop policy if exists "public read pubs"   on public.publications;
drop policy if exists "public read pub_themes" on public.publication_themes;
create policy "public read types"      on public.publication_types  for select using (true);
create policy "public read themes"     on public.themes             for select using (true);
create policy "public read pubs"       on public.publications       for select using (true);
create policy "public read pub_themes" on public.publication_themes for select using (true);

-- Admin: tulis katalog
drop policy if exists "admin write types"  on public.publication_types;
drop policy if exists "admin write themes" on public.themes;
drop policy if exists "admin write pubs"   on public.publications;
drop policy if exists "admin write pub_themes" on public.publication_themes;
create policy "admin write types"      on public.publication_types  for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write themes"     on public.themes             for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write pubs"       on public.publications       for all using (public.is_admin()) with check (public.is_admin());
create policy "admin write pub_themes" on public.publication_themes for all using (public.is_admin()) with check (public.is_admin());

-- Hanya admin: daftar hapus & statistik mentah
drop policy if exists "admin deleted" on public.deleted_publications;
drop policy if exists "admin read events" on public.visit_events;
drop policy if exists "read own admin row" on public.admins;
create policy "admin deleted"     on public.deleted_publications for all using (public.is_admin()) with check (public.is_admin());
create policy "admin read events" on public.visit_events         for select using (public.is_admin());
create policy "read own admin row" on public.admins              for select using (user_id = auth.uid());
-- (tidak ada policy tulis untuk admins: akun admin ditambah lewat SQL Editor / service key)

-- ---------- Data awal: jenis publikasi ----------
insert into public.publication_types (slug, name, sort_order) values
  ('kecamatan-dalam-angka',  'Kecamatan Dalam Angka',        10),
  ('kabupaten-dalam-angka',  'Kabupaten Maros Dalam Angka',  20),
  ('statistik-daerah',       'Statistik Daerah',             30),
  ('pdrb',                   'Produk Domestik Regional Bruto', 40),
  ('kesejahteraan-rakyat',   'Statistik Kesejahteraan Rakyat', 50),
  ('indikator',              'Indikator',                    60),
  ('ipm',                    'Indeks Pembangunan Manusia',   70),
  ('sensus',                 'Sensus & Pencacahan',          80),
  ('survei-kebutuhan-data',  'Survei Kebutuhan Data',        90),
  ('statistik-sektoral',     'Statistik Sektoral',          100),
  ('lainnya',                'Lainnya',                     999)
on conflict (slug) do nothing;

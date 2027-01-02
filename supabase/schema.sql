-- =============================================================================
-- SB Ultra (https://sbultra.com/) — Supabase Database, Storage & RLS Schema
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Single source of truth helper for owner-only admin authorization
-- -----------------------------------------------------------------------------
create or replace function public.is_sb_ultra_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.role() = 'authenticated'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('sachinbabujithakor@gmail.com');
$$;

revoke all on function public.is_sb_ultra_admin() from public;
grant execute on function public.is_sb_ultra_admin() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. Devices table
-- -----------------------------------------------------------------------------
create table if not exists public.devices (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  brand text not null,
  category text not null check (category in ('smartphone', 'laptop')),
  release_status text not null default 'released'
    check (release_status in ('released', 'upcoming', 'rumored', 'discontinued')),
  release_date date not null default current_date,
  starting_price_usd integer not null default 0 check (starting_price_usd >= 0),
  starting_price_inr integer check (starting_price_inr is null or starting_price_inr >= 0),
  region_variant text not null default 'India',
  sku_note text,
  featured boolean not null default false,
  tagline text not null default '',
  image_url text,
  image_urls text[] not null default '{}',
  overview text not null default '',
  finish_name text not null default 'Matte Black',
  finish_hex text not null default '#1e293b' check (finish_hex ~ '^#[0-9a-fA-F]{6}$'),
  dimensions jsonb not null default '{"heightMm":0,"widthMm":0,"thicknessMm":0,"weightG":0}'::jsonb,
  highlights jsonb not null default '{}'::jsonb,
  sections jsonb not null default '{}'::jsonb,
  pros jsonb not null default '[]'::jsonb,
  cons jsonb not null default '[]'::jsonb,
  affiliate_links jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_devices_slug on public.devices (slug);
alter table public.devices add column if not exists image_urls text[] not null default '{}';
alter table public.devices add column if not exists region_variant text not null default 'India';
alter table public.devices add column if not exists sku_note text;
create index if not exists idx_devices_category on public.devices (category);
create index if not exists idx_devices_brand on public.devices (brand);
create index if not exists idx_devices_featured on public.devices (featured) where featured = true;

create or replace function public.handle_devices_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_devices_updated_at on public.devices;
create trigger trg_devices_updated_at
  before update on public.devices
  for each row
  execute function public.handle_devices_updated_at();

-- -----------------------------------------------------------------------------
-- 3. Row Level Security (RLS) on public.devices
-- -----------------------------------------------------------------------------
alter table public.devices enable row level security;

drop policy if exists "Public read access for devices" on public.devices;
create policy "Public read access for devices"
  on public.devices
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Admin insert devices" on public.devices;
create policy "Admin insert devices"
  on public.devices
  for insert
  to authenticated
  with check (public.is_sb_ultra_admin());

drop policy if exists "Admin update devices" on public.devices;
create policy "Admin update devices"
  on public.devices
  for update
  to authenticated
  using (public.is_sb_ultra_admin())
  with check (public.is_sb_ultra_admin());

drop policy if exists "Admin delete devices" on public.devices;
create policy "Admin delete devices"
  on public.devices
  for delete
  to authenticated
  using (public.is_sb_ultra_admin());

-- -----------------------------------------------------------------------------
-- 4. Storage Bucket: device-images
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'device-images',
  'device-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read device-images" on storage.objects;
create policy "Public read device-images"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'device-images');

drop policy if exists "Admin upload device-images" on storage.objects;
create policy "Admin upload device-images"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'device-images'
    and public.is_sb_ultra_admin()
  );

drop policy if exists "Admin update device-images" on storage.objects;
create policy "Admin update device-images"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'device-images'
    and public.is_sb_ultra_admin()
  )
  with check (
    bucket_id = 'device-images'
    and public.is_sb_ultra_admin()
  );

drop policy if exists "Admin delete device-images" on storage.objects;
create policy "Admin delete device-images"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'device-images'
    and public.is_sb_ultra_admin()
  );
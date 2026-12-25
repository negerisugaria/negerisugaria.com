-- =====================================================================
-- HALO MURIA (halomuria.com) — HARDENING KEAMANAN ANTI-JUDOL & RLS KETAT
-- Jalankan skrip ini di Supabase Dashboard > SQL Editor untuk memperketat
-- keamanan database agar kebal dari injeksi judi online, XSS, dan akses ilegal.
-- =====================================================================

-- 1. Daftar Admin Resmi (Allowlist)
-- PENTING: Pastikan "Enable email signup" DIMATIKAN di Supabase Dashboard:
-- Authentication > Providers > Email > matikan "Enable Email Signup".
create table if not exists public.admin_users (
  email text primary key,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon;
grant select on public.admin_users to authenticated;

drop policy if exists "Admin can view own allowlist entry" on public.admin_users;
create policy "Admin can view own allowlist entry"
  on public.admin_users
  for select
  to authenticated
  using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));

-- Ganti/tambahkan email admin resmi redaksi Anda di sini sebelum mengaktifkan RLS ketat:
insert into public.admin_users (email, role)
values ('admin@sekolah.sch.id', 'admin')
on conflict (email) do nothing;

-- Helper: cek apakah user login adalah admin resmi yang terdaftar di public.admin_users
create or replace function public.is_editorial_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_editorial_admin() from public;
grant execute on function public.is_editorial_admin() to authenticated;

-- 2. Fungsi Validasi Anti-Judol & Anti-XSS di Tingkat PostgreSQL
create or replace function public.is_safe_editorial_text(input text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select
    input is null
    or (
      input !~* '<\s*/?\s*(script|iframe|object|embed|applet|svg|meta|link|style)\y'
      and input !~* '\y(javascript|vbscript|file)\s*:'
      and input !~* 'data\s*:\s*(text/html|image/svg\+xml|application/x-javascript)'
      and input !~* '\yon(load|error|click|mouseover|focus|mouseenter|submit|input)\s*='
      and input !~* '\y(judol|maxwin|sbobet|ibcbet|dominoqq|bandarqq|idn\s*poker|pkv\s*games)\y'
      and input !~* 'judi\s*(online|bola|slot|togel|casino|poker)'
      and input !~* '(slot\s*(gacor|online|88|777|138)|bocoran\s*rtp|rtp\s*(live|slot|gacor)|pola\s*gacor|situs\s*slot|link\s*gacor)'
      and input !~* '(togel\s*(online|hk|sgp|sdy|macau|hongkong|singapore|sydney)|bandar\s*togel|toto\s*macau)'
      and input !~* '(pragmatic\s*play|pg\s*soft|gates\s+of\s+olympus|kakek\s+zeus|sweet\s+bonanza|mahjong\s+ways)'
    );
$$;

create or replace function public.is_safe_media_url(input text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select
    input is null
    or btrim(input) = ''
    or (
      char_length(input) <= 2048
      and (input ~ '^/seed/[a-zA-Z0-9._-]+$' or input ~* '^https://')
      and input !~* '^https://(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[0-1])\.|169\.254\.|\[)'
      and input !~* '(judol|slotgacor|slot88|slot777|maxwin|togel|sbobet|dominoqq|idnpoker|rtpslot|casinogacor|bandartogel|situsgacor|linkgacor)'
      and public.is_safe_editorial_text(input)
    );
$$;

create or replace function public.are_safe_media_urls(urls jsonb)
returns boolean
language sql
immutable
set search_path = public
as $$
  select
    jsonb_typeof(urls) = 'array'
    and jsonb_array_length(urls) <= 20
    and not exists (
      select 1
      from jsonb_array_elements_text(urls) as elem(val)
      where not public.is_safe_media_url(elem.val)
    );
$$;

-- 3. Tambahkan CHECK Constraints & Batas Panjang pada Tabel Magazines & Magazine Pages
alter table public.magazines drop constraint if exists chk_magazines_safe_content;
alter table public.magazines add constraint chk_magazines_safe_content check (
  char_length(title) between 1 and 200
  and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  and char_length(slug) <= 160
  and char_length(edition_label) between 1 and 80
  and year between 2000 and 2100
  and char_length(category) <= 80
  and char_length(tagline) <= 300
  and char_length(description) <= 2000
  and char_length(editor_in_chief) <= 160
  and public.is_safe_editorial_text(title)
  and public.is_safe_editorial_text(edition_label)
  and public.is_safe_editorial_text(category)
  and public.is_safe_editorial_text(tagline)
  and public.is_safe_editorial_text(description)
  and public.is_safe_editorial_text(editor_in_chief)
  and public.is_safe_media_url(cover_image)
  and accent_color ~ '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$'
);

alter table public.magazine_pages drop constraint if exists chk_pages_safe_content;
alter table public.magazine_pages add constraint chk_pages_safe_content check (
  page_order between 1 and 500
  and char_length(rubric) <= 80
  and char_length(title) between 1 and 220
  and char_length(subtitle) <= 400
  and char_length(author) <= 160
  and char_length(content) <= 50000
  and char_length(quote) <= 1000
  and char_length(media_caption) <= 500
  and public.is_safe_editorial_text(rubric)
  and public.is_safe_editorial_text(title)
  and public.is_safe_editorial_text(subtitle)
  and public.is_safe_editorial_text(author)
  and public.is_safe_editorial_text(content)
  and public.is_safe_editorial_text(quote)
  and public.is_safe_editorial_text(media_caption)
  and public.are_safe_media_urls(media_urls)
);

-- 4. Perketat RLS Policy: Hanya Admin di public.admin_users yang Boleh Menulis Data
drop policy if exists "Authenticated admins manage magazines" on public.magazines;
create policy "Authenticated admins manage magazines"
  on public.magazines
  for all
  to authenticated
  using (public.is_editorial_admin())
  with check (public.is_editorial_admin());

drop policy if exists "Authenticated admins manage magazine pages" on public.magazine_pages;
create policy "Authenticated admins manage magazine pages"
  on public.magazine_pages
  for all
  to authenticated
  using (public.is_editorial_admin())
  with check (public.is_editorial_admin());

-- 5. Perketat Storage Bucket MIME & Policy Upload
update storage.buckets
set
  file_size_limit = 52428800,
  allowed_mime_types = array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/ogg'
  ]
where id = 'emagazine-media';

do $$
begin
  drop policy if exists "Authenticated upload emagazine media" on storage.objects;
  create policy "Authenticated upload emagazine media"
    on storage.objects
    for insert
    to authenticated
    with check (bucket_id = 'emagazine-media' and public.is_editorial_admin());

  drop policy if exists "Authenticated update emagazine media" on storage.objects;
  create policy "Authenticated update emagazine media"
    on storage.objects
    for update
    to authenticated
    using (bucket_id = 'emagazine-media' and public.is_editorial_admin());

  drop policy if exists "Authenticated delete emagazine media" on storage.objects;
  create policy "Authenticated delete emagazine media"
    on storage.objects
    for delete
    to authenticated
    using (bucket_id = 'emagazine-media' and public.is_editorial_admin());
exception when insufficient_privilege then
  raise notice 'Lewati policy storage.objects (atur lewat Dashboard > Storage > Policies jika diperlukan).';
end $$;

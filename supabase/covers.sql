-- Blog cover upload path for the cloud blog routine, which has only the
-- Supabase connector (execute_sql) and no storage key. See covers/README.md.
--
-- Flows: see covers/README.md. attach_cover() takes both images as base64;
-- attach_cover_from_repo() (below, used by the routine) takes a commit sha.
-- Base64 flow: scripts/render-cover.py writes `select public.attach_cover(...)` with
-- both images as base64 -> the row lands in public.cover_uploads -> pg_net
-- calls the attach-cover Edge Function (supabase/functions/attach-cover) ->
-- it uploads <slug>.webp and <slug>.jpg to blog-images and sets posts.image.
--
-- One-time setup besides this file: deploy the Edge Function with
-- verify_jwt = false, and store the shared secret in Vault:
--   select vault.create_secret('<secret>', 'cover_upload_secret');

create extension if not exists pg_net;

create table if not exists public.cover_uploads (
  slug text primary key references public.posts(slug) on delete cascade,
  image_alt text not null check (length(image_alt) between 10 and 300),
  webp_b64 text,
  jpg_b64 text,
  status text not null default 'pending' check (status in ('pending', 'done', 'error')),
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.cover_uploads enable row level security;
revoke all on public.cover_uploads from anon, authenticated;

create or replace function public.attach_cover(p_slug text, p_alt text, p_webp_b64 text, p_jpg_b64 text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_secret text;
begin
  if not exists (select 1 from public.posts where slug = p_slug) then
    raise exception 'no post with slug %', p_slug;
  end if;
  if length(p_webp_b64) > 2800000 or length(p_jpg_b64) > 2800000 then
    raise exception 'image larger than 2 MB';
  end if;
  insert into public.cover_uploads (slug, image_alt, webp_b64, jpg_b64, status, error, updated_at)
  values (p_slug, p_alt, p_webp_b64, p_jpg_b64, 'pending', null, now())
  on conflict (slug) do update set image_alt = excluded.image_alt, webp_b64 = excluded.webp_b64,
    jpg_b64 = excluded.jpg_b64, status = 'pending', error = null, updated_at = now();
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cover_upload_secret';
  if v_secret is null then
    raise exception 'cover_upload_secret is missing from Vault';
  end if;
  perform net.http_post(
    url := 'https://caefslijpwsnmnumvxie.supabase.co/functions/v1/attach-cover',
    body := jsonb_build_object('slug', p_slug),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cover-secret', v_secret),
    timeout_milliseconds := 30000
  );
  return 'queued ' || p_slug || '; check with: select status, error from public.cover_uploads where slug = ''' || p_slug || '''';
end;
$$;
revoke all on function public.attach_cover(text, text, text, text) from public, anon, authenticated;

-- Routine path: the images are pushed to branch claude/cover-<slug> of the
-- public repo; the Edge Function fetches them at the given commit.
create or replace function public.attach_cover_from_repo(p_slug text, p_alt text, p_commit text)
returns text
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_secret text;
begin
  if not exists (select 1 from public.posts where slug = p_slug) then
    raise exception 'no post with slug %', p_slug;
  end if;
  if p_commit !~ '^[0-9a-f]{40}$' then
    raise exception 'commit must be a full 40-character git sha';
  end if;
  insert into public.cover_uploads (slug, image_alt, webp_b64, jpg_b64, status, error, updated_at)
  values (p_slug, p_alt, null, null, 'pending', null, now())
  on conflict (slug) do update set image_alt = excluded.image_alt, webp_b64 = null, jpg_b64 = null,
    status = 'pending', error = null, updated_at = now();
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cover_upload_secret';
  if v_secret is null then
    raise exception 'cover_upload_secret is missing from Vault';
  end if;
  perform net.http_post(
    url := 'https://caefslijpwsnmnumvxie.supabase.co/functions/v1/attach-cover',
    body := jsonb_build_object('slug', p_slug, 'commit', p_commit),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cover-secret', v_secret),
    timeout_milliseconds := 30000
  );
  return 'queued ' || p_slug || '; check with: select status, error from public.cover_uploads where slug = ''' || p_slug || '''';
end;
$$;
revoke all on function public.attach_cover_from_repo(text, text, text) from public, anon, authenticated;

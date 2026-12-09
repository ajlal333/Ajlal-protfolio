// attach-cover: puts a blog cover (<slug>.webp + <slug>.jpg) in the public
// blog-images bucket and sets posts.image / posts.image_alt.
//
// Three ways in, all needing x-cover-secret (stored in Vault as
// cover_upload_secret; only its SHA-256 hash is here):
//   1. pg_net from public.attach_cover_from_repo(): { slug, commit } -> the
//      images are fetched from this public repo at that exact commit
//      (covers/out/<slug>.webp|jpg). Used by the blog routine.
//   2. pg_net from public.attach_cover(): { slug } -> base64 images already
//      queued in public.cover_uploads.
//   3. scripts/render-cover.py --upload: { slug, alt, webp_b64, jpg_b64 }.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const SECRET_SHA256 = '15d39db583730eccc150a6fbdaf3f9d60de51d0bc15c2e11470caa42676662a5';
const BUCKET = 'blog-images';
const REPO_RAW = 'https://raw.githubusercontent.com/ajlal333/Ajlal-protfolio';
const MAX_BYTES = 2 * 1024 * 1024;

async function sha256(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const decode = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function fromRepo(commit: string, file: string) {
  const res = await fetch(`${REPO_RAW}/${commit}/covers/out/${file}`);
  if (!res.ok) throw new Error(`GitHub ${res.status} for covers/out/${file} at ${commit}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error(`${file} is larger than 2 MB`);
  return bytes;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  if ((await sha256(req.headers.get('x-cover-secret') ?? '')) !== SECRET_SHA256) {
    return new Response('forbidden', { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  const { slug } = body;
  if (typeof slug !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    return new Response('bad slug', { status: 400 });
  }

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const now = () => new Date().toISOString();
  const fail = async (error: string) => {
    await db.from('cover_uploads').update({ status: 'error', error, updated_at: now() }).eq('slug', slug);
    return new Response(error, { status: 500 });
  };

  let alt: string;
  let webp: Uint8Array;
  let jpg: Uint8Array;
  try {
    if (typeof body.webp_b64 === 'string' && typeof body.jpg_b64 === 'string') {
      alt = typeof body.alt === 'string' ? body.alt.trim() : '';
      if (alt.length < 10 || alt.length > 300) return new Response('alt must be 10-300 characters', { status: 400 });
      const { data: post } = await db.from('posts').select('slug').eq('slug', slug).maybeSingle();
      if (!post) return new Response(`no post with slug ${slug}`, { status: 404 });
      await db.from('cover_uploads').upsert({ slug, image_alt: alt, webp_b64: null, jpg_b64: null, status: 'pending', error: null, updated_at: now() });
      webp = decode(body.webp_b64);
      jpg = decode(body.jpg_b64);
    } else {
      const { data: row, error } = await db
        .from('cover_uploads').select('image_alt, webp_b64, jpg_b64').eq('slug', slug).eq('status', 'pending').maybeSingle();
      if (error) return fail(error.message);
      if (!row) return new Response('nothing pending', { status: 404 });
      alt = row.image_alt;
      if (typeof body.commit === 'string') {
        if (!/^[0-9a-f]{40}$/.test(body.commit)) return fail('commit must be a full git sha');
        webp = await fromRepo(body.commit, `${slug}.webp`);
        jpg = await fromRepo(body.commit, `${slug}.jpg`);
      } else {
        if (!row.webp_b64 || !row.jpg_b64) return fail('no images queued');
        webp = decode(row.webp_b64);
        jpg = decode(row.jpg_b64);
      }
    }
    if (webp.length > MAX_BYTES || jpg.length > MAX_BYTES) return fail('image larger than 2 MB');

    // RIFF....WEBP and FF D8 FF magic bytes: only real images go in the bucket.
    const isWebp = String.fromCharCode(...webp.slice(0, 4)) === 'RIFF' && String.fromCharCode(...webp.slice(8, 12)) === 'WEBP';
    const isJpg = jpg[0] === 0xff && jpg[1] === 0xd8 && jpg[2] === 0xff;
    if (!isWebp || !isJpg) return fail('files are not a WebP and a JPEG');

    for (const [name, bytes, type] of [[`${slug}.webp`, webp, 'image/webp'], [`${slug}.jpg`, jpg, 'image/jpeg']] as const) {
      const { error } = await db.storage.from(BUCKET).upload(name, bytes, { contentType: type, upsert: true, cacheControl: '31536000' });
      if (error) return fail(`upload ${name}: ${error.message}`);
    }
    const image = `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/public/${BUCKET}/${slug}.webp`;
    const { error: postError } = await db.from('posts').update({ image, image_alt: alt }).eq('slug', slug);
    if (postError) return fail(`posts update: ${postError.message}`);

    await db.from('cover_uploads').update({ status: 'done', error: null, webp_b64: null, jpg_b64: null, updated_at: now() }).eq('slug', slug);
    return new Response(JSON.stringify({ slug, image }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    return fail(String(e));
  }
});

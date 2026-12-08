// attach-cover: moves a blog cover queued by public.attach_cover() into the
// public blog-images bucket and sets posts.image / posts.image_alt.
// Called only by pg_net from the database, with x-cover-secret (stored in
// Vault as cover_upload_secret); this function keeps only its SHA-256 hash.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const SECRET_SHA256 = '15d39db583730eccc150a6fbdaf3f9d60de51d0bc15c2e11470caa42676662a5';
const BUCKET = 'blog-images';

async function sha256(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

const decode = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });
  if ((await sha256(req.headers.get('x-cover-secret') ?? '')) !== SECRET_SHA256) {
    return new Response('forbidden', { status: 403 });
  }
  const { slug } = await req.json().catch(() => ({}));
  if (typeof slug !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    return new Response('bad slug', { status: 400 });
  }

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const fail = async (error: string) => {
    await db.from('cover_uploads').update({ status: 'error', error, updated_at: new Date().toISOString() }).eq('slug', slug);
    return new Response(error, { status: 500 });
  };

  const { data: row, error: readError } = await db
    .from('cover_uploads').select('image_alt, webp_b64, jpg_b64').eq('slug', slug).eq('status', 'pending').maybeSingle();
  if (readError) return fail(readError.message);
  if (!row) return new Response('nothing pending', { status: 404 });

  try {
    const webp = decode(row.webp_b64);
    const jpg = decode(row.jpg_b64);
    // RIFF....WEBP and FF D8 FF magic bytes: only real images go in the bucket.
    const isWebp = String.fromCharCode(...webp.slice(0, 4)) === 'RIFF' && String.fromCharCode(...webp.slice(8, 12)) === 'WEBP';
    const isJpg = jpg[0] === 0xff && jpg[1] === 0xd8 && jpg[2] === 0xff;
    if (!isWebp || !isJpg) return fail('files are not a WebP and a JPEG');

    for (const [name, bytes, type] of [[`${slug}.webp`, webp, 'image/webp'], [`${slug}.jpg`, jpg, 'image/jpeg']] as const) {
      const { error } = await db.storage.from(BUCKET).upload(name, bytes, { contentType: type, upsert: true, cacheControl: '31536000' });
      if (error) return fail(`upload ${name}: ${error.message}`);
    }
    const image = `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/public/${BUCKET}/${slug}.webp`;
    const { error: postError } = await db.from('posts').update({ image, image_alt: row.image_alt }).eq('slug', slug);
    if (postError) return fail(`posts update: ${postError.message}`);

    await db.from('cover_uploads')
      .update({ status: 'done', error: null, webp_b64: null, jpg_b64: null, updated_at: new Date().toISOString() })
      .eq('slug', slug);
    return new Response(JSON.stringify({ slug, image }), { headers: { 'Content-Type': 'application/json' } });
  } catch (e) {
    return fail(String(e));
  }
});

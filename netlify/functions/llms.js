/**
 * Serves /llms.txt and /llms-full.txt (netlify.toml passes ?full=1 for the
 * latter). Built from the database so new articles appear without a deploy.
 */

import { renderLlmsTxt } from '../../lib/llms-render.mjs';
import { loadPosts, resolveSiteUrl } from '../../lib/blog-source.mjs';
import { fallbackPosts } from '../../lib/blog-shell.generated.mjs';

export async function handler(event) {
  const siteUrl = resolveSiteUrl(process.env);
  const full = event.queryStringParameters?.full === '1';
  const { posts, source, error } = await loadPosts({ fallbackPosts });

  if (error) {
    console.warn(`[llms] serving from ${source}: ${error}`);
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Netlify-CDN-Cache-Control':
        source === 'supabase'
          ? 'public, durable, s-maxage=3600, stale-while-revalidate=86400'
          : 'public, s-maxage=60',
      'Netlify-Cache-Tag': 'blog,llms',
    },
    body: renderLlmsTxt(posts, siteUrl, { full }),
  };
}

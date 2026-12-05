/**
 * Serves /llms-full.txt. A separate function because Netlify rewrites do not
 * pass a query string through to the function, so llms.js cannot tell the two
 * URLs apart.
 */

import { renderLlmsTxt } from '../../lib/llms-render.mjs';
import { loadPosts, resolveSiteUrl } from '../../lib/blog-source.mjs';
import { fallbackPosts } from '../../lib/blog-shell.generated.mjs';

export async function handler() {
  const siteUrl = resolveSiteUrl(process.env);
  const { posts, source, error } = await loadPosts({ fallbackPosts });

  if (error) {
    console.warn(`[llms-full] serving from ${source}: ${error}`);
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
    body: renderLlmsTxt(posts, siteUrl, { full: true }),
  };
}

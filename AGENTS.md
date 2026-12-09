# LogicFolds Site Agent Guide

Working context for coding agents. This is the current source of truth for the project.

## 1. Project

- **What:** LogicFolds is a business-facing AI automation studio website. It is not a personal portfolio, and must not become a resume page unless the user asks.
- **Audience:** physical, non-technical businesses (home service companies, real estate agencies) that lose time moving information between sales and accounting systems. Not IT support teams.
- **Offer ladder (use these exact names, no others):** "Free Automation Audit" (30-minute call plus a one-page plan of the three automations that would save the most time), "First Automation" (USD 1,200, delivered in 2 weeks), "Monthly Support" (USD 250 per month: monitoring, fixes, small changes).
- **Primary CTA everywhere:** "Book a free automation audit", which opens the booking dialog.
- **Homepage structure:** problem first, little text. Right after the hero (one-line lede plus three fact chips), `#services` shows six problems as three-step flow cards (problem tag, result, steps, "Read more" to a blog article), then `#industries` sends visitors to the home service or real estate page. Pricing doubles as the process (there is no separate process section). Prefer short flows and chips over paragraphs.
- **Homepage language:** describe results, not technology. Never use agentic, HITL, MCP, RAG, grounding, evaluators or nodes on the homepage, and name CRM, accounting and tools (Odoo, Zoho, custom-built) only in "Works with your tools". Technical detail belongs in the capabilities PDF. Mention no location.
- **Retired offer:** `/opportunity-sprint/` still works so old links do not break, but nothing links to it, it is out of the sitemap, and it carries `noindex`.
- **Founder:** Muhammad Ajlal Haider, 4+ years. Keep the years number identical on the site and in the PDF (`scripts/build-credentials.py`).
- **Build labels:** every build is "Prototype" or "Template" (matching the PDF); none is labeled "Live deployment" unless the user says so. The 30% throughput claim was removed because it had no stated source.
- **Repo:** https://github.com/ajlal333/Ajlal-protfolio (production branch: `main`)
- **Live:** https://logicfolds.com (Netlify, site id `2e52c233-f33a-43da-8750-70aa1ac752fa`, free plan)
- **Owner email:** ajlalgoraya333@gmail.com
- **Branding:** always "LogicFolds". Never "Ajlal AI", "Ajlal AI Solutions", or "AH".
- **Truthfulness:** business-first, concise, production-minded. Never invent clients, deployments, benchmarks, testimonials, revenue, or results. Every public proof point must be real. Some healthcare items are reusable templates or designs, not live clinical deployments, and the UI visuals are anonymized representations.

## 2. Stack

Vite 8 (rolldown), vanilla JavaScript, Three.js 0.166, plain CSS, Netlify hosting and Functions, Supabase, Resend, PostHog. No React, no framework router. Do not introduce one.

Vite entries (`vite.config.js`): `index.html`, `opportunity-sprint/index.html`, `blog/post.html` (a build shell, not a page).

## 3. Commands

```bash
npm install
npm run dev            # Vite only; Netlify Functions do NOT run here
npm run validate:blog  # validates content/blog-posts.json
npm run build          # vite build + scripts/build-blog-shell.mjs
npm run preview
```

Run `npm run validate:blog` then `npm run build` before committing.

Local dev: `/api/book-call` and the `/blog/` routes need Netlify Functions, so under `npm run dev` they fail (the booking form falls back to a `mailto:`). Use `netlify dev` to exercise the real functions. Optional `.env.local` (gitignored) for analytics/Supabase in dev:

```
VITE_SUPABASE_URL=https://caefslijpwsnmnumvxie.supabase.co
VITE_SUPABASE_ANON_KEY=...       # publishable anon key
VITE_POSTHOG_PROJECT_TOKEN=...   # publishable phc_ token
```

Production needs none of this; all env vars are set in Netlify.

## 4. Architecture

| Area | Where |
|---|---|
| Home | `index.html`, `src/main.js`, `src/styles.css` |
| Tesseract background | `src/tesseract.js` (Three.js, named imports, loaded with a dynamic `import()` from `main.js` so it stays off the critical path) |
| Booking | `src/booking.js` -> `/api/book-call` -> `netlify/functions/book-call.js` (Resend via `fetch`). Sends the owner notification and a best-effort lead confirmation. Mailto fallback goes to `ajlal@logicfolds.com`. |
| Blog render | `lib/blog-render.mjs` (pure HTML, no fs/env/net) |
| Blog data | `lib/blog-source.mjs` (Supabase read, falls back to `content/blog-posts.json`) |
| Blog serving | `netlify/functions/blog-article.js`, `blog-index.js`, `blog-sitemap.js` |
| Blog build shell | `blog/post.html` + `scripts/build-blog-shell.mjs` -> generated `lib/blog-shell.generated.mjs` (gitignored); `src/article.js`, `src/blog.css` |
| Blog publish (keyed) | `scripts/publish-one.mjs` (needs `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) |
| Blog publish (env-free) | `scripts/validate-draft.mjs` validates a draft, verifies sources, prints an INSERT. Used by the daily cloud routine. |
| Blog sync | `scripts/sync-posts.mjs` (`npm run posts:push` / `posts:pull`) |
| Retired Opportunity Sprint | `opportunity-sprint/index.html`, `src/opportunity-sprint.{js,css}` (kept for old links only) |
| Blog categories and byline | `lib/blog-source.mjs` folds the 26+ stored categories into 7 for display and bylines every post to the founder, so database rows are untouched |
| Blog email signup | `[data-blog-signup]` forms (`src/article.js`) post `kind: 'signup'` to `/api/book-call`, which emails the owner. No list provider. |
| Analytics | `src/analytics.js` (env-gated PostHog, US host, CDN-loaded, off on localhost). `track()` sends `booking_opened`, `booking_submitted`, `capabilities_pdf_opened` and `blog_signup_submitted` with no form contents. Visiting any page with `?internal=1` stops tracking in that browser (localStorage `lf_internal`); `?internal=0` undoes it. |
| Shared nav | `src/nav.js` |
| AI answer engines | `/llms.txt` and `/llms-full.txt` (llmstxt.org format) served by `netlify/functions/llms.js` and `llms-full.js` from `lib/llms-render.mjs`, so new articles appear without a deploy. `robots.txt` (written by `scripts/build-blog-shell.mjs`) names the AI crawlers explicitly as allowed. Blog sections whose heading ends in `?` become FAQPage data automatically. |
| Search landing pages | `lib/landing-pages.mjs` (copy + `relatedLandingPage`) rendered by `renderLandingPage` in `lib/blog-render.mjs` into static `dist/<slug>/index.html` during `scripts/build-blog-shell.mjs`: `/home-service-automation/`, `/real-estate-automation/`, `/zoho-automation/`, `/odoo-automation/`, `/about/`. Listed in the sitemap. Editing them needs a deploy. The two industry pages (`niche: true`) open with their own problem cards, each linking to a blog article, and never promote each other. `/home-services` and `/real-estate` 301 to them. |
| Schema | `supabase/schema.sql`, `supabase/README.md` |
| Assets | `public/` (favicon, og-cover, workflow demo preview, `founder.jpg`, `LogicFolds_Credentials.pdf`, self-hosted `fonts/`) |
| Capabilities PDF | `python3 scripts/build-credentials.py` (needs `reportlab` only) writes `public/LogicFolds_Credentials.pdf`; the nav item is called "Capabilities" |
| Demo video slot | `#demo` in `index.html` is `hidden`; set the iframe `src` and remove `hidden` when a URL exists |
| Archived resumes | `unpublished/`. Do not delete without the user's confirmation. |

### Blog mechanics

Posts live in a Supabase `posts` table and are server-rendered per request by Netlify Functions. Publishing is an `INSERT`: no git commit, no deploy. URLs are `/blog/` and `/blog/posts/<slug>/`.

- Covers: each business-owner post has a hand-drawn HTML/CSS illustration (no AI images, no label drawn on the image, a different layout per post) stored in the public Supabase Storage bucket `blog-images` as `<slug>.webp` (page) plus a `<slug>.jpg` twin that `og:image` uses. `posts.image` holds the WebP URL. How to draw one: `covers/README.md` (kit in `covers/base.css` + `covers/kit.css`, 24 reference covers in `covers/examples/`). `python3 scripts/render-cover.py <html> <slug> "<alt>" --push` renders the WebP/JPEG, pushes them to branch `claude/cover-<slug>` (`[skip netlify]`) and prints a `select public.attach_cover_from_repo(...)` statement; run through the Supabase connector, pg_net calls the `attach-cover` Edge Function (`supabase/functions/attach-cover`), which fetches the files from GitHub at that commit, uploads them and sets `posts.image`. Progress is in `public.cover_uploads`. The function trusts only callers with the Vault secret `cover_upload_secret`; `--upload` posts directly when `COVER_UPLOAD_SECRET` is set locally. The `claude/cover-*` branches can be deleted after the cover is attached. Setup SQL: `supabase/covers.sql`. No storage key is needed.
- Articles ship full HTML with OG tags and BlogPosting JSON-LD. Never move rendering into the browser; that breaks crawlers and link previews.
- RLS: the `anon` key reads only `status='published' AND published<=today`. Writes need `service_role`, server-side only.
- If Supabase is unconfigured, paused or down, the functions serve `content/blog-posts.json` and drop the CDN TTL to 60s. Preserve this fallback.
- The homepage blog strip renders the bundled snapshot first, then refreshes from Supabase with the anon key.
- The article CTA and rail button open the booking dialog ("Book a free automation audit"). Each article and the index end with an email signup.
- Each article shows three related articles (same category first) and a link to the matching landing page, picked by `relatedLandingPage` from the post's words. Articles carry BlogPosting and BreadcrumbList JSON-LD.
- SEO: the homepage carries ProfessionalService (with the three offers) and FAQPage JSON-LD; landing pages carry Service/AboutPage, FAQPage and BreadcrumbList.

### Booking flow

1. The form posts JSON to `/api/book-call`; `netlify.toml` rewrites it to `/.netlify/functions/book-call`.
2. The function validates `name`, `email`, `message` (company is optional; service context is a hidden field; `companyFax` is a honeypot).
3. It emails the owner through Resend, then sends the lead a best-effort confirmation.
4. If the function fails, the front end opens a prefilled `mailto:`.

`POST /api/book-call 404` in production means `netlify.toml` or the function is missing from the deployed commit, or Netlify did not redeploy.

## 5. Already set up (do NOT redo)

- **Supabase** project `caefslijpwsnmnumvxie`: `posts` table, RLS verified. Netlify env: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. `.mcp.json` is committed; authenticate the supabase connector per device.
- **Blog routine:** Claude cloud routine "LogicFolds daily blog publisher" (`trig_015cxgmbTSdMzwMeNaWi6Xrw`), Monday, Wednesday and Friday at 04:00 UTC (09:00 Asia/Karachi). Each run targets one long-tail search phrase (title <=60 chars, 140-160 char excerpt, 5-7 question-style sections, 1,200-1,800 words, >=2 verified sources). It drafts one post, inserts it through the Supabase MCP connector plus `scripts/validate-draft.mjs`, then draws its cover per `covers/README.md` and attaches it with `public.attach_cover()`. It is account-level and already running. **Do not create a second scheduler (double-publish).** It is intermittent (connector auth expiry, cloud egress blocks). When it misses a day, publish manually: write a draft, run `node scripts/validate-draft.mjs draft.json`, and execute the printed SQL through the Supabase MCP. The old Codex automation `publish-logicfolds-blog-posts` and the git-based blog flow are obsolete.
- **Booking email:** Resend, domain `logicfolds.com` verified. Netlify env: `RESEND_API_KEY`, `BOOKING_TO_EMAIL=ajlalgoraya333@gmail.com`, `BOOKING_FROM_EMAIL=LogicFolds <ajlal@logicfolds.com>`.
- **Domain email:** free Zoho mailbox `ajlal@logicfolds.com`; DNS on Netlify/NS1 with SPF, DKIM (`zmail._domainkey`) and DMARC (`_dmarc`).
- **PostHog:** `VITE_POSTHOG_PROJECT_TOKEN` set in Netlify (US cloud). Analytics and session replay are live in production and off on localhost by design.
- **Google Search Console:** verified by the `google-site-verification` meta tag in `index.html`; `sitemap.xml` submitted.

## 6. Constraints and rules

- **Netlify free plan: 300 credits/month, 15 per production deploy (about 20 deploys).** Deploys are scarce. Never reintroduce a deploy-per-post blog workflow. Batch site changes into single deploys. Pushing to `main` is the deploy.
- **Bundle size:** Three.js is the dominant cost. Keep it as named imports in `src/tesseract.js`, lazily loaded, and do not add large dependencies.
- **Blog editorial:** write for business owners and operators evaluating practical AI (orchestration, decision controls, integrations, evaluation, operations, measurable lessons). Verify every source URL resolves before citing. Keep claims factual and traceable, and preserve client confidentiality. `scripts/validate-blog.mjs` and the DB constraints enforce: required fields, unique kebab-case slugs, YYYY-MM-DD dates, newest first, no future dates, at least 2 takeaways, at least 3 sections, at least 1 absolute-URL source, at most 2 posts per date, title at most 70 characters, excerpt at most 165.
- **Git:** stage explicit paths, never `git add -A`. `.agents/`, `_to_delete/` and `.investigation/` are scratch; never stage them. Do not force-push.
- **Project library:** the work explorer prioritizes business systems and workflow designs (healthcare denial appeals, role-based networking intelligence, Gemini opportunity research, benefits verification, prior authorization, critical lab alerts, protocol deviation review, finance ERP). The earlier GitHub product archive (AuraAI, Audioscript, RunPod editor, Azmuth) was removed from the homepage because those builds have no Prototype/Template label yet. The work tabs and panels use paired ARIA attributes; keep them paired.
- **Visual direction:** cream background, dark pill navigation, blue primary accents, compact rounded UI, interactive Three.js tesseract background, screenshot-style operational surfaces.
- **Console noise:** errors mentioning `sw.js`, `mobx-state-tree`, `ContentService` or `host-network-events.js` come from browser extensions, not this site.

## 7. Open items

1. Tighten DMARC from `p=none` to `p=quarantine`, then `reject`, after reviewing reports.
2. Rotate `RESEND_API_KEY` and mark it secret in Netlify. It was exposed in a chat transcript.
3. Outreach/campaign system (scrape, campaign, auto-reply) is a separate project. Run cold outreach from a separate lookalike domain, never `logicfolds.com`.

## 8. Working style

Act as a senior engineer and design partner. Read code before large changes, follow existing patterns, make focused edits. For frontend changes, QA at desktop, tablet and mobile (including 320px) and keep the console clean. Keep the project deployable throughout.

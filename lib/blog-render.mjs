/**
 * Blog HTML rendering, shared by the build step and the Netlify Functions that
 * serve /blog/ and /blog/posts/<slug>/ at runtime.
 *
 * Everything here is pure: no filesystem, no env, no network. Callers pass in
 * the site URL and the page shell (nav/footer/dialog markup plus the hashed
 * asset tags emitted by Vite). That keeps a runtime-rendered article
 * byte-identical to the one the build used to prerender, so moving posts into a
 * database costs us nothing in SEO or link previews.
 */

export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * JSON for an inline <script> block. JSON.stringify leaves `<` alone, so a
 * title containing `</script>` would otherwise close the tag early.
 */
const scriptJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');

/** Only http(s) links are rendered as source hrefs; anything else is dropped. */
const isHttpUrl = (value) => /^https?:\/\//i.test(String(value ?? '').trim());

export const absolute = (siteUrl, path) =>
  /^https?:\/\//.test(path) ? path : `${siteUrl}${path.startsWith('/') ? '' : '/'}${path}`;

export const formatDate = (date) =>
  new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(`${date}T12:00:00Z`)
  );

export const articlePath = (slug) => `/blog/posts/${encodeURIComponent(slug)}/`;

import { LANDING_PAGES, landingPath, relatedLandingPage } from './landing-pages.mjs';

const AUDIT_CTA = 'Book a free automation audit';
const FOUNDER = {
  '@type': 'Person',
  name: 'Muhammad Ajlal Haider',
  sameAs: ['https://www.linkedin.com/in/ajlalgoraya/'],
};

const breadcrumbs = (siteUrl, items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Home', path: '/' }, ...items].map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: absolute(siteUrl, item.path),
  })),
});

/** Simple email-only signup. It posts to /api/book-call, which emails the owner. */
function signupForm(id) {
  return `<section class="blog-signup" aria-labelledby="${id}">
          <div>
            <p class="eyebrow">Email updates</p>
            <h2 id="${id}">Get new articles by email.</h2>
            <p>Leave your email and we will add you to the list.</p>
          </div>
          <form data-blog-signup novalidate>
            <label>
              <span>Email address</span>
              <input name="email" type="email" autocomplete="email" placeholder="you@company.com" required />
            </label>
            <label class="honeypot" aria-hidden="true">
              <span>Leave this field empty</span>
              <input name="companyFax" type="text" tabindex="-1" autocomplete="off" />
            </label>
            <button class="button primary" type="submit">Subscribe</button>
            <p class="form-status" role="status" aria-live="polite" data-signup-status></p>
          </form>
        </section>`;
}

function renderSections(sections) {
  return sections
    .map((section) => {
      const paragraphs = (section.paragraphs ?? [])
        .map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`)
        .join('\n            ');

      const bullets = section.bullets?.length
        ? `\n            <ul>\n              ${section.bullets
            .map((bullet) => `<li>${escapeHtml(bullet)}</li>`)
            .join('\n              ')}\n            </ul>`
        : '';

      return `<section>\n            <h2>${escapeHtml(
        section.heading
      )}</h2>\n            ${paragraphs}${bullets}\n          </section>`;
    })
    .join('\n          ');
}

function socialImage(image) {
  if (!image) return '';
  return /\.webp$/i.test(image) ? image.replace(/\.webp$/i, '.jpg') : image;
}

function articleHead(post, canonical, siteUrl) {
  const description = post.excerpt;
  // Covers are stored as WebP for the page plus a JPEG twin with the same name
  // for link previews, because some social networks do not read WebP.
  const image = absolute(siteUrl, socialImage(post.image) || '/og-cover.png');

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    datePublished: post.published,
    dateModified: post.updated || post.published,
    author: { '@type': 'Person', name: post.author, url: absolute(siteUrl, '/about/') },
    publisher: {
      '@type': 'Organization',
      name: 'LogicFolds',
      url: siteUrl,
      logo: { '@type': 'ImageObject', url: absolute(siteUrl, '/favicon.svg') },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    articleSection: post.category,
    image,
  };

  return `<meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="LogicFolds" />
    <meta property="og:title" content="${escapeHtml(post.title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="article:published_time" content="${escapeHtml(post.published)}" />
    <meta property="article:section" content="${escapeHtml(post.category)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(post.title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    <script type="application/ld+json">${scriptJson(jsonLd)}</script>
    ${questionFaq(post)}
    <script type="application/ld+json">${scriptJson(
      breadcrumbs(siteUrl, [
        { name: 'Blog', path: '/blog/' },
        { name: post.title, path: articlePath(post.slug) },
      ])
    )}</script>`;
}

/**
 * Sections whose heading is a question become FAQPage data, answered by the
 * section's first paragraph. The Q&A is already visible on the page, which is
 * what answer engines and Google require of FAQ markup.
 */
function questionFaq(post) {
  const questions = (post.sections ?? []).filter(
    (section) => /\?\s*$/.test(section.heading ?? '') && section.paragraphs?.[0]
  );
  if (questions.length < 2) return '';
  return `<script type="application/ld+json">${scriptJson({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map((section) => ({
      '@type': 'Question',
      name: section.heading,
      acceptedAnswer: { '@type': 'Answer', text: section.paragraphs[0] },
    })),
  })}</script>`;
}

/** Up to three other posts, same category first, then newest. */
function relatedPosts(post, posts) {
  const others = posts.filter((candidate) => candidate.slug !== post.slug);
  const same = others.filter((candidate) => candidate.category === post.category);
  const rest = others.filter((candidate) => candidate.category !== post.category);
  return [...same, ...rest].slice(0, 3);
}

function relatedSection(post, posts) {
  const related = relatedPosts(post, posts);
  const landing = relatedLandingPage(post);
  const cards = related
    .map(
      (item) => `<a class="related-card" href="${escapeHtml(articlePath(item.slug))}">
              <span>${escapeHtml(item.category)}</span>
              <strong>${escapeHtml(item.title)}</strong>
              <p>${escapeHtml(item.excerpt)}</p>
            </a>`
    )
    .join('\n            ');

  return `<section class="related-reading" aria-labelledby="related-title">
          <p class="eyebrow">Keep reading</p>
          <h2 id="related-title">Related articles</h2>
          ${cards ? `<div class="related-grid">\n            ${cards}\n          </div>` : ''}
          ${
            landing
              ? `<a class="related-service" href="${escapeHtml(landingPath(landing.slug))}">
            <span>${escapeHtml(landing.eyebrow)}</span>
            <strong>${escapeHtml(landing.h1)}</strong>
            <b>See what we automate -&gt;</b>
          </a>`
              : ''
          }
        </section>`;
}

function articleBody(post, posts = []) {
  const cover = post.image
    ? `<figure class="article-cover">
          <img src="${escapeHtml(post.image)}" alt="${escapeHtml(post.imageAlt || '')}" width="1600" height="840" />
          <figcaption>Illustration.</figcaption>
        </figure>`
    : '';

  const safeSources = (post.sources ?? []).filter((source) => isHttpUrl(source?.url));
  const sources = safeSources.length
    ? `<section class="article-sources">
          <h2>Sources and further reading</h2>
          <ul>
            ${safeSources
              .map(
                (source) =>
                  `<li><a href="${escapeHtml(
                    source.url
                  )}" target="_blank" rel="noreferrer">${escapeHtml(source.title)}</a></li>`
              )
              .join('\n            ')}
          </ul>
        </section>`
    : '';

  return `<article class="blog-article-view">
        <a class="article-back" href="/blog/"><span aria-hidden="true">&lt;-</span> All articles</a>
        <header class="article-header">
          <div class="article-title-block">
            <div class="article-meta">
              <span>${escapeHtml(post.category)}</span>
              <time datetime="${escapeHtml(post.published)}">${escapeHtml(
                formatDate(post.published)
              )}</time>
              <span>${escapeHtml(post.readTime)}</span>
            </div>
            <p class="article-byline">By <span>${escapeHtml(post.author)}</span></p>
            <h1>${escapeHtml(post.title)}</h1>
            <p>${escapeHtml(post.standfirst)}</p>
          </div>
          <aside class="article-takeaways" aria-labelledby="takeaways-title">
            <span id="takeaways-title">In brief</span>
            <ul>
              ${post.takeaways.map((item) => `<li>${escapeHtml(item)}</li>`).join('\n              ')}
            </ul>
          </aside>
        </header>
        ${cover}
        <div class="article-layout">
          <aside class="article-rail">
            <span>LogicFolds</span>
            <p>${escapeHtml(post.readTime)}</p>
            <button type="button" data-open-booking>${AUDIT_CTA}</button>
          </aside>
          <div class="article-body">
          ${renderSections(post.sections)}
          </div>
        </div>
        ${sources}
        ${relatedSection(post, posts)}
        <section class="article-cta">
          <p class="eyebrow">Next move</p>
          <h2>${escapeHtml(post.cta)}</h2>
          <button class="button primary" type="button" data-open-booking>
            ${AUDIT_CTA}
            <span class="arrow-dot">-&gt;</span>
          </button>
        </section>
        ${signupForm('article-signup-title')}
      </article>`;
}

function page({ title, head, main, shell, bodyClass = 'blog-page-body', bodyAttrs = '' }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#181818" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <title>${escapeHtml(title)}</title>
    ${head}
    ${shell.assetsHead}
  </head>
  <body class="${bodyClass}"${bodyAttrs}>
    ${shell.nav}

    <main class="blog-main">
      ${main}
    </main>

    ${shell.footer}

    ${shell.dialog}

    ${shell.assetsScripts}
  </body>
</html>
`;
}

export function renderArticlePage(post, { siteUrl, shell, posts = [] }) {
  const canonical = `${siteUrl}${articlePath(post.slug)}`;
  return page({
    title: `${post.title} | LogicFolds`,
    head: articleHead(post, canonical, siteUrl),
    main: articleBody(post, posts),
    shell,
    bodyAttrs: ` data-article-title="${escapeHtml(post.title)}"`,
  });
}

function indexCard(post, index) {
  const visual =
    post.image
      ? `<div class="blog-list-visual"><img src="${escapeHtml(post.image)}" alt="${escapeHtml(
          post.imageAlt || ''
        )}" width="1600" height="840" loading="lazy" /></div>`
      : '';

  return `<a class="blog-list-card${index === 0 ? ' lead' : ''}${
    post.image ? ' has-visual' : ''
  }" href="${escapeHtml(
    articlePath(post.slug)
  )}" data-category="${escapeHtml(post.category)}" aria-label="Read ${escapeHtml(post.title)}">
            ${visual}
            <div class="blog-list-body">
              <div class="blog-card-meta">
                <span>${escapeHtml(post.category)}</span>
                <time datetime="${escapeHtml(post.published)}">${escapeHtml(
                  formatDate(post.published)
                )}</time>
              </div>
              <h3>${escapeHtml(post.title)}</h3>
              <p>${escapeHtml(post.excerpt)}</p>
              <div class="blog-list-footer">
                <span>${escapeHtml(post.author)} &middot; ${escapeHtml(post.readTime)}</span>
                <b>Read -&gt;</b>
              </div>
            </div>
          </a>`;
}

export function renderIndexPage(posts, { siteUrl, shell, notFoundSlug = null }) {
  const canonical = `${siteUrl}/blog/`;
  const description =
    'Plain-English guides for home service and real estate business owners on automating follow-ups, invoices, payment reminders and reports.';
  const image = absolute(siteUrl, '/og-cover.png');

  const heading = notFoundSlug
    ? {
        eyebrow: 'Article not found',
        title: 'That field note is not in the library.',
        copy: 'Browse the latest LogicFolds articles below.',
      }
    : {
        eyebrow: 'LogicFolds field notes',
        title: 'Automation guides for busy business owners.',
        copy: 'Practical, plain-English articles on automating the follow-ups, invoices, reminders and reports that eat your week.',
      };

  const categories = ['All', ...new Set(posts.map((post) => post.category))];

  const head = `<meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="LogicFolds" />
    <meta property="og:title" content="Business Automation Guides for Owners | LogicFolds Blog" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="Business Automation Guides for Owners | LogicFolds Blog" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />`;

  const main = `<section class="blog-index-view" data-blog-index>
        <header class="blog-index-hero">
          <div>
            <p class="eyebrow">${escapeHtml(heading.eyebrow)}</p>
            <h1>${escapeHtml(heading.title)}</h1>
            <p class="blog-hero-copy">${escapeHtml(heading.copy)}</p>
          </div>
          <aside class="blog-publishing-note" aria-label="Publishing focus">
            <span>New every week</span>
            <strong>Practical over promotional.</strong>
            <p>Real examples, clear steps, and what to check before you switch anything on.</p>
          </aside>
        </header>

        <section class="blog-library" aria-labelledby="blog-library-title">
          <div class="blog-library-head">
            <div>
              <p class="eyebrow">Latest articles</p>
              <h2 id="blog-library-title">Less retyping, step by step.</h2>
            </div>
            <div class="blog-filters" data-blog-filters role="group" aria-label="Article categories">
              ${categories
                .map(
                  (category, index) =>
                    `<button type="button" aria-pressed="${index === 0}">${escapeHtml(
                      category
                    )}</button>`
                )
                .join('\n              ')}
            </div>
          </div>
          <div class="blog-list" data-blog-list>
          ${posts.map((post, index) => indexCard(post, index)).join('\n          ')}
          </div>
        </section>
        ${signupForm('index-signup-title')}
      </section>`;

  return page({
    title: 'Business Automation Guides for Owners | LogicFolds Blog',
    head,
    main,
    shell,
  });
}

export function renderSitemap(posts, siteUrl) {
  const urls = [
    { loc: `${siteUrl}/`, priority: '1.0' },
    ...LANDING_PAGES.map((landing) => ({
      loc: `${siteUrl}${landingPath(landing.slug)}`,
      priority: landing.service ? '0.9' : '0.6',
    })),
    { loc: `${siteUrl}/blog/`, priority: '0.8' },
    ...posts.map((post) => ({
      loc: `${siteUrl}${articlePath(post.slug)}`,
      lastmod: post.updated || post.published,
      priority: '0.7',
    })),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (url) =>
      `  <url>\n    <loc>${escapeHtml(url.loc)}</loc>${
        url.lastmod ? `\n    <lastmod>${url.lastmod}</lastmod>` : ''
      }\n    <priority>${url.priority}</priority>\n  </url>`
  )
  .join('\n')}
</urlset>
`;
}

const OFFERS = [
  { name: 'Free Automation Audit', price: '0', description: 'A 30-minute call plus a one-page plan of the three automations that would save the most time.' },
  { name: 'First Automation', price: '1200', description: 'One automation built and running, delivered in 2 weeks.' },
  { name: 'Monthly Support', price: '250', description: 'Monitoring, fixes, and small changes, per month.' },
];

function landingJsonLd(landing, canonical, siteUrl) {
  const blocks = [breadcrumbs(siteUrl, [{ name: landing.eyebrow, path: landingPath(landing.slug) }])];

  if (landing.service) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: landing.h1.replace(/\.$/, ''),
      serviceType: 'Business process automation',
      description: landing.description,
      url: canonical,
      provider: { '@type': 'Organization', name: 'LogicFolds', url: `${siteUrl}/`, founder: FOUNDER },
      offers: OFFERS.map((offer) => ({
        '@type': 'Offer',
        name: offer.name,
        description: offer.description,
        price: offer.price,
        priceCurrency: 'USD',
      })),
    });
  } else {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'AboutPage',
      url: canonical,
      mainEntity: {
        ...FOUNDER,
        jobTitle: 'Founder',
        worksFor: { '@type': 'Organization', name: 'LogicFolds', url: `${siteUrl}/` },
        image: absolute(siteUrl, '/founder.jpg'),
        email: 'ajlal@logicfolds.com',
      },
    });
  }

  if (landing.faqs.length) {
    blocks.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: landing.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      })),
    });
  }

  return blocks.map((block) => `<script type="application/ld+json">${scriptJson(block)}</script>`).join('\n    ');
}

export function renderLandingPage(landing, { siteUrl, shell }) {
  const canonical = `${siteUrl}${landingPath(landing.slug)}`;
  const image = absolute(siteUrl, '/og-cover.png');

  const head = `<meta name="description" content="${escapeHtml(landing.description)}" />
    <link rel="canonical" href="${escapeHtml(canonical)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="LogicFolds" />
    <meta property="og:title" content="${escapeHtml(landing.title)}" />
    <meta property="og:description" content="${escapeHtml(landing.description)}" />
    <meta property="og:url" content="${escapeHtml(canonical)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(landing.title)}" />
    <meta name="twitter:description" content="${escapeHtml(landing.description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
    ${landingJsonLd(landing, canonical, siteUrl)}`;

  const faqs = landing.faqs.length
    ? `<section class="landing-faq">
            <h2>Questions owners ask</h2>
            ${landing.faqs
              .map((faq) => `<h3>${escapeHtml(faq.q)}</h3>\n            <p>${escapeHtml(faq.a)}</p>`)
              .join('\n            ')}
          </section>`
    : '';

  // An industry page stays about its own industry: it never promotes the other one.
  const otherPages = LANDING_PAGES.filter(
    (other) => other.slug !== landing.slug && other.service && !(landing.niche && other.niche)
  );

  const problems = landing.problems?.length
    ? `<section class="landing-problems" aria-labelledby="problems-title">
          <p class="eyebrow">Problems we fix</p>
          <h2 id="problems-title">${escapeHtml(landing.problemsHeading)}</h2>
          <div class="landing-problem-grid">
            ${landing.problems
              .map(
                (item) => `<article class="landing-problem">
              <span class="landing-problem-tag">${escapeHtml(item.problem)}</span>
              <h3>${escapeHtml(item.result)}</h3>
              <ol>
                ${item.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('\n                ')}
              </ol>
              <a href="${escapeHtml(articlePath(item.slug))}" aria-label="Read more about ${escapeHtml(item.label)}">Read more <span aria-hidden="true">-&gt;</span></a>
            </article>`
              )
              .join('\n            ')}
          </div>
        </section>`
    : '';
  const portrait =
    landing.slug === 'about'
      ? `<figure class="landing-portrait"><img src="/founder.jpg" alt="Portrait of Muhammad Ajlal Haider, founder of LogicFolds" width="720" height="720" /></figure>`
      : '';

  const main = `<article class="blog-article-view landing-view">
        <a class="article-back" href="/"><span aria-hidden="true">&lt;-</span> LogicFolds home</a>
        <header class="article-header">
          <div class="article-title-block">
            <p class="eyebrow">${escapeHtml(landing.eyebrow)}</p>
            <h1>${escapeHtml(landing.h1)}</h1>
            <p>${escapeHtml(landing.intro)}</p>
          </div>
          <aside class="article-takeaways" aria-labelledby="glance-title">
            <span id="glance-title">At a glance</span>
            <ul>
              ${landing.glance.map((item) => `<li>${escapeHtml(item)}</li>`).join('\n              ')}
            </ul>
          </aside>
        </header>
        ${portrait}
        ${problems}
        <div class="article-layout">
          <aside class="article-rail">
            <span>LogicFolds</span>
            <p>Free 30-minute call</p>
            <button type="button" data-open-booking>${AUDIT_CTA}</button>
          </aside>
          <div class="article-body">
          ${renderSections(landing.sections)}
          ${faqs}
          </div>
        </div>
        <section class="related-reading" aria-labelledby="more-title">
          <p class="eyebrow">More from LogicFolds</p>
          <h2 id="more-title">${landing.niche ? 'Works with your tools' : 'Other automations we build'}</h2>
          <div class="related-grid">
            ${otherPages
              .map(
                (other) => `<a class="related-card" href="${escapeHtml(landingPath(other.slug))}">
              <span>${escapeHtml(other.eyebrow)}</span>
              <strong>${escapeHtml(other.h1)}</strong>
              <p>${escapeHtml(other.description)}</p>
            </a>`
              )
              .join('\n            ')}
          </div>
          <a class="related-service" href="/blog/">
            <span>Blog</span>
            <strong>Plain-English automation guides for business owners.</strong>
            <b>Read the articles -&gt;</b>
          </a>
        </section>
        <section class="article-cta">
          <p class="eyebrow">Next move</p>
          <h2>Find the three automations that would save your team the most time.</h2>
          <button class="button primary" type="button" data-open-booking>
            ${AUDIT_CTA}
            <span class="arrow-dot">-&gt;</span>
          </button>
        </section>
      </article>`;

  return page({ title: landing.title, head, main, shell });
}

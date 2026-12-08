/**
 * /llms.txt and /llms-full.txt: a plain-text guide to LogicFolds for AI answer
 * engines and agents (format: https://llmstxt.org). Served by
 * netlify/functions/llms.js so newly published articles appear without a deploy.
 *
 * Pure: no fs, env or network. Every fact here must match the site.
 */

import { LANDING_PAGES, landingPath } from './landing-pages.mjs';
import { articlePath } from './blog-render.mjs';

const OFFERS = [
  '- **Free Automation Audit** (free): a 30-minute call plus a one-page plan of the three automations that would save the most time.',
  '- **First Automation** (USD 1,200, fixed price): one automation built and running, delivered in 2 weeks.',
  '- **Monthly Support** (USD 250 per month): monitoring, fixes, and small changes.',
];

const FACTS = [
  '- Business: LogicFolds, a business automation studio.',
  '- Founder: Muhammad Ajlal Haider, 4+ years building software and automations (https://www.linkedin.com/in/ajlalgoraya/).',
  '- Serves: home service companies (plumbers, electricians, cleaners, HVAC, landscaping) and real estate agencies.',
  '- Automates: enquiry follow-ups, invoices when a deal or job is done, payment reminders, review requests, job status updates, weekly reports.',
  '- Works with: Odoo, Zoho (Zoho CRM, Zoho Books), and custom-built tools and integrations when nothing off the shelf fits.',
  '- Contact: ajlal@logicfolds.com',
  '- Client projects are confidential and not shown publicly. Builds shown on the site are labeled prototypes or templates.',
];

const BOOKING = [
  'To book a Free Automation Audit for a user, either:',
  '- send the user to the website and the "Book a free automation audit" button, or',
  '- email ajlal@logicfolds.com with the person\'s name, work email, company (optional), and the task that takes the most retyping.',
  'A reply arrives within one business day to set a time for the 30-minute call.',
];

const line = (title, url, note) => `- [${title}](${url})${note ? `: ${note}` : ''}`;

export function renderLlmsTxt(posts, siteUrl, { full = false } = {}) {
  const url = (path) => `${siteUrl}${path}`;
  const services = LANDING_PAGES.filter((page) => page.service);
  const about = LANDING_PAGES.find((page) => page.slug === 'about');
  const listed = full ? posts : posts.slice(0, 30);

  const out = [
    '# LogicFolds',
    '',
    '> LogicFolds builds automations for home service companies and real estate agencies, from first enquiry to paid invoice, without the retyping. Fixed, published prices: a free audit, a First Automation for USD 1,200 delivered in 2 weeks, and Monthly Support for USD 250 per month.',
    '',
    '## Key facts',
    '',
    ...FACTS,
    '',
    '## Offers and prices',
    '',
    ...OFFERS,
    '',
    '## How to book',
    '',
    ...BOOKING,
    '',
    '## Main pages',
    '',
    line('Home', url('/'), 'what LogicFolds automates, prices, process, FAQ'),
    ...services.map((page) => line(page.h1.replace(/\.$/, ''), url(landingPath(page.slug)), page.description)),
    line('About the founder', url(landingPath(about.slug)), about.description),
    line('Capabilities PDF', url('/LogicFolds_Credentials.pdf'), 'two-page summary of services and builds'),
    '',
    `## Articles${full ? '' : ' (latest 30)'}`,
    '',
    line('All articles', url('/blog/'), 'plain-English automation guides for business owners'),
    ...listed.map((post) => line(post.title, url(articlePath(post.slug)), post.excerpt)),
  ];

  if (full) {
    for (const page of LANDING_PAGES) {
      out.push('', '---', '', `# ${page.h1.replace(/\.$/, '')}`, '', `Source: ${url(landingPath(page.slug))}`, '', page.intro, '');
      for (const item of page.glance) out.push(`- ${item}`);
      if (page.problems?.length) {
        out.push('', `## ${page.problemsHeading}`, '');
        for (const item of page.problems) {
          out.push(`- **${item.problem}:** ${item.result} (${item.steps.join(', then ')}). More: ${url(articlePath(item.slug))}`);
        }
      }
      for (const section of page.sections) {
        out.push('', `## ${section.heading}`, '');
        for (const paragraph of section.paragraphs ?? []) out.push(paragraph, '');
        for (const bullet of section.bullets ?? []) out.push(`- ${bullet}`);
      }
      if (page.faqs.length) {
        out.push('', '## Questions owners ask', '');
        for (const faq of page.faqs) out.push(`**${faq.q}**`, faq.a, '');
      }
    }
  } else {
    out.push('', '## Optional', '', line('Full text', url('/llms-full.txt'), 'all service pages in full plus every article summary'));
  }

  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

/**
 * Search landing pages: one page per search intent (industry or tool), plus
 * the founder page. scripts/build-blog-shell.mjs renders each into
 * dist/<slug>/index.html at build time with the blog shell, so they are static
 * (no function cost) and share the nav, footer and booking dialog.
 *
 * Rules for this copy: describe results, not technology; offer names and prices
 * exactly as on the homepage; no client names, results or locations. Every
 * claim here must stay true.
 */

const OFFER_SECTION = {
  heading: 'What it costs',
  paragraphs: [
    'Every project starts the same way, and the prices are fixed and published.',
  ],
  bullets: [
    'Free Automation Audit: a 30-minute call plus a one-page plan of the three automations that would save the most time. Free.',
    'First Automation: one automation built and running, delivered in 2 weeks. USD 1,200, fixed price.',
    'Monthly Support: monitoring, fixes, and small changes. USD 250 per month.',
  ],
};

const COMMON_FAQS = [
  {
    q: 'Do I have to change the software I already use?',
    a: 'No. We build around the tools you already use wherever we can, and build a custom tool or integration only when nothing off the shelf fits.',
  },
  {
    q: 'What happens if an automation stops working?',
    a: 'With Monthly Support we monitor it, fix it, and make small changes as your business changes. Without it, you still own everything we built.',
  },
];

export const LANDING_PAGES = [
  {
    slug: 'home-service-automation',
    service: true,
    niche: true,
    problemsHeading: 'What slows a home service business down',
    problems: [
      {
        problem: 'Enquiries wait while you are on a job',
        result: 'Every enquiry answered',
        steps: ['Enquiry arrives', 'Instant reply sent', 'Job booked'],
        slug: 'why-a-fast-reply-to-every-enquiry-matters',
        label: 'enquiry follow-ups',
      },
      {
        problem: 'Customers ring asking where you are',
        result: 'Customers kept updated',
        steps: ['Technician sets off', 'On-the-way message sent', 'Job-done message sent'],
        slug: 'notify-customers-when-job-status-changes',
        label: 'job status updates',
      },
      {
        problem: 'Quotes go out and nobody follows up',
        result: 'Every quote followed up',
        steps: ['Quote sent', 'Follow-up on schedule', 'Accepted quote becomes a job'],
        slug: 'the-quote-you-sent-and-forgot-about',
        label: 'quote follow-ups',
      },
      {
        problem: 'Invoices typed up at the end of the week',
        result: 'Invoiced the same day',
        steps: ['Job marked done', 'Invoice created', 'Sent with a payment link'],
        slug: 'send-the-invoice-the-day-you-win-the-job',
        label: 'invoicing finished jobs',
      },
      {
        problem: 'Late payments chased by hand',
        result: 'Payments chased politely',
        steps: ['Invoice overdue', 'Reminder sent', 'Stops when paid'],
        slug: 'stop-chasing-late-payments-by-hand',
        label: 'payment reminders',
      },
      {
        problem: 'Happy customers never asked for a review',
        result: 'Reviews asked for on time',
        steps: ['Job finished', 'Review request sent', 'One tap to leave a review'],
        slug: 'ask-for-a-review-the-day-the-job-finishes',
        label: 'review requests',
      },
    ],
    title: 'Automation for Home Service Businesses | LogicFolds',
    description:
      'Automate enquiry follow-ups, invoices, payment reminders and review requests for your home service business. Fixed prices, first automation in 2 weeks.',
    eyebrow: 'Home service businesses',
    h1: 'Automation for home service businesses.',
    intro:
      'Plumbers, electricians, cleaners, HVAC and landscaping teams lose hours every week copying the same customer details from the enquiry to the job, the job to the invoice, and the invoice to a reminder. We automate those steps so they happen on their own.',
    glance: [
      'Every enquiry gets a reply, even when the team is out on jobs.',
      'Invoices are created when a job is done, from details already entered.',
      'Overdue invoices and review requests go out without anyone remembering.',
    ],
    sections: [
      {
        heading: 'Where the time goes',
        paragraphs: [
          'In most home service businesses the same details are typed three or four times: once when the enquiry comes in, again when the job is booked, again when the invoice is made, and again when someone chases payment.',
          'Each copy is a chance for a typo, a missed follow-up, or an invoice that goes out a week late. None of it needs a person.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'On a free 30-minute call we look at where your team retypes information. You leave with a one-page plan of the three automations that would save the most time.',
          'If you want to go ahead, we build the first one and have it running within 2 weeks. A person stays in charge of anything that needs judgement, such as approving a quote or a refund.',
        ],
      },
      OFFER_SECTION,
    ],
    faqs: [
      {
        q: 'Which automation should a home service business start with?',
        a: 'Usually enquiry follow-ups or invoicing finished jobs, because they touch revenue directly. The free audit tells you which one saves your team the most time.',
      },
      ...COMMON_FAQS,
    ],
  },
  {
    slug: 'real-estate-automation',
    service: true,
    niche: true,
    problemsHeading: 'What slows an agency down',
    problems: [
      {
        problem: 'Portal leads wait for an agent',
        result: 'Leads answered in minutes',
        steps: ['Lead from a portal or website', 'Instant reply sent', 'Viewing offered'],
        slug: 'why-a-fast-reply-to-every-enquiry-matters',
        label: 'lead follow-ups',
      },
      {
        problem: 'Leads land with the wrong agent',
        result: 'Leads routed automatically',
        steps: ['Enquiry arrives', 'Matched to agent or branch', 'Agent notified with details'],
        slug: 'route-new-enquiries-to-the-right-person',
        label: 'lead routing',
      },
      {
        problem: 'Buyers and tenants miss viewings',
        result: 'Fewer missed viewings',
        steps: ['Viewing booked', 'Reminder before it', 'Follow-up after it'],
        slug: 'cut-down-no-shows-with-automatic-appointment-reminders',
        label: 'viewing reminders',
      },
      {
        problem: 'Rent reminders sent one by one',
        result: 'Rent reminders on schedule',
        steps: ['Rent due soon', 'Reminder sent', 'Stops when paid'],
        slug: 'automatic-rent-reminders-for-landlords',
        label: 'rent reminders',
      },
      {
        problem: 'Leads typed into the CRM and the accounts',
        result: 'Type it once',
        steps: ['Lead entered once', 'Copied to CRM and accounts', 'Deal and invoice match'],
        slug: 'stop-typing-the-same-details-into-two-systems',
        label: 'ending double entry',
      },
      {
        problem: 'Weekly report built by copy and paste',
        result: 'The report writes itself',
        steps: ["Week's numbers collected", 'Report built', 'Emailed to the team'],
        slug: 'weekly-report-without-the-copy-and-paste',
        label: 'automatic weekly reports',
      },
    ],
    title: 'Automation for Real Estate Agencies | LogicFolds',
    description:
      'Automate lead follow-ups, viewing reminders, commission invoices and weekly reports for your real estate agency. Fixed prices, first automation in 2 weeks.',
    eyebrow: 'Real estate agencies',
    h1: 'Automation for real estate agencies.',
    intro:
      'Agents should spend their day with buyers, sellers and landlords, not copying leads between the website, the CRM and the accounts. We automate the admin between first enquiry and paid invoice.',
    glance: [
      'New leads get a reply in minutes, not when an agent is back at a desk.',
      'Viewing reminders and follow-ups send themselves.',
      'Invoices go out when a deal closes, from details already in your CRM.',
    ],
    sections: [
      {
        heading: 'Where the time goes',
        paragraphs: [
          'Leads arrive from property portals, the website, email and phone. Someone types each one into the CRM, books the viewing, follows up afterwards, and later builds the invoice by hand when a deal completes.',
          'When the office is busy, the slowest step is the follow-up, and a lead that waits is often a lead that goes to another agency.',
        ],
      },
      {
        heading: 'How it works',
        paragraphs: [
          'On a free 30-minute call we map where your agents retype information. You leave with a one-page plan of the three automations that would save the most time.',
          'If you want to go ahead, we build the first one and have it running within 2 weeks. Agents stay in charge of every conversation that needs a person.',
        ],
      },
      OFFER_SECTION,
    ],
    faqs: [
      {
        q: 'Which automation should a real estate agency start with?',
        a: 'Usually lead follow-up, because response time decides who wins the listing or the tenant. The free audit confirms which one saves your agents the most time.',
      },
      ...COMMON_FAQS,
    ],
  },
  {
    slug: 'zoho-automation',
    service: true,
    title: 'Zoho CRM and Zoho Books Automation | LogicFolds',
    description:
      'Connect Zoho CRM and Zoho Books so won deals become invoices, contacts stay in sync and payments get chased automatically. Fixed prices, live in 2 weeks.',
    eyebrow: 'Zoho automation',
    h1: 'Zoho CRM and Zoho Books, working as one.',
    intro:
      'If your team keeps a deal in Zoho CRM and then retypes it into Zoho Books to invoice it, we connect the two so the details move on their own and the invoice goes out on time.',
    glance: [
      'A won deal in Zoho CRM becomes an invoice in Zoho Books.',
      'Customer details are entered once and stay in sync.',
      'Payment reminders and a weekly report run without copy and paste.',
    ],
    sections: [
      {
        heading: 'The gap between sales and accounting',
        paragraphs: [
          'Zoho CRM and Zoho Books are both good tools, but in many small businesses they are used as two separate systems. Sales updates one, the bookkeeper retypes into the other, and the two drift apart.',
          'The result is invoices that go out late, contacts with two different addresses, and reports nobody fully trusts.',
        ],
      },
      {
        heading: 'What we automate in Zoho',
        bullets: [
          'Invoices from won deals: when a deal is marked won in Zoho CRM, the invoice is created in Zoho Books with the right customer, items and amounts.',
          'Contact sync: a customer is entered once and stays the same in both systems.',
          'Payment reminders: overdue invoices in Zoho Books are chased on schedule.',
          'Enquiry follow-ups: new leads in Zoho CRM get a prompt, consistent reply.',
          'A weekly report: deals won, invoices sent and payments overdue, in one email.',
        ],
      },
      {
        heading: 'When Zoho alone is not enough',
        paragraphs: [
          'Some steps are not covered by Zoho’s built-in workflows, such as pulling enquiries in from another tool or handling an approval step. In those cases we build a small custom integration around your Zoho setup rather than asking you to switch software.',
        ],
      },
      OFFER_SECTION,
    ],
    faqs: [
      {
        q: 'Do I need a particular Zoho plan?',
        a: 'Not necessarily. We check what your current Zoho plans allow on the free audit call and design around them before you spend anything.',
      },
      ...COMMON_FAQS,
    ],
  },
  {
    slug: 'odoo-automation',
    service: true,
    title: 'Odoo Automation for Small Businesses | LogicFolds',
    description:
      'Automate Odoo CRM, sales and invoicing so won deals become invoices, follow-ups send themselves and reports build automatically. Fixed prices, live in 2 weeks.',
    eyebrow: 'Odoo automation',
    h1: 'Odoo automation for small businesses.',
    intro:
      'Odoo can run your sales and accounting in one place, but many teams still move details between its apps, or between Odoo and other tools, by hand. We automate those steps so Odoo does the retyping for you.',
    glance: [
      'Won opportunities become quotes and invoices without retyping.',
      'Follow-ups and payment reminders send themselves.',
      'Details from other tools flow into Odoo automatically.',
    ],
    sections: [
      {
        heading: 'Where Odoo teams still retype',
        paragraphs: [
          'The usual gaps are between the CRM and invoicing, between Odoo and the tools enquiries arrive through, and in the reports someone rebuilds by hand each week.',
          'Each gap means a person copying the same details, and a delay before the customer hears back or gets billed.',
        ],
      },
      {
        heading: 'What we automate in Odoo',
        bullets: [
          'Invoices from won opportunities: a won deal in Odoo CRM moves through to an invoice with the right customer and amounts.',
          'Enquiry capture: enquiries from your website or email land in Odoo CRM with a prompt reply.',
          'Payment reminders: overdue invoices are chased on schedule.',
          'Connections to other tools: when part of your work lives outside Odoo, we connect it so nobody copies details across.',
          'A weekly report: pipeline, invoices and overdue payments in one email.',
        ],
      },
      {
        heading: 'Built around your setup',
        paragraphs: [
          'We work with the Odoo apps you already use and add a custom integration only where Odoo cannot do the step on its own. You keep your system; it just stops needing a person in the middle.',
        ],
      },
      OFFER_SECTION,
    ],
    faqs: [
      {
        q: 'Do you work with Odoo Community and Odoo Enterprise?',
        a: 'We look at your edition and hosting on the free audit call, because they change what is possible, and plan the automation around what you have.',
      },
      ...COMMON_FAQS,
    ],
  },
  {
    slug: 'about',
    service: false,
    title: 'About LogicFolds and Muhammad Ajlal Haider | LogicFolds',
    description:
      'LogicFolds is run by Muhammad Ajlal Haider, who has spent 4+ years building software and automations that connect the systems businesses run on.',
    eyebrow: 'About LogicFolds',
    h1: 'The person who builds your automations.',
    intro:
      'LogicFolds is run by Muhammad Ajlal Haider. When you book a free automation audit, you talk to the person who will design and build the work.',
    glance: [
      'Founder: Muhammad Ajlal Haider.',
      '4+ years building software and automations.',
      'Fixed prices, published on the site.',
    ],
    sections: [
      {
        heading: 'Why LogicFolds exists',
        paragraphs: [
          'Most small businesses do not need a large software project. They need the same details to stop being typed three times, the follow-up to go out on time, and the invoice to be sent the day the work is done.',
          'LogicFolds builds those automations for home service companies and real estate agencies, around the tools they already use.',
        ],
      },
      {
        heading: 'Who you will work with',
        paragraphs: [
          'I have spent 4+ years building software and automations that connect the systems businesses run on, and removing the manual work in between.',
          'On your free audit call you will talk to me about where your team retypes information, and I will tell you which three automations would save the most time.',
        ],
      },
      {
        heading: 'How we work',
        bullets: [
          'Results first: we describe what an automation does for your business, not the technology behind it.',
          'A person stays in charge of decisions that need judgement.',
          'Honest work: the builds on our site are labeled as prototypes or templates, and client projects stay confidential.',
        ],
      },
      OFFER_SECTION,
    ],
    faqs: [],
  },
];

export const landingPath = (slug) => `/${slug}/`;

/** Pick the landing page a blog post should point readers to, from its text. */
export function relatedLandingPage(post) {
  const text = [post.title, post.excerpt, post.standfirst, ...(post.sections ?? []).map((s) => s.heading)]
    .join(' ')
    .toLowerCase();
  const rules = [
    [/\bzoho\b/, 'zoho-automation'],
    [/\bodoo\b/, 'odoo-automation'],
    [/real estate|agenc(y|ies)|propert(y|ies)|landlord|tenant|viewing|listing/, 'real-estate-automation'],
  ];
  const match = rules.find(([pattern]) => pattern.test(text));
  const slug = match ? match[1] : 'home-service-automation';
  return LANDING_PAGES.find((page) => page.slug === slug);
}

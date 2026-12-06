/**
 * Product analytics, loaded only when configured.
 *
 * Reads VITE_POSTHOG_PROJECT_TOKEN at build time. With no token set — local dev,
 * or before it is configured in Netlify — this is a no-op and no third-party
 * script loads, so the token never lives in the repo. PostHog's library is
 * served from PostHog's own CDN rather than bundled, so it costs nothing against
 * the site's Netlify bandwidth budget and never adds weight to main.js.
 *
 * Owner opt-out: open any page with ?internal=1 once and this browser stops
 * sending analytics for good (stored in localStorage). ?internal=0 undoes it.
 *
 * Custom events (no form contents or personal details are ever sent):
 *   booking_opened     a "Book a free automation audit" button was clicked
 *   booking_submitted  the booking form was accepted by the server
 *   capabilities_pdf_opened  a link to the capabilities PDF was clicked
 *   blog_signup_submitted    the blog email signup was accepted
 */

const TOKEN = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
const HOST = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';
const OPT_OUT_KEY = 'lf_internal';

// Events fired before the PostHog script finishes loading wait here.
const pending = [];
let enabled = false;

function isInternalBrowser() {
  try {
    const flag = new URLSearchParams(window.location.search).get('internal');
    if (flag === '1') window.localStorage.setItem(OPT_OUT_KEY, '1');
    if (flag === '0') window.localStorage.removeItem(OPT_OUT_KEY);
    return window.localStorage.getItem(OPT_OUT_KEY) === '1';
  } catch {
    return false;
  }
}

/** Record a named event. Safe to call whether or not analytics is running. */
export function track(event, properties = {}) {
  if (!enabled) return;
  const props = { page_path: window.location.pathname, ...properties };
  if (window.posthog?.__loaded) {
    window.posthog.capture(event, props);
  } else {
    pending.push([event, props]);
  }
}

export function initAnalytics() {
  if (!TOKEN) return;

  // Honour Do Not Track before anything third-party loads.
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return;

  // The site owner's own browsers are excluded entirely.
  if (isInternalBrowser()) return;

  enabled = true;

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href$="LogicFolds_Credentials.pdf"]');
    if (link) track('capabilities_pdf_opened', { placement: link.closest('nav') ? 'nav' : 'page' });
  });

  const assetHost = HOST.replace('.i.posthog.com', '-assets.i.posthog.com');
  const script = document.createElement('script');
  script.src = `${assetHost}/static/array.js`;
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.addEventListener('load', () => {
    window.posthog?.init(TOKEN, {
      api_host: HOST,
      // Privacy-conscious: no person profiles for anonymous visitors, and
      // respect the browser Do Not Track signal at the library level too.
      person_profiles: 'identified_only',
      respect_dnt: true,
      capture_pageview: true,
      loaded: (posthog) => {
        while (pending.length) posthog.capture(...pending.shift());
      },
    });
  });
  document.head.appendChild(script);
}

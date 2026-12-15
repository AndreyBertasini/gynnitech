/**
 * GA4 event helper.
 *
 * - GA already started (the GoogleAnalytics component sets
 *   window.__ginnytechGaLoaded): sends the event right away.
 * - GA not started yet but analytics consent is saved: the event is queued in
 *   window.__ginnytechEventQueue (max 20) and GoogleAnalytics.astro flushes it
 *   after gtag('config'). GA starts lazily (idle, up to ~3 s), so an early
 *   click must wait instead of being lost.
 * - No consent: safe no-op, no data is collected.
 *
 * `opts.beacon` adds transport_type 'beacon' so the hit survives the page
 * unload of an outbound link.
 */
const ANALYTICS_CONSENT_VALUES = ['analytics-granted', 'granted'];
const MAX_QUEUED_EVENTS = 20;

function hasAnalyticsConsent(): boolean {
  try {
    const saved = localStorage.getItem('cookie-consent');
    return saved !== null && ANALYTICS_CONSENT_VALUES.includes(saved);
  } catch {
    return false;
  }
}

export function trackEvent(
  name: string,
  params: Record<string, string | number | boolean> = {},
  opts: { beacon?: boolean } = {},
): void {
  try {
    if (window.__ginnytechGaLoaded) {
      const gtag = window.gtag;
      if (typeof gtag === 'function') {
        gtag('event', name, opts.beacon ? { ...params, transport_type: 'beacon' } : params);
      }
      return;
    }

    if (!hasAnalyticsConsent()) return;

    const queue = (window.__ginnytechEventQueue ??= []);
    if (queue.length < MAX_QUEUED_EVENTS) queue.push([name, params]);
  } catch {
    // never break the UI for analytics
  }
}

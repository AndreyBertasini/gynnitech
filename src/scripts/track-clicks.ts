/**
 * Un solo listener di click, delegato su `document`, per gli eventi GA4 dei link.
 *
 * - Cerca il link `a[href]` più vicino al punto cliccato e la sezione `[data-track-location]`
 *   che lo contiene, poi chiede a `eventForClick` (src/lib/tracking.ts) quale evento mandare:
 *   quello dichiarato con `data-track-event`, `booking_clicked` per il calendario, `email_prepared`
 *   per i `mailto:`. I parametri li filtra `eventForClick`: qui non passa nulla di libero.
 * - Non cambia la navigazione: niente `preventDefault`, niente `stopPropagation`. Un errore
 *   dell'analytics non può rompere un link, per questo il corpo è dentro un try/catch.
 * - È in fase di cattura, così un handler che ferma la propagazione più in basso non fa perdere il click.
 * - `window.__ginnytechTrackClicks` evita la doppia registrazione: un click, un evento.
 */
import { eventForClick } from '../lib/tracking';
import { trackEvent } from '../utils/analytics';

function onClick(event: MouseEvent): void {
  try {
    const origin = event.target;
    if (!(origin instanceof Element)) return;

    const anchor = origin.closest('a[href]');
    if (!anchor) return;

    const resolved = (anchor as HTMLAnchorElement).href;
    const href = typeof resolved === 'string' ? resolved : (anchor.getAttribute('href') ?? '');
    const location = anchor.closest<HTMLElement>('[data-track-location]')?.dataset.trackLocation;

    const result = eventForClick({ href, location, data: { ...(anchor as HTMLElement).dataset } });
    if (result) trackEvent(result.name, result.params, { beacon: result.beacon });
  } catch {
    // mai rompere un link per colpa dell'analytics
  }
}

if (typeof window !== 'undefined' && !window.__ginnytechTrackClicks) {
  window.__ginnytechTrackClicks = true;
  document.addEventListener('click', onClick, true);
}

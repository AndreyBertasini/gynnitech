/**
 * Eventi GA4 di conversione, senza dati personali.
 *
 * Ogni evento ha un elenco chiuso di parametri e ogni parametro è enumerato o
 * è un percorso interno. Email, SQL, input dei tool e testo libero non passano
 * mai: `sanitizeParams` scarta ogni chiave non prevista e ogni valore fuori
 * regola. L'invio passa da `trackEvent` (src/utils/analytics.ts), che rispetta
 * il consenso e accoda gli eventi finché GA non è partito.
 */
import { BOOKING_URL } from '../consts';
import { trackEvent } from '../utils/analytics';

export const TRACK_EVENTS = [
  'home_path_click',
  'course_to_service_click',
  'next_step_click',
  'booking_clicked',
  'email_prepared',
  'health_check_started',
  'health_check_completed',
  'cost_calculator_completed',
  'report_downloaded',
] as const;

export type TrackEventName = (typeof TRACK_EVENTS)[number];

export const TRACK_LOCATIONS = [
  'home-hero',
  'lezione',
  'articolo',
  'landing',
  'servizio',
  'strumento',
  'form',
  'footer',
  'altro',
] as const;

export const ALLOWED_PARAMS: Record<TrackEventName, readonly string[]> = {
  home_path_click: ['path', 'target'],
  course_to_service_click: ['lesson', 'module', 'kind', 'target'],
  next_step_click: ['location', 'target'],
  booking_clicked: ['location'],
  email_prepared: ['location'],
  health_check_started: ['source'],
  health_check_completed: ['source'],
  cost_calculator_completed: [],
  report_downloaded: ['file'],
};

/** Valori ammessi per i parametri enumerati. */
const ENUM_VALUES: Record<string, readonly string[]> = {
  path: ['studio', 'azienda'],
  kind: ['strumento', 'servizio'],
  source: ['input', 'esempio'],
  file: ['health-check-sql', 'health-check-md'],
  location: TRACK_LOCATIONS,
};

const TARGET_PATTERN = /^\/[a-z0-9\-\/#]*$/;
const TARGET_MAX_LENGTH = 80;
const SLUG_PATTERN = /^[a-z0-9\-\/]{1,80}$/;

function isValidValue(key: string, value: string): boolean {
  if (key === 'target') return value.length <= TARGET_MAX_LENGTH && TARGET_PATTERN.test(value);
  if (key === 'lesson' || key === 'module') return SLUG_PATTERN.test(value);
  return ENUM_VALUES[key]?.includes(value) ?? false;
}

export function sanitizeParams(
  name: TrackEventName,
  raw: Record<string, string | undefined>,
): Record<string, string> {
  const clean: Record<string, string> = {};
  for (const key of ALLOWED_PARAMS[name]) {
    const value = raw[key];
    if (key === 'location') {
      clean.location = typeof value === 'string' && isValidValue(key, value) ? value : 'altro';
    } else if (typeof value === 'string' && isValidValue(key, value)) {
      clean[key] = value;
    }
  }
  return clean;
}

export type ClickInput = {
  href: string;
  location?: string;
  data: Record<string, string | undefined>;
};

/** Chiavi `dataset` (data-track-*) lette per i parametri, con il nome del parametro. */
const DATASET_PARAMS: Record<string, string> = {
  trackPath: 'path',
  trackTarget: 'target',
  trackLesson: 'lesson',
  trackModule: 'module',
  trackKind: 'kind',
  trackFile: 'file',
  trackSource: 'source',
};

function isTrackEventName(value: string): value is TrackEventName {
  return (TRACK_EVENTS as readonly string[]).includes(value);
}

export function eventForClick(
  input: ClickInput,
): { name: TrackEventName; params: Record<string, string>; beacon: boolean } | null {
  const { href, location, data } = input;

  if (data.trackEvent !== undefined) {
    if (!isTrackEventName(data.trackEvent)) return null;
    const raw: Record<string, string | undefined> = { location };
    for (const [datasetKey, param] of Object.entries(DATASET_PARAMS)) {
      raw[param] = data[datasetKey];
    }
    return { name: data.trackEvent, params: sanitizeParams(data.trackEvent, raw), beacon: false };
  }

  if (href.startsWith(BOOKING_URL)) {
    return { name: 'booking_clicked', params: sanitizeParams('booking_clicked', { location }), beacon: true };
  }

  if (href.startsWith('mailto:')) {
    return { name: 'email_prepared', params: sanitizeParams('email_prepared', { location }), beacon: false };
  }

  return null;
}

export function track(
  name: TrackEventName,
  params: Record<string, string | undefined> = {},
  opts: { beacon?: boolean } = {},
): void {
  trackEvent(name, sanitizeParams(name, params), opts);
}

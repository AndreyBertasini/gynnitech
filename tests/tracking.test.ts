import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOOKING_URL } from '../src/consts';
import {
  ALLOWED_PARAMS,
  TRACK_EVENTS,
  TRACK_LOCATIONS,
  eventForClick,
  sanitizeParams,
  track,
} from '../src/lib/tracking';
import { trackEvent } from '../src/utils/analytics';

describe('sanitizeParams', () => {
  it('tiene solo i parametri enumerati e scarta il resto (email compresa)', () => {
    expect(
      sanitizeParams('home_path_click', { path: 'azienda', target: '/consulenza/clickhouse/', email: 'a@b.it' }),
    ).toEqual({ path: 'azienda', target: '/consulenza/clickhouse/' });
  });

  it('scarta un valore fuori dall\'enumerazione (SQL in source)', () => {
    expect(sanitizeParams('health_check_started', { source: 'SELECT 1' })).toEqual({});
    expect(sanitizeParams('health_check_started', { source: 'input' })).toEqual({ source: 'input' });
    expect(sanitizeParams('health_check_completed', { source: 'esempio' })).toEqual({ source: 'esempio' });
  });

  it('scarta un path fuori dall\'enumerazione e un file sconosciuto', () => {
    expect(sanitizeParams('home_path_click', { path: 'altro' })).toEqual({});
    expect(sanitizeParams('report_downloaded', { file: 'health-check-sql' })).toEqual({ file: 'health-check-sql' });
    expect(sanitizeParams('report_downloaded', { file: 'health-check-md' })).toEqual({ file: 'health-check-md' });
    expect(sanitizeParams('report_downloaded', { file: '../etc/passwd' })).toEqual({});
  });

  it('target vale solo come percorso interno senza query né host', () => {
    expect(sanitizeParams('home_path_click', { target: 'https://x.example/a' })).toEqual({});
    expect(sanitizeParams('home_path_click', { target: '/a?b=1' })).toEqual({});
    expect(sanitizeParams('home_path_click', { target: '/A' })).toEqual({});
    expect(sanitizeParams('home_path_click', { target: '/corso/sql/#fase-1' })).toEqual({ target: '/corso/sql/#fase-1' });
    expect(sanitizeParams('home_path_click', { target: `/${'a'.repeat(79)}` })).toEqual({
      target: `/${'a'.repeat(79)}`,
    });
    expect(sanitizeParams('home_path_click', { target: `/${'a'.repeat(80)}` })).toEqual({});
  });

  it('lesson e module valgono solo come slug', () => {
    expect(
      sanitizeParams('course_to_service_click', {
        lesson: 'real-time-analytics/dashboards',
        module: 'real-time-analytics',
        kind: 'servizio',
      }),
    ).toEqual({ lesson: 'real-time-analytics/dashboards', module: 'real-time-analytics', kind: 'servizio' });
    expect(sanitizeParams('course_to_service_click', { lesson: 'Con Spazi', module: 'a@b.it' })).toEqual({});
    expect(sanitizeParams('course_to_service_click', { lesson: '', module: 'a'.repeat(81) })).toEqual({});
    expect(sanitizeParams('course_to_service_click', { kind: 'altro' })).toEqual({});
  });

  it('location fuori elenco o assente diventa "altro"', () => {
    expect(sanitizeParams('booking_clicked', { location: 'boh' })).toEqual({ location: 'altro' });
    expect(sanitizeParams('booking_clicked', {})).toEqual({ location: 'altro' });
    expect(sanitizeParams('email_prepared', { location: 'footer' })).toEqual({ location: 'footer' });
    for (const location of TRACK_LOCATIONS) {
      expect(sanitizeParams('booking_clicked', { location })).toEqual({ location });
    }
  });

  it('cost_calculator_completed non porta nessun parametro', () => {
    expect(
      sanitizeParams('cost_calculator_completed', { location: 'footer', source: 'input', target: '/a/', email: 'a@b.it' }),
    ).toEqual({});
  });

  it('non porta location sugli eventi che non la prevedono', () => {
    expect(sanitizeParams('home_path_click', { location: 'footer', path: 'studio' })).toEqual({ path: 'studio' });
  });
});

describe('ALLOWED_PARAMS', () => {
  it('coincide esattamente con la tabella dei parametri', () => {
    expect(ALLOWED_PARAMS).toEqual({
      home_path_click: ['path', 'target'],
      course_to_service_click: ['lesson', 'module', 'kind', 'target'],
      next_step_click: ['location', 'target'],
      booking_clicked: ['location'],
      email_prepared: ['location'],
      health_check_started: ['source'],
      health_check_completed: ['source'],
      cost_calculator_completed: [],
      report_downloaded: ['file'],
    });
    expect(Object.keys(ALLOWED_PARAMS).sort()).toEqual([...TRACK_EVENTS].sort());
  });
});

describe('eventForClick', () => {
  it('un link di prenotazione diventa booking_clicked con beacon', () => {
    expect(eventForClick({ href: BOOKING_URL, location: 'landing', data: {} })).toEqual({
      name: 'booking_clicked',
      params: { location: 'landing' },
      beacon: true,
    });
    expect(eventForClick({ href: `${BOOKING_URL}?x=1`, data: {} })).toEqual({
      name: 'booking_clicked',
      params: { location: 'altro' },
      beacon: true,
    });
  });

  it('un link mailto diventa email_prepared senza beacon', () => {
    expect(eventForClick({ href: 'mailto:info@ginnytech.it?subject=x', data: {} })).toEqual({
      name: 'email_prepared',
      params: { location: 'altro' },
      beacon: false,
    });
  });

  it('legge gli attributi data-track-* del passaggio lezione → servizio', () => {
    expect(
      eventForClick({
        href: '/clickhouse/costi/',
        data: {
          trackEvent: 'course_to_service_click',
          trackLesson: 'real-time-analytics/dashboards',
          trackModule: 'real-time-analytics',
          trackKind: 'strumento',
          trackTarget: '/clickhouse/costi/',
        },
      }),
    ).toEqual({
      name: 'course_to_service_click',
      params: {
        lesson: 'real-time-analytics/dashboards',
        module: 'real-time-analytics',
        kind: 'strumento',
        target: '/clickhouse/costi/',
      },
      beacon: false,
    });
  });

  it('legge path, file e source dagli attributi data-track-*', () => {
    expect(
      eventForClick({
        href: '/',
        data: { trackEvent: 'home_path_click', trackPath: 'studio', trackTarget: '/corso/' },
      }),
    ).toEqual({ name: 'home_path_click', params: { path: 'studio', target: '/corso/' }, beacon: false });
    expect(
      eventForClick({ href: '/x', data: { trackEvent: 'report_downloaded', trackFile: 'health-check-sql' } }),
    ).toEqual({ name: 'report_downloaded', params: { file: 'health-check-sql' }, beacon: false });
    expect(
      eventForClick({ href: '/x', data: { trackEvent: 'health_check_started', trackSource: 'esempio' } }),
    ).toEqual({ name: 'health_check_started', params: { source: 'esempio' }, beacon: false });
  });

  it('usa input.location per gli eventi esplicitamente marcati', () => {
    expect(
      eventForClick({ href: '/x', location: 'servizio', data: { trackEvent: 'booking_clicked' } }),
    ).toEqual({ name: 'booking_clicked', params: { location: 'servizio' }, beacon: false });
  });

  it('un data-track-event fuori elenco non emette nulla, nemmeno se il link è di prenotazione', () => {
    expect(eventForClick({ href: '/x', data: { trackEvent: 'quiz_submit' } })).toBeNull();
    expect(eventForClick({ href: BOOKING_URL, data: { trackEvent: 'sql_run' } })).toBeNull();
    expect(eventForClick({ href: '/x', data: { trackEvent: '' } })).toBeNull();
  });

  it('un link normale non emette nulla', () => {
    expect(eventForClick({ href: '/corso/sql/', data: {} })).toBeNull();
    expect(eventForClick({ href: 'https://example.com/', data: {} })).toBeNull();
  });

  it('non porta testo libero dal dataset nei parametri', () => {
    const result = eventForClick({
      href: '/x',
      data: {
        trackEvent: 'course_to_service_click',
        trackLesson: 'SELECT * FROM users',
        trackModule: 'a@b.it',
        trackKind: 'servizio',
        trackTarget: 'https://x.example/a?email=a@b.it',
        email: 'a@b.it',
        trackNote: 'testo libero',
      },
    });
    expect(result).toEqual({ name: 'course_to_service_click', params: { kind: 'servizio' }, beacon: false });
  });
});

describe('trackEvent (coda prima di GA)', () => {
  let win: {
    __ginnytechGaLoaded?: boolean;
    __ginnytechEventQueue?: Array<[string, Record<string, string | number | boolean>]>;
    __ginnytechConsentRevoked?: boolean;
    gtag?: ReturnType<typeof vi.fn>;
  };
  let consent: string | null;

  beforeEach(() => {
    consent = null;
    win = { gtag: vi.fn() };
    vi.stubGlobal('window', win);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === 'cookie-consent' ? consent : null),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('senza consenso non fa nulla: né chiamata né coda', () => {
    trackEvent('booking_clicked', { location: 'landing' });
    expect(win.gtag).not.toHaveBeenCalled();
    expect(win.__ginnytechEventQueue ?? []).toHaveLength(0);
  });

  it('con consenso negato non fa nulla', () => {
    consent = 'denied';
    trackEvent('booking_clicked', { location: 'landing' });
    expect(win.gtag).not.toHaveBeenCalled();
    expect(win.__ginnytechEventQueue ?? []).toHaveLength(0);
  });

  it.each(['analytics-granted', 'granted'])('con consenso "%s" e GA non avviato accoda l\'evento', (value) => {
    consent = value;
    trackEvent('booking_clicked', { location: 'landing' }, { beacon: true });
    expect(win.gtag).not.toHaveBeenCalled();
    expect(win.__ginnytechEventQueue).toEqual([
      ['booking_clicked', { location: 'landing', transport_type: 'beacon' }],
    ]);
  });

  it('un evento accodato senza beacon non riceve transport_type', () => {
    consent = 'analytics-granted';
    trackEvent('email_prepared', { location: 'footer' });
    expect(win.__ginnytechEventQueue).toEqual([['email_prepared', { location: 'footer' }]]);
  });

  it('con GA avviato chiama gtag con transport_type beacon se richiesto', () => {
    win.__ginnytechGaLoaded = true;
    trackEvent('booking_clicked', { location: 'landing' }, { beacon: true });
    expect(win.gtag).toHaveBeenCalledTimes(1);
    expect(win.gtag).toHaveBeenCalledWith('event', 'booking_clicked', {
      location: 'landing',
      transport_type: 'beacon',
    });
    expect(win.__ginnytechEventQueue ?? []).toHaveLength(0);
  });

  it('con GA avviato e senza beacon non aggiunge transport_type e mantiene il comportamento di prima', () => {
    win.__ginnytechGaLoaded = true;
    trackEvent('quiz_submit', { quiz_id: 'q1', correct: 3, total: 5, pct: 60 });
    trackEvent('sql_run');
    expect(win.gtag).toHaveBeenNthCalledWith(1, 'event', 'quiz_submit', { quiz_id: 'q1', correct: 3, total: 5, pct: 60 });
    expect(win.gtag).toHaveBeenNthCalledWith(2, 'event', 'sql_run', {});
  });

  it('con GA avviato non usa il localStorage: il consenso è già stato dato', () => {
    win.__ginnytechGaLoaded = true;
    consent = null;
    trackEvent('email_prepared', { location: 'footer' });
    expect(win.gtag).toHaveBeenCalledWith('event', 'email_prepared', { location: 'footer' });
  });

  it('con GA avviato e consenso poi revocato non invia più nulla', () => {
    win.__ginnytechGaLoaded = true;
    win.__ginnytechConsentRevoked = true;
    trackEvent('booking_clicked', { location: 'landing' }, { beacon: true });
    trackEvent('quiz_submit', { quiz_id: 'q1' });
    expect(win.gtag).not.toHaveBeenCalled();
  });

  it('con consenso revocato non accoda nemmeno se localStorage dice ancora "granted" (scrittura fallita)', () => {
    consent = 'analytics-granted';
    win.__ginnytechConsentRevoked = true;
    trackEvent('booking_clicked', { location: 'landing' });
    expect(win.__ginnytechEventQueue ?? []).toHaveLength(0);
  });

  it('il consenso dato di nuovo riabilita l\'invio', () => {
    win.__ginnytechGaLoaded = true;
    win.__ginnytechConsentRevoked = true;
    trackEvent('booking_clicked', { location: 'landing' });
    expect(win.gtag).not.toHaveBeenCalled();
    win.__ginnytechConsentRevoked = false;
    trackEvent('booking_clicked', { location: 'landing' });
    expect(win.gtag).toHaveBeenCalledTimes(1);
  });

  it('la coda tiene al massimo 20 elementi', () => {
    consent = 'granted';
    for (let i = 0; i < 25; i++) trackEvent('booking_clicked', { location: 'landing', n: i });
    expect(win.__ginnytechEventQueue).toHaveLength(20);
  });

  it('non rompe la pagina se localStorage lancia', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
    });
    expect(() => trackEvent('booking_clicked', { location: 'landing' })).not.toThrow();
    expect(win.__ginnytechEventQueue ?? []).toHaveLength(0);
  });
});

describe('track', () => {
  let win: {
    __ginnytechGaLoaded?: boolean;
    __ginnytechEventQueue?: Array<[string, Record<string, string | number | boolean>]>;
    gtag?: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    win = { gtag: vi.fn(), __ginnytechGaLoaded: true };
    vi.stubGlobal('window', win);
    vi.stubGlobal('localStorage', { getItem: () => 'granted' });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sanifica i parametri prima di inviarli', () => {
    track('health_check_started', { source: 'SELECT secret FROM t', email: 'a@b.it' });
    expect(win.gtag).toHaveBeenCalledWith('event', 'health_check_started', {});
    track('home_path_click', { path: 'azienda', target: '/consulenza/', email: 'a@b.it' });
    expect(win.gtag).toHaveBeenLastCalledWith('event', 'home_path_click', { path: 'azienda', target: '/consulenza/' });
  });

  it('inoltra il beacon', () => {
    track('booking_clicked', { location: 'landing' }, { beacon: true });
    expect(win.gtag).toHaveBeenCalledWith('event', 'booking_clicked', {
      location: 'landing',
      transport_type: 'beacon',
    });
  });

  it('un click rapido prima che GA parta finisce in coda con parametri già sanificati', () => {
    win.__ginnytechGaLoaded = false;
    track('booking_clicked', { location: 'boh' });
    expect(win.gtag).not.toHaveBeenCalled();
    expect(win.__ginnytechEventQueue).toEqual([['booking_clicked', { location: 'altro' }]]);
  });
});

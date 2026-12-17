import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOOKING_URL } from '../src/consts';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8');

/** Ogni chiamata a `track(`: non `trackEvent(`, non `data-track-event`, non un metodo `x.track(`. */
const TRACK_CALL = /(?<![\w.-])track\(/g;
/** Forma ammessa: nome letterale e, al più, un oggetto di parametri senza graffe annidate. */
const TRACK_CALL_SHAPE = /(?<![\w.-])track\(\s*'[a-z_]+'\s*(,\s*\{([^}]*)\})?\s*\)/g;

describe('aggancio degli eventi alle pagine', () => {
  it('Layout.astro carica il listener dei click', () => {
    expect(read('src/layouts/Layout.astro')).toContain("import '../scripts/track-clicks'");
  });

  it('track-clicks.ts si protegge dalla doppia registrazione e la dichiara in env.d.ts', () => {
    expect(read('src/scripts/track-clicks.ts')).toContain('__ginnytechTrackClicks');
    expect(read('src/env.d.ts')).toContain('__ginnytechTrackClicks');
  });

  it('track-clicks.ts non tocca la navigazione e non lancia mai', () => {
    // Senza i commenti, che possono nominare quello che il codice non fa.
    const source = read('src/scripts/track-clicks.ts')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(source).not.toMatch(/preventDefault|stopPropagation|stopImmediatePropagation|location\.(href|assign|replace)/);
    expect(source).toMatch(/try\s*\{[\s\S]*\}\s*catch/);
    expect(source.match(/addEventListener\(/g)).toHaveLength(1);
    expect(source).toContain("closest('a[href]')");
  });

  it('ChLayout.astro e Footer.astro portano data-track-location', () => {
    const layout = read('src/components/clickhouse/ChLayout.astro');
    expect(layout).toContain('data-track-location');
    expect(layout).toMatch(/<main id="main-content"[^>]*data-track-location=\{trackLocation\}/);
    for (const kind of ['landing', 'strumento', 'servizio', 'altro']) {
      expect(layout).toContain(`'${kind}'`);
    }
    expect(read('src/components/Footer.astro')).toMatch(/<footer[^>]*data-track-location="footer"/);
  });

  it('il form di contatto porta data-track-location="form"', () => {
    expect(read('src/components/clickhouse/ChContactForm.astro')).toMatch(
      /<form[^>]*data-track-location="form"/,
    );
  });

  it('GoogleAnalytics.astro: negando il consenso la coda degli eventi viene svuotata', () => {
    // Evento accodato dopo il consenso, poi consenso negato prima che GA parta (idle ≤ 3 s):
    // il caricamento già programmato non deve inviare gli eventi in coda.
    const source = read('src/components/GoogleAnalytics.astro');
    const denied = source.match(
      /addEventListener\('ginnytech:analytics-consent-denied',\s*\(\)\s*=>\s*\{([\s\S]*?)\n  \}\);/,
    )?.[1];
    expect(denied, 'listener di ginnytech:analytics-consent-denied non trovato').toBeDefined();
    expect(denied).toContain("gtag('consent', 'update', deniedConsent)");
    expect(denied).toMatch(/window\.__ginnytechEventQueue\s*=\s*\[\];/);
  });

  it('GoogleAnalytics.astro: il consenso negato si ricorda in pagina e blocca invio, flush e caricamento', () => {
    // Revoca a metà pagina: trackEvent smette di inviare e di accodare (anche se localStorage non si aggiorna),
    // la coda già programmata non si svuota verso GA e il caricamento di gtag.js non parte.
    const source = read('src/components/GoogleAnalytics.astro');
    const block = (event: string) =>
      source.match(new RegExp(`addEventListener\\('ginnytech:analytics-consent-${event}',\\s*\\(\\)\\s*=>\\s*\\{([\\s\\S]*?)\\n  \\}\\);`))?.[1];
    expect(block('denied'), 'listener denied non trovato').toMatch(/window\.__ginnytechConsentRevoked\s*=\s*true;/);
    expect(block('granted'), 'listener granted non trovato').toMatch(/window\.__ginnytechConsentRevoked\s*=\s*false;/);
    const load = source.match(/const loadGoogleAnalytics = \(\) => \{([\s\S]*?)\n  \};/)?.[1];
    expect(load, 'loadGoogleAnalytics non trovato').toBeDefined();
    // Prima di creare lo <script> e prima del flush della coda si ricontrolla la revoca.
    expect(load).toMatch(/if \([^)]*window\.__ginnytechConsentRevoked[^)]*\) return;/);
    const guard = load!.indexOf('__ginnytechConsentRevoked');
    expect(guard).toBeGreaterThanOrEqual(0);
    expect(guard).toBeLessThan(load!.indexOf("createElement('script')"));
  });

  it('head-tags.mjs (pagine Starlight): stessa gestione della revoca del consenso', () => {
    const source = read('src/lib/config/head-tags.mjs');
    expect(source).toMatch(/consent-denied'[\s\S]{0,120}window\.__ginnytechConsentRevoked\s*=\s*true;/);
    expect(source).toMatch(/consent-granted'[\s\S]{0,120}window\.__ginnytechConsentRevoked\s*=\s*false;/);
    expect(source).toMatch(/if \(window\.__ginnytechGaLoaded \|\| window\.__ginnytechConsentRevoked\) return;/);
  });

  it('ChContactForm.astro accorcia la nota per punti di codice, non per unità UTF-16', () => {
    const source = read('src/components/clickhouse/ChContactForm.astro');
    expect(source).toContain("import { shortenNoteToFit } from '../../lib/shorten-note';");
    expect(source).toMatch(/shortenNoteToFit\(/);
    expect(source).not.toMatch(/note\.slice\(/);
  });

  it('HealthCheck.astro marca il download dello script SQL', () => {
    const source = read('src/components/clickhouse/HealthCheck.astro');
    expect(source).toContain('data-track-event="report_downloaded"');
    expect(source).toContain('data-track-file="health-check-sql"');
  });

  it('HealthCheck.astro: source vale solo input o esempio', () => {
    const source = read('src/components/clickhouse/HealthCheck.astro');
    expect(source).toMatch(/source:\s*'input'\s*\|\s*'esempio'/);
    expect(source).toContain("source = 'esempio'");
    expect(source).toContain("source = 'input'");
    expect(source).toContain("file: 'health-check-md'");
  });

  it('HealthCheck.astro: health_check_completed solo se i dati sono riconosciuti e una volta per visita', () => {
    const source = read('src/components/clickhouse/HealthCheck.astro');
    expect(source).toContain('hasRecognisedData(');
    expect(source).not.toMatch(/last\.length\s*>\s*0/);
    // Un solo punto emette health_check_completed e sta dietro al flag «una volta» e al controllo dei dati.
    expect(source.match(/track\('health_check_completed'/g)).toHaveLength(1);
    expect(source).toMatch(/let completed = false;/);
    expect(source).toMatch(/if \(completed\) return;/);
    // Mai prima di health_check_started: il completamento passa da start().
    const completeBlock = source.match(/const complete = \(\) => \{([\s\S]*?)\n  \};/)?.[1] ?? '';
    expect(completeBlock.indexOf('start()')).toBeGreaterThanOrEqual(0);
    expect(completeBlock.indexOf('start()')).toBeLessThan(completeBlock.indexOf("track('health_check_completed'"));
  });
});

describe.each([
  'src/components/clickhouse/HealthCheck.astro',
  'src/components/clickhouse/CostCalculator.astro',
  'src/components/clickhouse/ChContactForm.astro',
])('parametri degli eventi in %s: mai input dell\'utente', (file) => {
  const source = read(file);
  const calls = source.match(TRACK_CALL) ?? [];
  const shaped = [...source.matchAll(TRACK_CALL_SHAPE)];

  it('ha almeno una chiamata e tutte hanno la forma ammessa', () => {
    expect(calls.length).toBeGreaterThan(0);
    expect(shaped).toHaveLength(calls.length);
  });

  it('i parametri sono solo letterali tra apici o la variabile source', () => {
    for (const match of shaped) {
      const body = match[2];
      if (body === undefined) continue;
      const entries = body.split(',').map((entry) => entry.trim()).filter(Boolean);
      for (const entry of entries) {
        expect(entry, `parametro "${entry}" in ${match[0]}`).toMatch(
          /^(source|[a-z]+:\s*(source|'[^'\n]*'))$/,
        );
      }
      // Tolti i letterali, non resta nessun riferimento a campi o testo digitato.
      const withoutLiterals = body.replace(/'[^'\n]*'/g, '');
      expect(withoutLiterals).not.toMatch(/\.value|\bnote\b|\binput\b|\bvalue\b|textContent|innerHTML/);
    }
  });

  it('nessuna chiamata a track( legge .value di un campo', () => {
    for (const match of shaped) {
      expect(match[0]).not.toMatch(/\.value/);
    }
  });
});

describe('src/scripts/track-clicks.ts (comportamento con DOM finto)', () => {
  type Handler = (event: unknown) => void;
  let handlers: Handler[];
  let trackEvent: ReturnType<typeof vi.fn>;
  let win: Record<string, unknown>;

  class FakeElement {
    dataset: Record<string, string> = {};
    parent: FakeElement | null = null;
    constructor(
      public tag: string,
      public attrs: Record<string, string> = {},
    ) {
      for (const [key, value] of Object.entries(attrs)) {
        if (key.startsWith('data-')) {
          const name = key
            .slice(5)
            .replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase());
          this.dataset[name] = value;
        }
      }
    }
    getAttribute(name: string) {
      return this.attrs[name] ?? null;
    }
    get href() {
      return this.attrs.href ?? '';
    }
    closest(selector: string): FakeElement | null {
      let node: FakeElement | null = this;
      while (node) {
        if (selector === 'a[href]' && node.tag === 'a' && 'href' in node.attrs) return node;
        if (selector === '[data-track-location]' && 'data-track-location' in node.attrs) return node;
        node = node.parent;
      }
      return null;
    }
  }

  const el = (tag: string, attrs: Record<string, string>, parent?: FakeElement) => {
    const node = new FakeElement(tag, attrs);
    node.parent = parent ?? null;
    return node;
  };

  const clickEvent = (target: unknown) => ({
    target,
    preventDefault: vi.fn(),
    stopPropagation: vi.fn(),
  });

  const load = async () => {
    vi.resetModules();
    await import('../src/scripts/track-clicks');
  };

  beforeEach(() => {
    handlers = [];
    trackEvent = vi.fn();
    win = {};
    vi.stubGlobal('window', win);
    vi.stubGlobal('Element', FakeElement);
    vi.stubGlobal('document', {
      addEventListener: (type: string, handler: Handler) => {
        if (type === 'click') handlers.push(handler);
      },
    });
    vi.doMock('../src/utils/analytics', () => ({ trackEvent }));
  });

  afterEach(() => {
    vi.doUnmock('../src/utils/analytics');
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('registra un solo listener anche se il modulo viene caricato due volte', async () => {
    await load();
    await load();
    expect(handlers).toHaveLength(1);
    expect(win.__ginnytechTrackClicks).toBe(true);
  });

  it('un click su un link di prenotazione manda booking_clicked con la sezione e il beacon', async () => {
    await load();
    const section = el('section', { 'data-track-location': 'landing' });
    const link = el('a', { href: `${BOOKING_URL}?x=1` }, section);
    const inner = el('span', {}, link);
    const event = clickEvent(inner);
    handlers[0](event);
    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith('booking_clicked', { location: 'landing' }, { beacon: true });
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(event.stopPropagation).not.toHaveBeenCalled();
  });

  it('legge i data-track-* del link e li passa a eventForClick', async () => {
    await load();
    const aside = el('aside', { 'data-track-location': 'lezione' });
    const link = el(
      'a',
      {
        href: '/consulenza/clickhouse/',
        'data-track-event': 'course_to_service_click',
        'data-track-lesson': 'clickhouse-fondamenti/mergetree',
        'data-track-module': 'clickhouse-fondamenti',
        'data-track-kind': 'servizio',
        'data-track-target': '/consulenza/clickhouse/',
      },
      aside,
    );
    handlers[0](clickEvent(link));
    expect(trackEvent).toHaveBeenCalledWith(
      'course_to_service_click',
      {
        lesson: 'clickhouse-fondamenti/mergetree',
        module: 'clickhouse-fondamenti',
        kind: 'servizio',
        target: '/consulenza/clickhouse/',
      },
      { beacon: false },
    );
  });

  it('un mailto fuori da ogni sezione cade su location altro', async () => {
    await load();
    const link = el('a', { href: 'mailto:info@ginnytech.it' });
    handlers[0](clickEvent(link));
    expect(trackEvent).toHaveBeenCalledWith('email_prepared', { location: 'altro' }, { beacon: false });
  });

  it('ignora i click senza un link a[href] tra gli antenati e i link comuni', async () => {
    await load();
    handlers[0](clickEvent(el('button', {})));
    handlers[0](clickEvent(el('a', {})));
    handlers[0](clickEvent(el('a', { href: '/about/' })));
    handlers[0](clickEvent(null));
    handlers[0](clickEvent({ nodeType: 3 }));
    expect(trackEvent).not.toHaveBeenCalled();
  });

  it('non lancia mai, nemmeno se l\'analytics si rompe', async () => {
    trackEvent.mockImplementation(() => {
      throw new Error('GA rotto');
    });
    await load();
    const link = el('a', { href: BOOKING_URL });
    expect(() => handlers[0](clickEvent(link))).not.toThrow();
    expect(() => handlers[0]({ get target() { throw new Error('boom'); } })).not.toThrow();
  });
});

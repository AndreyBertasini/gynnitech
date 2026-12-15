import { describe, expect, test } from 'vitest';
import {
    buildSiteAudit,
    checkInvariants,
    extractLinks,
    pageRecordFromHtml,
    parseRedirects,
    parseSitemapLocs,
    toCsv,
    toMarkdown,
    type Finding,
    type PageRecord,
} from '../scripts/lib/site-audit-report';

const SITE = 'https://ginnytech.it';
const LANDING = '/consulenza/clickhouse/';
const HUB = '/clickhouse/';

/** Pagina indicizzabile e a posto: i singoli test cambiano solo ciò che li riguarda. */
const rec = (path: string, over: Partial<PageRecord> = {}): PageRecord => ({
    path,
    status: 200,
    canonical: `${SITE}${path}`,
    title: `Titolo ${path}`,
    description: `Descrizione ${path}`,
    h1: [`Intestazione ${path}`],
    lang: 'it',
    hreflang: {},
    indexable: true,
    inSitemap: true,
    jsonLdTypes: [],
    imagesWithoutAlt: 0,
    outLinks: [],
    contextualOutLinks: [],
    commercialLinks: [],
    hasCommercialBlock: false,
    ...over,
});

/** Record di un percorso che è sorgente in `_redirects`: nessun contenuto proprio. */
const redirect = (path: string, redirectTo: string): PageRecord =>
    rec(path, {
        status: 301,
        redirectTo,
        canonical: null,
        title: '',
        description: '',
        h1: [],
        lang: '',
        indexable: false,
        inSitemap: false,
    });

const opts = { commercialPaths: [LANDING] };
const codes = (findings: Finding[], path?: string) =>
    findings.filter((f) => path === undefined || f.path === path).map((f) => `${f.severity}:${f.code}`);

describe('extractLinks', () => {
    test('percorsi interni normalizzati, distinti; contextual solo dentro <main>', () => {
        const html =
            '<nav><a href="/a/">x</a></nav><main><a href="/b">y</a><a href="https://ginnytech.it/c/">z</a>' +
            '<a href="https://altro.example/d">w</a><a href="mailto:a@b.it">m</a><a href="#top">h</a></main>';
        expect(extractLinks(html)).toEqual({ all: ['/a/', '/b/', '/c/'], contextual: ['/b/', '/c/'] });
    });

    test('toglie query e hash, non duplica, non aggiunge lo slash ai file e ignora tel: e //', () => {
        const html =
            '<main><a href="/a/#x">1</a><a href="/a?y=1">2</a><a href="/downloads/file.sql">3</a>' +
            '<a href="tel:+390000">4</a><a href="//cdn.example/x">5</a><a href="/">6</a></main>';
        expect(extractLinks(html)).toEqual({
            all: ['/a/', '/downloads/file.sql', '/'],
            contextual: ['/a/', '/downloads/file.sql', '/'],
        });
    });
});

describe('pageRecordFromHtml', () => {
    const html = `<!doctype html><html lang="it"><head><title> Una  pagina </title>
      <meta name="description" content="Descrizione della pagina">
      <link rel="canonical" href="https://ginnytech.it/course/m/l/">
      <script type="application/ld+json">{"@type":"Article"}</script></head>
      <body><nav><a href="/clickhouse/">hub</a></nav>
      <main><h1>Titolo</h1><img src="/a.png" alt="ok"><img src="/b.png"><img src="/c.png" alt="">
      <aside class="course-cross-links commercial-block"><a href="/consulenza/clickhouse/">servizio</a></aside></main></body></html>`;

    test('legge SEO, link, immagini senza alt e blocco commerciale', () => {
        const record = pageRecordFromHtml(html, 'course/m/l/index.html', {
            sitemapPaths: new Set(['/course/m/l/']),
            commercialPaths: new Set([LANDING, HUB]),
        });
        expect(record).toMatchObject({
            path: '/course/m/l/',
            status: 200,
            canonical: 'https://ginnytech.it/course/m/l/',
            title: 'Una pagina',
            description: 'Descrizione della pagina',
            h1: ['Titolo'],
            lang: 'it',
            indexable: true,
            inSitemap: true,
            jsonLdTypes: ['Article'],
            imagesWithoutAlt: 1,
            outLinks: ['/clickhouse/', '/consulenza/clickhouse/'],
            contextualOutLinks: ['/consulenza/clickhouse/'],
            commercialLinks: ['/clickhouse/', '/consulenza/clickhouse/'],
            hasCommercialBlock: true,
        });
    });

    test('senza blocco, fuori sitemap e senza canonical', () => {
        const record = pageRecordFromHtml('<html><body><main><h1>x</h1></main></body></html>', 'x/index.html', {
            sitemapPaths: new Set(),
            commercialPaths: new Set(),
        });
        expect(record).toMatchObject({ path: '/x/', hasCommercialBlock: false, inSitemap: false, canonical: null });
    });
});

describe('parseSitemapLocs e parseRedirects', () => {
    test('le sitemap diventano percorsi con slash finale', () => {
        const xml =
            '<urlset><url><loc>https://ginnytech.it/</loc></url><url><loc>https://ginnytech.it/about/</loc></url>' +
            '<url><loc>https://ginnytech.it/blog</loc></url></urlset>';
        expect(parseSitemapLocs(xml)).toEqual(['/', '/about/', '/blog/']);
        expect(parseSitemapLocs('<urlset>\n\n</urlset>')).toEqual([]);
    });

    test('solo i 301 con sorgente letterale; niente commenti, splat, segnaposto o altri stati', () => {
        const text = [
            '# commento',
            '',
            '/sitemap.xml   /sitemap-index.xml   301',
            '/corso/*                  /course/:splat     301',
            '/vecchia   /nuova/    301',
            '/vecchia/  /nuova/    301',
            '/:lang/x   /y/   301',
            '/proxy   /altro/   200',
            '/consulting.md /consulenza/clickhouse/ 301',
            '/senza-stato /dove/',
        ].join('\n');
        expect(parseRedirects(text)).toEqual([
            { from: '/sitemap.xml', to: '/sitemap-index.xml' },
            { from: '/vecchia/', to: '/nuova/' },
            { from: '/consulting.md', to: '/consulenza/clickhouse/' },
        ]);
    });
});

describe('buildSiteAudit: grafo, profondità, orfane', () => {
    const pages = [
        rec('/', { outLinks: ['/a/'] }),
        rec('/a/', { outLinks: ['/b/', '/a/'] }),
        rec('/b/', { outLinks: ['/'] }),
        rec('/z/'),
    ];
    const audit = buildSiteAudit(pages, opts);
    const byPath = (p: string) => audit.pages.find((x) => x.path === p)!;

    test('profondità per BFS dalla home, null se non raggiungibile', () => {
        expect(byPath('/').depth).toBe(0);
        expect(byPath('/a/').depth).toBe(1);
        expect(byPath('/b/').depth).toBe(2);
        expect(byPath('/z/').depth).toBeNull();
    });

    test('ingressi contano pagine distinte senza autolink; /z/ è orfana', () => {
        expect(byPath('/b/').inbound).toBe(1);
        expect(byPath('/a/').inbound).toBe(1);
        expect(byPath('/z/').orphan).toBe(true);
        expect(byPath('/a/').orphan).toBe(false);
        expect(byPath('/b/').orphan).toBe(false);
        expect(byPath('/').orphan).toBe(false);
        expect(audit.summary.orphans).toBe(1);
    });

    test('gli ingressi contestuali contano solo i link dentro <main>', () => {
        const a = buildSiteAudit(
            [rec('/', { outLinks: ['/x/', '/y/'], contextualOutLinks: ['/x/'] }), rec('/x/'), rec('/y/')],
            opts,
        );
        expect(a.pages.find((p) => p.path === '/x/')).toMatchObject({ inbound: 1, inboundContextual: 1 });
        expect(a.pages.find((p) => p.path === '/y/')).toMatchObject({ inbound: 1, inboundContextual: 0 });
    });

    test('summary ha esattamente le chiavi attese', () => {
        expect(Object.keys(audit.summary).sort()).toEqual(
            [
                'pages_indexable',
                'orphans',
                'duplicates_title',
                'duplicates_description',
                'errors',
                'to_review',
                'landing_depth',
                'landing_inbound_total',
                'landing_inbound_contextual',
                'lessons_with_block',
            ].sort(),
        );
        expect(audit.summary.pages_indexable).toBe(4);
    });

    test('profondità nulla o oltre 4 sono da rivedere', () => {
        expect(codes(audit.findings, '/z/')).toContain('da-rivedere:profondita-nulla');
        const chain = ['/', '/1/', '/2/', '/3/', '/4/', '/5/'].map((p, i, all) =>
            rec(p, { outLinks: all[i + 1] ? [all[i + 1]] : [] }),
        );
        const deep = buildSiteAudit(chain, opts);
        expect(codes(deep.findings, '/5/')).toContain('da-rivedere:profondita-alta');
        expect(codes(deep.findings, '/4/')).not.toContain('da-rivedere:profondita-alta');
    });
});

describe('buildSiteAudit: duplicati', () => {
    test('due pagine con lo stesso title: una finding da rivedere per ciascuna', () => {
        const audit = buildSiteAudit(
            [
                rec('/', { outLinks: ['/a/', '/b/'] }),
                rec('/a/', { title: 'Uguale', outLinks: ['/'] }),
                rec('/b/', { title: 'Uguale' }),
            ],
            opts,
        );
        expect(codes(audit.findings, '/a/')).toContain('da-rivedere:title-duplicato');
        expect(codes(audit.findings, '/b/')).toContain('da-rivedere:title-duplicato');
        expect(audit.summary.duplicates_title).toBe(2);
        expect(audit.summary.duplicates_description).toBe(0);
    });

    test('description e H1 duplicati sono da rivedere', () => {
        const audit = buildSiteAudit(
            [
                rec('/', { outLinks: ['/a/', '/b/'] }),
                rec('/a/', { description: 'Stessa', h1: ['Stesso'] }),
                rec('/b/', { description: 'Stessa', h1: ['Stesso'] }),
            ],
            opts,
        );
        expect(codes(audit.findings, '/a/')).toEqual(
            expect.arrayContaining(['da-rivedere:description-duplicata', 'da-rivedere:h1-duplicato']),
        );
        expect(audit.summary.duplicates_description).toBe(2);
    });

    test('un percorso 301 non conta come duplicato né come orfano', () => {
        const audit = buildSiteAudit(
            [
                rec('/', { outLinks: ['/a/'] }),
                rec('/a/', { title: 'Uguale', outLinks: ['/'] }),
                // Anche se il record dichiarasse `indexable`, lo stato 301 lo esclude da duplicati e orfane.
                { ...redirect('/vecchia/', '/a/'), indexable: true, title: 'Uguale', description: 'Descrizione /a/' },
            ],
            opts,
        );
        expect(audit.summary.duplicates_title).toBe(0);
        expect(audit.summary.orphans).toBe(0);
        expect(audit.pages.find((p) => p.path === '/vecchia/')).toMatchObject({ orphan: false, depth: null });
        expect(codes(audit.findings, '/vecchia/')).toEqual([]);
        expect(codes(audit.findings, '/a/')).toEqual([]);
    });
});

describe('buildSiteAudit: errori meccanici', () => {
    test('indicizzabile senza canonical è un errore; non autoreferenziale pure', () => {
        const audit = buildSiteAudit(
            [
                rec('/', { outLinks: ['/a/', '/b/'] }),
                rec('/a/', { canonical: null }),
                rec('/b/', { canonical: `${SITE}/altro/` }),
            ],
            opts,
        );
        expect(codes(audit.findings, '/a/')).toContain('errore:canonical-mancante');
        expect(codes(audit.findings, '/b/')).toContain('errore:canonical-non-autoreferenziale');
        expect(audit.summary.errors).toBeGreaterThanOrEqual(2);
    });

    test('title, description e H1 mancanti', () => {
        const audit = buildSiteAudit(
            [rec('/', { outLinks: ['/a/'] }), rec('/a/', { title: '', description: '', h1: [] })],
            opts,
        );
        expect(codes(audit.findings, '/a/')).toEqual(
            expect.arrayContaining(['errore:title-mancante', 'errore:description-mancante', 'errore:h1-mancante']),
        );
    });

    test('sitemap: indicizzabile fuori, non indicizzabile dentro', () => {
        const audit = buildSiteAudit(
            [
                rec('/', { outLinks: ['/a/', '/b/'] }),
                rec('/a/', { inSitemap: false }),
                rec('/b/', { indexable: false, inSitemap: true, canonical: null, title: '', description: '', h1: [] }),
            ],
            opts,
        );
        expect(codes(audit.findings, '/a/')).toContain('errore:fuori-sitemap');
        expect(codes(audit.findings, '/b/')).toEqual(['errore:in-sitemap-non-indicizzabile']);
    });

    test('immagini senza alt', () => {
        const audit = buildSiteAudit([rec('/', { imagesWithoutAlt: 2 })], opts);
        expect(codes(audit.findings, '/')).toContain('errore:immagine-senza-alt');
    });

    test('link interno verso un percorso inesistente è un errore; i file statici noti no', () => {
        const audit = buildSiteAudit(
            [rec('/', { outLinks: ['/manca/', '/downloads/file.sql', '/vecchia/'] }), redirect('/vecchia/', '/')],
            { ...opts, assetPaths: ['/downloads/file.sql'] },
        );
        const broken = audit.findings.filter((f) => f.path === '/' && f.code === 'link-rotto');
        expect(broken).toHaveLength(1);
        expect(broken[0].severity).toBe('errore');
        expect(broken[0].message).toContain('/manca/');
    });

    test('link verso una sorgente di _redirects è da rivedere, non rotto', () => {
        const audit = buildSiteAudit([rec('/', { outLinks: ['/vecchia/'] }), redirect('/vecchia/', '/')], opts);
        expect(codes(audit.findings, '/')).toContain('da-rivedere:link-a-redirect');
        expect(codes(audit.findings, '/')).not.toContain('errore:link-rotto');
    });
});

describe('buildSiteAudit: orfane commerciali', () => {
    test('una lezione orfana è da rivedere, non un errore', () => {
        const audit = buildSiteAudit([rec('/'), rec('/course/m/l/')], opts);
        expect(codes(audit.findings, '/course/m/l/')).toContain('da-rivedere:orfana');
        expect(codes(audit.findings, '/course/m/l/').some((c) => c.startsWith('errore:'))).toBe(false);
    });

    test('la landing orfana è un errore', () => {
        const audit = buildSiteAudit([rec('/'), rec(LANDING)], opts);
        expect(codes(audit.findings, LANDING)).toContain('errore:commerciale-orfana');
        expect(codes(audit.findings, LANDING)).not.toContain('da-rivedere:orfana');
    });
});

describe('buildSiteAudit: indicatori commerciali nel summary', () => {
    test('profondità e ingressi della landing, lezioni con blocco', () => {
        const audit = buildSiteAudit(
            [
                rec('/', { outLinks: [LANDING, '/course/m/l/'], contextualOutLinks: [LANDING] }),
                rec(LANDING),
                rec('/course/m/l/', { outLinks: [LANDING], contextualOutLinks: [LANDING], hasCommercialBlock: true }),
                rec('/course/m/', { outLinks: ['/course/m/l/'], hasCommercialBlock: false }),
            ],
            opts,
        );
        expect(audit.summary.landing_depth).toBe(1);
        expect(audit.summary.landing_inbound_total).toBe(2);
        expect(audit.summary.landing_inbound_contextual).toBe(2);
        expect(audit.summary.lessons_with_block).toBe(1);
    });

    test('landing assente: profondità -1 e zero ingressi', () => {
        const audit = buildSiteAudit([rec('/')], opts);
        expect(audit.summary).toMatchObject({
            landing_depth: -1,
            landing_inbound_total: 0,
            landing_inbound_contextual: 0,
        });
    });
});

describe('checkInvariants', () => {
    const lessonPath = '/course/real-time-analytics/streaming/';
    const servicePath = '/clickhouse/implementazione/';
    const inv = { landing: LANDING, hub: HUB, mapped: [{ lesson: 'real-time-analytics/streaming', servicePath }] };
    const good = (): PageRecord[] => [
        rec('/', { outLinks: [LANDING, HUB], contextualOutLinks: [LANDING] }),
        rec(LANDING),
        rec(HUB),
        rec(lessonPath, { outLinks: [servicePath], contextualOutLinks: [servicePath], hasCommercialBlock: true }),
        rec(servicePath),
    ];
    const run = (pages: PageRecord[]) =>
        checkInvariants(buildSiteAudit(pages, { commercialPaths: [LANDING, HUB] }), inv);

    test('tutto a posto: nessuna violazione', () => {
        expect(run(good())).toEqual([]);
    });

    test('landing a profondità 2', () => {
        const pages = good();
        pages[0] = rec('/', { outLinks: [HUB], contextualOutLinks: [] });
        pages[2] = rec(HUB, { outLinks: [LANDING] });
        const findings = run(pages);
        expect(findings.length).toBeGreaterThan(0);
        expect(findings.some((f) => f.path === LANDING && f.code === 'invariante-profondita')).toBe(true);
    });

    test('la home non linka la landing dentro <main>', () => {
        const pages = good();
        pages[0] = rec('/', { outLinks: [LANDING, HUB], contextualOutLinks: [] });
        const findings = run(pages);
        expect(findings.map((f) => f.code)).toEqual(['invariante-home-senza-link-contestuale']);
        expect(findings[0].path).toBe('/');
    });

    test('lezione mappata senza blocco', () => {
        const pages = good();
        pages[3] = rec(lessonPath, { outLinks: [], contextualOutLinks: [], hasCommercialBlock: false });
        const findings = run(pages);
        expect(findings.map((f) => f.code).sort()).toEqual(['invariante-blocco-assente', 'invariante-link-servizio-assente']);
        expect(findings.every((f) => f.path === lessonPath && f.severity === 'errore')).toBe(true);
    });

    test('lezione mappata con blocco ma senza il link al servizio dentro <main>', () => {
        const pages = good();
        pages[3] = rec(lessonPath, { outLinks: [servicePath], contextualOutLinks: [], hasCommercialBlock: true });
        expect(run(pages).map((f) => f.code)).toEqual(['invariante-link-servizio-assente']);
    });

    test('landing fuori sitemap, hub non indicizzabile, lezione non buildata', () => {
        const pages = good();
        pages[1] = rec(LANDING, { inSitemap: false });
        pages[2] = rec(HUB, { indexable: false });
        pages.splice(3, 1);
        expect(run(pages).map((f) => `${f.path}:${f.code}`)).toEqual(
            expect.arrayContaining([
                `${LANDING}:invariante-fuori-sitemap`,
                `${HUB}:invariante-non-indicizzabile`,
                `${lessonPath}:invariante-pagina-assente`,
            ]),
        );
    });

    test('un percorso 301 non soddisfa le invarianti', () => {
        const pages = good();
        pages[1] = redirect(LANDING, '/altrove/');
        expect(run(pages).some((f) => f.path === LANDING)).toBe(true);
    });
});

describe('toCsv e toMarkdown', () => {
    const audit = buildSiteAudit(
        [
            rec('/', {
                outLinks: ['/a/'],
                contextualOutLinks: ['/a/'],
                title: 'Con, virgola',
                hreflang: { 'it-IT': `${SITE}/` },
            }),
            rec('/a/', { jsonLdTypes: ['Article', 'FAQPage'], hasCommercialBlock: true, commercialLinks: [LANDING] }),
            redirect('/vecchia/', '/a/'),
        ],
        opts,
    );

    test('intestazione esatta del CSV e una riga per pagina', () => {
        const lines = toCsv(audit).trimEnd().split('\n');
        expect(lines[0]).toBe(
            'url,status,redirect_to,canonical,title,description_len,h1,lang,hreflang,indexable,in_sitemap,jsonld,images_without_alt,inbound,inbound_contextual,outbound,outbound_contextual,depth,orphan,commercial_links,has_commercial_block',
        );
        expect(lines).toHaveLength(1 + audit.pages.length);
        expect(lines.some((l) => l.includes('"Con, virgola"'))).toBe(true);
        const redirectLine = lines.find((l) => l.startsWith(`${SITE}/vecchia/,301,`))!;
        expect(redirectLine).toContain(`${SITE}/a/`);
    });

    test('il Markdown ha il riepilogo con i valori e la data di generazione', () => {
        const md = toMarkdown(audit, '2026-12-15T10:00:00.000Z');
        expect(md).toContain('## Riepilogo');
        expect(md).toContain('2026-12-15T10:00:00.000Z');
        for (const [key, value] of Object.entries(audit.summary)) {
            expect(md).toContain(`| \`${key}\` | ${value} |`);
        }
    });

    test('il Markdown elenca le violazioni delle invarianti quando ci sono', () => {
        const md = toMarkdown(audit, '2026-12-15T10:00:00.000Z', [
            { path: LANDING, code: 'invariante-profondita', severity: 'errore', message: 'La landing è a profondità 2.' },
        ]);
        expect(md).toContain('## Invarianti commerciali');
        expect(md).toContain('invariante-profondita');
        expect(toMarkdown(audit, 'x')).toContain('Nessuna violazione');
    });
});

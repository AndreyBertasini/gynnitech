/**
 * Report di audit del sito buildato: record per pagina, grafo dei link interni, controlli
 * meccanici («errore»), segnalazioni editoriali («da-rivedere») e invarianti commerciali.
 *
 * Il modulo è puro: niente `fs`, niente orologio. Legge HTML già in memoria e restituisce dati;
 * `scripts/audit-report.ts` si occupa di file, sitemap, `_redirects` e codice di uscita.
 * Riusa `auditHtml` di `seo-page-audit.ts` per la lettura SEO della pagina.
 *
 * Lo stato HTTP reale non è osservabile da un build statico: `200` significa «pagina presente
 * in dist», `301` «percorso dichiarato come sorgente in `dist/_redirects`». Un controllo live
 * è fuori dalla fetta.
 */
import { fromHtml } from 'hast-util-from-html';
import { select, selectAll } from 'hast-util-select';
import type { Element, Root } from 'hast';
import { CH_LANDING_PATH } from '../../src/lib/clickhouse-hub';
import { addTrailingSlash } from './internal-links';
import { SITE, auditHtml, toCsv as rowsToCsv } from './seo-page-audit';

export type PageRecord = {
  path: string;
  status: 200 | 301;
  redirectTo?: string;
  canonical: string | null;
  title: string;
  description: string;
  h1: string[];
  lang: string;
  hreflang: Record<string, string>;
  indexable: boolean;
  inSitemap: boolean;
  jsonLdTypes: string[];
  imagesWithoutAlt: number;
  /** Percorsi interni linkati dalla pagina (tutti), normalizzati con slash finale, distinti. */
  outLinks: string[];
  /** Quelli tra `outLinks` che stanno dentro `<main>`. */
  contextualOutLinks: string[];
  /** Quelli tra `outLinks` che sono pagine del polo ClickHouse (`CH_PAGES`). */
  commercialLinks: string[];
  /** La pagina contiene `aside.commercial-block`. */
  hasCommercialBlock: boolean;
};

export type Finding = {
  path: string;
  code: string;
  severity: 'errore' | 'da-rivedere';
  message: string;
};

export type AuditedPage = PageRecord & {
  inbound: number;
  inboundContextual: number;
  depth: number | null;
  orphan: boolean;
};

export type SiteAudit = {
  pages: AuditedPage[];
  findings: Finding[];
  summary: Record<string, number>;
};

/** Oltre questa profondità (click dalla home) una pagina indicizzabile è da rivedere. */
export const MAX_RECOMMENDED_DEPTH = 4;

const SITE_ORIGIN = new URL(SITE).origin;

const decode = (value: string) => {
  try {
    return decodeURI(value);
  } catch {
    return value;
  }
};

/**
 * Percorso interno normalizzato (senza query né hash, con slash finale per le pagine) di un
 * href o di un URL assoluto del sito; `null` per esterni, `mailto:`, `tel:`, solo-hash,
 * protocol-relative e href relativi.
 */
export const normalizeInternalPath = (href: string): string | null => {
  const raw = href.trim();
  if (!raw || raw.startsWith('#') || raw.startsWith('//')) return null;
  let pathname: string;
  if (raw.startsWith('/')) {
    pathname = raw;
  } else if (/^https?:\/\//i.test(raw)) {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      return null;
    }
    if (url.origin !== SITE_ORIGIN) return null;
    pathname = url.pathname;
  } else {
    return null;
  }
  return addTrailingSlash(decode(pathname.split(/[?#]/)[0]));
};

const linksOfTree = (tree: Root) => {
  const inMain = new Set<Element>(selectAll('main a[href]', tree));
  const all = new Set<string>();
  const contextual = new Set<string>();
  for (const anchor of selectAll('a[href]', tree)) {
    const target = normalizeInternalPath(String(anchor.properties?.href ?? ''));
    if (target === null) continue;
    all.add(target);
    if (inMain.has(anchor)) contextual.add(target);
  }
  return { all: [...all], contextual: [...contextual] };
};

/** Link interni di una pagina: tutti, e solo quelli dentro `<main>`. */
export function extractLinks(html: string): { all: string[]; contextual: string[] } {
  return linksOfTree(fromHtml(html));
}

/** `<loc>` di una sitemap come percorsi interni normalizzati; una sitemap vuota dà `[]`. */
export function parseSitemapLocs(xml: string): string[] {
  const out = new Set<string>();
  for (const match of xml.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)) {
    const path = normalizeInternalPath(match[1].replaceAll('&amp;', '&'));
    if (path) out.add(path);
  }
  return [...out];
}

/**
 * Redirect `301` con sorgente letterale da un file `_redirects` (`/sorgente   /destinazione   301`).
 * Salta commenti, righe vuote, splat e segnaposto (`*`, `:nome`) e ogni stato diverso da 301.
 */
export function parseRedirects(text: string): Array<{ from: string; to: string }> {
  const seen = new Map<string, string>();
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [from, to, status] = trimmed.split(/\s+/);
    if (status !== '301' || !from?.startsWith('/') || !to) continue;
    if (/[*:]/.test(from)) continue;
    const source = normalizeInternalPath(from);
    if (!source || seen.has(source)) continue;
    seen.set(source, normalizeInternalPath(to) ?? to);
  }
  return [...seen].map(([from, to]) => ({ from, to }));
}

/**
 * Record di una pagina buildata a partire dal suo HTML. `sitemapPaths` sono i percorsi delle
 * sitemap, `commercialPaths` le pagine del polo ClickHouse.
 */
export function pageRecordFromHtml(
  html: string,
  relativeHtmlPath: string,
  ctx: { sitemapPaths: ReadonlySet<string>; commercialPaths: ReadonlySet<string> },
): PageRecord {
  const audit = auditHtml(html, relativeHtmlPath);
  const tree = fromHtml(html);
  const links = linksOfTree(tree);
  return {
    path: audit.path,
    status: 200,
    canonical: audit.canonical,
    title: audit.title,
    description: audit.description,
    h1: audit.h1,
    lang: audit.lang,
    hreflang: audit.hreflang,
    indexable: audit.indexable,
    inSitemap: ctx.sitemapPaths.has(audit.path),
    jsonLdTypes: audit.jsonLdTypes,
    imagesWithoutAlt: selectAll('img', tree).filter((img) => img.properties?.alt === undefined).length,
    outLinks: links.all,
    contextualOutLinks: links.contextual,
    commercialLinks: links.all.filter((link) => ctx.commercialPaths.has(link)),
    hasCommercialBlock: select('aside.commercial-block', tree) !== undefined,
  };
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const duplicateGroups = (pages: PageRecord[], key: (page: PageRecord) => string) => {
  const groups = new Map<string, PageRecord[]>();
  for (const page of pages) {
    const value = key(page);
    if (!value) continue;
    const group = groups.get(value);
    if (group) group.push(page);
    else groups.set(value, [page]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
};

const othersLabel = (group: PageRecord[], self: PageRecord) => {
  const others = group.filter((page) => page !== self).map((page) => page.path);
  const shown = others.slice(0, 3).join(', ');
  return others.length > 3 ? `${shown} e altre ${others.length - 3}` : shown;
};

export function buildSiteAudit(
  pages: PageRecord[],
  opts: {
    /** Pagine commerciali: se orfane sono un errore, non una segnalazione. */
    commercialPaths: string[];
    /** File statici esistenti nel build (non HTML), per non segnalarli come link rotti. */
    assetPaths?: string[];
    /** Landing per gli indicatori del riepilogo; default `CH_LANDING_PATH`. */
    landing?: string;
  },
): SiteAudit {
  const sorted = [...pages].sort((a, b) => byText(a.path, b.path));
  const record = new Map<string, PageRecord>();
  for (const page of sorted) if (!record.has(page.path)) record.set(page.path, page);
  const known = new Set<string>([...record.keys(), ...(opts.assetPaths ?? [])]);
  const commercial = new Set(opts.commercialPaths);

  const inbound = new Map<string, Set<string>>();
  const inboundContextual = new Map<string, Set<string>>();
  const addInbound = (index: Map<string, Set<string>>, target: string, from: string) => {
    const set = index.get(target);
    if (set) set.add(from);
    else index.set(target, new Set([from]));
  };
  for (const page of record.values()) {
    if (page.status !== 200) continue;
    for (const target of page.outLinks) if (target !== page.path) addInbound(inbound, target, page.path);
    for (const target of page.contextualOutLinks) if (target !== page.path) addInbound(inboundContextual, target, page.path);
  }

  const depth = new Map<string, number>();
  if (record.has('/')) {
    depth.set('/', 0);
    const queue = ['/'];
    for (let i = 0; i < queue.length; i += 1) {
      const current = record.get(queue[i])!;
      if (current.status !== 200) continue;
      for (const target of current.outLinks) {
        if (!record.has(target) || depth.has(target)) continue;
        depth.set(target, depth.get(current.path)! + 1);
        queue.push(target);
      }
    }
  }

  const audited: AuditedPage[] = [...record.values()].map((page) => {
    const count = inbound.get(page.path)?.size ?? 0;
    return {
      ...page,
      inbound: count,
      inboundContextual: inboundContextual.get(page.path)?.size ?? 0,
      depth: depth.get(page.path) ?? null,
      orphan: page.status === 200 && page.indexable && count === 0,
    };
  });

  const findings: Finding[] = [];
  const add = (path: string, code: string, severity: Finding['severity'], message: string) =>
    findings.push({ path, code, severity, message });

  for (const page of audited) {
    if (page.status !== 200) continue;
    const { path } = page;

    if (page.indexable) {
      if (page.canonical === null) add(path, 'canonical-mancante', 'errore', 'Pagina indicizzabile senza canonical.');
      else if (page.canonical !== `${SITE}${path}`) {
        add(path, 'canonical-non-autoreferenziale', 'errore', `Il canonical ${page.canonical} non coincide con l'URL della pagina.`);
      }
      if (!page.title) add(path, 'title-mancante', 'errore', 'Pagina indicizzabile senza title.');
      if (!page.description) add(path, 'description-mancante', 'errore', 'Pagina indicizzabile senza description.');
      if (page.h1.length === 0) add(path, 'h1-mancante', 'errore', 'Pagina indicizzabile senza H1.');
      if (!page.inSitemap) add(path, 'fuori-sitemap', 'errore', 'Pagina indicizzabile assente dalla sitemap.');
    } else if (page.inSitemap) {
      add(path, 'in-sitemap-non-indicizzabile', 'errore', 'Pagina non indicizzabile ma presente nella sitemap.');
    }

    if (page.imagesWithoutAlt > 0) {
      add(path, 'immagine-senza-alt', 'errore', `${page.imagesWithoutAlt} immagini senza attributo alt.`);
    }

    for (const target of page.outLinks) {
      if (target === path) continue;
      if (!known.has(target)) {
        add(path, 'link-rotto', 'errore', `Il link verso ${target} non porta a nessuna pagina del build.`);
        continue;
      }
      const targetRecord = record.get(target);
      if (targetRecord?.status === 301) {
        add(path, 'link-a-redirect', 'da-rivedere', `Il link verso ${target} passa da un redirect 301 verso ${targetRecord.redirectTo ?? '?'}.`);
      }
    }

    if (page.orphan) {
      if (commercial.has(path)) add(path, 'commerciale-orfana', 'errore', 'Pagina commerciale senza alcun link in ingresso da altre pagine.');
      else add(path, 'orfana', 'da-rivedere', 'Nessuna altra pagina linka questa pagina.');
    }
    if (page.indexable) {
      if (page.depth === null) add(path, 'profondita-nulla', 'da-rivedere', 'Non raggiungibile con i link a partire dalla home.');
      else if (page.depth > MAX_RECOMMENDED_DEPTH) {
        add(path, 'profondita-alta', 'da-rivedere', `Profondità ${page.depth} dalla home (soglia ${MAX_RECOMMENDED_DEPTH}).`);
      }
    }
  }

  const indexable = audited.filter((page) => page.status === 200 && page.indexable);
  const duplicateCount = (code: string, label: string, key: (page: PageRecord) => string) => {
    let count = 0;
    for (const group of duplicateGroups(indexable, key)) {
      count += group.length;
      for (const page of group) {
        add(page.path, code, 'da-rivedere', `${label} uguale a quello di ${othersLabel(group, page)}.`);
      }
    }
    return count;
  };
  const duplicatesTitle = duplicateCount('title-duplicato', 'Title', (page) => page.title);
  const duplicatesDescription = duplicateCount('description-duplicata', 'Description', (page) => page.description);
  duplicateCount('h1-duplicato', 'H1', (page) => page.h1.join(' | '));

  const severityOrder = { errore: 0, 'da-rivedere': 1 } as const;
  findings.sort(
    (a, b) =>
      severityOrder[a.severity] - severityOrder[b.severity] ||
      byText(a.code, b.code) ||
      byText(a.path, b.path) ||
      byText(a.message, b.message),
  );

  const landing = audited.find((page) => page.path === (opts.landing ?? CH_LANDING_PATH) && page.status === 200);
  const summary: Record<string, number> = {
    pages_indexable: indexable.length,
    orphans: audited.filter((page) => page.orphan).length,
    duplicates_title: duplicatesTitle,
    duplicates_description: duplicatesDescription,
    errors: findings.filter((finding) => finding.severity === 'errore').length,
    to_review: findings.filter((finding) => finding.severity === 'da-rivedere').length,
    landing_depth: landing?.depth ?? -1,
    landing_inbound_total: landing?.inbound ?? 0,
    landing_inbound_contextual: landing?.inboundContextual ?? 0,
    lessons_with_block: audited.filter(
      (page) => page.status === 200 && page.hasCommercialBlock && page.path.startsWith('/course/'),
    ).length,
  };

  return { pages: audited, findings, summary };
}

/**
 * Invarianti commerciali della fetta: se una è violata il report esce con codice 1.
 * Landing e hub indicizzabili, in sitemap, a un click dalla home; la home linka la landing
 * dentro `<main>`; ogni lezione mappata ha il blocco e il link al servizio dentro `<main>`.
 */
export function checkInvariants(
  audit: SiteAudit,
  opts: { landing: string; hub: string; mapped: Array<{ lesson: string; servicePath: string }> },
): Finding[] {
  const byPath = new Map(audit.pages.map((page) => [page.path, page]));
  const violations: Finding[] = [];
  const add = (path: string, code: string, message: string) =>
    violations.push({ path, code, severity: 'errore', message });
  const live = (path: string, label: string) => {
    const page = byPath.get(path);
    if (!page || page.status !== 200) {
      add(path, 'invariante-pagina-assente', `${label} non esiste nel build come pagina (assente o solo redirect).`);
      return null;
    }
    return page;
  };

  for (const [path, label] of [
    [opts.landing, 'La landing'],
    [opts.hub, 'Il hub'],
  ] as const) {
    const page = live(path, label);
    if (!page) continue;
    if (!page.indexable) add(path, 'invariante-non-indicizzabile', `${label} non è indicizzabile.`);
    if (!page.inSitemap) add(path, 'invariante-fuori-sitemap', `${label} non è nella sitemap.`);
    if (page.depth !== 1) {
      add(path, 'invariante-profondita', `${label} è a profondità ${page.depth ?? 'null'}, atteso 1 (un click dalla home).`);
    }
  }

  const home = live('/', 'La home');
  if (home && !home.contextualOutLinks.includes(opts.landing)) {
    add('/', 'invariante-home-senza-link-contestuale', `La home non linka ${opts.landing} dentro <main>.`);
  }

  for (const { lesson, servicePath } of opts.mapped) {
    const path = `/course/${lesson}/`;
    const page = live(path, `La lezione ${lesson}`);
    if (!page) continue;
    if (!page.hasCommercialBlock) add(path, 'invariante-blocco-assente', 'La lezione mappata non contiene aside.commercial-block.');
    if (!page.contextualOutLinks.includes(servicePath)) {
      add(path, 'invariante-link-servizio-assente', `La lezione mappata non linka ${servicePath} dentro <main>.`);
    }
  }
  return violations;
}

const CSV_COLUMNS = [
  'url',
  'status',
  'redirect_to',
  'canonical',
  'title',
  'description_len',
  'h1',
  'lang',
  'hreflang',
  'indexable',
  'in_sitemap',
  'jsonld',
  'images_without_alt',
  'inbound',
  'inbound_contextual',
  'outbound',
  'outbound_contextual',
  'depth',
  'orphan',
  'commercial_links',
  'has_commercial_block',
] as const;

const yesNo = (value: boolean) => (value ? 'si' : 'no');
const absolute = (path: string) => (path.startsWith('/') ? `${SITE}${path}` : path);
const distinctOthers = (page: PageRecord, links: string[]) => new Set(links.filter((link) => link !== page.path)).size;

export function toCsv(audit: SiteAudit): string {
  if (audit.pages.length === 0) return `${CSV_COLUMNS.join(',')}\n`;
  return rowsToCsv(
    audit.pages.map((page) => ({
      url: absolute(page.path),
      status: page.status,
      redirect_to: page.redirectTo ? absolute(page.redirectTo) : '',
      canonical: page.canonical ?? '',
      title: page.title,
      description_len: page.description.length,
      h1: page.h1,
      lang: page.lang,
      hreflang: Object.entries(page.hreflang).map(([lang, href]) => `${lang}=${href}`),
      indexable: yesNo(page.indexable),
      in_sitemap: yesNo(page.inSitemap),
      jsonld: page.jsonLdTypes,
      images_without_alt: page.imagesWithoutAlt,
      inbound: page.inbound,
      inbound_contextual: page.inboundContextual,
      outbound: distinctOthers(page, page.outLinks),
      outbound_contextual: distinctOthers(page, page.contextualOutLinks),
      depth: page.depth ?? '',
      orphan: yesNo(page.orphan),
      commercial_links: page.commercialLinks,
      has_commercial_block: yesNo(page.hasCommercialBlock),
    })),
  );
}

const EXAMPLES_PER_CODE = 15;

const findingsSection = (title: string, findings: Finding[]) => {
  const lines = [`## ${title}`, ''];
  if (findings.length === 0) return [...lines, 'Nessuna.', ''];
  const byCode = new Map<string, Finding[]>();
  for (const finding of findings) {
    const group = byCode.get(finding.code);
    if (group) group.push(finding);
    else byCode.set(finding.code, [finding]);
  }
  for (const [code, group] of byCode) {
    lines.push(`### \`${code}\` (${group.length})`, '');
    for (const finding of group.slice(0, EXAMPLES_PER_CODE)) lines.push(`- \`${finding.path}\`: ${finding.message}`);
    if (group.length > EXAMPLES_PER_CODE) lines.push(`- … e altre ${group.length - EXAMPLES_PER_CODE}. L'elenco completo è in \`audit.json\`.`);
    lines.push('');
  }
  return lines;
};

export function toMarkdown(audit: SiteAudit, generatedAt: string, invariants: Finding[] = []): string {
  const redirects = audit.pages.filter((page) => page.status === 301).length;
  const lines = [
    '# Audit del sito',
    '',
    `Generato il ${generatedAt}. Pagine nel build: ${audit.pages.length - redirects}; percorsi 301 dichiarati in \`_redirects\`: ${redirects}.`,
    '',
    'Lo stato HTTP non è osservabile da un build statico: `200` indica una pagina presente in `dist/`, `301` un percorso sorgente in `dist/_redirects`. Un controllo live è fuori da questa fetta.',
    '',
    '## Riepilogo',
    '',
    '| Indicatore | Valore |',
    '| --- | ---: |',
    ...Object.entries(audit.summary).map(([key, value]) => `| \`${key}\` | ${value} |`),
    '',
    '`landing_depth` vale -1 se la landing non è raggiungibile o manca. `errors` e `to_review` contano le segnalazioni qui sotto.',
    '',
    '## Invarianti commerciali',
    '',
    ...(invariants.length === 0
      ? ['Nessuna violazione.', '']
      : [...invariants.map((finding) => `- \`${finding.path}\` \`${finding.code}\`: ${finding.message}`), '']),
    ...findingsSection('Errori', audit.findings.filter((finding) => finding.severity === 'errore')),
    ...findingsSection('Da rivedere', audit.findings.filter((finding) => finding.severity === 'da-rivedere')),
  ];
  return `${lines.join('\n').trimEnd()}\n`;
}

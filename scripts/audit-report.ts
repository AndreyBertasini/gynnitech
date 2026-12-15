/**
 * Report di audit del sito buildato (JSON, CSV, Markdown) con le invarianti commerciali.
 *
 * Uso:
 *   npm run audit:report                         # legge dist/, scrive reports/site-audit/
 *   DIST_DIR=/percorso/dist npm run audit:report -- --out reports/baseline
 *   npm run audit:report -- --strict             # esce 1 anche se c'è almeno un «errore»
 *
 * I file vengono scritti PRIMA di decidere il codice di uscita: anche quando le invarianti
 * falliscono (per esempio su una baseline che non ha ancora i blocchi) il report resta su disco.
 * Esce con 1 se `checkInvariants` ritorna qualcosa e, solo con `--strict`, se esiste un errore.
 * Le URL arrivano da `sitemap-it.xml` e `sitemap-en.xml` (unione; un file mancante o vuoto va bene).
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { CH_HUB_PATH, CH_LANDING_PATH, CH_PAGES } from '../src/lib/clickhouse-hub';
import { COMMERCIAL_PATHS } from '../src/lib/commercial-paths';
import { walkHtml } from './lib/seo-page-audit';
import {
  buildSiteAudit,
  checkInvariants,
  pageRecordFromHtml,
  parseRedirects,
  parseSitemapLocs,
  toCsv,
  toMarkdown,
  type PageRecord,
} from './lib/site-audit-report';

const SITEMAP_FILES = ['sitemap-it.xml', 'sitemap-en.xml'];

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const outIndex = args.findIndex((arg) => arg === '--out' || arg.startsWith('--out='));
const outArg = outIndex < 0 ? undefined : args[outIndex].includes('=') ? args[outIndex].split('=')[1] : args[outIndex + 1];
if (outIndex >= 0 && !outArg) {
  console.error('audit-report: --out richiede una cartella.');
  process.exit(2);
}
const distDir = path.resolve(process.env.DIST_DIR ?? 'dist');
const outDir = path.resolve(outArg ?? 'reports/site-audit');

const readIfExists = async (file: string) => {
  try {
    return await fs.readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
};

/** Tutti i file non HTML del build, come percorsi URL: servono a non segnalare come rotti i link a PDF, SQL, font. */
const walkAssets = async (dir: string, root = dir): Promise<string[]> => {
  const out: string[] = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walkAssets(full, root)));
    else if (!entry.name.endsWith('.html')) out.push(`/${path.relative(root, full).split(path.sep).join('/')}`);
  }
  return out;
};

const stat = await fs.stat(distDir).catch(() => null);
if (!stat?.isDirectory()) {
  console.error(`audit-report: cartella di build non trovata: ${distDir}. Esegui prima \`npm run build\` o imposta DIST_DIR.`);
  process.exit(2);
}

const sitemapPaths = new Set<string>();
for (const name of SITEMAP_FILES) {
  const xml = await readIfExists(path.join(distDir, name));
  if (xml === null) console.warn(`audit-report: ${name} non trovato, ignorato.`);
  else for (const loc of parseSitemapLocs(xml)) sitemapPaths.add(loc);
}
const redirects = parseRedirects((await readIfExists(path.join(distDir, '_redirects'))) ?? '');
const commercialPaths = CH_PAGES.map((page) => page.path);
const ctx = { sitemapPaths, commercialPaths: new Set(commercialPaths) };

const records = new Map<string, PageRecord>();
for (const file of (await walkHtml(distDir)).sort()) {
  const record = pageRecordFromHtml(await fs.readFile(file, 'utf8'), path.relative(distDir, file), ctx);
  records.set(record.path, record);
}

// Un percorso che è sorgente in `_redirects` risponde 301 qualunque file ci sia in dist
// (di solito un guscio con meta refresh): vale il redirect, non il guscio.
for (const { from, to } of redirects) {
  records.set(from, {
    path: from,
    status: 301,
    redirectTo: to,
    canonical: null,
    title: '',
    description: '',
    h1: [],
    lang: '',
    hreflang: {},
    indexable: false,
    inSitemap: sitemapPaths.has(from),
    jsonLdTypes: [],
    imagesWithoutAlt: 0,
    outLinks: [],
    contextualOutLinks: [],
    commercialLinks: [],
    hasCommercialBlock: false,
  });
}

const audit = buildSiteAudit([...records.values()], {
  commercialPaths,
  assetPaths: await walkAssets(distDir),
  landing: CH_LANDING_PATH,
});
const invariants = checkInvariants(audit, {
  landing: CH_LANDING_PATH,
  hub: CH_HUB_PATH,
  mapped: COMMERCIAL_PATHS.map((entry) => ({ lesson: entry.lesson, servicePath: entry.service.path })),
});

await fs.mkdir(outDir, { recursive: true });
await fs.writeFile(path.join(outDir, 'audit.json'), `${JSON.stringify({ summary: audit.summary, invariants, findings: audit.findings, pages: audit.pages }, null, 1)}\n`);
await fs.writeFile(path.join(outDir, 'audit.csv'), toCsv(audit));
await fs.writeFile(path.join(outDir, 'audit.md'), toMarkdown(audit, new Date().toISOString(), invariants));

console.log(`Audit di ${distDir}`);
console.log(`Report scritto in ${outDir} (audit.json, audit.csv, audit.md)`);
for (const [key, value] of Object.entries(audit.summary)) console.log(`  ${key}: ${value}`);
if (invariants.length > 0) {
  console.error(`\n${invariants.length} violazioni delle invarianti commerciali:`);
  for (const finding of invariants) console.error(`  - ${finding.path} [${finding.code}] ${finding.message}`);
}
if (invariants.length > 0 || (strict && audit.summary.errors > 0)) {
  if (strict && audit.summary.errors > 0) console.error(`\n--strict: ${audit.summary.errors} errori nel report.`);
  process.exitCode = 1;
}

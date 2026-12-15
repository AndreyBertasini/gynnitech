import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// I link di prenotazione si aprono in una scheda nuova: la pagina resta aperta, quindi
// booking_clicked parte anche se GA4 (caricato in idle, fino a ~3 s) non era ancora pronto.

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const sources = walk('src').filter((file) => /\.(astro|tsx|jsx)$/.test(file));

const anchors = sources.flatMap((file) => {
  const text = readFileSync(file, 'utf8');
  // Ogni <a ...> con href={BOOKING_URL} (anche su più righe).
  return [...text.matchAll(/<a\b[^>]*href=\{BOOKING_URL\}[^>]*>/g)].map((match) => ({ file, tag: match[0] }));
});

describe('link di prenotazione', () => {
  it('ce ne sono (il controllo non è vuoto)', () => {
    expect(anchors.length).toBeGreaterThanOrEqual(5);
  });

  it.each(anchors.map((a) => [a.file, a.tag]))('%s apre in una scheda nuova e con rel sicuro', (_file, tag) => {
    expect(tag).toMatch(/target="_blank"/);
    expect(tag).toMatch(/rel="[^"]*\b(noopener|noreferrer)\b[^"]*"/);
  });
});

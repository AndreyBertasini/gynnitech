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

const allFiles = walk('src');
const markup = allFiles.filter((file) => /\.(astro|tsx|jsx|mdx)$/.test(file));

// Un tag <a ...> intero: attributi tra virgolette, espressioni {…} (anche con `>` dentro, come `() => x`) o altro.
const anchorTag = /<a\b(?:"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\}|[^>])*>/g;

const anchors = markup.flatMap((file) => {
  const text = readFileSync(file, 'utf8');
  return [...text.matchAll(anchorTag)]
    .map((match) => match[0])
    .filter((tag) => tag.includes('BOOKING_URL'))
    .map((tag) => ({ file, tag }));
});

describe('link di prenotazione', () => {
  it('ce ne sono (il controllo non è vuoto)', () => {
    expect(anchors.length).toBeGreaterThanOrEqual(5);
  });

  it.each(anchors.map((a) => [a.file, a.tag]))('%s apre in una scheda nuova e con rel sicuro', (_file, tag) => {
    expect(tag).toMatch(/target="_blank"/);
    expect(tag).toMatch(/rel="[^"]*\b(noopener|noreferrer)\b[^"]*"/);
  });

  it('nessun link scrive a mano l\'indirizzo del calendario: passa sempre da BOOKING_URL', () => {
    const offenders = allFiles.filter(
      (file) => !file.endsWith('src/consts.ts') && /tidycal\.com/.test(readFileSync(file, 'utf8')),
    );
    expect(offenders).toEqual([]);
  });

  it('il riconoscimento del clic (tracking.ts) usa lo stesso BOOKING_URL', () => {
    expect(readFileSync('src/lib/tracking.ts', 'utf8')).toMatch(/href\.startsWith\(BOOKING_URL\)/);
  });
});

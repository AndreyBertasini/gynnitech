import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const INDEX = 'src/pages/index.astro';

const read = (file: string) => (existsSync(path.resolve(file)) ? readFileSync(path.resolve(file), 'utf8') : '');

const FORBIDDEN = ['verificabile', 'il migliore', 'unico', 'numero uno', 'clicca qui', 'leggi di più'];

describe('home a doppio percorso', () => {
  it('title e description della home restano identici', () => {
    const index = read(INDEX);
    expect(index).toContain('title="GinnyTech - MarTech, Analytics Engineering, ClickHouse e A/B Testing"');
    expect(index).toContain(
      'description="Corso gratuito di MarTech e Analytics Engineering (SQL, Python, dbt, Kafka, ClickHouse, A/B testing) di Andrii Dyshkantiuk, ClickHouse Certified Developer."',
    );
  });

  it('hero: sottotitolo, due CTA e credenziali con le etichette esatte', () => {
    const index = read(INDEX);
    expect(index).toContain(
      'Formazione tecnica gratuita e consulenza professionale per progettare piattaforme dati e analytics in tempo reale.',
    );
    expect(index).toContain('Esplora il corso gratuito');
    expect(index).toContain('Consulenza ClickHouse');
    expect(index).toContain('ClickHouse Certified Developer (7 novembre 2026)');
    expect(index).toContain('Confluent Data Streaming Engineer (gennaio 2026)');
    expect(index).toContain('CLICKHOUSE_CERTIFICATE_URL');
    expect(index).toContain('CONFLUENT_CERTIFICATE_URL');
    expect(index).toContain('certificato PDF');
    expect(index).toContain('credenziale');
  });

  it('hero: un solo h1 con «e ClickHouse» nello span della visione', () => {
    const index = read(INDEX);
    expect(index.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(index).toContain('Data Engineering, Marketing Analytics');
    expect(index).toMatch(/stellar-vision-title__vision">\s*e ClickHouse\s*</);
    expect(index).toMatch(/<p[^>]*>\s*Dove finiscono i numeri, inizia la visione\s*<\/p>/);
  });

  it('hero: attributi di tracciamento dei due percorsi', () => {
    const index = read(INDEX);
    expect(index).toContain('data-track-location="home-hero"');
    expect(index).toMatch(
      /href="#corsi"[^>]*data-track-event="home_path_click"[^>]*data-track-path="studio"[^>]*data-track-target="\/#corsi"/,
    );
    expect(index).toMatch(
      /data-track-event="home_path_click"[^>]*data-track-path="azienda"[^>]*data-track-target="\/consulenza\/clickhouse\/"/,
    );
  });

  it('dopo la hero vengono subito i corsi, senza la sezione «Per le aziende»', () => {
    const index = read(INDEX);
    const main = index.indexOf('<main id="main-content"');
    const hero = index.indexOf('data-track-location="home-hero"');
    const landingCta = index.indexOf('href={CH_LANDING_PATH}');
    const corsi = index.indexOf('id="corsi"');
    expect(main).toBeGreaterThan(-1);
    expect(hero).toBeGreaterThan(main);
    expect(landingCta).toBeGreaterThan(hero);
    expect(landingCta).toBeLessThan(corsi);
    expect(corsi).toBeLessThan(index.indexOf('</main>'));
    expect(index).not.toContain('BusinessSection');
    expect(index).not.toContain('Per le aziende');
  });

  it('credenziali: sotto i 768 px le voci vanno in colonna e il separatore «·» è nascosto', () => {
    // Misurato in Chromium: la riga «autore · ClickHouse … certificato PDF» è larga 606 px, il contenitore
    // misura 592 px tra 640 e 767 px (720 px da 768): lì il «·» restava appeso a fine riga.
    const index = read('src/styles/home.css');
    const stacked = index.match(
      /@media \(max-width: (\d+)px\)\s*\{\s*\.home-hero-credentials\s*\{[^}]*flex-direction:\s*column;[^}]*\}\s*\.home-hero-credentials__sep\s*\{[^}]*display:\s*none;[^}]*\}/,
    );
    expect(stacked).not.toBeNull();
    expect(Number(stacked![1])).toBeGreaterThanOrEqual(767);
  });

  it('la home inglese è lo specchio di quella italiana', () => {
    const shape = (source: string) => source.match(/<\/?(section|h1|h2|StarField|CourseCard)\b|class="home-[^"]+"|data-track-path="[^"]+"/g);
    expect(shape(read('src/pages/en/index.astro'))).toEqual(shape(read(INDEX)));
    expect(read('src/pages/en/index.astro')).toContain("import '../../styles/home.css'");
  });

  it('nessun superlativo o testo vago nei link, nessun evento su prenotazione o email', () => {
    const text = read(INDEX).toLowerCase();
    for (const word of FORBIDDEN) expect(text, word).not.toMatch(new RegExp(`\\b${word}\\b`));
    expect(text).not.toMatch(/booking_url[^>]*data-track-event|mailto:[^>]*data-track-event/);
  });
});

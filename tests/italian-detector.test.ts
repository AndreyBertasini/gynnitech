import { describe, expect, it } from 'vitest';
import { isItalianBlock, italianSignals } from '../scripts/lib/italian-detector';
import { auditHtml } from '../scripts/lib/seo-page-audit';

// Il paragrafo italiano rimasto per mesi in un articolo inglese (nps-critique): una sola parola
// "sicura" ("un'indagine"), il resto è la forma dell'italiano e qualche "un", "di".
const NPS_PARAGRAPH =
  "Apple non punta a un NPS alto in senso assoluto, ma monitora i trend settimanali per negozio e per dipendente. Un calo improvviso genera un alert e un'indagine, trasformando l'NPS in un sistema di allerta e miglioramento continuo.";

describe('italianSignals: parole', () => {
  it('separa l’elisione italiana ("dell’utente", "un’azienda") e lascia intere le contrazioni inglesi', () => {
    expect(italianSignals("Il valore dell'utente e un'azienda").strong).toEqual(['il', 'dell’', 'un’', 'azienda']);
    expect(italianSignals("It's per-batch: don't count non-null rows, cost per click").strong).toEqual([]);
  });

  it('riconosce i suffissi che in inglese non esistono, ma non i nomi propri', () => {
    expect(italianSignals('registrazioni possibilità attualmente formalizzazione').strong).toHaveLength(4);
    expect(italianSignals('Roberto Clemente, Dell Technologies, AI 2027, CI/CD').strong).toEqual([]);
  });

  it('prende le parole viste davvero negli errori di traduzione', () => {
    expect(italianSignals('Observabilita per agenti AI: Log utili, non registrazioni infinite').strong).toEqual([
      'agenti',
      'utili',
      'registrazioni',
    ]);
    expect(italianSignals('Caso reale: apple e l’NPS').strong).toEqual(['caso', 'reale']);
    expect(italianSignals('Copertina articolo: Hello').strong).toEqual(['copertina', 'articolo']);
  });

  it('non tocca l’inglese tecnico', () => {
    expect(italianSignals('Cost per click, per-event batches and non-null columns in a CI pipeline').strong).toEqual([]);
  });
});

describe('isItalianBlock', () => {
  it('trova il paragrafo italiano che le parole sicure non bastano a segnalare (forma + "un", "di")', () => {
    expect(italianSignals(NPS_PARAGRAPH).strong).toEqual(['un’']);
    expect(isItalianBlock(NPS_PARAGRAPH)).toBe(true);
  });

  it('trova un paragrafo italiano con molte parole funzionali', () => {
    expect(isItalianBlock('Questo è il modello della pipeline dei dati, che viene usato anche nella lezione sul corso.')).toBe(true);
  });

  it('lascia stare l’inglese, anche con sigle, nomi e liste di città italiane', () => {
    expect(isItalianBlock('The pipeline writes rows to ClickHouse per batch, not per event, and the dashboard reads them every minute.')).toBe(false);
    expect(isItalianBlock('Cost per click, cost per lead, cost per acquisition and revenue per user are the four numbers to track.')).toBe(false);
    expect(isItalianBlock('Offices in Milano, Torino, Bologna, Napoli, Palermo, Genova, Verona, Venezia, Firenze, Roma, Bari and Pisa.')).toBe(false);
  });

  it('non decide sulle righe brevi', () => {
    expect(isItalianBlock('Caso reale: apple e l’NPS')).toBe(false);
  });
});

const page = (lang: string, head: string, body: string) =>
  auditHtml(`<!doctype html><html lang="${lang}"><head><title>T</title>${head}</head><body>${body}</body></html>`, 'en/x/index.html');

describe('auditHtml: testi che il gate sulla lingua deve vedere', () => {
  const html = page(
    'en',
    `<meta name="description" content="d">
     <meta property="og:image:alt" content="Copertina articolo: Hello">
     <meta property="og:image" content="https://ginnytech.it/a.png">
     <script type="application/ld+json">${JSON.stringify({
       '@context': 'https://schema.org',
       '@type': 'Organization',
       name: 'GinnyTech',
       description: 'GinnyTech è la piattaforma per imparare',
       url: 'https://ginnytech.it',
       inLanguage: 'en',
       dateModified: '2026-01-01',
       knowsAbout: ['SQL', 'Analisi dati'],
     })}</script>`,
    `<nav aria-label="Menu principale"><a href="/en/">Home</a></nav>
     <main>
       <h1>Title</h1>
       <h2>Caso reale</h2>
       <p>An English paragraph with <a href="/x">a link</a> inside it.</p>
       <p lang="it">Questo è un paragrafo italiano marcato come tale.</p>
       <p>Quote: <span lang="it">Il modello della pipeline dei dati</span> stays in Italian.</p>
       <ul><li>First <ul><li>nested item</li></ul></li></ul>
       <img alt="Copertina articolo: X" src="/a.png">
       <pre><code>SELECT il FROM dati</code></pre>
     </main>`,
  );

  it('legge i testi del JSON-LD, senza tipi, URL, date e codici lingua', () => {
    expect(html.jsonLdText).toEqual(['GinnyTech', 'GinnyTech è la piattaforma per imparare', 'SQL', 'Analisi dati']);
  });

  it('legge alt, aria-label e meta social, ma non gli URL', () => {
    expect(html.attrText).toEqual(['Copertina articolo: Hello', 'Menu principale', 'Copertina articolo: X']);
  });

  it('divide il corpo in blocchi, senza duplicare i nidificati né il testo marcato lang="it"', () => {
    expect(html.blocks.map((b) => `${b.tag}: ${b.text}`)).toEqual([
      'h1: Title',
      'h2: Caso reale',
      'p: An English paragraph with a link inside it.',
      'p: Quote: stays in Italian.',
      'li: First',
      'li: nested item',
    ]);
  });

  it('il testo marcato lang="it" non conta nemmeno nel corpo intero', () => {
    expect(italianSignals(html.proseText).strong).toEqual(['caso', 'reale']);
    expect(html.proseText).not.toContain('Il modello della pipeline');
  });
});

describe('auditHtml: pagine italiane', () => {
  it('non scambia per straniero il testo della propria lingua', () => {
    const it = page('it', '', '<main><p lang="it-IT">Una frase italiana.</p><p lang="en">An English quote.</p></main>');
    expect(it.blocks.map((b) => b.text)).toEqual(['Una frase italiana.']);
  });
});

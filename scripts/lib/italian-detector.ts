/**
 * Segnale "testo italiano" per le pagine /en/.
 *
 * Tre livelli, dal più sicuro al più debole:
 *  - STRONG: parole che in inglese non esistono (articoli, preposizioni articolate, avverbi,
 *    le intestazioni dei modelli di lezione e le parole viste davvero in errori di traduzione).
 *    Una sola basta a dire "qui c'è italiano" in una stringa breve (title, H1, alt, JSON-LD).
 *  - suffissi: -zione/-zioni, -tà e gli avverbi in -mente non hanno equivalenti inglesi.
 *  - WEAK: parole funzionali italiane che esistono anche in inglese come nomi, sigle o prestiti
 *    ("per" cent, "non"-null, "UN"). Contano solo in massa, dentro un paragrafo.
 *
 * Niente "come", "con", "per", "non", "data", "italiano": falsi positivi (il selettore di lingua
 * mostra "Italiano"). Una citazione italiana legittima va marcata con lang="it": il gate la salta.
 */
const STRONG = new Set([
  'il', 'lo', 'gli', 'della', 'delle', 'degli', 'dello', 'nella', 'nelle', 'negli', 'nello',
  'alla', 'alle', 'agli', 'allo', 'dalla', 'dalle', 'dagli', 'sulla', 'sulle', 'sugli',
  // Articolo elisio: conta solo con l'apostrofo ("dell'utente"), perché "Dell" è anche un marchio.
  'dell’', 'nell’', 'sull’', 'dall’', 'quell’', 'un’',
  'questo', 'questa', 'questi', 'queste', 'quello', 'quella', 'quindi', 'perché', 'perchè', 'anche',
  'sono', 'essere', 'viene', 'vengono', 'hanno', 'però', 'più', 'già', 'cioè', 'ogni', 'molto',
  'quando', 'dove', 'mentre', 'oppure', 'senza', 'tra', 'fra', 'cosa', 'ancora', 'sempre', 'dati',
  'lezione', 'lezioni', 'esempio', 'corso', 'modulo', 'articolo', 'articoli', 'riepilogo', 'ipotesi',
  'azione', 'decisione', 'risultato', 'utenti', 'cliente', 'clienti', 'vendite', 'scopri', 'leggi',
  // Funzionali e avverbi.
  'è', 'può', 'così', 'ciò', 'perciò', 'inoltre', 'tuttavia', 'infatti', 'invece', 'oltre', 'quale', 'quali',
  'dopo', 'siamo', 'abbiamo', 'possiamo', 'dobbiamo', 'vogliamo', 'puoi', 'potete', 'meglio',
  'peggio', 'nostro', 'nostra', 'nostri', 'nostre', 'tutti', 'tutte', 'pochi', 'troppo',
  'abbastanza', 'soltanto', 'soprattutto', 'spesso', 'allora',
  // Intestazioni dei modelli di lezione e di articolo.
  'caso', 'casi', 'reale', 'reali', 'pratico', 'pratica', 'problema', 'problemi', 'soluzione', 'soluzioni',
  'errore', 'errori', 'sintesi', 'conclusioni', 'domande', 'risposte', 'consigli', 'passaggi', 'obiettivo',
  'obiettivi', 'strumenti', 'metodo', 'metodi', 'modello', 'modelli', 'svolto', 'tipici', 'difficile',
  'frequenti', 'prossimi', 'approfondire', 'funziona', 'punti', 'chiave', 'guida',
  // Parole viste in errori di traduzione e nei testi del sito.
  'agenti', 'utili', 'registrazioni', 'osservabilità', 'osservabilita', 'copertina', 'piattaforma',
  'imparare', 'esperto', 'esperienza', 'fondatore', 'formazione', 'gratuito', 'gratuita', 'aziende',
  'azienda', 'analisi', 'ufficiale', 'esame', 'modellazione', 'accreditamento', 'certificazione',
]);

/**
 * Parole italiane che esistono anche in inglese come sigla o nome ("UN", "Arduino Uno", "Di"):
 * da sole non provano nulla, ma in un paragrafo che ha già la forma dell'italiano lo confermano.
 * Fuori "per", "non", "con": in inglese tecnico sono ovunque ("cost per click", "non-null").
 */
const WEAK = new Set(['un', 'una', 'uno', 'di', 'che', 'del', 'dei', 'nel', 'nei', 'sul', 'sui', 'dal', 'dai']);

// -zione/-zioni e -tà ("registrazioni", "possibilità"): in inglese non esistono. Gli avverbi in
// -mente ("attualmente") vogliono almeno 5 lettere prima, per non colpire nomi come "Clemente".
const SUFFIX = /^(?:\p{L}{2,}(?:zione|zioni|tà)|\p{L}{5,}mente)$/u;

// L'elisione italiana ("dell'utente", "un'azienda") incolla l'articolo alla parola: la separo
// così che "dell’" e "un’" contino come parole. Le contrazioni inglesi ("don't", "it's") restano intere.
const ELISION = /\b(dell|nell|sull|dall|quell|un)['’](?=\p{L})/gu;
const ELIDED = /^(?:dell|nell|sull|dall|quell|un)’$/;

const tokens = (text: string) =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(ELISION, '$1’ ')
    .match(/[\p{L}’']+/gu) ?? [];

export const italianSignals = (text: string) => {
  const words = tokens(text);
  // L'apostrofo finale è una virgoletta ("‘perché’"), tranne nell'articolo elisio.
  const clean = words.map((w) => (ELIDED.test(w) ? w : w.replace(/[’']$/, '')));
  const strong = clean.filter((w) => STRONG.has(w) || SUFFIX.test(w));
  const weak = clean.filter((w) => WEAK.has(w));
  return { strong, weak, words: words.length, ratio: words.length ? strong.length / words.length : 0 };
};

/**
 * Un paragrafo (p, li, cella, citazione) che è italiano pur dentro una pagina inglese.
 * Serve perché il controllo sull'intera pagina diluisce un solo paragrafo nel resto del testo.
 *
 * Due strade. (a) Parole italiane sicure: almeno 3 e il 12% del blocco. (b) La forma: l'italiano
 * finisce in -i/-o quasi una parola su due (45-55%), l'inglese di rado (misurato sul sito:
 * 15.630 blocchi inglesi, il massimo con 10+ parole è 0,27; un paragrafo italiano vero 0,50).
 * La forma da sola colpirebbe un elenco di città italiane: per questo vuole anche 2 parole
 * italiane, sicure o deboli ("un", "di"). Sotto le 10 parole lunghe non decide.
 */
export const isItalianBlock = (text: string) => {
  const { strong, weak, words, ratio } = italianSignals(text);
  if (words < 8) return false;
  if (strong.length >= 3 && ratio >= 0.12) return true;
  const long = tokens(text).filter((w) => w.length >= 4);
  const shaped = long.filter((w) => /[io]$/.test(w)).length;
  return long.length >= 10 && shaped / long.length >= 0.4 && strong.length + weak.length >= 2;
};

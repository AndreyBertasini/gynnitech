/** Oltre questa lunghezza Google taglia il titolo nei risultati. */
export const MAX_TITLE_LENGTH = 65;

/** Aggiunge il suffisso (nome del sito o del modulo) solo se il titolo completo resta leggibile. */
export const titleWithSuffix = (title: string, suffix: string | undefined, separator = ' | ') => {
  if (!suffix) return title;
  const full = `${title}${separator}${suffix}`;
  return full.length <= MAX_TITLE_LENGTH ? full : title;
};

export const MAX_DESCRIPTION_LENGTH = 160;

/** Meta description: fino a 160 caratteri, tagliata a fine frase quando si può, altrimenti a fine parola. */
export const metaDescription = (text: string) => {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= MAX_DESCRIPTION_LENGTH) return clean;
  const head = clean.slice(0, MAX_DESCRIPTION_LENGTH);
  const sentence = Math.max(head.lastIndexOf('. '), head.lastIndexOf('? '), head.lastIndexOf('! '));
  if (sentence >= 80) return head.slice(0, sentence + 1);
  return `${head.slice(0, head.lastIndexOf(' ')).replace(/[\s,;:(–—-]+$/, '')}…`;
};

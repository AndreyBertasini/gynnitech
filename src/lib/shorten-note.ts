/**
 * Accorcia la nota del form di contatto finché `fits(nota)` è vero.
 *
 * Il mailto non deve superare ~1800 caratteri (molti client email troncano i link più lunghi).
 * Si taglia per punti di codice, non per unità UTF-16: tagliare a metà una coppia surrogata
 * (un'emoji) lascia una unità isolata e `encodeURIComponent` lancia un URIError, quindi
 * l'invio non aprirebbe nessuna email.
 */
export function shortenNoteToFit(note: string, fits: (note: string) => boolean, step = 50): string {
  const cut = Math.max(1, Math.floor(step) || 1); // un passo nullo o negativo non deve far ciclare
  let chars = Array.from(note);
  let current = note;
  while (chars.length > 0 && !fits(current)) {
    chars = chars.slice(0, Math.max(0, chars.length - cut));
    current = chars.join('');
  }
  return current;
}

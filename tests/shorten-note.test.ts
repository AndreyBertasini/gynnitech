import { describe, expect, it } from 'vitest';
import { shortenNoteToFit } from '../src/lib/shorten-note';

// Stessa forma del form: un mailto con la nota codificata in percentuale.
const buildHref = (note: string) => `mailto:x@example.com?body=${encodeURIComponent(`Contesto:\n${note || '(da completare)'}`)}`;
const fits = (note: string) => buildHref(note).length <= 1800;

describe('shortenNoteToFit', () => {
  it('lascia intatta una nota che sta già nel limite', () => {
    expect(shortenNoteToFit('Una nota breve', fits)).toBe('Una nota breve');
  });

  it('accorcia una nota di solo ASCII fino a farla stare', () => {
    const out = shortenNoteToFit('a'.repeat(5000), fits);
    expect(fits(out)).toBe(true);
    // Si toglie il minimo: con 1800 caratteri di link restano circa 1750 caratteri di nota (a passi di 50).
    expect(out.length).toBeGreaterThan(1700);
    expect(out.length).toBeLessThan(5000);
  });

  it('non spezza mai una coppia surrogata, qualunque sia lo spostamento del taglio', () => {
    // Il taglio è di 50 unità UTF-16 (pari): con un numero dispari di caratteri semplici dopo le emoji
    // cade sempre a metà di una coppia (con il vecchio `slice` per unità lanciava un URIError).
    for (let suffix = 0; suffix < 4; suffix++) {
      const note = '😀'.repeat(400) + 'x'.repeat(suffix);
      const out = shortenNoteToFit(note, fits);
      expect(() => encodeURIComponent(out), `suffisso ${suffix}`).not.toThrow();
      expect(fits(out)).toBe(true);
      expect(Array.from(out).every((c) => c === 'x' || c === '😀')).toBe(true);
      // Non basta che il risultato sia valido: deve restare la parte utile della nota, non una stringa vuota.
      // Ogni emoji occupa 12 caratteri nel link: con il limite di 1800 ne restano circa 100.
      expect(Array.from(out).length, `suffisso ${suffix}`).toBeGreaterThanOrEqual(90);
    }
  });

  it('con caratteri accentati e emoji miste il risultato è sempre codificabile', () => {
    const note = 'perché è già così 🚀 '.repeat(200);
    const out = shortenNoteToFit(note, fits);
    expect(() => encodeURIComponent(out)).not.toThrow();
    expect(fits(out)).toBe(true);
    expect(Array.from(out).length).toBeGreaterThanOrEqual(400);
  });

  it('se nemmeno la nota vuota sta nel limite restituisce la nota vuota senza ciclare', () => {
    expect(shortenNoteToFit('abc', () => false)).toBe('');
  });

  it('un passo nullo, negativo o non numerico non fa ciclare', () => {
    for (const step of [0, -5, Number.NaN]) {
      const out = shortenNoteToFit('a'.repeat(3000), fits, step);
      expect(fits(out)).toBe(true);
    }
  });

  it('la stringa vuota resta vuota', () => {
    expect(shortenNoteToFit('', fits)).toBe('');
  });
});

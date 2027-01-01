import { describe, expect, test } from 'vitest';
import { metaDescription, titleWithSuffix } from '../src/lib/page-title';

describe('titleWithSuffix', () => {
  test('tiene il suffisso quando il titolo è corto', () => {
    expect(titleWithSuffix('Retention', 'Metriche', ' - ')).toBe('Retention - Metriche');
  });
  test('toglie il suffisso quando il titolo completo supera 65 caratteri', () => {
    const title = 'Kafka Connect: source, sink, Debezium CDC e Schema Registry';
    expect(titleWithSuffix(title, 'Kafka e streaming di eventi', ' - ')).toBe(title);
  });
  test('senza suffisso restituisce il titolo', () => {
    expect(titleWithSuffix('Retention', undefined)).toBe('Retention');
  });
});

describe('metaDescription', () => {
  test('lascia intatte le descrizioni corte', () => {
    expect(metaDescription('Breve descrizione.')).toBe('Breve descrizione.');
  });
  test('taglia a fine frase quando la frase è abbastanza lunga', () => {
    const first = `${'parola '.repeat(14).trim()}.`;
    expect(metaDescription(`${first} ${'altro '.repeat(20)}`)).toBe(first);
  });
  test('altrimenti taglia a fine parola, senza superare il limite', () => {
    const out = metaDescription('parola, '.repeat(40));
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith('parola…')).toBe(true);
  });
});

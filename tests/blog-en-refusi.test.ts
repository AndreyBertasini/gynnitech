import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Due difetti arrivati in produzione nei post inglesi:
// - un trova-e-sostituisci sugli acronimi: "guardrAIl", "emAIls", "cAPItal", "aveRAGe";
// - l'intero paragrafo conclusivo finito dentro il titolo ("## The point the scorecard is…").
const DIR = join(process.cwd(), 'src/content/blog-en');
const BROKEN_WORD = /[A-Za-z]*(?:[a-z](?:AI|RAG|API|ROI)|(?:AI|RAG|API|ROI)[a-z])[A-Za-z]*/g;
const REAL_WORDS = new Set(['OpenAI', 'xAI', 'GenAI', 'AIs', 'AIOps', 'APIs', 'ROIs', 'RAGs', 'iROAS']);
const MAX_HEADING_WORDS = 20;

const published = readdirSync(DIR)
  .filter((file) => file.endsWith('.mdx'))
  .map((file) => ({ file, raw: readFileSync(join(DIR, file), 'utf8') }))
  .filter(({ raw }) => /^translationReviewed:\s*true/m.test(raw.split('---')[1] ?? ''));

describe('post inglesi pubblicati: refusi meccanici', () => {
  it('trova i post da controllare', () => {
    expect(published.length).toBeGreaterThan(50);
  });

  it('non contiene parole spezzate da un acronimo messo in maiuscolo', () => {
    const broken = published.flatMap(({ file, raw }) =>
      (raw.replace(/https?:\/\/\S+/g, '').match(BROKEN_WORD) ?? [])
        .filter((word) => !REAL_WORDS.has(word))
        .map((word) => `${file}: ${word}`),
    );
    expect(broken).toEqual([]);
  });

  it('non ha un paragrafo dentro un titolo', () => {
    const long = published.flatMap(({ file, raw }) =>
      (raw.replace(/^```[\s\S]*?^```/gm, '').match(/^#{1,6} +.+$/gm) ?? [])
        .filter((heading) => heading.trim().split(/\s+/).length > MAX_HEADING_WORDS)
        .map((heading) => `${file}: ${heading.slice(0, 80)}`),
    );
    expect(long).toEqual([]);
  });
});

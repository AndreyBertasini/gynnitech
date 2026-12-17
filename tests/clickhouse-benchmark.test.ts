import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { benchmarkFor, tables } from '../src/lib/clickhouse-benchmark';

const script = readFileSync('benchmarks/clickhouse-orderby/run.py', 'utf8');

describe('Benchmark ClickHouse', () => {
  const { filters, format } = benchmarkFor('it');
  const english = benchmarkFor('en');

  it('usa i filtri dello script e le misure di entrambe le tabelle', () => {
    expect(new Set(filters.map(filter => filter.slug)).size).toBe(filters.length);
    for (const { key, sql } of filters) {
      expect(script).toContain(`"${key}": "SELECT count(), sum(value) FROM {t} WHERE ${sql}"`);
      for (const table of tables) {
        expect(table.queries[key].rows_read).toBeGreaterThan(0);
        expect(table.queries[key].median_ms).toBeGreaterThan(0);
      }
    }
  });

  it('mantiene identici i filtri e localizza numeri e spiegazioni', () => {
    expect(format(10000.5)).toBe('10.000,5');
    expect(english.format(10000.5)).toBe('10,000.5');
    for (const [i, { slug, sql, key, label, note }] of filters.entries()) {
      const match = english.filters[i];
      expect(match).toMatchObject({ slug, sql, key });
      expect(match.label).not.toBe(label);
      for (const { queries } of tables) {
        expect(note).toContain(format(queries[key].median_ms) + ' ms');
        expect(match.note).toContain(english.format(queries[key].median_ms) + ' ms');
      }
    }
  });
});

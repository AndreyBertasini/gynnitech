import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CH_PAGES } from '../src/lib/clickhouse-hub';
import { CH_EN_PAGES } from '../src/lib/ch-lang';
import { EN_STATIC_PAGES } from '../src/lib/i18n-rules';
import { MIN_MENTIONS, isAboutClickHouse, nextStepTool } from '../src/lib/next-step';
import { sanitizeParams } from '../src/lib/tracking';

describe('blocco «passo successivo»', () => {
  it('compare solo sui testi che parlano davvero di ClickHouse', () => {
    expect(isAboutClickHouse(undefined)).toBe(false);
    expect(isAboutClickHouse('ClickHouse '.repeat(MIN_MENTIONS - 1))).toBe(false);
    expect(isAboutClickHouse('ClickHouse '.repeat(MIN_MENTIONS))).toBe(true);
    expect(isAboutClickHouse('dbt', 'dbt-clickhouse-modelli-incrementali')).toBe(true);
  });

  it('propone il conto dei costi a chi sta ancora scegliendo, il controllo a chi ha già un cluster', () => {
    expect(nextStepTool('clickhouse-vs-bigquery-costi')).toBe('costi');
    expect(nextStepTool('quando-non-usare-clickhouse')).toBe('costi');
    expect(nextStepTool('ottimizzare-query-clickhouse')).toBe('health-check');
  });

  it('il click porta solo sezione e percorso interno', () => {
    expect(sanitizeParams('next_step_click', { location: 'articolo', target: '/clickhouse/costi/', email: 'a@b.it' })).toEqual({
      location: 'articolo',
      target: '/clickhouse/costi/',
    });
  });

  it('progetti ed esempio di audit esistono in entrambe le lingue, con file e registro', () => {
    for (const it of ['/clickhouse/progetti/', '/clickhouse/esempio-audit/']) {
      const pair = EN_STATIC_PAGES.find((p) => p.it === it);
      expect(pair, it).toBeDefined();
      expect(fs.existsSync(path.resolve(pair!.source))).toBe(true);
      expect(CH_PAGES.some((p) => p.path === it)).toBe(true);
      expect(CH_EN_PAGES.some((p) => p.path === pair!.en)).toBe(true);
    }
  });
});

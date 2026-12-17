import { describe, expect, it } from 'vitest';
import { EXAMPLE_INPUTS, estimate } from '../src/lib/clickhouse-cost';

const base = { ...EXAMPLE_INPUTS, monthlyGrowthPct: 0, retentionDays: 30, rawGbPerDay: 100, initialRawGb: 0 };

describe('clickhouse cost model', () => {
  it('limita il volume alla retention e applica compressione e copie', () => {
    const r = estimate({ ...base, compression: { prudent: 5, base: 10, optimistic: 20 }, storageCopies: 2 });
    // 100 GB/giorno × 30 giorni = 3000 GB; base: 3000/10/1000 TB × 2 copie = 0,6 TB
    expect(r.months[11].storedRawGb).toBeCloseTo(3000, 5);
    expect(r.months[11].storedCompressedTb.base).toBeCloseTo(0.6, 5);
    expect(r.months[11].storedCompressedTb.prudent).toBeGreaterThan(r.months[11].storedCompressedTb.optimistic);
  });

  it('con retention i dati iniziali scadono e il volume non supera la finestra', () => {
    const r = estimate({ ...base, initialRawGb: 100000, retentionDays: 30, rawGbPerDay: 100 });
    expect(r.months[11].storedRawGb).toBeCloseTo(3000, 5);
  });

  it('self-hosted: i nodi crescono con il volume compresso', () => {
    const r = estimate({ ...base, selfNodes: 1, selfNodeCapacityTb: 0.1, compression: { prudent: 2, base: 5, optimistic: 10 } });
    expect(r.selfNodesMonth12.prudent).toBeGreaterThan(r.selfNodesMonth12.optimistic);
    expect(r.selfHostedYear1.prudent).toBeGreaterThan(r.selfHostedYear1.optimistic);
  });

  it('lo scenario prudente costa di più dell\'ottimistico', () => {
    const r = estimate(base);
    expect(r.cloudYear1.prudent).toBeGreaterThan(r.cloudYear1.optimistic);
  });

  it('calcola il calcolo cloud su 730 ore e quota attiva', () => {
    const r = estimate({ ...base, storagePricePerTbMonth: 0, computeUnits: 2, computePricePerUnitHour: 1, computeActiveShare: 0.5 });
    expect(r.cloudMonth12.base).toBeCloseTo(2 * 1 * 730 * 0.5, 5);
  });

  it('gestisce input negativi o non numerici senza NaN', () => {
    const r = estimate({ ...base, rawGbPerDay: -5, computeUnits: Number.NaN });
    expect(Number.isFinite(r.cloudYear1.base)).toBe(true);
  });

  it('calcola il costo di migrazione e riporta le ipotesi', () => {
    const r = estimate({ ...base, migrationPersonDays: 10, migrationDayRate: 400 });
    expect(r.migrationOneOff).toBe(4000);
    expect(r.assumptions.length).toBeGreaterThanOrEqual(5);
  });
});

describe('finestra di conservazione con volumi variabili', () => {
  it('somma i giorni effettivi di ogni mese e fa scadere il volume iniziale', () => {
    const { months } = estimate({ ...base, initialRawGb: 200, retentionDays: 45, monthlyGrowthPct: 10 });
    expect(months[0].storedRawGb).toBeCloseTo(3200);
    expect(months[1].storedRawGb).toBeCloseTo(15 * 100 + 30 * 110);
    expect(months[2].storedRawGb).toBeCloseTo(15 * 110 + 30 * 121);
  });
  it('conserva lo storico senza nuovi ingressi fino alla scadenza', () => {
    const r = estimate({ ...base, initialRawGb: 750, rawGbPerDay: 0, retentionDays: 60 });
    expect(r.months[0].storedRawGb).toBe(750);
    expect(r.months[1].storedRawGb).toBe(0);
  });
  it('mantiene tutti i dati con durata zero e riconcilia la serie mensile con il totale', () => {
    const r = estimate({ ...base, initialRawGb: 700, retentionDays: 0 });
    expect(r.months[11].storedRawGb).toBe(36700);
    expect(r.monthlyCosts.reduce((s, m) => s + m.cloud.base, 0)).toBeCloseTo(r.cloudYear1.base);
    expect(r.monthlyCosts.reduce((s, m) => s + m.self.prudent, 0)).toBeCloseTo(r.selfHostedYear1.prudent);
  });
});

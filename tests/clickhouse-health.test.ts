import { describe, expect, it } from 'vitest';
import { analyze, hasRecognisedData, parseRows } from '../src/lib/clickhouse-health';

const j = (o: object) => JSON.stringify(o);

describe('clickhouse health check', () => {
  it('ignora righe non JSON e le conta', () => {
    const { rows, skipped } = parseRows(`${j({ section: 'merges' })}\nnon json\n\n{rotto`);
    expect(rows).toHaveLength(1);
    expect(skipped).toBe(2);
  });

  it('segnala come critiche le troppe parti per partizione', () => {
    const f = analyze(j({ section: 'parts', database: 'd', table: 't', parts: 400, partitions: 2, max_parts_per_partition: 350, rows: 1e6, bytes_compressed: 4e9, bytes_uncompressed: 2e10 }));
    expect(f[0].severity).toBe('critico');
    expect(f[0].area).toBe('parti');
  });

  it('segnala partizioni numerose e compressione bassa', () => {
    const f = analyze(j({ section: 'parts', database: 'd', table: 'big', parts: 10, partitions: 1500, max_parts_per_partition: 2, rows: 1e9, bytes_compressed: 2e9, bytes_uncompressed: 3e9 }));
    expect(f.map((x) => x.area)).toEqual(expect.arrayContaining(['partizioni', 'compressione']));
  });

  it('riconosce mutazioni fallite come critiche', () => {
    const f = analyze(j({ section: 'mutations', pending: 2, oldest_age_seconds: 10, failing: 1 }));
    expect(f[0]).toMatchObject({ severity: 'critico', area: 'mutazioni' });
  });

  it('non segnala nulla su un sistema sano ma lo dice con cautela', () => {
    const f = analyze(
      [
        j({ section: 'parts', database: 'd', table: 't', parts: 10, partitions: 5, max_parts_per_partition: 3, rows: 1e6, bytes_compressed: 5e8, bytes_uncompressed: 4e9 }),
        j({ section: 'merges', running: 0, max_elapsed_seconds: 0 }),
        j({ section: 'mutations', pending: 0, oldest_age_seconds: 0, failing: 0 }),
      ].join('\n'),
    );
    expect(f).toHaveLength(1);
    expect(f[0].title).toMatch(/Nessuna anomalia/);
    expect(f[0].detail).toMatch(/Non significa/);
  });

  it('input vuoto o irriconoscibile produce un avviso', () => {
    expect(analyze('')[0].area).toBe('input');
    expect(analyze('{"foo":1}')[0].title).toMatch(/Nessun dato riconosciuto/);
  });
});

describe('clickhouse health check: casi limite', () => {
  it('righe con sezione sconosciuta non producono un falso "nessuna anomalia"', () => {
    expect(analyze('{"section":"version","v":"26.1"}')[0].title).toMatch(/Nessun dato riconosciuto/);
  });

  it('mutazioni fallite e vecchie compaiono entrambe', () => {
    const f = analyze('{"section":"mutations","pending":3,"oldest_age_seconds":9000,"failing":1}');
    expect(f.filter((x) => x.area === 'mutazioni')).toHaveLength(2);
  });
});

describe('clickhouse health check: dati riconosciuti (analisi riuscita)', () => {
  const withAnomalies = j({ section: 'mutations', pending: 2, oldest_age_seconds: 10, failing: 1 });
  const noAnomalies = j({ section: 'merges', running: 1, max_elapsed_seconds: 30 });

  it('input vuoto o fatto di soli spazi: non riconosciuto', () => {
    expect(hasRecognisedData('')).toBe(false);
    expect(hasRecognisedData('  \n\t \r\n')).toBe(false);
  });

  it('testo non JSON: non riconosciuto', () => {
    expect(hasRecognisedData('SELECT 1')).toBe(false);
    expect(hasRecognisedData('non json\n{rotto\n[1,2]')).toBe(false);
  });

  it('JSON valido ma senza una sezione nota: non riconosciuto', () => {
    expect(hasRecognisedData('{"foo":1}')).toBe(false);
    expect(hasRecognisedData('{"section":"version","v":"26.1"}')).toBe(false);
  });

  it('input valido con anomalie: riconosciuto', () => {
    expect(hasRecognisedData(withAnomalies)).toBe(true);
    expect(analyze(withAnomalies).some((f) => f.severity !== 'info')).toBe(true);
  });

  it('input valido senza anomalie: è un\'analisi riuscita, riconosciuto', () => {
    expect(hasRecognisedData(noAnomalies)).toBe(true);
    expect(analyze(noAnomalies)[0].title).toMatch(/Nessuna anomalia/);
  });

  it('una riga riconosciuta tra righe di rumore basta', () => {
    expect(hasRecognisedData(`intestazione\n${noAnomalies}\n{rotto`)).toBe(true);
  });

  it('coincide con la scheda «Nessun dato riconosciuto» di analyze, per ogni caso', () => {
    for (const text of ['', 'SELECT 1', '{"foo":1}', '{"section":"version"}', withAnomalies, noAnomalies]) {
      const failed = analyze(text).some((f) => /Nessun dato riconosciuto/.test(f.title));
      expect(hasRecognisedData(text), JSON.stringify(text)).toBe(!failed);
    }
  });
});

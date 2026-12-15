/**
 * Scrive docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv dalla mappa lezione → servizio
 * (src/lib/commercial-paths.ts). Il test tests/commercial-paths.test.ts verifica che il
 * file resti allineato: dopo ogni modifica alla mappa esegui `npm run docs:linking-map`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMERCIAL_PATHS, commercialMapCsv } from '../src/lib/commercial-paths';

const target = fileURLToPath(new URL('../docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv', import.meta.url));

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, commercialMapCsv(), 'utf8');
console.log(`INTERNAL_LINKING_MAP.csv scritto: ${COMMERCIAL_PATHS.length} voci.`);

/**
 * Analisi euristica dell'output di public/downloads/clickhouse-health-check.sql.
 * Le soglie sono criteri di questo strumento, NON limiti di ClickHouse: i limiti reali
 * (es. parts_to_throw_insert) vanno letti sul proprio server in system.merge_tree_settings.
 * Funzione pura: gira nel browser, nessun dato lascia il computer.
 */
export type Severity = 'critico' | 'attenzione' | 'info';

/** Lingua dei testi del report. Gli identificatori (severity, area) restano uguali nelle due lingue. */
export type HealthLang = 'it' | 'en';

export type Finding = {
  severity: Severity;
  area: 'parti' | 'partizioni' | 'compressione' | 'merge' | 'mutazioni' | 'query' | 'input';
  title: string;
  detail: string;
  action: string;
};

export const THRESHOLDS = {
  /** Parti attive nella partizione più affollata. */
  partsPerPartitionWarn: 100,
  partsPerPartitionCritical: 300,
  /** Partizioni per tabella. */
  partitionsWarn: 200,
  partitionsCritical: 1000,
  /** Parti piccole: dimensione media compressa sotto questa soglia con almeno minPartsSmall parti. */
  smallPartBytes: 1_000_000,
  minPartsSmall: 50,
  /** Rapporto non compresso / compresso sotto cui una tabella grande merita un controllo dei tipi e dei codec. */
  lowCompressionRatio: 2,
  lowCompressionMinBytes: 1_000_000_000,
  mergeLongSeconds: 3600,
  mutationOldSeconds: 3600,
  queryP95Ms: 5000,
  queryMemoryBytes: 10_000_000_000,
  /** Righe lette per riga restituita: sopra, la query probabilmente non sfrutta la chiave di ordinamento. */
  scanRatio: 1_000_000,
};

type Row = Record<string, unknown>;
const num = (v: unknown) => (typeof v === 'number' ? v : Number(v ?? 0)) || 0;

export const parseRows = (text: string): { rows: Row[]; skipped: number } => {
  const rows: Row[] = [];
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (!line.startsWith('{')) {
      skipped += 1;
      continue;
    }
    try {
      const parsed = JSON.parse(line);
      if (parsed && typeof parsed === 'object') rows.push(parsed as Row);
      else skipped += 1;
    } catch {
      skipped += 1;
    }
  }
  return { rows, skipped };
};

export const formatBytes = (bytes: number, lang: HealthLang = 'it') => {
  const format = (value: number, maximumFractionDigits: number) =>
    value.toLocaleString(lang === 'en' ? 'en-GB' : 'it-IT', { maximumFractionDigits });
  if (bytes >= 1e12) return `${format(bytes / 1e12, 2)} TB`;
  if (bytes >= 1e9) return `${format(bytes / 1e9, 2)} GB`;
  if (bytes >= 1e6) return `${format(bytes / 1e6, 1)} MB`;
  if (bytes >= 1e3) return `${format(bytes / 1e3, 1)} KB`;
  return `${bytes} B`;
};

// JSONEachRow può serializzare i contatori UInt64 come stringhe decimali.
const metric = (v: unknown) =>
  (typeof v === 'number' || (typeof v === 'string' && /^\d+(?:\.\d+)?$/.test(v))) &&
  Number.isFinite(Number(v)) && Number(v) >= 0;
const identifier = (v: unknown) => typeof v === 'string' && v.trim().length > 0;
const recognisedRows = (rows: Row[]) => rows.filter((r) => {
  const has = (...fields: string[]) => fields.every((key) => metric(r[key]));
  switch (r.section) {
    case 'parts':
      return identifier(r.database) && identifier(r.table) &&
        has('parts', 'partitions', 'max_parts_per_partition', 'bytes_compressed', 'bytes_uncompressed');
    case 'merges':
      return has('running') && (has('max_elapsed_seconds') || (num(r.running) === 0 && r.max_elapsed_seconds === null));
    case 'mutations':
      return has('pending', 'failing') && (has('oldest_age_seconds') || (num(r.pending) === 0 && r.oldest_age_seconds === null));
    case 'queries':
      return (identifier(r.query_hash) || metric(r.query_hash)) &&
        (r.sample == null || typeof r.sample === 'string') &&
        has('executions', 'p95_ms', 'max_memory_bytes', 'total_read_rows', 'total_result_rows');
    default:
      return false;
  }
});

export const inspectHealthInput = (text: string) => {
  const parsed = parseRows(text);
  const rows = recognisedRows(parsed.rows);
  return {
    rows,
    sections: new Set(rows.map((row) => row.section)),
    skipped: parsed.skipped + parsed.rows.length - rows.length,
  };
};

/**
 * Vero se l'input contiene almeno una riga di una sezione nota: l'analisi ha lavorato su dati veri.
 * Un esito «nessuna anomalia» su dati riconosciuti è un'analisi riuscita; «nessun dato riconosciuto» no.
 * Solo un booleano, nulla del contenuto: serve a decidere se contare l'analisi come completata.
 */
type HealthInput = string | ReturnType<typeof inspectHealthInput>;
const readInput = (input: HealthInput) => typeof input === 'string' ? inspectHealthInput(input) : input;
export const hasRecognisedData = (input: HealthInput): boolean => readInput(input).rows.length > 0;

export const analyze = (input: HealthInput, lang: HealthLang = 'it'): Finding[] => {
  const L = (it: string, en: string) => (lang === 'en' ? en : it);
  const { rows: recognised, skipped } = readInput(input);
  const out: Finding[] = [];
  const T = THRESHOLDS;
  const nf = lang === 'en' ? 'en-GB' : 'it-IT';

  if (recognised.length === 0) {
    return [
      {
        severity: 'info',
        area: 'input',
        title: L('Nessun dato riconosciuto', 'No recognised data'),
        detail: L(
          'Servono righe JSON (una per riga) prodotte dalle query dello script, ognuna con il campo "section".',
          'You need JSON rows (one per line) produced by the script queries, each with the "section" field.',
        ),
        action: L(
          'Esegui le quattro query di clickhouse-health-check.sql e incolla l\'output completo.',
          'Run the four queries in clickhouse-health-check.en.sql and paste the complete output.',
        ),
      },
    ];
  }
  if (skipped > 0) {
    out.push({
      severity: 'info',
      area: 'input',
      title: L(`${skipped} ${skipped === 1 ? 'riga ignorata' : 'righe ignorate'}`, `${skipped} ${skipped === 1 ? 'line' : 'lines'} ignored`),
      detail: L(
        'Ho escluso le righe con JSON non valido, sezioni sconosciute o misure mancanti o non valide.',
        'Some records contained invalid JSON, unknown sections or missing or invalid metrics.',
      ),
      action: L('Controlla di aver incollato l\'output in formato JSONEachRow.', 'Check that you pasted the output in JSONEachRow format.'),
    });
  }

  for (const r of recognised.filter((x) => x.section === 'parts')) {
    const name = `${r.database}.${r.table}`;
    const parts = num(r.parts);
    const maxParts = num(r.max_parts_per_partition);
    const partitions = num(r.partitions);
    const compressed = num(r.bytes_compressed);
    const uncompressed = num(r.bytes_uncompressed);

    if (maxParts >= T.partsPerPartitionWarn) {
      out.push({
        severity: maxParts >= T.partsPerPartitionCritical ? 'critico' : 'attenzione',
        area: 'parti',
        title: L(`${name}: ${maxParts} parti attive nella partizione più affollata`, `${name}: ${maxParts} active parts in the busiest partition`),
        detail: L(
          'Molte parti attive nella stessa partizione indicano insert troppo piccoli o frequenti, oppure merge in ritardo. Oltre certi limiti il server rallenta o rifiuta le insert.',
          'Many active parts in the same partition point to inserts that are too small or too frequent, or to merges falling behind. Beyond certain limits the server slows down or rejects inserts.',
        ),
        action: L(
          'Raggruppa le insert in lotti più grandi (o usa insert asincrone), poi controlla system.merges e il limite parts_to_throw_insert del tuo server.',
          'Group inserts into larger batches (or use asynchronous inserts), then check system.merges and your server\'s parts_to_throw_insert limit.',
        ),
      });
    }
    if (parts >= T.minPartsSmall && compressed / parts < T.smallPartBytes) {
      const average = formatBytes(Math.round(compressed / parts), lang);
      const limit = formatBytes(T.smallPartBytes, lang);
      out.push({
        severity: 'attenzione',
        area: 'parti',
        title: L(`${name}: parti molto piccole (media ${average})`, `${name}: very small parts (average ${average})`),
        detail: L(
          `${parts} parti attive con dimensione media compressa sotto ${limit}: tipico di molte insert di poche righe.`,
          `${parts} active parts with an average compressed size below ${limit}: typical of many inserts of a few rows.`,
        ),
        action: L(
          'Aumenta la dimensione dei lotti di insert; valuta async_insert se i client non possono raggrupparle.',
          'Increase the insert batch size; consider async_insert if clients cannot group them.',
        ),
      });
    }
    if (partitions >= T.partitionsWarn) {
      out.push({
        severity: partitions >= T.partitionsCritical ? 'critico' : 'attenzione',
        area: 'partizioni',
        title: L(`${name}: ${partitions} partizioni`, `${name}: ${partitions} partitions`),
        detail: L(
          'Un partizionamento troppo fine moltiplica le parti e rende lenti i merge e le query che toccano più partizioni.',
          'Partitioning that is too fine multiplies parts and slows down merges and queries that touch several partitions.',
        ),
        action: L(
          'Valuta una granularità più larga (per esempio mensile al posto di giornaliera) o nessun partizionamento; la chiave ORDER BY è di solito la leva più efficace.',
          'Consider a coarser granularity (for example monthly instead of daily) or no partitioning; the ORDER BY key is usually the most effective lever.',
        ),
      });
    }
    if (compressed >= T.lowCompressionMinBytes && compressed > 0 && uncompressed / compressed < T.lowCompressionRatio) {
      const ratio = (uncompressed / compressed).toLocaleString(nf, { maximumFractionDigits: 1 });
      const size = formatBytes(compressed, lang);
      out.push({
        severity: 'attenzione',
        area: 'compressione',
        title: L(
          `${name}: compressione bassa (${ratio}× su ${size})`,
          `${name}: low compression (${ratio}× on ${size})`,
        ),
        detail: L(
          'Una tabella grande che comprime poco spesso ha tipi troppo larghi, stringhe ripetute senza LowCardinality, o dati già compressi (per esempio JSON o blob).',
          'A large table that compresses poorly often has types that are too wide, repeated strings without LowCardinality, or already-compressed data (for example JSON or blobs).',
        ),
        action: L(
          'Esamina system.columns per colonna: tipi più stretti, LowCardinality, codec (Delta/DoubleDelta per serie temporali, ZSTD per testo).',
          'Inspect system.columns column by column: narrower types, LowCardinality, codecs (Delta/DoubleDelta for time series, ZSTD for text).',
        ),
      });
    }
  }

  for (const r of recognised.filter((x) => x.section === 'merges')) {
    if (num(r.max_elapsed_seconds) >= T.mergeLongSeconds) {
      out.push({
        severity: 'attenzione',
        area: 'merge',
        title: L(`Merge in corso da ${Math.round(num(r.max_elapsed_seconds) / 60)} minuti`, `Merge running for ${Math.round(num(r.max_elapsed_seconds) / 60)} minutes`),
        detail: L(
          'Un merge molto lungo può essere normale su parti enormi, ma può anche segnalare disco o CPU saturi.',
          'A very long merge can be normal on huge parts, but it can also signal a saturated disk or CPU.',
        ),
        action: L('Controlla system.merges (progress, bytes) e le risorse del nodo.', 'Check system.merges (progress, bytes) and the node\'s resources.'),
      });
    }
  }

  for (const r of recognised.filter((x) => x.section === 'mutations')) {
    if (num(r.failing) > 0) {
      out.push({
        severity: 'critico',
        area: 'mutazioni',
        title: L(`${num(r.failing)} ${num(r.failing) === 1 ? 'mutazione' : 'mutazioni'} con errori`, `${num(r.failing)} failing ${num(r.failing) === 1 ? 'mutation' : 'mutations'}`),
        detail: L(
          'Una mutazione che fallisce resta in coda e può bloccare quelle successive.',
          'A failing mutation stays in the queue and can block the ones after it.',
        ),
        action: L(
          'Leggi latest_fail_reason in system.mutations e correggi la causa, oppure annulla la mutazione con KILL MUTATION.',
          'Read latest_fail_reason in system.mutations and fix the cause, or cancel the mutation with KILL MUTATION.',
        ),
      });
    }
    if (num(r.pending) > 0 && num(r.oldest_age_seconds) >= T.mutationOldSeconds) {
      out.push({
        severity: 'attenzione',
        area: 'mutazioni',
        title: L(
          `${num(r.pending)} mutazioni in sospeso, la più vecchia da ${Math.round(num(r.oldest_age_seconds) / 60)} minuti`,
          `${num(r.pending)} pending ${num(r.pending) === 1 ? 'mutation' : 'mutations'}, the oldest for ${Math.round(num(r.oldest_age_seconds) / 60)} minutes`,
        ),
        detail: L(
          'Le mutazioni riscrivono intere parti: in coda a lungo sottraggono risorse ai merge.',
          'Mutations rewrite whole parts: left queued for long, they take resources away from merges.',
        ),
        action: L(
          'Verifica system.mutations e riduci l\'uso di ALTER ... UPDATE/DELETE su tabelle grandi.',
          'Check system.mutations and reduce the use of ALTER ... UPDATE/DELETE on large tables.',
        ),
      });
    }
  }

  for (const r of recognised.filter((x) => x.section === 'queries')) {
    const hash = String(r.query_hash ?? '?');
    const sample = r.sample ? ` («${String(r.sample).slice(0, 80)}…»)` : '';
    const p95 = num(r.p95_ms);
    const mem = num(r.max_memory_bytes);
    const readRows = num(r.total_read_rows);
    const resultRows = Math.max(num(r.total_result_rows), 1);
    if (p95 >= T.queryP95Ms) {
      out.push({
        severity: 'attenzione',
        area: 'query',
        title: L(`Query ${hash}: p95 ${Math.round(p95)} ms su ${num(r.executions)} esecuzioni`, `Query ${hash}: p95 ${Math.round(p95)} ms over ${num(r.executions)} executions`),
        detail: L(`Una delle query che leggono più byte${sample}.`, `One of the queries that read the most bytes${sample}.`),
        action: L(
          'Controlla con EXPLAIN indexes = 1 quanti granuli scarta la chiave primaria e se i filtri sono nel prefisso di ORDER BY.',
          'Check with EXPLAIN indexes = 1 how many granules the primary key discards and whether the filters are in the ORDER BY prefix.',
        ),
      });
    }
    if (mem >= T.queryMemoryBytes) {
      out.push({
        severity: 'attenzione',
        area: 'query',
        title: L(`Query ${hash}: memoria massima ${formatBytes(mem, lang)}`, `Query ${hash}: peak memory ${formatBytes(mem, lang)}`),
        detail: L(
          `Possibili aggregazioni con cardinalità elevata o JOIN con il lato destro grande${sample}.`,
          `Possibly high-cardinality aggregations or JOINs with a large right-hand side${sample}.`,
        ),
        action: L(
          'Riduci il lato destro del JOIN, filtra prima, valuta max_bytes_before_external_group_by.',
          'Shrink the right-hand side of the JOIN, filter earlier, consider max_bytes_before_external_group_by.',
        ),
      });
    }
    if (num(r.total_result_rows) > 0 && readRows / resultRows >= T.scanRatio) {
      out.push({
        severity: 'info',
        area: 'query',
        title: L(
          `Query ${hash}: legge ${Math.round(readRows / resultRows).toLocaleString('it-IT')} righe per ogni riga restituita`,
          `Query ${hash}: reads ${Math.round(readRows / resultRows).toLocaleString(nf)} rows for every row returned`,
        ),
        detail: L(
          `Un rapporto altissimo è normale per le aggregazioni, ma per query puntuali indica una scansione quasi completa${sample}.`,
          `A very high ratio is normal for aggregations, but for point queries it indicates an almost full scan${sample}.`,
        ),
        action: L(
          'Se la query è puntuale, porta il filtro nel prefisso di ORDER BY o aggiungi una proiezione.',
          'If the query is a point query, move the filter into the ORDER BY prefix or add a projection.',
        ),
      });
    }
  }

  if (out.filter((f) => f.area !== 'input').length === 0) {
    out.push({
      severity: 'info',
      area: 'input',
      title: L('Nessuna anomalia rispetto alle soglie dello strumento', 'No anomalies against the tool\'s thresholds'),
      detail: L(
        'Non significa che il cluster sia ottimale: lo strumento non vede i dati, la topologia né il carico di picco.',
        'This does not mean the cluster is optimal: the tool cannot see the data, the topology or the peak load.',
      ),
      action: L(
        'Per una valutazione completa serve un audit con contesto (carico, SLA, costi).',
        'A full assessment needs an audit with context (load, SLA, costs).',
      ),
    });
  }

  const order: Record<Severity, number> = { critico: 0, attenzione: 1, info: 2 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
};

export const toMarkdownReport = (findings: Finding[], generatedOn: string, lang: HealthLang = 'it'): string => {
  const en = lang === 'en';
  const lines = en
    ? [
        '# ClickHouse Health Check report',
        '',
        `Generated on ${generatedOn} with the free GinnyTech tool (https://ginnytech.it/en/clickhouse/health-check/).`,
        'The thresholds are heuristics of the tool, not ClickHouse limits.',
        '',
      ]
    : [
        '# Report ClickHouse Health Check',
        '',
        `Generato il ${generatedOn} con lo strumento gratuito GinnyTech (https://ginnytech.it/clickhouse/health-check/).`,
        'Le soglie sono euristiche dello strumento, non limiti di ClickHouse.',
        '',
      ];
  const sev: Record<Severity, string> = en ? { critico: 'CRITICAL', attenzione: 'WARNING', info: 'INFO' } : { critico: 'CRITICO', attenzione: 'ATTENZIONE', info: 'INFO' };
  // Nomi e frammenti di query devono restare testo anche nei lettori Markdown.
  const plain = (value: string) => value.replace(/[\r\n]+/g, ' ')
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/[\\`*_\[\]]/g, '\\$&');
  for (const f of findings) {
    lines.push(`## [${sev[f.severity]}] ${plain(f.title)}`, '', plain(f.detail), '', `${en ? 'Action' : 'Azione'}: ${f.action}`, '');
  }
  return lines.join('\n');
};

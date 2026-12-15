/**
 * Analisi euristica dell'output di public/downloads/clickhouse-health-check.sql.
 * Le soglie sono criteri di questo strumento, NON limiti di ClickHouse: i limiti reali
 * (es. parts_to_throw_insert) vanno letti sul proprio server in system.merge_tree_settings.
 * Funzione pura: gira nel browser, nessun dato lascia il computer.
 */
export type Severity = 'critico' | 'attenzione' | 'info';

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

export const formatBytes = (bytes: number) => {
  if (bytes >= 1e12) return `${(bytes / 1e12).toFixed(2)} TB`;
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(2)} GB`;
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(1)} KB`;
  return `${bytes} B`;
};

const KNOWN_SECTIONS = ['parts', 'merges', 'mutations', 'queries'];
const recognisedRows = (rows: Row[]) =>
  rows.filter((r) => typeof r.section === 'string' && KNOWN_SECTIONS.includes(r.section as string));

/**
 * Vero se l'input contiene almeno una riga di una sezione nota: l'analisi ha lavorato su dati veri.
 * Un esito «nessuna anomalia» su dati riconosciuti è un'analisi riuscita; «nessun dato riconosciuto» no.
 * Solo un booleano, nulla del contenuto: serve a decidere se contare l'analisi come completata.
 */
export const hasRecognisedData = (text: string): boolean => recognisedRows(parseRows(text).rows).length > 0;

export const analyze = (text: string): Finding[] => {
  const { rows, skipped } = parseRows(text);
  const out: Finding[] = [];
  const T = THRESHOLDS;
  const recognised = recognisedRows(rows);

  if (recognised.length === 0) {
    return [
      {
        severity: 'info',
        area: 'input',
        title: 'Nessun dato riconosciuto',
        detail: 'Servono righe JSON (una per riga) prodotte dalle query dello script, ognuna con il campo "section".',
        action: 'Esegui le quattro query di clickhouse-health-check.sql e incolla l\'output completo.',
      },
    ];
  }
  if (skipped > 0) {
    out.push({
      severity: 'info',
      area: 'input',
      title: `${skipped} righe ignorate`,
      detail: 'Alcune righe non erano JSON valido (intestazioni, messaggi del client, output troncato).',
      action: 'Controlla di aver incollato l\'output in formato JSONEachRow.',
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
        title: `${name}: ${maxParts} parti attive nella partizione più affollata`,
        detail: 'Molte parti attive nella stessa partizione indicano insert troppo piccoli o frequenti, oppure merge in ritardo. Oltre certi limiti il server rallenta o rifiuta le insert.',
        action: 'Raggruppa le insert in lotti più grandi (o usa insert asincrone), poi controlla system.merges e il limite parts_to_throw_insert del tuo server.',
      });
    }
    if (parts >= T.minPartsSmall && compressed / parts < T.smallPartBytes) {
      out.push({
        severity: 'attenzione',
        area: 'parti',
        title: `${name}: parti molto piccole (media ${formatBytes(Math.round(compressed / parts))})`,
        detail: `${parts} parti attive con dimensione media compressa sotto ${formatBytes(T.smallPartBytes)}: tipico di molte insert di poche righe.`,
        action: 'Aumenta la dimensione dei lotti di insert; valuta async_insert se i client non possono raggrupparle.',
      });
    }
    if (partitions >= T.partitionsWarn) {
      out.push({
        severity: partitions >= T.partitionsCritical ? 'critico' : 'attenzione',
        area: 'partizioni',
        title: `${name}: ${partitions} partizioni`,
        detail: 'Un partizionamento troppo fine moltiplica le parti e rende lenti i merge e le query che toccano più partizioni.',
        action: 'Valuta una granularità più larga (per esempio mensile al posto di giornaliera) o nessun partizionamento; la chiave ORDER BY è di solito la leva più efficace.',
      });
    }
    if (compressed >= T.lowCompressionMinBytes && compressed > 0 && uncompressed / compressed < T.lowCompressionRatio) {
      out.push({
        severity: 'attenzione',
        area: 'compressione',
        title: `${name}: compressione bassa (${(uncompressed / compressed).toFixed(1)}x su ${formatBytes(compressed)})`,
        detail: 'Una tabella grande che comprime poco spesso ha tipi troppo larghi, stringhe ripetute senza LowCardinality, o dati già compressi (per esempio JSON o blob).',
        action: 'Esamina system.columns per colonna: tipi più stretti, LowCardinality, codec (Delta/DoubleDelta per serie temporali, ZSTD per testo).',
      });
    }
  }

  for (const r of recognised.filter((x) => x.section === 'merges')) {
    if (num(r.max_elapsed_seconds) >= T.mergeLongSeconds) {
      out.push({
        severity: 'attenzione',
        area: 'merge',
        title: `Merge in corso da ${Math.round(num(r.max_elapsed_seconds) / 60)} minuti`,
        detail: 'Un merge molto lungo può essere normale su parti enormi, ma può anche segnalare disco o CPU saturi.',
        action: 'Controlla system.merges (progress, bytes) e le risorse del nodo.',
      });
    }
  }

  for (const r of recognised.filter((x) => x.section === 'mutations')) {
    if (num(r.failing) > 0) {
      out.push({
        severity: 'critico',
        area: 'mutazioni',
        title: `${num(r.failing)} mutazioni con errori`,
        detail: 'Una mutazione che fallisce resta in coda e può bloccare quelle successive.',
        action: 'Leggi latest_fail_reason in system.mutations e correggi la causa, oppure annulla la mutazione con KILL MUTATION.',
      });
    }
    if (num(r.pending) > 0 && num(r.oldest_age_seconds) >= T.mutationOldSeconds) {
      out.push({
        severity: 'attenzione',
        area: 'mutazioni',
        title: `${num(r.pending)} mutazioni in sospeso, la più vecchia da ${Math.round(num(r.oldest_age_seconds) / 60)} minuti`,
        detail: 'Le mutazioni riscrivono intere parti: in coda a lungo sottraggono risorse ai merge.',
        action: 'Verifica system.mutations e riduci l\'uso di ALTER ... UPDATE/DELETE su tabelle grandi.',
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
        title: `Query ${hash}: p95 ${Math.round(p95)} ms su ${num(r.executions)} esecuzioni`,
        detail: `Una delle query che leggono più byte${sample}.`,
        action: 'Controlla con EXPLAIN indexes = 1 quanti granuli scarta la chiave primaria e se i filtri sono nel prefisso di ORDER BY.',
      });
    }
    if (mem >= T.queryMemoryBytes) {
      out.push({
        severity: 'attenzione',
        area: 'query',
        title: `Query ${hash}: memoria massima ${formatBytes(mem)}`,
        detail: `Possibili aggregazioni con cardinalità elevata o JOIN con il lato destro grande${sample}.`,
        action: 'Riduci il lato destro del JOIN, filtra prima, valuta max_bytes_before_external_group_by.',
      });
    }
    if (readRows / resultRows >= T.scanRatio && readRows > 0) {
      out.push({
        severity: 'info',
        area: 'query',
        title: `Query ${hash}: legge ${Math.round(readRows / resultRows).toLocaleString('it-IT')} righe per ogni riga restituita`,
        detail: `Un rapporto altissimo è normale per le aggregazioni, ma per query puntuali indica una scansione quasi completa${sample}.`,
        action: 'Se la query è puntuale, porta il filtro nel prefisso di ORDER BY o aggiungi una proiezione.',
      });
    }
  }

  if (out.filter((f) => f.area !== 'input').length === 0) {
    out.push({
      severity: 'info',
      area: 'input',
      title: 'Nessuna anomalia rispetto alle soglie dello strumento',
      detail: 'Non significa che il cluster sia ottimale: lo strumento non vede i dati, la topologia né il carico di picco.',
      action: 'Per una valutazione completa serve un audit con contesto (carico, SLA, costi).',
    });
  }

  const order: Record<Severity, number> = { critico: 0, attenzione: 1, info: 2 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
};

export const toMarkdownReport = (findings: Finding[], generatedOn: string): string => {
  const lines = [
    '# Report ClickHouse Health Check',
    '',
    `Generato il ${generatedOn} con lo strumento gratuito GinnyTech (https://ginnytech.it/clickhouse/health-check/).`,
    'Le soglie sono euristiche dello strumento, non limiti di ClickHouse.',
    '',
  ];
  for (const f of findings) {
    lines.push(`## [${f.severity.toUpperCase()}] ${f.title}`, '', f.detail, '', `Azione: ${f.action}`, '');
  }
  return lines.join('\n');
};

/**
 * Modello di costo ClickHouse a ipotesi esplicite. Nessun prezzo di listino è incorporato:
 * i prezzi sono input dell'utente (i listini cambiano e vanno letti sul sito del fornitore).
 * L'incertezza principale è il rapporto di compressione, che dipende dai dati: il modello calcola
 * uno scenario ottimistico (compressione alta), uno base e uno prudente (compressione bassa).
 * Funzione pura, testabile.
 */
export type CostInputs = {
  /** Dati grezzi in ingresso al giorno, GB (non compressi). */
  rawGbPerDay: number;
  /** Dati già presenti all'avvio, GB non compressi. */
  initialRawGb: number;
  /** Giorni di retention (finestra mantenuta). */
  retentionDays: number;
  /** Crescita mensile dell'ingestione, in percentuale (es. 5 = +5%/mese). */
  monthlyGrowthPct: number;
  /** Rapporto di compressione ipotizzato (non compresso / compresso), tre scenari. */
  compression: { prudent: number; base: number; optimistic: number };
  /** Copie dei dati memorizzate (repliche per self-hosted; spesso 1 per storage condiviso nel cloud). */
  storageCopies: number;
  /** Prezzo storage, euro per TB al mese (da listino). */
  storagePricePerTbMonth: number;
  /** Cloud: unità di calcolo equivalenti attive e prezzo orario per unità. */
  computeUnits: number;
  computePricePerUnitHour: number;
  /** Frazione del mese in cui il calcolo è attivo (0-1). */
  computeActiveShare: number;
  /** Self-hosted: nodi, costo mensile per nodo (hardware/cloud VM + rete), ore di gestione al mese e costo orario. */
  selfNodes: number;
  selfNodeMonthlyCost: number;
  /** Capacità disco utile per nodo, TB compressi. Se il volume la supera, servono più nodi. */
  selfNodeCapacityTb: number;
  opsHoursPerMonth: number;
  opsHourlyCost: number;
  /** Migrazione una tantum: giorni-persona e tariffa giornaliera. */
  migrationPersonDays: number;
  migrationDayRate: number;
};

export type Scenario = 'prudent' | 'base' | 'optimistic';

export type MonthRow = {
  month: number;
  storedRawGb: number;
  storedCompressedTb: Record<Scenario, number>;
};

export type CostResult = {
  months: MonthRow[];
  /** Costo del 12° mese, euro, per scenario di compressione. */
  cloudMonth12: Record<Scenario, number>;
  selfHostedMonth12: Record<Scenario, number>;
  /** Somma dei 12 mesi. */
  cloudYear1: Record<Scenario, number>;
  selfHostedYear1: Record<Scenario, number>;
  /** Nodi necessari al mese 12 per scenario. */
  selfNodesMonth12: Record<Scenario, number>;
  monthlyCosts: { cloud: Record<Scenario, number>; self: Record<Scenario, number> }[];
  migrationOneOff: number;
  assumptions: string[];
};

const HOURS_PER_MONTH = 730;
const SCENARIOS: Scenario[] = ['prudent', 'base', 'optimistic'];

const nn = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);

export const estimate = (raw: CostInputs, lang: 'it' | 'en' = 'it'): CostResult => {
  const en = lang === 'en';
  const i: CostInputs = {
    ...raw,
    rawGbPerDay: nn(raw.rawGbPerDay),
    initialRawGb: nn(raw.initialRawGb),
    retentionDays: nn(raw.retentionDays),
    storageCopies: Math.max(1, nn(raw.storageCopies)),
    compression: {
      prudent: Math.max(1, nn(raw.compression.prudent)),
      base: Math.max(1, nn(raw.compression.base)),
      optimistic: Math.max(1, nn(raw.compression.optimistic)),
    },
  };
  const g = 1 + (Number.isFinite(i.monthlyGrowthPct) ? i.monthlyGrowthPct : 0) / 100;

  const months: MonthRow[] = [];
  // Ogni mese ha 30 giorni. I dati iniziali entrano il giorno zero.
  // Sommiamo solo i giorni ancora in retention al rispettivo ritmo di ingresso.
  for (let m = 1; m <= 12; m += 1) {
    const end = m * 30;
    const start = i.retentionDays ? end - i.retentionDays : -1;
    let storedRawGb = start < 0 ? i.initialRawGb : 0;
    for (let k = 0; k < m; k++) {
      const days = Math.min(30, Math.max(0, (k + 1) * 30 - start));
      storedRawGb += days * i.rawGbPerDay * g ** k;
    }
    const storedCompressedTb = Object.fromEntries(
      SCENARIOS.map((s) => [s, (storedRawGb / i.compression[s] / 1000) * i.storageCopies]),
    ) as Record<Scenario, number>;
    months.push({ month: m, storedRawGb, storedCompressedTb });
  }

  const computeCloud = nn(i.computeUnits) * nn(i.computePricePerUnitHour) * HOURS_PER_MONTH * Math.min(1, nn(i.computeActiveShare));
  const opsMonthly = nn(i.opsHoursPerMonth) * nn(i.opsHourlyCost);
  // Self-hosted: i nodi crescono con il volume compresso (capacità per nodo), mai sotto il numero di nodi indicato.
  const nodesFor = (m: MonthRow, s: Scenario) => {
    const cap = nn(i.selfNodeCapacityTb);
    return Math.max(nn(i.selfNodes), cap > 0 ? Math.ceil(m.storedCompressedTb[s] / cap) : 0);
  };

  const cloudMonth = (m: MonthRow, s: Scenario) => m.storedCompressedTb[s] * nn(i.storagePricePerTbMonth) + computeCloud;
  const selfMonth = (m: MonthRow, s: Scenario) => nodesFor(m, s) * nn(i.selfNodeMonthlyCost) + opsMonthly;

  const byScenario = (f: (s: Scenario) => number) =>
    Object.fromEntries(SCENARIOS.map((s) => [s, f(s)])) as Record<Scenario, number>;
  const monthlyCosts = months.map((m) => ({
    cloud: byScenario((s) => cloudMonth(m, s)),
    self: byScenario((s) => selfMonth(m, s)),
  }));
  const sum = (key: 'cloud' | 'self') =>
    byScenario(s => monthlyCosts.reduce((acc, m) => acc + m[key][s], 0));
  const last = monthlyCosts[monthlyCosts.length - 1];

  return {
    months,
    monthlyCosts,
    cloudMonth12: last.cloud,
    selfHostedMonth12: last.self,
    cloudYear1: sum('cloud'),
    selfHostedYear1: sum('self'),
    selfNodesMonth12: byScenario(s => nodesFor(months[months.length - 1], s)),
    migrationOneOff: nn(i.migrationPersonDays) * nn(i.migrationDayRate),
    assumptions: en
      ? [
          `Ingestion growth: ${i.monthlyGrowthPct}% per month, compounded; a retention of ${i.retentionDays} days caps the volume kept.`,
          `Compression: ${i.compression.prudent}x (prudent), ${i.compression.base}x (base), ${i.compression.optimistic}x (optimistic). The real ratio depends on the data: measure it on a sample.`,
          `Data copies: ${i.storageCopies}. Cloud storage is computed on the compressed volume multiplied by the copies.`,
          `Cloud compute: ${i.computeUnits} units × ${i.computePricePerUnitHour} €/hour × ${HOURS_PER_MONTH} hours × active share ${i.computeActiveShare}.`,
          `Self-hosted: nodes = max(${i.selfNodes}, compressed volume / ${i.selfNodeCapacityTb} TB per node), plus management hours. Storage is included in the node cost.`,
          'Not included: outbound network traffic, external backups, BI tool licences, ingestion cost (Kafka, connectors).',
        ]
      : [
        `Crescita dell'ingestione: ${i.monthlyGrowthPct}% al mese, composta; retention di ${i.retentionDays} giorni limita il volume mantenuto.`,
        `Compressione: ${i.compression.prudent}x (prudente), ${i.compression.base}x (base), ${i.compression.optimistic}x (ottimistico). Il rapporto reale dipende dai dati: misuralo su un campione.`,
        `Copie dei dati: ${i.storageCopies}. Lo storage cloud è calcolato sul volume compresso moltiplicato per le copie.`,
        `Calcolo cloud: ${i.computeUnits} unità × ${i.computePricePerUnitHour} €/ora × ${HOURS_PER_MONTH} ore × quota attiva ${i.computeActiveShare}.`,
        `Self-hosted: nodi = max(${i.selfNodes}, volume compresso / ${i.selfNodeCapacityTb} TB per nodo), più ore di gestione. Lo storage è incluso nel costo del nodo.`,
        'Non sono inclusi: traffico di rete in uscita, backup esterni, licenze di strumenti BI, costo di ingestione (Kafka, connettori).',
        ],
  };
};

/** Valori di partenza solo per la demo del modulo: NON sono prezzi di listino. */
export const EXAMPLE_INPUTS: CostInputs = {
  rawGbPerDay: 50,
  initialRawGb: 0,
  retentionDays: 365,
  monthlyGrowthPct: 5,
  compression: { prudent: 3, base: 6, optimistic: 10 },
  storageCopies: 1,
  storagePricePerTbMonth: 25,
  computeUnits: 2,
  computePricePerUnitHour: 0.5,
  computeActiveShare: 0.6,
  selfNodes: 2,
  selfNodeMonthlyCost: 400,
  selfNodeCapacityTb: 4,
  opsHoursPerMonth: 10,
  opsHourlyCost: 60,
  migrationPersonDays: 20,
  migrationDayRate: 500,
};

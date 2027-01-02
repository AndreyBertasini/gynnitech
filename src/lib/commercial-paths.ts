/**
 * Mappa curata lezione → strumento → servizio.
 *
 * Una sola tabella da rivedere: ogni voce dice, per una lezione, quale problema
 * di un'azienda lo stesso tema può risolvere e quali pagine del polo ClickHouse
 * lo spiegano (uno strumento gratuito, se esiste, e un servizio).
 * `lesson` è l'id della collection `corso` senza estensione (`<modulo>/<slug>`);
 * le etichette dei link vengono dal registro `clickhouse-hub.ts`, quindi un
 * percorso non registrato interrompe subito caricamento, test e build.
 * I test (tests/commercial-paths.test.ts) falliscono se una lezione mappata
 * viene rinominata o rimossa, per non produrre un blocco morto.
 *
 * I testi sono affermazioni sui servizi: descrivono ciò che la pagina di
 * destinazione spiega davvero, senza promettere risultati né usare superlativi.
 */
import { chPage } from './clickhouse-hub';

export type CommercialLink = { path: string; label: string };

export type CommercialPath = {
  /** Id della lezione: `<modulo>/<slug>`. */
  lesson: string;
  /** Titolo del blocco: la situazione del lettore. */
  problem: string;
  /** Una o due frasi, 40-240 caratteri, che rimandano a ciò che spiega la pagina di destinazione. */
  text: string;
  tool?: CommercialLink;
  service: CommercialLink;
};

const link = (path: string): CommercialLink => ({ path, label: chPage(path).label });

const TOOL = {
  benchmark: link('/clickhouse/benchmark/'),
  healthCheck: link('/clickhouse/health-check/'),
  costi: link('/clickhouse/costi/'),
};

const SERVICE = {
  implementazione: link('/clickhouse/implementazione/'),
  ottimizzazione: link('/clickhouse/ottimizzazione/'),
  migrazione: link('/clickhouse/migrazione/'),
  cloud: link('/clickhouse/cloud/'),
};

export const COMMERCIAL_PATHS: CommercialPath[] = [
  {
    lesson: 'real-time-analytics/streaming',
    problem: 'Eventi che arrivano di continuo, non a lotti',
    text: 'Tempo di evento, finestre e duplicati di una consegna at-least-once vanno decisi quando si disegna la pipeline. La pagina Implementazione descrive un percorso in tre fasi, ciascuna con un criterio di uscita scritto.',
    service: SERVICE.implementazione,
  },
  {
    lesson: 'real-time-analytics/clickhouse-fondamenti',
    problem: 'La chiave ORDER BY decide quante righe leggi',
    text: "Un ORDER BY scelto male fa leggere milioni di righe per restituirne poche. Il benchmark confronta due ordini della chiave sulla stessa tabella e riporta le righe lette; l'ottimizzazione parte da quella misura.",
    tool: TOOL.benchmark,
    service: SERVICE.ottimizzazione,
  },
  {
    lesson: 'real-time-analytics/caricare-dati-file-s3',
    problem: 'Portare in ClickHouse dati che stanno altrove',
    text: 'Un file caricato senza controlli può portare in tabella date, decimali e stringhe sbagliati. La pagina Migrazione descrive la copia storica a lotti e la riconciliazione dei risultati con tolleranze dichiarate.',
    service: SERVICE.migrazione,
  },
  {
    lesson: 'real-time-analytics/clickhouse-ottimizzazione',
    problem: 'Troppe parti e merge che non tengono il passo',
    text: "Molti insert piccoli producono parti che i merge faticano a fondere. L'health check legge parti, merge e query lente con uno script di sola lettura; l'ottimizzazione interviene poi sulle cause.",
    tool: TOOL.healthCheck,
    service: SERVICE.ottimizzazione,
  },
  {
    lesson: 'real-time-analytics/materialized-views',
    problem: 'Aggregazioni ricalcolate a ogni query',
    text: "Un'aggregazione identica ripetuta su dati grandi si può spostare in una vista materializzata o in una proiezione. La pagina Ottimizzazione le colloca tra le leve e ne indica il costo, cioè scrittura e complessità.",
    service: SERVICE.ottimizzazione,
  },
  {
    lesson: 'real-time-analytics/cdc-pattern',
    problem: 'Replicare un database operativo in ClickHouse',
    text: 'Tenere ClickHouse allineato a un database operativo richiede chiave, versione e gestione delle cancellazioni. La pagina Migrazione descrive ingestione continua, doppia scrittura e confronto dei risultati con la sorgente.',
    service: SERVICE.migrazione,
  },
  {
    lesson: 'real-time-analytics/delete-e-update',
    problem: 'Mutation che si accumulano in produzione',
    text: "Mutation e delete leggeri lasciano lavoro in sospeso che il comando non mostra. L'health check controlla system.mutations e segnala quelle in errore o in attesa da molto tempo; l'ottimizzazione parte dalle query e dalle parti.",
    tool: TOOL.healthCheck,
    service: SERVICE.ottimizzazione,
  },
  {
    lesson: 'real-time-analytics/dashboards',
    problem: 'Dashboard lente su tabelle grandi',
    text: 'Pannelli che interrogano la tabella grezza a ogni aggiornamento leggono molte più righe di quelle che mostrano. La pagina Ottimizzazione parte da righe lette e stato delle parti, poi valuta viste materializzate e proiezioni.',
    service: SERVICE.ottimizzazione,
  },
  {
    lesson: 'real-time-analytics/query-costose',
    problem: 'Il server è pieno e non sai quale query lo occupa',
    text: "La query più lenta spesso non è quella che consuma di più. L'health check legge system.query_log con uno script di sola lettura; l'ottimizzazione parte dalla forma che pesa di più e misura prima e dopo.",
    tool: TOOL.healthCheck,
    service: SERVICE.ottimizzazione,
  },
  {
    lesson: 'real-time-analytics/permessi-e-row-policy',
    problem: 'Chi può leggere quali dati, e da dove escono',
    text: 'Ruoli, colonne, righe e limiti di consumo vanno decisi insieme alle tabelle, comprese quelle aggregate. La pagina Implementazione descrive pilota e produzione, con un criterio di uscita per ogni fase.',
    service: SERVICE.implementazione,
  },
  {
    lesson: 'real-time-analytics/backup-e-ripristino',
    problem: 'Un backup che nessuno ha mai ripristinato',
    text: "Lo stato di una copia dice che è stata scritta, non che si ripristina. La pagina Implementazione comprende il passaggio in produzione, dove la prova di ripristino va fatta prima dell'incidente.",
    service: SERVICE.implementazione,
  },
  {
    lesson: 'real-time-analytics/cheat-sheet',
    problem: 'Dalla sintassi a un progetto reale',
    text: 'Questa scheda raccoglie la sintassi minima del modulo. Per portare ClickHouse in produzione nel tuo team, la pagina Implementazione descrive pilota e produzione.',
    service: SERVICE.implementazione,
  },
  {
    lesson: 'real-time-analytics/caso-studio',
    problem: 'Dal prototipo alla pipeline in produzione',
    text: "Il progetto percorre una pipeline completa, dal file caricato all'allarme per gateway. Per portarne una in produzione, il calcolatore dei costi dichiara le ipotesi e la pagina Implementazione descrive pilota e produzione.",
    tool: TOOL.costi,
    service: SERVICE.implementazione,
  },
  {
    lesson: 'kafka-streaming/kafka-connect',
    problem: 'Portare gli eventi da Kafka a ClickHouse',
    text: 'Connettori, schemi e dead letter queue vanno pensati insieme al modello dati di destinazione. La pagina Implementazione copre tabelle disegnate sulle query che contano, ingestione affidabile e osservabilità.',
    service: SERVICE.implementazione,
  },
  {
    lesson: 'kafka-streaming/kafka-ops',
    problem: 'Una pipeline Kafka da mettere in produzione',
    text: 'Soglie di allarme, consumer lag e retention si decidono prima di andare in produzione. Sul lato ClickHouse, la pagina Implementazione descrive pilota e produzione con monitoraggio, backup e un test di ripristino.',
    service: SERVICE.implementazione,
  },
  {
    lesson: 'kafka-streaming/caso-studio',
    problem: 'Una pipeline Kafka completa fino all\'analisi',
    text: 'Il progetto porta due flussi Kafka in un sink ClickHouse idempotente. Il calcolatore dei costi parte da volume, compressione e calcolo con ipotesi esplicite; la pagina Implementazione descrive il percorso fino alla produzione.',
    tool: TOOL.costi,
    service: SERVICE.implementazione,
  },
  {
    lesson: 'data-warehousing/fondamenti',
    problem: 'Scegliere il motore per i carichi analitici',
    text: "Un report pesante sul database transazionale può rallentare il resto dell'applicazione. Il calcolatore dei costi confronta scenari cloud e self-hosted; la pagina Implementazione spiega come si sceglie il caso d'uso da cui partire.",
    tool: TOOL.costi,
    service: SERVICE.implementazione,
  },
  {
    lesson: 'data-warehousing/data-modeling',
    problem: 'Modellare le tabelle per query analitiche',
    text: 'Grain, misure e dimensioni storicizzate decidono se i numeri di gennaio restano gli stessi dopo una riorganizzazione. La pagina Implementazione spiega come si disegnano le tabelle intorno alle query che contano.',
    service: SERVICE.implementazione,
  },
  {
    lesson: 'data-warehousing/clickhouse',
    problem: 'ClickHouse Cloud o self-hosted',
    text: 'Costruita la copia in ClickHouse, resta da decidere chi la gestisce. La pagina ClickHouse Cloud confronta servizio gestito e self-hosted per carichi, team e vincoli sui dati; il calcolatore dei costi mostra le ipotesi di una stima.',
    tool: TOOL.costi,
    service: SERVICE.cloud,
  },
  {
    lesson: 'data-warehousing/schema-evolution',
    problem: 'Cambiare lo schema senza fermare i dati',
    text: 'Rinominare una colonna o cambiarne il tipo può rompere dashboard e job che la leggono. La pagina Migrazione applica la stessa cautela al passaggio a ClickHouse: una dashboard alla volta, con il vecchio percorso ancora attivo.',
    service: SERVICE.migrazione,
  },
  {
    lesson: 'data-warehousing/caso-studio',
    problem: 'Costruire un data warehouse analitico',
    text: 'Il progetto costruisce uno schema a stella in ClickHouse e lo riconcilia al centesimo. Per un lavoro analogo in azienda, il calcolatore dei costi e la pagina Implementazione aiutano a stimare la spesa e a fissare le fasi.',
    tool: TOOL.costi,
    service: SERVICE.implementazione,
  },
  {
    lesson: 's3-data-lake/query-engines',
    problem: 'Interrogare dati su S3 con un motore dedicato',
    text: 'Un motore a consumo fattura i byte letti, quindi il costo cresce con ogni query. Per valutare un cluster dedicato, il calcolatore dei costi dichiara volume, compressione e calcolo; la pagina Implementazione descrive le tre fasi.',
    tool: TOOL.costi,
    service: SERVICE.implementazione,
  },
  {
    lesson: 's3-data-lake/performance-s3',
    problem: 'Query su S3 troppo lente',
    text: 'Su file già Parquet e partizionati la lentezza dipende da quanto le query leggono davvero. La pagina Ottimizzazione applica lo stesso metodo a ClickHouse: si misurano righe e byte letti prima di cambiare qualcosa.',
    service: SERVICE.ottimizzazione,
  },
  {
    lesson: 'infrastructure-ops/cost-management',
    problem: 'Costi dell\'infrastruttura dati in crescita',
    text: 'Una fattura che cresce si legge per voci: dati conservati, calcolo e chi gestisce il sistema. Il calcolatore dei costi restituisce un intervallo con ipotesi esplicite; la pagina ClickHouse Cloud confronta gestito e self-hosted.',
    tool: TOOL.costi,
    service: SERVICE.cloud,
  },
  {
    lesson: 'infrastructure-ops/caso-studio',
    problem: 'Infrastruttura dati completa in produzione',
    text: 'Il progetto mette insieme requisiti, SLA, costi e un runbook di ripristino per un volume in crescita. Per un caso reale, il calcolatore dei costi e la pagina Implementazione descrivono ipotesi e fasi con criteri di uscita.',
    tool: TOOL.costi,
    service: SERVICE.implementazione,
  },
];

const BY_LESSON = new Map(COMMERCIAL_PATHS.map((entry) => [entry.lesson, entry]));

/** Voce della mappa per l'id di una lezione (`<modulo>/<slug>`, senza estensione). */
export function commercialPathFor(lessonId: string): CommercialPath | undefined {
  return BY_LESSON.get(lessonId);
}

/** Campo CSV: tra virgolette se contiene virgole, doppi apici o a capo. */
export function csvField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Esportazione della mappa per la revisione editoriale (docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv). */
export function commercialMapCsv(): string {
  const rows = COMMERCIAL_PATHS.map((entry) =>
    [
      entry.lesson,
      entry.lesson.split('/')[0],
      entry.problem,
      entry.tool?.path ?? '',
      entry.service.path,
    ]
      .map(csvField)
      .join(','),
  );
  return ['lesson,module,problem,tool_path,service_path', ...rows].join('\n') + '\n';
}

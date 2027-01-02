/**
 * Testi delle pagine degli errori di ClickHouse (IT ed EN).
 * SQL, messaggi, risultati e numeri NON sono scritti qui: vengono da lab/clickhouse-errors/results/errors.json,
 * prodotto da reproduce.py su un server vero. Qui ci sono solo le spiegazioni.
 */
import results from '../../lab/clickhouse-errors/results/errors.json';
import { CH_ERROR_SLUGS, chErrorEnPath, chErrorPath, type ChErrorSlug } from './clickhouse-error-slugs';
import type { ChPage } from './clickhouse-hub';
import type { ChLang } from './ch-lang';

export const CH_ERRORS_DATE = '2027-01-02';
export const CH_ERRORS_VERSION: string = results.clickhouse;
export const CH_ERRORS_LAB_URL = 'https://github.com/AndreyBertasini/gynnitech/tree/main/lab/clickhouse-errors';

export type ChErrorRun = {
  slug: string;
  code: number;
  name: string;
  sql: string;
  message: string;
  fix: string[];
  check: { sql: string; result: string };
  facts?: Record<string, number>;
  after?: string;
};

export type ChErrorText = {
  /** Cosa è successo, in una riga: serve per titolo e indice. */
  summary: string;
  short: string;
  cause: string[];
  /** Come è stato provocato qui (limiti abbassati, utenti di prova). */
  setup: string;
  diagnose: string;
  fix: string[];
  careful: string[];
};

type Doc = { url: string; it: string; en: string };
export type ChErrorEntry = { slug: ChErrorSlug; group: ChErrorGroup; docs: Doc[]; it: ChErrorText; en: ChErrorText };
export type ChErrorGroup = 'server' | 'query' | 'access';

export const CH_ERROR_GROUPS: Array<{ id: ChErrorGroup; it: string; en: string }> = [
  { id: 'server', it: 'Risorse e scrittura', en: 'Resources and writes' },
  { id: 'query', it: 'Query e tipi di dato', en: 'Queries and data types' },
  { id: 'access', it: 'Permessi', en: 'Permissions' },
];

const run = new Map((results.cases as ChErrorRun[]).map((c) => [c.slug, c]));
export const chErrorRun = (slug: string): ChErrorRun => {
  const found = run.get(slug);
  if (!found) throw new Error(`[clickhouse-errors] nessun risultato per ${slug}: rieseguire lab/clickhouse-errors/reproduce.py`);
  return found;
};

const n = (value: number, lang: ChLang) => value.toLocaleString(lang === 'it' ? 'it-IT' : 'en-US', { useGrouping: 'always' } as Intl.NumberFormatOptions);
const tm = chErrorRun('too-many-parts').facts!;
const to = chErrorRun('timeout-exceeded').facts!;

const DOC = {
  groupBy: { url: 'https://clickhouse.com/docs/reference/statements/select/group-by', it: 'Clausola GROUP BY', en: 'GROUP BY clause' },
  describe: { url: 'https://clickhouse.com/docs/reference/statements/describe-table', it: 'Istruzione DESCRIBE TABLE', en: 'DESCRIBE TABLE statement' },
  processes: { url: 'https://clickhouse.com/docs/reference/system-tables/processes', it: 'Tabella system.processes', en: 'system.processes table' },
  tables: { url: 'https://clickhouse.com/docs/reference/system-tables/tables', it: 'Tabella system.tables', en: 'system.tables table' },
  insert: { url: 'https://clickhouse.com/docs/concepts/best-practices/selecting-an-insert-strategy', it: 'Come scegliere la strategia di insert', en: 'Selecting an insert strategy' },
  async: { url: 'https://clickhouse.com/docs/concepts/features/operations/insert/asyncinserts', it: 'Insert asincroni', en: 'Asynchronous inserts' },
  partition: { url: 'https://clickhouse.com/docs/concepts/best-practices/partitioning-keys', it: 'Scegliere la chiave di partizione', en: 'Choosing a partitioning key' },
  primary: { url: 'https://clickhouse.com/docs/concepts/core-concepts/primary-indexes', it: 'Indice primario', en: 'Primary indexes' },
  access: { url: 'https://clickhouse.com/docs/concepts/features/security/access-rights', it: 'Utenti, ruoli e permessi', en: 'Access control and account management' },
  grant: { url: 'https://clickhouse.com/docs/reference/statements/grant', it: 'Istruzione GRANT', en: 'GRANT statement' },
  convert: { url: 'https://clickhouse.com/docs/reference/functions/regular-functions/type-conversion-functions', it: 'Funzioni di conversione dei tipi', en: 'Type conversion functions' },
};

export const CH_ERRORS: ChErrorEntry[] = [
  {
    slug: 'too-many-parts', group: 'server', docs: [DOC.insert, DOC.async],
    it: {
      summary: 'le insert creano parti più in fretta di quanto i merge le uniscano',
      short: 'Scrivi meno spesso e con più righe per volta. Non alzare il limite: è il freno che evita un guaio peggiore.',
      cause: [
        'Ogni insert in una tabella MergeTree crea una nuova parte su disco. I merge in background uniscono le parti piccole. Se le insert arrivano più in fretta dei merge, le parti si accumulano e, superata la soglia parts_to_throw_insert, ClickHouse rifiuta le nuove scritture.',
        'Nella versione provata async_insert è attivo di default: il server raccoglie le insert arrivate insieme e le scrive in un solo blocco. Non basta se un unico processo inserisce una riga, aspetta la risposta e poi inserisce la successiva: in quel caso non c’è niente da raccogliere e ogni riga diventa una parte.',
      ],
      setup: `Per non dover scrivere migliaia di volte ho abbassato la soglia a ${tm.limit} parti e fermato i merge con SYSTEM STOP MERGES. La sesta insert di una riga fallisce.`,
      diagnose: 'Conta le parti attive per tabella e partizione. Se il numero sale nel tempo invece di oscillare, i merge non tengono il passo.',
      fix: [
        'La soluzione migliore è raccogliere le righe nell’applicazione e inserirle a lotti (la documentazione consiglia almeno 1.000 righe per insert).',
        `Se non puoi controllare chi scrive, lascia lavorare gli insert asincroni: molti client in parallelo, tempo di raccolta fisso. Nella prova ${n(tm.inserts, 'it')} insert di una riga in parallelo hanno prodotto ${tm.new_parts} parti nuove invece di ${tm.inserts}. Il numero cambia da una macchina all’altra.`,
      ],
      careful: [
        'Lascia wait_for_async_insert = 1. Con 0 il client riceve l’ok prima che i dati siano scritti e un errore può passare inosservato.',
        'Se le parti restano alte anche con lotti grandi, controlla la chiave di partizione: i merge non uniscono parti di partizioni diverse.',
      ],
    },
    en: {
      summary: 'inserts create parts faster than merges can combine them',
      short: 'Write less often, with more rows each time. Do not just raise the limit: it is the brake that prevents a worse problem.',
      cause: [
        'Every insert into a MergeTree table creates a new part on disk. Background merges combine small parts. If inserts arrive faster than merges finish, parts pile up and, past parts_to_throw_insert, ClickHouse rejects new writes.',
        'In the version tested, async_insert is on by default: the server collects inserts that arrive together and writes them as one block. That does not help when a single process inserts one row, waits for the answer and inserts the next: there is nothing to collect, so every row becomes a part.',
      ],
      setup: `To avoid writing thousands of times I lowered the threshold to ${tm.limit} parts and stopped merges with SYSTEM STOP MERGES. The sixth single-row insert fails.`,
      diagnose: 'Count active parts per table and partition. If the number keeps climbing instead of going up and down, merges are not keeping up.',
      fix: [
        'The best fix is to buffer rows in the application and insert them in batches (the documentation recommends at least 1,000 rows per insert).',
        `If you cannot control the writers, let asynchronous inserts do the work: many parallel clients, a fixed collection window. In the test, ${n(tm.inserts, 'en')} parallel single-row inserts produced ${tm.new_parts} new parts instead of ${tm.inserts}. The number varies between machines.`,
      ],
      careful: [
        'Keep wait_for_async_insert = 1. With 0 the client gets an ok before the data is written, and a failure can go unnoticed.',
        'If parts stay high even with large batches, check the partitioning key: parts from different partitions are never merged.',
      ],
    },
  },
  {
    slug: 'memory-limit-exceeded', group: 'server', docs: [DOC.groupBy],
    it: {
      summary: 'la query supera la memoria concessa',
      short: 'Prima riduci i dati che la query tiene in memoria. Se il GROUP BY ha davvero milioni di chiavi, fallo traboccare su disco con max_bytes_before_external_group_by.',
      cause: [
        'Un GROUP BY tiene in RAM una voce per ogni chiave distinta, un JOIN tiene in RAM la tabella di destra, un ORDER BY senza LIMIT tiene tutto. Quando la query supera max_memory_usage, oppure il server supera il suo tetto totale, viene interrotta.',
      ],
      setup: 'Sei milioni di righe, tre milioni di chiavi e un limite abbassato a 200 milioni di byte, con il trabocco su disco disattivato.',
      diagnose: 'In system.query_log trovi il picco di memoria di ogni query e quante volte ha scritto su disco. La riga qui sotto è la query dopo la correzione.',
      fix: [
        'Con il trabocco su disco e due thread la stessa query finisce entro il limite. È più lenta, perché scrive e rilegge dati temporanei.',
        'Prima di usarlo, controlla se puoi filtrare prima, raggruppare per una chiave meno fine, usare uniq al posto di uniqExact o mettere la tabella piccola a destra nel JOIN.',
      ],
      careful: [
        'Alzare max_memory_usage sposta il problema: con più utenti insieme finisci il limite totale del server.',
        'La versione provata ha anche max_bytes_ratio_before_external_group_by, che attiva il trabocco in base alla memoria del server. Qui l’ho azzerato per avere un risultato ripetibile.',
      ],
    },
    en: {
      summary: 'the query needs more memory than it is allowed',
      short: 'First reduce what the query keeps in memory. If the GROUP BY really has millions of keys, let it spill to disk with max_bytes_before_external_group_by.',
      cause: [
        'A GROUP BY keeps one entry per distinct key in RAM, a JOIN keeps the right-hand table in RAM, an ORDER BY without LIMIT keeps everything. When a query passes max_memory_usage, or the server passes its total cap, it is stopped.',
      ],
      setup: 'Six million rows, three million keys and a limit lowered to 200 million bytes, with spilling to disk turned off.',
      diagnose: 'system.query_log records the memory peak of each query and how many times it wrote to disk. The row below is the query after the fix.',
      fix: [
        'With spilling to disk and two threads the same query finishes within the limit. It is slower, because it writes and reads temporary data.',
        'Before using it, check whether you can filter earlier, group by a coarser key, use uniq instead of uniqExact, or put the small table on the right side of the JOIN.',
      ],
      careful: [
        'Raising max_memory_usage only moves the problem: with several users at once you hit the server-wide limit.',
        'The version tested also has max_bytes_ratio_before_external_group_by, which enables spilling based on server memory. I set it to zero here to get a repeatable result.',
      ],
    },
  },
  {
    slug: 'too-many-partitions', group: 'server', docs: [DOC.partition],
    it: {
      summary: 'un solo insert tocca più di 100 partizioni',
      short: 'La chiave di partizione è troppo fine. Partiziona per mese, o non partizionare affatto, e metti la colonna selettiva in ORDER BY.',
      cause: [
        'Ogni partizione produce parti separate. Una chiave come l’id dell’utente o del prodotto crea migliaia di cartelle piccole che i merge non possono unire. max_partitions_per_insert_block (100 di default) ferma l’insert prima che il danno sia fatto.',
        'Il codice è 252, lo stesso di «Too many parts»: il testo del messaggio dice quale dei due problemi hai.',
      ],
      setup: 'Una tabella con PARTITION BY id e un insert di mille id diversi.',
      diagnose: 'Dopo la correzione system.parts mostra tre partizioni, una per mese.',
      fix: ['Ricrea la tabella con PARTITION BY toYYYYMM(giorno) e copia i dati. La chiave di partizione non si può cambiare con ALTER.'],
      careful: ['Alzare max_partitions_per_insert_block fa passare l’insert e lascia il problema nella tabella. Ha senso solo per un caricamento storico una tantum, se la chiave è già giusta.'],
    },
    en: {
      summary: 'a single insert touches more than 100 partitions',
      short: 'The partitioning key is too fine-grained. Partition by month, or not at all, and put the selective column in ORDER BY.',
      cause: [
        'Every partition produces separate parts. A key such as a user or product id creates thousands of small directories that merges can never combine. max_partitions_per_insert_block (100 by default) stops the insert before the damage is done.',
        'The code is 252, the same as “Too many parts”: the message text tells you which of the two you have.',
      ],
      setup: 'A table with PARTITION BY id and one insert of a thousand different ids.',
      diagnose: 'After the fix, system.parts shows three partitions, one per month.',
      fix: ['Recreate the table with PARTITION BY toYYYYMM(giorno) and copy the data. The partitioning key cannot be changed with ALTER.'],
      careful: ['Raising max_partitions_per_insert_block lets the insert through and leaves the problem in the table. It only makes sense for a one-off historical load when the key is already right.'],
    },
  },
  {
    slug: 'timeout-exceeded', group: 'server', docs: [DOC.primary],
    it: {
      summary: 'la query dura più di max_execution_time',
      short: 'Guarda quante righe legge. Di solito il filtro non usa la chiave di ordinamento e la query scorre tutta la tabella.',
      cause: [
        'max_execution_time è il tempo massimo di una query. Il limite è una protezione: la causa è quasi sempre il lavoro richiesto, cioè troppe righe lette o un calcolo costoso riga per riga.',
      ],
      setup: `Una tabella di ${n(to.rows_without_key, 'it')} righe ordinata per (utente, ts), una query che calcola un hash su ogni riga e un limite di 0,1 secondi.`,
      diagnose: 'EXPLAIN indexes = 1 mostra quanti granuli la chiave primaria riesce a saltare.',
      fix: [
        `Filtrando sulla prima colonna della chiave la query legge ${n(to.rows_with_key, 'it')} righe. Lo stesso conteggio filtrato su una colonna fuori chiave ne legge ${n(to.rows_without_key, 'it')}.`,
        'Se la query deve davvero leggere tutto (un report notturno, per esempio), alza il limite per quella sola query con SETTINGS max_execution_time, non per tutti.',
      ],
      careful: ['Il client HTTP o la libreria hanno un loro timeout, separato. Se scade quello, il messaggio è diverso e la query può continuare a girare sul server.'],
    },
    en: {
      summary: 'the query runs longer than max_execution_time',
      short: 'Look at how many rows it reads. Usually the filter does not use the sorting key and the query scans the whole table.',
      cause: ['max_execution_time is the maximum duration of a query. The limit is a safeguard: the cause is almost always the work requested, meaning too many rows read or an expensive per-row computation.'],
      setup: `A table of ${n(to.rows_without_key, 'en')} rows ordered by (utente, ts), a query that hashes every row and a limit of 0.1 seconds.`,
      diagnose: 'EXPLAIN indexes = 1 shows how many granules the primary key can skip.',
      fix: [
        `Filtering on the first key column, the query reads ${n(to.rows_with_key, 'en')} rows. The same count filtered on a column outside the key reads ${n(to.rows_without_key, 'en')}.`,
        'If the query really must read everything (a nightly report, say), raise the limit for that query only with SETTINGS max_execution_time, not for everyone.',
      ],
      careful: ['The HTTP client or driver has its own, separate timeout. If that one expires, the message is different and the query may keep running on the server.'],
    },
  },
  {
    slug: 'too-many-simultaneous-queries', group: 'server', docs: [DOC.processes],
    it: {
      summary: 'troppe query insieme per utente o per server',
      short: 'Vedi chi occupa i posti in system.processes. Poi accorcia o distribuisci le query; alza il limite solo se la macchina ha margine.',
      cause: [
        'ClickHouse limita le query contemporanee: per utente (max_concurrent_queries_for_user), per tutti (max_concurrent_queries_for_all_users) e per server (max_concurrent_queries). Un cruscotto con venti grafici apre venti query insieme.',
      ],
      setup: 'Un utente di prova con il limite a 2. Due query lente in corso, la terza viene rifiutata.',
      diagnose: 'system.processes elenca le query in esecuzione in questo momento, con utente e durata.',
      fix: [
        'Qui l’ho risolto alzando il limite dell’utente. In produzione conviene prima accorciare le query lente, usare la cache delle query per i grafici ripetuti e far ritentare il client dopo una breve pausa.',
      ],
      careful: ['Le query accettate si dividono CPU e memoria. Alzare il limite su una macchina già carica trasforma errori immediati in query lente o in errori di memoria.'],
    },
    en: {
      summary: 'too many queries at once, per user or per server',
      short: 'See who holds the slots in system.processes. Then shorten or spread out the queries; raise the limit only if the machine has headroom.',
      cause: ['ClickHouse limits concurrent queries per user (max_concurrent_queries_for_user), across users (max_concurrent_queries_for_all_users) and per server (max_concurrent_queries). A dashboard with twenty charts opens twenty queries at once.'],
      setup: 'A test user limited to 2. Two slow queries running, the third is rejected.',
      diagnose: 'system.processes lists the queries running right now, with user and duration.',
      fix: ['Here I solved it by raising the user’s limit. In production, first shorten the slow queries, use the query cache for repeated charts and have the client retry after a short pause.'],
      careful: ['Accepted queries share CPU and memory. Raising the limit on an already busy machine turns immediate errors into slow queries or memory errors.'],
    },
  },
  {
    slug: 'not-an-aggregate', group: 'query', docs: [DOC.groupBy],
    it: {
      summary: 'una colonna è in SELECT ma non in GROUP BY',
      short: 'Aggiungi la colonna al GROUP BY, oppure dì quale valore vuoi con any(), max() o argMax().',
      cause: ['Con GROUP BY paese ogni riga del risultato riassume molte righe. Per canale ci sono più valori possibili e ClickHouse non ne sceglie uno al posto tuo.'],
      setup: 'Tre ordini, due canali per lo stesso paese.',
      diagnose: 'Il messaggio nomina la colonna. La prima correzione aggiunge la colonna al raggruppamento:',
      fix: ['Le due query hanno significati diversi. La prima dà i ricavi per paese e canale. La seconda dà una riga per paese e un canale qualsiasi tra quelli presenti.'],
      careful: ['any() restituisce un valore non garantito. Se serve il canale dell’ultimo ordine, usa argMax(canale, creato_il).'],
    },
    en: {
      summary: 'a column is in SELECT but not in GROUP BY',
      short: 'Add the column to GROUP BY, or say which value you want with any(), max() or argMax().',
      cause: ['With GROUP BY paese each result row summarises many rows. canale has several possible values and ClickHouse will not pick one for you.'],
      setup: 'Three orders, two channels for the same country.',
      diagnose: 'The message names the column. The first fix adds it to the grouping:',
      fix: ['The two queries mean different things. The first gives revenue per country and channel. The second gives one row per country with an arbitrary channel among those present.'],
      careful: ['any() does not guarantee which value you get. If you need the channel of the latest order, use argMax(canale, creato_il).'],
    },
  },
  {
    slug: 'unknown-identifier', group: 'query', docs: [DOC.describe],
    it: {
      summary: 'il nome di una colonna o di un alias non esiste',
      short: 'Controlla il nome con DESCRIBE TABLE. Il messaggio spesso suggerisce quello giusto.',
      cause: ['La query usa un nome che non è né una colonna delle tabelle in FROM né un alias definito nella query. Capita per un refuso, per le maiuscole (i nomi le distinguono) o per una colonna di un’altra tabella.'],
      setup: 'import scritto al posto di importo.',
      diagnose: 'Elenca le colonne della tabella:',
      fix: ['Con il nome giusto la query passa.'],
      careful: ['Con più tabelle in JOIN scrivi tabella.colonna: l’errore indica subito da quale parte manca il nome.'],
    },
    en: {
      summary: 'a column or alias name does not exist',
      short: 'Check the name with DESCRIBE TABLE. The message often suggests the right one.',
      cause: ['The query uses a name that is neither a column of the tables in FROM nor an alias defined in the query. Usual reasons: a typo, letter case (names are case-sensitive) or a column from another table.'],
      setup: 'import typed instead of importo.',
      diagnose: 'List the table’s columns:',
      fix: ['With the right name the query runs.'],
      careful: ['With several joined tables write table.column: the error then shows which side lacks the name.'],
    },
  },
  {
    slug: 'unknown-table', group: 'query', docs: [DOC.tables],
    it: {
      summary: 'la tabella non esiste nel database in cui la cerchi',
      short: 'Scrivi database.tabella. Spesso la tabella c’è, ma in un database diverso da quello corrente.',
      cause: ['Senza prefisso ClickHouse cerca la tabella nel database corrente della connessione, che spesso è default. Le altre cause sono un refuso e una tabella non ancora creata.'],
      setup: 'ordine scritto al posto di ordini.',
      diagnose: 'Cerca la tabella in tutti i database a cui hai accesso:',
      fix: ['Usa il nome completo.'],
      careful: ['Su un cluster, una tabella creata senza ON CLUSTER esiste solo sul nodo che ha eseguito il comando: la stessa query può passare su un nodo e fallire su un altro.'],
    },
    en: {
      summary: 'the table does not exist in the database you are looking in',
      short: 'Write database.table. Often the table exists, just in a different database from the current one.',
      cause: ['Without a prefix ClickHouse looks for the table in the connection’s current database, often default. The other causes are a typo and a table that has not been created yet.'],
      setup: 'ordine typed instead of ordini.',
      diagnose: 'Search for the table across the databases you can access:',
      fix: ['Use the full name.'],
      careful: ['On a cluster, a table created without ON CLUSTER exists only on the node that ran the command: the same query can work on one node and fail on another.'],
    },
  },
  {
    slug: 'cannot-parse-text', group: 'query', docs: [DOC.convert],
    it: {
      summary: 'un numero con la virgola italiana non viene letto',
      short: 'ClickHouse legge il punto come separatore decimale. Togli i punti delle migliaia e sostituisci la virgola con il punto.',
      cause: ['I file esportati da Excel in italiano scrivono 1.234,50. ClickHouse si aspetta 1234.50 e si ferma al primo carattere che non capisce.'],
      setup: 'Una conversione diretta di ‘1.234,50’ in Decimal.',
      diagnose: 'Il messaggio dice fin dove è arrivata la lettura (parsed just). Dopo aver caricato un CSV con punto e virgola, i prezzi sono corretti:',
      fix: ['La prima query converte un valore. La seconda carica un CSV italiano leggendo il prezzo come testo e convertendolo durante l’insert.'],
      careful: [
        'Applica la sostituzione solo se sai che il file usa il formato italiano: su 1,234.50 in formato inglese darebbe un numero sbagliato senza errori.',
        'Le date in formato 31/12/2026 in questa versione vengono lette, perché date_time_input_format è best_effort di default. Il tipo Date con la funzione toDate invece non le accetta.',
      ],
    },
    en: {
      summary: 'a number with a decimal comma is not parsed',
      short: 'ClickHouse reads the dot as the decimal separator. Remove thousands dots and replace the comma with a dot.',
      cause: ['Files exported from a spreadsheet with European settings write 1.234,50. ClickHouse expects 1234.50 and stops at the first character it does not understand.'],
      setup: 'A direct conversion of ‘1.234,50’ to Decimal.',
      diagnose: 'The message says how far parsing got (parsed just). After loading a semicolon-separated CSV, the prices are correct:',
      fix: ['The first query converts one value. The second loads a European CSV, reading the price as text and converting it during the insert.'],
      careful: [
        'Apply the replacement only if you know the file uses the European format: on 1,234.50 it would produce a wrong number with no error.',
        'Dates written 31/12/2026 are parsed in this version, because date_time_input_format defaults to best_effort. The toDate function still rejects them.',
      ],
    },
  },
  {
    slug: 'illegal-type-of-argument', group: 'query', docs: [DOC.convert],
    it: {
      summary: 'una funzione riceve un tipo che non accetta',
      short: 'Di solito è un numero salvato come String. Convertilo, e conta le righe che non si convertono.',
      cause: ['sum, avg e le operazioni aritmetiche vogliono numeri. Capita con dati caricati da CSV o JSON in colonne String.'],
      setup: 'Una colonna di testo con due numeri e un n/d, sommata direttamente.',
      diagnose: 'Somma i valori convertibili e conta gli altri nella stessa query:',
      fix: ['La soluzione stabile è correggere il tipo della colonna, non convertire in ogni query.'],
      careful: ['Le funzioni OrZero trasformano i valori illeggibili in zero senza avvisare. Tieni sempre il conteggio delle righe scartate.'],
    },
    en: {
      summary: 'a function receives a type it does not accept',
      short: 'Usually a number stored as String. Convert it, and count the rows that fail to convert.',
      cause: ['sum, avg and arithmetic need numbers. This happens with data loaded from CSV or JSON into String columns.'],
      setup: 'A text column with two numbers and one n/d, summed directly.',
      diagnose: 'Sum the convertible values and count the rest in the same query:',
      fix: ['The durable fix is to change the column type, not to convert in every query.'],
      careful: ['OrZero functions turn unreadable values into zero silently. Always keep the count of rejected rows.'],
    },
  },
  {
    slug: 'readonly', group: 'access', docs: [DOC.access],
    it: {
      summary: 'l’utente o la sessione è in sola lettura',
      short: 'Controlla il valore di readonly. Se è 1, quell’utente non può scrivere né cambiare impostazioni, qualunque GRANT abbia.',
      cause: ['readonly = 1 permette solo letture. readonly = 2 permette letture e modifiche delle impostazioni. Il permesso di INSERT non basta se il profilo o l’utente è in sola lettura.'],
      setup: 'Un utente con GRANT INSERT e readonly = 1.',
      diagnose: 'Dalla sessione dell’utente:',
      fix: ['Con un amministratore, porta readonly a 0 solo per chi deve scrivere. Se il valore viene da un profilo, cambia il profilo.'],
      careful: ['La sola lettura è spesso voluta: un utente per cruscotti o per un agente AI deve restarci. In quel caso usa un secondo utente per le scritture.'],
    },
    en: {
      summary: 'the user or session is read-only',
      short: 'Check the value of readonly. If it is 1, that user cannot write or change settings, whatever grants it has.',
      cause: ['readonly = 1 allows reads only. readonly = 2 allows reads and changing settings. An INSERT grant is not enough if the profile or user is read-only.'],
      setup: 'A user with GRANT INSERT and readonly = 1.',
      diagnose: 'From that user’s session:',
      fix: ['As an administrator, set readonly to 0 only for those who must write. If the value comes from a profile, change the profile.'],
      careful: ['Read-only is often intentional: a dashboard user or an AI agent should stay that way. In that case use a second user for writes.'],
    },
  },
  {
    slug: 'access-denied', group: 'access', docs: [DOC.grant, DOC.access],
    it: {
      summary: 'manca un GRANT',
      short: 'Il messaggio dice quale permesso serve. Concedi quello, limitato alle colonne necessarie, non ALL.',
      cause: ['Un utente nuovo non vede le tabelle finché non riceve un permesso, direttamente o tramite un ruolo.'],
      setup: 'Un utente creato senza permessi che prova a leggere la tabella degli ordini.',
      diagnose: 'Dopo la correzione, SHOW GRANTS mostra esattamente cosa può fare l’utente:',
      fix: ['GRANT SELECT sulle sole colonne usate dal report. Per più utenti con le stesse esigenze, assegna il permesso a un ruolo.'],
      careful: ['I permessi sulle colonne non nascondono tutto: una vista materializzata o una tabella derivata sulle stesse righe ha i suoi permessi.'],
    },
    en: {
      summary: 'a grant is missing',
      short: 'The message says which privilege is needed. Grant that one, limited to the columns required, not ALL.',
      cause: ['A new user cannot read tables until it receives a privilege, directly or through a role.'],
      setup: 'A user created without privileges trying to read the orders table.',
      diagnose: 'After the fix, SHOW GRANTS shows exactly what the user can do:',
      fix: ['GRANT SELECT only on the columns the report uses. For several users with the same needs, grant to a role.'],
      careful: ['Column grants do not hide everything: a materialized view or derived table on the same rows has its own privileges.'],
    },
  },
];

export const chErrorEntry = (slug: string) => {
  const found = CH_ERRORS.find((e) => e.slug === slug);
  if (!found) throw new Error(`[clickhouse-errors] errore sconosciuto: ${slug}`);
  return found;
};

/** Il nome dell'errore come lo si cerca: la frase del messaggio, non la costante interna. */
const LABELS: Record<ChErrorSlug, string> = {
  'too-many-parts': 'Too many parts',
  'memory-limit-exceeded': 'Memory limit exceeded',
  'too-many-partitions': 'Too many partitions',
  'timeout-exceeded': 'Timeout exceeded',
  'too-many-simultaneous-queries': 'Too many simultaneous queries',
  'not-an-aggregate': 'NOT_AN_AGGREGATE',
  'unknown-identifier': 'Unknown identifier',
  'unknown-table': 'Unknown table',
  'cannot-parse-text': 'Cannot parse string',
  'illegal-type-of-argument': 'Illegal type of argument',
  readonly: 'Readonly mode',
  'access-denied': 'Not enough privileges',
};

/** Pagina del polo per un errore, per ChLayout. */
export const chErrorPage = (slug: string, lang: ChLang): ChPage => {
  const entry = chErrorEntry(slug);
  const { code } = chErrorRun(slug);
  const label = LABELS[entry.slug];
  const text = entry[lang];
  const full = lang === 'it' ? `${label} (${code}) in ClickHouse: causa e soluzione` : `${label} (${code}) in ClickHouse: cause and fix`;
  return {
    path: lang === 'it' ? chErrorPath(slug) : chErrorEnPath(slug),
    source: 'src/lib/clickhouse-errors.ts',
    label,
    title: full.length <= 60 ? full : `${label} (${code}) | ClickHouse`,
    description: `${lang === 'it' ? 'Errore' : 'Error'} ${code} ${chErrorRun(slug).name}: ${text.summary}. ${lang === 'it' ? 'Riprodotto e risolto su un server vero, con SQL.' : 'Reproduced and fixed on a real server, with SQL.'}`,
    h1: `${label} (${lang === 'it' ? 'codice' : 'code'} ${code})`,
    dateModified: CH_ERRORS_DATE,
    kind: 'proof',
  };
};

export const CH_ERROR_ORDER: readonly string[] = CH_ERROR_SLUGS;

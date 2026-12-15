-- ClickHouse Health Check — GinnyTech (https://ginnytech.it/clickhouse/health-check/)
-- Script di SOLA LETTURA: interroga soltanto le tabelle di sistema (system.parts, system.merges,
-- system.mutations, system.query_log). Non legge le righe delle tue tabelle di business.
-- Uso: esegui le quattro query (ognuna produce righe JSONEachRow), incolla l'output nella pagina di analisi.
-- L'analisi avviene nel tuo browser: nessun dato viene inviato.
-- Privacy: la sezione "queries" contiene il testo NORMALIZZATO delle query (letterali rimossi), che puo'
-- mostrare nomi di tabelle e colonne. Se e' sensibile, elimina il campo "sample" dall'output.
-- Utente consigliato: un utente dedicato con SELECT sulle sole tabelle system.* citate.

-- 1) Parti attive, partizioni e compressione per tabella
SELECT
    'parts' AS section,
    database,
    table,
    count() AS parts,
    uniqExact(partition) AS partitions,
    max(parts_per_partition) AS max_parts_per_partition,
    sum(rows) AS rows,
    sum(data_compressed_bytes) AS bytes_compressed,
    sum(data_uncompressed_bytes) AS bytes_uncompressed
FROM
(
    SELECT
        database, table, partition, rows, data_compressed_bytes, data_uncompressed_bytes,
        count() OVER (PARTITION BY database, table, partition) AS parts_per_partition
    FROM system.parts
    WHERE active AND database NOT IN ('system', 'INFORMATION_SCHEMA', 'information_schema')
)
GROUP BY database, table
ORDER BY bytes_compressed DESC
LIMIT 200
FORMAT JSONEachRow;

-- 2) Merge in corso
SELECT
    'merges' AS section,
    count() AS running,
    max(elapsed) AS max_elapsed_seconds
FROM system.merges
FORMAT JSONEachRow;

-- 3) Mutazioni non completate
SELECT
    'mutations' AS section,
    count() AS pending,
    max(dateDiff('second', create_time, now())) AS oldest_age_seconds,
    countIf(latest_fail_reason != '') AS failing
FROM system.mutations
WHERE NOT is_done
FORMAT JSONEachRow;

-- 4) Query piu' costose degli ultimi 7 giorni (richiede il query_log abilitato)
SELECT
    'queries' AS section,
    toString(normalized_query_hash) AS query_hash,
    count() AS executions,
    round(avg(query_duration_ms)) AS avg_ms,
    round(quantile(0.95)(query_duration_ms)) AS p95_ms,
    max(memory_usage) AS max_memory_bytes,
    sum(read_bytes) AS total_read_bytes,
    sum(read_rows) AS total_read_rows,
    sum(result_rows) AS total_result_rows,
    substringUTF8(normalizeQuery(any(query)), 1, 160) AS sample
FROM system.query_log
WHERE type = 'QueryFinish'
  AND event_date >= today() - 7
  AND is_initial_query
  AND query_kind = 'Select'
GROUP BY normalized_query_hash
ORDER BY total_read_bytes DESC
LIMIT 20
FORMAT JSONEachRow;

-- ClickHouse Health Check — GinnyTech (https://ginnytech.it/en/clickhouse/health-check/)
-- READ-ONLY script: it only queries system tables (system.parts, system.merges,
-- system.mutations, system.query_log). It does not read the rows of your business tables.
-- Usage: run the four queries (each produces JSONEachRow lines), paste the output into the analysis page.
-- The analysis happens in your browser: no data is sent anywhere.
-- Privacy: the "queries" section contains the NORMALISED text of the queries (literals removed), which may
-- reveal table and column names. If that is sensitive, delete the "sample" field from the output.
-- Recommended user: a dedicated user with SELECT on the system.* tables listed above only.

-- 1) Active parts, partitions and compression per table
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

-- 2) Running merges
SELECT
    'merges' AS section,
    count() AS running,
    max(elapsed) AS max_elapsed_seconds
FROM system.merges
FORMAT JSONEachRow;

-- 3) Unfinished mutations
SELECT
    'mutations' AS section,
    count() AS pending,
    max(dateDiff('second', create_time, now())) AS oldest_age_seconds,
    countIf(latest_fail_reason != '') AS failing
FROM system.mutations
WHERE NOT is_done
FORMAT JSONEachRow;

-- 4) Most expensive queries of the last 7 days (requires query_log to be enabled)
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

import type { TermBody } from '../../../lib/glossary';

/**
 * English glossary, batch 1. Hand-written translation of the Italian bodies in
 * src/data/glossary/bodies/ (same structure, same numbers). Keyed by the English slug;
 * `related` also uses English slugs. The SQL is the same as the Italian one apart from comments.
 */
export const bodiesEn01: Record<string, TermBody> = {
  clickhouse: {
    why: `A database built to record orders struggles when you ask it to sum a hundred million event rows to find out which channel performs best. ClickHouse was born for this second kind of work: it answers aggregate questions over large volumes in fractions of a second, even on modest hardware. For an analytics team that means querying the raw events instead of summarising them in advance and losing detail.`,
    how: `ClickHouse stores data by column, compresses it very efficiently and sorts it by the key chosen when the table is created, usually with the MergeTree engine. A query reads only the columns it needs and skips the blocks that the sorting key and the indexes rule out. Data is loaded in large blocks, not row by row, and transformed on the fly with materialized views. To choose the sorting key, look at the most frequent filters and put the most selective column first.`,
    example: `An events table holds 2 billion rows with 40 columns. The question "how many unique users per country yesterday" touches three columns: date, country and user identifier. With the table sorted by date, ClickHouse reads only yesterday's partition and the columns involved, about 4 GB instead of the 600 GB total, and answers in under a second. The same calculation in a row-oriented database would read almost the whole table.`,
    sql: `CREATE TABLE events
(
    event_date Date,
    event_time DateTime,
    user_id UInt64,
    event_name LowCardinality(String),
    country LowCardinality(String)
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(event_date)
ORDER BY (event_name, event_date, user_id);

SELECT country, uniqExact(user_id) AS users
FROM events
WHERE event_date = yesterday()
GROUP BY country
ORDER BY users DESC;`,
    pitfalls: `Using ClickHouse as a transactional database, frequently updating and deleting single rows: that is not its job and those operations are expensive. A typical mistake is inserting a few records at a time, creating too many small blocks to merge later. Another is choosing the sorting key without looking at the real queries, losing the main advantage. Finally, joins between huge tables need care: it is often better to denormalise or to use dictionaries for the small dimensions.`,
    related: ['mergetree', 'columnar-storage', 'materialized-view', 'olap', 'partitioning'],
  },

  mergetree: {
    why: `ClickHouse can insert millions of rows per second and answer in milliseconds on queries over billions of rows, and much of that performance depends on how MergeTree organises data on disk. Whoever understands how it works picks a good sorting key and good partitions and gets fast answers; whoever ignores it gets a slow table on the same hardware. It is the engine behind almost every production table.`,
    how: `Every insert creates a "part" sorted by the ORDER BY key, and a background process merges small parts into larger ones. The index is sparse: it does not record every row but one value every 8,192, so it uses little memory and lets the engine skip blocks that do not contain the filtered values. The sorting key should follow the most frequent filters, putting columns with fewer distinct values first. PARTITION BY splits data into ranges, usually monthly, and serves mainly for management, such as dropping old data.`,
    example: `An events table sorted by (user_id, event_time) answers questions about a single user well, but a query such as "all purchase events from yesterday" has to scan the whole table: 11 seconds. Recreated with ORDER BY (event_name, event_date, user_id), the same query skips almost every block and answers in 0.15 seconds. The choice of key changed the timing by about seventy times without changing the data or the hardware.`,
    sql: `CREATE TABLE events
(
    event_date Date,
    event_time DateTime,
    event_name LowCardinality(String),
    user_id UInt64
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(event_date)
ORDER BY (event_name, event_date, user_id)
TTL event_date + INTERVAL 24 MONTH;`,
    pitfalls: `Inserting a few rows at a time creates a huge number of small parts that merging cannot keep up with, with the risk of "too many parts" errors: insert in blocks of tens of thousands of rows instead. Partitioning by day, or by a value with many distinct elements, produces too many partitions and slows everything down. Another mistake is thinking the primary key guarantees uniqueness: in MergeTree it only sorts and indexes, and duplicate rows can coexist. For frequent updates and deletes, other engines exist.`,
    related: ['clickhouse', 'materialized-view', 'partitioning', 'columnar-storage', 'olap'],
  },

  'materialized-view': {
    why: `A dashboard that sums a billion rows every morning to show yesterday's revenue is slow and expensive, and it is slow for everyone who opens it. A materialized view computes the answer in advance and stores it, so reading costs as much as reading a small table. In ClickHouse the mechanism is even more useful: the view is updated on every insert of new data, so aggregated results are always fresh without recomputing anything.`,
    how: `In ClickHouse a materialized view is a query applied to every block of data inserted into the source table, writing the result into a destination table. For aggregations you use an engine such as AggregatingMergeTree or SummingMergeTree, which combines partial results correctly. The destination table holds aggregate states and is read with merge functions. The view acts only on new data: to include historical data you need a one-off backfill.`,
    example: `An events table receives 50 million rows a day. The dashboard shows unique users and counts by hour and country. Querying the raw table takes 8 seconds and reads 90 GB. With a materialized view that aggregates by hour and country, the destination table grows by about 20,000 rows a day and the same dashboard answers in 40 milliseconds, reading a few megabytes, with values updated within a second of the events arriving.`,
    sql: `CREATE TABLE events_hourly
(
    hour DateTime,
    country LowCardinality(String),
    events SimpleAggregateFunction(sum, UInt64)
)
ENGINE = AggregatingMergeTree
ORDER BY (hour, country);

CREATE MATERIALIZED VIEW events_hourly_mv TO events_hourly AS
SELECT toStartOfHour(event_time) AS hour, country, count() AS events
FROM events
GROUP BY hour, country;`,
    pitfalls: `The view processes only data inserted after its creation: forgetting to backfill the history produces a table that looks right and is not. A frequent mistake is reading the destination table with a plain sum when it holds partial states that have not been merged yet, getting wrong values if you do not use the merge functions. Another problem: the view does not see updates or deletes in the source. Finally, too many views on the same table slow down every insert.`,
    related: ['clickhouse', 'mergetree', 'olap', 'columnar-storage', 'data-warehouse'],
  },

  'columnar-storage': {
    why: `Analysis almost always asks to read a few columns over very many rows: total revenue, number of users per country. A row-oriented store is forced to read the fields you did not ask for too, while a column-oriented one is not. This difference in physical organisation is the main reason analytical databases are much faster and more compact than transactional ones holding the same data.`,
    how: `In a columnar format the values of the same column are stored next to each other. This brings three advantages. Only the columns the query needs are read. Similar, contiguous values compress very well, with encodings such as dictionary or delta from the previous value. Operations can run on blocks of values at once, exploiting CPU vectorisation. Parquet and ORC are file formats, while ClickHouse or BigQuery apply the same principle inside their engines.`,
    example: `A table of 500 million rows has 30 columns and takes 400 GB in row format. The query "sum of revenue by month" uses two columns. In a row store it reads all 400 GB; in a column store it reads the two columns, which compressed come to about 6 GB. Total size also drops: with typical compression of 5 to 10 times, the same table takes 40-80 GB, and less data to read means faster answers and lower costs.`,
    pitfalls: `The columnar format is not suited to reading or writing whole single rows, as in an application that shows a customer's order: there the row format is more efficient. A common mistake is selecting all columns with SELECT *, losing the main advantage. Also, frequent writes of a few records fragment the files; it is better to accumulate and write in blocks. Finally, data ordering matters: sorting by the most frequently filtered column greatly improves compression and selective reading.`,
    related: ['parquet', 'clickhouse', 'olap', 'oltp', 'data-warehouse'],
  },

  olap: {
    why: `A database designed to record orders is not built to answer "how did revenue change by category and by country over the last three years", and vice versa. Online analytical processing (OLAP) describes the systems designed for this second kind of work: complex read questions over large volumes of data, aggregated along many dimensions. Understanding the difference from OLTP explains why reports are not run on the application's database.`,
    how: `OLAP systems organise data for analysis: columnar storage, fact and dimension tables, pre-computed aggregations. Typical operations are "slice" (fixing one value of a dimension), "dice" (selecting a subset), "roll-up" (aggregating to a higher level, from month to year) and "drill-down" (going into the detail). There are few users compared with transactional systems, but queries read millions of rows. Data is loaded in blocks, with periodic or continuous updates, instead of being modified row by row.`,
    example: `A transactional database with 800 million sales rows takes 3 minutes to compute revenue by category and month and briefly blocks the cash registers. The same archive loaded into a columnar OLAP system such as ClickHouse reads only three columns and answers in 0.4 seconds, without touching the till system. An analyst can explore year, quarter, month and product in turn, going down a level with near-instant answers.`,
    sql: `SELECT
    toStartOfMonth(sale_date) AS month,
    category,
    sum(amount_eur) AS revenue,
    uniqExact(customer_id) AS customers
FROM sales
WHERE sale_date >= '2024-01-01'
GROUP BY month, category
ORDER BY month, revenue DESC;`,
    pitfalls: `Using an OLAP system as if it were transactional, updating and deleting single rows, is inefficient and often unsupported. A second mistake is loading data without modelling it: analysis on raw tables produces numbers that are inconsistent across teams. People forget that the data is a copy with some delay: an OLAP report may not reflect the latest order. Finally, there is no sharp divide: many modern systems, the so-called HTAP ones, try to combine the two, with trade-offs to weigh case by case.`,
    related: ['oltp', 'data-warehouse', 'columnar-storage', 'clickhouse', 'star-schema'],
  },

  oltp: {
    why: `Every time a customer pays, updates an address or books a seat, a system has to record the operation quickly, correctly and without conflicts with thousands of others. Online transactional processing (OLTP) describes the databases designed for this flow of short read and write operations. They are the heart of applications and the source from which almost all analytical data originates, so knowing them helps you understand what you can ask of them and what you cannot.`,
    how: `OLTP systems store data by row, in normalised tables that avoid duplication, with indexes to find a record quickly and ACID guarantees for consistency. Typical operations touch few rows, such as finding an order or inserting one, and must complete in milliseconds, with many requests in parallel. Performance is measured in transactions per second and in latency. Heavy analysis is moved to a copy, in an OLAP system, so as not to slow down the application.`,
    example: `An online shop records 150 orders a minute in its PostgreSQL database: each one writes an order row, updates stock and records the payment in an 8-millisecond transaction. An analyst runs on the same database a query that aggregates a year of orders: after 40 seconds the payment latency rises from 8 to 900 milliseconds and some customers see an error. Moving the analysis to a replica or to a warehouse makes the problem disappear.`,
    pitfalls: `Running reports and analysis directly on the production database is the most common cause of application slowdowns. Another mistake is denormalising too early, losing the consistency that makes the system reliable. Indexes get added without criteria: every index speeds up a read and slows down every write. Finally, the structure of an OLTP database reflects how the application works, not the analysts' questions: using it directly for analysis produces complicated queries and inconsistent definitions.`,
    related: ['olap', 'acid', 'cdc', 'data-warehouse', 'etl'],
  },

  partitioning: {
    why: `A table with five years of events grows until every query has to leaf through all of it, even if you only care about last week. Partitioning splits a dataset into smaller parts according to a criterion, usually time, and lets engines skip the irrelevant ones. It reduces read costs and times and simplifies data lifecycle management: dropping an old month becomes a single operation instead of a row-by-row delete.`,
    how: `Choose the partition key among the columns used most often in filters, with a limited number of distinct values: usually the date, at day or month level. The engine keeps an index of partitions and, when the query has a filter on the key, reads only those it needs. Aim for a balance in size: partitions of hundreds of megabytes to a few gigabytes. In a database like ClickHouse you use PARTITION BY; in a data lake you use folders named after the value. Define retention rules, such as dropping partitions older than 24 months.`,
    example: `A table of 3 billion rows holds 36 months of events, with no partition key. A query on the last month reads the whole table: 14 seconds. With monthly partitioning it reads only one thirty-sixth and answers in 0.6 seconds. When the 24-month retention expires, a single statement drops the oldest partition in a fraction of a second, leaving no unused space and without slowing down the inserts in progress.`,
    sql: `ALTER TABLE events DROP PARTITION 202511;

SELECT partition, sum(rows) AS rows, formatReadableSize(sum(bytes_on_disk)) AS size
FROM system.parts
WHERE table = 'events' AND active
GROUP BY partition
ORDER BY partition;`,
    pitfalls: `Too many small partitions, for example one per hour on a small table, cost more than they save. Another mistake is partitioning by a column the queries do not filter on: you pay the complexity without the benefit. People think partitioning replaces sorting and indexes, but it works at a coarser level and must be combined with them. Finally, changing the partition key on an already large table requires rewriting the data: it is a decision to make carefully at the start.`,
    related: ['hive-style-partitioning', 'mergetree', 'parquet', 'data-lake', 'clickhouse'],
  },

  'data-warehouse': {
    why: `When marketing says there are 1,200 new customers and finance counts 1,050, arguing about the numbers takes more time than the analysis. A data warehouse solves the problem at the root: it gathers data from different systems in one place, applies shared definitions and stores it in a form designed to answer questions. It becomes the single source from which dashboards, reports and analyses start, and the only place where "active customer" has a single meaning.`,
    how: `Data arrives from operational systems through loading pipelines, is cleaned and modelled into fact tables (measurable events, such as orders) and dimension tables (context, such as customer and product), often with a star schema. Transformations are written in SQL and versioned, for example with dbt, with tests on keys and values. Users do not query the raw tables but the final models. Permissions are controlled by role, and the freshness and quality of loaded data are monitored.`,
    example: `A company with three sources, e-commerce, CRM and advertising platform, loads orders, customers and spend every night. In the warehouse the "orders" table holds 480,000 rows, linked to the "customers" dimension with a unique key and to the "channels" dimension. The question "how much does each channel return per euro spent in the last quarter" takes a query of about a dozen lines, and the result is the same for everyone, because the definition of net revenue is written once in the model.`,
    sql: `SELECT
    c.channel_name,
    r.revenue,
    sp.spend,
    round(r.revenue / sp.spend, 2) AS roas
FROM (SELECT channel_id, sum(net_revenue_eur) AS revenue
      FROM fact_orders WHERE order_date >= '2026-07-01' GROUP BY channel_id) r
JOIN (SELECT channel_id, sum(spend_eur) AS spend
      FROM fact_spend WHERE date >= '2026-07-01' GROUP BY channel_id) sp USING (channel_id)
JOIN dim_channel c USING (channel_id)
ORDER BY roas DESC;`,
    pitfalls: `People build a huge warehouse before knowing which decisions it must support, and after a year nobody trusts the data. A frequent mistake is leaving definitions in individual teams' spreadsheets, recreating the problem the warehouse was meant to solve. Another is loading everything without quality checks: a column that changes meaning breaks reports without warning. Finally, each model needs an owner, otherwise nobody fixes it when the source changes.`,
    related: ['data-lake', 'etl', 'elt', 'star-schema', 'olap'],
  },

  etl: {
    why: `Before cloud warehouses, analytical databases were expensive and rigid, so data was carefully transformed before loading, to use little space and compute. That logic is still present in many companies and in many regulated contexts, so knowing ETL helps you read existing systems and know when it is the right choice. Understanding the difference from ELT avoids redoing everything or maintaining processes that are no longer needed.`,
    how: `The process has three phases in the order that gives it its name. Extraction from the operational sources; transformation on an intermediate server, where data is cleaned, joined, converted in format and aggregated; loading of the result into the warehouse. The logic is written in a dedicated tool or in scripts, and jobs are scheduled with an orchestrator. Every run is logged and the quantities are checked: rows read, discarded, loaded. An incremental load, which brings only what changed since the last run, reduces times and costs.`,
    example: `Every night a job reads 1.2 million sales rows from three stores, converts currencies to euros, unifies product codes and discards rows with a null price, 340 on average. It loads 1,199,660 rows into the warehouse, sorted by product. The job takes 45 minutes and the reports are ready in the morning. If a store sends its files late, the job waits or skips that store, and the report flags the gap instead of showing an incomplete total.`,
    pitfalls: `Transforming before loading loses the original data: if a rule was wrong, fixing it means re-extracting from the sources, which may no longer keep the history. Another flaw is logic scattered across graphical tools that are hard to version and that nobody can review. Finally, overnight jobs without monitoring fail silently and the problem emerges only when someone notices an empty report; you need alerts on the outcome and on the number of rows loaded.`,
    related: ['elt', 'data-warehouse', 'cdc', 'idempotence', 'monitoring'],
  },

  elt: {
    why: `In the traditional model data was transformed on an intermediate server before loading, because the target database was expensive and underpowered. Today cloud warehouses compute fast and at low cost, so it pays to reverse the order: load the raw data straight away and transform it inside the warehouse. The advantage is practical: if a business rule changes, you recompute from the original data without re-extracting from the sources.`,
    how: `The process has three steps. Extraction: a connector reads data from the sources (databases, applications, files). Loading: data arrives in the warehouse without significant changes, in a "raw" area. Transformation: SQL models, usually managed with a tool such as dbt, produce the clean and aggregated tables, with tests and documentation. The history of the transformations lives in version control. Cleaning, integration and metric calculation thus become reviewable code, instead of logic hidden inside a graphical tool.`,
    example: `A company extracts orders from an application and loads them into the warehouse as a raw table of 3 million rows. A SQL model then computes net revenue by subtracting returns and discounts. When finance decides to exclude shipping costs from revenue, one line of the model is changed and the table is regenerated in a few minutes, for all past months too. With a transformation before loading it would have meant re-extracting three years of orders.`,
    sql: `CREATE TABLE marts.orders_clean
ENGINE = MergeTree
ORDER BY order_id AS
SELECT
    order_id,
    customer_id,
    order_date,
    gross_amount - discount_amount - refund_amount AS net_revenue_eur
FROM raw.orders
WHERE status != 'cancelled';`,
    pitfalls: `Loading everything without criteria brings along personal data that is not needed and creates storage costs and compliance risks; minimisation must be applied already at extraction. Another mistake is leaving analysts to query the raw area, where the data contains duplicates and anomalous values. Finally, ELT is not always better: when sensitive data must be pseudonymised before leaving the source system, a transformation beforehand (ETL) may be required by regulation.`,
    related: ['etl', 'data-warehouse', 'data-lake', 'cdc', 'data-contract'],
  },

  idempotence: {
    why: `In distributed systems, network failures force operations to be retried: the sender does not know whether the request arrived and sends it again. If the operation is not idempotent, every new attempt repeats the effect, with double charges or duplicate rows. Making an operation idempotent means that repeating it, once or ten times, leaves the system in the same state. It is the property that lets you retry without fear, and the simplest way to get correct results.`,
    how: `There are three techniques. The first is to use an idempotency key: every request carries a unique identifier and the receiver remembers those already processed. The second is to write with "replace or insert" on a natural key, instead of a simple append: a second run rewrites the same values. The third is to recompute whole partitions: a job that reprocesses 20 November deletes and rewrites that partition, producing the same result on every run.`,
    example: `A job loads the previous day's data into a table every night. If it fails halfway and is rerun, with an "append" write the first 40,000 records end up twice and the day's revenue comes out 18% too high. Rewriting the job so that it deletes the day's partition and reloads it, a second run produces exactly the same result as the first, and repeated attempts no longer change the totals.`,
    sql: `-- table partitioned by day: PARTITION BY sale_date
ALTER TABLE sales DROP PARTITION '2026-11-20';

INSERT INTO sales
SELECT * FROM staging_sales
WHERE sale_date = '2026-11-20';`,
    pitfalls: `The typical mistake is to confuse idempotence with having no effects: an idempotent operation still produces an effect, but only the first time. A second mistake concerns external effects, such as sending an email: a repeated send cannot be undone, and you need a key that prevents the second one. Idempotency keys must expire after an adequate time, but not too early, otherwise a late resend is processed as new. Finally, test with the real failure: run the job twice and compare the results.`,
    related: ['exactly-once-semantics', 'etl', 'cdc', 'dead-letter-queue', 'consumer-group-kafka'],
  },

  'star-schema': {
    why: `Analysts want to answer business questions without having to understand the internal structure of operational systems. The star schema is the simplest and most widespread model for this purpose: a fact table in the centre, with the measures, surrounded by dimension tables, with the context. The structure is easy to understand, queries are short and fast, and you can explore the same data from many points of view without rewriting anything.`,
    how: `The fact table holds one row per business event at a declared granularity (for example one order line), the keys to the dimensions and the additive numeric measures, such as quantity and amount. Dimensions (customer, product, date, channel) are denormalised tables with many descriptive attributes, each with a unique key. Queries join the facts to the dimensions needed and aggregate. A date dimension is prepared with attributes such as week, month and holidays. You decide how to treat dimensions that change over time, keeping history or not.`,
    example: `A shop has a fact table with 480 million order rows and four dimensions: date, product, customer, channel. The question "revenue by category and channel in the fourth quarter, new customers only" needs a join with three dimensions and a filter, a query of about ten lines that answers in half a second. Adding a "promotion" dimension to an existing fact is a simple operation: a new key in the fact and a new table, without touching the others.`,
    sql: `SELECT
    p.category,
    ch.channel_name,
    sum(f.amount_eur) AS revenue
FROM fact_order_lines f
JOIN dim_product p ON p.product_id = f.product_id
JOIN dim_channel ch ON ch.channel_id = f.channel_id
JOIN dim_date d ON d.date_id = f.date_id
WHERE d.quarter = 4 AND d.year = 2025
GROUP BY p.category, ch.channel_name
ORDER BY revenue DESC;`,
    pitfalls: `Mixing events of different granularity in a single fact table, such as orders and order lines, leads to wrong sums. Another mistake is summing non-additive measures, for example a unit price or a percentage, which must be recomputed from their components. The date dimension gets neglected, with weeks and holidays computed by different functions in every report. Finally, facts are allowed to hold keys with no match in the dimensions: the rows disappear in the joins and the totals do not add up. You need referential integrity tests.`,
    related: ['snowflake-schema', 'dimensions', 'granularity', 'data-warehouse', 'olap'],
  },
};

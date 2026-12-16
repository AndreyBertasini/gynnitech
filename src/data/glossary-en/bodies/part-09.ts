import type { TermBody } from '../../../lib/glossary';

/** English glossary, batch 9: contracts, partitioning layout and infrastructure operations. Hand-written translation of the Italian bodies. */
export const bodiesEn09: Record<string, TermBody> = {
  'backward-compatibility': {
    why: `Changing the structure of an event seems trivial until a consumer that has not yet been updated can no longer read it and a dashboard stops. In an ecosystem with many independent producers and consumers you cannot update them all at the same moment, so the schema must be able to evolve without breaking anyone. Backward compatibility is the rule that makes this gradual evolution possible.`,
    how: `A schema is backward compatible when a consumer updated to the new version can also read data written with the previous version. In practice additive changes are safe: adding an optional field or one with a default value, removing an optional field. Renaming a field, changing a type and adding a required field without a default are risky or forbidden. A schema registry checks these rules at publication time and rejects an incompatible version before it reaches production.`,
    example: `An "order" event has the fields id and amount. The team wants to add "currency". If the field is declared with default "EUR", new consumers read both old messages (currency absent, therefore EUR) and new ones: the change is compatible. If instead "currency" were required with no default, old messages would not have the value and reading would fail. To change the type of "amount" from integer to decimal you create a new field and migrate with a period of double writing.`,
    pitfalls: `Backward compatibility gets confused with forward compatibility: the second requires old consumers to read new data and imposes different rules. Another mistake is relying on team discipline with no automatic check: one careless rename is enough. Finally, respecting syntactic compatibility is not enough if the meaning changes: if "amount" goes from net to gross with the same name and type, no check flags it and reports come out wrong.`,
    related: ['schema-registry', 'data-contract', 'topic-kafka', 'kafka-connect'],
  },

  'data-contract': {
    why: `A product team renames a column in its database without telling anyone and the next day the revenue dashboard shows zero. It happens because whoever produces the data and whoever uses it have no written agreement. The data contract establishes what is promised: structure, meaning, quality and timing, with an owner for each. It shifts attention from fixing breakages in dashboards to preventing them at the source.`,
    how: `A contract describes, in a machine-readable format, the schema (fields and types), the semantics (what each field means and in what units), the quality rules (maximum percentage of nulls, key uniqueness), the service objectives (data freshness, availability) and the evolution rules, such as backward compatibility. It is verified automatically in the pipeline: a change that violates the contract fails the check before going to production. Each contract is assigned an owner who answers for violations.`,
    example: `The orders team publishes a table with the contract: order_id unique and not null, amount in euros with two decimals, updated within fifteen minutes of the event. One day a change turns the amount into cents. The automatic check detects that the maximum value goes from 4,000 to 400,000 and blocks the release. Without a contract the error would have reached the reports, with revenue overstated a hundredfold and about ten people hunting for the cause.`,
    pitfalls: `A contract that is written and never verified automatically soon becomes out-of-date documentation. Another mistake is defining it only from the technical side, forgetting the meaning: "active customer" makes sense only if the definition is unique and shared. It also happens that the contract is imposed from above without the producers' consent, and they work around it. Finally, contracts that are too rigid block every change; you need clear evolution rules and a path for changing safely.`,
    related: ['schema-registry', 'backward-compatibility', 'sla', 'tracking-plan', 'observability'],
  },

  'hive-style-partitioning': {
    why: `A folder with three years of files and a single table forces every query to read everything, even when only yesterday is needed. Hive-style partitioning encodes the values of the partition columns in the file path, for example year=2026/month=11/day=20. Query engines recognise the convention and read only the folders that match the filters, drastically reducing the data read. It is today the de facto standard for organising a data lake.`,
    how: `Files are laid out in folders named key=value, nested for the chosen columns. The engine (Athena, Spark, Trino, DuckDB) reads the folder names as virtual columns and, with a filter such as WHERE year = 2026 AND month = 11, skips the others. You choose as partition low-cardinality columns that are often used in filters, typically the date. The goal is files of adequate size, usually between 128 MB and 1 GB, because too many small partitions slow queries down.`,
    example: `A year of events takes 1.8 TB across unstructured files. Reorganised into s3://data/events/year=2026/month=11/day=20/ with Parquet files of about 250 MB, a query on 20 November alone reads 5 GB instead of 1.8 TB, that is 0.3% of the data. On Athena, which bills by quantity read, the cost falls from about 9 dollars to just over two cents, and the time from minutes to a few seconds.`,
    sql: `SELECT event_name, count(*) AS events
FROM lake.events
WHERE year = 2026 AND month = 11 AND day = 20
GROUP BY event_name
ORDER BY events DESC;`,
    pitfalls: `Partitioning by a column with very many values, such as the user identifier, creates millions of tiny folders and makes everything slower. Another mistake is partitioning by a criterion that no query uses in its filter, getting the cost of the structure without the benefit. Forgetting to update the catalogue with new partitions makes the data invisible. Finally, the convention applies to names: year=2026 and Year=2026 are different partitions, and one inconsistent write is enough to split the data.`,
    related: ['partitioning', 'parquet', 'data-lake', 'athena', 's3'],
  },

  iac: {
    why: `When infrastructure is created with clicks in the console, nobody knows exactly what exists and reproducing it in another environment takes days and memory. Describing infrastructure as code makes every resource tracked, reviewable and repeatable: the same file creates the same test, staging and production environment. For a data team it means being able to rebuild a pipeline after an incident in minutes, and knowing who changed what and when.`,
    how: `You write in declarative files what must exist: buckets, databases, roles, networks, permissions. A tool such as Terraform compares the desired state with the real one and computes a plan of changes to review before applying them. The files live in a repository with change review and automatic checks; shared state is kept in a protected place. Environments are parameterised with variables and manual changes in the console are avoided, which would make reality diverge from the code.`,
    example: `A team has to create a test environment identical to production: an S3 bucket with encryption, a three-node ClickHouse cluster, two roles with minimal permissions. With the existing Terraform files, the plan command shows 14 resources to create and after review the environment is ready in twenty minutes. Before, the same operation took two days and produced unintended differences, including a test bucket without encryption that nobody had noticed.`,
    pitfalls: `Modifying resources by hand in the console makes the real state diverge from the code, and at the next apply the manual changes are undone or produce errors. A serious mistake is putting secrets, such as passwords or keys, in the code files: they must be handled with a dedicated service. Control is also lost when a single enormous file describes everything: small, reusable modules make changes safer. Finally, applying without reviewing the plan can delete resources with data inside.`,
    related: ['terraform', 'observability', 'monitoring', 'sla'],
  },

  terraform: {
    why: `Maintaining a data infrastructure by clicking in a cloud provider's console produces environments that differ from one another and cannot be reproduced. Terraform lets you describe the infrastructure in text files and apply it repeatably on any supported provider: Amazon, Google, Azure and many data services. Every change goes through a review like code, and the production environment can be rebuilt from scratch starting from the files, with less risk and less dependence on one person's memory.`,
    how: `You write in a declarative language (HCL) the list of resources and their properties. The initialisation command downloads the provider plugins; the plan command compares the desired state with the recorded one and shows the planned changes; the apply command carries them out. The state is saved in a shared place with locking, to avoid simultaneous changes. Resources are organised into reusable modules, environments are parameterised with variables and an automatic check on the plan is added to change reviews.`,
    example: `A data team defines a "datalake" module that creates an S3 bucket with encryption and versioning, a read role for analysts and a write role for the pipeline. It uses it three times, for development, testing and production, changing only the name and the spending limits. A review finds that the plan for a change deletes and recreates the production bucket, with the data inside: the change is corrected before applying, avoiding a loss that would have cost days of recovery.`,
    codeLabel: 'HCL example (Terraform)',
    sql: `resource "aws_s3_bucket" "datalake" {
  bucket = "company-datalake-prod"
}

resource "aws_s3_bucket_versioning" "datalake" {
  bucket = aws_s3_bucket.datalake.id
  versioning_configuration {
    status = "Enabled"
  }
}`,
    pitfalls: `Applying without reading the plan: a changed property can mean destroying and recreating a resource with data inside. Another mistake is keeping secrets, such as passwords and keys, in the files or in the state, which should instead be protected and encrypted. Control is lost when some changes are still made by hand in the console: the state no longer matches reality. Finally, a single file for the whole environment becomes unmanageable; small modules and separate states per environment reduce the blast radius of an error.`,
    related: ['iac', 's3', 'glue', 'observability', 'sla'],
  },

  monitoring: {
    why: `A service can be broken for hours without anyone noticing, until a customer phones. Monitoring continuously collects measurements on the state of systems, such as load, errors, response times and data delay, and alerts when something goes out of bounds. For a data pipeline it means finding out in five minutes that the overnight load did not start, instead of finding out when the sales director sees an empty report at nine.`,
    how: `You define the metrics that describe the system's health: availability, error rate, latency, volume of data loaded, freshness (age of the latest data) and quality (nulls, duplicates). They are collected with a metrics system and displayed in panels. Alerts are set on meaningful thresholds, preferring those tied to the impact on users, and routed to a person or an on-call rota. For each alert a short response procedure is written. Alerts that fire needlessly are reviewed periodically.`,
    example: `A pipeline must complete loading by 6:30. Monitoring measures the freshness of the orders table: at 6:45 the latest data dates from 22:10 the previous day and an alert goes to the owner, with a link to the procedure. At 7:05 it turns out an authentication has expired, it is renewed and the load completes at 7:40. Without an alert, the cause would have emerged at 9:30 with the empty report, and the day of analysis would have been lost.`,
    sql: `SELECT
    table,
    max(updated_at) AS last_update,
    dateDiff('minute', max(updated_at), now()) AS minutes_stale
FROM monitoring.table_updates
GROUP BY table
HAVING minutes_stale > 60
ORDER BY minutes_stale DESC;`,
    pitfalls: `The most widespread flaw is too many alerts: when they ring constantly for irrelevant things, people stop responding and miss the important one. Another is monitoring resources (CPU, memory) and not results: the server is healthy but the data is old. Monitoring the monitoring gets neglected, and when the tool goes down nobody knows. Finally, an alert without an owner and a procedure produces ignored notifications. It must be tied to a person, a justified threshold and an action.`,
    related: ['observability', 'sla', 'dead-letter-queue', 'backpressure', 'data-contract'],
  },

  observability: {
    why: `When a system behaves strangely, monitoring says that something is wrong, but not why. Observability is the ability to understand a system's internal state from what it emits: logs, metrics and traces. It matters above all with distributed architectures and data pipelines, where an error in one place appears elsewhere looking different, and where the costliest problems are the ones nobody had planned to check.`,
    how: `It rests on three kinds of signal. Logs are textual or structured events with the detail of what happened. Metrics are numbers aggregated over time, such as requests per second or errors. Traces follow a single request across several services, showing where time goes. Systems are instrumented with correlation identifiers, so that different signals from the same event can be linked, and enough detail is kept to ask new questions, not just to recognise already-known problems. For data, quality and provenance signals are added.`,
    example: `A dashboard shows revenue halved compared with yesterday. Monitoring flags the anomaly but not the cause. With observability, the trace of the load shows the transformation step discarded 48% of rows after a change in the source. The log gives the reason: a "currency" field arrived in lower case and the filter does not recognise it. The fix takes ten minutes and the problem is closed within 35 minutes of the report, instead of a morning of guesses.`,
    pitfalls: `People think it is enough to collect everything: logs and traces with no structure and no common identifiers produce costs and no answers. Another mistake is recording personal data in logs, which end up copied into systems with wider access than the database. Code is instrumented only after the first incident, when it is already needed. Finally, observability does not replace alerts: it serves to investigate, while alerts serve to know there is something to investigate, and they must be designed together.`,
    related: ['monitoring', 'sla', 'dead-letter-queue', 'data-contract', 'pii'],
  },

  sla: {
    why: `When a service is slow or down, without a written commitment the discussion boils down to "I think it should be faster". A service level agreement fixes in measurable terms what the provider commits to guaranteeing, and what happens if it does not. It applies between companies and customers, but also between internal teams: if the data team promises that the sales report will be ready by 7:00, others can build their own decisions on it.`,
    how: `You define one or more service level indicators, for example availability, response time, data freshness, and for each a measurable target and the measurement period. You establish how it is measured, who measures it and how results are communicated. You describe the consequences of failing to meet it: credits, escalation, remediation plan. Internally, tighter internal service objectives are used, leaving a margin against the commitment made externally. You compute the error budget, that is, the downtime tolerated in the period.`,
    example: `The data team commits to making the updated orders table available by 7:00 on 99% of working days. In a quarter of 63 working days, the error budget is 0.63 days: at most one delay. Halfway through the quarter a failure causes two delays and the team, having exceeded the budget, suspends new features for a few weeks and works on reliability. At the end of the period the indicator is 61 days out of 63, that is 96.8%, below target, and the team presents a recovery plan.`,
    pitfalls: `Setting unrealistic targets, such as 100% availability, which is not achievable and leads to never meeting them. Another mistake is measuring what is easy, for example server uptime, and not what the user cares about, such as data freshness. A commitment without automatic measurement is not verifiable: disputes become matters of opinion. Finally, an SLA without agreed consequences or without an owner changes nothing in the behaviour of the people involved.`,
    related: ['monitoring', 'observability', 'data-contract', 'dead-letter-queue', 'backpressure'],
  },
};

-- Nessun order_by: dbt-clickhouse crea la tabella con ORDER BY tuple(), cioè senza chiave.
{{ config(materialized='table') }}
select order_id, customer_id, ordered_at, status, amount, updated_at from {{ source('raw', 'orders') }}

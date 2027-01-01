{{ config(materialized='table', order_by='(customer_id, ordered_at)') }}
select order_id, customer_id, ordered_at, status, amount, updated_at from {{ source('raw', 'orders') }}

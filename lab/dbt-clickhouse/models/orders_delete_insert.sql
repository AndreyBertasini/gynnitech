{{ config(materialized='incremental', incremental_strategy='delete+insert', unique_key='order_id', order_by='(customer_id, ordered_at)') }}
select order_id, customer_id, ordered_at, status, amount, updated_at from {{ source('raw', 'orders') }}
{% if is_incremental() %} where updated_at > (select max(updated_at) from {{ this }}) {% endif %}

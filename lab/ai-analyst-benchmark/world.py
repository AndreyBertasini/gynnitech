"""Azienda e-commerce fittizia, anno 2025, deterministica. Importi in centesimi (interi)."""
import random
from datetime import date, timedelta

SEED = 2025
COUNTRIES = ["IT", "DE", "FR", "ES", "NL"]
SEGMENTS = ["consumer", "business"]
CATEGORIES = ["Elettronica", "Casa", "Abbigliamento", "Sport", "Libri"]
CHANNELS = ["web", "app", "marketplace"]
AD_CHANNELS = ["search", "social", "email", "display"]
YEAR_START, YEAR_END = date(2025, 1, 1), date(2025, 12, 31)


def build(seed=SEED, n_customers=5000, n_products=200, n_orders=60000):
    rng = random.Random(seed)
    days = (YEAR_END - YEAR_START).days + 1
    customers = [{"customer_id": i, "country": rng.choices(COUNTRIES, [40, 20, 18, 14, 8])[0],
                  "segment": rng.choices(SEGMENTS, [80, 20])[0],
                  "signup_date": date(2024, 1, 1) + timedelta(rng.randrange(731))}
                 for i in range(1, n_customers + 1)]
    products = [{"product_id": i, "category": CATEGORIES[i % len(CATEGORIES)],
                 "list_price": rng.randrange(500, 40000)} for i in range(1, n_products + 1)]
    orders, items, refunds = [], [], []
    weights = [1.0 + 0.6 * (d >= 304) + 0.25 * (d % 7 >= 5) + d / 1500 for d in range(days)]
    order_days = sorted(rng.choices(range(days), weights, k=n_orders))
    for oid, d in enumerate(order_days, 1):
        day = YEAR_START + timedelta(d)
        cust = rng.choice(customers)
        while cust["signup_date"] > day:
            cust = rng.choice(customers)
        status = "cancelled" if rng.random() < 0.08 else "completed"
        lines = []
        for prod in rng.sample(products, rng.choices([1, 2, 3, 4], [55, 25, 14, 6])[0]):
            lines.append({"order_id": oid, "product_id": prod["product_id"],
                          "quantity": rng.choices([1, 2, 3], [80, 15, 5])[0], "unit_price": prod["list_price"]})
        gross = sum(l["quantity"] * l["unit_price"] for l in lines)
        discount = gross * rng.choice([5, 10, 15]) // 100 if rng.random() < 0.2 else 0
        orders.append({"order_id": oid, "customer_id": cust["customer_id"], "order_date": day,
                       "channel": rng.choices(CHANNELS, [55, 30, 15])[0], "status": status, "discount": discount})
        items += lines
        if status == "completed" and rng.random() < 0.06:
            refunds.append({"refund_id": len(refunds) + 1, "order_id": oid,
                            "refund_date": min(day + timedelta(rng.randrange(1, 30)), YEAR_END),
                            "amount": (gross - discount) * rng.choice([25, 50, 100]) // 100})
    spend = [{"day": YEAR_START + timedelta(d), "channel": ch,
              "spend": rng.randrange(5000, 60000) * (13 if d >= 304 else 10) // 10}
             for d in range(days) for ch in AD_CHANNELS]
    return {"customers": customers, "products": products, "orders": orders,
            "order_items": items, "refunds": refunds, "marketing_spend": spend}


DDL = {
    "customers": "customer_id UInt32, country LowCardinality(String), segment LowCardinality(String), signup_date Date",
    "products": "product_id UInt32, category LowCardinality(String), list_price Decimal(12,2)",
    "orders": "order_id UInt32, customer_id UInt32, order_date Date, channel LowCardinality(String), status LowCardinality(String), discount Decimal(12,2)",
    "order_items": "order_id UInt32, product_id UInt32, quantity UInt16, unit_price Decimal(12,2)",
    "refunds": "refund_id UInt32, order_id UInt32, refund_date Date, amount Decimal(12,2)",
    "marketing_spend": "day Date, channel LowCardinality(String), spend Decimal(12,2)",
}
MONEY = {"list_price", "discount", "unit_price", "amount", "spend"}

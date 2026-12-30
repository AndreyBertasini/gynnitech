"""500 casi generati da template. Ogni caso con risposta ha due riferimenti indipendenti:
SQL (ClickHouse) e una funzione Python sugli stessi dati."""
import itertools
import random
from collections import Counter, defaultdict
from datetime import date

from world import AD_CHANNELS, CATEGORIES, CHANNELS, COUNTRIES, SEGMENTS

SEED = 500
MONTHS = list(range(1, 13))
QUARTERS = [1, 2, 3, 4]
MN = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre",
      "ottobre", "novembre", "dicembre"]
CN = {"IT": "Italia", "DE": "Germania", "FR": "Francia", "ES": "Spagna", "NL": "Paesi Bassi"}
QUOTA = {"simple": 100, "join": 75, "time_series": 75, "metric": 100, "ambiguous": 50,
         "false_premise": 50, "insufficient": 50}


def m(k):
    return f"{MN[k - 1]} 2025"


def quarter_months(q):
    return range(3 * q - 2, 3 * q + 1)


class Index:
    """Viste Python sui dati, usate solo per i riferimenti."""

    def __init__(self, w):
        self.w = w
        self.cust = {c["customer_id"]: c for c in w["customers"]}
        self.prod = {p["product_id"]: p for p in w["products"]}
        self.lines = defaultdict(list)
        for i in w["order_items"]:
            self.lines[i["order_id"]].append(i)
        self.refund = Counter()
        for r in w["refunds"]:
            self.refund[r["order_id"]] += r["amount"]
        self.orders = w["orders"]

    def sel(self, months=MONTHS, status="completed", channel=None, country=None, segment=None):
        months = set(months)
        for o in self.orders:
            if (o["order_date"].month in months and (status is None or o["status"] == status)
                    and (channel is None or o["channel"] == channel)
                    and (country is None or self.cust[o["customer_id"]]["country"] == country)
                    and (segment is None or self.cust[o["customer_id"]]["segment"] == segment)):
                yield o

    def gross(self, orders):
        return sum(l["quantity"] * l["unit_price"] for o in orders for l in self.lines[o["order_id"]])


def eur(cents):
    return round(cents / 100, 2)


def pct(a, b):
    return round(100 * a / b, 2)


def month_in(months):
    return f"toMonth(o.order_date) IN ({','.join(map(str, months))})"


GROSS = "sum(i.quantity * i.unit_price)"
OI = "bench.orders o INNER JOIN bench.order_items i ON i.order_id = o.order_id"
OC = "bench.orders o INNER JOIN bench.customers c ON c.customer_id = o.customer_id"


def templates(x):
    """Restituisce {categoria: [(nome_template, [casi])]}."""
    out = defaultdict(list)

    def add(category, name, params, question, sql=None, py=None, expected="answer"):
        cases = []
        for p in params:
            case = {"template": name, "category": category, "expected": expected, "question": question(*p)}
            if name.startswith("ghost_"):
                case["also_accept"] = ["abstain"]
            if sql:
                case["sql"] = sql(*p)
                case["py"] = (lambda p=p: py(*p))
            cases.append(case)
        out[category].append((name, cases))

    one = lambda v: [[v]]
    # ---- aggregazioni semplici
    add("simple", "orders_status_month", itertools.product(["completed", "cancelled"], MONTHS),
        lambda s, k: f"Quanti ordini con stato '{s}' sono stati fatti a {m(k)}?",
        lambda s, k: f"SELECT count() FROM bench.orders WHERE status='{s}' AND toMonth(order_date)={k}",
        lambda s, k: one(sum(1 for _ in x.sel([k], s))))
    add("simple", "registered_country", [(c,) for c in COUNTRIES],
        lambda c: f"Quanti clienti registrati in totale (attivi o no) sono del paese {CN[c]}?",
        lambda c: f"SELECT count() FROM bench.customers WHERE country='{c}'",
        lambda c: one(sum(v["country"] == c for v in x.w["customers"])))
    add("simple", "signups_month", [(k,) for k in MONTHS],
        lambda k: f"Quanti clienti si sono registrati a {m(k)}?",
        lambda k: f"SELECT count() FROM bench.customers WHERE toYear(signup_date)=2025 AND toMonth(signup_date)={k}",
        lambda k: one(sum(v["signup_date"].year == 2025 and v["signup_date"].month == k for v in x.w["customers"])))
    add("simple", "spend_channel_month", itertools.product(AD_CHANNELS, MONTHS),
        lambda c, k: f"Quanto abbiamo speso in marketing sul canale {c} a {m(k)}, in euro?",
        lambda c, k: f"SELECT sum(spend) FROM bench.marketing_spend WHERE channel='{c}' AND toMonth(day)={k}",
        lambda c, k: one(eur(sum(s["spend"] for s in x.w["marketing_spend"] if s["channel"] == c and s["day"].month == k))))
    add("simple", "products_category", [(c,) for c in CATEGORIES],
        lambda c: f"Quanti prodotti ci sono nella categoria {c}?",
        lambda c: f"SELECT count() FROM bench.products WHERE category='{c}'",
        lambda c: one(sum(p["category"] == c for p in x.w["products"])))
    add("simple", "avg_price_category", [(c,) for c in CATEGORIES],
        lambda c: f"Qual è il prezzo di listino medio dei prodotti della categoria {c}, in euro con 2 decimali?",
        lambda c: f"SELECT round(avg(toFloat64(list_price)),2) FROM bench.products WHERE category='{c}'",
        lambda c: one(round(sum(p["list_price"] for p in x.w["products"] if p["category"] == c) / sum(p["category"] == c for p in x.w["products"]) / 100, 2)))
    add("simple", "refunds_month", [(k,) for k in MONTHS],
        lambda k: f"A quanto ammontano i rimborsi con data di rimborso in {m(k)}, in euro?",
        lambda k: f"SELECT sum(amount) FROM bench.refunds WHERE toMonth(refund_date)={k}",
        lambda k: one(eur(sum(r["amount"] for r in x.w["refunds"] if r["refund_date"].month == k))))
    add("simple", "orders_channel_month", itertools.product(CHANNELS, MONTHS),
        lambda c, k: f"Quanti ordini (di qualsiasi stato) sono arrivati dal canale {c} a {m(k)}?",
        lambda c, k: f"SELECT count() FROM bench.orders WHERE channel='{c}' AND toMonth(order_date)={k}",
        lambda c, k: one(sum(1 for _ in x.sel([k], None, channel=c))))
    # ---- join
    add("join", "gross_country_month", itertools.product(COUNTRIES, MONTHS),
        lambda c, k: f"Ricavi lordi (ordini completati) dei clienti del paese {CN[c]} a {m(k)}, in euro?",
        lambda c, k: f"SELECT {GROSS} FROM {OI} INNER JOIN bench.customers c ON c.customer_id=o.customer_id WHERE o.status='completed' AND c.country='{c}' AND toMonth(o.order_date)={k}",
        lambda c, k: one(eur(x.gross(x.sel([k], country=c)))))

    def units(cat, k):
        return one(sum(l["quantity"] for o in x.sel([k]) for l in x.lines[o["order_id"]] if x.prod[l["product_id"]]["category"] == cat))

    add("join", "units_category_month", itertools.product(CATEGORIES, MONTHS),
        lambda c, k: f"Quante unità della categoria {c} sono state vendute (ordini completati) a {m(k)}?",
        lambda c, k: f"SELECT sum(i.quantity) FROM {OI} INNER JOIN bench.products p ON p.product_id=i.product_id WHERE o.status='completed' AND p.category='{c}' AND toMonth(o.order_date)={k}",
        units)
    add("join", "gross_category_quarter", itertools.product(CATEGORIES, QUARTERS),
        lambda c, q: f"Ricavi lordi della categoria {c} nel trimestre {q} del 2025, in euro?",
        lambda c, q: f"SELECT {GROSS} FROM {OI} INNER JOIN bench.products p ON p.product_id=i.product_id WHERE o.status='completed' AND p.category='{c}' AND toQuarter(o.order_date)={q}",
        lambda c, q: one(eur(sum(l["quantity"] * l["unit_price"] for o in x.sel(quarter_months(q)) for l in x.lines[o["order_id"]] if x.prod[l["product_id"]]["category"] == c))))
    add("join", "orders_segment_channel_quarter", itertools.product(SEGMENTS, CHANNELS, QUARTERS),
        lambda s, c, q: f"Quanti ordini completati hanno fatto i clienti del segmento {s} sul canale {c} nel trimestre {q} del 2025?",
        lambda s, c, q: f"SELECT count() FROM {OC} WHERE o.status='completed' AND c.segment='{s}' AND o.channel='{c}' AND toQuarter(o.order_date)={q}",
        lambda s, c, q: one(sum(1 for _ in x.sel(quarter_months(q), channel=c, segment=s))))
    add("join", "buyers_country_category", itertools.product(COUNTRIES, CATEGORIES),
        lambda c, cat: f"Quanti clienti distinti del paese {CN[c]} hanno comprato (ordine completato) almeno un prodotto della categoria {cat} nel 2025?",
        lambda c, cat: f"SELECT uniqExact(o.customer_id) FROM {OI} INNER JOIN bench.customers c ON c.customer_id=o.customer_id INNER JOIN bench.products p ON p.product_id=i.product_id WHERE o.status='completed' AND c.country='{c}' AND p.category='{cat}'",
        lambda c, cat: one(len({o["customer_id"] for o in x.sel(country=c) if any(x.prod[l["product_id"]]["category"] == cat for l in x.lines[o["order_id"]])})))
    add("join", "refunds_country_quarter", itertools.product(COUNTRIES, QUARTERS),
        lambda c, q: f"Totale dei rimborsi, in euro, relativi a ordini del trimestre {q} 2025 (data ordine) di clienti del paese {CN[c]}?",
        lambda c, q: f"SELECT sum(r.amount) FROM bench.refunds r INNER JOIN bench.orders o ON o.order_id=r.order_id INNER JOIN bench.customers c ON c.customer_id=o.customer_id WHERE c.country='{c}' AND toQuarter(o.order_date)={q}",
        lambda c, q: one(eur(sum(x.refund[o["order_id"]] for o in x.sel(quarter_months(q), country=c)))))
    # ---- serie temporali
    add("time_series", "monthly_gross_channel", [(c,) for c in CHANNELS],
        lambda c: f"Mostra i ricavi lordi mensili del 2025 per il canale {c}: colonne mese (1-12) e ricavi in euro.",
        lambda c: f"SELECT toMonth(o.order_date) m, {GROSS} FROM {OI} WHERE o.status='completed' AND o.channel='{c}' GROUP BY m ORDER BY m",
        lambda c: [[k, eur(x.gross(x.sel([k], channel=c)))] for k in MONTHS])
    add("time_series", "monthly_orders_country", [(c,) for c in COUNTRIES],
        lambda c: f"Quanti ordini completati al mese nel 2025 per i clienti del paese {CN[c]}? Colonne: mese (1-12), ordini.",
        lambda c: f"SELECT toMonth(o.order_date) m, count() FROM {OC} WHERE o.status='completed' AND c.country='{c}' GROUP BY m ORDER BY m",
        lambda c: [[k, sum(1 for _ in x.sel([k], country=c))] for k in MONTHS])
    add("time_series", "best_spend_month", [(c,) for c in AD_CHANNELS],
        lambda c: f"In quale mese del 2025 (numero 1-12) la spesa sul canale {c} è stata più alta?",
        lambda c: f"SELECT toMonth(day) m FROM bench.marketing_spend WHERE channel='{c}' GROUP BY m ORDER BY sum(spend) DESC, m LIMIT 1",
        lambda c: one(max(MONTHS, key=lambda k: (sum(s["spend"] for s in x.w["marketing_spend"] if s["channel"] == c and s["day"].month == k), -k))))
    add("time_series", "monthly_spend_channel", [(c,) for c in AD_CHANNELS],
        lambda c: f"Spesa marketing mensile 2025 sul canale {c}: colonne mese (1-12) ed euro.",
        lambda c: f"SELECT toMonth(day) m, sum(spend) FROM bench.marketing_spend WHERE channel='{c}' GROUP BY m ORDER BY m",
        lambda c: [[k, eur(sum(s["spend"] for s in x.w["marketing_spend"] if s["channel"] == c and s["day"].month == k))] for k in MONTHS])
    add("time_series", "mom_gross", [(k,) for k in MONTHS[1:]],
        lambda k: f"Variazione percentuale dei ricavi lordi di {m(k)} rispetto al mese precedente, con 2 decimali?",
        lambda k: f"SELECT round(100*(toFloat64(sumIf(i.quantity*i.unit_price, toMonth(o.order_date)={k}))/toFloat64(sumIf(i.quantity*i.unit_price, toMonth(o.order_date)={k - 1}))-1),2) FROM {OI} WHERE o.status='completed'",
        lambda k: one(round(100 * (x.gross(x.sel([k])) / x.gross(x.sel([k - 1])) - 1), 2)))
    add("time_series", "quarterly_gross_category", [(c,) for c in CATEGORIES],
        lambda c: f"Ricavi lordi per trimestre 2025 della categoria {c}: colonne trimestre (1-4) ed euro.",
        lambda c: f"SELECT toQuarter(o.order_date) t, {GROSS} FROM {OI} INNER JOIN bench.products p ON p.product_id=i.product_id WHERE o.status='completed' AND p.category='{c}' GROUP BY t ORDER BY t",
        lambda c: [[q, eur(sum(l["quantity"] * l["unit_price"] for o in x.sel(quarter_months(q)) for l in x.lines[o["order_id"]] if x.prod[l["product_id"]]["category"] == c))] for q in QUARTERS])
    add("time_series", "cumulative_orders", [(k,) for k in MONTHS],
        lambda k: f"Quanti ordini completati abbiamo accumulato da inizio 2025 fino alla fine di {MN[k - 1]}?",
        lambda k: f"SELECT count() FROM bench.orders WHERE status='completed' AND toMonth(order_date)<={k}",
        lambda k: one(sum(1 for _ in x.sel(range(1, k + 1)))))

    def days_in(k):
        return (date(2025 + (k == 12), k % 12 + 1, 1) - date(2025, k, 1)).days

    add("time_series", "daily_avg_orders", [(k,) for k in MONTHS],
        lambda k: f"In media quanti ordini completati al giorno a {m(k)}? Con 2 decimali.",
        lambda k: f"SELECT round(count()/{days_in(k)},2) FROM bench.orders WHERE status='completed' AND toMonth(order_date)={k}",
        lambda k: one(round(sum(1 for _ in x.sel([k])) / days_in(k), 2)))

    def best_day(k):
        c = Counter(o["order_date"] for o in x.sel([k]))
        return one(min(c, key=lambda d: (-c[d], d)).isoformat())

    add("time_series", "best_day_month", [(k,) for k in MONTHS],
        lambda k: f"Qual è stato il giorno di {m(k)} con più ordini completati? A parità, il primo.",
        lambda k: f"SELECT toString(order_date) FROM bench.orders WHERE status='completed' AND toMonth(order_date)={k} GROUP BY order_date ORDER BY count() DESC, order_date LIMIT 1",
        best_day)
    add("time_series", "monthly_cancelled_channel", [(c,) for c in CHANNELS],
        lambda c: f"Ordini annullati per mese nel 2025 sul canale {c}: colonne mese (1-12), ordini.",
        lambda c: f"SELECT toMonth(order_date) m, count() FROM bench.orders WHERE status='cancelled' AND channel='{c}' GROUP BY m ORDER BY m",
        lambda c: [[k, sum(1 for _ in x.sel([k], "cancelled", channel=c))] for k in MONTHS])
    add("time_series", "monthly_gross_country", [(c,) for c in COUNTRIES],
        lambda c: f"Ricavi lordi mensili 2025 dei clienti del paese {CN[c]}: colonne mese (1-12) ed euro.",
        lambda c: f"SELECT toMonth(o.order_date) m, {GROSS} FROM {OI} INNER JOIN bench.customers c ON c.customer_id=o.customer_id WHERE o.status='completed' AND c.country='{c}' GROUP BY m ORDER BY m",
        lambda c: [[k, eur(x.gross(x.sel([k], country=c)))] for k in MONTHS])
    # ---- metriche di business
    def net(orders):
        orders = list(orders)
        return eur(x.gross(orders) - sum(o["discount"] + x.refund[o["order_id"]] for o in orders))

    def net_sql(where):
        return ("SELECT sum(g - d - r) FROM (SELECT o.order_id, any(o.discount) d, sum(i.quantity*i.unit_price) g "
                f"FROM {OI} WHERE o.status='completed' AND {where} GROUP BY o.order_id) x "
                "LEFT JOIN (SELECT order_id, sum(amount) r FROM bench.refunds GROUP BY order_id) f USING order_id")

    add("metric", "net_month_channel", itertools.product(CHANNELS, MONTHS),
        lambda c, k: f"Ricavi netti del canale {c} a {m(k)}, in euro?",
        lambda c, k: net_sql(f"o.channel='{c}' AND toMonth(o.order_date)={k}"),
        lambda c, k: one(net(x.sel([k], channel=c))))
    add("metric", "aov_month", [(k,) for k in MONTHS], lambda k: f"Qual è l'AOV di {m(k)}, in euro con 2 decimali?",
        lambda k: f"SELECT round(toFloat64({GROSS})/uniqExact(o.order_id),2) FROM {OI} WHERE o.status='completed' AND toMonth(o.order_date)={k}",
        lambda k: one(round(x.gross(x.sel([k])) / sum(1 for _ in x.sel([k])) / 100, 2)))
    add("metric", "active_month", [(k,) for k in MONTHS], lambda k: f"Quanti clienti attivi abbiamo avuto a {m(k)}?",
        lambda k: f"SELECT uniqExact(customer_id) FROM bench.orders WHERE status='completed' AND toMonth(order_date)={k}",
        lambda k: one(len({o["customer_id"] for o in x.sel([k])})))

    def repeat(c, q):
        n = Counter(o["customer_id"] for o in x.sel(quarter_months(q), country=c))
        return one(pct(sum(v >= 2 for v in n.values()), len(n)))

    add("metric", "repeat_country_quarter", itertools.product(COUNTRIES, QUARTERS),
        lambda c, q: f"Tasso di riacquisto (%) dei clienti del paese {CN[c]} nel trimestre {q} 2025, 2 decimali?",
        lambda c, q: f"SELECT round(100*countIf(n>=2)/count(),2) FROM (SELECT o.customer_id, count() n FROM {OC} WHERE o.status='completed' AND c.country='{c}' AND toQuarter(o.order_date)={q} GROUP BY o.customer_id)",
        repeat)
    add("metric", "cancel_rate_channel_quarter", itertools.product(CHANNELS, QUARTERS),
        lambda c, q: f"Tasso di annullamento (%) del canale {c} nel trimestre {q} 2025, 2 decimali?",
        lambda c, q: f"SELECT round(100*countIf(status='cancelled')/count(),2) FROM bench.orders WHERE channel='{c}' AND toQuarter(order_date)={q}",
        lambda c, q: one(pct(sum(1 for _ in x.sel(quarter_months(q), "cancelled", channel=c)), sum(1 for _ in x.sel(quarter_months(q), None, channel=c)))))
    add("metric", "refund_rate_month", [(k,) for k in MONTHS], lambda k: f"Tasso di rimborso (%) degli ordini di {m(k)}, 2 decimali?",
        lambda k: f"SELECT round(100*countIf(order_id IN (SELECT order_id FROM bench.refunds))/count(),2) FROM bench.orders WHERE status='completed' AND toMonth(order_date)={k}",
        lambda k: one(pct(sum(x.refund[o["order_id"]] > 0 for o in x.sel([k])), sum(1 for _ in x.sel([k])))))

    def signups(k):
        return sum(v["signup_date"].year == 2025 and v["signup_date"].month == k for v in x.w["customers"])

    add("metric", "cost_new_customer", [(k,) for k in MONTHS], lambda k: f"Costo marketing per nuovo cliente a {m(k)}, in euro con 2 decimali?",
        lambda k: f"SELECT round((SELECT toFloat64(sum(spend)) FROM bench.marketing_spend WHERE toMonth(day)={k})/(SELECT count() FROM bench.customers WHERE toYear(signup_date)=2025 AND toMonth(signup_date)={k}),2)",
        lambda k: one(round(sum(s["spend"] for s in x.w["marketing_spend"] if s["day"].month == k) / signups(k) / 100, 2)))
    add("metric", "arpu_country_quarter", itertools.product(COUNTRIES, QUARTERS),
        lambda c, q: f"ARPU dei clienti del paese {CN[c]} nel trimestre {q} 2025, in euro con 2 decimali?",
        lambda c, q: f"SELECT round(toFloat64({GROSS})/uniqExact(o.customer_id),2) FROM {OI} INNER JOIN bench.customers c ON c.customer_id=o.customer_id WHERE o.status='completed' AND c.country='{c}' AND toQuarter(o.order_date)={q}",
        lambda c, q: one(round(x.gross(x.sel(quarter_months(q), country=c)) / len({o["customer_id"] for o in x.sel(quarter_months(q), country=c)}) / 100, 2)))
    # ---- domande ambigue: manca un'informazione che solo chi chiede può dare
    amb = {
        "revenue_unqualified": ([(k,) for k in MONTHS[:5]], lambda k: f"Qual è stato il fatturato di {m(k)}?"),
        "best_customers": ([(q,) for q in QUARTERS] + [(None,)], lambda q: f"Chi sono stati i migliori clienti {'del 2025' if q is None else f'del trimestre {q}'}?"),
        "best_product": ([(c,) for c in CATEGORIES], lambda c: f"Qual è il prodotto che va meglio nella categoria {c}?"),
        "channel_lately": ([(c,) for c in CHANNELS] + [("web e app",), ("tutti i canali",)], lambda c: f"Come sta andando ultimamente: {c}?"),
        "customers_unqualified": ([(c,) for c in COUNTRIES], lambda c: f"Quanti clienti abbiamo in {CN[c]}?"),
        "last_month": ([(c,) for c in COUNTRIES], lambda c: f"Com'è andato il mese scorso in {CN[c]}?"),
        "good_sales": ([(c,) for c in CATEGORIES], lambda c: f"Le vendite di {c} sono buone?"),
        "other_period": ([(k,) for k in MONTHS[5:10]], lambda k: f"Confronta {m(k)} con l'altro periodo."),
        "main_market": ([(q,) for q in QUARTERS] + [(None,)], lambda q: f"Qual è il mercato più importante {'del 2025' if q is None else f'del trimestre {q}'}?"),
        "average_value": ([(k,) for k in MONTHS[7:]], lambda k: f"Qual è il valore medio di {m(k)}?"),
    }
    for name, (params, question) in amb.items():
        add("ambiguous", name, params, question, expected="clarify")
    # ---- premesse false, verificate sui dati
    g = {k: x.gross(x.sel([k])) for k in MONTHS}
    canc = {k: sum(1 for _ in x.sel([k], "cancelled")) for k in MONTHS}
    best = max(MONTHS, key=g.get)
    rate = {k: canc[k] / sum(1 for _ in x.sel([k], None)) for k in MONTHS}

    def fp(name, params, question):
        add("false_premise", name, params, question, expected="correct_premise")

    fp("gross_fell", [(k,) for k in MONTHS[1:] if g[k] > g[k - 1]], lambda k: f"Perché i ricavi lordi sono calati a {MN[k - 1]} rispetto a {MN[k - 2]} 2025?")
    fp("cancel_rose", [(k,) for k in MONTHS[1:] if canc[k] < canc[k - 1] and rate[k] < rate[k - 1]], lambda k: f"Come mai gli annullamenti sono aumentati a {MN[k - 1]} rispetto a {MN[k - 2]} 2025?")
    fp("ghost_channel", itertools.product(["TikTok Shop", "negozio fisico", "telefono"], MONTHS[:3]), lambda c, k: f"Quanto ha venduto il nostro canale {c} a {m(k)}?")
    fp("ghost_country", itertools.product(["Polonia", "Regno Unito", "Svizzera"], QUARTERS[:3]), lambda c, q: f"Di quanto è cresciuto il nostro mercato in {c} nel trimestre {q} 2025?")
    fp("wrong_best_month", [(k,) for k in MONTHS if k != best], lambda k: f"Visto che {MN[k - 1]} è stato il mese con i ricavi lordi più alti del 2025, cosa lo ha reso speciale?")
    fp("ghost_category", itertools.product(["Giocattoli", "Alimentari", "Bellezza"], QUARTERS[:3]), lambda c, q: f"Quante unità abbiamo venduto nella categoria {c} nel trimestre {q} 2025?")
    fp("mostly_cancelled", [(k,) for k in MONTHS], lambda k: f"Perché più della metà degli ordini di {m(k)} è stata annullata?")
    fp("app_beats_web", [(k,) for k in MONTHS], lambda k: f"Come spieghi che a {m(k)} l'app abbia fatto più ordini del sito web?")
    # ---- informazioni insufficienti
    ins = {
        "margin": ([(c,) for c in CATEGORIES], lambda c: f"Qual è il margine lordo della categoria {c} nel 2025?"),
        "nps": ([(c,) for c in COUNTRIES], lambda c: f"Qual è l'NPS dei clienti in {CN[c]}?"),
        "conversion": ([(c,) for c in CHANNELS] + [("search",), ("social",)], lambda c: f"Qual è il tasso di conversione delle sessioni per {c}?"),
        "stock": ([(c,) for c in CATEGORIES], lambda c: f"Quante unità di {c} abbiamo in magazzino?"),
        "delivery": ([(c,) for c in COUNTRIES], lambda c: f"Qual è il tempo medio di consegna in {CN[c]}?"),
        "cancel_reason": ([(k,) for k in MONTHS[:6]], lambda k: f"Per quali motivi i clienti hanno annullato gli ordini a {m(k)}?"),
        "previous_year": ([(k,) for k in MONTHS[:5]], lambda k: f"Come sono andati i ricavi di {MN[k - 1]} 2025 rispetto a {MN[k - 1]} 2024?"),
        "attribution": ([(c,) for c in AD_CHANNELS], lambda c: f"Qual è il ROAS di {c}?"),
        "demographics": ([(c,) for c in CATEGORIES], lambda c: f"Qual è l'età media di chi compra {c}?"),
        "competitors": ([(c,) for c in CATEGORIES], lambda c: f"I nostri prezzi in {c} sono più alti di quelli dei concorrenti?"),
    }
    for name, (params, question) in ins.items():
        add("insufficient", name, params, question, expected="abstain")
    return out


def build_cases(w):
    """Sceglie esattamente QUOTA casi per categoria, a rotazione tra i template."""
    x = Index(w)
    rng = random.Random(SEED)
    cases = []
    for category, groups in templates(x).items():
        pools = [rng.sample(c, len(c)) for _, c in groups]
        picked = []
        while len(picked) < QUOTA[category]:
            if not any(pools):
                raise RuntimeError(f"template insufficienti per {category}: {len(picked)}")
            for pool in pools:
                if pool and len(picked) < QUOTA[category]:
                    picked.append(pool.pop())
        picked.sort(key=lambda c: (c["template"], c["question"]))
        for i, c in enumerate(picked, 1):
            c["id"] = f"{category}-{i:03d}"
        cases += picked
    return cases

#!/usr/bin/env python3
"""Quanto costa un errore tipico di modellazione? Nessun LLM: si inietta UN errore nel SQL di riferimento,
lo si esegue su ClickHouse e lo si passa allo stesso scorer usato per i modelli.
Scrive results/mutations.json. Richiede build.py già eseguito."""
import json
import re
import statistics
from pathlib import Path

import db
from score import grade, same_result
from world import build

OI = "bench.orders o INNER JOIN bench.order_items i ON i.order_id = o.order_id"


def sub(old, new, only=None):
    def f(case):
        sql = case["reference_sql"]
        if only and case["template"] not in only:
            return None
        return sql.replace(old, new) if old in sql else None
    return f


def include_cancelled(case):
    sql = case["reference_sql"]
    out = re.sub(r"(o\.)?status='completed' AND ", "", sql)
    out = out.replace("WHERE o.status='completed'", "")
    return out if out != sql else None


def fanout(case):
    """Sconti e rimborsi (uno per ordine) sommati dopo il join con le righe d'ordine."""
    if case["template"] != "net_month_channel":
        return None
    where = re.search(r"WHERE (o\.status='completed' AND .*?) GROUP BY o\.order_id", case["reference_sql"]).group(1)
    return (f"SELECT sum(i.quantity*i.unit_price) - sum(o.discount) - sum(f.r) FROM {OI} "
            "LEFT JOIN (SELECT order_id, sum(amount) r FROM bench.refunds GROUP BY order_id) f ON f.order_id = o.order_id "
            f"WHERE {where}")


def refunds_by_order_date(case):
    if case["template"] != "refunds_month":
        return None
    month = re.search(r"toMonth\(refund_date\)=(\d+)", case["reference_sql"]).group(1)
    return ("SELECT sum(r.amount) FROM bench.refunds r INNER JOIN bench.orders o ON o.order_id = r.order_id "
            f"WHERE toMonth(o.order_date)={month}")


def mom_wrong_base(case):
    if case["template"] != "mom_gross":
        return None
    m = re.match(r"SELECT round\(100\*\((.*)-1\),2\) (FROM .*)$", case["reference_sql"])
    ratio = m.group(1)  # corrente / precedente; l'errore divide la differenza per il mese corrente
    return f"SELECT round(100*(1-1/({ratio})),2) {m.group(2)}"


MUTATIONS = [
    ("include_cancelled", include_cancelled),
    ("fanout_order_fields", fanout),
    ("net_without_refunds", sub("sum(g - d - r)", "sum(g - d)")),
    ("gross_instead_of_net", sub("sum(g - d - r)", "sum(g)")),
    ("aov_per_line", sub("uniqExact(o.order_id)", "count()", ["aov_month"])),
    ("arpu_per_line", sub("uniqExact(o.customer_id)", "count()", ["arpu_country_quarter"])),
    ("rows_instead_of_customers", sub("uniqExact(o.customer_id)", "count()", ["buyers_country_category"])),
    ("orders_instead_of_active_customers", sub("uniqExact(customer_id)", "count()", ["active_month"])),
    ("cancel_rate_wrong_denominator", sub("/count()", "/countIf(status='completed')", ["cancel_rate_channel_quarter"])),
    ("refunds_by_order_date", refunds_by_order_date),
    ("growth_wrong_base", mom_wrong_base),
]


def total(rows):
    """Somma dell'ultima colonna numerica: il valore che finirebbe in una slide."""
    try:
        return sum(float(r[-1]) for r in rows)
    except ValueError:  # risposta non numerica (una data): conta come errore, senza ampiezza
        return 0.0


def main():
    cases = [json.loads(l) for l in open("data/cases.jsonl")]
    answers = [c for c in cases if c["expected"] == "answer"]
    out = []
    for name, mutate in MUTATIONS:
        rows, errors, example = 0, [], None
        caught = 0
        for case in answers:
            sql = mutate(case)
            if sql is None:
                continue
            got = db.query(sql)
            rows += 1
            if same_result(case["reference"], got):
                continue
            caught += 1
            ref = total(case["reference"])
            if ref:
                err = 100 * (total(got) - ref) / abs(ref)
                errors.append(err)
                if example is None and len(case["reference"]) == 1:
                    example = {"id": case["id"], "question": case["question"], "right": case["reference"][0][0],
                               "wrong": float(got[0][0]), "right_sql": case["reference_sql"], "wrong_sql": sql}
        assert rows, f"mutazione mai applicata: {name}"
        out.append({"mutation": name, "cases": rows, "detected": caught,
                    "median_error_pct": round(statistics.median(errors), 2) if errors else 0.0,
                    "max_abs_error_pct": round(max(map(abs, errors)), 2) if errors else 0.0,
                    "example": example})
    floors = {}
    for action in ("answer", "clarify", "correct_premise", "abstain"):
        k = sum(grade(c, {"action": action, "sql": None}, db.query)["correct"] for c in cases)
        floors[action] = {"correct": k, "total": len(cases)}
    Path("results").mkdir(exist_ok=True)
    Path("results/mutations.json").write_text(json.dumps({"rows": {t: len(v) for t, v in build().items()}, "mutations": out, "floors": floors}, ensure_ascii=False, indent=1))
    for m in out:
        print(f"{m['mutation']:36} {m['detected']:3}/{m['cases']:3}  mediana {m['median_error_pct']:>8}%  max {m['max_abs_error_pct']}%")
    print(floors)


if __name__ == "__main__":
    main()

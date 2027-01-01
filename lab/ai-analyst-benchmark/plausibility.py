#!/usr/bin/env python3
"""Quali controlli a basso costo si accorgono di un numero sbagliato? Nessun LLM.
Si prendono gli errori di mutations.py applicati a domande su UN mese e si provano tre controlli:
  range    il numero esce da minimo e massimo degli altri undici mesi (veri)
  jump     il numero si scosta di oltre il 20% dal mese prima (vero)
  known    la stessa query, spostata su un mese già certificato, deve ridare il numero certificato
Per ogni controllo si contano anche i falsi allarmi sulle risposte giuste.
Scrive results/plausibility.json. Richiede build.py già eseguito."""
import json
import re
from collections import defaultdict
from pathlib import Path

import db
from mutations import MUTATIONS
from score import same_result

PERIOD = re.compile(r"(toMonth\((?:\w+\.)?\w+\)\s*=\s*)(\d+)")
SKIP = {"daily_avg_orders", "best_day_month"}  # il primo divide per i giorni del mese, il secondo risponde con una data
JUMP = 0.20


def at(sql, month):
    return PERIOD.sub(lambda m: m.group(1) + str(month), sql)


_cache = {}


def rows(sql):
    if sql not in _cache:
        _cache[sql] = db.query(sql)
    return _cache[sql]


def value(sql):
    return float(rows(sql)[0][0])


def checks(case, sql, month):
    """I tre controlli sulla query `sql`, che risponde alla domanda di `case`. Vero = allarme."""
    got = value(sql)
    truth = {k: value(at(case["reference_sql"], k)) for k in range(1, 13)}
    others = [v for k, v in truth.items() if k != month]
    known = 1 if month != 1 else 2
    return {
        "range": not min(others) <= got <= max(others),
        "jump": None if month == 1 else abs(got / truth[month - 1] - 1) > JUMP,
        "known": not same_result(rows(at(case["reference_sql"], known)), rows(at(sql, known))),
    }


def rate(flags):
    flags = [f for f in flags if f is not None]
    return {"alarms": sum(flags), "tested": len(flags)}


def main():
    cases = [json.loads(l) for l in open("data/cases.jsonl")]
    monthly = []
    for c in cases:
        periods = PERIOD.findall(c.get("reference_sql") or "")
        if c["expected"] == "answer" and c["template"] not in SKIP and len(periods) == 1 and len(c["reference"]) == 1:
            monthly.append((c, int(periods[0][1])))

    wrong, by_error, example = [], defaultdict(list), None
    for case, month in monthly:
        for name, mutate in MUTATIONS:
            sql = mutate(case)
            if sql is None or same_result(case["reference"], rows(sql)):
                continue  # errore non applicabile, o che per caso non cambia il numero
            r = checks(case, sql, month)
            wrong.append(r)
            by_error[name].append(r)
            if name == "fanout_order_fields" and example is None and not r["range"]:
                truth = [value(at(case["reference_sql"], k)) for k in range(1, 13)]
                example = {"id": case["id"], "question": case["question"], "month": month, "wrong": value(sql), "truth_by_month": truth}
    right = [checks(c, c["reference_sql"], m) for c, m in monthly]

    summary = lambda rs: {k: rate([r[k] for r in rs]) for k in ("range", "jump", "known")}
    out = {"questions": len(monthly), "wrong_answers": len(wrong), "jump_threshold_pct": round(JUMP * 100),
           "wrong": summary(wrong), "right_false_alarms": summary(right),
           "range_or_jump": sum(bool(r["range"] or r["jump"]) for r in wrong),
           "by_error": {k: {"cases": len(v), **summary(v)} for k, v in by_error.items()}, "example": example}
    assert out["right_false_alarms"]["known"]["alarms"] == 0, "la query giusta deve superare il numero certificato"
    Path("results/plausibility.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()

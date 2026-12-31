#!/usr/bin/env python3
"""Carica i dati, calcola i riferimenti due volte (SQL e Python) e scrive data/cases.jsonl."""
import json
import sys

import db
from cases import build_cases
from score import same_result
from world import build


def main():
    world = build()
    db.load(world)
    cases = build_cases(world)
    bad = []
    with open("data/cases.jsonl", "w") as f:
        for c in cases:
            row = {k: c[k] for k in ("id", "category", "template", "expected", "question")}
            if "also_accept" in c:
                row["also_accept"] = c["also_accept"]
            if c["expected"] == "answer":
                via_sql, via_py = db.query(c["sql"]), c["py"]()
                if not same_result(via_py, via_sql):
                    bad.append((c["id"], c["template"], via_py[:3], via_sql[:3]))
                row.update(reference_sql=c["sql"], reference=via_py)
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    n_ref = sum(c["expected"] == "answer" for c in cases)
    print(f"casi: {len(cases)}; con riferimento: {n_ref}; discordanze SQL/Python: {len(bad)}")
    for b in bad[:15]:
        print(b)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()

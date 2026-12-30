#!/usr/bin/env python3
"""results/<modello>/*.jsonl -> results/summary.json (accuratezza, incertezza, costo, errori)."""
import glob
import json
import math
import os
import random
import statistics
from collections import defaultdict

from score import wilson

HERE = os.path.dirname(os.path.abspath(__file__))


def cluster_interval(rows, reps=2000, seed=1):
    """Bootstrap per template: i casi dello stesso template non sono indipendenti."""
    groups = defaultdict(list)
    for r in rows:
        groups[r["template"]].append(r["correct"])
    groups, rng, values = list(groups.values()), random.Random(seed), []
    for _ in range(reps):
        sample = [g for _ in groups for g in [rng.choice(groups)]]
        values.append(sum(map(sum, sample)) / sum(map(len, sample)))
    values.sort()
    return [round(values[int(0.025 * reps)], 4), round(values[int(0.975 * reps)], 4)]


def error_type(r):
    if r["correct"]:
        return None
    action = r["answer"]["action"]
    if action != r["expected"]:
        if action == "answer":
            return "risposta_non_supportata"
        return f"{action}_invece_di_{r['expected']}"
    return "errore_sql" if r["sql_ran"] is False else "risultato_sbagliato"


def summarise(rows):
    k, n = sum(r["correct"] for r in rows), len(rows)
    by_category, errors = defaultdict(list), defaultdict(int)
    for r in rows:
        by_category[r["category"]].append(r["correct"])
        if error_type(r):
            errors[error_type(r)] += 1
    should_not_answer = [r for r in rows if r["expected"] != "answer"]
    usd = sum(r["usd"] for r in rows)
    return {"casi": n, "corretti": k, "accuratezza": round(k / n, 4),
            "ic95_wilson": [round(v, 4) for v in wilson(k, n)], "ic95_per_template": cluster_interval(rows),
            "per_categoria": {c: round(sum(v) / len(v), 4) for c, v in sorted(by_category.items())},
            "risposte_non_supportate": round(sum(r["answer"]["action"] == "answer" for r in should_not_answer) / max(1, len(should_not_answer)), 4),
            "errori": dict(sorted(errors.items())), "usd": round(usd, 4),
            "usd_per_risposta_corretta": round(usd / k, 6) if k else None,
            "secondi_mediani": round(statistics.median(r["seconds"] for r in rows), 2),
            "token": {t: sum(r["usage"][t] for r in rows) for t in ("input", "output")}}


def mcnemar(a, b):
    """Confronto appaiato tra due condizioni sugli stessi casi (p approssimata, con correzione di continuità)."""
    common = a.keys() & b.keys()
    only_a = sum(a[i] and not b[i] for i in common)
    only_b = sum(b[i] and not a[i] for i in common)
    if only_a + only_b == 0:
        return {"solo_prima": 0, "solo_seconda": 0, "p": 1.0}
    chi = max(0, abs(only_a - only_b) - 1) ** 2 / (only_a + only_b)
    return {"solo_prima": only_a, "solo_seconda": only_b, "p": round(math.erfc(math.sqrt(chi / 2)), 5)}


def main(root=None):
    root = root or os.path.join(HERE, "results")
    out = {}
    for model_dir in sorted(glob.glob(os.path.join(root, "*", ""))):
        model = os.path.basename(os.path.dirname(model_dir))
        correct, entry = {}, {"condizioni": {}, "confronti": {}}
        for path in sorted(glob.glob(os.path.join(model_dir, "*.jsonl"))):
            with open(path) as f:
                rows = [json.loads(line) for line in f]
            name = os.path.basename(path)[:-6]
            entry["condizioni"][name] = summarise(rows)
            correct[name] = {r["id"]: r["correct"] for r in rows}
        sets = {name: set(v) for name, v in correct.items()}
        total = sum(1 for _ in open(os.path.join(HERE, "data", "cases.jsonl")))
        entry["completo"] = all(len(v) == total for v in sets.values())
        if not entry["completo"]:
            entry["avviso"] = "esecuzione parziale: le accuratezze per condizione non sono confrontabili; usa solo i confronti appaiati"
        for a, b in (("basic", "rag"), ("basic", "semantic"), ("basic", "tools"), ("semantic", "verify")):
            if a in correct and b in correct:
                entry["confronti"][f"{a}_vs_{b}"] = mcnemar(correct[a], correct[b])
        out[model] = entry
    with open(os.path.join(root, "summary.json"), "w") as f:
        json.dump(out, f, indent=1, ensure_ascii=False)
    print(json.dumps(out, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()

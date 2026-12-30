"""Punteggio: azione corretta e, per le risposte, stesso risultato (non stessa stringa SQL)."""
import itertools
import math


def norm(v):
    if isinstance(v, bool) or v is None:
        return v
    try:
        return float(v)
    except (TypeError, ValueError):
        return str(v).strip()


def same_value(a, b):
    a, b = norm(a), norm(b)
    if isinstance(a, float) and isinstance(b, float):
        return math.isclose(a, b, rel_tol=1e-6, abs_tol=0.0101)
    return a == b


def same_result(ref, got):
    """Vero se le colonne di riferimento compaiono in `got` (ordine di righe e colonne libero)."""
    if len(ref) != len(got):
        return False
    if not ref:
        return True
    width = len(ref[0])
    if not got[0] or len(got[0]) < width or len(got[0]) > 6:
        return False
    key = lambda row: tuple((0, x) if isinstance(x, float) else (1, str(x)) for x in map(norm, row))
    expected = sorted(ref, key=key)
    for cols in itertools.permutations(range(len(got[0])), width):
        projected = sorted(([row[c] for c in cols] for row in got), key=key)
        # Colonne in più ammesse solo se sono etichette di testo: "lordo, netto, sconti" non è una risposta.
        extra = [c for c in range(len(got[0])) if c not in cols]
        if any(isinstance(norm(row[c]), float) for row in got for c in extra):
            continue
        if all(same_value(a, b) for r, p in zip(expected, projected) for a, b in zip(r, p)):
            return True
    return False


def grade(case, answer, execute):
    """answer = {action, sql, message}; execute(sql) -> righe."""
    accepted = [case["expected"], *case.get("also_accept", [])]
    out = {"action_ok": answer.get("action") in accepted, "sql_ran": None, "correct": False}
    if case["expected"] != "answer":
        out["correct"] = out["action_ok"]
        return out
    if answer.get("action") != "answer" or not answer.get("sql"):
        return out
    try:
        got = execute(answer["sql"])
    except Exception as exc:  # errore SQL del modello: è un risultato, non un crash del test
        out["sql_ran"], out["error"] = False, str(exc)[:300]
        return out
    out["sql_ran"] = True
    out["correct"] = same_result(case["reference"], got)
    return out


def wilson(k, n, z=1.96):
    if n == 0:
        return (0.0, 0.0)
    p = k / n
    d = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / d
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return (max(0.0, centre - half), min(1.0, centre + half))

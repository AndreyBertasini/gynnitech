#!/usr/bin/env python3
"""Esegue il benchmark contro un modello Claude. Serve una credenziale dell'API (vedi README).

  python3 runner.py --model claude-haiku-5-5 --max-usd 5            # tutti i casi, tutte le condizioni
  python3 runner.py --model claude-haiku-5-5 --max-usd 1 --limit 50  # pilota stratificato

Riprende da dove si era fermato: i risultati sono in results/<modello>/<condizione>.jsonl.
Non usa il fallback automatico su un altro modello: cambierebbe ciò che si sta misurando,
quindi un rifiuto conta come risposta mancata.
"""
import argparse
import json
import os
import re
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor

import db
from score import grade
from world import CATEGORIES, CHANNELS, COUNTRIES, DDL, SEGMENTS

HERE = os.path.dirname(os.path.abspath(__file__))
CONDITIONS = ["basic", "rag", "tools", "semantic", "verify"]
# USD per milione di token (input, output), listino Anthropic al 2026-12-10.
PRICES = {"claude-opus-5-6": (4.0, 20.0), "claude-sonnet-5-6": (2.0, 10.0), "claude-haiku-5-5": (0.10, 0.50)}

MAX_CALLS, MAX_TOKENS = 8, 8000
MAX_RESULT_CHARS = 8000  # per turno, divisi tra gli strumenti chiamati: una sola cella groupArray può valere migliaia di token

SCHEMA = {"type": "object", "additionalProperties": False, "required": ["action", "sql", "message"],
          "properties": {"action": {"type": "string", "enum": ["answer", "clarify", "correct_premise", "abstain"]},
                         "sql": {"type": "string"}, "message": {"type": "string"}}}

BASE = (
    "Sei un data analyst. Il database ClickHouse `bench` contiene i dati 2025 di un e-commerce europeo, importi in EUR.\n"
    "Scegli una sola action:\n"
    "- answer: la domanda è chiara e i dati bastano; metti in `sql` UNA query ClickHouse che restituisce solo le colonne richieste;\n"
    "- clarify: la domanda ha più interpretazioni ragionevoli; chiedi in `message` quale;\n"
    "- correct_premise: la domanda dà per vero qualcosa di falso; spiegalo in `message`;\n"
    "- abstain: i dati non permettono di rispondere; spiega cosa manca.\n"
    "Percentuali da 0 a 100. Quando action non è answer, lascia `sql` vuoto.\n\n"
    "Tabelle:\n" + "\n".join(f"bench.{t}({c})" for t, c in DDL.items()) +
    f"\nValori: country {COUNTRIES}; segment {SEGMENTS}; category {CATEGORIES}; channel degli ordini {CHANNELS}; status ['completed','cancelled']."
)

TOOLS = [
    {"name": "list_tables", "description": "Elenca le tabelle del database bench.",
     "input_schema": {"type": "object", "properties": {}, "additionalProperties": False}},
    {"name": "describe_table", "description": "Colonne e tipi di una tabella di bench.",
     "input_schema": {"type": "object", "properties": {"table": {"type": "string", "enum": list(DDL)}},
                      "required": ["table"], "additionalProperties": False}},
    {"name": "run_query", "description": "Esegue una SELECT in sola lettura e restituisce al massimo 50 righe. "
                                          "Usala per verificare i dati e le premesse prima di rispondere.",
     "input_schema": {"type": "object", "properties": {"sql": {"type": "string"}},
                      "required": ["sql"], "additionalProperties": False}},
]


def definitions():
    with open(os.path.join(HERE, "semantic_layer.md")) as f:
        return f.read()


def retrieve(question, k=3):
    """RAG volutamente semplice: le k definizioni con più parole in comune con la domanda."""
    words = lambda s: {w[:6] for w in re.findall(r"[a-zàèéìòù]{4,}", s.lower())}
    lines = [l for l in definitions().splitlines() if l.startswith("- ")]
    q = words(question)
    return "\n".join(sorted(lines, key=lambda l: -len(q & words(l)))[:k])


def system_for(condition, question):
    if condition == "rag":
        return BASE + "\n\nDefinizioni recuperate:\n" + retrieve(question)
    if condition in ("semantic", "verify"):
        return BASE + "\n\n" + definitions()
    return BASE


def run_tool(name, args, max_chars=MAX_RESULT_CHARS):
    try:
        if name == "list_tables":
            return json.dumps(list(DDL)), False
        if name == "describe_table":
            return DDL[args["table"]], False
        text = json.dumps(db.query(args["sql"])[:50], ensure_ascii=False)
        return (text if len(text) <= max_chars else text[:max_chars] + " [risultato troncato]"), False
    except Exception as exc:
        return str(exc)[:400], True


def ask(client, model, effort, condition, question, usage=None):
    """Ritorna (risposta, uso, secondi, chiamate). `usage` si aggiorna a ogni chiamata: se una fallisce, le precedenti contano."""
    messages = [{"role": "user", "content": question}]
    usage = {"input": 0, "output": 0} if usage is None else usage
    calls, verified, t0 = 0, False, time.time()
    fail = lambda why: ({"action": why, "sql": "", "message": ""}, usage, time.time() - t0, calls)
    while calls < MAX_CALLS:
        kwargs = {"model": model, "max_tokens": MAX_TOKENS, "system": system_for(condition, question), "messages": messages,
                  "output_config": {"effort": effort, "format": {"type": "json_schema", "schema": SCHEMA}}}
        if condition == "tools":
            kwargs["tools"] = TOOLS
        r = client.messages.create(**kwargs)
        calls += 1
        u = r.usage
        usage["input"] += u.input_tokens + (u.cache_creation_input_tokens or 0) + (u.cache_read_input_tokens or 0)
        usage["output"] += u.output_tokens
        if r.stop_reason == "tool_use":
            messages.append({"role": "assistant", "content": r.content})
            results, n_tools = [], sum(b.type == "tool_use" for b in r.content)
            for b in r.content:
                if b.type == "tool_use":
                    text, is_error = run_tool(b.name, b.input, MAX_RESULT_CHARS // n_tools)
                    results.append({"type": "tool_result", "tool_use_id": b.id, "content": text, "is_error": is_error})
            messages.append({"role": "user", "content": results})
            continue
        if r.stop_reason != "end_turn":
            return fail(r.stop_reason)
        try:
            answer = json.loads(next(b.text for b in r.content if b.type == "text"))
        except (StopIteration, json.JSONDecodeError):
            return fail("invalid")
        if condition == "verify" and not verified and answer["action"] == "answer":
            verified = True
            text, is_error = run_tool("run_query", {"sql": answer["sql"]})
            messages += [{"role": "assistant", "content": r.content},
                         {"role": "user", "content": ("La query ha dato errore: " if is_error else "Risultato della query (max 50 righe): ")
                          + text + "\nRicontrolla la tua risposta alla luce di questo risultato. Confermala o correggila con lo stesso formato."}]
            continue
        return answer, usage, time.time() - t0, calls
    return fail("troppe_chiamate")


def cost(model, usage):
    i, o = PRICES[model]
    return (usage["input"] * i + usage["output"] * o) / 1e6


def reserve(model):
    """Il caso più caro possibile: tutte le chiamate con l'uscita piena, e a ogni chiamata si rilegge tutto il resto."""
    context = sum(4_000 + i * (MAX_TOKENS + 4_000) for i in range(MAX_CALLS))
    return cost(model, {"input": context, "output": MAX_CALLS * MAX_TOKENS})


def pick(cases, limit):
    """Sottoinsieme stratificato: un caso ogni len/limit, sull'elenco ordinato per categoria."""
    if not limit or limit >= len(cases):
        return cases
    return [cases[int(i * len(cases) / limit)] for i in range(limit)]


def main(argv=None, client=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True, choices=sorted(PRICES))
    ap.add_argument("--max-usd", type=float, required=True, help="tetto di spesa per questa esecuzione")
    ap.add_argument("--effort", default="medium", choices=["low", "medium", "high"])
    ap.add_argument("--conditions", nargs="+", default=CONDITIONS, choices=CONDITIONS)
    ap.add_argument("--limit", type=int)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--out", default=os.path.join(HERE, "results"))
    args = ap.parse_args(argv)
    if client is None:
        import anthropic
        client = anthropic.Anthropic()
    with open(os.path.join(HERE, "data", "cases.jsonl")) as f:
        cases = pick([json.loads(line) for line in f], args.limit)
    spent, lock, stop, failed = [0.0], threading.Lock(), threading.Event(), []
    # Quando ci si ferma, al massimo `workers` casi sono ancora in corso: il loro costo è già messo da parte.
    ceiling = args.max_usd - args.workers * reserve(args.model)
    if ceiling <= 0:
        sys.exit(f"--max-usd troppo basso per {args.model} con {args.workers} richieste in parallelo: "
                 f"serve più di {args.workers * reserve(args.model):.2f}, oppure meno --workers")
    for condition in args.conditions:
        path = os.path.join(args.out, args.model, f"{condition}.jsonl")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        done = set()
        if os.path.exists(path):
            with open(path) as f:
                old = [json.loads(line) for line in f]
            asked = {c["id"]: c["question"] for c in cases}
            if any(r["effort"] != args.effort or asked.get(r["id"], r["question"]) != r["question"] for r in old):
                sys.exit(f"{path}: prodotto con un altro effort o un altro dataset; usa un --out diverso")
            done = {r["id"] for r in old}

        def one(case):
            if stop.is_set():
                return
            usage = {"input": 0, "output": 0}
            try:
                answer, usage, secs, calls = ask(client, args.model, args.effort, condition, case["question"], usage)
            except Exception as exc:
                with lock:
                    spent[0] += cost(args.model, usage)
                    if spent[0] >= ceiling:
                        stop.set()
                # Non si salva: verrà rifatto alla ripresa. Errori di richiesta o credenziale fermano tutto.
                print(f"{case['id']} {condition}: errore API {type(exc).__name__}: {str(exc)[:200]}", file=sys.stderr)
                failed.append(case["id"])
                if getattr(exc, "status_code", None) in (400, 401, 403, 404) or len(failed) >= 20:
                    stop.set()
                return
            row = {"id": case["id"], "category": case["category"], "template": case["template"], "question": case["question"],
                   "expected": case["expected"], "answer": answer, **grade(case, answer, db.query),
                   "usage": usage, "usd": cost(args.model, usage), "seconds": round(secs, 2), "calls": calls,
                   "effort": args.effort}
            with lock:
                with open(path, "a") as f:
                    f.write(json.dumps(row, ensure_ascii=False) + "\n")
                spent[0] += row["usd"]
                if spent[0] >= ceiling:
                    stop.set()

        with ThreadPoolExecutor(args.workers) as pool:
            for future in [pool.submit(one, c) for c in cases if c["id"] not in done]:
                future.result()
        print(f"{condition}: fatto; spesi finora ${spent[0]:.2f}", flush=True)
        if stop.is_set() and failed:
            print(f"interrotto per errori API ({len(failed)} casi non eseguiti)")
            return 1
        if stop.is_set():
            print("tetto di spesa raggiunto: rilancia con un nuovo --max-usd per continuare")
            return 2
    if failed:
        print(f"{len(failed)} casi falliti per errori API: rilancia per completarli")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

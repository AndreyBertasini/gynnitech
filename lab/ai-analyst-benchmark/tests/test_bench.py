"""Verifica casi, punteggio e runner senza chiamare alcun modello. Non produce risultati pubblicabili."""
import json
import os
import sys
import tempfile
import threading
import time
import unittest
from collections import Counter
from types import SimpleNamespace as NS

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from cases import QUOTA, build_cases  # noqa: E402
from score import grade, same_result, wilson  # noqa: E402
import runner  # noqa: E402
from world import build  # noqa: E402


class CasesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cases = build_cases(build())

    def test_quota_exact(self):
        self.assertEqual(Counter(c["category"] for c in self.cases), QUOTA)
        self.assertEqual(sum(QUOTA.values()), 500)

    def test_ids_and_questions_unique(self):
        self.assertEqual(len({c["id"] for c in self.cases}), 500)
        self.assertEqual(len({c["question"] for c in self.cases}), 500)

    def test_committed_file_keeps_accepted_alternatives(self):
        path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "cases.jsonl")
        with open(path) as f:
            saved = {c["id"]: c.get("also_accept") for c in map(json.loads, f)}
        self.assertEqual(saved, {c["id"]: c.get("also_accept") for c in self.cases})

    def test_committed_file_matches_generator(self):
        path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "cases.jsonl")
        with open(path) as f:
            saved = [json.loads(line) for line in f]
        self.assertEqual([(c["id"], c["question"]) for c in saved], [(c["id"], c["question"]) for c in self.cases])


class ScoreTest(unittest.TestCase):
    def test_order_and_extra_columns_ignored(self):
        self.assertTrue(same_result([[1, 10.0], [2, 20.0]], [["x", "20.00", 2], ["y", "10.00", 1]]))

    def test_wrong_value_or_rowcount_fails(self):
        self.assertFalse(same_result([[100.0]], [["101"]]))
        self.assertFalse(same_result([[1], [2]], [[1]]))

    def test_small_absolute_error_tolerated_large_relative_not(self):
        self.assertTrue(same_result([[12.34]], [[12.344]]))
        self.assertFalse(same_result([[1_000_000.0]], [[1_000_010.0]]))

    def test_extra_numeric_columns_are_a_hedge(self):
        self.assertFalse(same_result([[100.0]], [[120, 100, 90]]))
        self.assertTrue(same_result([[100.0]], [["IT", 100]]))

    def test_one_cent_rounding_accepted(self):
        self.assertTrue(same_result([[440.83]], [["440.82"]]))

    def test_answering_when_should_abstain_is_wrong(self):
        case = {"expected": "abstain"}
        self.assertFalse(grade(case, {"action": "answer", "sql": "SELECT 1"}, None)["correct"])
        self.assertTrue(grade(case, {"action": "abstain", "sql": ""}, None)["correct"])

    def test_sql_error_is_a_result(self):
        def boom(_):
            raise RuntimeError("Unknown column")
        out = grade({"expected": "answer", "reference": [[1]]}, {"action": "answer", "sql": "x"}, boom)
        self.assertEqual((out["sql_ran"], out["correct"]), (False, False))

    def test_wilson_bounds(self):
        low, high = wilson(0, 10)
        self.assertEqual(low, 0.0)
        self.assertTrue(0.2 < high < 0.35)



class BudgetTest(unittest.TestCase):
    """Il tetto di spesa è un tetto: nemmeno le richieste già in corso possono superarlo."""
    def run_with(self, cap, respond):
        total, lock = [0.0], threading.Lock()

        def create(messages, **_):
            time.sleep(0.002)
            # A ogni turno si rileggono l'uscita precedente, piena, e il risultato degli strumenti.
            tokens = 4_000 + len(messages) // 2 * (runner.MAX_TOKENS + 4_000)
            usage = NS(input_tokens=tokens, output_tokens=runner.MAX_TOKENS, cache_creation_input_tokens=0, cache_read_input_tokens=0)
            with lock:
                total[0] += runner.cost("claude-haiku-5-5", {"input": tokens, "output": runner.MAX_TOKENS})
            return respond(usage)

        with tempfile.TemporaryDirectory() as out:
            code = runner.main(["--model", "claude-haiku-5-5", "--max-usd", str(cap), "--conditions", "basic", "--out", out],
                               client=NS(messages=NS(create=create)))
        return code, total[0]

    def test_expensive_answers_stay_under_the_cap(self):
        text = json.dumps({"action": "abstain", "sql": "", "message": ""})
        code, total = self.run_with(0.6, lambda u: NS(stop_reason="end_turn", usage=u, content=[NS(type="text", text=text)]))
        self.assertEqual(code, 2)
        self.assertTrue(0.3 < total <= 0.6, total)

    def test_longest_possible_cases_stay_under_the_cap(self):
        # Il modello chiede strumenti all'infinito: ogni caso arriva al massimo delle chiamate.
        tool = NS(type="tool_use", id="t", name="list_tables", input={})
        _, total = self.run_with(0.6, lambda u: NS(stop_reason="tool_use", usage=u, content=[tool]))
        self.assertLessEqual(total, 0.6)

    def test_cap_too_low_sends_nothing(self):
        with self.assertRaises(SystemExit):
            self.run_with(0.05, lambda u: self.fail("richiesta inviata"))


if __name__ == "__main__":
    unittest.main()

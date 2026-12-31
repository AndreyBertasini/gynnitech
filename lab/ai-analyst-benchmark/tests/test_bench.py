"""Verifica casi, punteggio e runner senza chiamare alcun modello. Non produce risultati pubblicabili."""
import json
import os
import sys
import unittest
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from cases import QUOTA, build_cases  # noqa: E402
from score import grade, same_result, wilson  # noqa: E402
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


if __name__ == "__main__":
    unittest.main()

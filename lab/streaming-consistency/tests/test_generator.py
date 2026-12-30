import os
import sys
import unittest
from decimal import Decimal

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from generator import encode, events  # noqa: E402


class GeneratorTest(unittest.TestCase):
    def test_same_seed_same_bytes(self):
        self.assertEqual([encode(e) for e in events(500)], [encode(e) for e in events(500)])

    def test_ids_unique_amounts_in_range(self):
        rows = list(events(5000))
        self.assertEqual(len({r["event_id"] for r in rows}), 5000)
        self.assertTrue(all(Decimal("5") <= Decimal(r["amount"]) <= Decimal("500") for r in rows))


if __name__ == "__main__":
    unittest.main()

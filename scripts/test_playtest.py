import unittest

from playtest import summarize


class PlaytestGate(unittest.TestCase):
    def sample(self, n, reviewed):
        return [dict(player=str(i), reviewed_before_seal=i < reviewed,
                     unprompted_review_after_letter=i < reviewed, abandoned_during_cast_or_lookup=False,
                     evidence_backed_advice=["拒绝", "承运"]) for i in range(n)]

    def test_thresholds(self):
        for n, count, passed in [(4, 4, False), (5, 3, True), (5, 2, False),
                                 (8, 4, False), (8, 5, True), (9, 9, False)]:
            with self.subTest(n=n, count=count):
                self.assertEqual(summarize(self.sample(n, count))["passed"], passed)

    def test_independent_observations_and_supported_advice(self):
        for key, value in [("abandoned_during_cast_or_lookup", True), ("evidence_backed_advice", ["承运"]),
                           ("unprompted_review_after_letter", False)]:
            rows = self.sample(5, 5)
            for row in rows:
                row[key] = value
            self.assertFalse(summarize(rows)["passed"])
        rows = self.sample(5, 5)
        with self.assertRaises(ValueError):
            summarize(rows + rows[:1])

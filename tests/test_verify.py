"""从仓库根目录运行 python -m unittest discover -s tests。"""

import contextlib
import io
import unittest
from fractions import Fraction
from unittest.mock import patch

import verify


class EvidenceTest(unittest.TestCase):
    def setUp(self):
        self.data = verify.load_data()

    def test_public_examples(self):
        report = verify.verify()
        for text in ["1.007694", "1.028984", "1.000479", "228 例", "6/11", "6/10"]:
            self.assertIn(text, report)

    def test_exact_not_rounded(self):
        case = self.data["industrial"]
        public = Fraction(case["a"][2])
        alternate = public + Fraction(1, 10**20)
        self.assertEqual(float(public), float(alternate))
        case["a"][2] = str(alternate)
        with self.assertRaisesRegex(ValueError, "第 3 读"):
            verify.check_industrial(case)

    def test_reject_identical_parts(self):
        case = self.data["industrial"]
        case["terms"]["b"] = case["terms"]["a"]
        with self.assertRaisesRegex(ValueError, "分项"):
            verify.check_industrial(case)

    def test_aggregate_is_a_separate_group(self):
        case = self.data["industrial"]
        case["total"] += case["reviewed"]
        with self.assertRaisesRegex(ValueError, "汇总"):
            verify.check_industrial(case)

    def test_reject_changed_history_or_outcome(self):
        for key, value in [("a", True), ("b", 0), ("nextB", True)]:
            with self.subTest(key=key):
                g = verify.load_data()["geo"]
                g[key][0] = value
                with self.assertRaises(ValueError):
                    verify.check_geo(g)

    def test_one_pair_can_have_two_sources(self):
        rows = self.data["pairs"]
        self.assertTrue(any(r["source_2"] for r in rows))
        matrix = verify.check_pairs(rows)
        self.assertEqual(sum(map(sum, matrix)), len(rows))
        self.assertEqual(matrix, [[6, 2, 2], [4, 0, 6], [1, 0, 0]])

    def test_reject_duplicate_pair(self):
        rows = self.data["pairs"]
        rows[1] = rows[0]
        with self.assertRaisesRegex(ValueError, "不重复"):
            verify.check_pairs(rows)

    def test_correct_totals_cannot_excuse_wrong_attribution(self):
        rows = self.data["pairs"]
        items = {r["brand"]: r for r in rows if r["answer"] == "2-D-U1"}
        first, second = items["P07"], items["P08"]
        first["role"], second["role"] = second["role"], first["role"]
        with self.assertRaisesRegex(ValueError, "同答"):
            verify.check_pairs(rows)

    def test_browser_data_must_match_public_table(self):
        js = (verify.DATA / "evidence.js").read_text(encoding="utf-8")
        with patch.object(verify.Path, "read_text", return_value=js.replace("P10", "P11")):
            with self.assertRaisesRegex(ValueError, "公开配对表"):
                verify.load_data()

    def test_nonzero_exit_for_bad_input(self):
        self.data["geo"]["nextB"] = [False, True]
        with patch.object(verify, "load_data", return_value=self.data):
            with contextlib.redirect_stderr(io.StringIO()) as stream:
                self.assertEqual(verify.main(), 1)
            self.assertIn("核对未通过", stream.getvalue())


if __name__ == "__main__":
    unittest.main()

"""The published and downloadable versions use the same four anonymized cases."""
import json
import re
import unittest
import zipfile
from pathlib import Path

from build import geo_tutorial_archive, page

FOLDER = Path(__file__).resolve().parents[1] / "geo-rsi" / "tutorial"
URL = "https://ykd0926.github.io/ai-evidence-lab/geo-rsi/tutorial/"


class GeoTutorialTests(unittest.TestCase):
    def test_credit_and_review(self):
        html = (FOLDER / "index.html").read_text("utf-8")
        for i in (None, 1):
            self.assertIn(URL, page(i))
        meta = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)[1])
        self.assertEqual(meta["author"]["name"], "杨凯迪")
        self.assertIn("千帆 GEO 产品负责人", meta["author"]["jobTitle"])
        self.assertEqual(meta["url"], URL)
        self.assertNotIn("noindex", html)
        demo = (FOLDER / "author.txt").read_text("utf-8-sig")
        blank = (FOLDER / "blank.md").read_text("utf-8-sig")
        for item in (html, demo, blank):
            for term in ("杨凯迪（Cody）", "深圳市千帆共创科技有限公司 CTO", "千帆 GEO 团队",
                         "千帆 GEO 产品负责人", "教学", "改判条件"):
                self.assertIn(term, item)
        cases = json.loads(html.split("const examples=", 1)[1].split(",meta=", 1)[0])
        self.assertEqual([c["r"] for c in cases], [0, 1, 0, 2])
        for case in cases:
            self.assertIn(case["quote"], blank)
            for k in ("edit", "quote", "why", "change"):
                self.assertIn(case[k], demo)
        self.assertNotIn("杨凯迪的判断　", blank)

    def test_bundle(self):
        with zipfile.ZipFile(geo_tutorial_archive()) as z:
            self.assertEqual(set(z.namelist()), {"index.html", "blank.md", "author.txt"})
            for name in ("blank.md", "author.txt"):
                self.assertEqual(z.read(name), (FOLDER / name).read_bytes())
            html = z.read("index.html").decode()
            self.assertNotIn("data-online", html)
            self.assertNotIn('<script src=', html)
            self.assertIn('href="blank.md"', html)
            self.assertIn('href="author.txt"', html)

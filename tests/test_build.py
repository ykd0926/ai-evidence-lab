import unittest
from pathlib import Path

from build import downloads, standalone

ROOT = Path(__file__).resolve().parents[1]


class OfflinePageTests(unittest.TestCase):
    def test_page_is_portable(self):
        page = standalone()
        self.assertNotIn("<script src=", page)
        self.assertNotIn('<link rel="stylesheet"', page)
        for text in ("window.LAB_FILES = ", "window.EVIDENCE = ", "研究判断记录",
                     "P07", "P08", "records/template.md", "千帆 GEO 团队研究",
                     "杨凯迪（Cody）", "深圳市千帆共创科技有限公司 CTO"):
            self.assertIn(text, page)

    def test_offline_downloads_match_sources(self):
        self.assertEqual((ROOT / "assets/downloads.js").read_text(encoding="utf-8"), downloads())

    def test_original_assets(self):
        for item in ("records/template.md", "records/example.md", "docs/sources.md"):
            text = (ROOT / item).read_text(encoding="utf-8-sig")
            self.assertIn("杨凯迪（Cody）", text)
            self.assertIn("深圳市千帆共创科技有限公司 CTO", text)

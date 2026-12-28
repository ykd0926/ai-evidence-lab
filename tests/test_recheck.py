"""Public correction guide and the five files in its offline kit."""
from pathlib import Path
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
KIT = "recheck/recheck-0b53f3e.zip"


class PublicGuideTests(unittest.TestCase):
    def test_offline_materials(self):
        sources = {
            "docs/recheck.md", "records/objection.md", "verify.py",
            "data/evidence.js", "data/brand_pairs.csv",
        }
        with ZipFile(ROOT / KIT) as package:
            self.assertCountEqual(package.namelist(), sources)
            for name in sources:
                self.assertEqual(package.read(name), (ROOT / name).read_bytes(), name)

    def test_static_guide(self):
        page = (ROOT / "recheck/index.html").read_text("utf-8")
        self.assertNotIn("本地预览", page)
        self.assertNotIn("<script", page)
        for item in ("工业 RSI", "GEO-RSI", "推荐判读", "纠错示例", "提出异议"):
            self.assertIn('id="' + item.lower().replace(" ", "-") + '"', page)
        for target in ("../docs/recheck.md", "../records/objection.md", Path(KIT).name):
            self.assertIn('href="' + target + '" download=', page)
        for text in ("杨凯迪（Cody）个人研究", "千帆 GEO 团队构造离线情形",
                     "深圳市千帆共创科技有限公司发布数据", "P08、P09、P10",
                     "python -X utf8 verify.py"):
            self.assertIn(text, page)

"""Check the pinned teaching kit, not any private or live dataset."""
import base64
import json
import re
import subprocess
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

from build import page, tutorial_archive

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / "industrial-rsi" / "tutorial"
URL = "https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/tutorial/"


class TutorialTests(unittest.TestCase):
    def test_public_page(self):
        for i in (None, 0):
            self.assertIn(URL, page(i))
        html = (FOLDER / "index.html").read_text("utf-8")
        meta = json.loads(html.split('<script type="application/ld+json">')[1].split('</script>')[0])
        self.assertEqual(meta["author"]["name"], "杨凯迪")
        self.assertEqual(meta["url"], URL)
        for term in ("杨凯迪（Cody）", "工业 RSI 个人研究", "没有实施补测", "不能用本题脚本逐个复现"):
            self.assertIn(term, html)
        payloads = json.loads(html.split("const payloads=")[1].split(";\n</script>")[0])
        with zipfile.ZipFile(FOLDER / "kit.zip") as kit:
            for key in ("A", "B", "blank.md", "sample.md"):
                name = f"candidate-{key}.csv" if key in ("A", "B") else key
                self.assertEqual(base64.b64decode(payloads[key]["bytes"]), kit.read("kit/" + name))
            for name in ("peaks.png", "three-readings.png"):
                self.assertEqual(kit.read("kit/" + name), (FOLDER.parent / "acceptance" / name).read_bytes())

    def test_portable_kit(self):
        with zipfile.ZipFile(tutorial_archive()) as bundle, tempfile.TemporaryDirectory() as tmp:
            html = bundle.read("index.html").decode("utf-8")
            self.assertNotIn("<script src=", html)
            self.assertNotIn('href="tutorial.css"', html)
            self.assertNotIn('id="offline"', html)
            self.assertEqual(html.count('src="data:image/png;base64,'), 2)
            encoded = re.search(r'href="data:application/zip;base64,([^"]+)"', html)[1]
            self.assertEqual(base64.b64decode(encoded), (FOLDER / "kit.zip").read_bytes())
            bundle.extractall(tmp)
            cmd = [sys.executable, "-B", "-X", "utf8", "check_pair.py"]
            kit = Path(tmp) / "kit"
            output = subprocess.check_output(cmd, cwd=kit, encoding="utf-8")
            self.assertEqual(output.count("差值 A - B = 0"), 3)
            csv = kit / "candidate-A.csv"
            csv.write_bytes(csv.read_bytes().replace(b"3/8192", b"1/8192", 1))
            result = subprocess.run(cmd, cwd=kit, capture_output=True, encoding="utf-8")
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("与公开版本不符", result.stderr)

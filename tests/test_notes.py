"""The HTML, public evidence, notes for download and offline edition must agree."""
import unittest
from fractions import Fraction
from pathlib import Path
from build import page, downloads
from notes import NOTES, markdown
from verify import load_data

BASE = Path(__file__).resolve().parents[1]


class NotesTests(unittest.TestCase):
    def test_no_stale_copies(self):
        self.assertEqual((BASE / "index.html").read_text("utf8"), page())
        self.assertEqual((BASE / "assets/downloads.js").read_text("utf8"), downloads())
        for i, n in enumerate(NOTES):
            md = (BASE / "records" / (n["slug"]+".md")).read_text("utf8")
            self.assertEqual(md,markdown(n))
            rendered = (BASE / n["slug"] / "index.html").read_text("utf8")
            self.assertEqual(rendered, page(i))
            self.assertEqual(rendered.count('<article id="review"'),1)
            for key in ("role","annotation","judgement","change","limit"):
                self.assertIn(n[key],rendered)
                self.assertIn(n[key],md)

    def test_industrial_companion_next_to_worksheet(self):
        sheet = "https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/acceptance/"
        post = "https://www.cnblogs.com/team-agent/p/24102829"
        for i, note in enumerate(NOTES):
            self.assertEqual(page(i).count(post), int(note["slug"] == "industrial-rsi"))
            self.assertNotIn(post, markdown(note))
        for html in (page(), page(0)):
            links = html.split('href="' + sheet + '"', 1)[1].split("</div>", 1)[0]
            self.assertIn('href="' + post + '"', links)
            self.assertIn("配套技术文章", links)
        self.assertEqual(downloads().count(post), 1)

    def test_geo_rsi_companion_next_to_worksheet(self):
        sheet = "https://ykd0926.github.io/ai-evidence-lab/geo-rsi/acceptance/"
        post = "https://www.cnblogs.com/team-agent/p/24103065"
        for i, note in enumerate(NOTES):
            self.assertEqual(page(i).count(post), int(note["slug"] == "geo-rsi"))
            self.assertNotIn(post, markdown(note))
        links = page(1).split('href="' + sheet + '"', 1)[1].split("</div>", 1)[0]
        self.assertIn('href="' + post + '"', links)
        self.assertIn("配套技术文章 · GEO 优化怎么验收？", links)
        self.assertEqual(downloads().count(post), 1)

    def test_recommendation_companion(self):
        url = "https://www.cnblogs.com/team-agent/p/24102468"
        for i, note in enumerate(NOTES):
            expected = int(note["slug"] == "recommendation")
            self.assertEqual(page(i).count(url), expected)
            self.assertNotIn(url, markdown(note))
        self.assertEqual(downloads().count(url), 1)

    def test_three_readings(self):
        t=NOTES[0]["table"]
        d=load_data()["industrial"]
        for i, row in enumerate(t[1:]):
            a,b=[Fraction(d[k][i]) for k in ("a","b")]
            self.assertEqual(row[1:],[f"{float(a):.6f}",f"{float(b):.6f}",str(a-b)])

    def test_before_and_after(self):
        d=load_data()["geo"]
        for row in NOTES[1]["table"][1:]:
            key=row[0]
            self.assertEqual(row[1].split(),["✓" if x else "×" for x in d[key.lower()]])
            self.assertEqual(row[2:],["通过" if x else "未通过" for x in d["next"+key]])

    def test_roles_and_sources(self):
        items=load_data()["pairs"]
        for answer,brand,src,comment in NOTES[2]["table"][1:]:
            hits=[r for r in items if r["answer"]==answer and r["brand"]==brand]
            self.assertEqual(len(hits),1)
            row=hits[0]
            self.assertEqual(comment,row["role_note"])
            place={"inline":"正文 ","panel":"仅面板 ","unlinked":"无对应链接"}[row["link"]]
            self.assertEqual(src,place+row["source_1"])
        self.assertEqual(sum(x["link"]=="inline" and x["role"]!="priority" for x in items),5)
        self.assertEqual(sum(x["link"]!="inline" and x["role"]=="priority" for x in items),4)


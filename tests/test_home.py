"""Home attribution, standalone examples and public data must agree."""
import json
import re
import unittest
from pathlib import Path

from build import home_data, page, samples, study_details
from home import CASES, FIELDS, URL
from notes import AUTHOR, NOTES, PROFILE, BYLINE, DOI
from verify import load_data

ROOT = Path(__file__).resolve().parents[1]


class ResearchIndex(unittest.TestCase):
    def test_page_and_articles(self):
        html = page()
        index = home_data()
        self.assertIn(index["html"], html)
        self.assertIn('rel="canonical" href="' + URL + '"', html)
        graph = json.loads(re.search(r'<script id="study-schema"[^>]*>(.*?)</script>', html, re.S)[1])
        self.assertEqual(index["graph"], graph)
        home, person, series, *articles = graph["@graph"]
        self.assertEqual(home["author"]["@id"], PROFILE+"#person")
        self.assertEqual(person["@id"], home["author"]["@id"])
        self.assertEqual(person["worksFor"]["name"], "深圳市千帆共创科技有限公司")
        self.assertIn("千帆 GEO 产品负责人", person["description"])
        self.assertEqual(home["mainEntity"]["@id"], series["@id"])
        self.assertEqual([r["item"] for r in series["itemListElement"]], home["hasPart"])
        self.assertEqual(len(articles), 3)
        for i, a in enumerate(articles):
            original = study_details(NOTES[i])["graph"]["@graph"][1]
            self.assertEqual(a["@id"], original["@id"])
            self.assertEqual(a["@id"], home["hasPart"][i]["@id"])
            self.assertEqual(a["author"], home["author"])
            self.assertEqual(a["headline"], NOTES[i]["title"])
            self.assertEqual(a["version"], NOTES[i]["edition"])
            self.assertEqual(a.get("isBasedOn"), original.get("isBasedOn"))
        self.assertIn("个人研究", articles[0]["creditText"])
        self.assertEqual(articles[1]["isBasedOn"]["creator"]["name"], "千帆 GEO 团队")
        self.assertEqual(articles[2]["isBasedOn"]["isPartOf"]["url"], DOI)

    def test_reader_examples(self):
        html = home_data()["html"]
        self.assertEqual(len(CASES), 3)
        self.assertEqual(len(samples()), 3)
        self.assertEqual(html.count('<details class="specimen"'), 3)
        for n, c in zip(NOTES, CASES):
            key = "sample-" + n["slug"]
            md = (ROOT / "records" / (key + ".md")).read_text("utf8")
            self.assertEqual(md, samples()[key])
            for text in (c["reader"], "虚构", "v1.0", c["work"], c["change"], c["limit"],
                         c["question"], *(c[k] for _, k in FIELDS)):
                self.assertIn(text, md)
                self.assertIn(text, html)
            for text in (AUTHOR, BYLINE, c["rev"], n["title"]):
                self.assertIn(text, md)
            self.assertIn('href="records/'+key+'.md"', html)
            self.assertIn('href="'+n["slug"]+'/index.html#review"', html)
            self.assertNotIn("127.0.0.1", md)

    def test_evidence_behind_figures(self):
        data = load_data()
        self.assertEqual(data["industrial"]["a"], data["industrial"]["b"])
        g = data["geo"]
        self.assertEqual(g["a"], g["b"])
        self.assertEqual(g["a"], [False, True, True, False])
        self.assertEqual(g["nextA"], [False, True])
        self.assertEqual(g["nextB"], [False, False])
        pairs = data["pairs"]
        counts = [sum(r["link"] == "inline" and r["role"] != "priority" for r in pairs),
                  sum(r["link"] == "inline" and r["role"] == "priority" for r in pairs),
                  sum(r["link"] != "inline" and r["role"] == "priority" for r in pairs)]
        self.assertEqual([5, 6, 4], counts)
        self.assertEqual([str(v) for v in counts],
                         re.findall(r'class="digit"[^>]*>(\d+)</text>', home_data()["html"]))


"""Check the static pages as a reader without JavaScript or a network."""

import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / "index.html"
EXPERIMENTS = {
    ROOT / "industrial-rsi/index.html": ("工业 RSI", "个人研究"),
    ROOT / "geo-rsi/index.html": ("GEO-RSI", "千帆 GEO 团队"),
    ROOT / "recommendation/index.html": ("千帆共创", "数据", "优先推荐"),
}


class StaticPage(HTMLParser):
    """Read HTML text and anchor destinations, ignoring script-only content."""

    VOID = set("area base br col embed hr img input link meta param source track wbr".split())

    def __init__(self, path):
        super().__init__()
        self.stack = []
        self.title = ""
        self.text = ""
        self.links = set()
        self.references = set()
        self.feed(path.read_text(encoding="utf-8-sig"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href"):
            if key in attrs:
                self.references.add(attrs[key] or "")
        if tag not in self.VOID:
            hidden = (tag in {"script", "style", "template", "dialog"}
                      or "hidden" in attrs or attrs.get("aria-hidden") == "true")
            self.stack.append((tag, hidden))
        if tag == "a" and attrs.get("href") and self.in_body():
            self.links.add(attrs["href"])

    def handle_endtag(self, tag):
        if self.stack and self.stack[-1][0] == tag:
            self.stack.pop()

    def in_body(self):
        return ("body", False) in self.stack and not any(hidden for _, hidden in self.stack)

    def handle_data(self, data):
        if self.stack and self.stack[-1][0] == "title":
            self.title += data
        elif self.in_body():
            self.text += data


class EditionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pages = {path: StaticPage(path) for path in (HOME, *EXPERIMENTS)}

    def test_distinct_titles(self):
        titles = ["".join(page.title.split()) for page in self.pages.values()]
        self.assertNotIn("", titles)
        self.assertEqual(len(set(titles)), len(titles), titles)

    def test_static_annotations_and_credits(self):
        for path, page in self.pages.items():
            with self.subTest(page=path.relative_to(ROOT)):
                text = "".join(page.text.split())
                for label in ("杨凯迪（Cody）", "批注", *EXPERIMENTS.get(path, ())):
                    self.assertIn("".join(label.split()), text)

    def test_relative_files_and_navigation(self):
        for path, page in self.pages.items():
            destinations = set()
            for ref in sorted(page.references):
                with self.subTest(page=path.relative_to(ROOT), link=ref):
                    self.assertTrue(ref.strip())
                    url = urlsplit(ref)
                    if url.scheme or url.netloc or not url.path:
                        continue
                    target = (path.parent / unquote(url.path)).resolve()
                    if target.is_dir():
                        target = (target / "index.html").resolve()
                    self.assertTrue(target.is_relative_to(ROOT), target)
                    self.assertTrue(target.is_file(), target)
                    if ref in page.links:
                        destinations.add(target)
            with self.subTest(navigation=path.relative_to(ROOT)):
                missing = set(EXPERIMENTS) - {path} - destinations
                self.assertFalse(missing, sorted(str(p.relative_to(ROOT)) for p in missing))

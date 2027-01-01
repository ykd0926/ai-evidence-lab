"""Run the offline signing flow on desktop and touch screens after the site build."""
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

PUBLIC = Path(__file__).resolve().parents[1] / "dist/industrial-rsi/open3d"
KIT = "Cody-Open3D-Lab-v1.0.zip"


def exercise(browser, root, width):
    mobile = width < 700
    page = browser.new_page(viewport={"width": width, "height": 890}, has_touch=mobile,
                            is_mobile=mobile, accept_downloads=True, offline=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(8000)

    def press(sel):
        node = page.locator(sel)
        node.tap() if mobile else node.click()

    def download(sel, filename):
        with page.expect_download() as received:
            press(sel)
        path = root / filename
        received.value.save_as(path)
        return path

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")

    page.goto((root / "index.html").as_uri())
    fits()
    assert "杨凯迪（Cody）" in page.inner_text(".by")
    for code in ("A", "B"):
        got = download(f'[data-dl="{code}"]', code + ".ply")
        assert got.read_bytes() == (root / "data" / got.name).read_bytes()
    press("#sliceBtn")
    assert page.get_attribute("#sliceBtn", "aria-pressed") == "true"
    press("#orbit")
    press("#mask")
    assert "26,136" in page.inner_text("#maskNote")
    press("#mask")
    if mobile:
        page.locator("#loadRun").set_input_files(root / "sample/run.json")
        page.locator("#loadNote").filter(has_text="读者导入").wait_for()
    else:
        press("#compute")
    press('input[name="guess"][value="hold"]')
    press("#reveal")
    fits()
    for k, text in enumerate(["无峰相符", "漏峰", "添峰", "有峰相符"]):
        press(f'[data-model="{k // 2}"]')
        press(f'[data-ref="{k % 2}"]')
        assert text in page.inner_text("#result")
    press("#toSign")
    press('input[name="same"][value="pass"]')
    page.select_option("#onA", "添峰")
    page.select_option("#onB", "漏峰")
    press('input[name="final"][value="hold"]')
    page.fill('[name="opinion"]', "签网格，原形待核")
    page.fill('[name="condition"]', "独立补测后只支持一个候选")
    page.fill('[name="signer"]', "虚构读者")
    press("#submit")
    fits()
    md = download("#download", "signed.md").read_text("utf-8-sig")
    assert all(v in md for v in ("虚构读者", "杨凯迪", "合成", "添峰", "漏峰", "独立补测"))
    record = json.loads(download("#json", "signed.json").read_text("utf-8"))
    assert len(record["metrics"]) == 4 and record["reader"]["onA"] == "添峰"
    assert not errors, errors
    page.close()
    print("PASS Open3D lab, offline signing and downloads at", width)


if __name__ == "__main__":
    with TemporaryDirectory() as tmp, sync_playwright() as p:
        root = Path(tmp)
        with ZipFile(PUBLIC / KIT) as z:
            z.extractall(root)
        browser = p.chromium.launch()
        page = browser.new_page(offline=True)
        page.goto((PUBLIC / "index.html").as_uri())
        assert page.locator("#lab").is_visible()
        assert page.get_attribute("#pack", "href") == KIT
        assert "noindex" not in page.content()
        for width in (1366, 390):
            exercise(browser, root, width)
        browser.close()

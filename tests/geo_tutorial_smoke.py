"""Exercise the four-answer GEO review without credentials or external services."""
import csv
from pathlib import Path
from tempfile import TemporaryDirectory

FOLDER = Path(__file__).resolve().parents[1] / "geo-rsi" / "tutorial"


def exercise_geo_tutorial(browser, width):
    mobile = width < 700
    context = browser.new_context(viewport={"width": width, "height": 850},
                                  is_mobile=mobile, has_touch=mobile, offline=True,
                                  accept_downloads=True, reduced_motion="reduce")
    page = context.new_page()
    page.set_default_timeout(7000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))

    def click(selector):
        element = page.locator(selector)
        element.tap() if mobile else element.click()

    def choose(field, value):
        click(f'label:has(input[name="{field}"][value="{value}"])')

    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")

    try:
        page.goto((FOLDER / "index.html").as_uri())
        assert page.is_visible("#s0") and page.is_hidden("#s3")
        fits()
        choose("first", 2)
        click("#begin")
        assert page.is_hidden("#s3")
        click("#toSign")
        assert "全部待核" in page.inner_text("#draft")
        click("#submit")
        assert "还未填写" in page.inner_text("#error2")
        click('[data-revise="0"]')
        for i, role in enumerate([0, 1, 0, 2]):
            fits()
            page.fill("#reason", f"练习依据 {i+1}")
            page.fill("#reconsider", f"同版补证 {i+1}")
            choose("role", role)
            click("#next")
        fits()
        assert "进入行动建议 2 份" in page.inner_text("#draft")
        assert "明确优先 0 份" in page.inner_text("#draft")
        assert page.locator("#numbers strong").all_text_contents() == ["4", "2", "1", "0"]
        choose("decision", 1)
        page.fill("#signer", "虚构读者")
        page.fill("#opinion", "请按同版末段列明具体任务。")
        click("#submit")
        assert page.locator("#s3 .agree").count() == 4
        assert page.locator("#s3 .change").count() == 4
        click('[data-col="2"]')
        assert "第 02 份" in page.inner_text("#formula")
        click("#omit")
        assert page.locator(".factStrip strong").all_text_contents() == ["4", "1", "1", "0"]
        assert page.locator(".ledger:visible .v待核").count() == 3
        click("#omit")
        assert page.locator(".factStrip strong").all_text_contents() == ["4", "2", "1", "0"]
        click("#s3 .counter summary")
        assert "第 04 份三项均待核" in page.inner_text("#s3 .counter")
        fits()
        with TemporaryDirectory() as tmp:
            with page.expect_download() as received:
                click("#finalDownload")
            record = Path(tmp) / "record.txt"
            received.value.save_as(record)
            text = record.read_text("utf-8-sig")
            assert all(term in text for term in (
                "先独立作答", "虚构读者", "练习依据 4", "请按同版末段列明具体任务。",
                "明确优先 0 份", "杨凯迪（Cody）", "千帆 GEO 产品负责人", "千帆 GEO 团队"))
            assert text.count("杨凯迪的判断") == 4 and "同版补证 4" in text
            with page.expect_download() as received:
                click("#minecsv")
            result = Path(tmp) / "my.csv"
            received.value.save_as(result)
            with result.open(encoding="utf-8-sig", newline="") as f:
                rows = list(csv.reader(f))
            assert rows[-1][4:8] == ["4", "2", "1", "0"]
            assert rows[4][9] == "同版补证 4"
        click("#viewWork")
        assert "练习依据 1" in page.inner_text("#locked")
        click("#return")
        click("#retry")
        click("#confirm")
        click("#peek")
        click("#confirm")
        assert page.locator("#s3 .judgement").count() == 4
        assert "虚构读者" not in page.inner_text("#s3")
        page.goto((FOLDER / "review.html").as_uri())
        assert page.is_visible("#s3") and page.locator(".factStrip button").count() == 4
        fits()
        assert not errors, errors
        print("PASS four-answer GEO tutorial and review", width)
    finally:
        context.close()

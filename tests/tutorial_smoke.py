"""Run the industrial handoff exercise without credentials or network access."""
from pathlib import Path
from tempfile import TemporaryDirectory

FOLDER = Path(__file__).resolve().parents[1] / "industrial-rsi" / "tutorial"


def exercise_tutorial(browser, width):
    mobile = width < 700
    context = browser.new_context(viewport={"width": width, "height": 850},
                                  is_mobile=mobile, has_touch=mobile, offline=True,
                                  reduced_motion="reduce", accept_downloads=True)
    page = context.new_page()
    errors = []
    page.set_default_timeout(6000)
    page.on("pageerror", lambda error: errors.append(str(error)))

    def press(selector):
        target = page.locator(selector)
        target.tap() if mobile else target.click()

    def choose(field, value):
        press(f'label:has(input[name="{field}"][value="{value}"])')

    try:
        page.goto((FOLDER / "index.html").as_uri())
        assert page.evaluate("Array.from(document.images).every(i=>i.naturalWidth>200)")
        choose("first", "只留 B")
        press("#lock")
        press("#run")
        assert page.locator("#sums td:last-child").all_text_contents() == ["0", "0", "0"]
        page.select_option("#dual", "add")
        page.select_option("#single", "miss")
        press("#riskForm button")
        choose("fit", "两份均吻合")
        choose("peak", "待定")
        choose("auto", "暂缓")
        page.select_option("#gate", "exclude")
        page.fill("#action", "保留 A、B 和读数")
        page.fill("#signer", "教学练习者")
        press("#attest")
        press(".authorJump")
        press("#sample .next")
        press("#commit")
        assert page.inner_text("#meter") == "4 / 4"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        with TemporaryDirectory() as tmp:
            with page.expect_download() as download:
                press("#getSigned")
            signed = Path(tmp) / "signed.md"
            download.value.save_as(signed)
            text = signed.read_text("utf-8-sig")
            assert text.count("| 0 |") == 3
            assert all(item in text for item in ("杨凯迪（Cody）", "已签署", "教学练习者", "只留 B",
                                                   "待定", "暂缓", "不能用作设备", "保留 A、B 和读数"))
            with page.expect_download() as download:
                press('button[data-file="kit.zip"]')
            kit = Path(tmp) / "kit.zip"
            download.value.save_as(kit)
            assert kit.read_bytes() == (FOLDER / "kit.zip").read_bytes()
        page.fill("#action", "已修改")
        assert page.is_hidden("#done") and not page.is_checked("#attest")
        assert not errors, errors
        print("PASS industrial tutorial, signature and downloads", width)
    finally:
        context.close()

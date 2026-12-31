"""Optional local smoke test. Requires Playwright and a local Chromium build."""
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def exercise(browser, path, width):
    mobile = width < 800
    context = browser.new_context(
        viewport={"width": width, "height": 840},
        is_mobile=mobile,
        has_touch=mobile,
        reduced_motion="reduce",
        offline=True,
    )
    page = context.new_page()
    page.set_default_timeout(5000)
    errors, network = [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: network.append(req.url)
            if req.url.startswith(("http:", "https:")) else None)
    page.goto(path.as_uri())
    find = page.locator

    def press(selector):
        (find(selector).tap if mobile else find(selector).click)()

    def check_layout():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert not network, network
        assert not errors, errors

    def download(selector, original=None):
        with page.expect_download() as info:
            press(selector)
        text = info.value.path().read_text(encoding="utf-8-sig")
        if original:
            assert text == (ROOT / original).read_text(encoding="utf-8-sig")
        return text

    def review(slug):
        assert find("#review .note-author").inner_text().strip()=="杨凯迪（Cody）"
        assert "虚构示例" in find("#review .prompt").inner_text()
        assert find("#review table").count()==1
        download("#review .save-note", "records/"+slug+".md")

    # Opening a reader example must not count as an attempt or overwrite a record.
    assert find("#judgments .judgment").count() == 3
    press("#samples-toggle")
    assert find("#judgments details[open]").count() == 3
    for slug in ("industrial-rsi", "geo-rsi", "recommendation"):
        key = "sample-" + slug
        sample = download(f"#{key} a[data-file]", f"records/{key}.md")
        assert all(v in sample for v in ("虚构", "复核证据", "改判条件", "杨凯迪（Cody）"))
    press("#samples-toggle")
    assert find("#judgments details[open]").count() == 0
    assert find("#progress").inner_text() == "0 / 3"
    check_layout()

    review("industrial-rsi")
    download("#template", "records/template.md")
    press("#reveal")
    assert "先选" in find("#warning").inner_text()
    assert find("#raw-reading").is_visible()
    press("[data-probe='2']")
    assert "参考位置" in find("#raw-reading").inner_text()
    readings = find(".readings").inner_text()
    press("[data-shape=a]")
    assert find(".readings").inner_text() == readings
    press("label:has(input[value='0'])")
    press("#reason summary")
    find("#reason textarea").fill("依据甲")
    press("#reveal")
    for i in range(3):
        press(f"[data-point='{i}']")
        assert find("#formula code").count() == 2
    assert "核对失败" not in find("#proof").inner_text()
    press("#toSingle")
    press("#single-export")
    assert find("#single-verdict").get_attribute("aria-invalid") == "true"
    find("#single-verdict").select_option(value="2")
    find("#single-condition").fill("   ")
    press("#single-export")
    assert find("#single-condition").get_attribute("aria-invalid") == "true"
    find("#single-condition").fill("新观测排除仅右峰且与双峰相符。")
    one = download("#single-export")
    assert all(value in one for value in (
        "杨凯迪（Cody）", "工业 RSI 个人研究", "记录版本", "补回左峰", "依据甲",
        "证据不足，暂不判断峰数", "新观测排除仅右峰", "1.007694", "1.028984",
        "1.000479", "264161/262144", "精确差值", "data/evidence.js", "A 仅右峰"))
    assert all(value not in one for value in ("P07", "P08", "file://", "127.0.0.1"))
    assert find("#progress").inner_text() == "1 / 3"
    check_layout()

    press("#next")
    review("geo-rsi")
    assert "待揭晓" in find("#future").inner_text()
    press("label:has(input[value='2'])")
    press("#reveal")
    assert find("#future .yes").count() == 1
    press("[data-view=before]")
    assert find("#future .yes").count() == 0
    press("[data-view=after]")
    press("#toSingle")
    find("#single-verdict").select_option(value="2")
    find("#single-condition").fill("另组独立页面也支持时再推广。")
    geo = download("#single-export")
    assert all(k in geo for k in ("杨凯迪（Cody）", "千帆 GEO 产品负责人", "团队", "原始判断",
        "保留原稿", "另组独立页面也支持", "未通过、通过、通过、未通过",
        "data/evidence.js", "第 2 版", "改判条件"))
    assert not any(k in geo for k in ("P07", "左峰", "依据甲", "file://", "127.0.0.1"))
    check_layout()

    press('[data-task="0"]')
    assert find("#single-verdict").input_value() == "2"
    assert find("#single-condition").input_value() == "新观测排除仅右峰且与双峰相符。"
    press('[data-task="1"]')
    press("#next")
    press("label:has(input[value='1'])")
    press("#reveal")
    review("recommendation")
    assert "P08" in find("#result").inner_text()
    for key, count in [("priority", 10), ("inline", 11), ("all", 21)]:
        press(f"[data-filter={key}]")
        assert find("#table-list tbody tr").count() == count
        check_layout()
    download("#proof [data-file=csv]", "data/brand_pairs.csv")
    press("#toSingle")
    assert not find("#single-condition").input_value()
    find("#single-verdict").select_option(value="1")
    find("#single-condition").fill("看到同一回答的标注更正时再改判。")
    rec = download("#single-export")
    assert all(k in rec for k in ("杨凯迪（Cody）", "千帆 GEO 产品负责人", "2-D-U1",
        "1-D-U3", "P07", "P08", "P02", "多算 5 条", "漏掉 4 条", "brand_pairs.csv",
        "标注更正时再改判", "10.5281/zenodo.25471936"))
    assert not any(k in rec for k in ("另组独立页面也支持", "依据甲", "左峰", "file://", "127.0.0.1"))
    press("#next")
    download("#contents [data-file=example]", "records/example.md")
    find('select[data-entry="0"]').select_option(label="修正判断")
    find('[data-entry="0"][data-field=note]').fill("依据乙")
    report = download("#export")
    assert all(item in report for item in ["依据甲", "依据乙", "修正判断", "P08"])
    assert "标注更正时再改判" in report and "另组独立页面也支持" in report
    press('[data-edit-single="1"]')
    assert find("#single-condition").input_value() == "另组独立页面也支持时再推广。"
    press('[data-task="2"]')
    assert find("#single-verdict").input_value() == "1"
    page.once("dialog", lambda dialog: dialog.accept())
    press("#redo")
    assert find("#progress").inner_text() == "2 / 3"
    page.reload()
    assert find("#progress").inner_text() == "0 / 3"
    check_layout()
    context.close()
    print("PASS", path.name, width)


if __name__ == "__main__":
    with sync_playwright() as p:
        chromium = p.chromium.launch()
        for path in [ROOT / "index.html", ROOT / "dist/ai-evidence-lab.html"]:
            for width in (1366, 390):
                exercise(chromium, path, width)
        from acceptance_smoke import exercise_local
        exercise_local(chromium)
        from geo_sheet_smoke import exercise_geo_sheet
        exercise_geo_sheet(chromium)
        from tutorial_smoke import exercise_tutorial
        for width in (1366, 390):
            exercise_tutorial(chromium, width)
        from geo_tutorial_smoke import exercise_geo_tutorial
        for width in (1366, 390):
            exercise_geo_tutorial(chromium, width)
        chromium.close()

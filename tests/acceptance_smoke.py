"""Exercise the worksheet as an anonymous reader, including an offline round trip."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

ROOT = Path(__file__).resolve().parents[1]
SHEET = ROOT / "industrial-rsi/acceptance"


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_static_decision(browser, url, width, expected):
    """A reader can open the whole decision directly, with scripting disabled."""
    page = browser.new_page(java_script_enabled=False, locale="zh-CN",
                            viewport={"width": width, "height": 844}, is_mobile=width < 740)
    try:
        assert page.goto(url + "#author").status == 200
        panel = page.locator("#author")
        assert panel.is_visible()
        text = panel.inner_text()
        assert "杨凯迪（Cody）" in text and all(phrase in text for phrase in expected)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        page.locator("#writeLink").click()
        assert panel.is_hidden()
        page.locator("#authorLink").click()
        assert panel.is_visible()
    finally:
        page.close()


def run_sheet(browser, url, width, capture=None):
    mobile = width < 740
    ctx = browser.new_context(viewport={"width": width, "height": 844}, has_touch=mobile,
                              is_mobile=mobile, accept_downloads=True, locale="zh-CN")
    assert not ctx.cookies()
    p = ctx.new_page()
    errors, requests = [], []
    ctx.on("weberror", lambda event: errors.append(str(event.error)))
    ctx.on("request", lambda r: requests.append((r.method, r.url))
           if r.url.startswith(("http:", "https:")) else None)
    p.set_default_timeout(15000)
    find = p.locator

    def press(loc):
        item = find(loc) if isinstance(loc, str) else loc
        (item.tap if mobile else item.click)()

    def download(selector):
        with p.expect_download() as item:
            press(selector)
        return item.value.path().read_bytes()

    def pick(name, n):
        r = find(f'input[name="{name}"]').nth(n)
        press(r.locator(".."))
        assert r.is_checked()

    def check(stage):
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert not errors, errors
        if capture:
            p.screenshot(path=capture / f"{stage}-{width}.png")

    assert p.goto(url).status == 200
    assert "杨凯迪（Cody）" in p.inner_text(".identity") and find("#review").is_hidden()
    assert find("#who").input_value() == "" and not find("input:checked").count()
    check("start")
    assert find("#author").is_hidden()
    press("#authorLink")
    assert find("#author").is_visible() and find("#work").is_hidden()
    press("#writeLink")
    assert find("#review").is_hidden() and not find("input:checked").count()
    assert download("a.download") == (SHEET / "blank-a4.pdf").read_bytes()
    blank = download(".tools a[download]").decode("utf-8")
    assert "初判" in blank and "改判条件" in blank and "杨凯迪（Cody）" in blank
    press("#reveal")
    assert find("#review").is_hidden()
    p.fill("#who", "虚构练习者")
    p.fill("#why", "左探针有读数")
    press("#authorLink")
    press("#backToSheet")
    assert p.input_value("#why") == "左探针有读数" and find("#why").is_editable()
    for name in ("firstmatch", "firstpeak", "firstallow"):
        pick(name, 0)
    press("#reveal")
    assert find("#beforeGroup input:disabled").count() == 10
    assert find("#review img").evaluate_all("imgs=>imgs.length===2 && imgs.every(e=>e.naturalWidth>0)")
    check("review")
    press(find("#review details summary").first)
    press(".deep button")
    press("#scale")
    assert find("#zoom .expanded").is_visible()
    press("#close")
    p.select_option("#dual", index=1)
    p.select_option("#right", index=2)
    assert "两处风险都找到了" in p.inner_text("#caseResult")
    p.fill("#evidence", "1.007694 与两种解释均相符")
    press("#carry")
    pick("finalpeak", 2)
    pick("finalallow", 1)
    p.fill("#condition", "计入误差后支持双峰且排除仅右峰")
    press("#expert summary")
    assert "左峰存在" in p.inner_text("#comparison")
    check("final")
    press("#seeAll")
    assert find("#author .rule-list li").count() == 4
    press("#writeLink")
    assert find("#review").is_visible() and not find("#why").is_editable()
    assert p.input_value("#condition") == "计入误差后支持双峰且排除仅右峰"
    answer = download("#export")
    for term in ["v1.0", "杨凯迪（Cody）", "虚构练习者", "初判", "已证实", "允许", "左探针有读数",
                 "1.007694 与两种解释均相符", "待定", "暂缓", "改判条件", "计入误差后支持双峰且排除仅右峰",
                 "A 被添了左峰", "B 被漏掉左峰", "不能推算产线准确率"]:
        assert term in answer.decode("utf-8-sig"), term
    saved = download("#resume")
    assert saved.count(b"data:image/png;base64,") == 2
    assert all(method == "GET" and u in [url + name for name in
               ["", "peaks.png", "three-readings.png", "blank-a4.pdf"]] for method, u in requests), requests
    ctx.set_offline(True)
    with TemporaryDirectory() as d:
        copy = Path(d) / "record.html"
        copy.write_bytes(saved)
        p.goto(copy.as_uri())
        assert find("[name=firstpeak]:checked").input_value() == "已证实"
        assert find("[name=finalpeak]:checked").input_value() == "待定"
        press("#authorLink")
        assert find("#author img").evaluate("img => img.naturalWidth > 0")
        press("#writeLink")
        assert download("#export") == answer
        press("#clear")
        press("#clearYes")
        assert find("#review").is_hidden() and not find("input:checked").count()
        check("reset")
    ctx.close()
    print("PASS worksheet", width, "blank A4 / Markdown / record / offline resume", flush=True)


def exercise_local(browser):
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(SHEET))) as http:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            for w in (1366, 390):
                url = f"http://127.0.0.1:{http.server_port}/"
                run_sheet(browser, url, w)
                check_static_decision(browser, url, w, (
                    "工业 RSI 个人研究", "左峰待定", "暂缓自动补峰", "264161/262144",
                    "排除 A，仍支持 B", "排除 B，仍支持 A", "都能解释", "都解释不了",
                    "未实际进行第四次测量"))
        finally:
            http.shutdown()


if __name__ == "__main__":
    from playwright.sync_api import sync_playwright
    with sync_playwright() as pw:
        with pw.chromium.launch() as browser:
            exercise_local(browser)

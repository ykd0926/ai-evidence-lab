"""Anonymous worksheet round trips with no uploads or third-party calls."""
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from acceptance_smoke import Handler, ROOT, check_static_decision


def exercise_geo_sheet(browser):
    sheet = ROOT / "geo-rsi/acceptance"
    link = "https://ykd0926.github.io/ai-evidence-lab/geo-rsi/acceptance/"
    assert (ROOT / "geo-rsi/index.html").read_text("utf-8").count(link) == 1
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(sheet))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            for width in (1366, 390):
                url = f"http://127.0.0.1:{server.server_port}/"
                check(browser, url, width, sheet)
                check_static_decision(browser, url, width, (
                    "千帆 GEO 产品负责人", "千帆 GEO 团队", "来宾先扫码登记", "引文核验",
                    "单句归因", "推广与推荐", "加句版稳定胜出", "分母包含未推荐的有效回答"))
        finally:
            server.shutdown()


def check(browser, url, width, sheet):
    phone = width < 740
    ctx = browser.new_context(viewport={"width": width, "height": 844}, locale="zh-CN",
                              is_mobile=phone, has_touch=phone, accept_downloads=True)
    assert not ctx.cookies()
    p = ctx.new_page()
    p.set_default_timeout(8000)
    errors, requests = [], []
    p.on("pageerror", lambda exc: errors.append(str(exc)))
    p.on("request", lambda r: requests.append((r.method, r.url)) if r.url.startswith("http") else None)

    def press(selector):
        loc = p.locator(selector)
        (loc.tap if phone else loc.click)()

    def download(selector):
        with p.expect_download() as item:
            press(selector)
        return item.value.path().read_bytes()

    assert p.goto(url).status == 200
    assert p.locator("#practice .case").count() == 3
    assert p.locator("#author").is_hidden()
    press("#authorLink")
    assert p.locator("#author .case").count() == 3 and p.locator("#practice").is_hidden()
    press("#writeLink")
    p.fill("#practice1ref", "其他改动未固定")
    press("#flip")
    example = download("#save").decode("utf-8-sig")
    assert "单列为待验证项" in example and "其他改动未固定" not in example
    press("#flip")
    assert p.input_value("#practice1ref") == "其他改动未固定"
    press('[data-mode="own"]')
    for key, value in zip(("claim", "ref", "edit", "cond"),
                          ("核验通过", "教学案例", "仅限两答", "同组复核")):
        p.fill("#own0"+key, value)
    press('input[name="own0choice"][value="改写"]')
    press("#authorLink")
    assert p.locator("#demo").is_visible() and p.locator("#own").is_hidden()
    assert download("#save").decode("utf-8-sig") == example
    press("#writeLink")
    assert p.locator("#own").is_visible()
    record = download("#save").decode("utf-8-sig")
    assert all(s in record for s in ("核验通过", "教学案例", "仅限两答", "同组复核", "改写"))
    assert "其他改动未固定" not in record
    assert requests == [("GET", url)], requests
    for file in ("blank.md", "blank-a4.pdf", "example.md", "example-a4.pdf"):
        assert download(f'a[href="{file}"]') == (sheet / file).read_bytes()
    assert not errors and p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    ctx.close()
    print("PASS GEO worksheet", width)

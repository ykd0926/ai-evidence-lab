"""Build the offline exercise and its public page using the standard library."""
import base64
import io
import json
import re
import shutil
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT.parents[1] / "dist/industrial-rsi/open3d"
URL = "https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/open3d/"
KIT = "Cody-Open3D-Lab-v1.0.zip"
INPUTS = "synthetic-XYZ.zip"
CLOUDS = ["data/A.ply", "data/B.ply"]
FILES = ["README.md", "lab.py", "requirements.txt", "验收单.md", *CLOUDS,
         "sample/mesh.json", "sample/visible.ply", "sample/mask.json",
         "sample/run.json", "sample/surface.ply", "sample/audit.csv"]


def archive(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for path, data in files.items():
            entry = zipfile.ZipInfo(path, (2027, 1, 1, 10, 0, 0))
            entry.create_system = 0  # Stable ZIP headers on Windows and Linux.
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=8)
    return buf.getvalue()


def web_part(name):
    return (ROOT / "web" / name).read_text("utf-8")


def render(files, inputs):
    assets = {}
    for key, name in {"A": CLOUDS[0], "B": CLOUDS[1], "inputs": INPUTS,
                      "visible": "sample/visible.ply", "mesh": "sample/surface.ply",
                      "template": "验收单.md"}.items():
        data = inputs if name == INPUTS else files[name]
        assets[key] = [Path(name).name, base64.b64encode(data).decode("ascii")]
    payload = {"sample": json.loads(files["sample/run.json"]), "assets": assets}
    html = web_part("page.html").replace("@@CSS@@", web_part("theme.css"))
    html = html.replace("@@JS@@", web_part("app.js"))
    return html.replace("@@DATA@@", json.dumps(payload, ensure_ascii=False, separators=(",", ":")))


def online(html):
    title = "用 Python 和 Open3D 重建一块缺失曲面，补出来的左峰能验收吗？"
    description = ("杨凯迪（Cody）的工业 RSI 个人研究教学实验。用两份合成点云对照同一张网格，"
                   "复算平均误差与峰形差异，记录初判、验收意见和改判条件。")
    article = {
        "@context": "https://schema.org", "@type": "TechArticle", "inLanguage": "zh-CN",
        "headline": title, "description": description, "url": URL, "version": "1.0",
        "author": {"@type": "Person", "name": "杨凯迪", "alternateName": "Cody",
                   "@id": "https://iqfgc.com/about/cody/#person", "url": "https://iqfgc.com/about/cody/"},
        "articleSection": "工业 RSI 个人研究 · 合成实验"
    }
    head = (f'<link rel="canonical" href="{URL}"><meta name="description" content="{description}">'
            f'<meta property="og:title" content="{title}"><meta property="og:url" content="{URL}">'
            f'<meta property="og:description" content="{description}">'
            '<script type="application/ld+json">' + json.dumps(article, ensure_ascii=False) + '</script>'
            '<style>a.kit{display:inline-flex;align-items:center;justify-content:center;gap:8px;'
            'font-weight:600;font-size:14px;text-decoration:none;line-height:1.45}'
            'a.kit svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.75;'
            'stroke-linejoin:round;stroke-linecap:round}'
            '@media(max-width:798px){.bar a.kit{padding:8px 12px;font-size:13px;min-height:38px}}'
            '@media print{a.kit{display:none}}</style>')
    html = html.replace('<meta name="robots" content="noindex,nofollow">', head)

    # Direct same-origin ZIP links work even with JavaScript disabled.
    def download(m):
        return (f'<a class="{m[1]} kit" href="{KIT}" download="{KIT}"{m[2]}>'
                + m[3] + '</a>')

    html, count = re.subn(r'<button class="(\w+)" data-dl="bundle"([^>]*)>(.*?)</button>',
                          download, html)
    assert count == 2 and "noindex" not in html
    # Keep the article next to the results, outside the interactive redraw targets.
    reading = (
        '<p class="fine"><strong>配套技术文章</strong>　'
        '<a href="https://www.cnblogs.com/team-agent/p/24139118" target="_blank" rel="noopener noreferrer">'
        'Python + Open3D 点云重建实战：平均误差降了，为什么中心 49 个点全变差了？</a></p>'
    )
    finding = '<div id="finding"></div>'
    assert html.count(finding) == 1
    html = html.replace(finding, finding + reading)

    static = '''<style>.manual,.minimal,#reset{display:none}</style>
<p><a download href="synthetic-XYZ.zip">两份合成点云</a> · <a download href="acceptance.md">空白验收单</a>
 · <a download href="audit.csv">逐点误差</a></p>
<details class="guide"><summary>杨凯迪的四组批注与改判条件</summary>
<p>两份点云各遮挡 1,089 点，余下 8,712 点完全相同。按中心均高减外环均高至少 0.20 的教学判据，原网格对 A 无峰相符，平均绝对误差为 0.05647。对 B 漏峰，误差为 0.12433。</p>
<p>人为补峰后，对 A 添峰，误差为 0.04915。对 B 有峰相符，误差为 0.08071。A 的平均误差下降，补出的峰却不存在。</p>
<p>我会签署共同输入与网格的复核结果，保留对原形的判断。独立补测计入误差后仍支持 B 且排除 A，才在这两个候选中支持补峰。这是合成练习，不能推算现场精度。</p></details>'''
    return html.replace("</article></noscript>", static + reading + "</article></noscript>")


def build():
    OUTPUT.mkdir(exist_ok=True, parents=True)
    files = {path: (ROOT / path).read_bytes() for path in FILES}
    inputs = archive({path: files[path] for path in CLOUDS})
    offline = render(files, inputs)
    (OUTPUT / INPUTS).write_bytes(inputs)
    (OUTPUT / KIT).write_bytes(archive({"index.html": offline.encode("utf-8"), **files}))
    (OUTPUT / "index.html").write_bytes(online(offline).encode("utf-8"))
    shutil.copyfile(ROOT / "验收单.md", OUTPUT / "acceptance.md")
    shutil.copyfile(ROOT / "sample/audit.csv", OUTPUT / "audit.csv")
    print("Built the Open3D exercise, two downloads and static review material.")


if __name__ == "__main__":
    build()

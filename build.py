"""生成能从本地直接双击的单文件版本。仅嵌入明确列出的公开文件。"""

import json
from pathlib import Path

from verify import verify

ROOT = Path(__file__).resolve().parent
ATTACHMENTS = {
    "template": "records/template.md",
    "example": "records/example.md",
    "csv": "data/brand_pairs.csv",
}


def read(path):
    return (ROOT / path).read_text(encoding="utf-8-sig")


def downloads():
    files = {k: read(v) for k, v in ATTACHMENTS.items()}
    attachments = json.dumps(files, ensure_ascii=False).replace("<", r"\u003c")
    return "// Generated with build.py from records/ and data/.\nwindow.LAB_FILES = " + attachments + ";\n"


def standalone():
    verify()
    html = read("index.html")
    css = read("assets/lab.css")
    html = html.replace('<link rel="stylesheet" href="assets/lab.css">',
                        "<style>\n" + css + "</style>")
    html = html.replace('<script src="assets/downloads.js"></script>',
                        "<script>\n" + downloads() + "</script>")
    for src in ("data/evidence.js", "assets/mesh.js", "assets/lab.js"):
        tag = f'<script src="{src}"></script>'
        if html.count(tag) != 1:
            raise ValueError("缺少脚本入口 " + src)
        html = html.replace(tag, "<script>\n" + read(src) + "</script>")
    if '<script src=' in html or '<link rel="stylesheet"' in html:
        raise ValueError("存在未内嵌的资源")
    return html


if __name__ == "__main__":
    output = ROOT / "dist" / "ai-evidence-lab.html"
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(standalone().encode("utf-8"))
    (ROOT / "assets/downloads.js").write_bytes(downloads().encode("utf-8"))
    print(output.name)

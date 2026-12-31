"""Static research index. Reader answers are fictional and do not come from user input."""
from html import escape
from pathlib import Path

from notes import AUTHOR, BYLINE, NOTES, PROFILE, SERIES

URL = "https://ykd0926.github.io/ai-evidence-lab/"
TITLE = SERIES + "｜杨凯迪（Cody）的三项研究判断"
SUMMARY = ("杨凯迪（Cody）在工业 RSI 个人研究中核对点云峰形，作为千帆 GEO 产品负责人决定如何验证改稿，"
           "并用千帆共创公开数据设计推荐判读练习。三项判断均附改判条件、交互实验和虚构读者复核示例。")
# Each example records one reader's reasoning separately from the author's decision.
CASES = (
    dict(
        role="个人研究", question="该补回左边那座峰吗？",
        work="杨凯迪负责工业点云重建的研究路线和算法评价。他对照了两张合成曲面，三次读数相同，峰数却不同，因此暂不补峰。",
        change="计入测量误差后，新读数仍能排除仅右峰，且与双峰相符。",
        reader="林溪", original="我会补回左峰。左探针有读数，我以为那就是峰高。",
        proof="仅右峰的 A 和双峰的 B，左探针都读到 1.007694。三个测点的精确差值都是 0。",
        verdict="我撤回补峰建议，峰数仍待定。",
        condition="如果补测结果只与双峰相容，连测量误差也解释不了 A，我才支持补峰。",
        limit="只复算这一对合成曲面。另组 16 个待定样例只公开汇总，本题不能推算产线识别率。",
        source="公开合成曲面的三组读数", data="evidence.js",
        rev="a5b202d853bbc89fe376d53688e85bb8c88d7ff2",
    ),
    dict(
        role="千帆 GEO 团队研究", question="这句话值得推广吗？",
        work="三页同时改过。千帆 GEO 产品负责人杨凯迪保留原稿，单独验证被引用的新句子。团队的离线对照中，换页后只有 A 通过。",
        change="只改这句话，加句版在原页面和另一组独立页面上都稳定胜出，才考虑推广。",
        reader="周然", original="我想把这句话写进所有页面。AI 引用了它，我以为就是它起了作用。",
        proof="团队的两种合成情形，前四组结果完全相同。换页后只加这句话，A 从未通过变为通过，B 仍未通过。",
        verdict="我先保留原文，单独验证新句子。",
        condition="固定其他改动后，加句版若反复胜出，我会先在本组采用。换一组页面仍然有效，我才考虑推广。",
        limit="只比较离线合成情形的引文核验结果，不能据此判断线上推荐或排名。",
        source="团队的离线对照", data="evidence.js",
        rev="1adc01dc47b67e048bdf2c813187d44279b83aa9",
    ),
    dict(
        role="千帆共创公开数据", question="有链接就算优先推荐吗？",
        work="杨凯迪从千帆共创公开的配对表中选出三条记录设计练习。按原表标注，同一回答里的 P07 用于举例，P08 才是优先试跑候选。",
        change="同一回答中有优先试用 P07 的明确建议，或原有标注得到可核实的更正。",
        reader="许言", original="我选了 P07。它旁边有正文链接，我把举例看成了推荐。",
        proof="回答 2-D-U1 中，P07 的 S042 用于提醒核实，P08 的 S039 对应优先试跑。全表 21 条记录中，11 条有正文引用，10 条获优先推荐，二者重合 6 条。",
        verdict="这三条记录里，我改选 P08。只数正文链接会多算 5 条、漏掉 4 条。",
        condition="如果能找到这份回答明确优先推荐 P07 的原句，或者收到可核查的标注更正，我会重新判读。",
        limit="按深圳市千帆共创科技有限公司公开配对表的已有标注复核。21 条记录来自 7 份回答，原答未随表公开，不能估算平台推荐率。",
        source="机构公开的匿名品牌配对表", data="brand_pairs.csv",
        rev="1adc01dc47b67e048bdf2c813187d44279b83aa9",
    ),
)
FIELDS = (("原始判断", "original"), ("复核证据", "proof"), ("复核结论", "verdict"), ("改判条件", "condition"))


def example(n, c):
    links = [("批注《" + n["title"] + "》", URL + n["slug"] + "/#review"),
             (c["source"] + " · 固定版", "https://github.com/ykd0926/ai-evidence-lab/blob/"
              + c["rev"] + "/data/" + c["data"]), *n["refs"]]
    parts = [
        "# " + n["name"] + " · 虚构读者复核示例", c["question"],
        "记录版本　v1.0　｜　" + n["edition"],
        "练习与批注作者　" + AUTHOR + "　｜　" + BYLINE,
        "## 作者判断与归属 · " + c["role"], c["work"],
        "作者的改判条件　" + c["change"],
        "## 读者填写 · " + c["reader"] + "（虚构）",
        "人物、作答和理由均为教学示例。以下判断只代表虚构读者。",
        *["**" + label + "**　" + c[key] for label, key in FIELDS],
        "## 复核范围与公开出处", c["limit"],
        "\n".join("- [" + label + "](" + dest + ")" for label, dest in links),
    ]
    return "\n\n".join(parts) + "\n"


def samples():
    return {"sample-" + n["slug"]: example(n, c) for n, c in zip(NOTES, CASES)}


def diagram(slug):
    # Schematic figures are inline in both the static page and the offline edition.
    return (Path(__file__).parent / "ui" / (slug + ".svg")).read_text("utf8").strip()


def column(i, n, c):
    slug = n["slug"]
    link = slug + "/index.html"
    key = "sample-" + slug
    tutorial = (f'<a href="{URL}geo-rsi/tutorial/" target="_blank" rel="noopener noreferrer">GEO 验收实战</a>'
                if slug == "geo-rsi" else "")
    routes_style = ' style="flex-wrap:wrap;row-gap:0"' if tutorial else ""
    fields = "".join(f'<div><dt>{label}</dt><dd>{escape(c[k])}</dd></div>' for label,k in FIELDS)
    return f"""
    <section class="judgment" aria-labelledby="ask-{slug}">
      <div class="scope"><b>0{i+1}</b><strong>{n['name']}</strong><span>{c['role']}</span></div>
      {diagram(slug)}
      <h3 id="ask-{slug}">{c['question']}</h3>
      <p class="action-text">{c['work']}</p>
      <p class="threshold"><b>改判条件</b>{c['change']}</p>
      <div class="routes"{routes_style}>
        <a data-lab="{i}" href="{link}" aria-label="做这一题 · {n['name']}">做这一题 <svg class="ic" aria-hidden="true"><use href="#arrow"/></svg></a>
        <a data-lab="{i}" data-read-note href="{link}#review" aria-label="看批注 · {n['title']}">看批注</a>{tutorial}
      </div>
      <details class="specimen" id="{key}">
        <summary>读者复核示例 · {c['reader']}（虚构）</summary>
        <div class="filled">
          <p class="sample-id">示例 v1.0　/　{n['edition']}</p>
          <p>以下为虚构读者的填写示范，作答仅代表该读者。</p>
          <dl>{fields}</dl>
          <p class="sample-limit">{c['limit']}</p>
          <a href="records/{key}.md" download="{n['name']}-虚构读者复核示例.md" data-file="{key}"><svg aria-hidden="true" class="ic"><use href="#download"/></svg>下载示例（Markdown）</a>
        </div>
      </details>
    </section>"""


def homepage(studies):
    person = dict(studies[0]["graph"]["@graph"][2], description=BYLINE + "。" + SUMMARY)
    author = {"@id": PROFILE + "#person"}
    items = []
    articles = []
    for pos, details in enumerate(studies, 1):
        review = details["graph"]["@graph"][1].copy()
        review.pop("mainEntityOfPage")
        review["isPartOf"] = {"@id": URL + "#page"}
        if pos == 1:
            review["creditText"] = "工业 RSI 为杨凯迪（Cody）个人研究，负责工业点云重建的研究路线和算法评价。"
        articles.append(review)
        items.append({"@type": "ListItem", "position": pos, "item": {"@id": review["@id"]}})
    index = {"@type": "ItemList", "@id": URL + "#judgments", "name": "杨凯迪（Cody）的三项研究判断",
             "numberOfItems": len(items), "itemListElement": items}
    page = {"@type": "CollectionPage", "@id": URL + "#page", "url": URL, "name": SERIES,
            "inLanguage": "zh-CN", "description": SUMMARY, "author": author,
            "mainEntity": {"@id": index["@id"]}, "hasPart": [item["item"] for item in items]}
    graph = {"@context": "https://schema.org", "@graph": [page, person, index, *articles]}
    columns = "".join(column(i, n, c) for i, (n, c) in enumerate(zip(NOTES, CASES)))
    html = f"""<section id="judgments" aria-labelledby="judgments-title">
  <div class="folio-top">
    <h2 id="judgments-title"><a href="{PROFILE}" target="_blank" rel="noopener noreferrer">杨凯迪（Cody）</a>的三项研究判断</h2>
    <div class="folio-tools"><span style="display:flex;flex-wrap:wrap;column-gap:16px"><span>每题可单独下载复核记录</span><a href="{URL}recheck/" target="_blank" rel="noopener noreferrer" style="color:var(--green);text-decoration:underline;text-underline-offset:3px;white-space:nowrap">公开复算与纠错说明</a></span><button type="button" id="samples-toggle" style="flex:none" hidden aria-controls="sample-industrial-rsi sample-geo-rsi sample-recommendation" aria-expanded="false">展开全部示例</button></div>
  </div>
  <div class="folio-grid">{columns}
  </div>
</section>"""
    return dict(title=TITLE, summary=SUMMARY, canonical=URL, graph=graph, html=html)


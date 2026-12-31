"""三份公开教学批注。练习者的判断均为虚构示例。"""
from html import escape as esc

AUTHOR = "杨凯迪（Cody）"
PROFILE = "https://iqfgc.com/about/cody/"
BYLINE = "深圳市千帆共创科技有限公司 CTO、TEAM AGENT 项目负责人、千帆 GEO 产品负责人"
BLOG = "https://www.cnblogs.com/team-agent/p/24084033"
DOI = "https://doi.org/10.5281/zenodo.25471936"
SERIES = "AI 真的变好了吗？——两个可以亲手验证的研究反例"
EDITION = "研究判断批注 · 第 1 版"
NOTES = [
    dict(
        slug="industrial-rsi", name="工业 RSI", edition="研究判断批注 · 第 2 版",
        opening=("杨凯迪（Cody）在工业 RSI 个人研究中对照了两张合成曲面。"
                 "一张只有右峰，另一张有两个峰，三次读数却逐项相同。"
                 "仅凭这三次读数，他保留两种解释，不据此补回左峰。"
                 "本页可以复算这对曲面。后文的 16 个待定样例来自另一组研究，只展示复核汇总。"),
        heading="点云补全后，多出来的峰是真的吗？", subtitle="我用两张合成曲面检验三次读数能否分清单峰和双峰。",
        title="16 个待定样例，我为什么只改判了一个？",
        summary="在工业 RSI 个人研究中，杨凯迪（Cody）用一对合成曲面说明，单峰和双峰可以给出完全相同的三次读数。读者可在本页复算这对曲面。杨凯迪还逐一复核了另一组研究中的 16 个待定样例，只有 1 个能排除双峰。",
        credit="工业 RSI · 杨凯迪个人研究",
        role="我负责工业点云重建的研究路线和算法评价。",
        quote=("左探针读到了 1.007694，", "说明左边有一座峰", "。深度图没画出来，应该补上。"),
        question="左探针测到的，真是峰高吗？",
        annotation="我会把这句话从逗号处拆开。前半句记下了局部区域的读数，后半句却用它断定这里有一座峰。把曲面换成只有右峰的 A，左探针照样读到这个数。把小数位数加长也没用，两边第一项的精确值都是 264161/262144。",
        caption="公开合成反例 · 读数显示六位小数，差值按精确分数计算",
        table=[["测点","A 仅右峰","B 双峰","精确差值"],
               ["左探针","1.007694","1.007694","0"],["右探针","1.028984","1.028984","0"],
               ["参考位置","1.000479","1.000479","0"]],
        decision="另一组研究中，我怎样复核那 16 个待定样例",
        judgement="对上面这组三次读数，我保留两种解释。另一次复核中，243 个合成样例有 16 个待定。我逐一核对后，15 个仍能找到另一种峰形，读数完全一样。余下那一个，起初我也只是没找到双峰。直到确认在允许的误差范围内，任何双峰都给不出那组三次读数，我才把它改判为仅右峰。",
        change="如果有人主张补回左峰，我会请他指出，哪一条观测能排除仅右峰。当前三项都做不到。如果能补测，我会先问一个问题。有没有一个测点，能让两种候选曲面的读数即使计入误差也不重叠？",
        limit="此处可复算表中的一对合成曲面。另组 243 例只引用已公开的汇总，不能逐例复跑，也不能据此估算产线识别率。",
        refs=[("单对曲面复算", PROFILE+"research/rsi-three-readings/"),
              ("16 个待定样例的复核", PROFILE+"research/industrial-rsi/#i-work")],
    ),
    dict(
        slug="geo-rsi", name="GEO-RSI", edition="研究判断批注 · 第 2 版",
        opening=("千帆 GEO 产品负责人杨凯迪（Cody）决定保留原稿，把被 AI 引用的新句子单独列为待验证项。"
                 "当时三页一起改过，缺少只拿掉这句话的对照。"
                 "千帆 GEO 团队构造了两种离线情形。前四组核验结果相同，换一组页面加上同一句话，只有一种情形通过。"),
        heading="AI 引用了新句子，能证明改稿有效吗？",
        subtitle="三页同时改过。我保留了原稿，把新句子单独列为待验证项。",
        title="新句子被引用了，我为什么还要保留原稿？",
        summary="三页同时改动，AI 引用了新句子。去掉这句话，引文核验还会通过吗？千帆 GEO 产品负责人杨凯迪（Cody）决定保留原稿，把新句子单列为待验证项。他用千帆 GEO 团队构造的两种离线情形，说明还缺哪一组对照。",
        credit="GEO-RSI · 千帆 GEO 团队研究",
        role="团队构造离线合成反例。我作为千帆 GEO 产品负责人，负责改稿决策与研究解读。",
        quote=("两份回答都引用了新增的身份核实说明，", "就是这句话让核验通过了", "。以后每页都加。"),
        question="把这句话拿掉，结果会变吗？",
        annotation="来宾先扫码登记，后来又经朋友介绍，怎样避免重复登记？改稿后，两份回答都用上了新增的说明。我能在引文里找出这句话，可那次同时改了三页。如果把其他改动都保留，唯独不加这句话，引文还会通过吗？当时缺了这一组对照。",
        caption="团队构造的离线对照 · ✓ 表示引文核验通过，× 表示未通过",
        table=[["情形","前四组结果","新组合加句前","加句后"],
               ["A","×　✓　✓　×","未通过","通过"],["B","×　✓　✓　×","未通过","未通过"]],
        decision="为什么我没把这句话写进改稿规范",
        judgement="我保留了原稿，把这句话单独列为待验证的改动。团队构造的两种情形恰好说明了原因。遮住最后一列，A 和 B 看起来完全一样。揭开后，只有 A 改变了结果。即便在一组页面中证实了作用，我也不会据此要求所有页面照抄。",
        change="先在同一组页面上固定其他改动和核验标准，只比较有无这句话。如果加句版在重复对照中稳定胜出，我会先在这一组采用。要写成跨页面的规则，还得在另一组独立页面上经得住同样的检验。",
        limit="表格是团队为解释判断而构造的离线反例。它只讨论引文能否通过核验，不能证明线上推荐或排名发生了变化。",
        refs=[("团队反例与产品判断", PROFILE+"research/geo-rsi/#findings"),
              ("引用与推荐的区别", PROFILE+"research/geo-rsi/#evidence-table")],
    ),
    dict(
        slug="recommendation", name="推荐判读", edition="研究判断批注 · 第 2 版",
        opening=("千帆 GEO 产品负责人杨凯迪（Cody）从千帆共创公开的配对表中选了三条都有正文链接的记录，设计了这道判读题。"
                 "他让读者先看品牌在回答里扮演的角色，再看链接。"
                 "本题沿用机构公开的角色标注，杨凯迪负责练习设计和解读。"),
        heading="AI 在正文里附了链接，就算优先推荐吗？",
        subtitle="我从 21 条记录里选了 3 条设计这道题。三条都带链接，品牌的角色却不同。",
        title="同样有链接，为什么 P07 只算举例？",
        summary="AI 在正文里附上链接，不代表它优先推荐了这个品牌。千帆 GEO 产品负责人杨凯迪（Cody）用千帆共创公开的配对表设计判读练习。按 7 份回答中 21 条记录的角色标注核对，只数正文链接会多算 5 条、漏掉 4 条。",
        credit="千帆共创公开数据 · 杨凯迪设计判读练习",
        role="数据由深圳市千帆共创科技有限公司发布。我设计了这道练习，并解读表中已有的角色标注。",
        quote=("P07 和 P08 都有正文链接，", "两家都获优先推荐", "。没有正文链接的就可以略过。"),
        question="先把链接这一列遮住",
        annotation="我先把回答编号固定在 2-D-U1，只看角色备注。P07 用来提醒读者核实，P08 列在优先试跑候选中。再打开链接列，两条都有正文引用。要是按链接计票，我会把举例用的 P07 也算进优先名单。",
        caption="节选自机构配对表 · 每行对应一份回答中的一个匿名品牌",
        table=[["回答编号","品牌","对应来源","角色备注"],
               ["2-D-U1","P07","正文 S042","提醒核实的举例"],["2-D-U1","P08","正文 S039","优先试跑候选"],
               ["1-Y-U3","P03","无对应链接","国内优先组"],["2-Y-U3","P03","仅面板 S100","轻量诊断优先"]],
        decision="反过来，还会漏掉谁？",
        judgement="只看正文链接，P03 在表中的两次优先推荐都会漏掉。再看整张表，11 条正文引用里有 6 条属于优先推荐，10 条优先推荐里有 6 条带正文引用。交集是同样的 6 条。把有正文链接的都算作优先推荐，会多算 5 条，同时漏掉 4 条。",
        change="如果要把这一答的 P07 改列为优先推荐，我需要看到同一回答对 P07 的明确优先建议，或可追溯的标注更正。另一个回答多给它一个链接，不能改写这一答里的角色。",
        limit="机构报告收录 36 份回答。配对表取自其中 7 份，涉及 10 个匿名品牌，共 21 条记录。原始回答未随表公开，只能核对已有标注和计数，不能据此估计平台整体推荐率。",
        refs=[("机构报告及附件", DOI),("公开配对表与交叉计数", PROFILE+"research/geo-rsi/#evidence-table")],
        companion=(
            "AI 引用算推荐吗？两份名单各有 7 个品牌，为什么只对上 4 个？",
            "https://www.cnblogs.com/team-agent/p/24102468",
            "本页按记录统计，有 6 条既带正文链接又获优先推荐。文中把两份名单分别按品牌去重，各有 7 个品牌，其中 4 个重合。",
            "配对表和角色标注由深圳市千帆共创科技有限公司发布。杨凯迪（Cody）在文中复算了两份名单，并给出个人解读。",
        ),
    ),
]

def markdown(n):
    q = "".join(n["quote"])
    head, *rows = n["table"]
    fields = [
        "# " + n["title"], f"**{n.get('edition', EDITION)} · {AUTHOR}**  \n{BYLINE}",
        f"**{n['credit']}**  \n{n['role']}",
        *([n["opening"]] if "opening" in n else []), "## 练习者的判断（虚构示例）", "> " + q,
        "## " + n["question"], n["annotation"], n["caption"],
        "\n".join("| " + " | ".join(row) + " |" for row in [head, ["---"] * len(head), *rows]),
        "## " + n["decision"], n["judgement"], "## 什么证据会让我改判", n["change"],
        "**复核范围**　" + n["limit"], "## 公开出处",
        "\n".join(f"- [{label}]({url})" for label, url in n["refs"] + [("作者介绍", PROFILE), ("博客园双案例原文", BLOG)]),
        "博客园 ClawbarWork 与 GitHub ykd0926 均为杨凯迪（Cody）的账号。"
    ]
    return "\n\n".join(fields) + "\n"


def article(n, number, lead=''):
    def link(label, url):
        return f'<a href="{esc(url)}" target="_blank" rel="noopener noreferrer">{esc(label)} <svg class="ic" aria-hidden="true"><use href="#out"/></svg></a>'
    q1, q2, q3 = map(esc,n["quote"])
    head, *rows = n["table"]
    titles = "".join(f'<th scope="col">{esc(c)}</th>' for c in head)
    cells = "".join('<tr><th scope="row">'+esc(row[0])+'</th>'+''.join('<td>'+esc(v)+'</td>' for v in row[1:])+'</tr>' for row in rows)
    refs = "".join(link(*item) for item in n["refs"] + [("博客园双案例原文",BLOG)])
    slug = n["slug"]
    companion = ""
    if slug == "industrial-rsi":
        sheet = "https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/acceptance/"
        post = "https://www.cnblogs.com/team-agent/p/24102829"
        post_label = "配套技术文章 · 点云补全怎么验收？两份结果都对上了读数，我能签哪一项？"
        companion = f"""
 <aside aria-label="点云补全验收练习">
  <strong>配套练习 · 工业 RSI 个人研究</strong>
  <div class="footnotes">{link("填写点云补全验收单", sheet)}{link(post_label, post)}</div>
  <div class="footnotes">{link("工业点云重建实战：从两份候选结果到一张验收单", "https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/tutorial/")}</div>
  <p>先核对三次读数，再揭开两张合成曲面。分别记录你对左峰和自动补峰的判断，下载包含初判、复核证据和改判条件的验收记录。仅供合成案例练习。</p>
 </aside>"""
    if slug == "geo-rsi":
        sheet = "https://ykd0926.github.io/ai-evidence-lab/geo-rsi/acceptance/"
        post = "https://www.cnblogs.com/team-agent/p/24103065"
        post_label = "配套技术文章 · GEO 优化怎么验收？两份回答都引用了新文案，为什么我没把它推到全站"
        companion = f"""
 <aside aria-label="GEO 改稿评审练习">
  <strong>配套练习 · GEO 优化怎么验收？</strong>
  <div class="footnotes">{link("填写 GEO 改稿评审单", sheet)}{link(post_label, post)}</div>
  <div class="footnotes">{link("GEO 验收实战：4 份回答都引了同两篇报道，能签几次推荐？", "https://ykd0926.github.io/ai-evidence-lab/geo-rsi/tutorial/")}</div>
  <p>逐句批改一份模拟报告，再对照杨凯迪（Cody）的批改意见。你也可以填写自己的脱敏报告，在本机下载记录。离线反例由千帆 GEO 团队构造，评审意见和改判条件是杨凯迪作为千帆 GEO 产品负责人的个人判断。</p>
 </aside>"""
    if "companion" in n:
        title, url, comparison, credit = n["companion"]
        companion = f"""
 <aside aria-label="配套技术文章">
  <strong>配套技术文章 · 博客园</strong>
  <div class="footnotes">{link(title, url)}</div>
  <p>{esc(comparison)}</p>
  <p>{esc(credit)}</p>
 </aside>"""
    return f"""<div class="note-intro">
 <div class="note-id"><svg class="ic" aria-hidden="true"><use href="#pen"/></svg>研究判断批注 <span>0{number} / 03</span></div>
 <h2 id="note-title">{n['title'].replace("，", "，<br>")}</h2>
 <p class="note-author">{link(AUTHOR,PROFILE)}</p>
 <p class="note-account">博客园 ClawbarWork <span>·</span> GitHub ykd0926</p>
 <p class="note-credit"><strong>{n['credit']}</strong>{n['role']}</p>
 <div class="note-actions">
  <a class="outlined save-note" href="records/{slug}.md" data-file="{slug}" download="{n['name']}-杨凯迪研究批注.md"><svg class="ic" aria-hidden="true"><use href="#download"/></svg>下载批注</a>
  <button type="button" class="copy-note" data-copy>复制引用</button>
 </div>
 <span class="copy-status" role="status"></span>
 <div class="citation-fallback" hidden><label>本页引用<textarea readonly rows="5"></textarea></label></div>
</div>
<div class="note-body">
 {lead}<div class="prompt"><span>练习者的判断 <b>虚构示例</b></span><blockquote>“{q1}<mark>{q2}</mark>{q3}”</blockquote></div>
 <h3>{n['question']}</h3>
 <p>{n['annotation']}</p>
 <table class="evidence-grid"><caption>{n['caption']}</caption><thead><tr>{titles}</tr></thead><tbody>{cells}</tbody></table>
 <h3>{n['decision']}</h3>
 <p>{n['judgement']}</p>
 <h3>什么证据会让我改判</h3>
 <p>{n['change']}</p>
 <aside><strong>复核范围</strong>{n['limit']}</aside>
 <div class="footnotes">{refs}</div>{companion}
</div>"""


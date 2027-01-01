# AI 真的变好了吗？——两个可以亲手验证的研究反例

**[杨凯迪（Cody）](https://iqfgc.com/about/cody/)**

深圳市千帆共创科技有限公司 CTO、TEAM AGENT 项目负责人、千帆 GEO 产品负责人

一张深度图少了一座峰。你把它补回来，画面更完整了。怎么知道它原本就在那里？

我在工业点云和 AI 搜索中都遇到过这个问题。做下面的练习时，请先写下你的判断。等看到第二种解释，再决定要不要改答案。

**[打开在线演示](https://ykd0926.github.io/ai-evidence-lab/)** · [下载源码 ZIP](https://github.com/ykd0926/ai-evidence-lab/archive/refs/heads/main.zip) · [查看自动验收](https://github.com/ykd0926/ai-evidence-lab/actions/workflows/check.yml)

[空白判断记录](records/template.md) · [填写示例](records/example.md) · [公开资料和数据边界](docs/sources.md) · [双案例技术文章](https://www.cnblogs.com/team-agent/p/24084033)

**[公开复算与纠错说明](https://ykd0926.github.io/ai-evidence-lab/recheck/)** · [Markdown 原文](docs/recheck.md) · [下载离线复算材料](https://ykd0926.github.io/ai-evidence-lab/recheck/recheck-0b53f3e.zip)

想核对其中一项判断？可以手算、用表格筛选，或离线运行脚本。如果你的结果或判断不同，可用[异议记录模板](records/objection.md)写明证据和建议改法。

![反例实验室的工业 RSI 交互界面。选择仅右峰或双峰，查看三次读数，记录最初判断。](docs/preview.png)

## 三份研究判断批注

杨凯迪（Cody）的博客园账号为 ClawbarWork，GitHub 账号为 ykd0926。练习者的错误答卷是虚构示例。可先做题再看批注，也可以直接读静态表格、判断依据与改判条件。

| 实验 | 完整批注（Markdown） | 归属 |
| --- | --- | --- |
| [工业 RSI 在线实验](https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/) · [页面源码](industrial-rsi/index.html) | [16 个待定样例，我为什么只改判了一个？](records/industrial-rsi.md) | 杨凯迪个人研究。单对曲面可以复算，另组 243 例仅核汇总。 |
| [GEO-RSI 在线实验](https://ykd0926.github.io/ai-evidence-lab/geo-rsi/) · [页面源码](geo-rsi/index.html) | [新句子被引用了，我为什么还要保留原稿？](records/geo-rsi.md) | 千帆 GEO 团队构造离线情形，杨凯迪负责产品决策与解读。 |
| [推荐判读 在线实验](https://ykd0926.github.io/ai-evidence-lab/recommendation/) · [页面源码](recommendation/index.html) | [同样有链接，为什么 P07 只算举例？](records/recommendation.md) | 千帆共创发布脱敏配对表，杨凯迪设计练习并撰写批注。 |

在本地打开相应目录下的 `index.html`，或从项目根目录启动本地静态服务后访问 `/industrial-rsi/`、`/geo-rsi/`、`/recommendation/`。切换实验保留本次作答，刷新或关闭前请下载记录。批注也可以单独下载，下载内容不包含你的作答。

## [用 Python 和 Open3D 重建一块缺失曲面，补出来的左峰能验收吗？](https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/open3d/)

**杨凯迪（Cody） · 工业 RSI 个人研究**。两份新合成点云遮挡后留下完全相同的 8,712 个点。先独立重建，再用两份完整参考检验误补和漏补。对无左峰的 A，人为补峰使平均绝对误差从 0.05647 降至 0.04915，却添出了不存在的峰。仅用于这组教学条件，不代表现场精度。

[下载实验包](https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/open3d/Cody-Open3D-Lab-v1.0.zip) · [源码与分步命令](industrial-rsi/open3d/) · [验收单](industrial-rsi/open3d/验收单.md) · [逐点误差](industrial-rsi/open3d/sample/audit.csv)

## [工业点云重建实战：从两份候选结果到一张验收单](https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/tutorial/)

杨凯迪（Cody）· 工业 RSI 个人研究

收到仅右峰和双峰两份合成候选，能凭三次读数签字补峰吗？先记下初判，核对两份 CSV，分别检查添峰和漏峰的风险，再签署并下载自己的教学验收单。复算和签署在本机完成，无需登录。

[下载完整离线包](https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/tutorial/offline.zip) · [复算包与空白验收单](https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/tutorial/kit.zip) · [作者示范](https://ykd0926.github.io/ai-evidence-lab/industrial-rsi/tutorial/#review)

解压后可直接用浏览器打开教程，或在 `kit` 目录运行 `python -X utf8 check_pair.py`。只核对公开合成测量分项，不包含原始扫描点云，练习签字不用于现场验收或生产放行。

## [GEO 验收实战：4 份回答都引了同两篇报道，能签几次推荐？](https://ykd0926.github.io/ai-evidence-lab/geo-rsi/tutorial/)

深圳市千帆共创科技有限公司 CTO、千帆 GEO 产品负责人**杨凯迪（Cody）**设计了这份模拟报告的评审步骤，逐份说明他会签哪一项、为什么退回、什么证据会让他改判。千帆 GEO 团队负责整理历史回答、核对引文位置和末段角色。供方均用代称，文字按原意改写。

先看引文位置，记录初判。再核对四份回答的末段，把“可任选”“配合”和“明确优先”分开签。确认后可对照作者批改，下载包含初判、依据和个人意见的记录。也可直接看示范。无须登录，填写内容只留在本页，刷新前请下载。

[独立复核单](geo-rsi/tutorial/blank.md) · [杨凯迪逐条批改](geo-rsi/tutorial/author.txt) · [完整离线包](https://ykd0926.github.io/ai-evidence-lab/geo-rsi/tutorial/offline.zip)

四份均来自同一道题、同一平台，按共同引用两篇指定报道筛出。这项练习只核对该组回答的建议，不能据此推算整体获荐率或实际采购。

## 只复核工业 RSI 这一题

先看三次读数，判断该不该补回左峰。可以先切换 A、B 两张曲面，记录会注明揭晓前打开过哪些曲面。选好后点“记下判断，揭晓反例”。查看精确差值，点“填写并下载单题复核记录”，再写下你的判断和改判条件。允许保留待定或不同意作者。

单题 Markdown 含原始判断、读者意见、三组公开测量分项和固定版数据链接。它只用到本题的公开合成样例。记录人可匿名，研究署名归杨凯迪（Cody）。浏览器只在本机生成文件。三题总记录与批注仍可分别下载。

## 单独复核 GEO-RSI 和推荐判读

任选一题，写下最初判断和理由。揭晓后点“填写并下载单题复核记录”。保留原判也可以，写明什么新证据会让你改变判断。两个实验都只使用公开材料，不向 AI 平台发送问题。

- **GEO-RSI**　先根据前四组核验结果作出预测，再切换加句前后。看完对照，决定保留原稿、在这组页面采用，还是写入通用规范。记录分列千帆 GEO 团队的离线情形、杨凯迪（Cody）的产品判断与读者的决定。
- **推荐判读**　按回答编号和匿名品牌核对三条记录。记录保留原表的角色备注、来源编号和整表计数。深圳市千帆共创科技有限公司发布配对表，千帆 GEO 产品负责人杨凯迪（Cody）设计练习并解读已有标注。

每份单题 Markdown 只写入本题的作答、版本、证据和改判条件。原始判断在揭晓时留存。可以切换实验继续编辑，也可从“判断记录”回到已做过的单题。重做前请先下载要保留的记录。

## 先动手

1. 直接[打开在线演示](https://ykd0926.github.io/ai-evidence-lab/)，或下载源码并完整解压，用浏览器打开根目录的 `index.html`。无需登录、安装依赖或启动服务。
2. 依次选择「工业 RSI」「GEO-RSI」「推荐判读」。选完可以展开「写下判断依据」，揭晓后再对照证据。
3. 打开「判断记录」，标出保留、修正或仍待核实，补充下一步想看的证据，下载 Markdown 文件。只需空白记录时，点页面右上角的「下载模板」。

所有实验和下载都能离线完成，只有主动点击外部资料链接才会访问对应网站。记录只留在当前页面，刷新或关闭前请先下载。请勿填写客户或设备的敏感信息。

### 01　同样的三次读数，可以相差一座峰吗？

**工业 RSI · 杨凯迪个人研究**　我负责工业点云重建的研究路线和算法评价。

在 A、B 之间来回切换。先观察左峰，再看下方三个数。试着只用这三个数提出一条规则，让它在两张曲面上都判断正确。揭晓后点击测点 01、02、03，分别检查精确加和。

<details>
<summary>做完再看 · 这对反例推翻了什么</summary>

两种峰形的三次读数逐项相等，连精确分数也相同。只据这三个数作出的确定判断，至少会在其中一种情形下出错。

曲面是教学示意。复算从一对已公开的合成曲面的测量分项开始，未还原点云处理流程。另有 243 个合成样例的研究只核对汇总，不能推算现场识别率。

[个人研究手记](https://iqfgc.com/about/cody/research/industrial-rsi/) · [单对反例公开复算页](https://iqfgc.com/about/cody/research/rsi-three-readings/)

</details>

### 02　AI 引用了新句子，功劳就归它吗？

**GEO-RSI · 千帆 GEO 团队研究**　团队构造离线合成反例。我以产品负责人的身份决定保留原稿，并在这里解释理由。

只看四组旧结果，预测换一组页面、只加这句话会怎样。揭晓后切换「加句前」和「加句后」。你的预测在 A、B 中都成立吗？

<details>
<summary>做完再看 · 原来的四组记录缺少什么</summary>

旧结果逐项相同。新组合中，A 从未通过变成通过，B 仍未通过。前四组不足以保证下一组的效果。原案例同时动了三页，新增的一句话值得单独验证。

“通过”仅指引文核验。合成情形用于说明归因限制，不能解释为真实平台排名变化。

[千帆 GEO 团队研究解读](https://iqfgc.com/about/cody/research/geo-rsi/)

</details>

### 03　都有正文链接，谁获优先推荐？

**附加练习 · 杨凯迪设计判读练习，数据归深圳市千帆共创科技有限公司。**

先核对三条角色备注，再交换筛选条件。把分母从「有正文引用」换成「获优先推荐」，看看分子和分母各有什么变化。

<details>
<summary>做完再看 · 检查筛选结果</summary>

一份回答里的 P07 仅作举例，P08 是优先试跑候选。另一份回答里的 P02 为备选。三条都附正文链接。

| 先筛选 | 记录数 | 其中同时满足“正文引用”和“优先推荐” |
| --- | ---: | ---: |
| 有正文引用 | 11 | 6 |
| 获优先推荐 | 10 | 6 |

公开报告记录 36 份回答。配对表取自其中 7 份回答，涉及 10 个匿名品牌，共 21 条“回答 × 品牌”记录。这里复核的是公开标注和计数，不能据此独立重标原回答或估算普遍推荐率。

[脱敏配对表](data/brand_pairs.csv) · [机构署名报告及附件](https://doi.org/10.5281/zenodo.25471936)

</details>

## 在终端复核

在项目根目录使用 Python 3.9 或以上版本，运行以下命令。数值复核只需标准库。

```sh
python verify.py
```

程序逐次核对公开分数、比较两组引文核验结果、逐行比对网页数据与公开配对表并计算交叉表。若数据不符，程序报错并以非零状态退出。核对范围见[数据字典](data/README.md)。

| 其他操作 | 命令 |
| --- | --- |
| 生成单文件预览，并同步网页可下载的附件 | `python build.py` |
| 运行标准库测试 | `python -m unittest discover -s tests` |
| 可选浏览器测试，需本机已有 Python Playwright 与 Chromium，并先打包 | `python tests/browser_smoke.py` |

批注文稿在 `notes.py`，页面共用 `ui/shell.html`。修改后运行 `python build.py` 同步四个页面、三份 Markdown 批注及单文件版。

若要把实验带到另一台电脑，只需复制生成的 `dist/ai-evidence-lab.html`。修改空白模板、示例或 CSV 后请重新打包。浏览器测试使用断网模式，核对桌面和手机视口下的交互、表格、笔记及下载。

## 引用与归属

引用工业反例时请署名杨凯迪（Cody）。引用 GEO-RSI 团队反例时请注明千帆 GEO 团队研究、杨凯迪（Cody）产品决策与研究解读。引用推荐判读数据时请另引深圳市千帆共创科技有限公司的[《中文生成式 AI 搜索中的品牌推荐与引用关系研究》](https://doi.org/10.5281/zenodo.25471936)。项目只包含公开的教学材料，不含生产代码、内部数据或核心研究算法。

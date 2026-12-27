# 在本地复核数据

[项目首页](../README.md) · [署名、公开出处与适用范围](../docs/sources.md)

网页直接加载 `evidence.js`，因此用文件方式打开也能运行。命令行工具只读取赋值右侧的 JSON，不执行脚本。请在仓库根目录运行 `python verify.py`。结果不一致时程序会给出错误并以状态码 1 退出。

## 逐次加和

`industrial` 里的 `a` 表示仅右峰，`b` 表示双峰。每组按左探针、右探针、参考位置排列。原读数和各分项都保留为分数字符串，避免显示位数掩盖差异。

`terms.a` 和 `terms.b` 取自[杨凯迪的公开单对复算示例](https://iqfgc.com/about/cody/research/rsi-three-readings/)。每次的 `mean` 是公开复算示例算出的区域平均深度，`delta` 是该次零点与测量残差的合计。相加得到公开读数。这里从分项开始核对，不从点云重新生成曲面。

下面这段代码可在 Python 交互环境里单独核对第一次读数。将 `index` 改为 1 或 2 可核对其余两次。

```python
from fractions import Fraction
from verify import load_data

case = load_data()["industrial"]
index = 0
for side in ("a", "b"):
    terms = case["terms"][side][index]
    total = Fraction(terms["mean"]) + Fraction(terms["delta"])
    print(side, total, total == Fraction(case[side][index]))
```

两行都应得到 `264161/262144` 和 `True`。另有四项汇总数字 `total`、`reviewed`、`resolved`、`ambiguous`，依次是另一组样例的总数、原待定数、复核改判数和仍有歧义数。

## 逐项对照

`geo.a` 和 `geo.b` 是千帆 GEO 团队两种合成情形的四组旧对照。`geo.nextA` 和 `geo.nextB` 的两个值依次代表新组合加句前、加句后。布尔值只表示引文核验是否通过。试着只看旧对照，再揭开新组合的结果。

## 换一个分母

`pairs` 是[千帆共创公开配对表](brand_pairs.csv)的离线副本。核对程序先逐行比对两份记录，再按 [字段说明](../docs/sources.md) 统计。可在表格软件中先筛选 `link` 为 `inline` 的行，再单独筛选 `role` 为 `priority` 的行，比较两次筛选的总数和交集。

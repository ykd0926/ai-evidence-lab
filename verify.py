"""离线核对公开的合成反例和脱敏配对表。Python 3.9+，仅需标准库。"""

import csv
import json
import sys
from collections import Counter
from fractions import Fraction
from pathlib import Path

DATA = Path(__file__).resolve().parent / "data"
PUBLIC_READINGS = (
    "264161/262144",
    "124297101409/120795955200",
    "57025999293926562769/56998682783907840000",
)
ROLES = {"priority": "优先推荐", "other": "其他候选", "example": "仅作举例"}
LINKS = ("inline", "panel", "unlinked")


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def load_data(folder=DATA):
    # 只将网页数据文件的赋值右侧当作 JSON 读取，不执行 JavaScript。
    text = (folder / "evidence.js").read_text(encoding="utf-8-sig").strip()
    prefix = "window.EVIDENCE = "
    require(text.startswith(prefix) and text.endswith(";"), "数据文件格式不符")
    data = json.loads(text[len(prefix):-1])
    with (folder / "brand_pairs.csv").open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    require(data["pairs"] == rows, "网页数据与公开配对表不一致")
    return data


def check_industrial(case):
    """核对公开单对反例的加和。两个曲面的分项不同，读数可以相同。"""
    values = {}
    for side in ("a", "b"):
        terms = case["terms"][side]
        require(len(terms) == len(case[side]) == 3, "每张曲面应有三次测量")
        values[side] = []
        for n, (parts, reading) in enumerate(zip(terms, case[side]), 1):
            value = Fraction(parts["mean"]) + Fraction(parts["delta"])
            require(value == Fraction(reading), f"曲面 {side.upper()} 第 {n} 读加和不符")
            values[side].append(value)

    require(values["a"] == values["b"], "两张曲面的读数不同")
    require(values["a"] == list(map(Fraction, PUBLIC_READINGS)), "与公开精确值不符")
    require(case["terms"]["a"] != case["terms"]["b"], "两组独立分项不能完全相同")
    # 另一组研究只公开了汇总结果，这里只能做数量核对。
    totals = (case["total"], case["reviewed"], case["resolved"], case["ambiguous"])
    require(all(type(x) is int for x in totals) and totals == (243, 16, 1, 15),
            "另一组合成研究与公开汇总不符")
    total, reviewed, resolved, ambiguous = totals
    require(reviewed - resolved == ambiguous, "待定和改判数量不符")
    return values["a"], total - ambiguous


def check_geo(case):
    """四次旧对照相同，换组合后两种情形的加句结果不同。"""
    for key, size in (("a", 4), ("b", 4), ("nextA", 2), ("nextB", 2)):
        run = case[key]
        require(isinstance(run, list) and len(run) == size and all(type(x) is bool for x in run),
                f"{key} 应包含 {size} 个布尔值")
    require(case["a"] == case["b"] == [False, True, True, False], "旧对照不符")
    require(case["nextA"] == [False, True] and case["nextB"] == [False, False],
            "新组合的加句前后结果不符")


def check_pairs(rows):
    """计数单位为回答与品牌的组合，即使同一行有两条来源也只计一次。"""
    keys = {(row["answer"], row["brand"]) for row in rows}
    require(len(rows) == len(keys) == 21, "应有 21 个不重复的回答与品牌组合")
    answers = {a for a, _ in keys}
    brands = {b for _, b in keys}
    require(len(answers) == 7 and len(brands) == 10, "回答数或匿名品牌数不符")
    counts = Counter((r["role"], r["link"]) for r in rows)
    matrix = [[counts[role, link] for link in LINKS] for role in ROLES]
    require(matrix == [[6, 2, 2], [4, 0, 6], [1, 0, 0]], "交叉表与公开结果不符")
    sample = {r["brand"]: (r["role"], r["link"]) for r in rows if r["answer"] == "2-D-U1"}
    require(sample["P07"] == ("example", "inline") and sample["P08"] == ("priority", "inline"),
            "同答中的举例与优先推荐记录不符")
    require(any(r["answer"] == "1-D-U3" and r["brand"] == "P02"
                and r["role"] == "other" and r["link"] == "inline" for r in rows),
            "第三条练习的备选记录不符")
    return matrix


def verify(folder=DATA):
    data = load_data(folder)
    readings, unique = check_industrial(data["industrial"])
    g = data["geo"]
    check_geo(g)
    matrix = check_pairs(data["pairs"])
    lines = ["01  工业 RSI · 个人研究 / 合成反例"]
    for i, value in enumerate(readings, 1):
        lines.append(f"    第 {i} 读  A = B = {value}（约 {float(value):.6f}）")
    lines.extend([
        "    仅右峰和双峰三读相同，仅凭这些读数无法判定左峰是否存在。",
        f"    另一组 243 例仅核汇总，16 例待定中改判 1 例，最终 {unique} 例唯一、15 例仍有歧义。",
        "",
        "02  GEO-RSI · 千帆 GEO 团队 / 离线合成反例",
    ])
    for side in ("A", "B"):
        old = " ".join("通过" if v else "未过" for v in g[side.lower()])
        new = " -> ".join("通过" if v else "未过" for v in g["next" + side])
        lines.append(f"    {side}  {old}    新组合加句前后  {new}")
    lines.extend([
        "    同样的四次旧对照，无法保证这句话在新组合中也会奏效。",
        "",
        "03  推荐判读 · 千帆共创公开配对表 / 7 份回答、10 个匿名品牌、21 条记录",
        "    品牌角色  正文引用  仅来源面板  无对应链接",
    ])
    for label, (inline, panel, unlinked) in zip(ROLES.values(), matrix):
        lines.append(f"    {label}  {inline:>5}      {panel:>5}       {unlinked:>5}")
    lines.extend([
        f"    正文引用中优先推荐 {matrix[0][0]}/{sum(row[0] for row in matrix)}，"
        f"优先推荐中有正文引用 {matrix[0][0]}/{sum(matrix[0])}。",
        "    同一回答 2-D-U1 中，P07 仅作举例，P08 获优先推荐，两者都有正文链接。",
        "",
        "核对通过。仅复核公开材料，不涉及现场设备验证、模型调用或排名预测。",
    ])
    return "\n".join(lines)


def main():
    try:
        print(verify())
    except (OSError, csv.Error, ValueError, TypeError, KeyError, ZeroDivisionError) as exc:
        print(f"核对未通过：{exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

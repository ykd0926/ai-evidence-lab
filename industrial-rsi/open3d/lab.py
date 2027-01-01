"""用 Python 和 Open3D 重建缺失曲面。杨凯迪（Cody）· 工业 RSI 个人研究教学例。
仅含全新合成数据和公开几何操作。坐标为教学单位，不代表实物尺寸。
"""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import sys

os.environ.setdefault("OMP_NUM_THREADS", "1")
import numpy as np
import open3d as o3d

ROOT = Path(__file__).resolve().parent
DATA, OUT = ROOT / "data", ROOT / "out"
VERSION = "cody-surface-1.0"
AUTHOR = "杨凯迪（Cody）"
# 使用整数网格确定遮挡、判读区域和行序，避开浮点数边界比较。
I, J = (a.ravel() for a in np.meshgrid(np.arange(-60, 61), np.arange(-40, 41)))
MASK = (abs(I + 22) <= 16) & (abs(J) <= 16)
XY = np.column_stack((I, J)).astype(float) / 40
R2 = ((I + 22)**2 + J**2)[MASK]
CORE, RING = R2 <= 16, (R2 >= 144) & (R2 <= 225)
THRESHOLD = 0.20
CASES = ("A", "B")


def check(ok, why):
    if not ok:
        raise ValueError(why)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def dump(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, allow_nan=False,
                               separators=(",", ":")) + "\n", encoding="utf-8")


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write_ply(path, xyz):
    """每份材料只含 x、y、z，法向量和其他特征不能从完整表面带入。"""
    with path.open("w", encoding="ascii", newline="\n") as f:
        f.write("ply\nformat ascii 1.0\nelement vertex %d\n" % len(xyz))
        f.write("property double x\nproperty double y\nproperty double z\nend_header\n")
        np.savetxt(f, xyz, fmt="%.9f")


def read_xyz(path, grid):
    pcd = o3d.io.read_point_cloud(str(path))
    xyz = np.asarray(pcd.points).copy()
    check(xyz.shape == (len(grid), 3) and np.isfinite(xyz).all(), f"{path.name} 点数或数值异常")
    check(np.array_equal(xyz[:, :2], grid), f"{path.name} 坐标或行序变化")
    check(not pcd.has_normals() and not pcd.has_colors(), "输入仅允许 XYZ")
    return xyz


def generate():
    """仅按需重建练习输入，实验默认读取随包提供的 PLY。"""
    DATA.mkdir(exist_ok=True)
    right = 0.76 * np.maximum(1 - ((I - 22)**2 + J**2) / 25**2, 0)**3
    left = 0.48 * np.maximum(1 - ((I + 22)**2 + J**2) / 14**2, 0)**3
    for name, z in zip(CASES, (right, right + left)):
        write_ply(DATA / (name + ".ply"), np.column_stack((XY, z)))
    print("已生成两份合成参考曲面，每份", len(I), "点。")


def source(name):
    return read_xyz(DATA / (name + ".ply"), XY)


def mask():
    """分别删掉相同区域，验证剩余所有坐标逐项相等。"""
    OUT.mkdir(exist_ok=True)
    a, b = [source(name) for name in CASES]
    check(not np.array_equal(a[MASK], b[MASK]), "两份参考在遮挡区内应有差异")
    check(np.array_equal(a[~MASK], b[~MASK]), "可见输入不同，停止重建")
    write_ply(OUT / "visible.ply", a[~MASK])
    dump(OUT / "mask.json", dict(version=VERSION, n=len(a), removed=int(MASK.sum()),
         kept=int((~MASK).sum()), same=True, visible=digest(OUT / "visible.ply"),
         refs={name: digest(DATA / (name + ".ply")) for name in CASES}))
    print(f"遮挡通过 · 每份 {len(a)} 点，移除 {MASK.sum()} 点，剩余 {(~MASK).sum()} 点完全相同。")


def read_visible():
    evidence = load(OUT / "mask.json")
    check(evidence["version"] == VERSION and evidence["visible"] == digest(OUT / "visible.ply"),
          "遮挡结果版本或文件改变，请重新执行 mask")
    return read_xyz(OUT / "visible.ply", XY[~MASK])


def reconstruct():
    """只读共同输入和遮挡凭据。原始参考曲面无需在场。"""
    xyz = read_visible()
    cloud = o3d.geometry.PointCloud(o3d.utility.Vector3dVector(xyz))
    cloud.estimate_normals(o3d.geometry.KDTreeSearchParamKNN(knn=24))
    cloud.orient_normals_to_align_with_direction(np.array([0., 0., 1.]))
    mesh, _ = o3d.geometry.TriangleMesh.create_from_point_cloud_poisson(
        cloud, depth=7, scale=1.1, linear_fit=False, n_threads=1)
    check(len(mesh.triangles) > 0, "未能生成网格")
    # 裁掉外边缘延伸部分，不裁掉待验区域。网格落盘后再进入对照阶段。
    mesh = mesh.crop(o3d.geometry.AxisAlignedBoundingBox([-1.5, -1, -2], [1.5, 1, 2]))
    path = OUT / "surface.ply"
    check(o3d.io.write_triangle_mesh(str(path), mesh, write_vertex_normals=False,
                                    write_vertex_colors=False), "网格写入失败")
    stamp = dict(version=VERSION, visible=digest(OUT / "visible.ply"),
                 mesh=digest(path), vertices=len(mesh.vertices), faces=len(mesh.triangles),
                 open3d=o3d.__version__, numpy=np.__version__, python=sys.version.split()[0])
    dump(OUT / "mesh.json", stamp)
    print(f'网格已保存 · {stamp["vertices"]} 顶点，{stamp["faces"]} 三角形。')


def heights():
    """对保存的网格从上往下发射平行射线，未命中保留为 NaN。"""
    path = OUT / "surface.ply"
    stamp = load(OUT / "mesh.json")
    check(stamp["version"] == VERSION and stamp["visible"] == digest(OUT / "visible.ply")
          and stamp["mesh"] == digest(path), "并非本次遮挡对应的网格，须重新重建")
    mesh = o3d.io.read_triangle_mesh(str(path))
    scene = o3d.t.geometry.RaycastingScene(nthreads=1)
    scene.add_triangles(o3d.t.geometry.TriangleMesh.from_legacy(mesh))
    rays = np.zeros((len(I), 6), dtype=np.float32)
    rays[:, :2], rays[:, 2], rays[:, 5] = XY, 3., -1.
    distance = scene.cast_rays(o3d.core.Tensor(rays), nthreads=1)["t_hit"].numpy()
    z = 3. - distance.astype(float)
    z[~np.isfinite(z)] = np.nan
    return np.round(z, 9), stamp


def pos_peak(z):
    """先约定左侧高差检验。缺证时不把未知算成零。"""
    if not np.isfinite(z).all():
        return None
    return float(z[CORE].mean() - z[RING].mean())


def mark(z, ref):
    score, truth = pos_peak(z), pos_peak(ref)
    hits = np.isfinite(z)
    diff = np.abs(z[hits] - ref[hits])
    verdict = "待核"
    if score is not None and truth is not None:
        verdict = ("有峰相符" if truth >= THRESHOLD else "添峰") if score >= THRESHOLD else (
                   "漏峰" if truth >= THRESHOLD else "无峰相符")
    return dict(hits=int(hits.sum()), total=len(z), score=score, truth=truth, verdict=verdict,
                mae=float(diff.mean()) if len(diff) else None,
                max_abs=float(diff.max()) if len(diff) else None)


def scalar(v):
    return float(v) if np.isfinite(v) else None


def audit():
    visible = read_visible()
    z, stamp = heights()
    pred = z[MASK]
    # 故意构造的对照假设，只在缺口内抬高一小块。它既非算法输出，也非补测。
    alternative = np.round(pred + .42 * np.maximum(1 - R2 / 12**2, 0)**3, 9)
    hypotheses = (pred, alternative)
    mask_info = load(OUT / "mask.json")
    refs = {}
    for name in CASES:
        check(digest(DATA / (name + ".ply")) == mask_info["refs"][name],
              "参考文件发生变化，请重做遮挡与重建")
        xyz = source(name)
        check(np.array_equal(xyz[~MASK], visible), "参考与可见输入不一致")
        refs[name] = xyz[MASK, 2]
    rows = []
    for label, h in zip(("Open3D", "假设补峰"), hypotheses):
        for name, ref in refs.items():
            result = mark(h, ref)
            rows.append(dict(candidate=label, ref=name, **result))
            print(label, name, json.dumps(result, ensure_ascii=False))
    with (OUT / "audit.csv").open("w", encoding="utf-8-sig", newline="") as f:
        tab = csv.writer(f)
        tab.writerow(["x","y","参考A","参考B","网格高度","假设补峰高度","网格减A","网格减B",
                      "假设减A","假设减B","取样范围"])
        for k,(x,y) in enumerate(XY[MASK]):
            a,b = refs["A"][k],refs["B"][k]
            p,q = pred[k],alternative[k]
            tab.writerow([x,y,a,b,*map(scalar,[p,q,p-a,p-b,q-a,q-b]),
                          "中心" if CORE[k] else "外环" if RING[k] else "其余"])
    run = dict(**stamp, author=AUTHOR, full=len(I), removed=len(pred),
               threshold=THRESHOLD, refs=mask_info["refs"], rows=rows,
               surface=[scalar(x) for x in z], proposed=[scalar(x) for x in alternative])
    dump(OUT / "run.json", run)
    print("结果已写入 out/run.json、out/audit.csv。可把 run.json 导入本地页面。")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ops = dict(generate=generate, mask=mask, reconstruct=reconstruct, audit=audit)
    ap.add_argument("step", nargs="?", default="all", choices=["all", *ops])
    step = ap.parse_args().step
    # 旧报告不能充当新一轮的成功回执。归档保留，不覆盖现有报告。
    from datetime import datetime
    archive = OUT / "history" / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    files = ["run.json", "audit.csv"]
    if step != "audit":
        files += ["mesh.json", "surface.ply"]
    if step in ("generate", "all", "mask"):
        files += ["mask.json", "visible.ply"]
    for name in files:
        if (OUT / name).is_file():
            archive.mkdir(parents=True, exist_ok=True)
            (OUT / name).rename(archive / name)
    if step == "all":
        mask()
        reconstruct()
        audit()
    else:
        ops[step]()


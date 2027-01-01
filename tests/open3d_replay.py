"""Run the public Open3D lesson, isolating the two references from reconstruction."""
from pathlib import Path
import csv
import hashlib
import json
import math
import subprocess
import sys
import tempfile
import zipfile

REPO = Path(__file__).resolve().parents[1]
SOURCE = REPO / "industrial-rsi/open3d"
BUNDLE = REPO / "dist/industrial-rsi/open3d/Cody-Open3D-Lab-v1.0.zip"
VERDICTS = ["无峰相符", "漏峰", "添峰", "有峰相符"]


def read(path):
    return json.loads(path.read_text("utf-8"))


def run(folder, step):
    subprocess.run([sys.executable, "-X", "utf8", "lab.py", step], cwd=folder, check=True)


def check(folder):
    data = read(folder / "run.json")
    assert data["author"] == "杨凯迪（Cody）"
    assert data["full"] == 9801 and data["removed"] == 1089
    assert data["threshold"] == 0.20
    assert hashlib.sha256((folder / "surface.ply").read_bytes()).hexdigest() == data["mesh"]
    assert hashlib.sha256((folder / "visible.ply").read_bytes()).hexdigest() == data["visible"]
    with (folder / "audit.csv").open(encoding="utf-8-sig", newline="") as f:
        points = list(csv.reader(f))[1:]
    assert len(points) == len({(p[0], p[1]) for p in points}) == 1089
    core, ring = [], []
    for p in points:
        i, j = round(float(p[0]) * 40) + 22, round(float(p[1]) * 40)
        assert abs(i) <= 16 and abs(j) <= 16
        r2 = i * i + j * j
        if r2 <= 16:
            core.append(p)
        if 144 <= r2 <= 225:
            ring.append(p)
    assert (len(core), len(ring)) == (49, 272)

    def height(col):
        return sum(float(p[col]) for p in core) / 49 - sum(float(p[col]) for p in ring) / 272

    assert len(data["rows"]) == 4
    for n, row in enumerate(data["rows"]):
        pred, ref = 4 + n // 2, 2 + n % 2
        err = [abs(float(p[pred]) - float(p[ref])) for p in points]
        assert row["hits"] == row["total"] == len(points)
        assert math.isclose(row["mae"], sum(err) / len(points), abs_tol=1e-8)
        assert math.isclose(row["max_abs"], max(err), abs_tol=1e-8)
        assert math.isclose(row["score"], height(pred), abs_tol=1e-8)
        assert math.isclose(row["truth"], height(ref), abs_tol=1e-8)
        assert (height(pred) >= 0.2) == (n >= 2)
        assert (height(ref) >= 0.2) == (n % 2 == 1)
        assert row["verdict"] == VERDICTS[n]
    a, _, c, _ = data["rows"]
    assert c["mae"] < a["mae"] and c["max_abs"] > a["max_abs"]
    print("Verified 1,089 positions and four outcomes:", VERDICTS)


if __name__ == "__main__":
    subprocess.run([sys.executable, str(SOURCE / "build_page.py")], check=True)
    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp) / "exercise"
        with zipfile.ZipFile(BUNDLE) as z:
            assert z.testzip() is None
            z.extractall(folder)
        check(folder / "sample")
        run(folder, "mask")
        mask = read(folder / "out/mask.json")
        assert mask["same"] and mask["kept"] == 8712
        withheld = Path(tmp) / "withheld"
        (folder / "data").rename(withheld)
        run(folder, "reconstruct")
        assert (folder / "out/surface.ply").is_file()
        assert not (folder / "out/run.json").exists()
        withheld.rename(folder / "data")
        run(folder, "audit")
        check(folder / "out")

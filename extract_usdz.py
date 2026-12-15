"""Extract RoomPlan USDZ scan geometry into an aligned room-scan.json."""

from __future__ import annotations

import json
import re
import zipfile
from pathlib import Path

USDZ_PATH = Path("/home/freeze/Downloads/Project-2612141436.usdz")
OUT_PATH = Path(__file__).resolve().parent / "room-scan.json"


def parse_matrix4d(text: str) -> list[tuple[float, float, float, float]] | None:
    m = re.search(r"matrix4d xformOp:transform = \((.*?)\)\n", text, re.S)
    if not m:
        return None
    rows = [
        tuple(map(float, r.split(",")))
        for r in re.findall(r"\(([^)]+)\)", m.group(1))
    ]
    return rows if len(rows) == 4 else None


def mul_row_matrix(
    p: tuple[float, float, float], m: list[tuple[float, float, float, float]]
) -> tuple[float, float, float]:
    x, y, z = p
    return (
        x * m[0][0] + y * m[1][0] + z * m[2][0] + m[3][0],
        x * m[0][1] + y * m[1][1] + z * m[2][1] + m[3][1],
        x * m[0][2] + y * m[1][2] + z * m[2][2] + m[3][2],
    )


def world_to_room(
    p: tuple[float, float, float],
    broom: list[tuple[float, float, float, float]],
) -> tuple[float, float, float]:
    tx, ty, tz = broom[3][0], broom[3][1], broom[3][2]
    dx, dy, dz = p[0] - tx, p[1] - ty, p[2] - tz
    # Multiply by R^T since USD uses row vectors: p_world = p_room * R + t.
    return (
        dx * broom[0][0] + dy * broom[0][1] + dz * broom[0][2],
        dx * broom[1][0] + dy * broom[1][1] + dz * broom[1][2],
        dx * broom[2][0] + dy * broom[2][1] + dz * broom[2][2],
    )


def parse_mesh(txt: str) -> tuple[list[tuple[float, float, float]], list[int]]:
    pts_m = re.search(r"point3f\[\] points = \[(.*?)\]", txt, re.S)
    fvc_m = re.search(r"int\[\] faceVertexCounts = \[(.*?)\]", txt, re.S)
    fvi_m = re.search(r"int\[\] faceVertexIndices = \[(.*?)\]", txt, re.S)
    if not (pts_m and fvc_m and fvi_m):
        raise ValueError("Missing mesh point or face arrays")

    pts = [
        tuple(map(float, p.split(",")))
        for p in re.findall(r"\(([^)]+)\)", pts_m.group(1))
    ]
    local_xf = parse_matrix4d(txt)
    if local_xf:
        pts = [mul_row_matrix(p, local_xf) for p in pts]

    counts = [int(x) for x in re.findall(r"-?\d+", fvc_m.group(1))]
    raw_idx = [int(x) for x in re.findall(r"-?\d+", fvi_m.group(1))]

    triangles: list[int] = []
    cursor = 0
    for cnt in counts:
        poly = raw_idx[cursor : cursor + cnt]
        cursor += cnt
        if cnt < 3:
            continue
        for k in range(1, cnt - 1):
            triangles.extend((poly[0], poly[k], poly[k + 1]))

    return pts, triangles


def main() -> None:
    with zipfile.ZipFile(USDZ_PATH) as z:
        root_usda = z.read("Project-2612141436.usda").decode("utf-8")
        bed_m = re.search(r'def Xform "bedroom0".*?\n\s*\}', root_usda, re.S)
        if not bed_m:
            raise RuntimeError("bedroom0 transform not found")
        broom = parse_matrix4d(bed_m.group(0))
        if not broom:
            raise RuntimeError("bedroom0 matrix4d not found")

        raw_meshes: dict[str, tuple[list[tuple[float, float, float]], list[int]]] = {}
        for name in sorted(z.namelist()):
            if not name.startswith("assets/Mesh/") or not name.endswith(".usda"):
                continue
            short = name.split("/")[-1].replace(".usda", "")
            pts, tris = parse_mesh(z.read(name).decode("utf-8"))
            room_pts = [world_to_room(p, broom) for p in pts]
            raw_meshes[short] = (room_pts, tris)

    floor_pts = raw_meshes["Floor0"][0]
    floor_top_y = max(p[1] for p in floor_pts)

    meshes_out: dict[str, dict] = {}
    all_x: list[float] = []
    all_y: list[float] = []
    all_z: list[float] = []

    for name, (pts, tris) in raw_meshes.items():
        shifted = [
            [round(p[0], 4), round(p[1] - floor_top_y, 4), round(p[2], 4)]
            for p in pts
        ]
        xs = [p[0] for p in shifted]
        ys = [p[1] for p in shifted]
        zs = [p[2] for p in shifted]
        if name.startswith("Wall") or name == "Floor0":
            all_x.extend(xs)
            all_y.extend(ys)
            all_z.extend(zs)
        meshes_out[name] = {
            "vertices": shifted,
            "indices": tris,
            "min": [min(xs), min(ys), min(zs)],
            "max": [max(xs), max(ys), max(zs)],
        }

    wall_heights = [
        meshes_out[k]["max"][1]
        for k in meshes_out
        if k.startswith("Wall")
    ]
    ceiling_height = round(max(wall_heights), 3)

    payload = {
        "meta": {
            "source": USDZ_PATH.name,
            "ceilingHeight": ceiling_height,
            "bounds": {
                "min": [min(all_x), 0.0, min(all_z)],
                "max": [max(all_x), ceiling_height, max(all_z)],
            },
            "mainBounds": {
                "minX": -1.72,
                "maxX": 1.69,
                "minZ": -1.39,
                "maxZ": 1.87,
            },
        },
        "meshes": meshes_out,
    }

    OUT_PATH.write_text(json.dumps(payload), encoding="utf-8")
    print(f"Wrote {OUT_PATH} ({OUT_PATH.stat().st_size} bytes, {len(meshes_out)} meshes)")
    for name, m in meshes_out.items():
        print(f"  {name:10s} min={m['min']} max={m['max']} tris={len(m['indices'])//3}")


if __name__ == "__main__":
    main()

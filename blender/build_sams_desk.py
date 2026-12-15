#!/usr/bin/env python3
"""
Procedural 1:1 Blender generator for Sam's PC Desk Setup.
Matches photos /home/freeze/Downloads/20261214_173537.jpg, 173539.jpg, 173541.jpg.

Blender coordinate convention (exported with export_yup=True -> Three.js X, Z, -Y):
  X in [-0.685, +0.685]  (W = 1.37 m; -X = F1 cars/side monitor, +X = White NZXT PC)
  Y in [-0.345, +0.345]  (D = 0.69 m; -Y = front facing chair, +Y = back against wall)
  Z in [ 0.000,  1.32 ]  (H = 0.77 m desktop height)
"""

import math
import os
import sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Matrix, Euler

REPO_DIR = "/home/freeze/sams-room-studio"
BLEND_OUT = os.path.join(REPO_DIR, "blender", "sams-desk.blend")
GLB_OUT = os.path.join(REPO_DIR, "models", "sams-desk.glb")
PREVIEW_OUT = (
    "/home/freeze/.gemini/antigravity-cli/brain/"
    "5710d3f0-72ab-4cea-ba20-64b1f67f38c2/scratch/desk-preview.png"
)

os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
os.makedirs(os.path.dirname(GLB_OUT), exist_ok=True)
os.makedirs(os.path.dirname(PREVIEW_OUT), exist_ok=True)


# ---------------------------------------------------------------------------
# Procedural RGBA numpy image synthesis (zero external pip dependencies)
# ---------------------------------------------------------------------------

FONT_5X7 = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01110"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10001", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10001", "10101", "11011", "10001"],
    "X": ["10001", "01010", "00100", "00100", "00100", "01010", "10001"],
    "Y": ["10001", "01010", "00100", "00100", "00100", "00100", "00100"],
    " ": ["00000"] * 7,
    "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
}


def draw_text(buf, x0, y0, text, color, scale=2):
    """Draw bitmap text onto numpy RGBA buffer (y=0 bottom in Blender images)."""
    h, w, _ = buf.shape
    cx = x0
    for ch in text.upper():
        glyph = FONT_5X7.get(ch, FONT_5X7[" "])
        for row_idx, row in enumerate(glyph):
            py_top = y0 - row_idx * scale
            for col_idx, bit in enumerate(row):
                if bit != "1":
                    continue
                px = cx + col_idx * scale
                for dy in range(scale):
                    for dx in range(scale):
                        yy, xx = py_top - dy, px + dx
                        if 0 <= yy < h and 0 <= xx < w:
                            buf[yy, xx] = color
        cx += 6 * scale


def fill_rect(buf, x0, y0, x1, y1, color):
    h, w, _ = buf.shape
    xa, xb = max(0, int(min(x0, x1))), min(w, int(max(x0, x1)))
    ya, yb = max(0, int(min(y0, y1))), min(h, int(max(y0, y1)))
    if xa < xb and ya < yb:
        buf[ya:yb, xa:xb] = color


def draw_disc(buf, cx, cy, r, color, feather=1.2):
    h, w, _ = buf.shape
    yy, xx = np.ogrid[:h, :w]
    dist = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    mask = np.clip((r - dist) / feather + 0.5, 0.0, 1.0)
    if mask.any():
        col = np.array(color, dtype=np.float32)
        src_a = mask * col[3]
        inv_a = 1.0 - src_a
        for c in range(3):
            buf[:, :, c] = buf[:, :, c] * inv_a + col[c] * src_a
        buf[:, :, 3] = np.clip(buf[:, :, 3] + src_a * (1.0 - buf[:, :, 3]), 0.0, 1.0)


def draw_ellipse(buf, cx, cy, rx, ry, color, feather=1.2):
    h, w, _ = buf.shape
    yy, xx = np.ogrid[:h, :w]
    dist = np.sqrt(((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2)
    mask = np.clip((1.0 - dist) * min(rx, ry) / feather + 0.5, 0.0, 1.0)
    col = np.array(color, dtype=np.float32)
    src_a = mask * col[3]
    inv_a = 1.0 - src_a
    for c in range(3):
        buf[:, :, c] = buf[:, :, c] * inv_a + col[c] * src_a
    buf[:, :, 3] = np.clip(buf[:, :, 3] + src_a * (1.0 - buf[:, :, 3]), 0.0, 1.0)


def draw_triangle(buf, p0, p1, p2, color):
    h, w, _ = buf.shape
    xs = [p0[0], p1[0], p2[0]]
    ys = [p0[1], p1[1], p2[1]]
    xa, xb = max(0, int(min(xs)) - 1), min(w, int(max(xs)) + 2)
    ya, yb = max(0, int(min(ys)) - 1), min(h, int(max(ys)) + 2)
    if xa >= xb or ya >= yb:
        return
    yy, xx = np.mgrid[ya:yb, xa:xb]

    def edge(a, b):
        return (xx - a[0]) * (b[1] - a[1]) - (yy - a[1]) * (b[0] - a[0])

    e0, e1, e2 = edge(p0, p1), edge(p1, p2), edge(p2, p0)
    inside = ((e0 >= 0) & (e1 >= 0) & (e2 >= 0)) | ((e0 <= 0) & (e1 <= 0) & (e2 <= 0))
    col = np.array(color, dtype=np.float32)
    region = buf[ya:yb, xa:xb]
    for c in range(3):
        region[:, :, c] = np.where(inside, col[c], region[:, :, c])
    region[:, :, 3] = np.where(inside, col[3], region[:, :, 3])


def make_image(name, width, height, buf_float32):
    img = bpy.data.images.new(name=name, width=width, height=height, alpha=True)
    img.pixels.foreach_set(buf_float32.ravel())
    img.pack()
    return img


def build_textures():
    rng = np.random.default_rng(42)

    # 1. Dark Espresso Wood Texture (512x512)
    w, h = 512, 512
    yy, xx = np.mgrid[:h, :w]
    grain = (
        0.5 * np.sin(yy * 0.28 + 3.2 * np.sin(xx * 0.015))
        + 0.3 * np.sin(yy * 0.72 + rng.normal(0, 0.15, (h, w)))
        + 0.2 * np.cos(yy * 0.09 + xx * 0.008)
    )
    plank_seam = np.where((yy % 128) < 2, -0.18, 0.0)
    wood = np.zeros((h, w, 4), dtype=np.float32)
    tone = np.clip(0.5 + 0.22 * grain + plank_seam, 0.0, 1.0)
    wood[:, :, 0] = 0.055 + 0.075 * tone
    wood[:, :, 1] = 0.038 + 0.055 * tone
    wood[:, :, 2] = 0.028 + 0.042 * tone
    wood[:, :, 3] = 1.0
    img_wood = make_image("DeskWoodTex", w, h, wood)

    # 2. Main Monitor Bright Outlook/Browser UI (512x288)
    mw, mh = 512, 288
    scr1 = np.zeros((mh, mw, 4), dtype=np.float32)
    fill_rect(scr1, 0, 0, mw, mh, [0.78, 0.87, 0.97, 1.0])
    fill_rect(scr1, 0, mh - 28, mw, mh, [0.22, 0.45, 0.78, 1.0])  # top bar
    fill_rect(scr1, 0, 0, 96, mh - 28, [0.14, 0.22, 0.36, 1.0])  # left nav
    fill_rect(scr1, 104, 14, mw - 12, mh - 36, [0.93, 0.96, 0.99, 1.0])  # content pane
    for row in range(8):
        ry = mh - 62 - row * 24
        col = [0.85, 0.90, 0.97, 1.0] if row % 2 == 0 else [0.97, 0.98, 1.0, 1.0]
        fill_rect(scr1, 114, ry, mw - 22, ry + 18, col)
        fill_rect(scr1, 122, ry + 5, 196, ry + 13, [0.35, 0.55, 0.85, 1.0])
        fill_rect(scr1, 212, ry + 6, 440, ry + 12, [0.65, 0.72, 0.82, 1.0])
    # Top taskbar strip at bottom
    fill_rect(scr1, 0, 0, mw, 12, [0.10, 0.14, 0.22, 1.0])
    img_screen_main = make_image("ScreenMainTex", mw, mh, scr1)

    # 3. Left Monitor Dark Steam / Discord Library UI (512x288)
    scr2 = np.zeros((mh, mw, 4), dtype=np.float32)
    fill_rect(scr2, 0, 0, mw, mh, [0.08, 0.12, 0.20, 1.0])
    fill_rect(scr2, 12, 14, 134, mh - 18, [0.12, 0.18, 0.29, 1.0])  # sidebar
    fill_rect(scr2, 146, mh - 96, mw - 14, mh - 18, [0.17, 0.27, 0.42, 1.0])  # banner
    for r in range(6):
        ry = mh - 42 - r * 28
        fill_rect(scr2, 22, ry, 124, ry + 16, [0.22, 0.34, 0.52, 1.0])
    for col_i, x0 in enumerate([146, 266, 386]):
        c_accent = [0.24, 0.48, 0.78, 1.0] if col_i != 1 else [0.18, 0.62, 0.76, 1.0]
        fill_rect(scr2, x0, 20, x0 + 108, mh - 110, c_accent)
        fill_rect(scr2, x0 + 8, 30, x0 + 100, 62, [0.10, 0.15, 0.24, 1.0])
    img_screen_side = make_image("ScreenSideTex", mw, mh, scr2)

    # 4. Gigabyte AERO GeForce RTX Badge (256x64)
    gw, gh = 256, 64
    gpu = np.zeros((gh, gw, 4), dtype=np.float32)
    fill_rect(gpu, 0, 0, gw, gh, [0.92, 0.94, 0.97, 1.0])
    fill_rect(gpu, 4, 4, gw - 4, gh - 4, [0.86, 0.89, 0.94, 1.0])
    fill_rect(gpu, 12, 10, gw - 12, 22, [0.20, 0.52, 0.96, 1.0])
    draw_text(gpu, 16, 50, "GEFORCE RTX", [0.12, 0.16, 0.24, 1.0], scale=2)
    draw_text(gpu, 186, 50, "AERO", [0.18, 0.42, 0.82, 1.0], scale=2)
    img_gpu = make_image("GpuBadgeTex", gw, gh, gpu)

    # 5. Tempered Glass Vinyl Stickers (512x512 RGBA transparent)
    # Photo UV mapping: +U -> toward -Y (front), +V -> toward +Z (up)
    sw, sh = 512, 512
    st = np.zeros((sh, sw, 4), dtype=np.float32)

    # (a) Bottom-front: Hollow Knight Vessel Head sticker (right above PSU shroud line)
    hx, hy = 405, 132
    draw_ellipse(st, hx, hy, 36, 40, [0.96, 0.97, 0.99, 0.98])
    draw_triangle(st, (hx - 24, hy + 20), (hx - 36, hy + 68), (hx - 8, hy + 34), [0.96, 0.97, 0.99, 0.98])
    draw_triangle(st, (hx + 24, hy + 20), (hx + 36, hy + 68), (hx + 8, hy + 34), [0.96, 0.97, 0.99, 0.98])
    draw_ellipse(st, hx, hy, 28, 32, [0.92, 0.94, 0.97, 0.98])
    draw_ellipse(st, hx - 11, hy - 3, 6, 9, [0.06, 0.07, 0.10, 1.0])
    draw_ellipse(st, hx + 11, hy - 3, 6, 9, [0.06, 0.07, 0.10, 1.0])

    # (b) Mid-front: Cute Standing Tabby Cat sticker (u~0.76, v~0.48)
    cx, cy = 388, 244
    draw_ellipse(st, cx, cy, 32, 38, [0.96, 0.96, 0.96, 0.95])  # white sticker rim
    draw_ellipse(st, cx, cy - 8, 22, 24, [0.76, 0.56, 0.38, 1.0])
    draw_disc(st, cx, cy + 20, 18, [0.82, 0.62, 0.44, 1.0])
    draw_triangle(st, (cx - 15, cy + 28), (cx - 18, cy + 44), (cx - 4, cy + 32), [0.82, 0.62, 0.44, 1.0])
    draw_triangle(st, (cx + 15, cy + 28), (cx + 18, cy + 44), (cx + 4, cy + 32), [0.82, 0.62, 0.44, 1.0])
    draw_disc(st, cx - 6, cy + 22, 2.5, [0.08, 0.08, 0.10, 1.0])
    draw_disc(st, cx + 6, cy + 22, 2.5, [0.08, 0.08, 0.10, 1.0])

    # (c) Upper-front-center: Pastel Cat on Black Laptop sticker (u~0.74, v~0.68)
    lx, ly = 374, 344
    draw_ellipse(st, lx, ly, 42, 34, [0.96, 0.96, 0.98, 0.95])
    fill_rect(st, lx - 28, ly - 18, lx + 28, ly - 4, [0.15, 0.17, 0.22, 1.0])
    draw_ellipse(st, lx, ly + 8, 20, 16, [0.92, 0.72, 0.78, 1.0])
    draw_triangle(st, (lx - 14, ly + 18), (lx - 18, ly + 32), (lx - 4, ly + 22), [0.92, 0.72, 0.78, 1.0])
    draw_triangle(st, (lx + 14, ly + 18), (lx + 18, ly + 32), (lx + 4, ly + 22), [0.92, 0.72, 0.78, 1.0])

    # (d) Top-front-right: Ramen Bowl + Mushrooms sticker (u~0.78, v~0.86)
    rx, ry = 404, 434
    draw_disc(st, rx, ry, 42, [0.96, 0.96, 0.98, 0.96])
    draw_ellipse(st, rx, ry - 8, 32, 20, [0.86, 0.42, 0.24, 1.0])  # bowl
    draw_ellipse(st, rx, ry + 6, 30, 13, [0.96, 0.86, 0.60, 1.0])  # noodles
    draw_disc(st, rx - 10, ry + 14, 9, [0.78, 0.34, 0.20, 1.0])  # mushroom
    draw_disc(st, rx + 12, ry + 10, 7, [0.98, 0.96, 0.90, 1.0])  # egg

    # (e) Top-center: "Remember to Hydrate" Nalgene circle sticker (u~0.58, v~0.86)
    wx, wy = 292, 434
    draw_disc(st, wx, wy, 40, [0.96, 0.96, 0.98, 0.96])
    draw_disc(st, wx, wy, 34, [0.22, 0.46, 0.86, 1.0])
    draw_disc(st, wx, wy, 26, [0.96, 0.96, 0.98, 1.0])
    fill_rect(st, wx - 10, wy - 16, wx + 10, wy + 12, [0.75, 0.14, 0.24, 1.0])
    fill_rect(st, wx - 6, wy + 12, wx + 6, wy + 19, [0.20, 0.22, 0.28, 1.0])

    img_stickers = make_image("PCStickersTex", sw, sh, st)

    # 6. NZXT H5 Flow perforated steel front grille over twin glowing cobalt-blue fans
    fw, fh = 256, 384
    fy, fx = np.mgrid[:fh, :fw]
    u_n = fx / float(fw)
    v_n = fy / float(fh)
    d1 = np.sqrt((u_n - 0.5) ** 2 + ((v_n - 0.34) * 1.35) ** 2)
    d2 = np.sqrt((u_n - 0.5) ** 2 + ((v_n - 0.68) * 1.35) ** 2)
    glow = np.clip(np.exp(-d1 * 3.8) + np.exp(-d2 * 3.8), 0.0, 1.0)
    hole = (((fx % 6) < 4) & ((fy % 6) < 4)).astype(np.float32)
    mesh_buf = np.zeros((fh, fw, 4), dtype=np.float32)
    mesh_buf[:, :, 0] = np.where(hole > 0.5, 0.08 + 0.16 * glow, 0.32 + 0.15 * glow)
    mesh_buf[:, :, 1] = np.where(hole > 0.5, 0.25 + 0.45 * glow, 0.40 + 0.22 * glow)
    mesh_buf[:, :, 2] = np.where(hole > 0.5, 0.72 + 0.28 * glow, 0.65 + 0.30 * glow)
    mesh_buf[:, :, 3] = 1.0
    img_front_mesh = make_image("PCFrontMeshTex", fw, fh, mesh_buf)

    return {
        "wood": img_wood,
        "screen_main": img_screen_main,
        "screen_side": img_screen_side,
        "gpu": img_gpu,
        "stickers": img_stickers,
        "front_mesh": img_front_mesh,
    }


# ---------------------------------------------------------------------------
# Material helpers
# ---------------------------------------------------------------------------

def make_mat(name, color, roughness=0.45, metallic=0.0, emission=None, emission_strength=0.0,
             alpha=1.0, image=None, use_alpha_tex=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    if alpha < 1.0 or use_alpha_tex:
        mat.blend_method = "BLEND"
        bsdf.inputs["Alpha"].default_value = alpha

    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if use_alpha_tex:
            nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
        if emission is not None or emission_strength > 0:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    elif emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength

    return mat


# ---------------------------------------------------------------------------
# Geometry creation helpers (BMesh + Bezier curves)
# ---------------------------------------------------------------------------

def link_obj(obj, col):
    col.objects.link(obj)
    return obj


def make_beveled_box(col, name, center, size, mat, bevel=0.004, rot=(0, 0, 0), smooth=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        max_b = min(size) * 0.35
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=min(bevel, max_b),
            segments=2,
            affect="EDGES",
            clamp_overlap=True,
        )
    bm.to_mesh(mesh)
    bm.free()

    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    return link_obj(obj, col)


def make_cylinder(col, name, center, radius, height, mat, segs=24, rot=(0, 0, 0), bevel=0.0):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=radius,
        radius2=radius,
        depth=height,
    )
    if bevel > 0:
        cap_edges = [e for e in bm.edges if len(e.link_faces) == 2]
        bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    return link_obj(obj, col)


def make_cone_cyl(col, name, center, r1, r2, height, mat, segs=24, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=height
    )
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    return link_obj(obj, col)


def make_uv_plane(col, name, center, width, height, mat, rot=(0, 0, 0)):
    """Single-quad plane in XZ (+Y normal before rot), with clean 0..1 UVs."""
    mesh = bpy.data.meshes.new(name)
    hw, hh = width / 2.0, height / 2.0
    verts = [(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)]
    faces = [(0, 1, 2, 3)]
    mesh.from_pydata(verts, [], faces)
    uv_layer = mesh.uv_layers.new(name="UVMap")
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for i, loop in enumerate(mesh.loops):
        uv_layer.data[i].uv = uvs[i]
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    return link_obj(obj, col)


def make_curved_screen(col, name, center, width, height, curve_depth, back_mat, screen_mat):
    """Curved monitor housing + matching curved screen face (facing -Y before rot)."""
    segs = 16
    hw, hh = width / 2.0, height / 2.0

    # 1. Curved screen quad strip offset slightly forward (-Y)
    scr_mesh = bpy.data.meshes.new(f"{name}_ScreenMesh")
    verts, faces = [], []
    uv_coords = []
    for i in range(segs + 1):
        u = i / segs
        t = (u - 0.5) * 2.0  # -1..1
        x = t * hw * 0.965
        y = -curve_depth * (t * t) - 0.013
        verts.append((x, y, -hh * 0.94))
        verts.append((x, y, hh * 0.955))
        uv_coords.extend([(u, 0.0), (u, 1.0)])
    for i in range(segs):
        a, b = i * 2, i * 2 + 1
        c, d = a + 2, a + 3
        faces.append((a, c, d, b))
    scr_mesh.from_pydata(verts, [], faces)
    for p in scr_mesh.polygons:
        p.use_smooth = True
    uv_layer = scr_mesh.uv_layers.new(name="UVMap")
    for face in scr_mesh.polygons:
        for li in face.loop_indices:
            vi = scr_mesh.loops[li].vertex_index
            uv_layer.data[li].uv = uv_coords[vi]
    scr_obj = bpy.data.objects.new(f"{name}_Screen", scr_mesh)
    scr_obj.location = Vector(center)
    scr_obj.data.materials.append(screen_mat)
    link_obj(scr_obj, col)

    # 2. Solid curved monitor chassis shell behind screen
    shell_mesh = bpy.data.meshes.new(f"{name}_ShellMesh")
    bm = bmesh.new()
    front_b, front_t, back_b, back_t = [], [], [], []
    for i in range(segs + 1):
        t = ((i / segs) - 0.5) * 2.0
        x = t * hw
        y_f = -curve_depth * (t * t) - 0.010
        y_b = -curve_depth * (t * t) + 0.014 - 0.006 * (1.0 - t * t)
        # subtle bulge in center back
        y_b = -curve_depth * (t * t) + 0.014 + 0.012 * (1.0 - t * t)
        front_b.append(bm.verts.new((x, y_f, -hh)))
        front_t.append(bm.verts.new((x, y_f, hh)))
        back_b.append(bm.verts.new((x, y_b, -hh)))
        back_t.append(bm.verts.new((x, y_b, hh)))
    for i in range(segs):
        bm.faces.new((front_b[i], front_b[i + 1], front_t[i + 1], front_t[i]))  # front bezel
        bm.faces.new((back_b[i + 1], back_b[i], back_t[i], back_t[i + 1]))    # back shell
        bm.faces.new((front_t[i], front_t[i + 1], back_t[i + 1], back_t[i]))  # top rim
        bm.faces.new((back_b[i], back_b[i + 1], front_b[i + 1], front_b[i]))  # bottom rim
    bm.faces.new((front_b[0], front_t[0], back_t[0], back_b[0]))
    bm.faces.new((back_b[-1], back_t[-1], front_t[-1], front_b[-1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(shell_mesh)
    bm.free()
    for p in shell_mesh.polygons:
        p.use_smooth = True
    shell_obj = bpy.data.objects.new(f"{name}_Shell", shell_mesh)
    shell_obj.location = Vector(center)
    shell_obj.data.materials.append(back_mat)
    return link_obj(shell_obj, col), scr_obj


def make_tube_curve(col, name, points, radius, mat, resolution=8):
    curve_data = bpy.data.curves.new(name=f"{name}_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = resolution
    curve_data.bevel_depth = radius
    curve_data.bevel_resolution = 3
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for idx, pt in enumerate(points):
        bp = spline.bezier_points[idx]
        bp.co = Vector(pt)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"

    curve_obj = bpy.data.objects.new(name, curve_data)
    bpy.context.scene.collection.objects.link(curve_obj)
    bpy.ops.object.select_all(action="DESELECT")
    curve_obj.select_set(True)
    bpy.context.view_layer.objects.active = curve_obj
    bpy.ops.object.convert(target="MESH")
    mesh_obj = bpy.context.active_object
    for p in mesh_obj.data.polygons:
        p.use_smooth = True
    mesh_obj.data.materials.append(mat)
    # Move from root collection to target collection
    bpy.context.scene.collection.objects.unlink(mesh_obj)
    return link_obj(mesh_obj, col)


# ---------------------------------------------------------------------------
# Build Sam's Desk Scene
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def build_scene():
    clear_scene()
    col = bpy.data.collections.new("SamsDesk")
    bpy.context.scene.collection.children.link(col)

    imgs = build_textures()

    # Materials
    m_wood = make_mat("DeskWood", (0.14, 0.10, 0.08), roughness=0.44, image=imgs["wood"])
    m_black_metal = make_mat("BlackMetal", (0.045, 0.048, 0.058), roughness=0.35, metallic=0.65)
    m_dark_plastic = make_mat("DarkPlastic", (0.05, 0.055, 0.068), roughness=0.48, metallic=0.1)
    m_desk_mat = make_mat("DeskMat", (0.032, 0.035, 0.044), roughness=0.92)
    m_white_case = make_mat("PCWhiteChassis", (0.86, 0.88, 0.92), roughness=0.32, metallic=0.18)
    m_white_keycap = make_mat("KeycapWhite", (0.88, 0.90, 0.94), roughness=0.42)
    m_blue_glow = make_mat(
        "BlueRGB", (0.10, 0.34, 1.0), roughness=0.22, emission=(0.08, 0.28, 1.0), emission_strength=4.5
    )
    m_cyan_glow = make_mat(
        "CyanRGB", (0.20, 0.72, 1.0), roughness=0.22, emission=(0.14, 0.58, 1.0), emission_strength=4.2
    )
    m_kb_glow = make_mat(
        "KeyboardRGB", (0.24, 0.48, 1.0), roughness=0.25, emission=(0.20, 0.44, 1.0), emission_strength=3.6
    )
    m_pc_glass = make_mat("PCGlass", (0.78, 0.88, 0.98), roughness=0.06, metallic=0.05, alpha=0.14)
    m_stickers = make_mat(
        "PCStickers", (1.0, 1.0, 1.0), roughness=0.35, image=imgs["stickers"], use_alpha_tex=True
    )
    m_scr_main = make_mat(
        "ScreenMain", (1.0, 1.0, 1.0), roughness=0.14, image=imgs["screen_main"], emission_strength=0.95
    )
    m_scr_side = make_mat(
        "ScreenSide", (1.0, 1.0, 1.0), roughness=0.16, image=imgs["screen_side"], emission_strength=0.75
    )
    m_gpu_badge = make_mat(
        "GPUBadge", (1.0, 1.0, 1.0), roughness=0.22, metallic=0.2, image=imgs["gpu"]
    )
    m_webcam_lens = make_mat("WebcamLens", (0.04, 0.06, 0.12), roughness=0.06, metallic=0.8)
    m_pc_front_mesh = make_mat(
        "PCFrontMesh", (1.0, 1.0, 1.0), roughness=0.35, metallic=0.15, image=imgs["front_mesh"], emission_strength=1.45
    )

    # Desk Top Surface = Z 0.77, W = 1.37, D = 0.69
    H = 0.77
    W = 1.37
    D = 0.69
    top_t = 0.042
    top_cz = H - top_t / 2.0

    # 1. SOLID DARK ESPRESSO WOOD DESK
    make_beveled_box(col, "Desk_Top", (0, 0, top_cz), (W, D, top_t), m_wood, bevel=0.008)

    leg_inset_x = W / 2 - 0.068
    leg_inset_y = D / 2 - 0.068
    leg_h = H - top_t
    for sx in (-1, 1):
        for sy in (-1, 1):
            make_beveled_box(
                col,
                f"Desk_Leg_{sx}_{sy}",
                (sx * leg_inset_x, sy * leg_inset_y, leg_h / 2.0),
                (0.068, 0.068, leg_h),
                m_wood,
                bevel=0.005,
            )
        # Side lower stretcher rails (Z = 0.18)
        make_beveled_box(
            col,
            f"Desk_Rail_{sx}",
            (sx * leg_inset_x, 0.0, 0.18),
            (0.046, D - 0.14, 0.048),
            m_wood,
            bevel=0.004,
        )
        # Side upper apron
        make_beveled_box(
            col,
            f"Desk_SideApron_{sx}",
            (sx * (W / 2 - 0.065), 0.0, H - top_t - 0.048),
            (0.028, D - 0.14, 0.095),
            m_wood,
            bevel=0.003,
        )

    # Front/back aprons + front center drawer + pull handle (-Y face)
    make_beveled_box(
        col,
        "Desk_BackApron",
        (0.0, D / 2 - 0.065, H - top_t - 0.048),
        (W - 0.14, 0.028, 0.095),
        m_wood,
        bevel=0.003,
    )
    make_beveled_box(
        col,
        "Desk_FrontDrawer",
        (-0.04, -D / 2 + 0.062, H - top_t - 0.048),
        (0.56, 0.026, 0.088),
        m_wood,
        bevel=0.004,
    )
    make_beveled_box(
        col,
        "Desk_DrawerLeftFill",
        (-W / 2 + 0.22, -D / 2 + 0.066, H - top_t - 0.048),
        (0.28, 0.024, 0.092),
        m_wood,
        bevel=0.002,
    )
    make_beveled_box(
        col,
        "Desk_DrawerRightFill",
        (W / 2 - 0.24, -D / 2 + 0.066, H - top_t - 0.048),
        (0.32, 0.024, 0.092),
        m_wood,
        bevel=0.002,
    )
    make_beveled_box(
        col,
        "Desk_DrawerHandle",
        (-0.04, -D / 2 + 0.042, H - top_t - 0.048),
        (0.14, 0.018, 0.014),
        m_black_metal,
        bevel=0.003,
    )

    # 2. DUAL ARTICULATING MONITOR ARM (pole at back-left-center x=-0.34, y=+0.305)
    pole_x, pole_y = -0.34, 0.305
    make_beveled_box(col, "Arm_Clamp", (pole_x, pole_y + 0.02, H - 0.015), (0.09, 0.075, 0.085), m_black_metal, bevel=0.004)
    make_cylinder(col, "Arm_Pole", (pole_x, pole_y, H + 0.24), 0.021, 0.48, m_black_metal, segs=20, bevel=0.003)
    make_cylinder(col, "Arm_Collar", (pole_x, pole_y, H + 0.34), 0.028, 0.042, m_dark_plastic, segs=20, bevel=0.003)

    # Arm segments leading to main curved monitor VESA mount (-0.06, +0.13, 1.11)
    make_beveled_box(col, "Arm_MainSeg1", (-0.23, 0.25, H + 0.34), (0.24, 0.032, 0.034), m_black_metal, bevel=0.005, rot=(0, 0, -0.42))
    make_cylinder(col, "Arm_MainJoint", (-0.13, 0.20, H + 0.34), 0.02, 0.046, m_black_metal, segs=16)
    make_beveled_box(col, "Arm_MainSeg2", (-0.09, 0.16, H + 0.34), (0.11, 0.030, 0.032), m_black_metal, bevel=0.004, rot=(0, 0, -0.78))
    make_beveled_box(col, "Monitor_Main_VESA", (-0.06, 0.125, 1.11), (0.105, 0.024, 0.105), m_black_metal, bevel=0.004)

    # Arm segments leading to angled left monitor VESA mount (-0.47, 0.03, 1.10)
    make_beveled_box(col, "Arm_LeftSeg1", (-0.41, 0.22, H + 0.34), (0.20, 0.030, 0.032), m_black_metal, bevel=0.004, rot=(0, 0, 0.72))
    make_cylinder(col, "Arm_LeftJoint", (-0.48, 0.15, H + 0.34), 0.019, 0.044, m_black_metal, segs=16)
    make_beveled_box(col, "Arm_LeftSeg2", (-0.48, 0.08, H + 0.34), (0.032, 0.16, 0.032), m_black_metal, bevel=0.004, rot=(0, 0, 0.12))

    # 3. MAIN CURVED 27" MONITOR + TOP WEBCAM
    mon_c = (-0.06, 0.105, 1.11)
    make_curved_screen(col, "Monitor_Main", mon_c, 0.58, 0.33, 0.024, m_dark_plastic, m_scr_main)
    # Top clip-on Logitech-style cylindrical webcam
    make_beveled_box(col, "Webcam_Mount", (-0.06, 0.105, 1.280), (0.056, 0.040, 0.022), m_black_metal, bevel=0.003)
    make_cylinder(col, "Webcam_Body", (-0.06, 0.088, 1.294), 0.015, 0.072, m_dark_plastic, segs=20, rot=(0, math.pi / 2, 0), bevel=0.002)
    make_cylinder(col, "Webcam_Lens", (-0.06, 0.074, 1.294), 0.0085, 0.008, m_webcam_lens, segs=16, rot=(math.pi / 2, 0, 0))

    # 4. ANGLED LEFT 24" MONITOR + BASE DOCK
    left_group_rot = (0, 0, -0.62)  # angled ~35 deg inward toward user
    l_pos = Vector((-0.46, 0.00, 1.105))
    make_beveled_box(col, "Monitor_Left_Shell", l_pos, (0.50, 0.022, 0.295), m_dark_plastic, bevel=0.004, rot=left_group_rot)
    l_offset = Euler(left_group_rot, "XYZ").to_matrix() @ Vector((0, -0.013, 0.002))
    make_uv_plane(col, "Monitor_Left_Screen", l_pos + l_offset, 0.482, 0.276, m_scr_side, rot=left_group_rot)
    l_vesa_off = Euler(left_group_rot, "XYZ").to_matrix() @ Vector((0, 0.016, 0))
    make_beveled_box(col, "Monitor_Left_VESA", l_pos + l_vesa_off, (0.095, 0.02, 0.095), m_black_metal, bevel=0.003, rot=left_group_rot)

    # Matte black desk hub/dock sitting cleanly under angled left monitor
    make_beveled_box(col, "Desk_LeftDock", (-0.52, -0.06, H + 0.013), (0.145, 0.11, 0.026), m_dark_plastic, bevel=0.004, rot=(0, 0, -0.45))

    # 5. WHITE NZXT-STYLE CUSTOM RGB PC TOWER (right side x=+0.52, y=+0.02, open chamber facing -X)
    pc_x, pc_y = 0.525, 0.015
    pc_w, pc_d, pc_h = 0.225, 0.43, 0.415
    pc_z0 = H + 0.018  # on 1.8 cm feet
    pc_cz = pc_z0 + pc_h / 2.0

    # 4 white rubberized cylinder feet
    for fx in (-1, 1):
        for fy in (-1, 1):
            make_cylinder(col, f"PC_Foot_{fx}_{fy}", (pc_x + fx * (pc_w / 2 - 0.028), pc_y + fy * (pc_d / 2 - 0.038), H + 0.009), 0.016, 0.018, m_white_case, segs=16)

    # Hollow U-channel outer white chassis (back plate +X, top panel, bottom PSU shroud, rear panel +Y, perforated front -Y)
    make_beveled_box(col, "PC_RightSide", (pc_x + pc_w / 2 - 0.008, pc_y, pc_cz), (0.016, pc_d, pc_h), m_white_case, bevel=0.004)
    make_beveled_box(col, "PC_TopPanel", (pc_x, pc_y, pc_z0 + pc_h - 0.010), (pc_w, pc_d, 0.020), m_white_case, bevel=0.004)
    make_beveled_box(col, "PC_BottomFrame", (pc_x, pc_y, pc_z0 + 0.008), (pc_w, pc_d, 0.016), m_white_case, bevel=0.004)
    make_beveled_box(col, "PC_RearPanel", (pc_x, pc_y + pc_d / 2 - 0.012, pc_cz), (pc_w, 0.024, pc_h), m_white_case, bevel=0.004)

    # White PSU Shroud inside bottom of case
    make_beveled_box(col, "PC_PSU_Shroud", (pc_x - 0.004, pc_y, pc_z0 + 0.055), (pc_w - 0.022, pc_d - 0.036, 0.095), m_white_case, bevel=0.003)

    # Front bezel frame + perforated cobalt-blue glowing front mesh panel + interior fans
    make_beveled_box(col, "PC_FrontFrame", (pc_x, pc_y - pc_d / 2 + 0.014, pc_cz), (pc_w, 0.024, pc_h), m_white_case, bevel=0.005)
    make_uv_plane(
        col,
        "PC_FrontMesh",
        (pc_x, pc_y - pc_d / 2 - 0.001, pc_cz + 0.022),
        pc_w - 0.036,
        pc_h - 0.072,
        m_pc_front_mesh,
    )
    for fz in (pc_z0 + 0.16, pc_z0 + 0.30):
        make_cylinder(col, f"PC_FrontFan_{fz:.2f}", (pc_x - 0.01, pc_y - pc_d / 2 + 0.036, fz), 0.062, 0.016, m_blue_glow, segs=24, rot=(math.pi / 2, 0, 0))
        make_cylinder(col, f"PC_FrontHub_{fz:.2f}", (pc_x - 0.01, pc_y - pc_d / 2 + 0.036, fz), 0.020, 0.018, m_white_case, segs=16, rot=(math.pi / 2, 0, 0))

    # Motherboard tray + dark ATX PCB + cobalt interior backlight strips
    mb_x = pc_x + 0.062
    make_beveled_box(col, "PC_Motherboard", (mb_x, pc_y + 0.03, pc_cz + 0.025), (0.014, 0.25, 0.26), m_dark_plastic, bevel=0.002)
    make_beveled_box(col, "PC_TopLEDStrip", (pc_x + 0.01, pc_y, pc_z0 + pc_h - 0.025), (0.04, pc_d - 0.08, 0.008), m_blue_glow)
    make_beveled_box(col, "PC_FrontLEDStrip", (pc_x + 0.02, pc_y - pc_d / 2 + 0.034, pc_cz + 0.03), (0.014, 0.014, pc_h * 0.72), m_blue_glow)
    make_cylinder(col, "PC_RearFan", (pc_x - 0.01, pc_y + pc_d / 2 - 0.032, pc_cz + 0.06), 0.052, 0.020, m_blue_glow, segs=22, rot=(math.pi / 2, 0, 0))

    # White Gigabyte AERO RTX GPU + custom badge graphic facing glass (-X) + white braided PCIe cable
    gpu_z = pc_z0 + 0.165
    gpu_y = pc_y + 0.015
    make_beveled_box(col, "PC_RTX_GPU", (pc_x + 0.01, gpu_y, gpu_z), (0.105, 0.285, 0.048), m_white_case, bevel=0.005)
    make_uv_plane(col, "PC_GPU_Badge", (pc_x - 0.044, gpu_y + 0.01, gpu_z + 0.002), 0.19, 0.034, m_gpu_badge, rot=(0, 0, -math.pi / 2))
    make_tube_curve(
        col,
        "PC_GPU_Cable",
        [
            (pc_x - 0.02, gpu_y - 0.08, gpu_z + 0.01),
            (pc_x - 0.065, gpu_y - 0.11, gpu_z - 0.04),
            (pc_x - 0.04, gpu_y - 0.10, pc_z0 + 0.10),
        ],
        0.0065,
        m_white_case,
    )

    # White 240mm Top Radiator + Circular CPU AIO Pump with glowing cyan ring + dual braided tubes
    make_beveled_box(col, "PC_TopRadiator", (pc_x + 0.01, pc_y + 0.01, pc_z0 + pc_h - 0.044), (0.12, 0.25, 0.032), m_white_case, bevel=0.003)
    pump_pos = (mb_x - 0.022, pc_y + 0.025, gpu_z + 0.095)
    make_cylinder(col, "PC_AIO_Pump", pump_pos, 0.030, 0.024, m_white_case, segs=24, rot=(0, math.pi / 2, 0), bevel=0.003)
    make_cylinder(col, "PC_AIO_Ring", (pump_pos[0] - 0.013, pump_pos[1], pump_pos[2]), 0.022, 0.004, m_cyan_glow, segs=24, rot=(0, math.pi / 2, 0))
    for t_idx, dy in enumerate((-0.014, 0.014)):
        make_tube_curve(
            col,
            f"PC_AIO_Tube_{t_idx}",
            [
                (pump_pos[0] - 0.005, pump_pos[1] - 0.02 + dy, pump_pos[2] + 0.015),
                (pc_x - 0.035, pc_y - 0.06 + dy * 1.4, pc_cz + 0.11),
                (pc_x + 0.01, pc_y - 0.09 + dy, pc_z0 + pc_h - 0.055),
            ],
            0.0062,
            m_white_case,
        )

    # Two glowing ice-blue RGB RAM sticks
    for rx_off in (0.012, 0.026):
        make_beveled_box(col, f"PC_RAM_{rx_off:.3f}", (mb_x - 0.015, pc_y - 0.028 - rx_off, pump_pos[2]), (0.024, 0.007, 0.095), m_cyan_glow, bevel=0.001)

    # Tempered Glass Side Panel (-X side of PC) + Vinyl Stickers plane just outside glass
    glass_x = pc_x - pc_w / 2 + 0.006
    make_beveled_box(col, "PC_TemperedGlass", (glass_x, pc_y, pc_cz), (0.004, pc_d - 0.022, pc_h - 0.022), m_pc_glass, bevel=0.001)
    # UV plane rotated -pi/2 around Z so normal points -X (outward toward keyboard/user) and +U goes toward -Y (front)
    make_uv_plane(col, "PC_VinylStickers", (glass_x - 0.004, pc_y, pc_cz), pc_d - 0.026, pc_h - 0.026, m_stickers, rot=(0, 0, -math.pi / 2))

    # Black Shark-Fin Wi-Fi Antenna on top-rear-left corner of PC
    make_beveled_box(
        col,
        "PC_WifiAntenna",
        (pc_x - 0.06, pc_y + 0.13, pc_z0 + pc_h + 0.048),
        (0.012, 0.048, 0.10),
        m_black_metal,
        bevel=0.003,
        rot=(-0.38, 0, 0),
    )

    # 6. EXTENDED BLACK DESK MAT + ANGLED 3D WHITE KEYBOARD + WRIST REST + WIRELESS MOUSE
    make_beveled_box(col, "DeskMat", (-0.06, -0.095, H + 0.0025), (0.76, 0.34, 0.005), m_desk_mat, bevel=0.002)

    kb_x, kb_y, kb_rot = -0.145, -0.095, -0.18  # tilted clockwise toward user's left hand like photo
    kb_z = H + 0.005
    kb_m = Euler((0, 0, kb_rot), "XYZ").to_matrix()

    def kb_pt(lx, ly, lz):
        v = kb_m @ Vector((lx, ly, lz))
        return (kb_x + v.x, kb_y + v.y, kb_z + v.z)

    # Angled aluminum/white keyboard chassis + glowing RGB underglow plate
    make_beveled_box(col, "Keyboard_Body", kb_pt(0, 0, 0.011), (0.34, 0.125, 0.018), m_white_case, bevel=0.003, rot=(0.07, 0, kb_rot))
    make_beveled_box(col, "Keyboard_RGB_Deck", kb_pt(0, 0, 0.019), (0.325, 0.11, 0.004), m_kb_glow, rot=(0.07, 0, kb_rot))

    # Individual 3D sculpted keycaps across 5 rows + ergonomic wrist rest
    key_rows = [
        (-0.044, 15, []),                        # F-row
        (-0.022, 15, []),                        # Number row
        (0.0, 15, []),                           # QWERTY
        (0.022, 14, [(0, 1.5), (13, 1.8)]),      # Home row
        (0.044, 12, [(4, 6.2)]),                 # Bottom + Spacebar row
    ]
    for r_y_off, count, wide_map in key_rows:
        # map -Y = front -> rows go from +0.044 (back) to -0.044 (front)
        ly = -r_y_off
        lz = 0.024 + r_y_off * -0.055
        if r_y_off == 0.044:  # bottom row with long spacebar
            spans = [(-0.145, 0.026), (-0.112, 0.024), (-0.082, 0.024), (0.0, 0.118), (0.084, 0.024), (0.114, 0.024), (0.145, 0.026)]
            for idx, (kx, kw) in enumerate(spans):
                make_beveled_box(col, f"Key_B_{idx}", kb_pt(kx, ly, lz), (kw, 0.016, 0.010), m_white_keycap, bevel=0.0018, rot=(0.07, 0, kb_rot))
        else:
            step = 0.305 / count
            for c_i in range(count):
                kx = -0.152 + (c_i + 0.5) * step
                make_beveled_box(col, f"Key_{r_y_off:.3f}_{c_i}", kb_pt(kx, ly, lz), (step * 0.84, 0.016, 0.010), m_white_keycap, bevel=0.0018, rot=(0.07, 0, kb_rot))

    # White sloped wrist rest snapped against front (-Y) edge
    make_beveled_box(col, "Keyboard_WristRest", kb_pt(0, -0.098, 0.0075), (0.34, 0.068, 0.013), m_white_case, bevel=0.004, rot=(-0.09, 0, kb_rot))

    # White braided USB cable curving from keyboard back edge behind main monitor
    make_tube_curve(
        col,
        "Keyboard_USBCable",
        [
            kb_pt(-0.11, 0.062, 0.012),
            kb_pt(-0.14, 0.115, 0.008),
            (-0.24, 0.06, H + 0.007),
            (-0.22, 0.22, H + 0.007),
        ],
        0.0028,
        m_white_case,
    )

    # Sculpted White Wireless Gaming Mouse
    mx, my = 0.155, -0.045
    mouse_body = make_beveled_box(col, "Mouse_Body", (mx, my, H + 0.019), (0.060, 0.110, 0.030), m_white_case, bevel=0.014, rot=(0, 0, 0.12), smooth=True)
    mouse_body.scale = Vector((1.0, 1.0, 0.92))
    make_cylinder(col, "Mouse_ScrollWheel", (mx - 0.003, my - 0.026, H + 0.030), 0.007, 0.006, m_dark_plastic, segs=16, rot=(0, math.pi / 2, 0.12))

    # 7. THREE DETAILED MINIATURE F1 CARS ON FAR LEFT EDGE (x = -0.59, y = -0.05, +0.05, +0.15)
    f1_liveries = [
        ("RedBull", (0.06, 0.09, 0.20), (0.94, 0.74, 0.12), (0.85, 0.14, 0.16)),
        ("Ferrari", (0.80, 0.08, 0.10), (0.06, 0.06, 0.07), (0.92, 0.92, 0.94)),
        ("McLaren", (0.92, 0.42, 0.06), (0.07, 0.07, 0.08), (0.14, 0.52, 0.85)),
    ]
    m_tire = make_mat("F1_Tire", (0.03, 0.03, 0.035), roughness=0.78)

    for idx, (team, c_main, c_sec, c_hl) in enumerate(f1_liveries):
        fx, fy, fz = -0.59, -0.04 + idx * 0.095, H + 0.002
        m_f1_a = make_mat(f"F1_{team}_A", c_main, roughness=0.28, metallic=0.25)
        m_f1_b = make_mat(f"F1_{team}_B", c_sec, roughness=0.35, metallic=0.15)
        # Main monocoque & tapered nose pointing +X/-Y slightly? Wait in photo they point -Y (toward desk front? No, nose points toward -Y/left or +X! Let's orient along X facing +X toward center!)
        # Actually in 173537.jpg, noses point toward +X (right toward monitor) & slightly -Y!
        make_beveled_box(col, f"F1_{team}_Chassis", (fx, fy, fz + 0.011), (0.135, 0.026, 0.016), m_f1_a, bevel=0.003)
        make_beveled_box(col, f"F1_{team}_Sidepods", (fx - 0.008, fy, fz + 0.011), (0.062, 0.044, 0.014), m_f1_a, bevel=0.003)
        make_beveled_box(col, f"F1_{team}_Airbox", (fx - 0.022, fy, fz + 0.022), (0.045, 0.014, 0.016), m_f1_b, bevel=0.002)
        make_beveled_box(col, f"F1_{team}_FrontWing", (fx + 0.064, fy, fz + 0.005), (0.018, 0.058, 0.004), m_f1_b, bevel=0.001)
        make_beveled_box(col, f"F1_{team}_RearWing", (fx - 0.062, fy, fz + 0.026), (0.016, 0.042, 0.006), m_f1_b, bevel=0.001)
        # Halo arc + 4 tires
        make_beveled_box(col, f"F1_{team}_Halo", (fx + 0.008, fy, fz + 0.020), (0.026, 0.018, 0.004), m_tire, bevel=0.001)
        for wx in (-0.044, 0.038):
            for wy in (-0.026, 0.026):
                make_cylinder(col, f"F1_{team}_Wheel_{wx:.2f}_{wy:.2f}", (fx + wx, fy + wy, fz + 0.010), 0.010, 0.011, m_tire, segs=16, rot=(math.pi / 2, 0, 0))

    # 8. EVERYDAY DESK ACCESSORIES (left-front corner matching 20261214_173537.jpg)
    # Charcoal Dual Wireless Charging Pad
    make_beveled_box(col, "Acc_WirelessCharger", (-0.43, -0.255, H + 0.008), (0.145, 0.088, 0.016), m_dark_plastic, bevel=0.005, rot=(0, 0, 0.14))
    # White deodorant/spray stick + remote cleanly clear of left monitor dock
    make_cylinder(col, "Acc_WhiteStick", (-0.50, -0.185, H + 0.038), 0.016, 0.076, m_white_case, segs=16)
    make_beveled_box(col, "Acc_MiniRemote", (-0.41, -0.165, H + 0.007), (0.095, 0.030, 0.013), m_white_case, bevel=0.004, rot=(0, 0, -0.22))
    # Pastel blue wireless earbuds case
    make_beveled_box(col, "Acc_EarbudsCase", (-0.36, -0.025, H + 0.012), (0.056, 0.044, 0.024), make_mat("PastelBlue", (0.52, 0.72, 0.92), roughness=0.35), bevel=0.009, rot=(0, 0, 0.3))
    # Rubik's cube (green/red/white sides)
    rx, ry = -0.435, 0.015
    make_beveled_box(col, "Acc_RubiksBase", (rx, ry, H + 0.022), (0.044, 0.044, 0.044), m_black_metal, bevel=0.003, rot=(0, 0, 0.35))
    make_beveled_box(col, "Acc_RubiksTop", (rx, ry, H + 0.045), (0.038, 0.038, 0.002), make_mat("RubikGreen", (0.14, 0.72, 0.28), roughness=0.25), rot=(0, 0, 0.35))
    make_beveled_box(col, "Acc_RubiksSide", (rx + 0.021, ry + 0.007, H + 0.022), (0.002, 0.038, 0.038), make_mat("RubikRed", (0.85, 0.18, 0.18), roughness=0.25), rot=(0, 0, 0.35))

    # -----------------------------------------------------------------------
    # Studio Preview Render (in separate collection excluded from GLB export)
    # -----------------------------------------------------------------------
    studio_col = bpy.data.collections.new("PreviewStudio")
    bpy.context.scene.collection.children.link(studio_col)

    # Neutral studio backdrop
    m_bg = make_mat("StudioBG", (0.14, 0.15, 0.18), roughness=0.85)
    make_beveled_box(studio_col, "Studio_Floor", (0, 0, -0.02), (6.0, 6.0, 0.04), m_bg)

    # Key light + cool PC fill + warm rim
    def add_area_light(name, loc, rot, energy, size, color):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = color
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = Vector(loc)
        lobj.rotation_euler = Euler(rot, "XYZ")
        studio_col.objects.link(lobj)

    add_area_light("KeyLight", (-1.4, -1.6, 2.2), (0.78, 0.1, -0.65), 140.0, 1.5, (1.0, 0.96, 0.90))
    add_area_light("FillLight", (1.6, -1.4, 1.8), (0.85, 0.0, 0.78), 75.0, 1.8, (0.85, 0.92, 1.0))

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 38.0
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    # Front-left 3/4 view closely matching 20261214_173537.jpg
    cam_pos = Vector((-1.05, -1.25, 1.48))
    target = Vector((0.05, 0.02, 0.92))
    direction = (target - cam_pos).normalized()
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    studio_col.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 800
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = PREVIEW_OUT

    print("Rendering studio preview to", PREVIEW_OUT)
    bpy.ops.render.render(write_still=True)

    # Save editable .blend (with packed textures & studio setup intact)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    print("Saved .blend to", BLEND_OUT)

    # Export ONLY the SamsDesk objects to optimized .glb (Y-up for Three.js)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in col.objects:
        obj.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_texcoords=True,
        export_normals=True,
        export_cameras=False,
        export_lights=False,
    )
    print("Exported .glb to", GLB_OUT, f"({os.path.getsize(GLB_OUT)} bytes)")


if __name__ == "__main__":
    build_scene()

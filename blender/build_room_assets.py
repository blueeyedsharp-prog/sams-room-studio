#!/usr/bin/env python3
"""
Blender 4.2.5 LTS generator for all 11 hero furniture & decor GLB models in Sam's room.
Each model is built around (0, 0, Z>=0) with -Y as front (+Z in Three.js after export_yup=True).
Also saves blender/sams-room-assets.blend and renders a full studio contact-sheet preview.
"""

import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Vector, Euler

REPO_DIR = "/home/freeze/sams-room-studio"
MODELS_DIR = os.path.join(REPO_DIR, "models")
BLEND_OUT = os.path.join(REPO_DIR, "blender", "sams-room-assets.blend")
PREVIEW_OUT = (
    "/home/freeze/.gemini/antigravity-cli/brain/"
    "5710d3f0-72ab-4cea-ba20-64b1f67f38c2/scratch/room-assets-preview.png"
)

os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(os.path.dirname(BLEND_OUT), exist_ok=True)
os.makedirs(os.path.dirname(PREVIEW_OUT), exist_ok=True)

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
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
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
    " ": ["00000"] * 7,
}


def draw_text(buf, x0, y0, text, color, scale=3):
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


def draw_disc(buf, cx, cy, r, color):
    h, w, _ = buf.shape
    yy, xx = np.ogrid[:h, :w]
    mask = ((xx - cx) ** 2 + (yy - cy) ** 2) <= r * r
    if mask.any():
        buf[mask] = color


def make_image(name, width, height, buf):
    img = bpy.data.images.new(name=name, width=width, height=height, alpha=True)
    img.pixels.foreach_set(buf.ravel())
    img.pack()
    return img


def make_wood_tex(name, c_dark, c_light, w=256, h=256, seed=7):
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[:h, :w]
    g = (
        0.55 * np.sin(yy * 0.25 + 2.8 * np.sin(xx * 0.025))
        + 0.30 * np.sin(yy * 0.65 + rng.normal(0, 0.14, (h, w)))
        + 0.15 * np.cos(xx * 0.05)
    )
    t = np.clip(0.5 + 0.25 * g, 0.0, 1.0)
    buf = np.ones((h, w, 4), dtype=np.float32)
    for c in range(3):
        buf[:, :, c] = c_dark[c] + (c_light[c] - c_dark[c]) * t
    return make_image(name, w, h, buf)


def make_sheet_tex():
    """White fitted sheet & pillow fabric with tiny scattered dark chevrons/arrows."""
    w, h = 256, 256
    buf = np.ones((h, w, 4), dtype=np.float32)
    buf[:, :, :3] = [0.91, 0.90, 0.88]
    for gy in range(16, h, 32):
        for gx in range(16, w, 32):
            for k in range(5):
                fill_rect(buf, gx - k, gy + k - 2, gx - k + 2, gy + k, [0.35, 0.37, 0.42, 1.0])
                fill_rect(buf, gx + k, gy + k - 2, gx + k + 2, gy + k, [0.35, 0.37, 0.42, 1.0])
    return make_image("SheetPatternTex", w, h, buf)


def make_chair_back_tex():
    """Secretlab OMEGA stitched black leather back emblem texture."""
    w, h = 256, 384
    buf = np.ones((h, w, 4), dtype=np.float32)
    buf[:, :, :3] = [0.045, 0.048, 0.058]
    # Border stitch lines
    fill_rect(buf, 18, 18, 22, h - 18, [0.75, 0.26, 0.14, 1.0])
    fill_rect(buf, w - 22, 18, w - 18, h - 18, [0.75, 0.26, 0.14, 1.0])
    # Gold Secretlab crest triangle
    cx, cy = 88, h - 78
    for row in range(28):
        half_w = int((28 - row) * 0.65)
        fill_rect(buf, cx - half_w, cy - row, cx + half_w, cy - row + 2, [0.85, 0.64, 0.24, 1.0])
    draw_text(buf, 118, h - 68, "SECRET", [0.85, 0.64, 0.24, 1.0], scale=2)
    draw_text(buf, 132, h - 88, "LAB", [0.85, 0.64, 0.24, 1.0], scale=2)
    draw_text(buf, 82, 175, "OMEGA", [0.85, 0.85, 0.88, 1.0], scale=3)
    return make_image("ChairBackTex", w, h, buf)


def make_purifier_tex():
    """Levoit perforated dot intake grille + clean white body + logo."""
    w, h = 512, 256
    buf = np.ones((h, w, 4), dtype=np.float32)
    buf[:, :, :3] = [0.92, 0.91, 0.89]
    yy, xx = np.mgrid[:h, :w]
    dots = (yy < h * 0.56) & ((xx % 8) < 4) & ((yy % 8) < 4)
    buf[dots, :3] = [0.18, 0.19, 0.22]
    draw_text(buf, w // 2 - 36, int(h * 0.72), "LEVOIT", [0.42, 0.44, 0.48, 1.0], scale=2)
    return make_image("PurifierGrilleTex", w, h, buf)


def make_sign_tex():
    """Rotated diamond-style ROAD WORK AHEAD reflective orange face texture."""
    w, h = 512, 512
    buf = np.ones((h, w, 4), dtype=np.float32)
    buf[:, :, :3] = [0.92, 0.28, 0.03]  # vivid safety orange
    # Rounded black border
    pad, bw = 20, 12
    fill_rect(buf, pad, pad, w - pad, pad + bw, [0.04, 0.04, 0.05, 1.0])
    fill_rect(buf, pad, h - pad - bw, w - pad, h - pad, [0.04, 0.04, 0.05, 1.0])
    fill_rect(buf, pad, pad, pad + bw, h - pad, [0.04, 0.04, 0.05, 1.0])
    fill_rect(buf, w - pad - bw, pad, w - pad, h - pad, [0.04, 0.04, 0.05, 1.0])

    # Render upright text onto temporary canvas, then rotate -45 deg onto diamond orientation
    txt = np.zeros((h, w, 4), dtype=np.float32)
    draw_text(txt, 178, 356, "ROAD", [0.04, 0.04, 0.05, 1.0], scale=7)
    draw_text(txt, 178, 276, "WORK", [0.04, 0.04, 0.05, 1.0], scale=7)
    draw_text(txt, 156, 196, "AHEAD", [0.04, 0.04, 0.05, 1.0], scale=7)

    yy, xx = np.mgrid[:h, :w]
    cx, cy = w / 2.0, h / 2.0
    ang = math.pi / 4.0  # +45deg clockwise matching photo 20261214_173520.jpg
    ca, sa = math.cos(ang), math.sin(ang)
    sx = np.clip((ca * (xx - cx) - sa * (yy - cy) + cx).astype(np.int32), 0, w - 1)
    sy = np.clip((sa * (xx - cx) + ca * (yy - cy) + cy).astype(np.int32), 0, h - 1)
    mask = txt[sy, sx, 3] > 0.5
    buf[mask] = txt[sy, sx][mask]
    return make_image("RoadSignTex", w, h, buf)


# ---------------------------------------------------------------------------
# Material & BMesh helpers
# ---------------------------------------------------------------------------

def make_mat(name, color, roughness=0.45, metallic=0.0, emission=None, emission_strength=0.0,
             alpha=1.0, image=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 1.0:
        mat.blend_method = "BLEND"
        bsdf.inputs["Alpha"].default_value = alpha
    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
        if emission_strength > 0:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    elif emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(col, name, center, size, mat, bevel=0.004, rot=(0, 0, 0), smooth=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(
            bm, geom=list(bm.edges), offset=min(bevel, min(size) * 0.35),
            segments=2, affect="EDGES", clamp_overlap=True,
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
    col.objects.link(obj)
    return obj


def add_cyl(col, name, center, r1, r2, height, mat, segs=24, rot=(0, 0, 0), bevel=0.0, cyl_uv=False):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=height
    )
    if bevel > 0 and len(bm.edges):
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    bm.to_mesh(mesh)
    bm.free()
    if cyl_uv:
        uv_layer = mesh.uv_layers.new(name="UVMap")
        for face in mesh.polygons:
            is_cap = abs(face.normal.z) > 0.75
            for li in face.loop_indices:
                v = mesh.vertices[mesh.loops[li].vertex_index].co
                if is_cap:
                    uv_layer.data[li].uv = (0.05, 0.95)
                else:
                    u = (math.atan2(v.x, -v.y) / (2.0 * math.pi)) + 0.5
                    vv = max(0.0, min(1.0, (v.z + height * 0.5) / max(0.001, height)))
                    uv_layer.data[li].uv = (u, vv)
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def add_sphere(col, name, center, radius, scale, mat, segs=16, rings=12, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=radius)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def add_lathe_leg(col, name, center_xy, z_profile, r_profile, mat, segs=16):
    """Build lathe-turned spindle leg from (z, radius) arrays."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    rings = []
    for z_val, r_val in zip(z_profile, r_profile):
        ring = []
        for s in range(segs):
            a = (s * 2.0 * math.pi) / segs
            ring.append(bm.verts.new((center_xy[0] + math.cos(a) * r_val, center_xy[1] + math.sin(a) * r_val, z_val)))
        rings.append(ring)
    for i in range(len(rings) - 1):
        rA, rB = rings[i], rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rA[s], rA[sn], rB[sn], rB[s]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def add_uv_plane(col, name, center, w, h, mat, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    hw, hh = w / 2.0, h / 2.0
    mesh.from_pydata([(-hw, 0, -hh), (hw, 0, -hh), (hw, 0, hh), (-hw, 0, hh)], [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new(name="UVMap")
    for i, uvc in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = uvc
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def add_tube(col, name, points, radius, mat, res=8):
    cd = bpy.data.curves.new(name=f"{name}_C", type="CURVE")
    cd.dimensions = "3D"
    cd.resolution_u = res
    cd.bevel_depth = radius
    cd.bevel_resolution = 3
    cd.use_fill_caps = True
    sp = cd.splines.new("BEZIER")
    sp.bezier_points.add(len(points) - 1)
    for idx, pt in enumerate(points):
        bp = sp.bezier_points[idx]
        bp.co = Vector(pt)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"
    co = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(co)
    bpy.ops.object.select_all(action="DESELECT")
    co.select_set(True)
    bpy.context.view_layer.objects.active = co
    bpy.ops.object.convert(target="MESH")
    mo = bpy.context.active_object
    for p in mo.data.polygons:
        p.use_smooth = True
    mo.data.materials.append(mat)
    bpy.context.scene.collection.objects.unlink(mo)
    col.objects.link(mo)
    return mo


def add_wrinkled_duvet(col, name, center, size, mat):
    """High-resolution subdivided puffy duvet with cloth wrinkles & natural drape."""
    w, d, h = size
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=8, use_grid_fill=True)
    for v in bm.verts:
        nx, ny, nz = v.co.x * 2.0, v.co.y * 2.0, v.co.z * 2.0  # -1..1
        x = nx * (w / 2.0)
        y = ny * (d / 2.0)
        z = nz * (h / 2.0)
        # Organic puff + multi-frequency folds on upper surface & side drape
        if nz > 0.15:
            puff = 0.018 * (1.0 - nx * nx * 0.7) * (1.0 - ny * ny * 0.5)
            wrinkle = (
                0.010 * math.sin(nx * 5.2 + ny * 3.1)
                + 0.007 * math.cos(ny * 7.5 - nx * 2.6)
                + 0.004 * math.sin(nx * 11.0 + ny * 8.5)
            )
            z += puff + wrinkle
        # Tuck bottom edge slightly inward and round corners
        if abs(nx) > 0.75:
            z -= 0.025 * (abs(nx) - 0.75) * 4.0 * max(0.0, nz)
        v.co = Vector((x, y, z))
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(center)
    obj.data.materials.append(mat)
    col.objects.link(obj)
    return obj


def export_collection_glb(col, filename):
    path = os.path.join(MODELS_DIR, filename)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in col.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path,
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
    print(f"Exported {filename}: {os.path.getsize(path)} bytes")


# ---------------------------------------------------------------------------
# Build all 11 room assets
# ---------------------------------------------------------------------------

def build_all():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.context.scene.collection

    # Textures
    tex_oak = make_wood_tex("WarmOakTex", (0.42, 0.25, 0.12), (0.64, 0.42, 0.22), seed=11)
    tex_espresso = make_wood_tex("EspressoTex", (0.06, 0.035, 0.025), (0.14, 0.085, 0.06), seed=19)
    tex_walnut = make_wood_tex("WalnutTex", (0.18, 0.10, 0.06), (0.34, 0.20, 0.12), seed=23)
    tex_sheet = make_sheet_tex()
    tex_chair_back = make_chair_back_tex()
    tex_purifier = make_purifier_tex()
    tex_sign = make_sign_tex()

    # Asset 1: BED (W=1.10, D=1.98, H=0.96; headboard +Y, foot -Y)
    c_bed = bpy.data.collections.new("Asset_Bed")
    root.children.link(c_bed)
    m_bed_frame = make_mat("BedFrame", (0.05, 0.055, 0.07), roughness=0.38, metallic=0.6)
    m_bed_slats = make_mat("BedHeadSlats", (0.45, 0.28, 0.14), roughness=0.45, image=tex_oak)
    m_sheet = make_mat("BedSheet", (0.92, 0.90, 0.88), roughness=0.88, image=tex_sheet)
    m_duvet = make_mat("BedDuvet", (0.48, 0.014, 0.025), roughness=0.85)
    m_throw = make_mat("BedThrow", (0.48, 0.18, 0.10), roughness=0.9)
    m_lumbar = make_mat("BedLumbar", (0.48, 0.18, 0.10), roughness=0.88)
    m_umb_dark = make_mat("UmbreonDark", (0.06, 0.065, 0.08), roughness=0.88)
    m_umb_gold = make_mat("UmbreonGold", (0.88, 0.65, 0.08), roughness=0.7)

    bw, bd, bh = 1.10, 1.98, 0.96
    frame_z = 0.27
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(c_bed, f"Bed_Leg_{sx}_{sy}", (sx * (bw / 2 - 0.025), sy * (bd / 2 - 0.025), frame_z * 0.45), (0.04, 0.04, frame_z * 0.9), m_bed_frame, bevel=0.004)
        add_box(c_bed, f"Bed_Post_{sx}", (sx * (bw / 2 - 0.022), bd / 2 - 0.022, bh / 2), (0.038, 0.038, bh), m_bed_frame, bevel=0.004)
    add_box(c_bed, "Bed_Platform", (0, 0, frame_z), (bw, bd, 0.05), m_bed_frame, bevel=0.006)
    add_box(c_bed, "Bed_HeadTopBar", (0, bd / 2 - 0.022, bh - 0.02), (bw, 0.038, 0.038), m_bed_frame, bevel=0.004)
    for s in range(5):
        add_box(c_bed, f"Bed_Slat_{s}", (0, bd / 2 - 0.022, bh * (0.43 + s * 0.115)), (bw - 0.07, 0.022, 0.052), m_bed_slats, bevel=0.004)

    mat_z = frame_z + 0.025 + 0.105
    add_box(c_bed, "Bed_Mattress", (0, -0.02, mat_z), (bw - 0.04, bd - 0.08, 0.21), m_sheet, bevel=0.035, smooth=True)
    # Patterned white pillow near headboard (+Y)
    add_box(c_bed, "Bed_Pillow", (0, bd / 2 - 0.24, mat_z + 0.135), (bw * 0.62, 0.36, 0.12), m_sheet, bevel=0.045, smooth=True)
    # Sculpted organically wrinkled comforter covering -Y lower 74% + sides & foot
    add_wrinkled_duvet(c_bed, "Bed_DuvetMain", (0, -bd * 0.12, mat_z + 0.04), (bw + 0.06, bd * 0.74, 0.24), m_duvet)
    add_wrinkled_duvet(c_bed, "Bed_DuvetLeftDrape", (-bw * 0.49, -bd * 0.13, mat_z - 0.035), (0.07, bd * 0.70, 0.22), m_duvet)
    add_wrinkled_duvet(c_bed, "Bed_DuvetRightDrape", (bw * 0.49, -bd * 0.13, mat_z - 0.035), (0.07, bd * 0.70, 0.22), m_duvet)
    add_wrinkled_duvet(c_bed, "Bed_DuvetFootDrape", (0, -bd * 0.49, mat_z - 0.04), (bw + 0.04, 0.09, 0.21), m_duvet)

    # Folded Throw Blanket & Accent Lumbar Pillow (named BedThrow/BedLumbar for runtime visibility/tint)
    add_wrinkled_duvet(c_bed, "BedThrow", (0, -bd * 0.28, mat_z + 0.165), (bw + 0.08, bd * 0.22, 0.055), m_throw)
    add_box(c_bed, "BedThrowLeft", (-bw * 0.51, -bd * 0.28, mat_z + 0.01), (0.05, bd * 0.20, 0.22), m_throw, bevel=0.016, smooth=True)
    add_box(c_bed, "BedThrowRight", (bw * 0.51, -bd * 0.28, mat_z + 0.01), (0.05, bd * 0.20, 0.22), m_throw, bevel=0.016, smooth=True)
    add_box(c_bed, "BedLumbar", (0, bd / 2 - 0.42, mat_z + 0.165), (bw * 0.38, 0.12, 0.16), m_lumbar, bevel=0.035, smooth=True)

    # Sleeping Umbreon Plushie on upper duvet (-X, +Y near pillow)
    uz = mat_z + 0.20
    add_sphere(c_bed, "Umbreon_Body", (-0.14, 0.32, uz), 0.10, (0.9, 1.35, 0.72), m_umb_dark)
    add_sphere(c_bed, "Umbreon_Head", (-0.14, 0.48, uz + 0.05), 0.078, (1.0, 1.0, 0.92), m_umb_dark)
    add_sphere(c_bed, "Umbreon_ForeheadRing", (-0.14, 0.54, uz + 0.075), 0.018, (1.0, 0.35, 1.0), m_umb_gold)
    for sx in (-1, 1):
        add_cyl(c_bed, f"Umbreon_Ear_{sx}", (-0.14 + sx * 0.058, 0.50, uz + 0.145), 0.022, 0.010, 0.15, m_umb_dark, segs=14, rot=(0.2, sx * 0.35, 0))
        add_cyl(c_bed, f"Umbreon_EarBand_{sx}", (-0.14 + sx * 0.068, 0.505, uz + 0.165), 0.019, 0.017, 0.028, m_umb_gold, segs=14, rot=(0.2, sx * 0.35, 0))
    add_cyl(c_bed, "Umbreon_Tail", (-0.22, 0.14, uz + 0.04), 0.024, 0.012, 0.18, m_umb_gold, segs=14, rot=(-0.7, -0.4, 0.4))

    export_collection_glb(c_bed, "sams-bed.glb")

    # Asset 2: SECRETLAB OMEGA CHAIR (W=0.64, D=0.64, H=1.18; back +Y, seat -Y)
    c_chair = bpy.data.collections.new("Asset_Chair")
    root.children.link(c_chair)
    m_leather = make_mat("ChairLeather", (0.045, 0.048, 0.058), roughness=0.58)
    m_chair_metal = make_mat("ChairMetal", (0.04, 0.042, 0.05), roughness=0.35, metallic=0.75)
    m_chair_stitch = make_mat("ChairStitch", (0.72, 0.20, 0.08), roughness=0.45)
    m_chair_back = make_mat("ChairBackLogo", (1.0, 1.0, 1.0), roughness=0.58, image=tex_chair_back)

    cw, cd, ch = 0.64, 0.64, 1.18
    add_cyl(c_chair, "Chair_Hub", (0, 0, 0.065), 0.036, 0.032, 0.075, m_chair_metal, segs=20)
    for i in range(5):
        a = (i * 2.0 * math.pi) / 5.0
        add_box(c_chair, f"Chair_StarLeg_{i}", (math.sin(a) * 0.15, math.cos(a) * 0.15, 0.05), (0.034, 0.30, 0.026), m_chair_metal, bevel=0.006, rot=(-0.08, 0, -a))
        add_cyl(c_chair, f"Chair_Wheel_{i}", (math.sin(a) * 0.28, math.cos(a) * 0.28, 0.025), 0.025, 0.025, 0.034, m_chair_metal, segs=16, rot=(0, math.pi / 2, -a))
    add_cyl(c_chair, "Chair_Piston", (0, 0, 0.26), 0.024, 0.024, 0.36, m_chair_metal, segs=20)
    add_box(c_chair, "Chair_TiltMech", (0, 0, 0.42), (0.16, 0.20, 0.055), m_chair_metal, bevel=0.006)

    seat_z = 0.475
    add_box(c_chair, "Chair_Seat", (0, -0.02, seat_z), (cw * 0.80, cd * 0.80, 0.095), m_leather, bevel=0.025, smooth=True)
    for sx in (-1, 1):
        add_box(c_chair, f"Chair_ThighBolster_{sx}", (sx * cw * 0.35, -0.03, seat_z + 0.04), (0.085, cd * 0.70, 0.095), m_leather, bevel=0.022, rot=(0, sx * 0.18, 0), smooth=True)
        add_box(c_chair, f"Chair_SeatPiping_{sx}", (sx * cw * 0.29, -0.02, seat_z + 0.052), (0.008, cd * 0.68, 0.008), m_chair_stitch)
        # 4D armrests
        add_box(c_chair, f"Chair_ArmPost_{sx}", (sx * cw * 0.43, -0.01, seat_z + 0.09), (0.032, 0.036, 0.18), m_chair_metal, bevel=0.004)
        add_box(c_chair, f"Chair_ArmPad_{sx}", (sx * cw * 0.44, -0.02, seat_z + 0.18), (0.088, 0.27, 0.032), m_chair_metal, bevel=0.012, smooth=True)
        # Shoulder bolsters on backrest
        add_box(c_chair, f"Chair_ShoulderBolster_{sx}", (sx * cw * 0.29, 0.18, seat_z + 0.36), (0.085, 0.10, ch * 0.48), m_leather, bevel=0.025, rot=(-0.08, 0, sx * 0.14), smooth=True)

    # Tall contoured backrest + crisp Secretlab OMEGA back emblem UV plane (+Y back)
    add_box(c_chair, "Chair_Backrest", (0, 0.21, seat_z + 0.37), (cw * 0.64, 0.09, ch * 0.60), m_leather, bevel=0.032, rot=(-0.08, 0, 0), smooth=True)
    back_mat_m = Euler((-0.08, 0, 0), "XYZ").to_matrix()
    back_off = Vector((0, 0.21, seat_z + 0.37)) + (back_mat_m @ Vector((0, 0.047, 0)))
    add_uv_plane(c_chair, "Chair_BackEmblem", back_off, cw * 0.52, ch * 0.50, m_chair_back, rot=(-0.08, 0, math.pi))

    export_collection_glb(c_chair, "sams-chair.glb")

    # Asset 3: HONEY-OAK NIGHTSTAND WITH SPINDLE LEGS + NALGENE + KLEENEX + PIGS (W=0.45, D=0.36, H=0.68)
    c_ns = bpy.data.collections.new("Asset_Nightstand")
    root.children.link(c_ns)
    m_ns_wood = make_mat("PrimaryWood", (0.48, 0.28, 0.13), roughness=0.42, image=tex_oak)
    m_ns_blanket = make_mat("NightstandBlanket", (0.26, 0.21, 0.18), roughness=0.94)
    m_nalgene = make_mat("NalgeneAmber", (0.85, 0.38, 0.02), roughness=0.14, alpha=0.72)
    m_plum = make_mat("NalgeneCap", (0.45, 0.08, 0.28), roughness=0.32)
    m_tissue_box = make_mat("KleenexBox", (0.86, 0.72, 0.28), roughness=0.55)
    m_white = make_mat("CleanWhite", (0.90, 0.90, 0.92), roughness=0.45)
    m_pig_pink = make_mat("PigPink", (0.94, 0.56, 0.62), roughness=0.38)
    m_yellow = make_mat("FlashlightYellow", (0.92, 0.72, 0.08), roughness=0.35)

    nw, nd, nh = 0.45, 0.36, 0.68
    z_prof = [0.0, 0.04, 0.06, 0.13, 0.16, 0.20, 0.38, 0.42, 0.45, 0.66]
    r_prof = [0.011, 0.015, 0.012, 0.019, 0.022, 0.014, 0.020, 0.022, 0.018, 0.020]
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_lathe_leg(c_ns, f"NS_Leg_{sx}_{sy}", (sx * (nw / 2 - 0.036), sy * (nd / 2 - 0.036)), z_prof, r_prof, m_ns_wood)
    add_box(c_ns, "NS_Top", (0, 0, nh - 0.014), (nw, nd, 0.028), m_ns_wood, bevel=0.005)
    add_box(c_ns, "NS_Case", (0, 0, nh * 0.72), (nw - 0.04, nd - 0.04, nh * 0.34), m_ns_wood, bevel=0.006)
    add_box(c_ns, "NS_DrawerFront", (0, -nd / 2 + 0.012, nh * 0.72), (nw - 0.09, 0.018, nh * 0.24), m_ns_wood, bevel=0.004)
    add_sphere(c_ns, "NS_Knob", (0, -nd / 2 - 0.008, nh * 0.72), 0.015, (1.0, 0.85, 1.0), m_ns_wood)
    add_box(c_ns, "NS_LowerShelf", (0, 0, nh * 0.22), (nw - 0.05, nd - 0.05, 0.024), m_ns_wood, bevel=0.004)
    add_box(c_ns, "NS_Blanket", (0, 0, nh * 0.295), (nw * 0.68, nd * 0.64, 0.11), m_ns_blanket, bevel=0.032, smooth=True)

    # Top items: Amber Nalgene, Kleenex box, MGC box, 3 pink pigs, mini yellow tube
    add_cyl(c_ns, "NS_NalgeneBody", (nw * 0.26, 0.06, nh + 0.085), 0.040, 0.040, 0.17, m_nalgene, segs=20)
    add_cyl(c_ns, "NS_NalgeneCap", (nw * 0.26, 0.06, nh + 0.18), 0.028, 0.028, 0.028, m_plum, segs=16)
    add_box(c_ns, "NS_TissueBox", (-nw * 0.22, -0.02, nh + 0.06), (0.11, 0.11, 0.12), m_tissue_box, bevel=0.005)
    add_box(c_ns, "NS_TissueSheet", (-nw * 0.22, -0.02, nh + 0.135), (0.045, 0.014, 0.045), m_white, bevel=0.003, rot=(0.15, 0, 0.2))
    add_box(c_ns, "NS_MgcBox", (0.02, -0.04, nh + 0.032), (0.065, 0.065, 0.064), m_white, bevel=0.003)
    for pi, (px, py) in enumerate([(-0.04, -0.10), (0.02, -0.11), (0.07, -0.08)]):
        add_sphere(c_ns, f"NS_Pig_{pi}", (px, py, nh + 0.015), 0.015, (1.1, 1.25, 0.9), m_pig_pink, segs=12, rings=8)
    add_cyl(c_ns, "NS_YellowTube", (0.12, -0.08, nh + 0.012), 0.010, 0.010, 0.085, m_yellow, segs=12, rot=(math.pi / 2, 0, 0.4))

    export_collection_glb(c_ns, "sams-nightstand.glb")

    # Asset 4: CLOSET 5-DRAWER DRESSER (W=0.58, D=0.48, H=1.13; drawers face -Y)
    c_dr = bpy.data.collections.new("Asset_Dresser")
    root.children.link(c_dr)
    m_dr_wood = make_mat("PrimaryWood", (0.12, 0.06, 0.045), roughness=0.40, image=tex_espresso)
    m_bronze = make_mat("AccentMat", (0.38, 0.28, 0.16), roughness=0.35, metallic=0.72)
    m_green = make_mat("PlantGreen", (0.14, 0.38, 0.18), roughness=0.65)

    dw, dd, dh = 0.58, 0.48, 1.13
    add_box(c_dr, "DR_Body", (0, 0.01, dh * 0.51), (dw, dd, dh * 0.86), m_dr_wood, bevel=0.008)
    add_box(c_dr, "DR_CrownTop", (0, 0, dh - 0.022), (dw + 0.04, dd + 0.04, 0.042), m_dr_wood, bevel=0.008)
    add_box(c_dr, "DR_PlinthBase", (0, 0, 0.045), (dw + 0.02, dd + 0.02, 0.09), m_dr_wood, bevel=0.006)
    for row in range(5):
        dy = dh * (0.17 + row * 0.17)
        add_box(c_dr, f"DR_DrawerPanel_{row}", (0, -dd / 2 + 0.005, dy), (dw - 0.075, 0.020, dh * 0.135), m_dr_wood, bevel=0.004)
        add_box(c_dr, f"DR_DrawerRecess_{row}", (0, -dd / 2 - 0.004, dy), (dw - 0.135, 0.012, dh * 0.095), m_dr_wood, bevel=0.003)
        if row == 4:
            add_sphere(c_dr, "DR_TopKnob", (0, -dd / 2 - 0.018, dy), 0.015, (1.0, 0.75, 1.0), m_bronze)
        else:
            add_box(c_dr, f"DR_Pull_{row}", (0, -dd / 2 - 0.016, dy), (0.115, 0.016, 0.012), m_bronze, bevel=0.003)
    # Clutter on top
    add_cyl(c_dr, "DR_Bottle1", (-0.15, -0.06, dh + 0.04), 0.020, 0.020, 0.08, m_nalgene, segs=12)
    add_cyl(c_dr, "DR_BottleCap1", (-0.15, -0.06, dh + 0.085), 0.022, 0.022, 0.014, m_white, segs=12)
    add_cyl(c_dr, "DR_BambooPot", (0.14, 0.04, dh + 0.045), 0.032, 0.028, 0.09, m_white, segs=14)
    add_sphere(c_dr, "DR_BambooLeaves", (0.14, 0.04, dh + 0.12), 0.055, (1.0, 1.0, 1.3), m_green)

    export_collection_glb(c_dr, "sams-dresser.glb")

    # Asset 5: DELONGHI PINGUINO PORTABLE AC (W=0.40, D=0.35, H=0.76; front -Y, hose +Y)
    c_ac = bpy.data.collections.new("Asset_AC")
    root.children.link(c_ac)
    m_ac_gloss = make_mat("ACGlossBlack", (0.022, 0.025, 0.032), roughness=0.14, metallic=0.18)
    m_ac_matte = make_mat("ACMatteDark", (0.045, 0.048, 0.06), roughness=0.55)
    m_sticky = make_mat("StickyPink", (0.94, 0.56, 0.68), roughness=0.7)
    m_hose = make_mat("ACHoseWhite", (0.78, 0.77, 0.75), roughness=0.55)

    aw, ad, ah = 0.40, 0.35, 0.76
    add_box(c_ac, "AC_Body", (0, 0, ah * 0.51), (aw, ad, ah * 0.94), m_ac_gloss, bevel=0.035, smooth=True)
    add_box(c_ac, "AC_TopLouver", (0, -ad * 0.22, ah * 0.91), (aw * 0.74, 0.06, 0.065), m_ac_matte, bevel=0.008, rot=(-0.45, 0, 0))
    add_box(c_ac, "AC_RearGrille", (0, ad / 2 - 0.005, ah * 0.32), (aw * 0.70, 0.02, ah * 0.42), m_ac_matte, bevel=0.004)
    add_box(c_ac, "AC_StickyNote", (-aw * 0.12, -ad / 2 - 0.003, ah * 0.66), (0.068, 0.004, 0.068), m_sticky, rot=(0, 0.08, 0))
    for fx in (-1, 1):
        for fy in (-1, 1):
            add_cyl(c_ac, f"AC_Caster_{fx}_{fy}", (fx * (aw * 0.34), fy * (ad * 0.32), 0.02), 0.022, 0.022, 0.03, m_ac_matte, segs=12)
    add_tube(c_ac, "AC_ExhaustHose", [(0, ad * 0.45, ah * 0.36), (0.04, ad * 0.75, ah * 0.38), (0.06, ad * 1.05, ah * 0.52)], 0.062, m_hose)

    export_collection_glb(c_ac, "sams-ac.glb")

    # Asset 6: LEVOIT AIR PURIFIER (W=0.24, D=0.24, H=0.42)
    c_pur = bpy.data.collections.new("Asset_Purifier")
    root.children.link(c_pur)
    m_pur_body = make_mat("PurifierBody", (0.92, 0.91, 0.89), roughness=0.42, image=tex_purifier)
    m_pur_top = make_mat("PurifierTop", (0.04, 0.045, 0.055), roughness=0.25)
    m_pur_led = make_mat("PurifierLED", (0.20, 0.68, 1.0), roughness=0.2, emission=(0.18, 0.64, 1.0), emission_strength=2.5)

    pw, ph = 0.24, 0.42
    add_cyl(c_pur, "Purifier_Shell", (0, 0, ph / 2), pw * 0.48, pw * 0.46, ph, m_pur_body, segs=28, bevel=0.008, cyl_uv=True)
    add_cyl(c_pur, "Purifier_TopDisc", (0, 0, ph + 0.002), pw * 0.34, pw * 0.34, 0.008, m_pur_top, segs=24)
    add_cyl(c_pur, "Purifier_LEDRing", (0, 0, ph + 0.006), pw * 0.22, pw * 0.22, 0.004, m_pur_led, segs=24)

    export_collection_glb(c_pur, "sams-purifier.glb")

    # Asset 7: BLACK BACKPACK + BLUE HYDRO FLASK (W=0.34, D=0.22, H=0.46; front -Y, straps +Y)
    c_bp = bpy.data.collections.new("Asset_Backpack")
    root.children.link(c_bp)
    m_bp_nylon = make_mat("BackpackNylon", (0.042, 0.045, 0.055), roughness=0.82)
    m_bp_bottle = make_mat("HydroFlaskBlue", (0.14, 0.42, 0.68), roughness=0.34, metallic=0.55)

    bpw, bpd, bph = 0.34, 0.22, 0.46
    add_box(c_bp, "BP_MainPack", (0, 0, bph * 0.47), (bpw * 0.94, bpd * 0.78, bph * 0.88), m_bp_nylon, bevel=0.045, smooth=True)
    add_box(c_bp, "BP_FrontPocket", (0, -bpd * 0.38, bph * 0.32), (bpw * 0.80, bpd * 0.30, bph * 0.50), m_bp_nylon, bevel=0.032, smooth=True)
    add_tube(c_bp, "BP_TopHandle", [(-0.04, 0.04, bph * 0.90), (0, 0.04, bph * 0.99), (0.04, 0.04, bph * 0.90)], 0.011, m_bp_nylon)
    for sx in (-1, 1):
        add_tube(c_bp, f"BP_Strap_{sx}", [(sx * 0.075, bpd * 0.35, bph * 0.80), (sx * 0.11, bpd * 0.52, bph * 0.48), (sx * 0.10, bpd * 0.34, bph * 0.14)], 0.016, m_bp_nylon)
    add_cyl(c_bp, "BP_BottleBody", (bpw * 0.54, 0, bph * 0.30), 0.038, 0.038, 0.21, m_bp_bottle, segs=18)
    add_cyl(c_bp, "BP_BottleCap", (bpw * 0.54, 0, bph * 0.42), 0.032, 0.032, 0.032, m_bp_nylon, segs=16)

    export_collection_glb(c_bp, "sams-backpack.glb")

    # Asset 8: SHELF / ACCENT LINEN LAMP WITH OAK BASE (W=0.14, D=0.14, H=0.30)
    c_lamp = bpy.data.collections.new("Asset_Lamp")
    root.children.link(c_lamp)
    m_lamp_base = make_mat("PrimaryWood", (0.58, 0.38, 0.20), roughness=0.45, image=tex_oak)
    m_lamp_shade = make_mat("LampShade", (0.98, 0.38, 0.62), roughness=0.62, emission=(0.98, 0.34, 0.58), emission_strength=1.9)

    lw, ld, lh = 0.14, 0.14, 0.30
    add_box(c_lamp, "Lamp_OakBase", (0, 0, 0.020), (lw * 0.82, ld * 0.82, 0.040), m_lamp_base, bevel=0.005)
    add_box(c_lamp, "Lamp_SwitchDot", (0, -ld * 0.415, 0.020), (0.018, 0.005, 0.012), m_ac_matte)
    add_box(c_lamp, "LampShade", (0, 0, lh * 0.56), (lw * 0.88, ld * 0.88, lh * 0.76), m_lamp_shade, bevel=0.012)

    export_collection_glb(c_lamp, "sams-lamp.glb")

    # Asset 9: STAMPED STEEL ROAD WORK AHEAD SIGN (W=1.18, D=0.04, H=1.18; face -Y, bottom Z=0)
    c_sign = bpy.data.collections.new("Asset_RoadSign")
    root.children.link(c_sign)
    m_galv = make_mat("SignAluminum", (0.62, 0.64, 0.68), roughness=0.32, metallic=0.85)
    m_sign_face = make_mat("SignFace", (1.0, 1.0, 1.0), roughness=0.28, metallic=0.15, image=tex_sign)

    sw, sh = 1.18, 1.18
    add_box(c_sign, "Sign_AluminumBack", (0, 0.004, sh / 2), (sw, 0.012, sh), m_galv, bevel=0.032)
    add_uv_plane(c_sign, "Sign_FrontOrange", (0, -0.005, sh / 2), sw - 0.02, sh - 0.02, m_sign_face)

    export_collection_glb(c_sign, "sams-roadsign.glb")

    # Asset 10: RECORD PLAYER CONSOLE / TURNTABLE (W=0.72, D=0.38, H=0.78; open front -Y)
    c_tt = bpy.data.collections.new("Asset_Turntable")
    root.children.link(c_tt)
    m_tt_wood = make_mat("PrimaryWood", (0.28, 0.16, 0.09), roughness=0.42, image=tex_walnut)
    m_tt_metal = make_mat("AccentMat", (0.05, 0.055, 0.068), roughness=0.32, metallic=0.72)
    m_tt_brass = make_mat("BrassAccent", (0.76, 0.58, 0.28), roughness=0.26, metallic=0.88)
    m_tt_glass = make_mat("TTAcrylicCover", (0.86, 0.92, 0.98), roughness=0.08, alpha=0.18)

    tw, td, th = 0.72, 0.38, 0.78
    leg_h, cab_h = 0.16, th - 0.16 - 0.12
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_cyl(c_tt, f"TT_Leg_{sx}_{sy}", (sx * (tw / 2 - 0.055), sy * (td / 2 - 0.055), leg_h / 2), 0.012, 0.020, leg_h, m_tt_metal, segs=14)
    add_box(c_tt, "TT_Bottom", (0, 0, leg_h + 0.015), (tw, td, 0.03), m_tt_wood, bevel=0.005)
    add_box(c_tt, "TT_Top", (0, 0, leg_h + cab_h - 0.015), (tw, td, 0.03), m_tt_wood, bevel=0.005)
    add_box(c_tt, "TT_SideL", (-tw / 2 + 0.015, 0, leg_h + cab_h / 2), (0.03, td, cab_h), m_tt_wood, bevel=0.004)
    add_box(c_tt, "TT_SideR", (tw / 2 - 0.015, 0, leg_h + cab_h / 2), (0.03, td, cab_h), m_tt_wood, bevel=0.004)
    add_box(c_tt, "TT_Back", (0, td / 2 - 0.012, leg_h + cab_h / 2), (tw - 0.04, 0.02, cab_h - 0.02), m_tt_wood)
    add_box(c_tt, "TT_Divider", (0, 0, leg_h + cab_h / 2), (0.022, td - 0.04, cab_h - 0.04), m_tt_wood)
    lp_cols = [(0.76, 0.22, 0.18), (0.18, 0.38, 0.56), (0.82, 0.58, 0.20), (0.24, 0.48, 0.36), (0.88, 0.84, 0.75), (0.42, 0.28, 0.52)]
    for i in range(10):
        add_box(c_tt, f"TT_Vinyl_{i}", (-tw * 0.42 + i * 0.032, -0.01, leg_h + cab_h * 0.46), (0.018, td * 0.80, cab_h * 0.80), make_mat(f"LP_{i}", lp_cols[i % 6], roughness=0.62), bevel=0.002)
    add_box(c_tt, "TT_InnerShelf", (tw * 0.24, 0, leg_h + cab_h * 0.45), (tw * 0.42, td * 0.84, 0.024), m_tt_wood)

    top_z = leg_h + cab_h
    add_box(c_tt, "TT_Plinth", (-0.04, 0, top_z + 0.028), (tw * 0.56, td * 0.78, 0.056), m_tt_wood, bevel=0.006)
    add_cyl(c_tt, "TT_Platter", (-0.07, 0, top_z + 0.064), td * 0.31, td * 0.31, 0.014, m_tt_metal, segs=32)
    add_cyl(c_tt, "TT_Label", (-0.07, 0, top_z + 0.073), 0.042, 0.042, 0.006, make_mat("VinylLabel", (0.88, 0.40, 0.18), roughness=0.45), segs=20)
    add_tube(c_tt, "TT_Tonearm", [(0.11, 0.08, top_z + 0.076), (0.11, -0.02, top_z + 0.076), (0.07, -0.09, top_z + 0.072)], 0.0045, m_tt_brass)
    add_box(c_tt, "TT_DustCover", (-0.04, 0, top_z + 0.088), (tw * 0.55, td * 0.76, 0.055), m_tt_glass, bevel=0.004)

    export_collection_glb(c_tt, "sams-turntable.glb")

    # Asset 11: LED COLLECTOR'S DISPLAY SHELF (W=0.64, D=0.36, H=1.86; open front -Y)
    c_ds = bpy.data.collections.new("Asset_DisplayShelf")
    root.children.link(c_ds)
    m_ds_wood = make_mat("PrimaryWood", (0.28, 0.16, 0.09), roughness=0.42, image=tex_walnut)
    m_ds_steel = make_mat("ShelfSteel", (0.04, 0.045, 0.055), roughness=0.36, metallic=0.72)
    m_ds_led = make_mat("ShelfLED", (1.0, 0.74, 0.44), roughness=0.25, emission=(1.0, 0.72, 0.40), emission_strength=2.4)
    m_orb = make_mat("CherenkovOrb", (0.18, 0.78, 1.0), roughness=0.16, emission=(0.08, 0.68, 1.0), emission_strength=3.0)

    sw2, sd2, sh2 = 0.64, 0.36, 1.86
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(c_ds, f"DS_Post_{sx}_{sy}", (sx * (sw2 / 2 - 0.014), sy * (sd2 / 2 - 0.014), sh2 / 2), (0.022, 0.022, sh2), m_ds_steel, bevel=0.003)
    tier_zs = [0.10, 0.46, 0.84, 1.22, sh2 - 0.14]
    for idx, tz in enumerate(tier_zs):
        add_box(c_ds, f"DS_Shelf_{idx}", (0, 0, tz), (sw2 - 0.02, sd2 - 0.02, 0.026), m_ds_wood, bevel=0.004)
        if idx >= 1:
            add_box(c_ds, f"DS_LED_{idx}", (0, sd2 * 0.32, tz - 0.017), (sw2 - 0.08, 0.014, 0.007), m_ds_led)
    add_box(c_ds, "DS_TopCap", (0, 0, sh2 - 0.015), (sw2 - 0.02, sd2 - 0.02, 0.026), m_ds_wood, bevel=0.004)

    # Curated sculpted collectibles across the 5 shelves
    add_box(c_ds, "DS_BinL", (-sw2 * 0.22, 0, tier_zs[0] + 0.13), (sw2 * 0.40, sd2 * 0.78, 0.24), make_mat("BinA", (0.14, 0.16, 0.20), roughness=0.88), bevel=0.015)
    add_box(c_ds, "DS_BinR", (sw2 * 0.22, 0, tier_zs[0] + 0.13), (sw2 * 0.40, sd2 * 0.78, 0.24), make_mat("BinB", (0.22, 0.25, 0.30), roughness=0.88), bevel=0.015)
    for b in range(5):
        add_box(c_ds, f"DS_Book_{b}", (-sw2 * 0.32 + b * 0.044, 0, tier_zs[1] + 0.125), (0.034, sd2 * 0.64, 0.22), make_mat(f"Bk_{b}", lp_cols[b], roughness=0.65), bevel=0.004)
    add_cyl(c_ds, "DS_Vase", (sw2 * 0.22, 0, tier_zs[1] + 0.11), 0.056, 0.036, 0.19, m_white, segs=18)

    # Tier 2: 2 sculpted F1 showcase cars on black plinths
    for ci, (cx, col_c) in enumerate([(-sw2 * 0.20, (0.08, 0.14, 0.32)), (sw2 * 0.20, (0.80, 0.10, 0.10))]):
        cz = tier_zs[2] + 0.015
        m_car = make_mat(f"DS_Car_{ci}", col_c, roughness=0.25, metallic=0.35)
        add_box(c_ds, f"DS_CarPlinth_{ci}", (cx, 0, cz + 0.01), (0.18, 0.09, 0.02), m_ds_steel, bevel=0.003)
        add_box(c_ds, f"DS_CarBody_{ci}", (cx, 0, cz + 0.034), (0.15, 0.054, 0.028), m_car, bevel=0.006)
        add_box(c_ds, f"DS_CarWing_{ci}", (cx - 0.068, 0, cz + 0.048), (0.018, 0.046, 0.008), m_ds_steel)

    # Tier 3: glowing Cherenkov atomic orb + plant
    add_cyl(c_ds, "DS_OrbStand", (-sw2 * 0.22, 0, tier_zs[3] + 0.025), 0.050, 0.040, 0.028, m_tt_brass, segs=16)
    add_sphere(c_ds, "DS_OrbCore", (-sw2 * 0.22, 0, tier_zs[3] + 0.09), 0.054, (1, 1, 1), m_orb, segs=20, rings=14)
    add_cyl(c_ds, "DS_MiniPot", (sw2 * 0.22, 0, tier_zs[3] + 0.055), 0.035, 0.045, 0.09, m_white, segs=16)
    add_sphere(c_ds, "DS_MiniPlant", (sw2 * 0.22, 0, tier_zs[3] + 0.13), 0.062, (1.1, 1.1, 0.85), m_green)

    # Tier 4: F1 helmet with tinted visor + leaning mini print
    m_helmet = make_mat("HelmetRed", (0.82, 0.12, 0.14), roughness=0.22, metallic=0.3)
    m_visor = make_mat("HelmetVisor", (0.05, 0.07, 0.12), roughness=0.08, metallic=0.85)
    add_sphere(c_ds, "DS_Helmet", (-sw2 * 0.16, 0.01, tier_zs[4] + 0.085), 0.074, (1.0, 1.08, 0.96), m_helmet, segs=20, rings=14)
    add_box(c_ds, "DS_HelmetVisor", (-sw2 * 0.16, -0.062, tier_zs[4] + 0.092), (0.095, 0.028, 0.036), m_visor, bevel=0.006)
    add_box(c_ds, "DS_MiniFrame", (sw2 * 0.18, 0.04, tier_zs[4] + 0.11), (0.14, 0.016, 0.18), m_ds_steel, bevel=0.003, rot=(-0.22, 0, 0))

    export_collection_glb(c_ds, "sams-display-shelf.glb")

    # -----------------------------------------------------------------------
    # Studio Contact Sheet Render (arrange all 11 models in 2 neat rows)
    # -----------------------------------------------------------------------
    placements = [
        (c_bed, (-2.3, 0.6, 0.0)),
        (c_chair, (-1.1, 0.4, 0.0)),
        (c_ns, (-0.35, 0.5, 0.0)),
        (c_dr, (0.45, 0.6, 0.0)),
        (c_tt, (1.28, 0.55, 0.0)),
        (c_ds, (2.15, 0.55, 0.0)),
        (c_ac, (-1.6, -1.0, 0.0)),
        (c_pur, (-0.95, -1.0, 0.0)),
        (c_bp, (-0.35, -1.0, 0.0)),
        (c_lamp, (0.25, -1.0, 0.0)),
        (c_sign, (3.25, 0.55, 0.0)),
    ]
    for col_item, offset in placements:
        ov = Vector(offset)
        for obj in col_item.objects:
            obj.location += ov

    c_studio = bpy.data.collections.new("PreviewStudio")
    root.children.link(c_studio)
    add_box(c_studio, "StudioFloor", (0, 0, -0.02), (10.0, 8.0, 0.04), make_mat("FloorBG", (0.18, 0.19, 0.22), roughness=0.85))

    def add_light(name, loc, rot, energy, size, color):
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name=name, object_data=ld)
        lo.location = Vector(loc)
        lo.rotation_euler = Euler(rot, "XYZ")
        c_studio.objects.link(lo)

    add_light("Key", (-2.0, -4.5, 4.2), (0.82, 0.05, -0.35), 950.0, 4.0, (1.0, 0.97, 0.92))
    add_light("Fill", (3.2, -3.5, 3.0), (0.85, 0.0, 0.55), 550.0, 4.0, (0.88, 0.94, 1.0))

    cam_d = bpy.data.cameras.new("ContactCam")
    cam_d.lens = 36.0
    cam_o = bpy.data.objects.new("ContactCam", cam_d)
    cam_pos = Vector((0.0, -5.6, 2.35))
    tgt = Vector((0.0, 0.0, 0.65))
    cam_o.location = cam_pos
    cam_o.rotation_euler = (tgt - cam_pos).normalized().to_track_quat("-Z", "Y").to_euler()
    c_studio.objects.link(cam_o)

    sc = bpy.context.scene
    sc.camera = cam_o
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 20
    sc.cycles.use_denoising = True
    sc.render.resolution_x = 1400
    sc.render.resolution_y = 850
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = PREVIEW_OUT

    print("Rendering contact-sheet preview to", PREVIEW_OUT)
    bpy.ops.render.render(write_still=True)

    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    print("Saved master asset scene to", BLEND_OUT)


if __name__ == "__main__":
    build_all()

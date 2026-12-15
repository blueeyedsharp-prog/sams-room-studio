"""Remodel Sam's Secretlab OMEGA Chair and Bed + Sleeping Umbreon Plushie in Blender 4.2+.

Outputs:
  /home/freeze/sams-room-studio/models/sams-chair.glb
  /home/freeze/sams-room-studio/models/sams-bed.glb
  /home/freeze/sams-room-studio/blender/sams-chair.blend
  /home/freeze/sams-room-studio/blender/sams-bed.blend
  /home/freeze/.gemini/antigravity-cli/brain/5710d3f0-72ab-4cea-ba20-64b1f67f38c2/scratch/chair-closeup.png
  /home/freeze/.gemini/antigravity-cli/brain/5710d3f0-72ab-4cea-ba20-64b1f67f38c2/scratch/bed-closeup.png
  /home/freeze/.gemini/antigravity-cli/brain/5710d3f0-72ab-4cea-ba20-64b1f67f38c2/scratch/umbreon-closeup.png

Coordinate conventions (Blender Z-up -> glTF Y-up via export_yup=True):
  X: width (+/- right/left)
  Y: depth (-Y = front / foot of bed, +Y = back / backrest / headboard)
  Z: height (Z = 0.0 floor)

Strict catalog.js contracts preserved:
  - sams-chair.glb: ~0.64 x 0.64 x 1.18 m
  - sams-bed.glb:   ~1.10 x 1.98 x 0.96 m
    Exact single-instance material names:
      BedDuvet, BedFrame, BedThrow, BedLumbar
"""

import math
import os
import bpy
import bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector

REPO_ROOT = "/home/freeze/sams-room-studio"
MODELS_DIR = os.path.join(REPO_ROOT, "models")
BLENDER_DIR = os.path.join(REPO_ROOT, "blender")
SCRATCH_DIR = "/home/freeze/.gemini/antigravity-cli/brain/5710d3f0-72ab-4cea-ba20-64b1f67f38c2/scratch"

os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(BLENDER_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Scene & Material Helpers
# ---------------------------------------------------------------------------

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    return scene


def get_or_create_collection(name, parent=None):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def link_object(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)
    return obj


def hex_to_rgba(hex_str, alpha=1.0):
    s = hex_str.lstrip("#")
    r = int(s[0:2], 16) / 255.0
    g = int(s[2:4], 16) / 255.0
    b = int(s[4:6], 16) / 255.0
    return (pow(r, 2.2), pow(g, 2.2), pow(b, 2.2), alpha)


def make_mat(name, hex_color, roughness=0.5, metallic=0.0, specular=0.35, sheen=0.0, sheen_hex=None):
    if name in bpy.data.materials:
        bpy.data.materials.remove(bpy.data.materials[name], do_unlink=True)
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_to_rgba(hex_color)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = specular
    if sheen > 0.0 and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
        if sheen_hex and "Sheen Tint" in bsdf.inputs:
            bsdf.inputs["Sheen Tint"].default_value = hex_to_rgba(sheen_hex)
    return mat


def make_textured_mat(name, img, roughness=0.55, metallic=0.0, specular=0.35, tex_scale=(1.0, 1.0)):
    if name in bpy.data.materials:
        bpy.data.materials.remove(bpy.data.materials[name], do_unlink=True)
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = specular

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    if tex_scale != (1.0, 1.0):
        tc = nt.nodes.new("ShaderNodeTexCoord")
        mp = nt.nodes.new("ShaderNodeMapping")
        mp.inputs["Scale"].default_value = (tex_scale[0], tex_scale[1], 1.0)
        nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
        nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def image_from_numpy(name, rgba_float):
    h, w, _ = rgba_float.shape
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name], do_unlink=True)
    img = bpy.data.images.new(name, width=w, height=h, alpha=True)
    flipped = np.flipud(rgba_float).astype(np.float32)
    img.pixels.foreach_set(flipped.ravel())
    img.pack()
    return img


# ---------------------------------------------------------------------------
# Procedural Reference Textures (Compact 256x256)
# ---------------------------------------------------------------------------

def generate_oak_image():
    w, h = 256, 256
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u, v = x / w, y / h
    grain = (
        0.55 * np.sin((v * 22.0 + 0.35 * np.sin(u * 9.0)) * np.pi)
        + 0.3 * np.sin((v * 47.0 + 0.15 * np.cos(u * 17.0)) * np.pi)
        + 0.15 * np.sin((u * 80.0 + v * 6.0) * np.pi)
    )
    rng = np.random.default_rng(42)
    speck = (rng.random((h, w)).astype(np.float32) - 0.5) * 0.08
    t = np.clip(0.5 + 0.24 * grain + speck, 0.0, 1.0)
    r = 0.34 + 0.19 * t
    g = 0.19 + 0.13 * t
    b = 0.08 + 0.06 * t
    rgba = np.stack([r, g, b, np.ones_like(r)], axis=-1)
    return image_from_numpy("oak_slat_tex", rgba)


def generate_arrow_sheet_image():
    w, h = 256, 256
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[..., 0] = 0.88
    rgba[..., 1] = 0.87
    rgba[..., 2] = 0.84
    rng = np.random.default_rng(17)
    for _ in range(95):
        cx = int(rng.integers(14, w - 14))
        cy = int(rng.integers(14, h - 14))
        ang = float(rng.uniform(0, 2 * math.pi))
        dx, dy = math.cos(ang), math.sin(ang)
        px, py = -dy, dx
        for s in np.linspace(-6.0, 6.0, 16):
            ix, iy = int(round(cx + s * dx)), int(round(cy + s * dy))
            if 0 <= ix < w and 0 <= iy < h:
                rgba[iy, ix, :3] = (0.34, 0.35, 0.39)
        for s in np.linspace(1.5, 5.5, 8):
            for sign in (-1.0, 1.0):
                ix = int(round(cx + (6.0 - s * 0.7) * dx + sign * s * 0.55 * px))
                iy = int(round(cy + (6.0 - s * 0.7) * dy + sign * s * 0.55 * py))
                if 0 <= ix < w and 0 <= iy < h:
                    rgba[iy, ix, :3] = (0.34, 0.35, 0.39)
    return image_from_numpy("arrow_sheet_tex", rgba)


def generate_chair_leather_image():
    """Deep jet-black matte PU leather grain matching Secretlab OMEGA Stealth."""
    w, h = 256, 256
    rng = np.random.default_rng(7)
    noise = rng.normal(0.0, 0.003, (h, w)).astype(np.float32)
    base = np.clip(0.0065 + noise, 0.003, 0.012)
    rgba = np.stack([base, base * 1.02, base * 1.12, np.ones_like(base)], axis=-1)
    return image_from_numpy("chair_leather_tex", rgba)


# ---------------------------------------------------------------------------
# Mesh & Lofting Primitives (Capped Organic Shapes — Zero Open Pipe Ends)
# ---------------------------------------------------------------------------

def finalize_mesh_obj(name, bm, mats, col, smooth=True, subsurf_levels=0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for poly in mesh.polygons:
            poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    if mats is not None:
        if isinstance(mats, (list, tuple)):
            for m in mats:
                obj.data.materials.append(m)
        else:
            obj.data.materials.append(mats)
    link_object(obj, col)
    if subsurf_levels > 0:
        mod = obj.modifiers.new("Subsurf", "SUBSURF")
        mod.levels = subsurf_levels
        mod.render_levels = subsurf_levels
    return obj


def set_planar_uv(bm, scale=1.0, axis="xy"):
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        for loop in face.loops:
            co = loop.vert.co
            if axis == "xy":
                loop[uv_layer].uv = (co.x * scale + 0.5, co.y * scale + 0.5)
            elif axis == "xz":
                loop[uv_layer].uv = (co.x * scale + 0.5, co.z * scale + 0.5)


def make_curve_tube(name, points, radii, mat, col, cyclic=False, bevel_res=3, res_u=12):
    curve_data = bpy.data.curves.new(name=name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = res_u
    curve_data.bevel_depth = 1.0
    curve_data.bevel_resolution = bevel_res
    curve_data.use_fill_caps = not cyclic

    spline = curve_data.splines.new("NURBS")
    spline.points.add(len(points) - 1)
    for i, (pt, rad) in enumerate(zip(points, radii)):
        spline.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        spline.points[i].radius = rad
    if cyclic:
        spline.use_cyclic_u = True
    else:
        spline.use_endpoint_u = True

    cobj = bpy.data.objects.new(name, curve_data)
    link_object(cobj, col)

    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = cobj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(eval_obj)
    mesh.name = name + "_Mesh"
    for poly in mesh.polygons:
        poly.use_smooth = True

    bpy.data.objects.remove(cobj, do_unlink=True)
    bpy.data.curves.remove(curve_data, do_unlink=True)

    obj = bpy.data.objects.new(name, mesh)
    if mat is not None:
        obj.data.materials.append(mat)
    link_object(obj, col)
    return obj


def _ring_center(ring):
    c = Vector((0.0, 0.0, 0.0))
    for p in ring:
        c += Vector(p)
    return c / len(ring)


def make_loft_closed_rings(name, rings, mats, col, cap_dome=True, ring_mat_indices=None, smooth=True, subsurf_levels=1):
    """Loft closed rings with rounded hemispherical dome caps and optional multi-material rings."""
    bm = bmesh.new()
    work_rings = list(rings)

    if cap_dome and len(rings) >= 2:
        # Prepend 2 smoothly shrinking dome rings at start
        r0 = [Vector(p) for p in rings[0]]
        r1 = [Vector(p) for p in rings[1]]
        c0 = _ring_center(r0)
        n0 = (c0 - _ring_center(r1)).normalized()
        avg_rad0 = sum((p - c0).length for p in r0) / len(r0)
        cap_a0 = [tuple(c0 + (p - c0) * 0.72 + n0 * (avg_rad0 * 0.14)) for p in r0]
        cap_b0 = [tuple(c0 + (p - c0) * 0.34 + n0 * (avg_rad0 * 0.24)) for p in r0]

        # Append 2 smoothly shrinking dome rings at end
        re = [Vector(p) for p in rings[-1]]
        rp = [Vector(p) for p in rings[-2]]
        ce = _ring_center(re)
        ne = (ce - _ring_center(rp)).normalized()
        avg_rade = sum((p - ce).length for p in re) / len(re)
        cap_ae = [tuple(ce + (p - ce) * 0.72 + ne * (avg_rade * 0.14)) for p in re]
        cap_be = [tuple(ce + (p - ce) * 0.34 + ne * (avg_rade * 0.24)) for p in re]

        work_rings = [cap_b0, cap_a0] + work_rings + [cap_ae, cap_be]
        if ring_mat_indices is not None:
            ring_mat_indices = [0, 0] + list(ring_mat_indices) + [0, 0]

    n_rings = len(work_rings)
    n_pts = len(work_rings[0])
    vert_rings = [[bm.verts.new(p) for p in ring] for ring in work_rings]

    for i in range(n_rings - 1):
        r0 = vert_rings[i]
        r1 = vert_rings[i + 1]
        m_idx = ring_mat_indices[i] if ring_mat_indices is not None else 0
        for j in range(n_pts):
            jn = (j + 1) % n_pts
            f = bm.faces.new((r0[j], r0[jn], r1[jn], r1[j]))
            f.material_index = m_idx

    # Final tiny apex fan at start & end
    c0 = _ring_center([v.co for v in vert_rings[0]])
    c1 = _ring_center([v.co for v in vert_rings[1]])
    n0 = (c0 - c1).normalized()
    v_start = bm.verts.new(c0 + n0 * 0.002)
    m_start = ring_mat_indices[0] if ring_mat_indices is not None else 0
    for j in range(n_pts):
        jn = (j + 1) % n_pts
        f = bm.faces.new((vert_rings[0][jn], vert_rings[0][j], v_start))
        f.material_index = m_start

    ce = _ring_center([v.co for v in vert_rings[-1]])
    cp = _ring_center([v.co for v in vert_rings[-2]])
    ne = (ce - cp).normalized()
    v_end = bm.verts.new(ce + ne * 0.002)
    m_end = ring_mat_indices[-1] if ring_mat_indices is not None else 0
    for j in range(n_pts):
        jn = (j + 1) % n_pts
        f = bm.faces.new((vert_rings[-1][j], vert_rings[-1][jn], v_end))
        f.material_index = m_end

    set_planar_uv(bm, scale=1.4)
    return finalize_mesh_obj(name, bm, mats, col, smooth=smooth, subsurf_levels=subsurf_levels)


def make_swept_limb(name, spine_pts, radii_xy, mats, col, n_circle=16, band_range=None, smooth=True, subsurf_levels=1):
    """Sweep a smooth capped organic limb along spine_pts; band_range=(i0, i1) assigns mat 1 cleanly."""
    pts = [Vector(p) for p in spine_pts]
    n = len(pts)
    rings = []
    mat_indices = []
    up_fallback = Vector((0.0, 0.0, 1.0))

    prev_x = None
    for i in range(n):
        if i == 0:
            tang = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            tang = (pts[-1] - pts[-2]).normalized()
        else:
            tang = (pts[i + 1] - pts[i - 1]).normalized()

        if prev_x is None:
            ref = up_fallback if abs(tang.dot(up_fallback)) < 0.9 else Vector((1.0, 0.0, 0.0))
            bx = tang.cross(ref).normalized()
        else:
            # Parallel transport frame to prevent twisting
            bx = (prev_x - tang * prev_x.dot(tang)).normalized()
        prev_x = bx
        by = tang.cross(bx).normalized()

        rx, ry = radii_xy[i]
        in_band = band_range is not None and (band_range[0] <= i <= band_range[1])
        boost = 1.045 if in_band else 1.0
        ring = []
        for j in range(n_circle):
            th = 2.0 * math.pi * j / n_circle
            p = pts[i] + bx * (rx * boost * math.cos(th)) + by * (ry * boost * math.sin(th))
            ring.append(tuple(p))
        rings.append(ring)
        mat_indices.append(1 if (band_range is not None and band_range[0] <= i < band_range[1]) else 0)

    return make_loft_closed_rings(
        name, rings, mats, col, cap_dome=True, ring_mat_indices=mat_indices, smooth=smooth, subsurf_levels=subsurf_levels
    )


def make_rounded_cushion(name, size_x, size_y, size_z, nx=20, ny=16, corner_round=0.28,
                         crown=0.015, dimple=0.0, mat=None, col=None, subsurf=2, uv_scale=1.5):
    """Build a genuine soft rounded elliptical pillow (no spiky pinched corner tabs!)."""
    bm = bmesh.new()
    top_grid, bot_grid = [], []
    hx, hy, hz = size_x * 0.5, size_y * 0.5, size_z * 0.5

    for iy in range(ny + 1):
        v = -1.0 + 2.0 * iy / ny
        t_row, b_row = [], []
        for ix in range(nx + 1):
            u = -1.0 + 2.0 * ix / nx
            # Soft squircle outline rounding corners smoothly without protruding tips
            r_sq = u * u + v * v
            corner_squeeze = 1.0 - corner_round * (u * u * v * v)
            xu = u * hx * corner_squeeze
            yv = v * hy * corner_squeeze

            edge_x = max(0.0, 1.0 - u * u)
            edge_y = max(0.0, 1.0 - v * v)
            dome = math.sqrt(edge_x * edge_y) ** 0.85
            pz = (hz + crown * (dome ** 1.3)) * dome
            if dimple != 0.0:
                pz -= dimple * math.exp(-3.5 * r_sq)
            pz = max(0.003, pz)

            t_row.append(bm.verts.new((xu, yv, pz)))
            b_row.append(bm.verts.new((xu, yv, -pz * 0.82)))
        top_grid.append(t_row)
        bot_grid.append(b_row)

    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((top_grid[iy][ix], top_grid[iy][ix + 1],
                          top_grid[iy + 1][ix + 1], top_grid[iy + 1][ix]))
            bm.faces.new((bot_grid[iy][ix], bot_grid[iy + 1][ix],
                          bot_grid[iy + 1][ix + 1], bot_grid[iy][ix + 1]))

    for ix in range(nx):
        bm.faces.new((bot_grid[0][ix], bot_grid[0][ix + 1], top_grid[0][ix + 1], top_grid[0][ix]))
        bm.faces.new((top_grid[ny][ix], top_grid[ny][ix + 1], bot_grid[ny][ix + 1], bot_grid[ny][ix]))
    for iy in range(ny):
        bm.faces.new((top_grid[iy][0], top_grid[iy + 1][0], bot_grid[iy + 1][0], bot_grid[iy][0]))
        bm.faces.new((bot_grid[iy][nx], bot_grid[iy + 1][nx], top_grid[iy + 1][nx], top_grid[iy][nx]))

    set_planar_uv(bm, scale=uv_scale)
    return finalize_mesh_obj(name, bm, mat, col, smooth=True, subsurf_levels=subsurf)


def make_beveled_box(name, size_x, size_y, size_z, bevel_width=0.008, segments=3, mat=None, col=None, uv_scale=1.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(size_x, size_y, size_z), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel_width, segments=segments, affect="EDGES", clamp_overlap=True)
    set_planar_uv(bm, scale=uv_scale)
    return finalize_mesh_obj(name, bm, mat, col, smooth=True, subsurf_levels=0)


# ---------------------------------------------------------------------------
# 1. REMODELED SECRETLAB OMEGA STEALTH CHAIR (0.64 x 0.64 x 1.18 m)
# ---------------------------------------------------------------------------

def build_secretlab_omega_chair():
    col = get_or_create_collection("Asset_Chair")

    leather_img = generate_chair_leather_image()
    mat_leather = make_textured_mat("ChairLeather", leather_img, roughness=0.52, metallic=0.0, specular=0.22, tex_scale=(3.0, 3.0))
    mat_suede = make_mat("ChairVelour", "#13151a", roughness=0.86, specular=0.14)
    mat_piping = make_mat("ChairOrangePiping", "#cf4217", roughness=0.45, metallic=0.04, specular=0.30)
    mat_metal = make_mat("ChairAluminum", "#15181e", roughness=0.30, metallic=0.82)
    mat_steel = make_mat("ChairChromeSteel", "#282c36", roughness=0.24, metallic=0.90)
    mat_plastic = make_mat("ChairMoldedPlastic", "#0d0f13", roughness=0.42, metallic=0.04, specular=0.28)
    mat_gold = make_mat("ChairGoldEmblem", "#d4a135", roughness=0.26, metallic=0.86)

    # --- A. 5-Spoke Arched Aluminum Wheelbase + Dual-Wheel Casters (Z = 0..0.145) ---
    hub_bm = bmesh.new()
    bmesh.ops.create_cone(hub_bm, cap_ends=True, cap_tris=False, segments=32, radius1=0.048, radius2=0.036, depth=0.068)
    bmesh.ops.translate(hub_bm, verts=hub_bm.verts, vec=(0, 0, 0.128))
    finalize_mesh_obj("ChairHubCollar", hub_bm, mat_metal, col, smooth=True)

    wheel_radius = 0.030
    wheel_z = wheel_radius
    spoke_R = 0.275
    for k in range(5):
        ang = math.radians(k * 72.0 + 18.0)
        ca, sa = math.cos(ang), math.sin(ang)

        rings = []
        n_ring = 10
        for si in range(9):
            t = si / 8.0
            r = 0.040 + t * (spoke_R - 0.040)
            zc = 0.134 - 0.046 * (t ** 1.15) + 0.008 * math.sin(t * math.pi)
            hw = 0.022 - 0.008 * t
            hh = 0.017 - 0.005 * t
            pts = []
            for j in range(n_ring):
                th = 2.0 * math.pi * j / n_ring
                lx = hw * math.cos(th)
                lz = hh * math.sin(th)
                if lz > 0:
                    lz *= 0.88
                pts.append((r * ca - lx * sa, r * sa + lx * ca, zc + lz))
            rings.append(pts)
        make_loft_closed_rings(f"ChairLeg_{k}", rings, mat_metal, col, cap_dome=True, subsurf_levels=1)

        sock_bm = bmesh.new()
        bmesh.ops.create_cone(sock_bm, cap_ends=True, cap_tris=False, segments=20, radius1=0.015, radius2=0.016, depth=0.024)
        bmesh.ops.translate(sock_bm, verts=sock_bm.verts, vec=(spoke_R * ca, spoke_R * sa, 0.080))
        finalize_mesh_obj(f"CasterSocket_{k}", sock_bm, mat_metal, col, smooth=True)

        cx = (spoke_R + 0.012) * ca
        cy = (spoke_R + 0.012) * sa
        fork = make_beveled_box(f"CasterFork_{k}", 0.042, 0.036, 0.034, bevel_width=0.006, segments=2, mat=mat_plastic, col=col)
        fork.location = (cx, cy, wheel_z + 0.022)
        fork.rotation_euler = (0.0, 0.0, ang)

        for side in (-0.018, 0.018):
            w_bm = bmesh.new()
            bmesh.ops.create_cone(w_bm, cap_ends=True, cap_tris=False, segments=24, radius1=wheel_radius, radius2=wheel_radius, depth=0.012)
            bmesh.ops.rotate(w_bm, verts=w_bm.verts, cent=(0, 0, 0), matrix=Euler((0.0, math.pi / 2.0, ang)).to_matrix())
            bmesh.ops.translate(w_bm, verts=w_bm.verts, vec=(cx - side * sa, cy + side * ca, wheel_z))
            bmesh.ops.bevel(w_bm, geom=list(w_bm.edges), offset=0.0025, segments=2, affect="EDGES", clamp_overlap=True)
            finalize_mesh_obj(f"CasterWheel_{k}_{'L' if side < 0 else 'R'}", w_bm, mat_plastic, col, smooth=True)

    # --- B. Hydraulic Cylinder & Tilt Mechanism ---
    cyl_bm = bmesh.new()
    bmesh.ops.create_cone(cyl_bm, cap_ends=True, cap_tris=False, segments=24, radius1=0.025, radius2=0.025, depth=0.17)
    bmesh.ops.translate(cyl_bm, verts=cyl_bm.verts, vec=(0, 0, 0.225))
    finalize_mesh_obj("GasCylinderLower", cyl_bm, mat_plastic, col, smooth=True)

    piston_bm = bmesh.new()
    bmesh.ops.create_cone(piston_bm, cap_ends=True, cap_tris=False, segments=24, radius1=0.016, radius2=0.016, depth=0.14)
    bmesh.ops.translate(piston_bm, verts=piston_bm.verts, vec=(0, 0, 0.345))
    finalize_mesh_obj("GasPiston", piston_bm, mat_steel, col, smooth=True)

    tilt_box = make_beveled_box("TiltMechanismBox", 0.17, 0.20, 0.052, bevel_width=0.008, segments=2, mat=mat_metal, col=col)
    tilt_box.location = (0.0, 0.02, 0.415)

    knob_bm = bmesh.new()
    bmesh.ops.create_cone(knob_bm, cap_ends=True, cap_tris=False, segments=18, radius1=0.022, radius2=0.018, depth=0.045)
    bmesh.ops.translate(knob_bm, verts=knob_bm.verts, vec=(0.0, -0.055, 0.372))
    finalize_mesh_obj("TiltTensionKnob", knob_bm, mat_plastic, col, smooth=True)

    for side, sx in (("R", 1.0), ("L", -1.0)):
        make_curve_tube(
            f"TiltRod_{side}",
            [(sx * 0.075, 0.02, 0.405), (sx * 0.18, 0.02, 0.398), (sx * 0.245, -0.01, 0.392)],
            [0.0045, 0.0045, 0.0045],
            mat_steel, col, res_u=10
        )
        paddle = make_beveled_box(f"TiltPaddle_{side}", 0.048, 0.072, 0.012, bevel_width=0.004, segments=2, mat=mat_plastic, col=col)
        paddle.location = (sx * 0.255, -0.015, 0.390)

    # --- C. Contoured Bucket Seat Cushion (exact analytical top surface for unbroken piping!) ---
    def seat_top_z(u, v):
        ax = abs(u)
        base_z = 0.466 - 0.010 * v
        if v < -0.72:
            base_z -= 0.022 * (((-0.72 - v) / 0.28) ** 1.7)
        bolster_mask = math.exp(-1.1 * (v * v))
        if ax > 0.54:
            bt = (ax - 0.54) / 0.46
            bolster_h = 0.052 * math.sin(bt * math.pi * 0.78) * (0.45 + 0.55 * bolster_mask)
        else:
            bolster_h = 0.0
        pan_dip = -0.011 * max(0.0, 1.0 - (ax / 0.55) ** 2) * (1.0 - 0.35 * v * v)
        edge_soft = max(0.25, 1.0 - 0.22 * (u ** 8) - 0.25 * (v ** 8))
        return base_z + (0.022 + bolster_h + pan_dip) * edge_soft

    seat_bm = bmesh.new()
    nu_s, nv_s = 22, 18
    top_s, bot_s = [], []
    for iv in range(nv_s + 1):
        v = -1.0 + 2.0 * iv / nv_s
        y = -0.245 + (v + 1.0) * 0.240
        half_w = 0.262 - 0.024 * max(0.0, v)
        base_z = 0.466 - 0.010 * v
        if v < -0.72:
            base_z -= 0.022 * (((-0.72 - v) / 0.28) ** 1.7)
        t_row, b_row = [], []
        for iu in range(nu_s + 1):
            u = -1.0 + 2.0 * iu / nu_s
            x = u * half_w
            z_top = seat_top_z(u, v)
            z_bot = base_z - 0.036 * max(0.35, 1.0 - 0.30 * (u ** 6) - 0.30 * (v ** 6))
            t_row.append(seat_bm.verts.new((x, y, z_top)))
            b_row.append(seat_bm.verts.new((x, y, z_bot)))
        top_s.append(t_row)
        bot_s.append(b_row)

    for iv in range(nv_s):
        for iu in range(nu_s):
            seat_bm.faces.new((top_s[iv][iu], top_s[iv][iu + 1], top_s[iv + 1][iu + 1], top_s[iv + 1][iu]))
            seat_bm.faces.new((bot_s[iv][iu], bot_s[iv + 1][iu], bot_s[iv + 1][iu + 1], bot_s[iv][iu + 1]))
    for iu in range(nu_s):
        seat_bm.faces.new((bot_s[0][iu], bot_s[0][iu + 1], top_s[0][iu + 1], top_s[0][iu]))
        seat_bm.faces.new((top_s[nv_s][iu], top_s[nv_s][iu + 1], bot_s[nv_s][iu + 1], bot_s[nv_s][iu]))
    for iv in range(nv_s):
        seat_bm.faces.new((top_s[iv][0], top_s[iv + 1][0], bot_s[iv + 1][0], bot_s[iv][0]))
        seat_bm.faces.new((bot_s[iv][nu_s], bot_s[iv + 1][nu_s], top_s[iv + 1][nu_s], top_s[iv][nu_s]))

    set_planar_uv(seat_bm, scale=1.8)
    finalize_mesh_obj("SeatCushion", seat_bm, mat_leather, col, smooth=True, subsurf_levels=1)

    # Unbroken Seat Double Piping (hugging exact seat_top_z + 0.0028m!)
    for side, sx in (("R", 1.0), ("L", -1.0)):
        for seam_name, u_val, rad in (("Inner", sx * 0.54, 0.0034), ("Outer", sx * 0.90, 0.0032)):
            pts = []
            for i in range(15):
                v = -0.86 + 1.70 * (i / 14.0)
                y = -0.245 + (v + 1.0) * 0.240
                hw = 0.262 - 0.024 * max(0.0, v)
                pts.append((u_val * hw, y, seat_top_z(u_val, v) + 0.0028))
            make_curve_tube(f"SeatPiping{seam_name}_{side}", pts, [rad] * len(pts), mat_piping, col, res_u=12)

    # --- D. Flush Angled Side Recline Hinge Covers ---
    for side, sx in (("R", 1.0), ("L", -1.0)):
        cover = make_beveled_box(f"ReclineCover_{side}", 0.026, 0.13, 0.125, bevel_width=0.010, segments=3, mat=mat_plastic, col=col)
        cover.location = (sx * 0.250, 0.188, 0.505)
        cover.rotation_euler = (math.radians(-14.0), 0.0, sx * math.radians(4.0))
    make_curve_tube(
        "ReclineLeverShaft",
        [(0.258, 0.170, 0.475), (0.278, 0.120, 0.495), (0.282, 0.062, 0.510)],
        [0.0055, 0.0055, 0.007],
        mat_steel, col, res_u=10
    )
    lever_grip = make_beveled_box("ReclineLeverGrip", 0.022, 0.062, 0.016, bevel_width=0.005, segments=2, mat=mat_plastic, col=col)
    lever_grip.location = (0.282, 0.050, 0.514)
    lever_grip.rotation_euler = (math.radians(-14.0), 0.0, 0.0)

    # --- E. Contoured Winged Racing Backrest + Velour Head Pillow (Z = 0.465..1.18 m) ---
    recline_rad = math.radians(7.0)
    z0_back = 0.468
    z1_back = 1.180

    def back_profile(t):
        if t < 0.66:
            hw = 0.240 - 0.024 * math.sin(t / 0.66 * math.pi) + 0.036 * ((t / 0.66) ** 1.6)
            wing = 0.048 + 0.026 * math.sin(t / 0.66 * math.pi * 0.9)
        else:
            u = (t - 0.66) / 0.34
            s = 0.5 - 0.5 * math.cos(u * math.pi)
            hw = 0.274 * (1.0 - s * 0.62) + 0.112 * s
            if u > 0.74:
                crown_u = (u - 0.74) / 0.26
                hw *= math.sqrt(max(0.18, 1.0 - 0.68 * (crown_u ** 2)))
            wing = 0.056 * (1.0 - 0.80 * s)

        thick = 0.074 * (1.0 - 0.28 * (t ** 1.4))
        if t > 0.90:
            thick *= max(0.45, math.cos((t - 0.90) / 0.10 * math.pi * 0.42))
        return hw, wing, thick

    def front_y_offset(u, t, wing):
        ax = abs(u)
        lumbar = 0.020 * math.exp(-((t - 0.26) / 0.15) ** 2)
        if ax < 0.56:
            return -0.022 + 0.012 * (ax / 0.56) ** 2 - lumbar * (1.0 - (ax / 0.56) ** 2)
        wt = (ax - 0.56) / 0.44
        yo = -0.010 - wing * math.sin(wt * math.pi * 0.72)
        if wt > 0.85:
            yo += 0.016 * ((wt - 0.85) / 0.15) ** 1.6
        return yo

    back_rings = []
    n_stations = 16
    n_ring_pts = 28
    piping_L_pts, piping_R_pts = [], []
    piping_outer_L, piping_outer_R = [], []

    for si in range(n_stations):
        t = si / (n_stations - 1)
        z = z0_back + t * (z1_back - z0_back)
        yc = 0.192 + (z - z0_back) * math.tan(recline_rad)
        hw, wing, thick = back_profile(t)

        pts = []
        for j in range(n_ring_pts):
            if j <= 14:
                u = -1.0 + 2.0 * (j / 14.0)
                x = u * hw
                y_loc = front_y_offset(u, t, wing)
            else:
                u = 1.0 - 2.0 * ((j - 14) / 14.0)
                x = u * hw
                ax = abs(u)
                y_loc = thick * (0.65 + 0.35 * (1.0 - ax * ax)) - wing * 0.35 * max(0.0, (ax - 0.65) / 0.35) ** 1.5
            pts.append((x, yc + y_loc, z))
        back_rings.append(pts)

        # Unbroken piping pushed proud by 3mm outside front_y_offset!
        if 0.04 <= t <= 0.85:
            y_in = yc + front_y_offset(0.56, t, wing) - 0.0028
            piping_L_pts.append((-hw * 0.56, y_in, z))
            piping_R_pts.append((hw * 0.56, y_in, z))
        if 0.05 <= t <= 0.88:
            y_out = yc + front_y_offset(0.86, t, wing) - 0.0028
            piping_outer_L.append((-hw * 0.86, y_out, z))
            piping_outer_R.append((hw * 0.86, y_out, z))

    make_loft_closed_rings("ChairBackrest", back_rings, mat_leather, col, cap_dome=True, smooth=True, subsurf_levels=1)

    make_curve_tube("BackPipingInnerL", piping_L_pts, [0.0032] * len(piping_L_pts), mat_piping, col, res_u=14)
    make_curve_tube("BackPipingInnerR", piping_R_pts, [0.0032] * len(piping_R_pts), mat_piping, col, res_u=14)
    make_curve_tube("BackPipingOuterL", piping_outer_L, [0.0030] * len(piping_outer_L), mat_piping, col, res_u=14)
    make_curve_tube("BackPipingOuterR", piping_outer_R, [0.0030] * len(piping_outer_R), mat_piping, col, res_u=14)

    # Flush Gold Secretlab Shield Badge (Headrest Front + Back Crest)
    for face_name, is_back, crest_z in (
        ("HeadrestCrestFront", False, 1.095),
        ("RearCrestBack", True, 1.015),
    ):
        t_c = (crest_z - z0_back) / (z1_back - z0_back)
        hw_c, wing_c, thick_c = back_profile(t_c)
        yc_c = 0.192 + (crest_z - z0_back) * math.tan(recline_rad)
        yy = (yc_c + thick_c + 0.001) if is_back else (yc_c + front_y_offset(0.0, t_c, wing_c) - 0.0015)

        shield_bm = bmesh.new()
        bmesh.ops.create_cone(shield_bm, cap_ends=True, cap_tris=False, segments=6, radius1=0.017, radius2=0.015, depth=0.003)
        bmesh.ops.rotate(shield_bm, verts=shield_bm.verts, cent=(0, 0, 0), matrix=Euler((math.pi / 2.0 - recline_rad, 0.0, 0.0)).to_matrix())
        bmesh.ops.scale(shield_bm, vec=(0.82, 1.0, 1.15), verts=shield_bm.verts)
        bmesh.ops.translate(shield_bm, verts=shield_bm.verts, vec=(0.0, yy, crest_z))
        finalize_mesh_obj(face_name, shield_bm, mat_gold, col, smooth=True)

    # Signature Secretlab Black Velour Memory-Foam Head Pillow resting snugly against headrest
    head_pill = make_rounded_cushion(
        "HeadrestPillow",
        size_x=0.24, size_y=0.072, size_z=0.145,
        nx=14, ny=10, corner_round=0.20, crown=0.010, dimple=0.006,
        mat=mat_suede, col=col, subsurf=1
    )
    pill_z = 1.005
    pill_yc = 0.192 + (pill_z - z0_back) * math.tan(recline_rad)
    head_pill.location = (0.0, pill_yc - 0.044, pill_z)
    head_pill.rotation_euler = (-recline_rad, 0.0, 0.0)

    # --- F. 4D Sculpted Armrests ---
    for side, sx in (("R", 1.0), ("L", -1.0)):
        post_pts = [
            (sx * 0.125, 0.010, 0.415),
            (sx * 0.255, 0.010, 0.420),
            (sx * 0.296, 0.008, 0.455),
            (sx * 0.300, 0.002, 0.560),
            (sx * 0.298, -0.005, 0.662),
        ]
        make_curve_tube(
            f"ArmrestPost_{side}",
            post_pts,
            [0.016, 0.017, 0.019, 0.018, 0.016],
            mat_steel, col, res_u=12
        )
        sleeve = make_beveled_box(f"ArmrestSleeve_{side}", 0.042, 0.056, 0.125, bevel_width=0.008, segments=2, mat=mat_plastic, col=col)
        sleeve.location = (sx * 0.299, 0.002, 0.565)

        pad = make_rounded_cushion(
            f"ArmrestPad_{side}",
            size_x=0.088, size_y=0.255, size_z=0.032,
            nx=12, ny=16, corner_round=0.18, crown=0.004, dimple=0.005,
            mat=mat_plastic, col=col, subsurf=1
        )
        pad.location = (sx * 0.276, -0.025, 0.676)

        trig = make_beveled_box(f"ArmButton_{side}", 0.014, 0.042, 0.010, bevel_width=0.003, segments=2, mat=mat_steel, col=col)
        trig.location = (sx * 0.236, -0.015, 0.660)

    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLENDER_DIR, "sams-chair.blend"))

    bpy.ops.object.select_all(action="DESELECT")
    for obj in col.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(MODELS_DIR, "sams-chair.glb"),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    return col


# ---------------------------------------------------------------------------
# 2. REMODELED BED + DRAPED COMFORTER + SLEEPING UMBREON PLUSHIE (1.10 x 1.98 x 0.96 m)
# ---------------------------------------------------------------------------

def duvet_top_z(x, y):
    """Smooth rumpled crimson comforter height profile over mattress top."""
    base = 0.456
    puff = 0.018 * math.cos(x * 2.1) * math.cos((y + 0.18) * 1.35)
    wrinkle1 = 0.009 * math.sin(x * 7.8 + y * 5.0 + 0.4)
    wrinkle2 = 0.006 * math.cos(x * 12.0 - y * 6.5)
    edge_roll = 0.009 * max(0.0, 1.0 - (abs(x) / 0.50) ** 4)
    return base + puff + wrinkle1 + wrinkle2 + edge_roll


def build_sleeping_umbreon(col):
    """Build an adorable sculpted Sleeping Umbreon plushie curled peacefully on the comforter.

    Improvements:
      - Matte deep charcoal fleece (`#15171d`) without white sheen washout
      - Every limb, ear, paw & tail uses capped dome-lofted geometry (no cut pipe ends!)
      - Ear, forearm, and tail golden rings are integrated smooth material bands on the limbs
      - Forehead oval ring is a smooth closed ribbon projected strictly onto the skull surface
      - Happy sleeping closed eye stitch arcs + protruding rounded muzzle + nose clearly visible!
    """
    mat_fur = make_mat("UmbreonFur", "#15171d", roughness=0.90, specular=0.10, sheen=0.18, sheen_hex="#252834")
    mat_ring = make_mat("UmbreonRing", "#e5ac14", roughness=0.48, specular=0.22)
    mat_eye = make_mat("UmbreonEye", "#090a0d", roughness=0.50, specular=0.15)
    mat_nose = make_mat("UmbreonNose", "#2a1e24", roughness=0.52, specular=0.18)

    # Place Umbreon cleanly toward center-front of upper comforter, facing front-left (-132 deg)
    pos_x, pos_y = -0.06, 0.14
    yaw = math.radians(-132.0)  # local +Y (head) points toward (-X, -Y) front-left!
    zc = duvet_top_z(pos_x, pos_y)
    dx_slope = (duvet_top_z(pos_x + 0.10, pos_y) - duvet_top_z(pos_x - 0.10, pos_y)) / 0.20
    dy_slope = (duvet_top_z(pos_x, pos_y + 0.10) - duvet_top_z(pos_x, pos_y - 0.10)) / 0.20

    rot_m = Euler((math.atan(dy_slope) * 0.45, -math.atan(dx_slope) * 0.45, yaw)).to_matrix().to_4x4()
    world_m = Matrix.Translation((pos_x, pos_y, zc - 0.008)) @ rot_m

    def tw(pts):
        return [tuple(world_m @ Vector(p)) for p in pts]

    # --- 1. Plump Cozy Torso ---
    body_rings = []
    for si in range(13):
        t = si / 12.0
        uy = -0.155 + t * 0.285
        hull = math.sin(max(0.03, min(0.97, t)) * math.pi) ** 0.56
        rump_flare = 1.0 + 0.14 * math.exp(-((t - 0.26) / 0.18) ** 2)
        rx = 0.095 * hull * rump_flare
        rz = 0.066 * hull * (1.0 + 0.07 * math.sin(t * math.pi))
        z_center = rz * 0.84
        ring = []
        for j in range(16):
            th = 2.0 * math.pi * j / 16.0
            lx = rx * math.cos(th)
            lz = rz * math.sin(th)
            if lz < -rz * 0.42:
                lz = -rz * 0.42 + (lz + rz * 0.42) * 0.22
            ring.append(tuple(world_m @ Vector((lx, uy, z_center + lz))))
        body_rings.append(ring)
    make_loft_closed_rings("UmbreonBody", body_rings, mat_fur, col, cap_dome=True, subsurf_levels=1)

    # --- 2. Chubby Head + Protruding Muzzle + Flush Forehead Oval Ring + Sleepy Eye Arcs ---
    # Tilted slightly sideways & down resting cozily over front paws
    head_c = Vector((0.015, 0.145, 0.078))
    head_rot = Euler((math.radians(-14.0), math.radians(-16.0), math.radians(-20.0))).to_matrix().to_4x4()
    head_m = world_m @ Matrix.Translation(head_c) @ head_rot

    def head_surface_point(ux, uy, uz):
        """Exact parametric ellipsoid surface matching UmbreonHead for zero-float detail placement."""
        v = Vector((ux, uy, uz)).normalized() * 0.086
        v.x *= 1.12
        v.z *= 0.88
        if v.y > 0.02 and v.z < 0.015:
            snout_t = max(0.0, (v.y - 0.02) / 0.066)
            cheek_t = math.exp(-(v.x / 0.052) ** 2)
            vert_t = math.exp(-((v.z + 0.018) / 0.036) ** 2)
            v.y += 0.032 * snout_t * cheek_t * vert_t
        return v

    head_bm = bmesh.new()
    bmesh.ops.create_uvsphere(head_bm, u_segments=26, v_segments=18, radius=0.086)
    for v in head_bm.verts:
        v.co.x *= 1.12
        v.co.z *= 0.88
        if v.co.y > 0.02 and v.co.z < 0.015:
            snout_t = max(0.0, (v.co.y - 0.02) / 0.066)
            cheek_t = math.exp(-(v.co.x / 0.052) ** 2)
            vert_t = math.exp(-((v.co.z + 0.018) / 0.036) ** 2)
            v.co.y += 0.032 * snout_t * cheek_t * vert_t
        v.co = head_m @ v.co
    set_planar_uv(head_bm)
    finalize_mesh_obj("UmbreonHead", head_bm, mat_fur, col, smooth=True, subsurf_levels=1)

    # Cute plush nose button right at muzzle tip
    nose_pos = head_surface_point(0.0, 1.0, -0.09)
    nose_bm = bmesh.new()
    bmesh.ops.create_uvsphere(nose_bm, u_segments=12, v_segments=8, radius=0.009)
    for v in nose_bm.verts:
        v.co.x *= 1.35
        v.co.y *= 0.65
        v.co.z *= 0.78
        v.co = head_m @ (nose_pos + v.co)
    finalize_mesh_obj("UmbreonNose", nose_bm, mat_nose, col, smooth=True)

    # Flush Hollow Golden Oval Forehead Ring (projected via spherical angles directly onto skull surface!)
    ring_bm = bmesh.new()
    n_seg_r = 24
    # Center direction on forehead: slightly up (+Z = 0.56, +Y = 0.83)
    outer_loop, inner_loop, back_outer, back_inner = [], [], [], []
    for j in range(n_seg_r):
        th = 2.0 * math.pi * j / n_seg_r
        # Angular ellipse around forehead normal (0, 0.83, 0.56)
        dx = 0.25 * math.cos(th)
        dz = 0.17 * math.sin(th)
        for rad_scale, out_list, depth_list in ((1.0, outer_loop, back_outer), (0.64, inner_loop, back_inner)):
            dir_v = Vector((dx * rad_scale, 0.83 - 0.56 * dz * rad_scale, 0.56 + 0.83 * dz * rad_scale)).normalized()
            surf_p = head_surface_point(dir_v.x, dir_v.y, dir_v.z)
            nrm = dir_v
            out_list.append(ring_bm.verts.new(head_m @ (surf_p + nrm * 0.0022)))
            depth_list.append(ring_bm.verts.new(head_m @ (surf_p - nrm * 0.0025)))
    for j in range(n_seg_r):
        jn = (j + 1) % n_seg_r
        ring_bm.faces.new((outer_loop[j], outer_loop[jn], inner_loop[jn], inner_loop[j]))
        ring_bm.faces.new((back_outer[j], outer_loop[j], outer_loop[jn], back_outer[jn]))
        ring_bm.faces.new((inner_loop[j], inner_loop[jn], back_inner[jn], back_inner[j]))
        ring_bm.faces.new((back_inner[j], back_inner[jn], back_outer[jn], back_outer[j]))
    finalize_mesh_obj("UmbreonForeheadRing", ring_bm, mat_ring, col, smooth=True, subsurf_levels=1)

    # Happy Sleeping Closed-Eye Embroidered U-Arcs hugging cheeks cleanly
    for side, sx in (("R", 1.0), ("L", -1.0)):
        eye_pts = []
        for i in range(9):
            t = i / 8.0
            u = -1.0 + 2.0 * t
            # Sweep horizontally across cheek facing slightly forward & down-curved peaceful U-arc
            vx = sx * (0.42 + 0.42 * t)
            vy = 0.86 - 0.34 * t
            vz = -0.02 - 0.14 * (1.0 - u * u)
            surf = head_surface_point(vx, vy, vz)
            nrm = Vector((vx, vy, vz)).normalized()
            eye_pts.append(tuple(head_m @ (surf + nrm * 0.0018)))
        make_curve_tube(f"UmbreonEyeArc_{side}", eye_pts, [0.0028] * len(eye_pts), mat_eye, col, res_u=10)

    # --- 3. Long Graceful Sweeping Ears with Integrated Golden Material Bands ---
    for side, sx in (("R", 1.0), ("L", -1.0)):
        spine = []
        radii = []
        for i in range(14):
            t = i / 13.0
            lx = sx * (0.044 + 0.072 * (t ** 1.05))
            ly = 0.015 - 0.220 * t
            lz = 0.052 + 0.056 * math.sin(t * math.pi * 0.72) - 0.036 * (t ** 1.8)
            spine.append(tuple(head_m @ Vector((lx, ly, lz))))
            # Thick soft root blending smoothly into head -> full plush mid-ear -> rounded tip
            if t < 0.12:
                rad = 0.024 - 0.006 * (t / 0.12)
            else:
                rad = 0.017 + 0.013 * math.sin(t * math.pi * 0.85) - 0.009 * (t ** 2.2)
            r_x = max(0.008, rad)
            radii.append((r_x, r_x * 0.90))
        make_swept_limb(
            f"UmbreonEar_{side}", spine, radii, [mat_fur, mat_ring], col,
            n_circle=16, band_range=(7, 9), subsurf_levels=1
        )

    # --- 4. Capped Plush Front Paws with Integrated Forearm Golden Bands ---
    for side, sx in (("R", 1.0), ("L", -1.0)):
        paw_pts = tw([
            (sx * 0.068, 0.068, 0.044),
            (sx * 0.064, 0.115, 0.035),
            (sx * 0.058, 0.155, 0.030),
            (sx * 0.052, 0.190, 0.028),
            (sx * 0.048, 0.225, 0.027),
            (sx * 0.044, 0.252, 0.027),
        ])
        paw_r = [
            (0.030, 0.026),
            (0.027, 0.023),
            (0.025, 0.021),
            (0.025, 0.021),
            (0.027, 0.021),
            (0.025, 0.019),
        ]
        make_swept_limb(
            f"UmbreonFrontPaw_{side}", paw_pts, paw_r, [mat_fur, mat_ring], col,
            n_circle=14, band_range=(2, 3), subsurf_levels=1
        )

    # --- 5. Plump Sprawled Hind Thighs, Rounded Back Paws & Circular Thigh Rings ---
    for side, sx in (("R", 1.0), ("L", -1.0)):
        thigh_bm = bmesh.new()
        bmesh.ops.create_uvsphere(thigh_bm, u_segments=18, v_segments=14, radius=0.055)
        for v in thigh_bm.verts:
            v.co.x *= 0.72
            v.co.y *= 1.26
            v.co.z *= 0.84
            v.co = world_m @ (Vector((sx * 0.072, -0.088, 0.045)) + v.co)
        finalize_mesh_obj(f"UmbreonThigh_{side}", thigh_bm, mat_fur, col, smooth=True, subsurf_levels=1)

        # Circular golden thigh ring hugging outer flank sphere smoothly
        hip_ring_pts = []
        for j in range(18):
            th = 2.0 * math.pi * j / 18.0
            ly = -0.088 + 0.027 * math.cos(th)
            lz = 0.050 + 0.027 * math.sin(th)
            lx = sx * (0.105 + 0.008 * (1.0 - 0.5 * math.cos(th) ** 2))
            hip_ring_pts.append(tuple(world_m @ Vector((lx, ly, lz))))
        make_curve_tube(f"UmbreonThighRing_{side}", hip_ring_pts, [0.0044] * len(hip_ring_pts), mat_ring, col, cyclic=True, bevel_res=3)

        # Dome-capped cute back paws extending gently backward (NO chopped ends!)
        hpaw_pts = tw([
            (sx * 0.074, -0.115, 0.028),
            (sx * 0.084, -0.155, 0.025),
            (sx * 0.090, -0.195, 0.024),
            (sx * 0.092, -0.222, 0.024),
        ])
        hpaw_r = [(0.025, 0.020), (0.024, 0.019), (0.025, 0.018), (0.022, 0.016)]
        make_swept_limb(f"UmbreonHindPaw_{side}", hpaw_pts, hpaw_r, mat_fur, col, n_circle=14, subsurf_levels=1)

    # --- 6. Curved Charcoal Plush Tail with Integrated Golden Band ---
    tail_spine = tw([
        (0.006, -0.140, 0.052),
        (-0.032, -0.182, 0.042),
        (-0.082, -0.192, 0.034),
        (-0.126, -0.165, 0.030),
        (-0.152, -0.118, 0.029),
        (-0.164, -0.068, 0.031),
        (-0.160, -0.020, 0.034),
    ])
    tail_r = [
        (0.018, 0.018),
        (0.024, 0.023),
        (0.028, 0.026),
        (0.029, 0.027),
        (0.027, 0.025),
        (0.023, 0.021),
        (0.016, 0.015),
    ]
    make_swept_limb("UmbreonTail", tail_spine, tail_r, [mat_fur, mat_ring], col, n_circle=16, band_range=(3, 4), subsurf_levels=1)


def build_bed_and_umbreon():
    col = get_or_create_collection("Asset_Bed")

    oak_img = generate_oak_image()
    sheet_img = generate_arrow_sheet_image()

    # Exact material names contracted by catalog.js: BedFrame, BedDuvet, BedThrow, BedLumbar
    mat_frame = make_mat("BedFrame", "#15171c", roughness=0.40, metallic=0.58)
    mat_oak = make_textured_mat("BedWoodSlats", oak_img, roughness=0.46, metallic=0.0, tex_scale=(1.2, 1.0))
    mat_sheet = make_textured_mat("BedSheet", sheet_img, roughness=0.86, specular=0.14, tex_scale=(3.2, 5.2))
    mat_pillow = make_textured_mat("BedPillow", sheet_img, roughness=0.88, specular=0.12, tex_scale=(2.4, 1.8))
    # Rich matte deep crimson comforter & slate throw (low specular so colors read lush cloth, not shiny plastic!)
    mat_duvet = make_mat("BedDuvet", "#5e1118", roughness=0.88, specular=0.12, sheen=0.22, sheen_hex="#7b1d26")
    mat_throw = make_mat("BedThrow", "#32363e", roughness=0.88, specular=0.12, sheen=0.18, sheen_hex="#474c57")
    mat_lumbar = make_mat("BedLumbar", "#32363e", roughness=0.86, specular=0.12, sheen=0.20, sheen_hex="#474c57")

    # --- A. Sleek Black Steel Frame + Slatted Honey-Oak Headboard (1.10 x 1.98 x 0.96 m) ---
    for sx in (-1.0, 1.0):
        px = sx * 0.533
        hp = make_beveled_box(f"HeadPost_{sx}", 0.034, 0.034, 0.96, bevel_width=0.004, segments=2, mat=mat_frame, col=col)
        hp.location = (px, 0.973, 0.48)
        fp = make_beveled_box(f"FootPost_{sx}", 0.034, 0.034, 0.33, bevel_width=0.004, segments=2, mat=mat_frame, col=col)
        fp.location = (px, -0.973, 0.165)

    for name, w, d, h, loc in (
        ("HeadRailTop", 1.10, 0.034, 0.030, (0.0, 0.973, 0.945)),
        ("HeadRailMid", 1.04, 0.026, 0.024, (0.0, 0.973, 0.44)),
        ("FootRail", 1.10, 0.034, 0.034, (0.0, -0.973, 0.255)),
        ("SideRailL", 0.028, 1.92, 0.052, (-0.533, 0.0, 0.255)),
        ("SideRailR", 0.028, 1.92, 0.052, (0.533, 0.0, 0.255)),
        ("CenterSupport", 0.030, 1.90, 0.026, (0.0, 0.0, 0.242)),
    ):
        bar = make_beveled_box(name, w, d, h, bevel_width=0.004, segments=2, mat=mat_frame, col=col)
        bar.location = loc

    for ly in (-0.35, 0.35):
        leg = make_beveled_box(f"CenterLeg_{ly}", 0.028, 0.028, 0.24, bevel_width=0.003, segments=2, mat=mat_frame, col=col)
        leg.location = (0.0, ly, 0.12)

    for si in range(5):
        sz = 0.525 + si * 0.088
        slat = make_beveled_box(f"HeadSlat_{si}", 1.036, 0.020, 0.056, bevel_width=0.004, segments=2, mat=mat_oak, col=col, uv_scale=1.2)
        slat.location = (0.0, 0.973, sz)

    # --- B. Mattress in Scattered-Arrow White Sheet (1.01 x 1.88 x 0.185 m, Z = 0.26..0.445) ---
    matt_bm = bmesh.new()
    bmesh.ops.create_cube(matt_bm, size=1.0)
    bmesh.ops.scale(matt_bm, vec=(1.01, 1.88, 0.185), verts=matt_bm.verts)
    bmesh.ops.bevel(matt_bm, geom=list(matt_bm.edges), offset=0.028, segments=4, affect="EDGES", clamp_overlap=True)
    bmesh.ops.translate(matt_bm, verts=matt_bm.verts, vec=(0.0, 0.0, 0.352))
    set_planar_uv(matt_bm, scale=1.0)
    finalize_mesh_obj("Mattress", matt_bm, mat_sheet, col, smooth=True, subsurf_levels=1)

    # --- C. Soft Elliptical Head Pillow ---
    pillow = make_rounded_cushion(
        "HeadPillow",
        size_x=0.72, size_y=0.40, size_z=0.140,
        nx=18, ny=14, corner_round=0.22, crown=0.016, dimple=0.012,
        mat=mat_pillow, col=col, subsurf=1, uv_scale=1.6
    )
    pillow.location = (0.0, 0.725, 0.502)
    pillow.rotation_euler = (math.radians(-12.0), 0.0, math.radians(1.5))

    # --- D. Seamless Draped Puffy Crimson Comforter (`BedDuvet`) ---
    duvet_bm = bmesh.new()
    nu_d, nv_d = 30, 38
    d_grid = []

    top_x_edge = 0.505
    top_y_foot = -0.945
    top_y_head = 0.535
    bend_r = 0.044
    drop_side = 0.190
    drop_foot = 0.180

    def map_duvet_point(u, v):
        if v >= -0.66:
            tv = (v + 0.66) / 1.66
            y_base = top_y_foot + tv * (top_y_head - top_y_foot)
            foot_drop = 0.0
            foot_out = 0.0
        else:
            ft = (-0.66 - v) / 0.34
            if ft < 0.32:
                ang = (ft / 0.32) * (math.pi * 0.5)
                foot_out = math.sin(ang) * bend_r
                foot_drop = (1.0 - math.cos(ang)) * bend_r
            else:
                dt = (ft - 0.32) / 0.68
                foot_out = bend_r + 0.014 * dt + 0.008 * math.sin(u * 10.0) * dt
                foot_drop = bend_r + dt * drop_foot
            y_base = top_y_foot - foot_out

        au = abs(u)
        sx = 1.0 if u >= 0 else -1.0
        if au <= 0.66:
            tx = u / 0.66
            x = tx * top_x_edge
            side_drop = 0.0
        else:
            st = (au - 0.66) / 0.34
            if st < 0.32:
                ang = (st / 0.32) * (math.pi * 0.5)
                x = sx * (top_x_edge + math.sin(ang) * bend_r)
                side_drop = (1.0 - math.cos(ang)) * bend_r
            else:
                dt = (st - 0.32) / 0.68
                wave_out = (0.012 * math.sin(y_base * 9.5 + sx * 1.4) + 0.006 * math.cos(y_base * 15.0)) * dt
                x = sx * (top_x_edge + bend_r + 0.012 * dt + wave_out)
                side_drop = bend_r + dt * (drop_side - 0.012 * math.sin(y_base * 4.5))

        z_top = duvet_top_z(max(-0.50, min(0.50, x)), max(-0.94, min(0.53, y_base)))

        # Smooth chamfered corner blend when both foot & side curve off edge
        if foot_drop > 0.0 and side_drop > 0.0:
            total_drop = max(foot_drop, side_drop) + 0.25 * min(foot_drop, side_drop)
        else:
            total_drop = max(foot_drop, side_drop)

        if v > 0.90:
            fold_t = (v - 0.90) / 0.10
            z_top -= 0.018 * (fold_t ** 1.6)

        return (x, y_base, z_top - total_drop)

    for iv in range(nv_d + 1):
        v = -1.0 + 2.0 * iv / nv_d
        row = []
        for iu in range(nu_d + 1):
            u = -1.0 + 2.0 * iu / nu_d
            row.append(duvet_bm.verts.new(map_duvet_point(u, v)))
        d_grid.append(row)

    for iv in range(nv_d):
        for iu in range(nu_d):
            duvet_bm.faces.new((d_grid[iv][iu], d_grid[iv][iu + 1], d_grid[iv + 1][iu + 1], d_grid[iv + 1][iu]))

    set_planar_uv(duvet_bm, scale=1.2)
    duvet_obj = finalize_mesh_obj("BedDuvet", duvet_bm, mat_duvet, col, smooth=True, subsurf_levels=1)
    sol = duvet_obj.modifiers.new("Solidify", "SOLIDIFY")
    sol.thickness = 0.022
    sol.offset = 0.0
    sol.use_rim = True

    # --- E. Conforming Throw Blanket (`BedThrow`) & Soft Rounded Lumbar Cushion (`BedLumbar`) ---
    throw_bm = bmesh.new()
    nu_t, nv_t = 34, 14
    t_grid = []
    for iv in range(nv_t + 1):
        v = -0.58 + 0.36 * (iv / nv_t)
        row = []
        for iu in range(nu_t + 1):
            u = -0.95 + 1.90 * (iu / nu_t)
            px, py, pz = map_duvet_point(u, v)
            nx_off = 0.015 * (1.0 if abs(u) > 0.68 else 0.0) * (1.0 if u >= 0 else -1.0)
            pz_off = 0.015 if abs(u) <= 0.72 else 0.011
            row.append(throw_bm.verts.new((px + nx_off, py, pz + pz_off)))
        t_grid.append(row)
    for iv in range(nv_t):
        for iu in range(nu_t):
            throw_bm.faces.new((t_grid[iv][iu], t_grid[iv][iu + 1], t_grid[iv + 1][iu + 1], t_grid[iv + 1][iu]))
    set_planar_uv(throw_bm, scale=1.5)
    throw_obj = finalize_mesh_obj("BedThrow", throw_bm, mat_throw, col, smooth=True, subsurf_levels=1)
    tsol = throw_obj.modifiers.new("Solidify", "SOLIDIFY")
    tsol.thickness = 0.010
    tsol.offset = 1.0
    tsol.use_rim = True

    lumbar = make_rounded_cushion(
        "BedLumbar",
        size_x=0.45, size_y=0.20, size_z=0.115,
        nx=14, ny=10, corner_round=0.30, crown=0.014, dimple=0.008,
        mat=mat_lumbar, col=col, subsurf=1, uv_scale=2.0
    )
    lumbar.location = (0.04, 0.545, 0.520)
    lumbar.rotation_euler = (math.radians(-62.0), math.radians(-4.0), math.radians(-6.0))

    # --- F. Remodeled Sleeping Umbreon Plushie ---
    build_sleeping_umbreon(col)

    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLENDER_DIR, "sams-bed.blend"))

    bpy.ops.object.select_all(action="DESELECT")
    for obj in col.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(MODELS_DIR, "sams-bed.glb"),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    return col


# ---------------------------------------------------------------------------
# 3. Cycles Verification Renders
# ---------------------------------------------------------------------------

def setup_cycles_render(scene, width=1120, height=840, samples=48):
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("StudioWorld")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.16, 0.17, 0.21, 1.0)
    bg.inputs["Strength"].default_value = 0.85


def add_studio_rig(studio_col, center, radius=1.5):
    floor_bm = bmesh.new()
    bmesh.ops.create_grid(floor_bm, x_segments=1, y_segments=1, size=6.0)
    bmesh.ops.translate(floor_bm, verts=floor_bm.verts, vec=(center[0], center[1], -0.001))
    mat_floor = make_mat("PreviewFloor", "#25272f", roughness=0.75)
    finalize_mesh_obj("PreviewFloor", floor_bm, mat_floor, studio_col, smooth=False)

    def add_area(name, loc, target, energy, size, color=(1.0, 0.98, 0.95)):
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = color
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = loc
        direction = Vector(target) - Vector(loc)
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        link_object(lobj, studio_col)
        return lobj

    cx, cy, cz = center
    add_area("KeyLight", (cx - 1.7 * radius, cy - 1.9 * radius, cz + 1.8 * radius), center, energy=240 * (radius ** 1.4), size=1.4 * radius, color=(1.0, 0.97, 0.93))
    add_area("FillLight", (cx + 1.8 * radius, cy - 1.4 * radius, cz + 1.0 * radius), center, energy=110 * (radius ** 1.4), size=1.8 * radius, color=(0.86, 0.92, 1.0))
    add_area("RimLight", (cx + 0.5 * radius, cy + 2.0 * radius, cz + 1.5 * radius), center, energy=210 * (radius ** 1.4), size=1.2 * radius, color=(0.95, 0.97, 1.0))


def point_camera(scene, studio_col, name, cam_loc, target_loc, lens=45.0):
    cdata = bpy.data.cameras.new(name)
    cdata.lens = lens
    cobj = bpy.data.objects.new(name, cdata)
    cobj.location = cam_loc
    direction = Vector(target_loc) - Vector(cam_loc)
    cobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    link_object(cobj, studio_col)
    scene.camera = cobj
    return cobj


def render_chair_closeup():
    reset_scene()
    scene = bpy.context.scene
    build_secretlab_omega_chair()
    studio_col = get_or_create_collection("PreviewStudio")
    setup_cycles_render(scene, width=1120, height=840, samples=48)
    add_studio_rig(studio_col, (0.0, 0.0, 0.60), radius=1.35)

    # Full-chair 3/4 view including entire headrest crown & all 5 dual casters
    point_camera(scene, studio_col, "ChairCam", (-1.30, -1.52, 0.90), (0.0, 0.05, 0.60), lens=38.0)
    scene.render.filepath = os.path.join(SCRATCH_DIR, "chair-closeup.png")
    bpy.ops.render.render(write_still=True)


def render_bed_and_umbreon_closeups():
    reset_scene()
    scene = bpy.context.scene
    build_bed_and_umbreon()
    studio_col = get_or_create_collection("PreviewStudio")
    setup_cycles_render(scene, width=1120, height=840, samples=48)
    add_studio_rig(studio_col, (0.0, 0.0, 0.45), radius=1.65)

    point_camera(scene, studio_col, "BedCam", (-1.75, -1.85, 1.32), (0.0, 0.05, 0.46), lens=40.0)
    scene.render.filepath = os.path.join(SCRATCH_DIR, "bed-closeup.png")
    bpy.ops.render.render(write_still=True)

    # Portrait front-3/4 close-up looking toward Umbreon's cute face, muzzle, eye arc, paws, thigh ring & tail!
    ldata = bpy.data.lights.new(name="UmbreonSpot", type="AREA")
    ldata.energy = 65.0
    ldata.size = 0.70
    ldata.color = (1.0, 0.97, 0.94)
    lobj = bpy.data.objects.new("UmbreonSpot", ldata)
    lobj.location = (-0.56, -0.52, 0.92)
    lobj.rotation_euler = (Vector((-0.06, 0.14, 0.50)) - Vector(lobj.location)).to_track_quat("-Z", "Y").to_euler()
    link_object(lobj, studio_col)

    point_camera(scene, studio_col, "UmbreonCam", (-0.64, -0.38, 0.82), (-0.06, 0.14, 0.52), lens=44.0)
    scene.render.filepath = os.path.join(SCRATCH_DIR, "umbreon-closeup.png")
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    print("=== Re-building & Exporting Secretlab OMEGA Chair ===")
    render_chair_closeup()
    print("=== Re-building & Exporting Bed + Sleeping Umbreon ===")
    render_bed_and_umbreon_closeups()
    print("=== Done ===")

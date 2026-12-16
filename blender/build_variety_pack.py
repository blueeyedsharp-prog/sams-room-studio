"""Build 10 brand-new sculpted Blender 4.2+ room furniture & decor assets for Sam's Room Studio.

Exports clean Y-up GLBs to /home/freeze/sams-room-studio/models/:
  1. sams-collector-cabinet.glb  (0.78 x 0.38 x 1.68 m) Glass LED collector showcase w/ stepped risers & figures
  2. sams-tcg-frame.glb          (0.62 x 0.045 x 0.50 m) Wall-mounted 6-slot graded TCG card slab display
  3. sams-f1-shelf.glb           (0.76 x 0.22 x 0.24 m) Carbon motorsport shelf w/ sculpted F1 car & helmet
  4. sams-coffee-table.glb       (0.76 x 0.76 x 0.38 m) Low circular mid-century lounge coffee table
  5. sams-layered-curtains.glb   (1.84 x 0.16 x 2.05 m) Sculpted pleated blackout + sheer curtains on rod
  6. sams-loveseat.glb           (1.36 x 0.76 x 0.78 m) Plush sculpted compact 2-seat bedroom loveseat
  7. sams-synth-rack.glb         (0.78 x 0.42 x 0.92 m) Angled 37-key analog synthesizer stand & amp deck
  8. sams-arcade.glb             (0.56 x 0.56 x 1.54 m) Curved-side retro mini arcade cabinet w/ glowing marquee
  9. sams-katana-rack.glb        (0.86 x 0.12 x 0.48 m) Dual-tier wall display blade rack w/ neon backlight bar
 10. sams-bonsai-stand.glb       (0.46 x 0.46 x 0.98 m) Illuminated halo-ring bonsai pedestal stand

Also renders a 5x2 Cycles CPU contact sheet to:
  /home/freeze/.gemini/antigravity-cli/brain/5710d3f0-72ab-4cea-ba20-64b1f67f38c2/scratch/variety-pack-preview.png

Coordinate conventions (Blender Z-up -> glTF Y-up via export_yup=True):
  X: width (+/- right/left)
  Y: depth (-Y = front facing room, +Y = back toward wall)
  Z: height (floor items: Z=0 at floor; wall-centered items: Z=0 at center)
"""

import math
import os
import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

REPO_ROOT = "/home/freeze/sams-room-studio"
MODELS_DIR = os.path.join(REPO_ROOT, "models")
SCRATCH_DIR = "/home/freeze/.gemini/antigravity-cli/brain/5710d3f0-72ab-4cea-ba20-64b1f67f38c2/scratch"
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(SCRATCH_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Core Scene & Material Helpers
# ---------------------------------------------------------------------------

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    return scene


def get_col(name):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)
    return obj


def hex_rgba(hex_str, alpha=1.0):
    s = hex_str.lstrip("#")
    r = int(s[0:2], 16) / 255.0
    g = int(s[2:4], 16) / 255.0
    b = int(s[4:6], 16) / 255.0
    return (pow(r, 2.2), pow(g, 2.2), pow(b, 2.2), alpha)


def make_mat(name, hex_color, roughness=0.5, metallic=0.0, specular=0.32,
             alpha=1.0, emission_hex=None, emission_strength=0.0):
    if name in bpy.data.materials:
        bpy.data.materials.remove(bpy.data.materials[name], do_unlink=True)
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = hex_rgba(hex_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = specular
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND" if hasattr(mat, "blend_method") else "HASHED"
    if emission_hex is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = hex_rgba(emission_hex, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def finalize(name, bm, mat, col, smooth=True, subsurf=0):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    if smooth:
        for p in mesh.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    if mat is not None:
        obj.data.materials.append(mat)
    link_obj(obj, col)
    if subsurf > 0:
        m = obj.modifiers.new("Subsurf", "SUBSURF")
        m.levels = subsurf
        m.render_levels = subsurf
    return obj


def add_box(name, w, d, h, loc, mat, col, bevel=0.004, segs=2, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segs, affect="EDGES", clamp_overlap=True)
    obj = finalize(name, bm, mat, col, smooth=True)
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def add_cyl(name, r1, r2, h, loc, mat, col, segs=20, rot=(0, 0, 0), bevel=0.002):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=h)
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    obj = finalize(name, bm, mat, col, smooth=True)
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def add_sphere(name, r, loc, mat, col, scale=(1, 1, 1), u=16, v=12):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    obj = finalize(name, bm, mat, col, smooth=True)
    obj.location = loc
    return obj


def add_cushion(name, sx, sy, sz, loc, mat, col, nx=14, ny=12, rot=(0, 0, 0), subsurf=1):
    bm = bmesh.new()
    top, bot = [], []
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    for iy in range(ny + 1):
        v = -1.0 + 2.0 * iy / ny
        tr, br = [], []
        for ix in range(nx + 1):
            u = -1.0 + 2.0 * ix / nx
            sq = 1.0 - 0.18 * (u * u * v * v)
            x, y = u * hx * sq, v * hy * sq
            dome = math.sqrt(max(0.0, 1.0 - u * u) * max(0.0, 1.0 - v * v)) ** 0.72
            pz = max(0.004, hz * (0.28 + 0.72 * dome))
            tr.append(bm.verts.new((x, y, pz)))
            br.append(bm.verts.new((x, y, -pz)))
        top.append(tr)
        bot.append(br)
    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((top[iy][ix], top[iy][ix + 1], top[iy + 1][ix + 1], top[iy + 1][ix]))
            bm.faces.new((bot[iy][ix], bot[iy + 1][ix], bot[iy + 1][ix + 1], bot[iy][ix + 1]))
    for ix in range(nx):
        bm.faces.new((bot[0][ix], bot[0][ix + 1], top[0][ix + 1], top[0][ix]))
        bm.faces.new((top[ny][ix], top[ny][ix + 1], bot[ny][ix + 1], bot[ny][ix]))
    for iy in range(ny):
        bm.faces.new((top[iy][0], top[iy + 1][0], bot[iy + 1][0], bot[iy][0]))
        bm.faces.new((bot[iy][nx], bot[iy + 1][nx], top[iy + 1][nx], top[iy][nx]))
    obj = finalize(name, bm, mat, col, smooth=True, subsurf=subsurf)
    obj.location = loc
    obj.rotation_euler = rot
    return obj


def add_tube(name, pts, rads, mat, col, bevel_res=3, res_u=12):
    cd = bpy.data.curves.new(name + "_C", type="CURVE")
    cd.dimensions = "3D"
    cd.resolution_u = res_u
    cd.bevel_depth = 1.0
    cd.bevel_resolution = bevel_res
    cd.use_fill_caps = True
    sp = cd.splines.new("NURBS")
    sp.points.add(len(pts) - 1)
    for i, (p, r) in enumerate(zip(pts, rads)):
        sp.points[i].co = (p[0], p[1], p[2], 1.0)
        sp.points[i].radius = r
    sp.use_endpoint_u = True
    cobj = bpy.data.objects.new(name, cd)
    link_obj(cobj, col)
    dg = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(cobj.evaluated_get(dg))
    for p in mesh.polygons:
        p.use_smooth = True
    bpy.data.objects.remove(cobj, do_unlink=True)
    bpy.data.curves.remove(cd, do_unlink=True)
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    link_obj(obj, col)
    return obj


def export_col_glb(col, filename):
    bpy.ops.object.select_all(action="DESELECT")
    for o in col.objects:
        o.select_set(True)
    path = os.path.join(MODELS_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    return path


# ---------------------------------------------------------------------------
# 1. Glass LED Collector Cabinet (0.78 x 0.38 x 1.68 m)
# ---------------------------------------------------------------------------

def build_collector_cabinet(col):
    m_frame = make_mat("PrimaryMat", "#181a22", roughness=0.38, metallic=0.68)
    m_led = make_mat("AccentGlow", "#00e5ff", roughness=0.25, emission_hex="#00e5ff", emission_strength=2.6)
    m_glass = make_mat("GlassPanel", "#7ab6e0", roughness=0.06, metallic=0.10, alpha=0.12)
    m_acrylic = make_mat("AcrylicRiser", "#d8ecff", roughness=0.10, alpha=0.26)
    m_fig1 = make_mat("FigRed", "#d92b3a", roughness=0.38)
    m_fig2 = make_mat("FigBlue", "#2b6be6", roughness=0.38)
    m_fig3 = make_mat("FigGold", "#eab308", roughness=0.28, metallic=0.45)
    m_fig4 = make_mat("FigTeal", "#14b8a6", roughness=0.36)
    m_cube = make_mat("SpeedCube", "#f4f6fa", roughness=0.28)

    W, D, H = 0.78, 0.38, 1.68
    leg_h = 0.14
    # 4 tapered steel legs
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_cyl(f"CabLeg_{sx}_{sy}", 0.011, 0.015, leg_h, (sx * (W/2 - 0.03), sy * (D/2 - 0.03), leg_h/2), m_frame, col, segs=12)
    # Bottom deck, top canopy, 4 corner vertical steel posts, back panel
    add_box("CabBot", W, D, 0.036, (0, 0, leg_h + 0.018), m_frame, col, bevel=0.004)
    add_box("CabTop", W, D, 0.036, (0, 0, H - 0.018), m_frame, col, bevel=0.004)
    add_box("CabBack", W - 0.03, 0.016, H - leg_h - 0.04, (0, D/2 - 0.012, (H + leg_h)/2), m_frame, col, bevel=0.002)
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_box(f"CabPost_{sx}_{sy}", 0.022, 0.022, H - leg_h, (sx * (W/2 - 0.012), sy * (D/2 - 0.012), (H + leg_h)/2), m_frame, col, bevel=0.003)

    # Glass side panels & twin front doors with slim black pulls
    add_box("GlassL", 0.006, D - 0.04, H - leg_h - 0.07, (-W/2 + 0.012, 0, (H + leg_h)/2), m_glass, col, bevel=0)
    add_box("GlassR", 0.006, D - 0.04, H - leg_h - 0.07, (W/2 - 0.012, 0, (H + leg_h)/2), m_glass, col, bevel=0)
    add_box("GlassDoorL", W/2 - 0.024, 0.006, H - leg_h - 0.07, (-W/4 + 0.006, -D/2 + 0.012, (H + leg_h)/2), m_glass, col, bevel=0)
    add_box("GlassDoorR", W/2 - 0.024, 0.006, H - leg_h - 0.07, (W/4 - 0.006, -D/2 + 0.012, (H + leg_h)/2), m_glass, col, bevel=0)
    for sx in (-1, 1):
        add_box(f"CabHandle_{sx}", 0.010, 0.022, 0.14, (sx * 0.028, -D/2 - 0.008, 0.96), m_frame, col, bevel=0.003)

    # 3 Interior glass shelves + LED light strips along front top edge & shelf undersides
    shelf_zs = [0.54, 0.92, 1.30]
    for idx, sz in enumerate(shelf_zs):
        add_box(f"GlassShelf_{idx}", W - 0.05, D - 0.05, 0.009, (0, 0.005, sz), m_glass, col, bevel=0.001)
        add_box(f"ShelfLED_{idx}", W - 0.07, 0.010, 0.008, (0, -D/2 + 0.035, sz - 0.009), m_led, col, bevel=0.002)
    add_box("TopLED", W - 0.07, 0.012, 0.010, (0, -D/2 + 0.04, H - 0.042), m_led, col, bevel=0.002)

    # Stepped acrylic risers + collectible silhouettes (mech, blind-box figs, speedcubes, cars!)
    # Top shelf (1.30): Hero armored mech/Transformer figure + 2 stylized figures
    add_box("MechTorso", 0.095, 0.055, 0.11, (0.0, 0.02, 1.47), m_fig2, col, bevel=0.006)
    add_box("MechChest", 0.088, 0.062, 0.055, (0.0, 0.016, 1.49), m_fig1, col, bevel=0.005)
    add_box("MechHead", 0.042, 0.042, 0.046, (0.0, 0.02, 1.555), m_fig2, col, bevel=0.005)
    for sx in (-1, 1):
        add_box(f"MechLeg_{sx}", 0.036, 0.045, 0.11, (sx * 0.032, 0.02, 1.36), m_fig2, col, bevel=0.004)
        add_box(f"MechArm_{sx}", 0.030, 0.036, 0.10, (sx * 0.072, 0.01, 1.46), m_fig1, col, bevel=0.004)
    # Blind-box chibi figures on stepped acrylic riser (shelf 0.92)
    add_box("RiserBack", 0.64, 0.10, 0.06, (0, 0.08, 0.955), m_acrylic, col, bevel=0.002)
    add_box("RiserFront", 0.64, 0.09, 0.03, (0, -0.02, 0.94), m_acrylic, col, bevel=0.002)
    fig_mats = [m_fig4, m_fig3, m_fig1, m_fig2, m_fig4]
    for i, fm in enumerate(fig_mats):
        fx = -0.24 + i * 0.12
        fy = 0.08 if i % 2 == 0 else -0.02
        fz = 0.985 if i % 2 == 0 else 0.955
        add_cyl(f"ChibiBody_{i}", 0.022, 0.016, 0.046, (fx, fy, fz + 0.023), fm, col, segs=12)
        add_sphere(f"ChibiHead_{i}", 0.026, (fx, fy, fz + 0.064), fm, col, u=12, v=10)

    # Speedcubes + collector model boxes on shelf 0.54
    for i, (cx, cz_rot, fm) in enumerate([(-0.22, 0.25, m_cube), (-0.12, -0.18, m_fig4), (-0.02, 0.4, m_fig3)]):
        add_box(f"SpeedCube_{i}", 0.056, 0.056, 0.056, (cx, -0.02, 0.573), fm, col, bevel=0.005, rot=(0, 0, cz_rot))
    add_box("ModelCarBody", 0.18, 0.078, 0.042, (0.17, 0.0, 0.572), m_fig1, col, bevel=0.012)
    add_box("ModelCarRoof", 0.09, 0.064, 0.028, (0.16, 0.0, 0.602), m_frame, col, bevel=0.008)

    # Bottom deck (0.176): Collector art books & display box
    for i, fm in enumerate([m_fig1, m_fig2, m_fig3, m_fig4]):
        add_box(f"ArtBook_{i}", 0.032, 0.22, 0.28, (-0.26 + i * 0.038, 0.03, 0.318), fm, col, bevel=0.003)
    add_box("HeroBox", 0.22, 0.18, 0.24, (0.14, 0.03, 0.298), m_frame, col, bevel=0.005)


# ---------------------------------------------------------------------------
# 2. Wall-Mounted Graded TCG Card Display Frame (0.62 x 0.045 x 0.50 m, wall-centered Z=0)
# ---------------------------------------------------------------------------

def build_tcg_frame(col):
    m_frame = make_mat("PrimaryMat", "#14161e", roughness=0.35, metallic=0.55)
    m_led = make_mat("AccentGlow", "#eab308", roughness=0.25, emission_hex="#eab308", emission_strength=1.9)
    m_back = make_mat("FrameVelvet", "#0c0e14", roughness=0.88)
    m_slab = make_mat("SlabAcrylic", "#e6f4ff", roughness=0.08, alpha=0.38)
    m_label = make_mat("GradeLabel", "#e8edf5", roughness=0.35)
    card_cols = ["#9333ea", "#06b6d4", "#f59e0b", "#ef4444", "#10b981", "#ec4899"]
    m_cards = [make_mat(f"HoloCard_{i}", c, roughness=0.18, metallic=0.65, emission_hex=c, emission_strength=0.45) for i, c in enumerate(card_cols)]

    W, D, H = 0.62, 0.045, 0.50
    # Outer shadowbox frame + velvet backing + subtle LED perimeter trim
    add_box("TCGBack", W - 0.02, 0.012, H - 0.02, (0, D/2 - 0.008, 0), m_back, col, bevel=0.002)
    add_box("TCGTop", W, D, 0.026, (0, 0, H/2 - 0.013), m_frame, col, bevel=0.004)
    add_box("TCGBot", W, D, 0.026, (0, 0, -H/2 + 0.013), m_frame, col, bevel=0.004)
    add_box("TCGL", 0.026, D, H, (-W/2 + 0.013, 0, 0), m_frame, col, bevel=0.004)
    add_box("TCGR", 0.026, D, H, (W/2 - 0.013, 0, 0), m_frame, col, bevel=0.004)
    add_box("TCGAccentBar", W - 0.06, 0.006, 0.008, (0, -D/2 + 0.012, H/2 - 0.028), m_led, col, bevel=0.002)
    # Center divider ledge
    add_box("TCGMidLedge", W - 0.05, 0.026, 0.012, (0, 0.004, -0.006), m_frame, col, bevel=0.002)

    # 6 Graded Acrylic Slabs (3 columns x 2 rows)
    idx = 0
    for row, rz in enumerate((0.112, -0.112)):
        for col_i, rx in enumerate((-0.178, 0.0, 0.178)):
            # Clear PSA/CGC-style graded slab housing
            add_box(f"SlabCase_{idx}", 0.115, 0.012, 0.175, (rx, 0.002, rz), m_slab, col, bevel=0.003)
            # Top grade label strip
            add_box(f"SlabLabel_{idx}", 0.098, 0.005, 0.028, (rx, 0.001, rz + 0.064), m_label, col, bevel=0.001)
            # Holo card face inside slab
            add_box(f"SlabCard_{idx}", 0.088, 0.004, 0.118, (rx, 0.001, rz - 0.014), m_cards[idx], col, bevel=0.001)
            idx += 1


# ---------------------------------------------------------------------------
# 3. Motorsport F1 Wall Shelf (0.76 x 0.22 x 0.24 m, wall-centered Z=0)
# ---------------------------------------------------------------------------

def build_f1_shelf(col):
    m_carbon = make_mat("PrimaryMat", "#181b22", roughness=0.34, metallic=0.35)
    m_teal = make_mat("AccentGlow", "#00d2be", roughness=0.26, metallic=0.25, emission_hex="#00d2be", emission_strength=1.4)
    m_tire = make_mat("SlickTire", "#101114", roughness=0.78)
    m_silver = make_mat("AeroSilver", "#c7cfd9", roughness=0.22, metallic=0.88)
    m_visor = make_mat("HelmetVisor", "#0b0d12", roughness=0.10, metallic=0.92)

    W, D = 0.76, 0.22
    sz = -0.075
    # Carbon shelf deck + front teal LED strip + back mounting lip
    add_box("ShelfDeck", W, D, 0.028, (0, 0, sz), m_carbon, col, bevel=0.005)
    add_box("ShelfBackLip", W, 0.016, 0.085, (0, D/2 - 0.008, sz + 0.032), m_carbon, col, bevel=0.003)
    add_box("ShelfTealStrip", W - 0.02, 0.008, 0.008, (0, -D/2 - 0.001, sz), m_teal, col, bevel=0.002)

    # Sculpted Miniature F1 Car (resting on left-center of shelf, facing +X)
    cx, cy, cz = -0.11, -0.01, sz + 0.014
    # Floor plank + tapered nosecone + sculpted sidepods + engine cover fin
    add_box("F1Floor", 0.36, 0.11, 0.008, (cx, cy, cz + 0.014), m_carbon, col, bevel=0.002)
    add_cyl("F1Nose", 0.024, 0.010, 0.18, (cx + 0.13, cy, cz + 0.032), m_silver, col, segs=14, rot=(0, math.pi/2, 0))
    add_box("F1Monocoque", 0.17, 0.056, 0.044, (cx - 0.01, cy, cz + 0.038), m_carbon, col, bevel=0.012)
    add_box("F1EngineCover", 0.15, 0.034, 0.048, (cx - 0.09, cy, cz + 0.052), m_silver, col, bevel=0.010)
    for sy in (-1, 1):
        add_box(f"F1Sidepod_{sy}", 0.14, 0.034, 0.032, (cx - 0.04, cy + sy * 0.042, cz + 0.030), m_teal, col, bevel=0.010)
    # Front wing & rear wing + endplates
    add_box("F1FrontWing", 0.036, 0.155, 0.008, (cx + 0.21, cy, cz + 0.016), m_carbon, col, bevel=0.002)
    add_box("F1RearWingTop", 0.032, 0.108, 0.012, (cx - 0.185, cy, cz + 0.076), m_teal, col, bevel=0.003)
    for sy in (-1, 1):
        add_box(f"F1RearEnd_{sy}", 0.042, 0.006, 0.058, (cx - 0.185, cy + sy * 0.054, cz + 0.052), m_carbon, col, bevel=0.001)
    # Halo hoop
    add_tube("F1Halo", [(cx + 0.04, cy, cz + 0.055), (cx + 0.01, cy - 0.022, cz + 0.068), (cx - 0.03, cy - 0.022, cz + 0.056)], [0.004]*3, m_carbon, col)
    add_tube("F1HaloR", [(cx + 0.04, cy, cz + 0.055), (cx + 0.01, cy + 0.022, cz + 0.068), (cx - 0.03, cy + 0.022, cz + 0.056)], [0.004]*3, m_carbon, col)
    # 4 Slick Pirelli-style tires with teal rim rings
    for fx, rad, wid in ((0.145, 0.025, 0.026), (-0.135, 0.027, 0.032)):
        for sy in (-1, 1):
            add_cyl(f"F1Tire_{fx}_{sy}", rad, rad, wid, (cx + fx, cy + sy * 0.066, cz + rad), m_tire, col, segs=18, rot=(math.pi/2, 0, 0), bevel=0.004)
            add_cyl(f"F1Rim_{fx}_{sy}", rad * 0.56, rad * 0.56, wid + 0.002, (cx + fx, cy + sy * 0.066, cz + rad), m_teal, col, segs=14, rot=(math.pi/2, 0, 0), bevel=0.001)

    # Mini Racing Helmet on right side of shelf
    hx, hy, hz = 0.25, -0.01, sz + 0.014
    add_cyl("HelmBase", 0.042, 0.036, 0.012, (hx, hy, hz + 0.006), m_carbon, col, segs=20)
    add_cyl("HelmPost", 0.009, 0.009, 0.035, (hx, hy, hz + 0.028), m_silver, col, segs=12)
    add_sphere("HelmShell", 0.056, (hx, hy, hz + 0.088), m_silver, col, scale=(0.95, 1.08, 0.92), u=20, v=14)
    add_sphere("HelmVisor", 0.055, (hx, hy - 0.014, hz + 0.092), m_visor, col, scale=(0.92, 0.88, 0.42), u=18, v=10)
    add_box("HelmStripe", 0.016, 0.092, 0.012, (hx, hy + 0.004, hz + 0.136), m_teal, col, bevel=0.004)


# ---------------------------------------------------------------------------
# 4. Low Circular Lounge Coffee Table (0.76 x 0.76 x 0.38 m)
# ---------------------------------------------------------------------------

def build_coffee_table(col):
    m_wood = make_mat("PrimaryMat", "#6e4b34", roughness=0.44)
    m_legs = make_mat("AccentMat", "#181a22", roughness=0.35, metallic=0.62)
    m_book = make_mat("CoffeeBook", "#253042", roughness=0.65)
    m_book2 = make_mat("CoffeeBook2", "#c85a3a", roughness=0.65)
    m_mug = make_mat("CeramicMug", "#e8e3d9", roughness=0.30)

    R, H = 0.38, 0.38
    # Sculpted chamfered tabletop + subtle raised tray rim
    add_cyl("TableTop", R, R, 0.028, (0, 0, H - 0.014), m_wood, col, segs=40, bevel=0.006)
    # Lower circular magazine shelf
    add_cyl("TableLowerShelf", R * 0.68, R * 0.68, 0.018, (0, 0, 0.13), m_wood, col, segs=32, bevel=0.004)
    # 3 gracefully splayed tapered legs
    for i in range(3):
        ang = math.radians(i * 120.0 + 30.0)
        ca, sa = math.cos(ang), math.sin(ang)
        p_bot = (ca * (R * 0.76), sa * (R * 0.76), 0.004)
        p_top = (ca * (R * 0.60), sa * (R * 0.60), H - 0.024)
        add_tube(f"TableLeg_{i}", [p_bot, p_top], [0.014, 0.022], m_legs, col, bevel_res=3, res_u=6)

    # Stacked art books + ceramic mug on top
    add_box("Book1", 0.24, 0.18, 0.026, (-0.11, 0.04, H + 0.013), m_book, col, bevel=0.003, rot=(0, 0, 0.22))
    add_box("Book2", 0.19, 0.14, 0.022, (-0.10, 0.05, H + 0.037), m_book2, col, bevel=0.003, rot=(0, 0, -0.14))
    add_cyl("Mug", 0.036, 0.038, 0.082, (0.14, -0.08, H + 0.041), m_mug, col, segs=18, bevel=0.003)


# ---------------------------------------------------------------------------
# 5. Layered Blackout + Sheer Pleated Curtains (1.84 x 0.16 x 2.05 m, Z=0 bottom)
# ---------------------------------------------------------------------------

def build_layered_curtains(col):
    m_blackout = make_mat("PrimaryMat", "#232734", roughness=0.86, specular=0.14)
    m_rod = make_mat("AccentMat", "#181a22", roughness=0.30, metallic=0.82)
    m_sheer = make_mat("SheerLinen", "#f2eee6", roughness=0.88, alpha=0.45)

    W, H = 1.84, 2.05
    rod_z = H - 0.035
    # Double curtain rod + finial caps + 3 wall brackets
    add_cyl("RodFront", 0.012, 0.012, W + 0.16, (0, -0.025, rod_z), m_rod, col, segs=16, rot=(0, math.pi/2, 0), bevel=0.002)
    add_cyl("RodBack", 0.009, 0.009, W + 0.08, (0, 0.022, rod_z), m_rod, col, segs=14, rot=(0, math.pi/2, 0), bevel=0.001)
    for sx in (-1, 1):
        add_sphere(f"Finial_{sx}", 0.022, (sx * (W/2 + 0.085), -0.025, rod_z), m_rod, col, u=14, v=10)
    for bx in (-W * 0.44, 0.0, W * 0.44):
        add_box(f"Bracket_{bx}", 0.018, 0.095, 0.028, (bx, 0.022, rod_z), m_rod, col, bevel=0.003)

    # Helper to build smoothly pleated flowing cloth sheet
    def make_pleat_panel(name, x0, x1, y_off, z_bot, z_top, pleats, amp, mat):
        bm = bmesh.new()
        nx, nz = pleats * 6, 18
        grid = []
        for iz in range(nz + 1):
            tz = iz / nz
            z = z_bot + tz * (z_top - z_bot)
            # Slight graceful bottom flare
            flare = 1.0 + 0.05 * ((1.0 - tz) ** 1.8)
            xc = (x0 + x1) * 0.5
            hw = (x1 - x0) * 0.5 * flare
            row = []
            for ix in range(nx + 1):
                tx = ix / nx
                x = xc - hw + tx * (2.0 * hw)
                wave = math.sin(tx * pleats * 2.0 * math.pi) * amp * (0.75 + 0.35 * (1.0 - tz))
                row.append(bm.verts.new((x, y_off + wave, z)))
            grid.append(row)
        for iz in range(nz):
            for ix in range(nx):
                bm.faces.new((grid[iz][ix], grid[iz][ix + 1], grid[iz + 1][ix + 1], grid[iz + 1][ix]))
        obj = finalize(name, bm, mat, col, smooth=True)
        sol = obj.modifiers.new("Solidify", "SOLIDIFY")
        sol.thickness = 0.007
        sol.offset = 0.0
        return obj

    # Soft translucent inner sheer drape spanning center window
    make_pleat_panel("SheerCenter", -W * 0.42, W * 0.42, 0.022, 0.04, rod_z - 0.01, 10, 0.016, m_sheer)
    # Thick pleated blackout panels framing left & right
    make_pleat_panel("BlackoutL", -W * 0.49, -W * 0.16, -0.025, 0.02, rod_z, 5, 0.028, m_blackout)
    make_pleat_panel("BlackoutR", W * 0.16, W * 0.49, -0.025, 0.02, rod_z, 5, 0.028, m_blackout)


# ---------------------------------------------------------------------------
# 6. Compact Plush Loveseat / Cyber Couch (1.36 x 0.76 x 0.78 m)
# ---------------------------------------------------------------------------

def build_loveseat(col):
    m_uphol = make_mat("PrimaryMat", "#2a2e3a", roughness=0.84, specular=0.14)
    m_accent = make_mat("AccentMat", "#e06d44", roughness=0.82, specular=0.14)
    m_leg = make_mat("SofaLeg", "#201916", roughness=0.45)

    W, D, H = 1.36, 0.76, 0.78
    # 4 tapered wooden/dark legs
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_cyl(f"SofaLeg_{sx}_{sy}", 0.015, 0.024, 0.14, (sx * (W/2 - 0.09), sy * (D/2 - 0.09), 0.07), m_leg, col, segs=14)
    # Upholstered base deck & rounded back frame
    add_box("SofaBase", W - 0.04, D - 0.04, 0.16, (0, 0.0, 0.22), m_uphol, col, bevel=0.024, segs=3)
    add_box("SofaBackFrame", W - 0.06, 0.16, 0.46, (0, D/2 - 0.10, 0.48), m_uphol, col, bevel=0.032, segs=3)
    # Rounded plush side armrests
    for sx in (-1, 1):
        add_box(f"SofaArm_{sx}", 0.14, D - 0.06, 0.36, (sx * (W/2 - 0.08), -0.01, 0.42), m_uphol, col, bevel=0.036, segs=3)
    # Twin sculpted seat cushions & plush reclining back cushions
    for sx in (-1, 1):
        add_cushion(f"SeatCush_{sx}", 0.54, 0.56, 0.15, (sx * 0.275, -0.06, 0.365), m_uphol, col, subsurf=1)
        add_cushion(f"BackCush_{sx}", 0.53, 0.17, 0.37, (sx * 0.275, 0.19, 0.58), m_uphol, col, rot=(math.radians(-14), 0, 0), subsurf=1)
    # Contrasting corner throw pillow
    add_cushion("ThrowPillow", 0.34, 0.12, 0.32, (-0.43, 0.04, 0.52), m_accent, col, rot=(math.radians(-18), math.radians(12), math.radians(26)), subsurf=1)


# ---------------------------------------------------------------------------
# 7. Analog Synthesizer & Audio Rack Stand (0.78 x 0.42 x 0.92 m)
# ---------------------------------------------------------------------------

def build_synth_rack(col):
    m_body = make_mat("PrimaryMat", "#181a22", roughness=0.38, metallic=0.65)
    m_glow = make_mat("AccentGlow", "#00e5ff", roughness=0.22, emission_hex="#00e5ff", emission_strength=2.2)
    m_walnut = make_mat("SynthCheek", "#6e472d", roughness=0.44)
    m_white = make_mat("WhiteKey", "#eceef2", roughness=0.26)
    m_black = make_mat("BlackKey", "#101116", roughness=0.32)

    W, D, H = 0.78, 0.42, 0.92
    # Z-style heavy matte-steel studio stand
    for sx in (-1, 1):
        add_box(f"SynthFoot_{sx}", 0.036, D, 0.028, (sx * 0.32, 0, 0.014), m_body, col, bevel=0.004)
        add_tube(f"SynthStrut_{sx}", [(sx * 0.32, 0.12, 0.02), (sx * 0.32, -0.06, 0.76)], [0.022, 0.020], m_body, col)
        add_box(f"SynthTopArm_{sx}", 0.032, 0.36, 0.026, (sx * 0.32, 0.0, 0.77), m_body, col, bevel=0.003)
    add_box("SynthCrossBar", 0.64, 0.032, 0.032, (0, 0.03, 0.42), m_body, col, bevel=0.004)
    # Lower studio amp / audio interface deck
    add_box("AmpShelf", 0.64, 0.30, 0.022, (0, 0.03, 0.32), m_body, col, bevel=0.003)
    add_box("AmpUnit", 0.42, 0.24, 0.11, (0, 0.03, 0.385), m_body, col, bevel=0.005)
    add_box("AmpMeter", 0.16, 0.008, 0.026, (-0.08, -0.091, 0.39), m_glow, col, bevel=0.002)

    # Analog Synthesizer Chassis w/ Walnut Side Cheeks (tilted 8 deg toward player)
    tilt = math.radians(8.0)
    sy_z = 0.835
    add_box("SynthChassis", W - 0.04, 0.34, 0.065, (0, 0.0, sy_z), m_body, col, bevel=0.006, rot=(tilt, 0, 0))
    for sx in (-1, 1):
        add_box(f"SynthCheek_{sx}", 0.026, 0.36, 0.078, (sx * (W/2 - 0.014), 0.0, sy_z + 0.004), m_walnut, col, bevel=0.005, rot=(tilt, 0, 0))
    # 22 White keys + 15 Black keys
    n_white = 22
    kw = (W - 0.14) / n_white
    for i in range(n_white):
        kx = -(W - 0.14)/2 + (i + 0.5) * kw
        add_box(f"WKey_{i}", kw * 0.88, 0.11, 0.018, (kx, -0.105, sy_z + 0.024), m_white, col, bevel=0.0015, rot=(tilt, 0, 0))
        if (i % 7) not in (2, 6) and i < n_white - 1:
            add_box(f"BKey_{i}", kw * 0.56, 0.068, 0.018, (kx + kw * 0.5, -0.082, sy_z + 0.036), m_black, col, bevel=0.001, rot=(tilt, 0, 0))
    # Glowing OLED display + row of synth rotary knobs
    add_box("SynthOLED", 0.11, 0.048, 0.008, (-0.18, 0.075, sy_z + 0.044), m_glow, col, bevel=0.002, rot=(tilt, 0, 0))
    for k in range(8):
        add_cyl(f"SynthKnob_{k}", 0.011, 0.009, 0.018, (-0.04 + k * 0.046, 0.072, sy_z + 0.050), m_body, col, segs=12, rot=(tilt, 0, 0))
    add_box("SynthLEDStrip", 0.34, 0.008, 0.006, (0.12, 0.125, sy_z + 0.052), m_glow, col, bevel=0.001, rot=(tilt, 0, 0))


# ---------------------------------------------------------------------------
# 8. Retro Mini Arcade Cabinet (0.56 x 0.56 x 1.54 m)
# ---------------------------------------------------------------------------

def build_arcade_cab(col):
    m_cab = make_mat("PrimaryMat", "#181a24", roughness=0.40, metallic=0.15)
    m_neon = make_mat("AccentGlow", "#ff2a85", roughness=0.22, emission_hex="#ff2a85", emission_strength=2.4)
    m_crt = make_mat("ArcadeCRT", "#00e5ff", roughness=0.12, emission_hex="#00c4ff", emission_strength=1.5)
    m_btn = make_mat("ArcadeBtnY", "#fcee0a", roughness=0.28, emission_hex="#fcee0a", emission_strength=0.9)
    m_coin = make_mat("CoinDoor", "#262a34", roughness=0.32, metallic=0.78)

    W, D, H = 0.56, 0.56, 1.54
    # Lower pedestal + angled control deck + recessed CRT hood + overhanging marquee box
    add_box("ArcBase", W, D * 0.86, 0.82, (0, 0.03, 0.41), m_cab, col, bevel=0.006)
    add_box("ArcDeck", W, 0.28, 0.08, (0, -0.14, 0.85), m_cab, col, bevel=0.008, rot=(math.radians(10), 0, 0))
    add_box("ArcUpperBack", W, 0.34, 0.68, (0, 0.10, 1.16), m_cab, col, bevel=0.006)
    add_box("ArcMarqueeBox", W, 0.46, 0.16, (0, 0.02, 1.46), m_cab, col, bevel=0.006)
    # Sculpted side cheeks connecting deck to marquee
    for sx in (-1, 1):
        add_box(f"ArcCheek_{sx}", 0.026, 0.44, 0.68, (sx * (W/2 - 0.013), 0.02, 1.18), m_cab, col, bevel=0.004)
        # Glowing side T-molding trim
        add_box(f"ArcTrim_{sx}", 0.010, 0.010, 1.50, (sx * (W/2 - 0.006), -0.20, 0.77), m_neon, col, bevel=0.002)

    # Glowing Marquee & Angled CRT Screen
    add_box("ArcMarqueeGlow", W - 0.05, 0.014, 0.12, (0, -0.205, 1.455), m_neon, col, bevel=0.003, rot=(math.radians(-12), 0, 0))
    add_box("ArcScreen", W - 0.09, 0.016, 0.36, (0, -0.06, 1.14), m_crt, col, bevel=0.005, rot=(math.radians(-18), 0, 0))

    # Twin joysticks + 6 arcade buttons
    for sx in (-0.12, 0.06):
        add_cyl(f"Stick_{sx}", 0.005, 0.005, 0.055, (sx, -0.15, 0.91), m_coin, col, segs=10)
        add_sphere(f"BallTop_{sx}", 0.018, (sx, -0.15, 0.945), m_neon, col, u=12, v=10)
    for bx, by in ((-0.04, -0.14), (-0.01, -0.16), (0.02, -0.14), (0.14, -0.14), (0.17, -0.16), (0.20, -0.14)):
        add_cyl(f"ArcBtn_{bx}_{by}", 0.013, 0.013, 0.012, (bx, by, 0.896), m_btn, col, segs=12)

    # Coin return door with glowing red/pink coin slots
    add_box("CoinPlate", 0.20, 0.016, 0.24, (0, -0.212, 0.50), m_coin, col, bevel=0.003)
    for sx in (-0.04, 0.04):
        add_box(f"CoinSlot_{sx}", 0.024, 0.008, 0.036, (sx, -0.222, 0.54), m_neon, col, bevel=0.001)


# ---------------------------------------------------------------------------
# 9. Illuminated Dual-Tier Wall Display Blade Rack (0.86 x 0.12 x 0.48 m, wall-centered Z=0)
# ---------------------------------------------------------------------------

def build_katana_rack(col):
    m_rack = make_mat("PrimaryMat", "#14161e", roughness=0.34, metallic=0.58)
    m_led = make_mat("AccentGlow", "#ff2a85", roughness=0.22, emission_hex="#ff2a85", emission_strength=2.4)
    m_steel = make_mat("BladeSteel", "#d8e0ec", roughness=0.14, metallic=0.95)
    m_wrap = make_mat("HiltWrap", "#1e222e", roughness=0.78)
    m_guard = make_mat("TsubaGold", "#d4a135", roughness=0.24, metallic=0.88)

    # Matte-black backplate with glowing halo neon bar + twin cradle brackets
    add_box("RackBack", 0.62, 0.018, 0.34, (0, 0.045, 0), m_rack, col, bevel=0.005)
    add_box("RackNeonBar", 0.56, 0.010, 0.012, (0, 0.032, 0.135), m_led, col, bevel=0.003)
    add_box("RackNeonBarBot", 0.56, 0.010, 0.012, (0, 0.032, -0.135), m_led, col, bevel=0.003)
    for sx in (-0.20, 0.20):
        add_box(f"RackPost_{sx}", 0.026, 0.075, 0.28, (sx, 0.012, 0), m_rack, col, bevel=0.004)

    # Two sleek gently curved stylized collector blades + wrapped hilts & gold guards
    for idx, bz in enumerate((0.068, -0.068)):
        pts = [(-0.18, -0.018, bz), (0.04, -0.018, bz + 0.004), (0.26, -0.018, bz + 0.016), (0.41, -0.018, bz + 0.034)]
        add_tube(f"Blade_{idx}", pts, [0.010, 0.010, 0.009, 0.003], m_steel, col, bevel_res=3, res_u=14)
        # Wrapped hilt + golden guard disc
        add_cyl(f"Hilt_{idx}", 0.014, 0.013, 0.21, (-0.30, -0.018, bz - 0.002), m_wrap, col, segs=12, rot=(0, math.pi/2, 0))
        add_cyl(f"Guard_{idx}", 0.028, 0.028, 0.008, (-0.19, -0.018, bz), m_guard, col, segs=16, rot=(0, math.pi/2, 0))


# ---------------------------------------------------------------------------
# 10. Illuminated Bonsai & Grow-Light Pedestal Stand (0.46 x 0.46 x 0.98 m)
# ---------------------------------------------------------------------------

def build_bonsai_stand(col):
    m_wood = make_mat("PrimaryMat", "#6e4b34", roughness=0.48)
    m_halo = make_mat("AccentGlow", "#ffcf86", roughness=0.24, emission_hex="#ffcf86", emission_strength=2.2)
    m_pot = make_mat("BonsaiPot", "#1e222b", roughness=0.42)
    m_trunk = make_mat("BonsaiTrunk", "#4a3324", roughness=0.82)
    m_leaf = make_mat("BonsaiLeaf", "#3d7a4a", roughness=0.76)

    W, H_stand = 0.40, 0.58
    # Mid-century pedestal table with lower shelf
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_cyl(f"BonLeg_{sx}_{sy}", 0.012, 0.015, H_stand, (sx * 0.15, sy * 0.15, H_stand/2), m_wood, col, segs=12)
    add_box("BonTop", W, W, 0.024, (0, 0, H_stand - 0.012), m_wood, col, bevel=0.004)
    add_box("BonLow", W - 0.08, W - 0.08, 0.018, (0, 0, 0.18), m_wood, col, bevel=0.003)

    # Low rectangular ceramic bonsai pot + soil
    pz = H_stand + 0.036
    add_box("BonsaiPot", 0.26, 0.19, 0.072, (0, 0, pz), m_pot, col, bevel=0.008)
    # Sculpted curved organic bonsai trunk & branches
    add_tube("BonsaiTrunkMain", [(0.0, 0.0, pz + 0.02), (-0.03, 0.01, pz + 0.10), (0.04, -0.01, pz + 0.18), (-0.01, 0.0, pz + 0.25)], [0.026, 0.020, 0.015, 0.010], m_trunk, col)
    add_tube("BonsaiBranchL", [(-0.02, 0.01, pz + 0.12), (-0.09, -0.02, pz + 0.16), (-0.13, -0.01, pz + 0.18)], [0.012, 0.008, 0.005], m_trunk, col)
    add_tube("BonsaiBranchR", [(0.03, -0.01, pz + 0.17), (0.10, 0.02, pz + 0.20), (0.13, 0.01, pz + 0.21)], [0.011, 0.008, 0.005], m_trunk, col)

    # Soft layered cloud-pruned bonsai foliage pads
    for i, (lx, ly, lz, sc) in enumerate([
        (-0.12, -0.01, pz + 0.20, (0.095, 0.075, 0.038)),
        (0.12, 0.01, pz + 0.23, (0.090, 0.072, 0.036)),
        (-0.01, 0.0, pz + 0.28, (0.115, 0.088, 0.046)),
        (0.05, -0.04, pz + 0.26, (0.068, 0.058, 0.032)),
    ]):
        add_sphere(f"BonsaiPad_{i}", 1.0, (lx, ly, lz), m_leaf, col, scale=sc, u=16, v=10)

    # Graceful glowing halo grow-light ring arching over the bonsai
    add_tube("HaloPost", [(0.0, 0.14, H_stand), (0.0, 0.15, 0.94), (0.0, 0.06, 0.96)], [0.007, 0.007, 0.006], m_pot, col)
    ring_pts = [(0.11 * math.cos(2 * math.pi * j / 16), 0.11 * math.sin(2 * math.pi * j / 16), 0.96) for j in range(17)]
    add_tube("HaloRing", ring_pts, [0.008] * len(ring_pts), m_halo, col, bevel_res=3, res_u=6)


# ---------------------------------------------------------------------------
# Build, Export All 10 GLBs, and Render Single 5x2 Contact Sheet
# ---------------------------------------------------------------------------

ASSETS = [
    ("collector_cabinet", "sams-collector-cabinet.glb", build_collector_cabinet, 0.0),
    ("tcg_frame",         "sams-tcg-frame.glb",         build_tcg_frame,         0.85),
    ("f1_shelf",          "sams-f1-shelf.glb",          build_f1_shelf,          0.75),
    ("coffee_table",      "sams-coffee-table.glb",      build_coffee_table,      0.0),
    ("layered_curtains",  "sams-layered-curtains.glb",  build_layered_curtains,  0.0),
    ("loveseat",          "sams-loveseat.glb",          build_loveseat,          0.0),
    ("synth_rack",        "sams-synth-rack.glb",        build_synth_rack,        0.0),
    ("arcade_cab",        "sams-arcade.glb",            build_arcade_cab,        0.0),
    ("katana_rack",       "sams-katana-rack.glb",       build_katana_rack,       0.85),
    ("bonsai_stand",      "sams-bonsai-stand.glb",      build_bonsai_stand,      0.0),
]


def export_all_assets():
    for name, fname, builder, _ in ASSETS:
        reset_scene()
        col = get_col(f"Asset_{name}")
        builder(col)
        path = export_col_glb(col, fname)
        print(f"Exported {fname}: {os.path.getsize(path):,} bytes")


def render_contact_sheet():
    reset_scene()
    scene = bpy.context.scene
    # Arrange all 10 assets cleanly in two rows of 5 facing -Y for one crisp Cycles overview render!
    col = get_col("Showcase")
    for idx, (name, _, builder, z_lift) in enumerate(ASSETS):
        row = idx // 5
        ci = idx % 5
        sub = get_col(f"Show_{name}")
        builder(sub)
        ox = (ci - 2.0) * 1.95
        oy = row * 2.25
        for o in sub.objects:
            o.location = (o.location.x + ox, o.location.y + oy, o.location.z + z_lift)

    # Studio floor & lights
    floor_bm = bmesh.new()
    bmesh.ops.create_grid(floor_bm, x_segments=1, y_segments=1, size=24.0)
    bmesh.ops.translate(floor_bm, verts=floor_bm.verts, vec=(0.0, 1.0, -0.002))
    finalize("Floor", floor_bm, make_mat("StudioFloor", "#232630", roughness=0.78), col, smooth=False)

    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 36
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 820
    scene.render.image_settings.file_format = "PNG"

    world = bpy.data.worlds.new("W")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.14, 0.16, 0.20, 1.0)
    bg.inputs["Strength"].default_value = 0.75

    def add_area(nm, loc, target, energy, size, color=(1.0, 0.98, 0.95)):
        ld = bpy.data.lights.new(nm, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(nm, ld)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        link_obj(lo, col)

    add_area("Key", (-4.5, -6.5, 5.5), (0.0, 1.0, 0.8), 1600, 4.5)
    add_area("Fill", (5.5, -5.5, 4.0), (0.0, 1.0, 0.8), 900, 5.0, (0.86, 0.92, 1.0))
    add_area("Rim", (0.0, 6.5, 5.0), (0.0, 1.0, 0.8), 1200, 5.0)

    cd = bpy.data.cameras.new("Cam")
    cd.lens = 36.0
    co = bpy.data.objects.new("Cam", cd)
    co.location = (0.0, -7.8, 3.35)
    co.rotation_euler = (Vector((0.0, 0.95, 0.78)) - co.location).to_track_quat("-Z", "Y").to_euler()
    link_obj(co, col)
    scene.camera = co

    out_path = os.path.join(SCRATCH_DIR, "variety-pack-preview.png")
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print("Saved contact sheet:", out_path)


if __name__ == "__main__":
    export_all_assets()
    render_contact_sheet()

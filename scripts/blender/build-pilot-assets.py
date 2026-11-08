# SPEC-036 — dựng 10 model nội thất low-poly cho bộ pilot.
# Chạy: blender -b --factory-startup --python scripts/blender/build-pilot-assets.py
# Tất định: không ngẫu nhiên, không asset ngoài, không đọc preference người dùng (R-5).
# Trục: Blender +Z lên; add-on glTF tự đổi sang +Y khi xuất (export_yup=True).
# Mặt sàn ở z = 0. Mỗi model dùng ĐÚNG MỘT material màu phẳng → 1 primitive (R-3, R-4).
import math
import os

import bpy

OUT = os.environ.get("PILOT_OUT", "/tmp/pilot-assets")
os.makedirs(OUT, exist_ok=True)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def color_mat(name, rgb):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = 0.85
    bsdf.inputs["Metallic"].default_value = 0.0
    return m


def box(x, y, z, sx, sy, sz, rot_z=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(x, y, z))
    o = bpy.context.object
    o.scale = (sx, sy, sz)
    if rot_z:
        o.rotation_euler = (0.0, 0.0, math.radians(rot_z))
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return o


def cone(x, y, z, r, h, verts=6):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=0.0, depth=h, location=(x, y, z))
    return bpy.context.object


def cyl(x, y, z, r, h, verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=(x, y, z))
    return bpy.context.object


def finish(name, objs, rgb):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = name
    obj.data.name = name
    obj.data.materials.clear()
    obj.data.materials.append(color_mat(name, rgb))
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, name + ".glb"),
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_materials="EXPORT",
    )
    print("PILOT_EXPORTED", name)


UNITS = {}  # tên model -> hàm dựng


def build_desk():
    return [
        box(0.0, 0.0, 0.72, 1.2, 0.6, 0.05),
        box(0.55, 0.25, 0.35, 0.06, 0.06, 0.70),
        box(-0.55, 0.25, 0.35, 0.06, 0.06, 0.70),
        box(0.55, -0.25, 0.35, 0.06, 0.06, 0.70),
        box(-0.55, -0.25, 0.35, 0.06, 0.06, 0.70),
        box(0.25, 0.29, 0.55, 0.5, 0.03, 0.25),
    ]


def build_chair():
    return [
        box(0.0, 0.0, 0.45, 0.45, 0.45, 0.05),
        box(0.0, -0.20, 0.72, 0.45, 0.05, 0.54),
        box(0.19, 0.19, 0.22, 0.05, 0.05, 0.44),
        box(-0.19, 0.19, 0.22, 0.05, 0.05, 0.44),
        box(0.19, -0.19, 0.22, 0.05, 0.05, 0.44),
        box(-0.19, -0.19, 0.22, 0.05, 0.05, 0.44),
    ]


def build_table():
    return [
        cyl(0.0, 0.0, 0.70, 0.50, 0.06, 16),
        cyl(0.0, 0.0, 0.35, 0.06, 0.68, 12),
        cyl(0.0, 0.0, 0.02, 0.28, 0.04, 12),
    ]


def build_bookcase():
    objs = [
        box(0.45, 0.0, 0.90, 0.05, 0.35, 1.80),
        box(-0.45, 0.0, 0.90, 0.05, 0.35, 1.80),
        box(0.0, 0.16, 0.90, 0.90, 0.03, 1.80),
    ]
    for z in (0.02, 0.36, 0.72, 1.08, 1.44, 1.78):
        objs.append(box(0.0, 0.0, z, 0.86, 0.32, 0.04))
    return objs


def build_cabinet():
    return [
        box(0.0, 0.0, 0.80, 0.90, 0.45, 1.60),
        box(0.22, 0.24, 0.80, 0.42, 0.03, 1.50),
        box(-0.22, 0.24, 0.80, 0.42, 0.03, 1.50),
        box(0.06, 0.27, 0.80, 0.03, 0.03, 0.25),
        box(-0.06, 0.27, 0.80, 0.03, 0.03, 0.25),
    ]


def build_board():
    return [
        box(0.0, 0.0, 1.30, 2.00, 0.05, 1.20),
        box(0.0, 0.0, 1.92, 2.10, 0.07, 0.06),
        box(0.0, 0.0, 0.68, 2.10, 0.07, 0.06),
        box(1.02, 0.0, 1.30, 0.06, 0.07, 1.30),
        box(-1.02, 0.0, 1.30, 0.06, 0.07, 1.30),
        box(0.0, 0.03, 0.62, 1.90, 0.10, 0.03),
    ]


def build_podium():
    return [
        box(0.0, 0.0, 0.05, 0.95, 0.65, 0.10),
        box(0.0, 0.0, 0.50, 0.70, 0.45, 0.80),
        box(0.0, -0.05, 0.94, 0.85, 0.55, 0.06),
    ]


def build_plant():
    objs = [
        cyl(0.0, 0.0, 0.15, 0.16, 0.30, 16),
        cyl(0.0, 0.0, 0.31, 0.14, 0.03, 16),
        cyl(0.0, 0.0, 0.50, 0.02, 0.40, 8),
    ]
    for i in range(6):
        a = i * 60.0
        ox = 0.08 * math.cos(math.radians(a))
        oy = 0.08 * math.sin(math.radians(a))
        objs.append(cone(ox, oy, 0.42 + (i % 3) * 0.07, 0.075, 0.34, 6))
    objs.append(cone(0.0, 0.0, 0.60, 0.09, 0.40, 6))
    return objs


def build_rug():
    return [box(0.0, 0.0, 0.01, 1.60, 2.40, 0.02)]


def build_bin():
    return [
        cyl(0.0, 0.0, 0.25, 0.18, 0.50, 16),
        cyl(0.0, 0.0, 0.50, 0.19, 0.04, 16),
    ]


SPECS = [
    ("desk", build_desk, (0.55, 0.36, 0.20)),
    ("chair", build_chair, (0.42, 0.42, 0.44)),
    ("table", build_table, (0.62, 0.44, 0.26)),
    ("bookcase", build_bookcase, (0.46, 0.30, 0.17)),
    ("cabinet", build_cabinet, (0.72, 0.66, 0.55)),
    ("board", build_board, (0.10, 0.25, 0.16)),
    ("podium", build_podium, (0.58, 0.40, 0.22)),
    ("plant", build_plant, (0.22, 0.45, 0.20)),
    ("rug", build_rug, (0.65, 0.25, 0.25)),
    ("bin", build_bin, (0.35, 0.38, 0.40)),
]

for name, fn, rgb in SPECS:
    reset()
    finish(name, fn(), rgb)

print("PILOT_DONE", len(SPECS))

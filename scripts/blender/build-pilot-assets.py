# SPEC-036 — nội thất dùng chung, Blender 4.5.15 LTS. +Z lên, -Y hướng người xem.
import math
import os

import bpy

OUT = os.environ.get("PILOT_OUT", "/tmp/pilot-assets")
os.makedirs(OUT, exist_ok=True)

OAK, LIGHT, EDGE, DARK = "905630", "B67E4C", "473D34", "593B36"
CREAM, GOLD, INK, GREEN = "E2D8C3", "B88A55", "294253", "31534B"
RED, BLUE, SAGE, PAPER = "9F392D", "5B8796", "9BAF9A", "FFF9E7"
BOOKS = (RED, GOLD, BLUE, GREEN, CREAM, SAGE, INK)


def paint(color, bevel=0):
    obj = bpy.context.object
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel:
        mod = obj.modifiers.new("Round", "BEVEL")
        mod.width = min(bevel, min(obj.dimensions) * 0.28)
        mod.segments = 2
        mod.harden_normals = True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    rgb = tuple(int(color[i:i+2], 16) / 255 for i in (0, 2, 4))
    colors = obj.data.color_attributes.new(name="Color", type="BYTE_COLOR", domain="POINT")
    # Sắc độ tối hơn ở cạnh dưới để tách các lớp gỗ khi thu nhỏ.
    lo = min(v.co.z for v in obj.data.vertices)
    for vertex in obj.data.vertices:
        gain = 0.88 + 0.12 * (vertex.co.z - lo) / obj.dimensions.z
        colors.data[vertex.index].color_srgb = (*[c * gain for c in rgb], 1)
    obj.data.color_attributes.active_color = colors


def box(color, x, y, z, w, d, h, bevel=0.018, tilt=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z))
    obj = bpy.context.object
    obj.scale = (w, d, h)
    obj.rotation_euler.y = math.radians(tilt)
    paint(color, bevel)


def round_piece(color, x, y, z, r, h, top=None):
    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=r, radius2=r if top is None else top,
                                    depth=h, location=(x, y, z))
    paint(color)


def legs(x, y, h):
    for i in (-x, x):
        for j in (-y, y):
            box(EDGE, i, j, h/2, .064, .064, h)
            box(INK, i, j, .045, .071, .071, .09)


def notebook(z):
    box(GREEN, 0, -.03, z+.012, .47, .30, .024, .006)
    for x in (-.11, .11):
        box(PAPER, x, -.03, z+.034, .213, .282, .025, .004)
        for i in range(4):
            box(BLUE, x, .05-i*.05, z+.048, .145, .008, .003, 0)
    box(RED, .31, -.04, z+.015, .021, .225, .026)
    box(GOLD, .31, .056, z+.015, .024, .045, .029)


def desk():
    # Bàn gỗ, yếm sau, hộc kéo và ray kim loại.
    for x in (-.68, .68):
        for y in (-.31, .31):
            box(INK, x, y, .365, .048, .048, .73, .005)
            box(DARK, x, y, .022, .06, .06, .044, .003)
        box(INK, x, 0, .68, .048, .64, .045)
    box(OAK, 0, .328, .51, 1.34, .024, .39, .004)
    box(EDGE, 0, 0, .71, 1.46, .732, .035, .005)
    box(LIGHT, 0, 0, .744, 1.52, .78, .04, .008)
    for z in (.4,.548):
        box(OAK, -.418, 0, z, .43,.59,.143,.007)
        box(GOLD, -.418,-.305,z,.155,.019,.016,.002)
    notebook(.765)


def chair():
    # Ghế học sinh quay về -Z trong Three.js.
    for x in (-.184,.184):
        for y in (-.174,.174):
            h=.79 if y<0 else .42
            box(GREEN,x,y,h/2,.032,.032,h,.003)
            box(INK,x,y,.016,.04,.04,.032,.002)
        box(GREEN,x,0,.26,.03,.35,.025,.003)
    box(OAK,0,0,.43,.454,.42,.039,.005)
    box(LIGHT,0,0,.452,.459,.423,.008,.002)
    for z in (.68,.791):
        box(LIGHT,0,-.2,z,.46,.037,.099,.008)
        for x in (-.184,.184):
            box(INK,x,-.221,z,.015,.007,.016,.002)


def table():
    round_piece(INK, 0, 0, .035, .3, .07, .25)
    round_piece(GREEN, 0, 0, .38, .092, .67)
    round_piece(GOLD, 0, 0, .58, .1, .056)
    round_piece(EDGE, 0, 0, .69, .445, .08, .47)
    round_piece(LIGHT, 0, 0, .75, .482, .06)
    notebook(.78)


def bookcase():
    box(DARK, 0, .17, .94, .9, .04, 1.88)
    for x in (-.445, .445):
        box(OAK, x, 0, .94, .065, .41, 1.88)
    for j in range(6):
        z = .055 + j*.36
        box(LIGHT, 0, 0, z, .89, .4, .05)
        if j == 5:
            break
        for i in range(8):
            if (j == 2 and i > 4) or (j == 4 and i < 2):
                continue
            h = .2 + ((3*i+j) % 5)*.021
            x = -.33+i*.094
            box(BOOKS[(i+3*j) % 7], x, -.03, z+.026+h/2, .086, .295, h, .005 if i % 3 == 0 else 0)
            box(CREAM, x, -.18, z+.08, .057, .009, .022, 0)
    box(EDGE, 0, 0, 1.905, .99, .44, .07)


def cabinet():
    box(EDGE, 0, 0, .85, .95, .47, 1.70)
    box(LIGHT, 0, 0, 1.72, .99, .51, .07)
    for sign in (-1, 1):
        x = .227 * sign
        box(CREAM, x, -.244, .89, .44, .04, 1.56)
        box(SAGE, x, -.275, 1.16, .354, .025, .85)
        for j in range(3):
            box(GREEN, x, -.294, 1.46-j*.063, .18, .025, .017)
        box(GOLD, .07*sign, -.312, .84, .035, .048, .21)


def board():
    box(EDGE,0,0,.797,4.68,.102,1.56,.008)
    box("1A443C",0,-.051,.797,4.57,.022,1.47,.003)
    box(CREAM,0,-.084,.04,4.69,.155,.04,.004)
    for x in (-2.3,2.3):
        box(LIGHT,x,-.06,.798,.018,.027,1.53,.002)
    for i, color in enumerate([PAPER,GOLD,BLUE]):
        box(color,-1.63+i*.14,-.116,.07,.107,.013,.014,.002)
    box("424B4C",1.46,-.099,.083,.24,.086,.046,.008)
    box("CACCAB",1.46,-.099,.109,.24,.086,.014,.003)


def podium():
    box(DARK,0,0,.055,1.58,.68,.11)
    box(OAK,0,0,.478,1.64,.7,.797,.008)
    for i in range(9):
        box(LIGHT if i%2 else OAK,-.735+i*.184,-.355,.49,.179,.023,.734,.003)
    box(EDGE,0,0,.87,1.72,.753,.046,.006)
    box(LIGHT,0,0,.908,1.8,.825,.04,.007)
    for i in range(5):
        box(RED if i%2 else CREAM,-.44+i*.008,-.033,.936+i*.017,.30,.37,.017,.001)


def plant():
    round_piece("B55036", 0, 0, .19, .18, .38, .25)
    round_piece("F49B64", 0, 0, .36, .27, .085)
    round_piece(CREAM, 0, 0, .26, .235, .035)
    round_piece(DARK, 0, 0, .405, .226, .016)
    for i in range(13):
        a = i * 2.4
        r = .205 if i < 7 else .09
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1,
            location=(r*math.cos(a), r*math.sin(a), .58 + i*.025))
        o = bpy.context.object
        o.scale = (.082, .117, .352)
        o.rotation_euler = (0, .94 if i < 7 else .37, a)
        paint((GREEN, "57A760", "AACA5E", "309975")[i % 4])


def rug():
    box("A24735", 0, 0, .012, 2.64, 2.0, .024)
    for i, color in enumerate((CREAM, "D5684E", GOLD, "C55D48")):
        box(color, 0, 0, .026+.004*i, 2.51-i*.09, 1.87-i*.09, .004, 0)
    for sign in (-1, 1):
        for i in range(12):
            box(CREAM, sign*1.337, -.9+i*.163, .009, .1, .073, .016, 0)
        for i in range(7):
            box(CREAM, -.91+i*.302, sign*.68, .044, .112, .079, .005, 0)


def bin():
    round_piece(GREEN, 0, 0, .23, .15, .46, .201)
    round_piece(INK, 0, 0, .465, .215, .053)
    round_piece(SAGE, 0, 0, .502, .225, .048, .155)
    round_piece(DARK, 0, 0, .528, .111, .008)
    round_piece(CREAM, 0, 0, .35, .195, .031)


def export(build):
    name = build.__name__
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.join()
    obj = bpy.context.object
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    obj.location = (0, 0, obj.dimensions.z / 2)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.name = obj.data.name = name
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    bsdf = material.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (.98, .98, .98, 1)
    bsdf.inputs["Roughness"].default_value = .74
    obj.data.materials.append(material)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT, name + ".glb"), export_format="GLB",
        export_apply=True, export_yup=True, export_animations=False,
        export_materials="EXPORT", export_vertex_color="ACTIVE",
    )
    print("PILOT_EXPORTED", name)


for model in (desk, chair, table, bookcase, cabinet, board, podium, plant, rug, bin):
    export(model)

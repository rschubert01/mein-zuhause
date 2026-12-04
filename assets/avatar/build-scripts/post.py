# Post-processing after MPFB character creation (exec'd from build.py)
import bpy, os

TEX = "/tmp/claude-1000/-home-lu-git-projects-becca-game/b5952b19-e59a-4ab4-8d9c-0605a907d318/scratchpad/avatar-work/tex/"
SKIN = os.environ.get("AV_SKINTEX", "skin_ycf2.jpg")
HAIRTEX = os.environ.get("AV_HAIRTEX", "hair_blond.png")

arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
arm.name = "Woman"
arm.data.name = "WomanSkeleton"

rename = {
    ".body": "Body", "low-poly": "Eyes", "eyebrow": "Eyebrows", "eyelashes": "Eyelashes",
    "long01": "Hair", "hair": "Hair", "t-shirt": "Tshirt", "elephant": "Jeans", "tennis_shoes": "Shoes",
}
objs = {}
for o in list(bpy.data.objects):
    if o.type != "MESH":
        continue
    for k, v in rename.items():
        if k in o.name:
            o.name = v
            o.data.name = v
            objs[v] = o
            break
print("OBJECTS", {k: v.name for k, v in objs.items()})


def img(name, noncolor=False):
    im = bpy.data.images.load(TEX + name, check_existing=True)
    if noncolor:
        im.colorspace_settings.name = "Non-Color"
    return im


def make_mat(name, tex=None, color=None, alpha_tex=None, cutoff=None, normal=None, rough=0.6,
             spec=0.5, double=False, normal_strength=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (300, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Specular IOR Level"].default_value = spec
    bsdf.inputs["Metallic"].default_value = 0.0
    if tex:
        t = nt.nodes.new("ShaderNodeTexImage")
        t.image = img(tex)
        t.location = (-300, 100)
        nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    if color:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    if alpha_tex:
        if tex == alpha_tex:
            ta = t
        else:
            ta = nt.nodes.new("ShaderNodeTexImage")
            ta.image = img(alpha_tex)
            ta.location = (-300, -200)
        lt = nt.nodes.new("ShaderNodeMath")
        lt.operation = "LESS_THAN"
        lt.inputs[1].default_value = cutoff
        lt.location = (-50, -200)
        sub = nt.nodes.new("ShaderNodeMath")
        sub.operation = "SUBTRACT"
        sub.inputs[0].default_value = 1.0
        sub.location = (100, -200)
        nt.links.new(ta.outputs["Alpha"], lt.inputs[0])
        nt.links.new(lt.outputs[0], sub.inputs[1])
        nt.links.new(sub.outputs[0], bsdf.inputs["Alpha"])
        m.surface_render_method = "DITHERED"
    if normal:
        tn = nt.nodes.new("ShaderNodeTexImage")
        tn.image = img(normal, noncolor=True)
        tn.location = (-300, -450)
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = normal_strength
        nm.location = (0, -450)
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
    m.use_backface_culling = not double
    return m


mats = {
    "Body": make_mat("Skin", tex=SKIN, rough=0.55, spec=0.35),
    "Eyes": make_mat("Eyes", tex="eye_brown.jpg", rough=0.08, spec=0.6),
    "Eyebrows": make_mat("Eyebrows", color=(0.20, 0.13, 0.07), alpha_tex="eyebrow.png", cutoff=0.4, rough=0.8, double=True),
    "Eyelashes": make_mat("Eyelashes", color=(0.05, 0.035, 0.025), alpha_tex="eyelashes.png", cutoff=0.4, rough=0.7, double=True),
    "Hair": make_mat("Hair", tex=HAIRTEX, alpha_tex=HAIRTEX, cutoff=float(os.environ.get("AV_HAIRCUT", "0.35")), normal=os.environ.get("AV_HAIRN") or None, rough=0.55, spec=0.3, double=True),
    "Tshirt": make_mat("Tshirt", tex="shirt.jpg", rough=0.85, spec=0.3, double=True),
    "Jeans": make_mat("Jeans", tex="jeans.jpg", normal="jeans_n.jpg", rough=0.9, spec=0.3, double=True, normal_strength=0.6),
    "Shoes": make_mat("Shoes", tex="shoes.jpg", normal="shoes_n.jpg", rough=0.6, spec=0.4),
}
for k, o in objs.items():
    o.data.materials.clear()
    o.data.materials.append(mats[k])

# remove unused materials / images from MPFB
for m in list(bpy.data.materials):
    if m.users == 0:
        bpy.data.materials.remove(m)
for im in list(bpy.data.images):
    if im.users == 0:
        bpy.data.images.remove(im)

# Bake shape keys (MPFB targets) and apply mask modifiers on the body
body = objs["Body"]
bpy.ops.object.select_all(action="DESELECT")
bpy.context.view_layer.objects.active = body
body.select_set(True)
if body.data.shape_keys:
    bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
for mod in list(body.modifiers):
    if mod.type == "MASK":
        bpy.ops.object.modifier_apply(modifier=mod.name)
for o in objs.values():
    bpy.context.view_layer.objects.active = o
    for mod in list(o.modifiers):
        if mod.type not in ("ARMATURE",):
            print("APPLY extra modifier", o.name, mod.type)
            bpy.ops.object.modifier_apply(modifier=mod.name)
    if o.data.shape_keys:
        bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
    # smooth shading
    for p in o.data.polygons:
        p.use_smooth = True

# Remove jeans geometry hidden under the T-shirt (high waist pokes through the shirt otherwise)
import bmesh
shirt = objs["Tshirt"]
sbm = bmesh.new()
sbm.from_mesh(shirt.data)
SM = shirt.matrix_world
hem = [(SM @ v.co).z for v in sbm.verts if v.is_boundary and (SM @ v.co).z < 1.0]
sbm.free()
hem_top = max(hem)
hem_min = min(hem)
print("HEM", hem_min, hem_top)
jeans = objs["Jeans"]
jbm = bmesh.new()
jbm.from_mesh(jeans.data)
cut = hem_top + float(os.environ.get("AV_CUT", "0.03"))
JM = jeans.matrix_world
kill = [f for f in jbm.faces if all((JM @ v.co).z > cut for v in f.verts)]
bmesh.ops.delete(jbm, geom=kill, context="FACES")
# pull remaining waist area slightly inward so it stays under the shirt
for v in jbm.verts:
    if (JM @ v.co).z > hem_min - 0.01:
        v.co -= v.normal * 0.006
jbm.to_mesh(jeans.data)
jbm.free()

# Re-weight hair: rigid to head above the jaw, blending to spine_03 down to the shoulders.
hair = objs["Hair"]
AM = arm.matrix_world
z_head = (AM @ arm.data.bones["head"].head_local).z
z_low = (AM @ arm.data.bones["neck_01"].head_local).z
print("HAIR weights z_head", z_head, "z_low", z_low)
HM = hair.matrix_world
for vg in list(hair.vertex_groups):
    hair.vertex_groups.remove(vg)
g_head = hair.vertex_groups.new(name="head")
g_sp = hair.vertex_groups.new(name="spine_03")
for v in hair.data.vertices:
    z = (HM @ v.co).z
    w = max(0.0, min(1.0, (z - z_low) / max(1e-4, (z_head - z_low))))
    w = w * w * (3 - 2 * w)
    if w > 0:
        g_head.add([v.index], w, "REPLACE")
    if w < 1:
        g_sp.add([v.index], 1 - w, "REPLACE")

for o in objs.values():
    print("FINAL", o.name, "verts", len(o.data.vertices), "tris", sum(len(p.vertices) - 2 for p in o.data.polygons),
          "mods", [m.type for m in o.modifiers], "parent", o.parent.name if o.parent else None)

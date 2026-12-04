import bpy, sys, math
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
outdir = argv[0]
samples = int(argv[1]) if len(argv) > 1 else 64
views = argv[2].split(",") if len(argv) > 2 else ["front", "face"]

sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.device = "CPU"
sc.cycles.samples = samples
sc.cycles.use_denoising = True
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast" if "AgX - Medium High Contrast" in [l for l in []] else "None"
sc.render.film_transparent = False

world = bpy.data.worlds.new("W") if not sc.world else sc.world
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
bg.inputs["Color"].default_value = (0.55, 0.57, 0.6, 1)
bg.inputs["Strength"].default_value = 0.35

# floor
bpy.ops.mesh.primitive_plane_add(size=6, location=(0, 0, 0))
floor = bpy.context.active_object
fm = bpy.data.materials.new("floor")
fm.use_nodes = True
fm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.75, 0.74, 0.72, 1)
fm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.7
floor.data.materials.append(fm)


def area(name, loc, energy, size, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, "AREA")
    ld.energy = energy
    ld.size = size
    ld.color = color
    ob = bpy.data.objects.new(name, ld)
    sc.collection.objects.link(ob)
    ob.location = loc
    d = Vector((0, 0, 1.2)) - Vector(loc)
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    return ob


area("key", (-1.6, -2.4, 2.6), 300, 1.5, (1.0, 0.96, 0.9))
area("fill", (2.0, -2.0, 1.4), 90, 2.0, (0.9, 0.95, 1.0))
area("rim", (0.5, 2.5, 2.4), 200, 1.0)

cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
sc.collection.objects.link(cam)
sc.camera = cam


def shoot(name, loc, target, lens, res):
    cam.location = loc
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    cam_d.lens = lens
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.filepath = outdir + "/" + name + ".png"
    bpy.ops.render.render(write_still=True)


H = max((o.matrix_world @ Vector(c)).z for o in bpy.data.objects if o.type == "MESH" and o.name != floor.name for c in o.bound_box)
print("TOP", H)
if "front" in views:
    shoot("preview", (0, -4.2, 0.9), (0, 0, 0.87), 50, (720, 1280))
if "face" in views:
    shoot("preview_face", (0.12, -0.75, H - 0.1), (0, 0, H - 0.13), 85, (900, 900))
if "side" in views:
    shoot("preview_side", (-3.3, -2.5, 0.9), (0, 0, 0.87), 50, (720, 1280))
if "back" in views:
    shoot("preview_back", (0, 4.2, 0.9), (0, 0, 0.87), 50, (720, 1280))

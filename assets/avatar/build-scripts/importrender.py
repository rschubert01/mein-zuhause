# Import the exported glb into an empty scene, optionally pose it, then run render.py
import bpy, sys, math
argv = sys.argv[sys.argv.index("--") + 1:]
glb = argv[0]
pose = argv[1] if len(argv) > 1 else "rest"
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.import_scene.gltf(filepath=glb)
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
if pose == "test":
    pb = arm.pose.bones
    def rot(name, axis, deg):
        b = pb[name]
        b.rotation_mode = "XYZ"
        r = list(b.rotation_euler); r["XYZ".index(axis)] += math.radians(deg); b.rotation_euler = r
    rot("thigh_l", "X", -30)   # sign checked visually
    rot("calf_l", "X", 30)
    rot("thigh_r", "X", 20)
    rot("upperarm_l", "Z", 40)
    rot("upperarm_r", "Z", -40)
    rot("head", "Y", 25)
    bpy.context.view_layer.update()
sys.argv = [sys.argv[0], "--"] + argv[2:]
exec(open("/tmp/claude-1000/-home-lu-git-projects-becca-game/b5952b19-e59a-4ab4-8d9c-0605a907d318/scratchpad/avatar-work/scripts/render.py").read())

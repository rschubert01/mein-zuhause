# Baut den MPFB-Körper wie build.py, aber ohne Masken anzuwenden; speichert nur Body + Armature
import bpy, sys, os, importlib
pkg = [m for m in sys.modules if m.endswith("mpfb") and m.startswith("bl_ext")][0]
HumanService = importlib.import_module(pkg + ".services.humanservice").HumanService
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
HEIGHT = float(os.environ.get("AV_HEIGHT", "0.57"))   # woman.glb: 0.57
info = HumanService._create_default_human_info_dict()
info["name"] = "Woman"
info["phenotype"] = {"gender": 0.0, "age": 0.5, "muscle": 0.45, "weight": 0.42, "proportions": 0.75, "height": HEIGHT,
    "cupsize": 0.5, "firmness": 0.6, "race": {"asian": 0.0, "caucasian": 1.0, "african": 0.0}}
info["rig"] = "game_engine"
for k in ["eyes","eyebrows","eyelashes","teeth","tongue","hair","proxy"]: info[k] = ""
info["clothes"] = ["joepal_crude_t-shirt_female/joepal_crude_t-shirt_female.mhclo"]
info["skin_mhmat"] = "young_caucasian_female/young_caucasian_female.mhmat"
info["skin_material_type"] = "GAMEENGINE"
settings = HumanService.get_default_deserialization_settings()
settings["subdiv_levels"] = 0
settings["detailed_helpers"] = True
settings["extra_vertex_groups"] = True
basemesh = HumanService.deserialize_from_dict(info, settings)
body = [o for o in bpy.data.objects if o.type == "MESH" and ".body" in o.name][0]
bpy.context.view_layer.objects.active = body
for o in bpy.data.objects: o.select_set(o == body)
bpy.ops.object.shape_key_remove(all=True, apply_mix=True)
print("MODS", [(m.type, m.name, getattr(m, "vertex_group", "")) for m in body.modifiers])
for m in list(body.modifiers):
    if m.type == "MASK": body.modifiers.remove(m)
body.name = "BodyFull"
print("BODYFULL verts", len(body.data.vertices), "loc", tuple(body.matrix_world.translation))
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--") + 1])

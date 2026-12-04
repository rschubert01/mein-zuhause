import bpy, sys, os, importlib

mods = [m for m in sys.modules if m.endswith(".mpfb") or ".mpfb." in m]
pkg = [m for m in sys.modules if m.endswith("mpfb") and m.startswith("bl_ext")][0]
HumanService = importlib.import_module(pkg + ".services.humanservice").HumanService

# clear scene
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

HEIGHT = float(os.environ.get("AV_HEIGHT", "0.62"))

info = HumanService._create_default_human_info_dict()
info["name"] = "Woman"
info["phenotype"] = {
    "gender": 0.0, "age": 0.5, "muscle": 0.45, "weight": 0.42,
    "proportions": 0.75, "height": HEIGHT, "cupsize": 0.5, "firmness": 0.6,
    "race": {"asian": 0.0, "caucasian": 1.0, "african": 0.0},
}
info["rig"] = "game_engine"
info["eyes"] = "low-poly/low-poly.mhclo"
info["eyebrows"] = "eyebrow010/eyebrow010.mhclo"
info["eyelashes"] = "eyelashes02/eyelashes02.mhclo"
info["teeth"] = ""
info["tongue"] = ""
info["hair"] = os.environ.get("AV_HAIR", "long01/long01.mhclo")
info["proxy"] = ""
info["clothes"] = [
    "joepal_crude_t-shirt_female/joepal_crude_t-shirt_female.mhclo",
    "elvs_gored_elephant_pants/elvs_gored_elephant_pants.mhclo",
    "punkduck_tennis_shoes/punkduck_tennis_shoes.mhclo",
]
info["skin_mhmat"] = os.environ.get("AV_SKIN", "young_caucasian_female/young_caucasian_female.mhmat")
info["skin_material_type"] = "GAMEENGINE"
info["eyes_material_type"] = "MAKESKIN"
info["clothes_material_type"] = "MAKESKIN"

settings = HumanService.get_default_deserialization_settings()
settings["subdiv_levels"] = 0
settings["detailed_helpers"] = True
settings["extra_vertex_groups"] = True

basemesh = HumanService.deserialize_from_dict(info, settings)

for o in []:
    dims = tuple(round(d, 3) for d in o.dimensions)
    print("OBJ", o.name, o.type, "parent=", o.parent.name if o.parent else None, dims,
          "mods=", [(m.type, m.name) for m in getattr(o, "modifiers", [])],
          "mats=", [s.material.name if s.material else None for s in getattr(o, "material_slots", [])],
          "faces=", len(o.data.polygons) if o.type == "MESH" else "",
          "skeys=", len(o.data.shape_keys.key_blocks) if o.type == "MESH" and o.data.shape_keys else 0)

for m in []:
    print("MAT", m.name, [(n.type, n.name, getattr(getattr(n, "image", None), "filepath", "")) for n in m.node_tree.nodes] if m.node_tree else None)

exec(open("/tmp/claude-1000/-home-lu-git-projects-becca-game/b5952b19-e59a-4ab4-8d9c-0605a907d318/scratchpad/avatar-work/scripts/post.py").read())
out = sys.argv[sys.argv.index("--") + 1]
bpy.ops.wm.save_as_mainfile(filepath=out)

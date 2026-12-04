import json, struct, sys
d = open(sys.argv[-1], "rb").read(); clen = struct.unpack_from("<I", d, 12)[0]; g = json.loads(d[20:20+clen])
for i, n in enumerate(g["nodes"]):
    if n.get("name") in ("Woman", "Root", "pelvis", "Body", "upperarm_l", "head", "foot_l") or "mesh" in n:
        print(i, n["name"], {k: v for k, v in n.items() if k in ("translation", "rotation", "scale", "children")})
print("skin skeleton", g["skins"][0].get("skeleton"))

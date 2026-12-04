import json, struct, sys
p = sys.argv[-1]
data = open(p, "rb").read()
magic, ver, length = struct.unpack_from("<III", data, 0)
clen, ctype = struct.unpack_from("<II", data, 12)
g = json.loads(data[20:20 + clen])
print("size", len(data), "extensionsUsed", g.get("extensionsUsed"), "required", g.get("extensionsRequired"))
for i, n in enumerate(g["nodes"]):
    if "mesh" in n or "skin" in n or "children" in n and i in g["scenes"][0]["nodes"]:
        print("NODE", i, n.get("name"), {k: v for k, v in n.items() if k in ("mesh", "skin", "translation", "rotation", "scale")})
print("scene roots", [g["nodes"][i]["name"] for i in g["scenes"][0]["nodes"]])
tot = 0
for m in g["meshes"]:
    for pr in m["primitives"]:
        acc = g["accessors"][pr["indices"]]
        pos = g["accessors"][pr["attributes"]["POSITION"]]
        tot += acc["count"] // 3
        print("MESH", m["name"], "tris", acc["count"] // 3, "verts", pos["count"], "min", [round(x, 3) for x in pos["min"]], "max", [round(x, 3) for x in pos["max"]],
              "attrs", sorted(pr["attributes"].keys()), "mat", g["materials"][pr["material"]]["name"])
print("TOTAL tris", tot)
for m in g["materials"]:
    pbr = m.get("pbrMetallicRoughness", {})
    print("MAT", m["name"], "alphaMode", m.get("alphaMode", "OPAQUE"), "cutoff", m.get("alphaCutoff"), "double", m.get("doubleSided", False),
          "baseTex", "baseColorTexture" in pbr, "normal", "normalTexture" in m, "factor", pbr.get("baseColorFactor"), "rough", pbr.get("roughnessFactor"), "metal", pbr.get("metallicFactor"), "ext", list(m.get("extensions", {}).keys()))
for im in g["images"]:
    bv = g["bufferViews"][im["bufferView"]]
    print("IMG", im.get("name"), im["mimeType"], bv["byteLength"])
for s in g["skins"]:
    names = [g["nodes"][j]["name"] for j in s["joints"]]
    print("SKIN joints", len(names), names)
for t in g.get("textures", []):
    if "extensions" in t:
        print("TEXEXT", t["extensions"])

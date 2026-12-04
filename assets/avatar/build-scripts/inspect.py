import bpy
from mathutils import Vector
dg = bpy.context.evaluated_depsgraph_get()
for o in bpy.data.objects:
    if o.type != "MESH":
        continue
    eo = o.evaluated_get(dg)
    me = eo.to_mesh()
    vs = [eo.matrix_world @ v.co for v in me.vertices]
    if vs:
        mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
        mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
        tris = sum(len(p.vertices) - 2 for p in me.polygons)
        print("EVAL", o.name, "verts", len(vs), "tris", tris, "min", tuple(round(c, 3) for c in mn), "max", tuple(round(c, 3) for c in mx))
    eo.to_mesh_clear()
arm = [o for o in bpy.data.objects if o.type == "ARMATURE"][0]
for b in arm.data.bones:
    print("BONE", b.name, "parent=", b.parent.name if b.parent else None, "head", tuple(round(c, 3) for c in b.head_local), "tail", tuple(round(c, 3) for c in b.tail_local))

import bpy
a = bpy.data.objects["Woman"]
print("ARMMW", [list(r) for r in a.matrix_world])
for b in ("Root", "pelvis", "head", "foot_l", "upperarm_l"):
    bb = a.data.bones[b]
    print("B", b, tuple(round(x,3) for x in bb.head_local), "len", round(bb.length,3), "matlocal-translation", tuple(round(x,3) for x in bb.matrix_local.translation))
for o in bpy.data.objects:
    if o.type == "MESH":
        print("M", o.name, "par", o.parent.name if o.parent else None, o.parent_type, "mw", [round(x,3) for x in o.matrix_world.translation], "pinv", [round(x,3) for x in o.matrix_parent_inverse.translation], [ (m.type, getattr(m,'object',None) and m.object.name) for m in o.modifiers])
        break

# T-Shirt-Ärmel kürzer und schräg abschneiden (unter der Achsel kürzer als außen an der Schulter)
# und die freigelegte Haut am Oberarm aus dem unmaskierten MPFB-Körper (gleiche Höhe 0.57) ergänzen.
# Aufruf: blender -b v7_final.blend --python sleeve.py -- bodyfull.blend out.blend
import bpy, bmesh, sys
from mathutils import Vector, kdtree
args = sys.argv[sys.argv.index("--") + 1:]
with bpy.data.libraries.load(args[0]) as (src, dst):
    dst.objects = ["BodyFull"]
full = dst.objects[0]
bpy.context.scene.collection.objects.link(full)
body = bpy.data.objects["Body"]; shirt = bpy.data.objects["Tshirt"]; arm = bpy.data.objects["Woman"]
assert body.matrix_world.is_identity and shirt.matrix_world.is_identity

# Hilfsgeometrie des vollen Körpers entfernen (nur Gruppe "body" behalten)
fb = bmesh.new(); fb.from_mesh(full.data)
gi = full.vertex_groups["body"].index
dl = fb.verts.layers.deform.active
bmesh.ops.delete(fb, geom=[v for v in fb.verts if gi not in v[dl]], context="VERTS")
fb.verts.ensure_lookup_table(); fb.verts.index_update()
# Versatz bestimmen (export.py hat die Figur auf den Boden gesetzt)
B = [v.co.copy() for v in body.data.vertices]
off = Vector((0, 0, 0.0164))
for it in range(8):
    kd = kdtree.KDTree(len(fb.verts))
    for v in fb.verts: kd.insert(v.co + off, v.index)
    kd.balance()
    res = [b - (fb.verts[kd.find(b)[1]].co + off) for b in B]
    close = [r for r in res if r.length < 0.004]
    off += sum(close, Vector()) / len(close)
fb.verts.ensure_lookup_table()
kd = kdtree.KDTree(len(fb.verts))
for v in fb.verts: kd.insert(v.co + off, v.index)
kd.balance()
ds = sorted(kd.find(b)[2] for b in B)
print("OFFSET", tuple(off), "match median", ds[len(ds) // 2], "max", ds[-1])
for v in fb.verts: v.co += off
present = set(kd.find(b)[1] for b in B if kd.find(b)[2] < 1e-4)

def armframe(side):
    bb = arm.data.bones["upperarm_" + side]
    h = bb.head_local.copy(); d = bb.tail_local - h; L = d.length; d.normalize()
    u = Vector((0, 0, 1)); u = (u - d * u.dot(d)).normalized()
    return h, d, L, u
# Schnittebene: (p-h)·d - K·(p-h)·u = C  -> außen/oben bei t≈0.42, unter der Achsel bei t≈0.2
K, C = 0.6, 0.078
def planeval(p, fr):
    h, d, L, u = fr
    return (p - h).dot(d) - K * (p - h).dot(u) - C
def insleeve(p, fr):
    h, d, L, u = fr
    q = p - h; t = q.dot(d) / L; r = (q - d * q.dot(d)).length
    return t > 0.05 and r < 0.085

# --- Ärmel abschneiden
sb = bmesh.new(); sb.from_mesh(shirt.data)
for side, sx in (("l", 1), ("r", -1)):
    fr = armframe(side); h, d, L, u = fr
    faces = [f for f in sb.faces if insleeve(f.calc_center_median(), fr) and f.calc_center_median().x * sx > 0]
    geom = list({e for f in faces for e in f.edges}) + faces + list({v for f in faces for v in f.verts})
    n = d - K * u
    co = h + d * C
    bmesh.ops.bisect_plane(sb, geom=geom, dist=1e-5, plane_co=co, plane_no=n)
    kill = [f for f in sb.faces if insleeve(f.calc_center_median(), fr) and f.calc_center_median().x * sx > 0
            and planeval(f.calc_center_median(), fr) > 0]
    print("SLEEVE", side, "faces", len(faces), "deleted", len(kill))
    bmesh.ops.delete(sb, geom=kill, context="FACES")
sb.to_mesh(shirt.data); sb.free()

# --- Haut ergänzen: fehlende Körperflächen am Oberarm, die nun frei liegen (+1.5 cm unter den Saum)
fb.faces.ensure_lookup_table()
add = set()
for side, sx in (("l", 1), ("r", -1)):
    fr = armframe(side)
    for f in fb.faces:
        c = f.calc_center_median()
        if c.x * sx <= 0 or not insleeve(c, fr) or planeval(c, fr) < -0.015: continue
        if all(v.index in present for v in f.verts): continue
        add.add(f.index)
print("ADD faces", len(add))
bmesh.ops.delete(fb, geom=[f for f in fb.faces if f.index not in add], context="FACES_ONLY")
bmesh.ops.delete(fb, geom=[v for v in fb.verts if not v.link_faces], context="VERTS")
fb.to_mesh(full.data); fb.free()
for p in full.data.polygons: p.use_smooth = True
full.data.materials.clear(); full.data.materials.append(body.data.materials[0])
for m in list(full.modifiers): full.modifiers.remove(m)
# zusammenfügen und an der Naht verschweißen
bpy.ops.object.select_all(action="DESELECT")
full.select_set(True); body.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
bm = bmesh.new(); bm.from_mesh(body.data)
nv = len(bm.verts)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4)
print("WELD", nv, "->", len(bm.verts), "boundary edges", sum(1 for e in bm.edges if e.is_boundary))
bm.to_mesh(body.data); bm.free()
# Gewichte auf die Rig-Knochen normalisieren
bpy.context.view_layer.objects.active = body
bones = set(b.name for b in arm.data.bones)
for v in body.data.vertices:
    gs = [g for g in v.groups if body.vertex_groups[g.group].name in bones]
    s = sum(g.weight for g in gs)
    if s > 0:
        for g in gs: g.weight /= s
bpy.ops.wm.save_as_mainfile(filepath=args[1])

import bpy, sys
from mathutils import Vector

out = sys.argv[sys.argv.index("--") + 1]
arm = bpy.data.objects["Woman"]
print("ARM loc before", tuple(arm.location), "rot", tuple(arm.rotation_euler), "scale", tuple(arm.scale))

# lowest point of all meshes (posed = rest) -> put soles at z=0
dg = bpy.context.evaluated_depsgraph_get()
low = 1e9
for o in bpy.data.objects:
    if o.type == "MESH":
        eo = o.evaluated_get(dg)
        me = eo.to_mesh()
        for v in me.vertices:
            low = min(low, (eo.matrix_world @ v.co).z)
        eo.to_mesh_clear()
print("LOWEST", low)
arm.location.z -= low
bpy.context.view_layer.update()
# bake the offset into bones + vertices so the root node has an identity transform
bpy.ops.object.select_all(action="DESELECT")
for o in bpy.data.objects:
    if o.type in ("MESH", "ARMATURE"):
        o.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
bpy.context.view_layer.update()
# keep the Root bone on the floor
bpy.ops.object.select_all(action="DESELECT")
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
rb = arm.data.edit_bones["Root"]
dz = rb.head.z
rb.head.z -= dz
rb.tail.z -= dz
bpy.ops.object.mode_set(mode="OBJECT")
print("ARM loc after", tuple(arm.location), [tuple(o.location) for o in bpy.data.objects if o.type == "MESH"][:2])

# make sure the armature is in rest/pose-identity
for pb in arm.pose.bones:
    pb.location = (0, 0, 0)
    pb.rotation_quaternion = (1, 0, 0, 0)
    pb.rotation_euler = (0, 0, 0)
    pb.scale = (1, 1, 1)

if len(sys.argv) > sys.argv.index("--") + 2:
    bpy.ops.wm.save_as_mainfile(filepath=sys.argv[sys.argv.index("--") + 2])

bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    use_selection=False,
    export_apply=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_tangents=False,
    export_materials="EXPORT",
    export_image_format="AUTO",
    export_skins=True,
    export_all_influences=False,
    export_def_bones=False,
    export_morph=False,
    export_animations=False,
    export_cameras=False,
    export_lights=False,
    export_extras=False,
)
print("EXPORTED", out)

import bpy, sys
a = sys.argv[sys.argv.index("--") + 1:]
im = [i for i in bpy.data.images if i.name.startswith("jeans") and "_n" not in i.name][0]
print("IMG", im.name, im.filepath)
im.filepath = a[0]; im.reload()
bpy.ops.wm.save_as_mainfile(filepath=a[1])

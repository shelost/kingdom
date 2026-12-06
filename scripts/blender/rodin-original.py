"""
The sculpt as it came from the image-to-3D tool (Rodin), untouched: no cuts, no rig, its own painted
colours. It stands on the Hallakgungi stage beside the figures made from it, as the measure of what
they should look like.

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/rodin-original.py -- \
        <base.obj> <texture_diffuse.png> <texture_normal.png> <out.glb>

Only reduced (to a size a page can load) and scaled to the stage's 1.60 m to the top of the skull,
the same as scripts/blender/rig-sculpt.py, so the two stand at one height.
"""
import bpy, sys

argv = sys.argv[sys.argv.index("--") + 1:]
src, diffuse, normal, out = argv[:4]

SKULL_TOP = 1.80
STATURE = 1.60
K = STATURE / SKULL_TOP
FACES = 140_000
TEX = 2048

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.obj_import(filepath=src)
body = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
body.name = "rodin"
bpy.context.view_layer.objects.active = body
body.select_set(True)
body.scale = (K, K, K)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

dec = body.modifiers.new("reduce", "DECIMATE")
dec.ratio = FACES / len(body.data.polygons)
dec.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier="reduce")
for p in body.data.polygons:
    p.use_smooth = True
print("FACES", len(body.data.polygons))


def image(path, colour):
    img = bpy.data.images.load(path)
    if max(img.size) > TEX:
        img.scale(TEX, TEX)
    if not colour:
        img.colorspace_settings.name = "Non-Color"
    return img


mat = bpy.data.materials.new("rodin")
mat.use_nodes = True
nt = mat.node_tree
bsdf = nt.nodes["Principled BSDF"]
bsdf.inputs["Roughness"].default_value = 0.85
t = nt.nodes.new("ShaderNodeTexImage")
t.image = image(diffuse, True)
nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
tn = nt.nodes.new("ShaderNodeTexImage")
tn.image = image(normal, False)
nm = nt.nodes.new("ShaderNodeNormalMap")
nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
nt.links.new(nm.outputs["Normal"], bsdf.inputs["Normal"])
body.data.materials.clear()
body.data.materials.append(mat)

bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_yup=True,
                          export_animations=False, export_morph=False, export_skins=False,
                          export_image_format="JPEG", export_jpeg_quality=86,
                          export_texcoords=True, export_normals=True)
print("WROTE", out)

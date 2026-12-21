"""Transfer selected fabrication detail meshes from the packed Wichita scene."""
import base64
import json
import struct
import sys
from pathlib import Path

import bpy

json_path, glb_path = map(Path, sys.argv[sys.argv.index("--") + 1:])
styles = {
    "Sectional garage door horizontal joints": ("glazing", "blackSteel"),
    "Walnut pantry slab door": ("furnishings", "walnut"),
    "Bronze pantry pull": ("furnishings", "brass"),
    "Walnut island drawer front": ("furnishings", "walnut"),
    "Warm metal drawer pull": ("furnishings", "brass"),
    "Living-room beam baffle": ("interiors", "cedarSoffit"),
    "Recessed canopy luminaire": ("roofing", "warmGlow"),
}
groups = {}
depsgraph = bpy.context.evaluated_depsgraph_get()
selected = []
for obj in bpy.context.scene.objects:
    entry = next((value for prefix,value in styles.items() if obj.name.startswith(prefix)), None)
    if not entry:
        continue
    selected.append(obj)
    assembly, material = entry
    geometry = groups.setdefault(entry, {"assembly":assembly,"material":material,"vertices":{},"positions":[],"normals":[],"indices":[]})
    evaluated = obj.evaluated_get(depsgraph)
    mesh = evaluated.to_mesh()
    mesh.calc_loop_triangles()
    matrix = evaluated.matrix_world
    for tri in mesh.loop_triangles:
        converted = [matrix @ mesh.vertices[index].co for index in tri.vertices]
        normal = (converted[1]-converted[0]).cross(converted[2]-converted[0]).normalized()
        direction = tuple(round(axis*127) for axis in (normal.x,normal.z,-normal.y))
        for point in converted:
            position = tuple(round(axis*1000) for axis in (point.x,point.z,-point.y))
            key = (*position,*direction)
            index = geometry["vertices"].get(key)
            if index is None:
                index = len(geometry["positions"])//3
                geometry["vertices"][key] = index
                geometry["positions"].extend(position)
                geometry["normals"].extend(direction)
            geometry["indices"].append(index)
    evaluated.to_mesh_clear()
def packed(values, dtype):
    return base64.b64encode(struct.pack("<"+str(len(values))+dtype,*values)).decode("ascii")

json_path.write_text(json.dumps({"groups":[
    {"assembly":group["assembly"],"material":group["material"],
     "positions":packed(group["positions"],"h"),"normals":packed(group["normals"],"b"),
     "indices":packed(group["indices"],"H")} for group in groups.values()
]},separators=(",",":"))+"\n")
bpy.ops.object.select_all(action="DESELECT")
for obj in selected:
    obj.select_set(True)
bpy.context.view_layer.objects.active = selected[0]
bpy.ops.export_scene.gltf(filepath=str(glb_path.resolve()),export_format="GLB",use_selection=True,
                          export_apply=True,export_yup=True,export_materials="NONE")
print(json.dumps({"objects":len(selected),"groups":len(groups),
                  "triangles":sum(len(group["indices"])//3 for group in groups.values())}))

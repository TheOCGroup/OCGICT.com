"""Treat the checked-in Wichita model as the dimensional brief for a native Cycles scene."""
import argparse
import json
import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

BASIS = Matrix.Rotation(math.pi / 2, 4, "X")
RAND = random.Random(1201)

TRANSFER_MATERIALS = {
    "limestone": "Honed limestone / broad density variation",
    "limestoneHero": "Honed limestone / broad density variation",
    "cedar": "Heat-treated cedar",
    "cedarSoffit": "022 / thermally modified ash fascia tone 4",
    "roofMetal": "Standing seam / graphite zinc",
    "concrete": "Board form / mineral grain",
    "steelBeam": "018 / sealed dark steel",
    "blackSteel": "018 / sealed dark steel",
    "heroTrim": "Brushed dark bronze",
    "glass": "Low-iron sealed panes",
    "oakFloor": "018 / oiled pale oak",
    "walnut": "Walnut / growth rings and pores",
    "marble": "Calacatta / low contrast nonperiodic veins",
    "upholstery": "021 / oat linen seat",
    "grass": "020 / rocky ground atlas",
    "paver": "022 / honed mineral plinth",
    "brass": "021 / rubbed dark brass",
}
SOLIDS = {
    "insulation": ((.34, .20, .098), .77, 0),
    "framingWood": ((.40, .23, .114), .7, 0),
    "drywall": ((.68, .62, .53), .8, 0),
    "copper": ((.55, .22, .105), .42, .82),
    "pexHot": ((.42, .06, .034), .56, 0),
    "pexCold": ((.035, .13, .23), .58, 0),
    "pvcDrain": ((.53, .55, .54), .47, 0),
    "conduit": ((.38, .32, .20), .45, .54),
    "hvacMetal": ((.32, .36, .39), .52, .66),
    "warmGlow": ((.78, .52, .25), .49, 0),
    "mulch": ((.135, .109, .062), .98, 0),
    "joint": ((.37, .34, .28), .92, 0),
    "garage": ((.07, .047, .031), .56, .16),
}
FURNITURE_TERMS = (
    "021 / flanged seat cushion", "021 / upholstered back cushion", "021 / square loose knitted",
    "021 / sofa arm shell", "021 / sofa back support", "021 / sofa rear hardwood",
    "021 / leather reading chair", "021 / chair 1 ", "021 / chair 2 ",
    "020 / exposed walnut sofa leg", "020 / sofa exposed seat frame", "020 / lounge chair leg",
    "020 / travertine", "021 / travertine", "021 / coffee table", "021 / levelled rug",
)

def parts(values, size):
    return [values[i:i + size] for i in range(0, len(values), size)]

def collection(name):
    result = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(result)
    return result

def pbr(name, color, roughness, metallic=0):
    result = bpy.data.materials.new(name)
    result.diffuse_color = (*color, 1)
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    return result

def attach(collection, name, data):
    result = bpy.data.objects.new(name, data)
    collection.objects.link(result)
    return result

def solid(col, name, pos, dims, material, radius=0):
    x, y, z = [d / 2 for d in dims]
    points = [(-x,-y,-z), (x,-y,-z), (x,y,-z), (-x,y,-z), (-x,-y,z), (x,-y,z), (x,y,z), (-x,y,z)]
    faces = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    obj = attach(col, name, mesh)
    obj.location = pos
    mesh.materials.append(material)
    soften(obj, radius)
    return obj

def soften(obj, width):
    if not width:
        return
    bevel = obj.modifiers.new("Fabrication edge radius", "BEVEL")
    bevel.width = width
    bevel.segments = 2
    bevel.limit_method = "ANGLE"
    bevel.harden_normals = True

def mesh_part(col, name, source, transform, material, radius):
    points = [transform @ Vector(p) for p in parts(source["positions"], 3)]
    triangles = parts(source["indices"] or list(range(len(points))), 3)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], triangles)
    mesh.update()
    if source["uvs"]:
        uv = parts(source["uvs"], 2)
        layer = mesh.uv_layers.new()
        for loop in mesh.loops:
            layer.data[loop.index].uv = uv[loop.vertex_index]
    if radius:
        editable = bmesh.new()
        editable.from_mesh(mesh)
        bmesh.ops.remove_doubles(editable, verts=editable.verts[:], dist=.00001)
        editable.to_mesh(mesh)
        editable.free()
    mesh.materials.append(material)
    target = attach(col, name, mesh)
    soften(target, radius)
    return target, points

def bounds(points):
    return [min(v[i] for v in points) for i in range(3)], [max(v[i] for v in points) for i in range(3)]

def ashlar(col, lower, upper, stone, axis='front'):
    x_min, front_y, z_min = lower
    x_max, _, z_max = upper
    step = .225
    row = 0
    while z_min + row * step < z_max - .035:
        low = z_min + row * step
        alto = min(z_max, low + step)
        x = x_min
        while x < x_max - .032:
            span = RAND.uniform(.31, .66)
            if row % 2 and x == x_min:
                span *= .51
            end = min(x_max, x + span)
            if x_max - end < .115:
                end = x_max
            material = stone[RAND.randrange(len(stone))]
            pos = ((x+end)/2, front_y-.009, (low+alto)/2)
            dim = (end-x-.011, .027, alto-low-.009)
            if axis == "return":
                pos = (front_y-.009, (x+end)/2, (low+alto)/2)
                dim = (.027,end-x-.011,alto-low-.009)
            solid(col, "Split-face ashlar veneer", pos, dim, material, .003)
            x = end
        row += 1

def lens(col, name, pos, target, length, shift=0):
    data = bpy.data.cameras.new(name)
    data.lens = length
    data.shift_y = shift
    data.clip_end = 420
    obj = attach(col, name, data)
    obj.location = pos
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()
    return obj

def light(col, name, mode, pos, target, color, watts, size):
    data = bpy.data.lights.new(name, mode)
    data.energy = watts
    data.color = color
    if mode == "SUN":
        data.angle = size
    else:
        data.shape = "DISK"
        data.size = size
    obj = attach(col, name, data)
    obj.location = pos
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()
    return obj

def move_decor(objects, col):
    originals = [obj for obj in objects if obj and obj.type in ("MESH", "CURVE") and not obj.hide_render]
    for obj in originals:
        col.objects.link(obj)
    bpy.context.view_layer.update()
    original_matrices = {obj.name:obj.matrix_world.copy() for obj in originals}
    points = [original_matrices[obj.name] @ Vector(corner) for obj in originals for corner in obj.bound_box]
    if not points:
        return 0
    low, high = bounds(points)
    center = Vector(((low[0]+high[0])/2, (low[1]+high[1])/2, low[2]))
    transform = Matrix.Translation((-4.55, -.65, .17)) @ Matrix.Scale(.94, 4) @ Matrix.Translation(-center)
    for obj in originals:
        obj.parent = None
        obj.matrix_world = transform @ original_matrices[obj.name]
        obj["source"] = "Villa Solis Directive 023-A, authored LEO great-room furnishings"
    return len(originals)

def landscape(col, material, tree, grass):
    grid = 57
    positions = []
    for j in range(grid):
        y = -36 + j * 115/(grid-1)
        for i in range(grid):
            x = -92 + i * 184/(grid-1)
            edge = min(1, max(0, (math.hypot(x*.75,y*.7)-13)/28))
            level = -.15 + edge*(.48*math.sin(x*.114+y*.092)+.32*math.cos(y*.09-x*.057))
            positions.append((x,y,level))
    faces = [(i+j*grid,i+1+j*grid,i+1+(j+1)*grid,i+(j+1)*grid) for i in range(grid-1) for j in range(grid-1)]
    mesh = bpy.data.meshes.new("Prairie grade mesh")
    mesh.from_pydata(positions, [], faces)
    mesh.materials.append(material)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    attach(col,"Prairie grade, subtle site contours",mesh)
    if tree and tree.type == "MESH":
        for x,y,s in [(-13.5, -1.2,.82), (-17.8,8.9,1.0),(15.6,-3.2,.9), (21,10,.66),(-25,17,.77),(30,27,.72),(-33,39,.78)]:
            obj=attach(col,"Broadleaf shelterbelt specimen",tree.data)
            obj.location=(x,y,-.19)
            obj.scale=(s,s,s)
            obj.rotation_euler.z=RAND.random()*math.tau
    if grass and grass.type == "MESH":
        for center, spread, count in [((-8,-7),(3.4,.92),92),((12.4,-7.1),(1.9,.8),48),((-12.3,0),(1.3,5.6),58),((15.5,6.2),(4.2,3),64),((-12.1,-11.6),(4.6,1.1),110)]:
            for _ in range(count):
                x=center[0]+RAND.uniform(-spread[0],spread[0])
                y=center[1]+RAND.uniform(-spread[1],spread[1])
                obj=attach(col,"Prairie grass planting",grass.data)
                obj.location=(x,y,-.147)
                s=RAND.uniform(.45,.95)
                obj.scale=(s,s,s*RAND.uniform(.8,1.26))
                obj.rotation_euler.z=RAND.random()*math.tau

def stone_depth(material, index):
    tree = material.node_tree
    shader = next(node for node in tree.nodes if node.type == "BSDF_PRINCIPLED")
    geometry = tree.nodes.new("ShaderNodeNewGeometry")
    noise = tree.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value=39
    noise.inputs["Detail"].default_value=4.3
    tree.links.new(geometry.outputs["Position"],noise.inputs["Vector"])
    bump=tree.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value=.38
    bump.inputs["Distance"].default_value=.009
    tree.links.new(noise.outputs["Fac"],bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"],shader.inputs["Normal"])
    ramp=tree.nodes.new("ShaderNodeValToRGB")
    offset=index*.005
    ramp.color_ramp.elements[0].position=.16
    ramp.color_ramp.elements[0].color=(.37+offset,.325+offset,.252+offset,1)
    ramp.color_ramp.elements[1].position=.84
    ramp.color_ramp.elements[1].color=(.69+offset,.625+offset,.49+offset,1)
    tree.links.new(noise.outputs["Fac"],ramp.inputs["Fac"])
    tree.links.new(ramp.outputs["Color"],shader.inputs["Base Color"])

def bar(col,name,start,end,width,depth,material):
    a,b=Vector(start),Vector(end)
    forward=b-a
    obj=solid(col,name,(a+b)/2,(width,depth,forward.length),material,min(width,depth)*.16)
    obj.rotation_euler=forward.to_track_quat("Z","Y").to_euler()
    return obj

def roof_seams(col, material, x,y,z,width,depth,rise):
    half=width/2
    reach=depth/2
    ridge=max(.1,half-reach)
    for direction in (-1,1):
        for i in range(1,int(width/.46)):
            local=-half+i*.46
            ratio=max(0,min(1,(half-abs(local))/(half-ridge)))
            bar(col,"Folded standing seam", (x+local,y+direction*reach,z+.018),
                (x+local,y+direction*reach*(1-ratio),z+rise*ratio+.018),.023,.028,material)
        for i in range(1,int(depth/.46)):
            cross=-reach+i*.46
            ratio=1-abs(cross)/reach
            bar(col,"Hipped roof standing seam",(x+direction*half,y+cross,z+.018),
                (x+direction*(half-(half-ridge)*ratio),y+cross,z+rise*ratio+.018),.023,.028,material)

def exterior_sky(world, evening=False):
    tree=world.node_tree
    output=next(node for node in tree.nodes if node.type=="OUTPUT_WORLD")
    base=output.inputs["Surface"].links[0].from_socket
    path=tree.nodes.new("ShaderNodeLightPath")
    mix=tree.nodes.new("ShaderNodeMixShader")
    sky=tree.nodes.new("ShaderNodeTexSky")
    sky.sky_type="MULTIPLE_SCATTERING"
    sky.sun_elevation=math.radians(5 if evening else 10)
    sky.sun_rotation=math.radians(220)
    sky.sun_disc=False
    if hasattr(sky, 'aerosol_density'):
        sky.aerosol_density = 2.65
    elif hasattr(sky, 'dust_density'):
        sky.dust_density = 2.65
    else:
        raise AttributeError('No compatible sky particulate density property')
    sky.air_density=.94
    background=tree.nodes.new("ShaderNodeBackground")
    background.inputs["Strength"].default_value=.23
    tree.links.new(sky.outputs["Color"],background.inputs["Color"])
    tree.links.new(path.outputs["Is Camera Ray"],mix.inputs[0])
    tree.links.new(base,mix.inputs[1])
    tree.links.new(background.outputs[0],mix.inputs[2])
    tree.links.new(mix.outputs[0],output.inputs["Surface"])

def build(args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    source = json.loads(Path(args.model).read_text())
    with bpy.data.libraries.load(args.villa, link=False) as (available, chosen):
        chosen.materials = list(dict.fromkeys([*TRANSFER_MATERIALS.values(),
            *(f"022 / warm limestone cut {i}" for i in range(1,7))]))
        chosen.objects = [name for name in available.objects if name.startswith(FURNITURE_TERMS) or
                          name in ("022 / tree 001", "022 / grass 001")]
        chosen.worlds = ["020 / selected photographed environment"]
    scene.world = chosen.worlds[0]
    scene.world.use_fake_user = True
    scene["source_scene"] = "Villa Solis 023-A. Selected materials, lighting environment, furnishings and static vegetation."
    library_objects = {obj.name:obj for obj in chosen.objects if obj}
    materials = {key:bpy.data.materials[name] for key,name in TRANSFER_MATERIALS.items()}
    materials.update({key:pbr(key,*args) for key,args in SOLIDS.items()})
    stone_variants = [bpy.data.materials[f"022 / warm limestone cut {i}"] for i in range(1,7)]
    for i, material in enumerate(stone_variants):
        stone_depth(material,i)
    collections = {}
    for assembly in source["assembly"]:
        identifier = assembly["id"]
        col = collection(identifier)
        collections[identifier] = col
        col["assembly"] = identifier
        col["explode_metres"] = list(BASIS.to_3x3() @ Vector(assembly["offset"]))
        for i, item in enumerate(assembly["parts"]):
            material = item["material"]
            if identifier == "landscaping" and material in ("grass","bark","foliageWarm","foliageDark"):
                continue
            matrix = BASIS @ Matrix(parts(item["matrix"],4)).transposed()
            origin = matrix.translation
            if identifier == "furnishings" and origin.x < -2.4 and -2.7 < origin.y < .2 and origin.z < 1.0:
                continue
            detail = .011 if material in ("limestone","limestoneHero","marble","cedar","drywall","walnut","concrete","upholstery") else 0
            target, points = mesh_part(col, f"{identifier} / {material} / {i+1:02d}",
                                       source["meshes"][str(item["geometry"])], matrix, materials[material], detail)
            lo,hi = bounds(points)
            if identifier == "interiors" and material == "blackSteel" and hi[1]-lo[1] > 4.3 and hi[2]-lo[2] < .15:
                bpy.data.objects.remove(target,do_unlink=True)
                continue
            if material in ("limestone","limestoneHero") and identifier == "cladding" and lo[1] < -3.33 and hi[0]-lo[0]>.28 and hi[1]-lo[1]<.7:
                target.data.materials[0] = materials["joint"]
                ashlar(col,lo,hi,stone_variants)
            if material == "limestone" and identifier == "cladding" and lo[0] < -8 and hi[1]-lo[1]>5:
                target.data.materials[0]=materials["joint"]
                ashlar(col,(lo[1],lo[0],lo[2]),(hi[1],lo[0],hi[2]),stone_variants,"return")
            if identifier == "glazing" and material == "cedar" and hi[1]-lo[1] < .25:
                for z in (.56, 1.05, 1.50, 1.96):
                    solid(col, "Sectional garage door horizontal joints", (origin.x,lo[1]-.004,z),
                          (hi[0]-lo[0]-.06,.008,.012), materials["garage"], .001)
    count = move_decor([obj for name,obj in library_objects.items() if name.startswith(FURNITURE_TERMS)],collections["furnishings"])
    landscape(collections["landscaping"],materials["grass"],library_objects.get("022 / tree 001"),library_objects.get("022 / grass 001"))
    roof=collections["roofing"]
    roof_seams(roof,materials["roofMetal"],-2.5,.6,6.936,13.76,10.96,1.48)
    roof_seams(roof,materials["roofMetal"],8.5,.35,3.806,10.16,10.76,1.06)
    bar(roof,"Rainwater downpipe",(-8.99,4.96,.19),(-8.99,4.96,6.67),.102,.102,materials["blackSteel"])
    stair=collections["interiors"]
    for x in (-.10,.70):
        bar(stair,"Stair stringer", (x,-2.44,.33),(x,1.21,3.35), .092,.123,materials["blackSteel"])
    bar(stair,"Tactile stair handrail",(.91,-2.45,1.31),(.91,1.16,4.30),.052,.061,materials["walnut"])
    for i in range(6):
        y=-2.4+.58*i
        z=.50+.482*i
        bar(stair,"Dark bronze stair baluster",(.91,y,z),(.91,y,z+.87),.032,.032,materials["blackSteel"])
    joinery = collections["furnishings"]
    solid(joinery,"Living-room wool rug",(-4.64,-.57,.182),(5.1,3.4,.026),materials["upholstery"],.01)
    solid(joinery,"Honed stone coffee table top",(-4.48,-.72,.53),(1.44,.73,.077),materials["marble"],.036)
    for x in (-4.96,-3.99):
        solid(joinery,"Honed stone coffee table pedestal",(x,-.72,.36),(.25,.42,.32),materials["marble"],.05)
    for i in range(6):
        x = -.02+i*.6
        solid(joinery, "Walnut pantry slab door", (x,4.09,1.43), (.586,.066,2.34), materials["walnut"], .012)
        solid(joinery, "Bronze pantry pull", (x+.20,4.043,1.43), (.016,.034,.28), materials["brass"], .007)
    for i in range(3):
        x = .4+i*.78
        solid(joinery, "Walnut island drawer front", (x,-.521,.84), (.756,.043,.235), materials["walnut"], .007)
        solid(joinery, "Warm metal drawer pull", (x,-.552,.861), (.21,.024,.018), materials["brass"], .006)
    for x in (-4.6,-3.8,-2.7):
        solid(collections["interiors"],"Living-room beam baffle",(x,2.85,3.43),(.064,2.3,.086),materials["cedarSoffit"],.004)
    for x in (-6.2,-3.8,-1.5,5.5,8.4,10.5):
        solid(collections["roofing"],"Recessed canopy luminaire",(x,-4.84,3.527),(.10,.10,.023),materials["warmGlow"],.012)
    rig=collection("Camera and light rig")
    lens(rig,"A Golden hour",(-19,-29,4.45),(0,-.2,2.9),41)
    lens(rig,"B Great room",(-7.1,-3.15,1.66),(-3.54,.60,1.25),25)
    lens(rig,"C Limestone joinery",(4.77,-7.68,2.43),(2.85,-4.69,1.52),37)
    lens(rig,"D Exploded construction",(-25,-34,21.5),(1.1,.1,3.3),40)
    lens(rig,"E Reconstructed",(21,-31,5.55),(1.9,.05,2.66),42)
    light(rig,"Western sun","SUN",(-30,-52,19),(0,0,0),(1,.78,.59),2.5,.053)
    light(rig,"Recessed great-room fill","AREA",(-4.5,-.9,3.29),(-4.2,-.8,.7),(1,.84,.68),125,3.4)
    light(rig,"Soft kitchen pendant pool","AREA",(1.3,-1.,2.82),(1.1,-1, .8),(1,.77,.54),192,1.35)
    light(rig,"Dusk interior bounce","AREA",(-3.5,3.55,3.06),(-4.2,.4,1.05),(.77,.83,1),110,2.4)
    for lamp in rig.objects:
        if lamp.type == "LIGHT" and lamp.data.type == "AREA":
            lamp.visible_glossy=False
            lamp.visible_transmission=False
    scene.camera=bpy.data.objects["A Golden hour"]
    scene.render.engine="CYCLES"
    scene.cycles.device="CPU"
    scene.cycles.max_bounces=12
    scene.cycles.transmission_bounces=10
    scene.cycles.samples=32
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.adaptive_threshold=.055
    scene.cycles.use_denoising=True
    scene.render.threads_mode="FIXED"
    scene.render.threads=5
    scene.view_settings.view_transform="AgX"
    scene.view_settings.exposure=.35
    scene.render.image_settings.file_format="PNG"
    scene.render.image_settings.color_mode="RGB"
    scene.render.resolution_x=1200
    scene.render.resolution_y=750
    scene.render.resolution_percentage=100
    for obj in library_objects.values():
        if obj and not obj.users_collection:
            bpy.data.objects.remove(obj)
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(Path(args.output).resolve()),compress=True)
    print(json.dumps({"collections":list(collections),"sourceParts":sum(len(entry["parts"]) for entry in source["assembly"]),
                      "furnishingsTransferred":count,"objects":len(scene.objects),"cameras":[obj.name for obj in rig.objects if obj.type=="CAMERA"]}))

def render(args):
    scene=bpy.context.scene
    scene.camera=bpy.data.objects[args.shot]
    scene.cycles.time_limit=args.limit
    scene.cycles.samples=args.samples
    if args.shot.startswith(("A","E")):
        exterior_sky(scene.world,args.shot.startswith("E"))
    if args.shot.startswith("B"):
        scene.view_settings.exposure=.54
        for col in ("mep","hvac"):
            bpy.data.collections[col].hide_render=True
    if args.shot.startswith("D"):
        for col in scene.collection.children:
            if col.get("assembly") == "landscaping":
                for obj in col.objects:
                    obj.hide_render=True
            elif col.get("explode_metres"):
                offset=Vector(col["explode_metres"])*.79
                for obj in col.objects:
                    obj.location+=offset
        stage=collection("Assembly presentation ground")
        solid(stage,"Neutral presentation ground",(0,0,-8.25),(160,160,.1),pbr("Presentation charcoal",(.078,.085,.09),.95))
    if args.shot.startswith("E"):
        sun=bpy.data.lights["Western sun"]
        sun.energy=1.45
        sun.color=(1,.64,.39)
        scene.view_settings.exposure=.12
    scene.render.resolution_percentage=args.scale
    scene.render.filepath=str(Path(args.output).resolve())
    bpy.ops.render.render(write_still=True)

p=argparse.ArgumentParser()
sub=p.add_subparsers(dest="task",required=True)
create=sub.add_parser("build")
for option in ("model","villa","output"):
    create.add_argument(option)
shot=sub.add_parser("render")
shot.add_argument("shot")
shot.add_argument("output")
shot.add_argument("--limit",type=int,default=42)
shot.add_argument("--samples",type=int,default=32)
shot.add_argument("--scale",type=int,default=100)
opts=p.parse_args(sys.argv[sys.argv.index("--")+1:])
(build if opts.task=="build" else render)(opts)

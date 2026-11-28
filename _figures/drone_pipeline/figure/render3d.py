"""Blender render of the Astra mesh (figure/data/astra_mesh.ply, Astra's vertex colours) in its canonical level pose,
transparent background, for the "Astra mesh" node. Run: blender -b --factory-startup -P figure/render3d.py"""
import json, math
from pathlib import Path
import bpy
from mathutils import Vector

F = Path(__file__).resolve().parent
view = json.load(open(F / 'data/mesh_view.json'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.ply_import(filepath=str(F / 'data/astra_mesh.ply'))
ob = bpy.context.selected_objects[0]
bpy.ops.object.shade_smooth()
mat = bpy.data.materials.new('astra'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
col = nt.nodes.new('ShaderNodeVertexColor')
nt.links.new(col.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.55
ob.data.materials.append(mat)

sc = bpy.context.scene
cam_d = bpy.data.cameras.new('cam'); cam_d.angle = 2 * math.atan(view['fov_tan'])
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam.location = Vector(view['cam'])
cam.rotation_euler = (Vector(view['target']) - cam.location).to_track_quat('-Z', 'Y').to_euler()

def light(kind, loc, energy, size=1.0):
    d = bpy.data.lights.new(kind, kind); d.energy = energy
    if kind == 'AREA': d.size = size
    o = bpy.data.objects.new(kind, d); o.location = loc; sc.collection.objects.link(o)
    o.rotation_euler = (Vector(view['target']) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
c, t = Vector(view['cam']), Vector(view['target'])
light('AREA', t + (c - t) * 1.2 + Vector((0.8, -0.4, 1.4)), 120, 1.5)     # key, above the camera
light('AREA', t + Vector((-1.2, 0.9, 0.4)), 40, 1.5)                       # fill from the other side
light('AREA', t + Vector((0.2, 1.5, 1.2)), 60, 1.0)                        # rim from behind
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.85, 0.87, 0.9, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6

sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.device = 'CPU'
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
sc.render.resolution_x = sc.render.resolution_y = 1024
sc.render.filepath = str(F / 'art/mesh.png')
bpy.ops.render.render(write_still=True)

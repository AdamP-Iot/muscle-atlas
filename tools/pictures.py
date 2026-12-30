"""Draws the pictures of worked muscles with Blender's path tracer.

    pip install bpy numpy pillow
    npx tsx tools/pictures.ts > jobs.json
    python tools/pictures.py body.raw.glb jobs.json public/model
"""
import json
import math
import re
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image

glb, jobs, out = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text()), Path(sys.argv[3])
only = sys.argv[4].split(',') if len(sys.argv) > 4 else None
SAMPLES = 26

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb))
scene, data = bpy.context.scene, bpy.data


def material(name, colour, rough, fibre=.55, glow=None, power=0.0):
    """Muscle with fine fibres. A worked muscle also glows from inside, streaked by its fibres."""
    m = data.materials.new(name)
    m.use_nodes = True
    nodes, link = m.node_tree.nodes, m.node_tree.links.new
    b = nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Subsurface Weight'].default_value = .1
    b.inputs['Subsurface Radius'].default_value = (.012, .003, .002)
    b.inputs['Coat Weight'].default_value = .2
    b.inputs['Coat Roughness'].default_value = .28
    where, scale, noise = nodes.new('ShaderNodeTexCoord'), nodes.new('ShaderNodeMapping'), nodes.new('ShaderNodeTexNoise')
    scale.inputs['Scale'].default_value = (60, 60, 4)
    noise.inputs['Scale'].default_value = 6
    noise.inputs['Detail'].default_value = 5
    link(where.outputs['Object'], scale.inputs[0]); link(scale.outputs[0], noise.inputs['Vector'])
    if fibre:
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = fibre
        bump.inputs['Distance'].default_value = .0012
        link(noise.outputs[0], bump.inputs['Height']); link(bump.outputs['Normal'], b.inputs['Normal'])
    strands = nodes.new('ShaderNodeMapRange')
    strands.inputs[1].default_value, strands.inputs[2].default_value = .3, .7
    strands.inputs[3].default_value, strands.inputs[4].default_value = (.7, 1.2) if fibre else (1, 1)
    link(noise.outputs[0], strands.inputs[0])
    tint = nodes.new('ShaderNodeVectorMath')
    tint.operation = 'SCALE'
    tint.inputs[0].default_value = colour
    link(strands.outputs[0], tint.inputs['Scale']); link(tint.outputs[0], b.inputs['Base Color'])
    if glow:
        b.inputs['Emission Color'].default_value = (*glow, 1)
        heat, face, join = nodes.new('ShaderNodeMapRange'), nodes.new('ShaderNodeLayerWeight'), nodes.new('ShaderNodeMath')
        heat.inputs[1].default_value, heat.inputs[2].default_value = .34, .68
        heat.inputs[3].default_value, heat.inputs[4].default_value = power * .55, power * 1.3
        face.inputs['Blend'].default_value = .35
        join.operation = 'MULTIPLY_ADD'
        join.inputs[1].default_value, join.inputs[2].default_value = -.75, 1
        link(noise.outputs[0], heat.inputs[0]); link(face.outputs['Facing'], join.inputs[0])
        mix = nodes.new('ShaderNodeMath')
        mix.operation = 'MULTIPLY'
        link(heat.outputs[0], mix.inputs[0]); link(join.outputs[0], mix.inputs[1]); link(mix.outputs[0], b.inputs['Emission Strength'])
    return m


REST = material('rest', (.15, .05, .042), .44)
BONE = material('restbone', (.2, .165, .13), .55, 0)
HOT = material('hot', (.86, .045, .016), .38, glow=(1, .05, .008), power=.3)
HELP = material('help', (.88, .3, .022), .4, glow=(1, .28, .01), power=.12)

parts, points = {}, {}
for o in list(data.objects):
    if o.type != 'MESH':
        continue
    name = re.sub(r'\.\d+$', '', o.data.materials[0].name if o.data.materials and o.data.materials[0] else o.name)
    o.data.shade_smooth()
    parts[name] = o
    co = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('co', co)
    world = np.array(o.matrix_world)
    points[name] = co.reshape(-1, 3) @ world[:3, :3].T + world[:3, 3]


def add(name, block):
    o = data.objects.new(name, block)
    scene.collection.objects.link(o)
    return o


def aim(o, at):
    o.rotation_euler = (Vector(at) - o.location).to_track_quat('-Z', 'Y').to_euler()


lamps = []
for colour, power, size, place in (((1, .93, .86), 34, (.9, 1.3), (-1.6, -2.0, 1.3)), ((1, .3, .2), 62, (.3, 2), (1.9, 1.3, .4)), ((.6, .74, 1), 58, (.3, 2), (-1.9, 1.5, .6))):
    light = data.lights.new('l', 'AREA')
    light.shape, light.color, light.energy = 'RECTANGLE', colour, power
    light.size, light.size_y = size
    lamps.append((add('l', light), Vector(place)))
world = scene.world = data.worlds.new('w')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (1, .78, .7, 1)
world.node_tree.nodes['Background'].inputs[1].default_value = .035
camera = data.cameras.new('c')
camera.lens = 72
eye = scene.camera = add('c', camera)

r = scene.render
r.engine = 'CYCLES'
scene.cycles.samples, scene.cycles.use_denoising, scene.cycles.max_bounces = SAMPLES, True, 4
r.use_persistent_data, r.film_transparent = True, True
r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
scene.view_settings.view_transform, scene.view_settings.look, scene.view_settings.exposure = 'Khronos PBR Neutral', 'None', .25

for job in jobs:
    if only and job['file'] not in only:
        continue
    for name, o in parts.items():
        o.data.materials.clear()
        o.data.materials.append(HOT if name in job['primary'] else HELP if name in job['secondary'] else BONE if name in ('bone', 'tendon') else REST)
    turn, tilt = (math.radians(a) for a in job['view'])
    back = Vector((math.sin(turn) * math.cos(tilt), -math.cos(turn) * math.cos(tilt), math.sin(tilt)))
    seen = np.vstack([points[n] for n in job['primary']])
    if 32 < abs(job['view'][0]) < 148:
        seen = seen[seen[:, 0] > .004]
    low, high = seen.min(0), seen.max(0)
    centre, size = Vector((low + high) / 2), high - low
    wide = max(size[2] / 2 / (18 / 72 * job['size'][1] / job['size'][0]), max(size[0], size[1]) / 2 / (18 / 72))
    eye.location = centre + back * min(max(wide * 1.45 + size[1] / 2, 1.5), 5.4)
    aim(eye, centre)
    side = Vector((math.cos(turn), math.sin(turn), 0))
    for o, place in lamps:
        o.location = centre + side * place.x - Vector((back.x, back.y, 0)).normalized() * place.y + Vector((0, 0, place.z))
        aim(o, centre)
    r.resolution_x, r.resolution_y = job['size']
    target = out / (job['file'] + '.webp')
    target.parent.mkdir(parents=True, exist_ok=True)
    r.filepath = str(target.with_suffix('.png').resolve())
    bpy.ops.render.render(write_still=True)
    Image.open(r.filepath).save(target, quality=80, method=6)
    Path(r.filepath).unlink()
    print('drew', job['file'], flush=True)

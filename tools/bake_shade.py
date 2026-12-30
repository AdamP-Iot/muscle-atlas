"""Works out how much light reaches every point of the body and stores it in the vertex colours.

    pip install numpy trimesh embreex
    python tools/bake_shade.py body.raw.glb body.shaded.glb
    npx gltfpack -i body.shaded.glb -o public/model/body.glb -cc -kn -km -vp 14 -vn 8 -vc 5

Red: the whole body is on. Green: the surface muscles are off. Blue: only this part and the bones.
The viewer blends the three, so deep muscles do not stay dark once the ones above them are gone.
"""
import re
import sys
from pathlib import Path

import numpy as np
import trimesh
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh

RAYS, REACH = 80, 0.13
source, target = Path(sys.argv[1]), Path(sys.argv[2])
text = (Path(__file__).parent.parent / 'src/body3d/anatomy.ts').read_text()
SURFACE = set(re.findall(r"'([a-z-]+)'", text[text.index('export const SURFACE'):]))
body = trimesh.load(source, process=False).geometry


def directions(n):
    """Even points on a sphere."""
    i = np.arange(n) + .5
    z, turn = 1 - 2 * i / n, np.pi * (1 + 5 ** .5) * i
    r = np.sqrt(1 - z * z)
    return np.column_stack([np.cos(turn) * r, np.sin(turn) * r, z]).astype(np.float32)


def light(mesh, blockers):
    scene = rtcore_scene.EmbreeScene()
    TriangleMesh(scene, np.vstack([body[b].triangles for b in blockers]).astype(np.float32))
    points = (mesh.vertices + mesh.vertex_normals * .0012).astype(np.float32)
    got, most = np.zeros(len(points)), np.zeros(len(points))
    for d in directions(RAYS * 2):
        facing = mesh.vertex_normals @ d
        up = np.flatnonzero(facing > .03)
        hit = scene.run(points[up], np.repeat(d[None], len(up), 0), query='DISTANCE', dists=np.full(len(up), REACH, np.float32))
        near = np.clip(hit / REACH, 0, 1)
        got[up] += facing[up] * near ** .8
        most[up] += facing[up]
    return got / np.maximum(most, 1e-6)


out = trimesh.Scene()
for name, mesh in body.items():
    states = [list(body), [b for b in body if b not in SURFACE or b == name], [name, 'bone'] if name != 'bone' else ['bone']]
    share = []
    for blockers in states:
        values = light(mesh, blockers)
        total, count = np.zeros_like(values), np.zeros_like(values)
        for a, b in ((0, 1), (1, 2), (2, 0)):
            np.add.at(total, mesh.faces[:, a], values[mesh.faces[:, b]]); np.add.at(count, mesh.faces[:, a], 1)
        share.append(values * .6 + total / np.maximum(count, 1) * .4)
    colours = np.column_stack([np.clip(np.column_stack(share), 0, 1) * 255, np.full(len(mesh.vertices), 255)]).astype(np.uint8)
    out.add_geometry(trimesh.Trimesh(mesh.vertices, mesh.faces, vertex_normals=mesh.vertex_normals.copy(), vertex_colors=colours, process=False), node_name=name, geom_name=name)
    print(name, len(mesh.vertices), [round(float(s.mean()), 2) for s in share], flush=True)
target.write_bytes(trimesh.exchange.gltf.export_glb(out, include_normals=True))

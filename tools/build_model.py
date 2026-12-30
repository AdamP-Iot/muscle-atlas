"""Builds public/model/body.glb from the BodyParts3D meshes.

    git clone https://github.com/Kevin-Mattheus-Moerman/BodyParts3D
    pip install numpy trimesh fast-simplification scipy networkx
    python tools/build_model.py path/to/BodyParts3D/assets/BodyParts3D_data body.raw.glb
    npx gltfpack -i body.raw.glb -o public/model/body.glb -cc -kn -km -vp 14 -vn 8

Every muscle in src/data/muscles.ts becomes one named node, so the site can
light it up by id. Everything else is grouped into bone, tendon and other.

Data: BodyParts3D, (c) The Database Center for Life Science,
licensed under CC Attribution-Share Alike 2.1 Japan.
"""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import fast_simplification
import numpy as np
import trimesh

MUSCLES = {
    'pec-clavicular': (34690, 34691),
    'pec-sternal': (79979, 79980, 45874, 45875),
    'serratus': (13398, 13399),
    'delt-front': (34680, 34681),
    'delt-side': (34682, 34683),
    'delt-rear': (34684, 34685),
    'traps-upper': (33586, 33587),
    'traps-mid': (33584, 33585, 33581, 33583),
    'rhomboids': (13381, 13382, 13383, 13384),
    'lats': (13358, 13359),
    'teres-major': (32551, 32552),
    'infraspinatus': (32547, 32548),
    'erectors': (22740, 22741, 22742, 22743, 22751, 22753, 22779, 22780),
    'biceps': (37684, 37685, 37686, 37687),
    'brachialis': (37668, 37669),
    'triceps-long': (37699, 37700),
    'triceps-lateral': (37697, 37698, 37695, 37696),
    'brachioradialis': (38486, 38487),
    'forearm-flexors': (38460, 38461, 38463, 38464, 38617, 38618, 38619, 38620,
                        38638, 38639, 38640, 38641, 38479, 38480),
    'forearm-extensors': (38495, 38496, 38498, 38499, 38501, 38502, 38504, 38505,
                          'BP44', 'BP45', 'BP46', 'BP47'),
    'rectus-abdominis': (13377, 13378),
    'obliques': (13336, 13337, 13892, 13893),
    'quads-rf': (38928, 38929),
    'quads-vasti': (38930, 38931, 38932, 38933, 38934, 38935),
    'hamstrings': (22358, 22359, 22448, 22449, 45888, 45889, 45891, 45892),
    'glute-max': (22328, 22329),
    'abductors': (22330, 22331, 22332, 22333, 22425, 22426),
    'adductors': (22452, 22454, 22456, 22457, 22459, 22460, 43883, 43884, 43886, 43887),
    'gastrocnemius': (45957, 45958, 45960, 45961),
    'soleus': (22558, 22559),
    'tibialis': (22544, 22545),
}

TENDON = (11336, 58776, 58777, 258847, 264844, 40120, 40121)

OTHER = (
    13408, 13409, 32540, 32541, 22728, 22729, 22726, 22727, 13388, 13389, 13390, 13391, 13392, 13393,
    13346, 13347, 13348, 13349, 13352, 13353, 46321, 46322, 22876, 22877,
    46759, 46760, 46761, 46762, 46782, 46783, 46785, 46786, 46812, 46813, 46814, 46815,
    49001, 49002, 49004, 49005, 49007, 49008, 46841, 55606, 55607,
    32553, 32554, 32544, 32545, 13414, 13415, 37665, 37666, 37705, 37706, 13375, 13376,
    38560, 38561, 38562, 38563, 38519, 38520, 38522, 38523,
    22354, 22355, 22450, 22451,
    22552, 22553, 22554, 22555, 22550, 22551, 22548, 22549, 22546, 22547,
    65014, 65015, 65016, 65017, 65018, 65019,
    51142, 51143, 51144, 51145, 37461, 37462, 37471, 37472, 45971, 45972, 45973, 45974,
    37398, 37399, 46110, 46111, 65198, 65199, 46121, 46122, 46123, 46124,
)

BONE_NAMES = (
    'bone', 'vertebra', ' rib', 'costal cartilage', 'manubrium', 'body of sternum', 'xiphoid', 'clavicle', 'scapula',
    'humerus', 'radius', 'ulna', 'femur', 'tibia', 'fibula', 'patella', 'sacrum', 'coccyx', 'phalanx',
    'metacarpal', 'metatarsal', 'calcaneus', 'talus', 'navicular', 'cuneiform', 'cuboid', 'mandible', 'maxilla',
    'scaphoid', 'lunate', 'triquetral', 'pisiform', 'trapezium', 'trapezoid', 'capitate', 'hamate',
    'intervertebral disk', 'atlas', 'axis', 'tooth', 'incisor', 'canine', 'molar', 'nasal cartilages',
)
NOT_BONE = ('muscle', 'nerve', 'artery', 'vein', 'ligament', 'part of', 'head of', 'conchae', 'hyoid', 'gyrus')

TRIANGLES = {'muscle': 2000, 'other': 600, 'tendon': 700, 'bone': 500}
WIDE = {'FMA13358', 'FMA13359', 'FMA13398', 'FMA13399', 'FMA13377', 'FMA13378'}
SHEETS = {'FMA13336', 'FMA13337', 'FMA13892', 'FMA13893'}  # cut below, so they need an even mesh


def name(part):
    return part if isinstance(part, str) else f'FMA{part}'


def load(folder, part, budget):
    mesh = trimesh.load(folder / 'stl' / f'{part}.stl', process=False)
    mesh.merge_vertices(digits_vertex=4)
    mesh.update_faces(mesh.nondegenerate_faces())
    if len(mesh.faces) > budget:
        points, tris = fast_simplification.simplify(
            mesh.vertices.astype(np.float32), mesh.faces.astype(np.int32), target_count=budget, agg=7)
        mesh = trimesh.Trimesh(points, tris, process=False)
    if mesh.volume < 0:
        mesh.invert()
    return mesh


def open_sheath(sheet, muscle, cell=2.0):
    """The obliques end in a flat tendon that covers the abs. Cut the window that anatomy plates cut."""
    low = muscle.vertices.min(0)
    spots = muscle.sample(200_000)[:, [0, 2]]
    grid = np.zeros(np.ceil((muscle.vertices.max(0) - low)[[0, 2]] / cell).astype(int) + 3, bool)
    at = np.floor((spots - low[[0, 2]]) / cell).astype(int) + 1
    grid[at[:, 0], at[:, 1]] = True
    where = np.floor((sheet.triangles_center[:, [0, 2]] - low[[0, 2]]) / cell).astype(int) + 1
    inside = np.all((where >= 0) & (where < grid.shape), axis=1)
    covered = np.zeros(len(where), bool)
    covered[inside] = grid[where[inside, 0], where[inside, 1]]
    sheet.update_faces(~covered)
    sheet.remove_unreferenced_vertices()


def main():
    folder, out = Path(sys.argv[1]), Path(sys.argv[2])
    available = {p.stem for p in (folder / 'stl').glob('*.stl')}
    labels = {}
    for line in (folder / 'parts_list_e.txt').read_text(encoding='utf-8').splitlines()[1:]:
        cells = line.split('\t')
        if len(cells) > 1:
            labels[cells[0]] = cells[1].strip()

    used = {name(p) for parts in MUSCLES.values() for p in parts} | {name(p) for p in TENDON + OTHER}
    bones = sorted(p for p in available - used if any(b in ' ' + labels.get(p, '') for b in BONE_NAMES)
                   and not any(n in labels.get(p, '') for n in NOT_BONE))

    groups = {k: ('muscle', [name(p) for p in v]) for k, v in MUSCLES.items()}
    groups['tendon'] = ('tendon', [name(p) for p in TENDON])
    groups['other'] = ('other', [name(p) for p in OTHER])
    groups['bone'] = ('bone', bones)

    built = {}
    with ProcessPoolExecutor() as pool:
        for key, (kind, parts) in groups.items():
            missing = [p for p in parts if p not in available]
            if missing:
                print('missing in', key, missing)
            jobs = []
            for p in (p for p in parts if p in available):
                budget = TRIANGLES[kind]
                if p in WIDE:
                    budget = 5000
                elif p in SHEETS:
                    budget = 12000
                elif kind == 'bone' and any(w in labels.get(p, '') for w in ('phalanx', 'disk', 'tooth')):
                    budget = 160
                elif kind == 'bone' and any(w in labels.get(p, '') for w in ('hip bone', 'scapula', 'parietal', 'frontal', 'maxilla', 'mandible', 'sacrum', 'temporal')):
                    budget = 1500
                jobs.append(pool.submit(load, folder, p, budget))
            built[key] = jobs
        built = {key: trimesh.util.concatenate([j.result() for j in jobs]) for key, jobs in built.items()}

    open_sheath(built['obliques'], built['rectus-abdominis'])

    everything = np.vstack([m.vertices for m in built.values()])
    low, high = everything.min(0), everything.max(0)
    height = high[2] - low[2]
    centre = (low + high) / 2

    scene = trimesh.Scene()
    total = 0
    for key, mesh in built.items():
        # millimetres, z up, facing -y  ->  metres-ish, y up, facing +z, feet on zero, 1.8 tall
        v = (mesh.vertices - [centre[0], centre[1], low[2]]) * (1.8 / height)
        mesh = trimesh.Trimesh(np.column_stack([v[:, 0], v[:, 2], -v[:, 1]]), mesh.faces, process=False)
        _ = mesh.vertex_normals
        mesh.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(name=key))
        scene.add_geometry(mesh, node_name=key, geom_name=key)
        total += len(mesh.faces)
    out.write_bytes(trimesh.exchange.gltf.export_glb(scene, include_normals=True))
    print(f'{total} triangles in {len(built)} nodes, {len(bones)} bones, {out.stat().st_size // 1024} kB')


if __name__ == '__main__':
    main()

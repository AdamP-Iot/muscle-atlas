"""Turns the id images from trace.mjs into SVG paths: python tools/trace/trace.py <dir> src/body/shapes.ts

The back view follows the convention of printed anatomy plates: surface muscles on the left,
and on the right the traps, lats, glutes and calves are lifted off to show what lies under them.
"""
import json
import sys
from pathlib import Path

import cv2
import numpy as np

folder, out = Path(sys.argv[1]), Path(sys.argv[2])
names = json.loads((folder / 'names.json').read_text())
SCALE = 0.5


def ids(name):
    img = cv2.imread(str(folder / f'{name}.png'))[:, :, ::-1].astype(int)
    index = np.rint(img[:, :, 0] / 7).astype(int)
    return np.where(img[:, :, 2] > 128, index, 0).astype(np.uint8)


def paths(mask, smallest, eps):
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    big = cv2.GaussianBlur(cv2.resize(mask * 255, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST), (7, 7), 0)
    found, tree = cv2.findContours((big > 118).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    d = ''
    for c in found:
        if cv2.contourArea(c) / 4 < smallest:
            continue
        p = cv2.approxPolyDP(c, eps * 2, True)[:, 0, :] / 2 * SCALE
        if len(p) < 3:
            continue
        p = np.rint(p).astype(int)
        steps = [f'{x} {y}' for x, y in np.diff(p, axis=0) if x or y]
        d += f'M{p[0][0]} {p[0][1]}l' + ' '.join(steps).replace(' -', '-') + 'z'
    return d


def view(img, groups):
    result = {}
    for i, name in enumerate(names, 1):
        mask = (img == i).astype(np.uint8)
        small = 260 if name in ('other', 'tendon', 'bone') else 90
        d = paths(mask, small, 3 if name in ('other', 'bone', 'tendon') else 1.7)
        if d:
            result[name] = d
    result['outline'] = paths((img > 0).astype(np.uint8), 400, 3)
    return result


front = ids('front')
back, deep = ids('back'), ids('back-deep')
half = back.shape[1] // 2  # the spine
plate = back.copy()
plate[:, half:] = deep[:, half:]

h, w = front.shape
code = '// Traced from public/model/body.glb by tools/trace. Do not edit by hand.\n'
code += f"export const BOX = '0 0 {w * SCALE:.0f} {h * SCALE:.0f}';\n\n"
code += 'export const PLATES: Record<\'front\' | \'back\', Record<string, string>> = ' + json.dumps({'front': view(front, 0), 'back': view(plate, 0)}, indent=2) + ';\n'
out.write_text(code)
print(len(code) // 1024, 'kB')

"""Derived inputs of the figure from the stage images in figure/art (export_art.py, export_flights.py, export_mesh.py):
the reference crops trimmed of their black letterbox bars to one common height (ref*.png), and the tight alpha boxes
of the RGBA renders, so the figure places them without empty margins (figure/data/prep.json)."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
art = Path(__file__).resolve().parents[1] / 'art'
refs = [Image.open(art / f'ref{i}.jpg').convert('RGB') for i in range(5)]
spans = []
for im in refs:
    rows = np.where(np.asarray(im).max(axis=(1, 2)) > 24)[0]
    spans.append((rows[0] + 2, rows[-1] - 2))
h = min(b - a for a, b in spans)
for i, (im, (a, b)) in enumerate(zip(refs, spans)):
    c = (a + b) // 2
    im.crop((0, c - h // 2, im.width, c - h // 2 + h)).save(art / f'ref{i}.png')
boxes = {n: Image.open(art / n).getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
         for n in ['mesh.png', 'model0.png', 'model1.png', 'model2.png', 'render.png']}
json.dump({'ref_h': int(h), 'ref_w': refs[0].width, 'alpha_boxes': boxes}, open(Path(__file__).parent / 'prep.json', 'w'))
print(h, boxes)

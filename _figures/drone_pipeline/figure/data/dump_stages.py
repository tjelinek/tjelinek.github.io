"""Run the CPU end-to-end tracker on the first N frames of a flight and keep, per frame, the look-at view (R_v, K_v),
the segmenter crop, the U-Net mask and the YOLOv5-6D detection, for the pipeline figure."""
import sys, pickle
from pathlib import Path
import numpy as np
sys.path.insert(0, '/home/tom/Projects/DroneTracking')
import run_tilt
from configs.tracking.rendercmp_cpu_e2e_laptop import get_config

flight, n, out = sys.argv[1], int(sys.argv[2]), Path(sys.argv[3])
cfg = get_config()
cfg.tracking.max_frames = n
rec = {'views': [], 'dets': []}
view0, frame0 = run_tilt.OnlineInputs.view, run_tilt.OnlineInputs.frame
crop0 = run_tilt.crop_view

def crop_view(*a, **k):
    r = crop0(*a, **k)
    rec['last_crop'] = r[0].copy()
    return r

def view(self, f, prev, det, use_box):
    v, laps = view0(self, f, prev, det, use_box)
    rec['views'].append(None if v is None else dict(R_v=v[0], K_v=v[1], mask=v[3], valid=v[4], crop=rec.pop('last_crop'),
                                                    prev=prev, det=det, use_box=use_box))
    return v, laps

run_tilt.crop_view = crop_view
run_tilt.OnlineInputs.view = view
run_tilt.run_sequence(cfg, flight, out / 'res' / 'figure_dump' / 'tilt' / flight, 'figure_dump')
pickle.dump(rec, open(out / f'stages_{flight}.pkl', 'wb'))
print(len(rec['views']))

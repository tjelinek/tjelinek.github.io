"""Reference-flight frames for the pipeline figure: one frame from each of three mrs2025 reference flights (never a
validation flight), the observed drone fully inside the image and close, saved at 640 px with its labelled box in art.json."""
import sys, json
from pathlib import Path
import cv2, numpy as np
sys.path.insert(0, '/home/tom/Projects/DroneTracking')
from data_providers.tilt_dataset import load_tilt_sequence, REFERENCE_SEQUENCES, AIRFRAME_2025

ART = Path(__file__).resolve().parents[1] / 'art'
ROOT = Path('/home/tom/Projects/DroneTracking/downloads/tilt_dataset')
FLIGHTS = ['camp_fall_13', 'camp_fall_18', 'camp_fall_23']
assert all(f in REFERENCE_SEQUENCES[AIRFRAME_2025] for f in FLIGHTS)
W = 640
meta = json.load(open(ART / 'art.json'))
meta['flights'] = []
for k, name in enumerate(FLIGHTS):
    seq = load_tilt_sequence(ROOT, name)
    Wi, Hi = seq.image_size
    b = seq.bbox_xyxy
    area = (b[:, 2] - b[:, 0]) * (b[:, 3] - b[:, 1]) / (Wi * Hi)
    margin = np.minimum.reduce([b[:, 0], b[:, 1], Wi - b[:, 2], Hi - b[:, 3]])
    ok = (margin > 0.08 * Wi) & (area > 0.01) & (area < 0.04)
    i = int(np.flatnonzero(ok)[np.argmax(area[ok])]) if ok.any() else int(np.argmax(area * (margin > 20)))
    img = cv2.imread(str(seq.image_paths[i]))
    s = W / Wi
    cv2.imwrite(str(ART / f'flight{k}.jpg'), cv2.resize(img, (W, round(Hi * s)), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 90])
    meta['flights'].append(dict(flight=name, frame=i, w=W, h=round(Hi * s), box=(b[i] * s).round(1).tolist(),
                                area=float(area[i]), dist_m=float(seq.distance[i])))
    print(name, i, round(float(area[i]), 4), round(float(seq.distance[i]), 1))
json.dump(meta, open(ART / 'art.json', 'w'), indent=1)

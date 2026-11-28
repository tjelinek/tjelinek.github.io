"""Stage images of one frame for the pipeline figure: frame, look-at crop, U-Net mask, splat render at the tracked
pose (silhouette and colour), YOLOv5-6D keypoints in the crop, reference views and model renders. Writes PNGs and
art.json (vector overlay coordinates in each image's pixel frame)."""
import sys, json, pickle
from pathlib import Path
import cv2, numpy as np, torch
sys.path.insert(0, '/home/tom/Projects/DroneTracking')
from data_providers.tilt_dataset import load_tilt_sequence
from onboarding.drone_models import DroneModel
from utils.splat_renderer import render
from utils.virtual_camera import render_virtual_view, rescale_intrinsics

S, I, HI = Path(sys.argv[1]), int(sys.argv[2]), 512
REF = Path('/home/tom/Projects/DroneTracking/downloads/laptop_cpu/results/rendercmp_astra_refine_sam3_headinggt/reference/mrs2025')
seq = load_tilt_sequence(Path('/home/tom/Projects/DroneTracking/downloads/tilt_dataset'), 'camp_fall_20', I + 1)
v = pickle.load(open(S / 'stages_camp_fall_20.pkl', 'rb'))['views'][I]
T = np.load(S / 'res/figure_dump/tilt/camp_fall_20/tracker_output.npz')['T_vo'][I]
model = DroneModel.load(REF / 'model.npz')
K, dist = seq.K[I], seq.dist[I]
img = cv2.cvtColor(cv2.imread(str(seq.image_paths[I])), cv2.COLOR_BGR2RGB)
R_v, K_v = v['R_v'], v['K_v']
n = K_v[0, 2] * 2 + 1                      # crop size in px (128)
K_hi = rescale_intrinsics(K_v, HI / n)
out = {}

def real_to_view(uv, Kv):
    r = cv2.undistortPoints(uv.reshape(-1, 1, 2).astype(np.float64), K, dist)[:, 0]
    r = np.c_[r, np.ones(len(r))] @ R_v.T
    p = r @ Kv.T
    return p[:, :2] / p[:, 2:]

# frame, downscaled, and the crop footprint in it (the view's border mapped back, distortion applied)
W = 1400
sc = W / img.shape[1]
cv2.imwrite(str(S / 'art/frame.jpg'), cv2.cvtColor(cv2.resize(img, (W, round(img.shape[0] * sc)), interpolation=cv2.INTER_AREA), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 90])
b = np.linspace(0, n - 1, 20)
edge = np.r_[np.c_[b, 0 * b], np.c_[0 * b + n - 1, b], np.c_[b[::-1], 0 * b + n - 1], np.c_[0 * b, b[::-1]]]
rays = np.c_[edge, np.ones(len(edge))] @ np.linalg.inv(K_v).T @ R_v
pts = cv2.projectPoints(rays, np.zeros(3), np.zeros(3), K, dist)[0][:, 0] * sc
out['frame'] = dict(w=W, h=round(img.shape[0] * sc), footprint=pts.round(1).tolist())

# the look-at view at 512 px (same R_v, K_v scaled) and the tracker's own 128 px crop / mask
crop = render_virtual_view(img, K, dist, R_v, K_hi, HI)
cv2.imwrite(str(S / 'art/crop.png'), cv2.cvtColor(crop, cv2.COLOR_RGB2BGR))
m = v['mask'].astype(np.uint8)
mh = cv2.resize(m * 255, (HI, HI), interpolation=cv2.INTER_NEAREST)
mask_rgba = np.zeros((HI, HI, 4), np.uint8)
mask_rgba[..., :3] = (230, 159, 0)[::-1]   # BGR of the mask colour
mask_rgba[..., 3] = mh
cv2.imwrite(str(S / 'art/mask_alpha.png'), mask_rgba)
mask_bw = np.where(mh[..., None] > 0, np.array([40, 40, 40], np.uint8), np.array([245, 245, 245], np.uint8))
cv2.imwrite(str(S / 'art/mask.png'), mask_bw)

# splat render at the tracked pose in the view (colour + alpha)
t = lambda x: torch.as_tensor(np.asarray(x), dtype=torch.float32)
alpha, rgb = render(t(model.points)[None], t(model.radius), t(model.opacity), t(T[:3, :3])[None], t(T[:3, 3])[None],
                    t(K_hi)[None], HI, colors=t(model.colors / 255.0), max_window=41)
a, c = alpha[0].numpy(), rgb[0].numpy()
rgba = np.dstack([np.clip(c / np.maximum(a[..., None], 1e-3), 0, 1) * 255, a * 255]).astype(np.uint8)
cv2.imwrite(str(S / 'art/render.png'), cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
# silhouette contours (render alpha > 0.5, U-Net mask) in 512 px coordinates
def contours(b):
    cs = cv2.findContours(b.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]
    return [cv2.approxPolyDP(cc, 1.2, True)[:, 0].tolist() for cc in cs if cv2.contourArea(cc) > 30]
out['crop'] = dict(n=int(n), hi=HI, render_contour=contours(a > 0.5), mask_contour=contours(mh > 0))
# pose axes of the object at T, in the 512 px view (origin, x, y, z tips), 0.25 m long
ax = np.r_[np.zeros((1, 3)), 0.25 * np.eye(3)] @ T[:3, :3].T + T[:3, 3]
p = ax @ K_hi.T
out['crop']['axes'] = (p[:, :2] / p[:, 2:]).round(1).tolist()

# YOLOv5-6D detection of this frame: 9 keypoints (centre + 8 box corners) mapped into the 512 px view
corners = v['det'][0]
out['crop']['yolo'] = real_to_view(np.asarray(corners), K_hi).round(1).tolist()

# reference views: a few colour crops spread over the set
refs = sorted((REF / 'annotate/color').iterdir())
pick = [refs[k] for k in np.linspace(5, len(refs) - 6, 5).round().astype(int)]
for k, pth in enumerate(pick):
    r = cv2.imread(str(pth))
    s = min(r.shape[:2])
    r = r[(r.shape[0] - s) // 2:(r.shape[0] + s) // 2, (r.shape[1] - s) // 2:(r.shape[1] + s) // 2]
    cv2.imwrite(str(S / f'art/ref{k}.jpg'), cv2.resize(r, (256, 256), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 92])
out['refs'] = [p.name for p in pick]

# the splat model from three viewpoints (camera on a sphere around the model centre), colour, transparent background
ctr = model.points.mean(0)
ext = np.linalg.norm(model.points - ctr, axis=1).max()
def look(az, el, dist_m):
    d = np.array([np.cos(el) * np.sin(az), -np.sin(el), np.cos(el) * np.cos(az)])   # camera position offset dir
    cam = ctr - d * dist_m
    z = (ctr - cam) / dist_m
    x = np.cross([0, -1, 0], z); x /= np.linalg.norm(x)
    y = np.cross(z, x)
    R = np.stack([x, y, z])
    return R, -R @ cam
def canonical():
    # the Astra mesh render's view direction (export_mesh.py): drone level, rotor axis up in the image; the distance of the other views
    mv = json.load(open(Path(__file__).resolve().parent / 'mesh_view.json'))
    Rm, c0 = np.array(mv['R']), np.array(mv['centre'])
    d = Rm.T @ np.array(mv['cam'])
    cam = c0 + d / np.linalg.norm(d) * ext * 3.6
    z = (c0 - cam) / np.linalg.norm(c0 - cam)
    y = -Rm[2] + (Rm[2] @ z) * z; y /= np.linalg.norm(y)
    R = np.stack([np.cross(y, z), y, z])
    return R, -R @ cam
Kr = np.array([[HI * 1.6, 0, HI / 2 - 0.5], [0, HI * 1.6, HI / 2 - 0.5], [0, 0, 1]])
for k, (R, tt) in enumerate([canonical(), look(2.2, 0.25, ext * 3.6), look(-1.0, 0.9, ext * 3.6)]):
    a2, c2 = render(t(model.points)[None], t(model.radius), t(model.opacity), t(R)[None], t(tt)[None], t(Kr)[None], HI,
                    colors=t(model.colors / 255.0), max_window=41)
    a2, c2 = a2[0].numpy(), c2[0].numpy()
    im = np.dstack([np.clip(c2 / np.maximum(a2[..., None], 1e-3), 0, 1) * 255, a2 * 255]).astype(np.uint8)
    cv2.imwrite(str(S / f'art/model{k}.png'), cv2.cvtColor(im, cv2.COLOR_RGBA2BGRA))
out['model'] = dict(points=len(model.points))
json.dump(out, open(S / 'art/art.json', 'w'), indent=1)
print('ok', out['crop']['n'], len(out['crop']['render_contour']), len(out['crop']['mask_contour']), out['crop']['yolo'][:2])

"""Teaser video for the drone-tracking page: the live CPU tracker on the MRS NUC (run
rendercmp_cpu_e2e_seedveto_live_nuc; a frame dropped live keeps the last pose, as on the drone) on validation flight
camp_fall_16, frames A..B. Left: the tracker's crop with the splat model rendered at the tracked pose and its axes;
right: the observing drone's camera frame with the crop footprint, and the rotation
error against the ground truth so far. Writes the poster frame assets/videos/drone_teaser.jpg (in git) and the video
_figures/drone_teaser/out/teaser.mp4 (git-ignored), which it uploads to the Hugging Face dataset repo HF_REPO as
HF_PATH; the page plays it from there (needs a write token: hf auth login).
Run from anywhere with the dronetracking env: python _figures/drone_teaser/make_video.py [FLIGHT A B NAME]; a NAME
other than teaser is a preview: drone-tracking/NAME.mp4 on Hugging Face, its poster in out/, the page untouched.
Elsewhere (RCI) set DT_CODE, DT_DOWNLOADS (laptop_cpu/ results and tilt_dataset/), FONTS (Inter .otf) and FFMPEG."""
import os, subprocess, sys
from pathlib import Path
import cv2, numpy as np, pandas as pd, torch
from PIL import Image, ImageDraw, ImageFont
DT = Path(os.environ.get('DT_CODE', '/home/tom/Projects/DroneTracking'))       # code; data under DT_DOWNLOADS
DL = Path(os.environ.get('DT_DOWNLOADS', DT / 'downloads'))
sys.path.insert(0, str(DT))
from data_providers.tilt_dataset import load_tilt_sequence
from onboarding.drone_models import DroneModel
from utils.splat_renderer import render
from utils.virtual_camera import render_virtual_view, rescale_intrinsics

FLIGHT, A, B, NAME = (sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]) if len(sys.argv) > 1 else ('camp_fall_16', 27, 1652, 'teaser')
RUN = DL / 'laptop_cpu/results/rendercmp_cpu_e2e_seedveto_live_nuc/tilt' / FLIGHT
REF = DL / 'laptop_cpu/results/rendercmp_astra_refine_sam3_headinggt/reference/mrs2025'
SITE = Path(__file__).resolve().parents[2]
OUT = SITE / 'assets/videos'
VID = Path(__file__).resolve().parent / f'out/{NAME}.mp4'
POSTER = OUT / 'drone_teaser.jpg' if NAME == 'teaser' else VID.with_suffix('.jpg')
HF_REPO, HF_PATH = 'tjelinek/project-pages', f'drone-tracking/{NAME}.mp4'
W, H, C, RH = 1280, 720, 720, 512                  # video size, crop panel side, model render size
BG, FG, SUB = (17, 20, 24), (235, 238, 241), (150, 160, 168)
CROP_BLUE, POSE, YMAX = (47, 109, 181), (196, 98, 45), 20.0
font = lambda w, s: ImageFont.truetype(f"{os.environ.get('FONTS', '/usr/share/fonts/opentype/inter')}/Inter-{w}.otf", s)

o = np.load(RUN / 'tracker_output.npz')
st = pd.read_csv(RUN / 'tracking_frame_stats.csv')
seq = load_tilt_sequence(DL / 'tilt_dataset', FLIGHT, B)
model = DroneModel.load(REF / 'model.npz')
t = lambda x: torch.as_tensor(np.asarray(x), dtype=torch.float32)
done = st.processed.values[:B] == 1
shown = np.where(done, np.arange(B), st.pose_shown_from.values[:B]).astype(int)   # pose on screen at each frame
assert (shown[A:B] >= 0).all(), 'no pose to show yet'
err = np.where(done, st.rot_err_processed.values[:B], st.rot_err_shown.values[:B])
lat = st.latency_ms.ffill().values
fps = (B - A - 1) / (st.released_s.values[B - 1] - st.released_s.values[A])
print(f'{FLIGHT} {A}-{B}: median {np.median(err[A:B]):.1f} deg, max {err[A:B].max():.1f}, {fps:.1f} fps')

# right column: camera frame on top, error plot below
RX, RW = C + 28, W - C - 76
fw_, fh_ = RW, round(RW * 9 / 16)
FY = 70
PY, PH = FY + fh_ + 92, 170

def frame_panel(i, img, R_v, K_v):
    sc = fw_ / img.shape[1]
    im = cv2.resize(img, (fw_, fh_), interpolation=cv2.INTER_AREA)
    n = K_v[0, 2] * 2 + 1
    b = np.linspace(0, n - 1, 20)
    edge = np.r_[np.c_[b, 0 * b], np.c_[0 * b + n - 1, b], np.c_[b[::-1], 0 * b + n - 1], np.c_[0 * b, b[::-1]]]
    rays = np.c_[edge, np.ones(len(edge))] @ np.linalg.inv(K_v).T @ R_v
    pts = cv2.projectPoints(rays, np.zeros(3), np.zeros(3), seq.K[i], seq.dist[i])[0][:, 0] * sc
    cv2.polylines(im, [np.round(pts * 16).astype(np.int32)], True, CROP_BLUE, 2, cv2.LINE_AA, shift=4)
    return im

def crop_panel(i, img, T, R_v, K_v):
    n = K_v[0, 2] * 2 + 1
    crop = render_virtual_view(img, seq.K[i], seq.dist[i], R_v, rescale_intrinsics(K_v, C / n), C)
    K_r = rescale_intrinsics(K_v, RH / n)
    a, c = render(t(model.points)[None], t(model.radius), t(model.opacity), t(T[:3, :3])[None], t(T[:3, 3])[None],
                  t(K_r)[None], RH, colors=t(model.colors / 255.0), max_window=41)
    a, c = a[0].numpy(), c[0].numpy()
    rgb = np.clip(c / np.maximum(a[..., None], 1e-3), 0, 1) * 255
    a = cv2.resize(a, (C, C))
    out = (crop * (1 - 0.6 * a[..., None]) + cv2.resize(rgb, (C, C)) * 0.6 * a[..., None]).astype(np.uint8)
    edge = cv2.findContours((a > 0.5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]
    cv2.drawContours(out, edge, -1, POSE, 2, cv2.LINE_AA)
    K_c = rescale_intrinsics(K_v, C / n)
    ax = np.r_[np.zeros((1, 3)), 0.25 * np.eye(3)] @ T[:3, :3].T + T[:3, 3]
    p = ax @ K_c.T
    p = p[:, :2] / p[:, 2:]
    for k, col in enumerate([(220, 50, 47), (46, 160, 67), (40, 110, 220)]):
        a0, a1 = tuple(np.round(p[0] * 16).astype(int)), tuple(np.round(p[k + 1] * 16).astype(int))
        cv2.line(out, a0, a1, (255, 255, 255), 7, cv2.LINE_AA, shift=4)
        cv2.line(out, a0, a1, col, 4, cv2.LINE_AA, shift=4)
    return out

def draw(i):
    img = cv2.cvtColor(cv2.imread(str(seq.image_paths[i])), cv2.COLOR_BGR2RGB)
    T, R_v, K_v = o['T_vo'][shown[i]], o['R_v'][shown[i]], o['K_v'][shown[i]]
    f = np.zeros((H, W, 3), np.uint8); f[:] = BG
    f[:, :C] = crop_panel(i, img, T, R_v, K_v)
    f[FY:FY + fh_, RX:RX + RW] = frame_panel(i, img, R_v, K_v)
    # error plot: grid, the trace so far, the current value
    x = lambda j: RX + (j - A) / (B - 1 - A) * RW
    y = lambda e: PY + PH - min(e, YMAX) / YMAX * PH
    for g in (0, 5, 10, 15, 20):
        cv2.line(f, (RX, round(y(g))), (RX + RW, round(y(g))), (45, 50, 56), 1, cv2.LINE_AA)
    pts = np.array([[x(j), y(err[j])] for j in range(A, i + 1)])
    if len(pts) > 1:
        cv2.polylines(f, [np.round(pts * 16).astype(np.int32)], False, POSE, 2, cv2.LINE_AA, shift=4)
    cv2.circle(f, tuple(np.round(pts[-1] * 16).astype(int)), 5 * 16, POSE, -1, cv2.LINE_AA, shift=4)
    im = Image.fromarray(f); d = ImageDraw.Draw(im)
    d.text((RX, 26), "Observing drone's camera", font=font('SemiBold', 26), fill=FG)
    d.text((RX, FY + fh_ + 14), f'validation flight, {(i - A) / fps:4.1f} s', font=font('Regular', 19), fill=SUB)
    d.text((RX, PY - 44), 'Rotation error', font=font('SemiBold', 22), fill=FG)
    d.text((RX + RW, PY - 46), f'{err[i]:.1f}°', font=font('SemiBold', 26), fill=POSE, anchor='ra')
    for g in (0, 10, 20):
        d.text((RX + RW + 6, y(g)), f'{g}°', font=font('Regular', 15), fill=SUB, anchor='lm')
    d.text((RX, PY + PH + 34), f'{lat[i]:.0f} ms latency', font=font('SemiBold', 22), fill=FG)
    return np.asarray(im)

OUT.mkdir(parents=True, exist_ok=True); VID.parent.mkdir(exist_ok=True)
cmd = [os.environ.get('FFMPEG', 'ffmpeg'), '-nostdin', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', f'{fps:.3f}',
       '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
       str(VID)]
proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
for i in range(A, B):
    fr = draw(i)
    if i == A + 60:
        Image.fromarray(fr).save(POSTER, quality=88)
    proc.stdin.write(fr.tobytes())
proc.stdin.close(); assert proc.wait() == 0
from huggingface_hub import HfApi
HfApi().upload_file(path_or_fileobj=str(VID), path_in_repo=HF_PATH, repo_id=HF_REPO, repo_type='dataset',
                     commit_message=f'{FLIGHT} frames {A}-{B}')
print('uploaded', VID, f'to https://huggingface.co/datasets/{HF_REPO}/resolve/main/{HF_PATH}')

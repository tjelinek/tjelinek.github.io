"""The Astra mesh of the mrs2025 reference model (vertices, faces and Astra's own vertex colours stored in model.npz)
as figure/data/astra_mesh.ply in the drone's canonical pose for Blender: the rotor plane (least-variance principal
plane of the vertices) horizontal, rotor axis along Blender +z, plus a camera looking down on it at EL radians, for
render3d.py and for splat view 0 in export_art.py (R, centre: object -> Blender frame). UP_SIGN (checked on the render) puts the antenna up and the landing legs down."""
import json
from pathlib import Path
import numpy as np, trimesh
REF = Path('/home/tom/Projects/DroneTracking/downloads/laptop_cpu/results/rendercmp_astra_refine_sam3_headinggt/reference/mrs2025')
OUT = Path(__file__).resolve().parent
UP_SIGN, AZ, EL = 1, 0.7, 0.38                              # antenna up, legs down; 3/4 view from slightly above
d = np.load(REF / 'model.npz')
v = d['mesh_vertices']; c = v.mean(0)
_, _, vt = np.linalg.svd(v - c, full_matrices=False)
z = vt[2] * UP_SIGN; x = vt[0] - (vt[0] @ z) * z; x /= np.linalg.norm(x)
R = np.stack([x, np.cross(z, x), z])                          # rows: Blender x, y, z in object coordinates
v = (v - c) @ R.T
trimesh.Trimesh(v, d['mesh_faces'], vertex_colors=np.c_[d['mesh_colors'], np.full(len(v), 255)].astype(np.uint8),
                process=False).export(OUT / 'astra_mesh.ply')
ext = np.linalg.norm(v, axis=1).max()
cam = ext * 2.7 * np.array([np.cos(EL) * np.cos(AZ), np.cos(EL) * np.sin(AZ), np.sin(EL)])
json.dump(dict(cam=cam.tolist(), target=[0, 0, 0], fov_tan=0.5 / 1.6, R=R.tolist(), centre=c.tolist()), open(OUT / 'mesh_view.json', 'w'))
print(len(v), 'vertices', ext)

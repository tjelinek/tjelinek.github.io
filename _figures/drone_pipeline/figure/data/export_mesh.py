"""The Astra mesh of the mrs2025 reference model (vertices, faces and Astra's own vertex colours stored in model.npz)
as figure/data/astra_mesh.ply, turned into Blender's frame (object +y up in the splat views -> Blender +z), plus the camera of the first
splat view (export_art.py look(0.6, 0.35)) in the same frame, for render_mesh.py."""
import json
from pathlib import Path
import numpy as np, trimesh
REF = Path('/home/tom/Projects/DroneTracking/downloads/laptop_cpu/results/rendercmp_astra_refine_sam3_headinggt/reference/mrs2025')
OUT = Path(__file__).resolve().parent
d = np.load(REF / 'model.npz')
M = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)      # object (x, y, z) -> Blender (x, -z, y)
v = d['mesh_vertices'] @ M.T
trimesh.Trimesh(v, d['mesh_faces'], vertex_colors=np.c_[d['mesh_colors'], np.full(len(v), 255)].astype(np.uint8),
                process=False).export(OUT / 'astra_mesh.ply')
pts = d['points']
ctr = pts.mean(0); ext = np.linalg.norm(pts - ctr, axis=1).max()
az, el = 0.6, 0.35
dvec = np.array([np.cos(el) * np.sin(az), -np.sin(el), np.cos(el) * np.cos(az)])
cam = ctr - dvec * ext * 3.6
json.dump(dict(cam=(M @ cam).tolist(), target=(M @ ctr).tolist(), fov_tan=0.5 / 1.6), open(OUT / 'mesh_view.json', 'w'))
print(len(v), 'vertices', ext)

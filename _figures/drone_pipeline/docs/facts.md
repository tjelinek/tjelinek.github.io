# Facts

Every on-screen string and its source. P = pipeline.json (figure/_versions/0), W = drone-tracking page text,
A = figure/art/art.json + figure/data/export_art.py (stage images of one frame), D = dump run stats
(rendercmp_cpu_e2e_laptop config on the first 240 frames of camp_fall_20, frame 180).

| String | Source |
|---|---|
| "OFFLINE, ONCE PER AIRFRAME" | P group label (set in capitals) |
| "ONLINE, EVERY FRAME" | P group label (set in capitals) |
| "Reference flights" | P node |
| "non-val flights, same airframe, GT poses" | P node lines |
| "Reference views" | P node |
| "~200 crops, 2.5° cells" | P node lines; W 2.1 |
| "Astra mesh" | P node |
| "coloured mesh" | P node lines; W 2.1 |
| "Splat model" | P node |
| "~5.5k splats, colours fitted to the views" | P node lines; W 2.1 "about 5.5k"; A model points 5536 |
| "Frame (input)" | P node "Frame"; it is the pipeline input |
| "observing drone's camera, no box given" | P node lines |
| "Look-at crop" | P node |
| "placed by the last pose, 128 px" | P node lines |
| "U-Net mask" | P node "U-Net masks" |
| "98k parameters, distilled from SAM 3.1" | P node lines; W 2.3 |
| "Render-and-compare" | P node |
| "silhouette LM from the last pose" | P node lines |
| "the last pose; search", "if IoU < 0.5, every 30th" | P node lines |
| "6-DoF pose" | P node |
| "rotation and translation in the camera" | W 1 "rotation and translation in the observing drone's camera" |
| "YOLOv5-6D + PnP" | P node |
| "box + rotation seed,", "while IoU < 0.5 and before", "each search" | P node lines |
| "3D model" | P edge label |
| "mask" | P edge label |
| "box at start and if IoU < 0.5" | P edge label |
| "search seed" | P edge label |
| "render" / "mask" legend in render-and-compare tile | A render_contour, mask_contour |
| frame 180 of camp_fall_20, rotation error 2.0° | D tracking_frame_stats.csv row 180 (rot_err_abs 2.04) |
| crop footprint quad | A frame.footprint (look-at view border mapped into the frame) |
| pose axes | A crop.axes (object origin and 0.25 m axes at the tracked pose) |
| YOLO keypoints | A crop.yolo (centre + 8 box corners of this frame's YOLOv5-6D detection, mapped into the view) |

Reference views shown (ref0-4) are colour crops of the reference set (mrs2025 airframe, non-validation flights).
The splat renders (model0-2) are the splat model from three viewpoints; model0 uses the Astra mesh render's level view direction (rotor plane horizontal). camp_fall_20 is a validation flight: its
frame appears only in the online lane.

## Revision 2 (user: "reference flights: use real images, astra mesh - use rendered mesh")

| Item | Source |
|---|---|
| Reference-flight frames | export_flights.py: camp_fall_13 frame 3302, camp_fall_18 frame 607, camp_fall_23 frame 16; all in `REFERENCE_SEQUENCES['mrs2025']` (data_providers/tilt_dataset.py), none a validation flight; white box = the labelled 2D box of that frame |
| Astra mesh render | `mesh_vertices`, `mesh_faces`, `mesh_colors` of the mrs2025 reference `model.npz` (Astra's own vertex colours; reconstruct_astra keeps them for display), rendered in Blender (render3d.py) in the canonical level pose: rotor plane (least-variance principal plane) horizontal, antenna up and landing legs down (checked on the render), 3/4 view 22° from above |
| "coloured mesh" | P node lines (now the sub-label under the render) |

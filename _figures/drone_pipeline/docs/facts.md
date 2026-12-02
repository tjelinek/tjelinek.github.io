# Facts (source: materials/page_text.md "page", materials/README.md "README", materials/art.json "art")

## Process record (order, direction, source)
| # | Fact | Source |
|---|---|---|
| 1 | Model is built from the non-validation flights of the same airframe | page 2.1 |
| 2 | About 200 reference crops with ground-truth poses are selected, spread over viewing directions | page 2.1 |
| 3 | A coloured mesh is built from these views; by the AI coding agent GPT-6 Astra driving Blender | page 2.1, README (mesh.png) |
| 4 | Mesh is converted into about 5.5k isotropic Gaussian splats (art: 5536 points), refitted against SAM 3.1 masks | page 2.1, art model.points |
| 5 | Online, per frame: look-at crop, 128 x 128 px on the CPU, centred by projecting the model at the previous tracked pose; no 2D box needed while tracking | page 2.2 |
| 6 | A 98k-parameter U-Net (distilled from SAM 3.1) segments the crop every frame | page 2.3 |
| 7 | Render-and-compare: the pose is refined by Levenberg-Marquardt steps so the model's rendered silhouette matches the mask | page 2.4 |
| 8 | Output: pose T_t = (R_t, t_t), object to camera, of the tracked drone in the observing drone's camera | page 1 |
| 9 | YOLOv5-6D predicts the 2D projections of the eight corners and the centre of a 3D box; PnP gives a rotation | page 2.5 |
| 10 | YOLOv5-6D runs at startup (first frame), every 30 frames, and whenever the IoU of the rendered model outline and the mask is below 0.5 | README, page 2.5 |
| 11 | Its 2D box (around its keypoints) aims the crop only at startup and below IoU 0.5 | README |
| 12 | Its rotation is refined beside the tracked pose and the better fit is kept | README (page 2.5: on periodic frames it replaces the tracked pose only if its loss is lower by a margin) |
| 13 | First frame: detector box aims the crop, U-Net segments, detector rotation placed where the model covers the mask is refined | README |
| 14 | Runs on a CPU (laptop and onboard computer), no GPU, no ground-truth 2D box | page abstract, 3 |
| 15 | frame.jpg is validation flight camp_fall_20 frame 180; crop, mask outline, render, axes, keypoints are of that frame | README |
| 16 | flight0-2 are three earlier non-validation flights with labelled ground-truth boxes; ref0-4 are five of the about 200 crops | README |

Unknown / kept vague: which image the detector reads (drawn as an arrow from the camera frame; its keypoints are shown on the crop because art.json gives them in crop pixels); the exact frame indices of the periodic runs (the schedule strip is schematic); the starting offset of the refinement (the dashed outline in the render-and-compare tile is illustrative, displaced by hand from the real aligned outline).

## On-figure strings (each quoted; source row in brackets)
- "Offline model building" [1] - "Past flights" [1, 16] - "pose known" [2] - "About 200 crops" [2] - "of the tracked drone" [2]
- "GPT Astra mesh" [3] - "built by an AI coding agent" [3] - "Gaussian splat model" [4] - "about 5,500 soft blobs" [4, art model.points = 5536]
- "Online tracking, every frame, CPU" [5, 14] - "YOLOv5-6D detector" [9] - "finds the corners of a 3D box" [9]
- "runs on" - "first frame" - "every 30 frames" - "IoU < 0.5" [10] - "IoU = overlap of model outline and mask" [10]
- "box aims the crop" - "first frame, IoU < 0.5" [11] - "pose is refined too," - "better fit is kept" [12]
- "Camera frame" - "on the observing drone" - "tracked drone" [15] - "camera" [8]
- "1 Crop" - "128 × 128 px" [5] - "2 Mask" - "by a small U-Net" [6]
- "3 Render and compare" - "model moved until its" - "outline fits the mask" [7] - "mask" - "model" - "start" (illustrative)
- "6-DoF pose" - "rotation R," - "translation t" - "R" - "t" [8] - "pose aims the next crop" [5]

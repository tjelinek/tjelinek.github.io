# Reader test (own cold read of figure/out/fig2-thumb.png and fig2.png, review=own)

## What the figure claims, read cold
- Thumbnail (360 px): two bands. Top: photos turn into crops, a mesh and three orange-framed model views. Bottom: a camera photo, then four square tiles (blue, green, orange, orange) joined by arrows, an orange arrow returning underneath, a purple box feeding two of the tiles from above, an orange arrow dropping from the model into the third tile.
- Full size: a drone model is built offline from about 200 crops of past flights, through a mesh made by an AI agent, into a Gaussian splat model of about 5,500 blobs. Online, every frame on a CPU: crop of the camera frame (128 px), mask by a small U-Net, render and compare (model moved until its outline fits the mask), result is a 6-DoF pose (R, t from the camera to the tracked drone), and this pose aims the next crop. A YOLOv5-6D detector finds the corners of a 3D box; it runs on the first frame, every 30 frames and when IoU < 0.5 (overlap of model outline and mask); its box aims the crop on the first frame and at low IoU, and its pose is refined too, the better fit kept.
- Nothing reads as measured results; no numbers about accuracy.

## Score against the brief's key ideas
| Key idea | Reading |
|---|---|
| 1 pose every frame on a CPU, no given box | conveyed (title of b, loop, R and t sketch); "no box given" is carried by the loop arrow and the caption title |
| 2 offline model: crops, GPT-6 Astra mesh, splat model | conveyed |
| 3 crop aimed by previous pose, U-Net mask, render and compare | conveyed |
| 4 detector role: first frame pose and crop, IoU < 0.5, every 30 frames | conveyed |
| 5 every term defined or standard | conveyed: IoU, render and compare, splat model, 6-DoF pose are defined on the figure; U-Net, YOLOv5-6D are standard names |

## False or must-not claims implied
- Detector every frame: no (schedule strip). CAD model: no. Rotation grid: no. Accuracy: none.
- Possible misreading: the detector thumbnail shows the box on the crop, so a reader may think the detector reads the crop; the purple arrow comes from the camera frame. Source does not say which; reported to the requester.

## Fixes after the read
None needed beyond those in docs/self-critique.md.

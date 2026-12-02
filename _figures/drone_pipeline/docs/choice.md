# Draft choice (both drafts rendered with --quick: figure/out/fig2_a.png, fig2_b.png)

## Draft A (bands: offline on top, detector lane, per-frame row, loop underneath)
What an art editor would flag:
- The "IoU = overlap" definition floats in an empty area at the top right of panel b.
- That top-right area (about 47 x 25 mm) is empty.
- In the render-and-compare tile the mask is mostly hidden by the rendered model.
- The loop label sits close to the bottom edge.
No line crosses another; every side input drops vertically into the stage it feeds; tiles are 27 mm.

## Draft B (offline column on the left, large camera frame, detector to its right, loop row below)
What an art editor would flag:
- The model arrow crosses the loop arrow, and both are orange.
- The detector's arrow to the crop crosses both zoom lines; its label collides with them.
- Two labels overlap ("pose is refined too" and the IoU definition).
- The zoom lines run across the camera photo.
- The offline column is read downwards while the online part is read left to right: two reading directions.
- "rotation and translation" touches the loop arrow.
The larger camera frame is its one advantage.

## Choice
**A.** Its problems are small and local (one floating label, one empty area); B's are structural (crossings forced by where the model and the detector sit). Finish A: move the IoU definition to where IoU is used (the detector's schedule), use the empty area for a small sketch that defines the pose (camera, translation t, rotation R), thin the render so the mask shows.

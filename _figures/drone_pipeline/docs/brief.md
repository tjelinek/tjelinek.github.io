# Brief

- **Mode:** revise. Source: the pipeline figure on https://tjelinek.github.io/drone-tracking/ (Figure 2), drawn by
  DroneTracking `scripts/pipeline_figure.py` from `docs/dronetracking/pipeline.json` (copy in `figure/_versions/0/`).
- **Request (verbatim):** "adapt the figure of the pipeline more pleasant to look at. It should include visual
  illustration of the input and output."
- **Format:** web page figure, drawn at 183 mm (journal sizes), shown about 1000 px wide.
- **Reader:** a visitor of the project page who has read the abstract, a computer-vision researcher or a robotics engineer.
- **Takeaway:** each frame, a crop placed by the last pose is segmented and a splat model built offline from earlier
  flights is aligned to the mask, giving the tracked drone's 6-DoF pose; YOLOv5-6D only re-seeds it.
- **Key ideas:**
  1. "visual illustration of the input and output" (user): the input is a wide camera frame where the drone is small;
     the output is the 6-DoF pose of the drone.
  2. Two phases: offline once per airframe (model from earlier flights) and online every frame.
  3. The online chain: frame, look-at crop, U-Net mask, render-and-compare, pose.
  4. YOLOv5-6D is a side branch: box at start and if IoU < 0.5, rotation refined beside the tracked pose, better fit kept.
  5. "more pleasant to look at" (user).
- **Must not imply:** that YOLO runs on every frame; that the model is a CAD model; that ground truth is used online;
  that the reference flights include the validation flight shown.
- **Scope:** the method's data flow. Numbers (timings, errors) stay in the page text and the caption.
- **Style:** own choice: clean flat diagram with real image thumbnails from one tracked frame, rounded image tiles,
  grey lanes, category colours kept as accents, Arial.

## Revision 2026-12-02 (user)
"make it more clean; the YOLOv5-6D serves also for the initial pose. Rename it to yolo6d or what is the
correct name." Region: the online lane below the sub-labels (detector branch), x 0-1, y 0.72-1.
Plan: title "YOLOv5-6D" (the model's name; YOLOv5s-6D weights from YOLOv5-6D-Pose); note = what it is and when it
runs; dashed arrow to Crop = "box", dashed arrow to Render-and-compare = "rotation", which is the first frame's
pose and later a second start refined beside the tracked pose (better fit kept). The separate "First frame"
paragraph is removed: its content moves onto the two arrows.

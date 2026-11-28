# Reader test (own cold read of the thumbnail)

Read before re-reading the brief: "Offline, past flights give crops of the drone, a coloured mesh and a splat model.
Online, a camera frame where the drone is small is cropped around the drone, segmented, and the model's silhouette is
compared with the mask; the result is the drone's 3D pose (axes on the drone). A YOLO 6D detector with a 3D box
gives a box when the tracker is lost and a seed for a search."

| Key idea | Result |
|---|---|
| input and output shown as images | conveyed (wide frame with the drone small; drone with pose axes) |
| offline vs online | conveyed (two labelled lanes) |
| online chain | conveyed |
| YOLO as side branch | conveyed (dashed, "when lost", "seed") |
| pleasant | judged yes: photo tiles, consistent radii and colours, one row per lane |

False or must-not claims: none found. YOLO does not read as per-frame (dashed arrows, "while lost"); no GT on the
online lane; the model is a splat model from flights, not CAD.

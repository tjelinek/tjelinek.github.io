# Brief: Figure 2, method pipeline

- **Mode:** design. **Format:** web project page, light background, full column width; drawn at 183 mm (journal double column). **Depth:** full. **Review:** own. **Web:** off.
- **Reader:** a computer-vision or robotics researcher who has read the abstract and not yet Section 2.
- **Takeaway (one sentence):** The tracked drone's 6-DoF pose is computed every frame on a CPU by a loop (crop aimed by the previous pose, U-Net mask, render-and-compare against a splat model built offline from past flights), and a keypoint detector only starts and re-initialises that loop.

## Key ideas (the requester's criteria first, verbatim)
1. "how the tracked drone's 6-DoF pose (rotation and translation in the observing drone's camera) is computed every frame on a CPU without a given detection box"
2. "model built offline from past flights (crops, GPT-6 Astra mesh, Gaussian splat model)"
3. "then online per frame: crop aimed by the previous pose, U-Net mask, render-and-compare refinement"
4. "the YOLOv5-6D detector's role (first-frame pose and crop, re-initialisation when IoU < 0.5 and every 30 frames)"
5. "Every term on the figure must be defined on the figure or be standard; avoid jargon like 'lost' or 'search'."

## Must not imply
- That the detector runs on every frame, or that a 2D box is given to the tracker from outside.
- That a CAD model exists (the mesh is rebuilt from flight crops).
- That the tracker searches a grid of rotations (it does not).
- Any accuracy or per-clip statistic (none on the figure).
- That the validation flight was used to build the model (the model comes from other, earlier flights).

## Scope
Method of Section 2 only. Left to the text and caption: the seed veto and motion filter of the live tracker (Sections 2.5, 2.6), the GPU variant with colour loss, the validity mask of truncated crops, all results.

## House rules
No em dash anywhere. "observing drone" (has the camera) and "tracked drone"; never leader or follower. Caption at most 120 words.

## Style (own choice)
Real images carry every state (P1, P5, P6: one validation frame runs through the pipeline); flat vector arrows and labels in a four-hue key over them: blue = crop, green = mask, orange = model and tracked pose (the page's Figures 1 and 3 already use blue for the crop footprint and orange for the tracked pose), purple = detector. Neutral grey for the offline flow. Chosen because the supplied imagery is real evidence and the readers trust pictures of the actual intermediate results more than icons.

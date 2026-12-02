# Spec: Figure 2

## Structure
Skeleton: a **pipeline with one feedback loop**, fed by two side inputs. The per-frame loop (crop, mask, render and compare, pose, back to the crop) is the principle; the offline model and the detector are inputs that enter it at named stages. One real validation frame is run through every stage (P6), so each tile is the actual state of the signal (P1).

## Concepts considered
| | Concept | Sketch | 5 s takeaway | True to note | Draws state (P1) | Mapping/comparison | Explains | Total /25 |
|---|---|---|---|---|---|---|---|---|
| A | **Everything flows down into the loop.** Offline band on top, slim detector lane under it, the per-frame row at the bottom as hero, loop arrow beneath | three bands; the model and the detector outputs drop as vertical arrows into the stages they feed; no line crosses another | 5 | 5 | 5 | 4 | 5 | 24 |
| B | **Offline column, online rows.** Offline as a narrow left column read top to bottom; right: per-frame row with the loop above it, detector lane beneath, model arriving along the bottom | L-shaped flow, compact height, smaller tiles | 4 | 5 | 5 | 4 | 4 | 22 |
| C | **Two matched rows** (first frame vs every later frame) on one template, detector as the difference (P3) | needs the same real frame twice; reads as copy-paste, and the every-30-frames case does not fit a two-row template | 3 | 3 | 4 | 5 | 3 | 18 |

Kept for drafts: A and B (C dropped). Choice after drafts: see docs/choice.md.

# Spec card

**Takeaway (one sentence):** The tracked drone's 6-DoF pose comes every frame from a CPU loop (crop aimed by the previous pose, U-Net mask, render and compare with a splat model built offline from past flights); a keypoint detector only starts and re-initialises the loop.
**Size:** 183 mm x about 108 mm
**Hero:** none, the hero imagery is the supplied real images of one validation frame (photos and renders placed with L.image); route = flat vector labels and arrows over real rasters, no Blender and no drawn 3D.

## Panels
| Panel | Job (one line) | Position / share |
|---|---|---|
| a | Offline: how the drone model is built from past flights | top band, about 30 % |
| b | Online: the per-frame loop on the CPU, and where the detector enters it | lower 70 %; detector lane on top, hero row below |

## Components
| Panel | Component | Label (exact text) | Look | Source |
|---|---|---|---|---|
| a | three past-flight frames with ground-truth box | "Past flights" / "pose known" | fanned photos, thin white box | fetch (flight0-2.jpg, art flights[k].box) |
| a | five reference crops + ellipsis | "About 200 crops" / "of the tracked drone" | row of photos, "..." | fetch (ref0-4) |
| a | mesh | "GPT Astra mesh" / "built by an AI agent" / "(GPT-6 Astra)" | render on light tile | fetch (mesh.png) |
| a | splat model, three views | "Gaussian splat model" / "about 5,500 soft blobs" | renders on light tiles, orange frame (model colour) | fetch (model0-2.png) |
| b | camera frame with crop footprint | "Camera frame" / "on the observing drone"; callout "tracked drone" | photo, blue footprint polygon | fetch (frame.jpg, art frame.footprint) |
| b | crop | "1 Crop" / "128 × 128 px" | photo, blue frame | fetch (crop.png) |
| b | mask | "2 Mask" / "by a small U-Net" | green polygon on dark tile | compute from art crop.mask_contour |
| b | render and compare | "3 Render and compare" / "model moved until its" / "outline fits the mask"; in-tile "mask", "model", "start" | mask (green) + rendered model + orange outline; dashed displaced outline = start | fetch render.png + art contours; dashed start is illustrative |
| b | pose | "6-DoF pose" / "rotation and" / "translation" | crop + orange outline + axes | fetch + art crop.axes |
| b | detector lane | "YOLOv5-6D detector" / "finds the corners of a 3D box"; schedule strip "runs on", "first frame", "every 30 frames", "IoU < 0.5"; "IoU = overlap of" / "model outline and mask" | purple tint region, crop with purple 3D-box wireframe, tick strip | fetch crop.png + art crop.yolo; strip is schematic |

## Relations
| From | To | Kind | Drawn as |
|---|---|---|---|
| flights | refs | flow | grey arrow |
| refs | mesh | flow | grey arrow |
| mesh | splat | flow | grey arrow |
| splat | compare | flow (model used online) | orange arrow down |
| frame | crop | zoom | blue footprint + zoom lines |
| crop | mask | flow | ink arrow |
| mask | compare | flow | ink arrow |
| compare | pose | flow | ink arrow |
| pose | crop | feedback | orange loop arrow, "pose aims the next crop" |
| frame | detector | flow | purple arrow |
| detector | crop | flow (box aims crop: first frame, IoU < 0.5) | purple arrow |
| detector | compare | flow (pose refined too, better fit kept) | purple arrow |

## Conventions
- Blue = crop, green = mask, orange = model and tracked pose, purple = detector; grey = offline flow.
- Time and causality run left to right; side inputs enter from above; the loop returns underneath.
- Numbers 1-3 mark the per-frame sequence only.

## Negative constraints
- No em dash. No "leader", "follower", "lost", "search", "seed". No accuracy numbers, no timings.
- No arrow from the detector that suggests it runs every frame (the schedule strip shows when).
- Nothing drawn for the seed veto, the motion filter or the GPU variant.

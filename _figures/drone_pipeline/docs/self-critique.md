# Self-critique (own review)

## Faithfulness (P28): every count, order, direction and connection against docs/facts.md
| Drawn | Source | OK |
|---|---|---|
| Offline order: flights, crops, mesh, splat model | page 2.1 | yes |
| "About 200 crops", five shown plus ellipsis | page 2.1 | yes |
| Mesh by GPT-6 Astra, an AI agent | README | yes |
| "about 5,500" blobs | art model.points = 5536, page "about 5.5k" | yes |
| Online order: crop, mask, render and compare, pose | page 2.2 to 2.4 | yes |
| Loop: pose aims the next crop | page 2.2 | yes |
| Crop 128 x 128 px, CPU | page 2.2 | yes |
| Splat model enters render and compare only | page 2.4 (the crop centring also projects the model, carried by the pose arrow) | yes, simplification noted |
| Detector: 8 corners + centre of a 3D box | page 2.5, art crop.yolo (9 points drawn) | yes |
| Detector runs on first frame, every 30 frames, IoU < 0.5 | README | yes |
| Detector box aims the crop only on first frame and IoU < 0.5 | README | yes |
| Detector pose refined beside the tracked pose, better fit kept | README | yes |
| Detector input arrow from the camera frame | not stated | kept as a plain arrow; reported as unsure |
| Keypoints shown on the crop | art gives them in crop pixels | display choice, reported |
| Dashed "start" outline | none | illustrative, said in caption |
| Schedule strip spacing | none | illustrative, said in caption |
| R, t sketch: camera to drone | page 1 (object to camera) | yes |

## Problems found and what was done
1. "t" sat on the dashed view line of the pose sketch: moved under the arrow.
2. "start" was far from the dashed outline it names: moved beside it.
3. IoU definition floated in white space (draft): moved under the "IoU < 0.5" trigger in the detector lane.
4. Empty top-right area of panel b (draft): now holds the R, t sketch, which defines the output.
5. Gate WARN, text small relative to width: labels are 7 and 8 pt, the journal ceiling is 8 pt and the brief fixes 183 mm; the two rules cannot both be met. Left as is.
6. Gate WARN, 0.58 words per cm2 and one caption-like label (the IoU definition): the brief requires every term to be defined on the figure, so the definitions stay; no number or result is on the figure.

## Rubric (1 to 5)
| Reads at size | Takeaway | Faithful | Correct | Links | Economy | Craft |
|---|---|---|---|---|---|---|
| 4 (7 pt secondary labels) | 5 | 5 | 5 | 5 (colour key, zoom lines, loop) | 4 (dense, by brief) | 4 |

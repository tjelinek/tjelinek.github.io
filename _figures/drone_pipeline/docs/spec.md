# Spec card

**Structure:** pipeline, two lanes (offline over online) as in the original, with a side branch (YOLOv5-6D) under the
online chain. Kept from the original: nodes, edges, edge labels, lanes, category colours.
**Takeaway:** see brief.
**Size:** 183 mm × about 100 mm.
**Hero:** the online chain's image tiles; the Astra mesh is a Blender render (3d=render: it sits beside photos and splat renders, so a photographic look matches) (real images of one tracked frame); route flat (images placed with L.image,
vector overlays from art.json). No Blender: the objects are camera images, not a device.

## Panels
One panel, no letters (a web figure with one diagram).

## Components
| Lane | Component | Label | Look | Source |
|---|---|---|---|---|
| offline | Reference flights | Reference flights | film strip holding three real frames of reference flights, labelled box in white | fetch: flight0-2.jpg (export_flights.py, reference flights only) |
| offline | Reference views | Reference views | five rounded photo tiles in a row | fetch: figure/art/ref0-4.jpg |
| offline | Astra mesh | Astra mesh | Blender render of the Astra mesh, transparent background, sub-label "coloured mesh" | render: figure/render3d.py (Cycles, vertex colours, three area lights) |
| offline | Splat model | Splat model | three splat renders, transparent background, overlapping | fetch: model0-2.png |
| online | Frame (input) | Frame | wide photo tile, blue crop footprint quad | fetch: frame.jpg + A.frame.footprint |
| online | Look-at crop | Look-at crop | square photo tile, blue frame; zoom lines from the footprint | fetch: crop.png |
| online | U-Net mask | U-Net mask | square tile, green filled mask polygon on light grey | compute: A.crop.mask_contour |
| online | Render-and-compare | Render-and-compare | square tile: crop greyed, green mask fill, vermillion render outline | crop.png + A contours |
| online | 6-DoF pose (output) | 6-DoF pose | square tile: crop with splat render overlaid, RGB pose axes; bold border | crop.png + render.png + A.crop.axes |
| side | YOLOv5-6D + PnP | YOLOv5-6D + PnP | small square tile: crop with 9 keypoints and box wireframe, warm accent | crop.png + A.crop.yolo |

## Relations
| From | To | Kind | Drawn as |
|---|---|---|---|
| ref flights | ref views | flow | grey arrow |
| ref views | Astra mesh | flow | grey arrow |
| Astra mesh | splat model | flow | grey arrow |
| splat model | render-and-compare | flow, "3D model" | purple arrow down across lanes |
| frame | crop | flow / zoom | grey arrow + blue zoom wedge from footprint |
| crop | mask | flow | grey arrow |
| mask | render-and-compare | flow, "mask" | green arrow |
| render-and-compare | output | flow | vermillion arrow |
| frame | YOLO | side flow | grey elbow |
| YOLO | crop | "box at start and if IoU < 0.5" | warm dashed elbow |
| YOLO | render-and-compare | "search seed" | warm dashed elbow |

## Conventions
- Time and data flow left to right; offline above online.
- Colour key (from the original categories): cropping blue #2F6DB5, segmentation green #2E8B66, model purple #7B4FA6,
  pose vermillion #C4622D (the protagonist; output border too), YOLO warm #A9820F, data grey.
- Pose axes x red, y green, z blue (common convention).
- Every image tile has the same corner radius and a hairline border.

## Negative constraints
- No GT on the figure; no numbers beyond the frame note; no legend box (category names are the node titles).
- No val-flight imagery in the offline lane.

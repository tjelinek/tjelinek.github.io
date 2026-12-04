---
title: "Drone-to-Drone Tracking"
subtitle: "Real-time 6-DoF pose of a quadrotor from another drone's camera, without a CAD model"
permalink: /drone-tracking/
layout: paper
mathjax: true
venue: "Ongoing research, 2026"
byline:
  - name: "Tomáš Jelínek"
    url: "https://tjelinek.github.io/"
affiliation: "Czech Technical University in Prague"
note: "Flights and the YOLOv5-6D weights come from the Multi-Robot Systems group, CTU in Prague."
teaser: "/assets/videos/drone_teaser.jpg"
teaser_video: "https://huggingface.co/datasets/tjelinek/project-pages/resolve/main/drone-tracking/teaser.mp4"
teaser_caption: "<b>Figure 1.</b> The tracker running live on the observing drone's onboard computer, an
  ASUS NUC14RVK with an Intel Core Ultra 7 155H processor and 16 GB of DDR5 RAM, using only the CPU.
  Left: the tracker's crop with the drone model drawn at the tracked pose (outline) and its axes.
  Right: the observing drone's camera frame with the crop footprint (blue), and the rotation error against
  the ground truth (results over all validation flights are in Section 3)."
excerpt: "Tracking the full 6-DoF pose of one quadrotor from a camera on another, in the wild, with
  a drone model rebuilt from past flights and a render-and-compare tracker that runs in real time on
  a laptop CPU."
---
## Abstract

In a drone swarm, each drone must know where the other drones are *and how they are oriented*: a
drone's attitude reveals its thrust direction, hence its acceleration, long before its
position changes. We estimate the full pose of the tracked drone (rotation and translation in the
observing drone's camera) from monocular video recorded outdoors, with no CAD model of the drone, no
ground-truth 2D box and no GPU. A splat model of the
airframe is rebuilt from a few hundred views of earlier flights; at run time a look-at crop placed
by the previous pose is segmented by a 98k-parameter U-Net distilled from SAM 3.1, and a silhouette
Levenberg-Marquardt refinement with an analytic Jacobian aligns the model to the mask. A keypoint
detector, YOLOv5-6D, re-seeds the tracker when the model's outline and the mask stop overlapping (IoU below 0.5). On five validation flights the tracker
reaches **4.1° median rotation error, 84% of frames within 15°, at 20 fps on a laptop CPU**, against 8.4°
for the detector alone, and keeps up in real time on the observing drone's onboard computer with 18 ms median latency.


## 1. Problem

Let $$I_t$$ be the image of the observing drone's camera at time $$t$$, with intrinsics $$K$$. The
unknown is the tracked drone's pose $$T_t = (R_t, \mathbf{t}_t) \in SE(3)$$, object to camera. The tracker is
causal: $$T_t$$ may depend only on $$I_1, \dots, I_t$$.

Three properties make this harder than tabletop object tracking. **No model:** no CAD model of
either airframe exists, and the airframes are hand built and change between seasons. **No texture to
speak of:** a quadrotor is a thin, dark, near-symmetric frame of arms, legs and propeller discs; at
a 90° or 180° yaw error its silhouette is almost the same. **In the wild:** both drones move, the
tracked drone spans 3 to over 10 m, it is regularly truncated by the image border, and frames are dropped
(one validation flight has a 14 s hole).

**Data.** The MRS tilt recordings: outdoor flights of two drones, one observing the other, over two
seasons and two airframes (2024, RTK positioning; 2025, standard GNSS). Ground truth combines the
tracked drone's GNSS/RTK position and IMU attitude with the observing drone's own state, projected
into the observing drone's camera with a heading-only camera correction fitted per flight to the
tracked drone's image position (a full 3-DoF
correction tilted the ground-truth attitude by 6 to 12° on the close 2025 flights, so it was
dropped). Validation: five flights (camp_fall_1, 12, 16, 20, 24); the remaining flights are used
only to build the drone models and to set constants.

**Metric.** Absolute rotation error with no alignment,

$$
e_t = \arccos\!\left(\frac{\operatorname{tr}(\hat R_t^\top R_t^{\mathrm{gt}}) - 1}{2}\right),
$$

summarised per flight by its median, its mean and the share of frames with $$e_t \le 15^\circ$$,
then averaged over the five flights. Translation is reported but not optimised for: the 2025
ground-truth position is off by 0.2 to 0.7 m.

## 2. Method

<figure>
  {% include figures/drone_pipeline.svg %}
  <figcaption><b>Figure 2.</b> The tracked drone's pose is computed every frame on a CPU, with no
    detection box given, illustrated on frame 180 of validation flight camp_fall_20. <b>a</b>, Offline, once
    per drone: past, non-validation flights with known poses give about 200 crops of the tracked drone; an AI
    coding agent (GPT-6 Astra, driving Blender) builds a coloured mesh from them, which is converted into a
    Gaussian splat model (about 5,500 round, semi-transparent blobs). <b>b</b>, Online: (1) a 128 × 128 px
    crop of the camera frame is aimed by the previous frame's pose (blue footprint); (2) a small U-Net,
    trained to reproduce the masks of the large segmentation model SAM 3.1, segments the drone; (3) render
    and compare moves the model until its rendered outline fits the mask, giving the rotation R and
    translation t of the tracked drone in the observing drone's camera. The YOLOv5-6D detector predicts the
    corners of a 3D box around the drone, from which PnP (Perspective-n-Point) computes a rotation. It runs
    on the first frame and then every 30 frames. Independently, the IoU (intersection over union) of the
    model outline and the mask is checked on every frame, and the detector also runs on any frame that
    follows one with an IoU below 0.5. Its box aims the crop on the first frame and below 0.5. Its rotation,
    moved to the depth and image position where the model covers the mask, starts the first frame; later it
    is refined alongside the tracked pose and the better fit is kept. The dashed start outline and the
    spacing of the timeline are illustrative.</figcaption>
</figure>

### 2.1 A drone model from past flights

From the non-validation flights of the same airframe we select about 200 reference crops with
ground-truth poses, gated on box quality, sharpness and agreement with the ground truth, and spread
over viewing directions by farthest-point sampling on 2.5° cells. (The observing drone sees the
tracked drone from a narrow cone: 719 good frames of two flights fall into only 28 cells of 5°.) A coloured mesh is
built from these views and converted into about 5.5k isotropic Gaussian splats $$\{\mathbf{x}_j, r_j, o_j, \mathbf{c}_j\}$$
(position, radius, opacity, colour). Positions, radii, opacities and colours are then refitted
jointly with a small per-view pose correction, against SAM 3.1 masks of the reference views.
Splatting gives a differentiable silhouette $$A(R, \mathbf{t})$$ and colour image $$C(R, \mathbf{t})$$:

$$
A_p = 1 - \prod_j \bigl(1 - a_j(p)\bigr), \qquad a_j(p) = o_j \exp\!\left(-\frac{\lVert p - \mathbf{u}_j \rVert^2}{2\sigma_j^2}\right), \qquad \sigma_j = \frac{f\, r_j}{z_j},
$$

with $$\mathbf{u}_j$$ and $$z_j$$ the projection and depth of splat $$j$$.

### 2.2 Look-at view

A virtual camera $$(K_v, R_v)$$ rotates the optical axis onto the ray through the expected drone
centre and zooms so the drone fills an $$S \times S$$ view, $$S = 128$$ px on the CPU. The view is
the homography $$H = K_v R_v K^{-1}$$ of $$I_t$$, the pose in it is $$(R_v R, R_v \mathbf{t})$$, and
a validity mask $$V$$ marks pixels that see the real image; every loss is restricted to $$V$$, so a
drone cut by the border is compared only where it is visible. Restricting losses to $$V$$ alone
lowered the mean error from 31.1 to 25.9° in an early version: 38 to 40% of the frames of two
flights are truncated and carried 70% of their error. The crop is centred by projecting the model at
the previous tracked pose, so no 2D box is needed while tracking.

### 2.3 Segmentation

SAM 3.1 prompted with a box gives good masks but costs 28 ms per frame on an A100 even at 672 px as
one CUDA graph. We distil it into a 98k-parameter U-Net on the non-validation flights; at 128 px it
runs in 4 ms on a laptop CPU. Per-frame segmentation is not optional: using the model's own
silhouette as the mask on all but every 30th frame drifts from 4.8 to 12.6° median, and segmenting
only the first frame collapses to 47.9°.

### 2.4 Render-and-compare on the CPU

The pose is refined against the mask $$M$$ by a few Levenberg-Marquardt steps on the silhouette
residual

$$
r_p = V_p\,\bigl(A_p(R, \mathbf{t}) - M_p\bigr),
$$

parameterised by a rotation $$\boldsymbol\omega$$ about the model origin and a shift $$\boldsymbol\tau$$: $$X' = \exp([\boldsymbol\omega]_\times)(X - \mathbf{t}) + \mathbf{t} + \boldsymbol\tau$$.
The Jacobian is analytic, written in C, without autograd:

$$
\frac{\partial A_p}{\partial \theta} = (1 - A_p) \sum_j \frac{1}{1 - a_j(p)} \frac{\partial a_j(p)}{\partial \theta},
$$

where each splat contributes only inside its window. Before the steps the model is shifted onto the
mask centroid (without the shift the median rises from 4.5 to 6.5°). The quality score is $$1 - \mathrm{softIoU}(A, M \mid V)$$.

On a GPU the same tracker runs 30 Adam steps on a silhouette plus colour loss as one CUDA graph,

$$
L(R, \mathbf{t}) = 1 - \mathrm{softIoU}(A, M \mid V) + w \cdot \frac{1}{\lvert \Omega \rvert} \sum_{p \in \Omega} \bigl\lvert g \odot C_p - I_p \bigr\rvert_1, \qquad \Omega = (M \cup A) \cap V,
$$

with a per-frame colour gain $$g$$ for exposure. The colour term matters with a weak initialisation
(a silhouette-only tracker on a mesh scored 92°: the mask IoU at the true pose and at 90° and 180°
yaw errors is the same), but once YOLOv5-6D supplies the seed, the silhouette alone is enough.

### 2.5 Re-initialisation

When the hard IoU falls below 0.5, on the first frame, and every 30th frame, YOLOv5-6D predicts the
2D projections of the eight corners and the centre of a 3D box fitted to the airframe, PnP turns
them into a rotation seed, the translation is placed so the projected extent matches the mask's box,
and the refinement runs longer from there. On the periodic frames this re-seeded pose replaces the tracked
pose only if its loss is lower by a margin. Seeding from YOLOv5-6D instead of searching a gravity-aligned grid of
rotations lowered the mean of per-flight means from 25.7 to 9.6°, better on every flight.

The live tracker on the onboard computer also lets the detector overrule it (a seed veto): when two
detections in a row each put the drone more than 30° from the tracked rotation, the tracked pose is
dropped and the refined pose of the latest seed is taken. The veto is part of the default live tracker.

### 2.6 A motion filter for the tracked drone

A quadrotor's attitude is constrained by its motion: by differential flatness its thrust axis is the
direction of the specific force,

$$
\mathbf{z}_b = \frac{\mathbf{a} + g\,\mathbf{e}_3}{\lVert \mathbf{a} + g\,\mathbf{e}_3 \rVert}, \qquad R = R(\mathbf{z}_b, \psi),
$$

and yaw $$\psi$$ completes it. We filter the state $$(\mathbf{p}, \mathbf{v}, \mathbf{a}, \psi, \dot\psi)$$
with Singer manoeuvre models for acceleration and yaw rate, so a coasting prediction decays to level
flight. Each tracker pose is a measurement of bearing, tilt, yaw and range. Instead of thresholds, a
recursive Bayes posterior $$\pi$$ over three modes (visible, occluded, pose wrong) weighs every
update: mask coverage $$c$$ (mask area over the visible predicted silhouette's) separates occluded
from the rest through two Beta likelihoods, and the Mahalanobis distance of the pose residual
separates a right pose from a wrong one. The bearing, measured from the mask, is trusted with weight $$\pi_V + \pi_W$$,
the attitude only with $$\pi_V$$. Nothing is learned; on the onboard computer the filter costs about
1.5 ms a frame. Together with the seed veto (Section 2.5) it is part of the default live tracker.

Both were ablated live on the onboard computer (same metrics as in Section 3, two repeats, which agree
within 0.1° on the median; every arm processed all camera frames):

| Live on the onboard computer | Median° | Mean° | ≤15° | Latency, median / p95 |
|---|---|---|---|---|
| no veto, no filter | 10.2 | 12.4 | 76% | 16 / 35 ms |
| + seed veto | **4.6** | 9.1 | 84% | 16 / 35 ms |
| + motion filter | 5.2 | 8.0 | 86% | 18 / 36 ms |
| + both (default) | 4.9 | **7.9** | **87%** | 18 / 36 ms |

Without either, camp_fall_1 locks onto a wrong pose 44° off that fits the mask better than the true one
(38.3° median on that flight). The seed veto frees it to 10.5° and gives the best median; the motion
filter frees it to 5.4° and gives the best mean and share within 15°, but costs 1 to 3.5° of median on
camp_fall_12, 16 and 24. With the filter on, the veto adds little.

## 3. Experiments

All numbers: mean over the five validation flights of the per-flight median and mean rotation error,
and of the share of frames within 15°. No method below is given the ground-truth 2D box.

| Method | Hardware | Median° | Mean° | ≤15° | Time per frame |
|---|---|---|---|---|---|
| YOLOv5-6D + PnP alone | GPU | 8.4 | 10.9 | 85% | 10 ms |
| Ours, GPU: YOLO boxes, SAM 3.1 video masks, colour loss | A100 | 4.1 | **7.7** | **88%** | 47 ms tracker, about 6 fps with masks |
| **Ours, CPU, end to end** | laptop i7-1355U | **4.1** | 8.2 | 84% | **50 ms in total (20 fps)** |
| Ours, CPU, live replay in real time | laptop i7-1355U | 6.5 | 17.6 | 75% | 40 to 60 ms latency |
| Ours, CPU, live on the onboard computer | Intel NUC | 4.9 | 7.9 | 87% | 18 ms median latency (p95 36 ms) |

The CPU budget of the end-to-end tracker is 8 ms for the crop, 4 ms for the mask, 25 ms for the
refinement and 14 ms of YOLOv5-6D on average; a YOLO call itself takes about 215 ms, so it runs only
at startup, every 30th frame and while the IoU is below 0.5.

<figure>
  <img src="/assets/images/projects/drone_qualitative.jpg" alt="Four crops with the tracked and the ground-truth pose drawn as wireframes">
  <figcaption><b>Figure 3.</b> Tracked pose (orange) against the ground truth (blue) on
    camp_fall_20, CPU end to end. The wireframe is a schematic quadrotor (arms, rotor rings, legs,
    mast) drawn at each pose; the ground truth is moved sideways onto the labelled box, since its
    position is off by a few decimetres while its orientation is good. The two agree to 1 to 3° on
    typical frames of this flight (median 2.8°).</figcaption>
</figure>

---
title: "Drone-to-Drone 6-DoF Tracking without a CAD Model"
permalink: /drone-tracking/
layout: single
author_profile: true
toc: false
mathjax: true
excerpt: "Tracking the full 6-DoF pose of one quadrotor from a camera on another, in the wild, with a drone model rebuilt from past flights and a render-and-compare tracker that runs in real time on a laptop CPU."
---

*Research project, ongoing (2026); not submitted. Flights and the YOLOv5-6D weights come from the Multi-Robot Systems group, CTU in Prague [\[1\]](#ref-1).*

**Abstract.** A follower drone must know where a leader drone is *and how it is oriented*: the leader's attitude reveals its thrust direction, hence its acceleration, long before its position changes. We track the leader's full pose (rotation and translation in the follower camera) from monocular video recorded outdoors, with no CAD model of the leader, no ground-truth 2D box and no GPU. A splat model of the airframe is rebuilt from a few hundred views of earlier flights; at run time a look-at crop placed by the previous pose is segmented by a 98k-parameter U-Net distilled from SAM 3.1 [\[2\]](#ref-2), and a silhouette Levenberg-Marquardt refinement with an analytic Jacobian aligns the model to the mask. A keypoint detector, YOLOv5-6D [\[3\]](#ref-3), re-seeds the tracker when it is lost. On five validation flights the tracker reaches **4.1° median rotation error, 84% of frames within 15°, at 20 fps on a laptop CPU**, against 8.4° for the detector alone, and keeps up in real time on the follower's onboard computer with 15 to 18 ms latency.

<figure>
  <img src="/assets/images/projects/drone_context.jpg" alt="A follower camera frame with the leader drone at the right edge">
  <figcaption>A frame from the follower's camera (validation flight camp_fall_20). The leader, boxed, fills a few percent of the image, is often cut by the image border, and is seen against sky, forest and grass within one flight.</figcaption>
</figure>

## 1. Problem

Let $$I_t$$ be the image of the follower's camera at time $$t$$, with intrinsics $$K$$. The unknown is the leader's pose $$T_t = (R_t, \mathbf{t}_t) \in SE(3)$$, object to camera. The tracker is causal: $$T_t$$ may depend only on $$I_1, \dots, I_t$$.

Three properties make this harder than tabletop object tracking. **No model:** no CAD model of either airframe exists, and the airframes are hand built and change between seasons. **No texture to speak of:** a quadrotor is a thin, dark, near-symmetric frame of arms, legs and propeller discs; at a 90° or 180° yaw error its silhouette is almost the same. **In the wild:** both drones move, the leader spans 3 to over 10 m, it is regularly truncated by the image border, and frames are dropped (one validation flight has a 14 s hole).

**Data.** The MRS tilt recordings: outdoor leader-follower flights over two seasons and two airframes (2024, RTK positioning; 2025, standard GNSS). Ground truth combines the leader's GNSS/RTK position and IMU attitude with the follower's own state, projected into the follower camera with a heading-only camera correction fitted per flight to the leader's image position (a full 3-DoF correction tilted the ground-truth attitude by 6 to 12° on the close 2025 flights, so it was dropped). Validation: five flights (camp_fall_1, 12, 16, 20, 24); the remaining flights are used only to build the drone models and to set constants.

**Metric.** Absolute rotation error with no alignment,

$$
e_t = \arccos\!\left(\frac{\operatorname{tr}(\hat R_t^\top R_t^{\mathrm{gt}}) - 1}{2}\right),
$$

summarised per flight by its median, its mean and the share of frames with $$e_t \le 15^\circ$$, then averaged over the five flights. Translation is reported but not optimised for: the 2025 ground-truth position is off by 0.2 to 0.7 m.

## 2. Method

<figure>
  <img src="/assets/images/projects/drone_pipeline.svg" alt="Pipeline: offline model building from reference flights, online crop, U-Net mask, render-and-compare, YOLOv5-6D re-seeding">
  <figcaption>The pipeline. Offline, once per airframe: reference views from non-validation flights become a splat model. Online, every frame: a look-at crop placed by the last pose, a distilled U-Net mask, and a silhouette render-and-compare refinement; YOLOv5-6D supplies the crop and a rotation seed when the tracker is lost and before each periodic search.</figcaption>
</figure>

### 2.1 A drone model from past flights

From the non-validation flights of the same airframe we select about 200 reference crops with ground-truth poses, gated on box quality, sharpness and agreement with the ground truth, and spread over viewing directions by farthest-point sampling on 2.5° cells. (The follower sees the leader from a narrow cone: 719 good frames of two flights fall into only 28 cells of 5°.) A coloured mesh is built from these views and converted into about 5.5k isotropic Gaussian splats $$\{\mathbf{x}_j, r_j, o_j, \mathbf{c}_j\}$$ (position, radius, opacity, colour). Positions, radii, opacities and colours are then refitted jointly with a small per-view pose correction, against SAM 3.1 masks of the reference views. Splatting gives a differentiable silhouette $$A(R, \mathbf{t})$$ and colour image $$C(R, \mathbf{t})$$:

$$
A_p = 1 - \prod_j \bigl(1 - a_j(p)\bigr), \qquad a_j(p) = o_j \exp\!\left(-\frac{\lVert p - \mathbf{u}_j \rVert^2}{2\sigma_j^2}\right), \qquad \sigma_j = \frac{f\, r_j}{z_j},
$$

with $$\mathbf{u}_j$$ and $$z_j$$ the projection and depth of splat $$j$$.

### 2.2 Look-at view

A virtual camera $$(K_v, R_v)$$ rotates the optical axis onto the ray through the expected drone centre and zooms so the drone fills an $$S \times S$$ view, $$S = 128$$ px on the CPU. The view is the homography $$H = K_v R_v K^{-1}$$ of $$I_t$$, the pose in it is $$(R_v R, R_v \mathbf{t})$$, and a validity mask $$V$$ marks pixels that see the real image; every loss is restricted to $$V$$, so a drone cut by the border is compared only where it is visible. Restricting losses to $$V$$ alone lowered the mean error from 31.1 to 25.9° in an early version: 38 to 40% of the frames of two flights are truncated and carried 70% of their error. The crop is centred by projecting the model at the previous tracked pose, so no 2D box is needed while tracking.

### 2.3 Segmentation

SAM 3.1 prompted with a box gives good masks but costs 28 ms per frame on an A100 even at 672 px as one CUDA graph. We distil it into a 98k-parameter U-Net on the non-validation flights; at 128 px it runs in 4 ms on a laptop CPU. Per-frame segmentation is not optional: using the model's own silhouette as the mask on all but every 30th frame drifts from 4.8 to 12.6° median, and segmenting only the first frame collapses to 47.9°.

### 2.4 Render-and-compare on the CPU

The pose is refined against the mask $$M$$ by a few Levenberg-Marquardt steps on the silhouette residual

$$
r_p = V_p\,\bigl(A_p(R, \mathbf{t}) - M_p\bigr),
$$

parameterised by a rotation $$\boldsymbol\omega$$ about the model origin and a shift $$\boldsymbol\tau$$: $$X' = \exp([\boldsymbol\omega]_\times)(X - \mathbf{t}) + \mathbf{t} + \boldsymbol\tau$$. The Jacobian is analytic, written in C, without autograd:

$$
\frac{\partial A_p}{\partial \theta} = (1 - A_p) \sum_j \frac{1}{1 - a_j(p)} \frac{\partial a_j(p)}{\partial \theta},
$$

where each splat contributes only inside its window. Before the steps the model is shifted onto the mask centroid (without the shift the median rises from 4.5 to 6.5°). The quality score is $$1 - \mathrm{softIoU}(A, M \mid V)$$.

On a GPU the same tracker runs 30 Adam steps on a silhouette plus colour loss as one CUDA graph,

$$
L(R, \mathbf{t}) = 1 - \mathrm{softIoU}(A, M \mid V) + w \cdot \frac{1}{\lvert \Omega \rvert} \sum_{p \in \Omega} \bigl\lvert g \odot C_p - I_p \bigr\rvert_1, \qquad \Omega = (M \cup A) \cap V,
$$

with a per-frame colour gain $$g$$ for exposure. The colour term matters with a weak initialisation (a silhouette-only tracker on a mesh scored 92°: the mask IoU at the true pose and at 90° and 180° yaw errors is the same), but once YOLOv5-6D supplies the seed, the silhouette alone is enough.

### 2.5 Re-initialisation

When the hard IoU falls below 0.5, on the first frame, and every 30th frame, YOLOv5-6D predicts the 2D projections of the eight corners and the centre of a 3D box fitted to the airframe, PnP turns them into a rotation seed, the translation is placed so the projected extent matches the mask's box, and the refinement runs longer from there. The periodic search replaces the tracked pose only if its loss is lower by a margin. Seeding the search from YOLOv5-6D instead of a gravity-aligned grid of rotations lowered the mean of per-flight means from 25.7 to 9.6°, better on every flight.

### 2.6 Optional: a leader motion filter

A quadrotor's attitude is constrained by its motion: by differential flatness [\[4\]](#ref-4) its thrust axis is the direction of the specific force,

$$
\mathbf{z}_b = \frac{\mathbf{a} + g\,\mathbf{e}_3}{\lVert \mathbf{a} + g\,\mathbf{e}_3 \rVert}, \qquad R = R(\mathbf{z}_b, \psi),
$$

and yaw $$\psi$$ completes it. We filter the state $$(\mathbf{p}, \mathbf{v}, \mathbf{a}, \psi, \dot\psi)$$ with Singer manoeuvre models [\[5\]](#ref-5) for acceleration and yaw rate, so a coasting prediction decays to level flight. Each tracker pose is a measurement of bearing, tilt, yaw and range. Instead of thresholds, a recursive Bayes posterior $$\pi$$ over three modes (visible, occluded, pose wrong) weighs every update: mask coverage $$c$$ (mask area over the visible predicted silhouette's) separates occluded from the rest through two Beta likelihoods, and the Mahalanobis distance of the pose residual separates a right pose from a wrong one. The bearing, measured from the mask, is trusted with weight $$\pi_V + \pi_W$$, the attitude only with $$\pi_V$$. Nothing is learned; the filter costs 2.2 ms a frame.

## 3. Experiments

All numbers: mean over the five validation flights of the per-flight median and mean rotation error, and of the share of frames within 15°. No method below is given the ground-truth 2D box.

| Method | Hardware | Median° | Mean° | ≤15° | Time per frame |
|---|---|---|---|---|---|
| YOLOv5-6D + PnP alone [\[3\]](#ref-3) | GPU | 8.4 | 10.9 | 85% | 10 ms |
| Ours, GPU: YOLO boxes, SAM 3.1 video masks, colour loss | A100 | 4.1 | **7.7** | **88%** | 47 ms tracker, about 6 fps with masks |
| **Ours, CPU, end to end** | laptop i7-1355U | **4.1** | 8.2 | 84% | **50 ms in total (20 fps)** |
| Ours, CPU, live replay in real time | laptop i7-1355U | 6.5 | 17.6 | 75% | 40 to 60 ms latency |
| Ours, CPU, live on the onboard computer, with a seed veto (preliminary) | Intel NUC | 4.5 | 9.2 | 84% | 15 to 18 ms latency |

The CPU budget of the end-to-end tracker is 8 ms for the crop, 4 ms for the mask, 25 ms for the refinement and 14 ms of YOLOv5-6D on average; a YOLO call itself takes about 215 ms, so it runs only while lost and before each search.

<figure>
  <img src="/assets/images/projects/drone_qualitative.jpg" alt="Four crops with the tracked and the ground-truth pose drawn as wireframes">
  <figcaption>Tracked pose (orange) against the ground truth (blue) on camp_fall_20, CPU end to end. The wireframe is a schematic quadrotor (arms, rotor rings, legs, mast) drawn at each pose; the ground truth is moved sideways onto the labelled box, since its position is off by a few decimetres while its orientation is good. The two agree to 1 to 3° on typical frames of this flight (median 2.8°).</figcaption>
</figure>

**Live.** Replayed in real time into a one-frame camera slot (a frame that arrives while the tracker is busy replaces the waiting one), the laptop processes 72 to 87% of the frames with p95 latency under 100 ms. Accuracy *as shown*, the newest pose at every camera frame, drops from 4.1 to 6.5°: dropped frames and seeds that are about 10 frames old make each loss longer. Running YOLOv5-6D synchronously processed only 25% of one flight's frames; it now runs asynchronously, on its own cores. On the follower's onboard computer (CPU only) every frame is processed. There the tracker once locked onto a wrong pose 44° off that fits the mask better than the right one; a seed veto (two consecutive YOLO seeds more than 30° from the track replace it) took that flight from 38.3 to 10.1° and the validation mean from 10.1 to 4.5°, with offline results unchanged.

**Occlusion.** The validation flights contain no real occluder, so we hide the leader for 0.25 to 2 s every 10 s by greying all or the left half of the view. On the GT-box variant of the tracker the motion filter cuts the time spent over 30° from 54 to 9 s without an occluder, from 56 to 12 s when fully hidden, and from 82 to 48 s when half hidden. The occlusion posterior $$\pi(O) > 0.5$$ detects 84% of fully hidden frames at 2.3% false alarms in the open, but only 39% of half-hidden ones. It removes failures and costs about a degree of median on flights where the tracker was already fine, so it stays optional.

**What did not work.** Each line was a full validation run.

| Approach | Result | Why |
|---|---|---|
| KV-Tracker (π³-based model-free tracker) | worse than holding the orientation fixed | π³ cannot register masked drone crops, even posed ones: relative rotations 46 to 88° off |
| OnePose++ [\[6\]](#ref-6), official code | 20.8° median | sparse matches on a textureless, thin frame |
| HAT [\[7\]](#ref-7), our implementation | 16.9 to 17.3° | its single-frame hypotheses are 9 to 22° off; DROID-SLAM [\[8\]](#ref-8) adds nothing over a constant-attitude prior |
| Silhouette-only tracking on a mesh, gravity-grid init | 92° | silhouettes do not fix the yaw of a quadrotor |
| 3D Gaussian Splatting model [\[9\]](#ref-9) instead of isotropic splats | 4.6 / 11.9° vs 4.7 / 9.6° | no gain at 3.7 times the time |
| A sparser segmenter (SAM on frame 0 only, or every 30th frame) | 47.9° and 12.6° | the self-rendered mask never corrects drift |

The pattern: methods that rely on appearance matching (KV-Tracker, OnePose++) fail on a thin, dark airframe, and methods that rely on the silhouette alone cannot tell the yaw. The combination that works pairs a detector trained for this airframe, which is never far off but is never precise (8.4°), with a dense silhouette refinement, which is precise once near the right pose.

## 4. Limitations

- **Single target, known airframe.** The model is rebuilt per airframe from flights with ground truth; a new drone needs a few hundred posed views first.
- **The 2024 airframe** (camp_fall_1, 40% of it beyond 10 m) stays at about 10° on every variant: its model comes from a single flight, and the leader is small at that range.
- **Quarter-turn failures.** On a non-validation flight with a 29 s video hole followed by the leader spinning at 35°/s, tracker and detector both come back a quarter turn off (22.7° median offline).
- **Validation was looked at repeatedly**, and three structural fixes to the motion filter came from failures on it, so these numbers are not an unbiased test. No test split is frozen yet.
- **Occlusion is synthetic.** A greyed crop is not a second drone or a tree.

## 5. Next

Tracking from the follower's own RealSense camera onboard (capture is already in place at 30 fps), taking the reference heading from the tracker's own last good pose to survive spins, and a real occlusion test.

---

**References**

<a id="ref-1"></a>[1] T. Baca, M. Petrlik, M. Vrba, et al. *The MRS UAV System: Pushing the Frontiers of Reproducible Research, Real-world Deployment, and Education with Autonomous Unmanned Aerial Vehicles.* Journal of Intelligent & Robotic Systems, 2021.<br>
<a id="ref-2"></a>[2] N. Carion, L. Gustafson, Y.-T. Hu, et al. *SAM 3: Segment Anything with Concepts.* arXiv, 2025.<br>
<a id="ref-3"></a>[3] YOLOv5-6D-Pose: 9-keypoint 6D pose with PnP on a YOLOv5 backbone. [github.com/cviviers/YOLOv5-6D-Pose](https://github.com/cviviers/YOLOv5-6D-Pose).<br>
<a id="ref-4"></a>[4] D. Mellinger, V. Kumar. *Minimum Snap Trajectory Generation and Control for Quadrotors.* ICRA, 2011.<br>
<a id="ref-5"></a>[5] R. A. Singer. *Estimating Optimal Tracking Filter Performance for Manned Maneuvering Targets.* IEEE Transactions on Aerospace and Electronic Systems, 1970.<br>
<a id="ref-6"></a>[6] X. He, J. Sun, Y. Wang, et al. *OnePose++: Keypoint-Free One-Shot Object Pose Estimation without CAD Models.* NeurIPS, 2022.<br>
<a id="ref-7"></a>[7] Lopo, Dehban, Ventura. *HAT: Hypothesis-Anchored Tracking for Video Monocular Spacecraft Pose Estimation.* [arXiv:2609.21597](https://arxiv.org/abs/2609.21597), 2026.<br>
<a id="ref-8"></a>[8] Z. Teed, J. Deng. *DROID-SLAM: Deep Visual SLAM for Monocular, Stereo, and RGB-D Cameras.* NeurIPS, 2021.<br>
<a id="ref-9"></a>[9] B. Kerbl, G. Kopanas, T. Leimkühler, G. Drettakis. *3D Gaussian Splatting for Real-Time Radiance Field Rendering.* ACM Transactions on Graphics (SIGGRAPH), 2023.

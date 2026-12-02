**Figure 2.** The pipeline, illustrated on frame 180 of the validation flight camp_fall_20. Offline, once per
airframe: crops of the drone from non-validation flights with ground-truth poses (frames of camp_fall_13, 18 and 23
shown, labelled box in white) become a coloured mesh (rendered) and then a splat model. Online, every frame: a look-at crop is placed by the last pose (blue footprint in the input frame), a
distilled U-Net segments it, and render-and-compare aligns the model's silhouette (outline) to the mask (green); the
output is the tracked drone's 6-DoF pose, drawn as the model rendered over the crop with its axes. YOLOv5-6D (3D-box keypoints + PnP) runs at
startup, every 30 frames and while the outline-mask IoU is below 0.5: its box aims the first crop (and the crop while IoU < 0.5), and its
rotation is the first frame's pose and later is refined beside the tracked pose, the better fit being kept.

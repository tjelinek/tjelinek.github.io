// Drone-to-drone tracking pipeline for the project page (Figure 2): the two lanes and nodes of
// DroneTracking docs/dronetracking/pipeline.json, with real images of one tracked frame (camp_fall_20, frame 180)
// in place of text boxes. Stage images and overlay coordinates: figure/art (figure/data/export_art.py).
export const figure = { width: 183, height: 114, name: 'drone_pipeline' };

const K = {                       // colour key, the categories of pipeline.json
  data: '#5B6B73', crop: '#2F6DB5', seg: '#2E8B66', model: '#7B4FA6', pose: '#C4622D', out: '#B23A55',
  arrow: '#8C969D', lane: '#F5F6F7', laneLine: '#E2E6E9', sub: '#5f6b73', title: '#1f2a30',
};

export default async function draw(F, L) {
  const mm = L.mm, root = F.root;
  const art = await (await fetch('/figure/art/art.json')).json();

  // ---- layout (mm) ----------------------------------------------------------------------------------------
  const fw = 44, fh = fw * 788 / 1400;                     // input frame tile
  const s = 25, so = 25, gap = 8;                          // square tiles, output tile, arrow gap
  const x0 = 4.5;
  const xs = [x0, x0 + fw + gap];                          // frame, crop, mask, rc, out
  xs.push(xs[1] + s + gap, xs[1] + 2 * (s + gap));
  xs.push(xs[3] + s + gap);
  const wOut = so, wAll = xs[4] + wOut;
  const lane1 = { y: 1, h: 33 }, lane2 = { y: 37.5, h: figure.height - 38.5 };
  const yT = lane2.y + 8.6;                                // online titles (baseline)
  const yI = yT + 2.2;                                     // online tiles top
  const hRow = Math.max(fh, s, so);
  const tileTop = (h) => yI + (hRow - h) / 2;              // tiles centred on one axis
  const ySub = yI + hRow + 3.6;                            // first sub-label baseline

  // lanes
  for (const [ln, t] of [[lane1, 'OFFLINE, ONCE PER DRONE'], [lane2, 'ONLINE, EVERY FRAME']]) {
    L.rect(root, mm(1), mm(ln.y), mm(181), mm(ln.h), { r: mm(2.6), fill: K.lane, stroke: K.laneLine, width: 0.5 });
    L.text(root, mm(x0), mm(ln.y + 4.4), t, { size: 6.4, weight: 'bold', color: '#7d8a93' });
  }

  // ---- helpers --------------------------------------------------------------------------------------------
  const tile = (x, y, w, h, href, o = {}) => {          // rounded photo tile (mm in, pt out)
    const d = L.roundedPoly([[mm(x), mm(y)], [mm(x + w), mm(y)], [mm(x + w), mm(y + h)], [mm(x), mm(y + h)]], mm(1.6));
    const g = L.group(root, { clip: L.clipPath(root, d), part: o.part ?? 'tile' }).node;
    if (o.bg) L.rect(g, mm(x), mm(y), mm(w), mm(h), { fill: o.bg });
    if (href) L.image(g, href, mm(x), mm(y), mm(w), { h: mm(h), pxw: o.px[0], pxh: o.px[1] });
    return { g, d, frame: () => L.path(root, d, { fill: 'none', stroke: o.stroke ?? '#c9cfd3', width: o.sw ?? 0.5 }) };
  };
  const title = (cx, y, t, color) => L.text(root, mm(cx), mm(y), t, { size: 7.6, weight: 'bold', anchor: 'middle', color });
  const subs = (cx, y, lines, o = {}) => lines.forEach((t, i) =>
    L.text(root, mm(cx), mm(y + i * 2.7), t, { size: 6.2, anchor: o.anchor ?? 'middle', color: K.sub }));
  const px = (x, y, w, n = 512) => (p) => [mm(x + p[0] / n * w), mm(y + p[1] / n * w)];   // 512 px view -> pt
  const poly = (g, pts, st) => L.path(g, 'M' + pts.map((p) => p.map((v) => v.toFixed(2)).join(',')).join(' L') + ' Z', st);
  const arrow = (a, b, o = {}) => L.arrow(root, a.map(mm), b.map(mm), { stroke: K.arrow, width: 1.7, head: 5.2, ...o,
    via: o.via?.map((p) => p.map(mm)), radius: mm(1.6) });

  // ---- online lane ----------------------------------------------------------------------------------------
  const cx = (i, w = s) => xs[i] + w / 2;
  // a. input frame with the look-at footprint
  const fy = tileTop(fh);
  title(cx(0, fw), yT, 'Camera frame (input)', K.data);
  const tf = tile(xs[0], fy, fw, fh, '/figure/art/frame.jpg', { px: [1400, 788] });
  const fpt = art.frame.footprint.map((p) => [mm(xs[0] + p[0] / 1400 * fw), mm(fy + p[1] / 788 * fh)]);
  poly(tf.g, fpt, { fill: K.crop, fillOpacity: 0.12, stroke: K.crop, width: 0.9 });
  tf.frame();
  subs(cx(0, fw), ySub, ["observing drone's camera;", 'no detection box given']);

  // b. look-at crop, zoom lines from the footprint
  const cy0 = tileTop(s);
  const fb = fpt.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [1e9, 1e9, -1e9, -1e9]);
  for (const [a, b] of [[[fb[2], fb[1]], [mm(xs[1]), mm(cy0)]], [[fb[2], fb[3]], [mm(xs[1]), mm(cy0 + s)]]])
    L.line(root, a, b, { stroke: K.crop, width: 0.5, dash: '1.6 1.1', opacity: 0.8 });
  title(cx(1), yT, 'Crop', K.crop);
  const tc = tile(xs[1], cy0, s, s, '/figure/art/crop.png', { px: [512, 512], stroke: K.crop, sw: 0.9 });
  tc.frame();
  subs(cx(1), ySub, ['aimed by the previous', "frame's pose, 128 × 128 px"]);

  // c. U-Net mask
  title(cx(2), yT, 'Drone mask', K.seg);
  const tm = tile(xs[2], cy0, s, s, null, { bg: '#f1f3f4' });
  for (const c of art.crop.mask_contour) poly(tm.g, c.map(px(xs[2], cy0, s)), { fill: K.seg, stroke: 'none' });
  tm.frame();
  subs(cx(2), ySub, ['a small U-Net segments', 'every crop, the first too', '(trained to mimic SAM 3.1)']);

  // d. render-and-compare: the mask (green) against the model's silhouette at the pose (outline)
  title(cx(3), yT, 'Render-and-compare', K.pose);
  const tr = tile(xs[3], cy0, s, s, null, { bg: '#ffffff' });
  L.image(L.group(tr.g, { opacity: 0.32 }).node, '/figure/art/crop.png', mm(xs[3]), mm(cy0), mm(s), { h: mm(s), pxw: 512, pxh: 512 })
    .setAttribute('style', 'filter: grayscale(1)');
  for (const c of art.crop.mask_contour) poly(tr.g, c.map(px(xs[3], cy0, s)), { fill: K.seg, fillOpacity: 0.45, stroke: 'none' });
  for (const c of art.crop.render_contour) poly(tr.g, c.map(px(xs[3], cy0, s)), { fill: 'none', stroke: K.pose, width: 0.9, join: 'round' });
  tr.frame();
  L.text(root, mm(xs[3] + 1.4), mm(cy0 + s - 1.4), 'mask', { size: 5.5, weight: 'bold', color: K.seg, halo: true });
  L.text(root, mm(xs[3] + s - 1.4), mm(cy0 + s - 1.4), 'model outline', { size: 5.5, weight: 'bold', color: K.pose, halo: true, anchor: 'end' });
  subs(cx(3), ySub, ["refines the previous frame's", 'pose until the outline fits', 'the mask (IoU: their overlap)']);

  // e. output: the splat model rendered at the tracked pose over the crop, with the pose axes
  const oy = tileTop(so);
  title(cx(4, so), yT, '6-DoF pose (output)', K.out);
  const to = tile(xs[4], oy, so, so, '/figure/art/crop.png', { px: [512, 512], stroke: K.out, sw: 1.1 });
  L.image(L.group(to.g, { opacity: 0.9 }).node, '/figure/art/render.png', mm(xs[4]), mm(oy), mm(so), { h: mm(so), pxw: 512, pxh: 512 });
  const P = px(xs[4], oy, so), [o, ax, ay, az] = art.crop.axes.map(P);
  for (const [tip, col] of [[ax, '#e5322b'], [ay, '#2fae4a'], [az, '#2f6be0']]) {
    L.arrow(to.g, o, tip, { stroke: '#ffffff', width: 2.2, head: 4.4, opacity: 0.85 });
    L.arrow(to.g, o, tip, { stroke: col, width: 1.1, head: 3.2 });
  }
  to.frame();
  subs(cx(4, so), ySub, ['rotation and translation', "in the observing drone's", 'camera']);

  // online flow arrows (tile edge to tile edge, on the row axis)
  const yA = yI + hRow / 2, g = 0.9;
  arrow([xs[0] + fw + g, yA], [xs[1] - g, yA]);
  arrow([xs[1] + s + g, yA], [xs[2] - g, yA]);
  arrow([xs[2] + s + g, yA], [xs[3] - g, yA], { stroke: K.seg, label: 'mask', labelOffset: -4.5, labelColor: K.seg, labelSize: 6.2 });
  arrow([xs[3] + s + g, yA], [xs[4] - g, yA], { stroke: K.pose });

  // ---- YOLOv5-6D side branch ------------------------------------------------------------------------------
  const yy = ySub + 2 * 2.7 + 7.6;                  // YOLO tile top
  const yw = 15, yx = xs[2] + (s - yw) / 2;
  L.text(root, mm(yx), mm(yy - 1.4), '6-DoF drone detector', { size: 7.6, weight: 'bold', color: K.pose });
  const ty = tile(yx, yy + 0.4, yw, yw, '/figure/art/crop.png', { px: [512, 512], stroke: K.pose, sw: 0.7 });
  const Q = px(yx, yy + 0.4, yw), kp = art.crop.yolo.map(Q);
  for (let i = 1; i <= 8; i++) for (const bit of [1, 2, 4]) {
    const j = ((i - 1) ^ bit) + 1;
    if (j > i) L.line(ty.g, kp[i], kp[j], { stroke: '#F0E442', width: 0.55, opacity: 0.95 });
  }
  kp.forEach((p, i) => L.circle(ty.g, p[0], p[1], i ? 0.9 : 1.2, { fill: i ? '#F0E442' : K.pose, stroke: '#3a3a3a', width: 0.25 }));
  ty.frame();
  subs(yx + yw + 2, yy + yw / 2 - 1.75, ['YOLOv5-6D keypoints', '+ PnP; runs at start,', 'every 30 frames and', 'if IoU < 0.5'], { anchor: 'start' });
  const ymid = yy + 0.4 + yw / 2, yBot = ySub + 2 * 2.7 + 1.3;
  arrow([cx(0, fw), yBot], [yx - g, ymid + 3], { via: [[cx(0, fw), ymid + 3]] });
  arrow([yx - g - 0.2, ymid - 3.5], [cx(1), yBot], { via: [[cx(1), ymid - 3.5]], stroke: K.pose, dash: '2.6 1.6',
    label: undefined });
  L.text(root, mm(cx(1) + 1.2), mm(ymid - 7.6), 'its box aims the crop', { size: 6.2, color: K.pose, italic: true });
  L.text(root, mm(cx(1) + 1.2), mm(ymid - 5), 'at start and if IoU < 0.5', { size: 6.2, color: K.pose, italic: true });
  // first frame: how the pose is initialised (no previous pose to aim the crop or start the refinement)
  const yF = ymid + 3 + 3.9;
  L.text(root, mm(xs[0] + 1), mm(yF), 'First frame (no previous pose):', { size: 6.2, weight: 'bold', color: K.pose });
  ["the detector's box aims the crop; its rotation, moved to the depth and",
   'position where the model covers the mask, is the pose that gets refined'].forEach((t, i) =>
    L.text(root, mm(xs[0] + 1), mm(yF + (i + 1) * 2.7), t, { size: 6.2, color: K.sub }));
  const xr = cx(3);
  arrow([yx + yw / 2, yy + 0.4 + yw + 0.9], [xr, yBot], { via: [[yx + yw / 2, yy + yw + 4.2], [xr, yy + yw + 4.2]], stroke: K.pose, dash: '2.6 1.6' });
  L.text(root, mm(xr + 1.2), mm(yy + yw + 0.6), 'its rotation is also refined;', { size: 6.2, color: K.pose, italic: true });
  L.text(root, mm(xr + 1.2), mm(yy + yw + 3.2), 'the better-fitting pose is kept', { size: 6.2, color: K.pose, italic: true });

  // ---- offline lane ---------------------------------------------------------------------------------------
  const oT = lane1.y + 9.4, oI = oT + 2, oh = 13.5, oSub = oI + oh + 3.4;
  // reference flights: a film strip of real frames from three mrs2025 reference flights (export_flights.py)
  const fsw = fw * 0.95, fsx = xs[0] + (fw - fsw) / 2;
  title(xs[0] + fw / 2, oT, 'Past flights', K.data);
  L.rect(root, mm(fsx), mm(oI), mm(fsw), mm(oh), { r: mm(1.2), fill: '#3b4348' });
  for (let k = 0; k < 16; k++) for (const yh of [oI + 0.8, oI + oh - 1.7])
    L.rect(root, mm(fsx + 1.2 + k * (fsw - 2.4) / 16), mm(yh), mm(1.3), mm(0.9), { r: 0.6, fill: '#d9dde0' });
  const nfr = 3, fwi = (fsw - 4) / nfr, fhi = fwi * 360 / 640;
  art.flights.forEach((fl, k) => {
    const x = fsx + 1.2 + k * (fwi + 0.8), y = oI + (oh - fhi) / 2;
    const t = tile(x, y, fwi, fhi, `/figure/art/flight${k}.jpg`, { px: [fl.w, fl.h], stroke: '#2a3034', sw: 0.3 });
    const b = fl.box, sc = fwi / fl.w, pad = 0.35;
    L.rect(t.g, mm(x + b[0] * sc - pad), mm(y + b[1] * sc - pad), mm((b[2] - b[0]) * sc + 2 * pad), mm((b[3] - b[1]) * sc + 2 * pad),
      { fill: 'none', stroke: '#ffffff', width: 0.45, opacity: 0.9 });
  });

  // reference views: crops of the reference set
  const nv = 4, vw = 9.6, vg = 1.25, vx0 = xs[1], vW = nv * vw + (nv - 1) * vg;
  title(vx0 + vW / 2 + 2, oT, 'Selected crops', K.seg);
  const vy = oI + (oh - vw) / 2;
  for (let k = 0; k < nv; k++) tile(vx0 + k * (vw + vg), vy, vw, vw, `/figure/art/ref${k}.jpg`, { px: [256, 256] }).frame();
  L.dots(root, mm(vx0 + vW + 1.2), mm(vx0 + vW + 4.2), mm(vy + vw / 2));

  // Astra mesh: Blender render of the mesh with Astra's own colours (render3d.py)
  const sx = xs[3] + 3, sw = wAll - sx;
  const mx = vx0 + vW + 7.2, mw = sx - 3.6 - mx, mr = Math.min(mw, 15);
  title(mx + mw / 2, oT, 'Agent-built mesh', K.model);
  L.image(root, '/figure/art/mesh.png', mm(mx + (mw - mr) / 2), mm(oI + (oh - mr) / 2 + 0.3), mm(mr), { h: mm(mr), pxw: 1024, pxh: 1024 });

  // splat model: three renders of the fitted splats
  title(sx + sw / 2, oT, 'Gaussian splat model', K.model);
  const rw = 15.5;
  [0, 1, 2].forEach((k) => L.image(root, `/figure/art/model${k}.png`, mm(sx + k * (sw - rw) / 2), mm(oI + (oh - rw) / 2 + 0.3), mm(rw), { h: mm(rw), pxw: 512, pxh: 512 }));
  subs(sx + sw / 2, oSub, ['~5.5k blobs, refitted to masks']);

  // offline arrows and the model into render-and-compare
  const yo = oI + oh / 2;
  arrow([fsx + fsw + 0.9, yo], [vx0 - 0.9, yo]);
  arrow([vx0 + vW + 5, yo], [mx - 0.4, yo]);
  arrow([mx + mw + 0.4, yo], [sx + 0.4, yo]);
  arrow([cx(3), oSub + 1.2], [cx(3), yT - 3], { stroke: K.model });
  L.text(root, mm(cx(3) + 1.3), mm((oSub + yT) / 2), 'splat model', { size: 6.2, color: K.model, italic: true, valign: 'middle' });
}

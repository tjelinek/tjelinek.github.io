// Hero: none, real supplied images carry every stage; flat vector labels and arrows over them (flat route).
import { K, load, make } from './parts.js';
export const figure = { width: 183, height: 114.5, name: 'drone_pipeline' };

export default async function draw(F, L) {
  const D = await load(), T = make(L, D), m = L.mm;
  const t8 = (p, x, y, s, o = {}) => L.text(p, m(x), m(y), s, { size: 8, ...o });
  const t7 = (p, x, y, s, o = {}) => L.text(p, m(x), m(y), s, { size: 7, color: '#444444', ...o });
  const arr = (p, a, b, o = {}) => L.arrow(p, a.map(m), b.map(m), { stroke: K.flow, width: 1.0, head: 4.2, headWidth: 2.1, ...o });

  // ---------------- a: offline ----------------
  const a = F.panel('a', { x: 0, y: 0, w: 183, h: 32.5 });
  t8(a, 6, 2.75, 'Offline model building', { weight: 'bold' });
  const y0 = 6.3, H = 18;
  T.flights(a, m(2.5), m(y0), m(24), m(3), m(2.25));
  t8(a, 17.5, 27.6, 'Past flights', { anchor: 'middle' }); t7(a, 17.5, 30.6, 'pose known', { anchor: 'middle' });
  arr(a, [33.8, y0 + H / 2], [38.6, y0 + H / 2]);
  const rw = 14, rg = 0.9, rh = rw * D.prep.ref_h / D.prep.ref_w, ry = y0 + (H - 2 * rh - rg) / 2;
  T.refs(a, m(39.8), m(ry), m(rw), 3, m(rg));
  t8(a, 61.7, 27.6, 'About 200 crops', { anchor: 'middle' }); t7(a, 61.7, 30.6, 'of the tracked drone', { anchor: 'middle' });
  arr(a, [84.8, y0 + H / 2], [89.6, y0 + H / 2]);
  T.cut(a, 'mesh.png', 1024, m(90.8), m(y0), m(20.5), m(H), { pad: 0.04 });
  t8(a, 101, 27.6, 'GPT Astra mesh', { anchor: 'middle' }); t7(a, 101, 30.6, 'built by an AI coding agent', { anchor: 'middle' });
  arr(a, [112.5, y0 + H / 2], [117.3, y0 + H / 2]);
  const sx = 118.5, sw = 20, sg = 1.1;
  ['model0.png', 'model1.png', 'model2.png'].forEach((n, i) => T.cut(a, n, 512, m(sx + i * (sw + sg)), m(y0), m(sw), m(H), { stroke: K.model, width: 0.9, pad: 0.07 }));
  t8(a, 135.5, 27.6, 'Gaussian splat model', { color: K.model, weight: 'bold' }); t7(a, 135.5, 30.6, 'about 5,500 soft blobs');

  // ---------------- b: online ----------------
  const by = 33.5, b = F.panel('b', { x: 0, y: by, w: 183, h: 81 });
  t8(b, 6, 2.75, 'Online tracking, every frame, CPU', { weight: 'bold' });
  const ty = 37.6, s = 27, fx = 2, fw = 48, X = [55.5, 88, 120.5, 153];

  // detector lane
  const lx0 = 20, lx1 = 126.8, ly0 = 5.6, ly1 = 28.6;
  L.rect(b, m(lx0), m(ly0), m(lx1 - lx0), m(ly1 - ly0), { fill: K.detTint, stroke: 'none', r: 4 });
  T.yolo(b, m(22), m(7), m(17));
  t8(b, 42, 10.3, 'YOLOv5-6D detector', { weight: 'bold', color: K.det });
  t7(b, 73.5, 10.3, 'finds the corners of a 3D box');
  t7(b, 42, 20.3, 'runs on');
  const S = T.schedule(b, m(53.5), m(121), m(19.4));
  t7(b, S.xa / m(1), 23.9, 'first frame', { color: K.det, anchor: 'middle' });
  t7(b, S.xi / m(1), 23.9, 'any frame with IoU < 0.5', { anchor: 'middle', color: K.det });
  t7(b, 124.6, 26.8, 'IoU = overlap of model outline and mask, checked on every frame', { anchor: 'end' });
  L.bracket(b, [S.xa, m(17.6)], [S.xb, m(17.6)], { side: 'top', depth: 1.6 });
  t7(b, (S.xa + S.xb) / 2 / m(1), 15.9, 'every 30 frames', { anchor: 'middle', color: K.det });

  // hero row
  const fr = T.frame(b, m(fx), m(ty), m(fw));
  L.callout(b, [fr.c[0], fr.top - 1], [fr.c[0] - m(3), m(ty + 5.2)], 'tracked drone', { anchor: 'end', size: 7, halo: true });
  T.crop(b, m(X[0]), m(ty), m(s)); T.mask(b, m(X[1]), m(ty), m(s)); T.compare(b, m(X[2]), m(ty), m(s)); T.pose(b, m(X[3]), m(ty), m(s));
  L.line(b, fr.tr, [m(X[0]), m(ty)], { stroke: K.crop, width: 0.5, dash: '1.6 1.2' });
  L.line(b, fr.br, [m(X[0]), m(ty + s)], { stroke: K.crop, width: 0.5, dash: '1.6 1.2' });
  // in-tile key of the render-and-compare tile
  L.text(b, m(X[2] + 1.3), m(ty + 3.3), 'mask', { size: 7, color: K.maskFill });
  L.text(b, m(X[2] + s - 1.3), m(ty + 3.3), 'model', { size: 7, color: '#FF9A3D', anchor: 'end' });
  L.text(b, m(X[2] + 1.6), m(ty + s * 0.845), 'start', { size: 7, color: '#FF9A3D' });

  // labels under the tiles
  const ny = ty + s + 3.6, lab = (cx, name, l1, l2, col) => {
    t8(b, cx, ny, name, { anchor: 'middle', weight: 'bold', color: col });
    if (l1) t7(b, cx, ny + 3.1, l1, { anchor: 'middle' });
    if (l2) t7(b, cx, ny + 6.0, l2, { anchor: 'middle' });
  };
  lab(fx + fw / 2, 'Camera frame', 'on the observing drone');
  lab(X[0] + s / 2, '1 Crop', '128 × 128 px', null, K.crop);
  lab(X[1] + s / 2, '2 Mask', 'by a small U-Net', null, K.mask);
  lab(X[2] + s / 2, '3 Render and compare', 'model moved until its', 'outline fits the mask', K.model);
  lab(X[3] + s / 2, '6-DoF pose', 'rotation R,', 'translation t', K.model);

  // anchors and relations
  const P = (n, x, y) => F.anchor(n, b, m(x), m(y));
  P('frame.top', 11, ty); P('det.left', lx0, 15.5); P('det.outCrop', 60.5, ly1); P('det.outCmp', 124.2, ly1);
  P('crop.top', 60.5, ty); P('crop.right', X[0] + s, ty + s / 2); P('crop.bottom', X[0] + 2.2, ty + s);
  P('mask.left', X[1], ty + s / 2); P('mask.right', X[1] + s, ty + s / 2);
  P('cmp.left', X[2], ty + s / 2); P('cmp.right', X[2] + s, ty + s / 2); P('cmp.topDet', 124.2, ty); P('cmp.topModel', 131.5, ty);
  P('pose.left', X[3], ty + s / 2); P('pose.bottom', X[3] + s - 2.2, ty + s);
  F.anchor('splat.bottom', a, m(131.5), m(y0 + H));
  for (const [f, t, k] of [['crop.right', 'mask.left'], ['mask.right', 'cmp.left'], ['cmp.right', 'pose.left'], ['splat.bottom', 'cmp.topModel'],
    ['pose.bottom', 'crop.bottom', 'feedback'], ['frame.top', 'det.left'], ['det.outCrop', 'crop.top'], ['det.outCmp', 'cmp.topDet']]) F.relate(f, t, k);
  const A = { width: 1.1, head: 4.6, headWidth: 2.2 };
  for (const [f, t] of [['crop.right', 'mask.left'], ['mask.right', 'cmp.left'], ['cmp.right', 'pose.left']]) L.connect(F, f, t, { ...A, stroke: K.ink, gap0: 1.5, gap1: 1.5 });
  L.connect(F, 'splat.bottom', 'cmp.topModel', { ...A, stroke: K.model, gap0: 0.5, gap1: 0.8 });
  L.connect(F, 'frame.top', 'det.left', { ...A, stroke: K.det, via: [[m(11), m(by + 15.5)]], gap0: 0.8, gap1: 0.5, radius: 5 });
  L.connect(F, 'det.outCrop', 'crop.top', { ...A, stroke: K.det, gap1: 0.8 });
  L.connect(F, 'det.outCmp', 'cmp.topDet', { ...A, stroke: K.det, gap1: 0.8 });
  t7(b, 58.4, 32.4, 'its box aims the crop on the', { color: K.det, anchor: 'end' }); t7(b, 58.4, 35.3, 'first frame and when IoU < 0.5', { color: K.det, anchor: 'end' });
  t7(b, 122.4, 32.4, 'its rotation starts the first frame; later it is', { color: K.det, anchor: 'end' }); t7(b, 122.4, 35.3, 'refined too and the better fit is kept', { color: K.det, anchor: 'end' });
  // the loop
  const yl = by + 77.6;
  L.connect(F, 'pose.bottom', 'crop.bottom', { ...A, stroke: K.model, width: 1.3, kind: 'feedback', gap0: 0.8, gap1: 0.8, radius: 6,
    via: [[m(X[3] + s - 2.2), m(yl)], [m(X[0] + 2.2), m(yl)]] });
  const lt = L.text(F.root, m(104), m(yl) + 2.6, 'pose aims the next crop', { size: 8, anchor: 'middle', color: K.model, weight: 'bold', halo: true });
  const bb = lt.getBBox(); L.rect(F.root, bb.x - 3, m(yl) - 4, bb.width + 6, 8, { fill: '#ffffff' }); F.root.appendChild(lt);
  // what the pose is: the tracked drone's rotation R and translation t in the observing drone's camera
  {
    const cx = m(141), cy = m(21.5), dx = m(168.5), dy = m(15.5);
    L.line(b, [cx + 6, cy - 3.2], [cx + 34, cy - 19], { stroke: K.mid, width: 0.4, dash: '1.6 1.2' });
    L.line(b, [cx + 6, cy + 2.2], [cx + 34, cy + 9], { stroke: K.mid, width: 0.4, dash: '1.6 1.2' });
    L.rect(b, cx - 12, cy - 6.5, 14, 11.5, { fill: '#5b6570', stroke: K.ink, width: 0.5, r: 1.5 });
    L.polygon(b, [[cx + 2, cy - 3.2], [cx + 7, cy - 5.6], [cx + 7, cy + 4.6], [cx + 2, cy + 2.2]], { fill: '#8d98a4', stroke: K.ink, width: 0.5 });
    T.cut(b, 'model0.png', 512, dx - m(8.5), dy - m(7), m(17), m(14), { fill: 'none', stroke: 'none', pad: 0 });
    L.arrow(b, [cx + 9, cy - 0.8], [dx - m(7.6), dy + m(1.2)], { stroke: K.model, width: 1.2, head: 4.6, headWidth: 2.2 });
    L.text(b, (cx + dx) / 2 + m(1.5), (cy + dy) / 2 + 9.5, '**t**', { size: 8, color: K.model, anchor: 'middle' });
    const r = m(9.6), a0 = -158 * Math.PI / 180, a1 = -62 * Math.PI / 180, q = (t) => [dx + r * Math.cos(t), dy + r * Math.sin(t)];
    const p0 = q(a0), p1 = q(a1);
    L.path(b, `M${p0[0]},${p0[1]} A${r},${r} 0 0 1 ${p1[0]},${p1[1]}`, { stroke: K.model, width: 1.2, fill: 'none' });
    L.polygon(b, [q(a1 + 0.2), [dx + (r + 2.3) * Math.cos(a1 - 0.03), dy + (r + 2.3) * Math.sin(a1 - 0.03)], [dx + (r - 2.3) * Math.cos(a1 - 0.03), dy + (r - 2.3) * Math.sin(a1 - 0.03)]], { fill: K.model });
    L.text(b, dx - m(9.4), dy - m(6.4), '**R**', { size: 8, color: K.model, anchor: 'middle' });
    t7(b, 139.3, 27.4, 'camera', { anchor: 'middle' });
  }
}

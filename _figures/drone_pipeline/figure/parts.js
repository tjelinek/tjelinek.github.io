// Shared parts of Figure 2: tiles built from the supplied real images plus vector overlays from art.json.
// All sizes in pt. K is the figure's colour key.
export const K = {
  crop: '#0072B2', mask: '#18A27A', maskFill: '#3CCB9F', model: '#E36C0A', det: '#A0489C', detTint: '#F5EAF4',
  dark: '#1E252B', tile: '#EEF1F4', ink: '#2b2b2b', mid: '#7a7a7a', flow: '#8a8f96',
};

export async function load() {
  const j = async (u) => (await fetch(u + '?v=' + Date.now())).json();
  return { art: await j('/figure/art/art.json'), prep: await j('/figure/data/prep.json') };
}

export function make(L, { art, prep }) {
  const A = '/figure/art/';
  const dPoly = (polys, x, y, s) => polys.map((P) => 'M' + P.map(([u, v]) => `${(x + u * s).toFixed(2)},${(y + v * s).toFixed(2)}`).join(' L') + ' Z').join(' ');
  const border = (p, x, y, w, h, stroke = '#ffffff', width = 0.6) => L.rect(p, x, y, w, h, { stroke, width, fill: 'none' });

  // a photo with a thin border
  const photo = (p, name, x, y, w, pxw, pxh, o = {}) => {
    const h = w * pxh / pxw;
    L.image(p, A + name, x, y, w, { pxw, pxh });
    border(p, x, y, w, h, o.stroke ?? K.mid, o.width ?? 0.4);
    return h;
  };
  // an RGBA render cut to its alpha box, on a light tile, scaled to fit w x h
  const cut = (p, name, pxw, x, y, w, h, o = {}) => {
    const [x0, y0, x1, y1] = prep.alpha_boxes[name], bw = x1 - x0, bh = y1 - y0, pad = o.pad ?? 0.08;
    const s = Math.min(w * (1 - 2 * pad) / bw, h * (1 - 2 * pad) / bh);
    L.rect(p, x, y, w, h, { fill: o.fill ?? K.tile, stroke: o.stroke ?? '#c9ced4', width: o.width ?? 0.4, r: 1.2 });
    L.image(p, A + name, x + w / 2 - (x0 + bw / 2) * s, y + h / 2 - (y0 + bh / 2) * s, pxw * s, { pxw, pxh: pxw });
  };

  // three past-flight frames, fanned, each with its labelled box
  const flights = (p, x, y, w, dx, dy) => {
    const h = w * 360 / 640, s = w / 640;
    for (let k = 2; k >= 0; k--) {
      const X = x + dx * k, Y = y + dy * (2 - k);
      L.image(p, A + `flight${k}.jpg`, X, Y, w, { pxw: 640, pxh: 360 });
      border(p, X, Y, w, h, '#ffffff', 0.8);
      const [bx0, by0, bx1, by1] = art.flights[k].box;
      L.rect(p, X + bx0 * s - 0.8, Y + by0 * s - 0.8, (bx1 - bx0) * s + 1.6, (by1 - by0) * s + 1.6, { stroke: '#ffffff', width: 0.7, fill: 'none' });
    }
    return { w: w + 2 * dx, h: h + 2 * dy };
  };
  // the five reference crops in a grid with an ellipsis cell
  const refs = (p, x, y, w, cols, gap) => {
    const h = w * prep.ref_h / prep.ref_w;
    for (let i = 0; i < 5; i++) {
      const X = x + (i % cols) * (w + gap), Y = y + Math.floor(i / cols) * (h + gap);
      L.image(p, A + `ref${i}.png`, X, Y, w, { pxw: prep.ref_w, pxh: prep.ref_h });
      border(p, X, Y, w, h, K.mid, 0.4);
    }
    const X = x + (5 % cols) * (w + gap), Y = y + Math.floor(5 / cols) * (h + gap);
    for (let i = 0; i < 3; i++) L.circle(p, X + w / 2 + (i - 1) * 5, Y + h / 2, 1.1, { fill: K.mid });
    return { w: cols * w + (cols - 1) * gap, h: Math.ceil(6 / cols) * (h + gap) - gap };
  };

  const cropImg = (p, x, y, s) => L.image(p, A + 'crop.png', x, y, s, { pxw: 512, pxh: 512 });
  const crop = (p, x, y, s) => { cropImg(p, x, y, s); border(p, x, y, s, s, K.crop, 1.4); };
  const mask = (p, x, y, s) => {
    L.rect(p, x, y, s, s, { fill: K.dark });
    L.path(p, dPoly(art.crop.mask_contour, x, y, s / 512), { fill: K.maskFill });
    border(p, x, y, s, s, K.mask, 1.4);
  };
  // mask, rendered model at the tracked pose, its outline, and an illustrative displaced start outline
  const compare = (p, x, y, s, o = {}) => {
    const k = s / 512;
    L.rect(p, x, y, s, s, { fill: K.dark });
    L.path(p, dPoly(art.crop.mask_contour, x, y, k), { fill: K.maskFill });
    L.image(p, A + 'render.png', x, y, s, { pxw: 512, pxh: 512 }).setAttribute('opacity', 0.8);
    // start outline: the aligned outline rotated and shifted by hand (illustrative)
    const cx = 280, cy = 230, a = -17 * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), tx = -52, ty = 34;
    const start = art.crop.render_contour.filter((P) => P.length > 20).map((P) => P.map(([u, v]) => [cx + (u - cx) * ca - (v - cy) * sa + tx, cy + (u - cx) * sa + (v - cy) * ca + ty]));
    L.path(p, dPoly(start, x, y, k), { stroke: K.model, width: 0.7, dash: '2 1.5', fill: 'none', opacity: 0.95 });
    L.path(p, dPoly(art.crop.render_contour, x, y, k), { stroke: K.model, width: 1.1, fill: 'none' });
    border(p, x, y, s, s, K.model, 1.4);
    return { start };
  };
  const pose = (p, x, y, s) => {
    const k = s / 512, P = art.crop.axes.map(([u, v]) => [x + u * k, y + v * k]);
    const cp = L.clipPath(p, `M${x},${y} h${s} v${s} h${-s} Z`);
    cropImg(p, x, y, s);
    const g = L.group(p, { clip: cp });
    L.path(g, dPoly(art.crop.render_contour, x, y, k), { stroke: '#ffffff', width: 2.0, fill: 'none', opacity: 0.85 });
    L.path(g, dPoly(art.crop.render_contour, x, y, k), { stroke: K.model, width: 1.1, fill: 'none' });
    ['#E0312B', '#2FAE4A', '#2F6BE0'].forEach((c, i) => {
      L.line(g, P[0], P[i + 1], { stroke: '#ffffff', width: 2.2, cap: 'round' });
      L.arrow(g, P[0], P[i + 1], { stroke: c, width: 1.2, head: 4, headWidth: 1.9 });
    });
    L.circle(g, P[0][0], P[0][1], 1.3, { fill: '#ffffff', stroke: K.ink, width: 0.4 });
    border(p, x, y, s, s, K.model, 1.4);
  };
  // the crop with the detector's 3D box (8 projected corners + centre)
  const yolo = (p, x, y, s) => {
    const k = s / 512, P = art.crop.yolo.map(([u, v]) => [x + u * k, y + v * k]);
    cropImg(p, x, y, s);
    for (let i = 1; i <= 8; i++) for (let j = i + 1; j <= 8; j++) if ([1, 2, 4].includes((i - 1) ^ (j - 1))) {
      L.line(p, P[i], P[j], { stroke: '#ffffff', width: 1.5, opacity: 0.8 });
    }
    for (let i = 1; i <= 8; i++) for (let j = i + 1; j <= 8; j++) if ([1, 2, 4].includes((i - 1) ^ (j - 1))) {
      L.line(p, P[i], P[j], { stroke: K.det, width: 0.8 });
    }
    P.forEach((q) => L.circle(p, q[0], q[1], 1.1, { fill: K.det, stroke: '#ffffff', width: 0.35 }));
    border(p, x, y, s, s, K.det, 1.2);
  };
  // camera frame with the crop footprint; returns the footprint's bounding box in p coordinates
  const frame = (p, x, y, w) => {
    const k = w / art.frame.w, h = art.frame.h * k, fp = art.frame.footprint;
    L.image(p, A + 'frame.jpg', x, y, w, { pxw: art.frame.w, pxh: art.frame.h });
    border(p, x, y, w, h, K.mid, 0.4);
    L.path(p, dPoly([fp], x, y, k), { stroke: '#ffffff', width: 2.0, fill: 'none', opacity: 0.8 });
    L.path(p, dPoly([fp], x, y, k), { stroke: K.crop, width: 1.1, fill: 'none' });
    const xs = fp.map((q) => q[0]), ys = fp.map((q) => q[1]);
    const top = fp.reduce((a, b) => (b[0] - b[1] > a[0] - a[1] ? b : a)), bot = fp.reduce((a, b) => (b[0] + b[1] > a[0] + a[1] ? b : a));
    return { h, tr: [x + top[0] * k, y + top[1] * k], br: [x + bot[0] * k, y + bot[1] * k],
      c: [x + (Math.min(...xs) + Math.max(...xs)) / 2 * k, y + (Math.min(...ys) + Math.max(...ys)) / 2 * k], top: y + Math.min(...ys) * k };
  };
  // when the detector runs: a schematic frame strip with its three triggers
  const schedule = (p, x0, x1, y, o = {}) => {
    const per = (x1 - x0 - 8) / 2.35, xa = x0 + 4, xb = xa + per, xc = xa + 2 * per, xi = xa + 1.52 * per;
    L.line(p, [x0, y], [x1 - 3, y], { stroke: K.mid, width: 0.6 });
    for (let i = 0; i < 3; i++) L.circle(p, x1 - 1.6 + i * 2.4, y, 0.55, { fill: K.mid });
    for (let t = xa; t < x1 - 4; t += per / 10) L.line(p, [t, y - 1.5], [t, y + 1.5], { stroke: K.mid, width: 0.4 });
    for (const t of [xa, xb, xc]) L.circle(p, t, y, 2.3, { fill: K.det, stroke: '#ffffff', width: 0.5 });
    L.path(p, `M${xi},${y - 2.9} L${xi + 2.9},${y} L${xi},${y + 2.9} L${xi - 2.9},${y} Z`, { fill: '#ffffff', stroke: K.det, width: 1.0 });
    return { xa, xb, xc, xi };
  };
  return { photo, cut, flights, refs, crop, mask, compare, pose, yolo, frame, schedule, border };
}

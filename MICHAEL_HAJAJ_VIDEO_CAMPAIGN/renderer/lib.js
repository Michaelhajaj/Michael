// Shared materials and building parts (metres, true proportions).
import * as THREE from 'three';

export const GOLD = 0xc6a45c, BG = 0x111820;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (p, a, b) => ease((p - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;

let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const reseed = s => { seed = s; };

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const speckle = (base, n, cols, size = 2) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(rnd() * w, rnd() * h, size, size); }
};

export const std = (color, roughness = .85, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

let M;
export function mats() {
  if (M) return M;
  const paper = canvasTex(256, 256, speckle('#ffffff', 2600, ['#eeeeea', '#f6f6f2']));
  const wool = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#c9ab55'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * w, y = rnd() * h, a = rnd() * 6.28, l = 4 + rnd() * 14;
      g.strokeStyle = ['#e6cd7c', '#a8893a', '#d8bd66', '#8f742f'][i % 4]; g.lineWidth = 1 + rnd();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  });
  const wood = canvasTex(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = `hsl(28,28%,${30 + rnd() * 10}%)`; g.fillRect(i * w / 8, 0, w / 8, h);
      g.strokeStyle = 'rgba(40,24,12,.25)';
      for (let k = 0; k < 14; k++) { const x = i * w / 8 + rnd() * w / 8; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, h / 3, x - 6, 2 * h / 3, x, h); g.stroke(); }
      g.fillStyle = 'rgba(20,12,6,.6)'; g.fillRect(i * w / 8, 0, 2, h); g.fillRect(i * w / 8, rnd() * h, w / 8, 2);
    }
  }, [2, 2]);
  const concrete = canvasTex(512, 512, speckle('#8d8f8e', 9000, ['#7d8080', '#999b9a', '#868887'], 3), [2, 2]);
  const block = canvasTex(256, 128, speckle('#a7a49d', 2200, ['#8f8c86', '#b8b5ae', '#99968f'], 3));
  M = {
    board: std(0xf1efea, .92, 0, { map: paper }),
    boardGreen: std(0xa9cdb0, .9, 0, { map: paper }),
    core: std(0xc9c7c1, .95),
    paint: std(0xeeebe5, .95, 0, { map: paper }),
    metal: std(0xd6dde4, .28, .8, { envMapIntensity: 2 }),
    screw: std(0x2b2d30, .35, .8),
    wool: std(0xffffff, 1, 0, { map: wool, bumpMap: wool, bumpScale: 3 }),
    wood: std(0xffffff, .6, 0, { map: wood }),
    concrete: std(0xffffff, .95, 0, { map: concrete }),
    block: std(0xffffff, .95, 0, { map: block, bumpMap: block, bumpScale: 2 }),
    mortar: std(0x77746f, 1),
    compound: std(0xdedbd3, 1),
    tape: std(0xd8ceb4, 1),
    gold: std(GOLD, .35, .75),
    red: std(0xd9463b, .5, 0, { emissive: 0x6a120c }),
    fabric: std(0x4d5b68, 1),
    fabricL: std(0xb8ad9d, 1),
    dark: std(0x23292f, .6, .2),
    walnut: std(0x4a3527, .55),
    glass: std(0x9fc4de, .05, .1, { transparent: true, opacity: .35, emissive: 0x39546b }),
    membrane: std(0x2f6fb0, .55),
    seal: std(0x1d2024, .95),
    conduitPower: std(0x2e9b4f, .45),
    conduitData: std(0x2f74c0, .45),
    waterCold: std(0x35b6e0, .35),
    waterHot: std(0xd5453a, .35),
    sleeve: std(0x8c9297, .4),
    tile: std(0xd9dcda, .18, .05),
    grout: std(0x8b8f8e, 1),
  };
  return M;
}

export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function cyl(r1, r2, h, mat, x = 0, y = 0, z = 0, parent, sides = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, sides), mat);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent && parent.add(g); return g; };

// Vertical C stud: web with service holes (x = const), two flanges with return lips.
export function stud(h, depth = .07) {
  const g = new THREE.Group(), m = mats().metal, t = .0035, fl = .045;
  const web = new THREE.Shape();
  web.moveTo(-depth / 2, 0); web.lineTo(depth / 2, 0); web.lineTo(depth / 2, h); web.lineTo(-depth / 2, h); web.closePath();
  for (const y of [.45, h / 2, h - .45]) {
    if (y < .2 || y > h - .2) continue;
    const hole = new THREE.Path(); hole.absellipse(0, y, depth * .24, .07, 0, Math.PI * 2, true); web.holes.push(hole);
  }
  const wg = new THREE.ExtrudeGeometry(web, { depth: t, bevelEnabled: false });
  const w = new THREE.Mesh(wg, m); w.rotation.y = Math.PI / 2; w.position.x = -fl / 2; w.castShadow = w.receiveShadow = true; g.add(w);
  for (const s of [-1, 1]) {
    box(fl, h, t, m, 0, h / 2, s * depth / 2, g);
    box(t, h, .008, m, fl / 2, h / 2, s * (depth / 2 - .004), g);
    box(.002, h, .001, mats().core, -.006, h / 2, s * (depth / 2 + .0019), g); // flange knurl line
  }
  return g;
}
// Horizontal U track along x.
export function track(len, depth = .072, flip = false) {
  const g = new THREE.Group(), m = mats().metal, t = .004, up = flip ? -1 : 1;
  box(len, t, depth, m, 0, 0, 0, g);
  for (const s of [-1, 1]) box(len, .04, t, m, 0, up * .02, s * depth / 2, g);
  return g;
}
export function screw(parent, x, y, z, dir = 1, r = .0085) {
  const g = group(parent, x, y, z);
  const head = cyl(r, r, .004, mats().screw, 0, 0, 0, g, 16); head.rotation.x = Math.PI / 2;
  box(r * 1.3, r * .28, .002, mats().metal, 0, 0, dir * .003, g);
  box(r * .28, r * 1.3, .002, mats().metal, 0, 0, dir * .003, g);
  return g;
}
export function board(w, h, mat, t = .0125) {
  const c = mats().core;
  return box(w, h, t, [c, c, c, c, mat, mat]);
}

/* Partition wall. Returns named parts so each scene can animate them.
   studs every 0.6 m, 1.2 m boards with joints landing on studs. */
export function partition(parent, o = {}) {
  const { W = 2.4, H = 2.7, depth = .07, spacing = .6, mat = mats().board, frontMat = mat } = o;
  const root = group(parent), P = { root, studs: [], front: [], back: [], wool: [], screws: [], tapes: [], W, H, depth };
  P.bottom = track(W, depth + .002); P.bottom.position.y = .002; root.add(P.bottom);
  P.top = track(W, depth + .002, true); P.top.position.y = H - .002; root.add(P.top);
  // acoustic sealing strip under and over the tracks and behind the end studs
  box(W, .006, depth + .012, mats().seal, 0, -.004, 0, root);
  box(W, .006, depth + .012, mats().seal, 0, H + .004, 0, root);
  for (const s of [-1, 1]) box(.006, H, depth + .012, mats().seal, s * (W / 2 + .003), H / 2, 0, root);
  // track anchors: first within 10 cm of the end, then at most every 60 cm
  P.anchors = [];
  const na = Math.ceil((W - .16) / .6);
  for (let i = 0; i <= na; i++) P.anchors.push(cyl(.012, .012, .006, mats().screw, -W / 2 + .08 + i * (W - .16) / na, .008, .012, P.bottom.parent, 12));
  const n = Math.round(W / spacing);
  for (let i = 0; i <= n; i++) {
    const x = -W / 2 + i * W / n, s = stud(H - .012, depth);
    s.position.set(clamp(x, -W / 2 + .025, W / 2 - .025), .006, 0);
    if (i === n) s.rotation.y = Math.PI;
    root.add(s); P.studs.push(s);
  }
  for (let i = 0; i < n; i++) {
    const g = group(root, -W / 2 + (i + .5) * W / n, H / 2, 0);
    const wool = box(W / n - .022, H - .05, depth - .012, mats().wool, 0, 0, 0, g); P.wool.push(g); g.userData.mesh = wool;
  }
  // boards: joints land on studs and are staggered 60 cm between the two faces
  const nb = Math.max(1, Math.round(W / 1.2)), bw = W / nb, zf = depth / 2 + .0085;
  const frontW = Array(nb).fill(bw), backW = W >= 1.8 ? [bw / 2, ...Array(nb - 1).fill(bw), bw / 2] : [bw / 2, bw / 2];
  for (const [list, s, bm, widths] of [[P.front, 1, frontMat, frontW], [P.back, -1, mat, backW]]) {
    let left = -W / 2;
    for (const w of widths) {
      const g = group(root, left + w / 2, H / 2, s * zf);
      const b = board(w - .003, H - .018, bm); b.position.y = .006; g.add(b); list.push(g); g.userData.x0 = g.position.x;
      // screws: 25 cm along board edges, 30 cm on the field stud, at least 10 mm from the edge
      const xs = [-w / 2 + .015, w / 2 - .015]; if (w > .9) xs.splice(1, 0, 0);
      for (const sx of xs) for (let y = -H / 2 + .12; y < H / 2 - .04; y += sx === 0 ? .3 : .25) {
        const sc = screw(g, sx, y, s * .0065, s);
        P.screws.push(sc); sc.userData = { side: s, z: sc.position.z };
      }
      left += w;
    }
  }
  for (let i = 1; i < nb; i++) {
    const x = -W / 2 + i * bw;
    const tape = box(.055, H - .01, .0015, mats().tape, x, H / 2, depth / 2 + .0158, root);
    const mud = box(.2, H - .01, .001, mats().compound, x, H / 2, depth / 2 + .017, root);
    P.tapes.push([tape, mud]);
  }
  return P;
}
export const show = (arr, v) => arr.forEach(o => { o.visible = v; });
export const growY = (o, k, h) => { o.visible = k > .001; o.scale.y = Math.max(k, .001); };

export function skirting(parent, W, z, x = 0) { box(W, .08, .014, std(0xf6f4ef, .6), x, .04, z, parent); }

export function glowTex(inner = 'rgba(255,214,150,1)') {
  return canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, inner); r.addColorStop(.45, inner.replace(/,1\)$/, ',.3)')); r.addColorStop(1, inner.replace(/,1\)$/, ',0)'));
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  });
}
export function glow(parent, x, y, z, w, h, opacity = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
    map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity, toneMapped: false }));
  m.position.set(x, y, z); parent.add(m); return m;
}
export function tube(parent, pts, mat, r) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .12);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 140, r, 12), mat); m.castShadow = true; parent.add(m); return m;
}
export const drawTube = (m, k) => { m.visible = k > .001; m.geometry.setDrawRange(0, Math.floor(m.geometry.index.count * k / 6) * 6); };
/* short rigid sleeve where a pipe passes through a steel stud */
export function sleeve(parent, x, y, z, r = .024) {
  const m = cyl(r, r, .075, mats().sleeve, x, y, z, parent, 16); m.rotation.z = Math.PI / 2; return m;
}
export function gauge(parent, x, y, z) {
  const g = group(parent, x, y, z);
  const body = cyl(.07, .07, .035, mats().metal, 0, 0, 0, g, 32); body.rotation.x = Math.PI / 2;
  const face = cyl(.058, .058, .004, std(0xf5f5f2, .6), 0, 0, .02, g, 32); face.rotation.x = Math.PI / 2;
  for (let i = 0; i <= 8; i++) { const a = 2.36 - i * .59; box(.004, .012, .002, mats().screw, Math.cos(a) * .047, Math.sin(a) * .047, .024, g).rotation.z = a - Math.PI / 2; }
  const pivot = group(g, 0, 0, .027); box(.005, .048, .003, mats().red, 0, .018, 0, pivot);
  cyl(.014, .014, .06, mats().metal, 0, -.085, 0, g);
  return { g, set: k => { pivot.rotation.z = 2.36 - k * 3.5; } };
}
export { canvasTex, THREE };

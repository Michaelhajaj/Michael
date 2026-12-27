// The 30 scenes. Each builder fills S.scene and returns {update(p,t), labels}.
import { THREE, GOLD, mats, std, box, cyl, group, stud, track, screw, board, partition, show, growY, skirting,
  glow, canvasTex, rnd, seg, lerp, clamp, ease, tube, drawTube, sleeve, gauge } from './lib.js';
import * as R from './rooms.js';

const L = (text, at, from = .2, dx = 0, dy = -90, to, color) => ({ text, at, from, dx, dy, to, color });

/* ---------------- shared set pieces ---------------- */
function finishedWall(scene, W = 2.4, H = 2.7) {
  const g = group(scene);
  box(W, H, .095, mats().paint, 0, H / 2, 0, g);
  skirting(g, W, .054);
  return g;
}
function roomAround(S, W = 2.4) {
  R.floor(S.scene, 6, 3.4, mats().wood, 0, .9);
  const g = finishedWall(S.scene, W);
  R.plant(S.scene, -W / 2 - .15, .55, 1.15); R.lamp(S.scene, W / 2 + .12, .5);
  const bench = R.table(S.scene, .25, .42, 1.1, .34, .42); box(.18, .22, .18, mats().gold, -.3, .555, 0, bench);
  cyl(.07, .09, .26, std(0x2f3a45, .5), .28, .575, 0, bench);
  return g;
}
function labelsFrame(W, H) {
  return [L('ניצב', [-W / 2 + .6, H * .72, .05], .25, -150, -130), L('מסלול עליון', [.35, H, .04], .4, 120, -110),
    L('מסלול תחתון', [.6, 0, .05], .55, 90, 120)];
}

/* sound waves: arcs from a source, bright before the wall and weak after it */
function waves(scene, src, wallX, through, n = 7) {
  const arcs = [];
  const mk = (side, op) => {
    const plane = side < 0 ? new THREE.Plane(new THREE.Vector3(-1, 0, 0), wallX - .06) : new THREE.Plane(new THREE.Vector3(1, 0, 0), -(wallX + .06));
    const m = new THREE.MeshBasicMaterial({ color: 0xf0c869, transparent: true, opacity: op, depthWrite: false, depthTest: false,
      side: THREE.DoubleSide, clippingPlanes: [plane], toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(.965, 1, 64, 1, -Math.PI * .27, Math.PI * .54), m);
    mesh.position.set(...src); mesh.renderOrder = 5; scene.add(mesh); return mesh;
  };
  for (let i = 0; i < n; i++) arcs.push([mk(-1, 1), mk(1, 1)]);
  return (t, strength = through) => arcs.forEach(([a, b], i) => {
    const k = (t * .42 + i / n) % 1, r = .12 + k * 2.5, fade = 1 - k * .7;
    a.scale.setScalar(r); b.scale.setScalar(r);
    a.material.opacity = .95 * fade; b.material.opacity = strength * fade;
  });
}
/* two adjacent rooms seen as a cut model; the dividing wall is shown in section */
function twoRooms(S, opt = {}) {
  const sc = S.scene, H = 2.3, wallT = opt.T || .14;
  R.floor(sc, 4.2, 1.9, mats().wood);
  box(4.2, H, .08, std(0x6f7b86, .95), 0, H / 2, -.99, sc);
  for (const s of [-1, 1]) box(.08, H, 1.9, std(0x596570, .95), s * 2.14, H / 2, 0, sc);
  const wall = group(sc);
  return { wall, H, wallT };
}
function solidSection(wall, H, T) {
  box(T, H, 1.9, mats().paint, 0, H / 2, 0, wall);
  box(T + .004, H, .03, mats().core, 0, H / 2, .95, wall);
}
function layeredSection(wall, H, T, withWool = true) {
  const bt = .05, wool = [];
  for (const s of [-1, 1]) box(bt, H, 1.9, mats().board, s * (T / 2 - bt / 2), H / 2, 0, wall);
  for (let z = -.85; z <= .5; z += .6) { const g = stud(H, T - 2 * bt); g.rotation.y = Math.PI / 2; g.position.set(0, 0, z); wall.add(g); }
  for (const y of [.006, H - .006]) box(T - 2 * bt + .012, .024, 1.9, mats().seal, 0, y, 0, wall);
  if (withWool) for (let i = 0; i < 3; i++) wool.push(box(T - 2 * bt - .02, H - .08, .56, mats().wool, 0, H / 2, -.55 + i * .6 + (i === 2 ? .015 : 0), wall));
  return wool;
}

/* ceiling living room */
function livingRoom(S, o = {}) {
  const sc = S.scene, H = 2.75, W = 3.9, D = 4.2;
  R.floor(sc, W + .2, D + 1.8, mats().wood, 0, .9);
  const wallM = std(0xd9d4cb, .95);
  box(W, H, .08, wallM, 0, H / 2, -D / 2, sc);
  for (const s of [-1, 1]) box(.08, H, D + 1.6, wallM, s * (W / 2 + .04), H / 2, .75, sc);
  R.sofa(sc, -.35, -1.5); R.table(sc, -.25, -.45, 1.05, .55, .38);
  box(2.6, .012, 1.9, std(0x8f8a82, 1), -.2, .008, -.8, sc);
  R.windowUnit(sc, .85, 1.4, -D / 2 + .06, 1.3, 1.5); R.plant(sc, 1.6, -1.7, 1.25); R.lamp(sc, -1.65, -1.75);
  R.frameArt(sc, -.75, 1.65, -D / 2 + .06, .75, .95);
  if (o.curtain !== false) for (let i = 0; i < 9; i++) cyl(.045, .05, 2.42, std(0x9d9385, 1), 1.55 + (i % 2) * .02 - .02 + i * .045, 1.21, -1.98, sc, 10);
  S.hemi.groundColor.set(0x948a7d); S.sun.intensity = 1.15; S.sun.position.set(.8, 1.9, 6); S.sun.castShadow = true;
  S.scene.children.filter(c => c.isGridHelper).forEach(c => (c.visible = false));
  return { H, W, D };
}
function flatCeiling(sc, { W, D, H }, mat) {
  const m = box(W, .06, D, mat || std(0xeeebe5, .95, 0, { emissive: 0x2a2825 }), 0, H + .03, 0, sc); m.castShadow = false; return m;
}
function frameGrid(sc, { W, D, H }) {
  const y = H - .27, mt = mats().metal, parts = { hang: [], main: [], cross: [], per: [], power: [] };
  flatCeiling(sc, { W, D, H }, mats().concrete);
  for (const s of [-1, 1]) {
    parts.per.push(box(.035, .05, D - .1, mt, s * (W / 2 - .03), y, 0, sc));
    parts.per.push(box(W - .1, .05, .035, mt, 0, y, s * (D / 2 - .06), sc));
  }
  const xs = [0, 1, 2, 3, 4, 5].map(i => -1.86 + i * .744);             // carriers <= 90 cm apart
  for (const x of xs) parts.main.push(box(.047, .027, D - .14, mt, x, y + .044, 0, sc));
  for (let i = 0; i <= 9; i++) parts.cross.push(box(W - .1, .027, .047, mt, 0, y + .012, -1.98 + i * .44, sc)); // board profiles <= 50 cm
  for (const x of xs) for (let i = 0; i <= 5; i++) {                    // hangers <= 90 cm, first 20 cm from the wall
    const g = group(sc, x, H, -1.9 + i * .76); cyl(.006, .006, .21, mt, 0, -.105, 0, g, 8); box(.05, .05, .012, mt, 0, -.19, 0, g);
    cyl(.016, .016, .012, mats().screw, 0, -.008, 0, g, 10); parts.hang.push(g);
  }
  for (const [x, z] of [[-1.67, -.2], [1.67, -.2], [-1.67, .85]])
    parts.power.push(tube(sc, [[0, H - .05, -1.2], [x * .5, H - .06, z * .6 - .4], [x, H - .07, z], [x, H - .24, z]], mats().conduitPower, .012));
  parts.box = box(.11, .11, .05, mats().dark, 0, H - .04, -1.2, sc);
  return parts;
}
function hatch(sc, x, y, z) {
  const g = group(sc, x, y, z), m = std(0xb9b4aa, .7);
  for (const s of [-1, 1]) { box(.32, .008, .012, m, 0, 0, s * .155, g); box(.012, .008, .32, m, s * .155, 0, 0, g); }
  box(.04, .01, .04, mats().metal, .12, 0, 0, g);
  return g;
}
const led = () => new THREE.MeshBasicMaterial({ color: 0xffd49a, toneMapped: false });
function area(sc, color, w, h, pos, lookAt, i) {
  const l = new THREE.RectAreaLight(color, i, w, h); l.position.set(...pos); l.lookAt(...lookAt); sc.add(l); return l;
}
/* floating tray with hidden LED cove */
function floatingTray(sc, { H }) {
  const g = group(sc), white = std(0xf3f0ea, .9, 0, { emissive: 0x2c2a27 }), y = H - .2, w = 2.7, d = 2.7;
  box(w, .06, d, white, 0, y, 0, g).castShadow = false;
  const strips = [], halos = [];
  for (const s of [-1, 1]) {
    strips.push(box(.025, .02, d - .06, led(), s * (w / 2 - .02), y + .045, 0, g), box(w - .06, .02, .025, led(), 0, y + .045, s * (d / 2 - .02), g));
    const a = glow(g, s * (w / 2 + .03), H - .06, 0, d + .6, .55, .95); a.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    const b = glow(g, 0, H - .06, s * (d / 2 + .03), w + .6, .55, .95); b.rotation.x = Math.PI / 2;
    halos.push(a, b);
  }
  const lights = [-1, 1].flatMap(s => [area(sc, 0xffc98a, .06, d, [s * (w / 2 + .03), y + .04, 0], [s * (w / 2 + .5), H + 1, 0], 14),
    area(sc, 0xffc98a, w, .06, [0, y + .04, s * (d / 2 + .03)], [0, H + 1, s * (d / 2 + .5)], 14)]);
  const set = k => { strips.forEach(x => (x.visible = k > .02)); halos.forEach(x => (x.material.opacity = .95 * k)); lights.forEach(x => (x.intensity = 14 * k)); };
  return { g, set };
}
function soffits(sc, { W, D, H }) {
  const white = std(0xf0ede7, .92, 0, { emissive: 0x242220 }), list = [];
  for (const s of [-1, 1]) list.push(box(.45, .26, D, white, s * (W / 2 - .225), H - .13, 0, sc));
  list.push(box(W - .9, .26, .3, white, 0, H - .13, -D / 2 + .5, sc));
  list.forEach(m => (m.castShadow = false));
  return list;
}
function spots(sc, { W, H }) {
  const lamps = [], lights = [];
  for (const x of [-1, 1]) for (const z of [-1.25, -.2, .85]) {
    const px = x * (W / 2 - .23);
    lamps.push(cyl(.05, .05, .012, led(), px, H - .265, z, sc), glow(sc, px, H - .275, z, .36, .36, .9));
    lamps[lamps.length - 1].rotation.x = Math.PI / 2;
  }
  for (const [x, z] of [[-1.4, -.9], [1.4, -.9], [-1.4, .7], [1.4, .7]]) {
    const l = new THREE.PointLight(0xffd29c, 1.6, 4.5, 1.6); l.position.set(x, H - .42, z); sc.add(l); lights.push(l);
  }
  return k => { lamps.forEach(m => (m.visible = k > .05)); lights.forEach(l => (l.intensity = 1.6 * k)); };
}
const dim = (S, k) => { S.hemi.intensity = .55 * k; S.sun.intensity = 1.15 * k; S.scene.environmentIntensity = .34 * k; };

/* block wall with staggered joints */
function blockWall(parent, W, H, cx = 0) {
  const g = group(parent, cx, 0, 0), bw = .4, bh = .2, list = [];
  for (let r = 0; r < Math.round(H / bh); r++) {
    let x = -W / 2; const first = r % 2 ? bw / 2 : bw;
    for (let i = 0; x < W / 2 - .01; i++) {
      const w = Math.min(i === 0 ? first : bw, W / 2 - x);
      const b = box(w - .012, bh - .014, .1, mats().block, x + w / 2, r * bh + bh / 2, 0, g);
      const mortar = box(w, .016, .094, mats().mortar, x + w / 2, r * bh + .004, 0, g);
      list.push({ b, mortar, y: b.position.y }); x += w;
    }
  }
  return { g, set: k => list.forEach((o, i) => {
    const u = clamp(k * (list.length + 6) - i, 0, 6) / 6;
    o.b.visible = o.mortar.visible = u > 0; o.b.position.y = o.y + (1 - ease(u)) * .45;
  }) };
}
const vline = (sc, x, h) => box(.014, h, .014, mats().gold, x, h / 2, .12, sc);

/* red warning ring + crack */
function ring(parent, x, y, z, r = .045) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * .14, 8, 36), new THREE.MeshBasicMaterial({ color: 0xff5347, toneMapped: false }));
  m.position.set(x, y, z); parent.add(m); return m;
}
function crack(parent, x0, y0, z) {
  const segs = []; const m = std(0x3b3733, 1);
  const run = (x, y, n, drift) => {
    for (let i = 0; i < n; i++) {
      const nx = x + (rnd() - .5 + drift) * .09, ny = y - .045 - rnd() * .05, len = Math.hypot(nx - x, ny - y);
      const s = box(.0065 * (1 - i / n * .65), len * 1.08, .002, m, (x + nx) / 2, (y + ny) / 2, z, parent);
      s.rotation.z = Math.atan2(nx - x, -(ny - y)); segs.push([s, i / n]);
      if (i === 7 && drift < 0) run(nx, ny, 9, .45);
      x = nx; y = ny;
    }
  };
  run(x0, y0, 24, -.02);
  return k => segs.forEach(([s, u]) => (s.visible = u < k));
}

/* ---------------- 01: what hides inside a drywall ---------------- */
const V1 = {
  v1s1(S) { roomAround(S); return {}; },
  v1s2(S) {
    R.floor(S.scene, 5, 3, mats().concrete);
    const P = partition(S.scene); show(P.tapes.flat(), false); show(P.wool, false);
    return { update(p) {
      const k = seg(p, .08, .7);
      P.front.forEach(g => (g.position.z = .044 + k * .85)); P.back.forEach(g => (g.position.z = -.044 - k * .85));
    }, labels: [L('לוח גבס', [-.75, 2.35, .9], .55, -80, -110), L('שלד מתכת', [.62, 1.9, 0], .62, 190, -60), L('לוח גבס', [.9, .55, -.89], .68, 80, 110)] };
  },
  v1s3(S) {
    R.floor(S.scene, 5, 3, mats().concrete);
    const P = partition(S.scene); show([...P.front, ...P.back, ...P.wool, ...P.tapes.flat()], false);
    return { update(p) {
      P.bottom.scale.x = P.top.scale.x = Math.max(.001, seg(p, 0, .16));
      P.top.visible = p > .05;
      P.studs.forEach((s, i) => growY(s, seg(p, .1 + i * .055, .28 + i * .055), 2.7));
    }, labels: [L('ניצב C', [-.6, 2.0, .04], .42, -120, -90), L('מסלול U', [.5, 2.7, .04], .5, 100, -100),
      L('פס איטום ועיגון', [.52, .01, .05], .58, 60, 140), L('מרווח 60 ס"מ', [.3, 1.0, .05], .66, 0, 40, 1.01, 'white')] };
  },
  v1s4(S) {
    R.floor(S.scene, 5, 3, mats().concrete);
    const P = partition(S.scene); show([...P.front, ...P.tapes.flat()], false);
    return { update(p) {
      P.wool.forEach((g, i) => { const k = seg(p, .08 + i * .14, .34 + i * .14); g.visible = k > 0; g.position.z = lerp(1.1, 0, k); });
    }, labels: [L('צמר מינרלי', [.3, 1.75, .04], .6, 120, -190), L('לוח גבס אחורי', [-.9, .7, -.03], .2, -40, 330)] };
  },
  v1s5(S) {
    R.floor(S.scene, 5, 3, mats().concrete);
    const P = partition(S.scene);
    const n = P.screws.length;
    return { update(p) {
      P.front.forEach((g, i) => { const k = seg(p, .02 + i * .1, .26 + i * .1); g.position.z = lerp(1.1, .0435, k); g.position.x = g.userData.x0 + (1 - k) * (i ? .5 : -.5); g.visible = k > 0; });
      P.screws.forEach((s, i) => { if (s.userData.side < 0) return; const k = seg(p, .32 + (i % 27) / 27 * .36, .38 + (i % 27) / 27 * .36);
        s.visible = k > 0; s.position.z = s.userData.z + (1 - k) * .16; s.rotation.z = k * 9; });
      P.tapes.forEach(([a, b]) => { [[a, seg(p, .72, .84)], [b, seg(p, .83, .97)]].forEach(([m, k]) => { growY(m, k); m.position.y = 2.7 * k / 2; }); });
    }, labels: [L('ברגים ייעודיים', [.62, 1.55, .06], .45, 150, -120, .74), L('סרט חיבור ומרק', [0, 1.95, .06], .78, -150, -120), L('מרווח מהרצפה', [.55, .012, .06], .66, 90, 150)] };
  },
  v1s6(S) {
    roomAround(S);
    const sweep = glow(S.scene, -1.6, 1.35, .08, .7, 3.2, 0);
    return { update(p) { sweep.position.x = lerp(-1.3, 1.3, seg(p, .15, .75)); sweep.material.opacity = .22 * Math.sin(Math.PI * seg(p, .12, .78)); } };
  },
};

/* ---------------- 02: acoustics ---------------- */
function rooms2scene(S, kind) {
  const r = twoRooms(S, { T: kind === 'layer' ? .34 : .14 });
  const sc = S.scene;
  R.person(sc, -1.45, .1); R.person(sc, 1.35, .15, std(0xc6a45c, .6));
  R.table(sc, -.8, -.45, .55, .45, .5); R.sofa(sc, 1.45, -.6, 0).scale.setScalar(.62);
  R.frameArt(sc, -1.2, 1.6, -.93, .55, .65); R.frameArt(sc, 1.2, 1.6, -.93, .55, .65);
  return r;
}
const V2 = {
  v2s1(S) {
    const { wall, H, wallT } = rooms2scene(S);
    solidSection(wall, H, wallT);
    const w = waves(S.scene, [-1.32, 1.62, .25], 0, .7);
    return { update(p, t) { w(t); }, labels: [] };
  },
  v2s2(S) {
    R.floor(S.scene, 5, 3, mats().concrete);
    const glassy = mats().board.clone(); glassy.transparent = true; glassy.depthWrite = false;
    const P = partition(S.scene, { frontMat: glassy }); show([...P.wool, ...P.tapes.flat(), ...P.screws.filter(s => s.userData.side > 0)], false);
    const fade = [];
    P.front.forEach(g => g.children.filter(c => c.isMesh).forEach(m => { m.material = m.material.map(x => { const y = x.clone(); y.transparent = true; y.depthWrite = false; fade.push(y); return y; }); }));
    return { update(p) { const k = seg(p, .15, .6); fade.forEach(m => (m.opacity = 1 - .86 * k)); P.front.forEach(g => (g.children[0].castShadow = k < .5)); },
      labels: [L('לוח גבס', [-.8, 2.2, .05], .55, -60, -130), L('שלד מתכת', [.02, 1.35, .04], .65, 130, -40)] };
  },
  v2s3(S) {
    R.floor(S.scene, 4, 3, mats().concrete);
    const g = group(S.scene, 0, 0, 0), H = 1.7, W = 1.25;
    const layer = (mat, t) => { const l = group(g); box(W, H, t, mat, 0, H / 2 + .02, 0, l); return l; };
    const a = layer(mats().board, .022), b = layer(mats().board, .022), fr = group(g), wo = layer(mats().wool, .065), c = layer(mats().board, .022);
    for (let i = 0; i < 3; i++) { const s = stud(H, .07); s.position.set(-W / 2 + .03 + i * (W - .06) / 2, .02, 0); fr.add(s); }
    const tr = track(W, .074); tr.position.y = .02; fr.add(tr); const tp = track(W, .074, true); tp.position.y = H + .02; fr.add(tp);
    box(W, .012, .09, mats().seal, 0, .008, 0, fr); box(W, .012, .09, mats().seal, 0, H + .032, 0, fr);
    for (const [l, jx] of [[a, -.3], [b, .3], [c, 0]]) box(.008, H, .026, mats().core, jx, H / 2 + .02, 0, l);
    return { update(p) {
      const k = seg(p, .08, .6);
      a.position.z = lerp(.075, .86, k); b.position.z = lerp(.05, .52, k); wo.position.z = lerp(0, .2, k); fr.position.z = lerp(0, -.14, k); c.position.z = lerp(-.05, -.52, k);
    }, labels: [L('לוח חיצוני', [.6, .3, .86], .45, -30, 170), L('לוח פנימי', [-.6, 1.72, .52], .52, -40, -190), L('בידוד', [.55, .9, .2], .59, 130, 180),
      L('ניצב ומסלול', [-.59, .5, -.14], .66, -40, 230), L('לוח אחורי', [-.6, 1.7, -.52], .73, 110, -75), L('פס איטום', [.2, .01, -.14], .8, 170, 130)] };
  },
  v2s4(S) {
    const { wall, H, wallT } = rooms2scene(S, 'layer');
    const wool = layeredSection(wall, H, wallT);
    const w = waves(S.scene, [-1.32, 1.62, .25], 0, .5);
    return { update(p, t) {
      wool.forEach((m, i) => { const k = seg(p, .08 + i * .13, .3 + i * .13); m.visible = k > 0; m.position.y = H / 2 + (1 - k) * 2.1; });
      w(t, lerp(.65, .08, seg(p, .25, .65)));
    }, labels: [L('בידוד מינרלי', [0, 2.15, .9], .55, 0, -150), L('המחשה בלבד', [1.2, .1, .95], .1, 0, 70, 1.01, 'white')] };
  },
  v2s5(S) {
    const { wall, H, wallT } = twoRooms(S);
    solidSection(wall, H, wallT);
    R.bed(S.scene, -1.3, -.15).scale.setScalar(.78);
    R.desk(S.scene, 1.15, -.5).scale.setScalar(.9);
    R.frameArt(S.scene, -1.3, 1.6, -.93, .6, .5); R.windowUnit(S.scene, 1.2, 1.65, -.93, .9, .7);
    R.plant(S.scene, -.35, -.6, .9); R.lamp(S.scene, 1.95, -.6);
    return { labels: [L('חדר שינה', [-1.1, 2.3, -.9], .25, 0, -100), L('חדר עבודה', [1.1, 2.3, -.9], .4, 0, -100)] };
  },
  v2s6(S) { roomAround(S); return {}; },
};

/* ---------------- 03: ceilings ---------------- */
const V3 = {
  v3s1(S) { const r = livingRoom(S); flatCeiling(S.scene, r); return {}; },
  v3s2(S) {
    const r = livingRoom(S), F = frameGrid(S.scene, r);
    const cover = flatCeiling(S.scene, { W: r.W, D: r.D, H: r.H - .3 });
    return { update(p) {
      const open = seg(p, .02, .2); cover.position.z = open * 5.5; cover.visible = open < .98;
      F.per.forEach(m => (m.visible = p > .2));
      F.hang.forEach((g, i) => growY(g, seg(p, .22 + i * .004, .32 + i * .004)));
      F.main.forEach((m, i) => { const k = seg(p, .38 + i * .05, .52 + i * .05); m.visible = k > 0; m.scale.z = Math.max(.001, k); });
      F.cross.forEach((m, i) => { const k = seg(p, .55 + i * .022, .66 + i * .022); m.visible = k > 0; m.scale.x = Math.max(.001, k); });
      F.box.visible = p > .76; F.power.forEach((m, i) => drawTube(m, seg(p, .76 + i * .04, .9 + i * .03)));
    }, labels: [L('מתלה', [-.37, 2.66, -.38], .42, -110, 160), L('פרופיל נושא', [.37, 2.52, -.9], .6, 90, 240), L('מסלול היקפי', [-1.9, 2.48, -1], .7, 80, 330), L('צינור חשמל כבה מאליו', [.45, 2.69, -.75], .84, 0, 420)] };
  },
  v3s3(S) {
    const r = livingRoom(S); flatCeiling(S.scene, r);
    const T = floatingTray(S.scene, r);
    return { update(p) { const k = seg(p, .05, .5); T.g.position.y = (1 - k) * -1.0; T.g.visible = p > .02; T.set(seg(p, .52, .72)); dim(S, 1 - .45 * seg(p, .5, .72)); },
      labels: [L('תקרה צפה', [0, 2.55, .6], .5, -120, 200), L('תאורה נסתרת', [1.36, 2.6, -.4], .7, -100, 330)] };
  },
  v3s4(S) {
    const r = livingRoom(S); flatCeiling(S.scene, r);
    const list = soffits(S.scene, r), y = list.map(m => m.position.y);
    return { update(p) { list.forEach((m, i) => { const k = seg(p, .06 + i * .16, .36 + i * .16); m.visible = k > 0; m.position.y = y[i] - (1 - k) * .9; }); },
      labels: [L('סינר גבס', [-1.5, 2.49, .2], .4, 90, 230), L('הנמכה', [1.5, 2.49, -.4], .52, -80, 200), L('נישה לווילון', [.6, 2.62, -1.9], .68, -120, 330)] };
  },
  v3s5(S) {
    const r = livingRoom(S); flatCeiling(S.scene, r);
    const T = floatingTray(S.scene, r); soffits(S.scene, r); const sp = spots(S.scene, r);
    hatch(S.scene, -1.72, r.H - .264, -.72);
    return { labels: [L('פתח ביקורת לדרייבר', [-1.72, 2.48, -.72], .55, 190, 260)], update(p) { const on = seg(p, .18, .4); T.set(on); sp(seg(p, .34, .55)); dim(S, .42 + .28 * seg(p, .3, .6)); } };
  },
  v3s6(S) {
    const r = livingRoom(S); flatCeiling(S.scene, r);
    const T = floatingTray(S.scene, r); soffits(S.scene, r); const sp = spots(S.scene, r);
    T.set(1); sp(1); dim(S, .78); S.hemi.color.set(0xffead2);
    return {};
  },
};

/* ---------------- 04: drywall or block ---------------- */
function pair(S) {
  R.floor(S.scene, 5, 2.4, mats().concrete);
  const b = blockWall(S.scene, 1.2, 2.6, -.72); b.set(1);
  const P = partition(S.scene, { W: 1.2, H: 2.6 }); P.root.position.x = .72;
  show([...P.wool, ...P.screws, ...P.tapes.flat()], false);
  return { b, P };
}
function services(root) {
  const conduit = [
    tube(root, [[1.2, .42, 0], [.62, .42, 0], [.42, .5, .012], [.36, .8, .02], [.36, 1.1, .03]], mats().conduitPower, .014),
    tube(root, [[1.2, 1.35, 0], [.6, 1.35, 0], [0, 1.35, .004], [-.22, 1.5, .02], [-.3, 1.8, .03], [-.3, 2.05, .03]], mats().conduitData, .014)];
  const water = [
    tube(root, [[-1.04, -.02, -.005], [-1.04, .7, 0], [-1.0, .92, 0], [-.92, 1.05, .02], [-.92, 1.05, .07]], mats().waterCold, .018),
    tube(root, [[-.76, -.02, -.005], [-.76, .7, 0], [-.77, .92, 0], [-.78, 1.05, .02], [-.78, 1.05, .07]], mats().waterHot, .018)];
  const fixed = [box(.56, .13, .02, mats().metal, -.9, 1.05, -.012, root)];   // backing plate for the tap
  for (const x of [-.92, -.78]) { const e = cyl(.028, .028, .03, mats().gold, x, 1.05, .055, root); e.rotation.x = Math.PI / 2; fixed.push(e); }
  const boxes = [[.36, 1.12], [-.3, 2.08]].map(([x, y]) => box(.09, .09, .045, mats().dark, x, y, .032, root));
  const sleeves = [sleeve(root, .6, .42, 0), sleeve(root, .6, 1.35, 0), sleeve(root, 0, 1.35, .004)];
  const bridge = tube(root, [[-.92, 1.05, .08], [-.85, 1.22, .09], [-.78, 1.05, .08]], mats().sleeve, .012);
  const g = gauge(root, -.85, 1.31, .09);
  return { conduit, water, fixed, boxes, sleeves, bridge, g };
}
function plan(S) {
  const tex = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#e9e5da'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(70,100,130,.16)'; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.strokeStyle = '#1f2b38'; g.lineWidth = 16; g.strokeRect(150, 180, 724, 660);
    g.lineWidth = 3; for (const [y] of [[120], [900]]) { g.beginPath(); g.moveTo(150, y); g.lineTo(874, y); for (const x of [150, 512, 874]) { g.moveTo(x - 12, y + 12); g.lineTo(x + 12, y - 12); } g.stroke(); }
    g.strokeRect(230, 250, 180, 260); g.strokeRect(620, 560, 200, 100); g.beginPath(); g.arc(720, 720, 50, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(512, 840); g.arc(512, 840, 110, Math.PI, Math.PI * 1.5); g.stroke();
    g.fillStyle = '#e9e5da'; g.fillRect(400, 828, 112, 24);
  });
  box(3.2, .03, 3.2, std(0xffffff, .9, 0, { map: tex }), 0, -.015, 0, S.scene);
}
const V4 = {
  v4s1(S) {
    pair(S); vline(S.scene, 0, 2.95);
    return { labels: [L('בלוק', [-.72, 2.62, .08], .15, 0, -90), L('גבס', [.72, 2.62, .08], .3, 0, -90)] };
  },
  v4s2(S) {
    R.floor(S.scene, 5, 2.6, mats().concrete);
    const b = blockWall(S.scene, 2.4, 2.6);
    R.table(S.scene, 1.55, .5, .5, .35, .3);
    for (let i = 0; i < 6; i++) box(.4, .19, .1, mats().block, -1.55 + (i % 2) * .02, .1 + Math.floor(i / 2) * .2, .45 + (i % 2) * .13, S.scene);
    return { update(p) { b.set(.04 + .96 * clamp(p / .86)); }, labels: [L('בלוק', [.6, .9, .06], .35, 130, 60), L('מישקי טיט', [-.4, .4, .06], .55, -90, 170)] };
  },
  v4s3(S) {
    R.floor(S.scene, 5, 2.6, mats().concrete);
    const P = partition(S.scene, { H: 2.6 }); show([...P.wool, ...P.tapes.flat()], false);
    return { update(p) {
      P.bottom.scale.x = Math.max(.001, seg(p, 0, .12)); P.top.scale.x = Math.max(.001, seg(p, .05, .17)); P.top.visible = p > .05;
      P.studs.forEach((s, i) => growY(s, seg(p, .14 + i * .05, .3 + i * .05)));
      [...P.back, ...P.front].forEach((g, i) => { const k = seg(p, .45 + i * .08, .62 + i * .08), s = i < P.back.length ? -1 : 1; g.visible = k > 0; g.position.z = lerp(s * .9, s * .0435, k); });
      P.screws.forEach(s => (s.visible = p > .93));
    }, labels: [L('שלד מתכת', [-.6, 1.7, .04], .3, -110, -130, .6), L('לוחות גבס', [.6, 1.9, .06], .75, 80, -170)] };
  },
  v4s4(S) {
    R.floor(S.scene, 5, 2.6, mats().concrete);
    const P = partition(S.scene, { H: 2.6 }); show([...P.front, ...P.tapes.flat()], false);
    const sv = services(P.root);
    return { update(p) {
      sv.conduit.forEach((m, i) => drawTube(m, seg(p, .04 + i * .08, .3 + i * .08)));
      sv.sleeves.forEach(m => (m.visible = p > .1)); sv.boxes.forEach((m, i) => (m.visible = p > .3 + i * .08));
      sv.water.forEach((m, i) => drawTube(m, seg(p, .2 + i * .04, .44 + i * .04))); sv.fixed.forEach(m => (m.visible = p > .2));
      const test = p > .48 && p < .72; sv.bridge.visible = test; sv.g.g.visible = test; sv.g.set(seg(p, .5, .6));
      P.wool.forEach((g, i) => { const k = seg(p, .72 + i * .05, .84 + i * .05); g.visible = k > 0; g.position.z = lerp(.9, -.022, k); g.scale.z = .45; });
    }, labels: [L('צינור חשמל כבה מאליו', [.36, .7, .04], .22, 120, 150), L('צנרת תקשורת', [-.3, 1.9, .05], .34, -130, -250),
      L('שרוול מגן בניצב', [.6, 1.35, .02], .4, 100, -130, .72), L('בדיקת לחץ לפני סגירה', [-.85, 1.31, .11], .52, 60, -250, .72, 'white'),
      L('בידוד', [.9, 2.0, 0], .9, 40, -160)] };
  },
  v4s5(S) {
    const { P } = pair(S); vline(S.scene, 0, 2.95);
    P.front.forEach((g, i) => (g.visible = false));
    const g2 = group(P.root, 0, 0, 0);
    for (let i = 0; i < 2; i++) box(.57, 2.55, .07, mats().wool, -.3 + i * .6, 1.3, -.005, g2);
    return { labels: [L('קיר בלוקים', [-.72, 2.62, .08], .15, 0, -90), L('מחיצת גבס', [.72, 2.62, .08], .25, 0, -90)] };
  },
  v4s6(S) {
    plan(S);
    const out = [[-1.14, -.02, .06, 2.06], [1.14, -.02, .06, 2.06], [0, -1.02, 2.28, .06]];
    const low = out.map(([x, z, w, d]) => box(w, .34, d, std(0xf1efea, .8), x, .17, z, S.scene));
    const part = group(S.scene, 0, 0, .0); part.rotation.y = Math.PI / 2;
    box(2.04, 1.25, .1, mats().paint, 0, .625, 0, part); box(2.05, .02, .105, mats().gold, 0, 1.26, 0, part);
    R.bed(S.scene, -.6, -.45).scale.setScalar(.42); R.desk(S.scene, .62, -.65).scale.setScalar(.45);
    return { update(p) { low.forEach(m => { const k = seg(p, .08, .35); m.scale.y = Math.max(.001, k); m.position.y = .17 * k; }); growY(part, seg(p, .32, .72)); },
      labels: [L('המחיצה החדשה', [0, 1.26, .55], .72, 150, -160)] };
  },
};

/* ---------------- 05: three mistakes ---------------- */
function weakFrame(parent, H = 2.9) {
  const g = group(parent);
  const b = track(2.4, .072); g.add(b); const t = track(2.4, .072, true); t.position.y = H; g.add(t);
  const studs = [-1.17, 0, 1.17].map((x, i) => { const s = stud(H - .012); s.position.set(x, .006, 0); if (i === 2) s.rotation.y = Math.PI; g.add(s); return s; });
  return { g, studs };
}
function badJoint(parent) {
  const g = group(parent);
  const s = stud(1.6); s.position.set(-.22, 0, -.045); g.add(s); const s2 = stud(1.6); s2.position.set(.42, 0, -.045); g.add(s2);
  const a = board(.6, 1.5, mats().board); a.position.set(-.31, .8, 0); g.add(a);
  const b = board(.6, 1.5, mats().board); b.position.set(.315, .8, .006); b.rotation.z = -.006; g.add(b);
  const marks = [];
  [[-.018, 1.28, .5], [-.014, 1.05, -.4], [.03, .86, .7], [-.022, .6, -.6], [.026, .44, .3]].forEach(([x, y, tilt], i) => {
    const sc = screw(g, x, y, .016 + (i % 2) * .008, 1, .012); sc.rotation.set(tilt * .6, tilt, 0);
    marks.push(ring(g, x, y, .03, .036));
  });
  return { g, marks };
}
function wetRoom(S, x = 0, scale = 1) {
  const g = group(S.scene, x, 0, 0); g.scale.setScalar(scale);
  box(2.2, .06, 1.3, std(0x6d7378, .4), 0, -.01, .5, g);
  const bad = group(g); box(2.0, 2.5, .03, mats().board, 0, 1.27, 0, bad);
  const stains = canvasTex(512, 640, (c, w, h) => {
    for (let i = 0; i < 380; i++) { const y = h - Math.pow(rnd(), 2.2) * h * .75, x = rnd() * w, r = 3 + rnd() * 26;
      const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(62,74,40,.55)'); gr.addColorStop(1, 'rgba(62,74,40,0)'); c.fillStyle = gr; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  });
  const mold = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.5), new THREE.MeshStandardMaterial({ map: stains, transparent: true, depthWrite: false }));
  mold.position.set(0, 1.27, .017); bad.add(mold);
  // correct system: concrete curb, studs every 40 cm, services, moisture board, membrane, tiles
  const good = group(g);
  const frame = group(good);
  box(2.0, .1, .11, mats().concrete, 0, .07, -.02, frame);
  box(2.0, .006, .085, mats().seal, 0, .123, -.02, frame);
  const tr = track(2.0, .072); tr.position.set(0, .128, -.02); frame.add(tr);
  const tp = track(2.0, .072, true); tp.position.set(0, 2.52, -.02); frame.add(tp);
  const studs = [0, 1, 2, 3, 4, 5].map(i => { const s = stud(2.38); s.position.set(-.975 + i * .39, .132, -.02); if (i === 5) s.rotation.y = Math.PI; frame.add(s); return s; });
  const pipes = group(frame);
  tube(pipes, [[.42, .1, -.02], [.42, 1.9, -.015], [.5, 2.12, -.01], [.55, 2.25, .05]], mats().waterCold, .018);
  tube(pipes, [[.68, .1, -.02], [.68, 1.0, -.015], [.6, 1.1, .0]], mats().waterHot, .018);
  const boards = group(good); const gb = box(2.0, 2.39, .018, mats().boardGreen, 0, 1.335, .03, boards);
  const floorMem = box(2.02, .008, 1.14, mats().membrane, 0, .026, .6, good);
  const curbMem = box(2.02, .13, .006, mats().membrane, 0, .085, .042, good);
  const mem = group(good, 0, .14, 0); box(2.0, 1.86, .004, mats().membrane, 0, .93, .042, mem);   // up to 2 m in the shower
  const tiles = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) tiles.push(box(.392, .282, .012, mats().tile, -.8 + c * .4, .175 + r * .29, .052, good));
  const grout = box(1.996, 2.03, .002, mats().grout, 0, 1.046, .0455, good);
  cyl(.018, .018, .4, mats().metal, .55, 2.25, .22, g).rotation.x = Math.PI / 2;
  cyl(.12, .1, .04, mats().metal, .55, 2.23, .45, g);
  const drops = [];
  for (let i = 0; i < 60; i++) { const d = cyl(.004, .004, .07, new THREE.MeshBasicMaterial({ color: 0x9fd0f0, transparent: true, opacity: .7 }), .55 + (rnd() - .5) * .22, 0, .45 + (rnd() - .5) * .2, g, 6); d.userData.o = rnd(); d.castShadow = false; drops.push(d); }
  return { g, bad, good, frame, boards, mem, floorMem, curbMem, mold, tiles, grout,
    rain: (t, on = true) => drops.forEach(d => { d.visible = on; d.position.y = 2.18 - ((d.userData.o + t * .9) % 1) * 2.1; }) };
}
const V5 = {
  v5s1(S) {
    roomAround(S);
    const c = crack(S.scene, .02, 2.45, .056);
    return { update(p) { c(seg(p, .3, .85)); } };
  },
  v5s2(S) {
    R.floor(S.scene, 5, 2.6, mats().concrete);
    const F = weakFrame(S.scene);
    const gaps = [-.6, .6].map(x => [box(1.1, .012, .012, mats().red, x, 1.55, .08, S.scene), box(.012, .16, .012, mats().red, x - .55, 1.55, .08, S.scene), box(.012, .16, .012, mats().red, x + .55, 1.55, .08, S.scene)]).flat();
    return { update(p, t) {
      const sway = Math.sin(t * 7) * .085 * seg(p, .3, .5) * (1 - seg(p, .85, 1));
      F.studs.forEach(s => (s.rotation.x = 0));
      const st = F.studs[1]; st.rotation.x = sway * .5; st.position.z = -sway * .7;
      show(gaps, p > .5);
    }, labels: [L('1.2 מטר בין ניצבים', [-.6, 1.55, .08], .55, -10, -150, 1.01, 'red'), L('ניצב לא יציב', [0, 2.4, .05], .38, 130, -110, 1.01, 'red'),
      L('גובה ועומסים', [1.17, .5, .05], .7, -40, 160, 1.01, 'white')] };
  },
  v5s3(S) {
    R.floor(S.scene, 4, 2.4, mats().concrete);
    const J = badJoint(S.scene);
    return { update(p, t) { J.marks.forEach((m, i) => { m.visible = p > .25 + i * .1; m.scale.setScalar(1 + .14 * Math.sin(t * 6 + i)); }); },
      labels: [L('חיבור לא על ניצב', [0, 1.5, .02], .3, -40, -140, 1.01, 'red'), L('בורג עקום', [-.014, 1.05, .03], .5, -190, 40, 1.01, 'red'), L('קרוב מדי לשוליים', [.03, .86, .03], .66, 190, 120, 1.01, 'red')] };
  },
  v5s4(S) {
    const Wt = wetRoom(S);
    return { update(p, t) {
      const good = p > .4; Wt.bad.visible = !good; Wt.good.visible = good; Wt.rain(t, !good);
      Wt.mold.material.opacity = seg(p, .05, .34);
      const kb = seg(p, .56, .66); Wt.boards.visible = kb > 0; Wt.boards.position.z = lerp(.6, 0, kb);
      Wt.floorMem.visible = Wt.curbMem.visible = p > .67; growY(Wt.mem, seg(p, .68, .79));
      Wt.grout.visible = p > .97;
      Wt.tiles.forEach((m, i) => { const k = seg(p, .81 + i * .0036, .86 + i * .0036); m.visible = k > 0; m.position.z = lerp(.4, .052, k); });
    }, labels: [L('לוח רגיל באזור רטוב', [-.5, .75, .03], .14, 0, -260, .4, 'red'),
      L('חגורת בטון', [-.7, .08, .05], .43, 0, 150, .67), L('ניצבים כל 40 ס"מ', [-.19, 1.7, .03], .46, -120, -180, .56),
      L('צנרת מים', [.42, 1.3, .02], .5, 150, 90, .56), L('לוח עמיד לחות', [-.55, 2.1, .05], .61, -20, -150, .8),
      L('איטום רצפה וקיר', [.3, .9, .05], .72, 40, 60, .82), L('חיפוי', [.6, .5, .06], .9, 90, 60)] };
  },
  v5s5(S) {
    R.floor(S.scene, 5, 2.4, mats().concrete);
    const a = weakFrame(S.scene); a.g.scale.set(.34, .72, .72); a.g.position.x = -1.02;
    const J = badJoint(S.scene); J.g.scale.setScalar(1.3); J.g.position.set(0, 0, 0);
    const Wt = wetRoom(S, 1.02, .41); Wt.good.visible = false; Wt.floorMem.visible = false; Wt.g.scale.set(.41, .84, .6);
    vline(S.scene, -.5, 2.4); vline(S.scene, .5, 2.4);
    return { update(p, t) { a.studs[1].rotation.x = Math.sin(t * 6) * .03; Wt.rain(t); J.marks.forEach(m => m.scale.setScalar(1 + .14 * Math.sin(t * 6))); },
      labels: [L('1 שלד', [-1.02, 2.15, .1], .1, 0, -90), L('2 חיבורים', [0, 2.15, .1], .3, 0, -90), L('3 רטיבות', [1.02, 2.15, .1], .5, 0, -90)] };
  },
};
/* the finished wall replaces the parts only after they have closed */
V5.v5s6 = (S) => {
  R.floor(S.scene, 6, 3.4, mats().wood, 0, .9);
  R.plant(S.scene, -1.35, .55, 1.15); R.lamp(S.scene, 1.32, .5);
  const P = partition(S.scene); show(P.tapes.flat(), false);
  const fin = finishedWall(S.scene);
  return { update(p) {
    const k = seg(p, .05, .42);
    P.front.forEach(g => (g.position.z = lerp(.7, .0435, k)));
    fin.visible = p > .48; P.root.visible = !fin.visible;
  } };
};

export const BUILDERS = { ...V1, ...V2, ...V3, ...V4, ...V5 };

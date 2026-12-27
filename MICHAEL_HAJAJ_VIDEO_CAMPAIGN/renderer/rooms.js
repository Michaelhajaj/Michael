// Furniture and room shells used by the interior scenes.
import { THREE, mats, box, cyl, group, std, glow, canvasTex } from './lib.js';

export function floor(parent, w, d, mat, x = 0, z = 0) { return box(w, .08, d, mat || mats().wood, x, -.04, z, parent); }

export function sofa(parent, x, z, ry = 0, mat) {
  const g = group(parent, x, 0, z), f = mat || mats().fabric; g.rotation.y = ry;
  box(2, .22, .85, f, 0, .23, 0, g); box(2, .5, .2, f, 0, .6, -.34, g);
  for (const s of [-1, 1]) { box(.2, .42, .85, f, s * 1.0, .38, 0, g); box(.82, .14, .66, f, s * .43, .41, .07, g);
    const c = box(.45, .35, .12, mats().fabricL, s * .62, .64, -.16, g); c.rotation.x = -.2; }
  for (const sx of [-.9, .9]) for (const sz of [-.33, .33]) cyl(.025, .02, .12, mats().walnut, sx, .06, sz, g);
  return g;
}
export function table(parent, x, z, w = 1, d = .55, h = .4, mat) {
  const g = group(parent, x, 0, z);
  box(w, .045, d, mat || mats().walnut, 0, h, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(.035, h, .035, mats().dark, sx * (w / 2 - .06), h / 2, sz * (d / 2 - .06), g);
  return g;
}
export function plant(parent, x, z, s = 1) {
  const g = group(parent, x, 0, z); g.scale.setScalar(s);
  cyl(.16, .12, .34, std(0x8d8578, .8), 0, .17, 0, g);
  const leaf = std(0x3f6b47, .8);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), leaf);
    const a = i * 2.4, r = .06 + (i % 5) * .035;
    m.position.set(Math.cos(a) * r, .48 + (i / 26) * .55, Math.sin(a) * r);
    m.scale.set(1, .28, .55); m.rotation.set(Math.sin(a) * .6, a, .4); m.castShadow = true; g.add(m);
  }
  return g;
}
export function frameArt(parent, x, y, z, w = .7, h = .9) {
  const g = group(parent, x, y, z);
  box(w, h, .03, mats().walnut, 0, 0, 0, g);
  const art = canvasTex(256, 320, (c, W, H) => {
    c.fillStyle = '#e7e0d2'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#26333f'; c.beginPath(); c.arc(W * .42, H * .45, 70, 0, 7); c.fill();
    c.fillStyle = '#c6a45c'; c.fillRect(W * .5, H * .35, 70, 150);
  });
  box(w - .08, h - .08, .005, std(0xffffff, .9, 0, { map: art }), 0, 0, .017, g);
  return g;
}
export function lamp(parent, x, z) {
  const g = group(parent, x, 0, z);
  cyl(.15, .15, .02, mats().dark, 0, .01, 0, g); cyl(.012, .012, 1.4, mats().gold, 0, .7, 0, g);
  cyl(.13, .2, .26, std(0xf0dfc0, .9, 0, { emissive: 0x6b5330 }), 0, 1.5, 0, g);
  return g;
}
export function bed(parent, x, z, ry = 0) {
  const g = group(parent, x, 0, z); g.rotation.y = ry;
  box(1.5, .28, 2, mats().walnut, 0, .18, 0, g); box(1.44, .18, 1.92, std(0xece8e0, 1), 0, .4, 0, g);
  box(1.46, .1, 1.2, mats().fabric, 0, .5, .36, g); box(1.56, .8, .08, mats().walnut, 0, .55, -1.0, g);
  for (const s of [-1, 1]) box(.55, .13, .34, std(0xf7f4ee, 1), s * .34, .55, -.66, g);
  return g;
}
export function desk(parent, x, z, ry = 0) {
  const g = group(parent, x, 0, z); g.rotation.y = ry;
  table(g, 0, 0, 1.4, .65, .74);
  box(.62, .38, .025, mats().dark, 0, 1.06, -.18, g);
  box(.58, .34, .005, std(0x24445e, .3, 0, { emissive: 0x1b3a55 }), 0, 1.06, -.165, g);
  box(.03, .14, .03, mats().dark, 0, .83, -.18, g); box(.42, .02, .15, mats().dark, 0, .775, .08, g);
  const c = group(g, 0, 0, .55);
  box(.48, .08, .46, mats().fabric, 0, .47, 0, c); box(.46, .55, .08, mats().fabric, 0, .8, .23, c);
  cyl(.03, .03, .42, mats().metal, 0, .23, 0, c); cyl(.26, .26, .03, mats().dark, 0, .03, 0, c);
  return g;
}
export function person(parent, x, z, mat) {
  const g = group(parent, x, 0, z), m = mat || std(0xaab2ba, .7);
  const add = (geo, y) => { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = true; g.add(o); };
  add(new THREE.CapsuleGeometry(.17, .5, 6, 14), 1.02); add(new THREE.SphereGeometry(.13, 18, 14), 1.62);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .6, 4, 10), m); l.position.set(s * .09, .37, 0); l.castShadow = true; g.add(l); }
  return g;
}
export function windowUnit(parent, x, y, z, w = 1.4, h = 1.3, ry = 0) {
  const g = group(parent, x, y, z); g.rotation.y = ry;
  box(w, h, .02, mats().glass, 0, 0, 0, g);
  for (const s of [-1, 1]) { box(.05, h + .08, .06, mats().dark, s * w / 2, 0, 0, g); box(w + .08, .05, .06, mats().dark, 0, s * h / 2, 0, g); }
  box(.035, h, .05, mats().dark, 0, 0, 0, g);
  return g;
}

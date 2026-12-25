/* 3D objects for space, the Earth, and things seen from above (25 Dec 2026): eclipse, black hole,
   earthquake, football pitch, crossroads. Asked for by the agents that tested the AI guide. */
import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';
import { TAU, V, mesh, group, glow, matte, flat, ramp, win, fade, tiny, curve, tube, capsule, plate, poly, rbox, orb, halo, opts, tree, dots } from './kit3d.js';

/* ---- Eclipse: the Moon slides between the Sun and the Earth; its shadow, a narrow dark cone in a
   wide pale one, crosses the Earth. With "Tilted orbit", it passes above, then below, then hits:
   why there is no eclipse every month. Loop 10 s. ---- */
export function buildEclipse(P, parts){
  P = P || palette();
  const o = opts(partsOf('eclipse', parts), { move: true, tilt: false }, parts), b = base(P), g = b.g;
  b.noFloor = true; const SX = -2.0, EX = 1.55, ER = .56, MR = .17, OR = 1.35;
  const sun = group(g, SX, 0, 0); halo(P.MAT.accent.color, 2.7, sun, .55); orb(.62, glow(P.MAT.ice, 1.25), sun);
  const rays = []; for (let i = 0; i < 12; i++){ const p = group(sun); p.rotation.z = i / 12 * TAU; rays.push(mesh(capsule(.024, i % 2 ? .1 : .18), glow(P.MAT.ice, 1), p, 0, .76)); }
  const earth = group(g, EX, 0, 0); earth.rotation.z = -.3; const eM = P.MAT.accent.clone(); eM.roughness = .45; const globe = orb(ER, eM, earth);
  for (let i = 0; i < 4; i++){ const r = mesh(new THREE.TorusGeometry(ER + .004, .006, 6, 80), P.MAT.satin, earth); r.rotation.y = i * Math.PI / 4; } [-.3, 0, .3].forEach(function(y){ mesh(new THREE.TorusGeometry(Math.sqrt(ER * ER - y * y) + .004, .006, 6, 80), P.MAT.satin, earth, 0, y).rotation.x = Math.PI / 2; });
  const night = mesh(new THREE.SphereGeometry(ER + .01, 40, 24, 0, TAU, 0, Math.PI / 2), flat('#020510', .5), g, EX, 0, 0); night.rotation.z = -Math.PI / 2; halo(P.MAT.accent.color, 1.75, earth, .5);
  dots(P, g, 46, 6.4, 3.6, -1.2, .5);
  const eye = group(g, .62, 1.22, .3), rim = mesh(new THREE.TorusGeometry(.5, .028, 14, 80), P.MAT.satin, eye); mesh(new THREE.CircleGeometry(.49, 64), flat('#060B18', .96), eye, 0, 0, -.02); const crown = halo(P.MAT.ice.color, 1.25, eye, 0); crown.position.z = .0; const disk = mesh(new THREE.CircleGeometry(.235, 64), new THREE.MeshBasicMaterial({ color: C(P.ice) }), eye, 0, 0, .012), hide = mesh(new THREE.CircleGeometry(.24, 64), new THREE.MeshBasicMaterial({ color: C('#060B18') }), eye, 0, 0, .02), ringL = mesh(new THREE.TorusGeometry(.243, .008, 8, 80), flat(P.ice, 0), eye, 0, 0, .024);
  const ring = mesh(new THREE.TorusGeometry(OR, .012, 8, 140), P.MAT.ringAccent, g, EX, 0, 0); ring.rotation.x = Math.PI / 2;
  const moon = orb(MR, matte(P.MAT.satin), g); [[.5, .5, .72], [-.35, .2, .92], [.1, -.55, .83], [.75, -.2, .62], [-.6, -.45, .66], [.05, .15, 1]].forEach(function(q, i){ const m = orb([.24, .3, .2, .17, .22, .13][i], P.MAT.dim, moon, q[0] * .86, q[1] * .86, q[2] * .86); m.scale.z *= .5; });
  /* The shadow: built once along +x from the Moon, then pointed away from the Sun. */
  const shade = group(g), L = OR - ER * .6;
  const pen = new THREE.CylinderGeometry(.46, MR, L, 48, 1, true); pen.rotateZ(-Math.PI / 2); pen.translate(L / 2, 0, 0); const penM = flat(P.accent, .22); mesh(pen, penM, shade);
  const umb = new THREE.CylinderGeometry(.045, MR, L, 40, 1, true); umb.rotateZ(-Math.PI / 2); umb.translate(L / 2, 0, 0); const umbM = flat('#020510', .8); mesh(umb, umbM, shade);
  const spot = mesh(new THREE.SphereGeometry(ER + .012, 40, 20, 0, TAU, 0, .13), flat('#020510', .9), g, EX, 0, 0), wide = mesh(new THREE.SphereGeometry(ER + .008, 40, 20, 0, TAU, 0, .62), flat('#020510', .32), g, EX, 0, 0);
  const beams = []; for (let i = -1; i <= 1; i++){ const m = mesh(new THREE.CylinderGeometry(.01, .01, 1, 8), flat(P.ice, .35), g); m.rotation.z = Math.PI / 2; beams.push({ m: m, y: i * .3 }); }
  g.scale.setScalar(.98); g.position.set(.1, -.28, 0); g.rotation.x = .16; let on = 0; const up = V(0, 1, 0);
  b.anchors = [{ o: sun, p: [0, .98, 0], side: 'top' }, { o: g, p: [.05, .5, 0], side: 'top' }, { o: g, p: [EX + .25, -.72, 0], side: 'bottom' }, { o: g, p: [.35, -.6, 0], side: 'bottom', show: function(){ return on > .5; } }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 10) / 10 : .5;
    let q = u, high = 0; if (o.tilt){ const k = Math.min(2, Math.floor(u * 3)); q = u * 3 - k; high = [.62, -.62, 0][k]; }
    /* Slow near the line, so the shadow has time to cross. */
    const c = q * 2 - 1, a = .42 * c + 2.6 * c * c * c, x = EX - Math.cos(a) * OR, z = Math.sin(a) * OR, y = high * Math.cos(a) + Math.sin(a) * .08;
    moon.position.set(x, y, z); on = clamp((.42 - Math.abs(a)) / .2, 0, 1); const hit = on * (Math.abs(high) < .1 ? 1 : 0);
    const dir = V(x - SX, y, z).normalize(); shade.position.copy(moon.position); shade.quaternion.setFromUnitVectors(V(1, 0, 0), dir); shade.visible = on > .01; penM.opacity = .24 * on; umbM.opacity = .8 * on;
    const at = V(x - EX, y * 1.0, z).normalize(); [spot, wide].forEach(function(m){ m.quaternion.setFromUnitVectors(up, at); m.visible = hit > .01; }); spot.material.opacity = .92 * hit; wide.material.opacity = .34 * hit;
    eye.rotation.y = -g.rotation.y; eye.rotation.x = -.16; const px = clamp(z / .62, -1, 1) * .62, py = high ? high * .62 : px * .12, near = Math.abs(a) < 1.2 ? 1 : 0, tot = hit * clamp(1 - Math.hypot(px, py) / .07, 0, 1); hide.position.set(-px, py, .02); hide.visible = near > 0 && Math.hypot(px, py) < .26 + .22; crown.material.opacity = .95 * tot; ringL.material.opacity = .95 * tot; ringL.position.set(-px, py, .024);
    ring.rotation.x = Math.PI / 2; ring.rotation.y = high * -.48; ring.position.y = 0;
    beams.forEach(function(q2){ const A = V(SX + .64, q2.y * .9, 0), B = V(x - MR * .5, y + q2.y * .5, z), d = B.clone().sub(A); q2.m.scale.y = tiny(d.length()); q2.m.position.copy(A).addScaledVector(d, .5); q2.m.quaternion.setFromUnitVectors(up, d.normalize()); q2.m.visible = on > .05; q2.m.material.opacity = .4 * on; });
    globe.rotation.y = t * .3; earth.rotation.y = t * .22; sun.rotation.z = t * .08; g.rotation.y = .5 + Math.sin(t * .3) * .1 * b.live;
  };
  return b;
}

/* ---- Black hole: a black ball, a glowing disc bent around it, matter that spirals in and is gone.
   With "Two that merge", two of them circle, join, and send ripples. Loop 10 s. ---- */
let swirl = null, beam = null;
function beamMap(){ if (beam) return beam; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), q = x.createLinearGradient(0, 128, 0, 0); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 4, 128); beam = new THREE.CanvasTexture(c); return beam; }
function swirlMap(){
  if (swirl) return swirl; const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); let s = 5; const rnd = function(){ s = (s * 16807) % 2147483647; return s / 2147483647; };
  x.translate(n / 2, n / 2); x.lineCap = 'round';
  for (let i = 0; i < 900; i++){ const r = 92 + Math.pow(rnd(), 1.5) * 158, a = rnd() * TAU, len = .3 + rnd() * 1.3, k = 1 - (r - 92) / 164; x.strokeStyle = 'rgba(255,255,255,' + (.12 + .7 * k * rnd()) + ')'; x.lineWidth = .8 + rnd() * 3; x.beginPath(); for (let j = 0; j <= 14; j++){ const q = j / 14, aa = a + len * q, rr = r - 9 * q; x[j ? 'lineTo' : 'moveTo'](Math.cos(aa) * rr, Math.sin(aa) * rr); } x.stroke(); }
  swirl = new THREE.CanvasTexture(c); return swirl;
}
export function buildBlackHole(P, parts){
  P = P || palette();
  const o = opts(partsOf('black-hole', parts), { move: true, merge: false }, parts), b = base(P), g = b.g; b.noFloor = true;
  const hole = function(k){
    const h = group(g), black = new THREE.MeshBasicMaterial({ color: 0x000000 }); orb(.6, black, h);
    const disc = function(op, col){ return new THREE.MeshBasicMaterial({ map: swirlMap(), color: C(col), transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }); };
    const tilt = group(h); tilt.rotation.x = -1.36; const d1 = mesh(new THREE.RingGeometry(.72, 1.95, 96, 1), disc(1, P.accent), tilt), d2 = mesh(new THREE.RingGeometry(.72, 1.4, 96, 1), disc(.55, P.ice), tilt, 0, 0, .012);
    /* The disc is a square picture: the ring's own flat coordinates already match it. */
    const face = group(h), arc = mesh(new THREE.RingGeometry(.64, .98, 96, 1), disc(.75, P.accent), face, 0, 0, .05); mesh(new THREE.TorusGeometry(.645, .016, 10, 120), glow(P.MAT.ice, 1.6), face, 0, 0, .06); halo(P.MAT.accent.color, 3.9, h, .5).position.z = -.5;
    /* The side that turns toward us shines more. */
    const side = halo(P.MAT.ice.color, 1.9, h, .62); side.position.set(-1.35, .1, -.1); side.scale.set(1.9, .75, 1);
    [-1, 1].forEach(function(q){ [[.05, .3, .28], [.02, .14, .5]].forEach(function(c){ const j = mesh(new THREE.CylinderGeometry(c[1], c[0], 1.7, 32, 1, true), new THREE.MeshBasicMaterial({ map: beamMap(), color: C(P.accent), transparent: true, opacity: c[2] * 1.1, side: THREE.DoubleSide, depthWrite: false }), h, 0, q * 1.38); if (q < 0) j.rotation.x = Math.PI; j.renderOrder = -1; }); });
    h.scale.setScalar(k); return { h: h, d1: d1, d2: d2, arc: arc, tilt: tilt };
  };
  const A = hole(o.merge ? .5 : 1), B = o.merge ? hole(.4) : null, wave = [];
  const beads = []; if (!o.merge) { const m1 = glow(P.MAT.accent, 1.3), m2 = glow(P.MAT.ice, 1.3); for (let i = 0; i < 80; i++) beads.push({ m: orb(.03, i % 3 ? m1 : m2, A.h), s: i / 80, a: i * 2.4, k: .55 + .7 * ((i * 7) % 10) / 10 }); }
  dots(P, g, 60, 6.6, 4, -1.6, .55);
  if (o.merge) for (let i = 0; i < 5; i++){ const m = mesh(new THREE.TorusGeometry(1, .014, 8, 140), flat(P.accent, 0), g, 0, -.05, 0); m.rotation.x = -1.32; wave.push(m); }
  g.scale.setScalar(o.merge ? 1.12 : 1.12); g.rotation.z = -.12;
  b.anchors = o.merge ? [{ o: A.h, p: [.62, .95, 0], side: 'right' }, { o: g, p: [2.25, -.7, 0], side: 'right' }] : [{ o: g, p: [.85, .8, 0], side: 'right' }, { o: g, p: [2.25, -.3, .3], side: 'right' }, { o: g, p: [-1.3, -.85, .6], side: 'bottom' }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 10) / 10 : .4;
    [A, B].forEach(function(h){ if (!h) return; h.d1.rotation.z = t * .55; h.d2.rotation.z = t * .95; h.arc.rotation.z = t * .4; });
    if (!o.merge){ beads.forEach(function(q){ const s = (t / 7 + q.s) % 1, r = 2.15 - 1.55 * Math.pow(s, 1.25), a = q.a + 9 * Math.pow(s, 2.2); q.m.position.set(Math.cos(a) * r, Math.sin(a) * r * -.21, Math.sin(a) * r * .97); q.m.scale.setScalar(tiny(.032 * q.k * fade(s, .12, .1))); }); g.rotation.y = Math.sin(t * .25) * .16 * b.live; return; }
    const join = ramp(u, .08, .5), r = 1.25 * (1 - join), a = 3 + 16 * Math.pow(clamp(u / .5, 0, 1), 2.1), one = ramp(u, .47, .52), end = 1 - ramp(u, .94, 1), start = ramp(u, 0, .05);
    A.h.position.set(Math.cos(a) * r * .8, 0, Math.sin(a) * r * .8); B.h.position.set(-Math.cos(a) * r, 0, -Math.sin(a) * r); A.h.scale.setScalar(tiny((.5 + .22 * one) * end * start)); B.h.scale.setScalar(tiny(.4 * (1 - one) * start));
    wave.forEach(function(m, i){ const s = clamp((u - .48 - i * .055) / .3, 0, 1); m.scale.setScalar(.4 + easeOut(s) * 2.0); m.material.opacity = s > 0 && s < 1 ? .85 * (1 - s) : 0; });
  };
  return b;
}

/* ---- Earthquake: two blocks of ground push and stick, then slip at once; waves spread from the
   focus, the houses shake and the line of the seismograph jumps. Loop 8 s. ---- */
export function buildEarthquake(P, parts){
  P = P || palette();
  const o = opts(partsOf('earthquake', parts), { move: true, trace: true }, parts), b = base(P), g = b.g, w = group(g), D = 1.3;
  const fx = function(y){ return .34 + (y - .55) * .5; }, rows = [[.55, .38, P.MAT.satin], [.38, -.1, P.MAT.accent], [-.1, -.55, P.MAT.dim], [-.55, -1.05, P.MAT.glossy]];
  const L = group(w), R = group(w);
  rows.forEach(function(q){ mesh(plate(poly([[-2.15, q[0]], [fx(q[0]) - .012, q[0]], [fx(q[1]) - .012, q[1]], [-2.15, q[1]]]), D, 0), q[2], L); mesh(plate(poly([[fx(q[0]) + .012, q[0]], [2.15, q[0]], [2.15, q[1]], [fx(q[1]) + .012, q[1]]]), D, 0), q[2], R); });
  const houses = [], roof = new THREE.ConeGeometry(.24, .2, 4); roof.rotateY(Math.PI / 4);
  [[L, -1.6, .1, 1], [L, -.95, -.25, 1.25], [L, -.35, .2, .85], [R, .85, -.1, 1.1], [R, 1.5, .22, .9]].forEach(function(q, i){ const h = group(q[0], q[1], .55, q[2]); mesh(new THREE.BoxGeometry(.3, .3 * q[3], .3), P.MAT.satin, h, 0, .15 * q[3]); mesh(roof, P.MAT.accent, h, 0, .3 * q[3] + .1); houses.push({ h: h, i: i }); });
  /* Doors, windows, a taller building, trees, a road that breaks, stones in the layers, dust. */
  houses.forEach(function(q){ mesh(new THREE.BoxGeometry(.07, .13, .01), P.MAT.dim, q.h, -.06, .065, .155); mesh(new THREE.BoxGeometry(.07, .07, .01), P.MAT.glossy, q.h, .07, .19, .155); });
  const tall = group(R, 1.17, .55, -.35); mesh(rbox(.36, .95, .34, .03), P.MAT.dim, tall, 0, .47); for (let i = 0; i < 8; i++) mesh(new THREE.BoxGeometry(.09, .09, .01), i % 3 ? glow(P.MAT.ice, 1) : P.MAT.glossy, tall, i % 2 ? .08 : -.08, .17 + Math.floor(i / 2) * .2, .176); houses.push({ h: tall, i: 5 });
  [[L, -1.95, .42, .7], [L, -1.28, .4, .8], [L, -.62, -.42, .8], [R, .62, .32, .75], [R, 1.85, -.3, .85], [R, 1.95, .4, .6]].forEach(function(q){ houses.push({ h: tree(P, q[0], q[1], .55, q[2], q[3]), i: houses.length }); });
  [[L, -.93, 2.3], [R, 1.29, 1.62]].forEach(function(q){ const a = q[0] === L ? -2.12 : .4, z = q[0] === L ? .3 : 2.12; mesh(new THREE.BoxGeometry(z - a, .014, .2), P.MAT.glossy, q[0], (a + z) / 2, .558, .52); for (let x = a + .12; x < z - .1; x += .26) mesh(new THREE.BoxGeometry(.12, .016, .018), P.MAT.satin, q[0], x, .56, .52); });
  const stone = new THREE.DodecahedronGeometry(1, 0); for (let i = 0; i < 41; i++){ const x = -2.02 + 4.04 * ((i * 0.618 + .13) % 1), y = -.98 + .95 * ((i * 0.755 + .31) % 1), side = x < fx(y) ? L : R; if (Math.abs(x - fx(y)) < .12) continue; const m = mesh(stone, [P.MAT.satin, P.MAT.dim, P.MAT.accent][i % 3], side, x, y, D / 2); m.scale.setScalar(.022 + .028 * ((i * 5) % 7) / 7); m.rotation.set(i, i * 2, 0); }
  const puff = matte(P.MAT.satin), dust = []; for (let i = 0; i < 14; i++) dust.push({ m: orb(.1, puff, w), a: i * 2.4, s: (i * 5 % 14) / 14 });
  const FY = -.42, focus = orb(.085, glow(P.MAT.ice, 1.6), w, fx(FY), FY, D / 2 + .04), waves = [];
  for (let i = 0; i < 5; i++) waves.push(mesh(new THREE.TorusGeometry(1, .014, 8, 110), flat(P.ice, 0), w, fx(FY), FY, D / 2 + .05));
  /* The seismograph: a strip of paper under the ground. */
  const N = 170, pos = new Float32Array(N * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const tr = group(g, 0, -1.55, .7); tr.visible = o.trace !== false;
  mesh(rbox(3.9, .56, .06, .08), P.MAT.glossy, tr); tr.add(new THREE.Line(lg, new THREE.LineBasicMaterial({ color: C(P.ice) }))); const pen = orb(.05, glow(P.MAT.ice, 1.6), tr);
  g.scale.setScalar(.98); g.position.y = .16; g.rotation.x = .2; let shake = 0;
  const jolt = function(v){ return v < 0 ? 0 : Math.exp(-v * 5.5) * Math.min(1, v * 40); };
  b.anchors = [{ o: w, p: [-2.22, FY, D / 2], side: 'left' }, { o: w, p: [-2.22, .5, D / 2], side: 'left' }, { o: w, p: [.42, 1.22, 0], side: 'top' }, { o: w, p: [2.35, -.35, D / 2], side: 'right', show: function(){ return shake > .1 || b.live < .5; } }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 8) / 8 : .62, press = clamp(u / .42, 0, 1), slip = easeOut((u - .42) / .035), home = ramp(u, .92, 1), sl = slip * (1 - home); shake = jolt(u - .42) * b.live;
    const j = shake * .06, off = .15 * sl; L.position.set(Math.sin(t * 71) * j + .008 * press * (1 - slip), off * -.55 + Math.sin(t * 63) * j * .5, 0); R.position.set(Math.sin(t * 67 + 1) * j - .008 * press * (1 - slip) + off * .3, off * 1.25 + Math.sin(t * 59) * j * .5, 0);
    houses.forEach(function(q){ q.h.rotation.z = Math.sin(t * 34 + q.i * 2) * shake * .3 + sl * [.02, -.05, .1, -.08, .03, -.07][q.i % 6] * (q.i > 5 ? .6 : 1); });
    dust.forEach(function(q){ const s = clamp((u - .43 - q.s * .05) / .26, 0, 1), e = easeOut(s); q.m.position.set(.42 + Math.cos(q.a) * (.08 + e * .4), .6 + e * .45 * (.5 + q.s), .3 + Math.sin(q.a) * .3); q.m.scale.setScalar(tiny(s > 0 && s < 1 ? .11 * Math.sin(Math.PI * Math.sqrt(s)) : 0)); });
    focus.scale.setScalar(.085 * (.6 + .4 * press + 1.1 * shake)); waves.forEach(function(m, i){ const s = clamp((u - .42 - i * .05) / .3, 0, 1); m.scale.setScalar(.08 + s * 1.75); m.material.opacity = s > 0 && s < 1 ? .95 * (1 - s) : 0; });
    for (let i = 0; i < N; i++){ const q = i / (N - 1), at = u * 1.02, d = at - q * 1.0, v = q - .42; pos[i * 3] = -1.8 + q * 3.6; pos[i * 3 + 1] = d < 0 ? 0 : (jolt(v) * .3 * Math.sin(v * 260) + .008 * Math.sin(q * 160)); pos[i * 3 + 2] = .05; if (d < 0) pos[i * 3] = -1.8 + at * 3.6; }
    lg.attributes.position.needsUpdate = true; pen.position.set(-1.8 + Math.min(1, u * 1.02) * 3.6, jolt(u - .42) * .3 * Math.sin((u - .42) * 260), .06);
    w.rotation.y = -.2 + Math.sin(t * .35) * .16 * b.live;
  };
  return b;
}

/* ---- Football pitch from above: the attackers spread, the defenders follow, a gap opens, the ball
   goes through it. Loop 9 s. ---- */
export function buildPitch(P, parts){
  P = P || palette();
  const o = opts(partsOf('pitch', parts), { move: true }, parts), b = base(P), g = b.g, f = group(g), W = 2.15, H = 1.35;
  mesh(rbox(W * 2 + .3, H * 2 + .3, .16, .12), P.MAT.glossy, f, 0, 0, -.1);
  const ln = function(x, y, w, h){ mesh(new THREE.BoxGeometry(w, h, .012), P.MAT.satin, f, x, y, .01); }, k = .022;
  ln(0, H, W * 2, k); ln(0, -H, W * 2, k); ln(-W, 0, k, H * 2); ln(W, 0, k, H * 2); ln(0, 0, k, H * 2); [-1, 1].forEach(function(s){ ln(s * (W - .62), 0, k, 1.5); ln(s * (W - .31), .75, .62, k); ln(s * (W - .31), -.75, .62, k); });
  mesh(new THREE.TorusGeometry(.42, .011, 6, 70), P.MAT.satin, f, 0, 0, .012);
  [-1, 1].forEach(function(s){ const n = group(f, s * W, 0, 0); [-.32, .32].forEach(function(y){ mesh(new THREE.CylinderGeometry(.022, .022, .34, 12), P.MAT.ice, n, 0, y, .17).rotation.x = Math.PI / 2; }); mesh(new THREE.CylinderGeometry(.022, .022, .66, 12), P.MAT.ice, n, 0, 0, .34); });
  const body = new THREE.CylinderGeometry(.105, .13, .16, 32); body.rotateX(Math.PI / 2); const man = function(mat){ const m = group(f); mesh(body, mat, m, 0, 0, .09); orb(.08, mat, m, 0, 0, .23); return m; };
  /* Positions: start, spread, final run. */
  const A = [[[-.9, 0], [-.55, .05], [.1, .05]], [[-.7, .42], [.35, 1.12], [.9, 1.05]], [[-.7, -.42], [.35, -1.12], [1.0, -.95]], [[-.35, .2], [.75, .3], [1.45, .12]], [[-1.4, -.1], [-1.1, -.1], [-.8, 0]], [[-1.95, 0], [-1.95, 0], [-1.9, 0]]];
  const D = [[[.55, .3], [.85, .82], [1.15, .85]], [[.55, -.3], [.85, -.82], [1.2, -.75]], [[.85, .1], [1.15, .45], [1.4, .5]], [[.85, -.12], [1.2, -.38], [1.45, -.42]], [[.15, 0], [.3, .02], [.45, -.1]], [[1.98, 0], [1.98, .02], [1.95, .22]]];
  const at = A.map(function(){ return man(P.MAT.accent); }), df = D.map(function(){ return man(P.MAT.satin); }), foe = glow(P.MAT.ice, 1.3), boule = orb(.062, foe, f, 0, 0, .1);
  const path = mesh(new THREE.BoxGeometry(1, .02, .008), flat(P.ice, .5), f, 0, 0, .02);
  f.rotation.x = -.72; g.scale.setScalar(.92); let gap = 0;
  b.anchors = [{ o: f, p: [-1.0, H + .1, .1], side: 'top' }, { o: f, p: [1.2, H + .1, .1], side: 'top' }, { o: f, p: [1.1, -H - .2, 0], side: 'bottom', show: function(){ return gap > .5; } }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 9) / 9 : .5, a = ramp(u, .08, .4), c = ramp(u, .48, .66), z = ramp(u, .92, 1), pos = function(q, i, m){ const s = Math.sin(t * 2.4 + i * 1.7) * .018 * b.live; const x = (q[0][0] + (q[1][0] - q[0][0]) * a) + (q[2][0] - q[1][0]) * c, y = (q[0][1] + (q[1][1] - q[0][1]) * a) + (q[2][1] - q[1][1]) * c; m.position.set(x + (q[0][0] - x) * z + s, y + (q[0][1] - y) * z + s, 0); };
    A.forEach(function(q, i){ pos(q, i, at[i]); }); D.forEach(function(q, i){ pos(q, i + 9, df[i]); }); gap = win(u, .38, .44, .8, .9);
    const from = [[0, .14, 0], [.14, .24, 1], [.24, .34, 1], [.34, .46, 0], [.46, .62, 0]], pt = function(m){ return [m.position.x + .15, m.position.y]; }; let s = pt(at[4]), e = pt(at[0]), q = ramp(u, .02, .1);
    if (u > .14){ s = pt(at[0]); e = pt(at[1]); q = ramp(u, .16, .26); } if (u > .32){ s = pt(at[1]); e = pt(at[0]); q = ramp(u, .33, .42); } if (u > .5){ s = pt(at[0]); e = pt(at[3]); q = ramp(u, .52, .64); } if (u > .7){ s = pt(at[3]); e = [W + .06, -.12]; q = easeOut((u - .72) / .07); } if (u > .92){ s = [W + .06, -.12]; e = pt(at[4]); q = z; }
    boule.position.set(s[0] + (e[0] - s[0]) * q, s[1] + (e[1] - s[1]) * q, .09 + Math.sin(q * Math.PI) * (u > .5 && u < .92 ? .16 : .05)); boule.rotation.y = t * 6;
    const dx = e[0] - s[0], dy = e[1] - s[1]; path.position.set(s[0] + dx / 2, s[1] + dy / 2, .02); path.scale.x = tiny(Math.hypot(dx, dy)); path.rotation.z = Math.atan2(dy, dx); path.material.opacity = u > .92 ? 0 : .5 * Math.sin(clamp(q, 0, 1) * Math.PI);
    f.rotation.z = Math.sin(t * .3) * .08 * b.live;
  };
  return b;
}

/* ---- Crossroads: three cars arrive and cross one after the other, the one on the right first; or a
   roundabout, where the car that enters waits. Loop 10 s. ---- */
export function buildCrossroads(P, parts){
  P = P || palette();
  const o = opts(partsOf('crossroads', parts), { move: true, kind: 'cross' }, parts), b = base(P), g = b.g, f = group(g), round = o.kind === 'round', S = 1.95, RW = .42;
  mesh(rbox(S * 2, S * 2, .16, .1), P.MAT.dim, f, 0, 0, -.1); const road = P.MAT.glossy;
  mesh(new THREE.BoxGeometry(S * 2, RW * 2, .02), road, f, 0, 0, 0); mesh(new THREE.BoxGeometry(RW * 2, S * 2, .02), road, f, 0, 0, .001);
  if (round){ mesh(new THREE.CylinderGeometry(1.08, 1.08, .024, 72), road, f, 0, 0, .002).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(.4, .46, .14, 56), P.MAT.accent, f, 0, 0, .07).rotation.x = Math.PI / 2; mesh(new THREE.ConeGeometry(.2, .5, 9), P.MAT.satin, f, 0, 0, .4).rotation.x = Math.PI / 2; }
  for (let i = 0; i < 4; i++){ const a = group(f); a.rotation.z = i * Math.PI / 2; for (let j = 0; j < 4; j++){ const x = (round ? 1.2 : .62) + j * .34; if (x < S - .1) mesh(new THREE.BoxGeometry(.18, .025, .012), P.MAT.satin, a, x, 0, .016); } const e = round ? 1.14 : RW + .06; mesh(new THREE.BoxGeometry(.035, RW - .06, .012), P.MAT.satin, a, e, .2 , .016); }
  /* Blocks of houses and trees at the four corners. */
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(function(q, i){ const c = round ? 1.45 : 1.18, h = [.42, .3, .5, .24][i]; mesh(rbox(.62, .62, h, .05), i % 2 ? P.MAT.satin : P.MAT.accent, f, q[0] * c, q[1] * c, h / 2); if (!round) mesh(new THREE.ConeGeometry(.13, .36, 9), P.MAT.ice, f, q[0] * .66, q[1] * 1.55, .18).rotation.x = Math.PI / 2; });
  const car = function(mat){ const c = group(f), n = group(c); n.scale.setScalar(round ? 1.08 : 1.32); mesh(rbox(.46, .25, .12, .05), mat, n, 0, 0, .12); mesh(rbox(.24, .2, .1, .05), P.MAT.ice, n, -.03, 0, .22); [[.14, .13], [.14, -.13], [-.14, .13], [-.14, -.13]].forEach(function(w){ mesh(new THREE.CylinderGeometry(.052, .052, .04, 18), P.MAT.glossy, n, w[0], w[1], .06); }); return c; };
  const cs = [car(P.MAT.accent), car(P.MAT.satin), car(P.MAT.ice)], marks = cs.map(function(c){ return mesh(new THREE.TorusGeometry(.42, .02, 8, 50), flat(P.ice, 0), c, 0, 0, .04); });
  f.rotation.x = -.82; f.rotation.z = .42; g.scale.setScalar(.86); let turn = 0;
  b.anchors = round ? [{ o: f, p: [-.4, S + .15, .1], side: 'top' }, { o: f, p: [.21, -S - .15, 0], side: 'bottom' }] : [{ o: f, p: [S + .15, .21, .1], side: 'right' }, { o: f, p: [.21, -S - .15, 0], side: 'bottom' }, { o: f, p: [-S - .15, -.21, .1], side: 'left' }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 10) / 10 : .22;
    if (round){
      const R = .8;
      /* The third arrives from below, waits until the ring is free on its left, joins, and leaves on the right. */
      const inn = ramp(u, 0, .18), go = clamp((u - .45) / .34, 0, 1), c = curve([[.21, -1.52, 0], [.3, -1.08, 0], [.62, -.55, 0], [.98, -.3, 0], [1.4, -.21, 0], [2.0, -.21, 0]]), p = go > 0 ? c.getPoint(easeIO(go)) : V(.21, -2.0 + .48 * inn, 0), n = go > 0 ? c.getTangent(easeIO(go)) : V(0, 1, 0);
      cs[2].position.copy(p); cs[2].rotation.z = Math.atan2(n.y, n.x); cs[2].scale.setScalar(tiny(fade(clamp(u / .8, 0, 1), .06, .06))); marks[2].material.opacity = win(u, .16, .2, .4, .44) * .9;
      /* The two others keep clear while it joins. */
      [0, 1].forEach(function(i){ const a = -Math.PI / 2 + (i ? 3.95 : 5.2) + TAU * u; cs[i].position.set(Math.cos(a) * R, Math.sin(a) * R, 0); cs[i].rotation.z = a + Math.PI / 2; }); return;
    }
    /* Car 1 comes from the right of car 0, car 0 from the right of car 2. Order: 1, 0, 2. */
    const dirs = [[0, 1, .21, 0], [-1, 0, 0, .21], [1, 0, 0, -.21]], when = [.42, .2, .64];
    cs.forEach(function(c, i){ const d = dirs[i], s = -1.95 + 1.18 * easeOut(u / .16) + 2.75 * ramp(u, when[i], when[i] + .22), k = fade(clamp((s + 1.98) / 3.95, 0, 1), .05, .05); c.position.set(d[2] + d[0] * s, d[3] + d[1] * s, 0); c.rotation.z = Math.atan2(d[1], d[0]); c.scale.setScalar(tiny(k * (1 - ramp(u, .94, .96)))); marks[i].material.opacity = win(u, when[i] - .07, when[i] - .02, when[i] + .1, when[i] + .16) * .95; });
    f.rotation.z = .42 + Math.sin(t * .28) * .08 * b.live;
  };
  return b;
}

export const WORLD_OBJECTS = [
  { id: 'eclipse', name: 'Solar eclipse', desc: 'The Moon slides between the Sun and the Earth, and its shadow crosses the Earth.', build: buildEclipse, loop: 10, rest: .5 },
  { id: 'black-hole', name: 'Black hole', desc: 'A black ball with a glowing disc bent around it; matter spirals in and is gone.', build: buildBlackHole, loop: 10, rest: .6 },
  { id: 'earthquake', name: 'Earthquake', desc: 'Two blocks of ground stick, then slip; waves spread from the focus and the seismograph jumps.', build: buildEarthquake, loop: 8, rest: .56 },
  { id: 'pitch', name: 'Football pitch', desc: 'Two teams from above: the attackers spread, a gap opens, the ball goes through.', build: buildPitch, loop: 9, rest: .46 },
  { id: 'crossroads', name: 'Crossroads', desc: 'Cars arrive and cross one after the other; or a roundabout where the one that enters waits.', build: buildCrossroads, loop: 10, rest: .18 }
];

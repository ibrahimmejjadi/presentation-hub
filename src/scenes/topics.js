/* 3D objects for signals and everyday subjects (25 Dec 2026): alarm bell, tuning, bee, antibodies,
   falling wall, smoke in a room, backup in two places, bread oven, loan. Asked for by the agents that
   tested the AI guide. */
import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';
import { TAU, V, mesh, group, glow, matte, flat, ramp, win, fade, tiny, curve, tube, lathe, smooth, capsule, plate, poly, rbox, orb, pawn, halo, opts, human, walk, tree, fire, cellG } from './kit3d.js';
import { cut as iconParts } from './icon3d.js';

/* ---- Alarm bell: it swings, the clapper strikes, rings of sound leave on both sides. Loop 6 s. ---- */
export function buildBell(P, parts){
  P = P || palette();
  const o = opts(partsOf('bell', parts), { move: true }, parts), b = base(P), g = b.g, sw = group(g, 0, 1.15, 0); b.noFloor = true;
  const prof = smooth([[0, 0], [.2, -.01], [.42, -.16], [.54, -.5], [.62, -.95], [.8, -1.32], [1.0, -1.55]], 40).concat([[1.0, -1.63], [.9, -1.63]], smooth([[.88, -1.55], [.7, -1.28], [.52, -.92], [.44, -.5], [.3, -.2], [0, -.12]], 34)), m2 = P.MAT.accent.clone(); m2.side = THREE.DoubleSide; m2.metalness = .75; m2.roughness = .2; m2.color.lerp(C(P.deep), .18);
  mesh(lathe(prof, 72), m2, sw); [-1.38, -1.18].forEach(function(y, i){ mesh(new THREE.TorusGeometry(i ? .735 : .87, .018, 8, 90), P.MAT.satin, sw, 0, y).rotation.x = Math.PI / 2; });
  mesh(new THREE.TorusGeometry(.13, .04, 12, 40), P.MAT.satin, sw, 0, .12); const cl = group(sw, 0, -.2, 0); mesh(new THREE.CylinderGeometry(.025, .025, 1.3, 14), P.MAT.satin, cl, 0, -.65); orb(.17, P.MAT.glossy, cl, 0, -1.4);
  /* A band of studs, a hanger with its straps, a rope with a knot. */
  for (let i = 0; i < 30; i++){ const a = i / 30 * TAU; orb(.034, P.MAT.satin, sw, Math.cos(a) * .79, -1.28, Math.sin(a) * .79); }
  [.5, .36].forEach(function(q, i){ mesh(new THREE.TorusGeometry(q, .016, 8, 80), P.MAT.satin, sw, 0, i ? -.13 : -.34).rotation.x = Math.PI / 2; });
  mesh(rbox(2.1, .2, .36, .06), P.MAT.dim, g, 0, 1.46); [-.86, .86].forEach(function(x){ mesh(rbox(.12, .3, .42, .03), P.MAT.satin, g, x, 1.46); const br = mesh(rbox(.1, .56, .16, .03), P.MAT.dim, g, x * .84, 1.24); br.rotation.z = x > 0 ? -.8 : .8; }); mesh(new THREE.CylinderGeometry(.05, .05, .7, 20), P.MAT.satin, g, 0, 1.3).rotation.x = Math.PI / 2;
  const hit = halo(P.MAT.ice.color, .9, g, 0); const rings = [];
  for (let i = 0; i < 8; i++){ const s = i % 2 ? 1 : -1, m = mesh(new THREE.TorusGeometry(1, .022, 10, 60, 1.25), flat(P.ice, 0), g, 0, .12); rings.push({ m: m, s: s, k: Math.floor(i / 2) }); }
  g.scale.setScalar(1.1); g.position.y = -.1; b.anchors = [{ o: g, p: [0, 1.62, 0], side: 'top' }, { o: g, p: [1.95, -1.2, 0], side: 'bottom' }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 6) / 6 : .4, pow = o.move ? win(u, 0, .08, .78, .96) * (.15 + .85 * b.live) : 0, a = Math.sin(t * 8.4) * .3 * pow; sw.rotation.z = a; cl.rotation.z = -Math.sin(t * 8.4 - .9) * .42 * pow; sw.rotation.y = .3; const st = Math.max(0, Math.cos(t * 8.4 * 2 - .3)); hit.position.set((Math.sin(t * 8.4 - .6) > 0 ? 1 : -1) * .78, -.36, .55); hit.material.opacity = Math.pow(st, 10) * .9 * pow;
    rings.forEach(function(q){ const s = o.move ? ((t * .85 + q.k / 4) % 1) : (q.k + .6) / 4.4, r = 1.02 + s * 1.15; q.m.scale.setScalar(r); q.m.rotation.z = q.s > 0 ? -.625 : Math.PI - .625; q.m.material.opacity = .9 * fade(s, .15, .7) * (o.move ? Math.max(win(u, .04, .1, .84, .96), 1 - b.live) : 1); });
  };
  return b;
}

/* ---- Tuning: one steady wave above; three others wobble, then fall into step with it. Loop 9 s. ---- */
export function buildTuning(P, parts){
  P = P || palette();
  const o = opts(partsOf('tuning', parts), { move: true }, parts), b = base(P), g = b.g, N = 150, geo = new THREE.SphereGeometry(1, 10, 8), rows = [], M = new THREE.Matrix4(); b.noFloor = true;
  for (let r = 0; r < 4; r++){ const mat = r ? P.MAT.satin.clone() : glow(P.MAT.accent, .8), im = new THREE.InstancedMesh(geo, mat, N); im.frustumCulled = false; g.add(im); const y = 1.2 - r * .78 - (r ? .12 : 0), n = { material: r ? P.MAT.dim.clone() : glow(P.MAT.accent, 1) }, ic = group(g, -2.05, y, .02), solid = iconParts(['microphone', 'guitar', 'piano-keys', 'music-notes'][r]); ic.scale.setScalar(r ? .125 : .16); solid.body.forEach(function(q){ mesh(q.geo, P.MAT.glossy, ic, q.c.x, q.c.y, q.c.z); }); solid.frame.forEach(function(q){ mesh(q.geo, n.material, ic, q.c.x, q.c.y, q.c.z); }); mesh(new THREE.CylinderGeometry(r ? .3 : .37, r ? .3 : .37, .07, 48), P.MAT.satin, g, -2.05, y, -.14).rotation.x = Math.PI / 2; const ok = mesh(new THREE.TorusGeometry(r ? .32 : .39, .022, 10, 60), flat(P.accent, 0), g, -2.05, y); rows.push({ im: im, y: y, n: n, ok: ok, f: [1, 1.32, .72, 1.55][r], ph: [0, 1.4, 2.6, .7][r], w: [0, .5, .62, .74][r] }); }
  const link = mesh(new THREE.BoxGeometry(.014, 2.6, .014), flat(P.accent, .35), g, -2.05, 0, -.05);
  g.scale.setScalar(1.02); g.position.y = .1; g.rotation.set(.1, -.3, 0); let ok = 0; b.anchors = [{ o: g, p: [-2.05, 1.5, 0], side: 'top' }, { o: g, p: [2.05, -.6, 0], side: 'right' }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 9) / 9 : .8, end = 1 - ramp(u, .94, 1), ph = o.move ? t * 3 : 2;
    rows.forEach(function(q, r){ const k = r ? ramp(u, q.w - .24, q.w) * end : 1, f = 1 + (q.f - 1) * (1 - k), am = .2 + (r ? .09 * Math.sin(t * 2.2 + r) * (1 - k) : 0); if (r) ok = k;
      for (let i = 0; i < N; i++){ const x = i / (N - 1), noise = (1 - k) * .1 * Math.sin(x * 41 + t * 5 + r * 3), y = Math.sin(x * TAU * 2.6 * f - ph * (1 + (q.f - 1) * (1 - k) * .4) + q.ph * (1 - k)) * am + noise, s = (r ? .03 + .014 * k : .055) * (.35 + .65 * Math.min(1, x * 14, (1 - x) * 14)); M.makeScale(s, s, s); M.setPosition(-1.62 + x * 3.7, q.y + y, 0); q.im.setMatrixAt(i, M); }
      q.im.instanceMatrix.needsUpdate = true; if (r){ q.im.material.color.copy(P.MAT.satin.color).lerp(P.MAT.accent.color, k); q.n.material.color.copy(P.MAT.dim.color).lerp(P.MAT.accent.color, k); } q.ok.material.opacity = r ? k * .9 : .9; });
    link.material.opacity = .15 + .3 * ok; g.rotation.y = -.3 + Math.sin(t * .35) * .14 * b.live;
  };
  return b;
}

/* ---- Honey bee: it hovers over the comb and dances a figure of eight, shaking its body on the
   straight line. Loop 8 s. ---- */
export function buildBee(P, parts){
  P = P || palette();
  const o = opts(partsOf('bee', parts), { move: true }, parts), b = base(P), g = b.g, comb = group(g, 0, -1.25, 0), hex = poly([0, 1, 2, 3, 4, 5].map(function(i){ return [Math.cos(i * TAU / 6 + TAU / 12) * .36, Math.sin(i * TAU / 6 + TAU / 12) * .36]; }));
  const hole = new THREE.Path(); for (let i = 0; i <= 6; i++){ const a = -(i * TAU / 6 + TAU / 12); hole[i ? 'lineTo' : 'moveTo'](Math.cos(a) * .27, Math.sin(a) * .27); } hex.holes.push(hole); const cell = plate(hex, .26, .012), cap = new THREE.CylinderGeometry(.27, .27, .1, 6), honey = glow(P.MAT.accent, .8); honey.roughness = .08; honey.metalness = .1;
  for (let q = -3; q <= 3; q++) for (let r = -2; r <= 2; r++){ const x = (q + r / 2) * .65, z = r * .56; if (Math.hypot(x, z * 1.25) > 1.95) continue; const c = mesh(cell, P.MAT.satin, comb, x, 0, z); c.rotation.x = Math.PI / 2; const f = mesh(cap, (q * 7 + r * 3 + 40) % 3 ? honey : P.MAT.dim, comb, x, -.05 + ((q + r + 9) % 3) * .03, z); f.rotation.y = 0; }
  const bee = group(g), abd = group(bee, -.42, 0, 0), dark = P.MAT.glossy; const A = mesh(lathe(smooth([[0, -.62], [.13, -.52], [.29, -.22], [.32, .08], [.22, .34], [0, .42]], 34), 44), P.MAT.accent, abd); A.rotation.z = -Math.PI / 2 + .12;
  [-.36, -.14, .08].forEach(function(x, i){ const r = [.24, .315, .325][i], m = mesh(new THREE.CylinderGeometry(r + .012, r + .012, .1, 44), dark, A, 0, x); m.scale.set(1, 1, 1); }); const sting = mesh(new THREE.ConeGeometry(.03, .14, 12), dark, A, 0, -.66); sting.rotation.x = Math.PI;
  const th = orb(.29, matte(P.MAT.satin), bee, .16, .06); th.scale.set(.3, .27, .27); const head = group(bee, .52, .02, 0); orb(.19, dark, head); [-1, 1].forEach(function(s){ const e = orb(.085, P.MAT.ice, head, .09, .05, s * .13); e.scale.set(.06, .1, .06); tube([[.1, .14, s * .05], [.22, .3, s * .1], [.36, .3, s * .14]], .014, dark, head, 16); });
  const fur = new THREE.ConeGeometry(.02, .075, 6); fur.translate(0, .03, 0); for (let i = 0; i < 170; i++){ const y = 1 - (i + .5) / 170 * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * q, y, Math.sin(a) * q), m = mesh(fur, i % 3 ? P.MAT.satin : P.MAT.accent, bee, .16 + d.x * .28, .06 + d.y * .25, d.z * .25); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); }
  const wingS = new THREE.Shape(); wingS.moveTo(0, 0); wingS.bezierCurveTo(.1, .5, -.05, .95, -.32, .98); wingS.bezierCurveTo(-.55, .95, -.42, .35, 0, 0); const wM = new THREE.MeshPhysicalMaterial({ color: P.MAT.ice.color, transparent: true, opacity: .62, roughness: .15, metalness: 0, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }), wg = new THREE.ShapeGeometry(wingS, 24), wings = [];
  [-1, 1].forEach(function(s){ [[.16, 1.05], [-.02, .72]].forEach(function(q){ const pv = group(bee, q[0], .28, s * .08); const m = mesh(wg, wM, pv); m.scale.setScalar(q[1]); [[[0, 0, .004], [-.02, .5, .004], [-.2, .93, .004]], [[-.01, .2, .004], [-.2, .5, .004], [-.4, .72, .004]], [[0, .1, .004], [.03, .4, .004], [-.02, .72, .004]]].forEach(function(l){ tube(l, .008, P.MAT.satin, m, 14); }); wings.push({ p: pv, s: s }); }); [.3, .14, -.04].forEach(function(x){ tube([[x, -.12, s * .16], [x + .03, -.3, s * .3], [x - .04, -.46, s * .34]], .018, dark, bee, 14); }); });
  /* The flower she speaks about. */
  const fw = group(g, 1.95, -1.1, -.55); tube([[0, -.3, 0], [.05, .2, 0], [-.04, .75, 0]], .028, P.MAT.dim, fw, 24); const fh = group(fw, -.04, .82, 0); fh.rotation.set(.75, 0, .25); for (let i = 0; i < 9; i++){ const a = i / 9 * TAU, p = orb(1, P.MAT.ice, fh, Math.cos(a) * .24, 0, Math.sin(a) * .24); p.scale.set(.19, .035, .09); p.rotation.y = -a; } orb(.13, honey, fh, 0, .03).scale.y = .08; [-1, 1].forEach(function(q){ const l = orb(1, P.MAT.accent, fw, q * .16, .12 + q * .08); l.scale.set(.17, .025, .08); l.rotation.z = q * .5; });
  bee.scale.setScalar(1.2); const track = []; for (let i = 0; i < 40; i++) track.push(orb(.026, flat(P.accent, .0), g)); g.scale.setScalar(1.06); g.position.set(-.12, .05, 0); g.rotation.x = .32;
  /* The dance: a straight run in the middle, then back by the right, the run again, back by the left. */
  const eight = function(q){ q = ((q % 1) + 1) % 1; const h = q < .5 ? 0 : 1, s = (q % .5) * 2, side = h ? -1 : 1; if (s < .4){ const k = s / .4; return [-.6 + 1.2 * k, 0]; } const a = (s - .4) / .6 * Math.PI; return [.6 * Math.cos(a), side * .78 * Math.sin(a)]; };
  b.anchors = [{ o: bee, p: [0, 1.32, 0], side: 'top' }, { o: comb, p: [-.6, -.35, 1.75], side: 'bottom' }];
  track.forEach(function(m, i){ const q = eight(i / 40); m.position.set(q[0] * 1.35, -.82, q[1]); });
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 8) / 8 : .12, p = eight(u), n = eight(u + .012), run = (u % .5) * 2 < .4 ? 1 : 0, wag = run * Math.sin(t * 46) * .2 * b.live, dir = Math.atan2(-(n[1] - p[1]), (n[0] - p[0]) * 1.35);
    bee.position.set(p[0] * 1.35, -.08 + Math.sin(t * 3) * .05 * b.live, p[1]); let d = dir - bee.rotation.y; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; bee.rotation.y = dir; abd.rotation.y = wag * 1.4; bee.rotation.x = wag * .5;
    wings.forEach(function(w){ w.p.rotation.set(w.s * (.75 + .38 * Math.sin(t * 58) * b.live), 0, .12); }); track.forEach(function(m){ m.material.opacity = .75; });
  };
  return b;
}

/* ---- Antibodies: a germ covered with spikes; the first antibody finds the right shape, then many
   come and lock on its spikes until it is covered. Loop 9 s. ---- */
export function buildAntibodies(P, parts){
  P = P || palette();
  const o = opts(partsOf('antibodies', parts), { move: true }, parts), b = base(P), g = b.g, germ = group(g), R = .74; b.noFloor = true;
  const gm = new THREE.MeshStandardMaterial({ color: C(P.deep).multiplyScalar(.9), metalness: .2, roughness: .5, emissive: C(P.deep), emissiveIntensity: .2 }); orb(R, gm, germ); for (let i = 0; i < 90; i++){ const y = 1 - (i + .5) / 90 * 2, q = Math.sqrt(1 - y * y), a = i * 2.39996; orb(.05 + .035 * ((i * 7) % 5) / 5, i % 4 ? gm : P.MAT.dim, germ, Math.cos(a) * q * (R - .01), y * (R - .01), Math.sin(a) * q * (R - .01)); } const spikes = [], N = 20, spike = lathe(smooth([[.05, 0], [.035, .12], [.04, .2], [.1, .27], [.09, .33], [0, .35]], 22), 20);
  for (let i = 0; i < N; i++){ const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = V(Math.cos(a) * r, y, Math.sin(a) * r), s = group(germ); s.position.copy(d).multiplyScalar(R - .02); s.quaternion.setFromUnitVectors(V(0, 1, 0), d); mesh(spike, P.MAT.accent, s); for (let k = 0; k < 3; k++) orb(.055, P.MAT.accent, s, Math.cos(k * TAU / 3) * .055, .31, Math.sin(k * TAU / 3) * .055); spikes.push({ d: d, s: s }); }
  /* An antibody: a Y whose two tips fit the spikes. Its foot points outward. */
  const Y = function(){ const y = group(germ); mesh(capsule(.052, .3), P.MAT.satin, y, 0, .3); [-1, 1].forEach(function(s){ const a = mesh(capsule(.05, .24), P.MAT.satin, y, 0, .3); a.rotation.z = s * 2.35; const c = mesh(capsule(.052, .05), P.MAT.ice, y, s * .175, .125); c.rotation.z = s * 2.35; }); return y; };
  const abs = spikes.map(function(q, i){ const y = Y(); y.quaternion.copy(q.s.quaternion); return { y: y, d: q.d, i: i, at: i === 6 ? .1 : .4 + ((i * 7) % N) / N * .3, w: V(Math.sin(i * 5.1), Math.cos(i * 3.3), Math.sin(i * 2.2)) }; }); g.scale.setScalar(1.06); let all = 0;
  const blood = [], bm = matte(P.MAT.dim), bm2 = matte(P.MAT.dim); bm2.color.lerp(P.MAT.accent.color, .35); for (let i = 0; i < 9; i++){ const m = mesh(cellG, i % 2 ? bm : bm2, g); m.scale.setScalar(.2 + .05 * (i % 3)); blood.push({ m: m, s: i / 9, y: [1.45, -1.3, .75, -1.6, 1.7, -.6, 1.1, -1.0, .2][i], z: -1.5 - (i % 3) * .4 }); }
  const white = group(g), wm = new THREE.MeshPhysicalMaterial({ color: P.MAT.satin.color, transparent: true, opacity: .42, roughness: .3, metalness: 0, clearcoat: .6, depthWrite: false }); for (let i = 0; i < 16; i++){ const y = 1 - (i + .5) / 16 * 2, q = Math.sqrt(1 - y * y), a = i * 2.4; orb(.5, wm, white, Math.cos(a) * q * .72, y * .72, Math.sin(a) * q * .72); } const core1 = orb(.42, P.MAT.dim, white, .75, .35, -.2), core2 = orb(.34, P.MAT.dim, white, .85, -.25, -.1);
  b.anchors = [{ o: g, p: [-1.35, -1.1, .4], side: 'left' }, { o: g, p: [1.4, 1.15, .3], side: 'right', show: function(){ return all > .5; } }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 9) / 9 : .82, out = ramp(u, .93, 1); all = ramp(u, .55, .72);
    blood.forEach(function(q){ const x = ((t * .16 + q.s) % 1) * 7 - 3.5; q.m.position.set(x, q.y + Math.sin(t * .7 + q.s * 9) * .08, q.z); q.m.rotation.set(1.1 + t * .3 + q.s * 8, 0, .5 + t * .2 + q.s * 5); });
    const eat = ramp(u, .72, .86), away = ramp(u, .92, .99); white.position.set(3.7 - 3.55 * eat + away * -.0, .1 * (1 - eat), 0); white.scale.setScalar(tiny((.72 + .42 * eat) * (1 - away))); white.rotation.set(0, Math.sin(t * .6) * .1, Math.sin(t * .8) * .08); white.visible = u > .66;
    abs.forEach(function(q){ const k = easeOut(clamp((u - q.at) / .2, 0, 1)), far = 3.1 - (3.1 - 1.03) * k + out * 1.6; q.y.position.copy(q.d).multiplyScalar(far - .12).addScaledVector(q.w, (1 - k) * .5); q.y.scale.setScalar(tiny(clamp((u - q.at) / .06, 0, 1) * (1 - out))); });
    germ.rotation.set(.2 + Math.sin(t * .4) * .1, t * .32, 0); const tr = Math.sin(t * 17) * .012 * all * (1 - out) * b.live; germ.position.x = tr; gm.color.copy(C(P.deep).multiplyScalar(.9)).lerp(P.MAT.dim.color, all * (1 - out) * .8); germ.scale.setScalar(1 - .07 * all * (1 - out));
  };
  return b;
}

/* ---- Falling wall: a row of concrete panels; one cracks loose, tips over, light comes through and
   people from both sides meet. Loop 9 s. ---- */
export function buildWall(P, parts){
  P = P || palette();
  const o = opts(partsOf('wall', parts), { move: true }, parts), b = base(P), g = b.g, stone = matte(P.MAT.satin), pw = .72, H = 1.75; stone.color.multiplyScalar(.82);
  mesh(rbox(4.6, 2.3, .14, .1), P.MAT.glossy, g, 0, -1.0, 0).rotation.x = Math.PI / 2; const ps = [], pipe = new THREE.CylinderGeometry(.13, .13, pw - .03, 32); pipe.rotateZ(Math.PI / 2);
  for (let i = 0; i < 6; i++){ const x = (i - 2.5) * pw, p = group(g, x, -.93, 0); mesh(rbox(pw - .03, H, .13, .03), stone, p, 0, H / 2, 0); mesh(pipe, stone, p, 0, H + .05, 0); mesh(rbox(pw - .03, .1, .62, .03), stone, p, 0, .05, .16); ps.push(p); }
  /* Paint on the panels, and the panel's broken pieces. */
  const paint = [[0, [[[-.27, .8, 0], [-.14, .98, 0], [0, .8, 0], [.14, .98, 0], [.27, .8, 0]], [[-.27, .6, 0], [-.14, .78, 0], [0, .6, 0], [.14, .78, 0], [.27, .6, 0]]], P.MAT.accent], [1, [[[-.22, 1.25], [0, 1.42], [.22, 1.2], [0, .95], [-.22, 1.25]]], P.MAT.dim], [3, [[[-.25, .7], [.25, 1.1]], [[-.25, 1.1], [.25, .7]]], P.MAT.accent], [4, [[[0, .62], [-.23, .95], [-.12, 1.14], [0, 1.0], [.12, 1.14], [.23, .95], [0, .62]]], P.MAT.accent], [5, [[[.21, .84], [0, 1.06], [-.21, .84], [0, .62], [.14, .8], [.02, .93], [-.09, .82]]], P.MAT.dim]]; paint.forEach(function(q){ q[1].forEach(function(l){ tube(l.map(function(p){ return [p[0], p[1], .075]; }), .026, q[2], ps[q[0]], 50); }); });
  const rub = new THREE.DodecahedronGeometry(1, 0), bits = []; for (let i = 0; i < 16; i++) bits.push({ m: mesh(rub, stone, g), a: i * 2.4, k: .035 + .05 * ((i * 7) % 5) / 5, d: .35 + .5 * ((i * 3) % 8) / 8 });
  /* The cracks on the panel that falls. */
  const cr = group(ps[2]), cm = new THREE.MeshBasicMaterial({ color: C('#0A1020') }); [[[0, 1.2], [.08, .95], [-.06, .75], [.05, .5]], [[.08, .95], [.24, 1.05], [.33, .98]], [[-.06, .75], [-.22, .62], [-.33, .68]]].forEach(function(l){ for (let i = 1; i < l.length; i++){ const a = l[i - 1], c = l[i], m = mesh(new THREE.BoxGeometry(Math.hypot(c[0] - a[0], c[1] - a[1]) + .02, .022, .02), cm, cr, (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, .075); m.rotation.z = Math.atan2(c[1] - a[1], c[0] - a[0]); } });
  const light = mesh(new THREE.PlaneGeometry(pw * 1.05, 1.5), flat(P.ice, 0), g, ps[2].position.x, -.91, .85); light.rotation.x = -Math.PI / 2; const hl = halo(P.MAT.ice.color, 2.6, g, 0); hl.position.set(ps[2].position.x, .0, -.55);
  const front = [[-1.45, .95], [-.95, .75], [-.1, .95], [.6, .8]].map(function(q, i){ const h = human(i % 2 ? P.MAT.accent : P.MAT.dim, P.MAT.ice, g, q[0], -.93, q[1], .78); h.g.rotation.y = Math.PI / 2; return { h: h, p: h.g, x: q[0], z: q[1], i: i }; }), back = [[-.75, -.8], [-.2, -.95], [.5, -.75]].map(function(q, i){ const h = human(i % 2 ? P.MAT.dim : P.MAT.accent, P.MAT.ice, g, q[0], -.93, q[1], .78); h.g.rotation.y = -Math.PI / 2; return { h: h, p: h.g, x: q[0], z: q[1], i: i + 4 }; });
  const dust = []; for (let i = 0; i < 12; i++) dust.push({ m: orb(.1, stone, g), a: i * 2.4, s: (i * 5 % 12) / 12 }); g.scale.setScalar(1.0); g.position.y = -.02; g.rotation.x = .26; const X = ps[2].position.x;
  b.anchors = [{ o: g, p: [1.4, .98, 0], side: 'top' }, { o: g, p: [X, 1.02, 0], side: 'top', show: function(){ return hl.material.opacity > .2; } }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 9) / 9 : .72, sh = win(u, .12, .18, .32, .36) * b.live, f = clamp((u - .34) / .12, 0, 1), fall = f * f, back2 = ramp(u, .93, 1), a = 1.5 * fall * (1 - back2); ps[2].rotation.x = a + Math.sin(t * 38) * .02 * sh; ps[2].position.z = .0 + .1 * fall * (1 - back2); ps[2].position.y = -.93 + .06 * fall * (1 - back2);
    cr.visible = u > .14 && back2 < .5; const open = ramp(u, .42, .52) * (1 - back2); light.material.opacity = .4 * open; hl.material.opacity = .75 * open;
    dust.forEach(function(q){ const s = clamp((u - .455 - q.s * .02) / .2, 0, 1), e = easeOut(s); q.m.position.set(X + Math.cos(q.a) * (.2 + e * .7), -.85 + e * .35 * (1 + q.s), 1.1 + Math.sin(q.a) * e * .6); q.m.scale.setScalar(tiny(s > 0 && s < 1 ? .13 * Math.sin(Math.PI * Math.sqrt(s)) : 0)); });
    const go = ramp(u, .54, .74) * (1 - back2), step = Math.abs(Math.sin(t * 7)) * .05 * win(u, .54, .57, .71, .75), hop = Math.abs(Math.sin(t * 5)) * .09 * win(u, .74, .78, .9, .94) * b.live, back3 = ramp(u, .3, .4) * (1 - ramp(u, .54, .6));
    back.forEach(function(q, i){ q.p.position.set(q.x + (X + (i - 1) * .3 - q.x) * go, -.93 + step + hop + go * .12, q.z + ([.35, .62, .32][i] - q.z) * go); });
    front.forEach(function(q, i){ q.p.position.set(q.x + ((X + [-.62, -.32, .36, .68][i]) - q.x) * go + (q.x < X ? -.22 : .25) * back3 * (i === 1 || i === 2 ? 1 : .3), -.93 + step + hop, q.z + ([.62, 1.02, 1.0, .6][i] - q.z) * go); }); bits.forEach(function(q){ const s = clamp((u - .455) / .1, 0, 1), e = easeOut(s); q.m.position.set(X + Math.cos(q.a) * q.d * e * 1.3, -.9 + q.k + Math.sin(s * Math.PI) * .4, 1.0 + Math.sin(q.a) * q.d * e * .55); q.m.scale.setScalar(tiny(s > 0 ? q.k * (1 - back2) : 0)); q.m.rotation.set(q.a + e * 4, q.a * 2, e * 3); });
    const joy = ramp(u, .74, .8) * (1 - ramp(u, .92, .95)), moving = win(u, .54, .57, .71, .75); front.concat(back).forEach(function(q){ walk(q.h, t * 9 + q.i, moving); const up1 = joy * (2.5 + .35 * Math.sin(t * 7 + q.i * 2) * b.live); q.h.arms[0].rotation.x = -up1; q.h.arms[1].rotation.x = up1; const turn = q.i > 3 ? -Math.PI / 2 : Math.PI / 2; q.p.rotation.y = turn + (q.i > 3 ? 0 : -1) * joy * Math.PI * .8 * (q.i % 2 ? 1 : -1) * .5; });
    g.rotation.y = -.34 + Math.sin(t * .3) * .16 * b.live;
  };
  return b;
}

/* ---- Smoke in a room: the fire starts, the smoke gathers under the ceiling and comes down; the
   person bends low, where the air is clear, and leaves by the door. Loop 10 s. ---- */
export function buildSmoke(P, parts){
  P = P || palette();
  const o = opts(partsOf('smoke', parts), { move: true }, parts), b = base(P), g = b.g, W = 1.9, H = 2.1, D = 1.5, y0 = -1.15, wallM = P.MAT.dim;
  mesh(new THREE.BoxGeometry(W * 2 + .12, .12, D + .1), P.MAT.glossy, g, 0, y0 - .06); mesh(new THREE.BoxGeometry(W * 2 + .12, H, .08), wallM, g, 0, y0 + H / 2, -D / 2); mesh(new THREE.BoxGeometry(.08, H, D), wallM, g, -W, y0 + H / 2, 0); mesh(new THREE.BoxGeometry(W * 2 + .12, .06, D * .45), P.MAT.glossy, g, 0, y0 + H + .03, -D * .275);
  /* The door, on the right, and the sign above it. */
  const dw = .62, dh = 1.25, dx = 1.32; mesh(new THREE.BoxGeometry(dw + .12, dh + .06, .1), P.MAT.satin, g, dx, y0 + dh / 2 + .03, -D / 2 + .01); mesh(new THREE.BoxGeometry(dw, dh, .12), glow(P.MAT.ice, .9), g, dx, y0 + dh / 2, -D / 2 + .012); const sign = mesh(rbox(.46, .17, .05, .03), glow(P.MAT.accent, 1.2), g, dx, y0 + dh + .24, -D / 2 + .08);
  mesh(rbox(.7, .5, .06, .03), P.MAT.ice, g, -.2, y0 + 1.15, -D / 2 + .05); mesh(new THREE.BoxGeometry(.7, .04, .42), P.MAT.satin, g, -.35, y0 + .46, -.38); [-.65, -.05].forEach(function(x){ mesh(new THREE.BoxGeometry(.04, .46, .38), P.MAT.satin, g, x, y0 + .23, -.38); });
  const bin = group(g, -1.42, y0, .05); mesh(new THREE.CylinderGeometry(.2, .16, .34, 28), P.MAT.satin, bin, 0, .17); const burn = fire(P, bin, 0, .3, 0, 1.15, 6); const lampM = glow(P.MAT.accent, 1), lamp = mesh(lathe(smooth([[.12, 0], [.11, .07], [0, .12]], 14), 24), lampM, g, .55, y0 + H - .02, -.1); lamp.rotation.x = Math.PI; const red = halo(P.MAT.accent.color, .9, g, .5); red.position.set(.55, y0 + H - .1, .0);
  const ext = group(g, .72, y0 + .55, -D / 2 + .13); mesh(capsule(.075, .28), P.MAT.accent, ext); mesh(new THREE.CylinderGeometry(.03, .04, .08, 14), P.MAT.satin, ext, 0, .38); tube([[0, .4, 0], [.1, .38, .02], [.11, .2, .04]], .014, P.MAT.glossy, ext, 14); const chair = group(g, -.92, y0, -.12); mesh(rbox(.3, .04, .3, .015), P.MAT.accent, chair, 0, .27); mesh(rbox(.04, .34, .3, .015), P.MAT.accent, chair, -.14, .45); [[-.12, .12], [.12, .12], [-.12, -.12], [.12, -.12]].forEach(function(q){ mesh(new THREE.CylinderGeometry(.014, .014, .27, 8), P.MAT.satin, chair, q[0], .135, q[1]); }); [[-.5, .5], [-.22, .49]].forEach(function(q, i){ mesh(rbox(.2, .02, .15, .008), i ? P.MAT.ice : P.MAT.accent, g, q[0], y0 + q[1], -.36).rotation.y = i * .4; }); for (let i = 0; i < 9; i++) mesh(new THREE.BoxGeometry(.004, .004, D), P.MAT.satin, g, -W + .2 + i * .44, y0 + .003, 0);
  const sm = matte(P.MAT.satin); sm.color.multiplyScalar(.34); const cloud = [], rise = []; for (let i = 0; i < 46; i++){ const x = ((i * 17) % 46) / 46, z = ((i * 29) % 46) / 46; cloud.push({ m: orb(.2, sm, g), x: -W + .25 + x * (W * 2 - .5), z: -D / 2 + .22 + z * (D - .5), y: ((i * 7) % 10) / 10, d: x }); } for (let i = 0; i < 9; i++) rise.push({ m: orb(.1, sm, g), s: i / 9 });
  const pr = human(P.MAT.accent, P.MAT.ice, g, -.35, y0, .32, 1.02), man = pr.g;
  g.scale.setScalar(1.06); g.position.y = .04; g.rotation.x = .16; let low = 0; b.anchors = [{ o: g, p: [-.6, y0 + H + .12, 0], side: 'top', show: function(){ return low > .3; } }, { o: g, p: [-.2, y0 - .22, .8], side: 'bottom' }, { o: g, p: [W + .12, y0 + .85, 0], side: 'right' }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 10) / 10 : .55, fire1 = ramp(u, .02, .14) * (1 - ramp(u, .94, 1)), fill = clamp((u - .1) / .42, 0, 1) * (1 - ramp(u, .93, 1)); low = fill;
    burn(t, fire1, b.live); lampM.emissiveIntensity = .6 + 1.6 * Math.max(0, Math.sin(t * 7)) * clamp(fire1 * 3, 0, 1); red.material.opacity = .75 * Math.max(0, Math.sin(t * 7)) * clamp(fire1 * 3, 0, 1);
    rise.forEach(function(q){ const s = (t / 2.2 + q.s) % 1; q.m.position.set(-1.42 + Math.sin(t * 2 + q.s * 9) * .06, y0 + .75 + s * 1.1, .05); q.m.scale.setScalar(tiny((.06 + .12 * s) * fade(s, .15, .15) * fire1 * clamp((u - .06) / .06, 0, 1))); });
    cloud.forEach(function(q, i){ const k = clamp(fill * 1.9 - q.d * .9, 0, 1), drop = .2 + fill * .62 * q.y; q.m.position.set(q.x + Math.sin(t * .8 + i) * .05 * b.live, y0 + H - .06 - drop * k, q.z + Math.cos(t * .7 + i * 2) * .04 * b.live); q.m.scale.setScalar(tiny(k * (.2 + .1 * ((i * 3) % 5) / 5))); });
    const bend = ramp(u, .34, .46), go = ramp(u, .48, .82), gone = ramp(u, .82, .87); const going = win(u, .48, .52, .78, .82); walk(pr, t * 10, going * .75); pr.body.rotation.z = -1.05 * bend; pr.head.rotation.z = .7 * bend; pr.hips.position.y = .44 - .13 * bend; pr.legs.forEach(function(l, i){ l.rotation.z += .25 * bend * (i ? 1 : .4); l.scale.y = 1 - .27 * bend; }); if (bend > .02){ pr.arms[0].rotation.z = 1.1 * bend + pr.arms[0].rotation.z * .5; pr.arms[1].rotation.z = 2.5 * bend; } man.rotation.y = ramp(u, .72, .8) * 1.35; man.position.set(-.35 + go * (dx + .35), y0 + Math.abs(Math.sin(t * 10)) * .02 * going, .32 - ramp(u, .72, .86) * .92); man.scale.setScalar(tiny(1.02 * (1 - gone) * ramp(u, 0, .04))); sign.material.emissiveIntensity = 1 + .5 * Math.sin(t * 5) * b.live; g.rotation.y = -.16 + Math.sin(t * .3) * .14 * b.live;
  };
  return b;
}

/* ---- Backup in two places: the data is copied near and far; a disaster takes the server and the
   near copy; the far copy rebuilds everything. Loop 11 s. ---- */
export function buildBackup(P, parts){
  P = P || palette();
  const o = opts(partsOf('backup', parts), { move: true }, parts), b = base(P), g = b.g, isle = function(x, w){ mesh(rbox(w, 1.5, .16, .12), P.MAT.glossy, g, x, -1.12, 0).rotation.x = Math.PI / 2; };
  isle(-1.12, 2.35); isle(1.72, 1.25);
  const rack = function(x, n, h, lit){ const r = group(g, x, -1.04, 0), box = group(r), m = P.MAT.dim.clone(), l = glow(P.MAT.accent, 1.1); mesh(rbox(.72, n * h + .1, .62, .05), m, box, 0, (n * h + .1) / 2); for (let i = 0; i < n; i++){ mesh(rbox(.6, h - .06, .04, .02), P.MAT.satin, box, 0, .08 + h / 2 + i * h, .32); orb(.028, l, box, .2, .08 + h / 2 + i * h, .35); mesh(new THREE.BoxGeometry(.28, .025, .02), P.MAT.glossy, box, -.08, .08 + h / 2 + i * h, .345); } return { r: r, box: box, l: l, m: m }; };
  const main = rack(-1.68, 5, .27), near = rack(-.55, 3, .27), far = rack(1.72, 3, .27); halo(P.MAT.accent.color, 2.1, far.r, .28).position.set(0, .5, -.4); const dome = mesh(new THREE.SphereGeometry(.82, 40, 20, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: P.MAT.ice.color, transparent: true, opacity: .16, roughness: .1, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }), g, 1.72, -1.03);
  const c1 = curve([[-1.4, -.5, .3], [-1.12, -.25, .4], [-.8, -.5, .3]]), c2 = curve([[-1.4, .1, .2], [-.2, 1.15, .2], [1.1, .75, .2], [1.65, -.1, .2]]), dots = [], bk = [], dm = glow(P.MAT.ice, 1.2); for (let i = 0; i < 6; i++) dots.push({ m: orb(.045, dm, g), c: c1, s: i / 6 }); for (let i = 0; i < 12; i++) dots.push({ m: orb(.05, dm, g), c: c2, s: i / 12 }); for (let i = 0; i < 14; i++) bk.push({ m: orb(.055, glow(P.MAT.accent, 1.5), g), s: i / 14 });
  tube([[-1.35, -.98, .42], [-1.12, -1.0, .55], [-.88, -.98, .42]], .022, P.MAT.accent, g, 20); const sea = mesh(new THREE.CylinderGeometry(1.0, 1.0, .05, 64), glow(P.MAT.accent, .4), g, 1.72, -1.2); [1.12, 1.28].forEach(function(q, i){ mesh(new THREE.TorusGeometry(q, .012, 8, 90), flat(P.accent, .5 - i * .2), g, 1.72, -1.2).rotation.x = Math.PI / 2; }); const palm = group(g, 2.28, -1.03, .42); tube([[0, 0, 0], [.05, .3, 0], [.0, .58, 0]], .03, P.MAT.satin, palm, 20); for (let i = 0; i < 7; i++){ const a = i / 7 * TAU, q = orb(1, P.MAT.accent, palm, Math.cos(a) * .14, .57, Math.sin(a) * .14); q.scale.set(.17, .02, .05); q.rotation.set(0, -a, -.35); }
  const storm = group(g, -1.12, 1.62, .1), sm = matte(P.MAT.dim); [[0, 0, .3], [-.36, -.05, .24], [.36, -.05, .25], [-.18, .15, .23], [.2, .15, .24], [-.62, -.09, .16], [.62, -.09, .16], [0, -.1, .26]].forEach(function(q, i){ orb(q[2], sm, storm, q[0], q[1], (i % 3 - 1) * .13); }); const drop = capsule(.01, .09), rain = []; for (let i = 0; i < 22; i++) rain.push({ m: mesh(drop, P.MAT.ice, g), s: (i * 13 % 22) / 22, x: ((i * 7 % 22) / 22 - .5) * 1.5, z: ((i * 11 % 22) / 22 - .5) * .7 });
  const burns = [fire(P, g, -1.5, -.05, .1, .6, 4), fire(P, g, -.42, -.42, .1, .5, 4)];
  /* The strike. */
  const bolt = mesh(plate(poly([[.12, 1.0], [-.22, .2], [.0, .2], [-.14, -.6], [.3, .36], [.06, .36], [.34, 1.0]]), .08, .015), glow(P.MAT.ice, 1.8), g, -1.12, .5, .35), puffs = []; const ash = matte(P.MAT.satin); ash.color.multiplyScalar(.45); for (let i = 0; i < 14; i++) puffs.push({ m: orb(.1, ash, g), a: i * 2.4, s: (i * 5 % 14) / 14 });
  g.scale.setScalar(.94); g.position.set(-.14, .02, 0); g.rotation.x = .2; b.anchors = [{ o: g, p: [-2.15, .5, 0], side: 'top' }, { o: g, p: [-.55, -1.32, .8], side: 'bottom' }, { o: g, p: [1.72, -1.42, .95], side: 'bottom' }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 11) / 11 : .66, hit = ramp(u, .36, .4), back = ramp(u, .72, .86), run = win(u, .02, .08, .3, .35), ret = win(u, .55, .6, .8, .86), dead = hit * (1 - back), sh = win(u, .355, .365, .42, .48) * b.live;
    [[main, -.2, .34], [near, .24, .3]].forEach(function(q, i){ const r = q[0]; r.box.rotation.z = q[1] * dead + Math.sin(t * 44) * .03 * sh; r.box.position.y = -.12 * dead; r.box.scale.setScalar(i && 0 ? 1 : 1); r.l.emissiveIntensity = 1.1 * (1 - dead); r.l.color.copy(P.MAT.accent.color).lerp(P.MAT.glossy.color, dead); r.m.color.copy(P.MAT.dim.color).lerp(P.MAT.glossy.color, dead * .8); });
    dots.forEach(function(q){ const s = (t / 2.4 + q.s) % 1; q.m.position.copy(q.c.getPoint(s)); q.m.scale.setScalar(tiny(.05 * run * fade(s, .1, .1))); }); bk.forEach(function(q){ const s = (t / 2.2 + q.s) % 1; q.m.position.copy(c2.getPoint(1 - s)); q.m.scale.setScalar(tiny(.058 * ret * fade(s, .1, .1))); });
    const bo = win(u, .34, .355, .4, .43); bolt.scale.setScalar(tiny(bo * 1.15)); bolt.position.y = .5 + (1 - bo) * .5; puffs.forEach(function(q){ const s = clamp((u - .37 - q.s * .06) / .24, 0, 1), e = easeOut(s); q.m.position.set(-1.12 + Math.cos(q.a) * (.25 + e * .85), -.75 + e * 1.0 * (.5 + q.s), .25 + Math.sin(q.a) * .4); q.m.scale.setScalar(tiny(s > 0 && s < 1 ? .17 * Math.sin(Math.PI * Math.sqrt(s)) : 0)); });
    const sky = win(u, .26, .33, .5, .58); storm.scale.setScalar(tiny(sky)); storm.position.x = -1.12 - (1 - sky) * .6; rain.forEach(function(q){ const s = (t * 1.3 + q.s) % 1; q.m.position.set(-1.12 + q.x, 1.4 - s * 2.3, q.z); q.m.scale.setScalar(tiny(sky * fade(s, .05, .1))); }); burns.forEach(function(f, i){ f(t + i, win(u, .38, .43, .62, .72), b.live); });
    far.l.emissiveIntensity = 1.1 + .8 * Math.max(ret, dead) * (.6 + .4 * Math.sin(t * 6) * b.live); g.rotation.y = Math.sin(t * .3) * .16 * b.live;
  };
  return b;
}

/* ---- Bread oven: pale loaves go in, they rise, take color and come out steaming. Loop 9 s. ---- */
export function buildOven(P, parts){
  P = P || palette();
  const o = opts(partsOf('oven', parts), { move: true }, parts), b = base(P), g = b.g, face = new THREE.Shape(); face.moveTo(-1.45, -1.0); face.lineTo(-1.45, .25); face.bezierCurveTo(-1.45, 1.75, 1.45, 1.75, 1.45, .25); face.lineTo(1.45, -1.0); face.closePath();
  const mouth = new THREE.Path(); mouth.moveTo(-.92, -.62); mouth.lineTo(.92, -.62); mouth.lineTo(.92, -.1); mouth.bezierCurveTo(.92, .78, -.92, .78, -.92, -.1); mouth.closePath(); face.holes.push(mouth); mesh(plate(face, 1.3, .04), P.MAT.satin, g, 0, 0, -.35);
  const inS = new THREE.Shape(); inS.moveTo(-1.05, -.7); inS.lineTo(1.05, -.7); inS.lineTo(1.05, 0); inS.bezierCurveTo(1.05, .95, -1.05, .95, -1.05, 0); inS.closePath(); mesh(plate(inS, .06, 0), P.MAT.glossy, g, 0, 0, -.95); const hot = halo(P.MAT.accent.color, 2.1, g, .5); hot.position.set(0, -.1, -.85);
  for (let i = 0; i < 26; i++){ const row = Math.floor(i / 7), x = -1.2 + (i % 7) * .4 + (row % 2) * .2, y = -.88 + row * .21; if (Math.abs(x) < 1.02 && y > -.74 || Math.abs(x) > 1.3) continue; mesh(rbox(.36, .17, .03, .02), i % 3 ? P.MAT.ice : P.MAT.accent, g, x, y, .33); }
  mesh(rbox(3.2, .16, 1.6, .05), P.MAT.dim, g, 0, -1.12, -.3); const burn = fire(P, g, -.68, -.6, -.72, .85, 5), log = capsule(.05, .42); [[-.92, -.6, .1], [-.88, -.52, -.25], [-.86, -.6, .5]].forEach(function(q){ const m = mesh(log, P.MAT.dim, g, q[0], q[1], -.72); m.rotation.set(0, q[2], -Math.PI / 2); }); const smk = matte(P.MAT.satin), smo = []; for (let i = 0; i < 9; i++) smo.push({ m: orb(.1, smk, g), s: i / 9 });
  /* The arch of stones around the mouth. */
  for (let i = 0; i < 11; i++){ const a = Math.PI * (.02 + .96 * i / 10), s = mesh(rbox(.24, .26, .1, .04), i % 2 ? P.MAT.accent : P.MAT.dim, g, Math.cos(a) * 1.08, -.08 + Math.sin(a) * .8, .37); s.rotation.z = a - Math.PI / 2; } mesh(rbox(2.4, .1, .62, .04), P.MAT.glossy, g, 0, -.68, .5);
  mesh(new THREE.CylinderGeometry(.2, .24, .55, 32), P.MAT.dim, g, .55, 1.55, -.4); const dough = C('#E9EDF4'), done = P.MAT.accent.color.clone().lerp(C(P.deep), .6), tray = group(g), loafG = new THREE.SphereGeometry(1, 40, 24), loaves = [-.42, .1, .62].map(function(x, i){ const l = group(tray, x, -.5, 0), m = matte(P.MAT.satin); m.roughness = .7; m.emissive = C(P.deep); m.emissiveIntensity = 0; const s = mesh(loafG, m, l); const crust = [-.12, 0, .12].map(function(q){ const c = orb(1, P.MAT.satin, s, q * 3.6, q ? .885 : .985, 0); c.scale.set(.075, .035, .3); c.rotation.z = -q * 3.6; return c; }); s.scale.set(.2, .14, .36); const cuts = crust; return { l: l, m: m, s: s, cuts: cuts, i: i }; }); mesh(rbox(1.66, .05, .84, .02), P.MAT.accent, tray, .02, -.625, 0); mesh(new THREE.CylinderGeometry(.035, .042, 1.5, 18), P.MAT.accent, tray, .02, -.625, 1.1).rotation.x = Math.PI / 2;
  const st = matte(P.MAT.satin), steam = []; for (let i = 0; i < 10; i++) steam.push({ m: orb(.1, st, g), s: i / 10, x: ((i * 7 % 10) / 10 - .45) * 1.3 }); g.scale.setScalar(1.0); g.position.y = -.28; g.rotation.x = .18;
  b.anchors = [{ o: g, p: [-1.5, .4, .3], side: 'left' }, { o: g, p: [1.72, -.85, .4], side: 'right' }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 9) / 9 : .8, inn = ramp(u, .06, .24), out = ramp(u, .66, .8), bake = clamp((u - .26) / .36, 0, 1), end = ramp(u, .94, .99), start = ramp(u, 0, .04); tray.position.z = 1.0 - 1.45 * inn + 1.45 * out; tray.scale.setScalar(tiny((1 - end) * start));
    loaves.forEach(function(q){ const k = clamp(bake * 1.2 - q.i * .06, 0, 1), up = easeIO(k); q.s.scale.set(.2 + .04 * up, .1 + .1 * up, .33 + .04 * up); q.m.color.copy(dough).lerp(done, k); q.m.emissiveIntensity = .3 * k; q.cuts.forEach(function(c){ c.visible = k > .12; }); });
    burn(t, .9, b.live); smo.forEach(function(q){ const s = (t / 3.4 + q.s) % 1; q.m.position.set(.55 + s * .35 + Math.sin(t + q.s * 8) * .05, 1.85 + s * .75, -.4); q.m.scale.setScalar(tiny((.05 + .13 * s) * fade(s, .15, .3))); });
    hot.material.opacity = .35 + .45 * win(u, .2, .3, .6, .72) + .06 * Math.sin(t * 6) * b.live; steam.forEach(function(q){ const s = (t / 2.6 + q.s) % 1; q.m.position.set(q.x + Math.sin(t * 1.5 + q.s * 9) * .06, -.3 + s * 1.05, tray.position.z + .1); q.m.scale.setScalar(tiny((.04 + .06 * s) * fade(s, .2, .3) * win(u, .74, .8, .9, .95))); }); g.rotation.y = -.3 + Math.sin(t * .3) * .16 * b.live;
  };
  return b;
}

/* ---- Loan: equal payments, month after month. In each pile the interest gets thinner and the part
   that repays the debt grows, while the tower of debt goes down to nothing. Loop 10 s. ---- */
export function buildLoan(P, parts){
  P = P || palette();
  const o = opts(partsOf('loan', parts), { move: true }, parts), b = base(P), g = b.g, y0 = -1.15, coin = new THREE.CylinderGeometry(.27, .27, .1, 44), edge = new THREE.TorusGeometry(.2, .012, 6, 44); edge.rotateX(Math.PI / 2); mesh(rbox(4.7, 1.5, .12, .1), P.MAT.glossy, g, 0, y0 - .08).rotation.x = Math.PI / 2;
  const one = function(mat, p, y){ const c = group(p, 0, y, 0); mesh(coin, mat, c); mesh(edge, P.MAT.ice, c, 0, .052); return c; };
  /* The debt: 20 coins. Five payments of six coins; interest 3, 2.5 ... drawn as 3, 2, 2, 1, 1 of them. */
  const INT = [3, 2, 2, 1, 1], N = 6, TOTAL = INT.reduce(function(s, k){ return s + N - k; }, 0), debt = group(g, -1.85, y0, 0), dc = []; for (let i = 0; i < TOTAL; i++) dc.push(one(P.MAT.satin, debt, .06 + i * .112));
  const piles = INT.map(function(k, i){ const p = group(g, -.88 + i * .72, y0, 0), cs = []; for (let j = 0; j < N; j++) cs.push(one(j < k ? P.MAT.dim : P.MAT.accent, p, 0)); return { p: p, cs: cs, k: k }; });
  g.scale.setScalar(1.0); g.position.y = .02; g.rotation.x = .22; const high = [0, 2.45, 0]; b.anchors = [{ o: debt, p: high, side: 'top' }, { o: piles[4].p, p: [.62, .4, 0], side: 'right' }, { o: piles[0].p, p: [0, -.24, .85], side: 'bottom' }];
  b.update = function(t){
    t = Math.max(0, t); const u = o.move ? (t % 10) / 10 : .52, end = ramp(u, .94, 1), start = ramp(u, 0, .05); let paid = 0;
    piles.forEach(function(q, i){ const at = .1 + i * .15; q.cs.forEach(function(c, j){ const k = clamp((u - at - j * .012) / .07, 0, 1), e = easeOut(k); c.position.y = .06 + j * .112 + (1 - e) * 1.4; c.scale.setScalar(tiny(Math.min(1, k * 3) * (1 - end))); }); paid += (N - q.k) * ramp(u, at + .07, at + .13); });
    high[1] = .2 + (TOTAL - paid) * .112;
    dc.forEach(function(c, i){ const gone = clamp(paid - (TOTAL - 1 - i), 0, 1); c.scale.setScalar(tiny((1 - gone) * start * (1 - end))); c.position.x = -gone * .25; c.rotation.z = gone * .5; }); g.rotation.y = -.1 + Math.sin(t * .3) * .18 * b.live;
  };
  return b;
}

export const TOPIC_OBJECTS = [
  { id: 'bell', name: 'Alarm bell', desc: 'A bell that swings and rings; the sound leaves on both sides.', build: buildBell, loop: 6, rest: .4 },
  { id: 'tuning', name: 'Tuning', desc: 'One steady wave; the others wobble, then fall into step with it.', build: buildTuning, loop: 9, rest: .82 },
  { id: 'bee', name: 'Honey bee', desc: 'A bee over its comb dances a figure of eight to show the way to the flowers.', build: buildBee, loop: 8, rest: .12 },
  { id: 'antibodies', name: 'Antibodies', desc: 'Y-shaped antibodies find a germ, lock on its spikes and cover it.', build: buildAntibodies, loop: 9, rest: .84 },
  { id: 'wall', name: 'Falling wall', desc: 'One panel of a concrete wall tips over; people from both sides meet.', build: buildWall, loop: 9, rest: .8 },
  { id: 'smoke', name: 'Smoke in a room', desc: 'The smoke fills a room from the ceiling down; a person bends low and leaves.', build: buildSmoke, loop: 10, rest: .58 },
  { id: 'backup', name: 'Backup in two places', desc: 'A disaster takes the server and the near copy; the far copy rebuilds everything.', build: buildBackup, loop: 11, rest: .66 },
  { id: 'oven', name: 'Bread oven', desc: 'Pale loaves go in, rise, take color and come out steaming.', build: buildOven, loop: 9, rest: .84 },
  { id: 'loan', name: 'Loan', desc: 'Equal payments: the interest gets thinner, the debt goes down to nothing.', build: buildLoan, loop: 10, rest: .56 }
];

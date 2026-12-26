/* 3D objects cut open, so the audience sees what moves inside (25 Dec 2026). They come from the test
   of the AI guide: agents asked for them on 6 of 21 subjects.
   - heart-cut: the four chambers of a heart, the valves, and the blood that crosses them
   - engine: one cylinder of a four-stroke engine
   - leaf: photosynthesis, light, water and CO2 in, oxygen and sugar out
   - tajine: the steam rises, touches the lid and falls back as drops
   - water-cycle: sea, cloud, rain, river
   Same rules as every object: a palette from the theme's accent, a loop with a rest pose, b.live
   fading the small movements out as it comes to rest. */
import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';
import { lead } from './leads.js';
import { rbox, orb, group, halo, tree, fire, cellG, flat, smooth } from './kit3d.js';

const TAU = Math.PI * 2, V = function(x, y, z){ return new THREE.Vector3(x, y, z || 0); };
const mesh = function(geo, mat, parent, x, y, z){ const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; };
const glow = function(mat, k){ const m = mat.clone(); m.emissiveIntensity = k; return m; };
const matte = function(mat){ const m = mat.clone(); m.roughness = 1; m.metalness = 0; m.map = m.bumpMap = m.roughnessMap = null; return m; };
const both = function(mat){ const m = mat.clone(); m.side = THREE.DoubleSide; return m; };
const win = function(u, a, b, c, d){ return easeIO((u - a) / (b - a)) * (1 - easeIO((u - c) / (d - c))); };
const curve = function(pts, closed){ return new THREE.CatmullRomCurve3(pts.map(function(q){ return V(q[0], q[1], q[2]); }), !!closed); };
const tube = function(pts, r, mat, parent, n){ return mesh(new THREE.TubeGeometry(curve(pts), n || 48, r, 18, false), mat, parent); };
const outline = function(pts){ return new THREE.Shape(curve(pts, true).getPoints(90).map(function(q){ return new THREE.Vector2(q.x, q.y); })); };
const plate = function(shape, depth, bevel){ const g = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 40 }); g.translate(0, 0, -depth / 2); return g; };
/* A turned part with a slice taken out of its front: the wall, and the two faces of the cut. */
function cutLathe(prof, open, mat, face, parent){
  const grp = new THREE.Group(), start = open / 2, pts = prof.concat([prof[0]]).map(function(q){ return new THREE.Vector2(Math.max(.0001, q[0]), q[1]); });
  mesh(new THREE.LatheGeometry(pts, 72, start, TAU - open), both(mat), grp);
  const s = new THREE.ShapeGeometry(new THREE.Shape(prof.map(function(q){ return new THREE.Vector2(q[0], q[1]); })));
  [start, TAU - start].forEach(function(a){ mesh(s, both(face), grp).rotation.y = a - Math.PI / 2; });
  parent.add(grp); return grp;
}
const capsule = function(r, h){ const p = []; for (let i = 0; i <= 8; i++){ const a = -Math.PI / 2 + i / 8 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(.0001, Math.cos(a) * r), Math.sin(a) * r)); } for (let i = 0; i <= 8; i++){ const a = i / 8 * Math.PI / 2; p.push(new THREE.Vector2(Math.max(.0001, Math.cos(a) * r), h + Math.sin(a) * r)); } return new THREE.LatheGeometry(p, 20); };

/* ---- Heart, cut open. The left of the picture is the right side of the heart, as in a textbook.
   Each beat (2 s): the upper chambers squeeze, the valves open; then the lower ones squeeze, the
   valves shut, the blood leaves. Dark: blood without oxygen. Accent: blood with oxygen. Loop 6 s. ---- */
export function buildHeartCut(P, parts){
  P = P || palette();
  const o = partsOf('heart-cut', parts) || { move: true }, b = base(P), g = b.g, h = new THREE.Group(); g.add(h);
  const poor = new THREE.MeshStandardMaterial({ color: C(P.deep).multiplyScalar(.75), metalness: .25, roughness: .35, emissive: C(P.deep), emissiveIntensity: .12 }), rich = glow(P.MAT.accent, .6);
  const body = outline([[.3, -1.62], [-.55, -1.3], [-1.3, -.55], [-1.5, .3], [-1.15, .98], [-.4, 1.02], [.2, .92], [.75, 1.06], [1.35, .82], [1.55, .15], [1.3, -.6], [.85, -1.3]]);
  const right = [[-.74, .84], [-.34, .6], [-.5, .1], [-.2, -.3], [-.04, -.95], [-.5, -.88], [-1.02, -.36], [-.96, .1], [-1.17, .48]];
  const left = [[.7, .84], [.28, .55], [.46, .1], [.3, -.35], [.42, -1.12], [.78, -.85], [1.04, -.34], [.94, .1], [1.2, .5]];
  [right, left].forEach(function(q){ body.holes.push(new THREE.Path(curve(q, true).getPoints(70).reverse().map(function(p){ return new THREE.Vector2(p.x, p.y); }))); });
  const flesh = P.MAT.satin.clone(); flesh.color.lerp(P.MAT.accent.color, .16); flesh.roughness = .5; mesh(plate(body, .56, .09), flesh, h);
  /* The lining of the cavities, and the small vessels that run over the muscle. */
  [right, left].forEach(function(q, i){ mesh(new THREE.TubeGeometry(curve(q.map(function(p){ return [p[0], p[1], .355]; }), true), 120, .032, 10, true), i ? P.MAT.accent : poor, h); });
  [[[[.1, .55, .4], [.14, 0, .41], [.1, -.6, .4], [.22, -1.2, .37], [.3, -1.5, .3]], .036, 1], [[[.12, -.35, .41], [-.05, -1.05, .4], [-.2, -1.28, .34]], .022, 1], [[[-1.3, .5, .33], [-1.27, -.05, .37], [-1.05, -.65, .37], [-.6, -1.12, .36]], .034, 0], [[[-1.22, -.3, .37], [-.8, -1.1, .36], [-.35, -1.38, .33]], .02, 0], [[[1.4, .3, .33], [1.24, -.3, .38], [1.02, -.95, .37], [.7, -1.32, .33]], .034, 1], [[[1.2, -.45, .38], [1.12, -.85, .36]], .02, 1]].forEach(function(q){ tube(q[0], q[1], q[2] ? rich : poor, h, 50); });
  const backS = outline([[.3, -1.5], [-.5, -1.2], [-1.2, -.5], [-1.38, .3], [-1.05, .88], [.2, .84], [1.25, .74], [1.42, .1], [1.2, -.55], [.8, -1.2]]);
  mesh(plate(backS, .1, .01), P.MAT.glossy, h, 0, 0, -.26);
  /* The chambers: soft bags that fill and squeeze. */
  const bag = function(list, mat){
    let x = 0, y = 0; list.forEach(function(q){ x += q[0] / list.length; y += q[1] / list.length; });
    const geo = new THREE.ExtrudeGeometry(outline(list.map(function(q){ return [q[0] - x, q[1] - y]; })), { depth: .16, bevelEnabled: true, bevelThickness: .13, bevelSize: .05, bevelSegments: 8, curveSegments: 30 }); geo.translate(0, 0, -.12);
    return { m: mesh(geo, mat, h, x, y, 0) };
  };
  const upper = [bag([[-.74, .77], [-.45, .58], [-.57, .25], [-.9, .25], [-1.06, .48]], poor), bag([[.7, .77], [.39, .55], [.52, .25], [.88, .25], [1.09, .48]], rich)];
  const lower = [bag([[-.88, -.04], [-.55, -.04], [-.27, -.36], [-.14, -.82], [-.5, -.77], [-.92, -.34]], poor), bag([[.53, -.04], [.88, -.04], [.95, -.34], [.75, -.76], [.47, -.98], [.38, -.38]], rich)];
  /* The valves: two leaves on each side, hinged on the walls. */
  const leafG = new THREE.BoxGeometry(.24, .055, .42); leafG.translate(.12, 0, 0);
  const valves = [[-.97, .1, 1], [-.49, .1, -1], [.45, .1, 1], [.95, .1, -1]].map(function(q){ const pv = new THREE.Group(); pv.position.set(q[0], q[1], .06); if (q[2] < 0) pv.rotation.y = Math.PI; h.add(pv); const hinge = new THREE.Group(); pv.add(hinge); mesh(leafG, P.MAT.ice, hinge); return hinge; });
  /* The strings that hold the valves. */
  [[-.86, -.72], [-.6, -.78], [.56, -.8], [.86, -.72]].forEach(function(q, i){ tube([[[-.86, -.6, .56, .84][i], .0, .12], [q[0], q[1] * .5, .17], [q[0] + (i % 2 ? -.02 : .06), q[1], .1]], .009, P.MAT.satin, h, 14); });
  /* The vessels. */
  tube([[-1.02, 1.95, -.12], [-1.0, 1.4, -.1], [-.86, .9, -.06]], .17, poor, h);
  tube([[1.95, .72, -.12], [1.6, .66, -.1], [1.2, .56, -.05]], .13, rich, h);
  tube([[.5, -.2, .1], [.3, .12, .3], [.13, .55, .34], [.2, 1.05, .22], [.45, 1.6, .02], [.85, 1.8, -.1], [1.2, 1.62, -.2], [1.3, 1.25, -.3]], .15, rich, h, 90);
  tube([[-.42, -.2, .1], [-.27, .12, .34], [-.2, .55, .4], [-.16, 1.05, .34], [-.32, 1.5, .16], [-.66, 1.76, -.08]], .135, poor, h, 80);
  [[.42, 1.62, .55, 2.12], [.74, 1.86, .8, 2.24], [1.02, 1.8, 1.14, 2.12]].forEach(function(q){ tube([[q[0], q[1] - .05, -.05], [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2, -.06], [q[2], q[3], -.08]], .07, rich, h, 14); });
  tube([[1.95, .34, -.14], [1.6, .36, -.12], [1.2, .42, -.06]], .11, rich, h);
  /* The blood: beads that follow the two circuits. */
  const paths = [
    { c: curve([[-1.02, 1.95, .1], [-.98, 1.35, .12], [-.78, .62, .24], [-.74, .1, .26], [-.6, -.5, .26], [-.42, -.2, .3], [-.27, .12, .5], [-.2, .55, .55], [-.16, 1.05, .49], [-.32, 1.5, .31], [-.66, 1.76, .07]]), m: glow(P.MAT.ice, .5) },
    { c: curve([[2.0, .74, .1], [1.5, .64, .12], [.8, .52, .24], [.7, .1, .26], [.68, -.6, .26], [.5, -.2, .3], [.3, .12, .47], [.13, .55, .51], [.2, 1.05, .39], [.45, 1.6, .18], [.85, 1.8, .06], [1.2, 1.62, -.03], [1.3, 1.25, -.14]]), m: glow(P.MAT.satin, .5) }
  ], bead = cellG.clone().scale(.075, .075, .075), NB = 19;
  paths.forEach(function(p){ p.b = []; for (let i = 0; i < NB; i++) p.b.push(mesh(bead, p.m, h)); });
  h.position.y = -.2; g.scale.setScalar(1.06); g.rotation.x = .06;
  /* The four chambers are inside: each label stops at the edge and its line goes on to the chamber. */
  b.leads = [[[-1.36, .52], [-.76, .45]], [[-1.2, -.52], [-.6, -.45]], [[1.55, .2], [.76, .42]], [[1.3, -.6], [.7, -.5]]].map(function(q){ return lead(h, q[0], q[1], .52); });
  b.anchors = [{ o: h, p: [-1.36, .52, .52], side: 'left' }, { o: h, p: [-1.2, -.52, .52], side: 'left' }, { o: h, p: [1.55, .2, .52], side: 'right' }, { o: h, p: [1.3, -.6, .52], side: 'right' }, { o: h, p: [1.42, 1.45, 0], side: 'right' }];
  b.update = function(t){
    t = Math.max(0, t);
    const q = o.move ? ((t % 2) / 2) : .3, up = win(q, 0, .16, .26, .42), lo = win(q, .36, .52, .64, .86), k = o.move ? 1 : 0;
    upper.forEach(function(c){ const f = 1 - .24 * up * k; c.m.scale.set(f, f, 1); });
    lower.forEach(function(c){ const f = 1 + .02 * up * k - .3 * lo * k; c.m.scale.set(f, f, 1); });
    const open = clamp(1 - lo * 1.6, 0, 1) * (.35 + .65 * up); valves.forEach(function(v){ v.rotation.z = -1.25 * open - .06; });
    const step = Math.floor(t / 2) + (q < .5 ? .5 * easeIO(q / .36) : .5 + .5 * easeIO((q - .4) / .4));
    paths.forEach(function(p){ p.b.forEach(function(m, i){ const s = ((i / NB + (o.move ? step / NB * 3 : 0)) % 1 + 1) % 1; m.position.copy(p.c.getPoint(s)); m.scale.setScalar(Math.max(.001, Math.min(1, s * 12, (1 - s) * 12))); m.rotation.set(1.1 + s * 9, i * 1.3, s * 7); }); });
    h.scale.set(1 - .03 * lo * k, 1 - .02 * lo * k, 1); h.rotation.y = -.12 + Math.sin(t * .45) * .34 * b.live;
  };
  return b;
}

/* ---- Engine: one cylinder, cut open. Intake, compression, power, exhaust: two turns of the
   crankshaft. Loop 8 s, rests at the start of the power stroke. ---- */
export function buildEngine(P, parts){
  P = P || palette();
  const o = partsOf('engine', parts) || { move: true }, b = base(P), g = b.g, e = new THREE.Group(); g.add(e);
  const open = 2.5, R = .62, CY = -1.12, r = .42, L = 1.12, TOP = .98;
  /* The cylinder, its cooling fins, and the head. */
  cutLathe([[R + .03, -.72], [R + .16, -.72], [R + .16, TOP], [R + .03, TOP]], open, P.MAT.glossy, P.MAT.dim, e);
  for (let i = 0; i < 6; i++) cutLathe([[R + .15, -.42 + i * .24], [R + .36, -.42 + i * .24], [R + .36, -.36 + i * .24], [R + .15, -.36 + i * .24]], open, P.MAT.glossy, P.MAT.dim, e);
  cutLathe([[0, TOP], [R + .36, TOP], [R + .36, TOP + .26], [0, TOP + .26]], open, P.MAT.glossy, P.MAT.dim, e);
  /* The two valves and their pipes. */
  const valve = function(x){ const v = new THREE.Group(); v.position.set(x, TOP, .22); e.add(v); mesh(new THREE.CylinderGeometry(.03, .03, .8, 16), P.MAT.satin, v, 0, .36); mesh(new THREE.CylinderGeometry(.08, .2, .1, 28), P.MAT.satin, v, 0, -.03); mesh(new THREE.CylinderGeometry(.12, .12, .07, 24), P.MAT.satin, v, 0, .76); return v; };
  const vin = valve(-.34), vex = valve(.34);
  tube([[-.4, TOP + .12, -.1], [-.75, TOP + .32, -.1], [-1.55, TOP + .42, -.1]], .15, P.MAT.dim, e); tube([[.4, TOP + .12, -.1], [.75, TOP + .32, -.1], [1.55, TOP + .42, -.1]], .15, P.MAT.dim, e);
  /* Springs, and the two cams that push the valves down, half as fast as the crankshaft. */
  const helix = function(){ const q = []; for (let i = 0; i <= 90; i++){ const a = i / 90 * TAU * 5; q.push([Math.cos(a) * .1, i / 90 * .4, Math.sin(a) * .1]); } return new THREE.TubeGeometry(curve(q), 150, .016, 7, false); }, hx = helix(), springs = [-.34, .34].map(function(x){ return mesh(hx, P.MAT.accent, e, x, TOP + .28, .22); });
  const egg = new THREE.Shape(); egg.absarc(0, 0, .125, 0, Math.PI, false); egg.quadraticCurveTo(-.11, -.14, -.045, -.265); egg.quadraticCurveTo(0, -.31, .045, -.265); egg.quadraticCurveTo(.11, -.14, .125, 0); const eggG = plate(egg, .12, .02), cams = [-.34, .34].map(function(x){ const c = new THREE.Group(); c.position.set(x, TOP + .97, .22); e.add(c); mesh(eggG, P.MAT.dim, c); mesh(new THREE.CylinderGeometry(.05, .05, .3, 20), P.MAT.satin, c).rotation.x = Math.PI / 2; return c; });
  tube([[0, TOP + .82, .2], [.02, TOP + 1.02, .1], [.03, TOP + 1.12, -.35], [.5, TOP + 1.1, -.7]], .022, P.MAT.glossy, e, 30);
  /* The spark plug, and its flash. */
  const plug = new THREE.Group(); plug.position.set(0, TOP + .02, .2); e.add(plug);
  mesh(new THREE.CylinderGeometry(.075, .075, .34, 6), P.MAT.accent, plug, 0, .34); mesh(new THREE.CylinderGeometry(.06, .05, .34, 20), P.MAT.satin, plug, 0, .66); mesh(new THREE.CylinderGeometry(.022, .022, .16, 12), P.MAT.satin, plug, 0, -.06);
  const flash = mesh(new THREE.IcosahedronGeometry(.13, 1), new THREE.MeshBasicMaterial({ color: C('#FFFFFF'), transparent: true, opacity: 0 }), e, 0, TOP - .17, .2);
  /* Piston, rod, crankshaft. */
  const piston = new THREE.Group(); e.add(piston);
  mesh(new THREE.CylinderGeometry(R - .01, R - .01, .44, 72), P.MAT.satin, piston, 0, .1); [.24, .15].forEach(function(y){ mesh(new THREE.TorusGeometry(R - .005, .016, 8, 90), P.MAT.glossy, piston, 0, y).rotation.x = Math.PI / 2; });
  mesh(new THREE.CylinderGeometry(.1, .1, .08, 32), P.MAT.accent, piston, 0, 0, R + .01).rotation.x = Math.PI / 2;
  const rodS = new THREE.Shape(); rodS.moveTo(-.075, 0); rodS.lineTo(.075, 0); rodS.lineTo(.11, L); rodS.lineTo(-.11, L); rodS.closePath();
  const rod = new THREE.Group(); e.add(rod); mesh(plate(rodS, .1, .025), P.MAT.accent, rod, 0, 0, R + .02);
  [[0, .15], [L, .19]].forEach(function(q){ mesh(new THREE.CylinderGeometry(q[1], q[1], .16, 36), P.MAT.accent, rod, 0, q[0], R + .02).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(q[1] * .5, q[1] * .5, .2, 28), P.MAT.glossy, rod, 0, q[0], R + .02).rotation.x = Math.PI / 2; });
  const crank = new THREE.Group(); crank.position.y = CY; e.add(crank);
  const web = new THREE.Shape(); web.absarc(0, 0, .72, Math.PI * .98, Math.PI * 2.02, false); web.lineTo(.2, .5); web.absarc(0, r, .2, .3, Math.PI - .3, false); web.closePath();
  mesh(plate(web, .16, .03), P.MAT.dim, crank, 0, 0, R - .22); mesh(new THREE.CylinderGeometry(.15, .15, 1.0, 40), P.MAT.satin, crank, 0, 0, .06).rotation.x = Math.PI / 2;
  /* The crankcase, cut, and the toothed flywheel behind. */
  const shell = new THREE.Shape(); shell.absarc(0, 0, 1.02, Math.PI * .84, Math.PI * 2.16, false); shell.absarc(0, 0, .9, Math.PI * 2.16, Math.PI * .84, true); shell.closePath(); mesh(plate(shell, .9, .02), P.MAT.glossy, e, 0, CY, .05);
  const wheel = new THREE.Shape(), NT = 36; for (let i = 0; i < NT; i++){ const a = i / NT * TAU, w1 = TAU / NT; [[0, .78], [.25, .84], [.55, .84], [.8, .78]].forEach(function(q, k){ const x = Math.cos(a + q[0] * w1) * q[1], y = Math.sin(a + q[0] * w1) * q[1]; if (i || k) wheel.lineTo(x, y); else wheel.moveTo(x, y); }); } wheel.closePath(); mesh(plate(wheel, .1, .01), P.MAT.satin, crank, 0, 0, -.42);
  /* The gas: beads that share the space left above the piston. */
  const gasM = glow(P.MAT.ice, .5), hot = glow(P.MAT.accent, 1.6), beadG = new THREE.SphereGeometry(.05, 14, 10), gas = [];
  for (let i = 0; i < 22; i++) gas.push({ m: mesh(beadG, gasM, e), x: ((i * 37 % 22) / 22 - .5) * 2 * .5, y: (i * 13 % 22 + .5) / 22, z: .12 + ((i * 7) % 5) / 5 * .34, p: i / 22 });
  const heat = mesh(new THREE.CylinderGeometry(R - .02, R - .02, 1, 48), new THREE.MeshBasicMaterial({ color: C(P.accent), transparent: true, opacity: 0, depthWrite: false }), e);
  const spark = new THREE.PointLight(P.MAT.ice.color, 0, 3, 1.5); spark.position.set(0, TOP - .2, .5); e.add(spark);
  g.scale.setScalar(.9); g.position.y = -.1; g.rotation.x = .05; e.position.y = -.04;
  let py = 0;
  b.anchors = [{ o: e, p: [0, TOP + .85, .2], side: 'right' }, { o: e, p: [-1.5, TOP + .42, 0], side: 'left' }, { o: e, p: [1.5, TOP + .42, 0], side: 'right' }, { o: piston, p: [R + .5, .1, R + .1], side: 'right' }, { o: rod, p: [R + .5, L * .3, R + .16], side: 'right' }, { o: e, p: [-1.15, CY - .1, R + .12], side: 'left' }];
  /* The piston, the rod and the crankshaft are inside: their lines go on to them (slots 3, 4, 5). The first two move with their part. */
  b.leads = [null, null, null, lead(piston, [R + .5, .1], [.32, .1], R + .1), lead(rod, [R + .5, L * .3], [0, L * .45], R + .16), lead(e, [-1.15, CY - .1], [-.05, CY], R + .12)];
  b.update = function(t){
    t = Math.max(0, t);
    const u = o.move ? (t % 8) / 8 : .56, a = u * TAU * 2, px = Math.sin(a) * r, cy = CY + Math.cos(a) * r; py = cy + Math.sqrt(L * L - px * px);
    piston.position.y = py; crank.rotation.z = -a; rod.position.set(px, cy, 0); rod.rotation.z = Math.atan2(px, py - cy);
    const inn = win(u, .0, .05, .2, .27), ex = win(u, .73, .79, .94, 1), fire = win(u, .495, .515, .53, .72), sp = win(u, .485, .5, .51, .545);
    vin.position.y = TOP - .17 * inn; vex.position.y = TOP - .17 * ex; springs[0].scale.y = 1 - .4 * inn; springs[1].scale.y = 1 - .4 * ex; cams[0].rotation.z = -(u - .135) * TAU; cams[1].rotation.z = (u - .87) * TAU; spark.intensity = 5 * Math.max(sp, fire * .7); flash.material.opacity = sp; flash.scale.setScalar(.5 + sp * .9);
    const lo = py + .34, room = TOP - .1 - lo, full = clamp(u / .22, 0, 1), out = clamp((u - .76) / .2, 0, 1);
    gas.forEach(function(q){
      const come = clamp(full * 1.5 - q.p * .5, 0, 1), go = clamp(out * 1.5 - q.p * .5, 0, 1), j = b.live * (.02 + .05 * fire);
      q.m.material = u > .5 ? hot : gasM; let x = q.x + Math.sin(t * 9 + q.p * 40) * j, y = lo + room * q.y + Math.cos(t * 8 + q.p * 60) * j, z = q.z, s = 1;
      if (come < 1){ const k = easeIO(come); x = -1.6 + (x + 1.6) * k; y = TOP + .42 + (y - TOP - .42) * Math.pow(k, 3); z = .1 + (z - .1) * k; s = come > 0 ? 1 : 0; }
      if (go > 0){ const k = easeIO(go); x = x + (1.75 - x) * k; y = y + (TOP + .44 - y) * Math.pow(k, .4); s = 1 - clamp((go - .85) / .15, 0, 1); }
      q.m.position.set(x, y, z); q.m.scale.setScalar(Math.max(.001, s * (1 + fire * .5)));
    });
    heat.scale.y = Math.max(.01, room); heat.position.y = lo + room / 2; heat.material.opacity = fire * .5; hot.emissiveIntensity = .5 + fire * 2;
    e.rotation.y = Math.sin(t * .4) * .3 * b.live - .1;
  };
  return b;
}

/* ---- Leaf: photosynthesis. Light falls on the leaf, water climbs the stem, CO2 comes in; oxygen
   leaves, and sugar goes down the stem. Loop 9 s. ---- */
export function buildLeaf(P, parts){
  P = P || palette();
  const o = partsOf('leaf', parts) || { move: true }, b = base(P), g = b.g, pl = new THREE.Group(); g.add(pl);
  const S = new THREE.Shape(); S.moveTo(0, 0); S.bezierCurveTo(-.95, .25, -1.15, 1.25, 0, 2.7); S.bezierCurveTo(1.15, 1.25, .95, .25, 0, 0);
  const bend = function(geo){ const p = geo.attributes.position; for (let i = 0; i < p.count; i++){ const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + Math.abs(x) * .42 - (y - 1.35) * (y - 1.35) * .16); } geo.computeVertexNormals(); return geo; };
  /* Enough points inside the outline for a smooth bend. */
  const pts = [], rows = 40, cols = 14, idx = [], half = function(y){ const q = y / 2.7; return .86 * Math.pow(Math.sin(Math.PI * Math.pow(q, .72)), .82); };
  const sheet = function(z){ const st = pts.length / 3; for (let i = 0; i <= rows; i++) for (let k = 0; k <= cols; k++){ const y = 2.7 * i / rows; pts.push((k / cols * 2 - 1) * half(y), y, z * (1 - Math.pow(Math.abs(k / cols * 2 - 1), 4))); } for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++){ const a = st + i * (cols + 1) + k, c = a + cols + 1; if (z > 0) idx.push(a, a + 1, c, a + 1, c + 1, c); else idx.push(a, c, a + 1, a + 1, c, c + 1); } };
  sheet(.05); sheet(-.05);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); lg.setIndex(idx); bend(lg);
  const leaf = new THREE.Group(); leaf.position.set(0, -.75, 0); leaf.rotation.set(-.12, 0, -.42); pl.add(leaf);
  const skin = glow(P.MAT.accent, .3); skin.color.lerp(C(P.deep), .22); mesh(lg, both(skin), leaf); const leaf2 = new THREE.Group(); leaf2.position.set(-.02, -1.2, -.02); leaf2.rotation.set(-.2, .3, 1.05); leaf2.scale.setScalar(.36); pl.add(leaf2); mesh(lg, both(skin), leaf2);
  const zAt = function(x, y){ return Math.abs(x) * .42 - (y - 1.35) * (y - 1.35) * .16 + .06; };
  const vein = function(list, r){ return tube(list.map(function(q){ return [q[0], q[1], zAt(q[0], q[1])]; }), r, P.MAT.satin, leaf, 40); };
  vein([[0, .02], [0, .7], [0, 1.4], [0, 2.1], [0, 2.62]], .034);
  [.45, .85, 1.25, 1.62].forEach(function(y){ [-1, 1].forEach(function(s){ const w = half(y + .42) * .8; vein([[0, y], [s * w * .5, y + .2], [s * w, y + .42]], .017); }); });
  /* The stem and the ground. */
  const stemC = [[0, -1.72, 0], [.03, -1.4, .02], [-.02, -1.05, -.1], [0, -.74, -.24]]; tube(stemC, .06, P.MAT.satin, pl);
  /* A pot of earth, cut open: the roots drink. */
  const pot = [[0, -2.12], [.62, -2.12], [.78, -1.62], [.86, -1.6], [.86, -1.52], [.72, -1.52], [.56, -2.0], [0, -2.0]]; cutLathe(pot, 2.5, P.MAT.accent, P.MAT.satin, pl); cutLathe([[0, -2.0], [.55, -2.0], [.7, -1.6], [0, -1.56]], 2.5, P.MAT.glossy, P.MAT.dim, pl);
  [[[0, -1.6, .05], [.02, -1.8, .12], [-.03, -1.97, .1]], [[0, -1.62, .06], [-.16, -1.76, .16], [-.32, -1.9, .14]], [[0, -1.62, .06], [.17, -1.74, .16], [.34, -1.84, .12]], [[-.12, -1.73, .14], [-.3, -1.74, .16], [-.42, -1.8, .12]], [[.13, -1.72, .14], [.2, -1.86, .16], [.24, -1.96, .12]]].forEach(function(q, i){ tube(q, i ? .017 : .026, P.MAT.satin, pl, 20); });
  /* The sun and its light. */
  const sun = new THREE.Group(); sun.position.set(-1.62, 1.5, .2); g.add(sun); mesh(new THREE.SphereGeometry(.3, 40, 28), glow(P.MAT.ice, 1.1), sun);
  const ray = capsule(.03, .16); for (let i = 0; i < 10; i++){ const pv = new THREE.Group(); pv.rotation.z = i / 10 * TAU; sun.add(pv); mesh(ray, glow(P.MAT.ice, 1), pv, 0, .42); }
  const shaft = new THREE.CylinderGeometry(.78, .26, 1.9, 40, 1, true), shaftM = flat(P.ice, .13), cone = mesh(shaft, shaftM, g, -.76, .86, .1); cone.quaternion.setFromUnitVectors(V(0, 1, 0), V(1.75, -1.2, 0).normalize()); halo(P.MAT.ice.color, 1.5, sun, .6);
  const lightM = glow(P.MAT.ice, 1.3), beams = []; for (let i = 0; i < 9; i++){ const m = mesh(capsule(.022, .22), lightM, g); beams.push({ m: m, s: i / 9, k: (i % 3) - 1 }); }
  /* The molecules. CO2: one carbon between two oxygens. O2: two oxygens. Sugar: a ring of six. */
  const at = new THREE.SphereGeometry(1, 22, 16), mol = function(list){ const q = new THREE.Group(); list.forEach(function(a){ mesh(at, a[3], q, a[0] * 1.25, a[1] * 1.25, 0).scale.setScalar(a[2] * 1.25); }); const w = new THREE.Group(); w.add(q); g.add(w); return w; };
  const ox = P.MAT.ice, ca = P.MAT.glossy, co2 = [], o2 = [], sugar = [], water = [];
  for (let i = 0; i < 4; i++) co2.push({ m: mol([[0, 0, .1, ca], [-.155, 0, .085, ox], [.155, 0, .085, ox]]), s: i / 4 });
  for (let i = 0; i < 4; i++) o2.push({ m: mol([[-.075, 0, .09, ox], [.075, 0, .09, ox]]), s: i / 4 });
  for (let i = 0; i < 3; i++) sugar.push({ m: mol([0, 1, 2, 3, 4, 5].map(function(k){ return [Math.cos(k * TAU / 6) * .13, Math.sin(k * TAU / 6) * .13, .062, k ? P.MAT.accent : ox]; })), s: i / 3 });
  const dropG = new THREE.LatheGeometry([[0, -.08], [.05, -.06], [.07, -.01], [.05, .05], [.02, .1], [0, .14]].map(function(q){ return new THREE.Vector2(Math.max(.0001, q[0]), q[1]); }), 20);
  for (let i = 0; i < 5; i++) water.push({ m: mesh(dropG, glow(P.MAT.ice, .7), g), s: i / 5 });
  const inC = curve([[2.2, -.75, .5], [1.5, -.35, .6], [.95, .1, .45], [.6, .4, .2]]), outC = curve([[.95, .9, .3], [1.4, 1.2, .5], [1.75, 1.6, .4], [2.2, 1.85, .2]]), upC = curve([[-.3, -1.88, .3], [-.2, -1.62, .3], [-.16, -1.2, .22], [-.12, -.8, .1], [.12, -.1, .2], [.3, .4, .25]]), downC = curve([[.42, .3, .35], [.3, -.3, .3], [.24, -.85, .25], [.26, -1.5, .3]]);
  const fade = function(s, a, z){ return clamp(s / a, 0, 1) * clamp((1 - s) / z, 0, 1); };
  g.scale.setScalar(1.02); g.position.set(-.05, .12, 0);
  b.anchors = [{ o: sun, p: [-.5, 0, 0], side: 'left' }, { o: g, p: [-.95, -1.75, .2], side: 'left' }, { o: g, p: [2.1, -.55, .5], side: 'right' }, { o: g, p: [2.2, 1.55, .3], side: 'right' }, { o: g, p: [1.0, -1.25, .3], side: 'right' }];
  b.update = function(t){
    t = Math.max(0, t);
    const run = o.move ? t : 3, k = 1;
    beams.forEach(function(q){ const s = (run / 2.2 + q.s) % 1, x0 = -1.25, y0 = 1.2; q.m.position.set(x0 + s * 1.65 + q.k * .1, y0 - s * .75 + q.k * .24, .35); q.m.rotation.z = 1.14 + Math.PI / 2 * 0 + .02; q.m.rotation.z = Math.atan2(1.65, .75) ; q.m.scale.setScalar(Math.max(.001, fade(s, .15, .2))); });
    const go = function(list, c, spd, a, z, spin){ list.forEach(function(q){ const s = (run / spd + q.s) % 1; q.m.position.copy(c.getPoint(s)); q.m.scale.setScalar(Math.max(.001, fade(s, a, z) * k)); if (spin) q.m.rotation.set(run * .5 + q.s * 6, run * .7, run * .4 + q.s * 9); }); };
    go(co2, inC, 5.5, .15, .16, true); go(o2, outC, 5, .16, .16, true); go(water, upC, 4.5, .1, .14); go(sugar, downC, 6, .16, .14, false); sugar.forEach(function(q){ q.m.rotation.set(.3, .5 * Math.sin(run + q.s * 5), run * .4); });
    skin.emissiveIntensity = .32 + .16 * Math.sin(run * 2.1) * b.live; shaftM.opacity = .13 + .04 * Math.sin(run * 1.3) * b.live; leaf2.rotation.z = 1.05 + Math.sin(run * .8 + 1) * .05 * b.live; leaf.rotation.z = -.42 + Math.sin(run * .8) * .035 * b.live; sun.rotation.z = run * .12; pl.rotation.y = Math.sin(run * .4) * .16 * b.live;
  };
  return b;
}

/* ---- Tajine, cut open: the fire heats the dish, the steam rises, touches the cooler lid and runs
   back down as drops. With "The lid lifts", it opens at the end. Loop 9 s. ---- */
export function buildTajine(P, parts){
  P = P || palette();
  const o = partsOf('tajine', parts) || Object.assign({ move: true, lift: false }, parts), b = base(P), g = b.g, tj = new THREE.Group(); g.add(tj);
  const open = o.lift ? .0002 : 2.3, clay = P.MAT.accent.clone(); clay.metalness = .05; clay.roughness = .5; clay.emissiveIntensity *= .5;
  const round = function(list, n){ return curve(list).getPoints(n).map(function(q){ return [q.x, q.y]; }); };
  const dish = [[0, -1.12]].concat(round([[.86, -1.12], [1.2, -1.02], [1.5, -.78], [1.66, -.5]], 18), round([[1.55, -.46], [1.38, -.66], [1.12, -.86], [.8, -.94]], 14), [[0, -.94]]);
  cutLathe(dish, open, clay, P.MAT.satin, tj);
  const lid = new THREE.Group(); tj.add(lid);
  cutLathe([[1.4, -.5], [1.53, -.46]].concat(round([[1.5, -.3], [1.12, .16], [.7, .72], [.38, 1.24], [.25, 1.5]], 26), round([[.27, 1.56], [.37, 1.68], [.34, 1.84], [.2, 1.94], [0, 1.96]], 14), round([[0, 1.26], [.16, 1.2], [.5, .74], [.92, .14], [1.32, -.34]], 24)), open, clay, P.MAT.satin, lid);
  [[1.3, -.06], [.86, .52]].forEach(function(q){ mesh(new THREE.TorusGeometry(q[0], .022, 8, 90, TAU - open), P.MAT.satin, lid, 0, q[1]).rotation.set(Math.PI / 2, 0, open / 2 + Math.PI / 2); });
  /* The food: a bed of onions, a piece of meat, vegetables standing around it, olives. */
  const food = new THREE.Group(); food.position.y = -.92; tj.add(food);
  mesh(new THREE.CylinderGeometry(1.12, .8, .2, 56), P.MAT.satin, food, 0, .1); const meat = mesh(new THREE.SphereGeometry(.42, 36, 24), P.MAT.dim, food, 0, .36); meat.scale.set(1, .8, 1);
  const carrot = new THREE.LatheGeometry([[0, 0], [.035, .02], [.075, .3], [.105, .62], [.085, .7], [0, .72]].map(function(q){ return new THREE.Vector2(Math.max(.0001, q[0]), q[1]); }), 22), half2 = new THREE.SphereGeometry(1, 28, 20);
  for (let i = 0; i < 12; i++){ const a = i / 12 * TAU + .14, pv = new THREE.Group(); pv.rotation.y = a; food.add(pv); if (i % 3 === 2){ const m = mesh(half2, P.MAT.satin, pv, 0, .3, .72); m.scale.set(.15, .2, .13); m.rotation.x = -.5; } else { const m = mesh(carrot, i % 3 ? P.MAT.ice : P.MAT.accent, pv, 0, .84, .3); m.rotation.x = 2.38; } }
  for (let i = 0; i < 9; i++){ const a = i * 2.4; mesh(new THREE.SphereGeometry(.06, 16, 12), i % 2 ? P.MAT.glossy : P.MAT.accent, food, Math.cos(a) * (.1 + .04 * i), .8 - i * .035, Math.sin(a) * (.1 + .04 * i)); }
  for (let i = 0; i < 26; i++){ const a = i * 1.7; orb(.03, i % 2 ? P.MAT.accent : P.MAT.ice, food, Math.cos(a) * (.98 + (i % 3) * .05), .23, Math.sin(a) * (.98 + (i % 3) * .05)); }
  /* Painted pattern: diamonds around the lid and the dish. */
  const dia = rbox(.1, .1, .035, .012), ringOf = function(par, rad, y, n, lean, k, mat){ for (let i = 0; i < n; i++){ const a = open / 2 + .12 + (TAU - open - .24) * (n > 1 ? i / (n - 1) : 0), pv = new THREE.Group(); pv.rotation.y = a; par.add(pv); const h1 = new THREE.Group(); h1.position.set(0, y, rad); h1.rotation.x = lean; pv.add(h1); const m = mesh(dia, mat, h1); m.rotation.z = Math.PI / 4; m.scale.setScalar(k); } };
  ringOf(lid, 1.1, .2, o.lift ? 22 : 14, -.72, 1.25, P.MAT.satin); ringOf(lid, .54, .98, o.lift ? 12 : 8, -.6, .9, P.MAT.satin); ringOf(tj, 1.53, -.76, o.lift ? 30 : 19, .82, 1.15, P.MAT.satin); ringOf(lid, .8, .58, o.lift ? 16 : 10, -.66, .8, P.MAT.glossy);
  /* The fire under it. */
  mesh(new THREE.LatheGeometry(round([[.55, -2.0], [.62, -1.86], [.5, -1.76], [.72, -1.58], [.98, -1.36], [1.02, -1.3], [.94, -1.3], [.7, -1.5], [.02, -1.56]], 50).map(function(q){ return new THREE.Vector2(q[0], q[1]); }), 60), both(P.MAT.dim), tj);
  const coalM = glow(P.MAT.accent, .8), coals = []; for (let i = 0; i < 22; i++){ const a = i * 2.4, q = .16 * Math.sqrt(i); coals.push(mesh(new THREE.DodecahedronGeometry(.11 + .03 * (i % 3), 0), i % 3 ? coalM : P.MAT.glossy, tj, Math.cos(a) * q, -1.46 + .03 * (i % 2), Math.sin(a) * q)); }
  const burn = [0, 1, 2, 3, 4].map(function(i){ const a = i / 5 * TAU + .3; return fire(P, tj, Math.cos(a) * .4, -1.46, Math.sin(a) * .4, .5, 3); });
  /* Steam up the middle, drops down the inside of the lid. */
  const stM = matte(P.MAT.satin), steam = [], drops = [], ball = new THREE.SphereGeometry(1, 18, 12), dropM = glow(P.MAT.ice, .8);
  for (let i = 0; i < 24; i++) steam.push({ m: mesh(ball, stM, tj), s: i / 24, a: i * 2.4 });
  for (let i = 0; i < 12; i++) drops.push({ m: mesh(ball, dropM, tj), s: (i * 5 % 12) / 12, a: Math.PI / 2 + (i % 2 ? 1 : -1) * (.12 + (i % 4) * .2) + (i % 2 ? 0 : Math.PI) });
  g.scale.setScalar(o.lift ? .78 : 1.0); g.position.y = o.lift ? -.34 : .02; g.rotation.x = .1;
  b.anchors = [{ o: lid, p: [.75, .78, 0], side: 'right' }, { o: tj, p: [-1.15, .95, .9], side: 'left' }, { o: tj, p: [1.55, .2, .9], side: 'right' }, { o: tj, p: [-1.72, -.55, 0], side: 'left' }, { o: tj, p: [1.06, -1.45, 0], side: 'right' }];
  /* The steam and the drops are under the lid: their lines go in to them (slots 1 and 2). */
  b.leads = [null, lead(tj, [-1.15, .95], [-.14, .5], .9), lead(tj, [1.55, .2], [.78, .2], .9)];
  b.update = function(t){
    t = Math.max(0, t);
    const u = (t % 9) / 9, up = o.lift ? win(u, .3, .5, .86, 1) : 0;
    lid.position.set(up * .8, up * .95, 0); lid.rotation.z = -up * .42;
    const run = o.move ? t : 2;
    steam.forEach(function(q){ const s = (run / 3.6 + q.s) % 1, w = o.lift ? up : 1; q.m.position.set(Math.cos(q.a) * (.34 - .22 * s) + Math.sin(run * 1.4 + q.a) * .05, -.1 + s * (o.lift ? 1.75 : 1.12), Math.sin(q.a) * (.3 - .2 * s) + .08); q.m.scale.setScalar(Math.max(.001, (.035 + .065 * Math.sin(s * Math.PI)) * Math.min(1, s * 6, (1 - s) * 4) * w)); });
    drops.forEach(function(q){ const s = (run / 4.2 + q.s) % 1, k = easeIO(s * .9), r = .2 + k * 1.02, y = 1.06 - k * 1.42, w = o.lift ? 0 : 1; const fall = clamp((s - .86) / .14, 0, 1); q.m.position.set(Math.sin(q.a) * r, y - fall * .3, Math.cos(q.a) * r * .9 + .04); q.m.scale.set(.055, .075, .055).multiplyScalar(Math.max(.001, Math.min(1, s * 8) * (1 - fall) * w)); });
    burn.forEach(function(f, i){ f(run + i, .75, b.live); }); coalM.emissiveIntensity = .9 + .35 * Math.sin(run * 3) * b.live;
    tj.rotation.y = Math.sin(run * .4) * .28 * b.live;
  };
  return b;
}

/* ---- Water cycle: the sun warms the sea, the vapour rises, the cloud drifts over the mountain,
   it rains, and the river runs back to the sea. Loop 10 s. ---- */
export function buildWaterCycle(P, parts){
  P = P || palette();
  const o = partsOf('water-cycle', parts) || { move: true }, b = base(P), g = b.g, w = new THREE.Group(); g.add(w);
  const W = 2.3, D = .95;
  mesh(new THREE.BoxGeometry(W * 2, .34, D * 2), P.MAT.glossy, w, 0, -1.42);
  /* The land: a beach that rises to a mountain, and its snow. */
  const land = new THREE.Shape(); land.moveTo(-.5, -1.25); land.lineTo(W, -1.25); land.lineTo(W, -.78); land.quadraticCurveTo(1.2, -.8, .5, -.98); land.quadraticCurveTo(-.1, -1.12, -.5, -1.25);
  const lgeo = new THREE.ExtrudeGeometry(land, { depth: D * 2, bevelEnabled: false, curveSegments: 24 }); lgeo.translate(0, 0, -D); mesh(lgeo, P.MAT.dim, w);
  const peak = function(x, z, r, h, seed){
    const geo = new THREE.ConeGeometry(r, h, 11, 6); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++){ const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .15 * Math.sin(a * 3 + seed) + .09 * Math.sin(a * 5 + y * 6 + seed * 2); if (y < h / 2 - .01){ p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } }
    const rock = mesh(geo.toNonIndexed(), P.MAT.glossyFlat, w, x, -.92 + h / 2, z); rock.geometry.computeVertexNormals();
    const cap = geo.clone(), q = cap.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i), c = h * (.17 + .035 * Math.sin(Math.atan2(q.getZ(i), q.getX(i)) * 4 + seed)); if (y < c){ const f = (h / 2 - c) / (h / 2 - y); q.setXYZ(i, q.getX(i) * f, c, q.getZ(i) * f); } }
    const sn = mesh(cap.toNonIndexed(), P.MAT.satin, w, x, -.92 + h / 2 + .015, z); sn.geometry.computeVertexNormals(); sn.scale.set(1.05, 1.01, 1.05);
  };
  peak(1.35, -.25, .82, 1.5, 1); peak(1.95, .2, .5, .85, 3); peak(.72, -.5, .42, .62, 5);
  /* The sea, with its waves. */
  const seaM = P.MAT.accent.clone(); seaM.color.lerp(C(P.deep), .45); seaM.emissiveIntensity *= .6; seaM.roughness = .2; const sg = new THREE.PlaneGeometry(1.86, D * 2, 46, 26); sg.rotateX(-Math.PI / 2); mesh(sg, seaM, w, -W + .93, -1.03); const sp = sg.attributes.position, sx = Float32Array.from(sp.array);
  const bodyS = mesh(new THREE.BoxGeometry(1.86, .22, D * 2 - .01), seaM, w, -W + .93, -1.15); bodyS.renderOrder = 0;
  /* The river. */
  const rc = curve([[1.12, -.3, .3], [.98, -.62, .48], [.72, -.84, .42], [.36, -.95, .56], [0, -1.02, .44], [-.38, -1.06, .5]]); const rg = new THREE.TubeGeometry(rc, 80, .055, 10, false); const river = mesh(rg, glow(P.MAT.accent, .7), w);
  const runB = []; for (let i = 0; i < 7; i++) runB.push({ m: mesh(new THREE.SphereGeometry(.05, 16, 12), glow(P.MAT.ice, .8), w), s: i / 7 });
  /* Trees, a boat, and the water under the ground. */
  [[.2, .3, .75], [.34, .62, .6], [.05, -.35, .7], [.3, -.62, .85], [.95, .72, .8], [1.3, .66, .95], [1.62, .78, .7], [2.05, .62, .8], [.62, .8, .55], [1.95, -.55, .7]].forEach(function(q){ const x = q[0], gy = x < .5 ? -1.12 + (x + .1) * .235 : -.98 + (x - .5) * .11; tree(P, w, x, gy, q[1], q[2]); });
  const boat = new THREE.Group(); w.add(boat); const hull = new THREE.Shape(); hull.moveTo(-.2, .06); hull.lineTo(.22, .06); hull.quadraticCurveTo(.14, -.07, 0, -.07); hull.quadraticCurveTo(-.15, -.07, -.2, .06); mesh(plate(hull, .12, .015), P.MAT.satin, boat); const sail = new THREE.Shape(); sail.moveTo(0, .1); sail.lineTo(0, .5); sail.quadraticCurveTo(.2, .28, .2, .1); sail.closePath(); mesh(plate(sail, .01, .005), P.MAT.ice, boat, .01); mesh(new THREE.CylinderGeometry(.008, .008, .5, 8), P.MAT.satin, boat, 0, .28);
  const under = new THREE.Shape(); under.moveTo(-.38, -1.23); under.quadraticCurveTo(.6, -1.16, W - .02, -1.02); under.lineTo(W - .02, -1.14); under.quadraticCurveTo(.6, -1.24, -.38, -1.245); under.closePath(); mesh(plate(under, D * 2 + .02, 0), glow(P.MAT.accent, .5), w);
  /* The sun. */
  const sun = new THREE.Group(); sun.position.set(-1.85, 1.35, -.3); halo(P.MAT.ice.color, 1.4, sun, .55); g.add(sun); mesh(new THREE.SphereGeometry(.28, 40, 28), glow(P.MAT.ice, 1.1), sun); const ray = capsule(.028, .15); for (let i = 0; i < 10; i++){ const pv = new THREE.Group(); pv.rotation.z = i / 10 * TAU; sun.add(pv); mesh(ray, glow(P.MAT.ice, 1), pv, 0, .39); }
  /* The vapour, the cloud and the rain. */
  const ball = new THREE.SphereGeometry(1, 26, 18), soft = matte(P.MAT.satin), cloud = new THREE.Group(); w.add(cloud);
  [[0, 0, .34], [-.36, -.07, .25], [.36, -.06, .27], [-.17, .17, .25], [.2, .18, .27], [-.62, -.12, .16], [.64, -.12, .17], [0, -.08, .27], [-.5, .06, .17], [.5, .08, .18], [0, .3, .2], [-.24, -.14, .2], [.24, -.14, .2]].forEach(function(q, i){ mesh(ball, soft, cloud, q[0], q[1], (i % 3 - 1) * .14).scale.setScalar(q[2]); });
  const vap = []; for (let i = 0; i < 12; i++) vap.push({ m: mesh(ball, glow(P.MAT.ice, .5), w), s: i / 12, x: ((i * 7 % 12) / 12 - .5) * 1.2, z: ((i * 5 % 12) / 12 - .5) * 1.1 });
  const rainG = capsule(.014, .1), rain = []; for (let i = 0; i < 22; i++) rain.push({ m: mesh(rainG, glow(P.MAT.ice, .9), w), s: (i * 13 % 22) / 22, x: ((i * 7 % 22) / 22 - .5) * 1.05, z: ((i * 11 % 22) / 22 - .5) * .7 });
  const ramp2 = function(u){ return easeIO((u - .42) / .12) * (1 - easeIO((u - .84) / .1)); };
  g.scale.setScalar(.98); g.position.y = .08; g.rotation.x = .24; let up = 0, wet = 0;
  b.anchors = [{ o: w, p: [-2.35, -.3, .2], side: 'left', show: function(){ return up > .3; } }, { o: cloud, p: [0, .55, 0], side: 'top' }, { o: w, p: [2.35, .25, 0], side: 'right', show: function(){ return wet > .3; } }, { o: w, p: [.45, -1.68, D], side: 'bottom' }, { o: w, p: [-1.5, -1.68, D], side: 'bottom' }];
  b.update = function(t){
    t = Math.max(0, t);
    const u = o.move ? (t % 10) / 10 : .66, drift = easeIO((u - .28) / .27) * (1 - easeIO((u - .93) / .07)), grow = easeOut((u - .1) / .28), fade = 1 - easeIO((u - .82) / .13);
    up = win(u, .02, .1, .34, .46); wet = win(u, .5, .58, .8, .9); const flow = clamp((u - .56) / .18, 0, 1) * (1 - clamp((u - .95) / .05, 0, 1));
    soft.color.copy(P.MAT.satin.color).lerp(P.MAT.dim.color, .45 * ramp2(u)); boat.position.set(-1.35 + Math.sin(t * .4) * .22, -.98 + .02 * Math.sin(t * 1.7), .45); boat.rotation.z = Math.sin(t * 1.5) * .07 * b.live;
    cloud.position.set(-1.15 + drift * 2.4, 1.02 + Math.sin(t * 1.1) * .025 * b.live, -.05); cloud.scale.setScalar(Math.max(.001, grow * (.55 + .45 * fade) * (u > .95 ? 1 - (u - .95) / .05 : 1)));
    vap.forEach(function(q){ const s = (t / 2.6 + q.s) % 1; q.m.position.set(-1.25 + q.x + Math.sin(t * 2 + q.s * 20) * .04, -.95 + s * 1.75, q.z * (1 - s * .6)); q.m.scale.setScalar(Math.max(.001, (.035 + .05 * s) * Math.min(1, s * 6, (1 - s) * 5) * up)); });
    rain.forEach(function(q){ const s = (t / .95 + q.s) % 1; q.m.position.set(cloud.position.x + q.x, .78 - s * 1.35, q.z + .1); q.m.scale.setScalar(Math.max(.001, wet * Math.min(1, (1 - s) * 6))); });
    river.scale.setScalar(1); rg.setDrawRange(0, Math.floor(clamp(.0 + flow * 1.0, 0, 1) * 80) * 60); river.visible = flow > .01;
    runB.forEach(function(q){ const s = (t / 3 + q.s) % 1; q.m.position.copy(rc.getPoint(s)); q.m.position.y += .05; q.m.scale.setScalar(Math.max(.001, (s < flow ? 1 : 0) * Math.min(1, s * 8, (1 - s) * 6) * Math.min(1, flow * 2))); });
    for (let i = 0; i < sp.count; i++) { const x = sx[i * 3], z = sx[i * 3 + 2], e = Math.min(1, (.93 - Math.abs(x)) * 7, (D - Math.abs(z)) * 7); sp.setY(i, e * (.022 + .032 * Math.sin(x * 7 + z * 2 + t * 2) + .022 * Math.sin(z * 8 - t * 1.6))); } sp.needsUpdate = true; sg.computeVertexNormals();
    sun.rotation.z = t * .12; w.rotation.y = -.18 + Math.sin(t * .35) * .2 * b.live;
  };
  return b;
}

export const CUTAWAY_OBJECTS = [
  { id: 'heart-cut', name: 'Heart, cut open', desc: 'The four chambers of a heart: they fill and squeeze in turn, the valves open and shut, the blood goes one way.', build: buildHeartCut, loop: 6, rest: .36 },
  { id: 'engine', name: 'Engine cylinder', desc: 'One cylinder of a four-stroke engine, cut open: intake, compression, power, exhaust.', build: buildEngine, loop: 8, rest: .56 },
  { id: 'leaf', name: 'Leaf at work', desc: 'Photosynthesis: light, water and CO2 go in, oxygen and sugar come out.', build: buildLeaf, loop: 9, rest: .6 },
  { id: 'tajine', name: 'Tajine', desc: 'A tajine cut open: the steam rises, touches the lid and falls back as drops.', build: buildTajine, loop: 9, rest: .6 },
  { id: 'water-cycle', name: 'Water cycle', desc: 'The sea evaporates, a cloud drifts to the mountain, it rains, and the river returns to the sea.', build: buildWaterCycle, loop: 10, rest: .68 }
];

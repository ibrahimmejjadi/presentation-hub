/* Six new 3D objects for lessons and talks (21 Dec 2026): rocket, light bulb, target, DNA,
   open book, solar system. Same rules as every object: a palette from the theme's accent, a loop that
   ends in a rest pose, b.live fading the small movements out as it comes to rest. */
import * as THREE from 'three';
import { base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

const TAU = Math.PI * 2, V = function(x, y, z){ return new THREE.Vector3(x, y, z); };
/* The outline must run upward, or the surface comes out inside out: a downward one is turned round. */
const lathe = function(pts, seg){ if (pts[pts.length - 1][1] < pts[0][1]) pts = pts.slice().reverse(); return new THREE.LatheGeometry(pts.map(function(q){ return new THREE.Vector2(q[0], q[1]); }), seg || 56); };
const mesh = function(geo, mat, parent, x, y, z){ const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; };
const glow = function(mat, k){ const m = mat.clone(); m.emissiveIntensity = k; return m; };
const back = function(x){ x = clamp(x, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

let disc = null;
function softDisc(){
  if (disc) return disc;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.3, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128);
  disc = new THREE.CanvasTexture(c); return disc;
}

/* ---- Rocket: engines light on the pad, it shakes, lifts off through its own smoke and flies on,
   with streaks of speed. Launch, a start, ambition, growth. Loop 8 s. ---- */
export function buildRocket(P, parts){
  P = P || palette();
  const o = partsOf('rocket', parts);
  const b = base(P), g = b.g, ship = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); tilt.add(ship);
  const body = []; for (let i = 0; i <= 22; i++){ const q = i / 22; body.push([.46 * Math.pow(Math.sin(Math.PI * (.2 + q * .56)), .8), -1 + q * 1.62]); }
  mesh(lathe([[0, -1]].concat(body)), P.MAT.satin, ship);
  const top = body[body.length - 1], nose = [[top[0] + .012, top[1]]]; for (let i = 1; i <= 14; i++){ const q = i / 14; nose.push([(top[0] + .012) * Math.cos(q * Math.PI / 2), top[1] + .62 * Math.pow(Math.sin(q * Math.PI / 2), 1.15)]); }
  mesh(lathe(nose), P.MAT.accent, ship);
  mesh(new THREE.TorusGeometry(top[0] + .012, .022, 10, 56), P.MAT.glossy, ship, 0, top[1]).rotation.x = Math.PI / 2;
  mesh(new THREE.TorusGeometry(.185, .045, 14, 44), P.MAT.glossy, ship, 0, .16, .42).rotation.x = -.04;
  const glass = mesh(new THREE.SphereGeometry(.18, 32, 20), P.MAT.ice, ship, 0, .16, .4); glass.scale.z = .4;
  mesh(lathe([[.2, .1], [.24, 0], [.33, -.22], [.29, -.22], [.18, 0]], 40), P.MAT.glossy, ship, 0, -1.03);
  const fin = new THREE.Shape(); fin.moveTo(0, .5); fin.bezierCurveTo(.3, .34, .52, .02, .52, -.5); fin.bezierCurveTo(.36, -.3, .2, -.22, 0, -.2); fin.closePath();
  const finG = new THREE.ExtrudeGeometry(fin, { depth: .05, bevelEnabled: true, bevelThickness: .022, bevelSize: .022, bevelSegments: 3, curveSegments: 16 }); finG.translate(.3, -.66, -.025);
  for (let i = 0; i < 4; i++) mesh(finG, P.MAT.accent, ship).rotation.y = i * TAU / 4 + TAU / 8;
  const fire = glow(P.MAT.accent, 1.5), core = glow(P.MAT.ice, 1.7), flame = new THREE.Group(); flame.position.y = -1.22; ship.add(flame);
  const drop = function(r, h){ const p = []; for (let i = 0; i <= 16; i++){ const q = i / 16; p.push([r * Math.pow(1 - q, .7) * (.62 + .38 * Math.sin(Math.min(1, q * 2.6) * Math.PI / 2)), -h * q]); } return lathe(p, 32); };
  mesh(drop(.29, 1.05), fire, flame); mesh(drop(.17, .62), core, flame, 0, .01).scale.setScalar(1.02);
  /* The pad and its smoke. */
  const pad = new THREE.Group(); pad.position.y = -1.62; g.add(pad);
  mesh(new THREE.CylinderGeometry(.95, 1.05, .12, 64), P.MAT.glossy, pad); mesh(new THREE.TorusGeometry(.97, .018, 8, 90), P.MAT.accent, pad, 0, .06).rotation.x = Math.PI / 2;
  /* Solid balls that swell and shrink away: see-through ones looked like flat discs. */
  const smoke = P.MAT.satin.clone(); smoke.roughness = 1; smoke.metalness = 0;
  const puffG = new THREE.SphereGeometry(1, 24, 16), puffs = [];
  for (let i = 0; i < 18; i++){ puffs.push({ m: mesh(puffG, smoke, g), a: i / 18 * TAU + (i % 3) * .2, s: (i * 37 % 18) / 18 }); }
  const streaks = []; for (let i = 0; i < 12; i++){ const a = i * 2.4, r = 1.05 + (i * 29 % 12) / 12 * 1.1, m = mesh(new THREE.CylinderGeometry(.012, .012, .5, 6), new THREE.MeshBasicMaterial({ color: P.MAT.ringAccent.color, transparent: true, opacity: 0 }), g, Math.cos(a) * r, 0, Math.sin(a) * r * .6); streaks.push({ m: m, s: (i * 43 % 12) / 12 }); }
  b.noFloor = true; g.scale.setScalar(1.2);
  const flying = function(){ return tilt.rotation.z < -.2 && tilt.scale.x > .6; };
  b.anchors = [{ o: ship, p: [0, 1.28, 0], side: 'top' }, { o: tilt, p: [.44, .34, 0], side: 'right' }, { o: tilt, p: [-.82, -.55, 0], side: 'left' }, { o: tilt, p: [.3, -1.05, 0], side: 'right' }].map(function(a){ a.show = flying; return a; });
  b.update = function(t){
    const u = o.move ? (t % 8) / 8 : .84, on = easeOut((u - .12) / .08), lift = easeIO((u - .22) / .34), away = easeIO((u - .93) / .07), fly = clamp((u - .34) / .2, 0, 1) * (1 - away);
    const shake = on * (1 - lift) * b.live, inn = easeOut(u / .1) * (1 - away);
    ship.position.set(Math.sin(t * 61) * .014 * shake, -.24 + lift * .52 + Math.sin(t * 1.5) * .05 * fly * b.live, 0);
    ship.rotation.y = t * .35; tilt.rotation.z = -.32 * lift; tilt.scale.setScalar(Math.max(.001, inn));
    const f = on * (1 + (.1 * Math.sin(t * 43) + .07 * Math.sin(t * 27)) * b.live); flame.scale.set(Math.max(.001, .75 + .25 * f) * (on > .01 ? 1 : .001), Math.max(.001, f * (.3 + .9 * clamp(lift * 3, 0, 1))), Math.max(.001, .75 + .25 * f)); flame.visible = on > .01;
    pad.position.y = -1.62 - lift * 1.7; pad.scale.setScalar(Math.max(.001, inn * (1 - clamp((lift - .5) * 2, 0, 1)))); pad.visible = pad.scale.x > .01;
    puffs.forEach(function(p){
      const age = clamp((u - .13 - p.s * .16) / .3, 0, 1), e = easeOut(age);
      p.m.visible = age > 0 && age < 1; if (!p.m.visible) return;
      p.m.position.set(Math.cos(p.a) * (.3 + e * 1.65), -1.5 + e * .3 * (1 + p.s) - lift * 1.1, Math.sin(p.a) * (.3 + e * 1.1)); p.m.scale.setScalar(Math.max(.001, (.2 + .22 * p.s) * Math.sin(Math.PI * Math.pow(age, .55))));
    });
    streaks.forEach(function(s){ const q = (t * .75 + s.s) % 1; s.m.position.y = 2.1 - q * 4.2; s.m.material.opacity = fly * .55 * Math.sin(q * Math.PI); });
  };
  return b;
}

/* ---- Light bulb: the current climbs from the base, the filament lights, the rays spring out.
   An idea, a solution, creativity, energy. Loop 6 s. ---- */
export function buildBulb(P, parts){
  P = P || palette();
  const o = partsOf('bulb', parts);
  const b = base(P), g = b.g, bulb = new THREE.Group(); g.add(bulb);
  const glassM = new THREE.MeshPhysicalMaterial({ color: P.MAT.ice.color, metalness: 0, roughness: .05, transparent: true, opacity: .26, clearcoat: 1, clearcoatRoughness: .05, side: THREE.DoubleSide, depthWrite: false });
  const out = [[.36, -.78], [.37, -.62], [.42, -.42], [.6, -.12]]; for (let i = 0; i <= 26; i++){ const a = -.42 + i / 26 * (Math.PI / 2 + .42); out.push([Math.cos(a) * .92, .36 + Math.sin(a) * .92]); }
  const curve = new THREE.CatmullRomCurve3(out.map(function(q){ return V(q[0], q[1], 0); })), prof = curve.getPoints(80).map(function(q){ return [Math.max(0, q.x), q.y]; });
  const shell = mesh(lathe(prof, 72), glassM, bulb); shell.renderOrder = 3;
  /* The screw base. */
  mesh(lathe([[.38, 0], [.4, -.05], [.4, -.12], [.35, -.16]], 48), P.MAT.satin, bulb, 0, -.74);
  mesh(new THREE.CylinderGeometry(.34, .32, .5, 48), P.MAT.glossy, bulb, 0, -1.12);
  const helix = []; for (let i = 0; i <= 200; i++){ const a = i / 200 * TAU * 3.2; helix.push(V(Math.cos(a) * .345, -.92 - i / 200 * .4, Math.sin(a) * .345)); }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix), 260, .034, 8, false), P.MAT.satin, bulb);
  mesh(lathe([[.31, 0], [.2, -.14], [.1, -.17], [0, -.17]], 40), P.MAT.glossy, bulb, 0, -1.36);
  /* The stem and the filament, a coil. */
  mesh(lathe([[.2, 0], [.13, .16], [.07, .4], [.05, .52], [0, .54]], 32), P.MAT.ice, bulb, 0, -.74);
  const fil = glow(P.MAT.accent, .2);
  [-1, 1].forEach(function(s){ mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(s * .05, -.3, 0), V(s * .12, .05, 0), V(s * .38, .32, 0)), 20, .016, 8, false), P.MAT.satin, bulb); });
  const coil = []; for (let i = 0; i <= 240; i++){ const q = i / 240, a = q * TAU * 9; coil.push(V(-.38 + q * .76, .32 + Math.sin(q * Math.PI) * .2 + Math.sin(a) * .06, Math.cos(a) * .06)); }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 320, .02, 8, false), fil, bulb);
  const lamp = new THREE.PointLight(P.MAT.accent.color, 0, 6, 1.6); lamp.position.set(0, .36, 0); bulb.add(lamp);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: P.MAT.accent.color, transparent: true, opacity: 0, depthWrite: false })); halo.position.set(0, .36, 0); bulb.add(halo);
  glassM.emissive = P.MAT.accent.color.clone(); glassM.emissiveIntensity = 0;
  /* Rays: rounded bars around the glass. */
  const rays = [], rayG = lathe([[0, 0], [.03, .012], [.043, .045], [.043, .3], [.03, .335], [0, .347]], 18), rayM = glow(P.MAT.accent, .9);
  for (let i = 0; i < 9; i++){ const a = -.3 + i / 8 * (Math.PI + .6), pv = new THREE.Group(); pv.position.y = .36; pv.rotation.z = a - Math.PI / 2; bulb.add(pv); rays.push({ m: mesh(rayG, rayM, pv, 0, 1.18), d: Math.abs(i - 4) / 4, long: i % 2 ? .72 : 1 }); }
  b.anchors = [{ o: g, p: [0, 1.98, 0], side: 'top' }, { o: g, p: [.95, .3, 0], side: 'right' }, { o: g, p: [.4, -1.1, 0], side: 'right' }].map(function(a){ a.show = function(){ return bulb.scale.x > .6; }; return a; });
  bulb.position.y = .06; g.scale.setScalar(1.12); g.rotation.x = .06;
  b.update = function(t){
    const u = o.move ? (t % 6) / 6 : .84, inn = back(u / .16), off = 1 - easeIO((u - .93) / .07);
    let on = clamp((u - .28) / .05, 0, 1); if (u > .33 && u < .4) on = .45 + .55 * (Math.sin(u * 420) > 0 ? 1 : 0); if (u >= .4) on = 1; on *= off;
    const pulse = 1 + .08 * Math.sin(t * 3) * b.live;
    fil.emissiveIntensity = .15 + on * 2.4 * pulse; lamp.intensity = on * 2.6 * pulse; halo.material.opacity = on * .8 * pulse; halo.scale.setScalar(3.3 * (.8 + .2 * on * pulse)); glassM.emissiveIntensity = on * .55 * pulse; glassM.opacity = .24 + on * .12;
    rays.forEach(function(r){ const k = back((u - .4 - r.d * .07) / .14) * off; r.m.scale.set(1, Math.max(.001, k * r.long), 1); r.m.visible = u > .4 && k > .01; r.m.position.y = 1.12 + .07 * k + .03 * Math.sin(t * 3 - r.d * 2) * b.live; });
    bulb.scale.setScalar(Math.max(.001, inn * off)); bulb.rotation.set(0, Math.sin(t * .5) * .5, Math.sin(t * .8) * .05 * b.live);
  };
  return b;
}

/* ---- Target: rings set themselves one in the other, an arrow flies in and hits the middle, the
   target rocks back and a wave runs out. A goal, precision, an objective reached. Loop 6 s. ---- */
export function buildTarget(P, parts){
  P = P || palette();
  const o = partsOf('target', parts);
  const b = base(P), g = b.g, tg = new THREE.Group(); g.add(tg);
  const R = [1.5, 1.18, .86, .54, .24], rings = R.map(function(r, i){
    const w = i === 4 ? 0 : R[i + 1] + .012, h = .2 + i * .045, e = .035;
    const geo = i === 4 ? lathe([[0, h], [r - e, h], [r, h - e], [r, 0], [0, 0]], 72) : lathe([[w, 0], [w, h - e], [w + e, h], [r - e, h], [r, h - e], [r, 0], [w, 0]].reverse(), 96);
    geo.rotateX(Math.PI / 2); return { m: mesh(geo, i === 4 ? P.MAT.accent : (i % 2 ? P.MAT.satin : P.MAT.glossy), tg), i: i };
  });
  /* The arrow, its tip at the origin, flying along -z. */
  const ar = new THREE.Group(), aim = new THREE.Group(); tg.add(aim); aim.add(ar); aim.position.z = .36; aim.rotation.set(-.34, -.62, 0);
  const shaft = mesh(new THREE.CylinderGeometry(.034, .034, 1.75, 20), P.MAT.satin, ar, 0, 0, 1.0); shaft.rotation.x = Math.PI / 2;
  const tip = mesh(new THREE.ConeGeometry(.085, .3, 24), P.MAT.glossy, ar, 0, 0, .1); tip.rotation.x = -Math.PI / 2;
  const vane = new THREE.Shape(); vane.moveTo(0, 0); vane.lineTo(.17, .12); vane.lineTo(.17, .46); vane.lineTo(0, .36); vane.closePath();
  const vaneG = new THREE.ExtrudeGeometry(vane, { depth: .018, bevelEnabled: true, bevelThickness: .006, bevelSize: .006, bevelSegments: 2 }); vaneG.translate(.03, 0, -.009); vaneG.rotateX(Math.PI / 2);
  for (let i = 0; i < 3; i++) mesh(vaneG, P.MAT.accent, ar, 0, 0, 1.5).rotation.z = i * TAU / 3 + .5;
  const wave = [0, 1].map(function(){ const m = mesh(new THREE.TorusGeometry(1, .012, 8, 120), new THREE.MeshBasicMaterial({ color: P.MAT.accent.color, transparent: true, opacity: 0 }), tg, 0, 0, .3); return m; });
  b.anchors = [{ o: tg, p: [0, 1.52, .1], side: 'top', show: function(){ return rings[0].m.scale.x > .6; } }, { o: ar, p: [0, 0, 1.95], side: 'top', show: function(){ return ar.visible && ar.position.z < .1; } }];
  g.scale.setScalar(1.2); g.position.set(.25, -.1, 0);
  b.update = function(t){
    const u = o.move ? (t % 6) / 6 : .88, off = 1 - easeIO((u - .94) / .06), HIT = .42, s = (u - HIT) * 6;
    rings.forEach(function(r){ const k = back((u - r.i * .035) / .17) * off; r.m.scale.setScalar(Math.max(.001, k)); r.m.position.z = (1 - clamp(k, 0, 1)) * (.6 + r.i * .35); });
    const q = clamp((u - .32) / (HIT - .32), 0, 1); ar.visible = u > .32 && off > .02; ar.position.set(0, (1 - q) * .5, (1 - q * q) * 7); ar.scale.setScalar(Math.max(.001, off));
    /* After the hit: the arrow quivers, the target rocks and settles. */
    const rock = s > 0 ? Math.exp(-s * 2.6) : 0; ar.rotation.set(rock * .09 * Math.sin(s * 44), rock * .07 * Math.sin(s * 38), 0);
    tg.rotation.set(.1 - rock * .34 * Math.cos(s * 7), -.5 + Math.sin(t * .5) * .14 * b.live, 0); tg.position.z = -rock * .35;
    wave.forEach(function(w, i){ const k = clamp((s - i * .18) / 1.1, 0, 1); w.visible = s > i * .18 && k < 1; w.scale.setScalar(.3 + easeOut(k) * 1.75); w.material.opacity = (1 - k) * .8; });
  };
  return b;
}

/* ---- DNA: the double helix grows from the bottom, pair by pair, and turns. Biology, genetics,
   health, identity. Loop 9 s. ---- */
export function buildDNA(P, parts){
  P = P || palette();
  const o = partsOf('dna', parts);
  const b = base(P), g = b.g, h = new THREE.Group(); g.add(h);
  const N = 15, H = 4.2, r = .74, TW = TAU * 1.35, at = function(q, s){ const a = q * TW + s * Math.PI; return V(Math.cos(a) * r, -H / 2 + q * H, Math.sin(a) * r); };
  const strand = [0, 1].map(function(s){ const p = []; for (let i = 0; i <= 90; i++) p.push(at(i / 90, s)); const seg = 200, geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), seg, .088, 14, false); return { geo: geo, m: mesh(geo, s ? P.MAT.satin : P.MAT.accent, h), seg: seg }; });
  const ball = new THREE.SphereGeometry(.135, 26, 18), rod = new THREE.CylinderGeometry(.05, .05, 1, 16), rungs = [];
  for (let i = 0; i < N; i++){
    const q = (i + .5) / N, a = at(q, 0), c = at(q, 1), grp = new THREE.Group(); grp.position.y = a.y; grp.rotation.y = -q * TW; h.add(grp);
    const flip = (i * 7 % 5) < 2, L = r - .05;
    [1, -1].forEach(function(s){ const m = mesh(rod, (s > 0) !== flip ? P.MAT.ice : P.MAT.glossy, grp, s * L / 2, 0, 0); m.rotation.z = Math.PI / 2; m.scale.y = L; mesh(ball, s > 0 ? P.MAT.accent : P.MAT.satin, grp, s * r, 0, 0); });
    const knot = mesh(new THREE.SphereGeometry(.075, 18, 12), P.MAT.satin, grp); knot.scale.x = .7;
    rungs.push({ grp: grp, q: q });
  }
  const caps = [0, 1].map(function(e){ return [0, 1].map(function(s){ const c = mesh(new THREE.SphereGeometry(.135, 24, 16), s ? P.MAT.satin : P.MAT.accent, h); c.position.copy(at(e, s)); return c; }); });
  b.anchors = [{ o: g, p: [.78, 1.9, 0], side: 'right' }, { o: g, p: [.85, 0, 0], side: 'right' }, { o: g, p: [-.78, -1.9, 0], side: 'left' }].map(function(a, i){ a.show = function(){ return h.scale.x > .6 && caps[1][0].visible || i === 2 && h.scale.x > .6; }; return a; });
  g.rotation.set(.1, 0, -.36); g.scale.setScalar(1);
  b.update = function(t){
    const u = o.move ? (t % 9) / 9 : .85, off = 1 - easeIO((u - .94) / .06), grow = easeIO(clamp(u / .36, 0, 1)) * 1.06;
    strand.forEach(function(s){ s.geo.setDrawRange(0, Math.floor(clamp(grow, 0, 1) * s.seg) * 14 * 6); });
    rungs.forEach(function(r2){ const k = back((grow - r2.q) / .1); r2.grp.scale.setScalar(Math.max(.001, k)); r2.grp.visible = grow > r2.q; });
    caps.forEach(function(q, e){ q.forEach(function(c){ c.visible = e ? grow >= .99 : grow > .002; }); });
    h.rotation.y = t * .55; h.scale.setScalar(Math.max(.001, off));
  };
  return b;
}

/* ---- Book: it opens, pages turn over, and ideas rise from it. Lessons, knowledge, reading, a
   story. Loop 8 s. ---- */
export function buildBook(P, parts){
  P = P || palette();
  const o = partsOf('book', parts);
  const b = base(P), g = b.g, bk = new THREE.Group(); g.add(bk);
  const L = 1.5, H = 2.1, top = function(s){ return .1 + .17 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(s / L, 0, 1), .55)), .8); };
  const block = function(sg){
    const s = new THREE.Shape(); s.moveTo(0, 0); for (let i = 0; i <= 26; i++){ const x = i / 26 * L; s.lineTo(sg * x, i ? top(x) : .05); } s.lineTo(sg * L, 0); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: false }); geo.rotateX(Math.PI / 2); geo.translate(0, H / 2, 0);   /* the profile's height becomes +z */
    return geo;
  };
  const half = function(sg){
    const grp = new THREE.Group(); bk.add(grp);
    const cv = new THREE.Shape(), w = L + .1, h = H / 2 + .1, c = .08; cv.moveTo(0, -h); cv.lineTo(sg * (w - c), -h); cv.quadraticCurveTo(sg * w, -h, sg * w, -h + c); cv.lineTo(sg * w, h - c); cv.quadraticCurveTo(sg * w, h, sg * (w - c), h); cv.lineTo(0, h); cv.closePath();
    const cg = new THREE.ExtrudeGeometry(cv, { depth: .05, bevelEnabled: true, bevelThickness: .016, bevelSize: .016, bevelSegments: 3 }); cg.translate(0, 0, -.075); mesh(cg, P.MAT.accent, grp);
    const paper = mesh(block(sg), P.MAT.satin, grp); if (paper.geometry.index) paper.geometry.computeVertexNormals();
    /* Lines of text, following the curve of the page. */
    for (let i = 0; i < 7; i++){
      const a = .24, e = i === 0 ? .85 : (i === 6 ? .95 : 1.32), y = H / 2 - .3 - i * .245, pts = []; for (let k = 0; k <= 10; k++){ const x = a + (e - a) * k / 10; pts.push(V(sg * (sg > 0 ? x : L + .06 - x), y, top(sg > 0 ? x : L + .06 - x) + .006)); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, i ? .017 : .034, 6, false), i ? P.MAT.dim : P.MAT.accent, grp);
    }
    return grp;
  };
  half(1); const left = half(-1);
  mesh(new THREE.CylinderGeometry(.075, .075, H + .2, 20), P.MAT.glossy, bk, 0, 0, -.05);
  /* Turning pages: a sheet that bends as it goes over. */
  const sheets = [0, 1, 2].map(function(){
    const geo = new THREE.PlaneGeometry(1, H, 18, 1), mat = P.MAT.satin.clone(); mat.side = THREE.DoubleSide; const m = mesh(geo, mat, bk); m.frustumCulled = false; return { geo: geo, m: m };
  });
  const bend = function(s, q){
    const p = s.geo.attributes.position, n = 18, a0 = q * Math.PI, curl = Math.sin(q * Math.PI) * 1.15; let x = 0, z = .11; const xs = [0], zs = [z];
    for (let i = 1; i <= n; i++){ const a = a0 + curl * (.45 - i / n); x += Math.cos(a) * L / n; z += Math.sin(a) * L / n; xs.push(x); zs.push(Math.max(z, top(Math.abs(x)) + .055)); }
    for (let r = 0; r < 2; r++) for (let i = 0; i <= n; i++){ const k = r * (n + 1) + i; p.setXYZ(k, xs[i], r ? -H / 2 : H / 2, zs[i]); }
    p.needsUpdate = true; s.geo.computeVertexNormals();
  };
  /* What rises from the pages. */
  const ideas = [[new THREE.IcosahedronGeometry(.2, 0), P.MAT.accent, -.75, .35], [new THREE.TorusGeometry(.17, .06, 16, 40), P.MAT.ice, .7, .5], [new THREE.BoxGeometry(.28, .28, .28), P.MAT.glossy, .15, -.1], [new THREE.SphereGeometry(.13, 28, 20), P.MAT.accent, .95, -.35], [new THREE.OctahedronGeometry(.17, 0), P.MAT.ice, -.35, -.55]].map(function(q, i){ return { m: mesh(q[0], q[1], bk), x: q[2], y: q[3], i: i }; });
  const isOpen = function(){ return left.rotation.y < .3; };
  b.anchors = [{ o: bk, p: [-1.6, .5, .1], side: 'left', show: isOpen }, { o: bk, p: [1.6, .5, .1], side: 'right', show: isOpen }, { o: bk, p: [0, .5, 1.75], side: 'top', show: function(){ return ideas[4].m.visible; } }];
  g.rotation.set(-.92, 0, 0); g.position.y = -.5; g.scale.setScalar(1.2);
  b.update = function(t){
    const u = o.move ? (t % 8) / 8 : .84, off = easeIO((u - .93) / .07), open = easeIO(clamp((u - .06) / .2, 0, 1)) * (1 - off), T = .28;
    left.rotation.y = Math.PI * (1 - open); left.position.z = 2 * T * (1 - open) ; bk.position.x = -.75 * (1 - open);
    sheets.forEach(function(s, i){ const q = easeIO(clamp((u - .27 - i * .065) / .16, 0, 1)); s.m.visible = q > .002 && q < .998 && off < .01; if (s.m.visible) bend(s, q); });
    ideas.forEach(function(d){
      const k = back((u - .5 - d.i * .035) / .16) * (1 - easeIO((u - .88) / .05) * (b.live ? 1 : 0)); d.m.visible = u > .5 + d.i * .035 && k > .01;
      d.m.scale.setScalar(Math.max(.001, k)); d.m.position.set(d.x * (.4 + .6 * k), d.y * (.4 + .6 * k), .4 + k * (.75 + (d.i % 3) * .28) + Math.sin(t * 1.3 + d.i * 1.8) * .06 * b.live); d.m.rotation.set(t * .5 + d.i, t * .6, d.i);
    });
    bk.rotation.z = Math.sin(t * .45) * .16;
  };
  return b;
}

/* ---- Solar system: a glowing sun, six planets on their orbits (one with rings, one with a moon).
   Space, science, a center and what turns around it. Loop 12 s. ---- */
export function buildSolar(P, parts){
  P = P || palette();
  const o = partsOf('solar', parts);
  const b = base(P), g = b.g, sys = new THREE.Group(); g.add(sys);
  const sunM = glow(P.MAT.accent, 1.15), sun = mesh(new THREE.SphereGeometry(.46, 56, 40), sunM, sys), lamp = new THREE.PointLight(P.MAT.accent.color, 1.6, 9, 1.2); sys.add(lamp);
  const halos = [1.22, 1.5].map(function(k, i){ return mesh(new THREE.SphereGeometry(.46 * k, 40, 28), new THREE.MeshBasicMaterial({ color: P.MAT.accent.color, transparent: true, opacity: i ? .07 : .13, depthWrite: false }), sys); });
  /* The eight planets in their order, sizes and distances evened out so that all can be seen; [distance, size, turns per loop, material, extra]. */
  const D = [[.68, .05, 4, 'satin'], [.9, .085, 3, 'ice'], [1.15, .09, 3, 'accent', 'moon'], [1.4, .065, 2, 'glossy'], [1.76, .215, 1, 'satin'], [2.17, .165, 1, 'ice', 'ring'], [2.5, .12, 1, 'accent'], [2.78, .115, 1, 'glossy']].slice(0, o.count);
  const planets = D.map(function(d, i){
    const orb = mesh(new THREE.TorusGeometry(d[0], .006, 6, 200), i % 2 ? P.MAT.ringAccent : P.MAT.ring, sys); orb.rotation.x = Math.PI / 2;
    const arm = new THREE.Group(); sys.add(arm); const pl = new THREE.Group(); pl.position.x = d[0]; arm.add(pl); mesh(new THREE.SphereGeometry(d[1], 40, 28), P.MAT[d[3]], pl);
    let moon = null;
    if (d[4] === 'ring'){ const rg = mesh(new THREE.TorusGeometry(d[1] * 1.72, d[1] * .3, 2, 90), P.MAT.accent, pl); rg.rotation.set(Math.PI / 2 - .45, .2, 0); rg.scale.z = .1; }
    if (d[4] === 'moon'){ moon = new THREE.Group(); pl.add(moon); mesh(new THREE.SphereGeometry(.038, 18, 12), P.MAT.satin, moon, .23); }
    return { arm: arm, orb: orb, pl: pl, n: d[2], a: i * 2.4 + 1, moon: moon, i: i };
  });
  sys.rotation.set(.52, 0, .1); g.scale.setScalar(.97); b.noFloor = true;
  b.anchors = [{ o: sys, p: [0, .5, 0], side: 'top' }].concat(planets.map(function(p){ return { o: p.pl, p: [0, D[p.i][1] + .03, 0], side: 'top', show: function(){ return p.pl.visible && p.pl.scale.x > .6; } }; }));
  b.update = function(t){
    const u = o.move ? (t % 12) / 12 : .85, off = 1 - easeIO((u - .95) / .05);
    sun.scale.setScalar(Math.max(.001, back(u / .08) * off * (1 + .02 * Math.sin(t * 2.2) * b.live))); halos.forEach(function(h, i){ h.scale.setScalar(Math.max(.001, off * clamp(u / .1, 0, 1) * (1 + .06 * Math.sin(t * 1.7 + i) * b.live))); });
    planets.forEach(function(p){
      const k = back((u - .06 - p.i * .028) / .1) * off; p.orb.scale.setScalar(Math.max(.001, easeOut((u - .04 - p.i * .028) / .12) * off)); p.pl.scale.setScalar(Math.max(.001, k)); p.pl.visible = u > .06 + p.i * .028;
      p.arm.rotation.y = p.a + t / 12 * TAU * p.n; if (p.moon) p.moon.rotation.y = t * 2.4;
    });
  };
  return b;
}

export const IDEA_OBJECTS = [
  { id: 'rocket', name: 'Rocket', desc: 'Engines light, it lifts off through its smoke and flies on. A launch, a start, ambition, growth.', build: buildRocket, loop: 8, rest: .84 },
  { id: 'bulb', name: 'Light bulb', desc: 'The filament flickers, lights up and rays spring out. An idea, a solution, energy.', build: buildBulb, loop: 6, rest: .84 },
  { id: 'target', name: 'Target', desc: 'Rings lock together, an arrow flies in and hits the middle. A goal, precision, an objective.', build: buildTarget, loop: 6, rest: .88 },
  { id: 'dna', name: 'DNA', desc: 'The double helix grows pair by pair and turns. Biology, genetics, health.', build: buildDNA, loop: 9, rest: .85 },
  { id: 'book', name: 'Book', desc: 'It opens, pages turn over and ideas rise from it. A lesson, knowledge, a story.', build: buildBook, loop: 8, rest: .84 },
  { id: 'solar', name: 'Solar system', desc: 'A glowing sun and its planets on their orbits, up to eight. Space, science, a center and what turns around it.', build: buildSolar, loop: 12, rest: .85 }
];

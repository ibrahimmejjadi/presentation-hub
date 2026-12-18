/* 3D objects for fields outside IT (0.8.0, after the coverage test of 29 Nov 2026: medicine,
   history and art scored about 1.3 of 3 because the 18 objects were tech and project metaphors).
   People, Globe, Molecule, Heart: each serves two or more fields. Same rules as every object: a
   palette from the theme's accent, parts settings (parts.js), a loop that ends in a rest pose, and
   label anchors (b.anchors, in the order of parts.js labelSlots) so each part can be named. */
import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

const V = function(x, y, z){ return new THREE.Vector3(x, y, z); };
const UP = V(0, 1, 0);

/* ---- People: a small group standing in an arc, one of them in the accent color. They arrive one
   by one, then stand; the group sways slowly. Teams, society, patients, an audience. Loop 7 s. ---- */
export function buildPeople(P, parts){
  P = P || palette();
  const o = partsOf('people', parts), n = o.count;
  const b = base(P), g = b.g, people = [];
  /* One figure: a smooth body (a turned outline, like a chess pawn) and a head. */
  /* A figure: a body that narrows to the waist and widens to the shoulders, two arms and a head
     (design pass, 9 Dec 2026: the first version was a chess pawn). */
  const body = new THREE.LatheGeometry([[0, 0], [.2, 0], [.22, .05], [.17, .34], [.19, .52], [.27, .7], [.25, .8], [.12, .86], [0, .87]].map(function(q){ return new THREE.Vector2(q[0], q[1]); }), 40);
  const arm = new THREE.CylinderGeometry(.065, .055, .52, 16); arm.translate(0, -.26, 0);
  const head = new THREE.SphereGeometry(.19, 32, 24);
  const mid = (n - 1) / 2, step = Math.min(.9, 3.6 / Math.max(1, n - 1));
  for (let i = 0; i < n; i++){
    const d = i - mid, grp = new THREE.Group(), main = Math.abs(d) < .6;
    const mat = main ? P.MAT.accent : (Math.round(Math.abs(d)) % 2 ? P.MAT.satin : P.MAT.glossy);
    const bd = new THREE.Mesh(body, mat), hd = new THREE.Mesh(head, main ? P.MAT.ice : mat); hd.position.y = 1.1;
    grp.add(bd); grp.add(hd);
    [-1, 1].forEach(function(sd){ const a = new THREE.Mesh(arm, mat); a.position.set(sd * .29, .78, 0); a.rotation.z = sd * .16; grp.add(a); });
    const k = main ? 1.12 : 1 - Math.abs(d) * .04;
    grp.position.set(d * step, -1.05, -Math.abs(d) * Math.abs(d) * .16);
    g.add(grp); people.push({ grp: grp, k: k, d: Math.abs(d) });
  }
  const floor = new THREE.Mesh(new THREE.TorusGeometry(2.05, .006, 8, 220), P.MAT.ring); floor.rotation.x = Math.PI / 2; floor.position.y = -1.06; g.add(floor);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(1.35, .005, 8, 200), P.MAT.ringAccent); inner.rotation.x = Math.PI / 2; inner.position.y = -1.06; g.add(inner);
  g.rotation.set(.2, -.3, 0); g.scale.setScalar(1.08);
  b.anchors = people.map(function(p){ return { o: p.grp, p: [0, 1.38, 0], side: 'top', show: function(){ return p.grp.scale.x > .6; } }; });
  b.update = function(t){
    const u = o.move ? (t % 7) / 7 : .8, out = 1 - easeIO((u - .9) / .1);
    g.rotation.y = -.3 + Math.sin(t * .28) * .2;
    people.forEach(function(p){
      /* The middle one first, then outwards. */
      const k = easeOut((u - .05 - p.d * .11) / .22) * out;
      p.grp.scale.setScalar(Math.max(.001, k * p.k));
      p.grp.position.y = -1.05 + (1 - k) * -.3 + Math.sin(t * 1.4 + p.d * 1.7) * .015 * b.live;
    });
    inner.scale.setScalar(1 + .05 * Math.sin(t * 1.6) * b.live);
  };
  return b;
}

/* ---- Globe: a dark glossy sphere with a fine grid, tilted on its axis, a few places marked on
   it and routes that draw themselves from place to place. No coastlines, so no map data and no
   borders. The world, trade, travel, climate, history. Loop 8 s. ---- */
const PLACES = [[34, -6], [48, 2], [40, -74], [-23, -46], [35, 139], [-33, 151]];   /* lat, lon */
export function buildGlobe(P, parts){
  P = P || palette();
  const o = partsOf('globe', parts), n = o.count, R = 1.5;
  const b = base(P), g = b.g, ball = new THREE.Group(); g.add(ball);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), P.MAT.glossy); ball.add(sphere);
  const circle = function(r, seg){ const a = []; for (let i = 0; i <= seg; i++){ const q = i / seg * Math.PI * 2; a.push(V(Math.cos(q) * r, 0, Math.sin(q) * r)); } return new THREE.BufferGeometry().setFromPoints(a); };
  [-60, -30, 0, 30, 60].forEach(function(lat){
    const q = lat * Math.PI / 180, l = new THREE.Line(circle(Math.cos(q) * R * 1.003, 96), P.line(lat === 0 ? .5 : .22)); l.position.y = Math.sin(q) * R * 1.003; ball.add(l);
  });
  for (let i = 0; i < 6; i++){ const l = new THREE.Line(circle(R * 1.003, 96), P.line(.22)); l.rotation.set(Math.PI / 2, 0, i * Math.PI / 6); ball.add(l); }
  const at = function(lat, lon, r){ const a = lat * Math.PI / 180, c = lon * Math.PI / 180; return V(Math.cos(a) * Math.cos(c) * r, Math.sin(a) * r, -Math.cos(a) * Math.sin(c) * r); };
  const pin = new THREE.SphereGeometry(.075, 20, 14), halo = new THREE.TorusGeometry(.14, .006, 6, 48), dots = [], routes = [];
  PLACES.slice(0, n).forEach(function(pl){
    const p = at(pl[0], pl[1], R * 1.01), m = new THREE.Mesh(pin, P.MAT.accent); m.position.copy(p); ball.add(m);
    const h = new THREE.Mesh(halo, new THREE.MeshBasicMaterial({ color: C(P.accent), transparent: true, opacity: .5 }));
    h.position.copy(p); h.quaternion.setFromUnitVectors(V(0, 0, 1), p.clone().normalize()); ball.add(h);
    dots.push({ m: m, h: h, p: p });
  });
  /* A route: an arc lifted off the surface, drawn bit by bit. */
  for (let i = 0; i + 1 < dots.length; i++){
    const a = dots[i].p, c = dots[i + 1].p, mid = a.clone().add(c).multiplyScalar(.5), lift = 1 + .28 * a.distanceTo(c) / R;
    mid.normalize().multiplyScalar(R * lift);
    const pts = new THREE.QuadraticBezierCurve3(a, mid, c).getPoints(48);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: C(P.ice), transparent: true, opacity: .9 }));
    line.geometry.setDrawRange(0, 0); ball.add(line); routes.push(line);
  }
  const axis = new THREE.Mesh(new THREE.TorusGeometry(R * 1.32, .006, 8, 240), P.MAT.ring); axis.rotation.x = Math.PI / 2; g.add(axis);
  g.rotation.set(.22, 0, .41); g.scale.setScalar(.95);
  const W = V(0, 0, 0);
  /* A label goes to the globe's edge, in the direction of its place (a label over the globe would be
     hidden: the 3D is drawn on top of the slide); it hides while its place is on the far side. */
  b.anchors = dots.map(function(d){ return { o: d.m, p: [0, 0, 0], side: 'out', edge: { c: sphere, r: R }, show: function(){ return d.m.getWorldPosition(W).z > .2; } }; });
  b.update = function(t){
    const u = (t % 8) / 8, f = (o.move ? clamp((u - .08) / .7, 0, 1) : 1) * routes.length, fade = o.move ? 1 - easeIO((u - .92) / .08) : 1;
    /* A slow swing, the same every loop, so the rest pose always shows the side with the places. */
    ball.rotation.y = -1.15 + Math.sin((u - .88) * Math.PI * 2) * .55;
    routes.forEach(function(r, i){ r.geometry.setDrawRange(0, Math.round(49 * clamp(f - i, 0, 1))); r.material.opacity = .9 * fade; });
    dots.forEach(function(d, i){
      const on = f >= i - .02 ? 1 : .55;
      d.m.scale.setScalar(on * (1 + .18 * Math.sin(t * 2.4 + i) * b.live));
      const p = (t * .5 + i * .23) % 1; d.h.scale.setScalar(1 + p * 1.4); d.h.material.opacity = .5 * (1 - p) * b.live;
    });
    axis.rotation.z = t * .06;
  };
  return b;
}

/* ---- Molecule: balls and sticks. Three shapes: water (3 atoms), methane (5) and a ring (12, like
   benzene). The atoms tremble on their bonds and the molecule tumbles slowly. Chemistry, biology,
   medicine, materials. Loop 6 s. ---- */
const MOL = {
  water: function(){ const a = 104.5 * Math.PI / 360, d = 1.35; return { atoms: [[0, .25, 0, 1], [Math.sin(a) * d, .25 - Math.cos(a) * d, 0, 0], [-Math.sin(a) * d, .25 - Math.cos(a) * d, 0, 0]], bonds: [[0, 1], [0, 2]], scale: 1.15 }; },
  methane: function(){ const d = 1.3, k = d / Math.sqrt(3); return { atoms: [[0, 0, 0, 1], [k, k, k, 0], [-k, -k, k, 0], [-k, k, -k, 0], [k, -k, -k, 0]], bonds: [[0, 1], [0, 2], [0, 3], [0, 4]], scale: 1.05 }; },
  ring: function(){
    const atoms = [], bonds = [];
    for (let i = 0; i < 6; i++){ const q = i * Math.PI / 3 + Math.PI / 6; atoms.push([Math.cos(q) * 1.05, Math.sin(q) * 1.05, 0, 1]); }
    for (let i = 0; i < 6; i++){ const q = i * Math.PI / 3 + Math.PI / 6; atoms.push([Math.cos(q) * 1.95, Math.sin(q) * 1.95, 0, 0]); bonds.push([i, (i + 1) % 6], [i, 6 + i]); }
    return { atoms: atoms, bonds: bonds, scale: .82 };
  }
};
export function buildMolecule(P, parts){
  P = P || palette();
  const o = partsOf('molecule', parts), def = MOL[o.shape]();
  const b = base(P), g = b.g, atoms = [], bonds = [];
  const big = new THREE.SphereGeometry(.46, 48, 32), small = new THREE.SphereGeometry(.3, 40, 28), stick = new THREE.CylinderGeometry(.075, .075, 1, 20);
  /* Heavy atoms in a deep, strong version of the accent, light ones pale, so O and H (or C and H)
     differ by color, not only by size (coverage test round 2). */
  const heavyMat = new THREE.MeshStandardMaterial({ color: C(P.accent).lerp(C(P.deep), .7), metalness: .45, roughness: .22, emissive: C(P.deep), emissiveIntensity: .3 });
  def.atoms.forEach(function(a, i){
    const heavy = a[3] === 1, m = new THREE.Mesh(heavy ? big : small, heavy ? (o.shape === 'ring' ? (i % 2 ? P.MAT.glossy : heavyMat) : heavyMat) : P.MAT.satin);
    m.position.set(a[0], a[1], a[2]); g.add(m); atoms.push({ m: m, home: m.position.clone(), heavy: heavy });
  });
  def.bonds.forEach(function(bd){ const m = new THREE.Mesh(stick, P.MAT.dim); g.add(m); bonds.push({ m: m, a: atoms[bd[0]], c: atoms[bd[1]] }); });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.3, .005, 6, 240), P.MAT.ring); halo.rotation.x = Math.PI / 2.2; b.outer.add(halo);
  g.rotation.set(.3, .4, 0); g.scale.setScalar(def.scale);
  const D = V(0, 0, 0);
  const place = function(){
    bonds.forEach(function(bd){
      D.copy(bd.c.m.position).sub(bd.a.m.position); const len = D.length();
      bd.m.position.copy(bd.a.m.position).addScaledVector(D, .5); bd.m.scale.set(1, len, 1); bd.m.quaternion.setFromUnitVectors(UP, D.normalize());
    });
  };
  place();
  /* A label sits just outside its atom, on the side away from the middle of the molecule. */
  b.anchors = atoms.map(function(a){
    const r = (a.heavy ? .46 : .3) + .1, d = a.home.lengthSq() > .001 ? a.home.clone().normalize() : V(0, 1, 0);
    return { o: a.m, p: [d.x * r, d.y * r, d.z * r], side: 'out' };
  });
  b.update = function(t){
    const u = (t % 6) / 6, calm = 1 - easeIO((u - .8) / .2), amp = (o.move ? 1 : 0) * calm * b.live;
    /* A swing that ends each loop facing the viewer, so flat molecules never rest edge-on. */
    g.rotation.y = .32 + Math.sin(u * Math.PI * 2) * .85; g.rotation.x = .22 + Math.sin(u * Math.PI * 4) * .16;
    atoms.forEach(function(a, i){
      /* Light atoms move along their bond, heavy ones hardly at all. */
      const k = 1 + (a.heavy ? .012 : .05) * Math.sin(t * 5.2 + i * 1.9) * amp;
      a.m.position.copy(a.home).multiplyScalar(k);
    });
    place();
    halo.rotation.z = t * .07;
  };
  return b;
}

/* ---- Heart: a rounded heart in the accent color that beats (two quick beats, a rest), with a
   pulse line running behind it. Medicine, health, biology, also care and motivation. Loop 6 s. ---- */
export function buildHeart(P, parts){
  P = P || palette();
  const o = partsOf('heart', parts);
  const b = base(P), g = b.g;
  const s = new THREE.Shape();
  s.moveTo(0, -1.05);
  s.bezierCurveTo(-.35, -.75, -1.25, -.25, -1.25, .42);
  s.bezierCurveTo(-1.25, .95, -.82, 1.2, -.5, 1.2);
  s.bezierCurveTo(-.2, 1.2, 0, 1.02, 0, .78);
  s.bezierCurveTo(0, 1.02, .2, 1.2, .5, 1.2);
  s.bezierCurveTo(.82, 1.2, 1.25, .95, 1.25, .42);
  s.bezierCurveTo(1.25, -.25, .35, -.75, 0, -1.05);
  const geo = new THREE.ExtrudeGeometry(s, { depth: .34, bevelEnabled: true, bevelThickness: .32, bevelSize: .3, bevelSegments: 14, curveSegments: 40 });
  geo.center();
  /* A deeper, glossier version of the accent (the plain accent looked pale and flat). */
  const heartMat = new THREE.MeshStandardMaterial({ color: C(P.accent).lerp(C(P.deep), .62), metalness: .4, roughness: .2, emissive: C(P.deep), emissiveIntensity: .28 });
  const heart = new THREE.Mesh(geo, heartMat); heart.scale.setScalar(.86); heart.position.y = .22; g.add(heart);
  /* The pulse line: flat, two spikes, flat; a bright point travels along it. */
  const ecg = function(x){
    const q = ((x % 1) + 1) % 1;
    if (q > .30 && q < .36) return -.12 * Math.sin((q - .30) / .06 * Math.PI);
    if (q >= .36 && q < .42) return .95 * Math.sin((q - .36) / .06 * Math.PI);
    if (q >= .42 && q < .48) return -.3 * Math.sin((q - .42) / .06 * Math.PI);
    if (q > .6 && q < .72) return .16 * Math.sin((q - .6) / .12 * Math.PI);
    return 0;
  };
  const N = 220, pos = new Float32Array(N * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: C(P.ice), transparent: true, opacity: .85 })); line.position.set(0, -1.42, .3); line.scale.setScalar(.8); b.outer.add(line);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(.06, 16, 12), new THREE.MeshBasicMaterial({ color: C('#E6EEFF') })); line.add(spark);
  line.visible = o.line;
  const halo = new THREE.Mesh(new THREE.TorusGeometry(2.05, .005, 6, 240), P.MAT.ring); halo.rotation.x = Math.PI / 2.25; halo.position.y = .22; b.outer.add(halo);
  g.rotation.set(.08, -.3, 0);
  /* Two quick beats in each second and a half, then a rest. */
  const beat = function(t){
    const q = (t % 1.5) / 1.5, one = function(c){ const d = (q - c) / .07; return Math.exp(-d * d); };
    return one(.12) + .7 * one(.3);
  };
  b.update = function(t){
    const u = (t % 6) / 6, calm = 1 - easeIO((u - .86) / .14), k = (o.move ? beat(t) : 0) * calm * b.live;
    heart.scale.setScalar(.86 * (1 + .075 * k));
    g.rotation.y = -.3 + Math.sin(t * .3) * .22;
    const shift = o.move ? t * .28 : .1;
    for (let i = 0; i < N; i++){
      const x = i / (N - 1);
      pos[i * 3] = (x - .5) * 4.6; pos[i * 3 + 1] = ecg(x * 2 - shift) * .7; pos[i * 3 + 2] = 0;
    }
    lg.attributes.position.needsUpdate = true;
    const sx = (t * .35) % 1; spark.position.set((sx - .5) * 4.6, ecg(sx * 2 - shift) * .7, 0); spark.visible = o.move && calm > .2;
    halo.rotation.z = t * .06;
  };
  return b;
}

/* In the app's 3D library (objects.js adds them). */
export const FIELD_OBJECTS = [
  { id: 'people', name: 'People', desc: 'A small group that arrives one by one, one of them in the accent color. Teams, society, patients, an audience.', build: buildPeople, loop: 7, rest: .8 },
  { id: 'globe', name: 'Globe', desc: 'A globe with places and routes that draw themselves from one to the next. The world, trade, travel, climate, history.', build: buildGlobe, loop: 8, rest: .88 },
  { id: 'molecule', name: 'Molecule', desc: 'Balls and sticks: water, methane or a ring. The atoms tremble on their bonds. Chemistry, biology, medicine.', build: buildMolecule, loop: 6, rest: 1 },
  { id: 'heart', name: 'Heart', desc: 'A heart that beats, with a pulse line behind it. Medicine, health, biology, care.', build: buildHeart, loop: 6, rest: 1 }
];

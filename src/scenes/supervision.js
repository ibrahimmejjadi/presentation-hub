/* 3D objects made for the lesson a lesson on network monitoring (17 Dec 2026), generic enough for any deck:
   - link: two servers and a cable; packets cross, the cable comes apart and falls, then it is plugged
     back. It rests broken; with the stop pose near 95% it rests repaired.
   - clocks: one reference clock and two others that show a wrong time, until a pulse sets them right.
   - padlock: an open padlock that closes.
   Colors come from the theme's palette only. */
import * as THREE from 'three';
import { base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* A flat rounded rectangle, centered, for extruded boxes. */
function roundRect(w, h, r){
  const s = new THREE.Shape(), x = w / 2, y = h / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
function slab(w, h, d, r, mat, bevel){
  const v = bevel == null ? .03 : bevel, geo = new THREE.ExtrudeGeometry(roundRect(w - v * 2, h - v * 2, r), { depth: d - v * 2, bevelEnabled: true, bevelThickness: v, bevelSize: v, bevelSegments: 4, curveSegments: 10 });
  geo.translate(0, 0, -(d - v * 2) / 2);
  return new THREE.Mesh(geo, mat);
}

/* ---------- Broken link ---------- */
export function buildLink(P, parts){
  P = P || palette();
  const o = partsOf('link', parts), asBox = o.device === 'real', asRouter = o.device === 'router' || asBox;
  const b = base(P), g = b.g, leds = [], X = asBox ? 1.98 : 1.72, HALF = asBox ? 1.14 : 1.1, N = 14, STEP = HALF / N, Y = .05;
  /* The router symbol: a round body with the crossed arrows on top (Cisco's drawing), lit by two lights. */
  const router = function(x){
    const s = new THREE.Group(); s.position.x = x;
    s.add(new THREE.Mesh(new THREE.CylinderGeometry(.72, .72, .5, 64), P.MAT.glossy));
    const top = new THREE.Mesh(new THREE.CylinderGeometry(.64, .64, .04, 64), P.MAT.satin); top.position.y = .26; s.add(top);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.66, .025, 10, 90), P.MAT.accent); rim.rotation.x = Math.PI / 2; rim.position.y = .27; s.add(rim);
    [45, -45].forEach(function(deg){
      const bar = new THREE.Mesh(new THREE.BoxGeometry(.9, .05, .075), P.MAT.accent); bar.position.y = .3; bar.rotation.y = deg * Math.PI / 180; s.add(bar);
    });
    [0, 90, 180, 270].forEach(function(deg){
      const arm = new THREE.Group(); arm.rotation.y = (deg + 45) * Math.PI / 180; arm.position.y = .3;
      const h = new THREE.Mesh(new THREE.ConeGeometry(.12, .24, 24), P.MAT.accent); h.rotation.z = -Math.PI / 2; h.position.x = .5; arm.add(h); s.add(arm);
    });
    [-.2, .2].forEach(function(dx){ const led = new THREE.Mesh(new THREE.SphereGeometry(.05, 16, 12), P.MAT.accent); led.position.set(dx, .0, .72); s.add(led); leds.push(led); });
    g.add(s);
  };
  /* A real router: a flat rack-mount box (like a Cisco ISR) with a vent grille, two rows of ports, status lights,
     a stripe in the accent color and rack ears. */
  const realRouter = function(x){
    const s = new THREE.Group(); s.position.x = x; const W = 1.62, H = .5, D = 1.0, zf = D / 2;
    s.add(slab(W, H, D, .05, P.MAT.glossy, .03));
    const face = slab(W - .08, H - .1, .06, .02, P.MAT.satin, .01); face.position.z = zf; s.add(face);
    const put = function(geo, mat, px, py, pz){ const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); s.add(m); return m; };
    for (let i = 0; i < 7; i++) put(new THREE.BoxGeometry(.02, .28, .02), P.MAT.dim, -.7 + i * .055, 0, zf + .035);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++){
      put(new THREE.BoxGeometry(.115, .085, .03), P.MAT.dim, -.2 + c * .15, .075 - r * .15, zf + .03);
      put(new THREE.BoxGeometry(.075, .02, .035), P.MAT.satin, -.2 + c * .15, .097 - r * .15, zf + .035);
    }
    put(new THREE.BoxGeometry(W - .22, .028, .02), P.MAT.accent, 0, H / 2 - .075, zf + .035);
    for (let i = 0; i < 4; i++){ const led = put(new THREE.SphereGeometry(.026, 12, 10), P.MAT.accent, .56, .1 - i * .066, zf + .04); leds.push(led); }
    put(new THREE.BoxGeometry(.09, .06, .03), P.MAT.dim, .4, .1, zf + .03);
    [-1, 1].forEach(function(sd){
      const ear = slab(.14, .34, .05, .015, P.MAT.satin, .008); ear.position.set(sd * (W / 2 + .06), 0, zf - .03); s.add(ear);
      [-.1, .1].forEach(function(dy){ const sc = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .02, 14), P.MAT.dim); sc.rotation.x = Math.PI / 2; sc.position.set(sd * (W / 2 + .06), dy, zf); s.add(sc); });
    });
    for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(.9, .012, .05), P.MAT.dim, .0, H / 2 + .003, -.3 + i * .12);
    put(new THREE.BoxGeometry(.07, .08, .05), P.MAT.dim, sd0(x) * (W / 2 + .0), .0, 0);
    g.add(s);
  };
  const sd0 = function(x){ return x < 0 ? 1 : -1; };
  /* A server rack: a tall cabinet with many units, each with its slots and a light. */
  const server = function(x){
    const s = new THREE.Group(); s.position.x = x; const UN = 8, H = 2.5, step = (H - .36) / UN;
    s.add(slab(1.25, H, .95, .1, P.MAT.glossy, .04));
    for (let k = 0; k < UN; k++){
      const y = -H / 2 + .28 + k * step, unit = slab(1.02, step * .78, .1, .04, P.MAT.satin, .015); unit.position.set(0, y, .48); s.add(unit);
      for (let i = 0; i < 2; i++){ const slot = new THREE.Mesh(new THREE.BoxGeometry(.34, .03, .02), P.MAT.dim); slot.position.set(.2, y + (i ? -.045 : .045), .54); s.add(slot); }
      const led = new THREE.Mesh(new THREE.SphereGeometry(.045, 14, 10), P.MAT.accent); led.position.set(-.36, y, .55); s.add(led); leds.push(led);
    }
    g.add(s);
  };
  if (asBox){ realRouter(-X); realRouter(X); } else if (asRouter){ router(-X); router(X); } else { server(-X); server(X); }
  /* Each half of the cable is a chain of short pieces: straight when plugged, hanging when not. */
  const pieceGeo = new THREE.CylinderGeometry(.05, .05, STEP * 1.35, 14), half = [-1, 1].map(function(side){
    const pieces = []; for (let i = 0; i < N; i++){ const m = new THREE.Mesh(pieceGeo, P.MAT.accent); g.add(m); pieces.push(m); }
    const plug = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .26, 24), P.MAT.satin); plug.add(body);
    const pin = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .12, 16), P.MAT.dim); pin.position.y = -.17; plug.add(pin); g.add(plug);
    return { side: side, pieces: pieces, plug: plug };
  });
  const packets = []; for (let i = 0; i < 4; i++){ const m = new THREE.Mesh(new THREE.SphereGeometry(.1, 20, 14), P.MAT.ice); g.add(m); packets.push(m); }
  const sparks = []; for (let i = 0; i < 10; i++){ const m = new THREE.Mesh(new THREE.OctahedronGeometry(.07), P.MAT.accent); g.add(m); sparks.push({ m: m, a: i / 10 * Math.PI * 2, r: .55 + (i % 3) * .22 }); }
  const hang = function(h, k, sway){
    let x = h.side * HALF, y = Y, th = 0;
    for (let i = 0; i < N; i++){
      th = Math.min(1.5, k * (i + 1) / N * 2.3) + k * sway * (i / N);
      const dx = -h.side * Math.cos(th) * STEP, dy = -Math.sin(th) * STEP, m = h.pieces[i];
      m.position.set(x + dx / 2, y + dy / 2, 0); m.rotation.z = Math.atan2(dy, dx) - Math.PI / 2; x += dx; y += dy;
    }
    h.plug.position.set(x + h.side * .1 * Math.cos(th), y + .1 * Math.sin(th), 0); h.plug.rotation.z = Math.atan2(-Math.sin(th), -h.side * Math.cos(th)) + Math.PI / 2;
  };
  g.rotation.x = asBox ? .34 : (asRouter ? .5 : .14); g.position.y = asRouter ? 0 : .1; if (!asRouter) g.scale.setScalar(.82); if (asBox) g.scale.setScalar(1);
  b.update = function(t){
    const u = (t % 9) / 9, down = clamp((u - .3) / .1, 0, 1), up = easeIO((u - .76) / .1);
    /* Falls with a small rebound, then is lifted back. */
    const k = (down < 1 ? easeOut(down) * (1 + .12 * Math.sin(down * Math.PI)) : 1) * (1 - up), cut = u >= .3 && u < .86;
    half.forEach(function(h, i){ hang(h, k, Math.sin(t * 2.1 + i * 1.7) * .07 * b.live); });
    packets.forEach(function(m, i){
      const q = (t * .32 + i / 4) % 1, dir = i % 2 ? 1 : -1; m.visible = !cut;
      m.position.set(dir * (q * 2 - 1) * HALF, Y, 0); m.scale.setScalar(Math.max(.001, Math.min(1, Math.sin(q * Math.PI) * 3)));
    });
    const s = clamp((u - .3) / .12, 0, 1);
    sparks.forEach(function(x){ x.m.visible = s > 0 && s < 1; x.m.position.set(Math.cos(x.a) * x.r * easeOut(s), Y + Math.sin(x.a) * x.r * easeOut(s), .1); x.m.rotation.z = s * 5; x.m.scale.setScalar(Math.max(.001, 1 - s)); });
    leds.forEach(function(m, i){ m.material = cut ? P.MAT.dim : (Math.sin(t * 5 + i * 1.9) > -.7 ? P.MAT.accent : P.MAT.ice); });
    g.rotation.y = Math.sin(t * .4) * .2 * b.live;
  };
  return b;
}

/* ---------- Clocks in sync ---------- */
export function buildClocks(P){
  P = P || palette();
  const b = base(P), g = b.g;
  const clock = function(r, x, y){
    const c = new THREE.Group(), put = function(m, z){ m.position.z = z; c.add(m); return m; };
    const round = function(rad, d, mat){ const m = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, d, 72), mat); m.rotation.x = Math.PI / 2; return m; };
    put(round(r, r * .28, P.MAT.glossy), 0); put(new THREE.Mesh(new THREE.TorusGeometry(r, r * .075, 18, 90), P.MAT.accent), r * .1); put(round(r * .9, .02, P.MAT.satin), r * .15);
    for (let i = 0; i < 12; i++){ const big = i % 3 === 0, m = new THREE.Mesh(new THREE.BoxGeometry(r * (big ? .06 : .035), r * (big ? .17 : .09), .03), P.MAT.glossy), a = i / 12 * Math.PI * 2; m.position.set(Math.sin(a) * r * .74, Math.cos(a) * r * .74, r * .17); m.rotation.z = -a; c.add(m); }
    const hand = function(len, w, mat, z){ const p = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, len, .04), mat); m.position.y = len / 2 - r * .08; p.add(m); p.position.z = z; c.add(p); return p; };
    const h = hand(r * .5, r * .09, P.MAT.glossy, r * .2), m = hand(r * .74, r * .065, P.MAT.accent, r * .25);
    put(round(r * .075, .08, P.MAT.glossy), r * .27);
    c.position.set(x, y, 0); g.add(c); return { c: c, h: h, m: m, r: r };
  };
  const ref = clock(1.05, 0, 1), left = clock(.74, -1.12, -1.3), right = clock(.74, 1.12, -1.3);
  const set = function(c, min){ c.m.rotation.z = -min / 60 * Math.PI * 2; c.h.rotation.z = -min / 720 * Math.PI * 2; };
  /* What the reference clock sends: beads going down to each of the two others. */
  const beads = [left, right].map(function(c){ const from = new THREE.Vector3(0, 1, 0), to = c.c.position.clone(), d = to.clone().sub(from).normalize(), A = from.clone().addScaledVector(d, 1.12), B = to.clone().addScaledVector(d, -.78), a = []; for (let i = 0; i < 4; i++){ const m = new THREE.Mesh(new THREE.SphereGeometry(.075, 18, 12), P.MAT.accent); g.add(m); a.push(m); } return { A: A, B: B, m: a }; });
  const halo = [left, right].map(function(c){ const m = new THREE.Mesh(new THREE.TorusGeometry(.8, .022, 10, 80), new THREE.MeshBasicMaterial({ color: P.MAT.accent.color, transparent: true, opacity: 0 })); m.position.copy(c.c.position); g.add(m); return m; });
  g.rotation.set(-.04, 0, 0); g.scale.setScalar(.96);
  b.update = function(t){
    const u = (t % 9) / 9, T = 137, go = easeIO((u - .5) / .16), off = easeIO((u - .93) / .07);
    /* 02:17 everywhere at the end; before, one clock is late and the other is ahead, and they drift on. */
    const wrong = (1 - go) + off, drift = 1 + u * .5;
    set(ref, T); set(left, T - 13 * wrong * (off > 0 ? 1 : drift)); set(right, T + 14 * wrong * (off > 0 ? 1 : drift));
    const s = (u - .3) / .22;
    beads.forEach(function(x){ x.m.forEach(function(m, i){ const q = s * 1.6 - i * .2; m.visible = q > 0 && q < 1; m.position.lerpVectors(x.A, x.B, clamp(q, 0, 1)); m.position.z = .12; }); });
    const w = clamp((u - .62) / .14, 0, 1); halo.forEach(function(m){ m.visible = w > 0 && w < 1; m.scale.setScalar(1 + w * .4); m.material.opacity = (1 - w) * .8; });
    g.rotation.y = Math.sin(t * .35) * .26 * b.live;
  };
  return b;
}

/* ---------- Padlock ---------- */
export function buildPadlock(P){
  P = P || palette();
  const b = base(P), g = b.g, all = new THREE.Group(); g.add(all);
  const body = slab(2.5, 2.05, .95, .3, P.MAT.accent, .08); body.position.y = -.75; all.add(body);
  const plate = slab(1.15, 1.25, .1, .22, P.MAT.satin, .025); plate.position.set(0, -.75, .5); all.add(plate);
  const hole = new THREE.Group(); hole.position.set(0, -.66, .56); all.add(hole);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .05, 36), P.MAT.glossy); disc.rotation.x = Math.PI / 2; hole.add(disc);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(.13, .42, .05), P.MAT.glossy); slot.position.y = -.24; hole.add(slot);
  /* The shackle turns around its long leg (the left one). */
  const R = .78, pts = [new THREE.Vector3(0, -.95, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, .45, 0)];
  for (let i = 1; i < 16; i++){ const a = Math.PI - i / 16 * Math.PI; pts.push(new THREE.Vector3(R + Math.cos(a) * R, .45 + Math.sin(a) * R, 0)); }
  pts.push(new THREE.Vector3(R * 2, .45, 0), new THREE.Vector3(R * 2, -.2, 0));
  const shackle = new THREE.Group(); shackle.position.set(-R, .3, 0); all.add(shackle);
  shackle.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, .19, 22, false), P.MAT.satin));
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.19, 22, 14), P.MAT.satin); cap.position.copy(pts[pts.length - 1]); shackle.add(cap);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, .022, 10, 110), new THREE.MeshBasicMaterial({ color: P.MAT.accent.color, transparent: true, opacity: 0 })); ring.position.set(0, -.4, 0); g.add(ring);
  g.rotation.x = .1; g.scale.setScalar(.95);
  b.update = function(t){
    const u = (t % 7) / 7, open = easeIO((u - .9) / .1), turn = easeIO((u - .18) / .16), shut = clamp((u - .36) / .08, 0, 1), k = shut * shut;
    shackle.rotation.y = -.75 * (1 - turn + open); shackle.position.y = .3 + .62 * (1 - k + open);
    /* The weight of the click: the lock dips, then settles. */
    const c = clamp((u - .44) / .16, 0, 1); all.position.y = -.14 * Math.sin(c * Math.PI * 2) * (1 - c);
    ring.visible = c > 0 && c < 1; ring.scale.setScalar(.95 + c * .45); ring.material.opacity = (1 - c) * .8;
    g.rotation.y = -.3 + Math.sin(t * .4) * .3 * b.live;
  };
  return b;
}

export const SUPERVISION_OBJECTS = [
  { id: 'link', name: 'Broken link', desc: 'Two routers (a real rack box, or the round symbol) or two server racks, and a cable: packets cross, the cable comes apart, then it is plugged back. An outage, a failure, a repair.', build: buildLink, loop: 9, rest: .6 },
  { id: 'clocks', name: 'Clocks in sync', desc: 'A reference clock sets two others right: one was late, one was ahead. Time, synchronization, agreement.', build: buildClocks, loop: 9, rest: .85 },
  { id: 'padlock', name: 'Padlock', desc: 'An open padlock turns and clicks shut. Encryption, access, security.', build: buildPadlock, loop: 7, rest: .8 }
];

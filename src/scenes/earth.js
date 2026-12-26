/* 3D objects for earth science, added on 19 Dec 2026 after a test where nine AI chats made a lesson on
   volcanoes and none of the objects could show one.
   - volcano: a cross-section of a volcano, like a textbook drawing but alive: the magma chamber heats up,
     the magma climbs the conduit, the crater erupts, lava runs down the slope and an ash cloud rises and
     drifts away. Loop 9 s, rests in the middle of the eruption.
   Parts: ash plume on or off, and whether it erupts (off: it stays in the eruption pose).
   Label slots (parts.js): Crater, Conduit, Magma chamber, Ash cloud, Lava flow. */
import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';
import { lead } from './leads.js';

const R = 2.05, CR = .34, Y0 = -.1, RIM = 1.34, D = .8;
/* The mountain's outline: concave slopes, a bowl-shaped crater. */
function surface(x){
  const a = Math.abs(x);
  if (a < CR) return RIM - .2 * (1 - (a / CR) * (a / CR));
  return Y0 + (RIM - Y0) * Math.pow(1 - (a - CR) / (R - CR), 1.55);
}
function slab(shape, depth, mat, lines, P){
  const geo = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 24 });
  geo.translate(0, 0, -depth / 2);
  const m = new THREE.Mesh(geo, mat), grp = new THREE.Group(); grp.add(m);
  if (lines) grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 40), P.line(.3, P.ice)));
  return grp;
}

export function buildVolcano(P, parts){
  P = P || palette();
  const o = partsOf('volcano', parts), b = base(P), g = b.g, v = new THREE.Group(); g.add(v);
  /* Ground: two layers, the lower darker. */
  const ground = new THREE.Shape(); ground.moveTo(-2.45, Y0); ground.lineTo(2.45, Y0); ground.lineTo(2.45, -.7); ground.lineTo(-2.45, -.7); ground.closePath();
  const deep = new THREE.Shape(); deep.moveTo(-2.45, -.7); deep.lineTo(2.45, -.7); deep.lineTo(2.45, -1.55); deep.lineTo(-2.45, -1.55); deep.closePath();
  v.add(slab(ground, D + .1, P.MAT.dim, true, P)); v.add(slab(deep, D + .1, P.MAT.glossy, true, P));
  /* The mountain. */
  const m = new THREE.Shape(); m.moveTo(-R, Y0);
  for (let i = 0; i <= 80; i++){ const x = -R + (2 * R) * i / 80; m.lineTo(x, surface(x)); }
  m.lineTo(R, Y0); m.closePath();
  v.add(slab(m, D, P.MAT.satin, true, P));
  /* Glowing parts use their own copy of the accent material, so the others keep theirs. */
  const lava = P.MAT.accent.clone(), chamberMat = P.MAT.accent.clone(); lava.emissiveIntensity = chamberMat.emissiveIntensity = .5;
  const chamber = new THREE.Shape(); chamber.absellipse(0, -.9, .95, .4, 0, Math.PI * 2, false, 0);
  const chamberG = slab(chamber, D + .12, chamberMat, false, P); v.add(chamberG);
  /* The conduit fills from the bottom: its pivot is at its foot. */
  const CH = 1.9, conGeo = new THREE.BoxGeometry(.2, CH, D + .22); conGeo.translate(0, CH / 2, 0);
  const conduit = new THREE.Mesh(conGeo, lava); conduit.position.y = -.76; v.add(conduit);
  const conduitFrame = new THREE.Mesh(new THREE.BoxGeometry(.29, CH, D + .2), P.MAT.dim); conduitFrame.position.y = -.76 + CH / 2; v.add(conduitFrame);
  /* Lava running down the right and the left slope, drawn from the crater outward. */
  const flowOf = function(sign, reach, rad){
    const pts = []; for (let i = 0; i <= 10; i++){ const x = sign * (CR + .04 + (reach - CR) * i / 10); pts.push(new THREE.Vector3(x, surface(x) + .05, D / 2 + .07)); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, rad, 6, false), mesh = new THREE.Mesh(geo, lava);
    v.add(mesh); return { geo: geo, n: 48, mesh: mesh };
  };
  const flows = [flowOf(1, 1.7, .07), flowOf(-1, 1.15, .055)];
  /* The ash cloud: solid round puffs that rise, grow, then shrink away while the wind carries them to the right. */
  const NP = o.ash ? 16 : 0, puffs = [], puffGeo = new THREE.SphereGeometry(1, 18, 12);
  for (let i = 0; i < NP; i++){
    const mat = P.MAT.ice.clone(); mat.roughness = 1; mat.metalness = 0; mat.emissiveIntensity = .12;
    const mesh = new THREE.Mesh(puffGeo, mat); mesh.visible = false; v.add(mesh); puffs.push({ mesh: mesh, mat: mat, seed: (i * 7919 % 97) / 97 });
  }
  v.position.y = -.72; g.rotation.set(.1, 0, 0); g.scale.setScalar(.98);
  const front = D / 2 + .15;
  /* The conduit and the chamber are inside: their lines go on into the object (slots 1 and 2). */
  b.leads = [null, lead(v, [-1.45, surface(1.45) + .02], [-.12, .35], front + .02), lead(v, [-2.45, -.9], [-.55, -.9], front + .02)];
  /* Label anchors, in the order of parts.js (Crater, Conduit, Magma chamber, Ash cloud, Lava flow). */
  let plumeUp = 0, flowLen = 0;
  b.anchors = [
    /* The 3D layer is drawn over the labels, so the left-hand labels point at the outline of the object:
       they stay in the clear air beside it, in a column, and their lines run in toward the part. */
    { o: v, p: [-CR, RIM - .1, front], side: 'left' },
    { o: v, p: [-1.45, surface(1.45) + .02, front], side: 'left' },
    { o: v, p: [-2.45, -.9, front], side: 'left' },
    { o: v, p: [.95, 1.75, 0], side: 'right', show: function(){ return plumeUp > .25; } },
    { o: v, p: [1.35, surface(1.35) + .05, front], side: 'right', show: function(){ return flowLen > .5; } }
  ];
  b.update = function(t){
    const u = o.move ? (t % 9) / 9 : .72, cool = 1 - easeIO(clamp((u - .9) / .1, 0, 1));
    const heat = easeIO(clamp(u / .3, 0, 1)), rise = easeIO(clamp((u - .2) / .28, 0, 1)), flow = easeOut(clamp((u - .5) / .36, 0, 1)) * cool;
    const pulse = .5 + .5 * Math.sin(t * 5.5) * b.live;
    chamberMat.emissiveIntensity = (.35 + heat * .9 + pulse * .25) * (.4 + .6 * cool);
    lava.emissiveIntensity = (.5 + rise * .7 + pulse * .2) * (.3 + .7 * cool);
    conduit.scale.y = Math.max(.001, rise * cool); conduit.visible = conduit.scale.y > .01;
    flows.forEach(function(f, k){ const q = clamp(flow * (k ? .8 : 1), 0, 1); f.geo.setDrawRange(0, Math.floor(q * f.n) * 36); f.mesh.visible = q > .02; });
    flowLen = flow * 1.2;
    let maxUp = 0;
    puffs.forEach(function(p, i){
      const birth = .46 + i * .018, age = (u - birth) / .34 * (1 + p.seed * .15);
      if (age <= 0 || age >= 1 || cool < .05){ p.mesh.visible = false; return; }
      const e = easeOut(age), x = (p.seed - .5) * .3 + e * (.55 + p.seed * .9) + age * age * .55, y = RIM + .05 + e * 1.2 + p.seed * .1, z = (p.seed - .5) * .35;
      p.mesh.visible = true; p.mesh.position.set(x, y, z); p.mesh.scale.setScalar(Math.max(.001, (.1 + e * (.22 + p.seed * .08)) * Math.min(1, age * 5) * Math.min(1, (1 - age) * 3) * cool));
      maxUp = Math.max(maxUp, e);
    });
    plumeUp = maxUp;
    v.rotation.y = Math.sin(t * .35) * .5 * b.live - .15;
  };
  return b;
}

export const EARTH_OBJECTS = [
  { id: 'volcano', name: 'Volcano', desc: 'A cross-section of a volcano: the magma chamber heats up, magma climbs the conduit, the crater erupts, lava runs down and an ash cloud drifts away. Volcanoes, eruptions, geology.', build: buildVolcano, loop: 9, rest: .72 }
];

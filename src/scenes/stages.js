import * as THREE from 'three';

import { C, base, rnd, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* 4: stages with checkpoint gates */
export function buildStages(P, parts){
  P = P || palette();
  /* Parts (Phase 4b): settings from the 3D panel. The first deck passes none, so it gets the
     defaults, which give every number below exactly as before (checked byte for byte). */
  const o = partsOf('stages', parts), n = o.count, ex = n - 4;
  const b = base(P), g = b.g;
  g.add(new THREE.Mesh(new THREE.BoxGeometry(5.4 + ex * 1.2, .018, .018), P.MAT.dim));
  const bg = new THREE.BoxGeometry(.72, .72, .72), be = new THREE.EdgesGeometry(bg), boxes = [];
  for (let i = 0; i < n; i++){
    const grp = new THREE.Group(); grp.position.x = -1.8 - ex * .6 + i * 1.2;
    grp.add(new THREE.Mesh(bg, i === n - 1 ? P.MAT.satin : P.MAT.glossy)); grp.add(new THREE.LineSegments(be, P.line(.35, P.ice)));
    g.add(grp); boxes.push(grp);
  }
  const gates = [];
  for (let j = 0; j < n - 1; j++){
    const m = new THREE.MeshStandardMaterial({ color: C(P.accent), metalness: .3, roughness: .3, emissive: C(P.deep), emissiveIntensity: .3 });
    const r = new THREE.Mesh(new THREE.TorusGeometry(.62, .016, 12, 96), m); r.rotation.y = Math.PI / 2; r.position.x = -1.2 - ex * .6 + j * 1.2;
    g.add(r); gates.push({ r: r, m: m });
  }
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(.07, 24, 16), new THREE.MeshBasicMaterial({ color: C('#E6EEFF') })); g.add(pulse);
  /* Design pass 2 (9 Dec 2026): bigger in its box (it was the smallest object of the library). */
  g.rotation.set(.38, -.55, 0); g.scale.setScalar((ex > 0 ? .82 * 5.4 / (5.4 + ex * 1.2) : .82) * 1.15);
  /* Label anchors: under each block; hidden until the block has appeared. */
  b.anchors = boxes.map(function(bx){ return { o: bx, p: [0, -.5, 0], side: 'bottom', show: function(){ return bx.scale.x > .5; } }; });
  b.update = function(t){
    const u = o.move ? (t % 7) / 7 : .8;
    const px = -2.6 - ex * .6 + clamp((u - .04) / .66, 0, 1) * (5.2 + ex * 1.2);
    const out = 1 - easeIO((u - .88) / .12);
    pulse.position.x = px; pulse.visible = u > .04 && u < .72;
    boxes.forEach(function(bx){
      const k = easeOut((px - (bx.position.x - .45)) / .55) * out;
      bx.scale.setScalar(Math.max(.001, k)); bx.position.y = (1 - k) * -.35; bx.rotation.y = (1 - k) * .8;
    });
    gates.forEach(function(o){
      const d = px - o.r.position.x, f = Math.exp(-(d * d) / .02);
      o.m.emissiveIntensity = .3 + 2.4 * f * (pulse.visible ? 1 : 0); o.r.scale.setScalar(1 + .18 * f);
    });
  };
  return b;
}

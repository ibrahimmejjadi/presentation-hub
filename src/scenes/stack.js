import * as THREE from 'three';
import { base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* Layer stack: five plates, wide at the bottom and narrower toward the top, drop in one by one
   and settle into a tower; the top plate is the accent. Rests stacked. Loop 7 s.
   Parts (Phase 4b, parts.js): how many plates, the gap between them, and whether they drop in.
   With the defaults every number below is the one the object always had. */
export function buildStack(P, parts){
  P = P || palette();
  const o = partsOf('stack', parts), N = o.count, gap = .42 * o.gap / 100, step = .4 / (N - 1);
  /* A taller stack (more plates, a wider gap) is centered on the same middle and made smaller to
     fit its box; at the defaults y0 is -1 and the scale .95, as before. */
  const tall = (N - 1) * gap, y0 = -1 - (tall - 4 * .42) / 2, fit = Math.min(1, 2.6 / (tall + .14));
  const b = base(P), g = b.g, plates = [];
  for (let i = 0; i < N; i++){
    const w = 2.6 - i * 1.68 / (N - 1), geo = new THREE.BoxGeometry(w, .14, w * .72);
    const grp = new THREE.Group();
    grp.add(new THREE.Mesh(geo, i === N - 1 ? P.MAT.accent : (i % 2 ? P.MAT.satin : P.MAT.glossy)));
    grp.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), P.line(.35, P.ice)));
    g.add(grp); plates.push({ grp: grp, y: y0 + i * gap, w: w });
  }
  const glow = new THREE.Mesh(new THREE.TorusGeometry(1.75, .006, 8, 200), P.MAT.ring); glow.rotation.x = Math.PI / 2; glow.position.y = y0 - .08; g.add(glow);
  g.rotation.set(.42, .5, 0); g.scale.setScalar(fit < 1 ? .95 * fit : .95);
  /* Label anchors: the stack turns, so the label goes to whichever corner of the plate is furthest right on screen. */
  b.anchors = plates.map(function(x){ const hw = x.w / 2, hd = x.w * .36; return { o: x.grp, pts: [[hw, 0, hd], [hw, 0, -hd], [-hw, 0, hd], [-hw, 0, -hd]], side: 'right', show: function(){ return x.grp.visible && x.grp.scale.x > .85; } }; });
  b.update = function(t){
    const u = o.move ? (t % 7) / 7 : .75, out = 1 - easeIO((u - .87) / .13);
    g.rotation.y = .5 + t * .14;
    plates.forEach(function(o, i){
      const k = easeOut((u - .05 - i * step) / .22);
      o.grp.position.y = o.y + (1 - k) * 2.6 + (1 - out) * (i + 1) * .25;
      o.grp.visible = k > .001 && out > .001;
      o.grp.rotation.y = (1 - k) * .9;
      o.grp.scale.setScalar(.6 + .4 * Math.min(k, out));
    });
    glow.scale.setScalar(1 + .04 * Math.sin(t * 2) * b.live);
  };
  return b;
}

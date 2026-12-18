import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';
import { partsOf } from '../parts.js';

/* Growth bars: five bars rise one after another on a thin plate, the last one in the accent
   color, then sink back. Rests fully grown. Loop 6 s.
   Parts (Phase 4b, parts.js): how many bars, their height, and whether they rise. With the
   defaults every number below is the one the object always had. */
export function buildBars(P, parts){
  P = P || palette();
  const o = partsOf('bars', parts), n = o.count, hk = o.height / 100;
  const b = base(P), g = b.g;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(3.6, .05, 1.3), P.MAT.dim); plate.position.y = -1.1; g.add(plate);
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.6, .05, 1.3)), P.line(.25)).translateY(-1.1));
  /* Other counts: a rising line with the same small ups and downs. */
  const H = n === 5 ? [.8, 1.25, 1.05, 1.7, 2.3] : Array.from({ length: n }, function(_, i){ return .8 + 1.5 * i / (n - 1) + (i % 2 && i < n - 1 ? .22 : 0); }), bars = [];
  const gap = 2.72 / (n - 1), bw = Math.min(.46, gap * .68), step = .36 / (n - 1);
  const bg = new THREE.BoxGeometry(bw, 1, bw), be = new THREE.EdgesGeometry(bg);
  H.forEach(function(h0, i){
    const h = h0 * hk;
    const grp = new THREE.Group(); grp.position.set(-1.36 + i * gap, -1.075, 0);
    const m = new THREE.Mesh(bg, i === H.length - 1 ? P.MAT.accent : (i % 2 ? P.MAT.satin : P.MAT.glossy));
    m.position.y = .5; grp.add(m);
    const e = new THREE.LineSegments(be, P.line(.3, P.ice)); e.position.y = .5; grp.add(e);
    g.add(grp); bars.push({ grp: grp, h: h });
  });
  const cap = new THREE.Mesh(new THREE.SphereGeometry(.07, 20, 12), new THREE.MeshBasicMaterial({ color: C('#E6EEFF') })); g.add(cap);
  g.rotation.set(.32, -.5, 0); g.scale.setScalar(.95);
  /* Label anchors (parts.js labelSlots): the top of each bar; hidden while the bar is still down. */
  b.anchors = bars.map(function(x){ return { o: x.grp, p: [0, 1, 0], side: 'top', show: function(){ return x.grp.scale.y > .15; } }; });
  b.update = function(t){
    const u = o.move ? (t % 6) / 6 : .75, fall = 1 - easeIO((u - .86) / .14);
    g.rotation.y = -.5 + Math.sin(t * .3) * .18;
    bars.forEach(function(o, i){
      const k = easeOut((u - .06 - i * step) / .3) * fall;
      o.grp.scale.y = Math.max(.001, k * o.h);
    });
    const last = bars[bars.length - 1], top = last.grp.scale.y;
    cap.position.set(last.grp.position.x, last.grp.position.y + top + .14, 0);
    cap.visible = top > .2;
    cap.scale.setScalar(1 + .25 * Math.sin(t * 3) * b.live);
  };
  return b;
}

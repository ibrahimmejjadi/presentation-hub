/* A logo as a 3D object, drawn from outlines that travel inside the deck (props.parts, checked by
   parts.js cleanLogo): the app itself holds no logo. The shapes rise from the ground or come down on
   the others, then the whole turns slowly. The logo keeps its own colors whatever the theme.
   data: { k (picture pixels per unit), cx, ground, lift, shapes: [{ pts, color, z, depth, at, drop }] } */
import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';

export function buildLogo(P, data){
  P = P || palette();
  const b = base(P), g = b.g, inner = new THREE.Group(); g.add(inner);
  const d = data && data.shapes ? data : { k: 1, cx: 0, ground: 0, lift: 0, shapes: [] };
  const parts = d.shapes.map(function(p){
    const s = new THREE.Shape(); p.pts.forEach(function(q, i){ const x = (q[0] - d.cx) / d.k, y = (d.ground - q[1]) / d.k; if (i) s.lineTo(x, y); else s.moveTo(x, y); });
    const geo = new THREE.ExtrudeGeometry(s, { depth: p.depth, bevelEnabled: true, bevelThickness: .025, bevelSize: .018, bevelSegments: 4 });
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: C(p.color), metalness: .05, roughness: .5 }));
    m.position.z = p.z; inner.add(m); return { m: m, at: p.at, drop: p.drop };
  });
  inner.position.y = -d.lift;
  g.rotation.set(.1, -.42, 0);
  b.update = function(t){
    const u = (t % 16) / 16, out = 1 - easeIO(clamp((u - .95) / .05, 0, 1));
    parts.forEach(function(p){
      if (p.drop){
        const k = easeOut(clamp((u - p.at) / .1, 0, 1)) * out;
        p.m.position.y = (1 - k) * 1.1; p.m.scale.setScalar(Math.max(.001, clamp(k * 3, 0, 1)));
      } else p.m.scale.y = Math.max(.001, easeOut(clamp((u - p.at) / .09, 0, 1)) * out);
    });
    g.rotation.y = -.42 + Math.sin(t * .3) * .24 * b.live;
  };
  return b;
}
/* Kept out of the object library: it only exists on a slide whose deck brings the outlines. */
export const LOGO_OBJECT = { id: 'logo3d', name: 'Logo in 3D', desc: 'A logo kept in this deck, in 3D.', build: buildLogo, loop: 16, rest: .7 };

/* A 3D arrow that points down, for "from the most serious to the least serious" (the Syslog severity
   slide of a lesson on network monitoring, 17 Dec 2026; chosen over an eight-block version). One solid arrow
   in the accent fading to a light tone, drawn from the top, with light bands that keep sliding down
   it; it holds, then fades for the next loop. Use the view settings (yaw, pitch) to turn it. */
import * as THREE from 'three';
import { C, base, palette } from './materials.js';
import { clamp, easeIO, easeOut } from '../util.js';

export function buildArrow(P){
  P = P || palette();
  const b = base(P), g = b.g, top = 2.1, neck = -.85, tip = -2.15, sw = .42, hw = 1.05;
  const s = new THREE.Shape();
  s.moveTo(-sw, top); s.lineTo(sw, top); s.lineTo(sw, neck); s.lineTo(hw, neck); s.lineTo(0, tip); s.lineTo(-hw, neck); s.lineTo(-sw, neck); s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 4 });
  geo.translate(0, 0, -.25);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), a = new THREE.Color(C(P.accent)), z = new THREE.Color(C(P.ice));
  for (let i = 0; i < pos.count; i++){ const k = clamp((top - pos.getY(i)) / (top - tip), 0, 1), c = a.clone().lerp(z, k); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .25, roughness: .3 });
  const arrow = new THREE.Mesh(geo, mat), grp = new THREE.Group(); grp.add(arrow); g.add(grp);
  /* Light bands that slide down the shaft and the head. */
  const bandMat = new THREE.MeshBasicMaterial({ color: C(P.ice), transparent: true, opacity: .0 }), bands = [];
  for (let i = 0; i < 3; i++){ const m = new THREE.Mesh(new THREE.BoxGeometry(sw * 2 + .2, .07, .72), bandMat.clone()); g.add(m); bands.push(m); }
  g.rotation.set(.18, 0, 0);
  b.update = function(t){
    const u = (t % 6) / 6, out = 1 - easeIO(clamp((u - .93) / .07, 0, 1)), k = easeOut((u - .04) / .36) * out;
    /* The arrow is drawn from the top: it grows down and keeps its top fixed. */
    grp.scale.set(1, Math.max(.001, k), 1); grp.position.y = top * (1 - k);
    bands.forEach(function(m, i){
      const q = ((t * .42 + i / 3) % 1), y = top - q * (top - tip), w = y > neck ? 1 : clamp((y - tip) / (neck - tip), 0, 1) * 1.15 + .0;
      m.position.y = y; m.scale.x = y > neck ? 1 : Math.max(.05, w);
      m.material.opacity = clamp(Math.sin(q * Math.PI), 0, 1) * .5 * clamp((u - .4) / .1, 0, 1) * out;
      m.visible = m.material.opacity > .01;
    });
    g.rotation.y = Math.sin(t * .35) * .5 * b.live;
  };
  return b;
}

export const ARROW_OBJECTS = [
  { id: 'arrow', name: 'Arrow', desc: 'One solid downward arrow, drawn from the top, with light bands sliding down it. A direction, a descent, from most to least serious.', build: buildArrow, loop: 6, rest: .8 }
];

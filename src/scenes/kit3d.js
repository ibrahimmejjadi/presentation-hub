/* Small tools shared by the newer 3D objects (scenes/world.js, scenes/topics.js). */
import * as THREE from 'three';
import { C } from './materials.js';
import { clamp, easeIO } from '../util.js';
export const TAU = Math.PI * 2, V = function(x, y, z){ return new THREE.Vector3(x, y, z || 0); };
export const mesh = function(geo, mat, parent, x, y, z){ const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; };
export const group = function(parent, x, y, z){ const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; };
export const glow = function(mat, k){ const m = mat.clone(); m.emissiveIntensity = k; return m; };
export const matte = function(mat){ const m = mat.clone(); m.roughness = 1; m.metalness = 0; m.map = m.bumpMap = m.roughnessMap = null; return m; };
export const flat = function(hex, op){ return new THREE.MeshBasicMaterial({ color: C(hex), transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }); };
export const ramp = function(u, a, b){ return easeIO((u - a) / (b - a)); };
export const win = function(u, a, b, c, d){ return ramp(u, a, b) * (1 - ramp(u, c, d)); };
export const fade = function(s, a, z){ return clamp(s / a, 0, 1) * clamp((1 - s) / z, 0, 1); };
export const tiny = function(k){ return Math.max(.001, k); };
export const curve = function(pts, closed){ return new THREE.CatmullRomCurve3(pts.map(function(q){ return V(q[0], q[1], q[2]); }), !!closed); };
export const tube = function(pts, r, mat, parent, n){ return mesh(new THREE.TubeGeometry(curve(pts), n || 40, r, 14, false), mat, parent); };
export const lathe = function(pts, seg){ return new THREE.LatheGeometry(pts.map(function(q){ return new THREE.Vector2(Math.max(.0001, q[0]), q[1]); }), seg || 48); };
export const smooth = function(pts, n){ return curve(pts).getPoints(n || 30).map(function(q){ return [q.x, q.y]; }); };
export const capsule = function(r, h){ const p = []; for (let i = 0; i <= 8; i++){ const a = -Math.PI / 2 + i / 16 * Math.PI; p.push([Math.cos(a) * r, Math.sin(a) * r]); } for (let i = 0; i <= 8; i++){ const a = i / 16 * Math.PI; p.push([Math.cos(a) * r, h + Math.sin(a) * r]); } return lathe(p, 20); };
export const plate = function(shape, depth, bevel){ const g = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 30 }); g.translate(0, 0, -depth / 2); return g; };
export const poly = function(pts){ const s = new THREE.Shape(); pts.forEach(function(q, i){ if (i) s.lineTo(q[0], q[1]); else s.moveTo(q[0], q[1]); }); s.closePath(); return s; };
export const rbox = function(w, h, d, r){ const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return plate(s, d - .03, .015); };
export const ball = new THREE.SphereGeometry(1, 36, 24);
export const orb = function(r, mat, parent, x, y, z){ const m = mesh(ball, mat, parent, x, y, z); m.scale.setScalar(r); return m; };
/* A little standing figure, feet at 0, about .62 high. */
const bodyG = lathe(smooth([[.0, 0], [.1, .01], [.095, .2], [.13, .36], [.09, .44], [0, .45]], 26), 28);
export const pawn = function(mat, parent, x, y, z, k){ const g = group(parent, x, y, z); mesh(bodyG, mat, g); orb(.1, mat, g, 0, .55); g.scale.setScalar(k || 1); return g; };
let disc = null;
export function softDisc(){ if (disc) return disc; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); disc = new THREE.CanvasTexture(c); return disc; }
export const halo = function(color, size, parent, op){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc(), color: color, transparent: true, opacity: op, depthWrite: false })); s.scale.setScalar(size); parent.add(s); return s; };
/* The settings of an object that is not in parts.js yet. */
export const opts = function(known, defaults, given){ return known || Object.assign({}, defaults, given); };
/* A person, about 1 high, feet at 0, looking to +x: legs, arms and body turn at their joints. */
const torsoG = lathe(smooth([[0, 0], [.095, .02], [.1, .12], [.135, .28], [.12, .34], [.05, .38], [0, .385]], 26), 26);
export const human = function(mat, skin, parent, x, y, z, k){
  const g = group(parent, x, y, z), hips = group(g, 0, .44, 0), body = group(hips), limb = function(p, px, py, pz, len, r, m){ const j = group(p, px, py, pz); mesh(capsule(r, len), m, j, 0, -len); return j; };
  const torso = mesh(torsoG, mat, body); torso.scale.z = 1.15; const head = group(body, 0, .5, 0); orb(.105, skin, head); mesh(new THREE.CylinderGeometry(.04, .045, .1, 14), skin, body, 0, .4);
  const legs = [-1, 1].map(function(q){ return limb(hips, 0, .02, q * .062, .37, .05, mat); }), arms = [-1, 1].map(function(q){ return limb(body, 0, .3, q * .165, .27, .036, skin); });
  g.scale.setScalar(k || 1); return { g: g, hips: hips, body: body, head: head, legs: legs, arms: arms };
};
/* walk(person, phase, power): arms and legs swing. */
export const walk = function(h, a, k){ h.legs[0].rotation.z = Math.sin(a) * .6 * k; h.legs[1].rotation.z = -Math.sin(a) * .6 * k; h.arms[0].rotation.z = -Math.sin(a) * .55 * k; h.arms[1].rotation.z = Math.sin(a) * .55 * k; };
export const tree = function(P, parent, x, y, z, k){ const t = group(parent, x, y, z); mesh(new THREE.CylinderGeometry(.022, .03, .14, 10), P.MAT.satin, t, 0, .07); [[.15, .24, .2], [.12, .22, .33], [.08, .2, .46]].forEach(function(q){ mesh(new THREE.ConeGeometry(q[0], q[1], 12), P.MAT.accent, t, 0, q[2]); }); t.scale.setScalar(k || 1); return t; };
const flameG = lathe(smooth([[0, 0], [.13, .07], [.155, .19], [.085, .4], [.03, .55], [0, .64]], 30), 24);
/* A fire of several tongues; call it with (time, strength). */
export const fire = function(P, parent, x, y, z, k, n){ const f = group(parent, x, y, z), out = [], a = glow(P.MAT.accent, 1.7), b = glow(P.MAT.ice, 1.9); for (let i = 0; i < (n || 5); i++){ const q = i / (n || 5) * TAU, m = mesh(flameG, i ? a : b, f, i ? Math.cos(q) * .11 : 0, 0, i ? Math.sin(q) * .11 : .03); out.push({ m: m, k: i ? .62 + .2 * (i % 2) : 1, i: i }); } f.scale.setScalar(k); return function(t, p, live){ out.forEach(function(q){ const w = 1 + .2 * Math.sin(t * 8 + q.i * 2.1) * live; q.m.scale.set(tiny(p * q.k), tiny(p * q.k * w), tiny(p * q.k)); q.m.rotation.z = .1 * Math.sin(t * 6 + q.i * 1.7) * live; }); }; };
/* A red blood cell: a disc, thinner in its middle. */
export const cellG = lathe(smooth([[0, -.13], [.35, -.2], [.72, -.32], [1, 0], [.72, .32], [.35, .2], [0, .13]], 34), 26);
export const dots = function(P, parent, n, w, h, z, op){ const m = flat(P.ice, op); for (let i = 0; i < n; i++) orb(.008 + .014 * ((i * 7) % 5) / 5, m, parent, (((i * 73) % n) / n - .5) * w, (((i * 41) % n) / n - .5) * h, z - ((i * 5) % 7) * .1); return m; };

/* Shared look for every 3D scene: materials, studio lighting (PMREM environment) and the
   base scene every builder starts from. Call makeMaterials() and buildEnv(renderer) first. */
import * as THREE from 'three';

export let C;
export const MAT = {};
export let env = null;
export function makeMaterials(){
  C = function(h){ return new THREE.Color(h).convertSRGBToLinear(); };
  MAT.glossy = new THREE.MeshStandardMaterial({ color: C('#1B2742'), metalness: .9, roughness: .24 });
  MAT.glossyFlat = MAT.glossy.clone(); MAT.glossyFlat.flatShading = true;
  MAT.satin = new THREE.MeshStandardMaterial({ color: C('#C9D5EA'), metalness: .25, roughness: .32 });
  MAT.ice = new THREE.MeshStandardMaterial({ color: C('#AEDDE8'), metalness: .2, roughness: .3, emissive: C('#2E6A78'), emissiveIntensity: .35 });
  MAT.accent = new THREE.MeshStandardMaterial({ color: C('#88AAFF'), metalness: .35, roughness: .28, emissive: C('#3556B8'), emissiveIntensity: .55 });
  MAT.dim = new THREE.MeshStandardMaterial({ color: C('#3B4763'), metalness: .6, roughness: .45 });
  MAT.ring = new THREE.MeshBasicMaterial({ color: C('#AEDDE8'), transparent: true, opacity: .32 });
  MAT.ringAccent = new THREE.MeshBasicMaterial({ color: C('#88AAFF'), transparent: true, opacity: .4 });
  MAT.lines = {};
}
export function lineMat(o, hex){
  const k = (hex || 'a') + o;
  if (!MAT.lines[k]) MAT.lines[k] = new THREE.LineBasicMaterial({ color: C(hex || '#88AAFF'), transparent: true, opacity: o });
  return MAT.lines[k];
}
export function buildEnv(renderer){
  const pm = new THREE.PMREMGenerator(renderer);
  const es = new THREE.Scene(); es.background = C('#070A12');
  function panel(w, h, col, k, x, y, z){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m);
  }
  panel(10, 4, '#DCE6FF', 2.4, 0, 8, 4);
  panel(3, 8, '#88AAFF', 1.6, -8, 1, 2);
  panel(3, 8, '#AEDDE8', 1.1, 8, 0, -3);
  panel(6, 2, '#FFFFFF', 1.4, 2, 3, 8);
  panel(12, 3, '#1A2440', 1, 0, -7, 0);
  env = pm.fromScene(es, .04).texture;
  pm.dispose();
}
/* ---- Palettes (Phase C) ----
   Every 3D object is built from a palette made from one accent color, so objects follow the
   deck theme. palette() with no color (or #88AAFF) is the original Studio look, exactly as the
   the first deck deck has always used it. The dark metal, satin and dim materials are shared. */
const DEFAULT_ACCENT = '#88AAFF';
const palettes = {};
function mixHex(a, b, t){
  const p = function(h, i){ return parseInt(h.slice(i, i + 2), 16); };
  return '#' + [1, 3, 5].map(function(i){ return Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0'); }).join('').toUpperCase();
}
export function palette(accent){
  const A = (accent || DEFAULT_ACCENT).toUpperCase();
  if (palettes[A]) return palettes[A];
  const studio = A === DEFAULT_ACCENT;
  const ice = studio ? '#AEDDE8' : mixHex(A, '#EAF6FA', .5);
  const deep = studio ? '#3556B8' : mixHex(A, '#000000', .55);
  const iceDeep = studio ? '#2E6A78' : mixHex(ice, '#000000', .6);
  const M = studio ? MAT : {
    glossy: MAT.glossy, glossyFlat: MAT.glossyFlat, satin: MAT.satin, dim: MAT.dim,
    ice: new THREE.MeshStandardMaterial({ color: C(ice), metalness: .2, roughness: .3, emissive: C(iceDeep), emissiveIntensity: .35 }),
    accent: new THREE.MeshStandardMaterial({ color: C(A), metalness: .35, roughness: .28, emissive: C(deep), emissiveIntensity: .55 }),
    ring: new THREE.MeshBasicMaterial({ color: C(ice), transparent: true, opacity: .32 }),
    ringAccent: new THREE.MeshBasicMaterial({ color: C(A), transparent: true, opacity: .4 }),
    lines: {}
  };
  const P = { accent: A, ice: ice, deep: deep, iceDeep: iceDeep, MAT: M,
    line: function(o, hex){
      const h = hex || A, k = h + o;
      if (!M.lines[k]) M.lines[k] = new THREE.LineBasicMaterial({ color: C(h), transparent: true, opacity: o });
      return M.lines[k];
    } };
  palettes[A] = P;
  return P;
}

export function base(P){
  const scene = new THREE.Scene(); scene.environment = env;
  scene.add(new THREE.HemisphereLight(C('#BFCCEB'), C('#05070C'), .55));
  const key = new THREE.DirectionalLight(0xffffff, 1.3); key.position.set(4, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(C(P ? P.accent : DEFAULT_ACCENT), 1.1); rim.position.set(-6, 2, -5); scene.add(rim);
  const outer = new THREE.Group(), g = new THREE.Group(); outer.add(g); scene.add(outer);
  return { scene: scene, outer: outer, g: g, live: 1, end: 0, update: function(){} };
}

let seed = 7; export const rnd = function(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

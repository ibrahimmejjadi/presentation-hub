/* The 3D side of a full theme: its materials, lights, reflections and exposure. It builds a palette
   with the same shape as palette() in materials.js, so every object builder works unchanged. The
   Classic themes and the first deck never come here: they keep palette() as it always was.
   lookBuild(def, d3, color, renderer) builds one object in a theme, in a chosen color. */
import * as THREE from 'three';
import { C } from './materials.js';
import { mix } from '../themes.js';

/* Small textures drawn in code, made once, so the materials need no image files. */
const TEX = {};
function surface(kind){
  if (TEX[kind]) return TEX[kind];
  const brushed = kind === 'brushed', c = document.createElement('canvas'); c.width = brushed ? 1024 : 512; c.height = brushed ? 256 : 512;
  const g = c.getContext('2d'); let seed = 11; const rnd = function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = brushed ? '#b4b4b4' : '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  if (brushed){
    for (let i = 0; i < 2600; i++){
      const v = Math.round(120 + rnd() * 135), x = rnd() * 1024, y = rnd() * 256;
      g.strokeStyle = 'rgba(' + v + ',' + v + ',' + v + ',.5)'; g.lineWidth = .5 + rnd();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 80 + rnd() * 400, y); g.stroke();
    }
  } else if (kind === 'marble'){
    for (let i = 0; i < 26; i++){
      let x = rnd() * 512, y = rnd() * 512; const a = rnd() * 6.28;
      g.strokeStyle = 'rgba(70,76,92,' + (.08 + rnd() * .3) + ')'; g.lineWidth = .6 + rnd() * 2.6; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 16; k++){ x += Math.cos(a + (rnd() - .5) * 1.6) * 38; y += Math.sin(a + (rnd() - .5) * 1.6) * 38; g.lineTo(x, y); }
      g.stroke();
    }
  } else if (kind === 'wood'){
    for (let y = 0; y < 512; y += 3){
      g.strokeStyle = 'rgba(40,24,12,' + (.05 + rnd() * .3) + ')'; g.lineWidth = 1 + rnd() * 2.4; g.beginPath(); g.moveTo(0, y);
      const w = 4 + rnd() * 10, p = rnd() * 6.28;
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 90 + p) * w);
      g.stroke();
    }
  } else if (kind === 'felt'){
    for (let i = 0; i < 26000; i++){ const v = Math.round(90 + rnd() * 165); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2, 1 + rnd() * 2); }
  } else {
    /* leather: rounded pebbles with dark creases */
    g.fillStyle = '#6e6e6e'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++){ const v = Math.round(170 + rnd() * 80); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 3 + rnd() * 6, 0, 6.3); g.fill(); }
  }
  const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  if (brushed) tx.repeat.set(2, 4);
  TEX[kind] = tx;
  return tx;
}
/* plain: accent parts stay untextured, so the highlight color reads clearly. */
function makeMat(m, d3, plain){
  const o = { color: C(m.color), metalness: m.metalness, roughness: m.roughness };
  if (m.emissive){ o.emissive = C(m.emissive); o.emissiveIntensity = m.emissiveIntensity; }
  const tex = plain ? null : d3.tex;
  if (tex === 'marble' || tex === 'wood'){ const s = surface(tex); s.encoding = THREE.sRGBEncoding; o.map = s; }
  if (tex === 'felt' || tex === 'leather' || tex === 'brushed'){ const s = surface(tex); o.bumpMap = s; o.roughnessMap = s; o.bumpScale = tex === 'felt' ? .012 : (tex === 'leather' ? .02 : .006); }
  if (d3.pearl){ o.clearcoat = 1; o.clearcoatRoughness = .18; return new THREE.MeshPhysicalMaterial(o); }
  return new THREE.MeshStandardMaterial(o);
}
const envs = {}, palettes = {};
function lookEnv(d3, renderer){
  if (envs[d3.id]) return envs[d3.id];
  const e = d3.env, pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene(); s.background = C(e.bg);
  const panel = function(w, h, v, x, y, z){
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(v[0]).multiplyScalar(v[1]), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(10, 4, e.top, 0, 8, 4); panel(3, 8, e.left, -8, 1, 2); panel(3, 8, e.right, 8, 0, -3); panel(6, 2, e.front, 2, 3, 8); panel(12, 3, e.floor, 0, -7, 0);
  envs[d3.id] = pm.fromScene(s, .04).texture; pm.dispose();
  return envs[d3.id];
}
/* A color other than the theme's accent (a custom accent, or the Text and Secondary dots on the
   object toolbar) replaces the accent parts; everything else stays the theme's material. */
function lookPalette(d3, color){
  const A = (color || d3.accentHex).toUpperCase(), key = d3.id + '|' + A;
  if (palettes[key]) return palettes[key];
  const same = A === d3.accentHex.toUpperCase();
  const ice = same ? d3.iceHex : mix(A, d3.dark ? '#FFFFFF' : '#000000', .25), deep = same ? d3.deep : mix(A, '#000000', .55);
  const accent = same ? d3.accent : Object.assign({}, d3.accent, { color: A, emissive: deep });
  const iceM = same ? d3.ice : Object.assign({}, d3.ice, { color: ice, emissive: d3.ice.emissive ? deep : undefined });
  const flat = makeMat(d3.glossy, d3); flat.flatShading = true;
  const M = { glossy: makeMat(d3.glossy, d3), glossyFlat: flat, satin: makeMat(d3.satin, d3), dim: makeMat(d3.dim, d3), accent: makeMat(accent, d3, true), ice: makeMat(iceM, d3, true),
    ring: new THREE.MeshBasicMaterial({ color: C(ice), transparent: true, opacity: d3.ringOp }),
    ringAccent: new THREE.MeshBasicMaterial({ color: C(A), transparent: true, opacity: d3.ringOp + .08 }), lines: {} };
  /* dark: whether the theme is dark (some objects, like smoke, pick a light or a dark tone). */
  palettes[key] = { accent: A, ice: ice, deep: deep, iceDeep: deep, dark: d3.dark !== false, MAT: M,
    line: function(o, hex){ const h = hex || A, k = h + o; if (!M.lines[k]) M.lines[k] = new THREE.LineBasicMaterial({ color: C(h), transparent: true, opacity: o }); return M.lines[k]; } };
  return palettes[key];
}
export function lookBuild(def, d3, color, renderer, parts){
  const P = lookPalette(d3, color), b = def.build(P, parts), dirs = [];
  const pulse = C('#E6EEFF').getHexString(), dark1 = C('#16203A').getHexString(), dark2 = C('#1E2A48').getHexString();
  b.scene.environment = lookEnv(d3, renderer);
  b.scene.traverse(function(o){
    if (o.isHemisphereLight){ o.color.copy(C(d3.hemi[0])); o.groundColor.copy(C(d3.hemi[1])); o.intensity = d3.hemi[2]; }
    else if (o.isDirectionalLight) dirs.push(o);
    else if (o.isMesh && o.material && o.material.color){
      /* The few colors some builders set directly. */
      const m = o.material, hex = m.color.getHexString();
      if (hex === pulse) m.color.copy(C(d3.pulse));
      else if (m.isMeshStandardMaterial && !m.userData.own && (hex === dark1 || hex === dark2)){ m.color.copy(C(d3.glossy.color)); m.metalness = d3.glossy.metalness; m.roughness = d3.glossy.roughness; }
    }
  });
  if (dirs[0]){ dirs[0].color.copy(C(d3.key[0])); dirs[0].intensity = d3.key[1]; }
  if (dirs[1]){ dirs[1].color.copy(C(P.accent === d3.accentHex.toUpperCase() ? d3.rim[0] : P.accent)); dirs[1].intensity = d3.rim[1]; }
  b.exposure = d3.exposure;
  return b;
}

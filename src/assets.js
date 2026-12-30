/* Images and GIFs on your slides (Phase 3).
   An image is stored once in the browser database (db.js, store "assets"), under an id made from
   its content, so the same picture added twice is kept once. Slides only refer to the id
   ({ type: 'image', props: { asset } }), which keeps decks small in localStorage (it holds only
   about 5 MB). Downloads and backups embed the images, so a deck file is complete on its own;
   the linked folder keeps them as files in its "assets" folder.
   Big photos are made smaller on the way in (longest side 2400 px). GIFs and SVGs are kept as
   they are, so GIFs stay animated. */
import { dbOp, dbAll } from './db.js';
import { quizOf } from './quiz.js';

const URLS = {}, META = {};
export const ASSET_RE = /^a[0-9a-f]{8,64}$/;
const MAX_SIDE = 2400, MAX_BYTES = 1.5e6, MAX_GIF = 12e6, MAX_VIDEO = 60e6;
export const VIDEO_TYPES = ['video/mp4', 'video/webm'];
const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm', 'audio/wav': 'wav' };
const MAX_SOUND = 25e6;
/* A part of your own music, cut for the quiz (clips.js). */
export async function addSound(blob){
  if (!blob || blob.type !== 'audio/wav' || blob.size > MAX_SOUND) throw new Error('That sound is too big');
  const id = await hashId(blob);
  if (!URLS[id]) await saveBlob(id, blob, 1, 1);
  return id;
}

/* At start: every stored image gets a URL the slides can use at once. */
export async function loadAssets(){
  try {
    const all = await dbAll('assets');
    all.forEach(function(kv){ const v = kv[1]; if (v && v.blob && !URLS[kv[0]]){ URLS[kv[0]] = URL.createObjectURL(v.blob); META[kv[0]] = { type: v.type, w: v.w, h: v.h }; } });
  } catch(e) {}
}
export function assetURL(id){ return URLS[id] || ''; }
export function assetMeta(id){ return META[id] || null; }
export function hasAsset(id){ return !!URLS[id]; }

/* A video's own size, from its first data (feature 6 after Phase 4: videos are kept like images). */
function videoSize(blob){
  return new Promise(function(res){
    const u = URL.createObjectURL(blob), v = document.createElement('video');
    const done = function(r){ res(r); URL.revokeObjectURL(u); };
    v.preload = 'metadata'; v.muted = true;
    v.onloadedmetadata = function(){ done({ w: v.videoWidth || 1280, h: v.videoHeight || 720 }); };
    v.onerror = function(){ done(null); };
    setTimeout(function(){ done(null); }, 8000);
    v.src = u;
  });
}
function sizeOf(blob){
  if (blob && /^video\//.test(blob.type)) return videoSize(blob);
  return new Promise(function(res){
    const u = URL.createObjectURL(blob), im = new Image();
    im.onload = function(){ res({ w: im.naturalWidth || 800, h: im.naturalHeight || 600 }); URL.revokeObjectURL(u); };
    im.onerror = function(){ res(null); URL.revokeObjectURL(u); };
    im.src = u;
  });
}
async function hashId(blob){
  try {
    const h = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
    return 'a' + Array.prototype.slice.call(new Uint8Array(h), 0, 12).map(function(b){ return b.toString(16).padStart(2, '0'); }).join('');
  } catch(e){ return 'a' + Date.now().toString(16) + Math.floor(Math.random() * 1e8).toString(16); }
}
/* A photo larger than needed is redrawn smaller as WebP (which keeps transparency). */
async function shrink(file, size){
  const big = Math.max(size.w, size.h) > MAX_SIDE;
  if (!big && file.size <= MAX_BYTES) return { blob: file, size: size };
  const k = big ? MAX_SIDE / Math.max(size.w, size.h) : 1, w = Math.round(size.w * k), h = Math.round(size.h * k);
  const bmp = await createImageBitmap(file);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const out = await new Promise(function(res){ c.toBlob(res, 'image/webp', .86); });
  return out && out.size < file.size ? { blob: out, size: { w: w, h: h } } : { blob: file, size: size };
}
/* Add an image file: returns { id, w, h } or throws an Error with a message for you. */
export async function addAsset(file){
  if (file && /^video\//.test(file.type)){
    if (VIDEO_TYPES.indexOf(file.type) < 0) throw new Error('Use an MP4 or WebM video (most phones and editors can save MP4)');
    if (file.size > MAX_VIDEO) throw new Error('That video is over 60 MB. Try a shorter one, or a smaller size.');
    const vs = await videoSize(file); if (!vs) throw new Error('This browser could not open that video');
    const vid = await hashId(file);
    if (!URLS[vid]){
      await dbOp('assets', vid, { blob: file, type: file.type, w: vs.w, h: vs.h, added: Date.now() });
      URLS[vid] = URL.createObjectURL(file); META[vid] = { type: file.type, w: vs.w, h: vs.h };
    }
    return { id: vid, w: META[vid].w, h: META[vid].h, video: true, big: file.size > 20e6 };
  }
  if (!file || !/^image\//.test(file.type)) throw new Error('That file is not an image');
  const keep = file.type === 'image/gif' || file.type === 'image/svg+xml';
  if (file.type === 'image/gif' && file.size > MAX_GIF) throw new Error('That GIF is over 12 MB. Try a shorter or smaller one.');
  const size = await sizeOf(file); if (!size) throw new Error('This browser could not open that image');
  const r = keep ? { blob: file, size: size } : await shrink(file, size);
  const id = await hashId(r.blob);
  if (!URLS[id]){
    await dbOp('assets', id, { blob: r.blob, type: r.blob.type || file.type, w: r.size.w, h: r.size.h, added: Date.now() });
    URLS[id] = URL.createObjectURL(r.blob); META[id] = { type: r.blob.type || file.type, w: r.size.w, h: r.size.h };
  }
  return { id: id, w: META[id].w, h: META[id].h };
}

/* ---- Moving images in and out of files ---- */
export function assetsOf(decks){
  const out = {};
  decks.forEach(function(d){ d.slides.forEach(function(s){ s.items.forEach(function(it){ if ((it.type === 'image' || it.type === 'video') && ASSET_RE.test(it.props.asset)) out[it.props.asset] = 1; }); });
    const z = quizOf(d); if (z) z.questions.forEach(function(q){ [q.img, q.aimg].forEach(function(a){ if (ASSET_RE.test(a || '')) out[a] = 1; }); }); if (z && z.clips) z.clips.forEach(function(c){ if (ASSET_RE.test(c.id)) out[c.id] = 1; }); });
  return Object.keys(out);
}
function toDataURL(blob){ return new Promise(function(res){ const f = new FileReader(); f.onload = function(){ res(f.result); }; f.onerror = function(){ res(''); }; f.readAsDataURL(blob); }); }
export async function assetBlob(id){ try { const v = await dbOp('assets', id); return v && v.blob ? v : null; } catch(e){ return null; } }
/* id -> data URL for every image these decks use (missing ones are left out). */
export async function embedAssets(ids){
  const out = {};
  for (const id of ids){ const v = await assetBlob(id); if (v){ const u = await toDataURL(v.blob); if (u) out[id] = { data: u, w: v.w, h: v.h }; } }
  return out;
}
/* From a downloaded deck or backup: keep each embedded image that isn't here yet. */
export async function importAssets(map){
  if (!map || typeof map !== 'object') return 0;
  let n = 0;
  for (const id of Object.keys(map).slice(0, 2000)){
    const v = map[id];
    if (!ASSET_RE.test(id) || URLS[id] || !v || typeof v.data !== 'string' || !/^data:(image\/[a-z0-9.+-]+|video\/(mp4|webm)|audio\/wav);base64,/i.test(v.data)) continue;
    try {
      const blob = await (await fetch(v.data)).blob();
      await saveBlob(id, blob, v.w, v.h); n++;
    } catch(e) {}
  }
  return n;
}
async function saveBlob(id, blob, w, h){
  let size = w && h ? { w: w, h: h } : await sizeOf(blob); if (!size) size = { w: 800, h: 600 };
  await dbOp('assets', id, { blob: blob, type: blob.type, w: size.w, h: size.h, added: Date.now() });
  URLS[id] = URL.createObjectURL(blob); META[id] = { type: blob.type, w: size.w, h: size.h };
}
/* The linked folder: images live in its "assets" folder, one file each, written once. */
export async function writeFolderAssets(dir, ids){
  if (!ids.length) return;
  const sub = await dir.getDirectoryHandle('assets', { create: true });
  for (const id of ids){
    const v = await assetBlob(id); if (!v) continue;
    const name = id + '.' + (EXT[v.type] || 'img');
    try { await sub.getFileHandle(name); continue; } catch(e) {}
    const fh = await sub.getFileHandle(name, { create: true }), w = await fh.createWritable();
    await w.write(v.blob); await w.close();
  }
}
export async function readFolderAssets(dir){
  let sub; try { sub = await dir.getDirectoryHandle('assets'); } catch(e){ return 0; }
  let n = 0;
  for await (const fh of sub.values()){
    const id = fh.name.split('.')[0];
    if (fh.kind !== 'file' || !ASSET_RE.test(id) || URLS[id]) continue;
    try { const f = await fh.getFile(); if ((/^image\//.test(f.type) && f.size < 40e6) || (VIDEO_TYPES.indexOf(f.type) >= 0 && f.size <= MAX_VIDEO) || (/^audio\/(wav|x-wav|wave)$/.test(f.type) && f.size <= MAX_SOUND)){ await saveBlob(id, f); n++; } } catch(e) {}
  }
  return n;
}

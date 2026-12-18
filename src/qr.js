/* A small QR code encoder for the phone remote's pairing window (no library needed).
   Byte mode, error correction level M, versions 1 to 10 (up to 213 bytes: a local address with its
   key is about 65). It follows the QR standard (ISO/IEC 18004) the usual way: data bits, Reed-Solomon
   error correction per block, interleaving, the fixed patterns, the zigzag placement, the 8 masks
   scored by the 4 penalty rules, then the format (and, from version 7, version) information.
   qrSvg(text) returns an SVG string, black on white, with the 4-module quiet zone. */

/* Level M, per version: [EC codewords per block, blocks in group 1, data codewords each, group 2, data each]. */
const M = [null, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
  [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

/* ---- Reed-Solomon over GF(256), polynomial 0x11D ---- */
const EXP = new Array(512), LOG = new Array(256);
(function(){ let x = 1; for (let i = 0; i < 255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
const mul = function(a, b){ return a && b ? EXP[LOG[a] + LOG[b]] : 0; };
function generator(n){
  let g = [1];
  for (let i = 0; i < n; i++){
    const next = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++){ next[j] ^= g[j]; next[j + 1] ^= mul(g[j], EXP[i]); }
    g = next;
  }
  return g;
}
export function rsRemainder(data, n){
  const g = generator(n), r = new Array(n).fill(0);
  data.forEach(function(d){
    const f = d ^ r.shift(); r.push(0);
    for (let j = 0; j < n; j++) r[j] ^= mul(g[j + 1], f);
  });
  return r;
}

/* ---- BCH codes for the format and version information ---- */
export function formatBits(mask){ /* level M is 00 */
  const data = (0 << 3) | mask; let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}
export function versionBits(v){
  let rem = v;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
  return (v << 12) | rem;
}

/* ---- Codewords ---- */
function dataCapacity(v){ const t = M[v]; return t[1] * t[2] + t[3] * t[4]; }
function codewords(bytes, v){
  const bits = [], put = function(val, n){ for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function(b){ put(b, 8); });
  const cap = dataCapacity(v) * 8;
  put(0, Math.min(4, cap - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8){ let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
  for (let pad = 0xEC; data.length < dataCapacity(v); pad ^= 0xEC ^ 0x11) data.push(pad);
  /* Split into blocks, add error correction, interleave. */
  const t = M[v], blocks = [];
  let at = 0;
  for (let g = 0; g < 2; g++) for (let b = 0; b < t[1 + g * 2]; b++){ const d = data.slice(at, at + t[2 + g * 2]); at += d.length; blocks.push({ d: d, e: rsRemainder(d, t[0]) }); }
  const out = [], maxD = Math.max.apply(null, blocks.map(function(b){ return b.d.length; }));
  for (let i = 0; i < maxD; i++) blocks.forEach(function(b){ if (i < b.d.length) out.push(b.d[i]); });
  for (let i = 0; i < t[0]; i++) blocks.forEach(function(b){ out.push(b.e[i]); });
  return out;
}

/* ---- The symbol ---- */
/* forceMask (0 to 7) is for tests only: it skips the scoring and uses that mask. */
export function qrMatrix(text, forceMask){
  const bytes = Array.from(new TextEncoder().encode(String(text)));
  let v = 1;
  while (v <= 10 && dataCapacity(v) < bytes.length + (v < 10 ? 2 : 3)) v++;
  if (v > 10) throw new Error('Too long for a QR code here');
  const size = v * 4 + 17;
  const mod = [], fn = [];
  for (let y = 0; y < size; y++){ mod.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }
  const set = function(x, y, dark){ mod[y][x] = dark; fn[y][x] = true; };
  for (let i = 0; i < size; i++){ set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [size - 4, 3], [3, size - 4]].forEach(function(c){
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++){
      const x = c[0] + dx, y = c[1] + dy, d = Math.max(Math.abs(dx), Math.abs(dy));
      if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
    }
  });
  const al = ALIGN[v], last = al.length - 1;
  al.forEach(function(ax, i){ al.forEach(function(ay, j){
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }); });
  const drawFormat = function(mask){
    const b = formatBits(mask), bit = function(i){ return ((b >>> i) & 1) === 1; };
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);
  };
  drawFormat(0);
  if (v >= 7){
    const b = versionBits(v);
    for (let i = 0; i < 18; i++){ const d = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, c = Math.floor(i / 3); set(a, c, d); set(c, a, d); }
  }
  /* Zigzag placement, two columns at a time from the right, skipping the timing column. */
  const cw = codewords(bytes, v);
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2){
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++){
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - vert : vert;
      if (!fn[y][x] && k < cw.length * 8){ mod[y][x] = ((cw[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; }
    }
  }
  const MASKS = [
    function(x, y){ return (x + y) % 2 === 0; }, function(x, y){ return y % 2 === 0; }, function(x){ return x % 3 === 0; },
    function(x, y){ return (x + y) % 3 === 0; }, function(x, y){ return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
    function(x, y){ return x * y % 2 + x * y % 3 === 0; }, function(x, y){ return (x * y % 2 + x * y % 3) % 2 === 0; },
    function(x, y){ return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
  const apply = function(m){ for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && MASKS[m](x, y)) mod[y][x] = !mod[y][x]; };
  let best = 0, bestScore = Infinity;
  if (forceMask >= 0 && forceMask <= 7){ apply(forceMask); drawFormat(forceMask); return mod; }
  for (let m = 0; m < 8; m++){ apply(m); drawFormat(m); const s = penalty(mod, size); if (s < bestScore){ bestScore = s; best = m; } apply(m); }
  apply(best); drawFormat(best);
  return mod;
}
function penalty(mod, size){
  let s = 0, dark = 0;
  const line = function(get){
    for (let a = 0; a < size; a++){
      let run = 1;
      for (let b = 1; b <= size; b++){
        if (b < size && get(a, b) === get(a, b - 1)) run++;
        else { if (run >= 5) s += 3 + run - 5; run = 1; }
      }
      for (let b = 0; b + 10 < size; b++){
        let p = ''; for (let c = 0; c < 11; c++) p += get(a, b + c) ? '1' : '0';
        if (p === '10111010000' || p === '00001011101') s += 40;
      }
    }
  };
  line(function(y, x){ return mod[y][x]; }); line(function(x, y){ return mod[y][x]; });
  for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++){ const c = mod[y][x]; if (c === mod[y][x + 1] && c === mod[y + 1][x] && c === mod[y + 1][x + 1]) s += 3; }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (mod[y][x]) dark++;
  s += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
  return s;
}
export function qrSvg(text){
  const m = qrMatrix(text), n = m.length, q = 4;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y][x]) d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + q * 2) + ' ' + (n + q * 2) + '" shape-rendering="crispEdges" role="img" aria-label="QR code">' +
    '<rect width="100%" height="100%" fill="#fff"/><path fill="#000" d="' + d + '"/></svg>';
}

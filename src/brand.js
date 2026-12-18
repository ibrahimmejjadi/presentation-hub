/* The Presentation Hub mark: "Orbit". A cube turning slowly at the center, with a bright node circling
   it, passing behind and in front, leaving a fading trail. One drawing, two uses:
   - animated inside the app (call orbitSVG(t) every frame);
   - a still frame for Windows icons (STILL_T), which Windows never animates.
   Plain string functions with no DOM, so tools/make-icons.mjs can run them in Node too. */

export const STILL_T = 1.1;

const lerp = function(a, b, k){ return a + (b - a) * k; };
function mix(c1, c2, k){
  const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
  const ch = function(s){ return Math.round(lerp((a >> s) & 255, (b >> s) & 255, k)); };
  return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
}
const DEFS = '<defs>' +
  '<radialGradient id="bg" cx=".3" cy=".18" r="1"><stop offset="0" stop-color="#22325A"/><stop offset=".55" stop-color="#0F172A"/><stop offset="1" stop-color="#070B14"/></radialGradient>' +
  '<linearGradient id="rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF" stop-opacity=".22"/><stop offset=".4" stop-color="#FFF" stop-opacity=".04"/><stop offset="1" stop-color="#FFF" stop-opacity="0"/></linearGradient>' +
  '<linearGradient id="top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F2FAFD"/><stop offset="1" stop-color="#AEDDE8"/></linearGradient>' +
  '<radialGradient id="glow"><stop offset="0" stop-color="#88AAFF" stop-opacity=".55"/><stop offset="1" stop-color="#88AAFF" stop-opacity="0"/></radialGradient>' +
  '</defs>';

/* Isometric cube (half size 1, scale S) turned by yaw, sides shaded by the way they face. */
function cube(cx, cy, S, yaw){
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const P = function(x, y, z){ const X = x * c - z * s, Z = x * s + z * c; return [cx + (X - Z) * .866 * S, cy - y * S + (X + Z) * .5 * S]; };
  const pts = function(arr){ return arr.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' '); };
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  let out = '';
  for (let i = 0; i < 4; i++){
    const p = corners[i], q = corners[(i + 1) % 4];
    const nx = (p[0] + q[0]) / 2, nz = (p[1] + q[1]) / 2, NX = nx * c - nz * s, NZ = nx * s + nz * c;
    if (NX + NZ <= 0) continue;
    const k = Math.max(0, Math.min(1, ((NX - NZ) + 1.414) / 2.828));
    out += '<polygon points="' + pts([P(p[0], 1, p[1]), P(q[0], 1, q[1]), P(q[0], -1, q[1]), P(p[0], -1, p[1])]) + '" fill="' + mix('#9DB8FF', '#2A3F78', k) + '" stroke="#E4F5FA" stroke-opacity=".18" stroke-width="1.5" stroke-linejoin="round"/>';
  }
  return out + '<polygon points="' + pts(corners.map(function(p){ return P(p[0], 1, p[1]); })) + '" fill="url(#top)" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="1.5" stroke-linejoin="round"/>';
}

/* The mark at time t (seconds), as an SVG string on a 256 x 256 canvas.
   o.tile: 'round' (app icon with rounded corners), 'full' (square, for maskable icons), 'none' (mark only).
   o.scale: size of the mark inside the canvas (1 = as designed). o.id: suffix for gradient ids, so
   several marks can share one page. */
export function orbitSVG(t, o){
  o = o || {};
  const tile = o.tile || 'round', sc = o.scale || 1, u = o.id || '';
  const S = 30, yaw = t * .5, ang = t * 1.6;
  const R = 96, r = 34, tilt = -18 * Math.PI / 180, ox = 128, oy = 132;
  const at = function(a){ const x = R * Math.cos(a), y = r * Math.sin(a); return [ox + x * Math.cos(tilt) - y * Math.sin(tilt), oy + x * Math.sin(tilt) + y * Math.cos(tilt)]; };
  let back = '', front = '';
  for (let i = 7; i >= 0; i--){
    const a = ang - i * .11, p = at(a), op = (1 - i / 8) * (Math.sin(a) > 0 ? 1 : .35);
    const dot = '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (i ? 9 - i * .8 : 10).toFixed(1) + '" fill="' + (i ? '#AEDDE8' : '#F2FAFD') + '" fill-opacity="' + op.toFixed(2) + '"/>';
    if (Math.sin(a) > 0) front += dot; else back += dot;
  }
  const ring = function(from, to, op){
    let d = '';
    for (let i = 0; i <= 24; i++){ const p = at(lerp(from, to, i / 24)); d += (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1); }
    return '<path d="' + d + '" fill="none" stroke="#88AAFF" stroke-opacity="' + op + '" stroke-width="4" stroke-linecap="round"/>';
  };
  const bgShape = tile === 'round' ? '<rect x="8" y="8" width="240" height="240" rx="56" fill="url(#bg)"/><rect x="9" y="9" width="238" height="238" rx="55" fill="none" stroke="url(#rim)" stroke-width="2"/>'
    : tile === 'full' ? '<rect width="256" height="256" fill="url(#bg)"/>' : '';
  const mark = '<circle cx="128" cy="128" r="90" fill="url(#glow)"/>' + ring(Math.PI, 2 * Math.PI, .3) + back + cube(128, 132, S, yaw) + ring(0, Math.PI, .8) + front;
  const body = bgShape + (sc === 1 ? mark : '<g transform="translate(128 128) scale(' + sc + ') translate(-128 -128)">' + mark + '</g>');
  return ('<svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">' + DEFS + body + '</svg>')
    .replace(/id="(\w+)"/g, 'id="$1' + u + '"').replace(/url\(#(\w+)\)/g, 'url(#$1' + u + ')');
}

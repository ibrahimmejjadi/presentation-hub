/* The online quiz room on this computer, for tests: node relay/dev.mjs [port]
   Same page and same rules as on Cloudflare (src/room.js); only the WebSocket part is written here. */
import http from 'node:http';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Room } from './src/room.js';
function frame(op, buf){ const n = buf.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 0x80 | op; b[1] = 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })(); return Buffer.concat([h, buf]); }
export function serve(port){
  const rooms = new Map();
  const room = code => { if (!rooms.has(code)){ const socks = new Set(), mem = new Map(); let t = 0; const r = { socks, mem }; r.room = new Room({ sockets: () => [...socks].filter(s => s.open), get: async k => mem.get(k), put: async (k, v) => { mem.set(k, v); }, wipe: async () => { mem.clear(); }, alarm: async ms => { clearTimeout(t); if (ms != null){ t = setTimeout(() => r.room.wake(), ms); t.unref(); } } }); rooms.set(code, r); } return rooms.get(code); };
  const page = readFileSync(new URL('./src/phone.html', import.meta.url));
  const srv = http.createServer((q, s) => { if (new URL(q.url, 'http://x').pathname !== '/'){ s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' ws://" + q.headers.host + "; img-src data:" }); s.end(page); });
  srv.on('upgrade', async (q, so) => {
    const m = /^\/(host|play)(?:\/(\d{6}))?$/.exec(new URL(q.url, 'http://x').pathname); if (!m || (m[1] === 'play' && !m[2])) return so.destroy();
    let code = m[2]; while (!code){ const c = String(Math.floor(Math.random() * 1e6)).padStart(6, '0'); if (!rooms.has(c)) code = c; }
    const R = room(code);
    so.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    so.setNoDelay(true);
    const s = { open: true, data: {}, send: t => so.write(frame(1, Buffer.from(t))), close: (c = 1000, w = '') => { if (!s.open) return; const b = Buffer.alloc(2 + Buffer.byteLength(w)); b.writeUInt16BE(c, 0); b.write(w, 2); so.write(frame(8, b)); so.end(); bye(); } };
    let done = false, buf = Buffer.alloc(0), parts = [], line = Promise.resolve();
    const bye = () => { if (done) return; done = true; s.open = false; line = line.then(() => R.room.closed(s)).then(() => R.socks.delete(s)); };
    R.socks.add(s); await R.room.open(s, m[1] === 'host' ? 'host' : 'phone', code);
    so.on('data', d => { buf = Buffer.concat([buf, d]);
      for (;;){ if (buf.length < 2) return; let n = buf[1] & 127, o = 2; if (n === 126){ if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127){ if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; } if (!(buf[1] & 128)) return so.destroy(); if (buf.length < o + 4 + n) return;
        const k = buf.subarray(o, o + 4), p = Buffer.from(buf.subarray(o + 4, o + 4 + n)), op = buf[0] & 15, fin = buf[0] & 128; for (let i = 0; i < n; i++) p[i] ^= k[i & 3]; buf = buf.subarray(o + 4 + n);
        if (op === 8){ try { so.write(frame(8, p.subarray(0, 2))); } catch {} so.end(); bye(); return; } if (op === 9){ so.write(frame(10, p)); continue; } if (op > 2) continue;
        parts.push(p); if (!fin) continue; const t = Buffer.concat(parts).toString(); parts = [];
        if (t === 'ping'){ s.send('pong'); continue; } line = line.then(() => s.open && R.room.message(s, t)).catch(e => console.error(e)); } });
    so.on('close', bye); so.on('error', bye);
  });
  return new Promise(ok => srv.listen(port, '127.0.0.1', () => ok({ port: srv.address().port, rooms, stop: () => { rooms.forEach(r => r.socks.forEach(s => s.close())); srv.close(); srv.closeAllConnections(); } })));
}
if (process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('relay/dev.mjs')){ const r = await serve(+process.argv[2] || 8787); console.log('online quiz room for tests: http://127.0.0.1:' + r.port); }

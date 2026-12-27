/* The online quiz on Cloudflare: a Worker that serves the phone page and opens rooms (Durable Objects).
     GET /               the phone page
     GET /host           (WebSocket) a presenter opens a new room;  /host/123456 comes back to it
     GET /play/123456    (WebSocket) a phone
   See README.md to publish it. room.js holds all the rules. */
import { DurableObject } from 'cloudflare:workers';
import { Room } from './room.js';
import PAGE from './phone.html';

const text = function(status, t){ return new Response(t, { status: status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } }); };
const code = function(){ return String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0'); };
/* Limits per address (wrangler.jsonc). A whole class can share one address, so phones get plenty. */
async function allowed(limiter, req){ if (!limiter) return true; try { return (await limiter.limit({ key: req.headers.get('CF-Connecting-IP') || 'unknown' })).success; } catch (e) { return true; } }

export default {
  async fetch(req, env){
    const u = new URL(req.url), ws = (req.headers.get('Upgrade') || '').toLowerCase() === 'websocket';
    if (req.method !== 'GET') return text(405, 'Not allowed');
    if (!ws){
      if (u.pathname !== '/') return text(404, 'Not found');
      return new Response(PAGE, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex', 'Strict-Transport-Security': 'max-age=31536000',
        'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' wss://" + u.host + "; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } });
    }
    const m = /^\/(host|play)(?:\/(\d{6}))?$/.exec(u.pathname);
    if (!m || (m[1] === 'play' && !m[2])) return text(404, 'Not found');
    if (m[1] === 'play' || m[2]){
      if (!(await allowed(env.PLAY_LIMIT, req))) return text(429, 'Too many tries');
      return env.ROOMS.get(env.ROOMS.idFromName(m[2])).fetch(req);
    }
    if (!(await allowed(env.HOST_LIMIT, req))) return text(429, 'Too many rooms');
    for (let i = 0; i < 6; i++){
      const c = code(), r = await env.ROOMS.get(env.ROOMS.idFromName(c)).fetch(new Request(u.origin + '/host/' + c + '?new=1', req));
      if (r.status !== 409) return r;
    }
    return text(503, 'No room is free');
  }
};

const wrap = function(ws){ return { ws: ws, send: function(t){ ws.send(t); }, close: function(c, w){ try { ws.close(c, w); } catch (e) {} }, get data(){ return ws.deserializeAttachment() || {}; }, set data(v){ ws.serializeAttachment(v); } }; };
export class QuizRoom extends DurableObject {
  constructor(ctx, env){
    super(ctx, env);
    const st = ctx.storage, seen = new Map();
    /* One wrapper per socket, so the pace of each is remembered. */
    this.of = function(ws){ let s = seen.get(ws); if (!s){ s = wrap(ws); seen.set(ws, s); } return s; };
    this.gone = function(ws){ seen.delete(ws); };
    const of = this.of;
    this.room = new Room({ sockets: function(){ return ctx.getWebSockets().filter(function(w){ return w.readyState === 1; }).map(of); }, get: function(k){ return st.get(k); }, put: function(k, v){ return st.put(k, v); }, wipe: function(){ return st.deleteAll(); },
      alarm: function(ms){ return ms == null ? st.deleteAlarm() : st.setAlarm(Date.now() + ms); } });
    /* "ping" keeps a phone's connection open without waking the room. */
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch(req){
    const u = new URL(req.url), m = /^\/(host|play)\/(\d{6})$/.exec(u.pathname), free = await this.room.free();
    if (!m) return text(404, 'Not found');
    if (u.searchParams.has('new') && (!free || this.ctx.getWebSockets().length)) return text(409, 'Taken');
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    await this.room.open(this.of(pair[1]), m[1] === 'host' ? 'host' : 'phone', m[2]);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }
  webSocketMessage(ws, t){ return this.room.message(this.of(ws), t); }
  async webSocketClose(ws){ await this.room.closed(this.of(ws)); this.gone(ws); }
  async webSocketError(ws){ await this.room.closed(this.of(ws)); this.gone(ws); }
  alarm(){ return this.room.wake(); }
}

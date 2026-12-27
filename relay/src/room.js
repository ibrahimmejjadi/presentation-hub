/* One online quiz room (part 3, 27 Dec 2026). It only passes messages between the presenter's app and
   the phones: the game, the right answers and the scores stay in the app. Nothing about the players
   is stored; a room keeps its own key and disappears when the presenter is gone for a while.
   The same code runs on Cloudflare (index.js) and in the tests (dev.mjs), through "io":
     io.sockets()            every open socket: { send(text), close(code, why), data }  (data survives a pause)
     io.get(k) io.put(k, v) io.wipe()   small storage        io.alarm(ms or null)   wakes the room later

   Presenter -> room   {t:'host', key?}  {t:'reply', id, name | error}  {t:'s', m:{id: state}}  {t:'end'}
   Room -> presenter   {t:'room', code, key}  {type:'join'|'here'|'leave'|'answer'|'power', ...}
   Phone -> room       {t:'join', name, id?, k?}  {t:'a', a}  {t:'p', p}
   Room -> phone       {t:'in', id, k, name}  {t:'no', error}  {t:'s', s} */
export const MAX_PLAYERS = 300, HOST_GONE = 60 * 60000, LIFE = 6 * 3600000;
const PHONE_BYTES = 1024, HOST_BYTES = 512 * 1024, BURST = 40, BURST_MS = 10000;
const enc = new TextEncoder();
const hex = function(b){ return Array.from(new Uint8Array(b)).map(function(x){ return x.toString(16).padStart(2, '0'); }).join(''); };
export const random = function(n){ return hex(crypto.getRandomValues(new Uint8Array(n))); };
/* A player's key is made from the room's key, so it needs no storage. */
async function sign(key, id){ const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hex(await crypto.subtle.sign('HMAC', k, enc.encode(id))).slice(0, 32); }
function same(a, b){ a = String(a || ''); b = String(b || ''); let d = a.length ^ b.length; for (let i = 0; i < b.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return !!b && d === 0; }

export class Room {
  constructor(io){ this.io = io; this.pace = new WeakMap(); }
  say(s, m){ try { s.send(JSON.stringify(m)); } catch (e) {} }
  host(){ return this.io.sockets().find(function(s){ return s.data.r === 'host'; }) || null; }
  toHost(m){ const h = this.host(); if (h) this.say(h, m); return !!h; }
  player(id, not){ return this.io.sockets().find(function(s){ return s.data.r === 'player' && s.data.id === id && s !== not; }) || null; }

  /* A socket was accepted. role: 'host' or 'phone'; code: this room's number. */
  async open(s, role, code){ s.data = { r: 'new-' + role, code: code }; }
  /* Is this number free for a new presenter? */
  async free(){ return !(await this.io.get('key')); }

  async message(s, text){
    if (typeof text !== 'string') return s.close(1003, 'text only');
    const d = s.data, fromHost = d.r === 'host' || d.r === 'new-host';
    if (text.length > (fromHost ? HOST_BYTES : PHONE_BYTES)) return s.close(1009, 'too big');
    if (!fromHost && !this.calm(s)) return s.close(1008, 'too many messages');
    let m; try { m = JSON.parse(text); } catch (e) { return s.close(1007, 'bad message'); }
    if (!m || typeof m !== 'object') return s.close(1007, 'bad message');
    if (d.r === 'new-host') return this.hostIn(s, m);
    if (d.r === 'host') return this.fromHost(s, m);
    return this.fromPhone(s, m);
  }
  calm(s){
    const now = Date.now(); let p = this.pace.get(s);
    if (!p || now - p.t > BURST_MS){ p = { t: now, n: 0 }; this.pace.set(s, p); }
    return ++p.n <= BURST;
  }
  async hostIn(s, m){
    if (m.t !== 'host') return s.close(1008, 'not the presenter');
    let key = await this.io.get('key');
    if (key){ if (!same(m.key, key)) return s.close(4003, 'wrong key'); }
    else {
      /* A presenter whose room ran out (a long break) opens it again with its own key: same number, same players. */
      if (m.key && !/^[0-9a-f]{32}$/.test(String(m.key))) return s.close(4004, 'room gone');
      key = m.key ? String(m.key) : random(16); await this.io.put('key', key); await this.io.put('born', Date.now());
    }
    const old = this.host();
    s.data = { r: 'host', code: s.data.code };
    if (old && old !== s) old.close(4001, 'opened somewhere else');
    await this.io.alarm(LIFE);
    this.say(s, { t: 'room', code: s.data.code, key: key });
    const self = this;
    this.io.sockets().forEach(function(p){ if (p.data.r === 'player') self.say(s, { type: 'here', id: p.data.id }); });
  }
  async fromHost(s, m){
    const self = this;
    if (m.t === 's' && m.m && typeof m.m === 'object'){
      this.io.sockets().forEach(function(p){ if (p.data.r === 'player' && Object.prototype.hasOwnProperty.call(m.m, p.data.id)) self.say(p, { t: 's', s: m.m[p.data.id] }); });
    } else if (m.t === 'reply'){
      const p = this.io.sockets().find(function(x){ return x.data.r === 'asking' && x.data.id === m.id; }); if (!p) return;
      if (m.error){ p.data = { r: 'new-phone', code: p.data.code }; return this.say(p, { t: 'no', error: String(m.error).slice(0, 20) }); }
      const old = this.player(m.id, p); p.data = { r: 'player', code: p.data.code, id: m.id };
      if (old){ old.data = { r: 'replaced' }; old.close(4001, 'opened somewhere else'); }
      this.say(p, { t: 'in', id: m.id, k: await sign(await this.io.get('key'), m.id), name: String(m.name || '').slice(0, 40) });
      this.say(s, { type: 'here', id: m.id });
    } else if (m.t === 'end') await this.finish();
  }
  async fromPhone(s, m){
    const d = s.data;
    if (m.t === 'join' && d.r === 'new-phone'){
      const key = await this.io.get('key');
      if (!key) return this.say(s, { t: 'no', error: 'code' });
      const back = typeof m.id === 'string' && /^on-[0-9a-f]{16}$/.test(m.id) && same(m.k, await sign(key, m.id));
      if (!back && this.io.sockets().filter(function(x){ return x.data.r === 'player' || x.data.r === 'asking'; }).length >= MAX_PLAYERS) return this.say(s, { t: 'no', error: 'full' });
      const id = back ? m.id : 'on-' + random(8);
      s.data = { r: 'asking', code: d.code, id: id };
      if (!this.toHost({ type: 'join', req: id, id: id, name: String(m.name || '').slice(0, 200) })){ s.data = { r: 'new-phone', code: d.code }; this.say(s, { t: 'no', error: 'closed-quiz' }); }
    } else if (m.t === 'a' && d.r === 'player'){
      if (Number.isInteger(m.a) && m.a >= 0 && m.a <= 3) this.toHost({ type: 'answer', id: d.id, a: m.a });
    } else if (m.t === 'p' && d.r === 'player'){
      if (typeof m.p === 'string' && /^[a-z]{0,10}$/.test(m.p)) this.toHost({ type: 'power', id: d.id, p: m.p });
    }
  }
  async closed(s){
    const d = s.data || {};
    if (d.r === 'player' && !this.player(d.id, s)) this.toHost({ type: 'leave', id: d.id });
    if (d.r === 'host' && !this.io.sockets().some(function(x){ return x !== s && x.data.r === 'host'; })) await this.io.alarm(HOST_GONE);
  }
  /* The presenter did not come back, or the room is too old. */
  async wake(){
    const born = await this.io.get('born');
    if (this.host() && Date.now() - (born || 0) < LIFE - 60000) return this.io.alarm(LIFE);
    return this.finish();
  }
  async finish(){
    const self = this;
    this.io.sockets().forEach(function(s){ if (s.data.r === 'player') self.say(s, { t: 's', s: { phase: 'end' } }); s.data = { r: 'over' }; s.close(1000, 'the quiz is over'); });
    await this.io.alarm(null); await this.io.wipe();
  }
}

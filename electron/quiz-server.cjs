/* Phones in the live quiz (part 2, 27 Dec 2026). A small web server in the desktop app, only while a
   quiz is being presented:
   - GET  /              the phone page (quiz-phone.html)
   - POST /api/join      {code, name} -> {id, k, name}; with {id, k} it is the same player coming back
   - GET  /api/events?id=&k=   this player's state only (Server-Sent Events)
   - POST /api/answer    {id, k, a}      POST /api/power {id, k, p}
   The game itself runs in the app's window (src/quiz.js); this file only carries messages. A phone
   never receives another player's answers, or the right answer before the question is closed.
   Safety: local network only, a 6-digit code to join (10 wrong tries from one address block it for a
   minute), a secret key per player, small request bodies, no file served but the phone page. */
const http = require('http'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const { isLocal, addresses } = require('./remote.cjs');

const PHONE = path.join(__dirname, 'quiz-phone.html');
const PORTS = [5190, 5191, 5192, 5193, 5194];
const MAX = 300;
/* The same code for the whole run of the app, so phones that stay on the page can come back. */
const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
let server = null, port = 0, ping = 0, req = 0;
let getWin = function(){ return null; };
const players = new Map();      // id -> { k, res, state }
const waiting = new Map();      // req -> answer of a join
const wrong = new Map();        // address -> { n, until }

const toApp = function(m){ const w = getWin(); if (w && !w.isDestroyed()){ w.webContents.send('quiz-msg', m); return true; } return false; };
const same = function(a, b){ const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); };
const info = function(error){ return { on: !!server, port: port, ips: addresses(), code: code, error: error || '' }; };
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
function reply(res, status, type, body){
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': CSP, 'Cross-Origin-Resource-Policy': 'same-origin' });
  res.end(body);
}
const json = function(res, status, obj){ reply(res, status, 'application/json', JSON.stringify(obj)); };
function body(r){
  return new Promise(function(ok, bad){
    let n = 0, s = '';
    r.on('data', function(c){ n += c.length; if (n > 1024){ bad(new Error('too big')); r.destroy(); } else s += c; });
    r.on('end', function(){ try { ok(JSON.parse(s || '{}') || {}); } catch (e) { bad(e); } });
    r.on('error', bad);
  });
}
/* The times in a state are "from now": a phone that reconnects later gets what is left by then. */
const write = function(p){
  if (!p.res || !p.state) return;
  const s = Object.assign({}, p.state), gone = Date.now() - p.since;
  if (s.wait != null && !s.held){ s.wait = Math.max(0, s.wait - gone); s.left = Math.max(0, s.left - gone); }
  try { p.res.write('data: ' + JSON.stringify(s) + '\n\n'); } catch (e) {}
};
const known = function(id, k){ const p = players.get(String(id)); return p && same(String(k || ''), p.k) ? p : null; };

/* Asks the game to let someone in; it answers through 'quiz-reply'. */
function askJoin(id, name){
  return new Promise(function(ok){
    const n = ++req, t = setTimeout(function(){ waiting.delete(n); ok({ error: 'closed-quiz' }); }, 4000);
    waiting.set(n, function(r){ clearTimeout(t); waiting.delete(n); ok(r || { error: 'closed-quiz' }); });
    if (!toApp({ type: 'join', req: n, id: id, name: name })){ clearTimeout(t); waiting.delete(n); ok({ error: 'closed-quiz' }); }
  });
}
function route(r, res){
  if (!isLocal(r.socket.remoteAddress)){ r.destroy(); return; }
  let u; try { u = new URL(String(r.url || '/'), 'http://quiz'); } catch (e) { return json(res, 400, { error: 'bad' }); }
  if (u.host !== 'quiz') return json(res, 400, { error: 'bad' });
  if (r.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')){
    let page; try { page = fs.readFileSync(PHONE); } catch (e) { return reply(res, 500, 'text/plain', 'The quiz page is missing'); }
    return reply(res, 200, 'text/html; charset=utf-8', page);
  }
  if (r.method === 'POST' && u.pathname === '/api/join'){
    return body(r).then(function(b){
      let p = b.id ? known(b.id, b.k) : null, id = p ? String(b.id) : '';
      if (!p){
        const ip = String(r.socket.remoteAddress), w = wrong.get(ip) || { n: 0, until: 0 };
        if (Date.now() < w.until) return json(res, 429, { error: 'wait' });
        if (!same(String(b.code || ''), code)){
          if (++w.n >= 10){ w.n = 0; w.until = Date.now() + 60000; }
          if (wrong.size > 1000) wrong.clear();
          wrong.set(ip, w); return json(res, 403, { error: 'code' });
        }
        if (players.size >= MAX * 2) return json(res, 429, { error: 'full' });
        id = 'ph-' + crypto.randomBytes(8).toString('hex');
      }
      return askJoin(id, String(b.name || '').slice(0, 200)).then(function(a){
        if (a.error) return json(res, 409, { error: a.error });
        if (!p){ p = { k: crypto.randomBytes(16).toString('hex'), res: null, state: null }; players.set(id, p); }
        json(res, 200, { id: id, k: p.k, name: a.name });
      });
    }).catch(function(){ json(res, 400, { error: 'bad' }); });
  }
  if (r.method === 'GET' && u.pathname === '/api/events'){
    const id = u.searchParams.get('id') || '', p = known(id, u.searchParams.get('k'));
    if (!p) return json(res, 403, { error: 'unknown' });
    /* The same phone in another tab: the older one is told, or both would keep taking the place back. */
    if (p.res){ try { p.res.end('data: {"phase":"moved"}\n\n'); } catch (e) {} }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'Connection': 'keep-alive', 'X-Content-Type-Options': 'nosniff' });
    res.write('retry: 2000\n\n');
    p.res = res; write(p); toApp({ type: 'here', id: id });
    r.on('close', function(){ if (p.res === res){ p.res = null; toApp({ type: 'leave', id: id }); } });
    return;
  }
  if (r.method === 'POST' && u.pathname === '/api/power'){
    return body(r).then(function(b){
      if (!known(b.id, b.k)) return json(res, 403, { error: 'unknown' });
      if (typeof b.p !== 'string' || !/^[a-z]{0,10}$/.test(b.p)) return json(res, 400, { error: 'bad' });
      toApp({ type: 'power', id: String(b.id), p: b.p });
      json(res, 200, { ok: true });
    }).catch(function(){ json(res, 400, { error: 'bad' }); });
  }
  if (r.method === 'POST' && u.pathname === '/api/answer'){
    const at = Date.now();   // the time it arrived, before the body is read
    return body(r).then(function(b){
      if (!known(b.id, b.k)) return json(res, 403, { error: 'unknown' });
      if (!Number.isInteger(b.a) || b.a < 0 || b.a > 3) return json(res, 400, { error: 'bad' });
      toApp({ type: 'answer', id: String(b.id), a: b.a, at: at });
      json(res, 200, { ok: true });
    }).catch(function(){ json(res, 400, { error: 'bad' }); });
  }
  json(res, 404, { error: 'not found' });
}
function handle(r, res){
  try { route(r, res); }
  catch (e) { try { if (!res.headersSent) json(res, 400, { error: 'bad' }); else res.end(); } catch (e2) {} }
}
function listen(i){
  return new Promise(function(ok, bad){
    if (i >= PORTS.length) return bad(new Error('ports ' + PORTS[0] + ' to ' + PORTS[PORTS.length - 1] + ' are all in use'));
    const s = http.createServer({ connectionsCheckingInterval: 2000 }, handle);
    s.on('clientError', function(err, socket){ try { if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); else socket.destroy(); } catch (e) {} });
    s.headersTimeout = 10000; s.requestTimeout = 15000; s.maxHeadersCount = 40; s.maxConnections = 900; s.keepAliveTimeout = 5000;
    s.once('error', function(e){ if (e.code === 'EADDRINUSE') listen(i + 1).then(ok, bad); else bad(e); });
    s.listen(PORTS[i], process.env.PH_REMOTE_HOST || '0.0.0.0', 511, function(){ ok({ s: s, port: PORTS[i] }); });
  });
}
let starting = null;
function start(){
  if (server) return Promise.resolve(info());
  if (!starting) starting = listen(0).then(function(r){
    server = r.s; port = r.port;
    ping = setInterval(function(){ players.forEach(function(p){ if (p.res){ try { p.res.write(': ping\n\n'); } catch (e) {} } }); }, 20000);
    return info();
  }, function(e){ return info(e.message); }).finally(function(){ starting = null; });
  return starting;
}
function stop(){
  clearInterval(ping);
  players.forEach(function(p){ if (p.res){ try { p.res.end(); } catch (e) {} p.res = null; } });
  if (server){ server.close(); if (server.closeAllConnections) server.closeAllConnections(); server = null; }
  port = 0;
  return info();
}
/* The game's news: one state per player; only a changed one is sent. */
function send(states){
  if (!states || typeof states !== 'object') return;
  Object.keys(states).forEach(function(id){
    const p = players.get(id), s = states[id]; if (!p || !s) return;
    const mark = JSON.stringify(Object.assign({}, s, { wait: 0, left: 0 }));
    const fresh = mark !== p.mark;
    p.state = s; p.mark = mark; p.since = Date.now();
    if (fresh) write(p);
  });
}
function init(ipcMain, win){
  getWin = win;
  ipcMain.handle('quiz-start', function(){ return start(); });
  ipcMain.handle('quiz-stop', function(){ return stop(); });
  ipcMain.on('quiz-state', function(e, s){ send(s); });
  ipcMain.on('quiz-reply', function(e, n, r){ const f = waiting.get(n); if (f) f(r && typeof r === 'object' ? { name: String(r.name || ''), error: r.error ? String(r.error) : '' } : null); });
}
module.exports = { init: init, stop: stop };

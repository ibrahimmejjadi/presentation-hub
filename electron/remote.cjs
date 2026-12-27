/* Phone remote (feature 2 after Phase 4; "Notes first" phone layout, Claude's default of 25 Nov 2026,
   the author said "don't stop, just keep building" before picking).
   A small web server in the desktop app, only while the remote is on:
   - GET  /                  the phone page (remote-phone.html)
   - POST /api/pair          {code} -> {k}: the 4-digit code typed on the phone gives the key
   - GET  /api/ping?k=       200 if the key is right
   - GET  /api/events?k=     the live state (Server-Sent Events): slide, title, notes, next, timer...
   - POST /api/cmd?k=        {cmd}: next, prev, black, pause
   Safety: local network only (other addresses are cut off), a new 128-bit key and a new code each time
   it is turned on, one phone at a time (a new phone replaces the old one), 5 wrong codes lock pairing
   for 30 s and change the code, small request bodies, a fixed list of commands, no files served but
   the phone page. Plain http: the network between the phone and the laptop is your Wi-Fi.
   Hardened 19 Dec 2026 after a security audit: a malformed request can no longer crash the app (every
   request is wrapped, bad URLs and client errors get a 400), the pairing lock grows each time (30 s,
   1, 2, 4... up to 15 min), and every answer carries a Content-Security-Policy. */
const http = require('http'), os = require('os'), crypto = require('crypto'), fs = require('fs'), path = require('path');

const PHONE = path.join(__dirname, 'remote-phone.html');
const PORTS = [5185, 5186, 5187, 5188, 5189];
const CMDS = ['next', 'prev', 'black', 'pause'];
let server = null, port = 0, key = '', code = '', wrong = 0, lockedUntil = 0, lockLevel = 0, phone = null, phoneName = '', state = null, ping = 0;
let getWin = function(){ return null; };

function isLocal(ip){
  ip = String(ip || '').replace(/^::ffff:/, '');
  return ip === '::1' || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(ip);
}
/* The laptop's addresses on the local network, the likely Wi-Fi first. Virtual adapters (VirtualBox,
   VMware, Hyper-V, WSL, Docker) also have local addresses but a phone cannot reach them; on
   the author's laptop VirtualBox's is even named "Ethernet 5" (192.168.56.1, its usual address). */
function score(name, ip){
  let s = 0;
  if (/wi-?fi|wlan|wireless/i.test(name)) s += 10;
  if (/ethernet/i.test(name)) s += 2;
  if (/vmware|virtualbox|vbox|hyper-v|vethernet|wsl|docker|loopback|bluetooth|tailscale|zerotier|vpn/i.test(name)) s -= 20;
  if (/^192\.168\.56\./.test(ip)) s -= 8;
  return s;
}
function addresses(){
  const out = [];
  Object.entries(os.networkInterfaces()).forEach(function(e){
    (e[1] || []).forEach(function(a){
      if ((a.family === 'IPv4' || a.family === 4) && !a.internal && isLocal(a.address) && !/^169\.254\./.test(a.address)) out.push({ ip: a.address, name: e[0], s: score(e[0], a.address) });
    });
  });
  return out.sort(function(a, b){ return b.s - a.s; }).map(function(a){ return { ip: a.ip, name: a.name }; });
}
function info(){ return { on: !!server, port: port, ips: addresses(), key: key, code: code, phone: phone ? phoneName || 'Phone' : '' }; }
function tell(){ const w = getWin(); if (w && !w.isDestroyed()) w.webContents.send('remote-status', info()); }
function same(a, b){ const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y); }
function newCode(){ code = String(crypto.randomInt(0, 10000)).padStart(4, '0'); }
/* The phone page has one inline script and one inline style and talks only to this server. */
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
function reply(res, status, type, body){
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': CSP, 'Cross-Origin-Resource-Policy': 'same-origin' });
  res.end(body);
}
const json = function(res, status, obj){ reply(res, status, 'application/json', JSON.stringify(obj)); };
function body(req){
  return new Promise(function(ok, bad){
    let n = 0, s = '';
    req.on('data', function(c){ n += c.length; if (n > 1024){ bad(new Error('too big')); req.destroy(); } else s += c; });
    req.on('end', function(){ try { ok(JSON.parse(s || '{}')); } catch (e) { bad(e); } });
    req.on('error', bad);
  });
}
/* A short name for the phone from its browser, for the laptop's status line. */
function nameOf(ua){
  ua = String(ua || '');
  const dev = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android phone' : 'Phone';
  const br = /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /CriOS|Chrome/.test(ua) ? 'Chrome' : /FxiOS|Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : '';
  return br ? dev + ', ' + br : dev;
}
function send(res, s){ try { res.write('data: ' + JSON.stringify(s) + '\n\n'); } catch (e) {} }

function handle(req, res){
  try { route(req, res); }
  catch (e) { try { if (!res.headersSent) json(res, 400, { error: 'Bad request' }); else res.end(); } catch (e2) {} }
}
function route(req, res){
  if (!isLocal(req.socket.remoteAddress)){ req.destroy(); return; }
  let u; try { u = new URL(String(req.url || '/'), 'http://phone'); } catch (e) { return json(res, 400, { error: 'Bad request' }); }
  if (u.host !== 'phone') return json(res, 400, { error: 'Bad request' });
  const k = u.searchParams.get('k') || '';
  if (req.method === 'GET' && (u.pathname === '/' || u.pathname === '/index.html')){
    let page; try { page = fs.readFileSync(PHONE); } catch (e) { return reply(res, 500, 'text/plain', 'The phone page is missing'); }
    return reply(res, 200, 'text/html; charset=utf-8', page);
  }
  if (req.method === 'POST' && u.pathname === '/api/pair'){
    return body(req).then(function(b){
      if (Date.now() < lockedUntil) return json(res, 429, { error: 'Too many wrong codes. Wait ' + Math.ceil((lockedUntil - Date.now()) / 1000) + ' seconds, then type the new code shown on the laptop.' });
      if (same(String(b.code || ''), code)){ wrong = 0; lockLevel = 0; return json(res, 200, { k: key }); }
      if (++wrong >= 5){ wrong = 0; lockedUntil = Date.now() + Math.min(900000, 30000 * Math.pow(2, lockLevel)); lockLevel = Math.min(lockLevel + 1, 5); newCode(); tell(); }
      return json(res, 403, { error: 'Wrong code' });
    }, function(){ json(res, 400, { error: 'Bad request' }); });
  }
  if (!same(k, key)) return json(res, 403, { error: 'Not paired' });
  if (req.method === 'GET' && u.pathname === '/api/ping') return json(res, 200, { ok: true });
  if (req.method === 'GET' && u.pathname === '/api/events'){
    /* One phone at a time: a new one replaces the old one. */
    if (phone){ try { phone.end(); } catch (e) {} }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'Connection': 'keep-alive', 'X-Content-Type-Options': 'nosniff' });
    res.write('retry: 2000\n\n');
    phone = res; phoneName = nameOf(req.headers['user-agent']);
    if (state) send(res, state);
    req.on('close', function(){ if (phone === res){ phone = null; tell(); } });
    tell();
    return;
  }
  if (req.method === 'POST' && u.pathname === '/api/cmd'){
    return body(req).then(function(b){
      if (CMDS.indexOf(b.cmd) < 0) return json(res, 400, { error: 'Unknown command' });
      const w = getWin(); if (w && !w.isDestroyed()) w.webContents.send('remote-cmd', b.cmd);
      json(res, 200, { ok: true });
    }, function(){ json(res, 400, { error: 'Bad request' }); });
  }
  json(res, 404, { error: 'Not found' });
}

function listen(i){
  return new Promise(function(ok, bad){
    if (i >= PORTS.length) return bad(new Error('ports ' + PORTS[0] + ' to ' + PORTS[PORTS.length - 1] + ' are all in use'));
    const s = http.createServer({ connectionsCheckingInterval: 2000 }, handle);   // check for stalled (slow-loris) connections every 2 s, not every 30 s
    s.on('clientError', function(err, socket){ try { if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); else socket.destroy(); } catch (e) {} });
    s.headersTimeout = 10000; s.requestTimeout = 15000; s.maxHeadersCount = 40; s.maxConnections = 48; s.keepAliveTimeout = 5000;
    s.once('error', function(e){ if (e.code === 'EADDRINUSE') listen(i + 1).then(ok, bad); else bad(e); });
    /* Test hook: PH_REMOTE_HOST=127.0.0.1 listens on this computer only (no firewall question). */
    s.listen(PORTS[i], process.env.PH_REMOTE_HOST || '0.0.0.0', function(){ ok({ s: s, port: PORTS[i] }); });
  });
}
async function start(){
  if (server) return info();
  key = crypto.randomBytes(16).toString('hex'); newCode(); wrong = 0; lockedUntil = 0; lockLevel = 0;
  const r = await listen(0);
  server = r.s; port = r.port;
  /* A comment line every 20 s keeps the phone's connection open through Wi-Fi routers. */
  ping = setInterval(function(){ if (phone){ try { phone.write(': ping\n\n'); } catch (e) {} } }, 20000);
  return info();
}
function stop(){
  clearInterval(ping);
  if (phone){ try { phone.end(); } catch (e) {} phone = null; }
  if (server){ server.close(); if (server.closeAllConnections) server.closeAllConnections(); server = null; }
  port = 0; key = ''; code = ''; state = null;
  tell();
  return info();
}
/* The state the page sends (a small plain object), passed on to the phone as it is. */
function setState(s){
  if (!s || typeof s !== 'object') return;
  const text = JSON.stringify(s); if (text.length > 64000) return;
  state = JSON.parse(text);
  if (phone) send(phone, state);
}
function init(ipcMain, win){
  getWin = win;
  ipcMain.handle('remote-start', function(){ return start().catch(function(e){ return Object.assign(info(), { error: e.message }); }); });
  ipcMain.handle('remote-stop', function(){ return stop(); });
  ipcMain.handle('remote-info', function(){ return info(); });
  ipcMain.on('remote-state', function(e, s){ setState(s); });
}
module.exports = { init: init, stop: stop, isLocal: isLocal, addresses: addresses };

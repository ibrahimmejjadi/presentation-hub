/* The quiz over the internet (part 3, 27 Dec 2026): the app's side of an online room (relay/).
   It gives quiz-live.js the same messages as the Wi-Fi server: join, here, leave, answer. The game
   stays in this window; the room only passes messages. Without an address (VITE_QUIZ_RELAY in
   .env.production) it stays off, and nothing here ever contacts the internet. */
const env = import.meta.env || {};
export const RELAY = /^https?:\/\//.test(env.VITE_QUIZ_RELAY || '') ? env.VITE_QUIZ_RELAY.replace(/\/+$/, '') : '';

/* on: { message(m), change() }. info(): { state: 'off' | 'wait' | 'on' | 'lost', url, code } */
export function onlineRoom(on){
  let ws = null, code = '', key = '', state = 'off', want = false, tries = 0, again = 0, ping = 0, slow = 0;
  const marks = {};
  const set = function(s){ if (s !== state){ state = s; on.change(); } };
  const put = function(m){ if (ws && ws.readyState === 1 && state === 'on') try { ws.send(JSON.stringify(m)); } catch(e) {} };
  function open(){
    clearTimeout(again); clearTimeout(slow);
    set(key ? 'lost' : 'wait');
    let w; try { w = new WebSocket(RELAY.replace(/^http/, 'ws') + '/host' + (key ? '/' + code : '')); } catch(e){ return; }
    ws = w;
    slow = setTimeout(function(){ if (ws === w && state !== 'on') w.close(); }, 9000);
    w.onopen = function(){ w.send(JSON.stringify({ t: 'host', key: key || undefined })); };
    w.onmessage = function(e){
      if (ws !== w || e.data === 'pong') return;
      let m; try { m = JSON.parse(e.data); } catch(x){ return; }
      if (m.t === 'room'){ code = m.code; key = m.key; tries = 0; clearTimeout(slow); Object.keys(marks).forEach(function(k){ delete marks[k]; }); set('on'); on.message({ type: 'ready' }); return; }
      /* The time is taken here, on the computer that runs the game: a phone cannot claim to be faster. */
      if (m.type === 'here') delete marks[m.id];
      if (m.type === 'join' || m.type === 'here' || m.type === 'leave' || m.type === 'answer' || m.type === 'power') on.message({ type: m.type, req: m.req, id: String(m.id), name: m.name, a: m.a, p: m.p, at: Date.now() });
    };
    w.onclose = function(e){
      if (ws !== w) return;
      ws = null; clearTimeout(slow); if (!want) return;
      /* The room is gone (4004), or another window took it (4003): start a new one. */
      if (e.code === 4003 || e.code === 4004 || e.code === 1000){ key = ''; code = ''; }
      set(key ? 'lost' : 'wait');
      again = setTimeout(open, Math.min(15000, 700 * Math.pow(2, tries++)));
    };
  }
  clearInterval(ping);
  return {
    start: function(){ if (!RELAY || want) return; want = true; tries = 0; open(); ping = setInterval(function(){ if (ws && ws.readyState === 1) ws.send('ping'); }, 25000); },
    stop: function(){ want = false; clearTimeout(again); clearInterval(ping); if (ws){ put({ t: 'end' }); const w = ws; ws = null; setTimeout(function(){ w.close(); }, 300); } key = ''; code = ''; set('off'); },
    /* Only the players whose state changed; the time left alone is not a change. */
    send: function(states){
      const m = {}; let n = 0;
      Object.keys(states).forEach(function(id){ const k = JSON.stringify(Object.assign({}, states[id], { wait: 0, left: 0 })); if (marks[id] !== k){ marks[id] = k; m[id] = states[id]; n++; } });
      if (n && state === 'on') put({ t: 's', m: m }); else if (n) Object.keys(m).forEach(function(id){ delete marks[id]; });
    },
    reply: function(req, r){ put({ t: 'reply', id: req, name: r.name, error: r.error }); },
    info: function(){ return { state: state, url: RELAY, code: code }; }
  };
}

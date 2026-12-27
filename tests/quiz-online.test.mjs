/* The online room, on this computer: node --test tests/quiz-online.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serve } from '../relay/dev.mjs';
import { page, near } from '../relay/build-page.mjs';
import { MAX_PLAYERS } from '../relay/src/room.js';
/* RELAY: test a room that is already running, in place of the one here: RELAY=https://... or, with
   npx wrangler@4 dev, RELAY=http://127.0.0.1:8787 */
const URL_ = process.env.RELAY, R = URL_ ? { stop(){} } : await serve(0), at = URL_ ? URL_.replace(/^http/, 'ws') : 'ws://127.0.0.1:' + R.port;
/* Every connection is closed at the end, or the test would wait for them. */
const open = []; test.after(() => { open.forEach(w => w.close()); R.stop(); if (URL_) setTimeout(() => process.exit(), 500).unref(); });
function link(path){ const ws = new WebSocket(at + path); open.push(ws); const box = [], ask = []; let end; const c = { ws, closed: new Promise(r => { end = r; }), say: m => ws.send(typeof m === 'string' ? m : JSON.stringify(m)), next: () => box.length ? Promise.resolve(box.shift()) : new Promise((ok, no) => { const t = setTimeout(() => no(new Error('nothing came')), 2500); ask.push(m => { clearTimeout(t); ok(m); }); }), box };
  ws.onmessage = e => { const m = JSON.parse(e.data); ask.length ? ask.shift()(m) : box.push(m); }; ws.onclose = e => end(e.code); return new Promise((ok, no) => { ws.onopen = () => ok(c); ws.onerror = () => no(new Error('refused')); }); }
async function room(){ const h = await link('/host'); h.say({ t: 'host' }); const r = await h.next(); return { h, code: r.code, key: r.key }; }
async function enter(o, name, was){ const p = await link('/play/' + o.code); p.say(Object.assign({ t: 'join', name }, was)); const j = await o.h.next(); assert.equal(j.type, 'join'); o.h.say({ t: 'reply', id: j.id, name: j.name }); const m = await p.next(); assert.equal(m.t, 'in'); assert.equal((await o.h.next()).type, 'here'); return { p, me: m }; }

test('both phone pages are up to date (node relay/build-page.mjs)', () => { const r = f => readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'); assert.equal(r('../relay/src/phone.html'), page()); assert.equal(r('../electron/quiz-phone.html'), near()); });
test('join, answer, and each phone gets only its own state', async () => {
  const o = await room(), a = await enter(o, 'Salma'), b = await enter(o, 'Omar');
  o.h.say({ t: 's', m: { [a.me.id]: { secret: 'for a' }, nobody: { x: 1 } } }); assert.deepEqual(await a.p.next(), { t: 's', s: { secret: 'for a' } });
  a.p.say({ t: 'a', a: 9 }); a.p.say({ t: 'a', a: '1' }); a.p.say({ t: 's', m: {} }); a.p.say({ t: 'a', a: 2 });
  assert.deepEqual(await o.h.next(), { type: 'answer', id: a.me.id, a: 2 });
  a.p.say({ t: 'p', p: '<b>' }); a.p.say({ t: 'p', p: 5 }); a.p.say({ t: 'p', p: 'double' }); assert.deepEqual(await o.h.next(), { type: 'power', id: a.me.id, p: 'double' }); assert.equal(b.p.box.length, 0);
  a.p.ws.close(); assert.deepEqual(await o.h.next(), { type: 'leave', id: a.me.id });
  const back = await enter(o, 'x', { id: a.me.id, k: a.me.k }); assert.equal(back.me.id, a.me.id);
  const thief = await enter(o, 'thief', { id: b.me.id, k: a.me.k }); assert.notEqual(thief.me.id, b.me.id);
});
test('same player on a second phone: the first one is let go, and it is not a leave', async () => {
  const o = await room(), a = await enter(o, 'A'); await enter(o, 'A', { id: a.me.id, k: a.me.k });
  assert.equal(await a.p.closed, 4001); await new Promise(r => setTimeout(r, 80)); assert.equal(o.h.box.filter(m => m.type === 'leave').length, 0);
});
test('no quiz behind a number, too much text, a flood, not JSON', async () => {
  const p = await link('/play/000001'); p.say({ t: 'join', name: 'x' }); assert.equal((await p.next()).error, 'code');
  const o = await room();
  const big = await link('/play/' + o.code); big.say('x'.repeat(2000)); assert.equal(await big.closed, 1009);
  const bad = await link('/play/' + o.code); bad.say('nope'); assert.equal(await bad.closed, 1007);
  const mad = await enter(o, 'mad'); for (let i = 0; i < 60; i++) mad.p.say({ t: 'a', a: 1 }); assert.equal(await mad.p.closed, 1008);
  const fake = await link('/play/' + o.code); fake.say({ t: 'host', key: 'x' }); fake.say({ t: 'reply', id: 'x' }); await new Promise(r => setTimeout(r, 50)); assert.equal(fake.box.length, 0);
});
test('the presenter comes back with the key; a stranger cannot take the room', async () => {
  const o = await room(), a = await enter(o, 'A');
  const no = await link('/host/' + o.code); no.say({ t: 'host', key: 'f'.repeat(32) }); assert.equal(await no.closed, 4003);
  const none = await link('/host/' + o.code); none.say({ t: 'host' }); assert.equal(await none.closed, 4003);
  o.h.ws.close(); await o.h.closed; await new Promise(r => setTimeout(r, 40));
  const late = await link('/play/' + o.code); late.say({ t: 'join', name: 'late' }); assert.equal((await late.next()).error, 'closed-quiz');
  const h = await link('/host/' + o.code); h.say({ t: 'host', key: o.key }); assert.equal((await h.next()).code, o.code); assert.deepEqual(await h.next(), { type: 'here', id: a.me.id });
  h.say({ t: 'end' }); assert.equal((await a.p.next()).s.phase, 'end'); assert.equal(await a.p.closed, 1000);
  const gone = await link('/play/' + o.code); gone.say({ t: 'join', name: 'x' }); assert.equal((await gone.next()).error, 'code');
});
test('a full class at once: ' + MAX_PLAYERS + ' phones join and answer', async () => {
  const o = await room(); let joined = 0, answers = 0, done; const all = new Promise(r => { done = r; });
  o.h.ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'join') o.h.say({ t: 'reply', id: m.id, name: m.name }); if (m.type === 'here') joined++; if (m.type === 'answer' && ++answers === MAX_PLAYERS) done(); };
  const ps = [];
  /* They come in by groups (this test relay is no Cloudflare), then all answer in the same moment. */
  while (ps.length < MAX_PLAYERS) ps.push(...await Promise.all(Array.from({ length: 50 }, async (_, i) => { const p = await link('/play/' + o.code); p.say({ t: 'join', name: 'P' + i }); const m = await p.next(); assert.equal(m.t, 'in'); return p; })));
  const extra = await link('/play/' + o.code); extra.say({ t: 'join', name: 'x' }); assert.equal((await extra.next()).error, 'full');
  const t = Date.now(); ps.forEach(p => p.say({ t: 'a', a: 0 })); await all; assert.equal(joined, MAX_PLAYERS); assert.ok(Date.now() - t < 2000);
});
test('a room that ran out opens again with its own key: same number, same players', async () => {
  const o = await room(), a = await enter(o, 'A'); o.h.say({ t: 'end' }); assert.equal(await a.p.closed, 1000); await new Promise(r => setTimeout(r, 60));
  const h = await link('/host/' + o.code); h.say({ t: 'host', key: o.key }); const m = await h.next(); assert.equal(m.code, o.code); assert.equal(m.key, o.key);
  const back = await enter({ h, code: o.code }, 'A', { id: a.me.id, k: a.me.k }); assert.equal(back.me.id, a.me.id);
});
test('one phone cannot ask for many places', async () => {
  const o = await room(), p = await link('/play/' + o.code); for (let i = 0; i < 20; i++) p.say({ t: 'join', name: 'x' + i }); assert.equal((await o.h.next()).type, 'join'); await new Promise(r => setTimeout(r, 150)); assert.equal(o.h.box.filter(m => m.type === 'join').length, 0);
});

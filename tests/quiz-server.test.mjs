/* The phone server of the live quiz, on this computer only: node --test tests/quiz-server.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';
process.env.PH_REMOTE_HOST = '127.0.0.1';
const quiz = createRequire(import.meta.url)('../electron/quiz-server.cjs');
const on = {}, sent = [];
const ipc = { handle: (n, f) => { on[n] = f; }, on: (n, f) => { on[n] = f; } };
const win = { isDestroyed: () => false, webContents: { send: (c, m) => { sent.push(m); if (m.type === 'join') queueMicrotask(() => on['quiz-reply'](null, m.req, { name: m.name })); } } };
quiz.init(ipc, () => win);
const first = (port, path) => new Promise((ok, no) => { const r = http.get({ host: '127.0.0.1', port, path }, res => { let s = ''; res.on('data', d => { s += d; const m = /data: (.*)\n\n/.exec(s); if (m){ r.destroy(); ok(JSON.parse(m[1])); } }); }); r.on('error', e => { if (e.code !== 'ECONNRESET') no(e); }); });

test('join, wrong key, answers, and a reconnecting phone gets the time that is left', async () => {
  const i = await on['quiz-start'](), base = 'http://127.0.0.1:' + i.port;
  const post = async (p, b) => { const r = await fetch(base + p, { method: 'POST', body: typeof b === 'string' ? b : JSON.stringify(b) }); return [r.status, await r.json()]; };
  try {
    assert.equal((await post('/api/join', { code: 'nope', name: 'x' }))[0], 403);
    const [s, me] = await post('/api/join', { code: i.code, name: 'Salma' }); assert.equal(s, 200);
    assert.equal((await post('/api/answer', { id: me.id, k: 'bad', a: 1 }))[0], 403);
    assert.equal((await post('/api/answer', { id: me.id, k: me.k, a: '1' }))[0], 400);
    assert.equal((await post('/api/answer', 'x'.repeat(5000)).catch(() => [0]))[0] !== 200, true);
    assert.equal((await post('/api/answer', { id: me.id, k: me.k, a: 1 }))[0], 200); assert.equal(sent.at(-1).a, 1);
    assert.equal((await post('/api/power', { id: me.id, k: 'bad', p: 'double' }))[0], 403); assert.equal((await post('/api/power', { id: me.id, k: me.k, p: '<x>' }))[0], 400);
    assert.equal((await post('/api/power', { id: me.id, k: me.k, p: 'double' }))[0], 200); assert.deepEqual([sent.at(-1).type, sent.at(-1).p], ['power', 'double']);
    on['quiz-state'](null, { [me.id]: { phase: 'question', wait: 3000, left: 23000 } });
    await new Promise(r => setTimeout(r, 1200));
    const st = await first(i.port, '/api/events?id=' + me.id + '&k=' + me.k);
    assert.ok(st.wait <= 1850 && st.left <= 21850 && st.left > 20000, JSON.stringify(st));
    for (let k = 0; k < 12; k++) await post('/api/join', { code: '000000', name: 'x' });
    assert.equal((await post('/api/join', { code: i.code, name: 'late' }))[0], 429, 'ten wrong codes block that address for a while');
    assert.equal((await post('/api/join', { id: me.id, k: me.k, name: 'Salma' }))[0], 200, 'a player already in is not blocked');
  } finally { quiz.stop(); }
});

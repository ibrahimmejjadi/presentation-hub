/* The rules of the live quiz: node --test tests/quiz.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, parseQuestions, playable, stopRanges, normQuiz, missing, newQuestion, READ, GRACE, BACK } from '../src/quiz.js';
const Q = (n, time) => ({ id: 'q' + n, type: 'choice', text: 'Question ' + n + '?', time: time || 20, answers: [{ t: 'a', ok: false }, { t: 'b', ok: true }, { t: 'c', ok: false }] });
const quiz = (n, more) => normQuiz(Object.assign({ questions: Array.from({ length: n }, (_, i) => Q(i + 1)) }, more));
const start = (g, i, t) => { g.ask(i, t); return t + READ; };

test('a fast right answer earns more, a wrong one nothing', () => {
  const g = createGame(quiz(1)); ['a', 'b', 'c', 'd'].forEach(p => g.join(p, p));
  const o = start(g, 0, 0);
  assert.ok(g.answer('a', 1, o)); assert.ok(g.answer('b', 1, o + 20000)); assert.ok(g.answer('c', 0, o + 10));
  g.close(); const r = Object.fromEntries(g.ranking().map(x => [x.id, x.score]));
  assert.deepEqual(r, { a: 1000, b: 600, c: 0, d: 0 });
});
test('speed off: every right answer is worth the same', () => {
  const g = createGame(quiz(1, { speed: false })); g.join('a', 'A'); g.join('b', 'B'); const o = start(g, 0, 0);
  g.answer('a', 1, o); g.answer('b', 1, o + 19000); assert.deepEqual(g.close() && g.ranking().map(x => [x.score, x.place]), [[1000, 1], [1000, 1]]);
});
test('no answer before it opens, after it ends, twice, or out of range', () => {
  const g = createGame(quiz(1)); ['a', 'b', 'c', 'd'].forEach(p => g.join(p, p)); g.ask(0, 0);
  assert.equal(g.answer('a', 1, READ - 1), false);
  assert.equal(g.answer('a', 1, READ + 20000 + GRACE + 1), false);
  assert.equal(g.answer('a', 7, READ), false); assert.equal(g.answer('a', -1, READ), false); assert.equal(g.answer('a', '1', READ), false); assert.equal(g.answer('a', 1.5, READ), false);
  assert.equal(g.answer('nobody', 1, READ), false);
  assert.ok(g.answer('a', 0, READ)); assert.equal(g.answer('a', 1, READ + 5), false, 'the first answer counts');
});
test('phones never receive the right answer before the question closes', () => {
  const g = createGame(quiz(1)); g.join('a', 'A'); g.join('b', 'B'); const o = start(g, 0, 0); g.answer('a', 1, o);
  const s = JSON.stringify(g.forPlayer('a')); assert.ok(!/"ok"|"right"/.test(s), s);
  g.close(); assert.deepEqual(g.forPlayer('a').right, [1]); assert.equal(g.forPlayer('b').last.none, true);
});
test('it closes by itself: everyone answered, or time over; someone who left is not waited for', () => {
  const g = createGame(quiz(2)); g.join('a', 'A'); g.join('b', 'B'); let o = start(g, 0, 0);
  g.answer('a', 1, o); assert.equal(g.tick(o + 5), false); g.leave('b', o + 6); assert.equal(g.tick(o + 7000), false, 'a lost phone has a moment to come back'); assert.equal(g.tick(o + 6 + BACK), true);
  g.join('b', 'B'); o = start(g, 1, 50000); assert.equal(g.tick(o + 20000 + GRACE), false); assert.equal(g.tick(o + 20001 + GRACE), true);
});
test('leaving for the slides stops the clock', () => {
  const g = createGame(quiz(1)); g.join('a', 'A'); const o = start(g, 0, 0);
  g.hold(o + 5000); assert.equal(g.tick(o + 900000), false); assert.equal(g.answer('a', 1, o + 5001), false);
  g.resume(o + 905000); assert.ok(g.answer('a', 1, o + 905000)); g.close(); assert.equal(g.ranking()[0].score, 900);
});
test('names: doubles get a number, empty and hidden ones are refused, coming back keeps the score', () => {
  const g = createGame(quiz(1));
  assert.equal(g.join('a', ' Salma ').name, 'Salma'); assert.equal(g.join('b', 'salma').name, 'salma 2'); assert.equal(g.join('c', '\u200b \u202e').error, 'name');
  assert.equal(Array.from(g.join('d', 'x'.repeat(80)).name).length, 20);
  const o = start(g, 0, 0); g.answer('a', 1, o); g.close(); g.leave('a'); g.join('a', 'Someone else');
  assert.equal(g.ranking()[0].name, 'Salma'); assert.equal(g.ranking()[0].score, 1000);
  g.remove('a'); assert.equal(g.join('a', 'Again').error, 'closed'); assert.equal(g.join('__proto__', 'x').error, 'closed');
});
test('stops take the questions in order', () => {
  const d = { quiz: quiz(9), slides: [{}, { quiz: { n: 5 } }, {}, { quiz: { n: 2 } }, { quiz: { n: 0 } }, { quiz: { n: 3 } }] };
  assert.deepEqual(stopRanges(d), [null, { from: 0, to: 5 }, null, { from: 5, to: 7 }, { from: 7, to: 9 }, null]);
  assert.deepEqual(stopRanges({ quiz: null, slides: [{ quiz: { n: 5 } }] }), [null]);
});
test('unfinished questions are kept but never played', () => {
  const z = normQuiz({ questions: [newQuestion('choice'), Q(1)] }); assert.equal(z.questions.length, 2); assert.equal(playable(z).length, 1); assert.ok(missing(z.questions[0]));
});
test('questions from text', () => {
  const r = parseQuestions('1. Port of SNMP?\n[ ] UDP 123\n[x] UDP 161\ntime: 30\nbecause: 162 is for traps\n\nQ2) SNMPv2c is clear text.\nréponse : vrai\n\nNo empty line?\n[x] a\n[ ] b\nNext one?\n[ ] c\n[x] d\n\nLost', true);
  assert.deepEqual(r.questions.map(q => [q.text, q.type, q.time, q.answers.map(a => +a.ok).join('')]), [['Port of SNMP?', 'choice', 30, '01'], ['SNMPv2c is clear text.', 'tf', 20, '10'], ['No empty line?', 'choice', 20, '10'], ['Next one?', 'choice', 20, '01']]);
  assert.equal(r.questions[0].why, '162 is for traps'); assert.equal(r.problems.length, 1);
});
test('bad data never throws', () => {
  [null, 1, {}, { questions: 5 }, { questions: [null, 3, { answers: 'x' }, { id: 'constructor', answers: [null, { ok: 1 }] }] }].forEach(z => { normQuiz(z); });
  assert.notEqual(normQuiz({ questions: [{ id: 'constructor' }] }).questions[0].id, 'constructor');
});
/* Found by the agents' class test, 27 Dec 2026. */
test('each asking has its own number, and a new game never repeats an old one', () => {
  const a = createGame(quiz(2)); a.join('a', 'A'); a.ask(0, 1000); const t = a.forPlayer('a').turn; a.hold(1500); a.resume(9000); assert.equal(a.forPlayer('a').turn, t, 'a pause changes nothing');
  a.close(); a.ask(1, 1000); assert.notEqual(a.forPlayer('a').turn, t);
  const b = createGame(quiz(2)); b.join('a', 'A'); b.ask(0, 60000); assert.notEqual(b.forPlayer('a').turn, t);
});
test('who left is not counted as present, nor as "no answer"', () => {
  const g = createGame(quiz(1)); ['a', 'b', 'c'].forEach(p => g.join(p, p)); const o = start(g, 0, 0); g.answer('a', 1, o); g.answer('b', 0, o); g.leave('b', o); g.leave('c', o);
  assert.equal(g.here(), 2); g.close(); assert.deepEqual(g.tally(), { right: 1, wrong: 1, none: 0 });
});
test('a full quiz gives the place of someone who left with no point', () => {
  const g = createGame(quiz(1), { max: 2 }); g.join('a', 'A'); g.join('b', 'B'); assert.equal(g.join('c', 'C').error, 'full'); g.leave('a', 0); assert.ok(g.join('c', 'C').ok); assert.equal(g.has('a'), false); assert.equal(g.size(), 2);
});
test('the end: each phone gets its final place, even after the ranking', () => {
  const g = createGame(quiz(1)); g.join('a', 'A'); g.join('b', 'B'); const o = start(g, 0, 0); g.answer('a', 1, o); g.close(); assert.equal(g.forPlayer('a').over, undefined); g.showRanking(); g.g.phase = 'lobby';
  const s = g.forPlayer('b'); assert.equal(s.over, true); assert.equal(s.place, 2); assert.equal(s.of, 2);
});
test('a name made only of invisible signs is no name', () => { const g = createGame(quiz(1)); ['\u3164', '\u2800', '\u00ad', '\u200b '].forEach((n, i) => assert.equal(g.join('p' + i, n).error, 'name')); });
test('the right answer reaches a phone only when the question is closed for everyone', () => {
  const g = createGame(quiz(1)); g.join('a', 'A'); g.join('b', 'B'); const o = start(g, 0, 0); g.answer('a', 0, o);
  assert.equal(g.forPlayer('a').good, undefined, 'answered wrong, the others still play'); g.close(); assert.deepEqual(g.forPlayer('a').good, ['b']); assert.deepEqual(g.forPlayer('a').right, [1]);
});

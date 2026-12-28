/* Updates, without GitHub and without installing anything: node --test tests/updater.test.mjs (Windows) */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createHash } from 'node:crypto'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
const U = createRequire(import.meta.url)('../electron/updater.cjs'), sleep = ms => new Promise(r => setTimeout(r, ms));
const NEW = Buffer.from('the new version '.repeat(20000)), sha = b => createHash('sha256').update(b).digest('hex'), box = () => fs.mkdtempSync(path.join(process.env.UPDATE_TEST_DIR || os.tmpdir(), 'ph-up-'));
const FILES = 'https://github.com/ibrahimmejjadi/presentation-hub/releases/download/';
const release = (v, more = {}) => ({ tag_name: 'v' + v, body: 'notes', assets: ['Setup', 'Portable'].map(k => ({ name: `Presentation-Hub-${k}-${v}.exe`, size: NEW.length, digest: 'sha256:' + sha(NEW), browser_download_url: `${FILES}v${v}/Presentation-Hub-${k}-${v}.exe`, ...more })) });
const web = (rel, bytes = NEW, asked = []) => async u => { asked.push(u); return u.includes('api.github.com') ? new Response(JSON.stringify(rel)) : new Response(bytes); };
test('each kind of copy takes its own file', async () => { for (const kind of ['Setup', 'Portable']){ const asked = [], ran = [], up = U.create({ version: '1.9.0', kind, canInstall: true, tmp: box(), fetch: web(release('1.10.0'), NEW, asked), run: async (f, h) => { ran.push([path.basename(f), h]); } }); const c = await up.check(); assert.ok(c.newer && c.canInstall); assert.deepEqual(await up.download(() => {}), { ok: true, version: '1.10.0' }); assert.deepEqual(await up.install(), { ok: true }); assert.equal(ran[0][0], `Presentation-Hub-${kind}-1.10.0.exe`); assert.equal(ran[0][1], sha(NEW)); assert.ok(asked[1].endsWith(ran[0][0])); } });
test('a changed file, another address or an older version is never run', async () => { const mk = (rel, bytes) => U.create({ version: '1.9.0', kind: 'Portable', canInstall: true, tmp: box(), fetch: web(rel, bytes), run: async () => assert.fail('ran') });
  let up = mk(release('1.10.0'), Buffer.from(NEW).fill(1, 5, 6)); await up.check(); assert.equal((await up.download(() => {})).error, 'check'); assert.equal((await up.install()).error, 'nothing');
  up = mk(release('1.10.0', { browser_download_url: 'https://example.com/x.exe' })); assert.equal((await up.check()).canInstall, false); assert.equal((await up.download(() => {})).error, 'nothing');
  up = mk(release('1.8.0')); assert.equal((await up.check()).newer, false); });
/* A program that holds its own file the way the real portable one does: it may be read, not renamed. */
const hold = (file, ms) => spawn('powershell.exe', ['-NoProfile', '-Command', "$f = [IO.File]::Open($env:H, 'Open', 'Read', 'Read'); Start-Sleep -Milliseconds " + ms + "; $f.Close()"], { env: { ...process.env, H: file }, stdio: 'ignore' });
const until = async (f, ms = 30000) => { for (let t = 0; t < ms; t += 250){ if (f()) return true; await sleep(250); } return false; };
test('portable: the file is swapped after the running one lets go of it', { skip: process.platform !== 'win32' }, async () => {
  const d = box(), cur = path.join(d, '1 - Presentation Hub [é] Portable.exe'), file = path.join(d, 'download.exe'); fs.writeFileSync(cur, 'old'); fs.writeFileSync(file, NEW);
  const h = hold(cur, 4000); await sleep(1500); assert.throws(() => fs.renameSync(cur, cur + 'x'), 'it is really locked');
  const next = await U.prepare(file, sha(NEW), cur); await U.swapAfterExit(next, cur, Object.assign({}, process.env, { PH_NOSTART: '1' }));
  await sleep(800); assert.equal(fs.readFileSync(cur, 'utf8'), 'old', 'nothing moves while it is held');
  assert.ok(await until(() => fs.existsSync(cur) && fs.statSync(cur).size === NEW.length && !fs.existsSync(next) && !fs.existsSync(cur + '.old')), 'swapped and tidied');
  h.kill(); fs.rmSync(d, { recursive: true, force: true }); });
test('portable: a new file that is held for a moment (antivirus) is waited for, and it is written down', { skip: process.platform !== 'win32' }, async () => {
  const d = box(), cur = path.join(d, 'app.exe'), file = path.join(d, 'download.exe'), log = path.join(d, 'update.log'); fs.writeFileSync(cur, 'old'); fs.writeFileSync(file, NEW);
  const next = await U.prepare(file, sha(NEW), cur), h = hold(next, 6000); await sleep(1500);
  await U.swapAfterExit(next, cur, Object.assign({}, process.env, { PH_NOSTART: '1', PH_LOG: log }));
  assert.ok(await until(() => fs.existsSync(cur) && fs.statSync(cur).size === NEW.length && !fs.existsSync(next) && !fs.existsSync(cur + '.old')), 'swapped once the file was free');
  assert.ok(await until(() => /updated\s*$/.test(fs.readFileSync(log, 'utf8'))), 'logged'); assert.match(fs.readFileSync(log, 'utf8'), /new file not ready/);
  h.kill(); fs.rmSync(d, { recursive: true, force: true }); });
test('portable: when it cannot be prepared, nothing changes', async () => { const d = box(), cur = path.join(d, 'app.exe'), file = path.join(d, 'download.exe'); fs.writeFileSync(cur, 'old'); fs.writeFileSync(file, NEW);
  await assert.rejects(U.prepare(file, 'f'.repeat(64), cur), /place/); assert.equal(fs.readFileSync(cur, 'utf8'), 'old'); assert.deepEqual(fs.readdirSync(d).sort(), ['app.exe', 'download.exe']);
  await assert.rejects(U.prepare(file, sha(NEW), path.join(d, 'nowhere', 'app.exe')), /place/); fs.rmSync(d, { recursive: true, force: true }); });

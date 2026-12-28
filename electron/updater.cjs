/* The updater (22 Dec 2026): asks GitHub for the newest release, downloads its Setup file, checks it, runs it.

   Four steps, each one a function below:
     1. check()     "is there a version newer than mine?"  One question to GitHub, nothing is sent about you.
     2. download()  the Setup file goes to a temporary folder, while its fingerprint is computed.
     3. verify      the fingerprint must be the one GitHub shows for that file, or the file is thrown away.
     4. install()   Setup version: starts the Setup silently and closes the app; the Setup opens the new version.
                    Portable version (27 Dec 2026): once the app has closed, the new file takes the old one's place and name, and opens.

   Safety rules:
   - The page (the web side of the app) can only say "check", "download", "install". It never gives an
     address, a file name or a version: those come only from this repository's release, and are checked here.
   - Only https, only this repository, only a file named exactly like our Setup or Portable, only with a fingerprint.
   - Nothing happens without a click. The fingerprint is checked again just before the file is run.
   What it cannot protect from: someone who gets into the GitHub account can publish a bad release. Keep
   two-factor sign-in on. A code signing certificate would be the next step. */
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const REPO = 'ibrahimmejjadi/presentation-hub';
const ASK = 'https://api.github.com/repos/' + REPO + '/releases/latest';
const FILES = 'https://github.com/' + REPO + '/releases/download/';
const PAGE = 'https://github.com/' + REPO + '/releases/latest';
const MAX = 400 * 1024 * 1024;

/* "v1.10.0" -> [1, 10, 0]. Compared number by number: as text, "1.10.0" would come before "1.9.0". */
function parse(v){ const m = /^v?(\d{1,4})\.(\d{1,4})\.(\d{1,4})$/.exec(String(v || '')); return m ? [+m[1], +m[2], +m[3]] : null; }
function newer(a, b){
  const x = parse(a), y = parse(b); if (!x || !y) return false;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}
/* What we take from GitHub's answer: only the fields we need, and only if they look right. */
function readRelease(j, kind){
  const v = parse(j && j.tag_name); if (!v || j.draft || j.prerelease) return null;
  const version = v.join('.'), name = 'Presentation-Hub-' + (kind === 'Portable' ? 'Portable' : 'Setup') + '-' + version + '.exe';
  const a = (Array.isArray(j.assets) ? j.assets : []).find(function(q){ return q && q.name === name; });
  const hash = a && /^sha256:([0-9a-f]{64})$/i.exec(String(a.digest || ''));
  const ok = a && hash && a.browser_download_url === FILES + 'v' + version + '/' + name && a.size > 0 && a.size <= MAX;
  return { version: version, notes: String(j.body || '').slice(0, 4000), file: ok ? { name: name, url: a.browser_download_url, size: a.size, sha256: hash[1].toLowerCase() } : null };
}
function hashOf(file){
  return new Promise(function(ok, bad){ const h = crypto.createHash('sha256'), s = fs.createReadStream(file); s.on('data', function(d){ h.update(d); }); s.on('end', function(){ ok(h.digest('hex')); }); s.on('error', bad); });
}

/* Portable: the new file takes the name and the place of the running one, so shortcuts still work. The
   running program keeps its own file locked (found in a real test, 27 Dec 2026), so this is done in two
   steps: prepare() puts the new file beside it and checks it, while the app can still say what went wrong;
   then a small PowerShell helper waits for the app to close, swaps the two and opens the new one. If the
   swap cannot be done, the old one is opened again. The paths reach the helper as environment variables,
   never inside the command. */
const oldOf = function(cur){ return cur + '.old'; };
async function prepare(file, sha256, cur){
  const next = cur + '.new', F = fs.promises;
  try {
    await F.access(cur); await F.rm(next, { force: true });
    await F.copyFile(file, next);   // the temporary folder can be on another drive
    if (await hashOf(next) !== sha256) throw new Error('copy');
  } catch (e) { await F.rm(next, { force: true }).catch(function(){}); throw new Error('place'); }
  return next;
}
/* A file just written can be held for a while (an antivirus reading it): both moves are tried for a long time
   before giving up (a real update failed on 27 Dec 2026 after one try). What happened goes to PH_LOG. */
const HELPER = [
  "$c = $env:PH_CUR; $n = $env:PH_NEW; $o = $c + '.old'; $l = $env:PH_LOG; $e = ''",
  "function say($t) { if ($l) { try { Add-Content -LiteralPath $l -Value ((Get-Date -Format s) + ' ' + $t) } catch {} } }",
  "if ($l) { try { Set-Content -LiteralPath $l -Value ((Get-Date -Format s) + ' waiting for the app to close') } catch {} }",
  'for ($i = 0; $i -lt 180; $i++) { try { if ([IO.File]::Exists($o)) { [IO.File]::Delete($o) }; [IO.File]::Move($c, $o); break } catch { $e = $_.Exception.Message; Start-Sleep -Milliseconds 500 } }',
  "if ([IO.File]::Exists($c)) { say ('not updated, the old file could not be moved: ' + $e) } else {" +
    " for ($i = 0; $i -lt 180; $i++) { try { [IO.File]::Move($n, $c); break } catch { $e = $_.Exception.Message; if ($i -eq 0) { say ('new file not ready, trying again: ' + $e) }; Start-Sleep -Milliseconds 500 } };" +
    " if ([IO.File]::Exists($c)) { say 'updated' } else { [IO.File]::Move($o, $c); say ('not updated, the new file could not be moved: ' + $e) } }",
  "if (-not $env:PH_NOSTART) { try { [void][Diagnostics.Process]::Start($c) } catch { say ('could not open: ' + $_.Exception.Message) } }",
  'for ($i = 0; $i -lt 40; $i++) { try { [IO.File]::Delete($o); [IO.File]::Delete($n); break } catch { Start-Sleep -Milliseconds 500 } }'
].join('; ');
function swapAfterExit(next, cur, env){
  return new Promise(function(ok, bad){
    /* Through cmd: Windows does not run PowerShell when it is detached directly (tested), and only a
       detached one goes on after the app closes. Encoded, so no quote or sign can change the command. */
    const line = 'powershell.exe -NoProfile -NonInteractive -WindowStyle Hidden -EncodedCommand ' + Buffer.from(HELPER, 'utf16le').toString('base64');
    const p = require('child_process').spawn('cmd.exe', ['/d', '/s', '/c', line], { detached: true, stdio: 'ignore', windowsHide: true, env: Object.assign({}, env, { PH_CUR: cur, PH_NEW: next }) });
    p.once('error', bad); p.once('spawn', function(){ p.unref(); ok(p); });
  });
}
function dropOld(cur){ return Promise.all([oldOf(cur), cur + '.new'].map(function(f){ return fs.promises.rm(f, { force: true, maxRetries: 3, retryDelay: 500 }).catch(function(){}); })); }

/* o: { version, kind ('Setup' or 'Portable'), canInstall, fetch, tmp (a folder), run(file), log } so that it can be tested without Electron. */
function create(o){
  let found = null, ready = null, busy = null, mine = null;
  async function check(){
    let r;
    try { r = await o.fetch(ASK, { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(15000) }); }
    catch (e) { return { ok: false, error: 'offline' }; }
    if (!r.ok) return { ok: false, error: r.status === 403 || r.status === 429 ? 'busy' : 'answer' };
    let rel = null; try { rel = readRelease(await r.json(), o.kind); } catch (e) {}
    if (!rel) return { ok: false, error: 'answer' };
    found = newer(rel.version, o.version) ? rel : null;
    return { ok: true, current: o.version, latest: rel.version, newer: !!found, notes: found ? rel.notes : '', size: found && rel.file ? rel.file.size : 0, canInstall: !!(o.canInstall && found && rel.file) };
  }
  async function download(onProgress){
    if (busy) return { ok: false, error: 'running' };
    if (!o.canInstall || !found || !found.file) return { ok: false, error: 'nothing' };
    const f = found.file, stop = busy = new AbortController(); let dir = null, out = null, idle = null;
    const wait = function(){ clearTimeout(idle); idle = setTimeout(function(){ stop.abort(); }, 60000); };   /* a minute without data: give up */
    try {
      wait(); ready = null;
      const r = await o.fetch(f.url, { signal: stop.signal }); if (!r.ok || !r.body) throw new Error('answer');
      dir = fs.mkdtempSync(path.join(o.tmp, 'presentation-hub-update-')); mine = dir;
      const part = path.join(dir, f.name + '.part'), h = crypto.createHash('sha256'); let got = 0, told = -1;
      out = fs.createWriteStream(part, { flags: 'wx' }); const broken = new Promise(function(_, bad){ out.on('error', bad); }); broken.catch(function(){});
      for await (const chunk of r.body){
        const b = Buffer.from(chunk); got += b.length; if (got > f.size) throw new Error('check');
        h.update(b); wait();
        if (!out.write(b)) await Promise.race([new Promise(function(ok){ out.once('drain', ok); }), broken]);
        const pc = Math.floor(got / f.size * 100); if (pc !== told){ told = pc; onProgress(pc); }
      }
      await Promise.race([new Promise(function(ok){ out.end(ok); }), broken]); out = null;
      if (got !== f.size || h.digest('hex') !== f.sha256) throw new Error('check');
      const file = path.join(dir, f.name); fs.renameSync(part, file);
      ready = { file: file, dir: dir, sha256: f.sha256, version: found.version };
      return { ok: true, version: found.version };
    } catch (e) {
      /* Windows cannot delete a file that is still open: close it first, then throw it away. */
      if (out && !out.closed) await new Promise(function(ok){ out.once('close', ok); out.destroy(); });
      if (dir) await fs.promises.rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }).catch(function(){});
      return { ok: false, error: e.message === 'check' ? 'check' : (stop.cancelled ? 'cancelled' : 'download') };
    } finally { clearTimeout(idle); busy = null; }
  }
  function cancel(){ if (busy){ busy.cancelled = true; busy.abort(); } return { ok: true }; }
  async function install(){
    if (!ready) return { ok: false, error: 'nothing' };
    let same = false; try { same = await hashOf(ready.file) === ready.sha256; } catch (e) {}
    if (!same){ ready = null; return { ok: false, error: 'check' }; }
    try { await o.run(ready.file, ready.sha256); } catch (e) { return { ok: false, error: e && e.message === 'place' ? 'place' : 'start' }; }
    return { ok: true };
  }
  return { check: check, download: download, cancel: cancel, install: install, owns: function(d){ return d === mine; } };
}

/* The Electron side. How the app was started decides what it can do:
   setup     installed with the public Setup: it can update itself;
   portable  one file: the new one takes its place once it has closed;
   private   the author's own build, with private decks inside: the public Setup is another program. */
function init(guarded, electron, getWin){
  const app = electron.app, pkg = require('../package.json');
  const mode = !app.isPackaged || pkg.publicBuild !== true ? 'private' : (process.env.PORTABLE_EXECUTABLE_FILE ? 'portable' : 'setup');
  const here = process.env.PORTABLE_EXECUTABLE_FILE || '';
  let installing = false;
  const up = create({
    version: app.getVersion(), kind: mode === 'portable' ? 'Portable' : 'Setup', canInstall: mode !== 'private', tmp: app.getPath('temp'),
    fetch: function(u, q){ return electron.net.fetch(u, q); },
    run: async function(file, sha256){
      /* The portable program tells its child where it is; the new one must find that out by itself. */
      const env = Object.assign({}, process.env); Object.keys(env).forEach(function(k){ if (/^PORTABLE_EXECUTABLE_/.test(k)) delete env[k]; });
      if (mode === 'portable'){
        installing = true;   /* the tidy-up below must not take the new file away */
        env.PH_LOG = path.join(app.getPath('userData'), 'update.log');
        try { await swapAfterExit(await prepare(file, sha256, here), here, env); } catch (e) { installing = false; throw e; }
      }
      else await new Promise(function(ok, bad){
        /* --updated: keep the user's data; /S: no windows; --force-run: open the app when done. */
        const p = require('child_process').spawn(file, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore', env: env });
        p.once('error', bad); p.once('spawn', function(){ p.unref(); ok(); });
      });
      setTimeout(function(){ app.quit(); }, 300);
    }
  });
  /* An installed update leaves its Setup file (about 120 MB) in the temporary folder: tidy up a minute after the start. */
  setTimeout(function(){
    if (mode === 'portable' && !installing) dropOld(here);
    const t = app.getPath('temp');
    fs.promises.readdir(t).then(function(l){ l.filter(function(n){ return /^presentation-hub-update-[A-Za-z0-9]{6}$/.test(n) && !up.owns(path.join(t, n)); }).forEach(function(n){ fs.promises.rm(path.join(t, n), { recursive: true, force: true }).catch(function(){}); }); }).catch(function(){});
  }, 60000).unref();
  guarded.handle('update-check', async function(){ return Object.assign({ mode: mode }, await up.check()); });
  guarded.handle('update-download', function(){ return up.download(function(pc){ const w = getWin(); if (w && !w.isDestroyed()) w.webContents.send('update-progress', pc); }); });
  guarded.handle('update-cancel', function(){ return up.cancel(); });
  guarded.handle('update-install', function(){ return up.install(); });
  guarded.handle('update-page', function(){ electron.shell.openExternal(PAGE); return { ok: true }; });
}
module.exports = { init: init, create: create, newer: newer, readRelease: readRelease, prepare: prepare, swapAfterExit: swapAfterExit, dropOld: dropOld };

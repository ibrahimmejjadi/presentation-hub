/* Presentation Hub desktop app (Electron). No Brave, no server, no internet needed.
   - Serves the built app (dist/) from inside itself under app://hub/, a fixed private address, so
     its storage (your decks) is always the same and belongs to this app only.
   - Its own window with the Orbit icon and the app's own title bar (Window Controls Overlay):
     Windows keeps the minimize / maximize / close buttons, the page draws the rest.
   - The window always fits the free screen area (never behind the taskbar) and remembers its size.
   - Links to websites open in the normal browser. One copy of the app at a time.
   Run without installing: `npm run desktop`. Build the setup and portable files: `npm run desktop:build`. */
const { app, BrowserWindow, protocol, net, screen, shell, Menu, session, ipcMain } = require('electron');
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const remote = require('./remote.cjs');
const quiz = require('./quiz-server.cjs');
const updater = require('./updater.cjs');
const { makePptx } = require('./pptx.cjs');

/* Test hook: PH_USER_DATA runs the app on a throwaway profile, so tests never open the real one
   (%APPDATA%\presentation-hub, where the author's decks are). */
if (process.env.PH_USER_DATA) app.setPath('userData', process.env.PH_USER_DATA);

const DIST = path.join(__dirname, '..', 'dist');
const PAGE = '/presentation-hub.html';
const TITLE_H = 33;

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
if (!app.requestSingleInstanceLock()) { app.quit(); }

/* Only the app's own pages (app://hub/...) may use the desktop bridge. Everything that can write a file,
   start the phone server or read the USB kit goes through this check (security audit, 19 Dec 2026). */
const trusted = function(e){ try { return !!e && !!e.senderFrame && String(e.senderFrame.url).indexOf('app://hub/') === 0; } catch (err) { return false; } };
const guarded = {
  on: function(ch, fn){ ipcMain.on(ch, function(e){ if (!trusted(e)) return; return fn.apply(null, arguments); }); },
  handle: function(ch, fn){ ipcMain.handle(ch, function(e){ if (!trusted(e)) return { ok: false, error: 'not allowed' }; return fn.apply(null, arguments); }); }
};

/* ---- Window size and place, kept between launches ---- */
const stateFile = function(){ return path.join(app.getPath('userData'), 'window.json'); };
function loadState(){ try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch (e) { return null; } }
function saveState(win){
  try { fs.writeFileSync(stateFile(), JSON.stringify({ bounds: win.getNormalBounds(), maximized: win.isMaximized() })); } catch (e) {}
}
/* Clamp a saved size and place to the free area of the screen it is on (above the taskbar). */
function fit(b){
  const area = screen.getDisplayMatching(b).workArea;
  const width = Math.min(b.width, area.width), height = Math.min(b.height, area.height);
  const x = Math.min(Math.max(b.x, area.x), area.x + area.width - width);
  const y = Math.min(Math.max(b.y, area.y), area.y + area.height - height);
  return { x: x, y: y, width: width, height: height };
}
function firstBounds(){
  const area = screen.getPrimaryDisplay().workArea;
  const width = Math.min(1440, area.width), height = Math.min(900, area.height);
  return { x: area.x + Math.round((area.width - width) / 2), y: area.y + Math.round((area.height - height) / 2), width: width, height: height };
}

let win = null;
function createWindow(){
  const st = loadState();
  const b = st && st.bounds ? fit(st.bounds) : firstBounds();
  win = new BrowserWindow(Object.assign({}, b, {
    minWidth: 900, minHeight: 560, show: false, backgroundColor: '#080C15',
    title: 'Presentation Hub', icon: path.join(__dirname, 'icon.png'),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#080C15', symbolColor: '#C9D2E2', height: TITLE_H },
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, spellcheck: false }
  }));
  /* Always opens filling the screen (27 Dec 2026); the saved size is what Restore goes back to. */
  const open = function(){ win.maximize(); win.show(); };
  win.once('ready-to-show', open);
  /* Windows only draws a window that is shown, so a window started without the foreground (from a
     script, a shortcut that does not take focus) could wait for its first frame forever and stay
     invisible. If it is still hidden after 3 s, show it anyway. */
  setTimeout(function(){ if (win && !win.isDestroyed() && !win.isVisible()) open(); }, 3000);
  ['resize', 'move', 'maximize', 'unmaximize'].forEach(function(e){ win.on(e, function(){ clearTimeout(win._st); win._st = setTimeout(function(){ saveState(win); }, 400); }); });
  win.on('close', function(){ saveState(win); });
  /* Websites open in the normal browser; the app itself never navigates away. */
  win.webContents.setWindowOpenHandler(function(d){
    /* Presenter view: the audience window (only the slides). On a second screen (the projector)
       it opens full screen there; with one screen, a normal window to test with. */
    if (d.frameName === 'ph-audience' && d.url.indexOf('app://hub/') === 0){
      const here = screen.getDisplayMatching(win.getBounds());
      const other = screen.getAllDisplays().find(function(x){ return x.id !== here.id; });
      const b = other ? other.bounds : { x: here.workArea.x + 80, y: here.workArea.y + 60, width: Math.min(1280, here.workArea.width - 160), height: Math.min(720, here.workArea.height - 120) };
      return { action: 'allow', overrideBrowserWindowOptions: {
        x: b.x, y: b.y, width: b.width, height: b.height, fullscreen: !!other, backgroundColor: '#000000',
        title: 'Presentation Hub (audience)', icon: path.join(__dirname, 'icon.png'), autoHideMenuBar: true,
        webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, spellcheck: false }
      } };
    }
    if (/^https?:/.test(d.url)) shell.openExternal(d.url);
    return { action: 'deny' };
  });
  /* The audience window stays inside the app too, and closes with the main window. */
  win.webContents.on('did-create-window', function(child){
    child.webContents.on('will-navigate', function(e, url){ if (!url.startsWith('app://hub/')) e.preventDefault(); });
  });
  win.on('closed', function(){ BrowserWindow.getAllWindows().forEach(function(w){ if (!w.isDestroyed()) w.close(); }); });
  win.webContents.on('will-navigate', function(e, url){ if (!url.startsWith('app://hub/')){ e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.loadURL('app://hub' + PAGE + '#hub');
}

app.on('second-instance', function(){ if (win){ if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', function(){ app.quit(); });
app.on('will-quit', function(){ remote.stop(); quiz.stop(); });

app.whenReady().then(function(){
  Menu.setApplicationMenu(null);
  /* app://hub/... is served from dist/ (inside the installed app), nothing outside it. */
  protocol.handle('app', function(req){
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (p === '/' || p === '') p = PAGE;
    const file = path.normalize(path.join(DIST, p));
    if (!file.startsWith(DIST + path.sep)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  /* Allow what the app uses (saving to a folder you pick, full screen, the clipboard for copy and paste). */
  const ok = ['fileSystem', 'fullscreen', 'clipboard-read', 'clipboard-sanitized-write'];
  /* Some folders are refused by the browser engine for safety (the app's own folder, a drive root,
     system folders). Without this handler the picker just failed with "AbortError"; now it opens
     again and asks for another folder (tested 18 Nov 2026: refused, then a subfolder was accepted). */
  session.defaultSession.on('file-system-access-restricted', function(e, details, callback){ callback('tryAgain'); });
  session.defaultSession.setPermissionRequestHandler(function(wc, perm, cb){ cb(ok.indexOf(perm) >= 0); });
  session.defaultSession.setPermissionCheckHandler(function(wc, perm){ return ok.indexOf(perm) >= 0; });
  /* The page tells us the color under the window buttons (hub, editor, presenting). */
  guarded.on('titlebar-color', function(e, color, symbol){
    const hex = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
    if (win && typeof color === 'string' && hex.test(color)) { try { win.setTitleBarOverlay({ color: color, symbolColor: typeof symbol === 'string' && hex.test(symbol) ? symbol : '#C9D2E2', height: TITLE_H }); } catch (err) {} }
  });
  guarded.handle('export-deck', function(e, o){ return exportDeck(e, o); });
  /* USB kit (Phase 7): make a kit, and give the page the decks found next to the portable app. */
  guarded.handle('make-kit', makeKit);
  guarded.handle('kit-decks', kitDecks);
  /* Phone remote (remote.cjs): the server starts only when the page asks (the Phone button). */
  remote.init(guarded, function(){ return win; });
  /* Phones in the live quiz (quiz-server.cjs): the server starts only while a quiz is presented. */
  quiz.init(guarded, function(){ return win; });
  /* Updates (updater.cjs): asks GitHub only when the page asks. */
  updater.init(guarded, { app: app, net: net, shell: shell }, function(){ return win; });
  createWindow();
});

/* ---- Export a deck as a PDF or PNG images (src/export.js asks for it) ----
   A hidden 1920x1080 window renders the deck in export mode, slide by slide, 3D included (its
   rest pose); each slide is photographed when its entrances are done. PNG: one file per slide in
   the folder you pick. PDF: the photos laid out one per 16:9 page and printed to the file you pick. */
let exporting = false;
const pause = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
/* fixedTarget: set only by makeKit (never by the page), to write a kit's PDF without a save window. */
async function exportDeck(e, o, fixedTarget){
  if (exporting) return { ok: false, error: 'an export is already running' };
  if (!o || typeof o.id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(o.id) || ['pdf', 'png', 'pptx'].indexOf(o.kind) < 0) return { ok: false, error: 'bad request' };
  const title = String(o.title || 'deck').replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80) || 'deck';
  const waits = Array.isArray(o.waits) ? o.waits.map(function(w){ return Math.max(800, Math.min(8000, +w || 2500)); }) : [];
  const { dialog } = require('electron');
  let target;
  /* Test hook: PH_EXPORT_TARGET (a PDF file path, or a folder for images) skips the save window. */
  const quiet = !!fixedTarget || !!process.env.PH_EXPORT_TARGET;
  if (fixedTarget) target = fixedTarget;
  else if (process.env.PH_EXPORT_TARGET) target = process.env.PH_EXPORT_TARGET;
  else if (o.kind === 'pptx'){
    const r = await dialog.showSaveDialog(win, { title: 'Export to PowerPoint', defaultPath: path.join(app.getPath('documents'), title + '.pptx'), filters: [{ name: 'PowerPoint', extensions: ['pptx'] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    target = r.filePath;
  }
  else if (o.kind === 'pdf'){
    const r = await dialog.showSaveDialog(win, { title: 'Export as PDF', defaultPath: path.join(app.getPath('documents'), title + '.pdf'), filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    target = r.filePath;
  } else {
    const r = await dialog.showOpenDialog(win, { title: 'Choose a folder for the images', defaultPath: app.getPath('pictures'), properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return { ok: false };
    target = r.filePaths[0];
  }
  exporting = true;
  /* enableLargerThanScreen: Windows otherwise shrinks even a hidden window to the screen (1366 x 720 on
     the author's laptop), and the photos would not be 1920 x 1080. */
  const ew = new BrowserWindow({ show: false, width: 1920, height: 1080, useContentSize: true, frame: false, enableLargerThanScreen: true, backgroundColor: '#000000',
    webPreferences: { offscreen: true, preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  const tmp = fs.mkdtempSync(path.join(app.getPath('temp'), 'ph-export-'));
  try {
    ew.webContents.setFrameRate(30);
    ew.setContentSize(1920, 1080);
    await ew.loadURL('app://hub/presentation-hub.html?view=export#' + o.id + '-s1');
    let ready = false;
    for (let i = 0; i < 120 && !ready; i++){ ready = await ew.webContents.executeJavaScript("!!window.__exportGo && document.getElementById('loader').classList.contains('done')"); if (!ready) await pause(250); }
    if (!ready) throw new Error('the slides did not load');
    const n = await ew.webContents.executeJavaScript("document.querySelectorAll('#stage > .slide:not(.m-clone)').length");
    const files = [], deckSlides = [];
    for (let i = 0; i < n; i++){
      if (!fixedTarget) e.sender.send('export-progress', i + 1, n);
      await ew.webContents.executeJavaScript('window.__exportGo(' + i + ', ' + (waits[i] || 2500) + ')');
      /* PowerPoint: the texts are read first (place, size, color, font), then hidden for the picture
         (pptx.cjs puts them back as text boxes); the bullets, lines and the rest stay in the picture. */
      if (o.kind === 'pptx'){
        const tx = await ew.webContents.executeJavaScript('window.__exportTexts ? window.__exportTexts() : { texts: [], note: "" }');
        await ew.webContents.executeJavaScript("document.body.classList.add('ex-notext')");
        await pause(150);
        const pic = await ew.webContents.capturePage();
        await ew.webContents.executeJavaScript("document.body.classList.remove('ex-notext')");
        deckSlides.push({ jpg: pic.toJPEG(90), texts: (tx && tx.texts) || [], note: (tx && tx.note) || '' });
        continue;
      }
      const img = await ew.webContents.capturePage();
      const num = String(i + 1).padStart(2, '0');
      if (o.kind === 'png'){ const f = path.join(target, title + ' - slide ' + num + '.png'); fs.writeFileSync(f, img.toPNG()); files.push(f); }
      else { const f = path.join(tmp, 'slide-' + num + '.jpg'); fs.writeFileSync(f, img.toJPEG(92)); files.push(f); }
    }
    if (o.kind === 'pptx'){
      fs.writeFileSync(target, makePptx(deckSlides, o.title || title));
      if (!quiet) shell.showItemInFolder(target);
      return { ok: true, name: path.basename(target), count: n };
    }
    if (o.kind === 'pdf'){
      const page = path.join(tmp, 'pages.html');
      fs.writeFileSync(page, '<!doctype html><meta charset="utf-8"><style>@page{size:13.333in 7.5in;margin:0}html,body{margin:0;background:#000}img{display:block;width:13.333in;height:7.5in;object-fit:contain;page-break-after:always}</style>' +
        files.map(function(f){ return '<img src="' + path.basename(f) + '">'; }).join(''));
      const pw = new BrowserWindow({ show: false, webPreferences: { offscreen: true, sandbox: true } });
      try {
        await pw.loadFile(page);
        const pdf = await pw.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true, margins: { marginType: 'none' } });
        fs.writeFileSync(target, pdf);
      } finally { pw.destroy(); }
      if (!quiet) shell.showItemInFolder(target);
      return { ok: true, name: path.basename(target), count: n };
    }
    if (!quiet) shell.openPath(target);
    return { ok: true, name: path.basename(target), count: n };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally {
    exporting = false;
    if (!ew.isDestroyed()) ew.destroy();
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (err) {}
  }
}

/* ---- USB kit (Phase 7, 1 December 2026; src/kit.js has the page side) ----
   On 1 December the app on a USB stick opened on a friend's laptop with no decks: they only arrive
   with Import file. A kit fixes that. Folder "Presentation kit" in the place you choose:
     1 - Presentation Hub Portable.exe  copied when this app is itself the portable app (else an
                                        existing one is kept): it loads decks\ when it opens
     2 - Open in a browser.html         this app's page with the decks written inside it: opens
                                        on any PC with Chrome or Edge, Windows or Mac, no install
     decks\  one deck file each   PDF\  one PDF each (if asked)   READ ME FIRST.txt */
const KIT_LINE = '<script type="application/json" id="ph-kit-decks">[]</script>';
const fileSafe = function(t){ return String(t || 'deck').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'deck'; };
let kitting = false;
async function makeKit(e, o){
  if (kitting || exporting) return { ok: false, error: 'an export or a kit is already running' };
  const list = o && Array.isArray(o.decks) ? o.decks.filter(function(x){ return x && x.file && x.file.deck && /^[A-Za-z0-9_-]{1,64}$/.test(x.file.deck.id || ''); }).slice(0, 50) : [];
  if (!list.length) return { ok: false, error: 'no decks' };
  const { dialog } = require('electron');
  let base = process.env.PH_KIT_TARGET || '';
  if (!base){
    const r = await dialog.showOpenDialog(win, { title: 'Choose your USB stick (or a folder on it)', defaultPath: app.getPath('desktop'), properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return { ok: false };
    base = r.filePaths[0];
  }
  const dir = path.basename(base).toLowerCase() === 'presentation kit' ? base : path.join(base, 'Presentation kit');
  const say = function(t){ try { e.sender.send('kit-progress', t); } catch (err) {} };
  kitting = true;
  try {
    fs.mkdirSync(path.join(dir, 'decks'), { recursive: true });
    /* decks\: old deck files from an earlier kit are replaced, other files are left alone. */
    fs.readdirSync(path.join(dir, 'decks')).forEach(function(f){
      if (!/\.json$/i.test(f)) return;
      try { const j = JSON.parse(fs.readFileSync(path.join(dir, 'decks', f), 'utf8')); if (j && j.app === 'presentation-hub' && j.kind === 'deck') fs.unlinkSync(path.join(dir, 'decks', f)); } catch (err) {}
    });
    say('Writing the decks...');
    list.forEach(function(x){ fs.writeFileSync(path.join(dir, 'decks', fileSafe(x.name || x.file.deck.title) + '.json'), JSON.stringify(x.file, null, 2)); });
    say('Writing the browser file...');
    const page = fs.readFileSync(path.join(DIST, PAGE.slice(1)), 'utf8');
    if (page.indexOf(KIT_LINE) < 0) throw new Error('this app build has no place for kit decks');
    const json = JSON.stringify(list.map(function(x){ return x.file; })).replace(/</g, '\\u003c');
    fs.writeFileSync(path.join(dir, '2 - Open in a browser.html'), page.replace(KIT_LINE, function(){ return '<script type="application/json" id="ph-kit-decks">' + json + '</script>'; }));
    /* The portable app: electron-builder's portable exe tells us its own file. */
    let exe = 'none';
    const exeTo = path.join(dir, '1 - Presentation Hub Portable.exe');
    const self = process.env.PORTABLE_EXECUTABLE_FILE;
    if (self && fs.existsSync(self) && path.resolve(self) !== path.resolve(exeTo)){
      const same = fs.existsSync(exeTo) && fs.statSync(exeTo).size === fs.statSync(self).size;
      if (same) exe = 'kept';
      else { say('Copying the portable app (about 110 MB)...'); await fs.promises.copyFile(self, exeTo); exe = 'copied'; }
    } else if (fs.existsSync(exeTo)) exe = 'kept';
    let pdfErrors = 0;
    if (o.pdf){
      fs.mkdirSync(path.join(dir, 'PDF'), { recursive: true });
      for (let i = 0; i < list.length; i++){
        const x = list[i];
        say('Making the PDF of "' + x.file.deck.title + '" (' + (i + 1) + ' of ' + list.length + ')...');
        const r = await exportDeck(e, { id: x.file.deck.id, title: x.name, kind: 'pdf', waits: x.waits }, path.join(dir, 'PDF', fileSafe(x.name || x.file.deck.title) + '.pdf'));
        if (!r || !r.ok) pdfErrors++;
      }
    }
    const names = list.map(function(x){ return '  - ' + x.file.deck.title; }).join('\r\n');
    fs.writeFileSync(path.join(dir, 'READ ME FIRST.txt'), '﻿' + [
      'PRESENTATION KIT (made ' + new Date().toLocaleString('en-GB') + ' with Presentation Hub)',
      '', 'Your decks are already inside. No Import needed.', names, '',
      'On a Windows PC:', exe === 'none' ? '  Open "2 - Open in a browser.html" (see below).' :
        '  1. Double-click "1 - Presentation Hub Portable.exe" ONCE and wait about 15 seconds.\r\n     If Windows says "Windows protected your PC": More info, then Run anyway.\r\n  2. Press Present on your deck, then F for full screen.',
      '', 'If programs are blocked, or on a Mac:',
      '  Double-click "2 - Open in a browser.html". It opens in Chrome or Edge with your decks.',
      '  Press Present, then F for full screen.',
      '', o.pdf ? 'If nothing else works: open your deck in the PDF folder and show it full screen.\r\n' : '',
      'Keys while presenting: Right arrow or Space next, Left back, F full screen, B black screen, Esc back.',
      'On one screen, do NOT press N (the notes would show to the class).'].join('\r\n'));
    say('');
    if (!process.env.PH_KIT_TARGET) shell.openPath(dir);
    return { ok: true, dir: dir, decks: list.length, exe: exe, pdfErrors: pdfErrors };
  } catch (err) {
    return { ok: false, error: err && err.message ? err.message : String(err) };
  } finally { kitting = false; }
}

/* The deck files in the "decks" folder next to the portable app (PH_KIT_DIR for tests). */
function kitDecks(){
  const base = process.env.PH_KIT_DIR || process.env.PORTABLE_EXECUTABLE_DIR;
  if (!base) return [];
  const d = path.join(base, 'decks'), out = [];
  try {
    fs.readdirSync(d).filter(function(f){ return /\.json$/i.test(f); }).slice(0, 50).forEach(function(f){
      try {
        const p = path.join(d, f);
        if (fs.statSync(p).size > 80 * 1024 * 1024) return;
        const j = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (j && j.app === 'presentation-hub' && j.kind === 'deck' && j.deck) out.push(j);
      } catch (err) {}
    });
  } catch (err) {}
  return out;
}

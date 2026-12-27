/* The bridge between the page and the desktop app. Only these are exposed:
   - setTitleBarColor(hex): the strip behind the window buttons takes the color under it;
   - exportDeck(options) and onExportProgress(cb): export a deck as a PDF or PNG images;
   - remote: the phone remote (start / stop / info, the state for the phone, its commands);
   - quiz: phones in the live quiz (start / stop, each player's state, their joins and answers). */
const { contextBridge, ipcRenderer } = require('electron');
const listen = function(channel, cb){
  const h = function(e, v){ cb(v); };
  ipcRenderer.on(channel, h);
  return function(){ ipcRenderer.removeListener(channel, h); };
};
contextBridge.exposeInMainWorld('desktop', {
  remote: {
    start: function(){ return ipcRenderer.invoke('remote-start'); },
    stop: function(){ return ipcRenderer.invoke('remote-stop'); },
    info: function(){ return ipcRenderer.invoke('remote-info'); },
    sendState: function(s){ ipcRenderer.send('remote-state', s); },
    onCommand: function(cb){ return listen('remote-cmd', function(c){ cb(String(c)); }); },
    onStatus: function(cb){ return listen('remote-status', cb); }
  },
  quiz: {
    start: function(){ return ipcRenderer.invoke('quiz-start'); },
    stop: function(){ return ipcRenderer.invoke('quiz-stop'); },
    send: function(states){ ipcRenderer.send('quiz-state', states); },
    reply: function(req, result){ ipcRenderer.send('quiz-reply', req, result); },
    onMessage: function(cb){ return listen('quiz-msg', cb); }
  },
  /* Updates (updater.cjs): the page can only say check, download, cancel, install or open the page. */
  update: {
    check: function(){ return ipcRenderer.invoke('update-check'); },
    download: function(){ return ipcRenderer.invoke('update-download'); },
    cancel: function(){ return ipcRenderer.invoke('update-cancel'); },
    install: function(){ return ipcRenderer.invoke('update-install'); },
    page: function(){ return ipcRenderer.invoke('update-page'); },
    onProgress: function(cb){ return listen('update-progress', function(n){ cb(+n || 0); }); }
  },
  setTitleBarColor: function(color, symbol){ ipcRenderer.send('titlebar-color', String(color), symbol ? String(symbol) : ''); },
  exportDeck: function(o){ return ipcRenderer.invoke('export-deck', o); },
  /* USB kit (Phase 7): make a kit; progress lines; the decks next to the portable app. */
  makeKit: function(o){ return ipcRenderer.invoke('make-kit', o); },
  onKitProgress: function(cb){ return listen('kit-progress', function(t){ cb(String(t || '')); }); },
  kitDecks: function(){ return ipcRenderer.invoke('kit-decks'); },
  onExportProgress: function(cb){
    const h = function(e, i, n){ cb(i, n); };
    ipcRenderer.on('export-progress', h);
    return function(){ ipcRenderer.removeListener('export-progress', h); };
  }
});

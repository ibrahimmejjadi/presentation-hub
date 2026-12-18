/* The app's browser database (IndexedDB "presentation-hub").
     kv      small values: the linked folder's handle
     assets  your images and GIFs, by id (see assets.js)
   Version 2 added "assets"; an existing database keeps its "kv" store as it was. */
let opening = null;
export function idb(){
  if (opening) return opening;
  opening = new Promise(function(res, rej){
    const r = indexedDB.open('presentation-hub', 2);
    r.onupgradeneeded = function(){
      const db = r.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('assets')) db.createObjectStore('assets');
    };
    r.onsuccess = function(){ res(r.result); };
    r.onerror = function(){ opening = null; rej(r.error); };
  });
  return opening;
}
/* One read or write in a store. value undefined: read; null: delete; otherwise: write. */
export async function dbOp(store, key, value){
  const db = await idb();
  return new Promise(function(res, rej){
    const tx = db.transaction(store, value === undefined ? 'readonly' : 'readwrite'), os = tx.objectStore(store);
    const q = value === undefined ? os.get(key) : (value === null ? os.delete(key) : os.put(value, key));
    q.onsuccess = function(){ res(q.result); }; q.onerror = function(){ rej(q.error); };
  });
}
/* Every key and value of a store. */
export async function dbAll(store){
  const db = await idb();
  return new Promise(function(res, rej){
    const out = [], tx = db.transaction(store, 'readonly'), q = tx.objectStore(store).openCursor();
    q.onsuccess = function(){ const c = q.result; if (c){ out.push([c.key, c.value]); c.continue(); } else res(out); };
    q.onerror = function(){ rej(q.error); };
  });
}

const DB_NAME = 'prime-basketball-manager';
const DB_VERSION = 1;
const STORE_SAVES = 'saves';
const STORE_META = 'meta';
const LS_PREFIX = 'pbm_fallback_';

let dbPromise = null;
let useFallback = false;

function openIndexedDb() {
  if (useFallback) return Promise.resolve(null);
  if (typeof indexedDB === 'undefined') {
    useFallback = true;
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_SAVES)) {
          db.createObjectStore(STORE_SAVES, { keyPath: 'meta.id' });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'id' });
        }
      };

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        useFallback = true;
        resolve(null);
      };
    } catch {
      useFallback = true;
      resolve(null);
    }
  });

  return dbPromise;
}

function lsGet(key, defaultVal = null) {
  try {
    const raw = localStorage.getItem(LS_PREFIX + key);
    return raw ? JSON.parse(raw) : defaultVal;
  } catch {
    return defaultVal;
  }
}

function lsSet(key, value) {
  localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
}

function lsRemove(key) {
  localStorage.removeItem(LS_PREFIX + key);
}

export async function putSaveRecord(save) {
  const db = await openIndexedDb();
  if (!db) {
    lsSet(`save_${save.meta.id}`, save);
    const metaIndex = lsGet('meta_index', {});
    metaIndex[save.meta.id] = save.meta;
    lsSet('meta_index', metaIndex);
    return;
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_SAVES, STORE_META], 'readwrite');
    tx.objectStore(STORE_SAVES).put(save);
    tx.objectStore(STORE_META).put(save.meta);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Erro ao gravar save no IndexedDB'));
  });
}

export async function getSaveRecord(id) {
  const db = await openIndexedDb();
  if (!db) {
    return lsGet(`save_${id}`, null);
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_SAVES], 'readonly');
    const req = tx.objectStore(STORE_SAVES).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error || new Error('Erro ao ler save no IndexedDB'));
  });
}

export async function listMetaRecords() {
  const db = await openIndexedDb();
  if (!db) {
    const metaIndex = lsGet('meta_index', {});
    return Object.values(metaIndex);
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_META], 'readonly');
    const req = tx.objectStore(STORE_META).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error || new Error('Erro ao listar saves'));
  });
}

export async function deleteSaveRecord(id) {
  const db = await openIndexedDb();
  if (!db) {
    lsRemove(`save_${id}`);
    const metaIndex = lsGet('meta_index', {});
    delete metaIndex[id];
    lsSet('meta_index', metaIndex);
    return;
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_SAVES, STORE_META], 'readwrite');
    tx.objectStore(STORE_SAVES).delete(id);
    tx.objectStore(STORE_META).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Erro ao excluir save'));
  });
}

export function isUsingFallbackStorage() {
  return useFallback;
}

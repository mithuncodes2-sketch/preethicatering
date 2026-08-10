// Preethi Catering — IndexedDB Video Storage Helper
// Videos are stored as Blobs here (no 5MB limit).
// localStorage only holds a lightweight reference key: "idb:KEY"

const PreethiVideoDB = (() => {
  const DB_NAME = 'PreethiCateringVideos';
  const DB_VERSION = 1;
  const STORE_NAME = 'videoBlobs';

  let _db = null;

  // Open (or create) the database
  function openDB() {
    if (_db) return Promise.resolve(_db);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => {
        _db = e.target.result;
        resolve(_db);
      };
      req.onerror = (e) => {
        console.error('IndexedDB open error:', e.target.error);
        reject(e.target.error);
      };
    });
  }

  // Save a Blob with a given key. Returns a Promise.
  async function saveBlob(key, blob) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ id: key, blob });
      tx.oncomplete = () => resolve();
      tx.onerror    = (e) => reject(e.target.error);
    });
  }

  // Load a Blob by key. Returns a Promise<Blob|null>.
  async function loadBlob(key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = (e) => resolve(e.target.result ? e.target.result.blob : null);
      req.onerror   = (e) => reject(e.target.error);
    });
  }

  // Delete a Blob by key. Returns a Promise.
  async function deleteBlob(key) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror    = (e) => reject(e.target.error);
    });
  }

  // Create a temporary object URL from a stored Blob (for <video src="...">).
  // Returns null if the blob is not found.
  async function createObjectURL(key) {
    const blob = await loadBlob(key);
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }

  // Helper: Check if a filename string is an IDB reference key.
  function isIdbRef(filename) {
    return typeof filename === 'string' && filename.startsWith('idb:');
  }

  // Extract the raw key from an "idb:KEY" reference string.
  function getKey(filename) {
    return filename.slice(4); // remove "idb:" prefix
  }

  return { saveBlob, loadBlob, deleteBlob, createObjectURL, isIdbRef, getKey };
})();

// ============================================================
//  Preethi Catering — Firebase Sync Helper (firebase-sync.js)
//  Handles reading from and writing to Firebase Realtime DB.
//  Falls back gracefully to localStorage if Firebase is unavailable.
// ============================================================

const PreethiFirebase = (() => {
  // Firebase DB path where all site data lives
  const DB_PATH = 'siteData';

  let _app   = null;
  let _db    = null;
  let _ready = false;

  // ── KEY SANITIZATION ──────────────────────────────────────
  // Firebase Realtime DB forbids these chars in keys: . # $ / [ ]
  // Menu category names like "PONGAL / KICHADI" contain "/" — we
  // encode them before saving and decode them after loading.

  const ENCODE_MAP = [
    [/\//g, '__SLASH__'],
    [/\./g, '__DOT__'],
    [/#/g,  '__HASH__'],
    [/\$/g, '__DOLLAR__'],
    [/\[/g, '__LBRACKET__'],
    [/\]/g, '__RBRACKET__']
  ];

  const DECODE_MAP = [
    [/__SLASH__/g,    '/'],
    [/__DOT__/g,      '.'],
    [/__HASH__/g,     '#'],
    [/__DOLLAR__/g,   '$'],
    [/__LBRACKET__/g, '['],
    [/__RBRACKET__/g, ']']
  ];

  function sanitizeMenuKeys(menu) {
    if (!menu || typeof menu !== 'object') return menu;
    const out = {};
    Object.keys(menu).forEach(key => {
      let safeKey = key;
      ENCODE_MAP.forEach(([re, rep]) => { safeKey = safeKey.replace(re, rep); });
      out[safeKey] = menu[key];
    });
    return out;
  }

  function restoreMenuKeys(menu) {
    if (!menu || typeof menu !== 'object') return menu;
    const out = {};
    Object.keys(menu).forEach(key => {
      let origKey = key;
      DECODE_MAP.forEach(([re, rep]) => { origKey = origKey.replace(re, rep); });
      out[origKey] = menu[key];
    });
    return out;
  }

  // ── INIT ──────────────────────────────────────────────────
  // Call once on page load. Returns true if Firebase connected.
  async function init() {
    try {
      // Check that the user has filled in the config
      if (!FIREBASE_CONFIG || FIREBASE_CONFIG.apiKey === 'PASTE_YOUR_apiKey_HERE') {
        console.warn('[PreethiFirebase] Firebase config not set — running in localStorage-only mode.');
        return false;
      }

      // Already loaded via <script> tags in HTML — just use the global firebase object
      if (typeof firebase === 'undefined') {
        console.warn('[PreethiFirebase] Firebase SDK not loaded.');
        return false;
      }

      if (!firebase.apps.length) {
        _app = firebase.initializeApp(FIREBASE_CONFIG);
      } else {
        _app = firebase.app();
      }

      _db    = firebase.database();
      _ready = true;
      console.log('[PreethiFirebase] Connected to Firebase Realtime Database ✅');
      return true;
    } catch (err) {
      console.error('[PreethiFirebase] Init failed:', err);
      _ready = false;
      return false;
    }
  }

  // ── READ ──────────────────────────────────────────────────
  // Load siteData from Firebase. Returns null if unavailable.
  async function loadFromCloud() {
    if (!_ready) return null;
    try {
      const snapshot = await _db.ref(DB_PATH).get();
      if (snapshot.exists()) {
        const data = snapshot.val();
        // Restore menu keys that were encoded before saving
        if (data && data.menu) {
          data.menu = restoreMenuKeys(data.menu);
        }
        return data;
      }
      return null;
    } catch (err) {
      console.error('[PreethiFirebase] Load failed:', err);
      return null;
    }
  }

  // ── WRITE ─────────────────────────────────────────────────
  // Save siteData to Firebase. Returns true on success.
  async function saveToCloud(data) {
    if (!_ready) return false;
    try {
      // Deep-clone so we don't mutate the live siteData object
      const toSave = JSON.parse(JSON.stringify(data));

      // Strip large local-only blobs from photos (base64 data: URIs are huge)
      if (Array.isArray(toSave.photos)) {
        toSave.photos = toSave.photos
          .map(p => {
            if (p.filename && p.filename.startsWith('data:')) {
              return { ...p, filename: '__local_upload__' };
            }
            return p;
          })
          .filter(p => p.filename !== '__local_upload__'); // Remove unsynced local uploads
      }

      // Strip idb: video references — those are device-local blobs
      if (Array.isArray(toSave.videos)) {
        toSave.videos = toSave.videos
          .map(v => {
            if (v.filename && v.filename.startsWith('idb:')) {
              return { ...v, filename: '__local_upload__' };
            }
            return v;
          })
          .filter(v => v.filename !== '__local_upload__'); // Remove unsynced local uploads
      }

      // ── CRITICAL: Sanitize menu category keys ──────────────
      // Firebase forbids . # $ / [ ] in keys.
      // Menu has categories like "PONGAL / KICHADI" with "/" — encode them.
      if (toSave.menu && typeof toSave.menu === 'object') {
        toSave.menu = sanitizeMenuKeys(toSave.menu);
      }

      await _db.ref(DB_PATH).set(toSave);
      return true;
    } catch (err) {
      console.error('[PreethiFirebase] Save failed:', err);
      return false;
    }
  }

  // ── LISTEN ────────────────────────────────────────────────
  // Subscribe to real-time changes (used by public site).
  // callback(data) is called whenever data changes in Firebase.
  function listenForChanges(callback) {
    if (!_ready) return;
    _db.ref(DB_PATH).on('value', snapshot => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        // Restore menu keys that were encoded before saving
        if (data && data.menu) {
          data.menu = restoreMenuKeys(data.menu);
        }
        callback(data);
      }
    }, err => {
      console.error('[PreethiFirebase] Listen error:', err);
    });
  }

  function isReady() { return _ready; }

  return { init, loadFromCloud, saveToCloud, listenForChanges, isReady };
})();

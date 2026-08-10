// ============================================================
//  PREETHI CATERING — Firebase Configuration
// ============================================================

const FIREBASE_CONFIG = {
  apiKey:            "AIzaSyAAddZa1fZGrHr0YXD5jIpQKdon8HOXV4c",
  authDomain:        "preethicaters.firebaseapp.com",
  databaseURL:       "https://preethicaters-default-rtdb.firebaseio.com",
  projectId:         "preethicaters",
  storageBucket:     "preethicaters.firebasestorage.app",
  messagingSenderId: "633987613797",
  appId:             "1:633987613797:web:0874515759f654766d728c"
};

// ─── DO NOT EDIT BELOW THIS LINE ─────────────────────────────
const _firebaseConfigured = Object.values(FIREBASE_CONFIG).every(v => !v.startsWith('PASTE_YOUR_'));
if (!_firebaseConfigured) {
  console.warn(
    '%c[Preethi Catering] Firebase not configured%c\n' +
    'Open firebase-config.js and fill in your real Firebase credentials.\n' +
    'Running in localStorage-only mode — admin changes won\'t sync to other users.',
    'color:#ff9966;font-weight:bold;font-size:13px;',
    'color:#aaa;font-size:12px;'
  );
}

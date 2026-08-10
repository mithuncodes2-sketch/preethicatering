// ============================================================
//  Preethi Catering — Cloud Upload Helper (Cloudinary)
//  Replaces Firebase Storage. Uses Cloudinary's free unsigned
//  upload API — no backend, no billing, no credit card needed.
//
//  Free tier: 25 GB storage + 25 GB/month bandwidth
//  Cloud name : s87ogurt
//  Upload preset: preethicaters (Unsigned)
// ============================================================

const PreethiStorage = (() => {
  // ── Cloudinary Configuration ──────────────────────────────
  const CLOUD_NAME     = 's87ogurt';
  const UPLOAD_PRESET  = 'preethicaters';

  let _ready = false;

  // ── INIT ──────────────────────────────────────────────────
  // No async initialization needed — Cloudinary unsigned upload
  // works directly from the browser without any SDK.
  async function init() {
    if (!CLOUD_NAME || !UPLOAD_PRESET) {
      console.warn('[CloudUpload] Cloudinary not configured.');
      return false;
    }
    _ready = true;
    console.log('[CloudUpload] Cloudinary ready ✅ (cloud: ' + CLOUD_NAME + ')');
    return true;
  }

  // ── UPLOAD ────────────────────────────────────────────────
  // Upload a File to Cloudinary.
  // folder : 'videos' or 'photos' (no trailing slash)
  // onProgress(pct 0–100): called during upload
  // Returns: permanent HTTPS URL (res.cloudinary.com/...)
  async function uploadFile(file, folder, onProgress) {
    if (!_ready) {
      throw new Error('Upload service not initialized.');
    }

    // Cloudinary auto-detects image vs video by resource_type
    const isVideo    = file.type.startsWith('video/');
    const resType    = isVideo ? 'video' : 'image';
    const endpoint   = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resType}/upload`;

    const formData = new FormData();
    formData.append('file',           file);
    formData.append('upload_preset',  UPLOAD_PRESET);
    // Optional: organise files into folders in Cloudinary Media Library
    if (folder) formData.append('folder', folder.replace(/\/$/, ''));

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();

      // ── Progress tracking ────────────────────────────────
      xhr.upload.addEventListener('progress', e => {
        if (e.lengthComputable && onProgress) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });

      // ── Success ──────────────────────────────────────────
      xhr.addEventListener('load', () => {
        if (xhr.status === 200) {
          try {
            const data = JSON.parse(xhr.responseText);
            if (data.secure_url) {
              resolve(data.secure_url);
            } else {
              reject(new Error('No URL returned from Cloudinary: ' + xhr.responseText));
            }
          } catch (e) {
            reject(new Error('Could not parse Cloudinary response.'));
          }
        } else {
          // Try to extract Cloudinary's error message
          try {
            const errData = JSON.parse(xhr.responseText);
            reject(new Error(errData.error?.message || 'Upload failed (status ' + xhr.status + ')'));
          } catch {
            reject(new Error('Upload failed with HTTP ' + xhr.status));
          }
        }
      });

      // ── Error / Abort ─────────────────────────────────────
      xhr.addEventListener('error', () =>
        reject(new Error('Network error during upload. Check your internet connection.'))
      );
      xhr.addEventListener('abort', () =>
        reject(new Error('Upload was cancelled.'))
      );

      xhr.open('POST', endpoint);
      xhr.send(formData);
    });
  }

  // ── DELETE ────────────────────────────────────────────────
  // Cloudinary deletion requires a server-side signed request.
  // We remove the file from the website catalog (Firebase DB)
  // but it stays in Cloudinary. To remove from Cloudinary,
  // go to cloudinary.com → Media Library → delete manually.
  async function deleteFileByUrl(url) {
    console.info(
      '[CloudUpload] File removed from website catalog. ' +
      'To delete from Cloudinary storage, remove it manually in ' +
      'cloudinary.com → Media Library.'
    );
    return true; // Return true so the UI/catalog removes it correctly
  }

  // ── HELPERS ───────────────────────────────────────────────
  // Returns true if URL is a Cloudinary or Firebase Storage URL
  function isStorageUrl(url) {
    return typeof url === 'string' && (
      url.includes('res.cloudinary.com') ||
      url.startsWith('https://firebasestorage.googleapis.com') ||
      url.startsWith('https://storage.googleapis.com')
    );
  }

  function isReady() { return _ready; }

  return { init, uploadFile, deleteFileByUrl, isStorageUrl, isReady };
})();

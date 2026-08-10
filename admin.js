// Preethi Catering - Admin Control Panel Logic

// 1. SHA-256 Hashing Helper
async function sha256(message) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

document.addEventListener('DOMContentLoaded', () => {
  // 2. State & Load Settings — Synchronously load from localStorage / SITE_DATA first
  let siteData = null;

  // ── Session management helpers ────────────────────────────────────────────
  const SESSION_LS_KEY     = 'PREETHI_ADMIN_LOGGED';
  const SESSION_EXPIRY_KEY = 'PREETHI_ADMIN_EXPIRY';
  const SESSION_SS_KEY     = 'PREETHI_ADMIN_LOGGED';
  const SESSION_24H_MS     = 24 * 60 * 60 * 1000;

  const isSessionValid = () => {
    // Check short-lived sessionStorage first (no remember-me)
    if (sessionStorage.getItem(SESSION_SS_KEY) === 'true') return true;
    // Check long-lived localStorage with expiry
    if (localStorage.getItem(SESSION_LS_KEY) === 'true') {
      const expiry = parseInt(localStorage.getItem(SESSION_EXPIRY_KEY) || '0', 10);
      if (Date.now() < expiry) return true;
      // Expired — purge
      localStorage.removeItem(SESSION_LS_KEY);
      localStorage.removeItem(SESSION_EXPIRY_KEY);
    }
    return false;
  };

  const setSession = (rememberMe) => {
    if (rememberMe) {
      localStorage.setItem(SESSION_LS_KEY, 'true');
      localStorage.setItem(SESSION_EXPIRY_KEY, String(Date.now() + SESSION_24H_MS));
      sessionStorage.removeItem(SESSION_SS_KEY);
    } else {
      sessionStorage.setItem(SESSION_SS_KEY, 'true');
      localStorage.removeItem(SESSION_LS_KEY);
      localStorage.removeItem(SESSION_EXPIRY_KEY);
    }
  };

  const clearSession = () => {
    sessionStorage.removeItem(SESSION_SS_KEY);
    localStorage.removeItem(SESSION_LS_KEY);
    localStorage.removeItem(SESSION_EXPIRY_KEY);
  };

  const freshData = SITE_DATA; // from data.js
  const storedData = localStorage.getItem('PREETHI_CATERING_DATA');
  
  if (storedData) {
    try {
      siteData = JSON.parse(storedData);
    } catch (e) {
      console.error("Error loading localStorage data", e);
    }
  }
  
  if (!siteData) {
    siteData = JSON.parse(JSON.stringify(freshData)); // deep clone
    try { localStorage.setItem('PREETHI_CATERING_DATA', JSON.stringify(siteData)); } catch(e) {}
  }

  // Ensure arrays exist
  if (!siteData.upcomingEvent) {
    siteData.upcomingEvent = { date: '', description: 'NONE' };
  }
  if (!siteData.events) siteData.events = [];
  if (!siteData.photos) siteData.photos = [];
  if (!siteData.videos) siteData.videos = [];

  // ALWAYS use the password hash from the fresh data.js file
  siteData.passwordHash = freshData.passwordHash;

  // ── Helper: save to BOTH localStorage and Firebase ─────────────
  async function persistData(data) {
    // Always save locally first
    try { localStorage.setItem('PREETHI_CATERING_DATA', JSON.stringify(data)); } catch(e) { console.warn('LS write failed', e); }
    // Attempt Firebase cloud save
    if (typeof PreethiFirebase !== 'undefined' && PreethiFirebase.isReady()) {
      try {
        const ok = await PreethiFirebase.saveToCloud(data);
        if (ok) {
          console.log('[Admin] ✅ Data written to Firebase successfully');
        } else {
          console.error('[Admin] ❌ Firebase write returned false — check Rules tab in Firebase Console');
        }
        return ok; // true = cloud saved, false = cloud failed
      } catch(err) {
        console.error('[Admin] ❌ Firebase write threw an error:', err);
        return false;
      }
    }
    return false; // Firebase not ready
  }

  // 3. UI Selectors
  const loginSection = document.getElementById('login-section');
  const dashboardSection = document.getElementById('dashboard-section');
  const adminHeader = document.getElementById('admin-header');
  const loginForm = document.getElementById('login-form');
  const loginPasswordInput = document.getElementById('password');
  const logoutBtn = document.getElementById('logout-btn');
  const globalSaveBtn = document.getElementById('global-save-btn');
  const exportConfigBtn = document.getElementById('export-config-btn');
  const changePassBtn = document.getElementById('change-pass-btn');

  // Check login state
  const checkAuth = () => {
    if (isSessionValid()) {
      loginSection.style.display = 'none';
      dashboardSection.style.display = 'block';
      adminHeader.style.display = 'block';
      populateForms(siteData);
    } else {
      loginSection.style.display = 'flex';
      dashboardSection.style.display = 'none';
      adminHeader.style.display = 'none';
      if (loginPasswordInput) loginPasswordInput.focus();
    }
  };

  // 4. Handle Login Form Submit — Secure hash-only check
  const PREETHI001_HASH = "45fc9777f0bb11694fbf0be968c8b85e4aa5fdbed60dab8cd8e24fc2999c247e";

  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const rawInput = loginPasswordInput.value;
      const enteredPass = rawInput ? rawInput.trim() : '';
      const hashed = await sha256(enteredPass);
      const rememberMeChecked = document.getElementById('remember-me') && document.getElementById('remember-me').checked;

      // Hash-only comparison — no plaintext password stored in source code
      const isValid = (
        hashed === PREETHI001_HASH ||
        hashed === freshData.passwordHash ||
        hashed === siteData.passwordHash
      );

      if (isValid) {
        setSession(rememberMeChecked);
        checkAuth();
        showToast("Successfully logged in as administrator!", "success");
        if (loginPasswordInput) loginPasswordInput.value = '';
      } else {
        showToast("Incorrect password. Please try again.", "error");
        if (loginPasswordInput) {
          loginPasswordInput.value = '';
          loginPasswordInput.focus();
        }
      }
    });
  }

  // Non-blocking background Firebase sync + UI status updates
  const updateFirebaseStatusUI = (connected) => {
    const badge = document.getElementById('firebase-status-badge');
    const exportMsg = document.getElementById('export-firebase-status-msg');
    const setupGuide = document.getElementById('firebase-setup-guide');

    if (badge) {
      badge.style.display = 'inline-block';
      if (connected) {
        badge.style.background  = 'rgba(80,200,100,0.15)';
        badge.style.color       = '#80e899';
        badge.style.border      = '1px solid rgba(80,200,100,0.35)';
        badge.innerHTML         = '<i class="fa-solid fa-cloud-check"></i> Cloud Synced';
      } else {
        badge.style.background  = 'rgba(255,80,80,0.15)';
        badge.style.color       = '#ff8080';
        badge.style.border      = '1px solid rgba(255,80,80,0.3)';
        badge.innerHTML         = '<i class="fa-solid fa-cloud-slash"></i> Not Synced';
      }
    }

    if (exportMsg) {
      if (connected) {
        exportMsg.innerHTML = '<span style="color:#80e899;"><i class="fa-solid fa-circle-check"></i> <strong>Firebase is connected and active.</strong></span> ' +
          'All changes you save are automatically synced to the cloud in real time. ' +
          'Every visitor to your Netlify site will see your changes within seconds — no manual deploy needed!';
        if (setupGuide) setupGuide.style.display = 'none';
      } else {
        exportMsg.innerHTML = '<span style="color:#ff8080;"><i class="fa-solid fa-circle-xmark"></i> <strong>Firebase is not connected.</strong></span> ' +
          'Changes are saved to your browser only. Follow the setup guide below to enable real-time sync across all devices.';
        if (setupGuide) setupGuide.style.display = 'block';
      }
    }
  };

  if (typeof PreethiFirebase !== 'undefined') {
    PreethiFirebase.init().then(async connected => {
      updateFirebaseStatusUI(connected);
      // Init Firebase Storage regardless of DB connection status
      if (typeof PreethiStorage !== 'undefined') {
        const storageOk = await PreethiStorage.init();
        if (!storageOk) {
          console.warn('[Admin] Firebase Storage unavailable — video/photo uploads will use local-only fallback.');
        }
      }
      if (connected) {
        PreethiFirebase.loadFromCloud().then(cloudData => {
          if (cloudData) {
            siteData = Object.assign({}, cloudData);
            siteData.passwordHash = freshData.passwordHash;
            try { localStorage.setItem('PREETHI_CATERING_DATA', JSON.stringify(siteData)); } catch(e) {}
            if (isSessionValid()) {
              populateForms(siteData);
            }
            console.log('[Admin] Background synced with Firebase ☁️');
          }
        }).catch(err => console.warn('[Admin] Cloud fetch error:', err));
      }
    }).catch(err => {
      console.warn('[Admin] Firebase init error:', err);
      updateFirebaseStatusUI(false);
    });
  } else {
    updateFirebaseStatusUI(false);
  }

  // 5. Handle Logout
  logoutBtn.addEventListener('click', () => {
    clearSession();
    checkAuth();
    showToast("Logged out successfully.", "success");
  });

  // 6. Tab Navigation Logic
  const tabs = document.querySelectorAll('.tab-btn');
  const contents = document.querySelectorAll('.tab-content');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      const targetContent = document.getElementById(tab.getAttribute('data-tab'));
      if (targetContent) targetContent.classList.add('active');
    });
  });

  // 7. Video Row Builder — supports cloud (https://), server files, data:, and idb: references
  const buildVideoRow = (vid) => {
    const isIdb     = PreethiVideoDB.isIdbRef(vid.filename);
    const isBase64  = !isIdb && vid.filename && vid.filename.startsWith('data:');
    const isCloud   = !isIdb && !isBase64 && vid.filename && vid.filename.startsWith('https://');
    let displayFilename = vid.filename || 'Untitled Video';
    if (isIdb)             displayFilename = 'Device Upload (local only)';
    else if (isBase64)     displayFilename = 'Uploaded Video';
    else if (isCloud)      displayFilename = '\u2601 Cloud Upload';
    else if (displayFilename.length > 30) displayFilename = displayFilename.substring(0, 30) + '...';

    // Cloud + server files have immediate src; base64 inline; idb resolved async
    const initialSrc = isBase64 ? vid.filename : (isIdb ? '' : (isCloud ? vid.filename : 'videos/' + vid.filename));

    const html = `
      <div class="admin-video-row" data-id="${vid.id}">
        <div class="admin-video-preview">
          <video class="admin-vid-thumb" muted preload="metadata" src="${initialSrc}"></video>
        </div>
        <div class="admin-video-info-col">
          <div class="admin-video-title-text" title="${vid.title}">${displayFilename}</div>
          <div class="admin-video-filename">ID: ${vid.id}</div>
        </div>
        <div class="admin-video-input-col">
          <label class="form-label">Display Title</label>
          <input type="text" class="form-input video-title-input" value="${vid.title || ''}" required>
        </div>
        <div class="admin-video-row-actions">
          <div class="admin-video-visible-box">
            <span class="form-label">Visible</span>
            <label class="switch">
              <input type="checkbox" class="video-visible-toggle" ${vid.visible ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>
          <button type="button" class="btn-delete delete-video-btn" data-id="${vid.id}"><i class="fa-solid fa-trash-can"></i> Delete</button>
        </div>
      </div>
    `;

    // Resolve IndexedDB blob URL asynchronously
    if (isIdb) {
      const key = PreethiVideoDB.getKey(vid.filename);
      PreethiVideoDB.createObjectURL(key).then(objUrl => {
        if (!objUrl) return;
        const row = document.querySelector(`.admin-video-row[data-id="${vid.id}"]`);
        if (row) {
          const thumbVid = row.querySelector('.admin-vid-thumb');
          if (thumbVid) { thumbVid.src = objUrl; thumbVid.load(); }
        }
      }).catch(() => {});
    }

    return html;
  };

  // Photo Row Builder
  const buildPhotoRow = (photo) => {
    const isBase64 = photo.filename && photo.filename.startsWith('data:');
    let displayFilename = photo.filename || 'Untitled Photo';
    if (isBase64) {
      displayFilename = 'Uploaded Image File';
    } else if (displayFilename.length > 25) {
      displayFilename = displayFilename.substring(0, 25) + '...';
    }

    return `
      <div class="admin-video-row admin-photo-row" data-id="${photo.id}">
        <div class="admin-video-preview">
          <img src="${photo.filename}" onerror="this.src='logo.png'">
        </div>
        <div class="admin-video-info-col">
          <div class="admin-video-title-text" title="${photo.title}">${displayFilename}</div>
          <div class="admin-video-filename">ID: ${photo.id}</div>
        </div>
        <div class="admin-video-input-col">
          <label class="form-label">Display Title</label>
          <input type="text" class="form-input photo-title-input" value="${photo.title || ''}" required>
        </div>
        <div class="admin-video-row-actions">
          <div class="admin-video-visible-box">
            <span class="form-label">Visible</span>
            <label class="switch">
              <input type="checkbox" class="photo-visible-toggle" ${photo.visible ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>
          <button type="button" class="btn-delete delete-photo-btn" data-id="${photo.id}"><i class="fa-solid fa-trash-can"></i> Delete</button>
        </div>
      </div>
    `;
  };

  // Event Row Builder
  const buildEventRow = (evt) => {
    let day = "00", month = "MMM";
    if (evt.date) {
      const parts = evt.date.split('-');
      if (parts.length === 3) {
        day = parts[2];
        const mIdx = parseInt(parts[1], 10) - 1;
        const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        month = months[mIdx] ? months[mIdx].toUpperCase() : "MMM";
      }
    }
    return `
      <div class="admin-video-row admin-event-row" data-id="${evt.id}">
        <div class="admin-video-preview admin-event-date-preview">
          <span class="event-date-month">${month}</span>
          <span class="event-date-day">${day}</span>
        </div>
        <div class="admin-video-info-col">
          <div class="admin-video-title-text" title="${evt.title}">${evt.title}</div>
          <div class="admin-video-filename">Venue: ${evt.venue} | Date: ${evt.date}</div>
        </div>
        <div class="admin-video-input-col">
          <label class="form-label">Event Status</label>
          <select class="form-input event-status-input">
            <option value="Booked" ${evt.status === 'Booked' ? 'selected' : ''}>Booked</option>
            <option value="Scheduled" ${evt.status === 'Scheduled' ? 'selected' : ''}>Scheduled</option>
            <option value="In Preparation" ${evt.status === 'In Preparation' ? 'selected' : ''}>In Preparation</option>
          </select>
        </div>
        <div class="admin-video-row-actions">
          <div class="admin-video-visible-box">
            <span class="form-label">Visible</span>
            <label class="switch">
              <input type="checkbox" class="event-visible-toggle" ${evt.visible ? 'checked' : ''}>
              <span class="slider"></span>
            </label>
          </div>
          <button type="button" class="btn-delete delete-event-btn" data-id="${evt.id}"><i class="fa-solid fa-trash-can"></i> Delete</button>
        </div>
      </div>
    `;
  };

  // ── MENU EDITOR ──────────────────────────────────────────────────────────

  // Build the full interactive menu editor DOM
  function buildMenuEditor(menuObj) {
    const container = document.getElementById('admin-menu-container');
    if (!container) return;
    container.innerHTML = '';

    const categories = Object.keys(menuObj);
    if (categories.length === 0) {
      container.innerHTML = '<p style="color:var(--text-gray);font-size:0.9rem;">No menu categories yet. Add one above.</p>';
      return;
    }

    categories.forEach(catName => {
      const items = menuObj[catName] || [];
      const catKey = catName.replace(/\s+/g, '_');

      const block = document.createElement('div');
      block.className = 'menu-cat-block';
      block.setAttribute('data-cat', catName);
      block.innerHTML = `
        <div class="menu-cat-header">
          <div class="menu-cat-header-left">
            <button type="button" class="menu-cat-toggle" data-cat="${catKey}">
              <i class="fa-solid fa-chevron-down menu-chevron"></i>
            </button>
            <input type="text" class="menu-cat-name-input form-input" value="${catName}" style="font-weight:700;font-size:0.9rem;max-width:260px;padding:0.4rem 0.7rem;">
            <span class="menu-item-count">${items.length} items</span>
          </div>
          <button type="button" class="btn-delete delete-cat-btn" data-cat="${catName}" title="Delete entire category">
            <i class="fa-solid fa-trash-can"></i> Delete Category
          </button>
        </div>
        <div class="menu-cat-body" id="cat-body-${catKey}">
          <div class="menu-items-grid" id="items-grid-${catKey}">
            ${items.map((item, idx) => `
              <div class="menu-item-chip" data-idx="${idx}">
                <input type="text" class="menu-item-input" value="${item.replace(/"/g, '&quot;')}" style="background:transparent;border:none;color:inherit;width:100%;font-size:0.82rem;outline:none;">
                <button type="button" class="menu-item-delete" data-cat="${catKey}" data-idx="${idx}" title="Remove item">
                  <i class="fa-solid fa-xmark"></i>
                </button>
              </div>
            `).join('')}
          </div>
          <div class="menu-add-item-row">
            <input type="text" class="form-input menu-new-item-input" placeholder="Type new item name & press Enter or click +" style="flex:1;padding:0.5rem 0.8rem;font-size:0.85rem;" data-cat="${catKey}">
            <button type="button" class="btn btn-primary menu-add-item-btn" data-cat="${catKey}" style="padding:0.5rem 1rem;font-size:0.82rem;">
              <i class="fa-solid fa-plus"></i> Add Item
            </button>
          </div>
        </div>
      `;
      container.appendChild(block);

      // Toggle collapse
      block.querySelector('.menu-cat-toggle').addEventListener('click', function() {
        const body = document.getElementById(`cat-body-${catKey}`);
        const chevron = this.querySelector('.menu-chevron');
        const isOpen = body.style.display !== 'none';
        body.style.display = isOpen ? 'none' : 'block';
        chevron.style.transform = isOpen ? 'rotate(-90deg)' : 'rotate(0deg)';
      });

      // Delete category
      block.querySelector('.delete-cat-btn').addEventListener('click', function() {
        const cat = this.getAttribute('data-cat');
        if (!confirm(`Delete the entire "${cat}" category and all its items?`)) return;
        delete siteData.menu[cat];
        buildMenuEditor(siteData.menu);
        showToast(`"${cat}" category deleted.`, 'success');
      });

      // Delete individual item chips
      block.querySelectorAll('.menu-item-delete').forEach(btn => {
        btn.addEventListener('click', function() {
          const chip = this.closest('.menu-item-chip');
          chip.remove();
          // Update count badge
          const grid = document.getElementById(`items-grid-${catKey}`);
          const countEl = block.querySelector('.menu-item-count');
          if (countEl) countEl.textContent = grid.querySelectorAll('.menu-item-chip').length + ' items';
        });
      });

      // Add item via button
      const addItemBtn = block.querySelector('.menu-add-item-btn');
      const newItemInput = block.querySelector('.menu-new-item-input');
      const addItem = () => {
        const val = newItemInput.value.trim();
        if (!val) return;
        const grid = document.getElementById(`items-grid-${catKey}`);
        const idx = grid.querySelectorAll('.menu-item-chip').length;
        const chip = document.createElement('div');
        chip.className = 'menu-item-chip';
        chip.setAttribute('data-idx', idx);
        chip.innerHTML = `
          <input type="text" class="menu-item-input" value="${val.replace(/"/g, '&quot;')}" style="background:transparent;border:none;color:inherit;width:100%;font-size:0.82rem;outline:none;">
          <button type="button" class="menu-item-delete" title="Remove item"><i class="fa-solid fa-xmark"></i></button>
        `;
        chip.querySelector('.menu-item-delete').addEventListener('click', function() {
          chip.remove();
          const countEl = block.querySelector('.menu-item-count');
          if (countEl) countEl.textContent = grid.querySelectorAll('.menu-item-chip').length + ' items';
        });
        grid.appendChild(chip);
        newItemInput.value = '';
        newItemInput.focus();
        const countEl = block.querySelector('.menu-item-count');
        if (countEl) countEl.textContent = grid.querySelectorAll('.menu-item-chip').length + ' items';
      };
      addItemBtn.addEventListener('click', addItem);
      newItemInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addItem(); } });
    });

    // Add-category button
    const addCatBtn = document.getElementById('add-category-btn');
    if (addCatBtn && !addCatBtn._menuBound) {
      addCatBtn._menuBound = true;
      addCatBtn.addEventListener('click', () => {
        const nameInput = document.getElementById('newCategoryName');
        const name = nameInput ? nameInput.value.trim().toUpperCase() : '';
        if (!name) { showToast('Please enter a category name.', 'error'); return; }
        if (siteData.menu[name]) { showToast('Category already exists!', 'error'); return; }
        siteData.menu[name] = [];
        buildMenuEditor(siteData.menu);
        if (nameInput) nameInput.value = '';
        showToast(`"${name}" category added!`, 'success');
      });
    }
  }

  // Read back the menu state from the DOM editor into a plain object
  function readMenuFromEditor() {
    const container = document.getElementById('admin-menu-container');
    if (!container) return siteData.menu || {};
    const result = {};
    container.querySelectorAll('.menu-cat-block').forEach(block => {
      // Use the (possibly renamed) input value as category name
      const catNameInput = block.querySelector('.menu-cat-name-input');
      const catName = catNameInput ? catNameInput.value.trim() : block.getAttribute('data-cat');
      if (!catName) return;
      const items = [];
      block.querySelectorAll('.menu-item-chip .menu-item-input').forEach(inp => {
        const v = inp.value.trim();
        if (v) items.push(v);
      });
      result[catName] = items;
    });
    return result;
  }

  // Populate form fields with site data
  const populateForms = (data) => {
    // General info inputs
    document.getElementById('ownerName').value = data.ownerName || '';
    document.getElementById('ownerDegree').value = data.ownerDegree || '';
    document.getElementById('college').value = data.college || '';
    document.getElementById('experienceFood').value = data.experienceFood || '';
    document.getElementById('experienceCatering').value = data.experienceCatering || '';
    document.getElementById('teamCapacity').value = data.teamCapacity || '';
    document.getElementById('teamDescription').value = data.teamDescription || '';
    document.getElementById('whyChooseUs').value = data.whyChooseUs || '';

    // Contact inputs
    document.getElementById('contactPhone').value = data.contactPhone || '';
    document.getElementById('whatsappPhone').value = data.whatsappPhone || '';
    document.getElementById('instagramId').value = data.instagramId || '';
    document.getElementById('fssaiNumber').value = data.fssaiNumber || '';
    document.getElementById('address').value = data.address || '';

    // Video inputs list
    const videoContainer = document.getElementById('admin-video-list-container');
    if (videoContainer) {
      videoContainer.innerHTML = (data.videos || []).map(buildVideoRow).join('');
      setupVideoDeleteListeners();
    }

    // Photo inputs list
    const photoContainer = document.getElementById('admin-photo-list-container');
    if (photoContainer) {
      photoContainer.innerHTML = (data.photos || []).map(buildPhotoRow).join('');
      setupPhotoDeleteListeners();
    }

    // Featured Upcoming Event inputs
    const ue = data.upcomingEvent || { date: '', description: 'NONE' };
    const upcomingDateEl = document.getElementById('upcomingEventDate');
    const upcomingDescEl = document.getElementById('upcomingEventDesc');
    if (upcomingDateEl) upcomingDateEl.value = ue.date || '';
    if (upcomingDescEl) upcomingDescEl.value = ue.description || 'NONE';

    // Events inputs list
    const eventContainer = document.getElementById('admin-event-list-container');
    if (eventContainer) {
      eventContainer.innerHTML = (data.events || []).map(buildEventRow).join('');
      setupEventDeleteListeners();
    }

    // Menu editor
    const menuContainer = document.getElementById('admin-menu-container');
    if (menuContainer) {
      buildMenuEditor(data.menu || {});
    }
  };

  // 8. Save Preview Changes (Saves locally and updates live preview)
  const savePreview = async () => {
    // Read general info — safe reads with null guards
    const getVal = (id) => { const el = document.getElementById(id); return el ? el.value : ''; };

    siteData.ownerName          = getVal('ownerName');
    siteData.ownerDegree        = getVal('ownerDegree');
    siteData.college            = getVal('college');
    siteData.experienceFood     = getVal('experienceFood');
    siteData.experienceCatering = getVal('experienceCatering');
    siteData.teamCapacity       = getVal('teamCapacity');
    siteData.teamDescription    = getVal('teamDescription');
    siteData.whyChooseUs        = getVal('whyChooseUs');

    // Read contact details
    siteData.contactPhone  = getVal('contactPhone');
    siteData.whatsappPhone = getVal('whatsappPhone');
    siteData.instagramId   = getVal('instagramId');
    siteData.fssaiNumber   = getVal('fssaiNumber');
    siteData.address       = getVal('address');

    // Read video statuses from rendered rows
    siteData.videos = siteData.videos || [];
    document.querySelectorAll('.admin-video-row:not(.admin-photo-row):not(.admin-event-row)').forEach(row => {
      const vidId = row.getAttribute('data-id');
      const titleInputEl   = row.querySelector('.video-title-input');
      const visibleToggleEl = row.querySelector('.video-visible-toggle');
      if (!titleInputEl || !visibleToggleEl) return;
      const targetVid = siteData.videos.find(v => v.id === vidId);
      if (targetVid) {
        targetVid.title   = titleInputEl.value;
        targetVid.visible = visibleToggleEl.checked;
      }
    });

    // Read photo statuses from rendered rows
    siteData.photos = siteData.photos || [];
    document.querySelectorAll('.admin-photo-row').forEach(row => {
      const photoId = row.getAttribute('data-id');
      const titleInputEl   = row.querySelector('.photo-title-input');
      const visibleToggleEl = row.querySelector('.photo-visible-toggle');
      if (!titleInputEl || !visibleToggleEl) return;
      const targetPhoto = siteData.photos.find(p => p.id === photoId);
      if (targetPhoto) {
        targetPhoto.title   = titleInputEl.value;
        targetPhoto.visible = visibleToggleEl.checked;
      }
    });

    // Read event statuses
    siteData.events = siteData.events || [];
    document.querySelectorAll('.admin-event-row').forEach(row => {
      const evtId = row.getAttribute('data-id');
      const statusInputEl   = row.querySelector('.event-status-input');
      const visibleToggleEl = row.querySelector('.event-visible-toggle');
      if (!statusInputEl || !visibleToggleEl) return;
      const targetEvt = siteData.events.find(e => e.id === evtId);
      if (targetEvt) {
        targetEvt.status  = statusInputEl.value;
        targetEvt.visible = visibleToggleEl.checked;
      }
    });

    // Save Featured Upcoming Event fields
    const upcomingDateEl = document.getElementById('upcomingEventDate');
    const upcomingDescEl = document.getElementById('upcomingEventDesc');
    siteData.upcomingEvent = {
      date:        upcomingDateEl ? upcomingDateEl.value : '',
      description: upcomingDescEl ? (upcomingDescEl.value.trim() || 'NONE') : 'NONE'
    };

    // Read menu from editor DOM
    siteData.menu = readMenuFromEditor();

    // Save to localStorage AND Firebase cloud
    try {
      const cloudSaved = await persistData(siteData);
      if (cloudSaved) {
        showToast('✅ Saved & synced to cloud! All visitors will see updates in seconds.', 'success');
      } else {
        const fbReady = typeof PreethiFirebase !== 'undefined' && PreethiFirebase.isReady();
        if (fbReady) {
          showToast('⚠️ Saved locally only — Firebase write failed. Check console (F12) for errors.', 'error');
        } else {
          showToast('✅ Saved locally. Connect Firebase to sync changes to all visitors.', 'success');
        }
      }
    } catch (storageError) {
      console.error('Save failed:', storageError);
      showToast('⚠️ Save failed — storage may be full. Try removing some videos.', 'error');
    }
  };

  globalSaveBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    await savePreview();
  });

  // 9. Download data.js Config File
  exportConfigBtn.addEventListener('click', async () => {
    await savePreview();
    
    // Build file content matching original data.js syntax
    const exportData = JSON.parse(JSON.stringify(siteData));
    
    const fileContent = `// Preethi Catering - Website Configuration Data\nconst SITE_DATA = ${JSON.stringify(exportData, null, 2)};\n`;
    
    const blob = new Blob([fileContent], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'data.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast("data.js exported! Replace the file in your project folder to make changes permanent.", "success");
  });

  // 10. Update Password settings
  changePassBtn.addEventListener('click', async () => {
    const currPass = document.getElementById('currPassword').value;
    const newPass = document.getElementById('newPassword').value;
    const confPass = document.getElementById('confirmPassword').value;

    if (!currPass || !newPass || !confPass) {
      showToast("Please fill all password fields.", "error");
      return;
    }

    const hashedCurr = await sha256(currPass);
    if (hashedCurr !== siteData.passwordHash) {
      showToast("Current password verification failed.", "error");
      return;
    }

    if (newPass !== confPass) {
      showToast("New passwords do not match.", "error");
      return;
    }

    if (newPass.length < 6) {
      showToast("New password must be at least 6 characters long.", "error");
      return;
    }

    const hashedNew = await sha256(newPass);
    siteData.passwordHash = hashedNew;
    SITE_DATA.passwordHash = hashedNew;
    await persistData(siteData);

    document.getElementById('currPassword').value = '';
    document.getElementById('newPassword').value = '';
    document.getElementById('confirmPassword').value = '';

    showToast("Password updated! Download data.js to make it permanent.", "success");
  });

  // 11. Toast Notifications Helper
  const showToast = (message, type = "success") => {
    const toast = document.getElementById('toast-notify');
    const toastText = document.getElementById('toast-text');
    const toastIcon = toast.querySelector('i');

    toastText.textContent = message;
    toast.className = 'toast';
    
    if (type === "success") {
      toast.classList.add('success');
      toastIcon.className = 'fa-solid fa-circle-check';
    } else {
      toast.classList.add('error');
      toastIcon.className = 'fa-solid fa-circle-xmark';
    }

    toast.classList.add('show');
    
    setTimeout(() => {
      toast.classList.remove('show');
    }, 4000);
  };

  // 12. Add New Video Handler — uploads to Cloudinary OR adds from /videos/ folder
  const addVideoBtn = document.getElementById('add-video-btn');
  if (addVideoBtn) {
    addVideoBtn.addEventListener('click', async () => {
      let title    = document.getElementById('newVideoTitle').value.trim();
      const filename = document.getElementById('newVideoFilename').value.trim();

      // Must have either a selected file OR a typed server filename
      if (!selectedVideoFile && !filename) {
        showToast('Please select a video file to upload OR type a filename from the /videos/ folder.', 'error');
        return;
      }

      if (!title) title = selectedVideoFileName
        ? selectedVideoFileName.replace(/\.[^/.]+$/, '')
        : (filename ? filename.replace(/\.[^/.]+$/, '') : 'Event Video');

      const vidId = 'vid_' + Date.now();
      let finalFilename = '';

      const progressDiv = document.getElementById('videoUploadProgress');
      const bar         = document.getElementById('videoUploadBar');
      const pctText     = document.getElementById('videoUploadPct');
      const statusText  = document.getElementById('videoUploadStatusText');

      const resetProgress = () => {
        if (progressDiv) progressDiv.style.display = 'none';
        if (bar) { bar.style.width = '0%'; bar.style.background = ''; }
        addVideoBtn.disabled = false;
        addVideoBtn.innerHTML = '<i class="fa-solid fa-circle-plus"></i> Add to Catalog';
      };

      if (selectedVideoFile) {
        // ── File selected → upload to Cloudinary ────────────
        if (typeof PreethiStorage !== 'undefined' && PreethiStorage.isReady()) {
          addVideoBtn.disabled = true;
          addVideoBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading...';
          if (progressDiv) progressDiv.style.display = 'block';
          if (statusText) statusText.textContent = `Uploading ${selectedVideoFileName}...`;

          try {
            finalFilename = await PreethiStorage.uploadFile(selectedVideoFile, 'videos/', pct => {
              if (bar) bar.style.width = pct + '%';
              if (pctText) pctText.textContent = pct + '%';
            });
            if (bar) { bar.style.width = '100%'; bar.style.background = '#4caf50'; }
            if (statusText) statusText.textContent = '\u2705 Upload complete!';
          } catch (err) {
            resetProgress();
            showToast('\u26a0\ufe0f Upload failed: ' + (err.message || err), 'error');
            return;
          }
        } else {
          // Cloudinary not ready → fallback to IndexedDB (local only)
          try {
            await PreethiVideoDB.saveBlob(vidId, selectedVideoFile);
            finalFilename = 'idb:' + vidId;
            showToast('\u26a0\ufe0f Video saved locally only (Cloudinary not ready).', 'error');
          } catch (idbErr) {
            showToast('\u26a0\ufe0f Could not store video. Try a smaller file.', 'error');
            return;
          }
        }
      } else if (filename) {
        // ── No file selected → use server path directly ──────
        // The file must already exist in the /videos/ folder on the server.
        finalFilename = filename; // stored as plain filename; app.js will prefix 'videos/'
      }

      const newVid = { id: vidId, filename: finalFilename, title, visible: true };
      siteData.videos = siteData.videos || [];
      siteData.videos.push(newVid);

      try { await persistData(siteData); } catch (e) { console.warn('Save failed:', e); }

      // Reset form
      document.getElementById('newVideoTitle').value = '';
      document.getElementById('newVideoFilename').value = '';
      if (videoPreviewContainer) videoPreviewContainer.innerHTML = '';
      setTimeout(resetProgress, 2000);
      selectedVideoFile = null;
      selectedVideoDataUrl = null;
      selectedVideoFileName = null;
      const labelEl = document.getElementById('videoUploadLabel');
      if (labelEl) labelEl.innerText = 'Tap to pick a video from your phone or laptop';
      if (videoFileInput) videoFileInput.value = '';

      populateForms(siteData);
      const isCloudUpload = finalFilename && finalFilename.startsWith('https://');
      showToast(
        isCloudUpload
          ? '\u2705 Video uploaded to cloud! Visible on website now.'
          : '\u2705 Video added to catalog from /videos/ folder.',
        'success'
      );

    });
  }

  // 13. Add New Photo Handler — uploads to Firebase Storage
  const addPhotoBtn = document.getElementById('add-photo-btn');
  if (addPhotoBtn) {
    addPhotoBtn.addEventListener('click', async () => {
      let title = document.getElementById('newPhotoTitle').value.trim();
      if (!title && selectedPhotoFiles.length === 0 && selectedPhotosBase64.length === 0) {
        showToast('Please select at least one image file.', 'error');
        return;
      }
      if (!title) title = 'Catering Showcase';

      siteData.photos = siteData.photos || [];

      const progressDiv = document.getElementById('photoUploadProgress');
      const bar         = document.getElementById('photoUploadBar');
      const pctText     = document.getElementById('photoUploadPct');
      const statusText  = document.getElementById('photoUploadStatusText');

      const resetProgress = () => {
        setTimeout(() => { if (progressDiv) progressDiv.style.display = 'none'; }, 2000);
        addPhotoBtn.disabled = false;
        addPhotoBtn.innerHTML = 'Upload & Add to Gallery';
      };

      if (selectedPhotoFiles.length > 0 && typeof PreethiStorage !== 'undefined' && PreethiStorage.isReady()) {
        // ── Firebase Storage Upload ──────────────────────────
        addPhotoBtn.disabled = true;
        addPhotoBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading...';
        if (progressDiv) progressDiv.style.display = 'block';
        if (bar) { bar.style.width = '0%'; bar.style.background = ''; }

        try {
          for (let i = 0; i < selectedPhotoFiles.length; i++) {
            const file = selectedPhotoFiles[i];
            const photoTitle = title + (selectedPhotoFiles.length > 1 ? ' ' + (i + 1) : '');
            if (statusText) statusText.textContent = `Uploading ${i + 1}/${selectedPhotoFiles.length}: ${file.name}`;

            const url = await PreethiStorage.uploadFile(file, 'photos/', pct => {
              const overall = Math.round(((i + pct / 100) / selectedPhotoFiles.length) * 100);
              if (bar) bar.style.width = overall + '%';
              if (pctText) pctText.textContent = overall + '%';
            });

            siteData.photos.push({
              id: 'photo_' + Date.now() + '_' + i,
              filename: url,
              title: photoTitle,
              visible: true
            });
          }
          if (bar) { bar.style.width = '100%'; bar.style.background = '#4caf50'; }
          if (statusText) statusText.textContent = '\u2705 All photos uploaded!';
        } catch (err) {
          resetProgress();
          showToast('\u26a0\ufe0f Upload failed: ' + (err.message || err), 'error');
          return;
        } finally {
          resetProgress();
        }
        selectedPhotoFiles = [];

      } else if (selectedPhotosBase64.length > 0) {
        // Fallback: base64 (local only)
        selectedPhotosBase64.forEach((p, idx) => {
          siteData.photos.push({
            id: 'photo_' + Date.now() + '_' + idx,
            filename: p.base64,
            title: title + (selectedPhotosBase64.length > 1 ? ' ' + (idx + 1) : ''),
            visible: true
          });
        });
        selectedPhotosBase64 = [];
        showToast('\u26a0\ufe0f Photo saved locally only. Enable Firebase Storage to sync to all visitors.', 'error');
      }

      await persistData(siteData);
      document.getElementById('newPhotoTitle').value = '';
      if (photoPreviewContainer) photoPreviewContainer.innerHTML = '';
      const pLbl = document.getElementById('photoUploadLabel');
      if (pLbl) pLbl.innerText = 'Tap to select photos from your phone or laptop';
      if (photoFileInput) photoFileInput.value = '';
      populateForms(siteData);
      showToast('\u2705 Photo(s) added! Visible on website now.', 'success');
    });
  }

  // Add New Event Handler
  const addEventBtn = document.getElementById('add-event-btn');
  if (addEventBtn) {
    addEventBtn.addEventListener('click', async () => {
      const date = document.getElementById('newEventDate').value;
      const title = document.getElementById('newEventTitle').value.trim();
      const venue = document.getElementById('newEventVenue').value.trim();
      const status = document.getElementById('newEventStatus').value;
      
      if (!date || !title || !venue) {
        showToast('Please fill all fields (Date, Occasion, Venue).', 'error');
        return;
      }
      
      siteData.events = siteData.events || [];
      siteData.events.push({ id: 'evt_' + Date.now(), date, title, venue, status, visible: true });
      await persistData(siteData);
      document.getElementById('newEventDate').value = '';
      document.getElementById('newEventTitle').value = '';
      document.getElementById('newEventVenue').value = '';
      populateForms(siteData);
      showToast('Event added successfully!', 'success');
    });
  }

  // 14. Delete listeners — clean up Firebase Storage AND IndexedDB when deleting
  function setupVideoDeleteListeners() {
    document.querySelectorAll('.delete-video-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const id  = btn.getAttribute('data-id');
        const vid = (siteData.videos || []).find(v => v.id === id);
        if (vid) {
          if (PreethiVideoDB.isIdbRef(vid.filename)) {
            // Local IndexedDB blob
            PreethiVideoDB.deleteBlob(PreethiVideoDB.getKey(vid.filename)).catch(() => {});
          } else if (typeof PreethiStorage !== 'undefined' && PreethiStorage.isStorageUrl(vid.filename)) {
            // Firebase Storage file — delete from cloud
            PreethiStorage.deleteFileByUrl(vid.filename).catch(() => {});
          }
        }
        siteData.videos = (siteData.videos || []).filter(v => v.id !== id);
        await persistData(siteData);
        populateForms(siteData);
        showToast('Video removed permanently.', 'success');
      });
    });
  }

  function setupPhotoDeleteListeners() {
    document.querySelectorAll('.delete-photo-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const id    = btn.getAttribute('data-id');
        const photo = (siteData.photos || []).find(p => p.id === id);
        if (photo && typeof PreethiStorage !== 'undefined' && PreethiStorage.isStorageUrl(photo.filename)) {
          // Delete the image from Firebase Storage
          PreethiStorage.deleteFileByUrl(photo.filename).catch(() => {});
        }
        siteData.photos = (siteData.photos || []).filter(p => p.id !== id);
        await persistData(siteData);
        populateForms(siteData);
        showToast('Photo removed permanently.', 'success');
      });
    });
  }

  function setupEventDeleteListeners() {
    document.querySelectorAll('.delete-event-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        const id = btn.getAttribute('data-id');
        siteData.events = (siteData.events || []).filter(evt => evt.id !== id);
        await persistData(siteData);
        populateForms(siteData);
        showToast('Event removed permanently.', 'success');
      });
    });
  }

  // File Upload Handlers
  let selectedPhotosBase64 = [];  // Fallback: base64 for non-Storage uploads
  let selectedPhotoFiles   = [];  // Raw File objects for Firebase Storage upload
  let selectedVideoFile     = null;
  let selectedVideoDataUrl  = null;
  let selectedVideoFileName = null;

  const videoFileInput = document.getElementById('videoFileInput');
  const videoPreviewContainer = document.getElementById('videoPreviewContainer');
  const newVideoFilename = document.getElementById('newVideoFilename');
  const newVideoTitle    = document.getElementById('newVideoTitle');

  if (videoFileInput) {
    videoFileInput.addEventListener('change', function() {
      const file = this.files[0];
      if (!file) return;

      selectedVideoFile     = file;
      selectedVideoFileName = file.name;

      if (newVideoFilename) newVideoFilename.value = file.name;
      if (newVideoTitle && !newVideoTitle.value.trim()) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        newVideoTitle.value = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
      }

      const labelEl = document.getElementById('videoUploadLabel');
      if (labelEl) labelEl.innerText = '✓ ' + file.name;

      // Create a temporary object URL for instant preview — NO base64, no memory spike
      if (selectedVideoDataUrl) URL.revokeObjectURL(selectedVideoDataUrl);
      selectedVideoDataUrl = URL.createObjectURL(file);

      if (videoPreviewContainer) {
        videoPreviewContainer.innerHTML = '';
        const previewWrap = document.createElement('div');
        previewWrap.style.cssText = 'background:#000;border-radius:8px;overflow:hidden;border:1px solid rgba(212,168,67,0.3);margin-top:0.6rem;';
        const vid = document.createElement('video');
        vid.src      = selectedVideoDataUrl;
        vid.controls = true;
        vid.muted    = true;
        vid.preload  = 'metadata';
        vid.playsinline = true;
        vid.style.cssText = 'width:100%;max-height:220px;display:block;';
        const info = document.createElement('div');
        info.style.cssText = 'padding:0.6rem 0.9rem;font-size:0.82rem;color:rgba(255,255,255,0.7);display:flex;justify-content:space-between;align-items:center;';
        info.innerHTML = '<span><i class="fa-solid fa-circle-check" style="color:#4caf50;margin-right:6px;"></i>Ready — click "Add Video to Catalog"</span><span>' + (file.size / (1024*1024)).toFixed(1) + ' MB</span>';
        previewWrap.appendChild(vid);
        previewWrap.appendChild(info);
        videoPreviewContainer.appendChild(previewWrap);
      }
    });
  }

  const photoFileInput = document.getElementById('photoFileInput');
  const photoPreviewContainer = document.getElementById('photoPreviewContainer');
  const newPhotoFilename = document.getElementById('newPhotoFilename');

  if (photoFileInput) {
    photoFileInput.addEventListener('change', function() {
      if (photoPreviewContainer) photoPreviewContainer.innerHTML = '';
      selectedPhotosBase64 = [];
      selectedPhotoFiles   = Array.from(this.files); // store raw Files for Storage upload

      selectedPhotoFiles.forEach((file, index) => {
        if (file.size > 20 * 1024 * 1024) {
          showToast('Warning: ' + file.name + ' is larger than 20MB — upload may be slow.', 'error');
        }
        // Object URL for instant preview (no base64 overhead)
        const previewUrl = URL.createObjectURL(file);
        if (photoPreviewContainer) {
          photoPreviewContainer.innerHTML += `<div class="file-preview-item"><img src="${previewUrl}" style="width: 100%; height: 100px; object-fit: cover; border-radius: 4px;"></div>`;
        }
        // Also build base64 as fallback in case Storage isn't ready
        const reader = new FileReader();
        reader.onload = function(e) {
          selectedPhotosBase64.push({ base64: e.target.result, name: file.name });
        };
        reader.readAsDataURL(file);
      });

      const pLbl = document.getElementById('photoUploadLabel');
      if (pLbl) {
        pLbl.innerText = this.files.length === 1
          ? this.files[0].name
          : this.files.length + ' photos selected';
      }
    });
  }

  // Run Auth Check on startup
  checkAuth();
});

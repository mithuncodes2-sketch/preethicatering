// Preethi Catering - Application Frontend Logic

document.addEventListener('DOMContentLoaded', () => {
  // ── Helper: merge stored data with freshData fallbacks ──────────────
  function mergeData(stored, freshData) {
    return {
      ownerName:          stored.ownerName          !== undefined ? stored.ownerName          : freshData.ownerName,
      ownerDegree:        stored.ownerDegree        !== undefined ? stored.ownerDegree        : freshData.ownerDegree,
      college:            stored.college            !== undefined ? stored.college            : freshData.college,
      experienceFood:     stored.experienceFood     !== undefined ? stored.experienceFood     : freshData.experienceFood,
      experienceCatering: stored.experienceCatering !== undefined ? stored.experienceCatering : freshData.experienceCatering,
      teamCapacity:       stored.teamCapacity       !== undefined ? stored.teamCapacity       : freshData.teamCapacity,
      teamDescription:    stored.teamDescription    !== undefined ? stored.teamDescription    : freshData.teamDescription,
      whyChooseUs:        stored.whyChooseUs        !== undefined ? stored.whyChooseUs        : freshData.whyChooseUs,
      contactPhone:       stored.contactPhone       !== undefined ? stored.contactPhone       : freshData.contactPhone,
      whatsappPhone:      stored.whatsappPhone      !== undefined ? stored.whatsappPhone      : freshData.whatsappPhone,
      instagramId:        stored.instagramId        !== undefined ? stored.instagramId        : freshData.instagramId,
      fssaiNumber:        stored.fssaiNumber        !== undefined ? stored.fssaiNumber        : freshData.fssaiNumber,
      address:            stored.address            !== undefined ? stored.address            : freshData.address,
      passwordHash:       stored.passwordHash       !== undefined ? stored.passwordHash       : freshData.passwordHash,
      videos:       Array.isArray(stored.videos)  ? stored.videos  : (freshData.videos  || []),
      photos:       Array.isArray(stored.photos)  ? stored.photos  : (freshData.photos  || []),
      events:       Array.isArray(stored.events)  ? stored.events  : (freshData.events  || []),
      upcomingEvent: stored.upcomingEvent !== undefined ? stored.upcomingEvent : (freshData.upcomingEvent || { date: '', description: 'NONE' }),
      menu: (stored.menu && typeof stored.menu === 'object' && Object.keys(stored.menu).length > 0)
            ? stored.menu : freshData.menu
    };
  }

  // 1. Initial Load Data (Synchronous local first)
  let siteData = null;
  const freshData = SITE_DATA; // always available from data.js

  const storedRaw = localStorage.getItem('PREETHI_CATERING_DATA');
  if (storedRaw) {
    try {
      siteData = mergeData(JSON.parse(storedRaw), freshData);
    } catch (e) {
      console.error('[App] localStorage parse error:', e);
    }
  }

  if (!siteData) {
    siteData = Object.assign({}, freshData);
    if (!siteData.upcomingEvent) siteData.upcomingEvent = { date: '', description: 'NONE' };
    if (!siteData.events)  siteData.events  = [];
    if (!siteData.photos)  siteData.photos  = [];
    try { localStorage.setItem('PREETHI_CATERING_DATA', JSON.stringify(siteData)); } catch(e) {}
  }

  // ── Hide loading overlay ──────────────────────────────────
  const overlay = document.getElementById('fb-loading-overlay');
  if (overlay) {
    overlay.classList.add('hide');
    setTimeout(() => { overlay.style.display = 'none'; }, 400);
  }

  // 2. Render Page Content dynamically
  renderPageContent(siteData);

  // ── Non-blocking background Firebase Sync ─────────────────
  if (typeof PreethiFirebase !== 'undefined') {
    PreethiFirebase.init().then(connected => {
      if (connected) {
        PreethiFirebase.loadFromCloud().then(cloudData => {
          if (cloudData) {
            siteData = mergeData(cloudData, freshData);
            renderPageContent(siteData);
            try { localStorage.setItem('PREETHI_CATERING_DATA', JSON.stringify(siteData)); } catch(e) {}
            console.log('[App] Data updated from Firebase ☁️');
          }
        }).catch(err => console.warn('[App] Cloud load error:', err));

        PreethiFirebase.listenForChanges((cloudData) => {
          const updated = mergeData(cloudData, freshData);
          renderPageContent(updated);
          try { localStorage.setItem('PREETHI_CATERING_DATA', JSON.stringify(updated)); } catch(e) {}
        });
      }
    }).catch(err => console.warn('[App] Firebase init error:', err));
  }

  // 3. Header Scroll Effect
  const header = document.getElementById('header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // 4. Mobile Menu Toggle
  const mobileToggle = document.getElementById('mobile-toggle');
  const navMenu = document.getElementById('nav-menu');
  mobileToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    const icon = mobileToggle.querySelector('i');
    if (navMenu.classList.contains('active')) {
      icon.className = 'fa-solid fa-xmark';
    } else {
      icon.className = 'fa-solid fa-bars';
    }
  });

  // Close menu when link is clicked
  const navLinks = navMenu.querySelectorAll('a');
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navMenu.classList.remove('active');
      mobileToggle.querySelector('i').className = 'fa-solid fa-bars';
    });
  });

  // 5. Custom Modal Video Player
  const videoModal = document.getElementById('video-modal');
  const modalPlayer = document.getElementById('modal-player');
  const modalClose = document.getElementById('modal-close');
  const modalTitle = document.getElementById('modal-title');
  const modalDesc = document.getElementById('modal-desc');

  // Close Modal
  const closeModal = () => {
    videoModal.classList.remove('active');
    modalPlayer.pause();
    modalPlayer.src = '';
  };

  modalClose.addEventListener('click', closeModal);
  videoModal.addEventListener('click', (e) => {
    if (e.target === videoModal) {
      closeModal();
    }
  });

  // Image Modal Close listeners
  const imageModal = document.getElementById('image-modal');
  const imageModalClose = document.getElementById('image-modal-close');
  const closeImageModal = () => {
    imageModal.classList.remove('active');
    document.getElementById('modal-image').src = '';
  };
  imageModalClose.addEventListener('click', closeImageModal);
  imageModal.addEventListener('click', (e) => {
    if (e.target === imageModal) {
      closeImageModal();
    }
  });

  // 6. Double Click on FSSAI License to open Admin Panel
  const fssaiBadgeBtn = document.getElementById('fssai-badge-btn');
  fssaiBadgeBtn.addEventListener('dblclick', () => {
    window.location.href = 'admin.html';
  });

  // Update Year in Footer
  document.getElementById('current-year').textContent = new Date().getFullYear();
});

// Populate all data fields dynamically
function renderPageContent(data) {
  // Parse stats for count-up animation
  const foodExpNum = data.experienceFood && data.experienceFood.match(/\d+/) ? parseInt(data.experienceFood.match(/\d+/)[0]) : 17;
  const cateringExpNum = data.experienceCatering && data.experienceCatering.match(/\d+/) ? parseInt(data.experienceCatering.match(/\d+/)[0]) : 10;
  
  const capMatch = data.teamCapacity ? data.teamCapacity.match(/[\d,]+/g) : null;
  const capacityNum = capMatch && capMatch.length > 1 ? parseInt(capMatch[1].replace(/,/g, '')) : 10000;

  // Initialize Animated Counters
  initCounterAnimations(foodExpNum, cateringExpNum, capacityNum);

  // About Owner Info
  if (document.getElementById('about-owner')) document.getElementById('about-owner').textContent = data.ownerName || '';
  if (document.getElementById('about-degree')) document.getElementById('about-degree').textContent = data.ownerDegree || '';
  if (document.getElementById('about-college')) document.getElementById('about-college').textContent = data.college || '';

  // About Bullet points
  if (document.getElementById('about-bullet-exp')) document.getElementById('about-bullet-exp').textContent = `${data.experienceFood || ''} in the food industry.`;
  if (document.getElementById('about-bullet-cat')) document.getElementById('about-bullet-cat').textContent = `${data.experienceCatering || ''} providing top-tier catering service.`;
  if (document.getElementById('about-bullet-team')) document.getElementById('about-bullet-team').textContent = data.teamDescription || '';
  
  // Why Choose Us Info
  if (document.getElementById('why-team-desc')) document.getElementById('why-team-desc').textContent = data.teamDescription || '';
  if (document.getElementById('why-price-desc')) document.getElementById('why-price-desc').textContent = data.whyChooseUs || '';

  // Footer Contacts
  const footerPhone = document.getElementById('footer-phone');
  if (footerPhone) {
    footerPhone.textContent = `+91 ${data.contactPhone || ''}`;
    footerPhone.href = `tel:+91${(data.contactPhone || '').replace(/\s+/g, '')}`;
  }
  if (document.getElementById('footer-whatsapp')) document.getElementById('footer-whatsapp').textContent = `+91 ${data.whatsappPhone || ''}`;
  if (document.getElementById('footer-instagram')) document.getElementById('footer-instagram').textContent = data.instagramId || '';
  if (document.getElementById('footer-address')) document.getElementById('footer-address').textContent = data.address || '';
  if (document.getElementById('footer-fssai')) document.getElementById('footer-fssai').textContent = data.fssaiNumber || '';

  // ── Build Video Gallery ──────────────────────────────────────────────────
  const videoGrid = document.getElementById('video-grid');
  if (videoGrid) {
    videoGrid.innerHTML = '';
    const visibleVideos = (data.videos || []).filter(v => v.visible);
    
    if (visibleVideos.length === 0) {
      videoGrid.innerHTML = '<div style="grid-column: span 3; text-align: center; color: var(--text-gray); padding: 3rem;"><i class="fa-regular fa-video-slash" style="font-size:2rem;margin-bottom:1rem;display:block;"></i>No videos set to visible by the administrator.</div>';
    } else {
      visibleVideos.forEach(vid => {
        const card = document.createElement('div');
        card.className = 'video-card';

        const isIdb    = typeof PreethiVideoDB !== 'undefined' && PreethiVideoDB.isIdbRef(vid.filename);
        const isBase64 = !isIdb && vid.filename && vid.filename.startsWith('data:');
        const isCloud  = !isIdb && !isBase64 && vid.filename && vid.filename.startsWith('https://');
        // Cloud URLs used directly; server files prefixed with 'videos/'; idb resolved async
        const initialSrc = isIdb ? '' : (isBase64 ? vid.filename : (isCloud ? vid.filename : `videos/${vid.filename}`));

        card.innerHTML = `
          <div class="video-thumbnail-container">
            <video class="video-element-preview" preload="metadata" muted loop playsinline src="${initialSrc}"></video>
            <div class="video-overlay-btn">
              <i class="fa-solid fa-play"></i>
            </div>
          </div>
          <div class="video-info">
            <span class="video-tag">Live Event</span>
            <h3 class="video-title" title="${vid.title}">${vid.title}</h3>
          </div>
        `;

        const previewVideo = card.querySelector('.video-element-preview');
        const overlayBtn   = card.querySelector('.video-overlay-btn');

        // Resolve IndexedDB blob URL asynchronously (no lag — blob URLs are native)
        let resolvedSrc = initialSrc;
        const resolveAndBind = async () => {
          if (isIdb) {
            try {
              const objUrl = await PreethiVideoDB.createObjectURL(PreethiVideoDB.getKey(vid.filename));
              if (objUrl) {
                resolvedSrc = objUrl;
                previewVideo.src = objUrl;
                previewVideo.load();
              }
            } catch (e) { /* silent */ }
          }
        };
        resolveAndBind();

        card.addEventListener('mouseenter', () => {
          overlayBtn.style.opacity = '0';
          const playPromise = previewVideo.play();
          if (playPromise !== undefined) playPromise.catch(() => {});
        });
        card.addEventListener('mouseleave', () => {
          overlayBtn.style.opacity = '1';
          previewVideo.pause();
          previewVideo.currentTime = 0;
        });

        // Click triggers Video Modal
        card.addEventListener('click', (e) => {
          e.stopPropagation();
          const modal  = document.getElementById('video-modal');
          const player = document.getElementById('modal-player');
          const mTitle = document.getElementById('modal-title');
          const mDesc  = document.getElementById('modal-desc');
          previewVideo.pause();
          previewVideo.currentTime = 0;
          overlayBtn.style.opacity = '1';
          player.pause();
          player.src = resolvedSrc;
          player.load();
          mTitle.textContent = vid.title;
          mDesc.textContent  = `Preethi Catering — Managed by ${data.ownerName || 'C. Praveen Kumar'}`;
          modal.classList.add('active');
          setTimeout(() => { player.play().catch(() => {}); }, 350);
        });

        videoGrid.appendChild(card);
        if (!isIdb) previewVideo.load();
      });

    }
  }

  // ── Build Photo Gallery Grid ──────────────────────────────────────────────
  const photoGrid = document.getElementById('photo-grid');
  if (photoGrid) {
    photoGrid.innerHTML = '';
    const visiblePhotos = (data.photos || []).filter(p => p.visible);
    
    if (visiblePhotos.length === 0) {
      photoGrid.innerHTML = '<div style="grid-column: span 3; text-align: center; color: var(--text-gray); padding: 3rem;"><i class="fa-regular fa-image" style="font-size:2rem;margin-bottom:1rem;display:block;"></i>No photos set to visible by the administrator.</div>';
    } else {
      visiblePhotos.forEach(photo => {
        const card = document.createElement('div');
        card.className = 'video-card';
        card.innerHTML = `
          <div class="video-thumbnail-container" style="height: 220px;">
            <img src="${photo.filename}" alt="${photo.title}" class="video-element-preview" style="opacity: 0.85; width: 100%; height: 100%; object-fit: cover;">
            <div class="video-overlay-btn">
              <i class="fa-solid fa-magnifying-glass-plus"></i>
            </div>
          </div>
          <div class="video-info">
            <span class="video-tag">Showcase</span>
            <h3 class="video-title" title="${photo.title}">${photo.title}</h3>
          </div>
        `;

        card.addEventListener('click', () => {
          const modal = document.getElementById('image-modal');
          const modalImg = document.getElementById('modal-image');
          const mTitle = document.getElementById('image-modal-title');
          const mDesc = document.getElementById('image-modal-desc');
          modalImg.src = photo.filename;
          mTitle.textContent = photo.title;
          mDesc.textContent = `Preethi Catering - Culinary Excellence`;
          modal.classList.add('active');
        });

        photoGrid.appendChild(card);
      });
    }
  }

  // ── Initialize Menu Explorer ──────────────────────────────────────────────
  initMenuExplorer(data.menu);

  // ── Initialize Events sections ────────────────────────────────────────────
  renderUpcomingEvents(data.events);
  renderFeaturedUpcomingEvent(data.upcomingEvent);

  // ── Init scroll reveal observers ─────────────────────────────────────────
  const revealElements = document.querySelectorAll('.reveal');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('reveal-active');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05 });
  revealElements.forEach(el => revealObserver.observe(el));
}

// Stats count-up animation function
function initCounterAnimations(foodExpTarget, cateringExpTarget, capacityTarget) {
  const animateValue = (obj, start, end, duration, suffix = "") => {
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3);
      const value = Math.floor(easeProgress * (end - start) + start);
      obj.textContent = value.toLocaleString() + suffix;
      if (progress < 1) {
        window.requestAnimationFrame(step);
      } else {
        obj.textContent = end.toLocaleString() + suffix;
      }
    };
    window.requestAnimationFrame(step);
  };

  const startAnimation = () => {
    const foodEl = document.getElementById('stat-food-exp');
    const catEl = document.getElementById('stat-catering-exp');
    const capEl = document.getElementById('stat-capacity');
    
    if (foodEl) animateValue(foodEl, 0, foodExpTarget, 1800, "+");
    if (catEl) animateValue(catEl, 0, cateringExpTarget, 1800, "+");
    if (capEl) animateValue(capEl, 0, capacityTarget, 2200, " pax");
  };

  const target = document.querySelector('.stats-bar-section');
  if (target) {
    let animated = false;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !animated) {
          animated = true;
          startAnimation();
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05 });
    observer.observe(target);
  } else {
    startAnimation();
  }
}

// Interactive Menu Explorer Logic
function initMenuExplorer(menu) {
  const categoriesContainer = document.getElementById('menu-categories-container');
  const dishesContainer = document.getElementById('menu-dishes-container');
  const categoryTitle = document.getElementById('selected-category-title');
  const categoryCount = document.getElementById('selected-category-count');
  const searchInput = document.getElementById('menu-search-input');

  // Guard: DOM elements must exist
  if (!categoriesContainer || !dishesContainer || !categoryTitle || !categoryCount) {
    console.warn('Menu Explorer: required DOM elements not found.');
    return;
  }

  // Guard: menu data must exist and have categories
  if (!menu || typeof menu !== 'object' || Object.keys(menu).length === 0) {
    console.error('Menu Explorer: menu data is empty or missing!', menu);
    dishesContainer.innerHTML = '<div style="color:#c59b27;padding:2rem;text-align:center;">Menu data not loaded. Please refresh the page.</div>';
    return;
  }

  const categories = Object.keys(menu);
  let activeCategory = categories[0];

  // ── Render a list of dish items ──────────────────────────────────────────
  const renderDishes = (dishList, label) => {
    dishesContainer.innerHTML = '';
    if (!dishList || dishList.length === 0) {
      dishesContainer.innerHTML = `<div style="grid-column:1/-1;color:rgba(255,255,255,0.4);padding:2rem;text-align:center;font-size:0.95rem;">${label || 'No items found.'}</div>`;
      return;
    }
    const frag = document.createDocumentFragment();
    dishList.forEach(dish => {
      const item = document.createElement('div');
      item.className = 'menu-dish-item';
      const bullet = document.createElement('div');
      bullet.className = 'dish-bullet';
      bullet.innerHTML = '<i class="fa-solid fa-circle-dot"></i>';
      const name = document.createElement('div');
      name.className = 'dish-name';
      name.textContent = dish;
      item.appendChild(bullet);
      item.appendChild(name);
      frag.appendChild(item);
    });
    dishesContainer.appendChild(frag);
  };

  // ── Render the category sidebar buttons ─────────────────────────────────
  const renderCategories = () => {
    categoriesContainer.innerHTML = '';
    const frag = document.createDocumentFragment();
    categories.forEach(cat => {
      const count = (menu[cat] || []).length;
      const btn = document.createElement('button');
      btn.className = 'menu-cat-btn' + (cat === activeCategory ? ' active' : '');
      btn.setAttribute('data-cat', cat);

      const nameSpan = document.createElement('span');
      nameSpan.className = 'cat-label';
      nameSpan.textContent = cat;

      const countSpan = document.createElement('span');
      countSpan.className = 'cat-count';
      countSpan.textContent = `(${count})`;

      btn.appendChild(nameSpan);
      btn.appendChild(countSpan);

      btn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        activeCategory = cat;
        categoriesContainer.querySelectorAll('.menu-cat-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        categoryTitle.textContent = cat;
        categoryCount.textContent = `${count} item${count !== 1 ? 's' : ''}`;
        renderDishes(menu[cat] || []);
      });

      frag.appendChild(btn);
    });
    categoriesContainer.appendChild(frag);
  };

  // ── Initial render ───────────────────────────────────────────────────────
  renderCategories();
  const initCount = (menu[activeCategory] || []).length;
  categoryTitle.textContent = activeCategory;
  categoryCount.textContent = `${initCount} item${initCount !== 1 ? 's' : ''}`;
  renderDishes(menu[activeCategory] || []);

  // ── Search Logic ─────────────────────────────────────────────────────────
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const query = searchInput.value.trim();
      const queryLower = query.toLowerCase();

      if (!query) {
        categoriesContainer.querySelectorAll('.menu-cat-btn').forEach(b => {
          b.classList.toggle('active', b.getAttribute('data-cat') === activeCategory);
        });
        const count = (menu[activeCategory] || []).length;
        categoryTitle.textContent = activeCategory;
        categoryCount.textContent = `${count} item${count !== 1 ? 's' : ''}`;
        renderDishes(menu[activeCategory] || []);
        return;
      }

      categoriesContainer.querySelectorAll('.menu-cat-btn').forEach(b => b.classList.remove('active'));

      const results = [];
      categories.forEach(cat => {
        (menu[cat] || []).forEach(dish => {
          if (dish.toLowerCase().includes(queryLower)) results.push(dish);
        });
      });

      categoryTitle.textContent = `Results for "${query}"`;
      categoryCount.textContent = `${results.length} match${results.length !== 1 ? 'es' : ''}`;
      renderDishes(results, `No dishes match "${query}". Try a different term.`);
    });
  }
}

// Render Upcoming Events Calendar Cards
function renderUpcomingEvents(events) {
  const eventsGrid = document.getElementById('upcoming-events-grid');
  if (!eventsGrid) return;
  
  eventsGrid.innerHTML = '';

  const visibleEvents = (events || []).filter(e => e.visible);

  if (visibleEvents.length === 0) {
    eventsGrid.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; color: var(--text-gray); padding: 3rem; background: rgba(255,255,255,0.01); border-radius: 8px; border: 1px dashed rgba(255,255,255,0.05);">
        <i class="fa-regular fa-calendar-xmark" style="font-size: 2.5rem; color: var(--gold); margin-bottom: 1rem; display: block;"></i>
        <h3 style="font-family: var(--font-heading); color: var(--text-light); margin-bottom: 0.5rem; font-size: 1.3rem;">No Scheduled Events Listed</h3>
        <p style="font-size: 0.9rem; max-width: 400px; margin: 0 auto;">We are currently booking dates for the upcoming wedding and festival seasons. Contact us today to check availability for your special occasion!</p>
      </div>
    `;
    return;
  }

  // Sort events chronologically by date
  visibleEvents.sort((a, b) => new Date(a.date) - new Date(b.date));

  visibleEvents.forEach(evt => {
    let day = "00", month = "MMM", year = "2026";
    
    const dateObj = new Date(evt.date);
    if (!isNaN(dateObj.getTime())) {
      day = (dateObj.getDate()).toString().padStart(2, '0');
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      month = months[dateObj.getMonth()].toUpperCase();
      year = dateObj.getFullYear();
    } else {
      const parts = (evt.date || '').split('-');
      if (parts.length === 3) {
        year = parts[0]; day = parts[2];
        const mIdx = parseInt(parts[1], 10) - 1;
        const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
        month = months[mIdx] ? months[mIdx].toUpperCase() : "MMM";
      }
    }

    const card = document.createElement('div');
    card.className = 'event-card';
    card.innerHTML = `
      <div class="event-card-header">
        <div class="event-calendar-badge">
          <div class="event-calendar-month">${month}</div>
          <div class="event-calendar-day">${day}</div>
          <div class="event-calendar-year">${year}</div>
        </div>
        <div class="event-card-title-group">
          <h3>${evt.title}</h3>
          <span class="event-type-badge">${evt.status || 'Booked'}</span>
        </div>
      </div>
      <div class="event-card-body">
        <div class="event-detail-row">
          <i class="fa-solid fa-location-dot"></i>
          <span>${evt.venue}</span>
        </div>
        <div class="event-status-pill booked">
          <i class="fa-solid fa-circle"></i>
          <span>Fully Booked</span>
        </div>
      </div>
    `;
    
    eventsGrid.appendChild(card);
  });
}

// Render Featured Highlight Upcoming Event Card
function renderFeaturedUpcomingEvent(upcomingEvent) {
  const container = document.getElementById('special-upcoming-event-container');
  if (!container) return;

  container.innerHTML = '';

  const desc = (upcomingEvent && upcomingEvent.description) ? upcomingEvent.description.trim() : 'NONE';
  const dateStr = (upcomingEvent && upcomingEvent.date) ? upcomingEvent.date : '';

  if (!desc || desc.toUpperCase() === 'NONE') {
    container.innerHTML = `
      <div class="special-event-none">
        <i class="fa-regular fa-calendar-check" style="font-size: 2.5rem; color: var(--gold); margin-bottom: 1rem; display: block;"></i>
        <h3 style="font-family: var(--font-heading); color: var(--text-light); margin-bottom: 0.5rem; font-size: 1.3rem;">Featured Upcoming Event</h3>
        <p style="font-size: 1.4rem; font-weight: 700; color: var(--gold); margin: 0.8rem 0; letter-spacing: 1px;">NONE</p>
        <p style="font-size: 0.9rem; color: var(--text-gray); max-width: 400px; margin: 0 auto;">No featured public showcase scheduled at this moment. We are busy serving amazing food at booked weddings!</p>
      </div>
    `;
    return;
  }

  // Parse date nicely
  let formattedDate = dateStr;
  if (dateStr) {
    const dateObj = new Date(dateStr);
    if (!isNaN(dateObj.getTime())) {
      formattedDate = dateObj.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
    }
  }

  container.innerHTML = `
    <div class="special-event-card">
      <div class="special-event-date-badge">
        <i class="fa-solid fa-calendar-days" style="margin-right: 6px;"></i> ${formattedDate || 'Date to be Announced'}
      </div>
      <div class="special-event-desc">${desc}</div>
      <p style="color: var(--gold); font-weight: 500; font-size: 0.85rem; letter-spacing: 2px; text-transform: uppercase; margin-top: 1rem;">
        ★ Featured Upcoming Catering Showcase ★
      </p>
    </div>
  `;
}

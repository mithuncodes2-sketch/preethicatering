import re
import os

base_dir = r'c:\Users\MITHUN\OneDrive\Desktop\preethicaters'

# 1. Update style.css
css_path = os.path.join(base_dir, 'style.css')
with open(css_path, 'r', encoding='utf-8') as f:
    css = f.read()

# Font imports
css = re.sub(
    r"@import url\([^)]+\);",
    "@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600;1,700&family=Outfit:wght@300;400;500;600;700&display=swap');",
    css
)

# Colors and Fonts
css = re.sub(r'--primary: #[0-9a-fA-F]+;', '--primary: #7a0e28;', css)
css = re.sub(r'--gold: #[0-9a-fA-F]+;', '--gold: #d4a843;', css)
css = re.sub(r'--dark-bg: #[0-9a-fA-F]+;', '--dark-bg: #07070d;', css)
css = re.sub(r'--card-bg: [^;]+;', '--card-bg: rgba(14, 14, 22, 0.95);', css)
css = re.sub(r"--font-heading: '[^']+', [^;]+;", "--font-heading: 'Cormorant Garamond', Georgia, serif;", css)
css = re.sub(r"--font-body: '[^']+', [^;]+;", "--font-body: 'Outfit', sans-serif;", css)

# Add new variables
if '--surface:' not in css:
    css = css.replace('--glow: 0 0 15px rgba(197, 155, 39, 0.35);',
                      '--glow: 0 0 15px rgba(212, 168, 67, 0.35);\n  --surface: rgba(255,255,255,0.03);\n  --glow-crimson: 0 0 20px rgba(122,14,40,0.4);')

# New CSS classes at the end
new_css = """

/* NEW STYLES */

.section-title::after {
  content: '';
  display: block;
  width: 80px;
  height: 3px;
  background: linear-gradient(90deg, transparent, var(--gold), transparent);
  margin: 1rem auto 0;
  position: relative;
  overflow: hidden;
}
.section-title::after::before {
  content: '';
  position: absolute;
  top: 0; left: -100%; width: 50%; height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.8), transparent);
  animation: shimmer 2s infinite;
}
@keyframes shimmer {
  100% { left: 200%; }
}

.why-card {
  transition: var(--transition);
  background: var(--card-bg);
}
.why-card:hover {
  background: linear-gradient(180deg, var(--primary), transparent);
  transform: translateY(-8px);
  box-shadow: var(--glow-crimson);
}
.why-card:hover .why-icon {
  animation: pulse 1s infinite;
}
@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); }
}

.hero-centered {
  position: relative;
}
.hero-center-logo {
  position: relative;
}
.hero-center-logo::before {
  content: '';
  position: absolute;
  top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  width: 120%; height: 120%;
  border-radius: 50%;
  border: 2px solid var(--gold);
  animation: pulsingRing 2s infinite;
  opacity: 0;
}
@keyframes pulsingRing {
  0% { width: 100%; height: 100%; opacity: 0.8; }
  100% { width: 150%; height: 150%; opacity: 0; }
}

.stats-bar-section {
  background: linear-gradient(90deg, var(--dark-bg), var(--primary), var(--dark-bg));
}

.file-upload-area {
  border: 2px dashed var(--gold);
  padding: 2rem;
  text-align: center;
  border-radius: 8px;
  background: var(--surface);
  cursor: pointer;
  transition: var(--transition);
}
.file-upload-area:hover {
  background: rgba(212, 168, 67, 0.1);
  border-color: var(--gold-light);
}
.file-preview-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-top: 1rem;
}
.file-preview-item {
  border-radius: 4px;
  overflow: hidden;
  border: 1px solid var(--border-color);
}
.file-preview-item img, .file-preview-item video {
  width: 100%;
  height: 100px;
  object-fit: cover;
}

.admin-video-row {
  display: grid;
  grid-template-columns: 100px 2fr 2fr 1.5fr;
  gap: 1.5rem;
  align-items: center;
  padding: 1rem;
  border: 1px solid var(--surface);
  border-radius: 8px;
  margin-bottom: 1rem;
  background: var(--card-bg);
}

.tab-btn.active {
  border-left: 3px solid var(--gold);
  box-shadow: -5px 0 10px rgba(212, 168, 67, 0.2);
}

.btn-delete {
  background: var(--primary);
  color: #fff;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  cursor: pointer;
  transition: var(--transition);
}
.btn-delete:hover {
  background: #a01435;
  box-shadow: 0 0 10px rgba(122,14,40,0.6);
}

.menu-explorer-layout {
  display: grid;
  grid-template-columns: 250px 1fr;
  gap: 2rem;
}
.menu-categories-sidebar {
  max-height: 80vh;
  overflow-y: auto;
}
.menu-dishes-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
}

.mithun-credit {
  transition: var(--transition);
}
.mithun-credit:hover {
  color: var(--gold);
  text-decoration: underline;
}

/* Card hover lifts */
.about-card:hover, .why-card:hover, .gallery-card:hover, .event-card:hover, .menu-dish-item:hover {
  transform: translateY(-8px);
  box-shadow: var(--glow);
}
"""
css += new_css

with open(css_path, 'w', encoding='utf-8') as f:
    f.write(css)

# 2. Update admin.html
html_path = os.path.join(base_dir, 'admin.html')
with open(html_path, 'r', encoding='utf-8') as f:
    html = f.read()

# Replace Add Video Box
old_video_box = r'''<div class="admin-add-form">
                <h4 style="margin-bottom: 1rem; color: var(--gold);"><i class="fa-solid fa-plus"></i> Add New Video</h4>
                <div class="form-row" style="margin-bottom: 1rem;">
                  <div class="form-group" style="margin-bottom: 0;">
                    <label class="form-label" for="newVideoTitle">Video Title</label>
                    <input type="text" id="newVideoTitle" class="form-input" placeholder="e.g. Grand Marriage Banquet Setup" style="padding: 0.6rem 0.8rem;">
                  </div>
                  <div class="form-group" style="margin-bottom: 0;">
                    <label class="form-label" for="newVideoFilename">Video Filename (in /videos)</label>
                    <input type="text" id="newVideoFilename" class="form-input" placeholder="e.g. marriage_setup.mp4" style="padding: 0.6rem 0.8rem;">
                  </div>
                </div>
                <button type="button" class="btn btn-primary" id="add-video-btn" style="padding: 0.6rem 1.5rem; font-size: 0.85rem;">Add Video to Catalog</button>
              </div>'''
              
new_video_box = '''<div class="admin-add-form">
                <h4 style="margin-bottom: 1rem; color: var(--gold);"><i class="fa-solid fa-plus"></i> Add New Video</h4>
                <div class="file-upload-area" onclick="document.getElementById('videoFileInput').click()">
                  <i class="fa-solid fa-cloud-arrow-up" style="font-size: 2rem; color: var(--gold); margin-bottom: 1rem;"></i>
                  <p>Click to browse for .mp4 video file</p>
                  <input type="file" id="videoFileInput" accept="video/mp4,video/*" style="display: none;">
                </div>
                <div id="videoPreviewContainer" class="file-preview-grid"></div>
                <div class="form-row" style="margin-bottom: 1rem;">
                  <div class="form-group" style="margin-bottom: 0;">
                    <label class="form-label" for="newVideoTitle">Video Title</label>
                    <input type="text" id="newVideoTitle" class="form-input" placeholder="e.g. Grand Marriage Banquet Setup" style="padding: 0.6rem 0.8rem;">
                  </div>
                  <div class="form-group" style="margin-bottom: 0; display: none;">
                    <label class="form-label" for="newVideoFilename">Video Filename (in /videos)</label>
                    <input type="text" id="newVideoFilename" class="form-input" placeholder="e.g. marriage_setup.mp4" style="padding: 0.6rem 0.8rem;">
                  </div>
                </div>
                <button type="button" class="btn btn-primary" id="add-video-btn" style="padding: 0.6rem 1.5rem; font-size: 0.85rem;">Add Video to Catalog</button>
              </div>'''
html = html.replace(old_video_box, new_video_box)

# Replace Add Photo Box
old_photo_box = r'''<div class="admin-add-form">
                <h4 style="margin-bottom: 1rem; color: var(--gold);"><i class="fa-solid fa-plus"></i> Add New Photo</h4>
                <div class="form-row" style="margin-bottom: 1rem;">
                  <div class="form-group" style="margin-bottom: 0;">
                    <label class="form-label" for="newPhotoTitle">Photo Title</label>
                    <input type="text" id="newPhotoTitle" class="form-input" placeholder="e.g. High-end Buffet Decoration" style="padding: 0.6rem 0.8rem;">
                  </div>
                  <div class="form-group" style="margin-bottom: 0;">
                    <label class="form-label" for="newPhotoFilename">Photo Path/Filename</label>
                    <input type="text" id="newPhotoFilename" class="form-input" placeholder="e.g. images/setup_1.jpg" style="padding: 0.6rem 0.8rem;">
                  </div>
                </div>
                <button type="button" class="btn btn-primary" id="add-photo-btn" style="padding: 0.6rem 1.5rem; font-size: 0.85rem;">Add Photo to Gallery</button>
              </div>'''
              
new_photo_box = '''<div class="admin-add-form">
                <h4 style="margin-bottom: 1rem; color: var(--gold);"><i class="fa-solid fa-plus"></i> Add New Photo</h4>
                <div class="file-upload-area" onclick="document.getElementById('photoFileInput').click()">
                  <i class="fa-solid fa-cloud-arrow-up" style="font-size: 2rem; color: var(--gold); margin-bottom: 1rem;"></i>
                  <p>Click to browse for image file(s)</p>
                  <input type="file" id="photoFileInput" accept="image/*" multiple style="display: none;">
                </div>
                <div id="photoPreviewContainer" class="file-preview-grid"></div>
                <div class="form-row" style="margin-bottom: 1rem;">
                  <div class="form-group" style="margin-bottom: 0;">
                    <label class="form-label" for="newPhotoTitle">Photo Title</label>
                    <input type="text" id="newPhotoTitle" class="form-input" placeholder="e.g. High-end Buffet Decoration" style="padding: 0.6rem 0.8rem;">
                  </div>
                  <div class="form-group" style="margin-bottom: 0; display: none;">
                    <label class="form-label" for="newPhotoFilename">Photo Path/Filename</label>
                    <input type="text" id="newPhotoFilename" class="form-input" placeholder="e.g. images/setup_1.jpg" style="padding: 0.6rem 0.8rem;">
                  </div>
                </div>
                <button type="button" class="btn btn-primary" id="add-photo-btn" style="padding: 0.6rem 1.5rem; font-size: 0.85rem;">Add Photo to Gallery</button>
              </div>'''
html = html.replace(old_photo_box, new_photo_box)

with open(html_path, 'w', encoding='utf-8') as f:
    f.write(html)

# 3. Update admin.js
js_path = os.path.join(base_dir, 'admin.js')
with open(js_path, 'r', encoding='utf-8') as f:
    js = f.read()

# Add File Upload Handlers just before Check Auth
upload_js = '''
  // File Upload Handlers
  let selectedPhotosBase64 = [];
  
  const videoFileInput = document.getElementById('videoFileInput');
  const videoPreviewContainer = document.getElementById('videoPreviewContainer');
  const newVideoFilename = document.getElementById('newVideoFilename');
  
  if (videoFileInput) {
    videoFileInput.addEventListener('change', function() {
      const file = this.files[0];
      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          showToast("Warning: File size is larger than 5MB. This may cause storage issues.", "error");
        }
        const reader = new FileReader();
        reader.onload = function(e) {
          newVideoFilename.value = e.target.result;
          videoPreviewContainer.innerHTML = '<div class="file-preview-item"><video src="' + e.target.result + '" style="max-width: 100%; max-height: 100px;"></video></div>';
        };
        reader.readAsDataURL(file);
        this.parentElement.querySelector('p').innerText = file.name;
      }
    });
  }

  const photoFileInput = document.getElementById('photoFileInput');
  const photoPreviewContainer = document.getElementById('photoPreviewContainer');
  const newPhotoFilename = document.getElementById('newPhotoFilename');

  if (photoFileInput) {
    photoFileInput.addEventListener('change', function() {
      photoPreviewContainer.innerHTML = '';
      selectedPhotosBase64 = [];
      if (this.files.length > 0) {
        Array.from(this.files).forEach((file, index) => {
          if (file.size > 5 * 1024 * 1024) {
             showToast("Warning: File " + file.name + " is larger than 5MB.", "error");
          }
          const reader = new FileReader();
          reader.onload = function(e) {
            selectedPhotosBase64.push({ base64: e.target.result, name: file.name });
            if (index === 0) {
              newPhotoFilename.value = e.target.result;
            }
            photoPreviewContainer.innerHTML += '<div class="file-preview-item"><img src="' + e.target.result + '" style="width: 100%; height: 100px; object-fit: cover;"></div>';
          };
          reader.readAsDataURL(file);
        });
        if (this.files.length === 1) {
          this.parentElement.querySelector('p').innerText = this.files[0].name;
        } else {
          this.parentElement.querySelector('p').innerText = this.files.length + " files selected";
        }
      }
    });
  }
'''

# Replace Add Photo Handler to support multiple
old_add_photo_handler = r'''  // 13. Add New Photo Handler
  const addPhotoBtn = document.getElementById('add-photo-btn');
  if (addPhotoBtn) {
    addPhotoBtn.addEventListener('click', () => {
      const title = document.getElementById('newPhotoTitle').value.trim();
      const filename = document.getElementById('newPhotoFilename').value.trim();
      
      if (!title || !filename) {
        showToast("Please enter both title and filename.", "error");
        return;
      }
      
      const newPhoto = {
        id: "photo_" + Date.now(),
        filename: filename,
        title: title,
        visible: true
      };
      
      siteData.photos = siteData.photos || [];
      siteData.photos.push(newPhoto);
      document.getElementById('newPhotoTitle').value = '';
      document.getElementById('newPhotoFilename').value = '';
      populateForms(siteData);
      showToast("Photo added! Click 'Save Preview Changes' then download data.js.", "success");
    });
  }'''

new_add_photo_handler = '''  // 13. Add New Photo Handler
  const addPhotoBtn = document.getElementById('add-photo-btn');
  if (addPhotoBtn) {
    addPhotoBtn.addEventListener('click', () => {
      let title = document.getElementById('newPhotoTitle').value.trim();
      const filename = document.getElementById('newPhotoFilename').value.trim();
      
      if (!title || !filename) {
        showToast("Please enter both title and filename.", "error");
        return;
      }
      
      siteData.photos = siteData.photos || [];
      
      if (selectedPhotosBase64 && selectedPhotosBase64.length > 0) {
        selectedPhotosBase64.forEach((p, idx) => {
          siteData.photos.push({
            id: "photo_" + Date.now() + "_" + idx,
            filename: p.base64,
            title: title + (selectedPhotosBase64.length > 1 ? " " + (idx+1) : ""),
            visible: true
          });
        });
        selectedPhotosBase64 = [];
        if (photoPreviewContainer) photoPreviewContainer.innerHTML = '';
        const pTag = document.getElementById('photoFileInput').parentElement.querySelector('p');
        if (pTag) pTag.innerText = 'Click to browse for image file(s)';
      } else {
        siteData.photos.push({
          id: "photo_" + Date.now(),
          filename: filename,
          title: title,
          visible: true
        });
      }
      
      document.getElementById('newPhotoTitle').value = '';
      document.getElementById('newPhotoFilename').value = '';
      populateForms(siteData);
      showToast("Photo added! Click 'Save Preview Changes' then download data.js.", "success");
    });
  }'''

js = js.replace(old_add_photo_handler, new_add_photo_handler)
js = js.replace('// Run Auth Check on startup', upload_js + '\n  // Run Auth Check on startup')

with open(js_path, 'w', encoding='utf-8') as f:
    f.write(js)

print("Files updated successfully!")

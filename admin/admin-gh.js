(function () {
  var FIXED_PASSWORD = '27101800';
  var GH_TOKEN_KEY = 'begoml_gh_pat_v1';
  var GH_REPO_KEY = 'begoml_gh_repo_v1';

  var loginSection = document.getElementById('adminLoginSection');
  var dashboardSection = document.getElementById('adminDashboardSection');
  var toastEl = document.getElementById('adminToast');

  var siteState = null;
  var editingNewsId = null;
  var pendingNewsDataUrl = null;
  var pendingVideoFile = null;
  var pendingVideoAutoFrame = null;
  var editingRemovedVideo = false;

  function showToast(msg, isError) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.style.background = isError ? '#8b2626' : '#19293a';
    toastEl.classList.add('show');
    setTimeout(function () { toastEl.classList.remove('show'); }, 3600);
  }

  function detectDefaultRepo() {
    var saved = localStorage.getItem(GH_REPO_KEY);
    if (saved) return saved;
    var host = window.location.hostname; // e.g. ivan.github.io
    if (host.endsWith('.github.io')) {
      var owner = host.replace('.github.io', '');
      var segs = window.location.pathname.split('/').filter(Boolean);
      // If URL is /admin/ -> root user repo owner/owner.github.io; if /begoml-hram/admin/ -> owner/begoml-hram
      if (segs.length >= 2 && segs[0] !== 'admin') {
        return owner + '/' + segs[0];
      }
      return owner + '/' + owner + '.github.io';
    }
    return '';
  }

  function updateGhBanner() {
    var tok = localStorage.getItem(GH_TOKEN_KEY) || '';
    var repo = detectDefaultRepo();
    var statusEl = document.getElementById('ghStatusText');
    var formInner = document.getElementById('ghFormInner');
    var repoInp = document.getElementById('ghRepoInput');
    var tokInp = document.getElementById('ghTokenInput');
    if (repoInp && !repoInp.value) repoInp.value = repo;
    if (tokInp && tok) tokInp.value = tok;
    if (statusEl) {
      if (tok && repo) {
        statusEl.innerHTML = '✅ Подключено к репозиторию <strong>' + escapeHtml(repo) + '</strong>. Все изменения сразу публикуются на сайте!';
        if (formInner) formInner.style.display = 'none';
      } else {
        statusEl.textContent = 'Нажмите «Настроить ключ GitHub» справа (делается 1 раз за 30 секунд), чтобы сохранять новости прямо на сайт.';
        if (formInner) formInner.style.display = 'block';
      }
    }
  }

  var toggleGhBtn = document.getElementById('toggleGhFormBtn');
  if (toggleGhBtn) {
    toggleGhBtn.addEventListener('click', function () {
      var f = document.getElementById('ghFormInner');
      if (f) f.style.display = f.style.display === 'none' ? 'block' : 'none';
    });
  }

  var saveGhBtn = document.getElementById('saveGhConfigBtn');
  if (saveGhBtn) {
    saveGhBtn.addEventListener('click', async function () {
      var repo = (document.getElementById('ghRepoInput').value || '').trim().replace(/^https?:\/\/github\.com\//, '').replace(/\/+$/, '');
      var tok = (document.getElementById('ghTokenInput').value || '').trim();
      if (!repo || !repo.includes('/') || !tok) {
        showToast('Укажите репозиторий (логин/имя) и ключ ghp_...', true);
        return;
      }
      try {
        saveGhBtn.disabled = true;
        saveGhBtn.textContent = 'Проверка...';
        var check = await fetch('https://api.github.com/repos/' + repo, {
          headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' }
        });
        if (!check.ok) throw new Error('Не удалось подключиться к ' + repo + ' (проверьте ключ и название)');
        localStorage.setItem(GH_REPO_KEY, repo);
        localStorage.setItem(GH_TOKEN_KEY, tok);
        updateGhBanner();
        showToast('Связь с GitHub успешно подключена!');
      } catch (e) {
        showToast(e.message, true);
      } finally {
        saveGhBtn.disabled = false;
        saveGhBtn.textContent = '💾 Сохранить связь с GitHub';
      }
    });
  }

  function utf8ToBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  async function ghPutFile(repoPath, base64Content, commitMsg) {
    var tok = localStorage.getItem(GH_TOKEN_KEY) || '';
    var repo = detectDefaultRepo();
    if (!tok || !repo) {
      var f = document.getElementById('ghFormInner');
      if (f) f.style.display = 'block';
      throw new Error('Сначала подключите ключ GitHub в жёлтой плашке сверху (делается 1 раз)');
    }
    var apiUrl = 'https://api.github.com/repos/' + repo + '/contents/' + repoPath;
    var headers = {
      Authorization: 'Bearer ' + tok,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };
    var sha = undefined;
    var existing = await fetch(apiUrl, { headers: headers, cache: 'no-store' });
    if (existing.ok) {
      var meta = await existing.json();
      sha = meta.sha;
    }
    var body = { message: commitMsg, content: base64Content };
    if (sha) body.sha = sha;
    var putRes = await fetch(apiUrl, { method: 'PUT', headers: headers, body: JSON.stringify(body) });
    if (!putRes.ok) {
      var errData = await putRes.json().catch(function () { return {}; });
      throw new Error(errData.message || 'Ошибка сохранения на GitHub (' + putRes.status + ')');
    }
  }

  async function saveStateToGitHub(commitMsg) {
    var jsonStr = JSON.stringify(siteState, null, 2);
    await ghPutFile('data/site-data.json', utf8ToBase64(jsonStr), commitMsg);
  }

  async function uploadDataUrlToGitHub(dataUrl, prefix) {
    var m = String(dataUrl || '').match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i);
    if (!m) throw new Error('Некорректный формат изображения');
    var ext = m[1].toLowerCase() === 'png' ? 'png' : 'jpg';
    var fileName = prefix + '-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100) + '.' + ext;
    var repoPath = 'uploads/' + fileName;
    await ghPutFile(repoPath, m[2], 'Фото: ' + fileName);
    return '/' + repoPath;
  }

  function fileToBase64(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function (ev) {
        var s = String(ev.target.result || '');
        var comma = s.indexOf(',');
        if (comma === -1) return reject(new Error('Не удалось прочитать видеофайл'));
        resolve(s.slice(comma + 1));
      };
      reader.onerror = function () { reject(new Error('Ошибка чтения видеофайла')); };
      reader.readAsDataURL(file);
    });
  }

  async function uploadVideoFileToGitHub(file, onProgress) {
    var tok = localStorage.getItem(GH_TOKEN_KEY) || '';
    var repo = detectDefaultRepo();
    if (!tok || !repo) {
      var f = document.getElementById('ghFormInner');
      if (f) f.style.display = 'block';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      throw new Error('Сначала подключите ключ GitHub в жёлтой плашке сверху');
    }
    var maxBytes = 72 * 1024 * 1024; // ~72 MB raw -> < 100 MB base64 JSON limit on GitHub API
    if (file.size > maxBytes) {
      throw new Error('Видео весит ' + (file.size / (1024 * 1024)).toFixed(1) + ' МБ (максимум для прямой загрузки — 70 МБ). Чуть подрежьте длину ролика или вставьте ссылку на YouTube / VK Видео / Rutube.');
    }
    var origName = String(file.name || 'video.mp4').toLowerCase();
    var extMatch = origName.match(/\.(mp4|webm|mov|m4v)$/);
    var ext = extMatch ? extMatch[1] : 'mp4';
    var fileName = 'video-' + Date.now() + '-' + Math.floor(Math.random() * 900 + 100) + '.' + ext;
    var repoPath = 'uploads/' + fileName;

    if (onProgress) onProgress(5, 'Подготовка видеофайла...');
    var b64 = await fileToBase64(file);
    var payload = JSON.stringify({
      message: 'Видео к новости: ' + fileName,
      content: b64
    });

    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('PUT', 'https://api.github.com/repos/' + repo + '/contents/' + repoPath, true);
      xhr.setRequestHeader('Authorization', 'Bearer ' + tok);
      xhr.setRequestHeader('Accept', 'application/vnd.github+json');
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.upload.onprogress = function (ev) {
        if (ev.lengthComputable && onProgress) {
          var pct = Math.min(98, Math.max(8, Math.round((ev.loaded / ev.total) * 100)));
          var mbTotal = (file.size / (1024 * 1024)).toFixed(1);
          var mbDone = ((file.size * (ev.loaded / ev.total)) / (1024 * 1024)).toFixed(1);
          onProgress(pct, 'Загрузка видео на сайт: ' + pct + '% (' + mbDone + ' из ' + mbTotal + ' МБ)...');
        }
      };
      xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) {
          if (onProgress) onProgress(100, 'Видео успешно загружено!');
          resolve('/' + repoPath);
        } else {
          var errMsg = 'Ошибка загрузки видео (' + xhr.status + ')';
          try {
            var j = JSON.parse(xhr.responseText);
            if (j && j.message) errMsg = j.message;
          } catch (_) {}
          reject(new Error(errMsg));
        }
      };
      xhr.onerror = function () {
        reject(new Error('Обрыв сети при отправке видео. Проверьте интернет и попробуйте снова.'));
      };
      xhr.send(payload);
    });
  }

  function captureVideoFrame(file) {
    return new Promise(function (resolve) {
      try {
        var url = URL.createObjectURL(file);
        var vid = document.createElement('video');
        vid.preload = 'metadata';
        vid.muted = true;
        vid.playsInline = true;
        var done = false;
        function finish(res) {
          if (done) return;
          done = true;
          try { URL.revokeObjectURL(url); } catch (_) {}
          resolve(res);
        }
        setTimeout(function () { finish(null); }, 4000);
        vid.onloadeddata = function () {
          try { vid.currentTime = Math.min(0.6, (vid.duration || 1) * 0.25); } catch (_) { finish(null); }
        };
        vid.onseeked = function () {
          try {
            var w = vid.videoWidth || 640, h = vid.videoHeight || 360;
            if (w > 1280) { h = Math.round((h * 1280) / w); w = 1280; }
            var c = document.createElement('canvas');
            c.width = w; c.height = h;
            c.getContext('2d').drawImage(vid, 0, 0, w, h);
            finish(c.toDataURL('image/jpeg', 0.82));
          } catch (_) { finish(null); }
        };
        vid.onerror = function () { finish(null); };
        vid.src = url;
      } catch (_) {
        resolve(null);
      }
    });
  }

  function compressImageFile(file, maxWidth, quality) {
    maxWidth = maxWidth || 1280;
    quality = quality || 0.82;
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function (ev) {
        var img = new Image();
        img.onload = function () {
          var w = img.width, h = img.height;
          if (w > maxWidth) { h = Math.round((h * maxWidth) / w); w = maxWidth; }
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.onerror = function () { reject(new Error('Не удалось прочитать изображение')); };
        img.src = ev.target.result;
      };
      reader.onerror = function () { reject(new Error('Ошибка чтения файла')); };
      reader.readAsDataURL(file);
    });
  }

  function slugifyRussian(text) {
    var map = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',і:'i',ў:'u'};
    var lower = String(text || '').toLowerCase();
    var out = '';
    for (var i = 0; i < lower.length; i++) {
      var ch = lower[i];
      if (map[ch] !== undefined) out += map[ch];
      else if (/[a-z0-9]/.test(ch)) out += ch;
      else out += '-';
    }
    return out.replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || ('novost-' + Date.now());
  }

  function escapeHtml(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fixPreviewSrc(src) {
    if (!src) return '../images/chapel-current.jpg';
    if (src.startsWith('http') || src.startsWith('data:') || src.startsWith('../')) return src;
    return '../' + src.replace(/^\/+/, '');
  }

  // Tabs
  document.querySelectorAll('.admin-tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.admin-tab-btn').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.admin-tab-pane').forEach(function (p) { p.style.display = 'none'; });
      btn.classList.add('active');
      var target = document.getElementById(btn.getAttribute('data-tab'));
      if (target) target.style.display = 'block';
    });
  });

  // Always show password prompt on entry (per standing instruction)
  loginSection.style.display = 'block';
  dashboardSection.style.display = 'none';

  document.getElementById('loginForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var pwd = document.getElementById('loginPassword').value.trim();
    if (pwd !== FIXED_PASSWORD) {
      showToast('Неверный пароль', true);
      return;
    }
    document.getElementById('loginPassword').value = '';
    try {
      var tok = localStorage.getItem(GH_TOKEN_KEY) || '';
      var repo = detectDefaultRepo();
      var loaded = null;
      if (tok && repo) {
        try {
          var ghRes = await fetch('https://api.github.com/repos/' + repo + '/contents/data/site-data.json?t=' + Date.now(), {
            headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github.raw+json' },
            cache: 'no-store'
          });
          if (ghRes.ok) loaded = await ghRes.json();
        } catch (_) {}
      }
      if (!loaded) {
        var r = await fetch('../data/site-data.json?t=' + Date.now(), { cache: 'no-store' });
        loaded = await r.json();
      }
      siteState = loaded;
      loginSection.style.display = 'none';
      dashboardSection.style.display = 'block';
      updateGhBanner();
      var dateInp = document.getElementById('newsDate');
      if (dateInp && !dateInp.value) dateInp.value = new Date().toISOString().slice(0, 10);
      renderNewsList();
      renderScheduleEditor();
      populateSettingsForm();
      renderGalleryList();
      showToast('Добро пожаловать в Кабинет настоятеля!');
    } catch (err) {
      showToast('Не удалось загрузить данные сайта', true);
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', function () {
    loginSection.style.display = 'block';
    dashboardSection.style.display = 'none';
  });

  // Photo & Video preview
  var newsPhotoInput = document.getElementById('newsPhotoInput');
  var newsPresetImage = document.getElementById('newsPresetImage');
  var newsPhotoPreview = document.getElementById('newsPhotoPreview');
  var newsVideoInput = document.getElementById('newsVideoInput');
  var newsVideoUrlInput = document.getElementById('newsVideoUrlInput');
  var newsVideoPreviewWrap = document.getElementById('newsVideoPreviewWrap');
  var newsVideoPreview = document.getElementById('newsVideoPreview');
  var newsVideoStatus = document.getElementById('newsVideoStatus');
  var newsVideoProgressWrap = document.getElementById('newsVideoProgressWrap');
  var newsVideoProgressBar = document.getElementById('newsVideoProgressBar');
  var clearNewsVideoBtn = document.getElementById('clearNewsVideoBtn');

  newsPhotoInput.addEventListener('change', async function () {
    if (!newsPhotoInput.files || !newsPhotoInput.files[0]) return;
    try {
      showToast('Подготовка и сжатие фото...');
      pendingNewsDataUrl = await compressImageFile(newsPhotoInput.files[0]);
      newsPhotoPreview.src = pendingNewsDataUrl;
      showToast('Фото готово к публикации');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  newsPresetImage.addEventListener('change', function () {
    if (!pendingNewsDataUrl) {
      newsPhotoPreview.src = fixPreviewSrc(newsPresetImage.value);
    }
  });

  if (newsVideoInput) {
    newsVideoInput.addEventListener('change', async function () {
      if (!newsVideoInput.files || !newsVideoInput.files[0]) return;
      var f = newsVideoInput.files[0];
      var mb = (f.size / (1024 * 1024)).toFixed(1);
      if (f.size > 72 * 1024 * 1024) {
        showToast('Видео весит ' + mb + ' МБ (максимум 70 МБ). Чуть обрежьте ролик или укажите ссылку YouTube / VK Видео.', true);
        newsVideoInput.value = '';
        return;
      }
      pendingVideoFile = f;
      editingRemovedVideo = false;
      if (newsVideoUrlInput) newsVideoUrlInput.value = '';
      if (newsVideoPreview && newsVideoPreviewWrap) {
        newsVideoPreview.src = URL.createObjectURL(f);
        newsVideoPreviewWrap.style.display = 'block';
      }
      if (newsVideoStatus) {
        newsVideoStatus.textContent = '🎬 Выбрано видео: ' + f.name + ' (' + mb + ' МБ) — готово к отправке';
      }
      if (!pendingNewsDataUrl) {
        var frame = await captureVideoFrame(f);
        if (frame) {
          pendingVideoAutoFrame = frame;
          newsPhotoPreview.src = frame;
        }
      }
      showToast('Видео выбрано (' + mb + ' МБ)');
    });
  }

  if (clearNewsVideoBtn) {
    clearNewsVideoBtn.addEventListener('click', function () {
      pendingVideoFile = null;
      pendingVideoAutoFrame = null;
      editingRemovedVideo = true;
      if (newsVideoInput) newsVideoInput.value = '';
      if (newsVideoUrlInput) newsVideoUrlInput.value = '';
      if (newsVideoPreview) { newsVideoPreview.pause(); newsVideoPreview.removeAttribute('src'); }
      if (newsVideoPreviewWrap) newsVideoPreviewWrap.style.display = 'none';
      if (newsVideoStatus) newsVideoStatus.textContent = '';
      if (newsVideoProgressWrap) newsVideoProgressWrap.style.display = 'none';
      if (!pendingNewsDataUrl) newsPhotoPreview.src = fixPreviewSrc(newsPresetImage.value);
    });
  }

  function resetNewsForm() {
    editingNewsId = null;
    pendingNewsDataUrl = null;
    pendingVideoFile = null;
    pendingVideoAutoFrame = null;
    editingRemovedVideo = false;
    document.getElementById('newsForm').reset();
    document.getElementById('newsDate').value = new Date().toISOString().slice(0, 10);
    newsPhotoPreview.src = '../images/chapel-current.jpg';
    if (newsVideoPreview) { newsVideoPreview.pause(); newsVideoPreview.removeAttribute('src'); }
    if (newsVideoPreviewWrap) newsVideoPreviewWrap.style.display = 'none';
    if (newsVideoStatus) newsVideoStatus.textContent = '';
    if (newsVideoProgressWrap) newsVideoProgressWrap.style.display = 'none';
    if (newsVideoProgressBar) newsVideoProgressBar.style.width = '0%';
    document.getElementById('newsFormHeading').textContent = 'Опубликовать новую запись';
    document.getElementById('newsSubmitBtn').textContent = '✓ Опубликовать новость на сайте';
    document.getElementById('cancelEditNewsBtn').style.display = 'none';
  }

  document.getElementById('cancelEditNewsBtn').addEventListener('click', resetNewsForm);

  document.getElementById('newsForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    var btn = document.getElementById('newsSubmitBtn');
    btn.disabled = true;
    var origTxt = btn.textContent;
    btn.textContent = 'Сохранение на сайт...';
    try {
      var title = document.getElementById('newsTitle').value.trim();
      var category = document.getElementById('newsCategory').value;
      var date = document.getElementById('newsDate').value || new Date().toISOString().slice(0, 10);
      var content = document.getElementById('newsContent').value.trim();
      var imagePath = newsPresetImage.value || '/images/chapel-current.jpg';
      var videoPath = (newsVideoUrlInput && newsVideoUrlInput.value.trim()) || '';

      if (pendingNewsDataUrl) {
        btn.textContent = 'Загрузка фотографии...';
        imagePath = await uploadDataUrlToGitHub(pendingNewsDataUrl, 'news');
      } else if (pendingVideoAutoFrame) {
        btn.textContent = 'Создание обложки видео...';
        imagePath = await uploadDataUrlToGitHub(pendingVideoAutoFrame, 'news-poster');
      }

      if (pendingVideoFile) {
        if (newsVideoProgressWrap) newsVideoProgressWrap.style.display = 'block';
        videoPath = await uploadVideoFileToGitHub(pendingVideoFile, function (pct, label) {
          if (newsVideoProgressBar) newsVideoProgressBar.style.width = pct + '%';
          if (newsVideoStatus) newsVideoStatus.textContent = label;
          btn.textContent = label;
        });
      }

      var sum = content.replace(/\s+/g, ' ').slice(0, 175) + (content.length > 175 ? '...' : '');
      if (editingNewsId) {
        var idx = siteState.news.findIndex(function (x) { return x.id === editingNewsId; });
        if (idx !== -1) {
          if (!pendingNewsDataUrl && !pendingVideoAutoFrame && siteState.news[idx].image) {
            imagePath = siteState.news[idx].image;
          }
          if (!pendingVideoFile && !videoPath && !editingRemovedVideo && siteState.news[idx].video) {
            videoPath = siteState.news[idx].video;
          }
          siteState.news[idx] = Object.assign({}, siteState.news[idx], {
            title: title, category: category, date: date, summary: sum, content: content, image: imagePath, video: videoPath || ''
          });
        }
        btn.textContent = 'Обновление ленты новостей...';
        await saveStateToGitHub('Обновлена новость: ' + title);
        showToast('Новость обновлена! Появится на сайте через 20–30 сек.');
      } else {
        var slug = slugifyRussian(title);
        if (siteState.news.some(function (n) { return n.id === slug; })) {
          slug += '-' + String(Date.now()).slice(-4);
        }
        siteState.news.unshift({
          id: slug, title: title, category: category, date: date, summary: sum, content: content, image: imagePath, video: videoPath || ''
        });
        btn.textContent = 'Публикация записи...';
        await saveStateToGitHub('Опубликована новость: ' + title);
        showToast('Новость опубликована! Появится на сайте через 20–30 сек.');
      }
      resetNewsForm();
      renderNewsList();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
      btn.textContent = origTxt;
    }
  });

  function renderNewsList() {
    var wrap = document.getElementById('adminNewsList');
    var items = (siteState && siteState.news) || [];
    if (!items.length) {
      wrap.innerHTML = '<p style="color:var(--text-muted);">Новостей пока нет.</p>';
      return;
    }
    wrap.innerHTML = items.map(function (n) {
      return '<div class="admin-news-row">' +
        '<img src="' + escapeHtml(fixPreviewSrc(n.image)) + '" alt="" class="admin-news-thumb">' +
        '<div><div style="font-size:0.8rem;color:var(--gold);font-weight:700;">' + escapeHtml(n.date) + ' · ' + escapeHtml(n.category) + (n.video ? ' · 🎬 Видео' : '') + '</div>' +
        '<div style="font-weight:700;color:var(--bg-dark);">' + escapeHtml(n.title) + '</div></div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn-sm" data-edit="' + escapeHtml(n.id) + '">Изменить</button>' +
          '<button type="button" class="btn-sm btn-danger" data-del="' + escapeHtml(n.id) + '">Удалить</button>' +
        '</div></div>';
    }).join('');

    wrap.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var item = siteState.news.find(function (x) { return x.id === b.getAttribute('data-edit'); });
        if (!item) return;
        editingNewsId = item.id;
        pendingNewsDataUrl = null;
        pendingVideoFile = null;
        pendingVideoAutoFrame = null;
        editingRemovedVideo = false;
        document.getElementById('newsTitle').value = item.title;
        document.getElementById('newsCategory').value = item.category || 'Приходская жизнь';
        document.getElementById('newsDate').value = item.date || '';
        document.getElementById('newsContent').value = item.content || '';
        newsPhotoPreview.src = fixPreviewSrc(item.image);
        if (item.video) {
          if (/^https?:\/\//i.test(item.video) && !/\.(mp4|webm|mov|m4v)(\?|$)/i.test(item.video)) {
            if (newsVideoUrlInput) newsVideoUrlInput.value = item.video;
            if (newsVideoPreviewWrap) newsVideoPreviewWrap.style.display = 'none';
            if (newsVideoStatus) newsVideoStatus.textContent = '🎬 Прикреплена ссылка на видео: ' + item.video;
          } else {
            if (newsVideoUrlInput) newsVideoUrlInput.value = '';
            if (newsVideoPreview && newsVideoPreviewWrap) {
              newsVideoPreview.src = fixPreviewSrc(item.video);
              newsVideoPreviewWrap.style.display = 'block';
            }
            if (newsVideoStatus) newsVideoStatus.textContent = '🎬 Прикреплено видео (' + item.video + ')';
          }
        } else {
          if (newsVideoUrlInput) newsVideoUrlInput.value = '';
          if (newsVideoPreviewWrap) newsVideoPreviewWrap.style.display = 'none';
          if (newsVideoStatus) newsVideoStatus.textContent = '';
        }
        document.getElementById('newsFormHeading').textContent = 'Редактирование записи';
        document.getElementById('newsSubmitBtn').textContent = '💾 Сохранить изменения';
        document.getElementById('cancelEditNewsBtn').style.display = 'inline-flex';
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    wrap.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', async function () {
        if (!confirm('Удалить эту новость с сайта?')) return;
        var id = b.getAttribute('data-del');
        siteState.news = siteState.news.filter(function (x) { return x.id !== id; });
        try {
          await saveStateToGitHub('Удалена новость ' + id);
          renderNewsList();
          showToast('Новость удалена');
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  function renderScheduleEditor() {
    document.getElementById('scheduleNoteInput').value = siteState.scheduleNote || '';
    var wrap = document.getElementById('scheduleRowsWrap');
    var rows = siteState.schedule || [];
    wrap.innerHTML = rows.map(function (r, idx) {
      return '<div class="sched-edit-row" data-idx="' + idx + '">' +
        '<input type="text" class="form-input s-day" placeholder="День" value="' + escapeHtml(r.day) + '">' +
        '<input type="text" class="form-input s-label" placeholder="Подпись" value="' + escapeHtml(r.dateLabel) + '">' +
        '<input type="text" class="form-input s-time" placeholder="Время" value="' + escapeHtml(r.time) + '">' +
        '<input type="text" class="form-input s-service" placeholder="Богослужение" value="' + escapeHtml(r.service) + '">' +
        '<button type="button" class="btn-sm btn-danger s-remove">✕</button>' +
        '<input type="text" class="form-input s-note" style="grid-column:1/-1;" placeholder="Примечание (необязательно)" value="' + escapeHtml(r.note) + '">' +
      '</div>';
    }).join('');
    wrap.querySelectorAll('.s-remove').forEach(function (b) {
      b.addEventListener('click', function () { b.closest('.sched-edit-row').remove(); });
    });
  }

  document.getElementById('addScheduleRowBtn').addEventListener('click', function () {
    siteState.schedule = collectScheduleRows();
    siteState.schedule.push({ day: '', dateLabel: '', time: '09:00', service: 'Божественная литургия', note: '' });
    renderScheduleEditor();
  });

  function collectScheduleRows() {
    var out = [];
    document.querySelectorAll('#scheduleRowsWrap .sched-edit-row').forEach(function (row) {
      var day = row.querySelector('.s-day').value.trim();
      var service = row.querySelector('.s-service').value.trim();
      if (!day && !service) return;
      out.push({
        day: day,
        dateLabel: row.querySelector('.s-label').value.trim(),
        time: row.querySelector('.s-time').value.trim(),
        service: service,
        note: row.querySelector('.s-note').value.trim()
      });
    });
    return out;
  }

  document.getElementById('saveScheduleBtn').addEventListener('click', async function () {
    siteState.scheduleNote = document.getElementById('scheduleNoteInput').value.trim();
    siteState.schedule = collectScheduleRows();
    try {
      await saveStateToGitHub('Обновлено расписание богослужений');
      showToast('Расписание сохранено на сайте!');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  function populateSettingsForm() {
    var s = siteState.settings || {};
    var d = s.donations || {};
    document.getElementById('setBannerEnabled').checked = Boolean(s.urgentBanner && s.urgentBanner.enabled);
    document.getElementById('setBannerText').value = (s.urgentBanner && s.urgentBanner.text) || '';
    document.getElementById('setRectorName').value = s.rectorName || '';
    document.getElementById('setRectorBio').value = s.rectorBio || '';
    document.getElementById('setPhone').value = s.phone || '';
    document.getElementById('setEmail').value = s.email || '';
    document.getElementById('setAddress').value = s.address || '';
    document.getElementById('setOpenHours').value = s.openHours || '';
    document.getElementById('setViber').value = s.viberLink || '';
    document.getElementById('setTelegram').value = s.telegramLink || '';
    document.getElementById('donRecipient').value = d.recipient || '';
    document.getElementById('donBank').value = d.bank || '';
    document.getElementById('donBic').value = d.bic || '';
    document.getElementById('donUnp').value = d.unp || '';
    document.getElementById('donIban').value = d.iban || '';
    document.getElementById('donPurpose').value = d.purpose || '';
    document.getElementById('donErip').value = d.eripPath || '';
  }

  document.getElementById('settingsForm').addEventListener('submit', async function (e) {
    e.preventDefault();
    siteState.settings = Object.assign({}, siteState.settings, {
      urgentBanner: {
        enabled: document.getElementById('setBannerEnabled').checked,
        text: document.getElementById('setBannerText').value.trim()
      },
      rectorName: document.getElementById('setRectorName').value.trim(),
      rectorBio: document.getElementById('setRectorBio').value.trim(),
      phone: document.getElementById('setPhone').value.trim(),
      email: document.getElementById('setEmail').value.trim(),
      address: document.getElementById('setAddress').value.trim(),
      openHours: document.getElementById('setOpenHours').value.trim(),
      viberLink: document.getElementById('setViber').value.trim(),
      telegramLink: document.getElementById('setTelegram').value.trim(),
      donations: Object.assign({}, siteState.settings.donations, {
        recipient: document.getElementById('donRecipient').value.trim(),
        bank: document.getElementById('donBank').value.trim(),
        bic: document.getElementById('donBic').value.trim(),
        unp: document.getElementById('donUnp').value.trim(),
        iban: document.getElementById('donIban').value.trim(),
        purpose: document.getElementById('donPurpose').value.trim(),
        eripPath: document.getElementById('donErip').value.trim()
      })
    });
    try {
      await saveStateToGitHub('Обновлены сведения и реквизиты храма');
      showToast('Сведения и реквизиты сохранены!');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  function renderGalleryList() {
    var wrap = document.getElementById('adminGalleryList');
    var items = siteState.gallery || [];
    wrap.innerHTML = items.map(function (g) {
      return '<div class="admin-news-row">' +
        '<img src="' + escapeHtml(fixPreviewSrc(g.src)) + '" alt="" class="admin-news-thumb">' +
        '<div><strong>' + escapeHtml(g.title || 'Фото храма (без подписи)') + '</strong><div style="font-size:0.85rem;color:var(--text-muted);">' + escapeHtml(g.caption || '') + '</div></div>' +
        '<button type="button" class="btn-sm btn-danger" data-del-gal="' + escapeHtml(g.id) + '">Удалить</button>' +
      '</div>';
    }).join('');

    wrap.querySelectorAll('[data-del-gal]').forEach(function (b) {
      b.addEventListener('click', async function () {
        if (!confirm('Удалить фото из галереи?')) return;
        var id = b.getAttribute('data-del-gal');
        siteState.gallery = siteState.gallery.filter(function (x) { return x.id !== id; });
        try {
          await saveStateToGitHub('Удалено фото из галереи');
          renderGalleryList();
          showToast('Фото удалено');
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  }

  document.getElementById('addGalleryBtn').addEventListener('click', async function () {
    var fileInp = document.getElementById('galPhotoInput');
    if (!fileInp.files || !fileInp.files[0]) {
      showToast('Сначала выберите файл фотографии', true);
      return;
    }
    try {
      showToast('Сжатие и отправка фото...');
      var dataUrl = await compressImageFile(fileInp.files[0]);
      var uploadedPath = await uploadDataUrlToGitHub(dataUrl, 'gallery');
      siteState.gallery.unshift({
        id: 'gal-' + Date.now(),
        src: uploadedPath,
        title: document.getElementById('galTitle').value.trim(),
        caption: document.getElementById('galCaption').value.trim()
      });
      await saveStateToGitHub('Добавлено фото в галерею');
      fileInp.value = '';
      document.getElementById('galTitle').value = '';
      document.getElementById('galCaption').value = '';
      renderGalleryList();
      showToast('Фото добавлено в галерею!');
    } catch (err) {
      showToast(err.message, true);
    }
  });
})();

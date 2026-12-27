(function () {
  // Mobile menu toggle
  const menuBtn = document.getElementById('mobileMenuBtn');
  const mainNav = document.getElementById('mainNav');
  if (menuBtn && mainNav) {
    menuBtn.addEventListener('click', function () {
      const isOpen = mainNav.classList.toggle('open');
      const isEn = window.currentBegomlLang === 'en'; menuBtn.textContent = isOpen ? (isEn ? '✕ Close' : '✕ Закрыть') : (isEn ? '☰ Menu' : '☰ Меню');
    });
    mainNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mainNav.classList.remove('open');
        menuBtn.textContent = window.currentBegomlLang === 'en' ? '☰ Menu' : '☰ Меню';
      });
    });
  }

  // Gallery Lightbox
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightboxImg');
  const lbTitle = document.getElementById('lightboxTitle');
  const lbCaption = document.getElementById('lightboxCaption');
  const lbClose = document.getElementById('lightboxClose');

  document.querySelectorAll('.gallery-item').forEach(function (item) {
    item.addEventListener('click', function () {
      if (!lightbox) return;
      lbImg.src = item.dataset.src || '';
      lbImg.alt = item.dataset.title || '';
      lbTitle.textContent = item.dataset.title || '';
      lbCaption.textContent = item.dataset.caption || '';
      lightbox.classList.add('open');
    });
  });

  function closeLightbox() {
    if (lightbox) lightbox.classList.remove('open');
  }

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lightbox) {
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLightbox();
  });

  // Copy helper
  function copyText(text, btn, successLabel) {
    const orig = btn.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = successLabel || '✓ Скопировано!';
        setTimeout(function () {
          btn.textContent = orig;
        }, 2500);
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      btn.textContent = successLabel || '✓ Скопировано!';
      setTimeout(function () {
        btn.textContent = orig;
      }, 2500);
    }
  }

  const copyReqBtn = document.getElementById('copyRequisitesBtn');
  if (copyReqBtn) {
    copyReqBtn.addEventListener('click', function () {
      copyText(copyReqBtn.dataset.requisites || '', copyReqBtn, window.currentBegomlLang === 'en' ? '✓ Bank details copied!' : '✓ Реквизиты скопированы!');
    });
  }

  function syncCopyImmediate(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:-9999px;opacity:0;';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (_) {}
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(text).catch(function () {}); } catch (_) {}
    }
  }

  document.addEventListener('click', function (e) {
    const eposBtn = e.target && e.target.closest && e.target.closest('#copyEposBtn');
    if (eposBtn) {
      copyText(eposBtn.dataset.epos || '30729-1-1', eposBtn, window.currentBegomlLang === 'en' ? '✓ Code 30729-1-1 copied!' : '✓ Счёт 30729-1-1 скопирован!');
    }
    const mirBtn = e.target && e.target.closest && e.target.closest('#russiaMirPayBtn');
    if (mirBtn) {
      e.preventDefault();
      const code = mirBtn.dataset.epos || '30729-1-1';
      syncCopyImmediate(code);
      const orig = mirBtn.textContent;
      mirBtn.textContent = window.currentBegomlLang === 'en' ? ('✓ Code ' + code + ' copied! Opening gateway...') : ('✓ Счёт ' + code + ' скопирован! Открываем шлюз...');
      setTimeout(function () { mirBtn.textContent = orig; }, 3500);
      window.open(mirBtn.getAttribute('href') || 'https://erip.paritetbank.by/', '_blank', 'noopener');
    }
  });

  const copyCoordsBtn = document.getElementById('copyCoordsBtn');
  if (copyCoordsBtn) {
    copyCoordsBtn.addEventListener('click', function () {
      copyText(copyCoordsBtn.dataset.coords || '', copyCoordsBtn, window.currentBegomlLang === 'en' ? '✓ Coordinates copied!' : '✓ Координаты скопированы!');
    });
  }

  const copyArticleLinkBtn = document.getElementById('copyArticleLinkBtn');
  if (copyArticleLinkBtn) {
    copyArticleLinkBtn.addEventListener('click', function () {
      copyText(window.location.href, copyArticleLinkBtn, '✓ Ссылка скопирована!');
    });
  }
})();


// Live updates from data/site-data.json on GitHub Pages
(function () {
  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function fmtDate(iso) {
    if (!iso) return '';
    var m = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    var idx = parseInt(p[1], 10) - 1;
    return parseInt(p[2], 10) + ' ' + (m[idx] || p[1]) + ' ' + p[0] + ' г.';
  }
  function relImg(src) {
    if (!src) return 'images/chapel-current.jpg';
    if (src.startsWith('http') || src.startsWith('data:')) return src;
    return src.replace(/^\/+/, '');
  }

  if (!document.querySelector('.news-grid')) return;

  fetch('data/site-data.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (!data) return;

      // 1. News cards (with direct video player support!)
      function isDirectVid(v) {
        return Boolean(v && (/^\/?uploads\//i.test(v) || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(v)));
      }
      var newsGrid = document.querySelector('.news-grid');
      if (newsGrid && Array.isArray(data.news)) {
        newsGrid.innerHTML = data.news.map(function (n) {
          var sum = n.summary || (String(n.content || '').replace(/\s+/g, ' ').slice(0, 175) + '...');
          var link = 'news/view.html?id=' + encodeURIComponent(n.id);
          var hasVid = Boolean(n.video);
          var mediaHtml = (hasVid && isDirectVid(n.video))
            ? '<div class="news-card-img-wrap" style="background:#0f1822;">' +
                '<video src="' + esc(relImg(n.video)) + '" poster="' + esc(relImg(n.image)) + '" controls playsinline preload="metadata" style="width:100%;height:100%;object-fit:cover;display:block;"></video>' +
                '<span class="news-category" style="pointer-events:none;">🎬 ' + esc(n.category || 'Приходская жизнь') + '</span>' +
              '</div>'
            : '<a href="' + link + '" class="news-card-img-wrap">' +
                '<img src="' + esc(relImg(n.image)) + '" alt="' + esc(n.title) + '" loading="lazy">' +
                '<span class="news-category">' + (hasVid ? '🎬 ' : '') + esc(n.category || 'Приходская жизнь') + '</span>' +
              '</a>';
          return '<article class="news-card">' +
            mediaHtml +
            '<div class="news-card-body">' +
              '<div class="news-date">' + esc(fmtDate(n.date)) + '</div>' +
              '<h3 class="news-card-title"><a href="' + link + '">' + esc(n.title) + '</a></h3>' +
              '<p class="news-summary">' + esc(sum) + '</p>' +
              '<a href="' + link + '" class="news-read-more">' + (hasVid ? 'Читать и смотреть видео →' : 'Читать полностью →') + '</a>' +
            '</div></article>';
        }).join('') || '<p style="text-align:center;grid-column:1/-1;">Новостей пока нет.</p>';
      }

      // 2. Urgent banner
      var bannerEl = document.querySelector('.urgent-banner');
      var bCfg = data.settings && data.settings.urgentBanner;
      if (bCfg) {
        if (bCfg.enabled && bCfg.text) {
          if (bannerEl) {
            bannerEl.style.display = '';
            var spans = bannerEl.querySelectorAll('span');
            if (spans[1]) spans[1].textContent = bCfg.text;
          }
        } else if (bannerEl) {
          bannerEl.style.display = 'none';
        }
      }

      // 3. Schedule
      var schedList = document.querySelector('.schedule-list');
      if (schedList && Array.isArray(data.schedule)) {
        schedList.innerHTML = data.schedule.map(function (item) {
          return '<div class="schedule-row">' +
            '<div><div class="schedule-day">' + esc(item.day) + '</div>' +
              (item.dateLabel ? '<span class="schedule-sublabel">' + esc(item.dateLabel) + '</span>' : '') +
            '</div>' +
            '<div class="schedule-time">' + esc(item.time) + '</div>' +
            '<div><div class="schedule-service-title">' + esc(item.service) + '</div>' +
              (item.note ? '<div class="schedule-service-note">' + esc(item.note) + '</div>' : '') +
            '</div></div>';
        }).join('');
      }
      var noteBar = document.querySelector('.schedule-note-bar');
      if (noteBar && typeof data.scheduleNote === 'string') {
        if (data.scheduleNote.trim()) {
          noteBar.style.display = '';
          noteBar.textContent = '📌 ' + data.scheduleNote;
        } else {
          noteBar.style.display = 'none';
        }
      }

      // 4. Gallery
      var galGrid = document.querySelector('#gallery .gallery-grid');
      if (galGrid && Array.isArray(data.gallery)) {
        galGrid.innerHTML = data.gallery.map(function (g, idx) {
          var gt = (g.title || '').trim();
          var gc = (g.caption || '').trim();
          var hasCap = Boolean(gt || gc);
          var cls = 'gallery-item' + (!hasCap ? ' gallery-item-nocaption' : '') + (idx === 0 ? ' gallery-wide' : '');
          var src = relImg(g.src);
          return '<div class="' + cls + '" data-src="' + esc(src) + '" data-title="' + esc(gt) + '" data-caption="' + esc(gc) + '">' +
            '<img src="' + esc(src) + '" alt="' + esc(gt || 'Храм Всех Святых в г.п. Бегомль') + '" loading="lazy">' +
            (hasCap ? '<div class="gallery-caption"><strong>' + esc(gt) + '</strong><span>' + esc(gc) + '</span></div>' : '') +
          '</div>';
        }).join('');

        // Re-bind lightbox click on updated gallery items
        var lightbox = document.getElementById('lightbox');
        var lbImg = document.getElementById('lightboxImg');
        var lbTitle = document.getElementById('lightboxTitle');
        var lbCap = document.getElementById('lightboxCaption');
        if (lightbox && lbImg) {
          galGrid.querySelectorAll('.gallery-item').forEach(function (el) {
            el.addEventListener('click', function () {
              lbImg.src = el.getAttribute('data-src') || '';
              if (lbTitle) lbTitle.textContent = el.getAttribute('data-title') || '';
              if (lbCap) lbCap.textContent = el.getAttribute('data-caption') || '';
              lightbox.classList.add('open');
            });
          });
        }
      }

      // 5. Requisites (.req-box + #copyRequisitesBtn) & Contacts
      var s = data.settings || {};
      var d = s.donations || {};
      var reqBox = document.querySelector('#treby .req-box');
      if (reqBox && d.recipient) {
        reqBox.innerHTML =
          '<div class="req-row"><span class="req-label">Получатель</span><span class="req-val">' + esc(d.recipient) + '</span></div>' +
          '<div class="req-row"><span class="req-label">Банк и БИК</span><span class="req-val">' + esc(d.bank || '') + (d.bic ? ' (БИК: ' + esc(d.bic) + ')' : '') + '</span></div>' +
          '<div class="req-row"><span class="req-label">Расчётный счёт (IBAN)</span><span class="req-val">' + esc(d.iban || '') + '</span></div>' +
          '<div class="req-row"><span class="req-label">УНП / Назначение платежа</span><span class="req-val">УНП: ' + esc(d.unp || '') + ' · ' + esc(d.purpose || '') + '</span></div>' +
          (d.eripPath ? '<div class="req-row"><span class="req-label">Оплата через ЕРИП</span><span class="req-val">' + esc(d.eripPath) + '</span></div>' : '');
      }
      var copyReqBtn = document.getElementById('copyRequisitesBtn');
      if (copyReqBtn && d.recipient) {
        var copyTxt = [
          'Получатель: ' + (d.recipient || ''),
          'Банк: ' + (d.bank || ''),
          'БИК: ' + (d.bic || ''),
          'Счёт (IBAN): ' + (d.iban || ''),
          'УНП: ' + (d.unp || ''),
          'Назначение платежа: ' + (d.purpose || ''),
          d.eripPath ? ('Оплата через ЕРИП: ' + d.eripPath) : ''
        ].filter(Boolean).join('\n');
        copyReqBtn.setAttribute('data-requisites', copyTxt);
        var existingEpos = document.getElementById('copyEposBtn');
        var eposMatch = String(d.eripPath || '').match(/\b(\d{4,6}-\d+-\d+)\b/);
        if (eposMatch) {
          if (!existingEpos) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-secondary';
            btn.style.cssText = 'width:100%;margin-top:10px;';
            btn.id = 'copyEposBtn';
            copyReqBtn.insertAdjacentElement('afterend', btn);
            existingEpos = btn;
          }
          existingEpos.setAttribute('data-epos', eposMatch[1]);
          existingEpos.textContent = '💳 Скопировать лицевой счёт E-POS: ' + eposMatch[1];
          existingEpos.style.display = '';
        } else if (existingEpos) {
          existingEpos.style.display = 'none';
        }
      }
          if (window.applyBegomlLang && window.currentBegomlLang === "en") {
        window.applyBegomlLang("en");
      }
    }).catch(function () {});
})();

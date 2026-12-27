(function () {
  var STORAGE_KEY = 'begoml_lang';
  var isApplying = false;

  // Inject crisp styling for the RU | EN toggle pill in the warm-ivory header
  var styleEl = document.createElement('style');
  styleEl.textContent =
    '.header-inner .main-nav{margin-left:auto;}' +
    '.lang-switch{display:inline-flex;align-items:center;background:#efe9db;border:1px solid #d5c7ad;border-radius:999px;padding:2px;flex-shrink:0;box-shadow:inset 0 1px 2px rgba(25,41,58,0.06);}' +
    '.lang-switch-btn{background:transparent;border:none;color:#3d3527;font-size:0.78rem;font-weight:700;letter-spacing:0.04em;padding:5px 10px;border-radius:999px;cursor:pointer;line-height:1;transition:all 0.16s ease;}' +
    '.lang-switch-btn:hover{color:var(--gold,#9a7332);}' +
    '.lang-switch-btn.active{background:var(--gold,#9a7332);color:#fff;box-shadow:0 2px 5px rgba(154,115,50,0.28);}' +
    '@media(max-width:980px){.header-inner{gap:8px;}.brand{margin-right:auto;min-width:0;}.brand-text-title{font-size:1.08rem;}.brand-text-sub{font-size:0.68rem;}.lang-switch{order:2;}.mobile-menu-btn{order:3;padding:7px 10px;font-size:0.86rem;}}';
  document.head.appendChild(styleEl);

  function getInitialLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      var q = (params.get('lang') || '').toLowerCase();
      if (q === 'en' || q === 'ru') {
        localStorage.setItem(STORAGE_KEY, q);
        return q;
      }
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'en' || saved === 'ru') return saved;
    } catch (_) {}
    return 'ru';
  }

  window.currentBegomlLang = getInitialLang();

  // Exact string map for common short labels, schedule, news categories, dates, captions
  var EXACT_TEXT_EN = {
    'Объявление': 'Notice',
    '28 ноября начинается Рождественский пост. Божественная литургия в храме совершается каждое воскресенье в 09:00.':
      'The Nativity Fast begins on November 28. Divine Liturgy is celebrated every Sunday at 09:00 AM.',
    'Храм Всех Святых · Бегомль': 'All Saints Church · Begoml',
    'Храм Всех Святых · г.п. Бегомль': 'All Saints Church · Begoml',
    'Русская Православная Церковь Московского Патриархата Белорусского Экзархата':
      'Russian Orthodox Church · Moscow Patriarchate · Belarusian Exarchate',
    'Новости': 'News',
    'Расписание': 'Schedule',
    'О храме': 'About',
    'Фотогалерея сейчас': 'Photo Gallery',
    'Настоятель': 'Rector',
    'Требы': 'Sacraments',
    'Контакты': 'Contacts',
    'Помочь храму': 'Donate',
    '← На главную страницу': '← Back to Home Page',
    '✦ Русская Православная Церковь Московского Патриархата Белорусского Экзархата · Полоцкая епархия · Докшицкое благочиние':
      '✦ Russian Orthodox Church · Moscow Patriarchate · Belarusian Exarchate · Diocese of Polotsk',
    'Русская Православная Церковь Московского Патриархата Белорусского Экзархата · Полоцкая епархия · Докшицкое благочиние':
      'Russian Orthodox Church · Moscow Patriarchate · Belarusian Exarchate · Diocese of Polotsk',
    'Бегомльский Храм Всех Святых — историческая святыня XIX века и живая православная община в г.п. Бегомль. Богослужения ныне совершаются в храме-часовне Рождества Пресвятой Богородицы рядом с возрождаемым старинным храмом.':
      'All Saints Church in Begoml is a historic 19th-century Orthodox shrine and living parish community in Begoml, Belarus. Services are currently celebrated in the Chapel-Church of the Nativity of the Most Holy Theotokos beside the historic stone church under restoration.',
    '🕯 Расписание богослужений': '🕯 Schedule of Services',
    'Свежие новости прихода': 'Latest Parish News',
    'Ближайшие службы': 'Upcoming Services',
    'г.п. Бегомль, ул. Октябрьская, 1': 'Begoml, 1 Oktyabrskaya St.',
    'Все службы →': 'Full schedule →',
    'Каждое воскресенье': 'Every Sunday',
    'Еженедельно': 'Weekly',
    'Божественная литургия': 'Divine Liturgy',
    '📌 Божественная литургия совершается каждое воскресенье в 09:00.':
      '📌 Divine Liturgy is celebrated every Sunday at 09:00 AM.',
    'Летопись общины': 'Parish Chronicle',
    'Новости и объявления прихода': 'Parish News & Announcements',
    'События приходской жизни, праздничные богослужения, пастырское слово и вести о восстановлении старинного храма Всех Святых.':
      'Events of parish life, feast-day services, pastoral messages, and updates on the restoration of historic All Saints Church.',
    'Приходская жизнь': 'Parish Life',
    '🎬 Приходская жизнь': '🎬 Parish Life',
    'Праздники': 'Feast Days',
    '🎬 Праздники': '🎬 Feast Days',
    'Восстановление храма': 'Church Restoration',
    '🎬 Восстановление храма': '🎬 Church Restoration',
    'Читать полностью →': 'Read full article →',
    'Читать и смотреть видео →': 'Read & watch video →',
    'Новостей пока нет.': 'No news posts yet.',
    'Дорогие друзья, поможем детям!': 'Dear Friends, Let Us Help the Children!',
    'Дорогие братья и сёстры! Перед светлым праздником Рождества Христова мы начинаем сбор средств для покупки праздничных подарков детям, которые находятся в Бегомльской школе‑инт...':
      'Dear brothers and sisters! Ahead of the radiant Feast of the Nativity of Christ, we are collecting donations to buy Christmas gifts for the children of the Begoml special boarding school...',
    'Богослужебный круг': 'Liturgical Cycle',
    'Расписание богослужений': 'Schedule of Services',
    'Богослужения совершаются в действующем храме-часовне в честь Рождества Пресвятой Богородицы (рядом с историческим зданием храма Всех Святых).':
      'Divine services are celebrated in the active Chapel-Church of the Nativity of the Most Holy Theotokos (next to the historic stone building of All Saints Church).',
    'Святыня Бегомльской земли': 'Sacred Heritage of Begoml',
    'О храме Всех Святых и его истории': 'About All Saints Church & Its History',
    'Памятник церковного зодчества XIX века (историко-культурная ценность Республики Беларусь) и современная жизнь православного прихода.':
      'A 19th-century monument of Orthodox church architecture (Registered Cultural Heritage Monument of Belarus) and the living parish community today.',
    'Вехи истории прихода': 'Milestones of Parish History',
    'XVII век — 1876 год': '17th Century — 1876',
    'Древняя история Бегомльского прихода и начало строительства нового каменного храма Всех Святых.':
      'Early history of the Begoml Orthodox parish and the laying of the new stone Church of All Saints.',
    '1886 год': '1886',
    'Завершение строительства и освящение величественной каменной церкви Всех Святых.':
      'Completion and solemn consecration of the majestic stone Church of All Saints.',
    '1930-е — 1940-е годы': '1930s — 1940s',
    'Закрытие храма, снос колокольни, военные разрушения и использование здания в хозяйственных целях.':
      'Closure of the church, demolition of the bell tower, wartime damage, and secular industrial use of the building.',
    '1991 и 2008 годы': '1991 & 2008',
    'Возвращение храма верующим и присвоение статуса историко-культурной ценности Беларуси.':
      'Return of the church to Orthodox faithful and official designation as a Historical and Cultural Monument of Belarus.',
    'Наши дни': 'Present Day',
    'Молитвенная жизнь в храме-часовне Рождества Пресвятой Богородицы, обретение архивных чертежей и подготовка реставрации храма Всех Святых.':
      'Liturgical life in the Chapel-Church of the Nativity of the Theotokos, discovery of original archival blueprints, and preparation for restoring All Saints Church.',
    'Архивная летопись и чертежи': 'Archival Photographs & Blueprints',
    'Так выглядел Бегомльский храм Всех Святых до разрушения':
      'How All Saints Church in Begoml Looked Before Destruction',
    'Дореволюционные снимки, цветная реконструкция, архитектурный облик главного фасада с колокольней и подлинный проектный чертёж храма Всех Святых до разрушений XX века (нажмите на любое изображение, чтобы рассмотреть крупно).':
      'Pre-revolutionary photographs, color reconstruction, the main facade with its bell tower, and the original architectural blueprint of All Saints Church prior to 20th-century destruction (click any image to enlarge).',
    'Храмовый комплекс в наши дни': 'The Church Complex Today',
    'Современный вид исторического храма Всех Святых и действующего храма-часовни Рождества Пресвятой Богородицы (нажмите на любую фотографию, чтобы открыть во весь экран).':
      'Present-day views of historic All Saints Church and the active Chapel-Church of the Nativity of the Most Holy Theotokos (click any photo to view full screen).',
    'Пастырское служение': 'Pastoral Ministry',
    'Настоятель храма': 'Rector of the Parish',
    'Настоятель прихода': 'Parish Rector',
    'Настоятель Прихода храма Всех Святых г.п. Бегомль': 'Rector of All Saints Parish in Begoml',
    'Иерей Иоанн Николаевич Сычевич': 'Priest John (Ioann) Sychevich',
    'Дата хиротонии': 'Date of Ordination',
    '6 июля 2014 года': 'July 6, 2014',
    'Место обучения': 'Theological Education',
    'Витебская духовная семинария (выпуск 2013 года)': 'Vitebsk Theological Seminary (Class of 2013)',
    'Несомые послушания': 'Church Obediences',
    'Настоятель прихода храма Всех Святых и храма-часовни Рождества Пресвятой Богородицы г.п. Бегомль, помощник благочинного Докшицкого церковного округа по миссионерской работе':
      'Rector of All Saints Parish and the Chapel-Church of the Nativity of the Most Holy Theotokos in Begoml; Assistant Dean of the Dokshitsy District for Missionary Work',
    'Отец Иоанн совершает богослужения и церковные Таинства в г.п. Бегомль, духовно окормляет приходскую общину, проводит просветительские встречи и беседы с молодёжью, детьми и жителями посёлка, а также возглавляет труды по архивному изысканию и поэтапному возрождению исторического каменного храма Всех Святых XIX века.':
      'Father John celebrates the Divine Services and Holy Mysteries in Begoml, provides spiritual care to the parish community, holds educational meetings with youth, children, and local residents, and leads the archival research and step-by-step restoration of the historic 19th-century stone Church of All Saints.',
    'Фотолетопись пастырского служения': 'Pastoral Ministry Photo Chronicle',
    'За великопостным богослужением': 'At a Great Lenten Service',
    'Молитвенное чтение за аналоем в храме': 'Prayerful reading at the analogion in church',
    'С Архиепископом Витебским Димитрием': 'With Archbishop Dimitry of Vitebsk',
    'Во время торжеств, посвящённых 100-летию со дня смерти Патриарха Тихона':
      'During celebrations marking the 100th anniversary of the repose of St. Tikhon, Patriarch of Moscow',
    'Праздник Крещения Господня': 'Feast of the Theophany of the Lord',
    'Чин великого освящения воды на Богоявление': 'The Rite of the Great Blessing of Waters on Theophany',
    'Лепка Сретенской свечи': 'Making the Candlemas (Sretenskaya) Candle',
    'Традиционное для прихода занятие — совместная лепка Сретенской свечи':
      'Traditional parish craft — making the Sretenskaya candle together',
    'В Пасху с детьми школы-интерната': 'On Pascha with Children of the Boarding School',
    'Пасхальное поздравление воспитанников Бегомльской специальной школы-интерната':
      'Paschal greeting for the children of the Begoml special boarding school',
    'В Бегомльском Доме культуры': 'At the Begoml House of Culture',
    'Духовно-просветительская встреча в Бегомльском городском Доме культуры':
      'Spiritual and educational meeting at the Begoml Community House of Culture',
    'Прихожанам и благотворителям': 'For Parishioners & Benefactors',
    'Требы, Таинства и Пожертвования': 'Sacraments, Commemorations & Donations',
    'Ознакомьтесь с порядком совершения Таинств и поддержите восстановление исторического храма Всех Святых в Бегомле.':
      'Learn about Holy Sacraments in our parish and support the restoration of historic All Saints Church in Begoml.',
    'Подайте записку о здравии или об упокоении онлайн, ознакомьтесь с порядком Таинств и поддержите восстановление храма Всех Святых.':
      'Submit a commemoration slip for the Divine Liturgy, learn about Holy Sacraments, and support the restoration of All Saints Church.',
    '🕯 Заказ треб и Таинства': '🕯 Holy Sacraments & Parish Needs',
    'В нашем храме совершаются все уставные православные Таинства и требы. По любому духовному вопросу вы всегда можете обратиться лично к настоятелю.':
      'All canonical Orthodox Sacraments and services of need are celebrated in our church. You are always welcome to contact the Rector personally with any spiritual question.',
    'Возрождение исторической святыни XIX века в Бегомле ведётся всем миром. Сердечно благодарим каждого жертвователя — за всех благотворителей и устроителей храма возносится сугубая церковная молитва!':
      'The restoration of Begoml’s historic 19th-century Orthodox shrine is carried out by common effort. We warmly thank every donor — special prayers are offered at every Liturgy for all benefactors and builders of the church!',
    'Получатель': 'Beneficiary',
    'Религиозная община «Приход храма Всех Святых г.п. Бегомль Докшицкого района Полоцкой епархии Русской Православной Церкви Московского Патриархата Белорусского Экзархата»':
      'Religious Community "Parish of All Saints Church in Begoml, Dokshitsy District, Diocese of Polotsk, Russian Orthodox Church (Moscow Patriarchate, Belarusian Exarchate)"',
    'Банк и БИК': 'Bank & BIC / SWIFT',
    'ОАО «Беларусьбанк» (БИК: AKBBBY2X)': 'JSC "ASB Belarusbank" (BIC: AKBBBY2X)',
    'Расчётный счёт (IBAN)': 'Account Number (IBAN)',
    'УНП / Назначение платежа': 'Tax ID (UNP) / Payment Purpose',
    'УНП: 300539211 · Пожертвование на уставную деятельность и восстановление храма Всех Святых':
      'UNP: 300539211 · Donation for parish ministry and restoration of All Saints Church',
    'Оплата через ЕРИП': 'Payment via ERIP (in Belarus)',
    'Система «Расчёт» (ЕРИП) → Сервис E-POS → внести лицевой счёт: 30729-1-1':
      'ERIP System → E-POS Service ("Сервис E-POS") → Account Number: 30729-1-1',
    '📋 Скопировать банковские реквизиты': '📋 Copy Bank Details',
    '💳 Скопировать лицевой счёт E-POS: 30729-1-1': '💳 Copy E-POS Account Code: 30729-1-1',
    'Мы всегда рады вам': 'You Are Always Welcome',
    'Контакты и как добраться': 'Contacts & Directions',
    'Храмовый комплекс расположен в г.п. Бегомль недалеко от трассы М3 (Минск — Витебск). Действующий храм-часовня Рождества Пресвятой Богородицы находится рядом с историческим зданием церкви Всех Святых.':
      'The church complex is located in Begoml just off the M3 Highway (Minsk — Vitebsk). The active Chapel-Church of the Nativity of the Most Holy Theotokos stands right beside the historic stone Church of All Saints.',
    'Адрес прихода': 'Parish Address',
    '211730, Республика Беларусь, Витебская обл., Докшицкий район, г.п. Бегомль, ул. Октябрьская, 1':
      '1 Oktyabrskaya St., Begoml, Dokshitsy District, Vitebsk Region, 211730, Belarus',
    'Телефон для связи и записи на требы': 'Phone (Inquiries & Sacraments)',
    'Когда открыт храм': 'Opening Hours',
    'Во время богослужений, а также по предварительной договорённости со священником':
      'During scheduled services, as well as by prior arrangement with the priest',
    'Координаты для навигатора': 'GPS Coordinates',
    'Скопировать': 'Copy',
    'Трасса М3 (Минск — Витебск)': 'M3 Highway (Minsk — Vitebsk)',
    'ул. Октябрьская / ул. Ленинская': 'Oktyabrskaya St. / Leninskaya St.',
    'Храм Всех Святых': 'All Saints Church',
    'Построить маршрут на карте в 1 нажатие:': 'Open route in navigation app in 1 click:',
    'Яндекс Карты ↗': 'Yandex Maps ↗',
    'Google Карты ↗': 'Google Maps ↗',
    'Храм Всех Святых (Бегомль) — Приход храма Всех Святых г.п. Бегомль':
      'All Saints Church (Begoml) — Parish of All Saints Church in Begoml',
    'Разделы сайта': 'Website Sections',
    'Новости прихода': 'Parish News',
    'История храма Всех Святых': 'History of All Saints Church',
    'На восстановление святыни': 'Support Church Restoration',
    'Для настоятеля и помощников': 'For Rector & Parish Staff',
    'Публикация новостей с телефона, обновление расписания служб и реквизитов:':
      'Publish news from phone, update service schedule and parish details:',
    '🔑 Вход для настоятеля': '🔑 Rector Login',
    'Во славу Божию · г.п. Бегомль, Докшицкий район': 'To the Glory of God · Begoml, Dokshitsy District',
    'Поделиться с прихожанами:': 'Share with friends:'
  };

  var MONTH_RU_TO_EN = {
    'января': 'January', 'февраля': 'February', 'марта': 'March', 'апреля': 'April',
    'мая': 'May', 'июня': 'June', 'июля': 'July', 'августа': 'August',
    'сентября': 'September', 'октября': 'October', 'ноября': 'November', 'декабря': 'December'
  };

  function translateRuDate(str) {
    var m = String(str || '').trim().match(/^(\d{1,2})\s+([а-яё]+)\s+(\d{4})\s*г\.?$/i);
    if (!m) return null;
    var mon = MONTH_RU_TO_EN[m[2].toLowerCase()];
    if (!mon) return null;
    return mon + ' ' + m[1] + ', ' + m[3];
  }

  function saveOrigHtml(el) {
    if (!el || el.dataset.ruOrigSaved === '1') return;
    el.dataset.ruOrigHtml = el.innerHTML;
    el.dataset.ruOrigSaved = '1';
  }

  function setEnOrRestoreHtml(el, enHtml, lang) {
    if (!el) return;
    saveOrigHtml(el);
    if (lang === 'en') {
      if (el.innerHTML !== enHtml) el.innerHTML = enHtml;
    } else if (el.dataset.ruOrigSaved === '1') {
      if (el.innerHTML !== el.dataset.ruOrigHtml) el.innerHTML = el.dataset.ruOrigHtml;
    }
  }

  function setEnOrRestoreText(el, lang) {
    if (!el) return;
    if (el.children && el.children.length > 0) return;
    if (el.dataset.ruTextSaved !== '1') {
      el.dataset.ruOrigText = el.textContent;
      el.dataset.ruTextSaved = '1';
    }
    var origTrim = (el.dataset.ruOrigText || '').trim();
    if (lang === 'en') {
      if (EXACT_TEXT_EN[origTrim]) {
        el.textContent = EXACT_TEXT_EN[origTrim];
        return;
      }
      var dtEn = translateRuDate(origTrim);
      if (dtEn) {
        el.textContent = dtEn;
        return;
      }
      if (/^©\s*\d{4}/.test(origTrim) && origTrim.indexOf('Все права защищены') !== -1) {
        var yr = origTrim.match(/\d{4}/)[0];
        el.textContent = '© ' + yr + ' Parish of All Saints Church in Begoml. All rights reserved.';
      }
    } else if (el.dataset.ruTextSaved === '1') {
      el.textContent = el.dataset.ruOrigText;
    }
  }

  var HISTORY_EN_PARAS = [
    '<strong>All Saints Church in the urban settlement of Begoml</strong> (Dokshitsy District, Vitebsk Region, Belarus) was erected in <strong>1876–1886</strong> on the site of an older church using state treasury funds and voluntary offerings of parishioners. Built in the majestic Russian-Byzantine Revival style out of massive fieldstone boulders and red brick, with walls over a meter thick and a multi-domed crown, it was rightly renowned as one of the finest stone churches of the Governorate.',
    'The first clergy of the church were Priest Alexy Yunatskevich and Reader Mikhail Krikunov. Local elders of Begoml also preserved a touching folk legend: during the raising of the walls, a tame bear used to come out to the builders and help lift heavy stones onto the scaffolding.',
    'In the early 1930s the church was closed and desecrated: its bell tower was demolished and its iconostasis destroyed. During World War II the altar wall suffered heavy damage, and in the postwar decades a factory occupied the building. In <strong>1991</strong> the sanctuary was returned to the Russian Orthodox Church (Moscow Patriarchate, Belarusian Exarchate), and in <strong>2008</strong> it was entered into the State List of Historical and Cultural Values of the Republic of Belarus.',
    'Today the parish leads a full liturgical life: right beside the ancient stone walls stands the bright active <strong>Chapel-Church of the Nativity of the Most Holy Theotokos</strong>, and a Sunday school serves local children. Through the labors of the Rector, Priest John Sychevich, the original architectural blueprints of All Saints Church were discovered in the archives of St. Petersburg, engineering surveys were completed, and step-by-step preparation is underway for the long-awaited restoration of historic All Saints Church.'
  ];

  var TREBY_LIST_EN = [
    '<strong>Commemoration Slips ("For Health" &amp; "For Repose"):</strong> accepted before the start of Divine Liturgy for Proskomedia and Liturgical commemoration.',
    '<strong>Sacrament of Holy Baptism:</strong> celebrated by prior appointment following a catechetical conversation with parents and godparents.',
    '<strong>Confession &amp; Holy Communion:</strong> celebrated at every Sunday and feast-day Liturgy. Seriously ill parishioners are visited by the priest at home.',
    '<strong>Holy Matrimony, Blessing of Homes &amp; Vehicles:</strong> arranged for a convenient day and time directly with the parish Rector.'
  ];

  var FOREIGN_DONATION_HTML_EN =
    '<div style="font-weight:700;color:var(--bg-dark);font-size:1.02rem;margin-bottom:8px;">' +
      '🌍 How to Donate Outside Belarus (USA, Europe, Russia &amp; Worldwide — Mastercard &amp; Mir)' +
    '</div>' +
    '<ol style="margin:0 0 12px 18px;padding:0;font-size:0.9rem;color:#3d3527;line-height:1.58;">' +
      '<li>Click the button below — Belarus’s official banking gateway <strong>"ERIP Without Borders"</strong> will open (account number <code>30729-1-1</code> is copied to your clipboard automatically).</li>' +
      '<li>On the gateway page, click the top item <strong>"Сервис E-POS"</strong> (E-POS Service) → paste account number <strong>30729-1-1</strong> and continue.</li>' +
      '<li>Enter your Full Name and donation amount <strong>in Belarusian Rubles (BYN)</strong> — your bank will convert USD, EUR, or RUB automatically at its exchange rate.</li>' +
      '<li>Pay with any foreign <strong>Mastercard</strong> (USA, Europe &amp; worldwide) or Russian <strong>Mir</strong> card <span style="color:var(--text-muted);">(5% gateway fee)</span>.</li>' +
    '</ol>' +
    '<a href="https://erip.paritetbank.by/" target="_blank" rel="noopener" id="russiaMirPayBtn" data-epos="30729-1-1" class="btn btn-gold" style="width:100%;text-align:center;justify-content:center;">' +
      '🌍 Donate by Foreign Card (Mastercard / Mir) ↗' +
    '</a>';

  var ZAPISKA_FOREIGN_DONATION_HTML_EN = FOREIGN_DONATION_HTML_EN.replace('id="russiaMirPayBtn"', 'id="zapRussiaMirPayBtn"');

  function applyRichBlocks(lang) {
    // Document title
    if (!document.documentElement.dataset.ruTitleSaved) {
      document.documentElement.dataset.ruTitle = document.title;
      document.documentElement.dataset.ruTitleSaved = '1';
    }
    document.documentElement.lang = lang === 'en' ? 'en' : 'ru';
    if (document.querySelector('.hero h1')) {
      document.title = lang === 'en'
        ? 'All Saints Church (Begoml, Belarus) — Official Parish Website'
        : document.documentElement.dataset.ruTitle;
    }

    // Mobile menu button
    var mBtn = document.getElementById('mobileMenuBtn');
    var nav = document.getElementById('mainNav');
    if (mBtn) {
      var isOpen = nav && nav.classList.contains('open');
      mBtn.textContent = lang === 'en'
        ? (isOpen ? '✕ Close' : '☰ Menu')
        : (isOpen ? '✕ Закрыть' : '☰ Меню');
    }

    // Hero H1
    var heroH1 = document.querySelector('.hero h1');
    setEnOrRestoreHtml(
      heroH1,
      'All Saints Church (Begoml)<span style="display:block;font-size:0.54em;font-weight:600;color:var(--gold-light);margin-top:8px;letter-spacing:0.01em;">All Saints Orthodox Parish in Begoml, Belarus · Official Website</span>',
      lang
    );

    // History 4 paragraphs
    var histParas = document.querySelectorAll('#about .history-prose p');
    histParas.forEach(function (p, idx) {
      if (HISTORY_EN_PARAS[idx]) setEnOrRestoreHtml(p, HISTORY_EN_PARAS[idx], lang);
    });

    // Gallery credits
    var galCredits = document.querySelector('.gallery-credits');
    setEnOrRestoreHtml(
      galCredits,
      'We gratefully thank BELTA.BY, sobory.ru, photographer Ivan Bai, <a href="http://planetabelarus.by" target="_blank" rel="noopener">planetabelarus.by</a>, Wikipedia, and other authors for the photographs.',
      lang
    );

    // Treby list items
    var trebyItems = document.querySelectorAll('#treby .treby-list li');
    trebyItems.forEach(function (li, idx) {
      if (TREBY_LIST_EN[idx]) setEnOrRestoreHtml(li, TREBY_LIST_EN[idx], lang);
    });

    // Donations heading(s) with Orthodox cross
    document.querySelectorAll('#treby .info-card h3').forEach(function (h3) {
      var raw = h3.textContent || '';
      if (raw.indexOf('На восстановление храма Всех Святых') !== -1 || h3.dataset.isRestorH3 === '1') {
        h3.dataset.isRestorH3 = '1';
        setEnOrRestoreHtml(
          h3,
          '<span style="color:var(--gold);margin-right:4px;">☦&#xFE0E;</span> For the Restoration of All Saints Church',
          lang
        );
      }
    });

    // Foreign card donation boxes (both main #treby and optional #zapiskaSuccessPanel)
    var mainMirBtn = document.getElementById('russiaMirPayBtn');
    if (mainMirBtn && mainMirBtn.parentElement) {
      setEnOrRestoreHtml(mainMirBtn.parentElement, FOREIGN_DONATION_HTML_EN, lang);
    }
    var zapMirBtn = document.getElementById('zapRussiaMirPayBtn');
    if (zapMirBtn && zapMirBtn.parentElement) {
      setEnOrRestoreHtml(zapMirBtn.parentElement, ZAPISKA_FOREIGN_DONATION_HTML_EN, lang);
    }

    // Optional local #zapiska commemoration slip UI
    var zapStepWrite = document.getElementById('zapiskaStepWrite');
    if (zapStepWrite) {
      var zapKicker = zapStepWrite.querySelector('.section-kicker');
      setEnOrRestoreHtml(zapKicker, 'Commemoration at the Divine Liturgy', lang);
      var zapSub = zapStepWrite.querySelector('p');
      setEnOrRestoreHtml(zapSub, 'Choose slip type, enter Christian names, and click "Submit Slip"', lang);
      var ruleBox = document.querySelector('#zapiskaPaper div[style*="border:1px solid var(--slip-accent)"]');
      setEnOrRestoreHtml(
        ruleBox,
        '<strong style="color:var(--slip-accent);display:block;margin-bottom:2px;">Important Canonical Rule:</strong>' +
        'Please submit full baptismal names of <strong>baptized and practicing Orthodox Christians only</strong>.',
        lang
      );
      var optBtns = document.querySelectorAll('#zapiskaLiturgyChoice .zapiska-liturgy-opt');
      if (optBtns[0]) {
        var sub0 = optBtns[0].querySelector('.zapiska-liturgy-opt-sub');
        setEnOrRestoreHtml(sub0, 'In the altar before Liturgy (during the reading of the Hours)', lang);
      }
      if (optBtns[1]) {
        var sub1 = optBtns[1].querySelector('.zapiska-liturgy-opt-sub');
        setEnOrRestoreHtml(sub1, 'At Proskomedia &amp; aloud at the Divine Liturgy (Augmented Litany)', lang);
      }
      var addLBtn = document.getElementById('addZapiskaLinesBtn');
      setEnOrRestoreHtml(addLBtn, '+ Add more lines', lang);
      var senderInp = document.getElementById('zapiskaSender');
      if (senderInp) {
        if (!senderInp.dataset.ruPh) senderInp.dataset.ruPh = senderInp.placeholder;
        senderInp.placeholder = lang === 'en' ? 'Submitted by / note (optional)' : senderInp.dataset.ruPh;
      }
      var subZapBtn = document.getElementById('submitZapiskaBtn');
      setEnOrRestoreHtml(subZapBtn, '☦&#xFE0E; Submit Commemoration Slip', lang);
      var zapDonatePrompt = document.querySelector('#zapiskaSuccessPanel p[style*="font-weight:600"]');
      setEnOrRestoreHtml(
        zapDonatePrompt,
        'Our church is in need of help! If you wish to thank and support the parish with a voluntary offering — here is how:',
        lang
      );
      var anotherZapBtn = document.getElementById('writeAnotherZapiskaBtn');
      setEnOrRestoreHtml(anotherZapBtn, '✍️ Submit Another Slip', lang);
    }

    // Rector lightbox data-title / data-caption attributes
    document.querySelectorAll('#clergy .gallery-item').forEach(function (item) {
      if (!item.dataset.ruAttrSaved) {
        item.dataset.ruTitleAttr = item.getAttribute('data-title') || '';
        item.dataset.ruCapAttr = item.getAttribute('data-caption') || '';
        item.dataset.ruAttrSaved = '1';
      }
      if (lang === 'en') {
        var tEn = EXACT_TEXT_EN[item.dataset.ruTitleAttr.trim()] || item.dataset.ruTitleAttr;
        var cEn = EXACT_TEXT_EN[item.dataset.ruCapAttr.trim()] || item.dataset.ruCapAttr;
        item.setAttribute('data-title', tEn);
        item.setAttribute('data-caption', cEn);
      } else {
        item.setAttribute('data-title', item.dataset.ruTitleAttr);
        item.setAttribute('data-caption', item.dataset.ruCapAttr);
      }
    });

    // News article full view page (/news/view.html or /news/:slug)
    var artBox = document.getElementById('articleContainer');
    if (artBox) {
      var artH1 = artBox.querySelector('h1');
      if (artH1) setEnOrRestoreText(artH1, lang);
      artBox.querySelectorAll('span, a').forEach(function (el) {
        setEnOrRestoreText(el, lang);
      });
      var artContent = artBox.querySelector('.article-content');
      if (artContent) {
        if (!artContent.dataset.ruOrigSaved) {
          artContent.dataset.ruOrigHtml = artContent.innerHTML;
          artContent.dataset.ruOrigSaved = '1';
        }
        if (lang === 'en' && artContent.dataset.ruOrigHtml.indexOf('Бегомльской школе') !== -1) {
          artContent.innerHTML =
            '<p>Dear brothers and sisters! Ahead of the radiant Feast of the Nativity of Christ, we are raising funds to purchase Christmas gifts for the children at the Begoml special boarding school. We humbly ask for your support. You may also contact the Rector by phone:<br>+375 (33) 355-66-11.<br>We sincerely thank every donor — may Christ save you all!</p>';
        } else if (lang !== 'en' && artContent.dataset.ruOrigSaved === '1') {
          artContent.innerHTML = artContent.dataset.ruOrigHtml;
        }
      }
    }
  }

  function applyBegomlLang(lang) {
    if (isApplying) return;
    isApplying = true;
    try {
      window.currentBegomlLang = lang;
      try { localStorage.setItem(STORAGE_KEY, lang); } catch (_) {}

      // Update toggle buttons state
      document.querySelectorAll('.lang-switch-btn').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-lang') === lang);
      });

      // Walk leaf text elements across the page
      var selectors = [
        '.urgent-banner span',
        '.brand-text-title',
        '.brand-text-sub',
        '.main-nav a',
        '.hero-diocese',
        '.hero-lead',
        '.hero-actions a',
        '.hero-card-title',
        '.mini-schedule-top span',
        '.mini-schedule-service',
        '.hero-card-footer span',
        '.hero-card-footer a',
        '.section-kicker',
        '.section-title',
        '.section-desc',
        '.news-category',
        '.news-date',
        '.news-card-title a',
        '.news-summary',
        '.news-read-more',
        '.news-grid > p',
        '.schedule-note-bar',
        '.schedule-day',
        '.schedule-sublabel',
        '.schedule-service-title',
        '.schedule-service-note',
        '.timeline h3',
        '.timeline-year',
        '.timeline-text',
        '.pre-destruction-title',
        '.pre-destruction-sub',
        '.rector-portrait-caption',
        '.clergy-role',
        '.clergy-name',
        '.rector-fact-label',
        '.rector-fact-val',
        '#clergy .rector-profile-box p',
        '.rector-ministry-title',
        '#clergy .gallery-caption strong',
        '#clergy .gallery-caption span',
        '#treby .info-card h3',
        '#treby .info-card > p',
        '.req-label',
        '.req-val',
        '#copyRequisitesBtn',
        '#zapCopyReqBtn',
        '#copyEposBtn',
        '#zapCopyEposBtn',
        '.contact-detail-label',
        '.contact-detail-value',
        '#copyCoordsBtn',
        '#contacts svg text',
        '#contacts .map-card span',
        '#contacts .map-card a',
        '.site-footer div',
        '.site-footer p',
        '.site-footer a',
        '.footer-bottom span'
      ];

      document.querySelectorAll(selectors.join(',')).forEach(function (el) {
        setEnOrRestoreText(el, lang);
      });

      applyRichBlocks(lang);
    } finally {
      isApplying = false;
    }
  }

  window.applyBegomlLang = applyBegomlLang;

  function injectHeaderSwitcher() {
    var headerInner = document.querySelector('.header-inner');
    if (!headerInner || headerInner.querySelector('.lang-switch')) return;

    var sw = document.createElement('div');
    sw.className = 'lang-switch';
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-label', 'Language / Язык');
    sw.innerHTML =
      '<button type="button" class="lang-switch-btn' + (window.currentBegomlLang === 'ru' ? ' active' : '') + '" data-lang="ru">RU</button>' +
      '<button type="button" class="lang-switch-btn' + (window.currentBegomlLang === 'en' ? ' active' : '') + '" data-lang="en">EN</button>';

    sw.addEventListener('click', function (e) {
      var btn = e.target.closest('.lang-switch-btn');
      if (!btn) return;
      var targetLang = btn.getAttribute('data-lang') || 'ru';
      applyBegomlLang(targetLang);
    });

    headerInner.appendChild(sw);
  }

  function boot() {
    injectHeaderSwitcher();
    if (window.currentBegomlLang === 'en') {
      applyBegomlLang('en');
    }

    // Observe dynamic hydration containers (news, schedule, articleContainer)
    var watchTargets = [
      document.querySelector('.news-grid'),
      document.querySelector('.schedule-list'),
      document.getElementById('articleContainer')
    ].filter(Boolean);

    if (watchTargets.length && window.MutationObserver) {
      var obs = new MutationObserver(function () {
        if (!isApplying && window.currentBegomlLang === 'en') {
          applyBegomlLang('en');
        }
      });
      watchTargets.forEach(function (t) {
        obs.observe(t, { childList: true, subtree: true });
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

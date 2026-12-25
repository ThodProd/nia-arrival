/* NIA Arrival Card — configurator (runs only on the GitHub Pages origin).
   All personal data stays in this browser's localStorage. No network requests are made. */
(function () {
  'use strict';

  var STORAGE_KEY = 'nia-arrival-config-v1';
  var MAX_TRAVELERS = 4;
  var PHOTO_LIMIT = 102400;
  var ADDR_LIMIT = 100;
  var ALLOWED_ADDR_RE = /^[\u4e00-\u9fa5a-zA-Z0-9\u00b7\u3000-\u303F\uFF00-\uFF60\u0020-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u007E]+$/;

  var ENTRY_CITY = { code: '222400', name: '延边朝鲜族自治州', label: 'Яньбянь-Корейский автономный округ (Яньбянь)' };

  var PURPOSES = [
    { value: '3', label: 'Туризм / отдых' },
    { value: '2', label: 'Визит' },
    { value: '1', label: 'Конференция / бизнес' },
    { value: '4', label: 'Посещение родственников или друзей' },
    { value: '5', label: 'Трудоустройство' },
    { value: '6', label: 'Учёба' },
    { value: '7', label: 'На постоянное место жительства' },
    { value: '8', label: 'Возвращение к месту постоянного проживания' },
    { value: '9', label: 'Иное' },
    { value: 'A', label: 'Обслуживание (сотрудники)' },
    { value: 'W', label: 'Дипломатия / служба' },
    { value: 'G', label: 'Транзит' }
  ];
  var TRANSPORTS = [
    { value: '4', label: 'Автомобиль / автобус' },
    { value: '5', label: 'Пешком' },
    { value: '3', label: 'Поезд' },
    { value: '1', label: 'Судно' },
    { value: '9', label: 'Автомобиль и пешком' }
  ];

  var REGIONS = window.NIA_REGIONS || { provinces: [], ports: [] };
  var LIVE_CONFIRM = 'Включить БОЕВОЙ РЕЖИМ?\n\nПри нажатии закладки на сайте NIA данные будут РЕАЛЬНО отправлены в NIA и появится QR-код.\n\nВключайте этот режим только в день поездки, когда готовы отправить карту.';

  var cfg = null;
  var saveTimer = null;
  var toastTimer = null;
  var lastSaved = null;

  var $ = function (id) { return document.getElementById(id); };

  // ---------------------------------------------------------------- utils

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function byteLen(s) {
    if (window.TextEncoder) return new TextEncoder().encode(String(s)).length;
    return unescape(encodeURIComponent(String(s))).length;
  }
  function b64Bytes(s) {
    if (!s) return 0;
    s = String(s);
    var pad = s.slice(-2) === '==' ? 2 : (s.slice(-1) === '=' ? 1 : 0);
    return Math.floor(s.length * 3 / 4) - pad;
  }
  function fmtBytes(n) {
    if (n < 1024) return n + ' Б';
    return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' КБ';
  }
  function isValidDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))) return false;
    var d = new Date(s + 'T00:00:00');
    if (isNaN(d.getTime())) return false;
    var p = s.split('-');
    return d.getFullYear() === +p[0] && d.getMonth() + 1 === +p[1] && d.getDate() === +p[2];
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function nowTime() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function portKnown(code) {
    for (var i = 0; i < REGIONS.ports.length; i++) if (REGIONS.ports[i].value === String(code)) return REGIONS.ports[i];
    return null;
  }
  function portFromConfig(p) {
    var known = p && portKnown(p.value);
    if (known) return { value: known.value, text: known.text, enText: known.enText };
    return null;
  }
  function provinceByCode(code) {
    for (var i = 0; i < REGIONS.provinces.length; i++) if (REGIONS.provinces[i].code === String(code)) return REGIONS.provinces[i];
    return null;
  }
  function provinceCities(prov) {
    if (!prov) return [];
    if (prov.children && prov.children.length) return prov.children;
    return [{ code: prov.code, name: prov.name }];
  }

  function toast(text, kind) {
    var el = $('toast');
    if (!el) return;
    el.textContent = text;
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 4200);
  }

  // ---------------------------------------------------------------- config model

  function blankTraveler(label) {
    return {
      label: label || '',
      idType: '14', idNumber: '', surname: '', given: '', sex: '1', birthDate: '',
      nation: 'RUS', phone: '', email: '', photo: '',
      signature: { png: '', agreed: false }
    };
  }

  function defaultConfig() {
    var jl = provinceByCode('220000');
    var city = jl ? (provinceCities(jl).filter(function (c) { return c.code === '220100'; })[0] || provinceCities(jl)[0]) : { code: '220100', name: '长春市' };
    var port = portKnown('438') || REGIONS.ports[0] || { value: '438', text: '珲春', enText: 'Hunchun' };
    return {
      version: 1,
      mode: 'dry',
      entry: {
        date: '', purpose: '3', transport: '4',
        cityCode: ENTRY_CITY.code, cityName: ENTRY_CITY.name,
        port: { value: port.value, text: port.text, enText: port.enText || '' }
      },
      stay: {
        provinceCode: jl ? jl.code : '220000',
        cityCode: city.code,
        addrCode: city.code,
        addrName: (jl ? jl.name : '') + '/' + city.name,
        destCode: city.code,
        destName: city.name,
        addrDetail: '', hasInviter: '0', exitDefined: '0'
      },
      travelers: [blankTraveler('Путешественник 1'), blankTraveler('Путешественник 2')]
    };
  }

  function normalizeTraveler(t, i) {
    t = (t && typeof t === 'object') ? t : {};
    var b = blankTraveler('Путешественник ' + (i + 1));
    var o = {};
    o.label = String(t.label == null ? b.label : t.label).slice(0, 40);
    o.idType = '14';
    o.idNumber = String(t.idNumber == null ? '' : t.idNumber);
    o.surname = String(t.surname == null ? '' : t.surname).toUpperCase();
    o.given = String(t.given == null ? '' : t.given).toUpperCase();
    o.sex = t.sex === '2' ? '2' : (t.sex === '1' ? '1' : '1');
    o.birthDate = String(t.birthDate == null ? '' : t.birthDate);
    o.nation = 'RUS';
    o.phone = String(t.phone == null ? '' : t.phone);
    o.email = String(t.email == null ? '' : t.email);
    o.photo = String(t.photo == null ? '' : t.photo);
    var sig = (t.signature && typeof t.signature === 'object') ? t.signature : {};
    o.signature = { png: String(sig.png == null ? '' : sig.png), agreed: !!sig.agreed };
    return o;
  }

  function syncStay(c) {
    var prov = provinceByCode(c.stay.provinceCode) || provinceByCode('220000') || REGIONS.provinces[0];
    if (!prov) return;
    c.stay.provinceCode = prov.code;
    var cities = provinceCities(prov);
    var city = cities.filter(function (x) { return x.code === String(c.stay.cityCode); })[0] || cities[0];
    c.stay.cityCode = city.code;
    c.stay.addrCode = city.code;
    c.stay.addrName = prov.name + '/' + city.name;
    c.stay.destCode = city.code;
    c.stay.destName = city.name;
  }

  function normalizeConfig(raw) {
    var def = defaultConfig();
    raw = (raw && typeof raw === 'object') ? raw : {};
    var re = (raw.entry && typeof raw.entry === 'object') ? raw.entry : {};
    var rs = (raw.stay && typeof raw.stay === 'object') ? raw.stay : {};
    var c = { version: 1, mode: raw.mode === 'live' ? 'live' : 'dry' };

    c.entry = {
      date: String(re.date == null ? '' : re.date),
      purpose: PURPOSES.some(function (p) { return p.value === String(re.purpose); }) ? String(re.purpose) : '3',
      transport: TRANSPORTS.some(function (p) { return p.value === String(re.transport); }) ? String(re.transport) : '4',
      cityCode: ENTRY_CITY.code,
      cityName: ENTRY_CITY.name,
      port: portFromConfig(re.port) || def.entry.port
    };

    c.stay = {
      provinceCode: String(rs.provinceCode == null ? def.stay.provinceCode : rs.provinceCode),
      cityCode: String(rs.cityCode == null ? '' : rs.cityCode),
      addrCode: '', addrName: '', destCode: '', destName: '',
      addrDetail: String(rs.addrDetail == null ? '' : rs.addrDetail),
      hasInviter: rs.hasInviter === '1' ? '1' : '0',
      exitDefined: rs.exitDefined === '1' ? '1' : '0'
    };
    syncStay(c);

    var arr = Array.isArray(raw.travelers) ? raw.travelers : def.travelers;
    c.travelers = arr.slice(0, MAX_TRAVELERS).map(normalizeTraveler);
    if (!c.travelers.length) c.travelers = def.travelers;
    c.travelers.forEach(function (t) { if (!t.label.trim()) t.label = 'Путешественник'; });
    return c;
  }

  function loadStored() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore broken storage */ }
    return null;
  }

  function persist(silent) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
      lastSaved = new Date();
      updateSavePill();
      return true;
    } catch (e) {
      toast('Не удалось сохранить в браузере: ' + (e && e.message ? e.message : e), 'err');
      return false;
    }
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { persist(true); }, 250);
  }

  // ---------------------------------------------------------------- validation

  function validateTraveler(t) {
    var e = [];
    if (!/^[A-Z][A-Z' -]*$/.test(String(t.surname || ''))) e.push('Фамилия — латинскими заглавными буквами, как в загранпаспорте');
    if (!/^[A-Z][A-Z' -]*$/.test(String(t.given || ''))) e.push('Имя — латинскими заглавными буквами, как в загранпаспорте');
    if (!/^\d{6,20}$/.test(String(t.idNumber || ''))) e.push('Номер документа — только цифры (6–20 знаков), без серии и пробелов');
    if (t.sex !== '1' && t.sex !== '2') e.push('Не указан пол');
    if (!isValidDate(t.birthDate)) e.push('Укажите дату рождения');
    else if (t.birthDate >= todayStr()) e.push('Дата рождения не может быть в будущем');
    var phone = String(t.phone || '').replace(/[\s\-()]/g, '');
    if (!/^\+?\d{7,15}$/.test(phone)) e.push('Телефон — только цифры (можно + в начале), 7–15 цифр');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(t.email || ''))) e.push('Укажите корректный email');
    if (t.nation !== 'RUS') e.push('Поддерживается только гражданство RUS');
    if (!t.photo) e.push('Загрузите фото страницы паспорта с данными');
    else {
      var pb = b64Bytes(t.photo);
      if (pb > PHOTO_LIMIT) e.push('Фото больше 100 КБ (' + fmtBytes(pb) + ') — NIA такое не принимает');
      else if (pb < 1000 || t.photo.slice(0, 4) !== '/9j/') e.push('Фото должно быть JPEG (загрузите через кнопку)');
    }
    if (!t.signature || !t.signature.png) e.push('Нарисуйте подпись в поле «Подпись»');
    else if (b64Bytes(t.signature.png) < 200) e.push('Подпись слишком короткая — нарисуйте её заново');
    if (!t.signature || !t.signature.agreed) e.push('Поставьте галочку «Подтверждаю, что данные и подпись верны»');
    return e;
  }

  function validateAll(c) {
    var g = [];
    if (!isValidDate(c.entry.date)) g.push('Укажите дату въезда');
    if (!PURPOSES.some(function (p) { return p.value === c.entry.purpose; })) g.push('Выберите цель въезда');
    if (!TRANSPORTS.some(function (p) { return p.value === c.entry.transport; })) g.push('Выберите способ въезда');
    if (!portKnown(c.entry.port && c.entry.port.value)) g.push('Выберите КПП въезда');
    if (!c.stay || !c.stay.addrCode || !c.stay.addrName || !c.stay.destCode || !c.stay.destName) g.push('Выберите адрес пребывания');
    var detail = String(c.stay && c.stay.addrDetail || '');
    var bytes = byteLen(detail);
    if (!detail.trim()) g.push('Укажите полный адрес отеля');
    else {
      if (bytes > ADDR_LIMIT) g.push('Адрес длиннее 100 байт (' + bytes + ') — сократите');
      if (!ALLOWED_ADDR_RE.test(detail)) g.push('Адрес: только латиница, цифры, пробелы, знаки пунктуации или иероглифы (кириллица не допускается)');
    }
    if (c.stay.hasInviter !== '0') g.push('Приглашающая сторона: поддерживается только вариант «Нет»');
    if (c.stay.exitDefined !== '0') g.push('Маршрут выезда: поддерживается только вариант «не подтверждён»');
    if (!Array.isArray(c.travelers) || !c.travelers.length) g.push('Добавьте хотя бы одного путешественника');
    var byT = (c.travelers || []).map(validateTraveler);
    var allOk = g.length === 0 && byT.every(function (x) { return x.length === 0; });
    return { global: g, byTraveler: byT, allOk: allOk };
  }

  // ---------------------------------------------------------------- rendering

  function buildStaticSelects() {
    $('entryPurpose').innerHTML = PURPOSES.map(function (p) {
      return '<option value="' + esc(p.value) + '">' + esc(p.label) + '</option>';
    }).join('');
    $('entryTransport').innerHTML = TRANSPORTS.map(function (p) {
      return '<option value="' + esc(p.value) + '">' + esc(p.label) + '</option>';
    }).join('');
    $('entryCity').innerHTML = '<option value="' + esc(ENTRY_CITY.code) + '">' + esc(ENTRY_CITY.label) + '</option>';
    $('entryPort').innerHTML = REGIONS.ports.map(function (p) {
      return '<option value="' + esc(p.value) + '">' + esc(p.text + ' (' + p.enText + ') · код ' + p.value) + '</option>';
    }).join('');
    $('stayProvince').innerHTML = REGIONS.provinces.map(function (p) {
      return '<option value="' + esc(p.code) + '">' + esc(p.name) + '</option>';
    }).join('');
  }

  function renderMode() {
    $('modeDry').checked = cfg.mode !== 'live';
    $('modeLive').checked = cfg.mode === 'live';
    $('modeDryCard').classList.toggle('selected', cfg.mode !== 'live');
    $('modeLiveCard').classList.toggle('selected', cfg.mode === 'live');
    var note = $('modeNote');
    if (cfg.mode === 'live') {
      note.className = 'note note-live';
      note.innerHTML = '<b>Сейчас включён боевой режим.</b> Нажатие закладки на сайте NIA реально отправит карту и покажет QR-код. После поездки верните режим «Проверка без отправки».';
    } else {
      note.className = 'note';
      note.innerHTML = '<b>Сейчас: проверка без отправки.</b> На сайте NIA форма заполнится, но запрос на сохранение будет перехвачен и остановлен — вы увидите сводку и контрольные проверки.';
    }
  }

  function renderEntry() {
    $('entryDate').value = cfg.entry.date;
    $('entryPurpose').value = cfg.entry.purpose;
    $('entryTransport').value = cfg.entry.transport;
    $('entryCity').value = cfg.entry.cityCode;
    $('entryPort').value = cfg.entry.port.value;
  }

  function renderStayCities() {
    var prov = provinceByCode(cfg.stay.provinceCode) || REGIONS.provinces[0];
    var cities = provinceCities(prov);
    if (!cities.some(function (x) { return x.code === cfg.stay.cityCode; })) cfg.stay.cityCode = cities[0].code;
    $('stayCity').innerHTML = cities.map(function (c) {
      return '<option value="' + esc(c.code) + '">' + esc(c.name) + '</option>';
    }).join('');
    $('stayCity').value = cfg.stay.cityCode;
  }

  function updateStayPreview() {
    syncStay(cfg);
    $('destPreview').textContent = cfg.stay.destName + ' (' + cfg.stay.destCode + ') · регион адреса: ' + cfg.stay.addrName;
    var bytes = byteLen(cfg.stay.addrDetail);
    var el = $('addrBytes');
    el.textContent = bytes + ' / ' + ADDR_LIMIT + ' байт';
    el.classList.toggle('over', bytes > ADDR_LIMIT);
    $('addrDetail').classList.toggle('invalid', bytes > ADDR_LIMIT || (cfg.stay.addrDetail.length > 0 && !ALLOWED_ADDR_RE.test(cfg.stay.addrDetail)));
  }

  function renderStay() {
    $('stayProvince').value = cfg.stay.provinceCode;
    renderStayCities();
    $('addrDetail').value = cfg.stay.addrDetail;
    $('hasInviter').value = '0';
    $('exitDefined').value = '0';
    updateStayPreview();
  }

  function renderTravelers() {
    var host = $('travelers');
    var html = '';
    cfg.travelers.forEach(function (t, i) {
      var photoHtml = t.photo
        ? '<img alt="Фото страницы паспорта: ' + esc(t.label) + '" src="data:image/jpeg;base64,' + t.photo + '">'
        : '<span>Нет фото<br>загрузите страницу<br>паспорта с данными</span>';
      html += '<div class="traveler" data-index="' + i + '">' +
        '<div class="traveler-head">' +
          '<div class="t-title">' +
            '<span class="t-num">' + (i + 1) + '</span>' +
            '<input type="text" class="t-label" data-f="label" value="' + esc(t.label) + '" maxlength="40" aria-label="Имя путешественника">' +
            '<span class="badge" data-role="badge"></span>' +
          '</div>' +
          (cfg.travelers.length > 1 ? '<button type="button" class="btn-icon" data-act="removeTraveler" title="Удалить путешественника">Удалить</button>' : '') +
        '</div>' +
        '<div class="traveler-body">' +
          '<div class="photo-col">' +
            '<div class="photo-frame' + (t.photo ? ' has-photo' : '') + '">' + photoHtml + '</div>' +
            '<label class="btn btn-small">Загрузить другое фото<input type="file" accept="image/*" data-photo="' + i + '" hidden></label>' +
            '<p class="hint">' + (t.photo ? 'JPEG ' + fmtBytes(b64Bytes(t.photo)) + ' (лимит NIA — 100 КБ).' : 'JPEG, не более 100 КБ — сожмём автоматически.') + '</p>' +
            '<p class="hint">Лучше загружать нижнюю половину разворота (страницу с данными и MRZ).</p>' +
          '</div>' +
          '<div class="fields">' +
            '<div class="grid grid-2">' +
              '<label class="field"><span>Фамилия (латиницей, как в паспорте)</span><input type="text" data-f="surname" value="' + esc(t.surname) + '" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="IVANOV"></label>' +
              '<label class="field"><span>Имя (латиницей, как в паспорте)</span><input type="text" data-f="given" value="' + esc(t.given) + '" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="IVAN"></label>' +
              '<label class="field"><span>Пол</span><select data-f="sex">' +
                '<option value="1"' + (t.sex === '1' ? ' selected' : '') + '>Мужской</option>' +
                '<option value="2"' + (t.sex === '2' ? ' selected' : '') + '>Женский</option>' +
              '</select></label>' +
              '<label class="field"><span>Дата рождения</span><input type="date" data-f="birthDate" value="' + esc(t.birthDate) + '"></label>' +
              '<label class="field"><span>Номер документа (только цифры)</span><input type="text" data-f="idNumber" value="' + esc(t.idNumber) + '" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="123456789"></label>' +
              '<label class="field"><span>Гражданство (код NIA)</span><input type="text" value="RUS — Россия" disabled></label>' +
              '<label class="field"><span>Телефон</span><input type="tel" data-f="phone" value="' + esc(t.phone) + '" autocomplete="off" spellcheck="false" placeholder="79991234567"></label>' +
              '<label class="field"><span>Email</span><input type="email" data-f="email" value="' + esc(t.email) + '" autocomplete="off" spellcheck="false" placeholder="name@example.com"></label>' +
            '</div>' +
            '<div class="sig-block">' +
              '<div class="row-between"><b>Подпись</b><button type="button" class="btn btn-small btn-ghost" data-act="clearSig">Очистить</button></div>' +
              '<div class="sig-wrap' + (t.signature.png ? '' : ' empty') + '"><canvas data-sig="' + i + '" width="550" height="150" aria-label="Поле для подписи"></canvas></div>' +
              '<label class="check"><input type="checkbox" data-f="agreed"' + (t.signature.agreed ? ' checked' : '') + '><span>Подтверждаю, что данные, фото и подпись верны. Подпись сохранена заранее и будет подставлена в форму NIA.</span></label>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    });
    host.innerHTML = html;
    cfg.travelers.forEach(function (t, i) {
      var canvas = host.querySelector('canvas[data-sig="' + i + '"]');
      if (canvas) initSignature(canvas, i);
    });
    refreshAllTravelerStates();
  }

  function initSignature(canvas, index) {
    var t = cfg.travelers[index];
    var ctx = canvas.getContext('2d');
    function loadPng() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (!t.signature.png) return;
      var img = new Image();
      img.onload = function () {
        try { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height); } catch (e) { /* ignore */ }
      };
      img.src = 'data:image/png;base64,' + t.signature.png;
    }
    loadPng();
    var drawing = false, last = null, moved = false;
    function pos(ev) {
      var r = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - r.left) * (canvas.width / Math.max(1, r.width)),
        y: (ev.clientY - r.top) * (canvas.height / Math.max(1, r.height))
      };
    }
    canvas.addEventListener('pointerdown', function (ev) {
      if (ev.button !== undefined && ev.button !== 0) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
      drawing = true; moved = false; last = pos(ev);
    });
    canvas.addEventListener('pointermove', function (ev) {
      if (!drawing) return;
      ev.preventDefault();
      var p = pos(ev);
      if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) < 0.7) return;
      moved = true;
      ctx.strokeStyle = '#000';
      ctx.fillStyle = '#000';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last = p;
    });
    function finish(ev) {
      if (!drawing) return;
      drawing = false;
      if (!moved) return;
      t.signature.png = canvas.toDataURL('image/png').replace(/^data:.*?;base64,/, '');
      var wrap = canvas.parentElement;
      if (wrap) wrap.classList.remove('empty');
      refreshAllTravelerStates();
      renderChecklist();
      updateSavePill();
      scheduleSave();
    }
    canvas.addEventListener('pointerup', finish);
    canvas.addEventListener('pointercancel', finish);
  }

  function refreshTravelerState(i) {
    var card = $('travelers').querySelector('.traveler[data-index="' + i + '"]');
    if (!card) return;
    var t = cfg.travelers[i];
    var errs = validateTraveler(t);
    card.classList.toggle('ok', errs.length === 0);
    card.classList.toggle('bad', errs.length > 0);
    var badge = card.querySelector('[data-role="badge"]');
    if (badge) {
      badge.textContent = errs.length ? 'Проверьте данные: ' + errs.length : 'Готово';
      badge.className = 'badge ' + (errs.length ? 'badge-err' : 'badge-ok');
      badge.title = errs.join('\n');
    }
  }
  function refreshAllTravelerStates() {
    cfg.travelers.forEach(function (_, i) { refreshTravelerState(i); });
  }

  function renderChecklist() {
    var host = $('checklist');
    if (!host) return;
    var v = validateAll(cfg);
    var count = v.global.length + v.byTraveler.reduce(function (a, x) { return a + x.length; }, 0);
    var html = '<div class="checklist-summary ' + (v.allOk ? 'ok' : 'bad') + '">' +
      (v.allOk ? '✓ Все проверки пройдены — можно запускать' + (cfg.mode === 'live' ? ' (боевой режим!)' : ' (режим проверки)') : 'Найдено проблем: ' + count + ' — исправьте до поездки') +
      '</div>';
    html += '<div class="check-item ' + (v.global.length ? 'bad' : 'ok') + '"><span class="mark">' + (v.global.length ? '!' : '✓') + '</span><div><b>Въезд и пребывание</b>' +
      (v.global.length ? '<ul>' + v.global.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ' — дата, КПП, адрес и лимиты в порядке') +
      '</div></div>';
    cfg.travelers.forEach(function (t, i) {
      var errs = v.byTraveler[i] || [];
      html += '<div class="check-item ' + (errs.length ? 'bad' : 'ok') + '"><span class="mark">' + (errs.length ? '!' : '✓') + '</span><div><b>' + esc(t.label || ('Путешественник ' + (i + 1))) + '</b>' +
        (errs.length ? '<ul>' + errs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : ' — данные, фото и подпись в порядке') +
        '</div></div>';
    });
    host.innerHTML = html;
  }

  function updateSavePill() {
    var el = $('saveState');
    if (!el) return;
    var live = cfg.mode === 'live';
    el.className = 'pill ' + (live ? 'pill-live' : 'pill-ok');
    el.textContent = (live ? 'Боевой режим' : 'Проверка без отправки') + (lastSaved ? ' · сохранено ' + pad2(lastSaved.getHours()) + ':' + pad2(lastSaved.getMinutes()) + ':' + pad2(lastSaved.getSeconds()) : '');
  }

  function syncControls() {
    renderMode();
    renderEntry();
    renderStay();
    renderTravelers();
    renderChecklist();
    updateSavePill();
    $('addTravelerBtn').disabled = cfg.travelers.length >= MAX_TRAVELERS;
  }

  // ---------------------------------------------------------------- bookmarklet

  function pageBase() {
    var p = location.pathname;
    if (!/\/$/.test(p)) p = p.replace(/[^/]*$/, '');
    return location.origin + p;
  }

  function buildBookmarklet() {
    var b = pageBase();
    var code = "javascript:(function(){" +
      "var b='" + b + "';" +
      "if(location.hostname!=='s.nia.gov.cn'){alert('Закладка работает только на сайте s.nia.gov.cn. Откройте въездную карту NIA и нажмите закладку ещё раз.');return}" +
      "if(location.pathname.indexOf('/ArrivalCardFillingPC')!==0){if(confirm('Открыть страницу въездной карты NIA? После загрузки нажмите закладку ещё раз.')){location.href='https://s.nia.gov.cn/ArrivalCardFillingPC/entry-registation-home'}return}" +
      "if(window.__NIA_ARRIVAL__&&window.__NIA_ARRIVAL__.destroy){try{window.__NIA_ARRIVAL__.destroy()}catch(e){}}" +
      "var n=Date.now().toString(36)+Math.random().toString(36).slice(2,8);" +
      "window.__NIA_ARRIVAL_NONCE__=n;" +
      "var p=window.open(b+'bridge.html?nonce='+n,'niaArrivalBridge','width=460,height=620,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes');" +
      "if(!p){alert('Браузер заблокировал всплывающее окно. Разрешите всплывающие окна для s.nia.gov.cn и нажмите закладку ещё раз.');return}" +
      "var s=document.createElement('script');" +
      "s.src=b+'loader.js?nonce='+n+'&t='+Date.now();" +
      "s.onerror=function(){alert('Не удалось загрузить loader.js с сайта настроек. Проверьте интернет-соединение и нажмите закладку ещё раз.')};" +
      "document.head.appendChild(s)" +
      "})()";
    return code;
  }

  function updateBookmarklet() {
    var bm = $('bookmarklet');
    if (!bm) return;
    bm.setAttribute('href', buildBookmarklet());
  }

  // ---------------------------------------------------------------- photo compression

  function compressLoadedImage(img) {
    var w0 = img.naturalWidth, h0 = img.naturalHeight;
    if (!w0 || !h0) throw new Error('пустое изображение');
    var widths = [1400, 1300, 1200, 1100, 1000, 900, 800, 700, 600];
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');
    var fallback = null;
    for (var wi = 0; wi < widths.length; wi++) {
      var w = Math.min(w0, widths[wi]);
      var h = Math.max(1, Math.round(h0 * w / w0));
      canvas.width = w; canvas.height = h;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      var lo = 0.15, hi = 0.92, best = null;
      for (var k = 0; k < 8; k++) {
        var mid = (lo + hi) / 2;
        var data = canvas.toDataURL('image/jpeg', mid);
        var b64 = data.split(',')[1] || '';
        var bytes = b64Bytes(b64);
        if (bytes <= 102000) { best = { q: mid, b64: b64, bytes: bytes }; lo = mid; } else { hi = mid; }
      }
      if (best && best.q >= 0.5) return best.b64;
      if (best && !fallback) fallback = best;
    }
    if (fallback) return fallback.b64;
    throw new Error('не удалось сжать изображение до 100 КБ');
  }

  function compressPhotoFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try { resolve(compressLoadedImage(img)); } catch (e) { reject(e); } finally { URL.revokeObjectURL(url); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('файл не является изображением')); };
      img.src = url;
    });
  }

  function handlePhoto(file, index) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { toast('Выберите файл изображения (JPEG или PNG)', 'err'); return; }
    toast('Сжимаем фото…');
    compressPhotoFile(file).then(function (b64) {
      cfg.travelers[index].photo = b64;
      renderTravelers();
      renderChecklist();
      updateSavePill();
      scheduleSave();
      toast('Фото сохранено: ' + fmtBytes(b64Bytes(b64)) + ' (лимит 100 КБ)', 'ok');
    }).catch(function (e) {
      toast('Не удалось обработать фото: ' + (e && e.message ? e.message : e), 'err');
    });
  }

  // ---------------------------------------------------------------- event handlers

  function onModeChange(ev) {
    var val = ev.target.value;
    if (val === 'live' && cfg.mode !== 'live') {
      if (!window.confirm(LIVE_CONFIRM)) { renderMode(); return; }
      cfg.mode = 'live';
      persist(true);
      toast('Боевой режим включён. Он сохранён в браузере — не забудьте вернуть проверку после поездки.', 'err');
    } else if (val === 'dry') {
      cfg.mode = 'dry';
      persist(true);
    }
    renderMode();
    renderChecklist();
  }

  function refreshLight() {
    renderChecklist();
    updateSavePill();
  }

  function onTravelersInput(ev) {
    var el = ev.target;
    var card = el.closest ? el.closest('.traveler') : null;
    if (!card) return;
    if (el.matches && el.matches('input[type="file"]')) return;
    var i = +card.getAttribute('data-index');
    var t = cfg.travelers[i];
    if (!t) return;
    if (el.matches('[data-f]')) {
      var f = el.getAttribute('data-f');
      if (f === 'agreed') {
        t.signature.agreed = !!el.checked;
      } else if (f === 'surname' || f === 'given') {
        var up = el.value.toUpperCase();
        if (el.value !== up) el.value = up;
        t[f] = up;
      } else if (f === 'idNumber') {
        var digits = el.value.replace(/\D+/g, '');
        if (el.value !== digits) el.value = digits;
        t[f] = digits;
      } else if (f === 'label') {
        t.label = el.value;
      } else {
        t[f] = el.value;
      }
      refreshAllTravelerStates();
      refreshLight();
      scheduleSave();
    }
  }

  function onTravelersChange(ev) {
    var el = ev.target;
    if (el.matches && el.matches('input[type="file"][data-photo]')) {
      var idx = +el.getAttribute('data-photo');
      var file = el.files && el.files[0];
      el.value = '';
      handlePhoto(file, idx);
      return;
    }
    onTravelersInput(ev);
  }

  function onTravelersClick(ev) {
    var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!btn) return;
    var card = btn.closest('.traveler');
    if (!card) return;
    var i = +card.getAttribute('data-index');
    var act = btn.getAttribute('data-act');
    if (act === 'clearSig') {
      cfg.travelers[i].signature.png = '';
      renderTravelers();
      refreshLight();
      scheduleSave();
    } else if (act === 'removeTraveler') {
      if (cfg.travelers.length <= 1) return;
      var t = cfg.travelers[i];
      if (!window.confirm('Удалить путешественника «' + (t.label || ('№' + (i + 1))) + '» из настроек?')) return;
      cfg.travelers.splice(i, 1);
      renderTravelers();
      renderChecklist();
      $('addTravelerBtn').disabled = cfg.travelers.length >= MAX_TRAVELERS;
      scheduleSave();
    }
  }

  function bindEvents() {
    $('modeDry').addEventListener('change', onModeChange);
    $('modeLive').addEventListener('change', onModeChange);

    $('entryDate').addEventListener('input', function () { cfg.entry.date = this.value; refreshLight(); scheduleSave(); });
    $('entryPurpose').addEventListener('change', function () { cfg.entry.purpose = this.value; refreshLight(); scheduleSave(); });
    $('entryTransport').addEventListener('change', function () { cfg.entry.transport = this.value; refreshLight(); scheduleSave(); });
    $('entryPort').addEventListener('change', function () {
      var p = portKnown(this.value);
      if (p) cfg.entry.port = { value: p.value, text: p.text, enText: p.enText };
      refreshLight(); scheduleSave();
    });

    $('stayProvince').addEventListener('change', function () {
      cfg.stay.provinceCode = this.value;
      cfg.stay.cityCode = '';
      syncStay(cfg);
      renderStayCities();
      updateStayPreview();
      refreshLight();
      scheduleSave();
    });
    $('stayCity').addEventListener('change', function () {
      cfg.stay.cityCode = this.value;
      syncStay(cfg);
      updateStayPreview();
      refreshLight();
      scheduleSave();
    });
    $('addrDetail').addEventListener('input', function () {
      cfg.stay.addrDetail = this.value;
      updateStayPreview();
      refreshLight();
      scheduleSave();
    });

    var tr = $('travelers');
    tr.addEventListener('input', onTravelersInput);
    tr.addEventListener('change', onTravelersChange);
    tr.addEventListener('click', onTravelersClick);

    $('addTravelerBtn').addEventListener('click', function () {
      if (cfg.travelers.length >= MAX_TRAVELERS) return;
      cfg.travelers.push(blankTraveler('Путешественник ' + (cfg.travelers.length + 1)));
      renderTravelers();
      refreshLight();
      $('addTravelerBtn').disabled = cfg.travelers.length >= MAX_TRAVELERS;
      scheduleSave();
    });

    $('bookmarklet').addEventListener('click', function (ev) {
      ev.preventDefault();
      toast('Перетащите кнопку на панель закладок. Или нажмите «Скопировать код закладки».', 'ok');
    });
    $('copyBookmarklet').addEventListener('click', function () {
      var code = buildBookmarklet();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(function () {
          toast('Код закладки скопирован. Создайте закладку в браузере и вставьте код в поле URL.', 'ok');
        }, function () { window.prompt('Скопируйте код закладки:', code); });
      } else {
        window.prompt('Скопируйте код закладки:', code);
      }
    });

    $('saveBtn').addEventListener('click', function () {
      if (!persist()) return;
      renderChecklist();
      var v = validateAll(cfg);
      if (v.allOk) {
        toast('Сохранено в этом браузере. Все проверки пройдены' + (cfg.mode === 'live' ? '. Включён боевой режим!' : ' (режим проверки без отправки).'), 'ok');
      } else {
        toast('Сохранено, но есть проблемы в данных — смотрите список проверок в разделе 5.', 'err');
        $('checklist').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    $('exportBtn').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'nia-arrival-config.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      toast('JSON скачан. В файле паспортные данные, фото и подписи — храните его приватно.', 'ok');
    });

    $('importBtn').addEventListener('click', function () { $('importFile').click(); });
    $('importFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      this.value = '';
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var raw = JSON.parse(String(reader.result));
          if (!raw || typeof raw !== 'object' || !Array.isArray(raw.travelers)) throw new Error('это не файл настроек NIA Arrival');
          cfg = normalizeConfig(raw);
          cfg.mode = 'dry';
          syncControls();
          persist(true);
          updateBookmarklet();
          toast('JSON загружен. Режим — «Проверка без отправки» (боевой включается вручную).', 'ok');
        } catch (e) {
          toast('Не удалось загрузить JSON: ' + (e && e.message ? e.message : e), 'err');
        }
      };
      reader.readAsText(f);
    });

    $('resetBtn').addEventListener('click', function () {
      if (!window.confirm('Сбросить ВСЕ данные (путешественников, фото, подписи, адрес) в этом браузере?')) return;
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
      cfg = defaultConfig();
      lastSaved = null;
      syncControls();
      persist(true);
      toast('Данные удалены из этого браузера.', 'ok');
    });

    window.addEventListener('beforeunload', function () {
      if (saveTimer) { clearTimeout(saveTimer); persist(true); }
    });
  }

  // ---------------------------------------------------------------- init

  function init() {
    buildStaticSelects();
    cfg = normalizeConfig(loadStored() || {});
    bindEvents();
    updateBookmarklet();
    syncControls();
    lastSaved = null;
    updateSavePill();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

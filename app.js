/* NIA Arrival Card — configurator (runs only on the GitHub Pages origin).
   All personal data stays in this browser's localStorage. No network requests are made. */
(function () {
  'use strict';

  var STORAGE_KEY = 'nia-arrival-config-v1';
  var MAX_TRAVELERS = 4;
  var PHOTO_LIMIT = 102400;
  var ADDR_LIMIT = 100;
  var ALLOWED_ADDR_RE = /^[\u4e00-\u9fa5a-zA-Z0-9\u00b7\u3000-\u303F\uFF00-\uFF60\u0020-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u007E]+$/;

  var ENTRY_CITY = { code: '222400', name: '延边朝鲜族自治州', ru: 'Яньбянь-Корейский автономный округ', en: 'Yanbian' };
  ENTRY_CITY.label = ENTRY_CITY.name + ' (' + ENTRY_CITY.ru + ' · ' + ENTRY_CITY.en + ')';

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

  // Popular border crossings used by travellers from Primorye and Khabarovsk.
  // entryCity/port/transport are NIA codes; stayProvince/stayCity are the NIA province and
  // prefecture-level city suggested by the quick buttons next to the stay/transit selects
  // (county-level cities such as Suifenhe or Hunchun belong to a prefecture in the NIA list).
  var DEFAULT_SUGGESTION_ID = 'kraskino';
  var ROUTE_PRESETS = [
    {
      id: 'kraskino', group: 'Приморье', from: 'Краскино', to: 'Хуньчунь',
      entryCity: '222400', port: '438', transport: '4',
      stayProvince: '220000', stayCity: '222400', stayLabel: 'Хуньчунь', provLabel: 'Цзилинь',
      hint: 'Хуньчунь — в списке NIA Яньбянь-Корейский автономный округ (延边朝鲜族自治州, 222400)'
    },
    {
      id: 'pogranichny', group: 'Приморье', from: 'Пограничный', to: 'Суйфэньхэ',
      entryCity: '231000', port: '411', transport: '4',
      stayProvince: '230000', stayCity: '231000', stayLabel: 'Суйфэньхэ', provLabel: 'Хэйлунцзян',
      hint: 'Суйфэньхэ — в списке NIA городской округ Муданьцзян (牡丹江市, 231000)'
    },
    {
      id: 'poltavka', group: 'Приморье', from: 'Полтавка', to: 'Дуннин',
      entryCity: '231000', port: '436', transport: '4',
      stayProvince: '230000', stayCity: '231000', stayLabel: 'Дуннин', provLabel: 'Хэйлунцзян',
      hint: 'Дуннин — в списке NIA городской округ Муданьцзян (牡丹江市, 231000)'
    },
    {
      id: 'turiyrog', group: 'Приморье', from: 'Турий Рог', to: 'Мишань',
      entryCity: '230300', port: '433', transport: '4',
      stayProvince: '230000', stayCity: '230300', stayLabel: 'Мишань', provLabel: 'Хэйлунцзян',
      hint: 'Мишань — в списке NIA городской округ Цзиси (鸡西市, 230300)'
    },
    {
      id: 'khab-fuyuan', group: 'Хабаровск', from: 'Хабаровск', to: 'Фуюань',
      entryCity: '230800', port: '434', transport: '4',
      stayProvince: '230000', stayCity: '230800', stayLabel: 'Фуюань', provLabel: 'Хэйлунцзян',
      hint: 'Фуюань — в списке NIA городской округ Цзямусы (佳木斯市, 230800)'
    },
    {
      id: 'khab-tongjiang', group: 'Хабаровск', from: 'Хабаровск', to: 'Тунцзян',
      entryCity: '230800', port: '410', transport: '4',
      stayProvince: '230000', stayCity: '230800', stayLabel: 'Тунцзян', provLabel: 'Хэйлунцзян',
      hint: 'Тунцзян — в списке NIA городской округ Цзямусы (佳木斯市, 230800)'
    },
    {
      id: 'pokrovka', group: 'Хабаровск', from: 'Покровка', to: 'Жаохэ',
      entryCity: '230500', port: '430', transport: '4',
      stayProvince: '230000', stayCity: '230500', stayLabel: 'Жаохэ', provLabel: 'Хэйлунцзян',
      hint: 'Жаохэ — в списке NIA городской округ Шуанъяшань (双鸭山市, 230500)'
    },
    {
      id: 'blag-heihe', group: 'Ещё популярные', from: 'Благовещенск', to: 'Хэйхэ',
      entryCity: '231100', port: '412', transport: '4',
      stayProvince: '230000', stayCity: '231100', stayLabel: 'Хэйхэ', provLabel: 'Хэйлунцзян',
      hint: 'Хэйхэ — городской округ Хэйхэ (黑河市, 231100)'
    }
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
    if (known) return { value: known.value, text: known.text, ru: known.ru || '', enText: known.enText };
    return null;
  }
  function provinceByCode(code) {
    for (var i = 0; i < REGIONS.provinces.length; i++) if (REGIONS.provinces[i].code === String(code)) return REGIONS.provinces[i];
    return null;
  }
  function provinceCities(prov) {
    if (!prov) return [];
    if (prov.children && prov.children.length) return prov.children;
    return [{ code: prov.code, name: prov.name, ru: prov.ru, en: prov.en }];
  }
  function cityByCode(prov, code) {
    var cities = provinceCities(prov);
    for (var i = 0; i < cities.length; i++) if (cities[i].code === String(code)) return cities[i];
    return null;
  }
  // "中文 (Русский · English)" — Chinese name as on the NIA form, with translations in parentheses.
  function placeLabel(o) {
    if (!o) return '';
    var ru = o.ru || '';
    // NIA lists Yanbian prefecture instead of Hunchun city; show Hunchun first in Russian so it is clear.
    if (String(o.code) === '222400' && ru && ru.indexOf('Хуньчунь') !== 0) ru = 'Хуньчунь / ' + ru;
    var extra = [];
    if (ru) extra.push(ru);
    if (o.en && o.en !== ru) extra.push(o.en);
    return o.name + (extra.length ? ' (' + extra.join(' · ') + ')' : '');
  }
  // Entry region can be any province-level city/prefecture from the NIA list; Yanbian is the default.
  function entryCityByCode(code) {
    code = String(code || '');
    if (code === ENTRY_CITY.code) return { code: ENTRY_CITY.code, name: ENTRY_CITY.name, ru: ENTRY_CITY.ru, en: ENTRY_CITY.en };
    for (var i = 0; i < REGIONS.provinces.length; i++) {
      var cities = provinceCities(REGIONS.provinces[i]);
      for (var j = 0; j < cities.length; j++) {
        if (cities[j].code === code) {
          return { code: cities[j].code, name: cities[j].name, ru: cities[j].ru || '', en: cities[j].en || '' };
        }
      }
    }
    return null;
  }
  function routeById(id) {
    for (var i = 0; i < ROUTE_PRESETS.length; i++) if (ROUTE_PRESETS[i].id === String(id)) return ROUTE_PRESETS[i];
    return null;
  }
  function routeLabel(p) { return p ? p.from + ' → ' + p.to : ''; }
  function transportLabel(code) {
    for (var i = 0; i < TRANSPORTS.length; i++) if (TRANSPORTS[i].value === String(code)) return TRANSPORTS[i].label;
    return String(code || '');
  }
  function routeMatches(preset, entry) {
    return !!(preset && entry && preset.entryCity === String(entry.cityCode) &&
      entry.port && preset.port === String(entry.port.value));
  }
  function detectRoute(entry) {
    for (var i = 0; i < ROUTE_PRESETS.length; i++) {
      if (routeMatches(ROUTE_PRESETS[i], entry)) return ROUTE_PRESETS[i].id;
    }
    return 'other';
  }
  // NIA port list depends on the selected entry region and transport; keep the full list as fallback
  // for regions whose ports are not stored in regions.js.
  function portsForEntry(cityCode, transport) {
    cityCode = String(cityCode || '');
    transport = String(transport || '');
    var ofCity = REGIONS.ports.filter(function (p) { return !p.city || p.city === cityCode; });
    var typed = ofCity.filter(function (p) { return !p.types || !p.types.length || p.types.indexOf(transport) >= 0; });
    if (typed.length) return typed;
    if (ofCity.length) return ofCity;
    return REGIONS.ports.slice();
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
    var port = portKnown('438') || REGIONS.ports[0] || { value: '438', text: '珲春', ru: 'Хуньчунь', enText: 'Hunchun' };
    return {
      version: 1,
      mode: 'dry',
      entry: {
        date: '', purpose: '3', transport: '4', route: DEFAULT_SUGGESTION_ID,
        cityCode: ENTRY_CITY.code, cityName: ENTRY_CITY.name, cityRu: ENTRY_CITY.ru, cityEn: ENTRY_CITY.en,
        port: { value: port.value, text: port.text, ru: port.ru || '', enText: port.enText || '' }
      },
      stay: {
        provinceCode: jl ? jl.code : '220000',
        cityCode: city.code,
        addrCode: city.code,
        addrName: (jl ? jl.name : '') + '/' + city.name,
        destCode: city.code,
        destName: city.name,
        transit: [entryCityByCode('222400') || ENTRY_CITY].map(function (c) { return { code: c.code, name: c.name, ru: c.ru, en: c.en }; }),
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

  // Transit / stopover cities in China (NIA field jtcs, up to 3). Accepts codes or {code,name}.
  function normalizeTransit(arr) {
    var out = [], seen = {};
    if (!Array.isArray(arr)) return out;
    arr.forEach(function (x) {
      var code = (x && typeof x === 'object') ? x.code : x;
      var c = entryCityByCode(code);
      if (!c || seen[c.code]) return;
      seen[c.code] = 1;
      out.push({ code: c.code, name: c.name, ru: c.ru, en: c.en });
    });
    return out.slice(0, 3);
  }

  function normalizeConfig(raw) {
    var def = defaultConfig();
    raw = (raw && typeof raw === 'object') ? raw : {};
    var re = (raw.entry && typeof raw.entry === 'object') ? raw.entry : {};
    var rs = (raw.stay && typeof raw.stay === 'object') ? raw.stay : {};
    var c = { version: 1, mode: raw.mode === 'live' ? 'live' : 'dry' };

    var ec = entryCityByCode(re.cityCode) || ENTRY_CITY;
    c.entry = {
      date: String(re.date == null ? '' : re.date),
      purpose: PURPOSES.some(function (p) { return p.value === String(re.purpose); }) ? String(re.purpose) : '3',
      transport: TRANSPORTS.some(function (p) { return p.value === String(re.transport); }) ? String(re.transport) : '4',
      cityCode: ec.code,
      cityName: ec.name, cityRu: ec.ru, cityEn: ec.en,
      port: portFromConfig(re.port) || def.entry.port,
      route: 'other'
    };
    // Keep an explicit manual choice («Другое»); otherwise restore the preset by its id or detect
    // the matching border crossing from the selected entry region + port.
    if (re.route === 'other') c.entry.route = 'other';
    else if (routeById(re.route) && routeMatches(routeById(re.route), c.entry)) c.entry.route = String(re.route);
    else c.entry.route = detectRoute(c.entry);

    c.stay = {
      provinceCode: String(rs.provinceCode == null ? def.stay.provinceCode : rs.provinceCode),
      cityCode: String(rs.cityCode == null ? '' : rs.cityCode),
      addrCode: '', addrName: '', destCode: '', destName: '',
      transit: normalizeTransit(rs.transit === undefined ? def.stay.transit : rs.transit),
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
    saveTimer = setTimeout(function () { saveTimer = null; persist(true); }, 250);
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
    if (!entryCityByCode(c.entry.cityCode)) g.push('Выберите регион въезда');
    if (!portKnown(c.entry.port && c.entry.port.value)) g.push('Выберите КПП въезда');
    else if (!portsForEntry(c.entry.cityCode, c.entry.transport).some(function (p) { return p.value === c.entry.port.value; })) {
      g.push('КПП въезда не подходит к выбранному региону или способу въезда — выберите КПП из списка');
    }
    if (!c.stay || !c.stay.addrCode || !c.stay.addrName || !c.stay.destCode || !c.stay.destName) g.push('Выберите адрес пребывания');
    var tr = (c.stay && Array.isArray(c.stay.transit)) ? c.stay.transit : [];
    if (tr.length > 3) g.push('Городов транзита может быть не больше 3');
    tr.forEach(function (x) {
      if (x && x.code && x.code === c.stay.destCode) g.push('Город транзита совпадает с городом назначения — уберите его из транзита или смените город назначения');
    });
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
    $('entryCity').innerHTML = REGIONS.provinces.map(function (p) {
      var cities = provinceCities(p);
      return '<optgroup label="' + esc(placeLabel(p)) + '">' + cities.map(function (c) {
        var o = c.code === ENTRY_CITY.code ? ENTRY_CITY : c;
        return '<option value="' + esc(o.code) + '">' + esc(placeLabel(o)) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    $('stayProvince').innerHTML = REGIONS.provinces.map(function (p) {
      return '<option value="' + esc(p.code) + '">' + esc(placeLabel(p)) + '</option>';
    }).join('');
    var cityOpts = '<option value="">— нет —</option>' + REGIONS.provinces.map(function (p) {
      return '<optgroup label="' + esc(placeLabel(p)) + '">' + provinceCities(p).map(function (c) {
        return '<option value="' + esc(c.code) + '">' + esc(placeLabel(c)) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
    ['transit1', 'transit2', 'transit3'].forEach(function (id) {
      var sel = $(id);
      if (sel) sel.innerHTML = cityOpts;
    });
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

  // The port dropdown mirrors NIA: only checkpoints of the selected entry region for the selected
  // transport are shown. If the stored port does not fit, the first suitable port is selected.
  function renderEntryPorts() {
    var allowed = portsForEntry(cfg.entry.cityCode, cfg.entry.transport);
    var cur = cfg.entry.port && cfg.entry.port.value;
    var keep = allowed.filter(function (p) { return p.value === cur; })[0] || allowed[0] || null;
    if (keep) {
      cfg.entry.port = { value: keep.value, text: keep.text, ru: keep.ru || '', enText: keep.enText || '' };
    }
    $('entryPort').innerHTML = allowed.map(function (p) {
      return '<option value="' + esc(p.value) + '">' + esc(p.text + ' (' + p.ru + ' · ' + p.enText + ') · код ' + p.value) + '</option>';
    }).join('');
    $('entryPort').value = keep ? keep.value : '';
  }

  function renderEntry() {
    $('entryDate').value = cfg.entry.date;
    $('entryPurpose').value = cfg.entry.purpose;
    $('entryTransport').value = cfg.entry.transport;
    $('entryCity').value = cfg.entry.cityCode;
    renderEntryPorts();
  }

  function renderStayCities() {
    var prov = provinceByCode(cfg.stay.provinceCode) || REGIONS.provinces[0];
    var cities = provinceCities(prov);
    if (!cities.some(function (x) { return x.code === cfg.stay.cityCode; })) cfg.stay.cityCode = cities[0].code;
    $('stayCity').innerHTML = cities.map(function (c) {
      return '<option value="' + esc(c.code) + '">' + esc(placeLabel(c)) + '</option>';
    }).join('');
    $('stayCity').value = cfg.stay.cityCode;
  }

  function updateStayPreview() {
    syncStay(cfg);
    var prov = provinceByCode(cfg.stay.provinceCode);
    var city = cityByCode(prov, cfg.stay.cityCode);
    var cityText = city ? placeLabel(city) : cfg.stay.destName;
    $('destPreview').textContent = cityText + ' · код ' + cfg.stay.destCode;
    var bytes = byteLen(cfg.stay.addrDetail);
    var el = $('addrBytes');
    el.textContent = bytes + ' / ' + ADDR_LIMIT + ' байт';
    el.classList.toggle('over', bytes > ADDR_LIMIT);
    $('addrDetail').classList.toggle('invalid', bytes > ADDR_LIMIT || (cfg.stay.addrDetail.length > 0 && !ALLOWED_ADDR_RE.test(cfg.stay.addrDetail)));
  }

  function renderTransit() {
    var tr = (cfg.stay && Array.isArray(cfg.stay.transit)) ? cfg.stay.transit : [];
    ['transit1', 'transit2', 'transit3'].forEach(function (id, i) {
      var sel = $(id);
      if (sel) sel.value = tr[i] ? tr[i].code : '';
    });
  }

  function renderStay() {
    $('stayProvince').value = cfg.stay.provinceCode;
    renderStayCities();
    renderTransit();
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
            '<label class="btn btn-small">' + (t.photo ? 'Загрузить другое фото' : 'Загрузить фото <span class="req-star">*</span>') + '<input type="file" accept="image/*" data-photo="' + i + '" hidden></label>' +
            '<div class="photo-frame' + (t.photo ? ' has-photo' : '') + '">' + photoHtml + '</div>' +
            (t.photo ? '<div class="photo-actions"><button type="button" class="btn btn-small" data-act="editPhoto">Редактировать / распознать</button></div>' : '') +
            '<p class="hint">' + (t.photo ? 'JPEG ' + fmtBytes(b64Bytes(t.photo)) + ' (лимит NIA — 100 КБ).' : 'Любой формат изображения — сожмём до JPEG ≤ 100 КБ.') + '</p>' +
            '<p class="hint">' + (t.photo
              ? 'Нажмите «Редактировать / распознать», чтобы обрезать фото или заново распознать паспорт.'
              : 'Откроется редактор: выберите сторону разворота или поправьте рамку — фамилия, имя и данные документа распознаются автоматически.') + '</p>' +
          '</div>' +
          '<div class="fields">' +
            '<div class="grid grid-2">' +
              '<label class="field req"><span>Фамилия (латиницей, как в паспорте)</span><input type="text" data-f="surname" value="' + esc(t.surname) + '" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="IVANOV"></label>' +
              '<label class="field req"><span>Имя (латиницей, как в паспорте)</span><input type="text" data-f="given" value="' + esc(t.given) + '" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="IVAN"></label>' +
              '<label class="field req"><span>Пол</span><select data-f="sex">' +
                '<option value="1"' + (t.sex === '1' ? ' selected' : '') + '>Мужской</option>' +
                '<option value="2"' + (t.sex === '2' ? ' selected' : '') + '>Женский</option>' +
              '</select></label>' +
              '<label class="field req"><span>Дата рождения</span><input type="date" data-f="birthDate" value="' + esc(t.birthDate) + '"></label>' +
              '<label class="field req"><span>Номер документа (только цифры)</span><input type="text" data-f="idNumber" value="' + esc(t.idNumber) + '" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="123456789"></label>' +
              '<label class="field"><span>Гражданство (код NIA)</span><input type="text" value="RUS — Россия" disabled></label>' +
              '<label class="field req"><span>Телефон</span><input type="tel" data-f="phone" value="' + esc(t.phone) + '" autocomplete="off" spellcheck="false" placeholder="79991234567"></label>' +
              '<label class="field req"><span>Email</span><input type="email" data-f="email" value="' + esc(t.email) + '" autocomplete="off" spellcheck="false" placeholder="name@example.com"></label>' +
            '</div>' +
            '<div class="sig-block">' +
              '<div class="row-between"><b>Подпись <span class="req-star">*</span></b><div class="sig-tools"><button type="button" class="btn btn-small" data-act="expandSig">На весь экран</button><button type="button" class="btn btn-small btn-ghost" data-act="clearSig">Очистить</button></div></div>' +
              '<div class="sig-wrap' + (t.signature.png ? '' : ' empty') + '"><canvas data-sig="' + i + '" width="550" height="150" aria-label="Поле для подписи"></canvas></div>' +
              '<label class="check"><input type="checkbox" data-f="agreed"' + (t.signature.agreed ? ' checked' : '') + '><span><span class="req-star">*</span> Подтверждаю, что данные, фото и подпись верны. Подпись сохранена заранее и будет подставлена в форму NIA.</span></label>' +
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

  // ---------------------------------------------------------------- fullscreen signature (phone-friendly, landscape)

  var SIG_ASPECT = 550 / 150;
  var SIG_FULL_W = 1650, SIG_FULL_H = 450;
  var sigFull = null;

  function refreshSigCardCanvas(index) {
    var card = $('travelers').querySelector('.traveler[data-index="' + index + '"]');
    if (!card) return;
    var canvas = card.querySelector('canvas[data-sig="' + index + '"]');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var wrap = canvas.parentElement;
    var png = cfg.travelers[index] && cfg.travelers[index].signature.png;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (wrap) wrap.classList.toggle('empty', !png);
    if (!png) return;
    var img = new Image();
    img.onload = function () {
      try { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height); } catch (e) { /* ignore */ }
    };
    img.src = 'data:image/png;base64,' + png;
  }

  function fitSigCanvas() {
    if (!sigFull) return;
    var stage = $('sigStage'), canvas = $('sigFull');
    if (!stage || !canvas) return;
    var cs = window.getComputedStyle(stage);
    var availW = stage.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var availH = stage.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    if (!(availW > 0) || !(availH > 0)) return;
    var w = Math.max(1, Math.floor(Math.min(availW, availH * SIG_ASPECT)));
    var h = Math.max(1, Math.floor(w / SIG_ASPECT));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
  }

  function drawSigFullFromPng() {
    if (!sigFull) return;
    var canvas = $('sigFull');
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    var t = cfg.travelers[sigFull.index];
    if (!t || !t.signature.png) return;
    var img = new Image();
    var token = sigFull.token;
    img.onload = function () {
      if (!sigFull || sigFull.token !== token) return;
      try { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height); } catch (e) { /* ignore */ }
    };
    img.src = 'data:image/png;base64,' + t.signature.png;
  }

  function commitSigFull() {
    if (!sigFull) return;
    var canvas = $('sigFull');
    var t = cfg.travelers[sigFull.index];
    if (!t) return;
    var out = document.createElement('canvas');
    out.width = 550; out.height = 150;
    var octx = out.getContext('2d');
    octx.clearRect(0, 0, out.width, out.height);
    octx.imageSmoothingEnabled = true;
    octx.drawImage(canvas, 0, 0, out.width, out.height);
    t.signature.png = out.toDataURL('image/png').replace(/^data:.*?;base64,/, '');
    refreshSigCardCanvas(sigFull.index);
    refreshAllTravelerStates();
    renderChecklist();
    updateSavePill();
    scheduleSave();
  }

  function clearSigFull() {
    if (!sigFull) return;
    var canvas = $('sigFull');
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    var t = cfg.travelers[sigFull.index];
    if (t) t.signature.png = '';
    refreshSigCardCanvas(sigFull.index);
    refreshAllTravelerStates();
    renderChecklist();
    updateSavePill();
    scheduleSave();
  }

  function lockSigLandscape() {
    try {
      if (window.screen && screen.orientation && screen.orientation.lock) {
        var p = screen.orientation.lock('landscape');
        if (p && p.catch) p.catch(function () { /* orientation lock unavailable — user can rotate manually */ });
      }
    } catch (e) { /* ignore */ }
  }

  function toggleSigOrientation() {
    if (!sigFull) return;
    var o = window.screen && screen.orientation;
    if (!o || !o.lock) {
      toast('Поверните телефон боком — поле подстроится автоматически.', '');
      return;
    }
    var next = String(o.type || '').indexOf('landscape') === 0 ? 'portrait' : 'landscape';
    try {
      var p = o.lock(next);
      if (p && p.then) {
        p.then(function () { setTimeout(fitSigCanvas, 250); }, function () {
          toast('Поверните телефон боком вручную — поле подстроится.', '');
        });
      }
    } catch (e) {
      toast('Поверните телефон боком вручную — поле подстроится.', '');
    }
  }

  function openSigFull(index) {
    var t = cfg.travelers[index];
    var modal = $('sigModal');
    var canvas = $('sigFull');
    if (!t || !modal || !canvas) return;
    sigFull = { index: index, drawing: false, moved: false, last: null, token: {} };
    canvas.width = SIG_FULL_W; canvas.height = SIG_FULL_H;
    $('sigModalSub').textContent = t.label || ('Путешественник ' + (index + 1));
    modal.hidden = false;
    document.body.classList.add('sig-open');
    fitSigCanvas();
    drawSigFullFromPng();
    var touch = false;
    try { touch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window); } catch (e) { /* ignore */ }
    if (touch) {
      try {
        if (modal.requestFullscreen) {
          var p = modal.requestFullscreen({ navigationUI: 'hide' });
          if (p && p.catch) p.catch(function () { /* fullscreen not allowed (iOS) — CSS overlay still covers the screen */ });
        } else if (modal.webkitRequestFullscreen) {
          modal.webkitRequestFullscreen();
        }
      } catch (e) { /* ignore */ }
      setTimeout(function () { if (sigFull) lockSigLandscape(); }, 150);
    }
    requestAnimationFrame(function () { fitSigCanvas(); });
  }

  function closeSigFull() {
    if (!sigFull) return;
    var modal = $('sigModal');
    var index = sigFull.index;
    sigFull = null;
    if (modal) modal.hidden = true;
    document.body.classList.remove('sig-open');
    try {
      if (document.fullscreenElement === modal && document.exitFullscreen) {
        var p = document.exitFullscreen();
        if (p && p.catch) p.catch(function () {});
      }
    } catch (e) { /* ignore */ }
    try { if (window.screen && screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignore */ }
    refreshSigCardCanvas(index);
  }

  function sigFullPos(ev) {
    var canvas = $('sigFull');
    var r = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - r.left) * (canvas.width / Math.max(1, r.width)),
      y: (ev.clientY - r.top) * (canvas.height / Math.max(1, r.height))
    };
  }
  function onSigFullDown(ev) {
    if (!sigFull) return;
    if (ev.button !== undefined && ev.button !== 0) return;
    ev.preventDefault();
    try { $('sigFull').setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    sigFull.drawing = true; sigFull.moved = false; sigFull.last = sigFullPos(ev);
  }
  function onSigFullMove(ev) {
    if (!sigFull || !sigFull.drawing) return;
    ev.preventDefault();
    var canvas = $('sigFull'), ctx = canvas.getContext('2d');
    var p = sigFullPos(ev), last = sigFull.last;
    if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) < 2) return;
    sigFull.moved = true;
    ctx.strokeStyle = '#000';
    ctx.fillStyle = '#000';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    sigFull.last = p;
  }
  function onSigFullUp() {
    if (!sigFull || !sigFull.drawing) return;
    sigFull.drawing = false;
    if (!sigFull.moved) return;
    commitSigFull();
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

  // Top entry-route chooser and contextual quick-button suggestions.
  function renderRoutes() {
    var host = $('routeButtons');
    if (!host) return;
    var groups = [];
    ROUTE_PRESETS.forEach(function (p) {
      var g = groups.filter(function (x) { return x.name === p.group; })[0];
      if (!g) { g = { name: p.group, items: [] }; groups.push(g); }
      g.items.push(p);
    });
    function routeBtn(p) {
      var active = cfg.entry.route === p.id;
      return '<button type="button" class="route-btn' + (active ? ' active' : '') + '" data-route="' + esc(p.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
        '<span class="route-from">' + esc(p.from) + '</span><span class="route-arrow" aria-hidden="true">→</span><span class="route-to">' + esc(p.to) + '</span></button>';
    }
    var html = groups.map(function (g) {
      return '<div class="route-group"><div class="route-group-title">' + esc(g.name) + '</div><div class="route-btns">' +
        g.items.map(routeBtn).join('') + '</div></div>';
    }).join('');
    var otherActive = cfg.entry.route === 'other';
    html += '<div class="route-group"><div class="route-btns"><button type="button" class="route-btn route-btn-other' + (otherActive ? ' active' : '') +
      '" data-route="other" aria-pressed="' + (otherActive ? 'true' : 'false') + '"><span class="route-to">Другое</span> <span class="route-sub">заполню вручную</span></button></div></div>';
    host.innerHTML = html;

    var note = $('routeNote');
    if (!note) return;
    // Hint is a column of "field: value" rows so it is obvious what each button inserts.
    function facts(rows) {
      return '<div class="route-facts">' + rows.map(function (r) {
        return '<div class="route-fact"><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>';
      }).join('') + '</div>';
    }
    var preset = routeById(cfg.entry.route);
    if (!preset) {
      var d = routeById(DEFAULT_SUGGESTION_ID);
      var dProv = provinceByCode(d.stayProvince);
      note.innerHTML = '<div class="route-note-head"><b>Другое — ручной выбор</b></div>' +
        facts([
          ['Регион въезда', 'выберите сами в разделе 2'],
          ['КПП въезда', 'выберите сами в разделе 2'],
          ['Способ въезда', 'выберите сами в разделе 2']
        ]) +
        '<div class="route-note-sub">Стандартные подсказки у списков ниже — нажмите кнопку с такой подписью, чтобы подставить:</div>' +
        facts([
          ['Провинция', dProv ? placeLabel(dProv) + ' · код ' + dProv.code : d.provLabel],
          ['Город назначения', d.hint],
          ['Транзит', d.hint]
        ]);
      return;
    }
    var ec = entryCityByCode(preset.entryCity) || ENTRY_CITY;
    var port = portKnown(preset.port);
    var portText = port ? port.text + ' (' + port.ru + ' · ' + port.enText + ') · код ' + port.value : preset.port;
    var prov = provinceByCode(preset.stayProvince);
    var provText = prov ? placeLabel(prov) + ' · код ' + prov.code : preset.provLabel;
    note.innerHTML = '<div class="route-note-head"><b>' + esc(routeLabel(preset)) + '</b></div>' +
      facts([
        ['Регион въезда', placeLabel(ec) + ' · код ' + ec.code],
        ['КПП въезда', portText],
        ['Способ въезда', transportLabel(preset.transport)]
      ]) +
      '<div class="route-note-sub">Подсказки у списков ниже — нажмите кнопку с такой подписью, чтобы подставить:</div>' +
      facts([
        ['Провинция', provText],
        ['Город назначения', preset.hint],
        ['Транзит', preset.hint]
      ]);
  }

  function activeSuggestion() {
    return routeById(cfg.entry.route) || routeById(DEFAULT_SUGGESTION_ID);
  }

  // Each quick button shows which field it fills ("Регион въезда", "КПП въезда", "Провинция",
  // "Город назначения", "Транзит N") and the suggested value. Green check mark = the field already
  // holds the suggested value; dimmed transit button = suggested city is already the destination.
  function syncQuickButtons() {
    var s = activeSuggestion();
    var preset = routeById(cfg.entry.route);
    var ec = entryCityByCode(s.entryCity) || ENTRY_CITY;
    var port = portKnown(s.port);
    var prov = provinceByCode(s.stayProvince);
    var src = preset ? 'Рекомендуем для маршрута ' + routeLabel(preset) : 'Стандартная подсказка';
    var destCode = String(cfg.stay.destCode || cfg.stay.cityCode || '');
    var entryCityNow = String(cfg.entry.cityCode) === String(s.entryCity);
    var entryPortNow = !!cfg.entry.port && String(cfg.entry.port.value) === String(s.port);
    var entryPresetNow = entryCityNow && entryPortNow && String(cfg.entry.transport) === String(s.transport);
    var transitCodes = (cfg.stay.transit || []).map(function (x) { return x && x.code; });
    function set(id, cap, val, title, current, blocked) {
      var el = $(id);
      if (!el) return;
      el.innerHTML = '<span class="qb-cap">' + esc(cap) + '</span><span class="qb-val">' + esc(val) + '</span>';
      el.title = title;
      el.setAttribute('aria-label', cap + ': ' + val + '. ' + title);
      el.classList.toggle('is-current', !!current);
      el.classList.toggle('is-blocked', !!blocked);
    }
    set('qEntryCity', 'Регион въезда', s.stayLabel,
      'Подставить в поле «Регион (город) въезда в КНР»: ' + placeLabel(ec) + ' (код ' + ec.code + ')' +
      (preset ? '. Вместе с ним подставятся КПП «' + (port ? port.ru : '') + '» и способ «' + transportLabel(preset.transport) + '».' : '.'),
      entryPresetNow);
    set('qEntryPort', 'КПП въезда', s.stayLabel,
      port ? 'Подставить в поле «КПП въезда»: ' + port.text + ' (' + port.ru + ' · ' + port.enText + '), код ' + port.value +
        (preset ? '. Регион и способ въезда тоже переключатся на маршрут «' + routeLabel(preset) + '».' : '.') : 'Подставить КПП въезда',
      entryPresetNow);
    set('qStayProvince', 'Провинция', s.provLabel,
      'Подставить в поле «Провинция»: ' + (prov ? placeLabel(prov) + ' (код ' + prov.code + ')' : s.provLabel) + '.',
      String(cfg.stay.provinceCode) === String(s.stayProvince));
    set('qStayCity', 'Город назначения', s.stayLabel,
      src + ': ' + s.hint + '. Нажмите, чтобы выбрать этот город городом назначения (если он был в транзите — уберётся оттуда).',
      destCode === String(s.stayCity));
    for (var i = 0; i < 3; i++) {
      var conflict = destCode === String(s.stayCity);
      set('qTransit' + (i + 1), 'Транзит ' + (i + 1), s.stayLabel,
        conflict
          ? '«' + s.stayLabel + '» уже выбран городом назначения — в транзит его добавить нельзя. Выберите в списке другой город.'
          : src + ': ' + s.hint + '. Нажмите, чтобы подставить этот город в поле «Город транзита / переезда ' + (i + 1) + '».',
        transitCodes[i] === s.stayCity && !conflict, conflict);
    }
  }

  function syncControls() {
    renderMode();
    renderRoutes();
    renderEntry();
    renderStay();
    renderTravelers();
    renderChecklist();
    updateSavePill();
    syncQuickButtons();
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

  // ---------------------------------------------------------------- photo editor + passport OCR

  var pe = null; // open editor: { index, base, crop, token, busy, drag, ocrOk, data, lastRes }

  function clampNum(v, a, b) { return v < a ? a : (v > b ? b : v); }

  // Compress any canvas to a JPEG <= 100 KB (NIA limit is 102400 bytes).
  function compressCanvasToJpeg(src) {
    var w0 = src.width, h0 = src.height;
    if (!w0 || !h0) throw new Error('пустое изображение');
    var widths = [1400, 1300, 1200, 1100, 1000, 900, 800, 700, 600, 500, 420];
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');
    var fallback = null;
    for (var wi = 0; wi < widths.length; wi++) {
      var w = Math.min(w0, widths[wi]);
      var h = Math.max(1, Math.round(h0 * w / w0));
      canvas.width = w; canvas.height = h;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, w, h);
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

  function canvasFromDraw(w, h, draw) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    draw(ctx, c.width, c.height);
    return c;
  }

  function baseCanvasFromImage(img) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    if (!w || !h) throw new Error('пустое изображение');
    var k = Math.min(1, 2400 / Math.max(w, h));
    return canvasFromDraw(w * k, h * k, function (ctx, cw, ch) { ctx.drawImage(img, 0, 0, cw, ch); });
  }

  function baseCanvasFromFile(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { try { resolve(baseCanvasFromImage(img)); } catch (e) { reject(e); } finally { URL.revokeObjectURL(url); } };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('файл не является изображением или формат не поддерживается браузером')); };
      img.src = url;
    });
  }

  function baseCanvasFromDataUrl(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { try { resolve(baseCanvasFromImage(img)); } catch (e) { reject(e); } };
      img.onerror = function () { reject(new Error('не удалось открыть сохранённое фото')); };
      img.src = url;
    });
  }

  // Crop in normalized coordinates (0..1) from a canvas.
  function cropCanvas(src, rect) {
    var W = src.width, H = src.height;
    var sx = Math.round(clampNum(rect.x, 0, 1) * W), sy = Math.round(clampNum(rect.y, 0, 1) * H);
    var sw = Math.max(1, Math.round(clampNum(rect.w, 0, 1) * W)), sh = Math.max(1, Math.round(clampNum(rect.h, 0, 1) * H));
    if (sx + sw > W) sw = W - sx;
    if (sy + sh > H) sh = H - sy;
    if (sw < 1) sw = 1;
    if (sh < 1) sh = 1;
    return canvasFromDraw(sw, sh, function (ctx) { ctx.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh); });
  }

  function photoCard(index) { return $('travelers').querySelector('.traveler[data-index="' + index + '"]'); }

  function ocrSetStatus(text, kind) {
    var el = $('peOcrStatus');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'pe-status' + (kind ? ' ' + kind : '');
  }

  function ocrShowResult(data) {
    var host = $('peOcrResult');
    if (!host) return;
    data = data || {};
    var rows = [
      ['Фамилия', data.surname || ''],
      ['Имя', data.given || ''],
      ['Пол', data.sex === '1' ? 'Мужской' : (data.sex === '2' ? 'Женский' : '')],
      ['Дата рождения', data.birthDate ? data.birthDate.split('-').reverse().join('.') : ''],
      ['Номер документа', data.idNumber || '']
    ];
    host.innerHTML = rows.map(function (r) {
      return '<div class="pe-row ' + (r[1] ? 'ok' : 'miss') + '"><span>' + esc(r[0]) + '</span><b>' + esc(r[1] || 'не распознано') + '</b></div>';
    }).join('');
    host.hidden = false;
  }

  function showPhotoModal(index, base) {
    pe = { index: index, base: base, crop: { x: 0, y: 0, w: 1, h: 1 }, token: {}, busy: false, drag: null, ocrOk: false, data: null, lastRes: null };
    $('photoModalSub').textContent = (cfg.travelers[index] && cfg.travelers[index].label) || '';
    var res = $('peOcrResult');
    res.hidden = true; res.innerHTML = '';
    ocrSetStatus('', '');
    setPeButtonsDisabled(false);
    $('photoModal').hidden = false;
    document.body.classList.add('modal-open');
    drawPhotoEditor();
  }

  function closePhotoModal() {
    var modal = $('photoModal');
    if (modal) modal.hidden = true;
    document.body.classList.remove('modal-open');
    pe = null;
  }

  function updateSideButtons() {
    var btns = document.querySelectorAll('#photoModal [data-side]');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('active', isSideActive(btns[i].getAttribute('data-side')));
  }
  function isSideActive(side) {
    if (!pe) return false;
    var c = pe.crop;
    if (side === 'full') return c.x < 0.01 && c.y < 0.01 && c.w > 0.99 && c.h > 0.99;
    if (Math.abs(c.y) > 0.01 || c.h < 0.99) return false;
    if (side === 'left') return Math.abs(c.x) < 0.01 && Math.abs(c.w - 0.5) < 0.01;
    if (side === 'right') return Math.abs(c.x - 0.5) < 0.01 && Math.abs(c.w - 0.5) < 0.01;
    return false;
  }
  function drawCropOverlay() {
    var el = $('peCrop');
    if (!pe || !el) return;
    var c = pe.crop;
    el.hidden = false;
    el.style.left = (c.x * 100) + '%';
    el.style.top = (c.y * 100) + '%';
    el.style.width = (c.w * 100) + '%';
    el.style.height = (c.h * 100) + '%';
  }
  // Fit the preview inside the stage as a thumbnail (both width and height), so the whole editor
  // stays visible without scrolling. Crop coordinates are relative, so only the display size changes.
  function fitPeCanvas() {
    if (!pe) return;
    var stage = $('peStage'), c = $('peCanvas'), wrap = $('peWrap');
    if (!stage || !c || !wrap) return;
    var cs = window.getComputedStyle(stage);
    var availW = stage.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var availH = stage.clientHeight - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0);
    if (!(availW > 0) || !(availH > 0)) return;
    var bw = pe.base.width || 1, bh = pe.base.height || 1;
    var scale = Math.min(availW / bw, availH / bh);
    var w = Math.max(1, Math.floor(bw * scale)), h = Math.max(1, Math.floor(bh * scale));
    c.style.width = w + 'px'; c.style.height = h + 'px';
    wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
  }
  function drawPhotoEditor() {
    if (!pe) return;
    var c = $('peCanvas');
    c.width = pe.base.width; c.height = pe.base.height;
    c.getContext('2d').drawImage(pe.base, 0, 0);
    fitPeCanvas();
    drawCropOverlay();
    updateSideButtons();
  }

  function setPeButtonsDisabled(dis) {
    var btns = document.querySelectorAll('#photoModal .pe-toolbar button, #peRecognizeBtn');
    for (var i = 0; i < btns.length; i++) btns[i].disabled = !!dis;
  }

  function mergeOcrData(a, b) {
    a = a || {}; b = b || {};
    var out = {};
    ['surname', 'given', 'sex', 'birthDate', 'idNumber', 'nationality', 'expiry'].forEach(function (k) { out[k] = b[k] || a[k] || ''; });
    return out;
  }

  // Put recognised fields into the traveler card right away (inputs + badge + checklist + save).
  function applyOcrData(index, data) {
    var t = cfg.travelers[index];
    if (!t || !data) return [];
    var card = photoCard(index);
    var applied = [];
    function setField(f, val) {
      t[f] = val;
      if (card) { var inp = card.querySelector('[data-f="' + f + '"]'); if (inp) inp.value = val; }
      applied.push(f);
    }
    if (data.surname && /^[A-Z][A-Z' -]*$/.test(data.surname)) setField('surname', data.surname);
    if (data.given && /^[A-Z][A-Z' -]*$/.test(data.given)) setField('given', data.given);
    if (data.idNumber && /^\d{6,20}$/.test(data.idNumber)) setField('idNumber', data.idNumber);
    if (data.birthDate && isValidDate(data.birthDate)) setField('birthDate', data.birthDate);
    if (data.sex === '1' || data.sex === '2') setField('sex', data.sex);
    if (applied.length) {
      refreshAllTravelerStates();
      renderChecklist();
      updateSavePill();
      scheduleSave();
    }
    return applied;
  }

  function ocrPhaseText(m) {
    if (!m) return '';
    if (m.phase === 'init') return 'Загрузка распознавателя…';
    if (m.phase === 'strip') return 'Поиск машинной зоны (MRZ)…';
    if (m.phase === 'line1') return 'Чтение фамилии и имени…';
    if (m.phase === 'line2') return 'Чтение данных документа…';
    return '';
  }

  function recognizeOn(editor, rect) {
    var src = rect ? cropCanvas(editor.base, rect) : editor.base;
    return NiaPassport.recognizeFromCanvas(src, {
      shouldCancel: function () { return pe !== editor; },
      onProgress: function (m) {
        if (pe !== editor) return;
        var txt = ocrPhaseText(m);
        if (txt) ocrSetStatus(txt, 'busy');
      }
    });
  }

  function handleOcrResult(editor, res) {
    editor.lastRes = res || {};
    if (res && (res.ok || res.partial)) {
      var d = res.ok ? res.data : res.partial;
      editor.data = mergeOcrData(editor.data, d);
      applyOcrData(editor.index, editor.data);
      ocrShowResult(editor.data);
    }
    if (res && res.ok) editor.ocrOk = true;
  }

  function finalizeOcrStatus(editor, lastErr) {
    var res = editor.lastRes || {};
    if (editor.ocrOk) { ocrSetStatus('Готово: данные паспорта распознаны и подставлены в карточку.', 'ok'); return; }
    if (editor.data) { ocrSetStatus((res.error ? res.error + '. ' : '') + 'Распознано частично — проверьте поля или выберите сторону разворота.', 'warn'); return; }
    if (res.cancelled) { ocrSetStatus('', ''); return; }
    ocrSetStatus((res.error || lastErr) || 'Не удалось распознать паспорт. Выберите сторону разворота с машинной зоной (MRZ) или поправьте рамку.', 'err');
  }

  // Run OCR over a list of crop rectangles (null = whole current image), stopping at the first full success.
  function runOcrSequence(editor, rects) {
    if (!editor || editor.busy) return;
    if (!window.NiaPassport) { ocrSetStatus('Распознаватель не загружен (passport.js)', 'err'); return; }
    NiaPassport.setBase(pageBase() + 'ocr/');
    var token = editor.token, idx = 0, lastErr = '';
    editor.busy = true;
    setPeButtonsDisabled(true);
    ocrSetStatus('Распознаём…', 'busy');
    function step() {
      if (pe !== editor || editor.token !== token || editor.ocrOk || idx >= rects.length) return Promise.resolve();
      var rect = rects[idx++];
      return recognizeOn(editor, rect).then(function (res) {
        if (pe !== editor || editor.token !== token) return;
        handleOcrResult(editor, res);
        return step();
      }, function (err) {
        if (pe !== editor || editor.token !== token) return;
        lastErr = (err && err.message) ? err.message : String(err);
        return step();
      });
    }
    step().then(function () {
      if (pe !== editor || editor.token !== token) return;
      editor.busy = false;
      setPeButtonsDisabled(false);
      finalizeOcrStatus(editor, lastErr);
    });
  }

  function setPhotoSide(side) {
    if (!pe || pe.busy) return;
    var rects = { left: { x: 0, y: 0, w: 0.5, h: 1 }, right: { x: 0.5, y: 0, w: 0.5, h: 1 }, full: { x: 0, y: 0, w: 1, h: 1 } };
    pe.crop = rects[side] || rects.full;
    drawCropOverlay();
    updateSideButtons();
    if (!pe.ocrOk) runOcrSequence(pe, [pe.crop]);
  }

  function rotatePhoto(dir) {
    if (!pe || pe.busy) return;
    var base = pe.base, W = base.width, H = base.height;
    pe.base = canvasFromDraw(H, W, function (ctx) {
      ctx.translate(H / 2, W / 2);
      ctx.rotate(dir > 0 ? Math.PI / 2 : -Math.PI / 2);
      ctx.drawImage(base, -W / 2, -H / 2);
    });
    pe.crop = { x: 0, y: 0, w: 1, h: 1 };
    pe.ocrOk = false;
    drawPhotoEditor();
    ocrSetStatus('Фото повёрнуто. При необходимости выберите сторону разворота и распознайте заново.', '');
  }

  function applyPhotoEditor() {
    if (!pe) return;
    var editor = pe;
    try {
      var full = editor.crop.x < 0.001 && editor.crop.y < 0.001 && editor.crop.w > 0.999 && editor.crop.h > 0.999;
      var src = full ? editor.base : cropCanvas(editor.base, editor.crop);
      var b64 = compressCanvasToJpeg(src);
      cfg.travelers[editor.index].photo = b64;
      closePhotoModal();
      renderTravelers();
      renderChecklist();
      updateSavePill();
      scheduleSave();
      toast('Фото сохранено: ' + fmtBytes(b64Bytes(b64)) + ' (лимит 100 КБ)', 'ok');
    } catch (e) {
      toast('Не удалось обработать фото: ' + (e && e.message ? e.message : e), 'err');
    }
  }

  function openPhotoEditor(file, index) {
    if (!file) return;
    if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|bmp|gif|heic|heif)$/i.test(file.name || '')) {
      toast('Выберите файл изображения (JPEG, PNG, …)', 'err');
      return;
    }
    baseCanvasFromFile(file).then(function (base) {
      if (!cfg.travelers[index]) return;
      showPhotoModal(index, base);
      var editor = pe;
      // OCR starts automatically on a newly chosen photo: whole image, then left/right halves if needed.
      setTimeout(function () {
        if (pe === editor) runOcrSequence(editor, [null, { x: 0, y: 0, w: 0.5, h: 1 }, { x: 0.5, y: 0, w: 0.5, h: 1 }]);
      }, 60);
    }).catch(function (e) {
      toast('Не удалось открыть фото: ' + (e && e.message ? e.message : e), 'err');
    });
  }

  function openPhotoEditorFromStored(index) {
    var t = cfg.travelers[index];
    if (!t || !t.photo) return;
    baseCanvasFromDataUrl('data:image/jpeg;base64,' + t.photo).then(function (base) {
      showPhotoModal(index, base);
    }).catch(function (e) {
      toast('Не удалось открыть фото: ' + (e && e.message ? e.message : e), 'err');
    });
  }

  function onPhotoModalClick(ev) {
    var tgt = ev.target;
    var sideBtn = tgt.closest ? tgt.closest('[data-side]') : null;
    if (sideBtn) { setPhotoSide(sideBtn.getAttribute('data-side')); return; }
    var btn = tgt.closest ? tgt.closest('[data-act]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'cancelPhoto') closePhotoModal();
    else if (act === 'applyPhoto') applyPhotoEditor();
    else if (act === 'rotateCW') rotatePhoto(1);
    else if (act === 'rotateCCW') rotatePhoto(-1);
    else if (act === 'resetCrop') { if (pe && !pe.busy) { pe.crop = { x: 0, y: 0, w: 1, h: 1 }; drawCropOverlay(); updateSideButtons(); } }
    else if (act === 'recognizePhoto') { if (pe && !pe.busy) runOcrSequence(pe, [pe.crop]); }
  }

  function pePointerDown(ev) {
    if (!pe || pe.busy) return;
    var wrap = $('peWrap');
    var r = wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var x = clampNum((ev.clientX - r.left) / r.width, 0, 1), y = clampNum((ev.clientY - r.top) / r.height, 0, 1);
    var tgt = ev.target;
    var handleEl = tgt.closest ? tgt.closest('.pe-handle') : null;
    var cropEl = tgt.closest ? tgt.closest('.pe-crop') : null;
    var c = pe.crop, prev = { x: c.x, y: c.y, w: c.w, h: c.h };
    var mode;
    if (handleEl) mode = 'resize';
    else if (cropEl) mode = 'move';
    else { mode = 'new'; pe.crop = { x: x, y: y, w: 0, h: 0 }; }
    pe.drag = { mode: mode, handle: handleEl ? handleEl.getAttribute('data-h') : '', startX: x, startY: y, orig: prev };
    try { wrap.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    ev.preventDefault();
    drawCropOverlay();
  }

  function pePointerMove(ev) {
    if (!pe || !pe.drag) return;
    var r = $('peWrap').getBoundingClientRect();
    if (!r.width || !r.height) return;
    var x = clampNum((ev.clientX - r.left) / r.width, 0, 1), y = clampNum((ev.clientY - r.top) / r.height, 0, 1);
    var d = pe.drag, o = d.orig, c;
    if (d.mode === 'move') {
      c = { x: clampNum(o.x + x - d.startX, 0, 1 - o.w), y: clampNum(o.y + y - d.startY, 0, 1 - o.h), w: o.w, h: o.h };
    } else if (d.mode === 'new') {
      c = { x: Math.min(d.startX, x), y: Math.min(d.startY, y), w: Math.abs(x - d.startX), h: Math.abs(y - d.startY) };
    } else {
      var l = o.x, t = o.y, rt = o.x + o.w, bt = o.y + o.h;
      if (d.handle.indexOf('w') >= 0) l = x; else rt = x;
      if (d.handle.indexOf('n') >= 0) t = y; else bt = y;
      c = { x: Math.min(l, rt), y: Math.min(t, bt), w: Math.abs(rt - l), h: Math.abs(bt - t) };
    }
    pe.crop = c;
    drawCropOverlay();
    ev.preventDefault();
  }

  function pePointerUp(ev) {
    if (!pe || !pe.drag) return;
    var d = pe.drag;
    pe.drag = null;
    var c = pe.crop;
    if (d.mode === 'new' && (c.w < 0.04 || c.h < 0.04)) {
      pe.crop = d.orig;
    } else {
      c.x = clampNum(c.x, 0, 1); c.y = clampNum(c.y, 0, 1);
      c.w = clampNum(c.w, 0.02, 1 - c.x); c.h = clampNum(c.h, 0.02, 1 - c.y);
    }
    drawPhotoEditor();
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
    // Keep the check marks / "already selected" state on the quick buttons in sync with the selects.
    syncQuickButtons();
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
      openPhotoEditor(file, idx);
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
    } else if (act === 'expandSig') {
      openSigFull(i);
    } else if (act === 'editPhoto') {
      openPhotoEditorFromStored(i);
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

  // ---------------------------------------------------------------- entry routes and quick pick buttons

  function setEntryCity(code) {
    var ec = entryCityByCode(code) || ENTRY_CITY;
    cfg.entry.cityCode = ec.code;
    cfg.entry.cityName = ec.name;
    cfg.entry.cityRu = ec.ru;
    cfg.entry.cityEn = ec.en;
    $('entryCity').value = ec.code;
    renderEntryPorts();
  }
  function setEntryPort(code) {
    var p = portKnown(code);
    if (!p) return false;
    cfg.entry.port = { value: p.value, text: p.text, ru: p.ru || '', enText: p.enText };
    $('entryPort').value = p.value;
    return true;
  }
  function syncRouteFromEntry() {
    cfg.entry.route = detectRoute(cfg.entry);
    renderRoutes();
    syncQuickButtons();
  }
  function applyEntryPreset(preset) {
    if (!preset) return;
    var ec = entryCityByCode(preset.entryCity) || ENTRY_CITY;
    cfg.entry.transport = preset.transport;
    cfg.entry.cityCode = ec.code;
    cfg.entry.cityName = ec.name;
    cfg.entry.cityRu = ec.ru;
    cfg.entry.cityEn = ec.en;
    $('entryTransport').value = preset.transport;
    $('entryCity').value = ec.code;
    setEntryPort(preset.port);
    renderEntryPorts();
    cfg.entry.route = preset.id;
    renderRoutes();
    syncQuickButtons();
  }
  function applyRoute(id) {
    if (id === 'other') {
      cfg.entry.route = 'other';
      renderRoutes();
      syncQuickButtons();
      refreshLight();
      scheduleSave();
      toast('Ручной выбор: укажите регион, КПП и способ въезда в разделе 2.', '');
      return;
    }
    var preset = routeById(id);
    if (!preset) return;
    applyEntryPreset(preset);
    refreshLight();
    scheduleSave();
    toast(routeLabel(preset) + ': в разделе 2 подставлены регион и КПП. Подсказки у списков ниже — «' + preset.provLabel + '» (провинция) и «' + preset.stayLabel + '» (город).', 'ok');
  }

  function quickStayProvince(code) {
    var prov = provinceByCode(code);
    if (!prov) return;
    var oldCity = cfg.stay.cityCode;
    var cities = provinceCities(prov);
    cfg.stay.provinceCode = prov.code;
    cfg.stay.cityCode = cities.some(function (c) { return c.code === oldCity; }) ? oldCity : (cities[0] ? cities[0].code : '');
    $('stayProvince').value = prov.code;
    renderStayCities();
    syncStay(cfg);
    updateStayPreview();
    refreshLight();
    scheduleSave();
    toast('Провинция: ' + placeLabel(prov), 'ok');
  }
  function quickStayCity(provCode, cityCode) {
    var prov = provinceByCode(provCode);
    if (!prov) return;
    var cities = provinceCities(prov);
    if (!cities.some(function (c) { return c.code === cityCode; })) return;
    cfg.stay.provinceCode = provCode;
    cfg.stay.cityCode = cityCode;
    $('stayProvince').value = provCode;
    renderStayCities();
    syncStay(cfg);
    updateStayPreview();
    refreshLight();
    scheduleSave();
  }
  function applyStaySuggestion(s) {
    var wasTransit = (cfg.stay.transit || []).some(function (x) { return x && x.code === s.stayCity; });
    quickStayCity(s.stayProvince, s.stayCity);
    // The destination city must not repeat in transit — remove the duplicate automatically.
    cfg.stay.transit = normalizeTransit((cfg.stay.transit || []).filter(function (x) { return x && x.code !== s.stayCity; }));
    renderTransit();
    refreshLight();
    scheduleSave();
    toast('Город назначения: ' + s.hint + (wasTransit ? '. Этот город убран из транзита.' : ''), 'ok');
  }
  function quickTransitSlot(slotIndex, code) {
    var ids = ['transit1', 'transit2', 'transit3'];
    var sel = $(ids[slotIndex]);
    if (!sel) return;
    sel.value = code;
    var codes = ids.map(function (x) { return $(x).value; }).filter(Boolean);
    cfg.stay.transit = normalizeTransit(codes);
    renderTransit();
    refreshLight();
    scheduleSave();
  }
  function applyQuick(action) {
    var s = activeSuggestion();
    if (action === 'entryCity' || action === 'entryPort') {
      // Both quick buttons next to the entry selects apply the suggested crossing as a whole
      // (region + port + transport), including the default Hunchun suggestion in manual mode.
      applyEntryPreset(s);
      refreshLight();
      scheduleSave();
      var ec = entryCityByCode(s.entryCity) || ENTRY_CITY;
      var p = portKnown(s.port);
      toast('Въезд: ' + placeLabel(ec) + '; КПП ' + (p ? p.ru + ' (' + p.value + ')' : s.port) + '; способ «' + transportLabel(s.transport) + '».', 'ok');
    } else if (action === 'stayProvince') {
      quickStayProvince(s.stayProvince);
    } else if (action === 'stayCity') {
      applyStaySuggestion(s);
    } else if (action === 'transit1' || action === 'transit2' || action === 'transit3') {
      if (cfg.stay.destCode === s.stayCity) {
        toast('Город «' + s.stayLabel + '» уже выбран городом назначения. В транзит добавьте другой город.', 'err');
      } else {
        var slot = +action.slice(7);
        quickTransitSlot(slot - 1, s.stayCity);
        toast('Транзит ' + slot + ': ' + s.hint, 'ok');
      }
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var routeBtn = ev.target.closest ? ev.target.closest('[data-route]') : null;
      if (routeBtn) {
        ev.preventDefault();
        applyRoute(routeBtn.getAttribute('data-route'));
        return;
      }
      var btn = ev.target.closest ? ev.target.closest('[data-quick]') : null;
      if (!btn) return;
      ev.preventDefault();
      applyQuick(btn.getAttribute('data-quick'));
    });
    $('modeDry').addEventListener('change', onModeChange);
    $('modeLive').addEventListener('change', onModeChange);

    $('entryDate').addEventListener('input', function () { cfg.entry.date = this.value; refreshLight(); scheduleSave(); });
    $('entryPurpose').addEventListener('change', function () { cfg.entry.purpose = this.value; refreshLight(); scheduleSave(); });
    $('entryTransport').addEventListener('change', function () {
      cfg.entry.transport = this.value;
      renderEntryPorts();
      syncRouteFromEntry();
      refreshLight();
      scheduleSave();
    });
    $('entryCity').addEventListener('change', function () {
      setEntryCity(this.value);
      syncRouteFromEntry();
      refreshLight();
      scheduleSave();
    });
    $('entryPort').addEventListener('change', function () {
      var p = portKnown(this.value);
      if (p) cfg.entry.port = { value: p.value, text: p.text, ru: p.ru || '', enText: p.enText };
      syncRouteFromEntry();
      refreshLight();
      scheduleSave();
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
    ['transit1', 'transit2', 'transit3'].forEach(function (id) {
      $(id).addEventListener('change', function () {
        var codes = ['transit1', 'transit2', 'transit3'].map(function (x) { return $(x).value; }).filter(Boolean);
        cfg.stay.transit = normalizeTransit(codes);
        renderTransit();
        refreshLight();
        scheduleSave();
      });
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

    var modal = $('photoModal');
    if (modal) modal.addEventListener('click', onPhotoModalClick);
    var peWrap = $('peWrap');
    if (peWrap) {
      peWrap.addEventListener('pointerdown', pePointerDown);
      peWrap.addEventListener('pointermove', pePointerMove);
      peWrap.addEventListener('pointerup', pePointerUp);
      peWrap.addEventListener('pointercancel', pePointerUp);
    }
    var sigModal = $('sigModal');
    if (sigModal) {
      sigModal.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-sigact]') : null;
        if (!btn) return;
        var act = btn.getAttribute('data-sigact');
        if (act === 'collapse') closeSigFull();
        else if (act === 'clear') clearSigFull();
        else if (act === 'rotate') toggleSigOrientation();
      });
    }
    var sigFullCanvas = $('sigFull');
    if (sigFullCanvas) {
      sigFullCanvas.addEventListener('pointerdown', onSigFullDown);
      sigFullCanvas.addEventListener('pointermove', onSigFullMove);
      sigFullCanvas.addEventListener('pointerup', onSigFullUp);
      sigFullCanvas.addEventListener('pointercancel', onSigFullUp);
    }
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape' && ev.key !== 'Esc') return;
      if (sigFull) closeSigFull();
      else if (pe) closePhotoModal();
    });
    window.addEventListener('resize', function () {
      if (pe) fitPeCanvas();
      if (sigFull) fitSigCanvas();
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { if (sigFull) fitSigCanvas(); }, 250);
    });
    document.addEventListener('fullscreenchange', function () {
      if (!sigFull) return;
      fitSigCanvas();
      if (document.fullscreenElement === $('sigModal')) lockSigLandscape();
      setTimeout(fitSigCanvas, 150);
    });
    if (window.visualViewport && window.visualViewport.addEventListener) {
      window.visualViewport.addEventListener('resize', function () { if (sigFull) fitSigCanvas(); });
    }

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
      if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; persist(true); }
    });
  }

  // ---------------------------------------------------------------- init

  function init() {
    if (window.NiaPassport) NiaPassport.setBase(pageBase() + 'ocr/');
    buildStaticSelects();
    var stored = loadStored();
    cfg = normalizeConfig(stored || {});
    if (stored) {
      // Keep the stored copy in sync with the normalized model (e.g. detected entry route / port).
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (e) { /* ignore quota */ }
    }
    bindEvents();
    updateBookmarklet();
    syncControls();
    lastSaved = null;
    updateSavePill();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

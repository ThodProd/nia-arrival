/* NIA Arrival Card — configurator (runs on the GitHub Pages origin).
   All personal data stays in this browser's localStorage. The only network requests are made
   when the user presses the send button: signed + encrypted requests go straight to the official
   NIA API (app.nia.gov.cn) through nia-api.js. No analytics, no third-party services. */
(function () {
  'use strict';

  var STORAGE_KEY = 'nia-arrival-config-v1';
  var SENT_KEY = 'nia-arrival-sent-v1';
  var SENT_LIMIT = 30;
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
  var LIVE_CONFIRM = 'Выключить тренировку?\n\nКнопка «Отправить в NIA и получить QR-код» снова будет РЕАЛЬНО отправлять карту в NIA и показывать QR-код.\n\nНажимайте её только в день поездки, когда готовы отправить карту.';

  var cfg = null;
  var saveTimer = null;
  var toastTimer = null;
  var lastSaved = null;
  var directBusy = false;
  var directCards = [];
  var directActionBusy = '';
  var sentRecords = [];
  var historyQr = null;
  var historyAutoOpened = false;

  // Native selects replaced by searchable comboboxes (search works across Chinese, Russian and English).
  var SEARCHABLE_IDS = ['entryCity', 'entryPort', 'stayProvince', 'stayCity', 'transit1', 'transit2', 'transit3'];
  var SEARCH_LABELS = {
    entryCity: 'Регион (город) въезда в КНР',
    entryPort: 'КПП въезда',
    stayProvince: 'Провинция (первый адрес пребывания)',
    stayCity: 'Город назначения',
    transit1: 'Город транзита / переезда 1',
    transit2: 'Город транзита / переезда 2',
    transit3: 'Город транзита / переезда 3'
  };
  var SS = {};
  var ssOpenId = null;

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
    var preset = cfg && cfg.entry && routeById(cfg.entry.route);
    if (String(o.code) === '231000') {
      var borderCity = preset && preset.stayCity === '231000' ? preset.stayLabel : 'Суйфэньхэ';
      return o.name + ' (' + borderCity + ' / Муданьцзян · ' + (o.en || 'Mudanjiang') + ')';
    }
    var familiar = preset && preset.stayCity === String(o.code) ? preset.stayLabel : (String(o.code) === '222400' ? 'Хуньчунь' : '');
    if (familiar && ru && ru.indexOf(familiar) !== 0) ru = familiar + ' / ' + ru;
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
  // When a specific route is selected, its entry region/province/city lists are locked to that
  // direction; «Другое» (other / null here) shows all regions and cities as before.
  function activeRouteFilter() {
    return routeById(cfg && cfg.entry && cfg.entry.route);
  }
  function routeLabel(p) { return p ? p.from + ' → ' + p.to : ''; }
  // Short Russian name of the NIA city/prefecture used in presets. County-level border cities
  // (Suifenhe, Dongning, Mishan, Fuyuan, Tongjiang, Raohe) are absent from the NIA list, where
  // they belong to their prefecture-level city (Mudanjiang, Jixi, Jiamusi, Shuangyashan...).
  // Hunchun/Yanbian is the exception: placeLabel shows Hunchun first for 222400.
  function niaCityShort(code, fallback) {
    code = String(code || '');
    if (code === ENTRY_CITY.code) return 'Хуньчунь';
    var c = entryCityByCode(code);
    return (c && (c.ru || c.name)) || fallback || code;
  }
  function routeEntryShort(p) { return p ? niaCityShort(p.entryCity, p.stayLabel) : ''; }
  function routeStayShort(p) {
    if (!p) return '';
    var city = entryCityByCode(p.stayCity);
    var official = city && city.ru;
    return official && official !== p.stayLabel ? p.stayLabel + ' / ' + (p.stayCity === '222400' ? 'Яньбянь' : official) : p.stayLabel;
  }
  function routeRegionDiffers(p) { return !!p && routeEntryShort(p) !== p.stayLabel; }
  function routeRegionExplain(p) {
    if (!routeRegionDiffers(p)) return '';
    var ec = entryCityByCode(p.entryCity) || ENTRY_CITY;
    return 'В форме NIA регион въезда — ' + ec.name + ' (' + routeEntryShort(p) + ' · ' + ec.en + ', код ' + ec.code + '): ' +
      p.stayLabel + ' входит в этот регион и выбирается в поле «КПП въезда».';
  }
  function routeRegionShortNote(p) {
    if (!routeRegionDiffers(p)) return '';
    var ec = entryCityByCode(p.entryCity) || ENTRY_CITY;
    return ' В NIA регион въезда — ' + routeEntryShort(p) + ' (' + ec.name + '), а ' + p.stayLabel + ' — это КПП въезда.';
  }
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
      version: 2,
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
      travelers: [blankTraveler('Путешественник 1')]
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

  function rePending(value) {
    var pending = {};
    ['entryCity', 'entryPort', 'stayProvince', 'stayCity'].forEach(function (id) {
      if (value && value[id] === true) pending[id] = true;
    });
    return pending;
  }

  function showPendingSelect(id) {
    if (!cfg.manualPending || !cfg.manualPending[id]) return;
    var sel = $(id);
    if (!sel) return;
    if (!sel.querySelector('option[value=""]')) sel.insertAdjacentHTML('afterbegin', '<option value="">— выберите —</option>');
    sel.value = '';
    syncSearchSelect(id);
  }

  function resolvePendingSelect(id) {
    if (cfg.manualPending) delete cfg.manualPending[id];
  }

  function normalizeConfig(raw) {
    var def = defaultConfig();
    raw = (raw && typeof raw === 'object') ? raw : {};
    var re = (raw.entry && typeof raw.entry === 'object') ? raw.entry : {};
    var rs = (raw.stay && typeof raw.stay === 'object') ? raw.stay : {};
    // Start each session in test mode. Sending requires an explicit switch.
    var c = { version: 2, mode: 'dry' };
    c.manualPending = rePending(raw.manualPending);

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
    // A route preset only makes sense while the stay province matches its region; otherwise keep
    // the saved destination and treat the entry as manual («Другое») so no user data is overwritten.
    var routePreset = routeById(c.entry.route);
    if (routePreset && c.stay.provinceCode !== routePreset.stayProvince) c.entry.route = 'other';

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
    if (c.manualPending && c.manualPending.entryCity || !entryCityByCode(c.entry.cityCode)) g.push('Выберите регион въезда');
    if (c.manualPending && c.manualPending.entryPort || !portKnown(c.entry.port && c.entry.port.value)) g.push('Выберите КПП въезда');
    else if (!portsForEntry(c.entry.cityCode, c.entry.transport).some(function (p) { return p.value === c.entry.port.value; })) {
      g.push('КПП въезда не подходит к выбранному региону или способу въезда — выберите КПП из списка');
    }
    if (c.manualPending && (c.manualPending.stayProvince || c.manualPending.stayCity) || !c.stay || !c.stay.addrCode || !c.stay.addrName || !c.stay.destCode || !c.stay.destName) g.push('Выберите адрес пребывания');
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

  function allEntryCitiesHtml() {
    return REGIONS.provinces.map(function (p) {
      var cities = provinceCities(p);
      return '<optgroup label="' + esc(placeLabel(p)) + '">' + cities.map(function (c) {
        var o = c.code === ENTRY_CITY.code ? ENTRY_CITY : c;
        return '<option value="' + esc(o.code) + '">' + esc(placeLabel(o)) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
  }
  function allStayProvincesHtml() {
    return REGIONS.provinces.map(function (p) {
      return '<option value="' + esc(p.code) + '">' + esc(placeLabel(p)) + '</option>';
    }).join('');
  }
  function buildStaticSelects() {
    $('entryPurpose').innerHTML = PURPOSES.map(function (p) {
      return '<option value="' + esc(p.value) + '">' + esc(p.label) + '</option>';
    }).join('');
    $('entryTransport').innerHTML = TRANSPORTS.map(function (p) {
      return '<option value="' + esc(p.value) + '">' + esc(p.label) + '</option>';
    }).join('');
    // Transit lists always contain all cities (even when an entry route is selected).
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

  // ---------------------------------------------------------------- searchable selects
  // Every long list (entry region/port, stay province/city, transit) keeps its native <select>
  // hidden for the app logic, while the user sees a searchable combobox. Search matches Russian,
  // English and Chinese names (plus the numeric code), case-insensitively and loosely for
  // Russian ё/й/э and ь/ъ so «Хунчунь», «Хейхе», «Hunchun» and «珲春» all work.

  // County-level border cities are listed in NIA under their prefecture (e.g. Hunchun under
  // Yanbian, Suifenhe under Mudanjiang), so add the popular Russian/English/Chinese names as
  // search aliases to keep them findable in every list.
  var SEARCH_ALIASES = {
    '222400': 'Хуньчунь Hunchun 珲春',
    '231000': 'Суйфэньхэ Suifenhe 绥芬河 Дуннин Dongning 东宁',
    '230300': 'Мишань Mishan 密山',
    '230800': 'Фуюань Fuyuan 抚远 Тунцзян Tongjiang 同江',
    '230500': 'Жаохэ Raohe 饶河',
    '231100': 'Хэйхэ Heihe 黑河'
  };
  function searchNorm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/ё/g, 'е').replace(/й/g, 'и').replace(/э/g, 'е')
      .replace(/[ьъ]/g, '')
      .replace(/[\s\u00a0]+/g, ' ')
      .trim();
  }
  function ssHay(value, text, group) {
    return searchNorm(text + ' ' + group + ' ' + value + ' ' + (SEARCH_ALIASES[value] || ''));
  }
  function ssCollectItems(select) {
    var items = [], group = '';
    Array.prototype.forEach.call(select.children, function (node) {
      if (node.tagName === 'OPTGROUP') {
        group = node.label || '';
        Array.prototype.forEach.call(node.children, function (o) {
          if (o.tagName !== 'OPTION') return;
          items.push({
            value: o.value, text: o.textContent, group: group, disabled: !!o.disabled,
            hay: ssHay(o.value, o.textContent, group)
          });
        });
      } else if (node.tagName === 'OPTION') {
        items.push({
          value: node.value, text: node.textContent, group: '', disabled: !!node.disabled,
          hay: ssHay(node.value, node.textContent, '')
        });
      }
    });
    return items;
  }
  function isCoarsePointer() {
    try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { return false; }
  }
  function initSearchSelects() {
    SEARCHABLE_IDS.forEach(function (id) {
      var sel = $(id);
      if (!sel) return;
      var wrap = document.createElement('div');
      wrap.className = 'ss';
      wrap.setAttribute('data-ss', id);
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
      sel.classList.add('ss-native');
      sel.setAttribute('tabindex', '-1');
      sel.setAttribute('aria-hidden', 'true');

      var toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'ss-toggle';
      toggle.setAttribute('role', 'combobox');
      toggle.setAttribute('aria-haspopup', 'listbox');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', SEARCH_LABELS[id] || id);
      toggle.innerHTML = '<span class="ss-value"></span><span class="ss-caret" aria-hidden="true">▾</span>';
      wrap.appendChild(toggle);

      var panel = document.createElement('div');
      panel.className = 'ss-panel';
      panel.hidden = true;
      var listId = 'ssList_' + id;
      panel.innerHTML = '<div class="ss-search-wrap">' +
        '<input type="search" class="ss-search" placeholder="Поиск: рус, англ, 中文" aria-label="Поиск по списку" autocomplete="off" spellcheck="false">' +
        '<button type="button" class="ss-clear" aria-label="Очистить поиск" hidden>✕</button></div>' +
        '<div class="ss-list" id="' + listId + '" role="listbox" aria-label="' + esc(SEARCH_LABELS[id] || id) + '"></div>';
      wrap.appendChild(panel);

      var st = {
        id: id, wrap: wrap, select: sel, toggle: toggle, panel: panel,
        list: panel.querySelector('.ss-list'), search: panel.querySelector('.ss-search'),
        clear: panel.querySelector('.ss-clear'),
        items: [], visible: [], active: -1, html: null, open: false
      };
      SS[id] = st;

      toggle.addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        if (st.open) closeSearchSelect(); else openSearchSelect(id);
      });
      toggle.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); openSearchSelect(id); }
      });
      st.search.addEventListener('input', function () {
        st.clear.hidden = !this.value;
        renderSSList(st);
      });
      st.search.addEventListener('keydown', function (ev) { onSSSearchKey(ev, st); });
      st.clear.addEventListener('click', function (ev) {
        ev.preventDefault();
        st.search.value = '';
        st.clear.hidden = true;
        renderSSList(st);
        st.search.focus();
      });
      st.list.addEventListener('click', function (ev) {
        var opt = ev.target.closest ? ev.target.closest('.ss-option') : null;
        if (!opt) return;
        var idx = +opt.getAttribute('data-i');
        if (!isNaN(idx)) chooseSSItem(st, idx);
      });
      sel.addEventListener('change', function () { syncSearchSelect(id); });
      syncSearchSelect(id);
    });

    var back = document.createElement('div');
    back.className = 'ss-backdrop';
    back.hidden = true;
    back.addEventListener('click', function () { closeSearchSelect(); });
    document.body.appendChild(back);
    SS._backdrop = back;

    document.addEventListener('click', function (ev) {
      if (!ssOpenId) return;
      var st = SS[ssOpenId];
      if (st && st.wrap.contains(ev.target)) return;
      closeSearchSelect();
    });
  }

  function syncSearchSelect(id) {
    var st = SS[id];
    if (!st) return;
    var sel = st.select;
    var html = sel.innerHTML;
    if (st.html !== html) {
      st.html = html;
      st.items = ssCollectItems(sel);
    }
    var opt = sel.options[sel.selectedIndex];
    var valEl = st.toggle.querySelector('.ss-value');
    if (valEl) valEl.textContent = opt ? opt.textContent : '— выберите —';
    st.toggle.disabled = !!sel.disabled;
    if (st.open) renderSSList(st);
  }
  function syncAllSearchSelects() {
    for (var i = 0; i < SEARCHABLE_IDS.length; i++) syncSearchSelect(SEARCHABLE_IDS[i]);
  }

  function ssMatches(item, tokens) {
    for (var i = 0; i < tokens.length; i++) if (item.hay.indexOf(tokens[i]) < 0) return false;
    return true;
  }
  function renderSSList(st) {
    var raw = st.search.value || '';
    var q = searchNorm(raw);
    var tokens = q ? q.split(' ') : [];
    var visible = [];
    for (var i = 0; i < st.items.length; i++) if (ssMatches(st.items[i], tokens)) visible.push(i);
    var selVal = st.select.value;
    var selectedPos = -1;
    for (var k = 0; k < visible.length; k++) {
      if (st.items[visible[k]].value === selVal) { selectedPos = k; break; }
    }
    var activePos = visible.length ? (selectedPos >= 0 ? selectedPos : 0) : -1;
    st.visible = visible;
    st.active = activePos;

    var html = '', lastGroup = null;
    for (var j = 0; j < visible.length; j++) {
      var idx = visible[j], it = st.items[idx];
      if (it.group && it.group !== lastGroup) html += '<div class="ss-group" role="presentation">' + esc(it.group) + '</div>';
      lastGroup = it.group;
      var selected = it.value === selVal;
      html += '<div class="ss-option' + (selected ? ' selected' : '') + (j === activePos ? ' active' : '') + (it.disabled ? ' disabled' : '') +
        '" role="option" id="ssOpt_' + esc(st.id) + '_' + idx + '" data-i="' + idx + '" aria-selected="' + (selected ? 'true' : 'false') + '"' +
        (it.disabled ? ' aria-disabled="true"' : '') + '>' +
        '<span class="ss-check" aria-hidden="true">' + (selected ? '✓' : '') + '</span><span class="ss-opt-text">' + esc(it.text) + '</span></div>';
    }
    if (!visible.length) {
      html = '<div class="ss-empty">Ничего не найдено.<br>Попробуйте название по-русски, по-английски или по-китайски.</div>';
    }
    st.list.innerHTML = html;

    if (activePos >= 0) {
      var activeEl = st.list.querySelector('.ss-option.active');
      if (activeEl) {
        st.search.setAttribute('aria-activedescendant', activeEl.id);
        st.list.scrollTop = Math.max(0, activeEl.offsetTop - st.list.clientHeight / 2 + activeEl.offsetHeight / 2);
      }
    } else {
      st.search.removeAttribute('aria-activedescendant');
    }
  }
  function setSSActive(st, pos) {
    if (!st.visible.length) return;
    pos = Math.max(0, Math.min(st.visible.length - 1, pos));
    st.active = pos;
    var nodes = st.list.querySelectorAll('.ss-option');
    for (var i = 0; i < nodes.length; i++) nodes[i].classList.toggle('active', i === pos);
    var el = nodes[pos];
    if (el) {
      st.search.setAttribute('aria-activedescendant', el.id);
      st.list.scrollTop = Math.max(0, el.offsetTop - st.list.clientHeight / 2 + el.offsetHeight / 2);
    }
  }
  function onSSSearchKey(ev, st) {
    if (ev.key === 'ArrowDown') { ev.preventDefault(); setSSActive(st, st.active + 1); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setSSActive(st, st.active - 1); }
    else if (ev.key === 'Enter') {
      ev.preventDefault();
      if (st.active >= 0 && st.visible.length) chooseSSItem(st, st.visible[st.active]);
    } else if (ev.key === 'Escape' || ev.key === 'Esc') {
      ev.preventDefault();
      ev.stopPropagation();
      closeSearchSelect();
      try { st.toggle.focus({ preventScroll: true }); } catch (e) { st.toggle.focus(); }
    } else if (ev.key === 'Tab') {
      closeSearchSelect();
    }
  }
  function chooseSSItem(st, idx) {
    var item = st.items[idx];
    if (!item || item.disabled) return;
    closeSearchSelect();
    st.select.value = item.value;
    syncSearchSelect(st.id);
    st.select.dispatchEvent(new Event('change', { bubbles: true }));
    try { st.toggle.focus({ preventScroll: true }); } catch (e) { st.toggle.focus(); }
  }
  function openSearchSelect(id) {
    closeSearchSelect();
    var st = SS[id];
    if (!st || st.select.disabled) return;
    ssOpenId = id;
    st.open = true;
    st.search.value = '';
    st.clear.hidden = true;
    st.panel.hidden = false;
    st.wrap.classList.add('open');
    st.toggle.setAttribute('aria-expanded', 'true');
    renderSSList(st);
    var rect = st.wrap.getBoundingClientRect();
    st.wrap.classList.toggle('drop-up', rect.bottom > window.innerHeight * 0.55 && rect.top > 220);
    st.wrap.classList.toggle('align-right', rect.left + 400 > window.innerWidth - 8 && rect.left > 12);
    if (SS._backdrop) SS._backdrop.hidden = false;
    document.body.classList.add('ss-open');
    if (!isCoarsePointer()) {
      try { st.search.focus({ preventScroll: true }); } catch (e) { st.search.focus(); }
    }
  }
  function closeSearchSelect() {
    if (!ssOpenId) return;
    var st = SS[ssOpenId];
    ssOpenId = null;
    if (st) {
      st.open = false;
      st.wrap.classList.remove('open', 'drop-up', 'align-right');
      st.panel.hidden = true;
      st.toggle.setAttribute('aria-expanded', 'false');
      st.list.innerHTML = '';
      st.visible = []; st.active = -1;
      st.search.value = '';
      st.clear.hidden = true;
    }
    if (SS._backdrop) SS._backdrop.hidden = true;
    document.body.classList.remove('ss-open');
  }

  function renderMode() {
    var dryEl = $('modeDry');
    if (dryEl) dryEl.checked = cfg.mode !== 'live';
    var note = $('modeNote');
    if (!note) return;
    var live = cfg.mode === 'live';
    note.className = 'mode-banner ' + (live ? 'mode-banner-live' : 'mode-banner-test');
    $('modeTitle').textContent = live ? 'Режим отправки' : 'Тестовый режим';
    $('modeDescription').textContent = live
      ? 'Отправьте анкету в разделе 4, чтобы получить QR-код.'
      : 'Заполните и сохраните анкету. При въезде загрузите её и отправьте.';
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
    showPendingSelect('entryPort');
    syncSearchSelect('entryPort');
  }

  // Entry region list: when a route preset is selected only that route's entry region is shown;
  // «Другое» shows every region of China.
  function renderEntryCities() {
    var sel = $('entryCity');
    if (!sel) return;
    var preset = activeRouteFilter();
    if (preset) {
      var ec = entryCityByCode(preset.entryCity) || ENTRY_CITY;
      sel.innerHTML = '<option value="' + esc(ec.code) + '">' + esc(placeLabel(ec)) + '</option>';
      sel.value = ec.code;
      if (cfg.entry.cityCode !== ec.code) {
        cfg.entry.cityCode = ec.code; cfg.entry.cityName = ec.name;
        cfg.entry.cityRu = ec.ru; cfg.entry.cityEn = ec.en;
      }
    } else {
      sel.innerHTML = allEntryCitiesHtml();
      sel.value = cfg.entry.cityCode;
      if (sel.selectedIndex < 0 && sel.options.length) {
        sel.selectedIndex = 0;
        var fallback = entryCityByCode(sel.value) || ENTRY_CITY;
        cfg.entry.cityCode = fallback.code; cfg.entry.cityName = fallback.name;
        cfg.entry.cityRu = fallback.ru; cfg.entry.cityEn = fallback.en;
      }
    }
    showPendingSelect('entryCity');
    syncSearchSelect('entryCity');
  }

  function renderEntry() {
    $('entryDate').value = cfg.entry.date;
    $('entryPurpose').value = cfg.entry.purpose;
    $('entryTransport').value = cfg.entry.transport;
    renderEntryCities();
    renderEntryPorts();
  }

  // Stay province list: route preset locks it to the route's province; «Другое» shows all.
  function renderStayProvinces() {
    var sel = $('stayProvince');
    if (!sel) return;
    var preset = activeRouteFilter();
    if (preset) {
      var prov = provinceByCode(preset.stayProvince) || REGIONS.provinces[0];
      sel.innerHTML = '<option value="' + esc(prov.code) + '">' + esc(placeLabel(prov)) + '</option>';
      if (cfg.stay.provinceCode !== prov.code) {
        cfg.stay.provinceCode = prov.code;
        var cities = provinceCities(prov);
        if (!cities.some(function (c) { return c.code === cfg.stay.cityCode; })) cfg.stay.cityCode = cities[0] ? cities[0].code : '';
      }
      sel.value = prov.code;
    } else {
      sel.innerHTML = allStayProvincesHtml();
      sel.value = cfg.stay.provinceCode;
      if (sel.selectedIndex < 0 && sel.options.length) {
        sel.selectedIndex = 0;
        cfg.stay.provinceCode = sel.value;
        cfg.stay.cityCode = '';
      }
    }
    showPendingSelect('stayProvince');
    syncSearchSelect('stayProvince');
  }

  function renderStayCities() {
    var prov = provinceByCode(cfg.stay.provinceCode) || REGIONS.provinces[0];
    var cities = provinceCities(prov);
    if (!cities.some(function (x) { return x.code === cfg.stay.cityCode; })) cfg.stay.cityCode = cities[0].code;
    $('stayCity').innerHTML = cities.map(function (c) {
      return '<option value="' + esc(c.code) + '">' + esc(placeLabel(c)) + '</option>';
    }).join('');
    $('stayCity').value = cfg.stay.cityCode;
    showPendingSelect('stayCity');
    syncSearchSelect('stayCity');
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
    var invalidChars = cfg.stay.addrDetail.length > 0 && !ALLOWED_ADDR_RE.test(cfg.stay.addrDetail);
    $('addrDetail').classList.toggle('invalid', bytes > ADDR_LIMIT || invalidChars);
    var error = $('addrError');
    error.hidden = !invalidChars && bytes <= ADDR_LIMIT;
    error.textContent = invalidChars ? 'Введите адрес латиницей или иероглифами.' : (bytes > ADDR_LIMIT ? 'Адрес превышает 100 байт.' : '');
  }

  var transitVisibleCount = 1;

  function updateTransitVisibility() {
    var count = cfg && cfg.stay && Array.isArray(cfg.stay.transit) ? cfg.stay.transit.length : 0;
    transitVisibleCount = Math.min(3, Math.max(transitVisibleCount, count, 1));
    document.querySelectorAll('.transit-slot').forEach(function (el, i) {
      el.hidden = i >= transitVisibleCount;
      var remove = el.querySelector('.transit-remove');
      if (remove) remove.hidden = i === 0 && !count;
    });
    $('addTransit').hidden = transitVisibleCount >= 3;
  }

  function renderTransit() {
    updateTransitVisibility();
    var tr = (cfg.stay && Array.isArray(cfg.stay.transit)) ? cfg.stay.transit : [];
    ['transit1', 'transit2', 'transit3'].forEach(function (id, i) {
      var sel = $(id);
      if (sel) {
        var option = sel.querySelector('option[value="231000"]');
        if (option) option.textContent = placeLabel(entryCityByCode('231000'));
        sel.value = tr[i] ? tr[i].code : '';
      }
      syncSearchSelect(id);
    });
  }

  function renderStay() {
    renderStayProvinces();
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
          (cfg.travelers.length > 1 ? '<button type="button" class="btn-icon traveler-remove" data-act="removeTraveler" title="Удалить путешественника" aria-label="Удалить путешественника">×</button>' : '') +
        '</div>' +
        '<div class="traveler-body">' +
          '<div class="photo-col">' +
            '<label class="btn btn-small">' + (t.photo ? 'Загрузить другое фото' : 'Загрузить фото <span class="req-star">*</span>') + '<input type="file" accept="image/*" data-photo="' + i + '" hidden></label>' +
            '<div class="photo-frame' + (t.photo ? ' has-photo' : '') + '">' + photoHtml + '</div>' +
            (t.photo ? '<div class="photo-actions"><button type="button" class="btn btn-small" data-act="editPhoto">Редактировать / распознать</button></div>' : '') +
            '<p class="hint">' + (t.photo ? 'JPEG ' + fmtBytes(b64Bytes(t.photo)) + ' (лимит NIA — 100 КБ).' : 'Любой формат изображения — сожмём до JPEG ≤ 100 КБ.') + '</p>' +
            '<p class="hint">' + (t.photo
              ? 'Нажмите «Редактировать / распознать», чтобы обрезать фото или заново распознать паспорт.'
              : 'Откроется редактор: при необходимости поправьте рамку — фамилия, имя и данные документа распознаются автоматически.') + '</p>' +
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

  function highlightEmptyRequiredFields() {
    document.querySelectorAll('.field.req').forEach(function (field) {
      var input = field.querySelector('input:not([type="hidden"]), select, textarea');
      field.classList.toggle('is-empty-required', !!input && !String(input.value || '').trim());
    });
    document.querySelectorAll('.traveler').forEach(function (el) {
      var traveler = cfg.travelers[Number(el.getAttribute('data-index'))];
      if (!traveler) return;
      var photo = el.querySelector('.photo-frame');
      var signature = el.querySelector('.sig-wrap');
      var agreement = el.querySelector('.check');
      if (photo) photo.classList.toggle('is-empty-required', !traveler.photo);
      if (signature) signature.classList.toggle('is-empty-required', !traveler.signature.png);
      if (agreement) agreement.classList.toggle('is-empty-required', !traveler.signature.agreed);
    });
  }

  function renderChecklist() {
    highlightEmptyRequiredFields();
    var host = $('checklist');
    if (!host) return;
    var v = validateAll(cfg);
    var count = v.global.length + v.byTraveler.reduce(function (a, x) { return a + x.length; }, 0);
    var html = '';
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
    el.className = 'pill ' + (live ? 'pill-ok' : 'pill-muted');
    el.textContent = (live ? 'Готово к отправке' : 'Тренировка · без отправки') + (lastSaved ? ' · сохранено ' + pad2(lastSaved.getHours()) + ':' + pad2(lastSaved.getMinutes()) + ':' + pad2(lastSaved.getSeconds()) : '');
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
        '<span class="route-from">' + esc(p.from) + '</span><span class="route-arrow" aria-hidden="true">→</span><span class="route-to">' + esc(routeStayShort(p)) + '</span></button>';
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
    var preset = routeById(cfg.entry.route);
    note.textContent = preset
      ? 'Выбран маршрут ' + routeLabel(preset) + '. Регион и КПП подставлены автоматически.'
      : 'Выберите регион и КПП вручную.';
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
    // Show the value exactly as it will be inserted into the NIA list: for Suifenhe/Dongning
    // this is the prefecture «Муданьцзян» (the border city itself is the КПП), not the other way round.
    var entryShort = routeEntryShort(s);
    var stayShort = routeStayShort(s);
    function set(id, cap, val, title, current, blocked) {
      var el = $(id);
      if (!el) return;
      // In «Другое» (manual) mode every auto-suggestion button is hidden entirely.
      el.hidden = !preset;
      el.innerHTML = (id.indexOf('qTransit') === 0 ? '' : '<span class="qb-cap">' + esc(cap) + '</span>') +
        '<span class="qb-val">' + esc(val) + '</span>';
      el.title = title;
      el.setAttribute('aria-label', cap + ': ' + val + '. ' + title);
      el.classList.toggle('is-current', !!current);
      el.classList.toggle('is-blocked', !!blocked);
    }
    set('qEntryCity', 'Регион въезда', entryShort,
      'Подставить в поле «Регион (город) въезда в КНР»: ' + placeLabel(ec) + ' (код ' + ec.code + ')' +
      (preset ? '. Вместе с ним подставятся КПП «' + (port ? port.ru : '') + '» и способ «' + transportLabel(preset.transport) + '».' : '.') +
      (preset ? ' ' + routeRegionExplain(preset) : ''),
      entryPresetNow);
    set('qEntryPort', 'КПП въезда', s.stayLabel,
      port ? 'Подставить в поле «КПП въезда»: ' + port.text + ' (' + port.ru + ' · ' + port.enText + '), код ' + port.value +
        (preset ? '. Регион и способ въезда тоже переключатся на маршрут «' + routeLabel(preset) + '».' : '.') : 'Подставить КПП въезда',
      entryPresetNow);
    set('qStayProvince', 'Провинция', s.provLabel,
      'Подставить в поле «Провинция»: ' + (prov ? placeLabel(prov) + ' (код ' + prov.code + ')' : s.provLabel) + '.',
      String(cfg.stay.provinceCode) === String(s.stayProvince));
    set('qStayCity', 'Город назначения', stayShort,
      src + ': ' + s.hint + '. Нажмите, чтобы выбрать этот город городом назначения (если он был в транзите — уберётся оттуда).',
      destCode === String(s.stayCity));
    for (var i = 0; i < 3; i++) {
      var conflict = destCode === String(s.stayCity);
      set('qTransit' + (i + 1), 'Транзит ' + (i + 1), stayShort,
        conflict
          ? '«' + stayShort + '» уже выбран городом назначения — в транзит его добавить нельзя. Выберите в списке другой город.'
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
    syncAllSearchSelects();
    renderDirect();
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
    if (editor.data) { ocrSetStatus((res.error ? res.error + '. ' : '') + 'Распознано частично — проверьте поля или поправьте рамку.', 'warn'); return; }
    if (res.cancelled) { ocrSetStatus('', ''); return; }
    ocrSetStatus((res.error || lastErr) || 'Не удалось распознать паспорт. Поправьте рамку так, чтобы в неё попала машинная зона (MRZ) внизу страницы, и нажмите «Распознать паспорт».', 'err');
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
    ocrSetStatus('Фото повёрнуто. При необходимости поправьте рамку и распознайте заново.', '');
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
    var wantDry = !!ev.target.checked;
    if (wantDry) {
      if (cfg.mode !== 'dry') {
        cfg.mode = 'dry';
        persist(true);
        toast('Тренировка включена: форма заполнится, но запрос в NIA отправляться не будет. QR-кода не будет.', 'ok');
        if (ev.target.closest) {
          var det = ev.target.closest('details');
          if (det) det.open = true;
        }
      }
    } else {
      if (cfg.mode !== 'live') {
        if (!window.confirm(LIVE_CONFIRM)) { renderMode(); return; }
        cfg.mode = 'live';
        persist(true);
        toast('Тренировка выключена: помощник снова отправляет карту в NIA и показывает QR-код.', 'ok');
      }
    }
    if (cfg.mode === 'live') directCards = directCards.filter(function (c) { return c.mode !== 'dry'; });
    renderMode();
    renderChecklist();
    updateSavePill();
    renderDirect();
  }

  function refreshLight() {
    renderChecklist();
    updateSavePill();
    // Keep the combobox captions and the check marks on the quick buttons in sync with the selects.
    syncAllSearchSelects();
    syncQuickButtons();
    renderDirect();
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
      renderDirect();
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
    syncSearchSelect('entryCity');
    renderEntryPorts();
  }
  function setEntryPort(code) {
    var p = portKnown(code);
    if (!p) return false;
    cfg.entry.port = { value: p.value, text: p.text, ru: p.ru || '', enText: p.enText };
    $('entryPort').value = p.value;
    syncSearchSelect('entryPort');
    return true;
  }
  // When the stay province does not fit the selected route, switch it to the route's province.
  // The current destination city is kept if it belongs to the new province; otherwise the first
  // city of the province is selected (the user can pick another one via the searchable list or
  // the quick button). Returns details for the toast, or null when nothing changed.
  function reconcileStayForRoute(preset) {
    if (!preset) return null;
    var prov = provinceByCode(preset.stayProvince);
    if (!prov) return null;
    var cities = provinceCities(prov);
    if (cfg.stay.provinceCode === prov.code &&
        cities.some(function (c) { return c.code === cfg.stay.cityCode; })) return null;
    var oldProv = cfg.stay.provinceCode;
    cfg.stay.provinceCode = prov.code;
    if (!cities.some(function (c) { return c.code === cfg.stay.cityCode; })) {
      cfg.stay.cityCode = cities[0] ? cities[0].code : '';
    }
    syncStay(cfg);
    var before = (cfg.stay.transit || []).length;
    cfg.stay.transit = normalizeTransit((cfg.stay.transit || []).filter(function (x) { return x && x.code !== cfg.stay.cityCode; }));
    return {
      provinceChanged: oldProv !== prov.code,
      cityLabel: placeLabel(cityByCode(prov, cfg.stay.cityCode)),
      removedFromTransit: cfg.stay.transit.length !== before
    };
  }
  function fillEntryFromPreset(preset) {
    var ec = entryCityByCode(preset.entryCity) || ENTRY_CITY;
    cfg.entry.transport = preset.transport;
    cfg.entry.cityCode = ec.code;
    cfg.entry.cityName = ec.name;
    cfg.entry.cityRu = ec.ru;
    cfg.entry.cityEn = ec.en;
    var p = portKnown(preset.port);
    if (p) cfg.entry.port = { value: p.value, text: p.text, ru: p.ru || '', enText: p.enText };
    $('entryTransport').value = preset.transport;
  }
  // Called on manual entry changes. In «Другое» mode the route stays manual and every list keeps
  // showing all regions. In a route preset mode, changing the port to another preset switches the
  // preset; anything else falls back to «Другое» and unlocks the lists.
  function syncRouteFromEntry() {
    if (cfg.entry.route === 'other') {
      renderRoutes();
      syncQuickButtons();
      return;
    }
    var detected = detectRoute(cfg.entry);
    if (detected === cfg.entry.route) {
      renderRoutes();
      syncQuickButtons();
      return;
    }
    if (detected === 'other') {
      cfg.entry.route = 'other';
      renderEntryCities();
      renderEntryPorts();
      renderStayProvinces();
      renderStayCities();
      renderTransit();
      updateStayPreview();
      toast('Выбран другой КПП или способ въезда — включён ручной режим «Другое»: списки снова показывают все регионы и города.', '');
    } else {
      var preset = routeById(detected);
      cfg.entry.route = preset.id;
      reconcileStayForRoute(preset);
      renderEntryCities();
      renderEntryPorts();
      renderStayProvinces();
      renderStayCities();
      renderTransit();
      updateStayPreview();
    }
    renderRoutes();
    syncQuickButtons();
  }
  // keepManualRoute=true is used by the entry quick buttons while «Другое» is active: they fill
  // the entry fields but do not lock the lists to a preset route.
  function applyEntryPreset(preset, keepManualRoute) {
    cfg.manualPending = {};
    if (!preset) return null;
    fillEntryFromPreset(preset);
    var stayChange = null;
    if (!keepManualRoute) {
      cfg.entry.route = preset.id;
      stayChange = reconcileStayForRoute(preset);
    }
    renderEntryCities();
    renderEntryPorts();
    if (!keepManualRoute) {
      renderStayProvinces();
      renderStayCities();
      renderTransit();
      updateStayPreview();
    }
    renderRoutes();
    syncQuickButtons();
    return stayChange;
  }
  function applyRoute(id) {
    if (id === 'other') {
      cfg.entry.route = 'other';
      cfg.manualPending = { entryCity: true, entryPort: true, stayProvince: true, stayCity: true };
      cfg.stay.transit = [];
      // Unlock lists and require a fresh selection.
      renderEntryCities();
      renderEntryPorts();
      renderStayProvinces();
      renderStayCities();
      renderTransit();
      updateStayPreview();
      renderRoutes();
      syncQuickButtons();
      refreshLight();
      scheduleSave();
      toast('Ручной выбор («Другое»): кнопки-подсказки скрыты, все списки показывают все регионы и города; в транзите — все города. Укажите регион, КПП и способ въезда в разделе 1.', '');
      return;
    }
    var preset = routeById(id);
    if (!preset) return;
    var stayChange = applyEntryPreset(preset, false);
    refreshLight();
    scheduleSave();
    var extra = '';
    if (stayChange && stayChange.provinceChanged) {
      extra += ' Провинция пребывания переключена на «' + preset.provLabel + '», город — ' + (stayChange.cityLabel || 'из списка') +
        ' (можно сменить в списке или кнопкой-подсказкой).';
    }
    if (stayChange && stayChange.removedFromTransit) extra += ' Этот город убран из транзита.';
    toast(routeLabel(preset) + ': регион, КПП и способ въезда подставлены; списки ограничены регионом маршрута (транзит — все города).' + routeRegionShortNote(preset) + extra, 'ok');
  }

  function quickStayProvince(code) {
    var prov = provinceByCode(code);
    if (!prov) return;
    var oldCity = cfg.stay.cityCode;
    var cities = provinceCities(prov);
    cfg.stay.provinceCode = prov.code;
    cfg.stay.cityCode = cities.some(function (c) { return c.code === oldCity; }) ? oldCity : (cities[0] ? cities[0].code : '');
    $('stayProvince').value = prov.code;
    syncSearchSelect('stayProvince');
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
    syncSearchSelect('stayProvince');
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
      // (region + port + transport). In «Другое» mode they keep the lists unlocked (full).
      var keepManual = cfg.entry.route === 'other';
      applyEntryPreset(s, keepManual);
      refreshLight();
      scheduleSave();
      var ec = entryCityByCode(s.entryCity) || ENTRY_CITY;
      var p = portKnown(s.port);
      toast('Въезд: ' + placeLabel(ec) + '; КПП ' + (p ? p.ru + ' (' + p.value + ')' : s.port) + '; способ «' + transportLabel(s.transport) + '».' +
        (keepManual ? ' Списки остаются полными — режим «Другое».' : ''), 'ok');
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

  // ---------------------------------------------------------------- one-tap direct submit (no bookmarks / scripts)

  function loadSentRecords() {
    try {
      var raw = localStorage.getItem(SENT_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (r) {
        return r && typeof r === 'object' && r.key && r.ywbh && r.lrrMdNumberThree;
      }).slice(0, SENT_LIMIT);
    } catch (e) { return []; }
  }
  function saveSentRecords() {
    try { localStorage.setItem(SENT_KEY, JSON.stringify(sentRecords.slice(0, SENT_LIMIT))); } catch (e) { /* ignore quota */ }
  }
  function sentRecordFor(key) {
    for (var i = 0; i < sentRecords.length; i++) if (sentRecords[i].key === key) return sentRecords[i];
    return null;
  }
  function upsertSentRecord(rec) {
    sentRecords = [rec].concat(sentRecords.filter(function (r) { return r.key !== rec.key; })).slice(0, SENT_LIMIT);
    saveSentRecords();
  }
  function travelerKey(t) {
    return String((t && t.idNumber) || '') + '|' + String((t && t.birthDate) || '') + '|' + String((cfg && cfg.entry && cfg.entry.date) || '');
  }
  function nextUnsentIndex() {
    if (!cfg || !cfg.travelers) return -1;
    for (var i = 0; i < cfg.travelers.length; i++) {
      if (!sentRecordFor(travelerKey(cfg.travelers[i]))) return i;
    }
    return -1;
  }
  function getLiveCards() {
    return directCards.filter(function (c) { return c.mode === 'live'; });
  }
  function pruneDirectCards() {
    if (directBusy || !cfg || !cfg.travelers) return;
    var keys = {};
    cfg.travelers.forEach(function (t) { keys[travelerKey(t)] = 1; });
    directCards = directCards.filter(function (c) { return c.mode === 'dry' ? true : !!keys[c.key]; });
    directCards.forEach(function (c) {
      if (c.mode !== 'live') return;
      for (var i = 0; i < cfg.travelers.length; i++) {
        if (travelerKey(cfg.travelers[i]) === c.key) { c.index = i; break; }
      }
    });
  }
  function cardByKey(key) {
    for (var i = 0; i < directCards.length; i++) if (directCards[i].key === key) return directCards[i];
    return null;
  }
  function apiErrText(err) {
    if (!err) return 'Неизвестная ошибка';
    if (err.niaMessage) {
      return 'NIA отклонил запрос: ' + err.niaMessage + (err.enMessage && err.enMessage !== err.niaMessage ? ' · ' + err.enMessage : '') +
        (err.code != null ? ' (код ' + err.code + ')' : '');
    }
    if (err.code != null && err.message) return 'NIA: ' + err.message + ' (код ' + err.code + ')';
    return err.message || String(err);
  }
  function fmtDateHuman(s) {
    if (window.NiaApi && window.NiaApi.fmtDateHuman) return window.NiaApi.fmtDateHuman(s);
    return s || '—';
  }
  function safeFilePart(s) {
    return String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'TRAVELER';
  }
  function cardQrName(card) {
    return 'NIA-QR-' + safeFilePart(card.surname || card.name) + '-' + safeFilePart(card.idNumber) + '.png';
  }
  function cardPdfName(card) {
    return 'NIA-receipt-' + safeFilePart(card.surname || card.name) + '-' + safeFilePart(card.idNumber) + '.pdf';
  }
  function formatSentAt(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getDate()) + '.' + pad2(d.getMonth() + 1) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function downloadBase64File(b64, filename, mime) {
    var s = String(b64 || '');
    var m = /^data:([^;,]+)?(;base64)?,/.exec(s);
    if (m) { if (m[1]) mime = m[1]; s = s.slice(m[0].length); }
    s = s.replace(/\s+/g, '');
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    var blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || 'download.bin';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function scrollToEl(el) {
    if (!el || !el.scrollIntoView) return;
    try { el.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { el.scrollIntoView(); }
  }
  function scrollDirectCard(key) {
    setTimeout(function () {
      var cards = document.querySelectorAll('#sendResults .send-card');
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].getAttribute('data-card-key') === String(key)) { scrollToEl(cards[i]); break; }
      }
    }, 40);
  }
  function scrollHistoryQr() {
    setTimeout(function () { scrollToEl(document.querySelector('#sentHistory .history-qr')); }, 40);
  }

  function renderDryCard(card) {
    var okAll = card.travelers.every(function (x) {
      return !(x.errors && x.errors.length) && (x.checks || []).every(function (c) { return c.ok; });
    });
    var html = '<div class="send-card is-dry" data-card-key="dry">' +
      '<div class="send-card-head"><span class="send-mark ' + (okAll ? 'ok' : 'err') + '" aria-hidden="true">' + (okAll ? '✓' : '!') + '</span>' +
      '<div class="send-head-text"><b>Проверка без отправки</b>' +
      '<div class="send-sub"><span class="send-badge">В NIA ничего не отправлено</span> Путешественников: ' + card.travelers.length +
      '</div></div></div>' +
      '<p class="send-msg">' + (okAll
        ? 'Анкета готова к отправке. Отключите тестовый режим, чтобы получить QR-код.'
        : 'Не все проверки прошли. Исправьте ошибки в анкете.') + '</p>';
    var labelsT = (window.NiaApi && window.NiaApi.TRANSPORT_LABELS) || {};
    var labelsP = (window.NiaApi && window.NiaApi.PURPOSE_LABELS) || {};
    card.travelers.forEach(function (x) {
      var s = x.summary || {};
      var sexText = s.sex === '1' ? 'мужской' : (s.sex === '2' ? 'женский' : '—');
      var rows = [
        ['ФИО', s.name], ['Документ', s.idNumber ? ('паспорт ' + s.idNumber) : '—'],
        ['Дата рождения', s.birthDate], ['Пол', sexText],
        ['Дата въезда', s.entry ? (String(s.entry).slice(6, 8) + '.' + String(s.entry).slice(4, 6) + '.' + String(s.entry).slice(0, 4)) : '—'],
        ['Способ и цель', (labelsT[s.transport] || s.transport || '—') + ' · ' + (labelsP[s.purpose] || s.purpose || '—')],
        ['Регион и КПП', (s.entryCity || '—') + ' · ' + (s.port || '—')],
        ['Город назначения', s.dest || '—'], ['Транзит', s.transit || '—'],
        ['Адрес', ((s.addressRegion || '') + ' · ' + (s.addressDetail || '')).replace(/^ · | · $/g, '') || '—'],
        ['Телефон', s.phone || '—'], ['Email', s.email || '—'],
        ['Фото паспорта', s.photoBytes != null ? (window.NiaApi.fmtBytes(s.photoBytes) + ' из 100 КБ') : '—'],
        ['Подпись', s.signatureBytes != null ? window.NiaApi.fmtBytes(s.signatureBytes) : '—']
      ];
      html += '<div class="dry-block"><div class="dry-block-head"><b>' + esc(x.label) + '</b><span class="muted small">' + esc(x.name || '') + '</span></div>';
      if (x.errors && x.errors.length) html += '<div class="send-err">' + x.errors.map(esc).join('<br>') + '</div>';
      html += '<dl class="dry-summary">' + rows.map(function (r) {
        var v = (r[1] == null || r[1] === '') ? '—' : r[1];
        return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(v) + '</dd></div>';
      }).join('') + '</dl>';
      html += '</div>';
    });
    return html + '<div class="mode-shortcut"><button type="button" class="btn btn-primary" data-go-to-mode>Отключить тестовый режим</button></div></div>';
  }

  function renderSendCard(card) {
    if (card.mode === 'dry') return renderDryCard(card);
    var keyAttr = esc(card.key);
    var label = esc(card.label || 'Путешественник');
    var name = esc(card.name || '');
    var subBits = [name, 'документ ' + esc(card.idNumber || ''), 'въезд ' + esc(fmtDateHuman(card.entryDate))];
    if (card.ywbh) subBits.unshift('заявка № ' + esc(card.ywbh));
    var sub = subBits.filter(Boolean).join(' · ');

    if (card.status === 'sending') {
      var title = card.stage === 'receipt' ? label + ' — карта отправлена, получаем QR-код…' : label + ' — отправляем карту в NIA…';
      var msg = card.stage === 'receipt'
        ? 'Карта принята NIA (заявка № ' + esc(card.ywbh) + '). Запрашиваем квитанцию и рисуем QR-код…'
        : 'Шифруем данные, подписываем запрос и отправляем карту в NIA. Обычно это занимает несколько секунд — не закрывайте страницу.';
      return '<div class="send-card is-sending" data-card-key="' + keyAttr + '">' +
        '<div class="send-card-head"><span class="send-spinner" aria-hidden="true"></span><div class="send-head-text"><b>' + title + '</b>' +
        '<div class="send-sub">' + sub + '</div></div></div>' +
        '<p class="send-msg" role="status">' + msg + '</p></div>';
    }

    if (card.status === 'success') {
      var file = esc(cardQrName(card));
      var qrData = esc(card.qrDataUrl);
      var busyPdf = directActionBusy === 'pdf:' + card.key;
      var busyEmail = directActionBusy === 'email:' + card.key;
      var dis = directActionBusy || directBusy ? ' disabled' : '';
      var nextIdx = nextUnsentIndex();
      var nextHtml = '';
      if (nextIdx >= 0) {
        var nt = cfg.travelers[nextIdx];
        var nlabel = nt.label || ('Путешественник ' + (nextIdx + 1));
        nextHtml = '<div class="send-next"><div class="send-next-text">Следующий путешественник: <b>' + esc(nlabel) + ' — ' + esc(nt.surname + ' ' + nt.given) +
          '</b>. Его карта ещё не отправлена.</div>' +
          '<button type="button" class="btn btn-primary btn-next" data-direct-act="next"' + (directBusy || directActionBusy ? ' disabled' : '') +
          '>Далее: ' + esc(nlabel) + ' →</button></div>';
      }
      return '<div class="send-card is-ok" data-card-key="' + keyAttr + '">' +
        '<div class="send-card-head"><span class="send-mark ok" aria-hidden="true">✓</span><div class="send-head-text">' +
        '<b>' + label + ' — QR-код готов</b><div class="send-sub">' + sub + '</div></div></div>' +
        '<div class="qr-result">' +
        '<a class="qr-frame" href="' + qrData + '" download="' + file + '" title="Скачать QR-код (PNG)">' +
        '<img src="' + qrData + '" alt="QR-код NIA: ' + name + '" width="228" height="228"></a>' +
        '<div class="qr-side"><p class="qr-lead">Карта отправлена в NIA. Покажите этот QR-код на границе или сохраните его на телефон.</p>' +
        '<div class="qr-actions">' +
        '<a class="btn btn-primary" href="' + qrData + '" download="' + file + '">Скачать QR (PNG)</a>' +
        '<button type="button" class="btn" data-direct-act="pdf" data-key="' + keyAttr + '"' + dis + '>' + (busyPdf ? 'Получаем PDF…' : 'PDF-квитанция (NIA)') + '</button>' +
        '<button type="button" class="btn" data-direct-act="email" data-key="' + keyAttr + '"' + dis + '>' + (busyEmail ? 'Отправляем…' : 'Отправить на email') + '</button>' +
        '</div>' +
        '<p class="hint">PNG сохраняется сразу и не тратит лимит NIA. PDF и email — официальные запросы NIA (на одну квитанцию даётся 2 действия). На iPhone, если PNG открылся вместо скачивания, нажмите и удерживайте картинку → «Сохранить в Фото».</p>' +
        '<p class="hint">Email для квитанции: <b>' + esc(card.email || '—') + '</b></p>' +
        '</div></div>' + nextHtml + '</div>';
    }

    if (card.status === 'receipt_error') {
      return '<div class="send-card is-warn" data-card-key="' + keyAttr + '">' +
        '<div class="send-card-head"><span class="send-mark warn" aria-hidden="true">!</span><div class="send-head-text">' +
        '<b>' + label + ' — карта отправлена, но QR-код пока не получен</b><div class="send-sub">' + sub + '</div></div></div>' +
        '<p class="send-msg"><b>Не отправляйте карту повторно</b> — она уже создана в NIA (заявка № ' + esc(card.ywbh) +
        '), повторная отправка создаст дубликат. Нажмите «Получить QR-код ещё раз» — это только повторный запрос квитанции.</p>' +
        '<div class="send-err">' + esc(card.err || 'Ошибка получения квитанции') + '</div>' +
        '<div class="qr-actions top-gap"><button type="button" class="btn btn-primary" data-direct-act="retryReceipt" data-key="' + keyAttr + '"' +
        (directBusy || directActionBusy ? ' disabled' : '') + '>Получить QR-код ещё раз</button></div></div>';
    }

    var rejected = !!card.rejected;
    var errTitle = rejected ? label + ' — NIA не принял карту' : label + ' — карта не отправлена';
    var errMsg = rejected
      ? 'NIA отклонил запрос. Исправьте данные в разделах выше и нажмите «Повторить отправку».'
      : 'Отправка не подтвердилась. Проверьте интернет и нажмите «Повторить отправку». Если ошибка была на стороне NIA, сначала загляните в почту или на сайт NIA: возможно, заявка уже создана — тогда повторно отправлять её не нужно.';
    return '<div class="send-card is-err" data-card-key="' + keyAttr + '">' +
      '<div class="send-card-head"><span class="send-mark err" aria-hidden="true">✕</span><div class="send-head-text">' +
      '<b>' + errTitle + '</b><div class="send-sub">' + sub + '</div></div></div>' +
      '<div class="send-err">' + esc(card.err || 'Неизвестная ошибка') + '</div>' +
      '<p class="send-msg">' + errMsg + '</p>' +
      '<div class="qr-actions top-gap">' +
      '<button type="button" class="btn btn-primary" data-direct-act="retrySave" data-key="' + keyAttr + '"' +
      (directBusy || directActionBusy ? ' disabled' : '') + '>Повторить отправку</button>' +
      '</div></div>';
  }

  function renderHistoryQr(r) {
    var title = '<b>' + esc(r.label || 'Путешественник') + ' — ' + esc(r.name || '') + '</b>';
    if (historyQr.status === 'loading') {
      return '<div class="history-qr"><div class="history-qr-head">' + title + '</div>' +
        '<div class="history-qr-loading"><span class="send-spinner" aria-hidden="true"></span><span>Запрашиваем квитанцию в NIA (заявка № ' + esc(r.ywbh) + ')…</span></div></div>';
    }
    if (historyQr.status === 'error') {
      return '<div class="history-qr"><div class="history-qr-head">' + title +
        '<button type="button" class="btn btn-small btn-ghost" data-direct-act="hideHistoryQr">Скрыть</button></div>' +
        '<div class="send-err">' + esc(historyQr.err || 'Не удалось получить квитанцию') + '</div>' +
        '<div class="qr-actions top-gap"><button type="button" class="btn btn-primary" data-direct-act="showQr" data-key="' + esc(r.key) + '"' +
        (directActionBusy ? ' disabled' : '') + '>Попробовать ещё раз</button></div></div>';
    }
    var file = esc(cardQrName(r));
    var qrData = esc(historyQr.qrDataUrl);
    var busyPdf = directActionBusy === 'pdf:' + r.key;
    var busyEmail = directActionBusy === 'email:' + r.key;
    var dis = directActionBusy ? ' disabled' : '';
    return '<div class="history-qr"><div class="history-qr-head"><b>' + esc(r.label || 'Путешественник') +
      ' — QR-код по заявке № ' + esc(r.ywbh) + '</b>' +
      '<button type="button" class="btn btn-small btn-ghost" data-direct-act="hideHistoryQr">Скрыть</button></div>' +
      '<div class="qr-result">' +
      '<a class="qr-frame" href="' + qrData + '" download="' + file + '" title="Скачать QR-код (PNG)">' +
      '<img src="' + qrData + '" alt="QR-код NIA: ' + esc(r.name || '') + '" width="228" height="228"></a>' +
      '<div class="qr-side"><p class="qr-lead">Этот QR-код относится к уже отправленной карте (' + esc(r.name || '') + ', въезд ' +
      esc(r.entryDateHuman || fmtDateHuman(r.entryDate)) + ').</p>' +
      '<div class="qr-actions">' +
      '<a class="btn btn-primary" href="' + qrData + '" download="' + file + '">Скачать QR (PNG)</a>' +
      '<button type="button" class="btn" data-direct-act="hpdf" data-key="' + esc(r.key) + '"' + dis + '>' + (busyPdf ? 'Получаем PDF…' : 'PDF-квитанция (NIA)') + '</button>' +
      '<button type="button" class="btn" data-direct-act="hemail" data-key="' + esc(r.key) + '"' + dis + '>' + (busyEmail ? 'Отправляем…' : 'Отправить на email') + '</button>' +
      '</div><p class="hint">Email для квитанции: <b>' + esc(r.email || '—') + '</b></p></div></div></div>';
  }

  function renderHistory() {
    var det = $('sentHistory'), sum = $('sentHistorySummary'), host = $('sentHistoryList');
    if (!det || !host) return;
    det.hidden = sentRecords.length === 0;
    if (!sentRecords.length) {
      host.innerHTML = '';
      if (sum) sum.textContent = 'Ранее отправлено';
      return;
    }
    if (sum) sum.textContent = 'Ранее отправлено (' + sentRecords.length + ')';
    var loadingKey = historyQr && historyQr.status === 'loading' ? historyQr.key : '';
    var html = '';
    sentRecords.forEach(function (r) {
      var when = r.entryDateHuman || fmtDateHuman(r.entryDate);
      var sentAt = formatSentAt(r.sentAt);
      var loading = loadingKey === r.key;
      html += '<div class="history-row"><div class="history-info"><b>' + esc(r.label || 'Путешественник') + '</b> ' +
        '<span class="muted">· ' + esc(r.name || '') + '</span>' +
        '<div class="small muted">Въезд ' + esc(when) + ' · заявка № ' + esc(r.ywbh) + (sentAt ? ' · отправлено ' + esc(sentAt) : '') + '</div></div>' +
        '<button type="button" class="btn btn-small" data-direct-act="showQr" data-key="' + esc(r.key) + '"' + (loadingKey ? ' disabled' : '') + '>' +
        (loading ? 'Получаем QR…' : 'Показать QR') + '</button></div>';
      if (historyQr && historyQr.key === r.key) html += renderHistoryQr(r);
    });
    host.innerHTML = html;
  }

  function updateSendUi() {
    var btn = $('sendBtn'), note = $('sendNote'), allDone = $('allDone');
    if (!btn) return;
    var v = validateAll(cfg);
    var total = cfg.travelers.length;
    var unsent = nextUnsentIndex();
    var live = cfg.mode === 'live';
    var lcards = getLiveCards();
    var activeLive = lcards.length > 0;
    var histCount = 0;
    cfg.travelers.forEach(function (t) { if (sentRecordFor(travelerKey(t))) histCount++; });
    if (!live) {
      btn.hidden = false;
      btn.disabled = directBusy;
      btn.setAttribute('aria-disabled', String(directBusy || !v.allOk));
      btn.classList.toggle('is-unavailable', !v.allOk);
      btn.textContent = 'Проверить без отправки';
      note.textContent = '';
    } else {
      var showBtn = !activeLive && unsent >= 0;
      btn.hidden = !showBtn;
      btn.disabled = directBusy;
      btn.setAttribute('aria-disabled', String(directBusy || !v.allOk));
      btn.classList.toggle('is-unavailable', !v.allOk);
      btn.textContent = 'Отправить в NIA и получить QR-код';
      if (showBtn) {
        note.textContent = '';
      } else if (activeLive) {
        note.textContent = directBusy
          ? 'Идёт отправка в NIA — не закрывайте страницу…'
          : (unsent < 0 ? 'Все путешественники отправлены.' : 'Следующий шаг — в карточке ниже.');
      } else {
        note.textContent = '';
      }
    }
    var allRecorded = total > 0 && unsent < 0;
    var cardsOk = lcards.every(function (c) { return c.status === 'success'; });
    var showDone = live && !directBusy && allRecorded && cardsOk;
    if (allDone) {
      allDone.hidden = !showDone;
      if (!showDone) {
        allDone.innerHTML = '';
      } else if (lcards.length) {
        allDone.innerHTML = '<b>✓ Все путешественники готовы (' + total + ' из ' + total + ').</b> QR-коды — в карточках выше; их также можно открыть в разделе «Ранее отправлено».';
      } else {
        allDone.innerHTML = '<b>✓ Все путешественники уже отправлены (' + total + ' из ' + total + ').</b> QR-коды можно открыть в разделе «Ранее отправлено» ниже — повторно отправлять карту не нужно.';
      }
    }
  }

  function renderDirect() {
    if (!$('sendBtn')) return;
    pruneDirectCards();
    var results = $('sendResults');
    if (results) results.innerHTML = directCards.map(renderSendCard).join('');
    updateSendUi();
    renderHistory();
    var det = $('sentHistory');
    if (det && !historyAutoOpened && cfg.mode === 'live' && !directBusy && sentRecords.length &&
      nextUnsentIndex() < 0 && getLiveCards().length === 0) {
      det.open = true;
      historyAutoOpened = true;
    }
  }

  function runDryCheck() {
    if (directBusy) return;
    var v = validateAll(cfg);
    var snap = JSON.parse(JSON.stringify(cfg));
    var blocks = snap.travelers.map(function (t, i) {
      var errors = (v.global || []).concat(v.byTraveler[i] || []);
      var checks = [], summary = null;
      try {
        if (!window.NiaApi) throw new Error('не загружен модуль nia-api.js');
        var p = window.NiaApi.buildFinalPayload(snap, t);
        var res = window.NiaApi.checkPayload(p, snap, t);
        checks = res.items;
        summary = window.NiaApi.summarizePayload(p);
      } catch (e) {
        errors.push('Не удалось собрать запрос: ' + (e && e.message ? e.message : e));
      }
      return {
        label: t.label || ('Путешественник ' + (i + 1)),
        name: ((t.surname || '') + ' ' + (t.given || '')).trim(),
        errors: errors, checks: checks, summary: summary
      };
    });
    var okAll = blocks.every(function (x) {
      return !x.errors.length && x.checks.length > 0 && x.checks.every(function (c) { return c.ok; });
    });
    var card = { mode: 'dry', status: 'dry', key: 'dry', travelers: blocks };
    directCards = directCards.filter(function (c) { return c.mode !== 'dry'; });
    directCards.push(card);
    renderDirect();
    scrollDirectCard('dry');
    toast(okAll ? 'Тренировка: проверки пройдены, в NIA ничего не отправлено.' : 'Тренировка: есть проблемы — смотрите карточку проверки.', okAll ? 'ok' : 'err');
  }

  function onSendClick() {
    if (directBusy) return;
    var v = validateAll(cfg);
    if (!v.allOk) {
      renderChecklist();
      var emptyFields = Array.from(document.querySelectorAll('.is-empty-required'));
      emptyFields.forEach(function (el) { el.classList.remove('is-empty-required'); });
      void document.body.offsetWidth;
      emptyFields.forEach(function (el) { el.classList.add('is-empty-required'); });
      var cl = $('checklist');
      if (cl) {
        cl.classList.remove('needs-attention');
        void cl.offsetWidth;
        cl.classList.add('needs-attention');
        var first = Array.from(document.querySelectorAll('.is-empty-required')).find(function (el) {
          return el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
        }) || cl.querySelector('.check-item.bad') || cl;
        var control = first.querySelector('.ss-toggle, input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
        first.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
        if (control) control.focus({ preventScroll: true });
      }
      return;
    }
    if (cfg.mode !== 'live') { runDryCheck(); return; }
    var idx = nextUnsentIndex();
    if (idx >= 0) sendTraveler(idx);
  }

  function fetchReceiptIntoCard(card) {
    function failed(err) {
      card.status = 'receipt_error';
      card.err = apiErrText(err);
      directBusy = false;
      renderDirect();
      scrollDirectCard(card.key);
      toast('Карта отправлена, но QR-код не получен. Не отправляйте карту повторно — нажмите «Получить QR-код ещё раз».', 'err');
    }
    if (!window.NiaApi) { failed(new Error('не загружен модуль nia-api.js')); return; }
    window.NiaApi.getReceipt(card.param).then(function (list) {
      var item = list && list[0];
      var qrText = item && item.qrCode;
      if (!qrText) { failed(new Error('NIA не вернул QR-код в квитанции')); return; }
      try {
        card.qrDataUrl = window.NiaApi.renderQrDataUrl(qrText, 760);
      } catch (e) { failed(e); return; }
      card.status = 'success';
      card.err = '';
      directBusy = false;
      renderDirect();
      scrollDirectCard(card.key);
      toast('QR-код готов: ' + card.name, 'ok');
    }, failed);
  }

  function sendTraveler(index) {
    if (directBusy) return;
    var v = validateAll(cfg);
    if (!v.allOk) {
      renderChecklist();
      toast('Сначала исправьте проблемы в данных — список проверок в разделе 4.', 'err');
      return;
    }
    var t = cfg.travelers[index];
    if (!t) return;
    var key = travelerKey(t);
    var label = t.label || ('Путешественник ' + (index + 1));
    var name = t.surname + ' ' + t.given;
    if (!window.NiaApi) {
      directCards.push({
        mode: 'live', status: 'error', key: key, index: index, label: label, name: name, surname: t.surname,
        idNumber: t.idNumber, email: t.email, entryDate: cfg.entry.date, ywbh: '', param: null,
        qrDataUrl: '', err: 'Не загружен модуль отправки (nia-api.js). Обновите страницу и попробуйте снова.',
        rejected: false, uncertain: false
      });
      renderDirect();
      return;
    }
    var existing = sentRecordFor(key);
    if (existing) {
      var okDup = window.confirm('Этот путешественник уже отправлен (заявка № ' + existing.ywbh + ').\n\nВсё равно отправить ещё раз? NIA создаст дубликат, а старый QR-код останется в истории.');
      if (!okDup) return;
    }
    persist(true);
    var snap = JSON.parse(JSON.stringify(cfg));
    var ts = snap.travelers[index];
    if (!ts) return;
    var card = {
      mode: 'live', status: 'sending', stage: 'save', key: key, index: index, label: label, name: name,
      surname: t.surname, idNumber: t.idNumber, email: t.email, birthDate: t.birthDate, entryDate: cfg.entry.date,
      ywbh: '', param: null, qrDataUrl: '', err: '', rejected: false, uncertain: false
    };
    directCards.push(card);
    directBusy = true;
    renderDirect();
    scrollDirectCard(key);
    window.NiaApi.saveApplication(snap, ts).then(function (saved) {
      card.ywbh = saved.ywbh;
      card.param = saved.param;
      card.email = saved.email || card.email;
      card.stage = 'receipt';
      upsertSentRecord({
        key: key, label: label, name: name, surname: card.surname, idNumber: card.idNumber, email: card.email,
        birthDate: card.birthDate, entryDate: card.entryDate, entryDateHuman: fmtDateHuman(card.entryDate),
        ywbh: saved.ywbh, lrrMdNumberThree: saved.lrrMdNumberThree, sentAt: new Date().toISOString()
      });
      historyQr = null;
      renderDirect();
      fetchReceiptIntoCard(card);
    }, function (err) {
      card.status = 'error';
      card.stage = 'save';
      card.err = apiErrText(err);
      card.rejected = !!(err && err.code != null && !err.noYwbh);
      card.uncertain = !card.rejected;
      directBusy = false;
      renderDirect();
      scrollDirectCard(key);
      toast(card.rejected ? 'NIA не принял карту — смотрите карточку с ошибкой.' : 'Не удалось подтвердить отправку. Проверьте карточку с ошибкой и не отправляйте карту повторно без проверки.', 'err');
    });
  }

  function retryReceiptCard(card) {
    if (!card || directBusy || directActionBusy || !card.param || card.status === 'sending') return;
    card.status = 'sending';
    card.stage = 'receipt';
    card.err = '';
    directBusy = true;
    renderDirect();
    scrollDirectCard(card.key);
    fetchReceiptIntoCard(card);
  }

  function retrySaveCard(card) {
    if (!card || directBusy || directActionBusy) return;
    var v = validateAll(cfg);
    if (!v.allOk) {
      renderChecklist();
      toast('Сначала исправьте проблемы в данных — список проверок в разделе 4.', 'err');
      return;
    }
    if (card.uncertain) {
      var ok = window.confirm('Прошлая попытка не подтвердилась.\n\nНажимайте OK, только если вы проверили почту или сайт NIA и уверены, что заявка НЕ создана. Иначе нажмите «Отмена»: повторная отправка может создать дубликат.');
      if (!ok) return;
    }
    var idx = -1;
    for (var i = 0; i < cfg.travelers.length; i++) if (travelerKey(cfg.travelers[i]) === card.key) { idx = i; break; }
    if (idx < 0 && card.index != null && cfg.travelers[card.index]) idx = card.index;
    directCards = directCards.filter(function (c) { return c !== card; });
    if (idx < 0) { renderDirect(); return; }
    sendTraveler(idx);
  }

  function downloadPdfFor(target) {
    if (directActionBusy) return;
    if (!window.NiaApi || !target || !target.param) return;
    directActionBusy = 'pdf:' + target.key;
    renderDirect();
    window.NiaApi.downloadReceiptPdf(target.param).then(function (b64) {
      downloadBase64File(b64, cardPdfName(target), 'application/pdf');
      toast('PDF-квитанция скачана.', 'ok');
    }, function (err) {
      toast('Не удалось получить PDF: ' + apiErrText(err), 'err');
    }).then(finishAction, finishAction);
  }
  function emailFor(target) {
    if (directActionBusy) return;
    if (!window.NiaApi || !target || !target.param) return;
    if (!target.email) { toast('Не указан email для квитанции.', 'err'); return; }
    directActionBusy = 'email:' + target.key;
    renderDirect();
    window.NiaApi.sendReceiptEmail(target.param, target.email).then(function () {
      toast('Квитанция отправлена на ' + target.email + '.', 'ok');
    }, function (err) {
      toast('Не удалось отправить на email: ' + apiErrText(err), 'err');
    }).then(finishAction, finishAction);
  }
  function finishAction() {
    directActionBusy = '';
    renderDirect();
  }
  function historyTarget(key) {
    var r = sentRecordFor(key);
    if (!r) return null;
    return {
      key: r.key, surname: r.surname, idNumber: r.idNumber, email: r.email,
      param: { ywbh: r.ywbh, lrrMdNumberThree: r.lrrMdNumberThree }
    };
  }
  function showHistoryQr(key) {
    if (historyQr && historyQr.status === 'loading') return;
    var rec = sentRecordFor(key);
    if (!rec) return;
    if (!window.NiaApi) {
      historyQr = { key: key, status: 'error', err: 'Не загружен модуль отправки (nia-api.js). Обновите страницу.', qrDataUrl: '' };
      renderDirect();
      return;
    }
    historyQr = { key: key, status: 'loading', err: '', qrDataUrl: '' };
    var det = $('sentHistory');
    if (det) det.open = true;
    renderDirect();
    scrollHistoryQr();
    window.NiaApi.getReceipt({ ywbh: rec.ywbh, lrrMdNumberThree: rec.lrrMdNumberThree }).then(function (list) {
      var qrText = list && list[0] && list[0].qrCode;
      if (!qrText) throw new Error('NIA не вернул QR-код в квитанции');
      var url = window.NiaApi.renderQrDataUrl(qrText, 760);
      if (!historyQr || historyQr.key !== key) return;
      historyQr = { key: key, status: 'success', err: '', qrDataUrl: url };
      renderDirect();
    }).catch(function (err) {
      if (!historyQr || historyQr.key !== key) return;
      historyQr = { key: key, status: 'error', err: apiErrText(err), qrDataUrl: '' };
      renderDirect();
      toast('Не удалось получить QR-код: ' + apiErrText(err), 'err');
    });
  }

  function onDirectClick(ev) {
    var btn = ev.target.closest ? ev.target.closest('[data-direct-act]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-direct-act');
    var key = btn.getAttribute('data-key') || '';
    if (act === 'next') {
      ev.preventDefault();
      if (directBusy || directActionBusy) return;
      var idx = nextUnsentIndex();
      if (idx >= 0) sendTraveler(idx);
    } else if (act === 'retrySave') {
      ev.preventDefault();
      retrySaveCard(cardByKey(key));
    } else if (act === 'retryReceipt') {
      ev.preventDefault();
      retryReceiptCard(cardByKey(key));
    } else if (act === 'pdf') {
      ev.preventDefault();
      var c = cardByKey(key);
      if (c && c.param) downloadPdfFor(c);
    } else if (act === 'email') {
      ev.preventDefault();
      var c2 = cardByKey(key);
      if (c2 && c2.param) emailFor(c2);
    } else if (act === 'showQr') {
      ev.preventDefault();
      if (directActionBusy) return;
      showHistoryQr(key);
    } else if (act === 'hideHistoryQr') {
      ev.preventDefault();
      historyQr = null;
      renderDirect();
    } else if (act === 'hpdf' || act === 'hemail') {
      ev.preventDefault();
      var target = historyTarget(key);
      if (!target) return;
      if (act === 'hpdf') downloadPdfFor(target); else emailFor(target);
    }
  }

  function bindEvents() {
    document.querySelectorAll('[data-remove-transit]').forEach(function (button) {
      button.addEventListener('click', function () {
        var index = Number(button.getAttribute('data-remove-transit')) - 1;
        var codes = ['transit1', 'transit2', 'transit3'].map(function (id) { return $(id).value; });
        codes.splice(index, 1);
        cfg.stay.transit = normalizeTransit(codes.filter(Boolean));
        transitVisibleCount = Math.max(1, transitVisibleCount - 1);
        renderTransit();
        refreshLight();
        scheduleSave();
      });
    });
    $('addTransit').addEventListener('click', function () {
      transitVisibleCount = Math.min(3, transitVisibleCount + 1);
      updateTransitVisibility();
      var slot = $('transit' + transitVisibleCount);
      var toggle = slot && slot.parentElement.querySelector('.ss-toggle');
      if (toggle) toggle.focus();
    });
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
    $('directBox').addEventListener('click', function (ev) {
      if (!ev.target.closest('[data-go-to-mode]')) return;
      var toggle = $('modeDry');
      var label = toggle.closest('.mode-switch');
      label.classList.remove('mode-attention');
      void label.offsetWidth;
      label.classList.add('mode-attention');
      toggle.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
    $('sendBtn').addEventListener('click', onSendClick);
    $('directBox').addEventListener('click', onDirectClick);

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
      resolvePendingSelect('entryCity');
      setEntryCity(this.value);
      syncRouteFromEntry();
      refreshLight();
      scheduleSave();
    });
    $('entryPort').addEventListener('change', function () {
      resolvePendingSelect('entryPort');
      var p = portKnown(this.value);
      if (p) cfg.entry.port = { value: p.value, text: p.text, ru: p.ru || '', enText: p.enText };
      syncRouteFromEntry();
      refreshLight();
      scheduleSave();
    });

    $('stayProvince').addEventListener('change', function () {
      resolvePendingSelect('stayProvince');
      cfg.stay.provinceCode = this.value;
      cfg.stay.cityCode = '';
      syncStay(cfg);
      syncSearchSelect('stayProvince');
      renderStayCities();
      updateStayPreview();
      refreshLight();
      scheduleSave();
    });
    $('stayCity').addEventListener('change', function () {
      resolvePendingSelect('stayCity');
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
      if (ssOpenId) {
        var st = SS[ssOpenId];
        closeSearchSelect();
        if (st) { try { st.toggle.focus({ preventScroll: true }); } catch (e) { st.toggle.focus(); } }
        return;
      }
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

    $('saveBtn').addEventListener('click', function () {
      if (!persist()) return;
      renderChecklist();
      var v = validateAll(cfg);
      if (v.allOk) {
        toast('Сохранено в этом браузере. Все проверки пройдены' + (cfg.mode === 'live' ? ' — можно нажимать «Отправить в NIA и получить QR-код» в разделе 4.' : ' (тренировка: запрос в NIA не отправится).'), 'ok');
      } else {
        toast('Сохранено, но есть проблемы в данных — смотрите список проверок в разделе 4.', 'err');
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
          directCards = [];
          historyQr = null;
          syncControls();
          persist(true);
          updateBookmarklet();
          toast('JSON загружен. Тестовый режим включён.', 'ok');
        } catch (e) {
          toast('Не удалось загрузить JSON: ' + (e && e.message ? e.message : e), 'err');
        }
      };
      reader.readAsText(f);
    });

    $('resetBtn').addEventListener('click', function () {
      if (!window.confirm('Сбросить ВСЕ данные в этом браузере: путешественников, фото, подписи, адрес и историю отправок?')) return;
      try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(SENT_KEY); } catch (e) { /* ignore */ }
      cfg = defaultConfig();
      lastSaved = null;
      sentRecords = [];
      directCards = [];
      historyQr = null;
      historyAutoOpened = false;
      directBusy = false;
      directActionBusy = '';
      syncControls();
      persist(true);
      toast('Данные и история отправок удалены из этого браузера.', 'ok');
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
    sentRecords = loadSentRecords();
    directCards = [];
    directBusy = false;
    directActionBusy = '';
    historyQr = null;
    historyAutoOpened = false;
    bindEvents();
    initSearchSelects();
    updateBookmarklet();
    syncControls();
    lastSaved = null;
    updateSavePill();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

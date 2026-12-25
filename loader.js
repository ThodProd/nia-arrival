/* NIA Arrival Card — loader for the official NIA page (https://s.nia.gov.cn).
   Loaded either by the bookmarklet (desktop, one click) or by nia-arrival.user.js (phone/tablet,
   one tap on the floating button). Receives the saved config from bridge.html on the Pages origin
   via postMessage (origin + nonce checked), then fills the form using the page's own Vue store and
   submits through the page's own handleSubmit(). After a successful live submission the QR code is
   shown right in the panel (PNG download, PDF/email through NIA's own buttons).
   Nothing is sent anywhere except to s.nia.gov.cn itself (and only when not in training mode). */
(function () {
  'use strict';

  var scriptEl = document.currentScript;
  if (!scriptEl) return;
  var scriptUrl;
  try { scriptUrl = new URL(scriptEl.src, location.href); } catch (e) { return; }
  var PAGES_ORIGIN = scriptUrl.origin;
  var BASE_PATH = scriptUrl.pathname.replace(/[^/]*$/, '');
  var INITIAL_NONCE = scriptUrl.searchParams.get('nonce') || window.__NIA_ARRIVAL_NONCE__ || '';
  var UM = scriptUrl.searchParams.get('um') === '1';
  // Local-only hook for automated tests (mock NIA page on 127.0.0.1 / localhost). Never active on the real site.
  var LOCAL_TEST = (location.hostname === '127.0.0.1' || location.hostname === 'localhost') &&
    scriptUrl.searchParams.get('test') === '1';
  var TEST_NIA_ORIGIN = LOCAL_TEST ? (scriptUrl.searchParams.get('nia') || 'https://s.nia.gov.cn') : '';
  try { scriptEl.remove(); } catch (e) { /* ignore */ }

  if (location.hostname !== 's.nia.gov.cn' && !LOCAL_TEST) {
    try { window.alert('Помощник NIA работает только на сайте s.nia.gov.cn.'); } catch (e) { /* ignore */ }
    return;
  }
  if (window.__NIA_ARRIVAL__ && typeof window.__NIA_ARRIVAL__.destroy === 'function') {
    try { window.__NIA_ARRIVAL__.destroy(); } catch (e) { /* ignore */ }
  }

  // ---------------------------------------------------------------- constants & helpers

  var PHOTO_LIMIT = 102400;
  var ADDR_LIMIT = 100;
  var ALLOWED_ADDR_RE = /^[\u4e00-\u9fa5a-zA-Z0-9\u00b7\u3000-\u303F\uFF00-\uFF60\u0020-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u007E]+$/;
  var SAVE_URL = '/foreigner/entryCountry/save/v1';
  var SBLXDM = '11';
  var RULE_ID = 720;
  var ENTRY_CITY_DEFAULT = { code: '222400', name: '延边朝鲜族自治州' };
  function entryCity(e) {
    e = e || {};
    var code = String(e.cityCode || ENTRY_CITY_DEFAULT.code);
    var name = String(e.cityName || (code === ENTRY_CITY_DEFAULT.code ? ENTRY_CITY_DEFAULT.name : ''));
    return { code: code, name: name };
  }
  var TRANSPORT_LABELS = { '1': 'Судно', '3': 'Поезд', '4': 'Автомобиль / автобус', '5': 'Пешком', '9': 'Автомобиль и пешком' };
  var PURPOSE_LABELS = { '1': 'Конференция / бизнес', '2': 'Визит', '3': 'Туризм / отдых', '4': 'Посещение родственников или друзей', '5': 'Трудоустройство', '6': 'Учёба', '7': 'ПМЖ', '8': 'Возвращение', '9': 'Иное', 'A': 'Обслуживание', 'W': 'Дипломатия / служба', 'G': 'Транзит' };

  var state = {
    destroyed: false, cfg: null, index: 0, busy: false, collapsed: false, kind: '', short: '',
    lastHtml: '', lastActions: {}, nonce: INITIAL_NONCE, bridgeFrame: null, success: null, qrPromise: null, finished: false
  };
  var timers = [];

  function later(fn, ms) {
    var id = setTimeout(function () { if (!state.destroyed) fn(); }, ms);
    timers.push(id);
    return id;
  }
  function assetUrl(name) {
    return PAGES_ORIGIN + BASE_PATH + name;
  }

  // The official form is a 1600px-wide PC layout with user-scalable=no. On phones the panel and
  // this stylesheet make the NIA page readable and usable (desktop is untouched: all inside a media query).
  var PAGE_CSS = [
    '@media (max-width:900px){',
    'html,body{overflow-x:hidden}',
    'body{padding-bottom:76px!important}',
    '#app>div{min-width:0!important;height:auto!important;min-height:0!important}',
    '.header .wrapper{width:auto!important;margin:0!important;padding:8px 12px!important;height:auto!important;min-height:52px;flex-wrap:wrap;gap:6px}',
    '.header .wrapper .logo{min-width:0;flex:1 1 100%}',
    '.header .wrapper .logo img{width:32px!important;height:36px!important;margin-right:8px!important}',
    '.header .wrapper .logo span{font-size:15px!important;line-height:1.25;white-space:normal}',
    '.page-container{width:auto!important;max-width:100%!important;min-width:0!important;margin:0 auto!important;padding:12px 12px 24px!important}',
    '.page-container>.title{width:auto!important;max-width:100%!important;height:auto!important;padding:2px 4px!important;font-size:17px!important}',
    '.page-container>ul{display:block!important;width:auto!important;max-width:100%!important;margin:0!important;padding:0!important}',
    '.page-container>ul>li{display:flex!important;width:auto!important;max-width:100%!important;min-width:0!important;margin:10px 0!important;padding:14px 74px 14px 14px!important;box-sizing:border-box!important;font-size:16px!important;line-height:1.4!important}',
    '.page-container>ul>li .card-left{min-width:0;flex:1 1 auto;line-height:1.35!important}',
    '.page-container>ul>li img{width:48px!important;height:44px!important;right:12px!important}',
    '.page-container[data-v-04109273]{padding-top:12px!important}',
    '.el-steps{display:none!important}',
    '.form-content{padding:10px 0!important}',
    '.el-form{width:auto!important;max-width:100%!important}',
    '.el-form-item{margin-bottom:14px!important}',
    '.el-form-item__label,.el-form--label-left .el-form-item__label{float:none!important;display:block!important;width:auto!important;max-width:100%!important;text-align:left!important;line-height:1.35!important;padding:0 0 4px!important;font-size:14px!important;white-space:normal!important}',
    '.el-form-item__content,.no-label .el-form-item__content{margin-left:0!important;width:auto!important;max-width:100%!important;line-height:1.45!important}',
    '.page-container .el-form-item__content>div{max-width:100%!important}',
    '.page-container .el-form-item__content [style*="width"]{max-width:100%!important}',
    '.page-container .el-input,.page-container .el-select,.page-container .el-cascader,.page-container .el-textarea,.page-container .el-date-editor.el-input{width:100%!important;max-width:100%!important}',
    '.page-container .el-input__inner{width:100%!important;font-size:16px!important}',
    '.page-container .el-textarea__inner{width:100%!important;font-size:16px!important}',
    '.el-dialog{width:calc(100vw - 20px)!important;max-width:calc(100vw - 20px)!important;margin-top:6vh!important}',
    '.el-message-box{width:calc(100vw - 24px)!important;max-width:calc(100vw - 24px)!important}',
    '.page-container .el-radio-group{white-space:normal!important}',
    '.page-container .el-radio{margin-right:10px!important;white-space:normal!important}',
    '.page-container .el-upload-dragger{width:auto!important;max-width:100%!important;height:auto!important;min-height:130px}',
    '.page-container .el-upload-dragger .el-icon-upload{margin:20px 0 6px!important}',

    '.footer{height:auto!important;min-width:0!important;padding:14px 12px!important;font-size:12px!important}',
    '.info-content{display:block!important;width:auto!important;max-width:100%!important}',
    '.info-content ul{width:auto!important;max-width:100%!important;margin:10px 0!important;padding:0 10px!important}',
    '.info-content ul li{width:auto!important;font-size:15px!important;padding:10px 0!important;line-height:1.5!important}',
    '.info-content ul li.line-qr-code{display:block!important}',
    'ul li .item-label{width:44%!important;padding:0 10px 0 0!important}',
    'ul li.line-qr-code .qr-code-wrap .qr-code{width:min(300px,76vw)!important}',
    '.info-content [style*="width"]{max-width:100%!important}',
    '.btn-group,.btn-group[data-v]{position:static!important;width:auto!important;max-width:100%!important;display:flex!important;flex-wrap:wrap!important;gap:8px!important;justify-content:center!important;margin:10px 0!important}',
    '.btn-group .btn{width:auto!important;min-width:110px;margin:0!important;padding-left:14px!important;padding-right:14px!important}',
    '}'
  ].join('\n');
  function installPageCss() {
    try {
      var vp = document.querySelector('meta[name="viewport"]');
      if (vp) vp.setAttribute('content', 'width=device-width, initial-scale=1');
      if (document.getElementById('nia-arrival-page-css')) return;
      var st = document.createElement('style');
      st.id = 'nia-arrival-page-css';
      st.textContent = PAGE_CSS;
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { /* ignore */ }
  }
  function sleep(ms) { return new Promise(function (resolve) { later(resolve, ms); }); }
  function clearTimers() { timers.forEach(function (id) { clearTimeout(id); }); timers = []; }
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
  function todayStr() {
    var d = new Date();
    function p2(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  }
  function fmtDateHuman(s) {
    if (!isValidDate(s)) return s || '—';
    return s.slice(8, 10) + '.' + s.slice(5, 7) + '.' + s.slice(0, 4);
  }
  function expectedAddressRegion(name) {
    var parts = String(name || '').split('/');
    if (parts[0] && parts[1] && parts[0] === parts[1]) parts.shift();
    return parts.join('-');
  }
  function waitFor(fn, timeout, interval) {
    return new Promise(function (resolve) {
      var t0 = Date.now();
      (function loop() {
        if (state.destroyed) return resolve(null);
        var v = null;
        try { v = fn(); } catch (e) { v = null; }
        if (v) return resolve(v);
        if (Date.now() - t0 >= timeout) return resolve(null);
        later(loop, interval || 100);
      })();
    });
  }

  // ---------------------------------------------------------------- validation (mirrors app.js)

  function validateTraveler(t) {
    var e = [];
    if (!t || typeof t !== 'object') return ['нет данных путешественника'];
    if (!/^[A-Z][A-Z' -]*$/.test(String(t.surname || ''))) e.push('фамилия — латинскими заглавными буквами');
    if (!/^[A-Z][A-Z' -]*$/.test(String(t.given || ''))) e.push('имя — латинскими заглавными буквами');
    if (!/^\d{6,20}$/.test(String(t.idNumber || ''))) e.push('номер документа — только цифры');
    if (t.sex !== '1' && t.sex !== '2') e.push('не указан пол');
    if (!isValidDate(t.birthDate)) e.push('некорректная дата рождения');
    else if (t.birthDate >= todayStr()) e.push('дата рождения в будущем');
    if (!/^\+?\d{7,15}$/.test(String(t.phone || '').replace(/[\s\-()]/g, ''))) e.push('некорректный телефон');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(t.email || ''))) e.push('некорректный email');
    if (t.nation !== 'RUS') e.push('поддерживается только гражданство RUS');
    if (!t.photo) e.push('нет фото паспорта');
    else {
      var pb = b64Bytes(t.photo);
      if (pb > PHOTO_LIMIT) e.push('фото больше 100 КБ');
      else if (pb < 1000 || String(t.photo).slice(0, 4) !== '/9j/') e.push('фото должно быть JPEG');
    }
    if (!t.signature || !t.signature.png) e.push('нет подписи');
    else if (b64Bytes(t.signature.png) < 200) e.push('подпись слишком короткая');
    if (!t.signature || !t.signature.agreed) e.push('нет подтверждения достоверности данных');
    return e;
  }

  function validateConfig(cfg) {
    var errs = [];
    if (!cfg || typeof cfg !== 'object') return ['Нет данных конфигурации'];
    if (cfg.mode !== 'dry' && cfg.mode !== 'live') errs.push('неизвестный режим работы');
    var e = cfg.entry || {};
    var s = cfg.stay || {};
    if (!isValidDate(e.date)) errs.push('некорректная дата въезда');
    if (!Object.prototype.hasOwnProperty.call(PURPOSE_LABELS, String(e.purpose))) errs.push('некорректная цель въезда');
    if (!Object.prototype.hasOwnProperty.call(TRANSPORT_LABELS, String(e.transport))) errs.push('некорректный способ въезда');
    var ec = entryCity(e);
    if (!/^\d{6}$/.test(ec.code) || !ec.name) errs.push('не выбран регион (город) въезда');
    if (!e.port || !e.port.value || !e.port.text) errs.push('не выбран КПП въезда');
    if (!s.addrCode || !s.addrName || !s.destCode || !s.destName) errs.push('не выбран адрес пребывания');
    if (!s.addrDetail || !String(s.addrDetail).trim()) errs.push('не указан адрес отеля');
    else {
      if (byteLen(s.addrDetail) > ADDR_LIMIT) errs.push('адрес длиннее 100 байт');
      if (!ALLOWED_ADDR_RE.test(String(s.addrDetail))) errs.push('адрес содержит недопустимые символы (кириллица?)');
    }
    if (s.hasInviter !== '0') errs.push('приглашающая сторона: поддерживается только «Нет»');
    if (s.exitDefined !== '0') errs.push('маршрут выезда: поддерживается только «не подтверждён»');
    var tr = Array.isArray(s.transit) ? s.transit : [];
    if (tr.length > 3) errs.push('городов транзита больше 3');
    var seenTr = {};
    tr.forEach(function (x) {
      if (!x || !/^\d{6}$/.test(String(x.code || '')) || !x.name) { errs.push('некорректный город транзита'); return; }
      if (seenTr[x.code]) errs.push('город транзита повторяется');
      seenTr[x.code] = 1;
      if (x.code === s.destCode) errs.push('город транзита совпадает с городом назначения');
    });
    if (!Array.isArray(cfg.travelers) || !cfg.travelers.length) errs.push('нет путешественников');
    else if (cfg.travelers.length > 4) errs.push('слишком много путешественников (максимум 4)');
    else {
      cfg.travelers.forEach(function (t, i) {
        var name = t && t.label ? t.label : ('Путешественник ' + (i + 1));
        validateTraveler(t).forEach(function (x) { errs.push(name + ': ' + x); });
      });
    }
    return errs;
  }

  // ---------------------------------------------------------------- form data & payload checks

  function buildFormData(cfg, t) {
    var e = cfg.entry, s = cfg.stay;
    var ec = entryCity(e);
    var tr = Array.isArray(s.transit) ? s.transit : [];
    return {
      idType: '14',
      photo: t.photo,
      idNumber: t.idNumber,
      sex: t.sex,
      birthDate: t.birthDate,
      ywx: t.surname,
      ywm: t.given,
      nation: 'RUS',
      rjjtfsdm: e.transport,
      rjcsdm: ec.code,
      rjcsmc: ec.name,
      rjkadm: { value: e.port.value, text: e.port.text, enText: e.port.enText || '' },
      lrrgx: '05',
      sfmq: '1',
      jjrjzm: [],
      jwdh: t.phone,
      email: t.email,
      csd: 'RUS',
      rjzcxz: SBLXDM,
      sblxdm: SBLXDM,
      ruleId: RULE_ID,
      rjsydm: e.purpose,
      rjrq: e.date,
      mdcsdm: s.destCode,
      mdcsmc: s.destName,
      jtcs: tr.length ? tr.map(function (x) { return x.code; }).join(';') : undefined,
      jtcsmc: tr.length ? tr.map(function (x) { return x.name; }).join(';') : undefined,
      zhzzxzqhdm: s.addrCode,
      zhzzxzqhmc: s.addrName,
      zhxxzz: s.addrDetail,
      zfsfyq: s.hasInviter,
      isChuJingInfo: s.exitDefined
    };
  }

  function checkPayload(p, cfg, t) {
    var items = [];
    function add(ok, label) { items.push({ ok: !!ok, label: label }); }
    var bd = String(t.birthDate || '').replace(/-/g, '');
    var rjrq = String(cfg.entry.date || '').replace(/-/g, '');
    var ry = p.ryxx || {};
    var addrRegion = expectedAddressRegion(cfg.stay.addrName);
    add(p.sblxdm === '11' && Number(p.ruleId) === 720, 'Безвизовый въезд: sblxdm=11, ruleId=720');
    add(p.rjzcxz === '11' && p.sfmq === '1' && ry.sfmq === '1', 'Виза/разрешение: «Нет» (sfmq=1, rjzcxz=11)');
    add(p.idType === '14' && p.idNumber === t.idNumber, 'Документ: обычный загранпаспорт, номер ' + t.idNumber);
    add(p.ywx === t.surname && p.ywm === t.given && ry.ywxm === (t.surname + ' ' + t.given), 'Фамилия и имя: ' + t.surname + ' ' + t.given);
    add(String(p.birthDate).replace(/-/g, '') === bd && p.sex === t.sex && p.nation === 'RUS' && p.csd === 'RUS', 'Дата рождения, пол и гражданство RUS');
    add(p.email === t.email && p.jwdh === t.phone && ry.email === t.email && ry.jwdh === t.phone, 'Телефон и email');
    add(p.rjjtfsdm === cfg.entry.transport, 'Способ въезда: ' + (TRANSPORT_LABELS[cfg.entry.transport] || cfg.entry.transport));
    var ec = entryCity(cfg.entry);
    add(p.rjcsdm === ec.code && p.rjcsmc === ec.name, 'Регион въезда: ' + ec.name + ' (' + ec.code + ')');
    add(p.rjkadm === cfg.entry.port.value && p.rjkamc === cfg.entry.port.text && p.rjtddm === cfg.entry.port.value, 'КПП въезда: ' + cfg.entry.port.text + ' (' + cfg.entry.port.value + ')');
    add(p.rjsydm === cfg.entry.purpose, 'Цель въезда: ' + (PURPOSE_LABELS[cfg.entry.purpose] || cfg.entry.purpose));
    add(p.rjrq === rjrq, 'Дата въезда: ' + fmtDateHuman(cfg.entry.date));
    add(p.mdcsdm === cfg.stay.destCode && p.mdcsmc === cfg.stay.destName, 'Город назначения: ' + cfg.stay.destName + ' (' + cfg.stay.destCode + ')');
    var tr = Array.isArray(cfg.stay.transit) ? cfg.stay.transit : [];
    if (tr.length) {
      add(p.jtcs === tr.map(function (x) { return x.code; }).join(';') && p.jtcsmc === tr.map(function (x) { return x.name; }).join(';'),
        'Города транзита: ' + tr.map(function (x) { return x.name + ' (' + x.code + ')'; }).join(', '));
    } else {
      add((p.jtcs == null || p.jtcs === '') && (p.jtcsmc == null || p.jtcsmc === ''), 'Города транзита не указаны');
    }
    add(p.zhzzxzqhdm === cfg.stay.addrCode && p.zhzzxzqhmc === addrRegion && p.zhxxzz === cfg.stay.addrDetail, 'Адрес: ' + cfg.stay.addrName + ' → ' + addrRegion);
    add(p.zfsfyq === '0' && p.isChuJingInfo === '0', 'Без приглашающей стороны; маршрут выезда не подтверждён');
    add(p.jhcjrq === null && p.jhcjcsdm === null && p.jhcjcsmc === null && p.jhcjjtbc === null && p.jhcjjtfsdm === null &&
      p.jhcjkadm === null && p.jhcjkamc === null && p.jhcjtddm === null && p.jhcjtdmc === null,
      'Поля выезда пустые (null — маршрут выезда не указан)');
    add(Array.isArray(p.partnerInfos) && p.partnerInfos.length === 0, 'Без сопровождающих (partnerInfos: [])');
    add(p.photo === t.photo && p.ryxx && p.ryxx.photo === t.photo && b64Bytes(p.photo) <= PHOTO_LIMIT, 'Фото паспорта: ' + fmtBytes(b64Bytes(p.photo)) + ' (лимит 100 КБ)');
    add(!!p.sxqm && p.sxqm === (t.signature && t.signature.png), 'Подпись: PNG ' + fmtBytes(b64Bytes(p.sxqm)));
    add(ry.idType === p.idType && ry.idNumber === p.idNumber && ry.ywx === p.ywx && ry.ywm === p.ywm && String(ry.birthDate) === bd && ry.sex === p.sex && ry.nation === p.nation && ry.csd === p.csd, 'Блок ryxx согласован с основными данными');
    add(p.lrrgx === '05' && ry.lrrgx === '05' && Array.isArray(p.jjrjzm), 'Служебные поля (lrrgx=05, jjrjzm=[]) на месте');
    var failed = items.filter(function (x) { return !x.ok; });
    return { ok: failed.length === 0, items: items, failed: failed };
  }

  function summarizePayload(p) {
    return {
      name: (p.ryxx && p.ryxx.ywxm) || (p.ywx + ' ' + p.ywm),
      idNumber: p.idNumber,
      birthDate: p.birthDate,
      sex: p.sex,
      nation: p.nation,
      entry: p.rjrq,
      transport: String(p.rjjtfsdm),
      purpose: String(p.rjsydm),
      entryCity: String(p.rjcsmc) + ' (' + p.rjcsdm + ')',
      port: String(p.rjkamc) + ' (' + p.rjkadm + ')',
      dest: String(p.mdcsmc) + ' (' + p.mdcsdm + ')',
      transit: p.jtcs ? (String(p.jtcsmc || '').split(';').map(function (n, i) { return n + ' (' + String(p.jtcs).split(';')[i] + ')'; }).join(', ')) : '',
      addressCode: p.zhzzxzqhdm,
      addressRegion: p.zhzzxzqhmc,
      addressDetail: p.zhxxzz,
      phone: p.jwdh,
      email: p.email,
      photoBytes: b64Bytes(p.photo),
      signatureBytes: b64Bytes(p.sxqm),
      partners: Array.isArray(p.partnerInfos) ? p.partnerInfos.length : '?',
      sblxdm: p.sblxdm,
      ruleId: p.ruleId,
      sfmq: p.sfmq
    };
  }

  // ---------------------------------------------------------------- overlay (Shadow DOM, isolated from NIA CSS)

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box}',
    '.panel{width:392px;max-width:calc(100vw - 28px);background:#fff;color:#16203a;border-radius:16px;box-shadow:0 18px 50px rgba(10,25,60,.38);font:14px/1.45 "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;overflow:hidden;border:1px solid rgba(20,48,107,.15);text-align:left}',
    '.panel *{font-family:inherit}',
    '.head{display:flex;align-items:center;gap:8px;padding:10px 12px 10px 14px;background:linear-gradient(120deg,#10234f,#1d4ed8);color:#fff}',
    '.head .dot{width:9px;height:9px;border-radius:50%;background:#7dd3fc;flex:none}',
    '.head .dot.ok{background:#4ade80}.head .dot.err{background:#f87171}.head .dot.live{background:#fb923c}',
    '.head .title{font-weight:700;font-size:14px;flex:1;min-width:0;line-height:1.3}',
    '.head button{background:rgba(255,255,255,.14);color:#fff;border:1px solid rgba(255,255,255,.28);border-radius:8px;padding:2px 9px;font:inherit;font-size:12px;cursor:pointer;line-height:1.5}',
    '.head button:hover{background:rgba(255,255,255,.26)}',
    '.body{padding:14px;max-height:min(72vh,620px);overflow:auto}',
    '.body p{margin:0 0 10px;font-size:13px;line-height:1.45;color:#34405a}',
    '.msg{padding:10px 12px;border-radius:10px;font-size:13px;line-height:1.45;margin-bottom:10px}',
    '.msg.ok{background:#e9f8ee;color:#14532d;border:1px solid #c9ecd5}',
    '.msg.err{background:#fdecec;color:#7f1d1d;border:1px solid #f6caca}',
    '.msg.warn{background:#fff5e1;color:#78350f;border:1px solid #fde3b8}',
    '.msg ul{margin:6px 0 0;padding-left:18px}.msg li{margin:2px 0}',
    '.row{display:flex;align-items:flex-start;gap:10px;font-size:13.5px;margin-bottom:10px}',
    '.spin{width:20px;height:20px;border-radius:50%;border:3px solid #dbe6ff;border-top-color:#1d4ed8;flex:none;animation:spin .9s linear infinite;margin-top:1px}',
    '@keyframes spin{to{transform:rotate(360deg)}}',
    '.kv{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;font-size:12.5px;margin:0 0 10px;padding:10px 12px;background:#f6f8fc;border-radius:10px;border:1px solid #e3e9f4}',
    '.kv .k{color:#5f6b82;white-space:nowrap}.kv .v{font-weight:600;word-break:break-word}',
    '.checks{font-size:12.5px;margin-bottom:10px}',
    '.checks b{display:block;margin-bottom:4px;font-size:13px}',
    '.checks ul{list-style:none;margin:0;padding:0}',
    '.checks li{padding:2px 0;line-height:1.35}',
    '.checks li.ok{color:#166534}.checks li.bad{color:#b91c1c;font-weight:700}',
    '.btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}',
    '.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:8px 13px;border-radius:10px;border:1.5px solid #dbe2ee;background:#fff;color:#16203a;font:inherit;font-size:13px;font-weight:700;cursor:pointer;line-height:1.3;text-decoration:none}',
    '.btn:hover{background:#f6f8fc;border-color:#c3cfe4}',
    '.btn-primary{background:#1d4ed8;border-color:#1d4ed8;color:#fff}.btn-primary:hover{background:#1a44bd;border-color:#1a44bd}',
    '.btn-ghost{background:transparent}',
    '.btn-wide{width:100%;padding:11px 14px;font-size:14px;margin-bottom:6px}',
    '.qr-box{display:flex;justify-content:center;margin:0 0 10px;padding:10px;background:#fff;border:1px solid #e3e9f4;border-radius:12px}',
    '.qr-img{display:block;width:min(248px,64vw);height:auto;border-radius:6px}',
    '.done-name{font-size:13px;line-height:1.45;margin:0 0 10px;text-align:center;color:#16203a;word-break:break-word}',
    '.qr-actions{margin:0 0 8px}',
    '.qr-row{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:4px}',
    '.qr-row .btn{flex:1 1 120px}',
    '.qr-msg{margin:6px 0 0!important;color:#b91c1c!important}',
    '.muted{color:#5f6b82;font-size:12px!important;margin:8px 0 0!important}',
    '.mini{display:flex;align-items:center;gap:8px;background:#10234f;color:#fff;padding:9px 12px;border-radius:999px;box-shadow:0 12px 34px rgba(10,25,60,.35);font:13px/1.3 "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;cursor:pointer;max-width:calc(100vw - 28px);white-space:nowrap}',
    '.mini .dot{width:9px;height:9px;border-radius:50%;background:#7dd3fc;flex:none}',
    '.mini .dot.ok{background:#4ade80}.mini .dot.err{background:#f87171}.mini .dot.live{background:#fb923c}',
    '.mini .mini-txt{overflow:hidden;text-overflow:ellipsis;font-weight:600}',
    '.mini .mini-btn{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:2px 9px;font-size:11.5px;flex:none}',
    '.mini.mini-start{background:linear-gradient(120deg,#10234f,#1d4ed8);padding:12px 14px;gap:9px;box-shadow:0 12px 34px rgba(10,25,60,.45);border:1px solid rgba(255,255,255,.22);touch-action:manipulation}',
    '.mini.mini-start .dot{background:#7dd3fc}',
    '.mini.mini-start .mini-txt{font-size:15px;font-weight:700;white-space:nowrap}',
    '.mini.mini-start .mini-btn{background:#fff;color:#1d4ed8;border-color:#fff;font-weight:700;padding:3px 9px}',
    '@media (prefers-reduced-motion:reduce){.spin{animation-duration:2.5s}}'
  ].join('\n');

  var host = document.createElement('div');
  host.id = 'nia-arrival-helper';
  host.style.cssText = 'all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;';
  var shadow = host.attachShadow({ mode: 'open' });
  var styleEl = document.createElement('style');
  styleEl.textContent = CSS;
  shadow.appendChild(styleEl);
  var mount = document.createElement('div');
  shadow.appendChild(mount);
  (document.body || document.documentElement).appendChild(host);

  var currentActions = {};
  function setMini(kind, short) { state.kind = kind || ''; state.short = short || 'Помощник NIA'; }

  function bindActions() {
    var els = mount.querySelectorAll('[data-act]');
    for (var i = 0; i < els.length; i++) {
      (function (el) {
        el.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          var fn = currentActions[el.getAttribute('data-act')];
          if (typeof fn === 'function') fn();
        });
        if (el.classList && el.classList.contains('mini')) {
          el.addEventListener('keydown', function (ev) {
            if (ev.key !== 'Enter' && ev.key !== ' ') return;
            ev.preventDefault();
            ev.stopPropagation();
            var fn = currentActions[el.getAttribute('data-act')];
            if (typeof fn === 'function') fn();
          });
        }
      })(els[i]);
    }
  }

  function paint(html, actions) {
    state.lastHtml = html;
    state.lastActions = actions || {};
    if (state.collapsed) {
      mount.innerHTML = '<div class="mini" data-act="expand" role="button" tabindex="0" title="Развернуть панель помощника">' +
        '<span class="dot ' + esc(state.kind) + '"></span><span class="mini-txt">NIA: ' + esc(state.short) + '</span><span class="mini-btn">Развернуть</span></div>';
      currentActions = { expand: function () { state.collapsed = false; paint(state.lastHtml, state.lastActions); } };
    } else {
      currentActions = {};
      for (var k in state.lastActions) if (Object.prototype.hasOwnProperty.call(state.lastActions, k)) currentActions[k] = state.lastActions[k];
      currentActions.collapse = function () { state.collapsed = true; paint(state.lastHtml, state.lastActions); };
      mount.innerHTML = html;
    }
    bindActions();
  }

  function header(kind, title) {
    return '<div class="head"><span class="dot ' + esc(kind) + '"></span><div class="title">' + esc(title) + '</div><button type="button" data-act="collapse" title="Свернуть в маленькую плашку">—</button></div>';
  }
  function btn(label, act, cls) {
    return '<button type="button" class="btn ' + (cls || '') + '" data-act="' + esc(act) + '">' + esc(label) + '</button>';
  }
  function kv(k, v) {
    return '<div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div>';
  }

  function closeOverlay() { destroy(); }

  function showWaiting() {
    setMini('', 'ожидание данных из настроек');
    paint('<div class="panel">' + header('', 'Помощник NIA') + '<div class="body">' +
      '<div class="row"><span class="spin"></span><span>Ожидание данных из настроек…</span></div>' +
      '<p>Открываем окно передачи данных. Если оно не появилось — разрешите всплывающие окна для s.nia.gov.cn и нажмите кнопку ещё раз.</p>' +
      '<div class="btns">' + btn('Закрыть', 'close', 'btn-ghost') + '</div></div></div>', { close: closeOverlay });
  }

  // Userscript mode (phone/tablet): the loader is already on the page, so show one floating
  // pill button. One tap asks bridge for the saved config, fills the form, submits it and shows
  // the QR code in the panel. Nothing is sent to NIA until the user taps it.
  function showStart() {
    if (state.destroyed) return;
    state.collapsed = false;
    setMini('', 'нажмите, чтобы заполнить карту');
    var html = '<div class="mini mini-start" data-act="go" role="button" tabindex="0" title="Заполнить карту NIA по сохранённым данным и получить QR-код">' +
      '<span class="dot"></span><span class="mini-txt">Заполнить карту NIA</span><span class="mini-btn">▶</span></div>';
    state.lastHtml = html;
    state.lastActions = { go: requestConfig };
    currentActions = { go: requestConfig };
    mount.innerHTML = html;
    bindActions();
  }

  function clearBridgeFrame() {
    if (state.bridgeFrame) {
      try { if (state.bridgeFrame.parentNode) state.bridgeFrame.parentNode.removeChild(state.bridgeFrame); } catch (e) { /* ignore */ }
      state.bridgeFrame = null;
    }
  }
  function bridgeUrl(extra) {
    var u = assetUrl('bridge.html') + '?nonce=' + encodeURIComponent(state.nonce) + '&v=' + Date.now();
    if (LOCAL_TEST) u += '&nia=' + encodeURIComponent(TEST_NIA_ORIGIN);
    return u + (extra || '');
  }
  // Ask bridge.html (Pages origin) for the saved config. It must be a top-level window: browsers
  // partition or block third-party storage inside iframes, so a hidden iframe would not see the
  // saved settings. The popup/tab is opened straight from the tap/click gesture, reads the config
  // from the Pages localStorage, sends it here and closes itself.
  function requestConfig() {
    if (state.destroyed || state.cfg || state.busy) return;
    openBridgePopup();
  }
  function openBridgePopup() {
    if (state.destroyed || state.cfg || state.busy) return;
    clearBridgeFrame();
    if (!state.nonce) state.nonce = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    var p = null;
    try {
      p = window.open(bridgeUrl(''), 'niaArrivalBridge', 'width=460,height=620,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes');
    } catch (e) { p = null; }
    if (!p) {
      showError('Браузер заблокировал окно', [
        'Разрешите всплывающие окна для s.nia.gov.cn и нажмите «Повторить».',
        'На телефоне окно открывается новой вкладкой — после передачи данных вернитесь на эту вкладку.'
      ], [{ label: 'Повторить', primary: true, fn: requestConfig }]);
      return;
    }
    showProgress('Получаем данные', 'Передаём данные из помощника… Если открылась новая вкладка — вернитесь сюда после передачи.');
    later(function () {
      if (state.destroyed || state.cfg || state.busy) return;
      showError('Данные не получены', [
        'Окно передачи данных не ответило. Проверьте, что сайт помощника открыт в этом же браузере и данные сохранены.',
        'Разрешите всплывающие окна для s.nia.gov.cn и повторите.'
      ], [{ label: 'Повторить', primary: true, fn: requestConfig }]);
    }, 60000);
  }

  function showProgress(title, text) {
    setMini('live', title);
    paint('<div class="panel">' + header('live', title) + '<div class="body">' +
      '<div class="row"><span class="spin"></span><span>' + esc(text) + '</span></div>' +
      '<div class="btns">' + btn('Свернуть', 'collapse', 'btn-ghost') + btn('Закрыть', 'close', 'btn-ghost') + '</div></div></div>', { close: closeOverlay });
  }

  function showError(title, lines, actions) {
    setMini('err', title);
    var html = '<div class="panel">' + header('err', title) + '<div class="body">';
    html += '<div class="msg err">' + (lines && lines.length
      ? '<ul>' + lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>'
      : 'Операция не выполнена.') + '</div>';
    html += '<div class="btns">';
    var acts = {};
    (actions || []).forEach(function (a, i) {
      var act = 'x' + i;
      html += btn(a.label, act, a.primary ? 'btn-primary' : '');
      acts[act] = a.fn;
    });
    html += btn('Закрыть', 'close', 'btn-ghost') + '</div></div></div>';
    acts.close = closeOverlay;
    paint(html, acts);
  }

  function showDryResult(index, payload) {
    var cfg = state.cfg, t = cfg.travelers[index];
    var res = checkPayload(payload, cfg, t);
    var s = summarizePayload(payload);
    setMini(res.ok ? 'ok' : 'err', res.ok ? 'проверка пройдена: ' + t.label : 'есть расхождения');
    var html = '<div class="panel">' + header(res.ok ? 'ok' : 'err', res.ok ? 'Проверка пройдена — отправка заблокирована' : 'Проверка нашла расхождения') + '<div class="body">';
    html += '<div class="msg ' + (res.ok ? 'ok' : 'warn') + '"><b>' + esc(t.label) + '</b> · ' + esc(s.name) + '<br>' +
      (res.ok ? 'Данные сформированы корректно. Запрос на s.nia.gov.cn <u>не отправлен</u>.' : 'Отправка заблокирована в любом случае. Проверьте пункты ниже.') + '</div>';
    html += '<div class="kv">' +
      kv('Документ', s.idNumber + ' · ' + s.nation + ' · ' + (s.sex === '1' ? 'М' : 'Ж')) +
      kv('Дата рождения', fmtDateHuman(s.birthDate)) +
      kv('Въезд', fmtDateHuman(s.entry) + ' · ' + (PURPOSE_LABELS[s.purpose] || s.purpose) + ' · ' + (TRANSPORT_LABELS[s.transport] || s.transport)) +
      kv('Город и КПП', s.entryCity + ' → ' + s.port) +
      kv('Город назначения', s.dest) +
      kv('Города транзита', s.transit || '— не указаны') +
      kv('Адрес', s.addressDetail + ' [' + s.addressCode + ' · ' + s.addressRegion + ']') +
      kv('Телефон / email', s.phone + ' · ' + s.email) +
      kv('Фото / подпись', fmtBytes(s.photoBytes) + ' / ' + fmtBytes(s.signatureBytes)) +
      kv('Сопровождающие', s.partners + ' (каждый заполняется отдельной заявкой)') +
      kv('Политика', 'sblxdm=' + s.sblxdm + ', ruleId=' + s.ruleId + ', sfmq=' + s.sfmq) +
      '</div>';
    html += '<div class="checks"><b>Контрольные проверки:</b><ul>' +
      res.items.map(function (it) { return '<li class="' + (it.ok ? 'ok' : 'bad') + '">' + (it.ok ? '✓ ' : '✗ ') + esc(it.label) + '</li>'; }).join('') +
      '</ul></div>';
    html += '<div class="btns">';
    var acts = { close: closeOverlay };
    cfg.travelers.forEach(function (tr, i) {
      var act = 'dry' + i;
      html += '<button type="button" class="btn ' + (i === index ? 'btn-ghost' : 'btn-primary') + '" data-act="' + act + '">' + (i === index ? 'Повторить: ' : 'Проверить: ') + esc(tr.label) + '</button>';
      (function (idx) { acts[act] = function () { runFor(idx); }; })(i);
    });
    html += '</div><p class="muted">Это тренировка: в NIA ничего не отправлено. Чтобы получить QR-код, выключите тренировку в помощнике (раздел «Проверка и запуск»).</p></div></div>';
    paint(html, acts);
  }

  function showSending(index) {
    var t = state.cfg.travelers[index];
    setMini('live', 'отправляем: ' + t.label);
    paint('<div class="panel">' + header('live', 'Отправляем данные в NIA') + '<div class="body">' +
      '<div class="row"><span class="spin"></span><span>Все проверки пройдены. Отправляем заявку для <b>' + esc(t.label) + '</b> и ждём ответ сервера NIA…</span></div>' +
      '<p>Не закрывайте вкладку. Обычно ответ приходит за несколько секунд.</p></div></div>', {});
  }

  function showLiveError(index, message, noRetry) {
    var t = state.cfg.travelers[index];
    setMini('err', 'ошибка отправки: ' + t.label);
    var html = '<div class="panel">' + header('err', 'Не удалось отправить: ' + t.label) + '<div class="body">';
    html += '<div class="msg err"><b>' + esc(message || 'Неизвестная ошибка') + '</b></div>';
    html += '<p>Проверьте, не появился ли QR-код на странице NIA. Если заявка всё же сохранилась, повторная отправка создаст дубликат.</p>';
    if (!noRetry) html += btn('Повторить отправку для «' + t.label + '»', 'retry', 'btn-primary');
    html += '<div class="btns">' + btn('Закрыть панель', 'close', 'btn-ghost') + '</div></div></div>';
    paint(html, {
      close: closeOverlay,
      retry: function () {
        if (window.confirm('Отправить заново для «' + t.label + '»?\n\nСначала убедитесь, что QR-код на странице NIA не появился.')) runFor(index);
      }
    });
  }

  function showLiveSuccess(index, info) {
    info = info || {};
    var cfg = state.cfg, t = cfg.travelers[index], next = cfg.travelers[index + 1];
    var qr = info.qrDataUrl || '';
    var rec = info.receipt || null;
    var svm = state.success && state.success.vm;
    setMini('ok', 'готово: ' + t.label + (next ? ' · далее: ' + next.label : ''));
    var html = '<div class="panel">' + header('ok', 'Готово! QR-код: ' + t.label) + '<div class="body">';
    if (qr) html += '<div class="qr-box"><img class="qr-img" src="' + qr + '" alt="QR-код въездной карты NIA"></div>';
    else html += '<div class="msg warn"><b>Карта отправлена в NIA.</b> QR-код показан на странице NIA под этой панелью.</div>';
    html += '<div class="done-name"><b>' + esc((rec && rec.ywxm) || (t.surname + ' ' + t.given)) + '</b><br>Документ ' + esc(t.idNumber) + ' · заявка принята NIA</div>';
    var acts = { close: closeOverlay };
    if (qr) {
      var fn = ('NIA-QR-' + (t.surname || 'traveler') + '-' + (t.idNumber || '') + '.png').replace(/[^A-Za-z0-9._-]+/g, '_');
      html += '<div class="qr-actions"><a class="btn btn-primary btn-wide" download="' + esc(fn) + '" href="' + qr + '">Скачать QR (PNG)</a>';
      if (svm && typeof svm.handleDownload === 'function') {
        html += '<div class="qr-row">' + btn('PDF-квитанция (NIA)', 'pdf') + btn('На email', 'email') + '</div>';
        acts.pdf = function () {
          try { svm.handleDownload(); } catch (e) { setQrMsg('Не удалось запустить скачивание PDF: ' + errMessage(e)); }
        };
        acts.email = function () {
          try { svm.handleSendEmail(); } catch (e) { setQrMsg('Не удалось открыть отправку на email: ' + errMessage(e)); }
        };
      }
      html += '</div>';
    }
    html += '<p class="qr-msg muted" hidden></p>';
    if (next) {
      html += btn('Далее: ' + next.label + ' →', 'next', 'btn-primary btn-wide');
      acts.next = function () { runFor(index + 1); };
      html += '<p class="muted">Сначала сохраните QR текущего путешественника: после перехода страница NIA покажет заявку следующего.</p>';
    } else {
      html += '<div class="msg ok"><b>Все путешественники готовы (' + cfg.travelers.length + ' из ' + cfg.travelers.length + ').</b> Сохраните последний QR — и можно ехать.</div>';
    }
    html += '<p class="muted">PNG сохраняется прямо из панели и не тратит лимит NIA. PDF и email — официальные квитанции NIA (на одну квитанцию даётся 2 действия). На iPhone, если PNG открылся вместо скачивания, нажмите и удерживайте картинку → «Сохранить в Фото». Не запускайте помощника заново для уже отправленного путешественника — NIA создаст дубликат.</p>';
    html += '</div></div>';
    paint(html, acts);
  }
  function setQrMsg(text) {
    var el = mount.querySelector('.qr-msg');
    if (el) { el.textContent = text; el.hidden = false; }
  }

  // ---------------------------------------------------------------- Vue helpers

  function findRoot() {
    var app = document.querySelector('#app');
    return app && app.__vue__ ? app.__vue__ : null;
  }
  function findWrapper(root) {
    var out = null;
    (function walk(vm) {
      if (!vm || out) return;
      if (vm.$data && Array.isArray(vm.$data.stepData) && typeof vm.handleSubmit === 'function') { out = vm; return; }
      var ch = vm.$children || [];
      for (var i = 0; i < ch.length; i++) walk(ch[i]);
    })(root);
    return out;
  }
  // Vue component behind NIA's Success page: holds param.ywbh and receiptList (qrCode, ywxm, ...).
  function findSuccessVm(root) {
    var out = null;
    (function walk(vm) {
      if (!vm || out) return;
      if (vm.$data && vm.$data.param && vm.$data.param.ywbh != null && Array.isArray(vm.$data.receiptList)) { out = vm; return; }
      var ch = vm.$children || [];
      for (var i = 0; i < ch.length; i++) walk(ch[i]);
    })(root);
    return out;
  }
  function qrFromDom(root) {
    try {
      var scope = (root && root.$el && root.$el.querySelector) ? root.$el : document;
      var cv = scope.querySelector('.line-qr-code canvas') || document.querySelector('.line-qr-code canvas');
      if (cv) {
        try { var u = cv.toDataURL('image/png'); if (u && u.length > 200) return u; } catch (e) { /* ignore */ }
      }
      var imgs = document.querySelectorAll('.line-qr-code img');
      for (var i = 0; i < imgs.length; i++) {
        if (imgs[i].className && String(imgs[i].className).indexOf('logo') >= 0) continue;
        if (imgs[i].src && /^data:image\//.test(imgs[i].src)) return imgs[i].src;
      }
    } catch (e) { /* ignore */ }
    return '';
  }
  function loadQrLib() {
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (state.qrPromise) return state.qrPromise;
    state.qrPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = assetUrl('qrgen.js') + '?v=1.4.4';
      s.onload = function () { if (window.qrcode) resolve(window.qrcode); else { state.qrPromise = null; reject(new Error('qrgen.js не загрузился')); } };
      s.onerror = function () { state.qrPromise = null; reject(new Error('Не удалось загрузить генератор QR-кода')); };
      (document.head || document.documentElement).appendChild(s);
    });
    return state.qrPromise;
  }
  // Draw the receipt QR locally as a PNG (does not use NIA's 2-action download/email limit).
  function renderQrPng(text, targetPx) {
    return loadQrLib().then(function (qrcode) {
      var qr = qrcode(0, 'M');
      qr.addData(String(text));
      qr.make();
      var n = qr.getModuleCount(), margin = 4;
      var scale = Math.max(2, Math.floor((targetPx || 760) / (n + margin * 2)));
      var size = (n + margin * 2) * scale;
      var cv = document.createElement('canvas');
      cv.width = size; cv.height = size;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = '#000000';
      for (var r = 0; r < n; r++) {
        for (var c = 0; c < n; c++) {
          if (qr.isDark(r, c)) ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
        }
      }
      var url = cv.toDataURL('image/png');
      if (!url || url.length < 200) throw new Error('QR не сформирован');
      return url;
    });
  }
  function pushRoute(router, path) {
    return new Promise(function (resolve) {
      var done = false;
      function fin() { if (done) return; done = true; resolve(); }
      try {
        var ret = router.push(path, fin, fin);
        if (ret && typeof ret.catch === 'function') ret.catch(fin);
      } catch (e) { fin(); }
      later(fin, 3000);
    });
  }
  function isSuccessRoute(router) {
    try {
      if (router && router.currentRoute && router.currentRoute.name === 'Success') return true;
    } catch (e) { /* ignore */ }
    return /success/i.test(location.pathname);
  }
  function successDomReady() {
    var content = document.querySelector('.info-content');
    if (!content) return false;
    var items = content.querySelectorAll('.item-content');
    if (items.length < 3) return false;
    var qr = content.querySelector('.line-qr-code .qr-code');
    if (!qr) return false;
    return !!(qr.querySelector('canvas, img, svg') || qr.children.length > 0);
  }
  function errMessage(err) {
    if (!err) return 'Неизвестная ошибка';
    if (typeof err === 'string') return err;
    return err.message || err.msg || err.enMessage || err.code || 'Ошибка сети или сервера NIA';
  }

  // ---------------------------------------------------------------- main flow

  function runFor(index) {
    if (state.destroyed || !state.cfg) return;
    if (state.busy) return;
    if (!state.cfg.travelers[index]) return;
    state.busy = true;
    state.index = index;
    state.finished = false;
    state.success = null;
    var cfg = state.cfg;
    var t = cfg.travelers[index];
    var mode = cfg.mode === 'live' ? 'live' : 'dry';
    showProgress('Заполняем: ' + t.label, 'Подключаемся к форме NIA' + (mode === 'live' ? ' (боевой режим)' : ' (проверка без отправки)') + '…');

    (async function () {
      try {
        var root = await waitFor(findRoot, 3000, 100);
        if (!root) throw new Error('Не найден Vue-корень страницы NIA. Откройте въездную карту на s.nia.gov.cn и нажмите кнопку «Заполнить карту NIA» ещё раз.');
        var router = root.$router, store = root.$store;
        if (!router || !store) throw new Error('Не удалось получить router/store страницы NIA. Обновите страницу и попробуйте ещё раз.');

        // clean any previous half-filled state
        try { sessionStorage.clear(); } catch (e) { /* ignore */ }
        store.commit('user/CLEAR_USER_DATA');
        await pushRoute(router, '/');
        await sleep(120);
        if (state.destroyed) return;

        // region tree is used by the form's city selector; load it if the home page has not done so yet
        try {
          var rd = store.getters.regionProvinceData;
          if (!rd || !rd.length) {
            var reg = await root.$getApi('/region/rjdj/treeSelect/v1');
            store.commit('user/SET_REGIONPROVINCEDATA', (reg && reg.result) || []);
          }
        } catch (e) { /* non-critical: we set all values directly */ }
        if (state.destroyed) return;

        store.commit('user/SET_READ_NOTICE', true);
        store.commit('user/SET_SBLXDM', SBLXDM);
        store.commit('user/SET_RULEID', RULE_ID);
        var fd = buildFormData(cfg, t);
        store.commit('user/SET_FORMDATA', JSON.parse(JSON.stringify(fd)));

        await pushRoute(router, '/entry-registation-form');
        var w = await waitFor(function () { return findWrapper(root); }, 7000, 120);
        if (state.destroyed) return;
        if (!w) throw new Error('Форма NIA не загрузилась (не найден компонент формы). Попробуйте нажать кнопку «Заполнить карту NIA» ещё раз.');

        // make sure the wrapper holds our complete data (it merges store.formData at creation)
        w.formData = Object.assign({}, w.formData, JSON.parse(JSON.stringify(fd)));

        submitViaWrapper(w, root, t, index);
      } catch (err) {
        if (state.destroyed) return;
        state.busy = false;
        showError('Не удалось запустить', [errMessage(err)], [{ label: 'Повторить', primary: true, fn: function () { runFor(index); } }]);
      }
    })();
  }

  function rejectedSilently(err) {
    // The wrapper calls .then() without a rejection handler, so mark the rejection as handled
    // to avoid an unhandled-rejection error in the console (our own UI already reports it).
    var p = Promise.reject(err);
    p.catch(function () { /* handled in UI */ });
    return p;
  }

  function submitViaWrapper(w, root, t, index) {
    var cfg = state.cfg;
    var mode = cfg.mode === 'live' ? 'live' : 'dry';
    // Keep a reference to the page's real API method: the form wrapper may stay alive between
    // travelers (next / retry), and without this we would wrap our own wrapper and stall.
    var origApi = w.__niaArrivalOrigApi || w.$getApi || root.$getApi;
    w.__niaArrivalOrigApi = origApi;
    if (typeof origApi !== 'function') {
      state.busy = false;
      showError('Не удалось запустить отправку', ['На странице NIA не найден метод отправки данных. Обновите страницу и нажмите кнопку «Заполнить карту NIA» ещё раз.']);
      return;
    }
    var saveCalled = false;

    w.$getApi = function (url, data) {
      if (String(url).indexOf(SAVE_URL) === -1) {
        return origApi.call(this, url, data);
      }
      if (saveCalled) return new Promise(function () { /* one submission per run */ });
      saveCalled = true;

      if (mode === 'dry') {
        // Block the real POST: capture the exact payload the page would send and show it.
        showDryResult(index, data);
        state.busy = false;
        return new Promise(function () { /* intentionally never resolves: nothing is sent */ });
      }

      // LIVE: re-check the final payload right before calling the real API
      var checks = checkPayload(data, cfg, t);
      if (!checks.ok) {
        state.busy = false;
        showError('Отправка остановлена проверкой безопасности', checks.failed.map(function (x) { return x.label; }),
          [{ label: 'Повторить', primary: true, fn: function () { runFor(index); } }]);
        return rejectedSilently(new Error('NIA helper: payload validation failed'));
      }

      showSending(index);
      var p;
      try {
        p = origApi.call(this, url, data);
      } catch (e) {
        state.busy = false;
        showLiveError(index, errMessage(e));
        return rejectedSilently(e);
      }
      p.then(function (res) {
        // The wrapper's own .then() clears storage and routes to Success right after this.
        waitFor(function () { return isSuccessRoute(root.$router); }, 8000, 100).then(function (ok) {
          if (state.destroyed) return;
          if (!ok) {
            state.busy = false;
            showLiveError(index, 'Ответ сервера получен, но страница с QR-кодом не открылась. Не отправляйте данные повторно — проверьте страницу NIA.', true);
            return;
          }
          waitFor(successDomReady, 9000, 150).then(function () {
            if (state.destroyed) return;
            // The Success page component fetches /receipt/v1 and stores the result in receiptList;
            // qrCode from there lets us draw a crisp QR right in the panel.
            waitFor(function () { return findSuccessVm(root); }, 5000, 150).then(function (vm) {
              if (state.destroyed) return;
              var done = false;
              function finish(rc) {
                if (state.destroyed || done) return;
                done = true;
                state.busy = false;
                state.success = { vm: vm || null, receipt: rc || null };
                var qrText = rc && rc.qrCode ? String(rc.qrCode) : '';
                function fallback() {
                  if (state.destroyed) return;
                  showLiveSuccess(index, { qrDataUrl: qrFromDom(root), receipt: rc || null });
                }
                if (!qrText) { fallback(); return; }
                renderQrPng(qrText, 760).then(function (url) {
                  if (state.destroyed) return;
                  if (url) showLiveSuccess(index, { qrDataUrl: url, receipt: rc || null });
                  else fallback();
                }, fallback);
              }
              if (!vm) { finish(null); return; }
              waitFor(function () {
                var list = vm.$data && vm.$data.receiptList;
                return list && list.length && list[0] && list[0].qrCode ? list[0] : null;
              }, 6000, 150).then(finish);
            });
          });
        });
        return res;
      }, function (err) {
        if (state.destroyed) return;
        state.busy = false;
        showLiveError(index, errMessage(err));
        return null;
      });
      return p;
    };

    try {
      w.handleSubmit({ sxqm: t.signature.png, partnerInfos: [] });
    } catch (e) {
      state.busy = false;
      showError('Ошибка запуска отправки', [errMessage(e)], [{ label: 'Повторить', primary: true, fn: function () { runFor(index); } }]);
    }
  }

  // ---------------------------------------------------------------- message handshake & lifecycle

  function onMessage(ev) {
    if (state.destroyed) return;
    if (ev.origin !== PAGES_ORIGIN) return;
    var d = ev.data;
    if (!d || typeof d !== 'object' || !state.nonce || d.nonce !== state.nonce) return;

    if (d.type === 'NIA_BRIDGE_READY') {
      if (!ev.source) return;
      try { ev.source.postMessage({ type: 'NIA_READY', nonce: state.nonce }, PAGES_ORIGIN); } catch (e) { /* ignore */ }
      return;
    }
    if (d.type === 'NIA_CONFIG' && !state.cfg) {
      var cfg = d.config;
      var errs = validateConfig(cfg);
      try { if (ev.source) ev.source.postMessage({ type: 'NIA_ACK', nonce: state.nonce, ok: true }, PAGES_ORIGIN); } catch (e) { /* ignore */ }
      clearBridgeFrame();
      if (errs.length) {
        showError('Данные не готовы к запуску', errs, [
          { label: 'Исправить в помощнике', primary: true, fn: function () { try { window.open(assetUrl('index.html'), '_blank'); } catch (e) { /* ignore */ } } },
          { label: 'Повторить', fn: requestConfig }
        ]);
        return;
      }
      state.cfg = cfg;
      runFor(0);
    }
  }

  function destroy() {
    if (state.destroyed) return;
    state.destroyed = true;
    clearTimers();
    clearBridgeFrame();
    window.removeEventListener('message', onMessage);
    try { host.remove(); } catch (e) { /* ignore */ }
    try { delete window.__NIA_ARRIVAL__; } catch (e) { /* ignore */ }
  }

  installPageCss();
  window.addEventListener('message', onMessage);
  window.__NIA_ARRIVAL__ = { version: '2.0.0', destroy: destroy };
  if (UM) showStart(); else showWaiting();
})();

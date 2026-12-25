/* NIA direct API client for the helper page (runs on the GitHub Pages origin).
   Builds the same final payload as NIA's own form wrapper, encrypts it with NIA's SM2 certificate
   (SM4-ECB content key, enveloped with SM2), signs the request with MD5 the same way the official
   web app does, and talks only to https://app.nia.gov.cn/psbapi/. Nothing is sent anywhere else.
   Used for the one-button "submit and get QR" flow without bookmarks, userscripts or popups. */
(function (root) {
  'use strict';

  var API_BASE = 'https://app.nia.gov.cn/psbapi';
  var APPID = '88dba0c4e2af76447df43d1e31331a3d';
  var APPKEY = 'a8e93c41e1e7ad85db61c4962bb5fca2';
  // NIA's own public certificate from the official frontend request interceptor (used only to
  // encrypt the request body; it is public and not a secret).
  var CERT_PEM = [
    '-----BEGIN CERTIFICATE-----',
    'MIIBdjCCARygAwIBAgIIZFR/lJW2rV4wCgYIKoEcz1UBg3UwMTEPMA0GA1UEAwwG',
    'R0xDQTAxMREwDwYDVQQKDAhHTENUSUQwMTELMAkGA1UEBhMCQ04wHhcNMjAxMDA5',
    'MTUyMzU1WhcNMjUxMDA4MTUyMzU1WjBAMQ8wDQYDVQQDDAZ3emptMDExDTALBgNV',
    'BAsMBFNJR04xETAPBgNVBAoMCEdMQ1RJRDAxMQswCQYDVQQGEwJDTjBZMBMGByqG',
    'SM49AgEGCCqBHM9VAYItA0IABGP7goNoMLkR0sK+0ZwPl9KlSua2CPbOxheoSQGF',
    'IN2Pbw3uokz3sTTIyy9S23rDIfQkjRJqhK6zk9/1PWV2CRGjDzANMAsGA1UdDwQE',
    'AwIEMDAKBggqgRzPVQGDdQNIADBFAiEAo56+6HgQk0EmYj0oVVILhb0dxw5eOzNQ',
    '5EUf9w/BvqoCIHeSoAGRZWtvidhf18ViaSRPVkZCNp03l2PlZqgPmmTl',
    '-----END CERTIFICATE-----'
  ].join('\n');

  var PHOTO_LIMIT = 102400;
  var ADDR_LIMIT = 100;
  var ALLOWED_ADDR_RE = /^[\u4e00-\u9fa5a-zA-Z0-9\u00b7\u3000-\u303F\uFF00-\uFF60\u0020-\u002F\u003A-\u0040\u005B-\u0060\u007B-\u007E]+$/;
  var SBLXDM = '11';
  var RULE_ID = 720;
  var ENTRY_CITY_DEFAULT = { code: '222400', name: '延边朝鲜族自治州' };
  var TRANSPORT_LABELS = { '1': 'Судно', '3': 'Поезд', '4': 'Автомобиль / автобус', '5': 'Пешком', '9': 'Автомобиль и пешком' };
  var PURPOSE_LABELS = { '1': 'Конференция / бизнес', '2': 'Визит', '3': 'Туризм / отдых', '4': 'Посещение родственников или друзей', '5': 'Трудоустройство', '6': 'Учёба', '7': 'ПМЖ', '8': 'Возвращение', '9': 'Иное', 'A': 'Обслуживание', 'W': 'Дипломатия / служба', 'G': 'Транзит' };

  // ---------------------------------------------------------------- small helpers

  function byteLen(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(s)).length;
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
  function entryCity(e) {
    e = e || {};
    var code = String(e.cityCode || ENTRY_CITY_DEFAULT.code);
    var name = String(e.cityName || (code === ENTRY_CITY_DEFAULT.code ? ENTRY_CITY_DEFAULT.name : ''));
    return { code: code, name: name };
  }
  function expectedAddressRegion(name) {
    var parts = String(name || '').split('/');
    if (parts[0] && parts[1] && parts[0] === parts[1]) parts.shift();
    return parts.join('-');
  }

  // ---------------------------------------------------------------- MD5 (for request signature and lrrMdNumberThree)

  var MD5_K = null;
  function md5Hex(input) {
    var bytes = utf8Encode(String(input));
    if (!MD5_K) {
      MD5_K = [];
      for (var k = 0; k < 64; k++) MD5_K[k] = Math.floor(Math.abs(Math.sin(k + 1)) * 4294967296) >>> 0;
    }
    var S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
    var len = bytes.length;
    var total = (((len + 8) >>> 6) + 1) << 6;
    var buf = new Uint8Array(total);
    buf.set(bytes);
    buf[len] = 0x80;
    var bitLen = len * 8;
    var lo = bitLen >>> 0, hi = Math.floor(bitLen / 4294967296) >>> 0;
    buf[total - 8] = lo & 255; buf[total - 7] = (lo >>> 8) & 255; buf[total - 6] = (lo >>> 16) & 255; buf[total - 5] = (lo >>> 24) & 255;
    buf[total - 4] = hi & 255; buf[total - 3] = (hi >>> 8) & 255; buf[total - 2] = (hi >>> 16) & 255; buf[total - 1] = (hi >>> 24) & 255;
    var a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    var M = new Uint32Array(16);
    for (var off = 0; off < total; off += 64) {
      for (var j = 0; j < 16; j++) {
        M[j] = (buf[off + j * 4] | (buf[off + j * 4 + 1] << 8) | (buf[off + j * 4 + 2] << 16) | (buf[off + j * 4 + 3] << 24)) >>> 0;
      }
      var A = a0, B = b0, C = c0, D = d0;
      for (var i = 0; i < 64; i++) {
        var F, g, r;
        if (i < 16) { F = (B & C) | (~B & D); g = i; r = i & 3; }
        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) & 15; r = (i & 3) + 4; }
        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) & 15; r = (i & 3) + 8; }
        else { F = C ^ (B | ~D); g = (7 * i) & 15; r = (i & 3) + 12; }
        F = (F + A + MD5_K[i] + M[g]) >>> 0;
        A = D; D = C; C = B;
        var s = S[r];
        B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
      }
      a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
    }
    return [a0, b0, c0, d0].map(function (w) {
      var out = '';
      for (var n = 0; n < 4; n++) { var b = (w >>> (n * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
      return out;
    }).join('');
  }

  // ---------------------------------------------------------------- bytes / base64 / random

  function utf8Encode(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(String(str));
    var s = unescape(encodeURIComponent(String(str)));
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
    return out;
  }
  function bytesToHex(bytes) {
    var out = '';
    for (var i = 0; i < bytes.length; i++) {
      var b = bytes[i] & 255;
      out += (b < 16 ? '0' : '') + b.toString(16);
    }
    return out;
  }
  function hexToBytes(hex) {
    hex = String(hex);
    if (hex.length & 1) hex = '0' + hex;
    var out = new Uint8Array(hex.length >> 1);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }
  function base64FromBytes(bytes) {
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i] & 255);
    if (typeof btoa === 'function') return btoa(bin);
    return root.btoa(bin);
  }
  function base64ToBytes(b64) {
    var bin = (typeof atob === 'function') ? atob(String(b64)) : root.atob(String(b64));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i) & 255;
    return out;
  }
  function randomBytes(n) {
    var out = new Uint8Array(n);
    var c = root.crypto || (typeof crypto !== 'undefined' ? crypto : null);
    if (c && c.getRandomValues) c.getRandomValues(out);
    else for (var i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256);
    return out;
  }
  var ALPHANUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  function randStr(n) {
    var bytes = randomBytes(n), out = '';
    for (var i = 0; i < n; i++) out += ALPHANUM.charAt(bytes[i] % ALPHANUM.length);
    return out;
  }
  function toArray(u8) {
    var out = new Array(u8.length);
    for (var i = 0; i < u8.length; i++) out[i] = u8[i] & 255;
    return out;
  }

  // ---------------------------------------------------------------- ASN.1 DER + SM2/SM4 envelope (mirrors NIA's encryptEnvelope)

  function derLen(n) {
    if (n < 0x80) return [n];
    var bytes = [];
    while (n > 0) { bytes.unshift(n & 0xff); n = Math.floor(n / 256); }
    return [0x80 | bytes.length].concat(bytes);
  }
  function tlv(tag, content) {
    var body = Array.prototype.slice.call(content || []);
    return [tag].concat(derLen(body.length), body);
  }
  function concat() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var part = arguments[i];
      for (var j = 0; j < part.length; j++) out.push(part[j] & 255);
    }
    return out;
  }
  var derSeq = function (items) { return tlv(0x30, concat.apply(null, items)); };
  var derSet = function (items) { return tlv(0x31, concat.apply(null, items)); };
  function derOctet(bytes) { return tlv(0x04, bytes); }
  function derIntFromBytes(bytes) {
    var b = Array.prototype.slice.call(bytes);
    while (b.length > 1 && b[0] === 0) b.shift();
    if (!b.length) b = [0];
    if (b[0] & 0x80) b.unshift(0);
    return tlv(0x02, b);
  }
  function derInt(n) {
    var b = [];
    if (!n) b = [0];
    else {
      while (n > 0) { b.unshift(n & 255); n = Math.floor(n / 256); }
      if (b[0] & 0x80) b.unshift(0);
    }
    return tlv(0x02, b);
  }
  function derOid(arcs) {
    var out = [40 * arcs[0] + arcs[1]];
    for (var i = 2; i < arcs.length; i++) {
      var a = arcs[i];
      if (a === 0) { out.push(0); continue; }
      var g = [];
      var v = a;
      while (v > 0) { g.unshift(v & 0x7f); v = Math.floor(v / 128); }
      for (var j = 0; j < g.length - 1; j++) g[j] |= 0x80;
      for (var k = 0; k < g.length; k++) out.push(g[k]);
    }
    return tlv(0x06, out);
  }

  function readTlv(buf, off) {
    var tag = buf[off];
    var len = buf[off + 1], hdr = 2;
    if (len & 0x80) {
      var n = len & 0x7f; len = 0;
      for (var i = 0; i < n; i++) len = len * 256 + buf[off + 2 + i];
      hdr = 2 + n;
    }
    return {
      tag: tag, start: off, contentStart: off + hdr, end: off + hdr + len,
      raw: buf.subarray(off, off + hdr + len), content: buf.subarray(off + hdr, off + hdr + len)
    };
  }
  function tlvChildren(buf, node) {
    var out = [], off = node.contentStart;
    while (off < node.end) { var c = readTlv(buf, off); out.push(c); off = c.end; }
    return out;
  }
  function parseCert(pem) {
    var b64 = String(pem).replace(/-----BEGIN CERTIFICATE-----/, '').replace(/-----END CERTIFICATE-----/, '').replace(/\s+/g, '');
    var der = base64ToBytes(b64);
    var rootTlv = readTlv(der, 0);
    var certParts = tlvChildren(der, rootTlv);
    var tbs = certParts[0];
    var f = tlvChildren(der, tbs);
    var i = f[0].tag === 0xa0 ? 1 : 0; // optional [0] version
    var serial = f[i];
    var issuer = f[i + 2];
    var spki = f[i + 5];
    var bitStr = tlvChildren(der, spki)[1];
    var keyBytes = bitStr.content.subarray(1); // drop unused-bits byte
    return { issuerDer: issuer.raw, serialBytes: serial.content, publicKeyHex: bytesToHex(keyBytes) };
  }

  function cryptoApi() {
    if (root.NiaCrypto) return root.NiaCrypto;
    if (typeof require === 'function') {
      try { return require('./nia-crypto.js'); } catch (e) { /* ignore */ }
    }
    throw new Error('Не загружен криптомодуль nia-crypto.js');
  }

  function encryptEnvelope(plaintext, pem) {
    var C = cryptoApi();
    var cert = parseCert(pem || CERT_PEM);
    var keyBytes = randomBytes(16);
    var keyHex = bytesToHex(keyBytes);
    var ctHex = C.sm4.encrypt(String(plaintext), keyHex, { mode: 'ecb', padding: 'pkcs#5' });
    var ct = hexToBytes(ctHex);
    var encHex = C.sm2.doEncrypt(toArray(keyBytes), cert.publicKeyHex, 1);
    if (encHex.length !== 224) throw new Error('SM2: неожиданная длина шифртекста (' + encHex.length + ')');
    var f = hexToBytes(encHex);
    var c1 = f.subarray(0, 64), c3 = f.subarray(64, 96), c2 = f.subarray(96);
    var tmpEncKey = derSeq([derIntFromBytes(c1.subarray(0, 32)), derIntFromBytes(c1.subarray(32, 64)), derOctet(c3), derOctet(c2)]);
    var recipient = derSeq([
      derInt(1),
      derSeq([cert.issuerDer, derIntFromBytes(cert.serialBytes)]),
      derSeq([derOid([1, 2, 156, 10197, 1, 301, 3])]),
      derOctet(tmpEncKey)
    ]);
    var eci = derSeq([
      derOid([1, 2, 156, 10197, 6, 1, 4, 2, 1]),
      derSeq([derOid([1, 2, 156, 10197, 1, 104])]),
      tlv(0x80, ct)
    ]);
    var enveloped = derSeq([derInt(1), derSet([recipient]), eci]);
    return tlv(0x30, concat(derOid([1, 2, 156, 10197, 6, 1, 4, 2, 3]), tlv(0xa0, enveloped)));
  }

  // ---------------------------------------------------------------- validation (mirrors loader.js / app.js)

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

  // ---------------------------------------------------------------- payload (same as NIA form wrapper's handleSubmit)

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
      rjjtfsdm: String(e.transport),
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
      rjsydm: String(e.purpose),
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

  // Reproduces the object NIA's form wrapper passes to /foreigner/entryCountry/save/v1 when the
  // user clicks "Confirm" on the last step (handleSubmit({sxqm, partnerInfos: []}) in app.pretty.js).
  function buildFinalPayload(cfg, t) {
    var fd = JSON.parse(JSON.stringify(buildFormData(cfg, t)));
    var w = fd.rjkadm || {};
    var q = String(fd.zhzzxzqhmc || '').split('/');
    if (q[0] && q[1] && q[0] === q[1]) q.shift();
    var P = {};
    Object.keys(fd).forEach(function (k) { P[k] = fd[k]; });
    P.sxqm = (t.signature && t.signature.png) || '';
    P.partnerInfos = [];
    P.rjkadm = w.value;
    P.rjkamc = w.text;
    P.rjtddm = w.value;
    P.sblxdm = SBLXDM;
    P.rjrq = String(fd.rjrq || '').replace(/-/g, '');
    P.zhzzxzqhmc = q.join('-');
    P.ryxx = {
      idType: fd.idType,
      idNumber: fd.idNumber,
      ywx: fd.ywx,
      ywm: fd.ywm,
      nation: fd.nation,
      sex: fd.sex,
      csd: fd.csd,
      email: fd.email,
      lrrgx: fd.lrrgx,
      sfmq: '1',
      photo: fd.photo,
      birthDate: String(fd.birthDate || '').replace(/-/g, ''),
      ywxm: fd.ywx + ' ' + fd.ywm,
      jwdh: fd.jwdh
    };
    // sblxdm is "11" (visa-free): the wrapper forces sfmq="1" and nulls all exit-route fields
    // when isChuJingInfo === "0".
    if (P.isChuJingInfo === '0') {
      ['jhcjcsdm', 'jhcjjtbc', 'jhcjcsmc', 'jhcjjtfsdm', 'jhcjkamc', 'jhcjrq', 'jhcjkadm', 'jhcjtdmc', 'jhcjtddm'].forEach(function (k) { P[k] = null; });
    }
    return P;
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
    add(p.rjjtfsdm === String(cfg.entry.transport), 'Способ въезда: ' + (TRANSPORT_LABELS[cfg.entry.transport] || cfg.entry.transport));
    var ec = entryCity(cfg.entry);
    add(p.rjcsdm === ec.code && p.rjcsmc === ec.name, 'Регион въезда: ' + ec.name + ' (' + ec.code + ')');
    add(p.rjkadm === cfg.entry.port.value && p.rjkamc === cfg.entry.port.text && p.rjtddm === cfg.entry.port.value, 'КПП въезда: ' + cfg.entry.port.text + ' (' + cfg.entry.port.value + ')');
    add(p.rjsydm === String(cfg.entry.purpose), 'Цель въезда: ' + (PURPOSE_LABELS[cfg.entry.purpose] || cfg.entry.purpose));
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

  // ---------------------------------------------------------------- signed HTTP requests

  var DEVICE_KEY = 'nia-arrival-device-id-v1';
  function deviceId() {
    var ls = (typeof window !== 'undefined' && root.localStorage) ? root.localStorage : null;
    try {
      var v = ls && ls.getItem(DEVICE_KEY);
      if (v && /^[A-Za-z0-9]{32}$/.test(v)) return v;
    } catch (e) { /* ignore */ }
    var id = randStr(32);
    try { if (ls) ls.setItem(DEVICE_KEY, id); } catch (e) { /* ignore */ }
    return id;
  }

  function request(path, dataObj) {
    var timestamp = Date.now();
    var nonce = randStr(16);
    var bodyObj = {};
    if (dataObj && Object.keys(dataObj).length) {
      bodyObj = { encryptData: base64FromBytes(encryptEnvelope(JSON.stringify(dataObj), CERT_PEM)) };
    }
    var dataStr = JSON.stringify(bodyObj);
    var toSign = 'appid=' + APPID + '&appkey=' + APPKEY + '&data=' + dataStr + '&nonce=' + nonce + '&timestamp=' + timestamp;
    var signature = md5Hex(toSign);
    var url = API_BASE + path + '?appid=' + APPID + '&timestamp=' + timestamp + '&nonce=' + nonce + '&signature=' + signature;
    var fetchFn = root.fetch || (typeof fetch !== 'undefined' ? fetch : null);
    if (!fetchFn) return Promise.reject(new Error('Браузер не поддерживает сетевые запросы (fetch)'));
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) { /* ignore */ } }, 30000) : null;
    var opts = {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Device-Id': deviceId() },
      body: dataStr
    };
    if (ctrl) opts.signal = ctrl.signal;
    return fetchFn(url, opts).then(function (res) {
      return res.text().then(function (text) {
        var json = null;
        try { json = JSON.parse(text); } catch (e) { /* ignore */ }
        if (!res.ok) {
          var httpErr = new Error('Сервер NIA вернул HTTP ' + res.status);
          httpErr.httpStatus = res.status;
          throw httpErr;
        }
        if (!json || typeof json !== 'object') throw new Error('Некорректный ответ сервера NIA');
        if (Number(json.code) !== 0) {
          var ne = new Error(json.message || json.enMessage || ('Код ошибки NIA ' + json.code));
          ne.code = json.code;
          ne.niaMessage = json.message || '';
          ne.enMessage = json.enMessage || '';
          throw ne;
        }
        return json.result;
      });
    }, function (err) {
      if (err && (err.name === 'AbortError' || err.code === 20)) throw new Error('Сервер NIA не ответил за 30 секунд. Проверьте интернет и попробуйте ещё раз.');
      throw new Error('Нет связи с NIA (app.nia.gov.cn): ' + (err && err.message ? err.message : err) + '. Проверьте интернет или блокировщик.');
    }).then(function (result) {
      if (timer) clearTimeout(timer);
      return result;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function lrrMdNumberThree(idType, nation, idNumber) {
    return md5Hex(String(idType || '14') + String(nation || 'RUS') + String(idNumber || ''));
  }

  // Sends /foreigner/entryCountry/save/v1. Resolves with {ywbh, lrrMdNumberThree, param, name, idNumber, email}.
  function saveApplication(cfg, t) {
    var payload;
    try {
      var configErrors = validateConfig(cfg);
      if (configErrors.length) {
        var ce = new Error('Данные не готовы к отправке: ' + configErrors.join('; '));
        ce.validationErrors = configErrors;
        return Promise.reject(ce);
      }
      payload = buildFinalPayload(cfg, t);
    } catch (e) {
      return Promise.reject(e);
    }
    var checks = checkPayload(payload, cfg, t);
    if (!checks.ok) {
      var e = new Error('Проверка перед отправкой не пройдена: ' + checks.failed.map(function (x) { return x.label; }).join('; '));
      e.checkFailed = checks.failed;
      return Promise.reject(e);
    }
    return request('/foreigner/entryCountry/save/v1', payload).then(function (result) {
      var ywbh = result && result.ywbh;
      if (ywbh == null || ywbh === '') {
        var e2 = new Error('NIA принял запрос, но не вернул номер заявки. Проверьте почту или сайт NIA — возможно, заявка уже создана.');
        e2.noYwbh = true;
        throw e2;
      }
      ywbh = String(ywbh);
      var md = lrrMdNumberThree(payload.idType, payload.nation, payload.idNumber);
      return {
        ywbh: ywbh,
        lrrMdNumberThree: md,
        param: { ywbh: ywbh, lrrMdNumberThree: md },
        name: payload.ryxx.ywxm,
        idNumber: payload.idNumber,
        email: payload.email
      };
    });
  }

  function getReceipt(param) {
    return request('/foreigner/entryCountry/receipt/v1', {
      ywbh: param.ywbh, lrrMdNumberThree: param.lrrMdNumberThree
    }).then(function (list) {
      if (!Array.isArray(list) || !list.length) throw new Error('NIA не вернул квитанцию по заявке ' + param.ywbh);
      return list;
    });
  }

  function downloadReceiptPdf(param) {
    return request('/foreigner/entryCountry/receiptDownloadLocal/v1', {
      ywbh: param.ywbh, lrrMdNumberThree: param.lrrMdNumberThree
    }).then(function (result) {
      if (!result || !result.base64File) throw new Error('NIA не вернул PDF-квитанцию');
      return result.base64File;
    });
  }

  function sendReceiptEmail(param, email) {
    return request('/foreigner/entryCountry/receiptSendEmail/v1', {
      ywbh: param.ywbh, lrrMdNumberThree: param.lrrMdNumberThree, email: email
    });
  }

  // Draws the receipt QR locally as a PNG data URL (same renderer as loader.js). The PNG can be
  // saved without spending NIA's 2-action download/email limit.
  function renderQrDataUrl(text, targetPx) {
    var lib = root.qrcode || (typeof qrcode !== 'undefined' ? qrcode : null);
    if (!lib) throw new Error('Не загружен генератор QR-кода (qrgen.js)');
    if (typeof document === 'undefined') throw new Error('QR-код можно нарисовать только в браузере');
    if (!text) throw new Error('NIA не вернул текст QR-кода');
    var qr = lib(0, 'M');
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
    if (!url || url.length < 200) throw new Error('Не удалось сформировать QR-код');
    return url;
  }

  var api = {
    API_BASE: API_BASE,
    CERT_PEM: CERT_PEM,
    buildFormData: buildFormData,
    buildFinalPayload: buildFinalPayload,
    checkPayload: checkPayload,
    summarizePayload: summarizePayload,
    validateConfig: validateConfig,
    validateTraveler: validateTraveler,
    request: request,
    saveApplication: saveApplication,
    getReceipt: getReceipt,
    downloadReceiptPdf: downloadReceiptPdf,
    sendReceiptEmail: sendReceiptEmail,
    renderQrDataUrl: renderQrDataUrl,
    lrrMdNumberThree: lrrMdNumberThree,
    md5Hex: md5Hex,
    encryptEnvelopeBase64: function (text) { return base64FromBytes(encryptEnvelope(text, CERT_PEM)); },
    parseCert: parseCert,
    byteLen: byteLen,
    b64Bytes: b64Bytes,
    fmtBytes: fmtBytes,
    fmtDateHuman: fmtDateHuman,
    isValidDate: isValidDate,
    TRANSPORT_LABELS: TRANSPORT_LABELS,
    PURPOSE_LABELS: PURPOSE_LABELS
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NiaApi = api;
})(typeof self !== 'undefined' ? self : (typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this)));

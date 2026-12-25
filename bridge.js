/* Top-level popup bridge on the GitHub Pages origin.
   Reads the config from this origin's localStorage and hands it to the NIA page (window.opener)
   using postMessage with an explicit targetOrigin. Nothing is sent anywhere else. */
(function () {
  'use strict';

  var NIA_ORIGIN = 'https://s.nia.gov.cn';
  var STORAGE_KEY = 'nia-arrival-config-v1';
  var nonce = '';
  var box = document.getElementById('box');
  var statusEl = document.getElementById('status');
  var hintEl = document.getElementById('hint');
  var closeBtn = document.getElementById('closeBtn');
  var originEl = document.getElementById('origin');

  try { nonce = new URLSearchParams(location.search).get('nonce') || ''; } catch (e) { nonce = ''; }
  if (originEl) originEl.textContent = location.host;
  closeBtn.addEventListener('click', function () { window.close(); });

  var readyTimer = null;
  var deadline = null;
  var sent = false;
  var done = false;

  function setState(kind, status, hint) {
    box.className = 'box' + (kind ? ' ' + kind : '');
    statusEl.textContent = status;
    if (typeof hint === 'string') hintEl.textContent = hint;
  }
  function fail(status, hint) {
    if (done) return;
    done = true;
    stopTimers();
    setState('err', status, hint || 'Закройте окно и нажмите закладку на странице NIA ещё раз.');
    closeBtn.hidden = false;
  }
  function succeed() {
    if (done) return;
    done = true;
    stopTimers();
    setState('ok', 'Данные переданы помощнику', 'Форму заполняет панель в правом нижнем углу страницы NIA. Окно закроется автоматически.');
    setTimeout(function () { if (!done) return; window.close(); }, 1100);
  }
  function stopTimers() {
    if (readyTimer) { clearInterval(readyTimer); readyTimer = null; }
    if (deadline) { clearTimeout(deadline); deadline = null; }
  }
  function post(msg) {
    msg.nonce = nonce;
    window.opener.postMessage(msg, NIA_ORIGIN);
  }

  if (!nonce) { fail('Некорректная ссылка', 'Закройте окно и нажмите закладку на странице NIA ещё раз.'); return; }
  if (!window.opener) { fail('Нет связи со страницей NIA', 'Откройте сайт s.nia.gov.cn, нажмите на нём закладку «Заполнить карту NIA» — окно должно открыться автоматически.'); return; }

  var config = null;
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) config = JSON.parse(raw);
  } catch (e) { config = null; }

  if (!config || typeof config !== 'object' || !Array.isArray(config.travelers)) {
    fail('В этом браузере нет сохранённых настроек', 'Откройте ' + location.origin + location.pathname.replace(/bridge\.html$/, '') + ' , заполните данные (или загрузите JSON), нажмите «Сохранить» и повторите.');
    return;
  }

  window.addEventListener('message', function (ev) {
    if (done) return;
    if (ev.origin !== NIA_ORIGIN) return;
    if (ev.source !== window.opener) return;
    var d = ev.data;
    if (!d || typeof d !== 'object' || d.nonce !== nonce) return;

    if (d.type === 'NIA_READY' && !sent) {
      sent = true;
      setState('', 'Передаём данные помощнику…', 'Окно закроется автоматически.');
      try { post({ type: 'NIA_CONFIG', config: config }); }
      catch (e) { fail('Не удалось передать данные', String(e && e.message ? e.message : e)); }
    } else if (d.type === 'NIA_ACK') {
      if (d.ok) succeed();
      else fail('Помощник не принял данные', d.error || 'Закройте окно и проверьте настройки.');
    }
  });

  function hello() {
    if (done || sent) return;
    try { post({ type: 'NIA_BRIDGE_READY' }); } catch (e) { /* opener closed */ }
  }
  hello();
  readyTimer = setInterval(hello, 250);
  deadline = setTimeout(function () {
    if (!done && !sent) fail('Страница NIA не ответила', 'Убедитесь, что открыта въездная карта на s.nia.gov.cn, закройте окно и нажмите закладку ещё раз.');
  }, 20000);

  window.addEventListener('pagehide', stopTimers);
})();

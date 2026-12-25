// ==UserScript==
// @name         NIA Arrival Card — помощник заполнения
// @namespace    https://thodprod.github.io/nia-arrival/
// @version      2.0.0
// @description  Заполняет и отправляет въездную карту КНР (s.nia.gov.cn) по сохранённым данным из помощника и показывает QR-код в панели. Один тап на телефоне, один клик на компьютере.
// @author       ThodProd
// @homepageURL  https://thodprod.github.io/nia-arrival/
// @supportURL   https://thodprod.github.io/nia-arrival/
// @updateURL    https://thodprod.github.io/nia-arrival/nia-arrival.user.js
// @downloadURL  https://thodprod.github.io/nia-arrival/nia-arrival.user.js
// @match        https://s.nia.gov.cn/ArrivalCardFillingPC/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==

/* Этот скрипт — тонкая обёртка: он только подключает loader.js с сайта помощника.
   Данные (паспорта, фото, подписи) хранятся в localStorage браузера на сайте помощника
   и передаются странице s.nia.gov.cn через bridge.html (postMessage с проверкой origin и nonce).
   Ничего, кроме официального сайта NIA, не отправляется. */
(function () {
  'use strict';
  if (window.__NIA_ARRIVAL__) return;

  var BASE = 'https://thodprod.github.io/nia-arrival/';
  var VERSION = '2.0.0';

  function inject() {
    if (window.__NIA_ARRIVAL__) return;
    var s = document.createElement('script');
    s.src = BASE + 'loader.js?um=1&v=' + encodeURIComponent(VERSION) + '&t=' + Date.now();
    s.onerror = function () {
      try {
        window.alert('Не удалось загрузить помощник NIA с сайта ' + BASE + ' — проверьте интернет-соединение и обновите страницу.');
      } catch (e) { /* ignore */ }
    };
    (document.head || document.documentElement).appendChild(s);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject, { once: true });
  else inject();
})();

/* ALCALSPARK · Navigation commune : menu mobile accessible.
   Sans dépendance. Sans ce script, le menu reste visible en ligne
   (la classe .js n'est posée que par le gabarit de navigation). */
(function () {
  'use strict';
  var nav = document.getElementById('u-nav');
  if (!nav) return;
  var burger = nav.querySelector('.u-nav__burger');
  var menu = document.getElementById('u-menu');
  if (!burger || !menu) return;

  var root = document.documentElement;
  var labels = { open: burger.getAttribute('aria-label') || 'Menu', close: null };
  var isFr = (root.lang || 'fr').toLowerCase().indexOf('fr') === 0;
  labels.open = isFr ? 'Ouvrir le menu' : 'Open menu';
  labels.close = isFr ? 'Fermer le menu' : 'Close menu';
  var mq = window.matchMedia('(max-width: 56rem)');

  function setOpen(open, returnFocus) {
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? labels.close : labels.open);
    menu.classList.toggle('is-open', open);
    root.classList.toggle('u-nav-open', open);
    if (!open && returnFocus) burger.focus();
  }

  burger.addEventListener('click', function () {
    setOpen(burger.getAttribute('aria-expanded') !== 'true', false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') setOpen(false, true);
  });

  menu.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a')) setOpen(false, false);
  });

  function onChange() { if (!mq.matches) setOpen(false, false); }
  if (mq.addEventListener) mq.addEventListener('change', onChange);
  else if (mq.addListener) mq.addListener(onChange);
})();

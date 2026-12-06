/* The Box Studios — app layer: service worker registration, install door,
   and light scroll animation (Animate On Scroll, IntersectionObserver).
   Additions only; no page content is changed. */
(function () {
  'use strict';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
    });
  }

  var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (standalone) return;

  var css = [
    '.box-app-door{margin:26px auto 6px;max-width:640px;padding:16px 18px;border:1px solid #d9d0b8;background:#080c17;color:#f6efdd;text-align:center;font-family:\'Jupiter Roman\',Georgia,serif}',
    '.box-app-door p{margin:0 0 10px;font-size:15px;line-height:1.5;color:#f6efdd}',
    '.box-app-door button{appearance:none;background:transparent;border:1px solid #d4af37;color:#e5c158;font:inherit;font-size:13px;letter-spacing:.22em;text-transform:uppercase;padding:10px 22px;cursor:pointer}',
    '.box-app-door button:hover{background:rgba(212,175,55,.12)}',
    '.box-app-door .how{display:none;margin:10px 0 0;font-size:14px;color:#cfc7ab}',
    '.box-app-door.open .how{display:block}',
    '[data-aos]{opacity:0;transform:translateY(16px);transition:opacity .7s ease,transform .7s ease}',
    '[data-aos].aos-in{opacity:1;transform:none}',
    '@media (prefers-reduced-motion: reduce){[data-aos]{opacity:1;transform:none;transition:none}}'
  ].join('\n');
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  /* ---- Install door: shown only after engagement, never on first paint. ---- */
  var deferredPrompt = null;
  var doorBuilt = false;
  var engaged = false;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    maybeBuild();
  });

  function markEngaged() {
    if (engaged) return;
    engaged = true;
    maybeBuild();
  }
  setTimeout(markEngaged, 30000);
  window.addEventListener('scroll', function () {
    var h = document.documentElement;
    if (h.scrollTop > (h.scrollHeight - h.clientHeight) * 0.4) markEngaged();
  }, { passive: true });

  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;

  function maybeBuild() {
    if (doorBuilt || !engaged) return;
    if (!deferredPrompt && !isIOS) return;
    doorBuilt = true;

    var door = document.createElement('div');
    door.className = 'box-app-door';
    door.innerHTML = '<p>Install the app &mdash; faster, offline, on your home screen.</p>';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Install the app';
    door.appendChild(btn);
    var how = document.createElement('p');
    how.className = 'how';
    how.textContent = 'On iPhone or iPad: tap the Share button in your browser, then tap \u201CAdd to Home Screen\u201D.';
    door.appendChild(how);

    btn.addEventListener('click', function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
      } else {
        door.classList.toggle('open');
      }
    });

    var footer = document.querySelector('footer');
    if (footer) footer.appendChild(door);
    else document.body.appendChild(door);
  }

  window.addEventListener('appinstalled', function () {
    var door = document.querySelector('.box-app-door');
    if (door) door.remove();
  });

  /* ---- Animate on scroll (light, content-first, reduced-motion safe). ---- */
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced && 'IntersectionObserver' in window) {
    var targets = document.querySelectorAll('main section, main article, section, article');
    var pending = [];
    targets.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.92 && r.height < window.innerHeight * 1.6) {
        el.setAttribute('data-aos', '');
        pending.push(el);
      }
    });
    if (pending.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('aos-in');
            io.unobserve(en.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
      pending.forEach(function (el) { io.observe(el); });
    }
  }
})();

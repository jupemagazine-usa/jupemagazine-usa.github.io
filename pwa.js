/* The Box Studios — app layer: service worker registration, install door,
   and light scroll animation (Animate On Scroll, IntersectionObserver).
   Additions only; no page content is changed.
   Install door: footer card on desktop; on mobile (<=768px) a floating
   button at the bottom of the screen with a dismiss control, and on iOS a
   small instruction sheet above the button. */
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
    '.box-app-float{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;font-family:\'Jupiter Roman\',Georgia,serif}',
    '.box-app-float .go{appearance:none;background:#080c17;border:1px solid #d4af37;color:#e5c158;font:inherit;font-size:13px;letter-spacing:.22em;text-transform:uppercase;padding:12px 20px;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.45)}',
    '.box-app-float .go:hover{background:rgba(212,175,55,.12)}',
    '.box-app-float .x{appearance:none;background:#080c17;border:1px solid #d4af37;border-left:none;color:#cfc7ab;font:inherit;font-size:16px;line-height:1;padding:0 13px;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.45)}',
    '.box-app-sheet{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(74px + env(safe-area-inset-bottom,0px));z-index:9999;width:min(92vw,420px);box-sizing:border-box;padding:14px 16px;border:1px solid #d9d0b8;background:#080c17;color:#f6efdd;text-align:center;font-family:\'Jupiter Roman\',Georgia,serif;font-size:14px;line-height:1.5;display:none;box-shadow:0 6px 24px rgba(0,0,0,.45)}',
    '.box-app-sheet.open{display:block}',
    '.box-app-sheet p{margin:0;color:#cfc7ab}',
    'body.box-float-on{padding-bottom:84px}',
    '@media (min-width:769px){.box-app-float,.box-app-sheet{display:none}}',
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
  var dismissed = false;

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

  function isMobile() {
    return window.matchMedia('(max-width: 768px)').matches;
  }

  function maybeBuild() {
    if (doorBuilt || dismissed || !engaged) return;
    if (!deferredPrompt && !isIOS) return;
    doorBuilt = true;

    if (isMobile()) { buildFloat(); return; }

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

  /* ---- Mobile: floating install button + iOS instruction sheet. ---- */
  function buildFloat() {
    var sheet = document.createElement('div');
    sheet.className = 'box-app-sheet';
    sheet.innerHTML = '<p>On iPhone or iPad: tap the Share button in your browser, then tap \u201CAdd to Home Screen\u201D.</p>';

    var wrap = document.createElement('div');
    wrap.className = 'box-app-float';
    var go = document.createElement('button');
    go.type = 'button';
    go.className = 'go';
    go.textContent = 'Install the app';
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'x';
    x.setAttribute('aria-label', 'Dismiss');
    x.textContent = '\u00D7';
    wrap.appendChild(go);
    wrap.appendChild(x);

    go.addEventListener('click', function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
      } else {
        sheet.classList.toggle('open');
      }
    });

    x.addEventListener('click', function () {
      dismissed = true;
      wrap.remove();
      sheet.remove();
      document.body.classList.remove('box-float-on');
    });

    document.body.appendChild(sheet);
    document.body.appendChild(wrap);
    document.body.classList.add('box-float-on');
  }

  window.addEventListener('appinstalled', function () {
    var door = document.querySelector('.box-app-door');
    if (door) door.remove();
    var fl = document.querySelector('.box-app-float');
    if (fl) fl.remove();
    var sh = document.querySelector('.box-app-sheet');
    if (sh) sh.remove();
    document.body.classList.remove('box-float-on');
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

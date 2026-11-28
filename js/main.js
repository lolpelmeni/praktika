/* ВекторХост — анимации и интерактив. Без зависимостей. */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
  }

  /* ---------- Доступность: размер шрифта и цветовая схема ---------- */
  function setGroup(attr, value) {
    root.setAttribute('data-' + attr, value);
    $$('[data-' + attr + '][aria-pressed]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-' + attr) === value ? 'true' : 'false');
    });
    store('vh-' + attr, value);
  }
  var savedSize = store('vh-size'), savedTheme = store('vh-theme');
  if (savedSize) setGroup('size', savedSize);
  if (savedTheme) setGroup('theme', savedTheme);
  $$('[data-size][aria-pressed]').forEach(function (b) {
    b.addEventListener('click', function () { setGroup('size', b.getAttribute('data-size')); });
  });
  $$('[data-theme][aria-pressed]').forEach(function (b) {
    b.addEventListener('click', function () { setGroup('theme', b.getAttribute('data-theme')); });
  });

  /* ---------- Мобильное меню ---------- */
  var burger = $('#burger'), menu = $('#menu');
  function closeMenu() {
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Открыть меню');
    menu.classList.remove('is-open');
  }
  burger.addEventListener('click', function () {
    var open = burger.getAttribute('aria-expanded') !== 'true';
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu.classList.toggle('is-open', open);
  });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('is-open')) { closeMenu(); burger.focus(); }
  });

  /* ---------- Прокрутка: индикатор, шапка, «наверх», активный пункт ---------- */
  var bar = $('#progress-bar'), header = $('#header'), totop = $('#totop'), ring = $('#totop-ring');
  var RING = 119.4, ticking = false;
  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0;
    bar.style.transform = 'scaleX(' + p + ')';
    ring.style.strokeDashoffset = String(RING * (1 - p));
    header.classList.toggle('is-scrolled', window.scrollY > 10);
    totop.classList.toggle('is-shown', window.scrollY > 600);
    updateNav();
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  totop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    launchRocket();
  });

  var links = $$('.header__nav a');
  var targets = links.map(function (a) { return $(a.getAttribute('href')); });
  function updateNav() {
    if (!targets) return;
    var line = window.innerHeight * 0.4, current = -1;
    targets.forEach(function (t, i) {
      if (t && t.getBoundingClientRect().top <= line) current = i;
    });
    var last = targets[current];
    if (last && last.getBoundingClientRect().bottom < line) current = -1;
    links.forEach(function (a, j) {
      a.classList.toggle('is-active', j === current);
      if (j === current) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
  }

  updateNav();

  /* ---------- Появление блоков при прокрутке ---------- */
  var revealEls = $$('.reveal-on-scroll');
  var stepsEl = $('#steps');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
    if (stepsEl) io.observe(stepsEl);
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    if (stepsEl) stepsEl.classList.add('is-visible');
  }

  /* ---------- Печатающийся заголовок ---------- */
  var word = $('#rotator-word');
  if (word && !reduce) {
    var words = ['сайтов', 'интернет-магазинов', 'блогов', 'стартапов', 'онлайн-проектов'];
    var wi = 0, ci = words[0].length, deleting = true;
    var tick = function () {
      var delay = deleting ? 45 : 95;
      if (deleting) {
        ci--;
        if (ci <= 0) { ci = 0; deleting = false; wi = (wi + 1) % words.length; delay = 250; }
      } else {
        ci++;
        if (ci >= words[wi].length) { ci = words[wi].length; deleting = true; delay = 1800; }
      }
      word.textContent = words[wi].slice(0, ci);
      setTimeout(tick, delay);
    };
    setTimeout(tick, 2200);
  }

  /* ---------- Параллакс иллюстрации за курсором ---------- */
  var heroArt = $('#hero-art');
  if (heroArt && !reduce && window.matchMedia('(pointer: fine)').matches) {
    var art = $('.hero-illustration', heroArt);
    var hero = $('.hero');
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      art.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5) * 24 + 'px');
      art.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5) * 18 + 'px');
    });
    hero.addEventListener('mouseleave', function () {
      art.style.setProperty('--px', '0px'); art.style.setProperty('--py', '0px');
    });
  }

  /* ---------- Подсветка карточек за курсором и наклон тарифов ---------- */
  $$('.spotlight-on-hover').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Волна (ripple) на кнопках ---------- */
  $$('.button').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) {
      if (reduce) return;
      var r = b.getBoundingClientRect(), size = Math.max(r.width, r.height);
      var s = document.createElement('span');
      s.className = 'button-ripple';
      s.style.width = s.style.height = size + 'px';
      s.style.left = (e.clientX - r.left - size / 2) + 'px';
      s.style.top = (e.clientY - r.top - size / 2) + 'px';
      b.appendChild(s);
      setTimeout(function () { s.remove(); }, 650);
    });
  });

  /* ---------- Тарифы: переключатель срока и счётчик цены ---------- */
  var priceEls = $$('[data-price]');
  var olds = $$('.price__old-amount');
  var units = $$('.price__period');
  function animateNumber(el, to) {
    var from = parseInt(el.textContent, 10) || 0;
    if (reduce) { el.textContent = to; return; }
    var t0 = performance.now(), dur = 600;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  /* Выбор тарифа: обводка переходит на карточку, по которой нажали */
  var planCards = $$('.plan');
  function selectPlan(card) {
    planCards.forEach(function (p) { p.classList.toggle('is-selected', p === card); });
  }
  planCards.forEach(function (card) {
    card.addEventListener('click', function () { selectPlan(card); });
    card.addEventListener('focusin', function () { selectPlan(card); });
  });
  $$('[data-period]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var year = btn.getAttribute('data-period') === 'year';
      $$('[data-period]').forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      priceEls.forEach(function (el) {
        var base = parseInt(el.getAttribute('data-price'), 10);
        animateNumber(el, year ? Math.round(base * 0.8) : base);
      });
      olds.forEach(function (o) { o.hidden = !year; });
      units.forEach(function (u) { u.textContent = year ? 'в месяц при оплате за 12 месяцев' : 'в месяц'; });
    });
  });

  /* ---------- FAQ: плавное раскрытие ---------- */
  $$('.faq details').forEach(function (d) {
    var summary = $('summary', d), body = $('.faq__answer', d), anim = null;
    summary.addEventListener('click', function (e) {
      if (reduce || !body.animate) return;
      e.preventDefault();
      if (anim) anim.cancel();
      if (!d.open) {
        d.open = true;
        var h = body.offsetHeight;
        anim = body.animate({ height: ['0px', h + 'px'], opacity: [0, 1] }, { duration: 350, easing: 'cubic-bezier(.2,.7,.2,1)' });
        anim.onfinish = anim.oncancel = function () { anim = null; };
      } else {
        var h2 = body.offsetHeight;
        anim = body.animate({ height: [h2 + 'px', '0px'], opacity: [1, 0] }, { duration: 280, easing: 'ease-in' });
        anim.onfinish = function () { d.open = false; anim = null; };
        anim.oncancel = function () { anim = null; };
      }
    });
  });

  /* ---------- Проверка домена (демо) ---------- */
  var domainBtn = $('#domain-btn'), domainInput = $('#domain'), domainStatus = $('#domain-status');
  function checkDomain() {
    var v = domainInput.value.trim().toLowerCase();
    domainStatus.classList.remove('is-ok');
    if (!/^[a-zа-я0-9-]+(\.[a-zа-я0-9-]+)*\.[a-zа-яё]{2,}$/i.test(v)) {
      domainInput.setAttribute('aria-invalid', 'true');
      domainInput.classList.remove('shake-animation'); void domainInput.offsetWidth; domainInput.classList.add('shake-animation');
      domainStatus.textContent = 'Введите домен целиком, например example.ru';
      domainInput.focus();
      return;
    }
    domainInput.removeAttribute('aria-invalid');
    domainBtn.classList.add('is-loading');
    domainBtn.disabled = true;
    domainStatus.textContent = 'Проверяем «' + v + '»…';
    setTimeout(function () {
      domainBtn.classList.remove('is-loading');
      domainBtn.disabled = false;
      domainStatus.textContent = 'Демо-режим: настоящая проверка не подключена, но «' + v + '» выглядит подходяще.';
      domainStatus.classList.add('is-ok');
    }, reduce ? 0 : 1100);
  }
  domainBtn.addEventListener('click', checkDomain);
  domainInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') checkDomain(); });
  domainInput.addEventListener('input', function () { domainInput.removeAttribute('aria-invalid'); });

  /* ---------- Форма заявки ---------- */
  var form = $('#lead-form'), formStatus = $('#form-status');

  /* Заказ тарифа: выбранный тариф попадает в форму, а после отправки заявки в личный кабинет */
  var cab = { user: null, applyPlan: null, openCabinet: null, openRegister: null };
  var chosen = null, prefilled = '', queued = null, cabAction = null;
  var planChip = $('#f-plan'), planChipText = $('#f-plan-text'), cabBtn = $('#f-cab-btn');
  function planLabel(p) {
    return '«' + p.name + '», ' + p.price + ' ₽ в месяц' + (p.period === 'year' ? ' при оплате за 12 месяцев' : '');
  }
  function setChosen(p) {
    chosen = p;
    planChip.hidden = !p;
    var msg = $('#f-msg');
    if (p) {
      planChipText.textContent = 'Выбранный тариф: ' + planLabel(p);
      var text = 'Хочу подключить тариф «' + p.name + '».';
      if (!msg.value.trim() || msg.value === prefilled) { msg.value = text; prefilled = text; }
    } else {
      if (msg.value === prefilled) msg.value = '';
      prefilled = '';
    }
  }
  $('#f-plan-clear').addEventListener('click', function () { setChosen(null); $('#f-name').focus({ preventScroll: true }); });
  cabBtn.addEventListener('click', function () { if (cabAction) cabAction(); });
  $$('.plan .button').forEach(function (link) {
    link.addEventListener('click', function () {
      var card = link.closest('.plan');
      var base = parseInt($('[data-price]', card).getAttribute('data-price'), 10);
      var pressed = $('[data-period][aria-pressed="true"]');
      var period = pressed && pressed.getAttribute('data-period') === 'year' ? 'year' : 'month';
      setChosen({ name: $('h3', card).textContent.trim(), price: period === 'year' ? Math.round(base * 0.8) : base, period: period });
      cabBtn.hidden = true;
      if (cab.user) {
        if (!$('#f-name').value.trim()) $('#f-name').value = cab.user.name;
        if (!$('#f-mail').value.trim()) $('#f-mail').value = cab.user.mail;
      }
    });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = [];
    var name = $('#f-name'), mail = $('#f-mail'), consent = $('#f-consent');
    [name, mail].forEach(function (f) { f.removeAttribute('aria-invalid'); });
    if (!name.value.trim()) bad.push(name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.value.trim())) bad.push(mail);
    if (!consent.checked) bad.push(consent);
    if (bad.length) {
      bad.forEach(function (f) {
        f.setAttribute('aria-invalid', 'true');
        f.classList.remove('shake-animation'); void f.offsetWidth; f.classList.add('shake-animation');
      });
      formStatus.textContent = !consent.checked && bad.length === 1
        ? 'Подтвердите согласие на обработку персональных данных.'
        : 'Проверьте поля: укажите имя и корректную электронную почту.';
      bad[0].focus();
      return;
    }
    var note = '', done = chosen;
    cabBtn.hidden = true; cabAction = null;
    if (done) {
      if (cab.user && cab.applyPlan) {
        cab.applyPlan(done);
        note = ' Тариф «' + done.name + '» добавлен в ваш личный кабинет.';
        cabBtn.textContent = 'Открыть личный кабинет'; cabAction = function () { cab.openCabinet(); };
      } else {
        queued = done;
        note = ' Зарегистрируйтесь, и тариф «' + done.name + '» появится в личном кабинете.';
        cabBtn.textContent = 'Зарегистрироваться'; cabAction = function () { cab.openRegister(); };
      }
      cabBtn.hidden = false;
    }
    formStatus.textContent = 'Спасибо! Демо-режим: данные никуда не отправлены.' + note;
    form.reset();
    setChosen(null);
    confetti();
    launchRocket();
  });

  /* ---------- Конфетти ---------- */
  var canvas = $('#confetti'), ctx = canvas.getContext('2d'), parts = [], raf = 0;
  function fit() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
  window.addEventListener('resize', fit); fit();
  function confetti(rect) {
    if (reduce) return;
    var r = rect || form.getBoundingClientRect();
    var colors = ['#7DB8FF', '#0A55D1', '#5FD3A6', '#FFD166', '#FF7A90'];
    for (var i = 0; i < 120; i++) {
      parts.push({
        x: r.left + r.width / 2, y: r.top + r.height / 2,
        vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4,
        w: 6 + Math.random() * 6, h: 4 + Math.random() * 5,
        rot: Math.random() * 6, vr: (Math.random() - .5) * .4,
        c: colors[(Math.random() * colors.length) | 0], life: 0
      });
    }
    if (!raf) raf = requestAnimationFrame(loop);
  }
  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    parts = parts.filter(function (p) { return p.life < 140 && p.y < canvas.height + 40; });
    parts.forEach(function (p) {
      p.life++; p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, 1 - p.life / 140);
      ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    });
    raf = parts.length ? requestAnimationFrame(loop) : 0;
    if (!parts.length) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  /* ---------- Ракета ---------- */
  var rocket = $('#rocket');
  function launchRocket() {
    if (reduce || rocket.classList.contains('is-flying')) return;
    rocket.classList.add('is-flying');
    setTimeout(function () { rocket.classList.remove('is-flying'); }, 2300);
  }

  /* ---------- Регистрация и личный кабинет (демо) ---------- */
  (function auth() {
    var btn = $('#auth-btn'), reg = $('#reg-modal'), acc = $('#acc-modal');
    if (!btn || !reg || !acc || typeof reg.showModal !== 'function') return;
    var live = $('#auth-live'), user = null, openerBtn = null, news = false;
    function setUser(u) { user = u; cab.user = u; }

    function readUser() {
      try {
        var u = JSON.parse(localStorage.getItem('vh-user') || 'null');
        if (u && typeof u.name === 'string' && typeof u.mail === 'string') {
          if (u.plan && !(typeof u.plan.name === 'string' && typeof u.plan.price === 'number')) delete u.plan;
          return u;
        }
      } catch (e) {}
      return null;
    }
    function writeUser(u) {
      try { if (u) localStorage.setItem('vh-user', JSON.stringify(u)); else localStorage.removeItem('vh-user'); } catch (e) {}
    }

    function bind(dlg) {
      var closing = false;
      function close() {
        if (!dlg.open || closing) return;
        if (reduce) { dlg.close(); return; }
        closing = true; dlg.classList.add('is-closing');
        setTimeout(function () { closing = false; dlg.classList.remove('is-closing'); dlg.close(); }, 190);
      }
      dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
      dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
      dlg.addEventListener('close', function () { root.classList.remove('modal-open'); if (openerBtn && openerBtn.focus) openerBtn.focus(); });
      $$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', close); });
      return { open: function () { dlg.classList.remove('is-closing'); root.classList.add('modal-open'); dlg.showModal(); dlg.scrollTop = 0; }, close: close };
    }
    var regD = bind(reg), accD = bind(acc);

    function render(animate) {
      if (user) {
        btn.className = 'button button--outline' + (news ? ' has-notification-dot' : '');
        btn.innerHTML = '';
        var av = document.createElement('span'); av.className = 'user-avatar'; av.setAttribute('aria-hidden', 'true');
        av.textContent = (user.name.trim().charAt(0) || '?').toUpperCase();
        btn.appendChild(av); btn.appendChild(document.createTextNode('Личный кабинет'));
      } else {
        btn.className = 'button button--primary';
        btn.textContent = 'Зарегистрироваться';
      }
      if (animate && !reduce) { btn.classList.add('is-swapped'); setTimeout(function () { btn.classList.remove('is-swapped'); }, 500); }
    }

    btn.addEventListener('click', function () {
      openerBtn = btn;
      if (user) openCabinet(); else regD.open();
    });

    function fillCabinet() {
      var pl = user.plan;
      $('#acc-hello').textContent = 'Здравствуйте, ' + user.name + '!';
      $('#acc-mail').textContent = user.mail;
      $('#acc-plan-info').textContent = pl
        ? pl.name + ', ' + pl.price + ' ₽ в месяц' + (pl.period === 'year' ? ' при оплате за 12 месяцев' : '') + ' · заявка принята, менеджер свяжется с вами'
        : 'не выбран';
      $('#acc-plan').textContent = pl ? 'Сменить тариф' : 'Выбрать тариф';
    }
    function openCabinet() {
      if (!user) return;
      news = false; render(false);
      fillCabinet(); accD.open();
    }
    cab.openCabinet = function () { openerBtn = cabBtn; openCabinet(); };
    cab.openRegister = function () { openerBtn = cabBtn; regD.open(); };
    cab.applyPlan = function (p) {
      if (!user) return;
      user.plan = { name: p.name, price: p.price, period: p.period };
      writeUser(user);
      news = true; render(true);
      live.textContent = 'Тариф «' + p.name + '» добавлен в личный кабинет.';
    };

    var form = $('#reg-form'), status = $('#reg-status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#reg-name'), mail = $('#reg-mail'), pass = $('#reg-pass'), ok = $('#reg-consent'), bad = [];
      [name, mail, pass].forEach(function (f) { f.removeAttribute('aria-invalid'); });
      if (!name.value.trim()) bad.push(name);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail.value.trim())) bad.push(mail);
      if (pass.value.length < 8) bad.push(pass);
      if (!ok.checked) bad.push(ok);
      if (bad.length) {
        bad.forEach(function (f) { f.setAttribute('aria-invalid', 'true'); f.classList.remove('shake-animation'); void f.offsetWidth; f.classList.add('shake-animation'); });
        status.textContent = bad[0] === name ? 'Укажите имя.'
          : bad[0] === mail ? 'Проверьте электронную почту: она должна быть вида name@example.ru.'
          : bad[0] === pass ? 'Пароль должен быть не короче 8 символов.'
          : 'Подтвердите согласие на обработку персональных данных.';
        bad[0].focus();
        return;
      }
      setUser({ name: name.value.trim().slice(0, 60), mail: mail.value.trim().slice(0, 120) });
      writeUser(user);
      form.reset(); status.textContent = '';
      openerBtn = btn;
      regD.close();
      setTimeout(function () {
        render(true);
        live.textContent = 'Регистрация выполнена. Теперь в шапке доступен личный кабинет.';
        confetti(btn.getBoundingClientRect());
        if (queued) {
          var q = queued; queued = null;
          cab.applyPlan(q);
          cabBtn.hidden = true;
          formStatus.textContent = 'Тариф «' + q.name + '» добавлен в ваш личный кабинет.';
        }
      }, reduce ? 0 : 200);
    });

    $('#acc-plan').addEventListener('click', function () {
      openerBtn = null; accD.close();
      setTimeout(function () { var t = $('#plans'); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }, reduce ? 0 : 200);
    });
    $('#acc-logout').addEventListener('click', function () {
      setUser(null); news = false; writeUser(null); openerBtn = btn; accD.close();
      setTimeout(function () { render(true); live.textContent = 'Вы вышли из личного кабинета.'; }, reduce ? 0 : 200);
    });

    setUser(readUser());
    render(false);
  })();

  /* ---------- Модальное окно услуги ---------- */
  (function modal() {
    var dlg = $('#svc-modal');
    if (!dlg || typeof dlg.showModal !== 'function') return;
    var DATA = {
      vps: { title: 'VPS и VDS',
        lead: 'Виртуальный сервер со своей операционной системой и полным доступом. Подходит магазинам, приложениям и сервисам, которым тесно на виртуальном хостинге.',
        list: ['Полный root-доступ и своя ОС', 'Выделенные ресурсы процессора и памяти', 'NVMe-диски и канал до 1 Гбит/с', 'Запуск за несколько минут', 'Снимки состояния и резервные копии'],
        price: 'от 590 ₽ в месяц' },
      dedic: { title: 'Выделенные серверы',
        lead: 'Физический сервер целиком в вашем распоряжении. Выбор для высоконагруженных проектов, баз данных и сервисов с особыми требованиями к скорости.',
        list: ['Весь сервер только для вас', 'Конфигурация процессора и памяти под задачу', 'Дисковые массивы RAID на NVMe', 'Защита от DDoS-атак в базовом составе', 'Круглосуточный мониторинг и замена оборудования'],
        price: 'от 7 900 ₽ в месяц' },
      domains: { title: 'Регистрация доменов',
        lead: 'Зарегистрируем домен в популярных зонах, включая .ru и .рф, и подключим его к вашему тарифу.',
        list: ['Проверка доступности за пару секунд', 'Автоматическое продление', 'Управление DNS в личном кабинете', 'Защита данных владельца', 'Помощь с переносом домена от другого регистратора'],
        price: 'от 199 ₽ в год' },
      ssl: { title: 'SSL-сертификаты',
        lead: 'Шифруют данные посетителей и показывают, что сайту можно доверять. Бесплатный сертификат входит во все тарифы хостинга, расширенные нужны компаниям и магазинам.',
        list: ['Бесплатный сертификат для базовой защиты', 'Сертификаты с проверкой организации', 'Wildcard для всех поддоменов', 'Автоматическая установка', 'Продление без вашего участия'],
        price: 'бесплатно в составе тарифов, расширенные от 1 990 ₽ в год' }
    };
    var opener = null, current = null, closing = false;

    function open(key, from) {
      var d = DATA[key]; if (!d) return;
      current = d; opener = from;
      $('#svc-title').textContent = d.title;
      $('#svc-lead').textContent = d.lead;
      $('#svc-price').textContent = d.price;
      var ul = $('#svc-list'); ul.innerHTML = '';
      d.list.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
      dlg.classList.remove('is-closing');
      root.classList.add('modal-open');
      dlg.showModal();
      dlg.scrollTop = 0;
    }
    function close() {
      if (!dlg.open || closing) return;
      if (reduce) { dlg.close(); return; }
      closing = true;
      dlg.classList.add('is-closing');
      setTimeout(function () { closing = false; dlg.classList.remove('is-closing'); dlg.close(); }, 190);
    }
    dlg.addEventListener('close', function () {
      root.classList.remove('modal-open');
      if (opener && opener.focus) opener.focus();
    });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    $('#svc-close').addEventListener('click', close);
    $('#svc-cancel').addEventListener('click', close);
    $$('[data-service]').forEach(function (b) {
      b.addEventListener('click', function () { open(b.getAttribute('data-service'), b); });
    });
    $('#svc-cta').addEventListener('click', function () {
      var title = current ? current.title : '';
      opener = null;
      close();
      var msg = $('#f-msg');
      if (msg && title && !msg.value.trim()) msg.value = 'Интересует: ' + title + '.';
      setTimeout(function () {
        var target = $('#contacts');
        if (target) target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        setTimeout(function () { var n = $('#f-name'); if (n) n.focus({ preventScroll: true }); }, reduce ? 0 : 500);
      }, reduce ? 0 : 200);
    });
  })();

  /* ---------- Стенд защиты: симуляция трафика и DDoS-атаки ---------- */
  (function lab() {
    var cv = $('#lab-canvas');
    if (!cv || !cv.getContext) return;
    var c = cv.getContext('2d');
    var slider = $('#lab-visitors'), vOut = $('#lab-visitors-out'), sw = $('#lab-shield'), atkBtn = $('#lab-attack');
    var st = $('#lab-status'), elServed = $('#lab-served'), elBlocked = $('#lab-blocked');
    var elLoad = $('#lab-load'), elWord = $('#lab-load-word'), meter = $('#lab-meter'), fill = $('#lab-meter-fill');
    var recName = $('#lab-rec-name'), recBtn = $('#lab-rec-btn');
    var RED = '#FF6B7A', ATTACK_MS = 7000, ATTACK_RATE = 80;

    var W = 0, H = 0, shield = true, attackLeft = 0, served = 0, blocked = 0, attackBlocked = 0;
    var load = 0, down = false, flash = 0, parts = [], sparks = [], accL = 0, accA = 0, domT = 0;
    var last = 0, raf = 0, running = false, visible = false, shake = 0, col = {}, resetTimer = 0;

    function visitors() {
      var n = 100 * Math.pow(10, 3 * (+slider.value) / 100);
      return Number(n.toPrecision(2));
    }
    function legitRate() { return 3 + 17 * (+slider.value) / 100; }
    function fmt(n) { return Math.round(n).toLocaleString('ru-RU'); }

    function readColors() {
      var s = getComputedStyle(document.documentElement);
      function g(n, d) { return (s.getPropertyValue(n) || d).trim() || d; }
      col = { panel: g('--hero-panel', '#162B52'), line: g('--hero-line', '#34508A'), acc: g('--hero-accent', '#7DB8FF'),
              text: g('--on-hero', '#fff'), muted: g('--hero-muted', '#C7D2E8'), onAcc: g('--on-hero-accent', '#0E1D3A') };
    }
    function fit() {
      var r = cv.getBoundingClientRect();
      if (!r.width) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!running) draw();
    }

    /* геометрия сцены */
    function G() {
      return { srcX: W * 0.1, shX: W * 0.5, sx: W * 0.78, sw: W * 0.16, sy: H * 0.16, sh: H * 0.68, k: W / 720 };
    }

    function spawn(type) {
      var g = G(), y0 = H * (0.14 + Math.random() * 0.72);
      var ty = g.sy + g.sh * (0.12 + Math.random() * 0.76);
      var dx = g.sx - g.srcX, dy = ty - y0, len = Math.sqrt(dx * dx + dy * dy);
      var sp = (type === 'a' ? 0.75 : 0.5) * W * (0.9 + Math.random() * 0.2);
      parts.push({ t: type, x: g.srcX, y: y0, vx: dx / len * sp, vy: dy / len * sp, passed: false });
    }
    function burst(x, y) {
      for (var i = 0; i < 7; i++) {
        var a = Math.PI * (0.6 + Math.random() * 0.8) * (Math.random() < .5 ? 1 : -1) + Math.PI;
        var v = 60 + Math.random() * 120;
        sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 });
      }
    }

    function say(t) { st.textContent = t; }

    function finishAttack() {
      attackLeft = 0;
      atkBtn.disabled = false;
      atkBtn.textContent = 'Запустить DDoS-атаку';
      if (shield) say('Атака отражена: заблокировано ' + fmt(attackBlocked) + ' запросов, сайт работал в штатном режиме.');
      else say('Атака закончилась, но без защиты сервер был перегружен и недоступен посетителям. Включите защиту и повторите.');
    }

    function step(dt) {
      var g = G();
      accL += legitRate() * dt;
      while (accL >= 1) { accL -= 1; spawn('l'); }
      if (attackLeft > 0) {
        attackLeft -= dt * 1000;
        accA += ATTACK_RATE * dt;
        while (accA >= 1) { accA -= 1; spawn('a'); }
        if (attackLeft <= 0) finishAttack();
      }
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (!p.passed && p.x >= g.shX) {
          p.passed = true;
          if (p.t === 'a' && shield) {
            blocked++; attackBlocked++; flash = 1; burst(g.shX, p.y);
            parts.splice(i, 1); continue;
          }
        }
        if (p.x >= g.sx) {
          if (p.t === 'l' && !down) served++;
          parts.splice(i, 1);
        }
      }
      for (var j = sparks.length - 1; j >= 0; j--) {
        var s = sparks[j];
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * 2.4;
        if (s.life <= 0) sparks.splice(j, 1);
      }
      var target = legitRate() / 20 * 30;
      if (attackLeft > 0) target += shield ? 6 : 100;
      target = Math.min(100, target);
      load += (target - load) * Math.min(1, dt * 3);
      if (!down && load >= 96) { down = true; say('Сервер перегружен и недоступен посетителям. Включите защиту.'); }
      else if (down && load < 80) down = false;
      flash = Math.max(0, flash - dt * 3);
      shake = down ? 1 : Math.max(0, shake - dt * 4);
      domT += dt;
      if (domT > 0.12) { domT = 0; updateDom(); }
    }

    function updateDom() {
      elServed.textContent = fmt(served);
      elBlocked.textContent = fmt(blocked);
      var l = Math.round(load);
      elLoad.textContent = l;
      var state = down ? 'crit' : l >= 60 ? 'warn' : 'ok';
      elWord.textContent = down ? 'перегрузка' : state === 'warn' ? 'высокая' : 'норма';
      fill.style.width = l + '%';
      meter.className = 'load-meter' + (state === 'ok' ? '' : ' is-' + state);
      meter.setAttribute('aria-valuenow', String(l));
      meter.setAttribute('aria-valuetext', l + ' %, ' + elWord.textContent);
    }

    function draw() {
      if (!W) return;
      var g = G(), k = g.k;
      c.clearRect(0, 0, W, H);
      c.textBaseline = 'middle';
      c.font = '600 ' + Math.max(11, 13 * k) + 'px "Golos Text", system-ui, sans-serif';

      /* источники */
      c.textAlign = 'center';
      for (var i = 0; i < 5; i++) {
        var y = H * (0.2 + i * 0.15);
        c.beginPath(); c.arc(g.srcX - 24 * k, y, 6 * k, 0, 6.3); c.fillStyle = col.line; c.fill();
      }
      c.fillStyle = col.muted; c.fillText('Интернет', g.srcX - 24 * k, H * 0.95);

      /* щит */
      c.save();
      c.beginPath();
      c.moveTo(g.shX, H * 0.08);
      c.quadraticCurveTo(g.shX + W * 0.07, H * 0.5, g.shX, H * 0.92);
      if (shield) {
        c.strokeStyle = col.acc; c.lineWidth = (4 + flash * 4) * k;
        c.shadowColor = col.acc; c.shadowBlur = (10 + flash * 26) * k;
      } else {
        c.strokeStyle = col.line; c.lineWidth = 3 * k; c.setLineDash([6 * k, 8 * k]);
      }
      c.lineCap = 'round'; c.stroke();
      c.restore();
      c.fillStyle = shield ? col.acc : col.muted;
      c.textAlign = 'center';
      c.fillText(shield ? 'Защита' : 'Защита выкл.', g.shX + W * 0.03, H * 0.04);

      /* сервер */
      var ox = shake ? (Math.random() - .5) * 6 * k : 0;
      var x = g.sx + ox, y0 = g.sy;
      c.fillStyle = col.panel; c.strokeStyle = down ? RED : col.line; c.lineWidth = 2 * k;
      rr(x, y0, g.sw, g.sh, 14 * k); c.fill(); c.stroke();
      var ledCol = down ? RED : load >= 60 ? '#FFD166' : '#5FD3A6';
      for (var n = 0; n < 3; n++) {
        var sy = y0 + g.sh * (0.08 + n * 0.3), sh = g.sh * 0.24;
        c.fillStyle = col.line; rr(x + g.sw * 0.12, sy, g.sw * 0.76, sh, 8 * k); c.fill();
        var on = !down || ((performance.now() / 180 + n) | 0) % 2 === 0;
        c.beginPath(); c.arc(x + g.sw * 0.28, sy + sh / 2, 5 * k, 0, 6.3);
        c.fillStyle = on ? ledCol : col.panel; c.fill();
        var lw = (g.sw * 0.34) * Math.max(0.12, (100 - (down ? 100 : load)) / 100 * 0.6 + 0.4);
        c.fillStyle = col.muted; c.globalAlpha = .5; rr(x + g.sw * 0.42, sy + sh / 2 - 2.5 * k, lw, 5 * k, 2.5 * k); c.fill(); c.globalAlpha = 1;
      }
      c.fillStyle = down ? RED : col.muted; c.textAlign = 'center';
      c.fillText(down ? 'Недоступен' : 'Ваш сайт', x + g.sw / 2, g.sy + g.sh + H * 0.06);

      /* частицы */
      for (var q = 0; q < parts.length; q++) {
        var p = parts[q];
        if (p.t === 'l') {
          c.beginPath(); c.arc(p.x, p.y, 3.4 * k, 0, 6.3); c.fillStyle = col.acc; c.fill();
        } else {
          c.save(); c.translate(p.x, p.y); c.rotate(.785); c.fillStyle = RED;
          c.fillRect(-3.4 * k, -3.4 * k, 6.8 * k, 6.8 * k); c.restore();
        }
      }
      for (var m = 0; m < sparks.length; m++) {
        var s = sparks[m];
        c.globalAlpha = Math.max(0, s.life); c.fillStyle = RED;
        c.fillRect(s.x - 1.5 * k, s.y - 1.5 * k, 3 * k, 3 * k);
      }
      c.globalAlpha = 1;
    }
    function rr(x, y, w, h, r) {
      c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    }

    function frame(t) {
      if (!running) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
      step(dt); draw();
      raf = requestAnimationFrame(frame);
    }
    function start() { if (running || reduce) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }

    /* рекомендация тарифа */
    function updateRec() {
      var v = visitors(), id, name;
      if (v < 3000) { id = 'plan-start'; name = 'Старт'; }
      else if (v < 25000) { id = 'plan-business'; name = 'Бизнес'; }
      else { id = 'plan-pro'; name = 'Профи'; }
      recName.textContent = name;
      recBtn.setAttribute('href', '#' + id);
      recBtn.setAttribute('aria-label', 'Посмотреть тариф «' + name + '»');
      vOut.textContent = fmt(v);
      slider.setAttribute('aria-valuetext', fmt(v) + ' посетителей в сутки');
    }
    slider.addEventListener('input', function () { updateRec(); if (reduce) { load = Math.min(100, legitRate() / 20 * 30); updateDom(); draw(); } });
    recBtn.addEventListener('click', function () {
      var target = $(recBtn.getAttribute('href'));
      if (!target) return;
      selectPlan(target);
      target.classList.remove('is-highlighted'); void target.offsetWidth; target.classList.add('is-highlighted');
      setTimeout(function () { target.classList.remove('is-highlighted'); }, 1900);
    });

    sw.addEventListener('click', function () {
      shield = !shield;
      sw.setAttribute('aria-checked', String(shield));
      $('.toggle-switch__text', sw).textContent = shield ? 'Защита включена' : 'Защита выключена';
      if (shield) { if (down) say('Защита включена, сервер восстанавливается.'); else say('Защита включена. Сервер работает в штатном режиме.'); }
      else say('Защита выключена. Запустите атаку, чтобы увидеть последствия.');
      if (reduce) draw();
    });

    atkBtn.addEventListener('click', function () {
      if (atkBtn.disabled) return;
      attackBlocked = 0;
      if (reduce) {
        /* без анимации: сразу показываем итог и возвращаем стенд в исходное состояние */
        atkBtn.disabled = true;
        if (shield) { blocked += 5600; say('Атака отражена: заблокировано 5 600 запросов, сайт работал в штатном режиме.'); load = 8; down = false; }
        else { say('Без защиты сервер перегружен и недоступен посетителям.'); load = 100; down = true; }
        updateDom(); draw();
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () { load = Math.min(100, legitRate() / 20 * 30); down = false; updateDom(); draw(); atkBtn.disabled = false; }, 3000);
        return;
      }
      attackLeft = ATTACK_MS;
      atkBtn.disabled = true;
      atkBtn.textContent = 'Атака идёт…';
      say(shield ? 'Атака началась: около 80 запросов в секунду. Щит отражает её.' : 'Атака началась без защиты: запросы идут прямо на сервер.');
    });

    readColors();
    new MutationObserver(function () { readColors(); if (!running) draw(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(cv); else window.addEventListener('resize', fit);
    updateRec(); updateDom(); fit();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); }, { threshold: 0.1 }).observe(cv);
    } else start();
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (visible) start(); });
  })();

  /* Пасхалка: 5 быстрых кликов по логотипу запускают ракету и конфетти */
  var logoClicks = 0, logoTimer;
  $('#logo').addEventListener('click', function () {
    logoClicks++;
    clearTimeout(logoTimer);
    logoTimer = setTimeout(function () { logoClicks = 0; }, 800);
    if (logoClicks >= 5) {
      logoClicks = 0;
      launchRocket();
      confetti($('#logo').getBoundingClientRect());
    }
  });
})();

/* Sacred Men — «Грех уныния»: движок слайдов и интерактив */
(() => {
  'use strict';

  const slides = [...document.querySelectorAll('.slide')];
  const total = slides.length;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const bar = $('.progress__bar');
  const counter = $('#counter');
  const dotsWrap = $('#dots');
  const prevBtn = $('#prevBtn');
  const nextBtn = $('#nextBtn');
  const menu = $('#menu');
  const menuList = $('#menuList');
  const menuBtn = $('#menuBtn');

  let current = -1;
  let lockUntil = 0;

  /* ---------- Подготовка разметки ---------- */
  // порядковые задержки появления
  slides.forEach(slide => $$('.r', slide).forEach((el, i) => el.style.setProperty('--i', i)));

  // заголовок по буквам
  $$('.split-letters').forEach(el => {
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-label', text);
    [...text].forEach((ch, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--c', i);
      s.textContent = ch === ' ' ? '\u00A0' : ch;
      el.appendChild(s);
    });
  });

  // точки и оглавление
  slides.forEach((slide, i) => {
    const title = slide.dataset.title || `Слайд ${i + 1}`;
    const d = document.createElement('button');
    d.className = 'dot';
    d.setAttribute('aria-label', `${i + 1}. ${title}`);
    d.title = title;
    d.addEventListener('click', () => go(i));
    dotsWrap.appendChild(d);

    const li = document.createElement('li');
    const b = document.createElement('button');
    b.innerHTML = `<span>${i + 1}</span>${title}`;
    b.addEventListener('click', () => { closeMenu(); go(i); });
    li.appendChild(b);
    menuList.appendChild(li);
  });
  const dots = $$('.dot', dotsWrap);
  const menuItems = $$('button', menuList);

  /* ---------- Переход ---------- */
  function go(n, opts = {}) {
    n = Math.max(0, Math.min(total - 1, n));
    if (n === current) return;
    const prev = current;
    current = n;
    lockUntil = Date.now() + 750;

    slides.forEach((s, i) => {
      const active = i === n;
      s.classList.toggle('is-active', active);
      s.classList.toggle('is-past', i < n);
      s.setAttribute('aria-hidden', String(!active));
      s.inert = !active;
    });
    const inner = $('.slide__inner', slides[n]);
    inner.scrollTop = 0;
    checkTall(inner);

    bar.style.width = `${((n + 1) / total) * 100}%`;
    counter.textContent = `${n + 1} / ${total}`;
    dots.forEach((d, i) => d.classList.toggle('is-on', i === n));
    menuItems.forEach((b, i) => b.classList.toggle('is-on', i === n));
    prevBtn.disabled = n === 0;
    nextBtn.disabled = n === total - 1;

    if (!opts.noHash) history.replaceState(null, '', `#${n + 1}`);
    if (prev !== -1) onLeave(slides[prev]);
    onEnter(slides[n]);
  }
  const next = () => go(current + 1);
  const prev = () => go(current - 1);

  // если контент выше экрана — выравниваем по верху, чтобы можно было прокрутить
  function checkTall(inner) {
    inner.classList.remove('is-tall');
    if (inner.scrollHeight > inner.clientHeight + 4) inner.classList.add('is-tall');
  }
  window.addEventListener('resize', () => {
    if (current >= 0) checkTall($('.slide__inner', slides[current]));
  });

  /* ---------- Управление ---------- */
  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  $$('[data-go]').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.go;
    v === 'next' ? next() : go(parseInt(v, 10));
  }));

  document.addEventListener('keydown', e => {
    if (menu.classList.contains('is-open')) { if (e.key === 'Escape') closeMenu(); return; }
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'textarea'].includes(tag) && e.key === ' ') return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': next(); e.preventDefault(); break;
      case ' ':
        if (tag === 'button' || tag === 'label') return;
        next(); e.preventDefault(); break;
      case 'ArrowLeft': case 'PageUp': prev(); e.preventDefault(); break;
      case 'Home': go(0); break;
      case 'End': go(total - 1); break;
      case 'f': case 'F': case 'а': case 'А': toggleFs(); break;
      case 'm': case 'M': case 'ь': case 'Ь': openMenu(); break;
    }
  });

  // колесо мыши: листаем, только если слайд не прокручивается дальше
  let wheelAcc = 0, wheelTimer;
  window.addEventListener('wheel', e => {
    if (menu.classList.contains('is-open')) return;
    const inner = $('.slide__inner', slides[current]);
    const dy = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    const canDown = inner.scrollTop + inner.clientHeight < inner.scrollHeight - 2;
    const canUp = inner.scrollTop > 2;
    if ((dy > 0 && canDown) || (dy < 0 && canUp)) { wheelAcc = 0; return; }
    if (Date.now() < lockUntil) return;
    wheelAcc += dy;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => (wheelAcc = 0), 200);
    if (wheelAcc > 60) { wheelAcc = 0; next(); }
    else if (wheelAcc < -60) { wheelAcc = 0; prev(); }
  }, { passive: true });

  // свайпы
  let tx = 0, ty = 0, tt = 0, startScroll = 0;
  window.addEventListener('touchstart', e => {
    const t = e.touches[0];
    tx = t.clientX; ty = t.clientY; tt = Date.now();
    startScroll = $('.slide__inner', slides[current]).scrollTop;
  }, { passive: true });
  window.addEventListener('touchend', e => {
    if (menu.classList.contains('is-open')) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - tx, dy = t.clientY - ty;
    if (Date.now() - tt > 900) return;
    const inner = $('.slide__inner', slides[current]);
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      dx < 0 ? next() : prev();
    } else if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.5) {
      // вертикальный свайп — только у края прокрутки
      const atBottom = inner.scrollTop + inner.clientHeight >= inner.scrollHeight - 4;
      const atTop = inner.scrollTop <= 4;
      if (dy < 0 && atBottom && startScroll >= inner.scrollHeight - inner.clientHeight - 4) next();
      if (dy > 0 && atTop && startScroll <= 4) prev();
    }
  }, { passive: true });

  window.addEventListener('hashchange', () => {
    const n = parseInt(location.hash.slice(1), 10);
    if (n >= 1 && n <= total) go(n - 1, { noHash: true });
  });

  /* ---------- Меню ---------- */
  function openMenu() { menu.classList.add('is-open'); menu.setAttribute('aria-hidden', 'false'); menuBtn.setAttribute('aria-expanded', 'true'); menuItems[current]?.focus(); }
  function closeMenu() { menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', openMenu);
  $('#menuClose').addEventListener('click', closeMenu);
  menu.addEventListener('click', e => { if (e.target === menu) closeMenu(); });

  /* ---------- Полноэкранный режим ---------- */
  const fsBtn = $('#fsBtn');
  const fsSupported = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  if (!fsSupported) fsBtn.hidden = true;
  function toggleFs() {
    if (!fsSupported) return;
    const el = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    } else {
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    }
  }
  fsBtn.addEventListener('click', toggleFs);

  /* ---------- Хуки слайдов ---------- */
  function onEnter(slide) {
    if (slide.id === 'workaholic') setMode(slide, 'body');
  }
  function onLeave(slide) {
    // сброс интерактива, чтобы при возврате всё началось заново
    const steal = $('#steal', slide);
    if (steal) resetSteal();
    $$('.flip', slide).forEach(f => f.setAttribute('aria-pressed', 'false'));
    if (slide.contains(breath)) stopBreath();
  }

  /* 1. Параллакс иллюстрации на титуле */
  const par = $('[data-parallax]');
  if (par && matchMedia('(hover: hover)').matches) {
    window.addEventListener('mousemove', e => {
      if (current !== 0) return;
      const x = (e.clientX / innerWidth - .5) * -18;
      const y = (e.clientY / innerHeight - .5) * -10;
      par.style.setProperty('--px', `${x}px`);
      par.style.setProperty('--py', `${y}px`);
    });
  }

  /* 6. Лень крадёт будущее */
  const steal = $('#steal');
  const stealBtn = $('.steal__btn', steal);
  const stealItems = $$('.steal__list li', steal);
  const stealLabel = stealBtn.textContent;
  let stolen = 0;
  function resetSteal() {
    stolen = 0;
    stealItems.forEach(li => li.classList.remove('stolen'));
    steal.classList.remove('done');
    stealBtn.textContent = stealLabel;
  }
  stealBtn.addEventListener('click', () => {
    if (steal.classList.contains('done')) return resetSteal();
    stealItems[stolen]?.classList.add('stolen');
    stolen++;
    if (stolen >= stealItems.length) {
      steal.classList.add('done');
      stealBtn.textContent = '↺ Вернуть всё';
    }
  });

  /* 8. Физически / Духовно */
  function setMode(slide, mode) {
    slide.dataset.mode = mode;
    $$('[data-mode]', slide).forEach(b => {
      if (b === slide) return;
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  const work = $('#workaholic');
  $$('.seg__btn[data-mode]', work).forEach(b => b.addEventListener('click', () => setMode(work, b.dataset.mode)));

  /* 12. Сердце — угольки и «разгорание» */
  const heart = $('#heart');
  const embers = $('.embers', heart);
  for (let i = 0; i < 16; i++) {
    const e = document.createElement('span');
    e.className = 'ember';
    e.style.left = `${30 + Math.random() * 40}%`;
    e.style.setProperty('--s', `${3 + Math.random() * 5}px`);
    e.style.setProperty('--x', `${(Math.random() - .5) * 120}px`);
    e.style.setProperty('--t', `${2.2 + Math.random() * 2.4}s`);
    e.style.setProperty('--d', `${Math.random() * 3}s`);
    embers.appendChild(e);
  }
  const heat = on => heart.classList.toggle('hot', on);
  heart.addEventListener('mouseenter', () => heat(true));
  heart.addEventListener('mouseleave', () => heat(false));
  heart.addEventListener('click', () => { heat(true); clearTimeout(heart._t); heart._t = setTimeout(() => heat(false), 2500); });

  /* 13. Карточки «шепчет / отвечает» */
  const flips = $$('.flip');
  flips.forEach(f => f.addEventListener('click', () => {
    f.setAttribute('aria-pressed', f.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
  }));
  const flipAll = $('#flipAll');
  flipAll.addEventListener('click', () => {
    const anyClosed = flips.some(f => f.getAttribute('aria-pressed') !== 'true');
    flips.forEach((f, i) => setTimeout(() => f.setAttribute('aria-pressed', String(anyClosed)), i * 180));
  });

  /* 15. Язык вопросов */
  const qbox = $('#qbox');
  $$('.seg__btn[data-lang]', qbox).forEach(b => b.addEventListener('click', () => {
    qbox.dataset.lang = b.dataset.lang;
    $$('.seg__btn[data-lang]', qbox).forEach(x => {
      const on = x === b;
      x.classList.toggle('is-on', on);
      x.setAttribute('aria-pressed', String(on));
    });
  }));

  /* 16. Минута тишины */
  const breath = $('#breath');
  const ring = $('.breath__ring', breath);
  const breathText = $('.breath__text', breath);
  const breathBtn = $('.breath__btn', breath);
  const breathDefault = breathText.innerHTML;
  let breathTimer = null;
  function stopBreath() {
    clearInterval(breathTimer); breathTimer = null;
    ring.style.transition = 'none'; ring.style.strokeDashoffset = '1';
    breathText.innerHTML = breathDefault;
    breathBtn.textContent = 'Минута тишины';
  }
  breathBtn.addEventListener('click', () => {
    if (breathTimer) return stopBreath();
    const dur = 60;
    let left = dur;
    breathBtn.textContent = 'Остановить';
    breathText.textContent = left;
    ring.style.transition = 'none'; ring.style.strokeDashoffset = '1';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      ring.style.transition = `stroke-dashoffset ${dur}s linear`;
      ring.style.strokeDashoffset = '0';
    }));
    breathTimer = setInterval(() => {
      left--;
      breathText.textContent = left;
      if (left <= 0) {
        clearInterval(breathTimer); breathTimer = null;
        breathText.innerHTML = 'Аминь';
        breathBtn.textContent = 'Ещё минута';
      }
    }, 1000);
  });

  /* ---------- Старт ---------- */
  const start = parseInt(location.hash.slice(1), 10);
  go(start >= 1 && start <= total ? start - 1 : 0, { noHash: !(start >= 1) });
  window.addEventListener('load', () => checkTall($('.slide__inner', slides[current])));
})();

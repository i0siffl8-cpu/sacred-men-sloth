/* Sacred Men — «Грех уныния»: скролл-анимации, параллакс и интерактив */
(() => {
  'use strict';

  const slides = [...document.querySelectorAll('.slide')];
  const total = slides.length;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  const bar = $('.progress__bar');
  const rail = $('#rail');
  const menu = $('#menu');
  const menuList = $('#menuList');
  const menuBtn = $('#menuBtn');

  let activeIdx = 0;

  /* ---------- Подготовка разметки ---------- */
  slides.forEach(slide => $$('.r', slide).forEach((el, i) => el.style.setProperty('--i', i)));

  $$('.split-letters').forEach(el => {
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-label', text);
    let idx = 0;
    text.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span');
      w.className = 'word-nowrap';
      w.setAttribute('aria-hidden', 'true');
      [...word].forEach(ch => {
        const s = document.createElement('span');
        s.className = 'ch';
        s.style.setProperty('--c', idx++);
        s.textContent = ch;
        w.appendChild(s);
      });
      el.appendChild(w);
      if (wi < arr.length - 1) {
        el.appendChild(document.createTextNode(' '));
        idx++;
      }
    });
  });

  // правые точки-индикаторы и оглавление
  slides.forEach((slide, i) => {
    const title = slide.dataset.title || `Раздел ${i + 1}`;

    const d = document.createElement('button');
    d.className = 'rail__dot';
    d.setAttribute('aria-label', `${i + 1}. ${title}`);
    d.title = title;
    d.addEventListener('click', () => scrollToSlide(i));
    rail.appendChild(d);

    const li = document.createElement('li');
    const b = document.createElement('button');
    b.innerHTML = `<span>${i + 1}</span>${title}`;
    b.addEventListener('click', () => { closeMenu(); scrollToSlide(i); });
    li.appendChild(b);
    menuList.appendChild(li);
  });
  const railDots = $$('.rail__dot', rail);
  const menuItems = $$('button', menuList);

  function scrollToSlide(idx) {
    const target = slides[Math.max(0, Math.min(total - 1, idx))];
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function setActive(idx) {
    if (idx === activeIdx && railDots[idx]?.classList.contains('is-on')) return;
    activeIdx = idx;
    railDots.forEach((d, i) => d.classList.toggle('is-on', i === idx));
    menuItems.forEach((b, i) => b.classList.toggle('is-on', i === idx));
  }
  setActive(0);

  /* ---------- Появление секций при скролле ---------- */
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });

  slides.forEach(s => {
    if (!s.classList.contains('is-visible')) revealObserver.observe(s);
  });

  /* ---------- Прогресс, активный раздел и скролл-параллакс ---------- */
  const parallaxEls = $$('[data-scroll-parallax]');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
      bar.style.width = `${pct}%`;

      // активная секция (ближайшая к центру экрана)
      const mid = window.innerHeight * 0.42;
      let best = 0, bestDist = Infinity;
      for (let i = 0; i < total; i++) {
        const rect = slides[i].getBoundingClientRect();
        const dist = Math.abs(rect.top + Math.min(rect.height, window.innerHeight) * 0.35 - mid);
        if (dist < bestDist) { bestDist = dist; best = i; }
      }
      setActive(best);

      // мягкий скролл-параллакс для иллюстраций
      if (!reduceMotion) {
        const vh = window.innerHeight;
        parallaxEls.forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.bottom < -100 || rect.top > vh + 100) return;
          const progress = (rect.top + rect.height * 0.5 - vh * 0.5) / vh;
          const shift = Math.max(-22, Math.min(22, progress * -28));
          el.style.setProperty('--sy', `${shift.toFixed(1)}px`);
        });
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- Кнопки перехода и клавиатура ---------- */
  $$('[data-go]').forEach(b => b.addEventListener('click', () => {
    const v = parseInt(b.dataset.go, 10);
    if (!Number.isNaN(v)) scrollToSlide(v);
  }));

  document.addEventListener('keydown', e => {
    if (menu.classList.contains('is-open')) { if (e.key === 'Escape') closeMenu(); return; }
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'textarea'].includes(tag)) return;
    if (e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') openMenu();
  });

  // Поддержка прямых ссылок #1..#17 или #s1..#s17
  function handleHash() {
    const h = location.hash.replace(/^#s?/, '');
    const n = parseInt(h, 10);
    if (n >= 1 && n <= total) scrollToSlide(n - 1);
  }
  if (location.hash) setTimeout(handleHash, 80);
  window.addEventListener('hashchange', handleHash);

  /* ---------- Меню ---------- */
  function openMenu() { menu.classList.add('is-open'); menu.setAttribute('aria-hidden', 'false'); menuBtn.setAttribute('aria-expanded', 'true'); menuItems[activeIdx]?.focus(); }
  function closeMenu() { menu.classList.remove('is-open'); menu.setAttribute('aria-hidden', 'true'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', openMenu);
  $('#menuClose').addEventListener('click', closeMenu);
  menu.addEventListener('click', e => { if (e.target === menu) closeMenu(); });

  /* 1. Параллакс иллюстрации на титуле за мышью (ПК) */
  const par = $('[data-parallax]');
  if (par && !reduceMotion && matchMedia('(hover: hover)').matches) {
    window.addEventListener('mousemove', e => {
      if (window.scrollY > window.innerHeight) return;
      const x = (e.clientX / innerWidth - .5) * -16;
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
  const work = $('#workaholic');
  function setMode(mode) {
    work.dataset.mode = mode;
    $$('.seg__btn[data-mode]', work).forEach(b => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }
  $$('.seg__btn[data-mode]', work).forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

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
    flips.forEach((f, i) => setTimeout(() => f.setAttribute('aria-pressed', String(anyClosed)), i * 160));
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
})();

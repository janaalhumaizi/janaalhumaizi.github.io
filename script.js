'use strict';
(() => {
  const root = document.documentElement;
  const languageButton = document.querySelector('#language');
  const search = document.querySelector('#search');
  const cards = [...document.querySelectorAll('.project-card')];
  const filters = [...document.querySelectorAll('[data-filter]')];
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#empty');
  const reset = document.querySelector('#reset');
  let category = 'all';
  let language = 'ar';
  const normalize = text => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
  const index = new Map(cards.map(card => [card, normalize(card.textContent)]));
  function filterProjects() {
    const terms = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
    let visible = 0;
    cards.forEach(card => {
      const match = (category === 'all' || card.dataset.category === category) && terms.every(term => index.get(card).includes(term));
      card.hidden = !match;
      if (match) visible++;
    });
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === category)));
    count.textContent = language === 'ar' ? `المشاريع المعروضة: ${visible.toLocaleString('ar-SA')} من ${cards.length.toLocaleString('ar-SA')}` : `Showing ${visible} of ${cards.length} projects`;
    empty.hidden = visible !== 0;
    reset.hidden = !search.value && category === 'all';
    document.dispatchEvent(new CustomEvent('portfolio:filtered'));
  }
  function setLanguage(next) {
    language = next === 'en' ? 'en' : 'ar';
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    languageButton.textContent = language === 'ar' ? 'English' : 'العربية';
    languageButton.lang = language === 'ar' ? 'en' : 'ar';
    languageButton.setAttribute('aria-label', language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    document.title = language === 'ar' ? 'جنى حمد الحميزي | أعمالي' : 'Jana Hamad Alhumaizi | Portfolio';
    document.querySelector('meta[name="description"]').content = language === 'ar' ? 'جنى حمد الحميزي — طالبة علوم حاسب في جامعة الملك سعود، ومشاريع في البيانات وهندسة الذكاء الاصطناعي.' : 'Jana Hamad Alhumaizi — Computer Science student at King Saud University. Projects in data, AI engineering, and accessible applications.';
    document.querySelectorAll('[data-aria-ar]').forEach(el => el.setAttribute('aria-label', el.dataset[language === 'ar' ? 'ariaAr' : 'ariaEn']));
    document.querySelectorAll('[data-placeholder-ar]').forEach(el => el.placeholder = el.dataset[language === 'ar' ? 'placeholderAr' : 'placeholderEn']);
    document.querySelectorAll('[data-alt-ar]').forEach(el => el.alt = el.dataset[language === 'ar' ? 'altAr' : 'altEn']);
    try { localStorage.setItem('portfolio-language', language); } catch (_) { /* Language switching remains usable when storage is blocked. */ }
    filterProjects();
    document.dispatchEvent(new CustomEvent('portfolio:language'));
  }
  languageButton.addEventListener('click', () => setLanguage(language === 'ar' ? 'en' : 'ar'));
  filters.forEach(button => button.addEventListener('click', () => { category = button.dataset.filter; filterProjects(); }));
  document.querySelectorAll('a[href="#project-0"]').forEach(link => link.addEventListener('click', () => { category = 'all'; search.value = ''; filterProjects(); }));
  search.addEventListener('input', filterProjects);
  reset.addEventListener('click', () => { category = 'all'; search.value = ''; filterProjects(); search.focus(); });
  try { language = localStorage.getItem('portfolio-language') === 'en' ? 'en' : 'ar'; } catch (_) {}
  setLanguage(language);
})();

(() => {
  const root = document.documentElement;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const toggle = document.querySelector('#motion-toggle');
  const header = document.querySelector('.site-header');
  const progress = document.querySelector('.reading-progress');
  const showcase = document.querySelector('.hero-showcase');
  const sections = [...document.querySelectorAll('#work, #about, #credentials, #contact')];
  const navLinks = [...document.querySelectorAll('.site-header nav a')];
  let paused = false;
  try { paused = localStorage.getItem('portfolio-motion') === 'paused'; } catch (_) {}
  let observer;
  let scrollFrame = 0;
  let languageTimer;
  function motionEnabled() { return !paused && !reducedMotion.matches; }
  function syncMotion() {
    root.dataset.motion = motionEnabled() ? 'on' : 'off';
    toggle.setAttribute('aria-pressed', String(!motionEnabled()));
    const ar = root.lang === 'ar';
    toggle.querySelector('.motion-label').textContent = motionEnabled() ? (ar ? 'إيقاف الحركة' : 'Pause motion') : (ar ? 'الحركة متوقفة' : 'Motion paused');
    toggle.setAttribute('aria-label', motionEnabled() ? (ar ? 'إيقاف حركة الموقع' : 'Pause site animations') : reducedMotion.matches ? (ar ? 'الحركة متوقفة حسب إعداد الجهاز' : 'Motion paused by device preference') : (ar ? 'تشغيل حركة الموقع' : 'Resume site animations'));
    if (!motionEnabled()) {
      document.querySelectorAll('.reveal-pending').forEach(el => el.classList.add('is-revealed'));
      showcase.style.removeProperty('--tilt-x'); showcase.style.removeProperty('--tilt-y');
    }
  }
  toggle.addEventListener('click', () => {
    if (reducedMotion.matches) return;
    paused = !paused;
    try { localStorage.setItem('portfolio-motion', paused ? 'paused' : 'auto'); } catch (_) {}
    syncMotion();
  });
  reducedMotion.addEventListener('change', syncMotion);
  document.addEventListener('portfolio:language', () => {
    syncMotion();
    if (motionEnabled()) {
      root.classList.remove('language-refresh');
      requestAnimationFrame(() => root.classList.add('language-refresh'));
      clearTimeout(languageTimer);
      languageTimer = setTimeout(() => root.classList.remove('language-refresh'), 450);
    }
  });
  syncMotion();
  if ('IntersectionObserver' in window && motionEnabled()) {
    observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-revealed'); observer.unobserve(entry.target); }
    }), {threshold:0.06, rootMargin:'0px 0px 30px 0px'});
    document.querySelectorAll('.logo-item, .project-card, .credential, .about-grid > div, .section-head, .contact-grid > div').forEach((el, i) => {
      if (el.getBoundingClientRect().top > innerHeight) {
        el.classList.add('reveal-pending');
        el.style.setProperty('--reveal-delay', `${(i % 2) * 70}ms`);
        observer.observe(el);
      }
    });
  }
  document.addEventListener('animationend', event => {
    if (event.animationName === 'filter-in') event.target.classList.remove('filter-enter');
  });
  document.addEventListener('transitionend', event => {
    if (event.propertyName === 'opacity' && event.target.classList.contains('is-revealed')) {
      event.target.classList.remove('reveal-pending', 'is-revealed');
      event.target.style.removeProperty('--reveal-delay');
    }
  });
  document.addEventListener('portfolio:filtered', () => {
    document.querySelectorAll('.project-card').forEach(card => {
      if (!card.hidden) {
        card.classList.add('is-revealed');
        observer?.unobserve(card);
        if (motionEnabled()) {
          card.classList.remove('filter-enter');
          requestAnimationFrame(() => card.classList.add('filter-enter'));
        }
      }
    });
    scheduleScroll();
  });
  document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    if (target.matches('.reveal-pending')) target.classList.add('is-revealed');
    target.querySelectorAll('.reveal-pending').forEach(el => el.classList.add('is-revealed'));
  }));
  function paintScroll() {
    scrollFrame = 0;
    const total = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, scrollY / total)) : 0})`;
    header.classList.toggle('is-scrolled', scrollY > 20);
    let active = '';
    const offset = header.getBoundingClientRect().height + 90;
    sections.forEach(section => { if (section.getBoundingClientRect().top <= offset) active = '#' + section.id; });
    navLinks.forEach(link => {
      if (link.getAttribute('href') === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function scheduleScroll() { if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScroll); }
  addEventListener('scroll', scheduleScroll, {passive:true});
  addEventListener('resize', scheduleScroll, {passive:true});
  paintScroll();
  showcase.addEventListener('pointermove', event => {
    if (!motionEnabled() || !finePointer.matches) return;
    const r = showcase.getBoundingClientRect();
    showcase.style.setProperty('--tilt-x', `${((event.clientX - r.left) / r.width - .5) * 5}deg`);
    showcase.style.setProperty('--tilt-y', `${-((event.clientY - r.top) / r.height - .5) * 4}deg`);
  });
  showcase.addEventListener('pointerleave', () => {
    showcase.style.removeProperty('--tilt-x'); showcase.style.removeProperty('--tilt-y');
  });
})();

(() => {
 const root = document.documentElement;
 const buttons = [...document.querySelectorAll('[data-theme-choice]')];
 function apply(theme, save = true) {
  theme = theme === 'dark' ? 'dark' : 'light';
  root.dataset.theme = theme;
  buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeChoice === theme)));
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#211A1B' : '#F7F0EA';
  if (save) { try { localStorage.setItem('portfolio-theme', theme); } catch (_) {} }
 }
 buttons.forEach(b => b.addEventListener('click', () => apply(b.dataset.themeChoice)));
 window.addEventListener('storage', e => { if (e.key === 'portfolio-theme') apply(e.newValue, false); });
 apply(root.dataset.theme, false);
})();

// Capa de animación del portfolio (ver portfolio.css). Sin módulos ni dependencias.
(() => {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const sections = $$('main > section');
  const footer = document.querySelector('footer.closing');
  const bar = document.querySelector('.pf-progress');
  const navLinks = $$('.nav__links > .nav__item > .nav__link');
  root.classList.add('pf-stack');

  // ---------- Títulos: una máscara por palabra (o por letra) ----------
  function split(el, chars) {
    const texts = [];
    // el texto rotativo (.pf-rotate) se anima solo: no se parte
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => n.parentElement.closest('.pf-rotate') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    while (walk.nextNode()) texts.push(walk.currentNode);
    let i = 0;
    for (const node of texts) {
      const frag = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(part); continue; }
        for (const piece of chars ? [...part] : [part]) {
          const w = document.createElement('span');
          const inner = document.createElement('span');
          w.className = 'w';
          inner.textContent = piece;
          inner.style.setProperty('--wi', i++);
          w.append(inner);
          frag.append(w);
        }
      }
      node.replaceWith(frag);
    }
    el.classList.add('pf-split');
    if (chars) el.classList.add('pf-split--chars');
  }

  // ---------- Contadores: "9,5" y "24" suben desde 0 ----------
  function count(el) {
    const to = parseFloat(el.dataset.count);
    const dec = (el.dataset.count.split('.')[1] || '').length;
    const fmt = (v) => v.toLocaleString(root.lang, { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / 1600);
      el.textContent = fmt(to * (1 - Math.pow(1 - p, 4)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- Marquee: una copia de la lista para que el bucle no tenga corte ----------
  for (const list of $$('.pf-marquee__list')) {
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    list.after(copy);
  }

  // ---------- Qué entra y cómo ----------
  const kinds = [
    ['main > section:not(.hero, [data-moment]) h2, #close-h', 'split'],
    ['.close__word', 'chars'],
    ['main > section:not(.hero, [data-moment]) :is(.t-lead, .stack-6 > p), .closing__cta .t-lead, .closing__links > .grid > *, .footer__legal', 'reveal'],
    ['main > section:not(.hero) .rows > li', 'reveal reveal--left'],
    ['.ic-cell, .closing__cta .btn', 'reveal reveal--pop'],
    ['.pf-group h3', 'reveal'],
    ['.pf-stacklist li', 'reveal reveal--left'],
    ['main > section:not(.hero) .frame--photo', 'reveal reveal--photo pf-parallax'],
    ['#proyectos .frame--split', 'reveal reveal--chat'],
  ];
  const targets = [];
  for (const [sel, how] of kinds) {
    for (const el of $$(sel)) {
      if (how === 'split' || how === 'chars') split(el, how === 'chars');
      else el.classList.add(...how.split(' '));
      targets.push(el);
    }
  }

  let alive = false;
  const io = new IntersectionObserver((entries) => {
    alive = true;
    let n = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      el.style.setProperty('--i', Math.min(n++, 8));
      el.classList.add('is-in');
      $$('[data-count]', el).forEach(count);
      io.unobserve(el);
      // fuera las transiciones con retraso de la entrada, para que el hover responda al momento
      if (el.classList.contains('reveal') && !el.classList.contains('reveal--photo')) {
        setTimeout(() => el.classList.remove('reveal', 'reveal--left', 'reveal--pop'), 2600);
      }
    }
  }, { rootMargin: '0px 0px -10% 0px' });
  targets.forEach((el) => io.observe(el));
  // con el teclado: lo que recibe el foco se muestra aunque no haya llegado el scroll
  document.addEventListener('focusin', (e) => {
    const t = e.target.closest('.reveal:not(.is-in), .pf-split:not(.is-in)');
    if (t) t.classList.add('is-in');
  });
  // el observer avisa de cada bloque nada más observarlo; si en 2 s no ha dicho nada, se muestra todo
  setTimeout(() => { if (!alive) targets.forEach((el) => el.classList.add('is-in')); }, 2000);

  // el "9,5" del hero cuenta al cargar, cuando la entrada del kit ya ha mostrado el texto
  setTimeout(() => $$('.hero [data-count]').forEach(count), 700);

  // ---------- Parallax del retrato con el ratón ----------
  const portrait = document.querySelector('.hero__media.portrait');
  if (portrait && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const hero = portrait.closest('.hero');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      portrait.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      portrait.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => { portrait.style.setProperty('--mx', 0); portrait.style.setProperty('--my', 0); });
  }

  // ---------- Scroll: apilado, parallax de fotos, barra de progreso y enlace actual ----------
  const photos = $$('.pf-parallax');
  let tops = [];
  function layout() {
    const vh = innerHeight;
    // main no es sticky: su offsetTop es la posición real (el de una sección fija cambia al pegarse)
    let y = document.querySelector('main').offsetTop;
    tops = sections.map((s) => {
      // una sección más alta que la pantalla se queda fija cuando su final llega abajo
      s.style.setProperty('--stick', Math.min(0, vh - s.offsetHeight) + 'px');
      const top = y; y += s.offsetHeight; return top;
    });
  }
  function frame() {
    ticking = false;
    const vh = innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    if (bar) bar.style.setProperty('--pf-p', max > 0 ? (scrollY / max).toFixed(4) : 0);
    sections.forEach((s, i) => {
      const next = sections[i + 1] || footer;
      const cover = next ? Math.min(1, Math.max(0, 1 - next.getBoundingClientRect().top / vh)) : 0;
      s.style.setProperty('--cover', cover.toFixed(3));
    });
    for (const p of photos) {
      const r = p.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) continue;
      const k = (r.top + r.height / 2 - vh / 2) / vh;
      p.style.setProperty('--py', (-k * r.height * 0.06).toFixed(1) + 'px');
    }
    let current = -1;
    tops.forEach((t, i) => { if (scrollY + vh * 0.4 >= t) current = i; });
    const id = current >= 0 ? sections[current].id : '';
    navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + id));
  }
  let ticking = false;
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { layout(); onScroll(); });
  addEventListener('load', () => { layout(); onScroll(); });
  layout();
  frame();
})();

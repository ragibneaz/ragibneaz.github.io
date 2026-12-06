/* Ragib Neaz — Portfolio
   1) Loads content.json and fills the page (edit content at /admin.html).
   2) Adds interactions; animations layer on top when GSAP is available. */
(async () => {
  const root = document.documentElement;
  root.setAttribute('data-ready', '');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = !!(window.gsap && window.ScrollTrigger);
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const motion = hasGSAP && !reduceMotion;

  if (!motion) root.classList.remove('motion');
  const loader = document.querySelector('.loader');

  /* =========================================================
     Content
     ========================================================= */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  // *word* → accent color, new line → line break
  const fmt = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
  const get = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
  const safeUrl = (u) => {
    const s = String(u || '').trim();
    return /^(javascript|data|vbscript):/i.test(s) ? '' : s;
  };
  const delay = (i, step = 0.08, per = 4) => `--d:${((i % per) * step).toFixed(2)}s`;
  const tags = (list) => (list || []).filter(Boolean).map((t) => `<span class="tag">${esc(t)}</span>`).join('');
  const marquee = (items) => {
    const group = items.map((t) => `<span${t.accent ? ' class="accent"' : ''}>${esc(t.text ?? t)}</span>`).join('');
    return `<div class="marquee__group">${group}</div><div class="marquee__group" aria-hidden="true">${group}</div>`;
  };

  const cardVisuals = {
    document: () => '<div class="doc" aria-hidden="true"><div class="doc__page"><b></b><b></b><b class="hl"></b><b></b><b class="hl"></b><b></b></div><div class="doc__page"><b></b><b class="hl"></b><b></b><b></b><b class="hl"></b><b></b></div></div>',
    pulse: () => '<svg class="pulse" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,70 60,70 80,70 95,30 110,100 125,15 140,85 155,70 230,70 245,50 260,90 275,70 400,70" /></svg>',
    window: () => '<div class="mock" aria-hidden="true"><div class="mock__bar"><i></i><i></i><i></i></div><div class="mock__body"><b></b><b></b><b></b><b></b></div></div>',
  };

  const tileLayout = [
    { cls: 'tile--a', visual: '<div class="chart" aria-hidden="true"><div class="bars"><span style="--v:30%"></span><span style="--v:44%"></span><span style="--v:55%"></span><span style="--v:66%"></span><span style="--v:76%"></span><span style="--v:84%"></span><span style="--v:91%"></span></div><div class="chart__labels mono"><span>Ep 1</span><span>Ep 2</span><span>Ep 3</span><span>Ep 4</span><span>Ep 5</span><span>Ep 6</span><span>Ep 7</span></div></div>' },
    { cls: 'tile--b tile--accent', accent: true },
    { cls: 'tile--c', visual: '<pre class="code mono" aria-hidden="true">clauses = <span class="accent">extract</span>(contract)\nscore   = <span class="accent">compare</span>(a, b)\n<span class="muted"># → 0.92 similar</span></pre>' },
    { cls: 'tile--d', visual: '<div class="spark" aria-hidden="true"><i style="--v:40%"></i><i style="--v:65%"></i><i style="--v:50%"></i><i style="--v:80%"></i><i style="--v:70%"></i><i style="--v:95%"></i></div>' },
    { cls: 'tile--e', visual: '<div class="grid-dots" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' },
  ];

  const lists = {
    highlights: (items) => items.map((h, i) => {
      const m = String(h.value ?? '').match(/^(\D*)(\d+)(\D*)$/);
      const value = m ? `${esc(m[1])}<span data-count="${m[2]}">${m[2]}</span>${esc(m[3])}` : esc(h.value);
      return `<div class="stat" data-reveal style="${delay(i)}"><span class="stat__num">${value}</span><span class="mono">${esc(h.label)}</span></div>`;
    }).join(''),

    skillsMarquee: (items) => marquee(items),

    'about.facts': (items) => items.map((f, i) => (
      `<div data-reveal style="${delay(i, 0.08, 3)}"><dt class="mono">${esc(f.label)}</dt><dd>${fmt(f.value)}</dd></div>`
    )).join(''),

    'research.items': (items, data) => {
      const cards = items.map((p, i) => {
        const link = safeUrl(p.link);
        const tag = link ? 'a' : 'article';
        const attrs = link ? ` href="${esc(link)}" target="_blank" rel="noopener"` : '';
        const hue = Math.max(0, Math.min(360, Number(p.hue) || 38));
        const visual = (cardVisuals[p.visual] || cardVisuals.window)();
        return `<${tag} class="card card--wide"${attrs}>
          <div class="card__top mono"><span>${esc(p.type)}</span>${p.status ? `<span class="badge">${esc(p.status)}</span>` : ''}</div>
          <div class="card__art" style="--h:${hue}">${visual}<span class="card__num">${String(i + 1).padStart(2, '0')}</span></div>
          <h3 class="card__title">${fmt(p.title)}</h3>
          <p class="card__desc">${fmt(p.description)}</p>
          ${p.meta ? `<p class="card__meta mono">${esc(p.meta)}</p>` : ''}
          <div class="tags">${tags(p.tags)}</div>
        </${tag}>`;
      }).join('');
      const cta = data.research.cta || {};
      return `${cards}<a class="card card--cta" href="#contact">
        <span class="mono">${esc(cta.label)}</span>
        <span class="card--cta__title">${fmt(cta.title)}</span>
        <span class="btn btn--accent">${esc(cta.button || 'Get in touch')} <span aria-hidden="true">↗</span></span>
      </a>`;
    },

    'skills.tiles': (items) => items.map((t, i) => {
      const layout = tileLayout[i] || { cls: 'tile--c' };
      if (layout.accent) {
        return `<article class="tile ${layout.cls}" data-reveal style="${delay(i, 0.08, 2)}">
          <span class="mono">${esc(t.label)}</span>
          <div><span class="tile__big tile__big--list">${fmt(t.title)}</span>${t.text ? `<p>${fmt(t.text)}</p>` : ''}</div>
        </article>`;
      }
      return `<article class="tile ${layout.cls}" data-reveal style="${delay(i, 0.08, 3)}">
        <div><span class="mono">${esc(t.label)}</span><h3 class="tile__title">${fmt(t.title)}</h3><p>${fmt(t.text)}</p></div>
        ${layout.visual || ''}
      </article>`;
    }).join(''),

    'skills.coursework': (items) => tags(items),

    'approach.steps': (items) => items.map((s, i) => (
      `<article class="step" data-reveal style="${delay(i)}">
        <span class="step__num">${String(i + 1).padStart(2, '0')}</span>
        <h3 class="step__title">${fmt(s.title)}</h3>
        <p>${fmt(s.text)}</p>
        ${s.tag ? `<span class="tag">${esc(s.tag)}</span>` : ''}
      </article>`
    )).join(''),

    'journey.groups': (groups) => groups.map((g) => (
      `<div class="jobs-group">
        <h3 class="jobs-group__title mono">${esc(g.title)}</h3>
        <div class="jobs">${(g.items || []).map((j, i) => (
          `<div class="job" data-reveal style="${delay(i, 0.08, 3)}"><span class="job__date">${esc(j.date)}</span><h3>${fmt(j.title)}</h3><p class="job__co">${esc(j.org)}</p><p>${fmt(j.text)}</p></div>`
        )).join('')}</div>
      </div>`
    )).join(''),

    'faq.items': (items) => items.map((f) => (
      `<details data-reveal><summary>${esc(f.q)}</summary><p>${fmt(f.a)}</p></details>`
    )).join(''),

    'contact.socials': (items) => items.map((s) => (
      `<li><a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.label)} ↗</a></li>`
    )).join(''),

    footerMarquee: (_, data) => marquee([
      data.profile.name, { text: '✦', accent: true }, data.profile.footerTag, { text: '✦', accent: true },
    ]),
  };

  const render = (data) => {
    document.querySelectorAll('[data-text]').forEach((el) => { el.innerHTML = fmt(get(data, el.dataset.text)); });
    document.querySelectorAll('[data-lines]').forEach((el) => {
      el.innerHTML = String(get(data, el.dataset.lines) || '').split('\n')
        .map((l) => `<span class="line"><span>${fmt(l)}</span></span>`).join('');
    });
    document.querySelectorAll('[data-list]').forEach((el) => {
      const key = el.dataset.list;
      const build = lists[key];
      if (build) el.innerHTML = build(get(data, key) || [], data);
    });

    const p = data.profile || {};
    const name = p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim();
    document.querySelector('.hero__name')?.setAttribute('aria-label', name);
    document.querySelectorAll('[data-initials]').forEach((el) => {
      el.textContent = `${(p.firstName || '')[0] || ''}${(p.lastName || '')[0] || ''}`.toUpperCase();
    });
    const img = document.querySelector('.hero__portrait img');
    if (img) img.alt = `${name}, portrait`;

    const c = data.contact || {};
    document.querySelectorAll('[data-email]').forEach((el) => {
      el.textContent = c.email || '';
      el.href = c.email ? `mailto:${c.email}` : '#contact';
    });
    document.querySelectorAll('[data-cta]').forEach((el) => {
      const url = safeUrl(c.button && c.button.url) || (c.email ? `mailto:${c.email}` : '#contact');
      el.href = url;
      if (/^https?:/i.test(url)) { el.target = '_blank'; el.rel = 'noopener'; }
    });
  };

  // ?preview=1 shows unsaved edits from the admin panel (stored in this browser only)
  const readPreview = () => {
    if (!new URLSearchParams(location.search).has('preview')) return null;
    try { return JSON.parse(localStorage.getItem('pf-admin-preview') || 'null'); } catch { return null; }
  };

  /* ---------- Latest blog posts (blog.json) ---------- */
  const renderWriting = (blog) => {
    const section = document.getElementById('writing');
    if (!section || !blog || !window.Markdown) return;
    const preview = new URLSearchParams(location.search).has('preview');
    const posts = (blog.posts || [])
      .filter((p) => p && p.slug && p.title && (preview || !p.draft))
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      .slice(0, 3);
    if (!posts.length) return;
    const hueOf = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
    const date = (d) => {
      const t = new Date(`${d}T00:00:00`);
      return Number.isNaN(t.getTime()) ? esc(d || '') : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    };
    section.querySelector('[data-blog-title]').innerHTML = fmt((blog.page && blog.page.title) || 'Writing');
    section.querySelector('[data-blog-latest]').innerHTML = posts.map((p, i) => {
      const cover = safeUrl(p.cover);
      const art = cover
        ? `<div class="post-card__cover"><img src="${esc(cover)}" alt="" loading="lazy"></div>`
        : `<div class="post-card__cover post-card__cover--art" style="--h:${hueOf(p.slug)}" aria-hidden="true"><span>${esc(String(p.title).trim().slice(0, 1))}</span></div>`;
      return `<a class="post-card" href="post.html?p=${encodeURIComponent(p.slug)}${preview ? '&preview=1' : ''}" data-reveal style="${delay(i, 0.08, 3)}">
        ${art}
        <div class="post-card__meta mono"><span>${date(p.date)}</span><span>${window.Markdown.readingTime(p.body)} min read</span>${p.draft ? '<span class="badge">Draft</span>' : ''}</div>
        <h3 class="post-card__title${/[ঀ-৿]/.test(p.title) ? ' is-bn' : ''}">${esc(p.title)}</h3>
        ${p.summary ? `<p>${esc(p.summary)}</p>` : ''}
        <span class="post-card__more mono">Read post →</span>
      </a>`;
    }).join('');
    section.hidden = false;
  };
  const loadBlog = async () => {
    if (new URLSearchParams(location.search).has('preview')) {
      try { const d = JSON.parse(localStorage.getItem('pf-admin-blog-preview') || 'null'); if (d) return d; } catch { /* ignore */ }
    }
    try {
      const res = await fetch('blog.json', { cache: 'no-cache' });
      return res.ok ? await res.json() : null;
    } catch { return null; }
  };
  const blogPromise = loadBlog();

  try {
    let content = readPreview();
    if (content) {
      document.body.insertAdjacentHTML('beforeend',
        '<div style="position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:300;padding:8px 14px;border-radius:999px;background:#FFB224;color:#0A0A0B;font:600 13px/1.2 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5)">Preview — these changes are not published yet</div>');
    } else {
      const res = await fetch('content.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      content = await res.json();
    }
    render(content);
    try { renderWriting(await blogPromise); } catch (e) { console.error('Could not show blog posts', e); }
  } catch (err) {
    console.error('Could not load content.json', err);
    const main = document.querySelector('main');
    if (main) main.innerHTML = '<p class="wrap noscript">Sorry — the content could not be loaded. Please refresh the page.</p>';
    if (loader) loader.remove();
    root.classList.remove('motion');
    return;
  }

  /* =========================================================
     Interactions
     ========================================================= */

  /* ---------- Footer year ---------- */
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  /* ---------- Reveal on scroll ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  document.querySelectorAll('[data-reveal]').forEach((el) => revealIO.observe(el));

  /* ---------- Count-up numbers ---------- */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target;
      const end = parseInt(el.dataset.count, 10);
      if (reduceMotion) { el.textContent = end; return; }
      const dur = 1400;
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      };
      el.textContent = '0';
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => countIO.observe(el));

  /* ---------- Nav: hide on scroll down, show on up ---------- */
  const nav = document.querySelector('.nav');
  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 40);
    nav.classList.toggle('is-hidden', y > 400 && y > lastY);
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- FAQ: one open at a time ---------- */
  const faqs = document.querySelectorAll('.faq details');
  faqs.forEach((d) => d.addEventListener('toggle', () => {
    if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ---------- Custom cursor + magnetic button ---------- */
  if (finePointer && !reduceMotion) {
    const cursor = document.querySelector('.cursor');
    let x = -100, y = -100, cx = -100, cy = -100;
    window.addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; }, { passive: true });
    const loop = () => {
      cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      requestAnimationFrame(loop);
    };
    loop();
    document.querySelectorAll('a, button, summary').forEach((el) => {
      el.addEventListener('mouseenter', () => cursor.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('is-hover'));
    });

    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * 0.3}px, ${dy * 0.3}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Static fallback ends here ---------- */
  if (!motion) {
    if (loader) loader.remove();
    return;
  }

  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // Anchor links scroll smoothly through Lenis
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id === '#' || id.length < 2) return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (lenis) lenis.scrollTo(target, { duration: 1.4 });
      else target.scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ---------- Preloader + hero intro ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  if (lenis) lenis.stop();

  const heroLines = gsap.utils.toArray('.hero__name .line > span');
  const heroFades = gsap.utils.toArray('[data-hero-fade]');
  gsap.set(heroLines, { yPercent: 110 });
  gsap.set(heroFades, { opacity: 0, y: 24 });
  gsap.set('.hero__portrait', { clipPath: 'inset(100% 0% 0% 0%)' });

  const countEl = loader.querySelector('.loader__count');
  const counter = { v: 0 };
  gsap.timeline({
    onComplete: () => {
      loader.remove();
      if (lenis) lenis.start();
      ScrollTrigger.refresh();
    },
  })
    .to(counter, {
      v: 100, duration: 1.5, ease: 'power2.inOut',
      onUpdate: () => { countEl.textContent = Math.round(counter.v); },
    })
    .to(loader, { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '+=0.1')
    .to('.hero__portrait', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out' }, '-=0.35')
    .to(heroLines, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09 }, '<')
    .to(heroFades, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07 }, '-=0.8');

  // Portrait drifts and the name lifts as you scroll past the hero
  gsap.to('.hero__portrait img, .portrait-fallback', {
    yPercent: 12, scale: 1.06, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.hero__name', {
    yPercent: -18, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  /* ---------- Word-by-word highlight ---------- */
  const splitWords = (el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span');
            s.className = 'w';
            s.textContent = part;
            frag.appendChild(s);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child);
        }
      });
    };
    walk(el);
    return el.querySelectorAll('.w');
  };

  document.querySelectorAll('[data-words]').forEach((el) => {
    const words = splitWords(el);
    if (!words.length) return;
    gsap.fromTo(words, { opacity: 0.14 }, {
      opacity: 1, ease: 'none', stagger: 0.05,
      scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 50%', scrub: true },
    });
  });

  /* ---------- Contact title rises in ---------- */
  gsap.from('.contact__title .line > span', {
    yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: 0.1,
    scrollTrigger: { trigger: '.contact__title', start: 'top 80%' },
  });

  /* ---------- Section headings slide up ---------- */
  gsap.utils.toArray('.display--md').forEach((h) => {
    gsap.from(h, {
      y: 60, opacity: 0, duration: 1, ease: 'power3.out',
      scrollTrigger: { trigger: h, start: 'top 88%' },
    });
  });

  /* ---------- Horizontal research gallery (desktop) ---------- */
  const work = document.querySelector('.work');
  const track = work.querySelector('.work__track');
  const bar = work.querySelector('.work__bar span');
  const mm = gsap.matchMedia();

  mm.add('(min-width: 900px)', () => {
    work.classList.add('is-pinned');
    const distance = () => Math.max(0, track.offsetWidth - window.innerWidth);
    // With only a few cards there's little to scroll sideways — keep the normal layout instead.
    if (distance() < window.innerWidth * 0.2) {
      work.classList.remove('is-pinned');
      return undefined;
    }

    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: {
        trigger: '.work__pin',
        start: 'top top',
        end: () => '+=' + distance(),
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        onUpdate: (self) => { bar.style.transform = `scaleX(${self.progress})`; },
      },
    });

    return () => {
      work.classList.remove('is-pinned');
      bar.style.transform = '';
    };
  });

  mm.add('(max-width: 899px)', () => {
    const onTrackScroll = () => {
      const max = track.scrollWidth - track.clientWidth;
      bar.style.transform = `scaleX(${max > 0 ? track.scrollLeft / max : 0})`;
    };
    track.addEventListener('scroll', onTrackScroll, { passive: true });
    return () => track.removeEventListener('scroll', onTrackScroll);
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
})();

/* Blog pages — blog.html (all posts) and post.html?p=slug (one post).
   Posts live in blog.json and are written in the admin panel (/admin.html → Blog). */
(async () => {
  'use strict';
  const { esc, render: md, readingTime, safeUrl } = window.Markdown;
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);
  const isPreview = params.has('preview');

  // *word* → accent color, new line → line break (same as the home page)
  const fmt = (s) => esc(s).replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
  const plain = (s) => String(s ?? '').replace(/\*/g, '').replace(/\s*\n\s*/g, ' ').trim();
  const isBn = (s) => /[ঀ-৿]/.test(s || '');
  const fmtDate = (d) => {
    const t = new Date(`${d}T00:00:00`);
    return Number.isNaN(t.getTime()) ? esc(d || '') : t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const hueOf = (s) => [...String(s || 'x')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  const postUrl = (p) => `post.html?p=${encodeURIComponent(p.slug)}${isPreview ? '&preview=1' : ''}`;
  const tagUrl = (t) => `blog.html?${new URLSearchParams({ ...(t ? { tag: t } : {}), ...(isPreview ? { preview: '1' } : {}) })}`;

  const readJSON = async (file, previewKey) => {
    if (isPreview) {
      try { const d = JSON.parse(localStorage.getItem(previewKey) || 'null'); if (d) return d; } catch { /* ignore */ }
    }
    const res = await fetch(file, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
    return res.json();
  };

  let blog;
  let content = {};
  try {
    [blog, content] = await Promise.all([
      readJSON('blog.json', 'pf-admin-blog-preview'),
      readJSON('content.json', 'pf-admin-preview').catch(() => ({})),
    ]);
  } catch (err) {
    console.error(err);
    document.querySelector('[data-blog-root]').innerHTML = '<p class="muted">Sorry — the posts could not be loaded. Please refresh the page.</p>';
    return;
  }

  if (isPreview) {
    document.body.insertAdjacentHTML('beforeend',
      '<div class="preview-badge">Preview — includes drafts and unsaved changes</div>');
  }

  /* ---------- Shared bits: name, footer ---------- */
  const profile = content.profile || {};
  document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = profile.name || 'Home'; });
  document.querySelectorAll('[data-fullname]').forEach((el) => { el.textContent = profile.fullName || profile.name || ''; });
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

  const posts = (blog.posts || [])
    .filter((p) => p && p.slug && p.title && (isPreview || !p.draft))
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const tagList = (tags, link = true) => (tags || []).filter(Boolean).map((t) => (link
    ? `<a class="tag" href="${esc(tagUrl(t))}">${esc(t)}</a>`
    : `<span class="tag">${esc(t)}</span>`)).join('');

  const cover = (p, cls) => {
    const src = safeUrl(p.cover);
    return src
      ? `<div class="${cls}"><img src="${esc(src)}" alt="" loading="lazy"></div>`
      : `<div class="${cls} ${cls}--art" style="--h:${hueOf(p.slug)}" aria-hidden="true"><span>${esc(plain(p.title).slice(0, 1))}</span></div>`;
  };

  /* ---------- blog.html ---------- */
  if (page === 'blog') {
    const pg = blog.page || {};
    document.querySelector('[data-blog-title]').innerHTML = fmt(pg.title || 'Blog');
    document.querySelector('[data-blog-intro]').innerHTML = fmt(pg.intro || '');

    const active = params.get('tag') || '';
    const allTags = [...new Set(posts.flatMap((p) => p.tags || []).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    const filter = document.querySelector('[data-blog-filter]');
    filter.innerHTML = allTags.length > 1
      ? [`<a class="chip${active ? '' : ' is-active'}" href="${esc(tagUrl(''))}">All <span>${posts.length}</span></a>`,
        ...allTags.map((t) => `<a class="chip${t === active ? ' is-active' : ''}" href="${esc(tagUrl(t))}">${esc(t)} <span>${posts.filter((p) => (p.tags || []).includes(t)).length}</span></a>`)].join('')
      : '';

    const shown = active ? posts.filter((p) => (p.tags || []).includes(active)) : posts;
    const root = document.querySelector('[data-blog-root]');
    root.innerHTML = shown.length
      ? shown.map((p, i) => `
        <article class="post-row${p.draft ? ' is-draft' : ''}" data-reveal style="--d:${Math.min(i, 4) * 0.06}s">
          <a class="post-row__link" href="${esc(postUrl(p))}" aria-label="${esc(plain(p.title))}"></a>
          <div class="post-row__meta mono">
            <span>${fmtDate(p.date)}</span>
            <span>${readingTime(p.body)} min read</span>
            ${p.draft ? '<span class="badge">Draft</span>' : ''}
          </div>
          <div class="post-row__main">
            <h2 class="post-row__title${isBn(p.title) ? ' is-bn' : ''}">${esc(p.title)}</h2>
            ${p.summary ? `<p class="post-row__summary">${esc(p.summary)}</p>` : ''}
            <div class="tags">${tagList(p.tags)}</div>
          </div>
          ${cover(p, 'post-row__cover')}
        </article>`).join('')
      : `<p class="blog-empty muted">${active ? `No posts tagged “${esc(active)}” yet. <a class="link" href="${esc(tagUrl(''))}">See all posts</a>` : 'No posts yet — check back soon.'}</p>`;
  }

  /* ---------- post.html ---------- */
  if (page === 'post') {
    const root = document.querySelector('[data-blog-root]');
    const slug = params.get('p') || '';
    const idx = posts.findIndex((p) => p.slug === slug);
    const p = posts[idx];

    if (!p) {
      document.title = `Post not found — ${profile.name || 'Blog'}`;
      root.innerHTML = `<div class="post-missing">
        <p class="mono">404</p>
        <h1 class="display display--md">Post not<br><em>found</em></h1>
        <p class="muted">It may have been renamed or removed.</p>
        <a class="btn" href="${esc(tagUrl(''))}">See all posts <span aria-hidden="true">→</span></a>
      </div>`;
    } else {
      const title = plain(p.title);
      document.title = `${title} — ${profile.name || 'Blog'}`;
      document.querySelector('meta[name="description"]')?.setAttribute('content', p.summary || title);
      document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
      document.querySelector('meta[property="og:description"]')?.setAttribute('content', p.summary || '');
      if (p.draft && !isPreview) document.head.insertAdjacentHTML('beforeend', '<meta name="robots" content="noindex">');

      const newer = posts[idx - 1];
      const older = posts[idx + 1];
      const coverSrc = safeUrl(p.cover);

      root.innerHTML = `
        <article class="post">
          <header class="post__head">
            <a class="post__back mono" href="${esc(tagUrl(''))}">← All posts</a>
            <div class="post__meta mono">
              <span>${fmtDate(p.date)}</span><span>${readingTime(p.body)} min read</span>
              ${p.draft ? '<span class="badge">Draft — not public</span>' : ''}
            </div>
            <h1 class="post__title${isBn(p.title) ? ' is-bn' : ''}">${esc(p.title)}</h1>
            ${p.summary ? `<p class="post__lede">${esc(p.summary)}</p>` : ''}
            <div class="tags">${tagList(p.tags)}</div>
          </header>
          ${coverSrc ? `<figure class="post__cover"><img src="${esc(coverSrc)}" alt=""></figure>` : ''}
          <div class="post__body prose">${md(p.body)}</div>
          <footer class="post__foot">
            <div class="post__author">
              <span class="post__avatar" aria-hidden="true">${esc(`${(profile.firstName || '')[0] || ''}${(profile.lastName || '')[0] || ''}`.toUpperCase())}</span>
              <div><strong>${esc(profile.fullName || profile.name || '')}</strong><span class="muted">${esc(plain(profile.tagline) || '')}</span></div>
            </div>
            <button class="btn btn--small btn--ghost" type="button" data-copy>Copy link</button>
          </footer>
        </article>
        ${newer || older ? `<nav class="post-nav" aria-label="More posts">
          ${older ? `<a class="post-nav__item" href="${esc(postUrl(older))}"><span class="mono">← Older</span><span class="post-nav__title">${esc(older.title)}</span></a>` : '<span></span>'}
          ${newer ? `<a class="post-nav__item post-nav__item--next" href="${esc(postUrl(newer))}"><span class="mono">Newer →</span><span class="post-nav__title">${esc(newer.title)}</span></a>` : ''}
        </nav>` : ''}`;

      root.querySelector('[data-copy]')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const url = `${location.origin}${location.pathname}?p=${encodeURIComponent(p.slug)}`;
        try {
          if (navigator.share && window.matchMedia('(pointer: coarse)').matches) await navigator.share({ title, url });
          else { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied ✓'; setTimeout(() => { btn.textContent = 'Copy link'; }, 2000); }
        } catch { /* cancelled */ }
      });

      // Reading progress bar
      const bar = document.querySelector('.read-progress span');
      const body = root.querySelector('.post');
      if (bar && body) {
        const onScroll = () => {
          const r = body.getBoundingClientRect();
          const total = r.height - window.innerHeight;
          bar.style.transform = `scaleX(${total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1})`;
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
      }
    }
  }

  /* ---------- Nav + reveal ---------- */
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

  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
})();

/* Small, safe Markdown renderer for blog posts.
   Supports: # headings, paragraphs, **bold**, *italic*, `code`, ``` code blocks ```,
   [links](url), ![images](url "caption"), > quotes, - lists, 1. lists, --- lines.
   All text is escaped first, so raw HTML in a post is shown as text, never run. */
(function (global) {
  'use strict';

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  // Only allow web links, mail links, in-page anchors and relative paths
  const safeUrl = (u) => {
    const s = String(u || '').trim();
    if (/^(javascript|data|vbscript|file):/i.test(s.replace(/[\s\u0000-\u001f]/g, ''))) return '';
    return s;
  };

  // Images that were just uploaded in the admin panel can be previewed before GitHub serves them
  const resolveImage = (src) => (global.mdImageOverrides && global.mdImageOverrides[src]) || src;

  function inline(text) {
    const codes = [];
    let s = esc(text).replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });

    // ![alt](src "caption")
    s = s.replace(/!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\s*\)/g, (m, alt, src, title) => {
      const url = safeUrl(src.replace(/&amp;/g, '&'));
      if (!url) return m;
      return `<img src="${esc(resolveImage(url))}" alt="${alt}" loading="lazy"${title ? ` title="${title}"` : ''}>`;
    });
    // [text](href)
    s = s.replace(/\[([^\]]+)\]\(\s*([^)\s]+)\s*\)/g, (m, label, href) => {
      const url = safeUrl(href.replace(/&amp;/g, '&'));
      if (!url) return label;
      const ext = /^https?:\/\//i.test(url);
      return `<a href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`;
    });
    // bare links
    s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (m, pre, url) => `${pre}<a href="${url}" target="_blank" rel="noopener">${url}</a>`);

    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>')
      .replace(/~~([^~]+)~~/g, '<del>$1</del>');

    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`);
  }

  function render(md) {
    const lines = String(md ?? '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let i = 0;

    const isBlockStart = (l) => /^(#{1,4}\s|>\s?|```|\s*[-*+]\s+|\s*\d+[.)]\s+|(-{3,}|\*{3,}|_{3,})\s*$)/.test(l);

    while (i < lines.length) {
      const line = lines[i];

      if (!line.trim()) { i++; continue; }

      // ``` code block
      if (/^```/.test(line)) {
        const lang = line.slice(3).trim();
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
        i++;
        out.push(`<pre><code${lang ? ` data-lang="${esc(lang)}"` : ''}>${esc(buf.join('\n'))}</code></pre>`);
        continue;
      }

      // # Heading (a single # becomes h2 so the post title stays the only h1)
      const hm = line.match(/^(#{1,4})\s+(.*)$/);
      if (hm) {
        const level = Math.min(4, Math.max(2, hm[1].length + 1));
        out.push(`<h${level}>${inline(hm[2])}</h${level}>`);
        i++;
        continue;
      }

      // --- divider
      if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { out.push('<hr>'); i++; continue; }

      // > quote
      if (/^>\s?/.test(line)) {
        const buf = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
        out.push(`<blockquote>${render(buf.join('\n'))}</blockquote>`);
        continue;
      }

      // - list / 1. list
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      if (ordered || /^\s*[-*+]\s+/.test(line)) {
        const re = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*+]\s+/;
        const items = [];
        while (i < lines.length && (re.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
          if (re.test(lines[i])) items.push(lines[i].replace(re, ''));
          else items[items.length - 1] += ` ${lines[i].trim()}`;
          i++;
        }
        const tag = ordered ? 'ol' : 'ul';
        out.push(`<${tag}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${tag}>`);
        continue;
      }

      // Paragraph (single new lines become line breaks)
      const buf = [];
      while (i < lines.length && lines[i].trim() && !(buf.length && isBlockStart(lines[i]))) buf.push(lines[i++]);
      const html = buf.map(inline).join('<br>');
      // A paragraph that is only an image becomes a figure with its caption
      const fig = buf.length === 1 && buf[0].trim().match(/^!\[([^\]]*)\]\(\s*[^)\s]+(?:\s+"([^"]*)")?\s*\)$/);
      if (fig) out.push(`<figure>${html}${fig[2] || fig[1] ? `<figcaption>${esc(fig[2] || fig[1])}</figcaption>` : ''}</figure>`);
      else out.push(`<p>${html}</p>`);
    }
    return out.join('\n');
  }

  const plainText = (md) => String(md ?? '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const readingTime = (md) => {
    const words = plainText(md).split(' ').filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  };

  global.Markdown = { render, inline, esc, safeUrl, plainText, readingTime };
})(window);

/* Mint Minimal on the template kit.
 *
 * The kit fills the page from the contract. This script adds the template's own touches, each one
 * derived from contract fields:
 * - the brand (initials and first name) and the name with its surname in the green gradient,
 *   fitted to its column;
 * - the prompt line, which turns from hero.title through the titles of the current roles and back;
 * - the hero's side (the portrait, else the readouts, else the name takes the width) and the about
 *   bento (the story, what the person does now, the facts, and the readouts beside a portrait);
 * - roles: the "Now" mark, company monograms when others have a logo, and logo mounts by tone;
 * - projects: numbers by order, drawings with a full-size link, results on a stage for a featured
 *   project without a picture, covers in a grid where others have pictures, and rows that close;
 * - the contact card's email pill with its copy button;
 * - the command palette (⌘K or Ctrl K) over the sections and the person's own links.
 *
 * Motion (the mesh, the cursor, the prompt and the reveals) runs only when the visitor has not
 * asked for reduced motion. Text goes in only through textContent; every data value placed in a
 * link, an image or window.open goes through kit.url or kit.src. */
(() => {
  'use strict';

  const kit = window.kit;
  if (!kit) return;

  const root = document.documentElement;
  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => [...scope.querySelectorAll(sel)];
  const str = (v) => (typeof v === 'string' ? v.trim() : '');
  const list = (v) => (Array.isArray(v) ? v : []);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const isCurrent = (role) =>
    (!str(role.end) && !!str(role.start)) || /^present$/i.test(str(role.end));
  /* below this width the bar is always the compact one (styles.css hides the palette key at ≤680px) */
  const NARROW = '(max-width: 860px)';
  const SVG = 'http://www.w3.org/2000/svg';

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  }

  function icon(name) {
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'kit-icon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG, 'use');
    use.setAttribute('href', `#kit-${name}`);
    svg.append(use);
    return svg;
  }

  function image(src, alt, width, height) {
    const img = document.createElement('img');
    const attrs = { src, alt, width, height, loading: 'lazy', decoding: 'async' };
    for (const k of Object.keys(attrs)) img.setAttribute(k, attrs[k]);
    return img;
  }

  const onResize = (fn) => {
    let raf = 0;
    addEventListener('resize', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fn);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fn);
  };

  const mac = /Mac|iPhone|iPad|iPod/i.test(
    (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''
  );

  /* ------------------------------------------------------- the brand and the name */
  function brand(name) {
    const mark = $('.js-initials');
    const first = $('.js-first');
    if (mark) mark.textContent = kit.util.initials(name);
    if (first) first.textContent = kit.util.firstName(name);
  }

  function heroName(name) {
    const h1 = $('.js-name');
    if (!h1 || !name) return;
    const first = kit.util.firstName(name);
    const rest = name.slice(first.length).trim();
    h1.textContent = '';
    if (first && rest) {
      h1.append(el('span', 'name-first', first), ' ', el('span', 'name-last', rest));
    } else h1.append(el('span', 'name-first', name));
    if (name.length > 26) root.dataset.nameLong = '1';
    // the longest unbreakable piece (a word, or a hyphenated word up to its hyphen) sets the size
    const pieces = name.split(/\s+/).flatMap((w) => w.split(/(?<=-)/));
    const fit = () => {
      h1.style.fontSize = '';
      const probe = el('span', 'name-first');
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0';
      h1.append(probe);
      let widest = 0;
      for (const p of pieces) {
        probe.textContent = p;
        widest = Math.max(widest, probe.getBoundingClientRect().width);
      }
      probe.remove();
      const room = h1.clientWidth;
      if (!room || widest <= room) return;
      const base = parseFloat(getComputedStyle(h1).fontSize);
      h1.style.fontSize = `${Math.max(26, Math.floor((base * room * 0.97) / widest))}px`;
    };
    fit();
    onResize(fit);
  }

  /* ---------------- the prompt: hero.title, then each current role's title, then back */
  function prompt(data) {
    const node = $('.js-rotor');
    if (!node) return;
    const title = str(obj(data.hero).title);
    // only what the person does now: a past title ("Analytics Intern") never shows here
    const now = list(obj(data.experience).roles)
      .map(obj)
      .filter(isCurrent)
      .map((r) => str(r.title));
    const seen = new Set();
    const seq = [title, ...now].filter((t) => {
      const key = t.toLowerCase();
      if (!t || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    // one title, or reduced motion (and so every screenshot): the line simply reads hero.title
    if (kit.reducedMotion || seq.length < 2) return;
    const line = $('.js-prompt');
    // the line keeps the height of its tallest title, so nothing below it moves
    const hold = () => {
      line.style.minHeight = '';
      const was = node.textContent;
      let tallest = line.getBoundingClientRect().height;
      for (const t of seq) {
        node.textContent = t;
        tallest = Math.max(tallest, line.getBoundingClientRect().height);
      }
      node.textContent = was;
      line.style.minHeight = `${Math.ceil(tallest)}px`;
    };
    hold();
    onResize(hold);
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
    let done = false;
    const swap = async (t) => {
      node.classList.add('is-out');
      await wait(230);
      if (!done || t === title) node.textContent = t;
      node.classList.remove('is-out');
    };
    // printing mid-turn prints the headline title
    addEventListener('beforeprint', () => {
      node.textContent = title;
      node.classList.remove('is-out');
    });
    (async () => {
      await wait(2600);
      // one pass through the current titles, then back to the headline title, where it stays
      for (const next of [...seq.slice(1), title]) {
        await swap(next);
        if (next !== title) await wait(2400);
      }
      done = true;
    })();
  }

  /* ----------------------------------------- the hero's side and the about bento */
  function hero(data) {
    const status = $('.js-status');
    if (status && !status.querySelector('[data-kit-text]')) status.remove();
    const where = $('.js-where');
    if (where && !where.querySelector('[data-kit-text]')) where.remove();
    const meta = $('.js-meta');
    if (meta && !meta.children.length) meta.remove();
    const line = $('.js-prompt');
    if (line && !line.querySelector('.js-rotor')) line.remove();

    const portrait = $('.js-portrait');
    const photo = !!(portrait && portrait.querySelector('img'));
    if (!photo) portrait?.remove();
    const readouts = $('[data-kit="readouts"]');
    const bento = $('.js-bento');
    if (readouts) {
      const n = readouts.children.length;
      readouts.style.setProperty('--n', String(n));
      readouts.classList.toggle('is-odd', n % 2 === 1);
      // beside a portrait the readouts close the about bento; else they hold the hero's side
      if (photo && bento) bento.append(readouts);
    }
    const side = $('.js-side');
    const heroEl = $('#hero');
    let nowInHero = false;
    if (side && !side.children.length) {
      // no portrait and no readouts: what the person does now holds the side, else the name
      // takes the width
      const now = nowTile(data);
      if (now) {
        now.classList.add('tile--hero-now');
        side.append(now);
        heroEl?.classList.add('hero--now');
        nowInHero = true;
      } else {
        side.remove();
        heroEl?.classList.add('hero--solo');
      }
    } else if (!photo) heroEl?.classList.add('hero--stats');
    about(data, nowInHero);
  }

  function logoMount(img, wrap) {
    const read = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w && h && w / h > 1.6) wrap.classList.add('is-wide');
      try {
        const size = 40;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, size, size);
        const px = g.getImageData(0, 0, size, size).data;
        let opaque = 0;
        let weight = 0;
        let light = 0;
        for (let i = 0; i < px.length; i += 4) {
          const a = px[i + 3] / 255;
          if (a < 0.1) continue;
          opaque++;
          weight += a;
          light += ((0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255) * a;
        }
        if (!weight) return;
        // a logo on its own plate shows edge to edge; a light mark on a transparent ground gets a
        // dark mount, so it never vanishes into the white tile
        if (opaque / (size * size) >= 0.82) wrap.classList.add('is-plate');
        else if (light / weight > 0.78) wrap.classList.add('is-dark');
      } catch {
        /* an unreadable image keeps the plain white mount */
      }
    };
    if (img.complete && img.naturalWidth) read();
    else img.addEventListener('load', read, { once: true });
  }

  function nowTile(data) {
    const roles = list(obj(data.experience).roles)
      .map(obj)
      .filter((r) => str(r.company) && isCurrent(r));
    if (!roles.length || !$('#experience')) return null;
    // a title the hero already shows is not repeated: the company heads the entry instead
    const heroTitle = str(obj(data.hero).title).toLowerCase();
    const tile = el('div', 'tile tile--now');
    tile.append(el('p', 'tile-label', '// now'));
    const ul = el('ul', 'now-list');
    for (const r of roles.slice(0, 3)) {
      const li = el('li', 'now');
      const logo = kit.src(r.logo);
      if (logo) {
        const wrap = el('span', 'now-logo');
        const img = image(logo, `${str(r.company)} logo`, 64, 64);
        wrap.append(img);
        li.append(wrap);
        logoMount(img, wrap);
      } else {
        const mono = el('span', 'now-mono', kit.util.initials(str(r.company)));
        mono.setAttribute('aria-hidden', 'true');
        li.append(mono);
      }
      const text = el('div', 'now-text');
      const title = str(r.title);
      const own = !!title && title.toLowerCase() !== heroTitle;
      text.append(el('p', 'now-title', own ? title : str(r.company)));
      const at = el('p', 'now-at');
      if (own) at.append(`at ${str(r.company)}`);
      if (str(r.start)) {
        if (at.childNodes.length) at.append(' ');
        at.append(el('span', 'now-since', `since ${str(r.start)}`));
      }
      if (at.childNodes.length) text.append(at);
      li.append(text);
      ul.append(li);
    }
    tile.append(ul);
    return tile;
  }

  function about(data, nowInHero) {
    const bento = $('.js-bento');
    if (!bento) return;
    const side = $('.js-bento-side');
    const story = $('.js-story');
    if (story && !story.querySelector('.story-p')) story.remove();
    const uses = $('.js-uses');
    if (uses && !uses.querySelector('.use')) uses.remove();
    const now = side && !nowInHero ? nowTile(data) : null;
    if (now) side.prepend(now);
    if (side && !side.children.length) side.remove();
    const tiles = $$(':scope > .tile, :scope > .bento-side', bento).length;
    bento.classList.toggle('is-solo', tiles < 2);
    // when the side runs longer than the story, the columns even out so neither leaves a gap
    const storyTile = $('.js-story');
    const sideCol = $('.js-bento-side');
    if (tiles < 2 || !storyTile || !sideCol) return;
    const balance = () => {
      bento.classList.remove('is-even');
      if (getComputedStyle(bento).gridTemplateColumns.split(' ').length < 2) return;
      // the two columns' own heights, before the grid stretches the shorter one
      bento.style.alignItems = 'start';
      const over = sideCol.offsetHeight - storyTile.offsetHeight;
      bento.style.alignItems = '';
      if (over > 120) bento.classList.add('is-even');
    };
    balance();
    onResize(balance);
  }

  /* -------------------------------------------- roles: Now, monograms, logo mounts */
  function roles(data) {
    const all = list(obj(data.experience).roles).map(obj);
    const items = $$('[data-kit-list="roles"] > .role');
    const anyLogo = items.some((item) => item.dataset.kitLogo === '1');
    items.forEach((item, i) => {
      const role = all[i] || {};
      const now = $('.js-now', item);
      if (isCurrent(role)) item.classList.add('is-current');
      else now?.remove();
      const mono = $('.js-mono', item);
      // a monogram keeps a role without a logo in step with the ones that have one
      if (mono && item.dataset.kitLogo === '0' && anyLogo && str(role.company)) {
        mono.textContent = kit.util.initials(str(role.company));
      } else mono?.remove();
      const when = $('.role-when', item);
      if (when && !when.children.length) when.remove();
      const top = $('.role-top', item);
      if (top && !top.children.length) top.remove();
      else if (top && !top.querySelector('.role-logo, .role-mono')) top.classList.add('no-mark');
      const earlier = $('.js-earlier', item);
      if (earlier && !earlier.querySelector('.kit-earlier')) earlier.remove();
      const img = $('.role-logo img', item);
      if (img) logoMount(img, img.parentElement);
    });
  }

  /* ---------------------------------- projects: numbers, drawings, stages, covers, rows */
  function drawingCaption(fig, href, name) {
    if (!fig || fig.querySelector('.kit-caption')) return;
    const cap = el('figcaption', 'kit-caption');
    cap.append(el('span', '', 'Architecture diagram'));
    if (href) {
      const a = el('a', 'fig-open', 'Open full size');
      a.setAttribute('href', href);
      a.target = '_blank';
      a.rel = 'noopener';
      a.setAttribute('aria-label', `Open full size: ${name} architecture diagram`);
      cap.append(a);
    }
    fig.append(cap);
  }

  function projects(data) {
    const all = list(obj(data.projects).projects).map(obj);
    const layoutOn = /^(split|stack)$/.test(root.dataset.kitFeaturedLayout || '');
    const hasFeatured = !!$('[data-kit-list="featured"]');
    const isFeatured = (p) => layoutOn && hasFeatured && p.featured === true;
    const groups = [
      ['[data-kit-list="featured"] > .show', all.filter(isFeatured)],
      ['[data-kit-list="projects"] > .repo', all.filter((p) => !isFeatured(p))],
    ];
    for (const [sel, items] of groups) {
      $$(sel).forEach((card, i) => {
        const p = items[i] || {};
        const name = str(p.name);
        for (const n of $$('.js-num', card)) n.textContent = kit.util.pad(all.indexOf(p) + 1);
        const drawingSrc = kit.src(p.image);
        const drawingHref = kit.url(p.image);
        const render = $('.kit-media--render', card);
        // the kit shows the render when there is one; the drawing joins it as a second picture
        if (render && drawingSrc) {
          const pair = el('div', `${render.className.split(' ')[0]} media-pair`);
          const fig = el('figure', 'media-drawing kit-media--schematic');
          fig.append(image(drawingSrc, `${name} architecture diagram`, 640, 360));
          render.replaceWith(pair);
          render.className = 'kit-media--render';
          pair.append(render, fig);
          drawingCaption(fig, drawingHref, name);
        } else drawingCaption($('.kit-media--schematic', card), drawingHref, name);
        if (!card.classList.contains('show') || card.dataset.kitMedia === '1') return;
        // a featured project without a picture: its results stand on a stage in the picture's place
        const checks = $('.js-checks', card);
        if (checks && checks.children.length) {
          checks.className = 'stage';
          card.prepend(checks);
          card.classList.add('is-staged');
        } else card.classList.add('is-plain');
      });
    }
    const repos = $('[data-kit-list="projects"]');
    const cards = repos ? $$(':scope > .repo', repos) : [];
    if (repos) {
      // rows of three close as 3 + 2 + 2 or 3 + 2, rows of two give a last odd card the width
      repos.dataset.rest = String(cards.length % 3);
      repos.dataset.odd = cards.length % 2 ? '1' : '0';
    }
    // in a grid where some cards have a picture, the others get a numbered cover in its place
    if (cards.some((c) => c.dataset.kitMedia === '1')) {
      for (const c of cards.filter((x) => x.dataset.kitMedia === '0')) {
        const cover = el('div', 'repo-cover');
        cover.setAttribute('aria-hidden', 'true');
        cover.append(el('span', 'num', $('.js-num', c)?.textContent || ''));
        c.prepend(cover);
      }
    }
    // "more projects" heads the grid only when showcase cards stand above it
    const shows = $$('[data-kit-list="featured"] > .show').length;
    if (!shows || !cards.length) $('.js-more')?.remove();
  }

  /* ---------------------------------------------------------------- credentials */
  function creds() {
    const band = $('.js-creds');
    if (!band) return;
    const n = $$('section', band).length;
    if (!n) return band.remove();
    band.classList.toggle('is-single', n === 1);
    for (const edu of $$('.edu')) {
      const h = $('.edu-title', edu);
      const parts = h ? h.querySelectorAll('[data-kit-field]') : [];
      if (h && !parts.length) {
        h.remove();
        edu.classList.add('is-school-first');
      } else if (h && parts.length < 2) h.querySelector('.edu-sep')?.remove();
      const when = $('.edu-when', edu);
      if (when && !when.textContent.trim()) when.remove();
    }
  }

  /* -------------------------------------------- contact: the email pill and the copy */
  function toast(text) {
    const t = $('.js-toast');
    if (!t) return;
    t.textContent = text;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => (t.textContent = ''), 2600);
  }

  async function copyEmail(email) {
    try {
      await navigator.clipboard.writeText(email);
      toast('Email address copied');
      return true;
    } catch {
      toast('Copy did not work here: select the address above');
      return false;
    }
  }

  function breakHints(node) {
    // a long address breaks after a slash, before an @, or after a dot that leaves a long part,
    // before it breaks inside a word
    const text = node.textContent;
    const parts = text.split(/(?<=\/)|(?=@)|(?<=\.)(?=[^./@]{6,})/);
    if (parts.length < 2) return;
    node.textContent = '';
    for (const part of parts) {
      if (node.childNodes.length) node.append(document.createElement('wbr'));
      node.append(part);
    }
  }

  function contact(data) {
    const channels = $('.channels');
    const row = $('.js-mailrow');
    const email = str(obj(obj(data.hero).social).email);
    const mail =
      channels &&
      $$('.kit-contact', channels).find((a) => /^mailto:/.test(a.getAttribute('href') || ''));
    if (row && mail && /@/.test(email)) {
      const li = mail.closest('li');
      row.append(mail);
      if (li && !li.children.length) li.remove();
      const btn = el('button', 'copy', 'Copy');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Copy email address');
      btn.addEventListener('click', () => copyEmail(email));
      row.append(btn);
      row.hidden = false;
      if (channels && !channels.children.length) channels.remove();
      else if (channels) channels.dataset.kitCount = String(channels.children.length);
    } else {
      row?.remove();
      $('.js-toast')?.remove();
    }
    for (const value of $$('.kit-contact > span')) {
      // a web link keeps its full address; its label drops a leading "www." to stay on one line
      if (/^https?:/.test(value.parentElement.getAttribute('href') || '')) {
        value.textContent = value.textContent.replace(/^www\./, '');
      }
      breakHints(value);
    }
  }

  /* ------------------------------------------------------------------------ the bar */
  function bar() {
    const shell = $('#bar');
    if (!shell) return;
    const toggle = $('.menu-btn', shell);
    const menu = $('#menu');
    if (!menu) {
      toggle?.remove();
      return;
    }
    const set = (open) => {
      shell.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.querySelector('use')?.setAttribute('href', open ? '#kit-close' : '#kit-menu');
    };
    toggle.addEventListener('click', () => set(!shell.classList.contains('is-open')));
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a')) set(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') set(false);
    });
    document.addEventListener('click', (e) => {
      if (!shell.contains(e.target)) set(false);
    });
    // the sections share the bar only while they fit on its one row; else the menu button
    const inner = $('.bar-in', shell);
    const brandLink = $('.brand', shell);
    const key = $('.js-cmdk', shell);
    const narrow = matchMedia(NARROW);
    const fit = () => {
      shell.classList.remove('is-compact');
      const cs = getComputedStyle(inner);
      const room = inner.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const gap = parseFloat(cs.columnGap) || 24;
      const need =
        brandLink.scrollWidth + gap + menu.scrollWidth + (key ? gap + key.scrollWidth : 0) + 8;
      if (narrow.matches || need > room) shell.classList.add('is-compact');
      else set(false);
    };
    fit();
    onResize(fit);
  }

  /* -------------------------------------------------------------- the command palette */
  function score(query, label) {
    const q = query.toLowerCase().trim();
    const s = label.toLowerCase();
    if (!q) return 0;
    if (s.includes(q)) return 100 - s.indexOf(q);
    let i = 0;
    for (const ch of s) {
      if (ch === q[i]) i++;
      if (i === q.length) return 40 - (s.length - q.length) / 10;
    }
    return -1;
  }

  function palette(data) {
    const dlg = $('#palette');
    const input = dlg && $('.palette-input', dlg);
    const listEl = $('#palette-list');
    const empty = $('.js-empty');
    const opener = $('.js-cmdk');
    if (!dlg || !input || !listEl) {
      opener?.remove();
      $('.js-hint')?.remove();
      return;
    }
    for (const m of $$('.js-mod')) m.textContent = mac ? '⌘' : 'Ctrl ';
    const go = (hash) => () => {
      const target = document.getElementById(hash.slice(1));
      history.replaceState(null, '', hash);
      if (!target) return;
      target.scrollIntoView({ behavior: kit.reducedMotion ? 'auto' : 'smooth' });
      // the next Tab starts from the section picked, not from the bar
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    };
    const open = (url) => () => window.open(url, '_blank', 'noopener');
    const actions = [];
    for (const a of $$('#menu .kit-nav__link')) {
      const hash = a.getAttribute('href') || '';
      if (/^#[\w-]+$/.test(hash)) {
        actions.push({
          label: a.textContent.trim(),
          hint: hash,
          icon: 'arrow-right',
          jump: true,
          run: go(hash),
        });
      }
    }
    const hero = obj(data.hero);
    const social = obj(hero.social);
    const email = str(social.email);
    if (/@/.test(email)) {
      actions.push({
        label: 'Copy email address',
        hint: email,
        icon: 'mail',
        stay: true,
        run: () => copyEmail(email),
      });
    }
    for (const [k, label, name] of [
      ['github', 'Open GitHub', 'github'],
      ['linkedin', 'Open LinkedIn', 'linkedin'],
      ['website', 'Open website', 'globe'],
    ]) {
      const url = kit.url(social[k]);
      if (/^https?:/.test(url)) {
        actions.push({
          label,
          hint: url.replace(/^https?:\/\/(www\.)?/, ''),
          icon: name,
          run: open(url),
        });
      }
    }
    const resume = list(hero.ctas)
      .map(obj)
      .find((c) => c.kind === 'resume');
    const resumeUrl = resume ? kit.url(resume.href) : '';
    if (/^assets\//.test(resumeUrl) || /^https?:/.test(resumeUrl)) {
      actions.push({
        label: str(resume.label) || 'Résumé',
        hint: 'PDF',
        icon: 'file',
        run: open(resumeUrl),
      });
    }
    actions.push({
      label: 'Back to top',
      hint: '#top',
      icon: 'arrow-up-right',
      jump: true,
      run: go('#top'),
    });

    let shown = actions;
    let active = 0;
    let before = null;
    const render = () => {
      listEl.textContent = '';
      shown.forEach((a, i) => {
        const li = el('li');
        li.id = `cmd-${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(i === active));
        li.dataset.index = String(i);
        li.append(icon(a.icon), el('span', 'cmd-label', a.label));
        if (a.hint) li.append(el('span', 'cmd-hint', a.hint));
        listEl.append(li);
      });
      empty.hidden = shown.length > 0;
      if (shown.length) input.setAttribute('aria-activedescendant', `cmd-${active}`);
      else input.removeAttribute('aria-activedescendant');
      $(`#cmd-${active}`)?.scrollIntoView({ block: 'nearest' });
    };
    const isOpen = () => !dlg.hidden;
    const show = () => {
      before = document.activeElement;
      dlg.hidden = false;
      root.classList.add('palette-open');
      input.value = '';
      shown = actions;
      active = 0;
      render();
      input.focus();
    };
    // Escape, the backdrop and links return focus to where it was; a jump moves it on
    const hide = (restore = true) => {
      dlg.hidden = true;
      root.classList.remove('palette-open');
      if (restore && before && before.focus) before.focus();
    };
    const run = async () => {
      const a = shown[active];
      if (!a) return;
      if (a.stay) {
        // copying answers in the palette itself, where the visitor is looking, then it closes
        const done = await a.run();
        const hint = $(`#cmd-${active} .cmd-hint`);
        if (hint) hint.textContent = done ? 'Copied' : 'Copy did not work';
        setTimeout(() => isOpen() && hide(), 1200);
        return;
      }
      hide(!a.jump);
      a.run();
    };
    opener?.addEventListener('click', show);
    addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        isOpen() ? hide() : show();
        return;
      }
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        hide();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        active = Math.max(0, Math.min(shown.length - 1, active + step));
        render();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        run();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        input.focus();
      }
    });
    input.addEventListener('input', () => {
      shown = actions
        .map((a) => ({
          a,
          s: Math.max(score(input.value, a.label), score(input.value, a.hint || '') - 20),
        }))
        .filter((x) => x.s >= 0)
        .sort((x, y) => y.s - x.s)
        .map((x) => x.a);
      active = 0;
      render();
    });
    listEl.addEventListener('click', (e) => {
      const li = e.target.closest('[data-index]');
      if (!li) return;
      active = Number(li.dataset.index);
      run();
    });
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) hide();
    });
  }

  /* -------------------------------------------------------- the CTA arrow and progress */
  function ctaArrow() {
    const primary = $('.ctas .kit-cta--primary');
    if (primary && /^#/.test(primary.getAttribute('href') || '')) {
      const arrow = icon('arrow-right');
      arrow.classList.add('cta-arrow');
      primary.append(arrow);
    }
  }

  function progress() {
    const line = $('.js-progress');
    if (!line) return;
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      line.style.transform = `scaleX(${p})`;
    };
    addEventListener('scroll', update, { passive: true });
    onResize(update);
    update();
  }

  function reveals() {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    const sel =
      '.sec .head, .creds .head, .tile, .bento > .readouts, .belt, .role, .show, .repo, .edu, .certs, .finale-card';
    for (const node of $$(sel)) {
      node.classList.add('reveal');
      io.observe(node);
    }
  }

  kit.on('ready', (data) => {
    const name = str(obj(data.hero).name);
    brand(name);
    heroName(name);
    hero(data);
    roles(data);
    projects(data);
    creds();
    contact(data);
    ctaArrow();
    for (const a of $$('a[href^="http"]')) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
    bar();
    palette(data);
    progress();
    prompt(data);
    // a printed page has every picture, also the ones not yet scrolled to
    addEventListener('beforeprint', () => {
      for (const img of $$('img[loading="lazy"]')) img.loading = 'eager';
    });
    if (!kit.reducedMotion) {
      root.classList.add('motion-ok');
      reveals();
    }
  });
})();

/* ==========================================================================
   Mohamed Siyad | Quantity Surveyor & Estimator
   Premium construction-themed intro animation (full-screen overlay loader)
   --------------------------------------------------------------------------
   Pure HTML + CSS + inline SVG. No libraries, no images, no video.
   The overlay is injected as the first child of <body> and fully removed
   from the DOM when the sequence ends, so the existing homepage is untouched.

   HOW TO CONFIGURE
   --------------------------------------------------------------------------
   SHOW_INTRO_ON_EVERY_VISIT = false  -> plays once per browser session
                                        (refresh / back-forward in the same
                                        tab skips it, a new session shows it)
   SHOW_INTRO_ON_EVERY_VISIT = true   -> plays on every page load
   ========================================================================== */
(function () {
  'use strict';

  /* ======================= CONFIG (edit here) ======================= */
  const SHOW_INTRO_ON_EVERY_VISIT = false; // true = every visit, false = once per session
  const FADE_AT_MS = 5150;                // overlay starts fading out at this point
  const FADE_MS = 600;                    // fade-out length
  const INTRO_TOTAL_MS = FADE_AT_MS + FADE_MS; // ~5.8s total
  const STORAGE_KEY = 'ms_portfolio_intro_played';

  /* ======================= COPY ======================= */
  const BRAND = 'MOHAMED SIYAD';
  const ROLE = 'QUANTITY SURVEYOR &amp; ESTIMATOR';
  const HEADLINE_A = 'BUILDING';
  const HEADLINE_B = 'THE FUTURE';
  const KICKER = 'Site in progress';
  const SUBLINE = 'Constructing the experience &mdash; one detail at a time';
  const PHASES = [
    [0, 'Site preparation'],
    [850, 'Foundation &amp; ground works'],
    [1700, 'Structural frame'],
    [3100, 'Enclosure &amp; glazing'],
    [3750, 'Roof &amp; finishing'],
    [4350, 'Completion']
  ];

  const root = document.documentElement;
  let overlay = null, timers = [], tickId = 0, done = false, active = false;

  /* ======================= SESSION GUARD ======================= */
  function flagSet() {
    try { return sessionStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { return false; }
  }
  function setFlag() {
    try { sessionStorage.setItem(STORAGE_KEY, '1'); } catch (e) { /* storage blocked */ }
  }

  const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduced || (flagSet() && !SHOW_INTRO_ON_EVERY_VISIT)) return;

  /* ======================= EARLY PAINT LOCK ======================= */
  /* This file runs in <head>, before the overlay can be built. Slow CDN assets
     can delay DOMContentLoaded by seconds, so the lock is taken here instead:
     without it the real homepage would paint first and then be covered. */
  root.classList.add('intro-pending');
  window.setTimeout(function () {
    /* failsafe: the site must never stay hidden if the sequence stalls */
    if (active || done) return;
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
    root.classList.remove('intro-pending');
    setFlag();
  }, INTRO_TOTAL_MS + 8000);

  /* ======================= SCENE GEOMETRY (SVG user units) ======================= */
  const GROUND = 560;      // ground / level 0
  const FLOOR_H = 110;     // storey height
  const SLAB = 12;         // slab depth
  const X0 = 400;          // building left edge
  const X1 = 800;          // building right edge
  const W = X1 - X0;
  const COLS = 6;          // columns per floor
  const COL_W = 16;
  const BAYS = 5;          // window bays per floor
  const LIT = [[0, 3], [1, 2], [0, 2, 4], [1]]; // windows lit at completion

  const colX = (i) => X0 + (i * (W - COL_W)) / (COLS - 1);
  const bayX = (b) => (colX(b) + colX(b + 1)) / 2;
  const levelY = (i) => GROUND - i * FLOOR_H; // 0 = ground, 4 = roof

  /* ======================= TIMELINE (seconds, used as CSS delays) ======================= */
  const T = {
    grid: 0.20,
    found: 0.85,
    mast: 1.15,
    jib: 1.95,
    scaffold: 1.90,
    floor0: 1.70,
    floorGap: 0.46,
    roof: 3.55,
    door: 3.78,
    zoom: 4.25,
    complete: 4.35
  };

  /* ======================= SVG HELPERS ======================= */
  const dly = (s) => ' style="--d:' + s.toFixed(2) + 's"';

  function rect(x, y, w, h, fill, cls, d, extra) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + fill +
      '" class="' + cls + '"' + (extra ? ' ' + extra : '') + dly(d) + '/>';
  }
  function line(x1, y1, x2, y2, stroke, wdt, cls, d) {
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke +
      '" stroke-width="' + wdt + '" pathLength="1" class="' + cls + '"' + dly(d) + '/>';
  }
  function path(d, stroke, wdt, cls, delay, fill) {
    return '<path d="' + d + '" stroke="' + stroke + '" stroke-width="' + wdt + '" fill="' + (fill || 'none') +
      '" pathLength="1" class="' + cls + '"' + dly(delay) + '/>';
  }
  function text(x, y, str, delay) {
    return '<text x="' + x + '" y="' + y + '" class="ci-txt"' + dly(delay) + '>' + str + '</text>';
  }

  /* ---------- gradients ---------- */
  function defs() {
    return '<defs>' +
      '<linearGradient id="ciSlab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#98a3b1"/><stop offset="1" stop-color="#5a6471"/></linearGradient>' +
      '<linearGradient id="ciWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4450"/><stop offset="1" stop-color="#28303a"/></linearGradient>' +
      '<linearGradient id="ciGlass" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#6b8ca6"/><stop offset="1" stop-color="#2b3a47"/></linearGradient>' +
      '<linearGradient id="ciLit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdcab"/><stop offset="1" stop-color="#f0911e"/></linearGradient>' +
      '<linearGradient id="ciGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a212a"/><stop offset="1" stop-color="#0a0e13"/></linearGradient>' +
      '<radialGradient id="ciBloom" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffc264" stop-opacity=".5"/><stop offset="1" stop-color="#f0911e" stop-opacity="0"/></radialGradient>' +
      '</defs>';
  }

  /* ---------- site ground ---------- */
  function ground() {
    let s = rect(0, GROUND, 1200, 140, 'url(#ciGround)', '', 0);
    s += path('M352 ' + (GROUND - 4) + ' H848 V612 H352 Z', '#3d4651', 1.2, 's-draw', T.found - 0.15);
    for (let i = 0; i < 9; i++) {
      s += path('M' + (372 + i * 54) + ' ' + GROUND + ' l26 44', '#39424e', 1, 's-draw', T.found + 0.05 + i * 0.03);
    }
    for (let i = 0; i <= 8; i++) {
      s += line(600, GROUND, i * 150, 700, '#252e39', 1, 's-fade', T.grid + i * 0.04);
    }
    [582, 606, 638, 682].forEach(function (y, i) {
      s += line(0, y, 1200, y, '#222a34', 1, 's-draw', T.grid + 0.12 + i * 0.08);
    });
    s += line(0, GROUND, 1200, GROUND, '#7f8b99', 1.6, 's-draw', T.grid + 0.18);
    return s;
  }

  /* ---------- foundation ---------- */
  function foundation() {
    const d = T.found;
    let s = '<ellipse cx="600" cy="' + (GROUND + 4) + '" rx="286" ry="15" fill="#05080b" opacity=".5" class="s-fade"' + dly(d) + '/>';
    s += rect(374, GROUND, 452, 16, '#4b5563', 's-rise', d);
    s += rect(374, GROUND, 452, 3, '#7d8896', 's-fade', d + 0.18);
    s += rect(410, GROUND + 16, 22, 26, '#3c4553', 's-rise', d + 0.12);
    s += rect(589, GROUND + 16, 22, 26, '#3c4553', 's-rise', d + 0.18);
    s += rect(768, GROUND + 16, 22, 26, '#3c4553', 's-rise', d + 0.24);
    return s;
  }

  /* ---------- one storey ---------- */
  function storey(i) {
    const d = T.floor0 + i * T.floorGap;
    const top = levelY(i + 1); // ceiling line
    const bot = levelY(i);     // floor line
    let s = rect(X0, top, W, FLOOR_H, 'url(#ciWall)', 's-rise', d);

    for (let b = 0; b < BAYS; b++) {
      if (i === 0 && b === 2) continue; // door slot
      const wx = bayX(b) - 28;
      s += rect(wx, top + 26, 56, 62, 'url(#ciGlass)', 's-fade', d + 0.30);
      s += rect(wx + 2, top + 28, 52, 2, '#8ea3b4', 's-fade', d + 0.34);
      if (LIT[i].indexOf(b) > -1) {
        s += '<g class="ci-lit">' + rect(wx, top + 26, 56, 62, 'url(#ciLit)', 's-fade', d + 0.34) + '</g>';
      }
    }

    s += rect(X0, bot - 20, W, 20, '#232a33', 's-growx', d + 0.12);
    s += rect(X0, top - SLAB, W, SLAB, 'url(#ciSlab)', 's-growx', d + 0.16);
    for (let c = 0; c < COLS; c++) s += rect(colX(c), top, COL_W, FLOOR_H, 'url(#ciSlab)', 's-rise', d + 0.08);
    return s;
  }

  /* ---------- entrance door (ground floor) ---------- */
  function door() {
    const x = bayX(2) - 28;
    let s = rect(x, GROUND - 96, 56, 96, 'url(#ciSlab)', 's-rise', T.door);
    s += rect(x + 4, GROUND - 92, 48, 88, '#2a323c', 's-fade', T.door + 0.08);
    s += '<rect x="' + (x - 3) + '" y="' + (GROUND - 99) + '" width="62" height="99" fill="none" stroke="#f0911e" stroke-opacity=".5" stroke-width="2" class="s-fade"' + dly(T.door + 0.1) + '/>';
    s += '<g class="ci-lit">' + rect(x + 4, GROUND - 40, 48, 40, 'url(#ciLit)', 's-fade', T.door + 0.14) + '</g>';
    s += rect(x + 22, GROUND - 62, 4, 4, '#f0911e', 's-fade', T.door + 0.2);
    return s;
  }

  /* ---------- roof ---------- */
  function roof() {
    let s = '';
    s += rect(388, 82, 424, 26, 'url(#ciWall)', 's-drop', T.roof);
    s += rect(380, 74, 440, 9, 'url(#ciSlab)', 's-drop', T.roof + 0.08);
    s += rect(430, 92, 42, 16, '#4d5765', 's-drop', T.roof + 0.16);
    s += rect(498, 96, 30, 12, '#4d5765', 's-drop', T.roof + 0.22);
    s += rect(600, 72, 80, 36, 'url(#ciSlab)', 's-drop', T.roof + 0.12);
    s += rect(606, 78, 68, 3, '#7d8896', 's-fade', T.roof + 0.2);
    s += line(640, 72, 640, 34, '#9aa5b2', 1.4, 's-draw', T.roof + 0.26);
    s += '<circle cx="640" cy="32" r="3" fill="#f0911e" class="ci-beacon"/>';
    return s;
  }

  /* ---------- architectural level marks ---------- */
  function levelMarks() {
    const labels = ['\u00B10.00', '+3.30', '+6.60', '+9.90', '+13.20'];
    let s = '<line x1="858" y1="' + levelY(4) + '" x2="858" y2="' + GROUND +
      '" stroke="#5d6775" stroke-width="1" stroke-dasharray="5 6" class="s-fade"' + dly(T.floor0 + 0.1) + '/>';
    for (let i = 0; i < 5; i++) {
      const y = levelY(i);
      const d = i === 0 ? T.found + 0.1 : T.floor0 + (i - 1) * T.floorGap + 0.24;
      s += line(858, y, 890, y, '#6d7784', 1, 's-draw', d);
      s += text(898, y + 5, labels[i], d);
    }
    s += text(898, levelY(4) - 10, 'RF', T.roof + 0.3);
    return s;
  }

  /* ---------- scaffolding (removed at completion) ---------- */
  function scaffold() {
    let s = '<g id="ciScaffold">';
    [[356, 396], [804, 844]].forEach(function (r) {
      s += line(r[0], 126, r[0], GROUND, '#6b7583', 2, '', 0);
      s += line(r[1], 126, r[1], GROUND, '#6b7583', 2, '', 0);
      for (let y = 140; y < GROUND; y += 42) s += line(r[0], y, r[1], y, '#5c6674', 1.4, '', 0);
      for (let y = 126, i = 0; y < GROUND - 42; y += 42, i++) {
        const up = i % 2 === 0;
        s += line(r[0], up ? y : y + 42, r[1], up ? y + 42 : y, '#4f5967', 1.2, '', 0);
      }
    });
    s += '</g>';
    return s;
  }

  /* ---------- tower crane ---------- */
  function crane() {
    let s = '<g id="ciCrane">';

    /* base */
    s += '<g class="s-fade"' + dly(T.mast - 0.15) + '>';
    s += line(910, 552, 880, 560, '#5a6472', 3, '', 0);
    s += line(970, 552, 1000, 560, '#5a6472', 3, '', 0);
    s += rect(910, 544, 60, 12, '#5a6472', '', 0);
    s += '<circle cx="892" cy="552" r="6" fill="#39424e"/><circle cx="988" cy="552" r="6" fill="#39424e"/>';
    s += '</g>';

    /* mast (lattice tower) */
    s += '<g id="ciMast" style="--d:' + T.mast.toFixed(2) + 's">';
    s += line(926, 548, 926, 104, '#7e8895', 2.4, 'ci-mast', 0);
    s += line(954, 548, 954, 104, '#7e8895', 2.4, 'ci-mast', 0);
    let brace = '';
    for (let y = 548, i = 0; y > 104; y -= 28, i++) {
      brace += (i % 2 ? 'M926 ' + y + ' L954 ' + (y - 28) + ' ' : 'M954 ' + y + ' L926 ' + (y - 28) + ' ');
    }
    for (let y = 548; y > 104; y -= 56) brace += 'M926 ' + y + ' H954 ';
    s += path(brace, '#5f6a78', 1.4, 'ci-mast', 0);
    s += '</g>';

    /* slewing unit + operator cab */
    s += '<g class="s-fade"' + dly(T.jib) + '>';
    s += rect(916, 92, 48, 14, '#6d7784', '', 0);
    s += rect(878, 98, 36, 26, '#4d5765', '', 0);
    s += rect(884, 103, 22, 15, '#f0911e', 'ci-cab', 0);
    s += '</g>';

    /* jib + counter-jib */
    s += '<g id="ciJib" style="--d:' + T.jib.toFixed(2) + 's">';
    s += line(566, 96, 940, 96, '#8d97a4', 2, '', 0);
    s += line(566, 112, 940, 112, '#8d97a4', 2, '', 0);
    let jb = '';
    for (let x = 566, i = 0; x < 940; x += 25, i++) {
      jb += (i % 2 ? 'M' + x + ' 96 L' + (x + 25) + ' 112 ' : 'M' + x + ' 112 L' + (x + 25) + ' 96 ');
    }
    s += path(jb, '#5f6a78', 1.3, '', 0);
    s += line(940, 92, 940, 56, '#8d97a4', 2, '', 0);
    s += line(940, 62, 596, 98, '#5f6a78', 1.2, '', 0);
    s += line(940, 62, 1046, 98, '#5f6a78', 1.2, '', 0);
    s += rect(946, 100, 124, 10, '#6d7784', '', 0);
    s += rect(1024, 82, 44, 28, '#4d5765', '', 0);
    s += '</g>';

    /* trolley + hook block */
    s += '<g id="ciHook" style="--d:' + (T.jib + 0.1).toFixed(2) + 's">';
    s += rect(628, 108, 30, 10, '#6d7784', '', 0);
    s += '<g class="ci-sway">';
    s += line(643, 118, 643, 300, '#8d97a4', 1.4, '', 0);
    s += rect(631, 300, 24, 16, '#6d7784', '', 0);
    s += path('M643 316 v12 a9 9 0 0 1 -9 9', '#8d97a4', 2.4, '', 0);
    s += '</g></g>';

    s += '</g>';
    return s;
  }

  /* ---------- site props: material stack + worker ---------- */
  function props() {
    let s = '<g class="s-fade"' + dly(1.0) + '>';
    s += rect(272, 549, 66, 11, '#4d5765', '', 0);
    s += rect(278, 538, 54, 11, '#565f6d', '', 0);
    s += rect(284, 527, 42, 11, '#4d5765', '', 0);
    s += path('M272 549 L326 527', '#39424e', 1.4, '', 0);
    s += '</g>';

    s += '<g class="ci-worker" style="--d:1.25s">';
    s += rect(324, 540, 5, 20, '#4a5462', '', 0);
    s += rect(333, 540, 5, 20, '#4a5462', '', 0);
    s += path('M319 522 h21 l4 20 h-29 z', '#4a5462', 0, '', 0, '#4a5462');
    s += line(316, 528, 308, 540, '#4a5462', 3, '', 0);
    s += line(343, 528, 350, 538, '#4a5462', 3, '', 0);
    s += rect(319, 530, 24, 3, '#f0911e', '', 0);
    s += '<circle cx="330" cy="515" r="6" fill="#4a5462"/>';
    s += path('M319 511 a11 9 0 0 1 22 0 z', '#4a5462', 0, '', 0, '#4a5462');
    s += rect(316, 510, 28, 3, '#4a5462', '', 0);
    s += '</g>';
    return s;
  }

  /* ---------- complete scene ---------- */
  function scene() {
    let floors = '';
    for (let i = 0; i < 4; i++) floors += storey(i);

    return '<svg class="intro-svg" id="introSvg" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
      defs() +
      '<ellipse cx="600" cy="330" rx="430" ry="260" fill="url(#ciBloom)" class="ci-bloom"/>' +
      '<g id="ciScene" style="--d:' + T.zoom.toFixed(2) + 's">' +
      ground() + foundation() + props() +
      '<g id="ciBuilding">' + floors + door() + roof() + '</g>' +
      levelMarks() + scaffold() + crane() +
      '</g></svg>';
  }

  /* ======================= OVERLAY MARKUP ======================= */
  const HELMET =
    '<svg viewBox="0 0 40 30" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
    '<path d="M9 21c0-7.2 4.9-13 11-13s11 5.8 11 13"/><path d="M18 8h4l.9 13h-5.8z"/>' +
    '<path d="M4 21h32a1.7 1.7 0 0 1 0 3.4H4A1.7 1.7 0 0 1 4 21z"/></g></svg>';

  function dust() {
    let s = '';
    for (let i = 0; i < 18; i++) {
      s += '<i style="left:' + Math.round(Math.random() * 100) + '%;width:' + (1.4 + Math.random() * 2.4).toFixed(1) +
        'px;height:' + (1.4 + Math.random() * 2.4).toFixed(1) + 'px;--dur:' + (7 + Math.random() * 7).toFixed(1) +
        's;--dly:' + (Math.random() * 6).toFixed(1) + 's;--dx:' + Math.round(-45 + Math.random() * 90) + 'px"></i>';
    }
    return '<div class="intro-dust" aria-hidden="true">' + s + '</div>';
  }

  function markup() {
    return '' +
      '<div class="intro-bg" aria-hidden="true"></div>' +
      '<div class="intro-blueprint" aria-hidden="true"></div>' +
      dust() +
      '<div class="intro-stage">' + scene() + '<div class="intro-sweep" aria-hidden="true"></div></div>' +
      '<div class="intro-hud">' +
        '<div class="intro-top">' +
          '<span class="intro-mark">' + HELMET + '</span>' +
          '<span class="intro-brand">' + BRAND + '<em>' + ROLE + '</em></span>' +
          '<span class="intro-tag">Portfolio</span>' +
        '</div>' +
        '<div class="intro-centre">' +
          '<p class="intro-kicker">' + KICKER + '</p>' +
          '<h1 class="intro-title">' + HEADLINE_A + ' <span>' + HEADLINE_B + '</span></h1>' +
          '<p class="intro-sub">' + SUBLINE + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="intro-foot">' +
        '<div class="intro-meter">' +
          '<div class="intro-meter-row">' +
            '<span class="intro-status" id="introStatus" aria-live="polite">Site preparation</span>' +
            '<span class="intro-pct" id="introPct">0%</span>' +
          '</div>' +
          '<div class="intro-track"><span class="intro-fill"></span></div>' +
        '</div>' +
      '</div>' +
      '<button class="intro-skip" id="introSkip" type="button">' +
        '<i class="intro-skip-ico" aria-hidden="true"></i>Skip intro<kbd>Esc</kbd>' +
      '</button>';
  }

  /* ======================= RUN ======================= */

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Esc') { finish(); return; }
    if (e.target && e.target.tagName === 'BUTTON') return;
    if ([' ', 'Spacebar', 'PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End'].indexOf(e.key) > -1) {
      e.preventDefault();
    }
  }
  function blockScroll(e) { if (active && overlay && overlay.contains(e.target)) e.preventDefault(); }

  function finish() {
    if (done) return;
    done = true;
    active = false;
    timers.forEach(clearTimeout);
    timers = [];
    if (tickId) clearTimeout(tickId);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('wheel', blockScroll, false);
    window.removeEventListener('touchmove', blockScroll, false);
    setFlag();
    if (overlay) {
      const el = overlay;
      el.classList.add('is-out');
      window.setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
    }
    root.classList.remove('intro-pending');
    if (window.scrollY) window.scrollTo(0, 0);
  }

  function statusFor(ms) {
    let label = PHASES[0][1];
    for (let i = 0; i < PHASES.length; i++) if (ms >= PHASES[i][0]) label = PHASES[i][1];
    return label;
  }

  function start() {
    try {
      if (done || overlay) return;

      const el = document.createElement('div');
      el.id = 'introOverlay';
      el.className = 'intro-overlay';
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-label', 'Portfolio intro animation');
      el.setAttribute('tabindex', '-1');
      el.innerHTML = markup();

      root.classList.add('intro-pending');
      document.body.insertBefore(el, document.body.firstChild);
      overlay = el;
      active = true;
      window.scrollTo(0, 0);

      /* responsive framing: keep the building large on portrait screens */
      const portraitMQ = window.matchMedia('(orientation: portrait) and (max-width: 900px)');
      const svg = el.querySelector('#introSvg');
      function frame() {
        if (!svg) return;
        svg.setAttribute('viewBox', portraitMQ.matches ? '262 -40 674 800' : '0 0 1200 700');
        el.classList.toggle('is-portrait', portraitMQ.matches);
      }
      frame();
      if (portraitMQ.addEventListener) portraitMQ.addEventListener('change', frame);
      else if (portraitMQ.addListener) portraitMQ.addListener(frame);

      /* controls */
      const skip = el.querySelector('#introSkip');
      if (skip) skip.addEventListener('click', finish);
      window.addEventListener('keydown', onKey);
      window.addEventListener('wheel', blockScroll, { passive: false });
      window.addEventListener('touchmove', blockScroll, { passive: false });
      window.addEventListener('load', function () { if (active) window.scrollTo(0, 0); }, { once: true });

      /* clock: percent counter + status labels */
      const t0 = (window.performance || Date).now();
      const pct = el.querySelector('#introPct');
      const status = el.querySelector('#introStatus');
      let last = -1, lastLabel = '';

      function tick() {
        const e = (window.performance || Date).now() - t0;
        const p = Math.max(0, Math.min(100, Math.round((e / FADE_AT_MS) * 100)));
        if (p !== last) {
          last = p;
          if (pct) pct.textContent = p + '%';
          const label = statusFor(e);
          if (status && label !== lastLabel) { lastLabel = label; status.textContent = label; }
        }
        if (e < FADE_AT_MS + FADE_MS) tickId = window.setTimeout(tick, 80);
      }
      tick();

      timers.push(window.setTimeout(function () { el.classList.add('is-masted'); }, (T.mast + 0.6) * 1000));
      timers.push(window.setTimeout(function () { el.classList.add('is-scaffolded'); }, T.scaffold * 1000));
      timers.push(window.setTimeout(function () { el.classList.add('is-complete'); }, T.complete * 1000));
      timers.push(window.setTimeout(function () {
        el.classList.add('is-in');
        try { el.focus({ preventScroll: true }); } catch (e2) { /* noop */ }
      }, 20));
      timers.push(window.setTimeout(finish, INTRO_TOTAL_MS - 40));
    } catch (err) {
      if (window.console && console.error) console.error('Intro animation disabled:', err);
      if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
      overlay = null;
      root.classList.remove('intro-pending');
      setFlag();
    }
  }

  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();

// Disable right click
document.addEventListener("contextmenu", function(e){
    e.preventDefault();
});

// Disable developer shortcuts
document.addEventListener("keydown", function(e){

    // F12
    if(e.key === "F12"){
        e.preventDefault();
    }

    // Ctrl + Shift + I (Inspect)
    if(e.ctrlKey && e.shiftKey && e.key === "I"){
        e.preventDefault();
    }

    // Ctrl + Shift + J (Console)
    if(e.ctrlKey && e.shiftKey && e.key === "J"){
        e.preventDefault();
    }

    // Ctrl + U (View Source)
    if(e.ctrlKey && e.key === "u"){
        e.preventDefault();
    }

});

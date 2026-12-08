/*
 * MetichBet helper bot
 * Kullanım (index.html):  <script src="bot/bot.js" defer></script>
 * API: MetichBot.start({username}) / stop() / onPage(key) / onGameOpen(game) /
 *      onGameClose() / celebrate(amount) / say(text)
 * Metinler: bot/bot-messages.json
 */
(function () {
  'use strict';
  if (window.MetichBot) return;

  const scriptEl = document.currentScript;
  const BASE = scriptEl && scriptEl.src ? scriptEl.src.replace(/[^/]*$/, '') : 'bot/';
  const LS = 'metichbot_';
  const reduceMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* JSON yüklenemezse (ör. file:// ile açılırsa) kullanılacak minimum İngilizce set */
  const DEFAULT_CFG = {
    settings: {
      idleMinSeconds: 14, idleMaxSeconds: 28, typeSpeedMs: 22, bubbleMinMs: 4200, msPerChar: 55,
      hurtCooldownMs: 900, hurtImpactSpeed: 520, throwSpeed: 700, pageMessageCooldownSeconds: 20
    },
    languages: [
      { code: 'en', label: 'Eng' }, { code: 'tr', label: 'Tur' },
      { code: 'ru', label: 'Rus' }, { code: 'de', label: 'Ger' }
    ],
    sprites: {},
    texts: {
      en: {
        askLanguage: "Hi! I'm Metich Bot 👋 Which language would you like?",
        langSet: "Great! I'll speak English from now on. 😊",
        welcome: ['Hey {name}! Tap me anytime if you need help!'],
        random: ['Did you claim your Daily Reward today? 🎁', 'Grab me and drag me around!'],
        game: ['Good luck! 🎉', 'Tap me if you want to leave the game.'],
        gameStart: ['Have fun in {game}! 🎮'],
        gameEnd: ['Welcome back! 🎮'],
        hurt: ['Auchh! 😵', 'Ouch!'],
        thrown: ['Wheeeee! 🚀'],
        poked: ['Stop poking me! 😆'],
        exitQuestion: 'Do you want to exit?',
        exit: 'Exit',
        stay: 'Stay',
        stayReply: ["Yay, let's keep playing! 🎮"],
        menuTitle: ['How can I help you? 😊'],
        menuGames: 'Games',
        menuReward: 'Daily Reward',
        menuLanguage: 'Language',
        reward: ['+{amount} M Cash! 🎉'],
        pages: {}
      }
    }
  };

  const S = {
    cfg: DEFAULT_CFG, lang: 'en', username: 'Player',
    started: false, built: false, game: null,
    x: 0, y: 0, vx: 0, vy: 0,
    mood: 'idle', sticky: false, dragging: false, flying: false,
    token: 0, lastHurt: 0, taps: [], lastPick: {},
    quietUntil: 0, lastPageMsg: 0, spriteOk: {}
  };

  let root, bot, svg, face, sprite, pos, bubble, textEl, chipsEl;
  let hideTimer = 0, typeTimer = 0, dotsTimer = 0, moodTimer = 0, idleTimer = 0;
  let raf = 0, lastTs = 0, drag = null;

  /* ---------- yardımcılar ---------- */
  const lsGet = k => { try { return localStorage.getItem(LS + k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(LS + k, v); } catch (e) { /* yoksay */ } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const cfgS = () => S.cfg.settings;

  function raw(key) {
    const T = S.cfg.texts || {};
    let v = T[S.lang] && T[S.lang][key];
    if (v == null || (Array.isArray(v) && !v.length)) v = T.en && T.en[key];
    if (v == null || (Array.isArray(v) && !v.length)) v = DEFAULT_CFG.texts.en[key];
    return v;
  }

  function fill(str, vars) {
    const all = Object.assign({ name: S.username, game: '', amount: '' }, vars || {});
    return String(str).replace(/\{(\w+)\}/g, (m, k) => (k in all ? all[k] : m));
  }

  function pickNoRepeat(id, arr) {
    if (!Array.isArray(arr)) return arr;
    if (arr.length === 1) return arr[0];
    let i = Math.floor(Math.random() * arr.length);
    if (i === S.lastPick[id]) i = (i + 1) % arr.length;
    S.lastPick[id] = i;
    return arr[i];
  }

  function text(key, vars) {
    const v = raw(key);
    if (v == null) return '';
    return fill(pickNoRepeat(key + ':' + S.lang, v), vars);
  }

  /* ---------- yükleme ---------- */
  (function loadCss() {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = BASE + 'bot.css';
    document.head.appendChild(link);
  })();

  const ready = fetch(BASE + 'bot-messages.json', { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error('json'); return r.json(); })
    .then(j => {
      S.cfg = {
        settings: Object.assign({}, DEFAULT_CFG.settings, j.settings),
        languages: j.languages && j.languages.length ? j.languages : DEFAULT_CFG.languages,
        sprites: j.sprites || {},
        texts: j.texts && j.texts.en ? j.texts : DEFAULT_CFG.texts
      };
    })
    .catch(() => { S.cfg = DEFAULT_CFG; })
    .then(() => {
      const saved = lsGet('lang');
      if (saved && S.cfg.languages.some(l => l.code === saved)) S.lang = saved;
      Object.keys(S.cfg.sprites).forEach(mood => {
        const src = S.cfg.sprites[mood];
        if (mood.charAt(0) === '_' || typeof src !== 'string' || !src.trim()) return;
        const im = new Image();
        im.onload = () => { S.spriteOk[mood] = src; if (S.built) applyMood(S.mood); };
        im.src = src;
      });
    });

  /* ---------- robot çizimi (SVG) ---------- */
  const EYE = '#2ff0dc';
  const eyesNormal =
    '<g class="mb-eyes"><ellipse cx="45" cy="47" rx="5" ry="6.5" fill="' + EYE + '"/>' +
    '<ellipse cx="75" cy="47" rx="5" ry="6.5" fill="' + EYE + '"/></g>';
  const eyesJoy =
    '<path d="M39 50 Q45 41 51 50" fill="none" stroke="' + EYE + '" stroke-width="3.6" stroke-linecap="round"/>' +
    '<path d="M69 50 Q75 41 81 50" fill="none" stroke="' + EYE + '" stroke-width="3.6" stroke-linecap="round"/>';
  const eyesHurt =
    '<path d="M39 40 L50 47 L39 54" fill="none" stroke="' + EYE + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M81 40 L70 47 L81 54" fill="none" stroke="' + EYE + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
  const smile =
    '<path class="mb-mouth" d="M52 59 Q60 66 68 59" fill="none" stroke="' + EYE + '" stroke-width="3" stroke-linecap="round"/>';
  const grin =
    '<path class="mb-mouth" d="M50 57 Q60 71 70 57 Z" fill="' + EYE + '" stroke="' + EYE + '" stroke-width="2" stroke-linejoin="round"/>';
  const flat =
    '<path class="mb-mouth" d="M53 63 Q60 60 67 63" fill="none" stroke="' + EYE + '" stroke-width="3" stroke-linecap="round"/>';
  const ouch =
    '<ellipse class="mb-mouth" cx="60" cy="63" rx="5" ry="5.5" fill="' + EYE + '"/>';
  const sweat =
    '<path d="M95 24 q5 7 0 11 q-5 -4 0 -11z" fill="#8fd3ff" stroke="#0f1d3a" stroke-width="1.5" transform="translate(0 -4)"/>';

  const FACES = {
    idle: eyesNormal + smile,
    wave: eyesNormal + grin,
    joy: eyesJoy + grin,
    think: eyesNormal + flat,
    hurt: eyesHurt + ouch
  };

  const SVG =
    '<svg class="mb-svg" viewBox="0 0 120 136" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<g stroke="#0f1d3a" stroke-linejoin="round" stroke-linecap="round">' +
    // anten
    '<path d="M60 20 V11" stroke-width="3" fill="none"/>' +
    '<circle cx="60" cy="7" r="5" fill="#27c9bd" stroke-width="3"/>' +
    // sol kol
    '<path d="M34 98 Q15 106 19 126" fill="none" stroke-width="13"/>' +
    '<path d="M34 98 Q15 106 19 126" fill="none" stroke="#f4f8fc" stroke-width="7.5"/>' +
    // sağ kol (aşağı)
    '<g class="mb-armR-down">' +
    '<path d="M86 98 Q105 106 101 126" fill="none" stroke-width="13"/>' +
    '<path d="M86 98 Q105 106 101 126" fill="none" stroke="#f4f8fc" stroke-width="7.5"/>' +
    '</g>' +
    // sağ kol (yukarı / el sallama)
    '<g class="mb-armR-up">' +
    '<path d="M86 98 Q109 96 107 72" fill="none" stroke-width="13"/>' +
    '<path d="M86 98 Q109 96 107 72" fill="none" stroke="#f4f8fc" stroke-width="7.5"/>' +
    '<circle cx="107" cy="67" r="6.5" fill="#27c9bd" stroke-width="2.5"/>' +
    '</g>' +
    // gövde
    '<ellipse cx="60" cy="108" rx="29" ry="25" fill="#f4f8fc" stroke-width="3"/>' +
    '<circle cx="60" cy="110" r="8.5" fill="#27c9bd" stroke-width="2.5"/>' +
    // boyun + kulaklar
    '<rect x="42" y="79" width="36" height="9" rx="4.5" fill="#27c9bd" stroke-width="2.5"/>' +
    '<rect x="7" y="40" width="13" height="26" rx="6.5" fill="#27c9bd" stroke-width="2.5"/>' +
    '<rect x="100" y="40" width="13" height="26" rx="6.5" fill="#27c9bd" stroke-width="2.5"/>' +
    // kafa + ekran
    '<rect x="17" y="18" width="86" height="64" rx="27" fill="#f4f8fc" stroke-width="3"/>' +
    '<rect x="27" y="27" width="66" height="46" rx="17" fill="#12264a" stroke-width="2"/>' +
    '</g>' +
    '<g class="mb-face"></g>' +
    '<g class="mb-sweat"></g>' +
    '</svg>';

  /* ---------- DOM ---------- */
  function build() {
    if (S.built) return;
    root = document.createElement('div');
    root.className = 'mb-root';
    root.innerHTML =
      '<div class="mb-bubble-pos" data-h="center" data-v="top">' +
        '<div class="mb-bubble">' +
          '<button type="button" class="mb-close" aria-label="Close">&times;</button>' +
          '<div class="mb-dots"><i></i><i></i><i></i></div>' +
          '<div class="mb-text"></div>' +
          '<div class="mb-chips"></div>' +
        '</div>' +
      '</div>' +
      '<div class="mb-bot" role="button" tabindex="0" aria-label="Helper bot">' +
        '<div class="mb-float"><div class="mb-sway">' + SVG + '<img class="mb-sprite" alt="" draggable="false" style="display:none"></div></div>' +
        '<div class="mb-shadow"></div>' +
      '</div>';
    document.body.appendChild(root);

    bot = root.querySelector('.mb-bot');
    svg = root.querySelector('.mb-svg');
    face = root.querySelector('.mb-face');
    sprite = root.querySelector('.mb-sprite');
    pos = root.querySelector('.mb-bubble-pos');
    bubble = root.querySelector('.mb-bubble');
    textEl = root.querySelector('.mb-text');
    chipsEl = root.querySelector('.mb-chips');

    root.querySelector('.mb-close').addEventListener('click', e => { e.stopPropagation(); hideBubble(); });
    bubble.addEventListener('pointerdown', e => e.stopPropagation());

    bindDrag();
    bot.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); }
    });
    window.addEventListener('resize', () => {
      if (!S.built) return;
      const b = bounds();
      S.x = clamp(S.x, b.minX, b.maxX);
      S.y = clamp(S.y, b.minY, b.maxY);
      render();
    });

    S.built = true;
    applyMood('idle');
  }

  function bounds() {
    const w = root.offsetWidth || 84;
    const h = root.offsetHeight || 96;
    return {
      minX: 0, minY: 0,
      maxX: Math.max(0, document.documentElement.clientWidth - w),
      maxY: Math.max(0, window.innerHeight - h)
    };
  }

  function render() {
    root.style.transform = 'translate3d(' + S.x.toFixed(1) + 'px,' + S.y.toFixed(1) + 'px,0)';
    if (bubble.classList.contains('show')) placeBubble();
  }

  function placeBubble() {
    const bw = bubble.offsetWidth || 240;
    const bh = bubble.offsetHeight || 60;
    const w = root.offsetWidth;
    const cx = S.x + w / 2;
    const vw = document.documentElement.clientWidth;
    let h = 'center';
    if (cx - bw / 2 < 8) h = 'left';
    else if (cx + bw / 2 > vw - 8) h = 'right';
    const v = S.y < bh + 24 ? 'bottom' : 'top';
    if (pos.dataset.h !== h) pos.dataset.h = h;
    if (pos.dataset.v !== v) pos.dataset.v = v;
  }

  function setTilt(vx) {
    root.style.setProperty('--mb-tilt', clamp(vx / 45, -22, 22).toFixed(1) + 'deg');
  }

  /* ---------- ruh hali / yüz ---------- */
  function applyMood(mood) {
    S.mood = mood;
    root.dataset.mood = mood;
    const src = S.spriteOk[mood] || S.spriteOk.idle;
    if (src) {
      if (sprite.getAttribute('src') !== src) sprite.src = src;
      sprite.style.display = 'block';
      svg.style.display = 'none';
    } else {
      sprite.style.display = 'none';
      svg.style.display = 'block';
      face.innerHTML = FACES[mood] || FACES.idle;
      root.querySelector('.mb-sweat').innerHTML = mood === 'hurt' ? sweat : '';
    }
  }

  function talking(on) { root.classList.toggle('mb-talking', !!on); }

  /* ---------- konuşma balonu ---------- */
  function say(msg, opts) {
    opts = opts || {};
    if (!msg || !S.started || !S.built) return;

    const token = ++S.token;
    clearTimeout(hideTimer); clearInterval(typeTimer); clearTimeout(dotsTimer);

    const wasVisible = bubble.classList.contains('show');
    S.sticky = !!(opts.chips && opts.chips.length);
    applyMood(opts.mood || 'idle');

    textEl.textContent = '';
    chipsEl.textContent = '';
    const spans = Array.from(msg).map(ch => {
      const s = document.createElement('span');
      s.className = 'mb-ch';
      s.textContent = ch;
      textEl.appendChild(s);
      return s;
    });

    const instant = opts.instant || reduceMotion;

    function finish() {
      if (token !== S.token) return;
      spans.forEach(s => s.classList.add('on'));
      talking(false);
      renderChips(opts.chips);
      placeBubble();
      let dur = opts.duration;
      if (dur === undefined) dur = S.sticky ? 0 : Math.max(cfgS().bubbleMinMs, msg.length * cfgS().msPerChar);
      if (dur > 0) hideTimer = setTimeout(() => hideBubble(token), dur);
    }

    function startType() {
      if (token !== S.token) return;
      bubble.classList.remove('typing');
      placeBubble();
      talking(true);
      let i = 0;
      typeTimer = setInterval(() => {
        if (token !== S.token) { clearInterval(typeTimer); return; }
        if (spans[i]) spans[i].classList.add('on');
        i++;
        if (i >= spans.length) { clearInterval(typeTimer); finish(); }
      }, cfgS().typeSpeedMs);
    }

    placeBubble();
    bubble.classList.add('show');

    if (instant) {
      bubble.classList.remove('typing');
      finish();
    } else if (!wasVisible) {
      bubble.classList.add('typing');
      dotsTimer = setTimeout(startType, 520);
    } else {
      bubble.classList.remove('typing');
      startType();
    }
  }

  function renderChips(chips) {
    chipsEl.textContent = '';
    if (!chips || !chips.length) return;
    chips.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mb-chip ' + (c.cls || '');
      b.textContent = c.label;
      b.style.animationDelay = (i * 70) + 'ms';
      b.addEventListener('click', e => {
        e.stopPropagation();
        hideBubble();
        if (c.onClick) c.onClick();
      });
      chipsEl.appendChild(b);
    });
  }

  function hideBubble(token) {
    if (token !== undefined && token !== S.token) return;
    S.token++;
    clearTimeout(hideTimer); clearInterval(typeTimer); clearTimeout(dotsTimer);
    if (!bubble) return;
    bubble.classList.remove('show', 'typing');
    S.sticky = false;
    talking(false);
    if (S.mood !== 'hurt') applyMood('idle');
  }

  const bubbleOpen = () => !!bubble && bubble.classList.contains('show');
  const sayIfFree = (msg, opts) => { if (!S.sticky) say(msg, opts); };

  /* ---------- sürükle / fırlat ---------- */
  function bindDrag() {
    bot.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { bot.setPointerCapture(e.pointerId); } catch (_) { /* yoksay */ }
      stopPhysics();
      drag = {
        id: e.pointerId, sx: e.clientX, sy: e.clientY,
        ox: e.clientX - S.x, oy: e.clientY - S.y, moved: false, samples: []
      };
    });

    bot.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) {
        if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
        drag.moved = true;
        S.dragging = true;
        root.classList.add('dragging');
      }
      const b = bounds();
      S.x = clamp(e.clientX - drag.ox, b.minX, b.maxX);
      S.y = clamp(e.clientY - drag.oy, b.minY, b.maxY);
      const t = performance.now();
      drag.samples.push({ t: t, x: S.x, y: S.y });
      while (drag.samples.length > 2 && t - drag.samples[0].t > 140) drag.samples.shift();
      const a = drag.samples[0];
      const dt = (t - a.t) / 1000;
      setTilt(dt > 0.01 ? (S.x - a.x) / dt : 0);
      render();
    });

    bot.addEventListener('pointerup', e => endDrag(e, false));
    bot.addEventListener('pointercancel', e => endDrag(e, true));
  }

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    try { bot.releasePointerCapture(e.pointerId); } catch (_) { /* yoksay */ }
    root.classList.remove('dragging');
    S.dragging = false;

    if (!d.moved) {
      if (!cancelled) onTap();
      return;
    }

    let vx = 0, vy = 0;
    const s = d.samples;
    const now = performance.now();
    if (s.length >= 2) {
      const a = s[0], z = s[s.length - 1];
      const dt = (z.t - a.t) / 1000;
      if (dt > 0.016 && now - z.t < 120) { vx = (z.x - a.x) / dt; vy = (z.y - a.y) / dt; }
    }
    const speed = Math.hypot(vx, vy);
    if (speed > 3500) { vx *= 3500 / speed; vy *= 3500 / speed; }
    S.vx = vx; S.vy = vy;

    if (speed > cfgS().throwSpeed) {
      sayIfFree(text('thrown'), { instant: true, duration: 1400, mood: 'joy' });
      startPhysics();
    } else if (speed > 80) {
      startPhysics();
    } else {
      setTilt(0);
    }
  }

  function startPhysics() {
    if (raf) return;
    S.flying = true;
    lastTs = performance.now();
    raf = requestAnimationFrame(tick);
  }

  function stopPhysics() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    S.flying = false;
    S.vx = S.vy = 0;
    if (root) setTilt(0);
  }

  function tick(now) {
    const dt = Math.min(0.034, (now - lastTs) / 1000);
    lastTs = now;
    S.x += S.vx * dt;
    S.y += S.vy * dt;
    const f = Math.exp(-1.5 * dt);
    S.vx *= f; S.vy *= f;

    const b = bounds();
    let impact = 0;
    if (S.x < b.minX) { S.x = b.minX; impact = Math.max(impact, Math.abs(S.vx)); S.vx = Math.abs(S.vx) * 0.72; }
    else if (S.x > b.maxX) { S.x = b.maxX; impact = Math.max(impact, Math.abs(S.vx)); S.vx = -Math.abs(S.vx) * 0.72; }
    if (S.y < b.minY) { S.y = b.minY; impact = Math.max(impact, Math.abs(S.vy)); S.vy = Math.abs(S.vy) * 0.72; }
    else if (S.y > b.maxY) { S.y = b.maxY; impact = Math.max(impact, Math.abs(S.vy)); S.vy = -Math.abs(S.vy) * 0.72; }

    if (impact > 0) onImpact(impact);
    setTilt(S.vx);
    render();

    if (Math.hypot(S.vx, S.vy) < 18) {
      raf = 0;
      S.flying = false;
      S.vx = S.vy = 0;
      setTilt(0);
      return;
    }
    raf = requestAnimationFrame(tick);
  }

  function onImpact(speed) {
    const now = performance.now();
    if (speed >= cfgS().hurtImpactSpeed && now - S.lastHurt > cfgS().hurtCooldownMs) hurt();
  }

  function hurt() {
    S.lastHurt = performance.now();
    clearTimeout(moodTimer);
    applyMood('hurt');
    bot.classList.remove('mb-shake');
    void bot.offsetWidth;
    bot.classList.add('mb-shake');
    if (!S.sticky) {
      say(text('hurt'), { instant: true, duration: 1900, mood: 'hurt' });
    }
    moodTimer = setTimeout(() => { if (S.mood === 'hurt') applyMood('idle'); }, 1800);
  }

  /* ---------- tıklama davranışları ---------- */
  function onTap() {
    if (S.game) { exitPrompt(); return; }

    const now = Date.now();
    S.taps = S.taps.filter(t => now - t < 1800);
    S.taps.push(now);
    if (S.taps.length >= 5) {
      S.taps = [];
      say(text('poked'), { instant: true, duration: 2600, mood: 'think' });
      return;
    }
    showMenu();
  }

  function exitPrompt() {
    say(text('exitQuestion'), {
      mood: 'think',
      duration: 10000,
      chips: [
        { label: text('exit'), cls: 'mb-chip-exit', onClick: () => { if (typeof window.closeGame === 'function') window.closeGame(); } },
        { label: text('stay'), cls: 'mb-chip-ghost', onClick: () => say(text('stayReply'), { mood: 'joy' }) }
      ]
    });
  }

  function showMenu() {
    const go = key => () => { if (typeof window.navigateTo === 'function') window.navigateTo(key); };
    say(text('menuTitle'), {
      mood: 'wave',
      duration: 9000,
      chips: [
        { label: text('menuGames'), onClick: go('games') },
        { label: text('menuReward'), onClick: go('reward') },
        { label: text('menuLanguage'), onClick: askLanguage }
      ]
    });
  }

  function askLanguage() {
    lsSet('asked', '1');
    say(text('askLanguage'), {
      mood: 'wave',
      duration: 0,
      chips: S.cfg.languages.map(l => ({
        label: l.label,
        cls: l.code === S.lang ? 'mb-chip-active' : '',
        onClick: () => setLang(l.code)
      }))
    });
  }

  function setLang(code) {
    S.lang = code;
    lsSet('lang', code);
    say(text('langSet'), { mood: 'joy', duration: 4500 });
  }

  /* ---------- rastgele konuşma ---------- */
  function scheduleIdle() {
    clearTimeout(idleTimer);
    const s = cfgS();
    let ms = rand(s.idleMinSeconds, s.idleMaxSeconds) * 1000;
    if (S.game) ms *= 2;
    idleTimer = setTimeout(() => {
      if (S.started && !S.dragging && !S.flying && !S.sticky && !bubbleOpen() && !document.hidden) {
        say(text(S.game ? 'game' : 'random'));
      }
      scheduleIdle();
    }, ms);
  }

  /* ---------- dış API ---------- */
  function start(opts) {
    opts = opts || {};
    if (opts.username) S.username = opts.username;
    if (S.started) return;
    S.started = true;

    ready.then(() => {
      if (!S.started) return;
      build();
      root.classList.add('mb-on');
      const b = bounds();
      S.x = b.maxX - 14;
      S.y = b.maxY - 20;
      render();
      bot.classList.remove('mb-entering');
      void bot.offsetWidth;
      bot.classList.add('mb-entering');

      setTimeout(() => {
        if (!S.started) return;
        if (!lsGet('asked')) askLanguage();
        else if (S.game) say(text('gameStart', { game: S.game.name || S.game.id }), { mood: 'joy' });
        else say(text('welcome'), { mood: 'wave' });
      }, 900);
      scheduleIdle();
    });
  }

  function stop() {
    S.started = false;
    S.game = null;
    clearTimeout(idleTimer);
    clearTimeout(moodTimer);
    if (S.built) {
      stopPhysics();
      hideBubble();
      root.classList.remove('mb-on');
    }
  }

  function onGameOpen(game) {
    S.game = game || { id: '' };
    S.quietUntil = Date.now() + 1500;
    if (S.started && S.built) {
      say(text('gameStart', { game: S.game.name || S.game.id }), { mood: 'joy' });
    }
  }

  function onGameClose() {
    const had = !!S.game;
    S.game = null;
    S.quietUntil = Date.now() + 1500;
    if (had && S.started && S.built) say(text('gameEnd'), { mood: 'wave' });
  }

  function onPage(key) {
    if (!S.started || !S.built || S.sticky || S.game) return;
    const now = Date.now();
    if (now < S.quietUntil || now - S.lastPageMsg < cfgS().pageMessageCooldownSeconds * 1000) return;
    const pages = raw('pages') || {};
    const arr = pages[key];
    if (!arr || !arr.length) return;
    S.lastPageMsg = now;
    const msg = fill(pickNoRepeat('page:' + key + ':' + S.lang, arr));
    setTimeout(() => { if (!S.sticky && !S.game) say(msg); }, 500);
  }

  function celebrate(amount) {
    if (!S.started || !S.built) return;
    say(text('reward', { amount: amount }), { mood: 'joy' });
  }

  window.MetichBot = {
    start: start,
    stop: stop,
    onPage: onPage,
    onGameOpen: onGameOpen,
    onGameClose: onGameClose,
    celebrate: celebrate,
    say: m => say(m),
    setLanguage: setLang
  };
})();

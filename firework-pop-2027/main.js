/* Firework Pop 2027 - pure Canvas 2D arcade fireworks game */
(function () {
  'use strict';

  const GAME_TITLE = "Firework Pop 2027";
  const SAVE_KEY = 'firework_pop_2027_save_v1';
  document.title = GAME_TITLE;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const SHELLS = [
    { key: 'chrysanthemum', name: 'Chrysanthemum', short: 'Mum', color: '#ffb703', glow: '#ff9f1c' },
    { key: 'peony', name: 'Peony', short: 'Peony', color: '#ff4d8d', glow: '#ff2e63' },
    { key: 'willow', name: 'Willow', short: 'Willow', color: '#b5e48c', glow: '#76c893' },
    { key: 'ring', name: 'Ring', short: 'Ring', color: '#4cc9f0', glow: '#3a86ff' },
    { key: 'crackle', name: 'Crackle', short: 'Crackle', color: '#90e0ef', glow: '#4cc9f0' }
  ];
  const GOLDEN_KEY = 'golden';
  const GOLDEN_INFO = { key: GOLDEN_KEY, name: 'Golden 2027', short: '2027', color: '#ffd700', glow: '#ffb703' };
  const ALL_TYPES = SHELLS.concat([GOLDEN_INFO]);
  const TYPE_MAP = {};
  for (const t of ALL_TYPES) TYPE_MAP[t.key] = t;

  const PALETTES = {
    chrysanthemum: ['#ffd166', '#ff9f1c', '#ffe8a3', '#fb8500'],
    peony: ['#ff4d8d', '#ff2e63', '#ff85a1', '#ffb3c6'],
    willow: ['#e9ff70', '#b5e48c', '#76c893', '#ffd166'],
    ring: ['#4cc9f0', '#ff5d8f', '#ffd166', '#c77dff'],
    crackle: ['#4cc9f0', '#90e0ef', '#caf0f8', '#ffffff'],
    golden: ['#ffd700', '#ffb703', '#ffe699', '#fff3b0']
  };

  // ---------------- Persistent save (localStorage + memory fallback) ----------------
  const memStore = {};
  function defaultSave() {
    const counts = {};
    const unlocked = {};
    for (const t of ALL_TYPES) { counts[t.key] = 0; unlocked[t.key] = false; }
    return {
      counts, unlocked, bestScore: 0, bestShow: 1, totalBursts: 0,
      goldenGuaranteedUsed: false, musicOn: true, sfxOn: true
    };
  }
  let save = defaultSave();
  let storageOK = true;
  function loadSave() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && typeof d === 'object') {
          save = Object.assign(defaultSave(), d);
          save.counts = Object.assign(defaultSave().counts, d.counts || {});
          save.unlocked = Object.assign(defaultSave().unlocked, d.unlocked || {});
        }
      }
    } catch (e) { storageOK = false; }
  }
  loadSave();
  let cloudTimer = null;
  function persist(withCloud) {
    const str = JSON.stringify(save);
    memStore[SAVE_KEY] = str;
    if (storageOK) {
      try { window.localStorage.setItem(SAVE_KEY, str); } catch (e) { storageOK = false; }
    }
    if (withCloud && bridge) {
      if (cloudTimer) clearTimeout(cloudTimer);
      cloudTimer = setTimeout(() => {
        cloudTimer = null;
        try { bridge.cloudSave(save); } catch (e) {}
      }, 1200);
    }
  }

  // ---------------- Audio synthesis (WebAudio, gesture-unlocked) ----------------
  let audioCtx = null, masterGain = null, musicGain = null, sfxGain = null;
  let noiseBuf = null, bgmTimer = null, bgmStep = 0;
  function ensureAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 1;
        masterGain.connect(audioCtx.destination);
        musicGain = audioCtx.createGain();
        musicGain.gain.value = 0.16;
        musicGain.connect(masterGain);
        sfxGain = audioCtx.createGain();
        sfxGain.gain.value = 0.55;
        sfxGain.connect(masterGain);
        const len = audioCtx.sampleRate * 1.2;
        noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        startBgmLoop();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      applyAudioGains();
    } catch (e) {}
  }
  function isMutedNow() {
    return !!(adPauseCount > 0 || blurPaused || userPaused || gmPaused || document.hidden);
  }
  function applyAudioGains() {
    if (!audioCtx || !musicGain || !sfxGain) return;
    try {
      const m = isMutedNow();
      masterGain.gain.setTargetAtTime(m ? 0 : 1, audioCtx.currentTime, 0.015);
      musicGain.gain.setTargetAtTime(save.musicOn && !m ? 0.15 : 0, audioCtx.currentTime, 0.03);
      sfxGain.gain.setTargetAtTime(save.sfxOn && !m ? 0.55 : 0, audioCtx.currentTime, 0.015);
    } catch (e) {}
  }
  function startBgmLoop() {
    if (bgmTimer) return;
    // Dreamy pentatonic night-sky arpeggio + soft pad chords
    const notes = [293.66, 369.99, 440.0, 587.33, 739.99, 659.25, 440.0, 369.99, 329.63, 440.0, 587.33, 880.0, 739.99, 587.33, 440.0, 369.99];
    const roots = [146.83, 123.47, 98.0, 110.0];
    bgmTimer = setInterval(() => {
      if (!audioCtx || audioCtx.state !== 'running' || isMutedNow() || !save.musicOn) return;
      try {
        const t = audioCtx.currentTime;
        const s = bgmStep++;
        const f = notes[s % notes.length];
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
        osc.connect(g); g.connect(musicGain);
        osc.start(t); osc.stop(t + 0.7);
        if (s % 8 === 0) {
          const root = roots[Math.floor(s / 8) % roots.length];
          for (const mult of [1, 1.5, 2]) {
            const p = audioCtx.createOscillator();
            const pg = audioCtx.createGain();
            p.type = 'triangle';
            p.frequency.value = root * mult;
            pg.gain.setValueAtTime(0.0001, t);
            pg.gain.linearRampToValueAtTime(0.07, t + 0.3);
            pg.gain.exponentialRampToValueAtTime(0.0008, t + 2.3);
            p.connect(pg); pg.connect(musicGain);
            p.start(t); p.stop(t + 2.4);
          }
        }
      } catch (e) {}
    }, 280);
  }
  function playTone(freqA, freqB, dur, type, vol, delay) {
    if (!audioCtx || !save.sfxOn || isMutedNow()) return;
    try {
      const t = audioCtx.currentTime + (delay || 0);
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freqA, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(g); g.connect(sfxGain);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function playNoise(dur, filterType, freq, vol, delay, q) {
    if (!audioCtx || !noiseBuf || !save.sfxOn || isMutedNow()) return;
    try {
      const t = audioCtx.currentTime + (delay || 0);
      const src = audioCtx.createBufferSource();
      src.buffer = noiseBuf;
      const flt = audioCtx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(freq, t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.4), t + dur);
      flt.Q.value = q || 0.9;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      src.connect(flt); flt.connect(g); g.connect(sfxGain);
      src.start(t); src.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function sfxLaunch() { playNoise(0.36, 'bandpass', 500, 0.16, 0, 2.5); playTone(280, 980, 0.32, 'sine', 0.06, 0); }
  function sfxBoom(size, kind) {
    const s = size || 1;
    playTone(135 * Math.min(1.2, s), 34, 0.55 * s, 'sine', 0.65 * Math.min(1.2, s), 0);
    playNoise(0.55 * s, 'lowpass', 950, 0.5 * Math.min(1.3, s), 0, 0.7);
    if (kind === 'crackle' || kind === 'golden') {
      for (let i = 0; i < 9; i++) {
        playNoise(0.05, 'highpass', 2800 + Math.random() * 2200, 0.22, 0.18 + i * 0.075 + Math.random() * 0.03, 1.5);
      }
    }
  }
  function sfxClick() { playTone(660, 880, 0.08, 'triangle', 0.18, 0); }
  function sfxWin() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (let i = 0; i < seq.length; i++) playTone(seq[i], seq[i], 0.28, 'triangle', 0.22, i * 0.09);
  }

  // ---------------- Pre-rendered glow sprites (cached soft halos, minimal gradients) ----------------
  const glowCache = {};
  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function getGlow(color) {
    if (glowCache[color]) return glowCache[color];
    const c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    const g = c.getContext('2d');
    const rgb = hexToRgb(color);
    const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, 'rgba(' + rgb.join(',') + ',0.85)');
    grad.addColorStop(0.25, 'rgba(' + rgb.join(',') + ',0.38)');
    grad.addColorStop(0.6, 'rgba(' + rgb.join(',') + ',0.10)');
    grad.addColorStop(1, 'rgba(' + rgb.join(',') + ',0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 96, 96);
    glowCache[color] = c;
    return c;
  }

  // ---------------- Particle & effect pools ----------------
  const MAX_PARTICLES = 5200;
  const particles = new Array(MAX_PARTICLES);
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles[i] = { x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 1, size: 2, color: '#fff', grav: 50, drag: 0.985, tail: 0.05, kind: 0, tx: 0, ty: 0, seed: 0, rot: 0, spin: 0, colIdx: 0 };
  }
  let partCount = 0;
  function spawnParticle(x, y, vx, vy, opts) {
    if (partCount >= MAX_PARTICLES) return;
    const p = particles[partCount++];
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.age = 0; p.life = opts.life || 2; p.size = opts.size || 2.2;
    p.color = opts.color || '#ffd166'; p.grav = opts.grav !== undefined ? opts.grav : 50;
    p.drag = opts.drag !== undefined ? opts.drag : 0.985; p.tail = opts.tail !== undefined ? opts.tail : 0.05;
    p.kind = opts.kind || 0; p.tx = opts.tx || 0; p.ty = opts.ty || 0;
    p.seed = Math.random() * 100; p.rot = Math.random() * 6.28; p.spin = (Math.random() - 0.5) * 9;
    p.colIdx = opts.colIdx || 0;
  }

  const rockets = [];
  const flashes = []; // {x,y,r,age,life,color}
  const floaters = []; // {x,y,text,color,age,life,size}
  let events = []; // {at, fn}
  let simTime = 0;

  function schedule(delay, fn) { events.push({ at: simTime + delay, fn }); }
  let lastChainTextAt = -99;
  function addFloater(x, y, text, color, size, tag) {
    if (tag) {
      for (let i = floaters.length - 1; i >= 0; i--) if (floaters[i].tag === tag) floaters.splice(i, 1);
    }
    if (floaters.length > 5) floaters.shift();
    floaters.push({ x, y, text, color, age: 0, life: 1.35, size: size || 26, tag: tag || '' });
  }

  // Build "2027" glyph sample points once
  let glyphPts = null;
  function getGlyphPoints() {
    if (glyphPts) return glyphPts;
    const c = document.createElement('canvas');
    c.width = 420; c.height = 180;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.font = '900 138px "Arial Black", Impact, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('2027', 210, 96);
    const img = g.getImageData(0, 0, c.width, c.height).data;
    const pts = [];
    for (let y = 12; y < c.height - 12; y += 7) {
      for (let x = 8; x < c.width - 8; x += 7) {
        if (img[(y * c.width + x) * 4 + 3] > 140) {
          pts.push({ dx: (x - 210) * 0.78, dy: (y - 90) * 0.78 });
        }
      }
    }
    glyphPts = pts;
    return pts;
  }

  // ---------------- Game state ----------------
  let W = 1280, H = 720, dpr = 1;
  let bgCanvas = null, groundY = 620, ferris = { x: 1080, y: 540, r: 50 };
  const stars = [];
  (function initStars() {
    let seed = 2027;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let i = 0; i < 170; i++) stars.push({ x: rnd(), y: rnd() * 0.78, r: 0.6 + rnd() * 1.3, ph: rnd() * 6.28 });
  })();

  let screen = 'menu'; // menu | play | levelComplete | gameOver
  let mode = 'main';   // main | zen
  let level = 1, score = 0, scoreAtShowStart = 0, bestComboRun = 0;
  let timeLimit = 45, timeLeft = 45;
  let ticket = null;   // { orders: [{kind,type,label,need,got}], timeLimit }
  let starsEarned = 0;
  let selectedShell = 'peony';
  let combo = 0, maxCombo = 0, lastBurstAt = -99, lastComboMult = 1;
  let lastBurstPos = null, lastBurstTime = -99;
  let chainCount = 0, sessionBursts = 0, totalLaunched = 0;
  let grandFinales = 0, rewardCount = 0;
  let idleTimer = 0, autoTimer = 0, celebrationTimer = 0;
  let autoLaunch = false;
  let adPauseCount = 0, blurPaused = false, userPaused = false, gmPaused = false;
  let transitionPending = false;
  let shake = 0, skyTint = { color: '#ffb703', power: 0 };
  let toastText = '', toastUntil = 0;
  let levelCompleting = false;
  let lastAlbumKey = 'peony';
  let manualStep = false;

  function isFrozen() {
    return adPauseCount > 0 || blurPaused || userPaused || gmPaused;
  }
  function toast(msg, dur) {
    toastText = msg;
    toastUntil = simTime + (dur || 2.4);
  }
  function addScore(base) {
    const mult = combo >= 10 ? 5 : combo >= 6 ? 4 : combo >= 3 ? 3 : combo >= 2 ? 2 : 1;
    score += base * mult;
    if (score > save.bestScore) save.bestScore = score;
    return mult;
  }

  // ---------------- Bridge (Y8 / GM / clean) ----------------
  let bridge = window.GameBridge || null;
  function setAdPaused(flag) {
    if (flag) adPauseCount++; else adPauseCount = 0;
    applyAudioGains();
  }
  if (bridge && typeof bridge.init === 'function') {
    try {
      bridge.init({
        setAdPaused: setAdPaused,
        onExternalPause: function (flag) {
          // External ad SDK pause/resume event contract
          if (flag) gmPaused = true; else gmPaused = false;
          applyAudioGains();
        },
        onSdkReady: function () {}
      });
    } catch (e) {}
  }

  // ---------------- Ticket & levels ----------------
  function makeOrder(kind, type, need) {
    if (kind === 'type') return { kind: kind, type: type, label: TYPE_MAP[type].name, need: need, got: 0, color: TYPE_MAP[type].color };
    if (kind === 'combo') return { kind: kind, type: '', label: 'Combo ×3+', need: need, got: 0, color: '#ffd166' };
    return { kind: 'total', type: '', label: 'Total Bursts', need: need, got: 0, color: '#4cc9f0' };
  }
  function makeTicket(lv) {
    if (lv === 1) return { timeLimit: 45, orders: [makeOrder('type', 'peony', 2), makeOrder('type', 'chrysanthemum', 2), makeOrder('total', '', 6)] };
    if (lv === 2) return { timeLimit: 50, orders: [makeOrder('type', 'ring', 3), makeOrder('type', 'willow', 2), makeOrder('combo', '', 3)] };
    if (lv === 3) return { timeLimit: 55, orders: [makeOrder('type', 'peony', 4), makeOrder('type', 'crackle', 3), makeOrder('total', '', 14)] };
    const keys = ['chrysanthemum', 'peony', 'willow', 'ring', 'crackle'];
    const a = keys[lv % 5], b = keys[(lv + 2) % 5];
    const orders = [makeOrder('type', a, 3 + Math.floor(lv * 0.5)), makeOrder('type', b, 2 + Math.floor(lv * 0.4))];
    if (lv % 2 === 0) orders.push(makeOrder('combo', '', 3 + Math.floor(lv / 3)));
    else orders.push(makeOrder('total', '', 12 + lv * 2));
    return { timeLimit: Math.min(70, 50 + lv * 2), orders: orders };
  }

  function resetShowState(lv) {
    toastText = ''; toastUntil = 0;
    ticket = makeTicket(lv);
    timeLimit = ticket.timeLimit;
    timeLeft = timeLimit;
    levelCompleting = false;
    combo = 0; lastComboMult = 1; lastBurstAt = -99;
    lastBurstPos = null;
    transitionPending = false;
    userPaused = false; blurPaused = false; gmPaused = false;
    autoTimer = 0; idleTimer = 0;
    events = [];
  }
  function startShow(lv) {
    mode = 'main';
    level = lv;
    screen = 'play';
    if (lv === 1 && scoreAtShowStart === 0 && rockets.length === 0) score = 0;
    scoreAtShowStart = score;
    resetShowState(lv);
    if (lv >= 3 && !save.goldenGuaranteedUsed) {
      save.goldenGuaranteedUsed = true;
      persist(true);
      schedule(0.45, () => {
        if (mode === 'main' && screen === 'play') {
          launchRocket('golden', W * 0.5, skyMidY() - 10, { scale: 1.15 });
          toast('Special Gift: Golden 2027 Starburst!', 3.2);
        }
      });
    }
    applyAudioGains();
  }
  function startRun(lv) {
    score = 0; scoreAtShowStart = 0; maxCombo = 0; bestComboRun = 0;
    startShow(lv || 1);
  }
  function startZen() {
    mode = 'zen';
    screen = 'play';
    level = 1;
    timeLeft = 0;
    levelCompleting = false;
    transitionPending = false;
    userPaused = false; blurPaused = false; gmPaused = false;
    combo = 0; ticket = null;
    events = [];
    toast('Zen Mode: No timer, pure fireworks bliss', 2.8);
    applyAudioGains();
  }

  function completeLevel() {
    if (mode !== 'main' || screen !== 'play' || levelCompleting === 'done') return;
    levelCompleting = 'done';
    let st = 1;
    if (timeLeft >= timeLimit * 0.28) st++;
    if (maxCombo >= 4 || timeLeft >= timeLimit * 0.5) st++;
    starsEarned = Math.min(3, st);
    score += 500 * starsEarned + Math.round(timeLeft) * 20;
    if (score > save.bestScore) save.bestScore = score;
    if (level + 1 > save.bestShow) save.bestShow = level + 1;
    screen = 'levelComplete';
    persist(true);
    sfxWin();
    for (let i = 0; i < 7; i++) {
      schedule(0.15 + i * 0.28, () => {
        const cx = W * 0.5 + (Math.sin(i * 2.1) * 0.24 * W);
        const cy = skyMidY() + (i % 2 === 0 ? -60 : 35);
        launchRocket(i % 3 === 0 ? 'golden' : SHELLS[i % 5].key, clamp(cx, 120, W - 120), clamp(cy, 150, groundY - 80), { ambient: false, scale: 0.9, noChain: true });
      });
    }
  }

  function goNextShow() {
    if (transitionPending) return;
    transitionPending = true;
    if (bridge) bridge.interstitial('next', 'next-show', () => { transitionPending = false; startShow(level + 1); });
    else { transitionPending = false; startShow(level + 1); }
  }
  function goRetryShow() {
    if (transitionPending) return;
    transitionPending = true;
    if (bridge) bridge.interstitial('next', 'retry-show', () => { transitionPending = false; score = scoreAtShowStart; startShow(level); });
    else { transitionPending = false; score = scoreAtShowStart; startShow(level); }
  }

  // ---------------- Fireworks launching & bursting ----------------
  function skyMidY() {
    const top = layout().skyTop;
    return top + (groundY - top) * 0.44;
  }
  function skySafeBox() {
    const top = layout().skyTop;
    const hw = Math.min(330, W * 0.28);
    return { x0: W * 0.5 - hw, x1: W * 0.5 + hw, y0: Math.max(top + 36, 148), y1: groundY - 70 };
  }
  let lastLaunchedType = 'peony';
  function launchRocket(typeKey, tx, ty, opts) {
    opts = opts || {};
    if (!TYPE_MAP[typeKey]) typeKey = 'peony';
    lastLaunchedType = typeKey;
    const clampedX = clamp(tx, 28, W - 28);
    const clampedY = clamp(ty, layout().skyTop + 20, groundY - 26);
    const sx = clamp(clampedX + (Math.random() - 0.5) * 90, 30, W - 30);
    const sy = groundY + 10;
    const dist = Math.hypot(clampedX - sx, clampedY - sy);
    rockets.push({
      sx, sy, tx: clampedX, ty: clampedY, x: sx, y: sy,
      t: 0, dur: 0.52 + dist / 1500, type: typeKey,
      ambient: !!opts.ambient, scale: opts.scale || 1,
      noChain: !!opts.noChain, sway: (Math.random() - 0.5) * 40
    });
    totalLaunched++;
    if (!opts.silent) sfxLaunch();
    return rockets[rockets.length - 1];
  }

  function onSkyTap(x, y) {
    if (screen !== 'play' || isFrozen()) return false;
    ensureAudio();
    idleTimer = 0;
    lastPlayerInputAt = simTime;
    // Rare hidden Golden 2027 Starburst: 1/30 chance on any tap (plus guaranteed on Show 3)
    const rollGolden = Math.random() < (1 / 30);
    launchRocket(rollGolden ? 'golden' : selectedShell, x, y, { scale: 1 });
    return true;
  }
  let lastPlayerInputAt = -99;

  function explode(x, y, typeKey, opts) {
    opts = opts || {};
    const info = TYPE_MAP[typeKey] || TYPE_MAP.peony;
    const scale = opts.scale || (opts.ambient ? 0.68 : 1);
    const pal = PALETTES[typeKey] || PALETTES.peony;

    // Combo & chain bookkeeping
    if (simTime - lastBurstAt < 1.55) combo++; else combo = 1;
    lastBurstAt = simTime;
    if (combo > maxCombo) maxCombo = combo;
    const mult = combo >= 10 ? 5 : combo >= 6 ? 4 : combo >= 3 ? 3 : combo >= 2 ? 2 : 1;

    const showComboUI = screen === 'play' && mode === 'main' && !opts.ambient && !opts.noChain;
    let chained = false;
    if (!opts.noChain && lastBurstPos && screen === 'play') {
      const d = Math.hypot(x - lastBurstPos.x, y - lastBurstPos.y);
      if (d < 240 && simTime - lastBurstTime < 1.5) {
        chained = true;
        chainCount++;
        if (showComboUI && simTime - lastChainTextAt > 1.25) {
          lastChainTextAt = simTime;
          addFloater((x + lastBurstPos.x) * 0.5, Math.min(y, lastBurstPos.y) - 58, chainCount % 3 === 0 ? 'CHAIN ×' + chainCount : 'CHAIN BURST!', '#4cc9f0', 21, 'chain');
        }
        // Ignite nearby rockets still climbing for chain reaction
        for (const r of rockets) {
          if (Math.hypot(r.x - x, r.y - y) < 310 && r.t < r.dur - 0.08) {
            r.t = r.dur - 0.08;
          }
        }
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          spawnParticle(x, y, Math.cos(a) * 210, Math.sin(a) * 210, { color: '#fff3b0', life: 0.5, size: 2, grav: 20, tail: 0.04 });
        }
      }
    }
    lastBurstPos = { x, y };
    lastBurstTime = simTime;

    if (showComboUI) {
      if (mult !== lastComboMult && mult >= 2) {
        addFloater(x, y + 4, 'COMBO ×' + mult, mult >= 5 ? '#ffd700' : '#ffd166', mult >= 5 ? 36 : 30, 'combo');
      }
      lastComboMult = mult;
    } else if (!showComboUI) {
      lastComboMult = mult;
    }

    sessionBursts++;
    save.totalBursts++;
    save.counts[typeKey] = (save.counts[typeKey] || 0) + 1;
    save.unlocked[typeKey] = true;
    lastAlbumKey = typeKey;
    if (!opts.ambient || sessionBursts % 4 === 0) persist(typeKey === 'golden');

    if (!opts.silent) {
      const base = opts.ambient ? 25 : (typeKey === 'golden' ? 400 : 90);
      addScore(base);
      sfxBoom(typeKey === 'golden' ? 1.5 : scale, typeKey);
    }

    // Core flash glow + ambient light + screen shake
    flashes.push({ x, y, r: (typeKey === 'golden' ? 290 : 200) * scale, age: 0, life: typeKey === 'golden' ? 0.42 : 0.28, color: info.glow });
    skyTint.color = info.glow;
    skyTint.power = Math.min(1, skyTint.power + (typeKey === 'golden' ? 0.75 : 0.35));
    shake = Math.max(shake, typeKey === 'golden' ? 11 : (chained ? 6 : 3.5) * scale);

    if (typeKey === 'chrysanthemum') {
      const n = Math.round(195 * Math.sqrt(scale));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
        const inner = i % 4 === 0;
        const sp = (inner ? 65 + Math.random() * 100 : 150 + Math.random() * 135) * scale;
        spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, { color: pal[i % pal.length], life: 1.85 + Math.random() * 0.9, size: 2.2 + Math.random() * 1.2, grav: 36, drag: 0.986, tail: 0.13 });
      }
    } else if (typeKey === 'peony') {
      const c1 = pal[sessionBursts % 3 === 0 ? 2 : 0];
      for (let i = 0; i < 160; i++) {
        const a = (i / 160) * Math.PI * 2 + (Math.random() - 0.5) * 0.05;
        const sp = (i % 4 === 0 ? 60 + Math.random() * 80 : 165 + Math.random() * 105) * scale;
        spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, { color: i % 4 === 0 ? pal[1] : c1, life: 1.65 + Math.random() * 0.65, size: 2.6 + Math.random() * 1.1, grav: 30, drag: 0.985, tail: 0.085 });
      }
      for (let i = 0; i < 58; i++) {
        const a = (i / 58) * Math.PI * 2;
        spawnParticle(x, y, Math.cos(a) * (75 + Math.random() * 35) * scale, Math.sin(a) * (75 + Math.random() * 35) * scale, { color: '#ffe66d', life: 1.4, size: 2.5, grav: 24, drag: 0.98, tail: 0.075 });
      }
    } else if (typeKey === 'willow') {
      for (let i = 0; i < 130; i++) {
        const a = (i / 130) * Math.PI * 2 + Math.random() * 0.05;
        const sp = (120 + Math.random() * 155) * scale;
        spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp * 0.92, { color: pal[i % 3], life: 3.2 + Math.random() * 1.2, size: 2.0 + Math.random() * 0.9, grav: 68, drag: 0.991, tail: 0.2 });
      }
    } else if (typeKey === 'ring') {
      const outerCol = ringCounter++ % 2 === 0 ? '#4cc9f0' : '#ff5d8f';
      const innerCol = ringCounter % 2 === 0 ? '#ffd166' : '#c77dff';
      for (let i = 0; i < 80; i++) {
        const a = (i / 80) * Math.PI * 2;
        const sp = 275 * scale;
        spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, { color: outerCol, life: 1.8, size: 2.9, grav: 24, drag: 0.988, tail: 0.065 });
      }
      for (let i = 0; i < 56; i++) {
        const a = (i / 56) * Math.PI * 2 + 0.05;
        const sp = 172 * scale;
        spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, { color: innerCol, life: 1.6, size: 2.7, grav: 20, drag: 0.988, tail: 0.065 });
      }
      for (let i = 0; i < 32; i++) {
        const a = Math.random() * 6.28;
        spawnParticle(x, y, Math.cos(a) * (30 + Math.random() * 50), Math.sin(a) * (30 + Math.random() * 50), { color: '#ffffff', life: 1.1, size: 2.2, grav: 20, drag: 0.98, tail: 0.05 });
      }
    } else if (typeKey === 'crackle') {
      for (let i = 0; i < 145; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (95 + Math.random() * 245) * scale;
        spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, { color: pal[i % pal.length], life: 1.4 + Math.random() * 0.85, size: 2.2 + Math.random() * 1.3, grav: 42, drag: 0.965, tail: 0.06, kind: 2 });
      }
    } else if (typeKey === 'golden') {
      for (let i = 0; i < 210; i++) {
        const a = (i / 210) * Math.PI * 2 + (Math.random() - 0.5) * 0.04;
        const sp = (i % 5 === 0 ? 110 + Math.random() * 90 : 195 + Math.random() * 165) * scale;
        spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, { color: pal[i % pal.length], life: 2.5 + Math.random() * 1.1, size: 2.4 + Math.random() * 1.3, grav: 36, drag: 0.985, tail: 0.12 });
      }
      for (let i = 0; i < 110; i++) {
        const a = (i / 110) * Math.PI * 2;
        spawnParticle(x, y, Math.cos(a) * 435 * scale, Math.sin(a) * 435 * scale, { color: '#ffe89a', life: 2.0, size: 2.9, grav: 28, drag: 0.985, tail: 0.09 });
      }
      // Glittering "2027" numeral formation
      const pts = getGlyphPoints();
      const cx = clamp(x, 172, W - 172), cy = clamp(y - 6, layout().skyTop + 80, groundY - 120);
      for (const pt of pts) {
        const a = Math.random() * Math.PI * 2;
        const sp = 40 + Math.random() * 110;
        spawnParticle(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp, { color: Math.random() < 0.3 ? '#fffbe6' : '#ffd700', life: 4.0 + Math.random() * 0.5, size: 3.4, grav: 0, drag: 0.96, tail: 0.02, kind: 1, tx: cx + pt.dx, ty: cy + pt.dy });
      }
      // Gold & festive confetti
      const confCols = ['#ffd700', '#ff4d8d', '#4cc9f0', '#ffe66d', '#ffffff'];
      for (let i = 0; i < 85; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6;
        const sp = 140 + Math.random() * 230;
        spawnParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, { color: confCols[i % confCols.length], life: 3.0 + Math.random() * 1.2, size: 4.2, grav: 62, drag: 0.988, tail: 0, kind: 3 });
      }
    }

    // Ticket progress
    if (mode === 'main' && ticket && !opts.ambient && !opts.noTicket) {
      for (const o of ticket.orders) {
        if (o.kind === 'type' && o.type === typeKey && o.got < o.need) o.got++;
        else if (o.kind === 'total' && o.got < o.need) o.got++;
        else if (o.kind === 'combo' && combo >= 3 && o.got < o.need) o.got++;
      }
      if (!levelCompleting && ticket.orders.every((o) => o.got >= o.need)) {
        levelCompleting = true;
        schedule(0.95, () => { if (screen === 'play' && mode === 'main') completeLevel(); });
      }
    }
  }
  let ringCounter = 0;

  function grantGrandFinale() {
    rewardCount++;
    grandFinales++;
    const box = skySafeBox();
    const cx = (box.x0 + box.x1) * 0.5;
    toast('GRAND FINALE! ' + (mode === 'main' ? 'Ticket Filled!' : 'Sky on Fire!'), 3.0);
    // Guaranteed Golden 2027 in the heart of the sky
    schedule(0.04, () => { launchRocket('golden', cx, box.y0 + (box.y1 - box.y0) * 0.32, { scale: 1.12, silent: false }); });
    const types = ['peony', 'ring', 'willow', 'chrysanthemum', 'crackle'];
    const positions = [
      [-0.85, 0.55], [0.85, 0.52], [-0.45, 0.22], [0.45, 0.2], [-0.9, 0.15], [0.9, 0.12],
      [0, 0.7], [-0.6, 0.78], [0.6, 0.76], [0, 0.06]
    ];
    for (let i = 0; i < positions.length; i++) {
      const px = cx + positions[i][0] * (box.x1 - box.x0) * 0.52;
      const py = box.y0 + (box.y1 - box.y0) * positions[i][1];
      const tk = types[i % types.length];
      schedule(0.16 + i * 0.13, ((tx, ty, key) => () => launchRocket(key, tx, ty, { scale: 0.95 }))(px, py, tk));
    }
    if (mode === 'main' && screen === 'play' && ticket) {
      for (const o of ticket.orders) o.got = o.need;
      levelCompleting = true;
      schedule(3.2, () => { if (screen === 'play' && mode === 'main') completeLevel(); });
    }
  }

  // ---------------- Simulation update ----------------
  function update(dt) {
    simTime += dt;
    if (!isFrozen()) {
      // Scheduled game events
      if (events.length) {
        const due = [];
        events = events.filter((e) => { if (e.at <= simTime) { due.push(e); return false; } return true; });
        for (const e of due) { try { e.fn(); } catch (err) {} }
      }
      // Ambient auto fireworks when player idle (every ~2s)
      idleTimer += dt;
      if (screen === 'menu' || screen === 'levelComplete' || (screen === 'play' && idleTimer > 2.0)) {
        autoTimer -= dt;
        if (autoTimer <= 0) {
          autoTimer = screen === 'play' ? 2.05 : 1.55;
          const box = skySafeBox();
          const ax = box.x0 + Math.random() * (box.x1 - box.x0);
          const ay = box.y0 + Math.random() * (box.y1 - box.y0);
          launchRocket(SHELLS[Math.floor(Math.random() * SHELLS.length)].key, ax, ay, { ambient: true, silent: screen !== 'menu' });
        }
      }
      if (mode === 'zen' && screen === 'play' && autoLaunch) {
        autoTimer -= dt;
        if (autoTimer <= 0) {
          autoTimer = 0.52;
          const box = skySafeBox();
          const tk = Math.random() < 0.65 ? selectedShell : SHELLS[Math.floor(Math.random() * SHELLS.length)].key;
          launchRocket(tk, box.x0 + Math.random() * (box.x1 - box.x0), box.y0 + Math.random() * (box.y1 - box.y0), { scale: 0.92 });
        }
      }
      if (screen === 'play' && mode === 'main' && timeLeft > 0) {
        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 0 && !levelCompleting) {
          screen = 'gameOver';
          combo = 0;
          persist(true);
          sfxBoom(0.5, 'soft');
        }
      }

      // Rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.t += dt;
        const u = Math.min(1, r.t / r.dur);
        const ease = 1 - Math.pow(1 - u, 2.1);
        r.x = r.sx + (r.tx - r.sx) * ease + Math.sin(u * Math.PI) * r.sway;
        r.y = r.sy + (r.ty - r.sy) * ease;
        for (let k = 0; k < 2; k++) {
          spawnParticle(r.x + (Math.random() - 0.5) * 3, r.y + 3, (Math.random() - 0.5) * 26, 60 + Math.random() * 50, {
            color: k === 0 ? '#ffd166' : '#ff9f1c', life: 0.3 + Math.random() * 0.18, size: 1.6, grav: 30, drag: 0.97, tail: 0.03
          });
        }
        if (u >= 1) {
          rockets.splice(i, 1);
          explode(r.tx, r.ty, r.type, { ambient: r.ambient, scale: r.scale, noChain: r.noChain });
        }
      }

      // Particles
      for (let i = 0; i < partCount; i++) {
        const p = particles[i];
        p.age += dt;
        const dead = p.age >= p.life || p.y > groundY + 70;
        if (dead) {
          partCount--;
          if (i !== partCount) {
            const tmp = particles[i]; particles[i] = particles[partCount]; particles[partCount] = tmp;
            i--;
          }
          continue;
        }
        if (p.kind === 1) {
          // Glyph particles: burst out briefly then spring into crisp 2027 digits
          if (p.age < 0.32) {
            const d = Math.pow(p.drag, dt * 60);
            p.vx *= d; p.vy *= d;
          } else {
            const hold = p.life - p.age < 0.7 ? 0.25 : 1;
            p.vx += ((p.tx - p.x) * 34 * hold - p.vx * 10) * dt;
            p.vy += ((p.ty - p.y) * 34 * hold - p.vy * 10 + 8) * dt;
          }
          p.x += p.vx * dt; p.y += p.vy * dt;
        } else if (p.kind === 3) {
          // Confetti flutter
          p.vy += p.grav * dt;
          p.vx += Math.sin(p.age * 9 + p.seed) * 60 * dt;
          p.vx *= 0.98;
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.rot += p.spin * dt;
        } else {
          p.vy += p.grav * dt;
          const d = Math.pow(p.drag, dt * 60);
          p.vx *= d; p.vy *= d;
          p.x += p.vx * dt; p.y += p.vy * dt;
        }
      }

      // Flashes & floaters
      for (let i = flashes.length - 1; i >= 0; i--) {
        flashes[i].age += dt;
        if (flashes[i].age >= flashes[i].life) flashes.splice(i, 1);
      }
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.age += dt; f.y -= 26 * dt;
        if (f.age >= f.life) floaters.splice(i, 1);
      }
      shake = Math.max(0, shake - dt * 28);
      skyTint.power = Math.max(0, skyTint.power - dt * 1.3);
      applyAudioGains();
    }
  }

  // ---------------- Responsive layout & buttons ----------------
  let L = null;
  function computeLayout() {
    const landscape = W / H >= 1.2;
    if (landscape) {
      const iconsW = 3 * 44 + 2 * 8; // 148
      const iconX = W - 12 - iconsW;
      const ticketW = Math.max(300, Math.min(446, iconX - 178 - 24));
      const ticketX = W * 0.5 - ticketW * 0.5;
      const ticketH = 96;
      // Zen album strip placement at top
      const albumW = 6 * 74 + 5 * 4;
      const albumCentered = (172 + albumW) > (iconX - 10);
      const zenAlbumY = albumCentered ? 60 : 10;
      const zenAlbumX = albumCentered ? Math.round((W - albumW) / 2) : Math.max(172, Math.round(W * 0.5 - albumW / 2 - 40));
      return {
        landscape: true, skyTop: mode === 'zen' ? Math.max(116, zenAlbumY + 86 + 8) : ticketH + 16, groundRatio: 0.88,
        leftPill: { x: 12, y: 10, w: 150, h: 44 },
        ticketRect: { x: ticketX, y: 10, w: ticketW, h: ticketH },
        albumRect: { x: zenAlbumX, y: zenAlbumY, w: albumW, h: 86 },
        icons: { x: iconX, y: 10, size: 44, gap: 8 }
      };
    }
    return {
      landscape: false, skyTop: mode === 'zen' ? 156 : 184, groundRatio: 0.865,
      leftPill: { x: 10, y: 8, w: 152, h: 44 },
      ticketRect: { x: 12, y: 60, w: W - 24, h: 114 },
      albumRect: { x: 12, y: 60, w: W - 24, h: 86 },
      icons: { x: W - 8 - (3 * 44 + 2 * 6), y: 8, size: 44, gap: 6 }
    };
  }
  function layout() {
    if (!L || L.w !== W || L.h !== H || L.mode !== mode) {
      L = computeLayout();
      L.w = W; L.h = H; L.mode = mode;
      groundY = Math.round(H * L.groundRatio);
    }
    return L;
  }

  let lastButtons = [];
  function buildButtons() {
    const b = [];
    const l = layout();
    const iconY = l.icons.y, isz = l.icons.size, igap = l.icons.gap, ix = l.icons.x;
    // Top-right music / sfx (+ pause during play)
    b.push({ id: 'musicToggle', icon: 'music', label: '', x: ix, y: iconY, w: isz, h: isz, active: save.musicOn });
    b.push({ id: 'sfxToggle', icon: 'sfx', label: '', x: ix + (isz + igap), y: iconY, w: isz, h: isz, active: save.sfxOn });
    if (screen === 'menu') {
      const bw = Math.min(320, W - 56), bx = W * 0.5 - bw * 0.5;
      const by = Math.round(H * (l.landscape ? 0.545 : 0.52));
      b.push({ id: 'play', label: 'Play', x: bx, y: by, w: bw, h: 58, kind: 'primary' });
      b.push({ id: 'playZen', label: 'Zen Mode', x: bx, y: by + 72, w: bw, h: 52, kind: 'secondary' });
    } else {
      if (screen === 'play') {
        b.push({ id: 'pauseToggle', icon: 'pause', label: '', x: ix + 2 * (isz + igap), y: iconY, w: isz, h: isz, active: userPaused });
      } else {
        b.push({ id: 'menu', icon: 'home', label: '', x: ix + 2 * (isz + igap), y: iconY, w: isz, h: isz });
      }
      if (screen !== 'play') {
        // Modal screens only show top bar controls and modal action buttons
      } else if (l.landscape) {
        const barH = 48;
        const by = H - barH - 12;
        const rewardW = Math.min(248, Math.round(W * 0.24));
        const homeW = 48, gap = 8;
        const shellW = Math.max(56, Math.min(112, Math.floor((W - 24 - homeW - rewardW - 6 * gap) / 5)));
        const groupW = 5 * shellW + 4 * gap + gap + homeW + gap + rewardW;
        const curX = Math.round((W - groupW) / 2);
        for (let i = 0; i < 5; i++) {
          const sh = SHELLS[i];
          b.push({ id: 'shell-' + sh.key, label: sh.short, color: sh.color, x: Math.round(curX + i * (shellW + gap)), y: by, w: shellW, h: barH, kind: 'shell', active: selectedShell === sh.key });
        }
        const hx = curX + 5 * (shellW + gap);
        const rx = hx + homeW + gap;
        b.push({ id: 'homeBtn', label: '', icon: 'home', x: Math.round(hx), y: by, w: homeW, h: barH, kind: 'iconOnly' });
        const label = bridge && bridge.mode === 'clean' ? 'Grand Finale (Free)' : (mode === 'main' ? 'Watch Ad: Grand Finale (Fills Ticket)' : 'Watch Ad: Grand Finale');
        b.push({ id: 'reward', label: label, x: Math.round(rx), y: by, w: rewardW, h: barH, kind: 'reward' });
        if (mode === 'zen') {
          b.push({ id: 'autoToggle', label: autoLaunch ? 'Auto: ON' : 'Auto: OFF', x: 12, y: 64, w: 144, h: 44, kind: 'secondary' });
        }
      } else {
        // Portrait controls
        const pad = 12, innerW = W - pad * 2, gap = 5;
        const shW = (innerW - gap * 4) / 5;
        const shY = H - 140;
        for (let i = 0; i < 5; i++) {
          const sh = SHELLS[i];
          b.push({ id: 'shell-' + sh.key, label: sh.short, color: sh.color, x: Math.round(pad + i * (shW + gap)), y: shY, w: Math.floor(shW), h: 48, kind: 'shell', active: selectedShell === sh.key });
        }
        if (mode === 'zen') {
          const halfW = (innerW - 8) / 2;
          b.push({ id: 'autoToggle', label: autoLaunch ? 'Auto-Launch: ON' : 'Auto-Launch: OFF', x: pad, y: H - 82, w: Math.floor(halfW), h: 50, kind: 'secondary' });
          const rl = bridge && bridge.mode === 'clean' ? 'Grand Finale (Free)' : 'Watch Ad: Grand Finale';
          b.push({ id: 'reward', label: rl, x: Math.round(pad + halfW + 8), y: H - 82, w: Math.floor(halfW), h: 50, kind: 'reward' });
        } else {
          const rl = bridge && bridge.mode === 'clean' ? 'Grand Finale (Free)' : 'Watch Ad: Grand Finale (Fills Ticket)';
          b.push({ id: 'reward', label: rl, x: pad, y: H - 82, w: innerW, h: 50, kind: 'reward' });
        }
      }

      // Modal buttons (drawn last, handled first in hit test)
      if (screen === 'levelComplete') {
        const mw = Math.min(380, W - 40), mx = W * 0.5 - mw * 0.5;
        const my = Math.round(H * 0.27);
        b.push({ id: 'nextLevel', label: 'Next Show', x: mx + 20, y: my + 196, w: mw - 40, h: 52, kind: 'primary', modal: true });
        b.push({ id: 'menuModal', label: 'Main Menu', x: mx + 20, y: my + 260, w: mw - 40, h: 46, kind: 'secondary', modal: true });
      } else if (screen === 'gameOver') {
        const mw = Math.min(380, W - 40), mx = W * 0.5 - mw * 0.5;
        const my = Math.round(H * 0.27);
        b.push({ id: 'retry', label: 'Retry Show', x: mx + 20, y: my + 164, w: mw - 40, h: 52, kind: 'primary', modal: true });
        b.push({ id: 'menuModal', label: 'Main Menu', x: mx + 20, y: my + 228, w: mw - 40, h: 46, kind: 'secondary', modal: true });
      }
    }
    // Remove duplicate id entries (keep last)
    const map = {};
    for (const btn of b) map[btn.id] = btn;
    lastButtons = Object.keys(map).map((k) => map[k]);
    return lastButtons;
  }

  function handleButton(id) {
    ensureAudio();
    if (id === 'musicToggle') { save.musicOn = !save.musicOn; persist(false); applyAudioGains(); return true; }
    if (id === 'sfxToggle') { save.sfxOn = !save.sfxOn; applyAudioGains(); sfxClick(); return true; }
    if (id === 'play') { sfxClick(); startRun(1); return true; }
    if (id === 'playZen') { sfxClick(); startZen(); return true; }
    if (id === 'menu' || id === 'menuModal' || id === 'homeBtn') {
      sfxClick(); screen = 'menu'; mode = 'main'; userPaused = false; autoLaunch = false; events = []; persist(true);
      applyAudioGains(); return true;
    }
    if (id.indexOf('shell-') === 0) {
      selectedShell = id.slice(6);
      sfxClick();
      return true;
    }
    if (id === 'autoToggle') { autoLaunch = !autoLaunch; autoTimer = 0; sfxClick(); return true; }
    if (id === 'pauseToggle') {
      if (screen === 'play') { userPaused = !userPaused; applyAudioGains(); sfxClick(); }
      return true;
    }
    if (id === 'nextLevel') {
      if (screen !== 'levelComplete' && screen !== 'play') return false;
      goNextShow();
      return true;
    }
    if (id === 'retry') { goRetryShow(); return true; }
    if (id === 'reward') {
      if (screen !== 'play') return false;
      sfxClick();
      if (bridge && typeof bridge.rewarded === 'function') {
        bridge.rewarded('grand-finale', () => { grantGrandFinale(); }, () => { toast('Ad not available right now', 2.6); });
      } else {
        toast('Ad not available right now', 2.6);
      }
      return true;
    }
    return false;
  }
  function sfxOnSafeToggle() { return save.sfxOn; }

  // ---------------- Pointer & keyboard input ----------------
  function pointerDown(clientX, clientY) {
    ensureAudio();
    if (screen !== 'play') { blurPaused = false; userPaused = false; applyAudioGains(); }
    buildButtons();
    // Check topmost buttons first (reverse order so modal buttons win)
    for (let i = lastButtons.length - 1; i >= 0; i--) {
      const b = lastButtons[i];
      if (clientX >= b.x && clientX <= b.x + b.w && clientY >= b.y && clientY <= b.y + b.h) {
        // When paused by blur/Esc, allow toggles & pause button, otherwise tap resumes first
        if ((blurPaused || userPaused) && screen === 'play' && b.id !== 'musicToggle' && b.id !== 'sfxToggle' && b.id !== 'pauseToggle') {
          userPaused = false; blurPaused = false; applyAudioGains();
          return;
        }
        handleButton(b.id);
        return;
      }
    }
    if (blurPaused || userPaused) {
      blurPaused = false; userPaused = false; applyAudioGains(); return;
    }
    if (screen === 'play') onSkyTap(clientX, clientY);
  }
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pointerDown(e.clientX, e.clientY);
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    ensureAudio();
    if (e.key === 'm' || e.key === 'M') handleButton('musicToggle');
    else if (e.key === 'n' || e.key === 'N') handleButton('sfxToggle');
    else if (e.key === 'Escape') {
      if (screen === 'play') { userPaused = !userPaused; blurPaused = false; applyAudioGains(); }
    } else if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      if (blurPaused || userPaused) { blurPaused = false; userPaused = false; applyAudioGains(); }
      else if (screen === 'menu') handleButton('play');
      else if (screen === 'play') {
        const box = skySafeBox();
        onSkyTap(box.x0 + Math.random() * (box.x1 - box.x0), box.y0 + Math.random() * (box.y1 - box.y0));
      }
    } else if (e.key === 'r' || e.key === 'R') {
      if (screen === 'play' || screen === 'gameOver') goRetryShow();
    } else if (e.key >= '1' && e.key <= '5') {
      selectedShell = SHELLS[Number(e.key) - 1].key;
    }
  });

  // Blur / visibility pause & mute contract
  function triggerBlurPause() {
    if (screen === 'play') blurPaused = true;
    else blurPaused = true;
    applyAudioGains();
  }
  window.addEventListener('blur', triggerBlurPause);
  window.addEventListener('focus', () => {
    // Stay on Paused overlay until the player taps/clicks to continue
    applyAudioGains();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) triggerBlurPause();
    applyAudioGains();
  });

  // ---------------- Rendering ----------------
  function resize() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    L = null;
    layout();
    buildBackground();
  }
  window.addEventListener('resize', resize);

  function buildBackground() {
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = Math.round(W * dpr);
    bgCanvas.height = Math.round(H * dpr);
    const g = bgCanvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Sky gradient (built once per resize)
    const sky = g.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#050819');
    sky.addColorStop(0.32, '#0d1540');
    sky.addColorStop(0.62, '#1c1b57');
    sky.addColorStop(0.85, '#3b2166');
    sky.addColorStop(1, '#652d6b');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, groundY + 4);

    // Static stars
    g.fillStyle = '#dfeaff';
    for (const s of stars) {
      g.globalAlpha = 0.25 + 0.45 * ((Math.sin(s.ph) + 1) / 2);
      g.beginPath(); g.arc(s.x * W, s.y * groundY, s.r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;

    // Moon & halo (kept clear of HUD panels)
    const mx = W * (W / H >= 1.2 ? 0.86 : 0.85);
    const my = W / H >= 1.2 ? Math.max(148, H * 0.2) : H * 0.125;
    g.drawImage(getGlow('#bcd4ff'), mx - 110, my - 110, 220, 220);
    g.fillStyle = '#f4f1de';
    g.beginPath(); g.arc(mx, my, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1e1d57';
    g.beginPath(); g.arc(mx + 8, my - 5, 18, 0, Math.PI * 2); g.fill();

    // Far skyline
    let x = 0, i = 0;
    while (x < W) {
      const bw = 26 + ((i * 37) % 34);
      const bh = 42 + ((i * 53 + 19) % 105);
      g.fillStyle = '#171945';
      g.fillRect(x, groundY - bh, bw + 1, bh);
      if (i % 4 === 0) {
        g.fillRect(x + bw * 0.45, groundY - bh - 18, 2, 18);
      }
      x += bw; i++;
    }

    // Ferris wheel structure on far right skyline
    ferris.r = Math.max(34, Math.min(64, W * 0.048, H * 0.095));
    ferris.x = W * 0.85;
    ferris.y = groundY - ferris.r - 26;
    g.strokeStyle = '#26285e';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(ferris.x, ferris.y, ferris.r, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(ferris.x - ferris.r * 0.65, groundY); g.lineTo(ferris.x, ferris.y); g.lineTo(ferris.x + ferris.r * 0.65, groundY);
    g.stroke();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.beginPath(); g.moveTo(ferris.x, ferris.y); g.lineTo(ferris.x + Math.cos(a) * ferris.r, ferris.y + Math.sin(a) * ferris.r); g.stroke();
    }

    // Suspension bridge on left
    const bx0 = 0, bx1 = Math.min(W * 0.36, 460), deckY = groundY - 20;
    g.strokeStyle = '#222459';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(bx0, deckY); g.lineTo(bx1, deckY); g.stroke();
    const t1 = bx0 + (bx1 - bx0) * 0.28, t2 = bx0 + (bx1 - bx0) * 0.74, topY = groundY - 88;
    g.fillStyle = '#222459';
    g.fillRect(t1 - 3, topY, 6, groundY - topY);
    g.fillRect(t2 - 3, topY, 6, groundY - topY);
    g.strokeStyle = '#2f3170';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(bx0, deckY - 10);
    g.quadraticCurveTo((bx0 + t1) / 2, deckY - 14, t1, topY + 4);
    g.quadraticCurveTo((t1 + t2) / 2, deckY - 28, t2, topY + 4);
    g.quadraticCurveTo((t2 + bx1) / 2, deckY - 10, bx1, deckY - 10);
    g.stroke();
    for (let lx = t1; lx <= t2; lx += 12) {
      const u = (lx - t1) / (t2 - t1);
      const ly = (1 - u) * (1 - u) * (topY + 4) + 2 * (1 - u) * u * (deckY - 28) + u * u * (topY + 4);
      g.fillStyle = '#ffd166';
      g.fillRect(lx - 1, ly - 1, 2.5, 2.5);
    }

    // Near skyline with warm lit windows
    x = 0; i = 0;
    while (x < W) {
      const bw = 32 + ((i * 43 + 11) % 42);
      const bh = 26 + ((i * 71 + 7) % 74);
      const by = groundY - bh;
      g.fillStyle = '#0c0f29';
      g.fillRect(x, by, bw, bh);
      for (let wy = by + 6; wy < groundY - 6; wy += 9) {
        for (let wx = x + 4; wx < x + bw - 5; wx += 8) {
          const h = (wx * 13 + wy * 7) % 17;
          if (h < 6) {
            g.fillStyle = h % 2 === 0 ? 'rgba(255,209,102,0.85)' : 'rgba(255,158,67,0.65)';
            g.fillRect(wx, wy, 3.5, 4.5);
          }
        }
      }
      x += bw + ((i % 3 === 0) ? 4 : 0); i++;
    }

    // Water strip
    const wg = g.createLinearGradient(0, groundY, 0, H);
    wg.addColorStop(0, '#1a1745');
    wg.addColorStop(0.4, '#101335');
    wg.addColorStop(1, '#07091d');
    g.fillStyle = wg;
    g.fillRect(0, groundY, W, H - groundY);
    g.fillStyle = 'rgba(255,209,102,0.16)';
    for (let k = 0; k < 90; k++) {
      const lx = (k * 97) % W;
      const ly = groundY + 4 + ((k * 29) % Math.max(8, H - groundY - 8));
      g.fillRect(lx, ly, 8 + (k % 5) * 5, 1.5);
    }
    // Shore line glow
    g.fillStyle = 'rgba(255,180,120,0.35)';
    g.fillRect(0, groundY - 1, W, 2);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function fitFont(c, text, maxW, basePx, weight, family) {
    let px = basePx;
    const fam = family || '"Trebuchet MS", "Avenir Next", Arial, sans-serif';
    while (px > 7) {
      c.font = (weight || 700) + ' ' + px + 'px ' + fam;
      if (c.measureText(text).width <= maxW) return px;
      px -= 0.5;
    }
    return px;
  }

  function drawIcon(b, color) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (b.icon === 'music') {
      ctx.beginPath(); ctx.arc(cx - 5, cy + 6, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 6, cy + 3, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 1.5, cy + 6); ctx.lineTo(cx - 1.5, cy - 9); ctx.lineTo(cx + 9.5, cy - 12); ctx.lineTo(cx + 9.5, cy + 3); ctx.stroke();
      if (!b.active) { ctx.strokeStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(cx - 11, cy - 11); ctx.lineTo(cx + 11, cy + 11); ctx.stroke(); }
    } else if (b.icon === 'sfx') {
      ctx.beginPath(); ctx.moveTo(cx - 11, cy - 4); ctx.lineTo(cx - 5, cy - 4); ctx.lineTo(cx + 2, cy - 10); ctx.lineTo(cx + 2, cy + 10); ctx.lineTo(cx - 5, cy + 4); ctx.lineTo(cx - 11, cy + 4); ctx.closePath(); ctx.fill();
      if (b.active) {
        ctx.beginPath(); ctx.arc(cx + 3, cy, 6, -0.9, 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 3, cy, 11, -0.8, 0.8); ctx.stroke();
      } else {
        ctx.strokeStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(cx + 5, cy - 6); ctx.lineTo(cx + 13, cy + 6); ctx.moveTo(cx + 13, cy - 6); ctx.lineTo(cx + 5, cy + 6); ctx.stroke();
      }
    } else if (b.icon === 'pause') {
      ctx.fillRect(cx - 7, cy - 9, 5, 18); ctx.fillRect(cx + 2, cy - 9, 5, 18);
    } else if (b.icon === 'home') {
      ctx.beginPath(); ctx.moveTo(cx - 10, cy - 1); ctx.lineTo(cx, cy - 10); ctx.lineTo(cx + 10, cy - 1); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 7, cy - 3); ctx.lineTo(cx - 7, cy + 9); ctx.lineTo(cx + 7, cy + 9); ctx.lineTo(cx + 7, cy - 3); ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawButton(b) {
    ctx.save();
    if (b.icon) {
      roundRect(ctx, b.x, b.y, b.w, b.h, 11);
      ctx.fillStyle = 'rgba(18,22,58,0.78)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,215,130,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
      drawIcon(b, b.active ? '#ffe8a3' : '#c8cde8');
      ctx.restore();
      return;
    }
    if (b.kind === 'primary') {
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, '#ffd166'); g.addColorStop(0.5, '#ff9f1c'); g.addColorStop(1, '#ff5d6c');
      roundRect(ctx, b.x, b.y, b.w, b.h, 26);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#fff3b0'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#1d1033';
      ctx.font = '900 27px "Arial Black", Impact, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    } else if (b.kind === 'secondary') {
      roundRect(ctx, b.x, b.y, b.w, b.h, 22);
      ctx.fillStyle = 'rgba(30,34,86,0.88)'; ctx.fill();
      ctx.strokeStyle = 'rgba(130,200,255,0.7)'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#e6f0ff';
      fitFont(ctx, b.label, b.w - 14, 20, 800);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    } else if (b.kind === 'shell') {
      roundRect(ctx, b.x, b.y, b.w, b.h, 11);
      ctx.fillStyle = b.active ? 'rgba(255,214,102,0.24)' : 'rgba(15,19,50,0.84)';
      ctx.fill();
      ctx.strokeStyle = b.active ? b.color : 'rgba(150,165,230,0.35)';
      ctx.lineWidth = b.active ? 2.4 : 1.2;
      ctx.stroke();
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x + b.w / 2, b.y + 13, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.drawImage(getGlow(b.color), b.x + b.w / 2 - 11, b.y + 2, 22, 22);
      ctx.fillStyle = b.active ? '#fff6d6' : '#e3e8ff';
      fitFont(ctx, b.label, b.w - 8, 12.5, 800);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h - 14);
    } else if (b.kind === 'iconOnly') {
      roundRect(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = 'rgba(20,24,62,0.88)'; ctx.fill();
      ctx.strokeStyle = 'rgba(150,180,255,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
      drawIcon(b, '#e6ecff');
    } else if (b.kind === 'reward') {
      const g = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
      g.addColorStop(0, '#5b21b6'); g.addColorStop(0.5, '#b5179e'); g.addColorStop(1, '#f72585');
      roundRect(ctx, b.x, b.y, b.w, b.h, 13);
      ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#fff8dc';
      fitFont(ctx, b.label, b.w - 12, 13.5, 800);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    }
    ctx.restore();
  }

  function drawMiniBurst(cx, cy, color, r) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(a) * r * 0.25, cy + Math.sin(a) * r * 0.25);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.stroke();
    ctx.fillStyle = '#fff8dc';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawTicket() {
    const l = layout();
    const r = l.ticketRect;
    if (mode === 'zen') {
      // 6-card album collection strip (with full English names & burst counts)
      ctx.save();
      const ar = l.albumRect;
      const gap = 4;
      const cw = (ar.w - 5 * gap) / 6;
      const sy = ar.y;
      for (let i = 0; i < 6; i++) {
        const t = ALL_TYPES[i];
        const unlocked = !!save.unlocked[t.key];
        const cnt = save.counts[t.key] || 0;
        const x = ar.x + i * (cw + gap);
        roundRect(ctx, x, sy, cw, ar.h, 10);
        ctx.fillStyle = unlocked ? 'rgba(24,28,72,0.9)' : 'rgba(12,14,36,0.82)';
        ctx.fill();
        ctx.strokeStyle = unlocked ? t.color : 'rgba(120,130,180,0.3)';
        ctx.lineWidth = unlocked ? 1.6 : 1; ctx.stroke();
        if (unlocked) drawMiniBurst(x + cw / 2, sy + 20, t.color, 11);
        else {
          ctx.fillStyle = 'rgba(160,170,210,0.45)';
          ctx.font = '900 21px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('?', x + cw / 2, sy + 21);
        }
        ctx.fillStyle = unlocked ? '#fff5d6' : 'rgba(180,185,215,0.55)';
        fitFont(ctx, unlocked ? t.name : 'Locked', cw - 11, 10, 700);
        ctx.textAlign = 'center';
        ctx.fillText(unlocked ? t.name : 'Locked', x + cw / 2, sy + 48);
        ctx.fillStyle = unlocked ? t.color : 'rgba(150,155,190,0.5)';
        ctx.font = '700 10px Arial';
        ctx.fillText(cnt + 'x', x + cw / 2, sy + 68);
      }
      ctx.restore();
      return;
    }

    if (!ticket) return;
    ctx.save();
    roundRect(ctx, r.x, r.y, r.w, r.h, 14);
    ctx.fillStyle = 'rgba(14,17,44,0.93)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.78)';
    ctx.lineWidth = 1.8; ctx.stroke();
    // Ticket notch dots
    ctx.fillStyle = '#101333';
    ctx.beginPath(); ctx.arc(r.x, r.y + r.h * 0.5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r.x + r.w, r.y + r.h * 0.5, 5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#ffd166';
    ctx.font = '800 11.5px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const titleStr = 'SHOW TICKET · SHOW ' + level;
    ctx.fillText(titleStr, r.x + 16, r.y + 17);
    if (r.w >= 400) {
      ctx.fillStyle = 'rgba(255,235,190,0.62)';
      ctx.font = '700 10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('New Year 2027 Collection', r.x + r.w * 0.6, r.y + 17);
    }

    // Timer inside ticket header right
    const tsec = Math.ceil(timeLeft);
    const timStr = Math.floor(tsec / 60) + ':' + String(tsec % 60).padStart(2, '0');
    ctx.fillStyle = timeLeft < 10 ? '#ff4d6d' : '#ffd166';
    ctx.font = '900 14px "Arial Black", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(timStr, r.x + r.w - 15, r.y + 17);
    ctx.strokeStyle = timeLeft < 10 ? '#ff4d6d' : '#ffd166'; ctx.lineWidth = 1.5;
    const clockX = r.x + r.w - 52 - (timStr.length - 4) * 4, clockY = r.y + 17;
    ctx.beginPath(); ctx.arc(clockX - 8, clockY, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(clockX - 8, clockY - 3); ctx.lineTo(clockX - 8, clockY); ctx.lineTo(clockX - 5.5, clockY + 1.5); ctx.stroke();

    const n = ticket.orders.length;
    const chipGap = 8, pad = 12;
    const chipW = (r.w - pad * 2 - chipGap * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
      const o = ticket.orders[i];
      const cx = r.x + pad + i * (chipW + chipGap);
      const cy = r.y + (l.landscape ? 30 : 31), ch = r.h - (l.landscape ? 37 : 40);
      roundRect(ctx, cx, cy, chipW, ch, 8);
      ctx.fillStyle = o.got >= o.need ? 'rgba(80,220,140,0.2)' : 'rgba(255,255,255,0.07)';
      ctx.fill();
      // Line 1: label with colored dot centered as a group
      ctx.font = '800 11px "Trebuchet MS", Arial, sans-serif';
      const lw = Math.min(chipW - 24, (ctx.measureText(o.label).width || 50));
      ctx.fillStyle = o.color;
      ctx.beginPath(); ctx.arc(cx + chipW / 2 - lw / 2 - 5, cy + 14, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4f6ff';
      fitFont(ctx, o.label, chipW - 26, 11, 800);
      ctx.textAlign = 'center';
      ctx.fillText(o.label, cx + chipW / 2 + 4, cy + 14);
      // Line 2: big progress count centered
      ctx.fillStyle = o.got >= o.need ? '#7bf1a8' : '#ffd166';
      ctx.font = '900 15px Arial';
      ctx.fillText(o.got + ' / ' + o.need, cx + chipW / 2, cy + ch - 19);
      // Progress bar
      const pw = chipW - 16;
      roundRect(ctx, cx + 8, cy + ch - 8, pw, 4, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
      if (o.got > 0) {
        roundRect(ctx, cx + 8, cy + ch - 8, Math.max(5, pw * Math.min(1, o.got / o.need)), 4, 2);
        ctx.fillStyle = o.got >= o.need ? '#7bf1a8' : o.color; ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawLeftPill() {
    const r = layout().leftPill;
    ctx.save();
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fillStyle = 'rgba(14,17,44,0.82)'; ctx.fill();
    ctx.strokeStyle = 'rgba(130,160,255,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = '900 15px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(String(score).replace(/\B(?=(\d{3})+(?!\d))/g, ','), r.x + 12, r.y + 15);
    ctx.fillStyle = '#aeb8e8'; ctx.font = '700 10px Arial';
    ctx.fillText(mode === 'zen' ? 'Zen Bursts: ' + sessionBursts : 'Combo: ×' + Math.max(1, combo >= 10 ? 5 : combo >= 6 ? 4 : combo >= 3 ? 3 : combo >= 2 ? 2 : 1), r.x + 12, r.y + 32);
    ctx.restore();
  }

  function drawBrandTag() {
    ctx.save();
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(255,230,170,0.55)';
    ctx.font = '700 11px "Trebuchet MS", Arial, sans-serif';
    if (layout().landscape) ctx.fillText('New Year 2027 Collection', W - 14, groundY - 6);
    ctx.restore();
  }

  function renderWorld() {
    // Background
    ctx.drawImage(bgCanvas, 0, 0, W, H);
    // Twinkling stars
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < stars.length; i += 2) {
      const s = stars[i];
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(simTime * 2.2 + s.ph));
      ctx.globalAlpha = a;
      ctx.fillRect(s.x * W - 0.8, s.y * groundY - 0.8, 1.8, 1.8);
    }
    ctx.globalAlpha = 1;

    // Ferris wheel rotating colored lights
    const fcols = ['#ff5d8f', '#4cc9f0', '#ffd166', '#b5e48c'];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2 + simTime * 0.18;
      const fx = ferris.x + Math.cos(a) * ferris.r, fy = ferris.y + Math.sin(a) * ferris.r;
      ctx.fillStyle = fcols[k % 4];
      ctx.fillRect(fx - 1.6, fy - 1.6, 3.2, 3.2);
    }

    // Apply screen shake to world objects
    ctx.save();
    if (shake > 0.1) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    // Pass A: additive soft neon halos & flashes (subtle, never washes out colors)
    ctx.globalCompositeOperation = 'lighter';
    for (const fl of flashes) {
      const u = fl.age / fl.life;
      const alpha = (1 - u) * (1 - u);
      const r = fl.r * (0.6 + 0.45 * u);
      ctx.globalAlpha = alpha * 0.42;
      ctx.drawImage(getGlow(fl.color), fl.x - r, fl.y - r, r * 2, r * 2);
    }
    if (skyTint.power > 0.02) {
      ctx.globalAlpha = skyTint.power * 0.13;
      ctx.drawImage(getGlow(skyTint.color), W * 0.5 - W * 0.7, groundY - H * 0.55, W * 1.4, H * 0.9);
    }
    // Soft bloom sprites behind a subset of bright stars
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < partCount; i += 3) {
      const p = particles[i];
      if (p.kind === 3 || p.kind === 1 || p.age / p.life > 0.5) continue;
      ctx.drawImage(getGlow(p.color), p.x - 14, p.y - 14, 28, 28);
    }

    // Rocket streaks & heads
    for (const r of rockets) {
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(r.x, r.y + 14); ctx.lineTo(r.x, r.y); ctx.stroke();
      ctx.drawImage(getGlow('#ffb703'), r.x - 14, r.y - 14, 28, 28);
      ctx.fillStyle = '#fffbe6';
      ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, Math.PI * 2); ctx.fill();
    }

    // Pass B: saturated star bodies in source-over (vivid pink/gold/cyan, no additive white-out)
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round';
    for (let i = 0; i < partCount; i++) {
      const p = particles[i];
      const u = p.age / p.life;
      if (p.kind === 3) {
        ctx.globalAlpha = u > 0.75 ? (1 - u) * 4 : 0.95;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.28, p.size, Math.max(0.8, p.size * 0.56 * Math.abs(Math.cos(p.age * 6 + p.seed))));
        ctx.restore();
        continue;
      }
      if (p.kind === 1) {
        // Crisp sparkling glyph points for 2027
        const endFade = p.age > p.life - 0.7 ? (p.life - p.age) / 0.7 : 1;
        const tw = (Math.floor(simTime * 18 + p.seed) % 5 === 0) ? 0.65 : 1;
        ctx.globalAlpha = Math.max(0, endFade) * tw;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.62, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      let alpha = u < 0.5 ? 1 : (1 - (u - 0.5) / 0.5);
      if (u > 0.6 && ((Math.floor(simTime * 24 + p.seed) % 2) === 0)) alpha *= (p.kind === 2 ? 0.12 : 0.38);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * (1 - u * 0.35);
      ctx.beginPath();
      ctx.moveTo(p.x - p.vx * p.tail, p.y - p.vy * p.tail);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.fillStyle = p.color;
      const hs = p.size * 0.95;
      ctx.fillRect(p.x - hs * 0.5, p.y - hs * 0.5, hs, hs);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Water reflection shimmer of skyTint
    if (skyTint.power > 0.02) {
      ctx.save();
      ctx.globalAlpha = skyTint.power * 0.16;
      ctx.drawImage(getGlow(skyTint.color), W * 0.5 - 300, groundY - 10, 600, (H - groundY) * 1.5);
      ctx.restore();
    }

    // Floating texts (only during active show)
    if (screen !== 'play') { return; }
    for (const f of floaters) {
      const u = f.age / f.life;
      ctx.save();
      ctx.globalAlpha = u < 0.15 ? u / 0.15 : (1 - (u - 0.15) / 0.85);
      ctx.font = '900 ' + f.size + 'px "Arial Black", Impact, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,10,45,0.9)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawMenuOverlay() {
    const l = layout();
    // Soft dark vignette behind title block for readability (no external assets)
    ctx.save();
    const cx = W * 0.5;
    const titleY = Math.round(H * (l.landscape ? 0.25 : 0.26));
    // Collection ribbon
    roundRect(ctx, cx - 128, titleY - 56, 256, 26, 13);
    ctx.fillStyle = 'rgba(255,209,102,0.16)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#ffe8a3'; ctx.font = '700 12px "Trebuchet MS", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('New Year 2027 Collection', cx, titleY - 43);

    // Main title (two-tone festive gold & coral-white)
    const maxW = Math.min(W - 44, 920);
    const lines = l.landscape && W < 760 ? [GAME_TITLE] : [GAME_TITLE];
    const t = lines[0];
    const px = fitFont(ctx, t, maxW, l.landscape ? 82 : Math.min(62, W * 0.135), 900, '"Arial Black", Impact, sans-serif');
    ctx.font = '900 ' + px + 'px "Arial Black", Impact, sans-serif';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#2a1245'; ctx.lineWidth = 12;
    ctx.strokeText(t, cx, titleY + 14);
    const tg = ctx.createLinearGradient(0, titleY - 30, 0, titleY + 50);
    tg.addColorStop(0, '#fff6cc'); tg.addColorStop(0.45, '#ffd166'); tg.addColorStop(1, '#ff6b8b');
    ctx.fillStyle = tg;
    ctx.fillText(t, cx, titleY + 14);

    const subSize = l.landscape ? 21 : Math.min(18, W * 0.043);
    ctx.font = '400 ' + subSize + 'px "Trebuchet MS", Arial, sans-serif';
    const subW = ctx.measureText('Tap the night sky. Paint the New Year.').width + 36;
    roundRect(ctx, cx - subW / 2, titleY + 74 - 19, subW, 38, 19);
    ctx.fillStyle = 'rgba(12,14,40,0.62)'; ctx.fill();
    ctx.fillStyle = '#e6ecff';
    ctx.fillText('Tap the night sky. Paint the New Year.', cx, titleY + 74);

    // Stats footer above ground
    ctx.fillStyle = 'rgba(235,240,255,0.78)';
    ctx.font = '700 13px "Trebuchet MS", Arial, sans-serif';
    const unlockedCount = ALL_TYPES.filter((x) => save.unlocked[x.key]).length;
    ctx.fillText('Best Score ' + save.bestScore.toLocaleString('en-US') + '   ·   Album ' + unlockedCount + '/6   ·   Shows up to ' + save.bestShow, cx, H - 24);
    ctx.restore();
  }

  function drawModal() {
    if (screen !== 'levelComplete' && screen !== 'gameOver') return;
    ctx.save();
    ctx.fillStyle = 'rgba(6,8,26,0.45)';
    ctx.fillRect(0, 0, W, H);
    const mw = Math.min(380, W - 40), mx = W * 0.5 - mw * 0.5;
    const mh = screen === 'levelComplete' ? 322 : 290;
    const my = Math.round(H * 0.27) - 10;
    roundRect(ctx, mx, my, mw, mh, 22);
    ctx.fillStyle = 'rgba(20,22,62,0.95)'; ctx.fill();
    ctx.strokeStyle = screen === 'levelComplete' ? '#ffd166' : '#ff8fa3'; ctx.lineWidth = 2.4; ctx.stroke();

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (screen === 'levelComplete') {
      ctx.fillStyle = '#ffd166'; ctx.font = '900 28px "Arial Black", Impact, sans-serif';
      ctx.fillText('Show Complete!', W * 0.5, my + 38);
      // Stars
      for (let i = 0; i < 3; i++) {
        const sx = W * 0.5 + (i - 1) * 54, sy = my + 88;
        drawStar(sx, sy, 22, i < starsEarned ? '#ffd166' : 'rgba(255,255,255,0.16)');
      }
      ctx.fillStyle = '#e6ecff'; ctx.font = '700 15px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('Show ' + level + '  ·  Score ' + score.toLocaleString('en-US'), W * 0.5, my + 134);
      ctx.fillStyle = '#aeb8e8'; ctx.font = '700 13px Arial';
      ctx.fillText('Best Combo: ' + maxCombo + '   ·   Time left: ' + Math.ceil(timeLeft) + 's', W * 0.5, my + 160);
    } else {
      ctx.fillStyle = '#ff8fa3'; ctx.font = '900 25px "Arial Black", Impact, sans-serif';
      fitFont(ctx, "Show's Over — Try Again", mw - 32, 25, 900, '"Arial Black", Impact, sans-serif');
      ctx.fillText("Show's Over — Try Again", W * 0.5, my + 38);
      ctx.fillStyle = '#e6ecff'; ctx.font = '700 14px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText('Show ' + level + ' ticket was almost there!', W * 0.5, my + 84);
      ctx.fillStyle = '#aeb8e8'; ctx.font = '700 13px Arial';
      ctx.fillText('Tip: Chain nearby bursts for big combos', W * 0.5, my + 112);
    }
    ctx.restore();
  }
  function drawStar(cx, cy, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      else ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawPauseOverlay() {
    if (!blurPaused && !userPaused) return;
    ctx.save();
    ctx.fillStyle = 'rgba(5,8,26,0.62)';
    ctx.fillRect(0, 0, W, H);
    roundRect(ctx, W * 0.5 - 210, H * 0.5 - 62, 420, 124, 20);
    ctx.fillStyle = 'rgba(20,24,66,0.94)'; ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.font = '900 28px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('Paused', W * 0.5, H * 0.5 - 20);
    ctx.fillStyle = '#e6ecff'; ctx.font = '700 16px "Trebuchet MS", Arial, sans-serif';
    ctx.fillText('Tap to Continue / Press Space', W * 0.5, H * 0.5 + 24);
    ctx.restore();
  }

  function drawToast() {
    if (!toastText || simTime > toastUntil) return;
    ctx.save();
    const alpha = Math.min(1, (toastUntil - simTime) / 0.4);
    ctx.globalAlpha = alpha;
    ctx.font = '800 14px "Trebuchet MS", Arial, sans-serif';
    const tw = ctx.measureText(toastText).width + 36;
    const tx = W * 0.5 - tw * 0.5;
    const ty = layout().skyTop + 8;
    roundRect(ctx, tx, ty, tw, 32, 16);
    ctx.fillStyle = 'rgba(20,16,52,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#ffe8a3'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(toastText, W * 0.5, ty + 16);
    ctx.restore();
  }

  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderWorld();
    if (screen === 'menu') {
      drawMenuOverlay();
      drawBrandTag();
    } else {
      drawTicket();
      drawLeftPill();
      if (screen === 'levelComplete' || screen === 'gameOver') drawModal();
    }
    const btns = buildButtons();
    for (const b of btns) drawButton(b);
    if (screen !== 'menu') drawToast();
    drawPauseOverlay();
  }

  // ---------------- Main loop ----------------
  let lastTs = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (manualStep) {
      // Keep compositor surface fresh for Page.captureScreenshot without advancing sim
      render();
      lastTs = ts;
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
  }

  resize();
  buildButtons();
  requestAnimationFrame(frame);

  // ---------------- Test & capture API ----------------
  function snapshot() {
    buildButtons();
    return {
      title: GAME_TITLE,
      screen, mode, level, score, bestScore: save.bestScore,
      timeLeft, timeLimit, starsEarned,
      buttons: lastButtons.map((b) => ({ id: b.id, label: b.label || '', x: b.x, y: b.y, w: b.w, h: b.h })),
      rockets: rockets.length, particles: partCount,
      totalLaunched, sessionBursts, chainCount, combo, maxCombo,
      rewardCount, grandFinales,
      adPaused: adPauseCount > 0, adPauseCount, blurPaused, userPaused, gmPaused,
      frozen: isFrozen(),
      musicOn: save.musicOn, sfxOn: save.sfxOn,
      audioMuted: isMutedNow() || (!save.musicOn && !save.sfxOn),
      audioCtxState: audioCtx ? audioCtx.state : 'none',
      selectedShell, autoLaunch, lastLaunchedType,
      ticket: ticket ? ticket.orders.map((o) => ({ kind: o.kind, type: o.type, label: o.label, need: o.need, got: o.got })) : null,
      album: ALL_TYPES.map((t) => ({ key: t.key, name: t.name, unlocked: !!save.unlocked[t.key], count: save.counts[t.key] || 0 })),
      totalBursts: save.totalBursts,
      skyRect: { x: 40, y: layout().skyTop, w: W - 80, h: Math.max(80, groundY - layout().skyTop - 20) },
      simTime, lastToast: simTime < toastUntil ? toastText : '',
      bridgeMode: bridge ? bridge.mode : 'none',
      storageOK: storageOK
    };
  }

  window.__game = {
    title: GAME_TITLE,
    state: snapshot,
    tapButton: function (id) { buildButtons(); return handleButton(id); },
    pointerDown: function (x, y) { pointerDown(x, y); },
    tapAt: function (x, y) { return onSkyTap(x, y); },
    launchShell: function (typeKey, x, y, opts) { ensureAudio(); return !!launchRocket(typeKey, x, y, opts); },
    burstNow: function (typeKey, x, y, opts) { explode(x, y, typeKey || 'peony', opts || {}); render(); return true; },
    setShell: function (k) { selectedShell = k; },
    grantRewardDirect: function () { grantGrandFinale(); },
    forceCompleteLevel: function () {
      if (ticket) for (const o of ticket.orders) o.got = o.need;
      completeLevel();
    },
    setTimeLeft: function (v) { timeLeft = v; },
    stepSeconds: function (sec) {
      const n = Math.round(sec * 60);
      for (let i = 0; i < n; i++) update(1 / 60);
      render();
    },
    setManualStep: function (flag) { manualStep = !!flag; if (!flag) lastTs = 0; },
    advanceCapture: function (dt) {
      manualStep = true;
      update(dt);
      render();
      return canvas.toDataURL('image/jpeg', 0.92);
    },
    renderNow: function () { render(); },
    resetSave: function () {
      save = defaultSave();
      persist(false);
    },
    startForCapture: function (lv) {
      manualStep = true;
      score = 0; scoreAtShowStart = 0; maxCombo = 4; chainCount = 0; sessionBursts = 0;
      startShow(lv || 1);
      const box = skySafeBox();
      // Pre-burst 2 fireworks so frame 0 is already a spectacular active show
      explode(box.x0 + (box.x1 - box.x0) * 0.24, box.y0 + (box.y1 - box.y0) * 0.36, 'peony', { scale: 1.0, noChain: true, noTicket: true });
      for (let i = 0; i < 22; i++) update(1 / 60);
      explode(box.x0 + (box.x1 - box.x0) * 0.76, box.y0 + (box.y1 - box.y0) * 0.46, 'chrysanthemum', { scale: 1.05, noChain: true, noTicket: true });
      for (let i = 0; i < 13; i++) update(1 / 60);
      launchRocket('ring', W * 0.5, skyMidY() - 40, { scale: 1 });
      launchRocket('willow', box.x0 + (box.x1 - box.x0) * 0.3, skyMidY() + 30, { scale: 1 });
      render();
      return true;
    }
  };
})();

(function () {
  'use strict';

  var canvas = document.getElementById('stage');
  var ctx = canvas.getContext('2d');

  var FLAVORS = [
    { id: 'redbean', name: 'Red Bean', short: 'Bean', lava: '#A84A44', lavaHi: '#E07A6E', skin: '#FFF5E8', shade: '#EAD8C2', garnish: '#8E3B35' },
    { id: 'matcha', name: 'Matcha', short: 'Matcha', lava: '#5E9E48', lavaHi: '#9AD178', skin: '#F1F7E8', shade: '#D5E5C3', garnish: '#4E8A3A' },
    { id: 'strawberry', name: 'Strawberry', short: 'Berry', lava: '#FF5D86', lavaHi: '#FFA2B8', skin: '#FFF0F4', shade: '#F3D3DC', garnish: '#E8466E' },
    { id: 'lemon', name: 'Lemon', short: 'Lemon', lava: '#F2B718', lavaHi: '#FFE16B', skin: '#FFFBEB', shade: '#F0E2B4', garnish: '#E9A80C' },
    { id: 'taro', name: 'Taro Milk', short: 'Taro', lava: '#9B6FD0', lavaHi: '#CBA8F5', skin: '#F5EFFC', shade: '#DED0F0', garnish: '#8A5CC2' },
    { id: 'gold', name: 'Golden Lava', short: 'Gold', lava: '#FFB800', lavaHi: '#FFE985', skin: '#FFF0B8', shade: '#F2CD62', garnish: '#E59A00' }
  ];
  var GOLD_INDEX = 5;
  var SAVE_KEY = 'mochi_pop_save_v1';

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutBack(t) {
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
  function easeOutQuad(t) { return 1 - (1 - t) * (1 - t); }

  var seedState = 123456789;
  try {
    var m = (location.search || '').match(/[?&]seed=(\d+)/);
    if (m) seedState = parseInt(m[1], 10) >>> 0 || 123456789;
  } catch (e) {}
  function rand() {
    seedState |= 0; seedState = (seedState + 0x6D2B79F5) | 0;
    var t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }

  var save = { bestScore: 0, bestLevel: 1, dex: [false, false, false, false, false, false], musicOn: true, sfxOn: true, totalPops: 0 };
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        save.bestScore = Math.max(0, Number(p.bestScore) || 0);
        save.bestLevel = Math.max(1, Number(p.bestLevel) || 1);
        if (Array.isArray(p.dex)) for (var i = 0; i < 6; i++) save.dex[i] = !!p.dex[i];
        if (typeof p.musicOn === 'boolean') save.musicOn = p.musicOn;
        if (typeof p.sfxOn === 'boolean') save.sfxOn = p.sfxOn;
        save.totalPops = Math.max(0, Number(p.totalPops) || 0);
      }
    }
  } catch (e) {}

  var saveTimer = null;
  function persistNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {}
  }
  function queueSave(cloudToo) {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(persistNow, 150);
    if (cloudToo && window.GameBridge && GameBridge.cloudSave) {
      try { GameBridge.cloudSave({ bestScore: save.bestScore, bestLevel: save.bestLevel, dex: save.dex, totalPops: save.totalPops }); } catch (e) {}
    }
  }

  // Audio (WebAudio synthesized BGM + SFX)
  var audioCtx = null, masterGain = null, musicGain = null, sfxGain = null;
  var bgmTimer = null, bgmStep = 0;
  var BGM_NOTES = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
                523.25, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 392.0];
  var BASS = [261.63, 220.0, 174.61, 196.0];

  function ensureAudio() {
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.7;
        masterGain.connect(audioCtx.destination);
        musicGain = audioCtx.createGain();
        musicGain.connect(masterGain);
        sfxGain = audioCtx.createGain();
        sfxGain.connect(masterGain);
        updateAudioGains();
        bgmTimer = setInterval(scheduleBgm, 210);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
    } catch (e) {}
  }

  function tone(freq, dur, type, vol, dest, slideTo) {
    try {
      if (!audioCtx || !dest) return;
      var now = audioCtx.currentTime;
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, now);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(dest);
      o.start(now); o.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function scheduleBgm() {
    if (!audioCtx || !musicAudible()) return;
    var n = BGM_NOTES[bgmStep % BGM_NOTES.length];
    if (bgmStep % 2 === 0) tone(n, 0.26, 'triangle', 0.11, musicGain);
    if (bgmStep % 8 === 0) tone(BASS[Math.floor(bgmStep / 8) % BASS.length], 0.7, 'sine', 0.10, musicGain);
    bgmStep++;
  }

  function playPopSfx(isGold) {
    if (!sfxAudible()) return;
    tone(720, 0.11, 'sine', 0.32, sfxGain, 210);
    tone(1180, 0.08, 'triangle', 0.16, sfxGain, 520);
    setTimeout(function () { tone(310, 0.16, 'triangle', 0.22, sfxGain, 120); }, 165);
    if (isGold) {
      var notes = [784, 988, 1175, 1568];
      for (var i = 0; i < notes.length; i++) {
        (function (f, d) { setTimeout(function () { tone(f, 0.25, 'sine', 0.2, sfxGain); }, d); })(notes[i], 170 + i * 55);
      }
    }
  }
  function playUiSfx() { if (sfxAudible()) tone(620, 0.09, 'triangle', 0.16, sfxGain, 880); }
  function playWinSfx() {
    if (!sfxAudible()) return;
    var notes = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < notes.length; i++) {
      (function (f, d) { setTimeout(function () { tone(f, 0.35, 'triangle', 0.22, sfxGain); }, d); })(notes[i], i * 85);
    }
  }

  // Game state
  var G = {
    screen: 'menu', // menu | play | levelComplete | gameOver | paused
    prevScreen: 'play',
    mode: 'level', // level | zen
    level: 1,
    score: 0,
    bestScore: save.bestScore,
    orders: [],
    timeLeft: 60,
    levelTime: 60,
    zenLevel: 1,
    zenPops: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    goldenChances: 0,
    goldenGrantedTotal: 0,
    popCount: 0,
    adPauseCount: 0,
    blurPaused: false,
    manualPaused: false,
    externalPause: false,
    toast: '',
    toastTimer: 0,
    shake: 0,
    animTime: 0,
    flash: 0,
    levelStars: 3,
    particles: [],
    floats: [],
    rings: [],
    splats: [],
    confetti: [],
    hintActive: true,
    mochis: []
  };

  function isAdPaused() { return G.adPauseCount > 0; }
  function isFrozen() {
    return isAdPaused() || G.blurPaused || G.externalPause || (document.hidden === true);
  }
  function musicAudible() { return save.musicOn && !isFrozen(); }
  function sfxAudible() { return save.sfxOn && !isFrozen(); }
  function isAudioMuted() { return isFrozen() || (!save.musicOn && !save.sfxOn); }

  function updateAudioGains() {
    try {
      if (!audioCtx) return;
      musicGain.gain.setTargetAtTime(musicAudible() ? 0.85 : 0.0001, audioCtx.currentTime, 0.02);
      sfxGain.gain.setTargetAtTime(sfxAudible() ? 1 : 0.0001, audioCtx.currentTime, 0.01);
    } catch (e) {}
  }

  function setAdPaused(flag) {
    if (flag) G.adPauseCount += 1;
    else G.adPauseCount = 0;
    updateAudioGains();
  }

  function showToast(msg) {
    G.toast = msg;
    G.toastTimer = 2.4;
  }

  function makeFlavorIndex(forceGold) {
    if (forceGold) return GOLD_INDEX;
    var r = rand();
    if (r < 1 / 50) return GOLD_INDEX;
    return Math.floor(rand() * 5);
  }

  function makeMochi(slot, flavorIdx) {
    return {
      slot: slot,
      flavor: flavorIdx !== undefined ? flavorIdx : makeFlavorIndex(false),
      state: 'idle', // idle | bursting
      t: 0,
      spawnT: 1, // 0..1 pop-in
      nextFlavor: -1
    };
  }

  function resetBoard(forceFlavors) {
    G.mochis = [];
    for (var i = 0; i < 5; i++) {
      G.mochis.push(makeMochi(i, forceFlavors ? forceFlavors[i] : undefined));
    }
    // Avoid starting with duplicates-only board: guarantee 3 distinct regular flavors.
    if (!forceFlavors) {
      var used = {};
      for (var j = 0; j < 5; j++) {
        var f = G.mochis[j].flavor;
        if (f === GOLD_INDEX || used[f]) {
          var alt = Math.floor(rand() * 5), tries = 0;
          while (used[alt] && tries < 10) { alt = (alt + 1) % 5; tries++; }
          G.mochis[j].flavor = alt;
          f = alt;
        }
        used[f] = true;
      }
    }
  }

  function buildLevelOrders(lv) {
    var pool = [0, 1, 2, 3, 4];
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var count = lv === 1 ? 2 : (lv === 2 ? 2 : 3);
    var need = lv === 1 ? 4 : (lv === 2 ? 5 : Math.min(8, 4 + Math.floor(lv / 2)));
    var orders = [];
    for (var k = 0; k < count; k++) orders.push({ flavor: pool[k], need: need, got: 0 });
    return orders;
  }

  function startLevel(lv, mode) {
    G.mode = mode || G.mode || 'level';
    G.level = lv;
    G.orders = G.mode === 'level' ? buildLevelOrders(lv) : [];
    G.levelTime = G.mode === 'level' ? Math.max(42, 62 - lv * 2) : 9999;
    G.timeLeft = G.levelTime;
    G.zenPops = 0;
    G.zenLevel = 1;
    G.combo = 0;
    G.comboTimer = 0;
    G.screen = 'play';
    G.blurPaused = false;
    G.manualPaused = false;
    G.particles.length = 0; G.floats.length = 0; G.rings.length = 0;
    resetBoard();
    updateAudioGains();
  }

  function popMochi(m, px, py) {
    if (m.state !== 'idle' || G.screen !== 'play' || isFrozen()) return { hit: false };
    var f = m.flavor;
    var boosted = G.goldenChances > 0;
    if (boosted) {
      G.goldenChances -= 1;
      f = GOLD_INDEX;
      m.flavor = f;
    }
    var isGold = f === GOLD_INDEX;
    m.state = 'bursting';
    m.t = 0;
    m.burstDone = false;
    m.popPoints = isGold ? 5 : 1;
    m.px = px; m.py = py;

    G.popCount += 1;
    save.totalPops += 1;
    G.score += m.popPoints * (isGold ? 1 : 1);
    G.combo = G.comboTimer > 0 ? G.combo + 1 : 1;
    G.comboTimer = 2.4;
    if (G.combo > G.bestCombo) G.bestCombo = G.combo;

    if (G.mode === 'level') {
      if (isGold) {
        // Golden Lava is a blend: advances every active flavor order.
        for (var i = 0; i < G.orders.length; i++) G.orders[i].got = Math.min(G.orders[i].need, G.orders[i].got + 1);
      } else {
        for (var j = 0; j < G.orders.length; j++) {
          if (G.orders[j].flavor === f) G.orders[j].got = Math.min(G.orders[j].need, G.orders[j].got + 1);
        }
      }
    } else {
      G.zenPops += 1;
      G.score += Math.max(0, G.combo - 1); // combo bonus in Zen
    }

    var newDex = false;
    if (!save.dex[f]) {
      save.dex[f] = true;
      newDex = true;
    }
    if (G.score > save.bestScore) { save.bestScore = G.score; G.bestScore = save.bestScore; }
    if (G.level > save.bestLevel) { save.bestLevel = G.level; }
    G.hintActive = false;
    playPopSfx(isGold);
    queueSave(isGold || newDex);
    return { hit: true, flavor: f, gold: isGold, score: G.score, newDex: newDex, goldenChances: G.goldenChances };
  }

  function triggerBurstFx(m) {
    var fl = FLAVORS[m.flavor];
    var x = m.px, y = m.py;
    var isGold = m.flavor === GOLD_INDEX;
    G.shake = isGold ? 10 : 6;
    G.splats.push({ x: x, y: y, color: fl.lava, hi: fl.lavaHi, r: (isGold ? 82 : 62) * (0.9 + rand() * 0.25), life: 3.4, t: 0, seed: rand() * 100 });
    G.rings.push({ x: x, y: y, r: 20, maxR: isGold ? 210 : 145, t: 0, life: 0.45, color: fl.lavaHi });
    if (isGold) G.rings.push({ x: x, y: y, r: 10, maxR: 250, t: 0, life: 0.6, color: '#FFF3B0' });

    var drops = isGold ? 34 : 24;
    for (var i = 0; i < drops; i++) {
      var a = (Math.PI * 2 * i) / drops + rand() * 0.25;
      var sp = 140 + rand() * (isGold ? 460 : 340);
      G.particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120 - rand() * 120,
        r: 4 + rand() * (isGold ? 9 : 7), color: i % 3 === 0 ? fl.lavaHi : fl.lava,
        t: 0, life: 0.65 + rand() * 0.5, grav: 920, kind: 'drop'
      });
    }
    for (var s = 0; s < (isGold ? 22 : 10); s++) {
      var a2 = rand() * Math.PI * 2, sp2 = 180 + rand() * 420;
      G.particles.push({
        x: x, y: y, vx: Math.cos(a2) * sp2, vy: Math.sin(a2) * sp2 - 80,
        r: isGold ? 7 + rand() * 6 : 4 + rand() * 4, color: isGold ? (s % 2 ? '#FFD54A' : '#FFF6C2') : '#FFFFFF',
        t: 0, life: 0.55 + rand() * 0.45, grav: 500, kind: isGold ? 'star' : 'speck', spin: rand() * 6
      });
    }
    var label = isGold ? '+5' : '+' + m.popPoints;
    var subTxt = isGold ? 'GOLDEN LAVA!' : (m.newDex ? fl.short + ' NEW!' : fl.short);
    G.floats.push({ x: x + (m.slot % 2 === 0 ? -14 : 14), y: y - 48, text: label, sub: subTxt, color: isGold ? '#E59A00' : '#5B3428', t: 0, life: 1.05, big: isGold });
    
    checkRoundEnd();
  }

  function allOrdersDone() {
    for (var i = 0; i < G.orders.length; i++) if (G.orders[i].got < G.orders[i].need) return false;
    return G.orders.length > 0;
  }

  function checkRoundEnd() {
    if (G.screen !== 'play') return;
    if (G.mode === 'level' && allOrdersDone()) {
      G.toast = ''; G.toastTimer = 0;
      var ratio = G.timeLeft / G.levelTime;
      G.levelStars = ratio > 0.45 ? 3 : (ratio > 0.2 ? 2 : 1);
      G.score += Math.round(G.timeLeft) * 2 + G.levelStars * 10;
      if (G.score > save.bestScore) { save.bestScore = G.score; G.bestScore = save.bestScore; }
      if (G.level >= save.bestLevel) save.bestLevel = G.level + 1;
      spawnConfetti(80);
      playWinSfx();
      queueSave(true);
      setTimeout(function () {
        if (G.screen === 'play' && allOrdersDone()) G.screen = 'levelComplete';
      }, 480);
    }
  }

  function spawnConfetti(n) {
    var cols = ['#FF7A9A', '#FFD24A', '#7FB069', '#9B6FD0', '#5CC8FF', '#FF9F43'];
    for (var i = 0; i < n; i++) {
      G.confetti.push({
        x: 200 + rand() * 1200, y: -20 - rand() * 400, vx: (rand() - 0.5) * 160, vy: 140 + rand() * 240,
        w: 8 + rand() * 10, h: 5 + rand() * 8, color: cols[i % cols.length], rot: rand() * 6.28, vr: (rand() - 0.5) * 8, t: 0, life: 3.5
      });
    }
  }

  // Layout
  var view = { w: 1280, h: 720, dpr: 1, scale: 0.8, offX: 0, offY: 0, LW: 1600, LH: 900, portrait: false };
  var L = {};

  function computeLayout() {
    var w = view.w, h = view.h;
    var aspect = w / h;
    view.portrait = aspect < 1.25;
    if (view.portrait) {
      view.LW = 780;
      view.LH = 780 / aspect;
      view.scale = w / view.LW;
    } else {
      view.LH = 900;
      view.LW = 900 * aspect;
      view.scale = h / view.LH;
    }
    view.offX = 0; view.offY = 0;
    canvas.width = Math.round(w * view.dpr);
    canvas.height = Math.round(h * view.dpr);

    L.buttons = [];
    if (view.portrait) {
      L.panelX = 28; L.panelW = view.LW - 56;
      L.panelH = 462;
      L.panelY = view.LH - (L.panelH + 18 + 96 + 28); // bottom-anchored card + reward button
      L.plateR = clamp((L.panelY - 258 - 222) * 0.45, 140, 272);
      L.plateCX = view.LW / 2;
      L.plateCY = (222 + (L.panelY - 258)) / 2;
      L.mochiR = Math.min(76, L.plateR * 0.29);
        } else {
      L.safeRight = Math.min(view.LW - 24, 1385);
      L.safeLeft = view.LW >= 1400 ? 215 : 24;
      L.panelW = Math.min(495, view.LW * 0.41);
      L.panelX = L.safeRight - L.panelW;
      L.panelY = 118;
      L.panelH = 634;
      var zoneL = L.safeLeft, zoneR = L.panelX - 14;
      L.plateCX = (zoneL + zoneR) / 2;
      L.plateR = Math.min(246, (zoneR - zoneL) * 0.37);
      L.plateCY = 448;
      L.mochiR = Math.min(74, L.plateR * 0.30);
    }
  }

  function resize() {
    view.w = window.innerWidth || 1280;
    view.h = window.innerHeight || 720;
    view.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    computeLayout();
    render();
  }

  function addButton(id, x, y, w, h, label, opts) {
    opts = opts || {};
    L.buttons.push({ id: id, x: x, y: y, w: w, h: h, label: label, opts: opts });
  }

  function mochiSlotPos(slot) {
    var R = L.plateR, cx = L.plateCX, cy = L.plateCY;
    var coords = [
      [-0.44, -0.31], [0.44, -0.31], [-0.47, 0.30], [0.47, 0.30], [0, 0.03]
    ];
    var c = coords[slot] || coords[4];
    return { x: cx + c[0] * R, y: cy + c[1] * R };
  }

  function toClient(lx, ly) {
    return { x: lx * view.scale + view.offX, y: ly * view.scale + view.offY };
  }
  function toLogical(cx, cy) {
    return { x: (cx - view.offX) / view.scale, y: (cy - view.offY) / view.scale };
  }

  function showRewardedFlow() {
    if (G.goldenChances > 0) { showToast('Golden Chances already active!'); return; }
    if (window.GameBridge) {
      GameBridge.rewarded('golden-chances', function () {
        G.goldenChances += 3;
        G.goldenGrantedTotal += 1;
        // Turn one ready mochi golden immediately as a visual spark.
        for (var i = 0; i < G.mochis.length; i++) {
          if (G.mochis[i].state === 'idle') { G.mochis[i].flavor = GOLD_INDEX; break; }
        }
        G.rings.push({ x: L.plateCX, y: L.plateCY, r: 40, maxR: 340, t: 0, life: 0.7, color: '#FFD24A' });
        G.floats.push({ x: L.plateCX, y: L.plateCY - 30, text: '+3 GOLDEN!', sub: '3 pops turn Golden Lava', color: '#E59A00', t: 0, life: 1.8, big: true });
        playWinSfx();
        showToast('+3 Golden Chances!');
      }, function (reason) {
        showToast(reason === 'dismissed' ? 'Watch the full ad to earn Golden Chances' : 'Ad not available right now');
      });
    } else {
      showToast('Ad not available right now');
    }
  }

  function nextLevelFlow() {
    if (window.GameBridge) {
      GameBridge.interstitial('next', 'next-level', function () {
        startLevel(G.level + 1, 'level');
      });
    } else {
      startLevel(G.level + 1, 'level');
    }
  }

  function retryFlow() {
    if (window.GameBridge) {
      GameBridge.interstitial('next', 'retry-round', function () {
        startLevel(G.mode === 'level' ? G.level : 1, G.mode);
      });
    } else {
      startLevel(G.mode === 'level' ? G.level : 1, G.mode);
    }
  }

  function triggerButton(id) {
    if (id === 'music') {
      save.musicOn = !save.musicOn;
      ensureAudio(); updateAudioGains(); persistNow();
      playUiSfx();
      return true;
    }
    if (id === 'sfx') {
      save.sfxOn = !save.sfxOn;
      ensureAudio(); updateAudioGains(); persistNow();
      playUiSfx();
      return true;
    }
    if (id === 'menuBtn') {
      if (G.screen === 'play') {
        G.prevScreen = 'play';
        G.screen = 'paused';
        G.blurPaused = false;
      } else if (G.screen === 'paused') {
        resumePlay();
      }
      return true;
    }
    if (G.blurPaused) {
      resumePlay();
      return true;
    }
    if (id === 'playLevel') {
      ensureAudio();
      playUiSfx();
      if (window.GameBridge) GameBridge.interstitial('start', 'start-level-rush', function () { startLevel(1, 'level'); });
      else startLevel(1, 'level');
      return true;
    }
    if (id === 'playZen') {
      ensureAudio();
      playUiSfx();
      if (window.GameBridge) GameBridge.interstitial('start', 'start-endless-zen', function () { startLevel(1, 'zen'); });
      else startLevel(1, 'zen');
      return true;
    }
    if (id === 'reward') {
      ensureAudio();
      showRewardedFlow();
      return true;
    }
    if (id === 'nextLevel') {
      nextLevelFlow();
      return true;
    }
    if (id === 'retry') {
      retryFlow();
      return true;
    }
    if (id === 'resume') {
      resumePlay();
      return true;
    }
    if (id === 'restart') {
      G.screen = 'play';
      retryFlow();
      return true;
    }
    if (id === 'home') {
      G.screen = 'menu';
      G.blurPaused = false;
      persistNow();
      return true;
    }
    if (id === 'continueZen') {
      G.screen = 'play';
      return true;
    }
    return false;
  }

  function resumePlay() {
    G.blurPaused = false;
    G.manualPaused = false;
    G.screen = G.prevScreen || 'play';
    updateAudioGains();
  }

  function handleLogicalTap(lx, ly) {
    ensureAudio();
    // Top utility buttons always clickable (except frozen by ad).
    if (!isAdPaused()) {
      for (var i = L.buttons.length - 1; i >= 0; i--) {
        var b = L.buttons[i];
        if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
          triggerButton(b.id);
          return { button: b.id };
        }
      }
    }
    if (G.blurPaused) { resumePlay(); return { resumed: true }; }
    if (isFrozen() || G.screen !== 'play') return { hit: false };
    for (var m = G.mochis.length - 1; m >= 0; m--) {
      var mo = G.mochis[m];
      var p = mochiSlotPos(mo.slot);
      var dx = lx - p.x, dy = ly - p.y;
      if (Math.sqrt(dx * dx + dy * dy) <= L.mochiR + 12) {
        return popMochi(mo, p.x, p.y);
      }
    }
    // Miss ripple on plate
    G.rings.push({ x: lx, y: ly, r: 8, maxR: 46, t: 0, life: 0.35, color: '#FFFFFF' });
    return { hit: false, reason: 'miss' };
  }

  var activePointers = {};
  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    ensureAudio();
    var rect = canvas.getBoundingClientRect();
    var cx = (e.clientX - rect.left) * (view.w / rect.width);
    var cy = (e.clientY - rect.top) * (view.h / rect.height);
    var p = toLogical(cx, cy);
    activePointers[e.pointerId] = { x: p.x, y: p.y, t: performance.now() };
    handleLogicalTap(p.x, p.y);
  }, { passive: false });
  window.addEventListener('pointerup', function (e) { delete activePointers[e.pointerId]; });
  window.addEventListener('pointercancel', function (e) { delete activePointers[e.pointerId]; });

  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    ensureAudio();
    if (e.code === 'KeyM') triggerButton('music');
    else if (e.code === 'KeyN') triggerButton('sfx');
    else if (e.code === 'Escape') {
      if (G.screen === 'play') { G.prevScreen = 'play'; G.screen = 'paused'; }
      else if (G.screen === 'paused') resumePlay();
    } else if (e.code === 'KeyR' && G.screen === 'play') {
      retryFlow();
    } else if (e.code === 'Space' || e.code === 'Enter') {
      if (G.blurPaused) { resumePlay(); e.preventDefault(); return; }
      if (isFrozen()) return;
      if (G.screen === 'menu') triggerButton('playLevel');
      else if (G.screen === 'levelComplete' || G.screen === 'gameOver') triggerButton(G.screen === 'levelComplete' ? 'nextLevel' : 'retry');
      else if (G.screen === 'play') {
        // Pop the ready mochi with longest idle time / center first
        var best = null;
        for (var i = 0; i < G.mochis.length; i++) {
          if (G.mochis[i].state === 'idle') { best = G.mochis[i]; if (best.flavor === 1 || best.flavor === 2) break; }
        }
        if (best) { var p = mochiSlotPos(best.slot); popMochi(best, p.x, p.y); }
      }
      e.preventDefault();
    }
  });

  function handleBlur() {
    persistNow();
    if (G.screen === 'play') G.blurPaused = true;
    updateAudioGains();
  }
  window.addEventListener('blur', handleBlur);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) handleBlur();
    else updateAudioGains();
  });
  window.addEventListener('pagehide', persistNow);
  window.addEventListener('resize', resize);

  if (window.GameBridge) {
    try {
      GameBridge.init({ setAdPaused: setAdPaused, onExternalPause: function (flag) { G.externalPause = !!flag; updateAudioGains(); } });
      GameBridge.cloudLoad(function (d) {
        if (d && typeof d === 'object') {
          if (typeof d.bestScore === 'number' && d.bestScore > save.bestScore) { save.bestScore = d.bestScore; G.bestScore = d.bestScore; }
          if (typeof d.bestLevel === 'number' && d.bestLevel > save.bestLevel) save.bestLevel = d.bestLevel;
          if (Array.isArray(d.dex)) for (var i = 0; i < 6; i++) if (d.dex[i]) save.dex[i] = true;
          persistNow();
        }
      });
    } catch (e) {}
  }

  // Update simulation
  function update(dt) {
    if (isFrozen()) return;
    G.animTime += dt;
    for (var i = 0; i < G.mochis.length; i++) {
      var m = G.mochis[i];
      if (m.state === 'bursting') {
        m.t += dt;
        if (!m.burstDone && m.t >= 0.19) {
          m.burstDone = true;
          triggerBurstFx(m);
        }
        if (m.t >= 1.02) {
          m.flavor = makeFlavorIndex(false);
          m.state = 'idle';
          m.spawnT = 0;
        }
      } else if (m.spawnT < 1) {
        m.spawnT = Math.min(1, m.spawnT + dt / 0.34);
      }
    }
    if (G.screen === 'play') {
      if (G.mode === 'level') {
        G.timeLeft -= dt;
        if (G.timeLeft <= 0) {
          G.timeLeft = 0;
          if (allOrdersDone()) { G.screen = 'levelComplete'; }
          else { G.screen = 'gameOver'; playUiSfx(); }
        }
      }
      if (G.comboTimer > 0) {
        G.comboTimer -= dt;
        if (G.comboTimer <= 0) G.combo = 0;
      }
    }
    if (G.toastTimer > 0) {
      G.toastTimer -= dt;
      if (G.toastTimer <= 0) G.toast = '';
    }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 34);
    for (var p = G.particles.length - 1; p >= 0; p--) {
      var pt = G.particles[p];
      pt.t += dt;
      pt.vy += pt.grav * dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      if (pt.t >= pt.life) G.particles.splice(p, 1);
    }
    for (var s = G.splats.length - 1; s >= 0; s--) {
      G.splats[s].t += dt;
      if (G.splats[s].t >= G.splats[s].life) G.splats.splice(s, 1);
    }
    for (var r = G.rings.length - 1; r >= 0; r--) {
      var rg = G.rings[r]; rg.t += dt;
      rg.r = lerp(20, rg.maxR, easeOutQuad(Math.min(1, rg.t / rg.life)));
      if (rg.t >= rg.life) G.rings.splice(r, 1);
    }
    for (var f = G.floats.length - 1; f >= 0; f--) {
      var fl = G.floats[f]; fl.t += dt;
      fl.y -= 78 * dt;
      if (fl.t >= fl.life) G.floats.splice(f, 1);
    }
    for (var c = G.confetti.length - 1; c >= 0; c--) {
      var cf = G.confetti[c]; cf.t += dt;
      cf.x += cf.vx * dt; cf.y += cf.vy * dt; cf.rot += cf.vr * dt;
      if (cf.t >= cf.life) G.confetti.splice(c, 1);
    }
  }

  // Drawing helpers
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStar(cx, cy, spikes, outerR, innerR, rot) {
    ctx.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var a = (Math.PI * i) / spikes + (rot || 0) - Math.PI / 2;
      var x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawMochi(cx, cy, r, flavorIdx, sx, sy, expr, timeSec, isGold) {
    var fl = FLAVORS[flavorIdx];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    // Soft shadow
    ctx.fillStyle = 'rgba(120,70,50,0.14)';
    ctx.beginPath(); ctx.ellipse(0, r * 0.86, r * 0.86, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    // Body
    var g = ctx.createRadialGradient(-r * 0.3, -r * 0.38, r * 0.12, 0, 0, r * 1.12);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.35, fl.skin);
    g.addColorStop(1, fl.shade);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-r, r * 0.25);
    ctx.bezierCurveTo(-r * 1.06, -r * 0.65, -r * 0.62, -r * 1.04, 0, -r * 1.02);
    ctx.bezierCurveTo(r * 0.62, -r * 1.04, r * 1.06, -r * 0.65, r, r * 0.25);
    ctx.bezierCurveTo(r * 1.03, r * 0.88, r * 0.62, r * 1.0, 0, r * 1.0);
    ctx.bezierCurveTo(-r * 0.62, r * 1.0, -r * 1.03, r * 0.88, -r, r * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.03);
    ctx.strokeStyle = isGold ? 'rgba(214,150,10,0.55)' : 'rgba(160,115,95,0.22)';
    ctx.stroke();

    // Topping garnish
    ctx.fillStyle = fl.garnish;
    if (flavorIdx === 0) {
      ctx.beginPath(); ctx.ellipse(0, -r * 0.62, r * 0.2, r * 0.11, -0.3, 0, Math.PI * 2); ctx.fill();
    } else if (flavorIdx === 1) {
      ctx.save(); ctx.translate(0, -r * 0.82); ctx.rotate(0.4);
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.28, r * 0.12, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (flavorIdx === 2) {
      for (var s = 0; s < 5; s++) {
        ctx.beginPath();
        ctx.ellipse(Math.cos(s * 1.25) * r * 0.32, -r * 0.66 + Math.sin(s * 1.25) * r * 0.09, r * 0.04, r * 0.065, s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (flavorIdx === 3) {
      ctx.strokeStyle = fl.garnish; ctx.lineWidth = r * 0.045;
      ctx.beginPath(); ctx.arc(0, -r * 0.58, r * 0.2, 0.2, Math.PI - 0.2); ctx.stroke();
    } else if (flavorIdx === 4) {
      ctx.beginPath(); ctx.arc(-r * 0.08, -r * 0.63, r * 0.08, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.12, -r * 0.66, r * 0.06, 0, Math.PI * 2); ctx.fill();
    } else if (flavorIdx === 5) {
      drawStar(0, -r * 0.62, 5, r * 0.2, r * 0.09, 0);
      ctx.fill();
    }

    // Cheeks
    ctx.fillStyle = 'rgba(255,118,150,0.36)';
    ctx.beginPath(); ctx.ellipse(-r * 0.44, r * 0.05, r * 0.16, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * 0.44, r * 0.05, r * 0.16, r * 0.1, 0, 0, Math.PI * 2); ctx.fill();

    // Eyes & mouth
    ctx.fillStyle = '#3B2B2B';
    ctx.strokeStyle = '#3B2B2B';
    ctx.lineWidth = r * 0.05;
    ctx.lineCap = 'round';
    if (expr === 'squish') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.33, -r * 0.14); ctx.lineTo(-r * 0.2, -r * 0.04); ctx.lineTo(-r * 0.33, 0.06);
      ctx.moveTo(r * 0.33, -r * 0.14); ctx.lineTo(r * 0.2, -r * 0.04); ctx.lineTo(r * 0.33, 0.06);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.09, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(-r * 0.25, -r * 0.08, r * 0.065, r * 0.09, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.25, -r * 0.08, r * 0.065, r * 0.09, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(-r * 0.27, -r * 0.11, r * 0.024, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.23, -r * 0.11, r * 0.024, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#6B4A3A'; ctx.lineWidth = r * 0.035;
      ctx.beginPath(); ctx.arc(-r * 0.06, r * 0.07, r * 0.06, 0.1, Math.PI - 0.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(r * 0.06, r * 0.07, r * 0.06, 0.1, Math.PI - 0.1); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBackground(timeSec) {
    var g = ctx.createLinearGradient(0, 0, 0, view.LH);
    g.addColorStop(0, '#FFF0E6');
    g.addColorStop(0.55, '#FFE3D6');
    g.addColorStop(1, '#F8CDB8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.LW, view.LH);

    // Drifting bokeh
    for (var i = 0; i < 14; i++) {
      var bx = ((i * 173.3 + timeSec * (12 + (i % 4) * 4)) % (view.LW + 160)) - 80;
      var by = ((i * 97.7) % view.LH) + Math.sin(timeSec * 0.6 + i) * 18;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.24)' : 'rgba(255,183,155,0.16)';
      ctx.beginPath(); ctx.arc(bx, by, 28 + (i % 5) * 14, 0, Math.PI * 2); ctx.fill();
    }

    // Wooden cafe tabletop in lower band
    var tableY = view.LH * 0.63;
    ctx.fillStyle = '#E8B48E';
    ctx.fillRect(0, tableY, view.LW, view.LH - tableY);
    ctx.fillStyle = '#DFA47E';
    for (var p = 0; p < 7; p++) {
      ctx.fillRect(0, tableY + p * 95 + 40, view.LW, 3);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, tableY, view.LW, 8);

    // Ambient side decor outside the 4:3 core (teapot left, bamboo steamer right)
    if (!view.portrait) {
      drawTeapot(105, tableY - 30, timeSec);
      drawSteamer(view.LW - 92, tableY - 25, timeSec);
      drawPlant(100, 210, timeSec);
    }
  }

  function drawTeapot(x, y, t) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(110,60,40,0.12)';
    ctx.beginPath(); ctx.ellipse(0, 70, 90, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7FB8A4';
    ctx.beginPath(); ctx.arc(0, 10, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#639C88';
    ctx.beginPath(); ctx.ellipse(0, -46, 40, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -58, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5C9481'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(-62, 4, 32, Math.PI * 0.6, Math.PI * 1.45); ctx.stroke();
    ctx.fillStyle = '#7FB8A4';
    ctx.beginPath(); ctx.moveTo(52, -4); ctx.quadraticCurveTo(100, -22, 98, -50); ctx.lineTo(112, -44); ctx.quadraticCurveTo(105, -4, 58, 24); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath();
    for (var i = 0; i < 3; i++) {
      var ox = 30 + Math.sin(t * 1.6 + i) * 12;
      ctx.moveTo(ox, -75 - i * 24);
      ctx.quadraticCurveTo(ox + 18, -95 - i * 24, ox, -118 - i * 24);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawSteamer(x, y, t) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(110,60,40,0.14)';
    ctx.beginPath(); ctx.ellipse(0, 78, 100, 22, 0, 0, Math.PI * 2); ctx.fill();
    for (var k = 0; k < 2; k++) {
      var oy = -k * 42;
      ctx.fillStyle = '#D6A36A'; ctx.fillRect(-82, oy, 164, 40);
      ctx.fillStyle = '#BE884E'; ctx.fillRect(-86, oy - 4, 172, 12);
      ctx.fillStyle = '#C9965D'; ctx.fillRect(-86, oy + 32, 172, 8);
    }
    ctx.fillStyle = '#E3B982';
    ctx.beginPath(); ctx.ellipse(0, -90, 86, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F9EDE0';
    ctx.beginPath(); ctx.arc(-22, -94, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(22, -94, 20, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (var s = 0; s < 2; s++) {
      var sx = -18 + s * 36 + Math.sin(t * 1.3 + s) * 8;
      ctx.beginPath(); ctx.moveTo(sx, -125);
      ctx.bezierCurveTo(sx - 20, -160, sx + 20, -185, sx, -220); ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlant(x, y, t) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#D9826B';
    rr(-34, 0, 68, 64, 10); ctx.fill();
    ctx.fillStyle = '#E59882';
    rr(-40, -6, 80, 16, 8); ctx.fill();
    for (var l = 0; l < 5; l++) {
      ctx.save();
      ctx.translate(0, 4);
      ctx.rotate(-0.9 + l * 0.45 + Math.sin(t + l) * 0.04);
      ctx.fillStyle = l % 2 ? '#6FA96F' : '#86BC85';
      ctx.beginPath(); ctx.ellipse(0, -58, 20, 56, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPlate() {
    var cx = L.plateCX, cy = L.plateCY, R = L.plateR;
    ctx.fillStyle = 'rgba(110,60,35,0.20)';
    ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.12 + 22, R * 1.12, R * 0.85, 0, 0, Math.PI * 2); ctx.fill();
    var g = ctx.createRadialGradient(cx, cy - R * 0.2, R * 0.1, cx, cy, R * 1.08);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.85, '#FBF6F0');
    g.addColorStop(1, '#E8DCD0');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.1, R * 0.83, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(4, R * 0.035);
    ctx.strokeStyle = '#7EB8C9';
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.98, R * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(126,184,201,0.07)';
    ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.96, R * 0.7, 0, 0, Math.PI * 2); ctx.fill();

    // Splats on plate
    for (var i = 0; i < G.splats.length; i++) {
      var s = G.splats[i];
      var fade = clamp(1 - s.t / s.life, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(1, fade * 1.4) * 0.85;
      ctx.fillStyle = s.color;
      var grow = Math.min(1, s.t / 0.14 + 0.4);
      ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r * 0.62 * grow, s.r * 0.44 * grow, 0, 0, Math.PI * 2); ctx.fill();
      for (var l = 0; l < 9; l++) {
        var la = (l / 9) * Math.PI * 2 + s.seed;
        var dist = s.r * (0.52 + (l % 3) * 0.09) * grow;
        var lx2 = s.x + Math.cos(la) * dist, ly2 = s.y + Math.sin(la) * dist * 0.72;
        ctx.beginPath(); ctx.ellipse(lx2, ly2, s.r * (0.22 + (l % 2) * 0.08), s.r * (0.17 + (l % 2) * 0.06), la, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = s.hi;
      ctx.globalAlpha *= 0.5;
      ctx.beginPath(); ctx.ellipse(s.x - s.r * 0.18, s.y - s.r * 0.1, s.r * 0.3, s.r * 0.14, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawButton(b, timeSec) {
    var o = b.opts;
    ctx.save();
    var disabled = !!o.disabled;
    ctx.fillStyle = 'rgba(120,60,40,0.16)';
    rr(b.x + 3, b.y + 6, b.w, b.h, o.radius || 22); ctx.fill();
    var grad = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (disabled) { grad.addColorStop(0, '#D8CEC6'); grad.addColorStop(1, '#C8BEB6'); }
    else if (o.kind === 'gold') { grad.addColorStop(0, '#FFD95A'); grad.addColorStop(1, '#F5A623'); }
    else if (o.kind === 'pink') { grad.addColorStop(0, '#FF8DA6'); grad.addColorStop(1, '#F05A7E'); }
    else if (o.kind === 'green') { grad.addColorStop(0, '#8AD072'); grad.addColorStop(1, '#58AD4E'); }
    else if (o.kind === 'outline') { grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(1, '#FFF7EF'); }
    else { grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(1, '#FFF4EA'); }
    ctx.fillStyle = grad;
    rr(b.x, b.y, b.w, b.h, o.radius || 22); ctx.fill();
    ctx.lineWidth = o.kind === 'gold' ? 3 : 2.5;
    ctx.strokeStyle = o.kind === 'gold' ? '#D98A0B' : (o.kind === 'pink' || o.kind === 'green' ? 'rgba(150,40,60,0.25)' : '#E9CDB8');
    ctx.stroke();

    ctx.fillStyle = o.kind === 'gold' ? '#5B3300' : (o.kind === 'pink' || o.kind === 'green' ? '#FFFFFF' : (disabled ? '#7D726A' : '#5B3428'));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var fs = o.fontSize || Math.min(28, b.h * 0.34);
    ctx.font = '800 ' + fs + 'px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
    if (o.subLabel) {
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h * 0.38);
      ctx.font = '600 ' + Math.round(fs * 0.58) + 'px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
      ctx.fillText(o.subLabel, b.x + b.w / 2, b.y + b.h * 0.72);
    } else {
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    }
    ctx.restore();
  }

  function iconSpecs(includeMenu) {
    var size = view.portrait ? 96 : 78;
    var ra = view.portrait ? view.LW - 24 : L.safeRight;
    var y = 20;
    var arr = [];
    if (includeMenu) arr.push({ id: 'menuBtn', x: ra - size * 3 - 20, y: y, w: size, h: size, label: '', opts: { kind: 'outline', icon: 'menu' } });
    arr.push({ id: 'sfx', x: ra - size * 2 - 12, y: y, w: size, h: size, label: '', opts: { kind: 'outline', icon: 'sfx' } });
    arr.push({ id: 'music', x: ra - size - 4, y: y, w: size, h: size, label: '', opts: { kind: 'outline', icon: 'music' } });
    return arr;
  }

  function drawIconButton(b) {
    var active = b.id === 'music' ? save.musicOn : save.sfxOn;
    ctx.save();
    ctx.fillStyle = 'rgba(120,60,40,0.14)';
    rr(b.x + 2, b.y + 4, b.w, b.h, 20); ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    rr(b.x, b.y, b.w, b.h, 20); ctx.fill();
    ctx.strokeStyle = '#E9CDB8'; ctx.lineWidth = 2.5; ctx.stroke();

    var cx = b.x + b.w / 2, cy = b.y + b.h / 2, u = b.w / 76;
    ctx.strokeStyle = '#5B3428'; ctx.fillStyle = '#5B3428'; ctx.lineWidth = 3.5 * u; ctx.lineCap = 'round';
    if (b.id === 'menuBtn') {
      ctx.fillRect(cx - 12 * u, cy - 14 * u, 7 * u, 28 * u);
      ctx.fillRect(cx + 5 * u, cy - 14 * u, 7 * u, 28 * u);
      ctx.restore(); return;
    }
    if (b.id === 'music') {
      // Clean double eighth note
      ctx.beginPath(); ctx.moveTo(cx - 6 * u, cy + 10 * u); ctx.lineTo(cx - 6 * u, cy - 15 * u); ctx.lineTo(cx + 17 * u, cy - 20 * u); ctx.lineTo(cx + 17 * u, cy + 5 * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 6 * u, cy - 10 * u); ctx.lineTo(cx + 17 * u, cy - 15 * u); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx - 11 * u, cy + 10 * u, 7 * u, 5.5 * u, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 12 * u, cy + 5 * u, 7 * u, 5.5 * u, -0.3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 22 * u, cy - 8 * u); ctx.lineTo(cx - 12 * u, cy - 8 * u); ctx.lineTo(cx - 1 * u, cy - 18 * u);
      ctx.lineTo(cx - 1 * u, cy + 18 * u); ctx.lineTo(cx - 12 * u, cy + 8 * u); ctx.lineTo(cx - 22 * u, cy + 8 * u);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 2 * u, cy, 14 * u, -0.85, 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - 2 * u, cy, 23 * u, -0.85, 0.85); ctx.stroke();
    }
    if (!active && b.id !== 'menuBtn') {
      ctx.strokeStyle = '#E14B5A'; ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.moveTo(b.x + 16 * u, b.y + b.h - 16 * u); ctx.lineTo(b.x + b.w - 16 * u, b.y + 16 * u); ctx.stroke();
    }
    ctx.restore();
  }

  function drawMiniMochiIcon(x, y, r, fIdx, unlocked) {
    if (unlocked) {
      drawMochi(x, y, r, fIdx, 1, 1, 'normal', 0, fIdx === GOLD_INDEX);
    } else {
      ctx.fillStyle = '#E7DDD3';
      ctx.beginPath(); ctx.arc(x, y, r * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#CBBBAE'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#A48F80';
      ctx.font = '800 ' + Math.round(r * 1.1) + 'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', x, y + 1);
    }
  }

  function drawDexStrip(centerX, y, spacing, r) {
    ctx.fillStyle = '#6B4235';
    ctx.font = '700 20px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var cnt = save.dex.filter(Boolean).length;
    ctx.fillText('Flavor Album  ' + cnt + '/6', centerX, y - r - 24);
    for (var i = 0; i < 6; i++) {
      var x = centerX + (i - 2.5) * spacing;
      drawMiniMochiIcon(x, y, r, i, save.dex[i]);
      if (i === GOLD_INDEX && save.dex[i]) {
        ctx.strokeStyle = '#F5B400'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = save.dex[i] ? '#5B3428' : '#9A8678';
      ctx.font = '700 16px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText(FLAVORS[i].short, x, y + r + 20);
    }
  }

  function drawPanel(timeSec) {
    var px = L.panelX, py = L.panelY, pw = L.panelW, ph = L.panelH;
    ctx.fillStyle = 'rgba(130,70,45,0.14)';
    rr(px, py + 7, pw, ph, 28); ctx.fill();
    ctx.fillStyle = 'rgba(255,252,247,0.95)';
    rr(px, py, pw, ph, 28); ctx.fill();
    ctx.strokeStyle = '#F0D3BF'; ctx.lineWidth = 3; ctx.stroke();

    var pad = 28, ix = px + pad, iw = pw - pad * 2;
    ctx.fillStyle = '#5B3428';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    if (G.mode === 'level') {
      ctx.font = '800 24px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('ORDER TICKET', ix, py + 44);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#D14D72';
      ctx.font = '900 30px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('LV ' + G.level, px + pw - pad, py + 46);
      ctx.textAlign = 'left';

      // Timer bar
      var tRatio = clamp(G.timeLeft / G.levelTime, 0, 1);
      ctx.fillStyle = '#F3E5DA';
      rr(ix, py + 64, iw, 30, 15); ctx.fill();
      ctx.fillStyle = tRatio < 0.2 ? '#EF5350' : (tRatio < 0.4 ? '#FFA726' : '#66BB6A');
      if (iw * tRatio > 8) { rr(ix, py + 64, iw * tRatio, 30, 15); ctx.fill(); }
      ctx.fillStyle = '#5B3428';
      ctx.font = '800 19px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TIME  ' + Math.ceil(G.timeLeft) + 's', ix + iw / 2, py + 85);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#8A6555';
      ctx.font = '600 18px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Pop these flavors to fill the ticket:', ix, py + 126);

      for (var i = 0; i < G.orders.length; i++) {
        var o = G.orders[i];
        var oy = py + 146 + i * 98;
        ctx.fillStyle = '#FFF4EA';
        rr(ix, oy, iw, 86, 18); ctx.fill();
        drawMiniMochiIcon(ix + 40, oy + 42, 26, o.flavor, true);
        ctx.fillStyle = '#5B3428';
        ctx.font = '700 22px "Trebuchet MS","Segoe UI",sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(FLAVORS[o.flavor].name, ix + 80, oy + 33);
        var done = o.got >= o.need;
        ctx.fillStyle = done ? '#43A047' : '#D14D72';
        ctx.textAlign = 'right';
        ctx.font = '900 23px "Trebuchet MS","Segoe UI",sans-serif';
        ctx.fillText(done ? 'DONE!' : (o.got + ' / ' + o.need), ix + iw - 16, oy + 33);
        ctx.fillStyle = '#EADBD0';
        rr(ix + 80, oy + 48, iw - 96, 16, 8); ctx.fill();
        var pr = clamp(o.got / o.need, 0, 1);
        if (pr > 0) {
          ctx.fillStyle = done ? '#66BB6A' : FLAVORS[o.flavor].lavaHi;
          rr(ix + 80, oy + 48, Math.max(16, (iw - 96) * pr), 16, 8); ctx.fill();
        }
        ctx.textAlign = 'left';
      }

      var noteY = py + 146 + G.orders.length * 98 + 10;
      ctx.fillStyle = '#F7EBDD';
      rr(ix, noteY, iw, 64, 14); ctx.fill();
      ctx.fillStyle = '#B8860B';
      drawStar(ix + 28, noteY + 32, 5, 14, 6, 0); ctx.fill();
      ctx.fillStyle = '#6B4235';
      ctx.font = '700 18px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Golden Lava fills ALL orders (+5 pts)!', ix + 50, noteY + 29);
      ctx.font = '600 15px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillStyle = '#8A6555';
      ctx.fillText('Rare 1/50 — or grab Golden Chances below.', ix + 50, noteY + 50);
    } else {
      ctx.font = '800 24px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillStyle = '#5B3428';
      ctx.fillText('ENDLESS ZEN', ix, py + 44);
      ctx.fillStyle = '#FFF4EA';
      rr(ix, py + 68, iw, 120, 18); ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#D14D72';
      ctx.font = '900 56px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText(G.score + '', ix + iw / 2, py + 132);
      ctx.fillStyle = '#6B4235';
      ctx.font = '700 19px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('BURST SCORE  •  BEST ' + save.bestScore, ix + iw / 2, py + 168);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#6B4235';
      ctx.font = '800 24px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Combo x' + Math.max(1, G.combo), ix, py + 236);
      ctx.fillStyle = '#EADBD0';
      rr(ix, py + 252, iw, 18, 9); ctx.fill();
      if (G.comboTimer > 0) {
        ctx.fillStyle = '#FF7A9A';
        rr(ix, py + 252, iw * clamp(G.comboTimer / 2.4, 0, 1), 18, 9); ctx.fill();
      }
      ctx.font = '600 18px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillStyle = '#8A6555';
      ctx.fillText('Chain pops quickly to multiply Zen score.', ix, py + 300);
      ctx.fillText('No timer. Pure squishy relaxation.', ix, py + 332);
    }

    // Reward button below the panel
    var ry = py + ph + 20;
    var bh = view.portrait ? 96 : 90;
    var label = G.goldenChances > 0 ? 'GOLDEN CHANCES: ' + G.goldenChances + ' LEFT' : 'Watch Ad: +3 Golden Chances';
    var sub = G.goldenChances > 0 ? 'Next pops are guaranteed Golden Lava!' : 'Your next 3 pops become Golden Lava';
    addButton('reward', px, ry, pw, bh, label, {
      kind: 'gold', fontSize: 24, subLabel: sub, disabled: G.goldenChances > 0
    });
  }

  function drawPlayScene(timeSec) {
    drawBackground(timeSec);
    L.buttons.length = 0;

    // Top-left title & score pills (kept inside 4:3 core)
    var hx = view.portrait ? 28 : L.safeLeft;
    ctx.fillStyle = 'rgba(255,252,247,0.92)';
    rr(hx, view.portrait ? 132 : 22, view.portrait ? 420 : 430, 74, 22); ctx.fill();
    ctx.strokeStyle = '#F0D3BF'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#5B3428';
    ctx.font = '800 22px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('MOCHI POP', hx + 20, (view.portrait ? 132 : 22) + 26);
    ctx.fillStyle = '#D14D72';
    ctx.font = '800 26px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.fillText('Score ' + G.score, hx + 215, (view.portrait ? 132 : 22) + 38);
    ctx.fillStyle = '#8A6555';
    ctx.font = '600 15px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.fillText('Best ' + save.bestScore + '  •  LV ' + G.level, hx + 20, (view.portrait ? 132 : 22) + 54);

    // Draw plate
    drawPlate();

    // Golden Chances aura
    if (G.goldenChances > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245,180,0,' + (0.45 + 0.25 * Math.sin(timeSec * 6)) + ')';
      ctx.lineWidth = 8;
      ctx.setLineDash([18, 14]);
      ctx.beginPath(); ctx.ellipse(L.plateCX, L.plateCY, L.plateR * 1.12, L.plateR * 0.85, timeSec * 0.2, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#D98A0B';
      ctx.font = '900 26px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ GOLDEN BOOST ACTIVE ★', L.plateCX, L.plateCY - L.plateR * 0.9 - 12);
    }

    // Mochi characters: draw back row, then front row, center last
    var order = [0, 1, 2, 3, 4];
    for (var k = 0; k < order.length; k++) {
      var m = G.mochis[order[k]];
      if (!m) continue;
      if (m.state === 'bursting' && m.t >= 0.19) continue;
      var pos = mochiSlotPos(m.slot);
      var sx = 1, sy = 1, oy = 0, expr = 'normal';
      if (m.state === 'bursting') {
        expr = 'squish';
        var t = m.t;
        if (t < 0.07) { var p = easeOutQuad(t / 0.07); sx = lerp(1, 1.34, p); sy = lerp(1, 0.60, p); }
        else {
          var p2 = (t - 0.07) / 0.12;
          var spring = Math.exp(-1.5 * p2) * Math.cos(1.25 * Math.PI * p2);
          sx = 1 + 0.34 * spring; sy = 1 - 0.40 * spring;
        }
        oy = L.mochiR * 0.18;
      } else if (m.spawnT < 1) {
        sx = sy = easeOutBack(m.spawnT);
        oy = -(1 - m.spawnT) * L.mochiR * 1.2;
      } else {
        sy = 1 + Math.sin(timeSec * 2.6 + m.slot * 1.3) * 0.025;
        sx = 2 - sy;
      }
      drawMochi(pos.x, pos.y + oy, L.mochiR, m.flavor, sx, sy, expr, timeSec, m.flavor === GOLD_INDEX);

      if (m.flavor === GOLD_INDEX && m.state === 'idle') {
        ctx.save();
        ctx.strokeStyle = 'rgba(245,180,0,0.85)'; ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.beginPath(); ctx.arc(pos.x, pos.y, L.mochiR + 12, timeSec, timeSec + Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      // First-screen visual cue on first mochi
      if (G.hintActive && m.slot === 4 && m.state === 'idle') {
        var pulse = (timeSec * 0.9) % 1;
        ctx.strokeStyle = 'rgba(255,122,154,' + (1 - pulse) + ')';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(pos.x, pos.y, L.mochiR + 8 + pulse * 34, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // Album strip under plate (landscape) or dedicated band (portrait)
    if (!view.portrait) {
      drawDexStrip(L.plateCX, 790, 92, 28);
    } else {
      ctx.fillStyle = '#6B4235';
      ctx.font = '700 21px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(G.mode === 'level' ? 'Fill the Order Ticket before time runs out!' : 'Squish & relax — chain pops for combos!', view.LW / 2, L.panelY - 188);
      drawDexStrip(view.LW / 2, L.panelY - 90, 108, 34);
    }

    drawPanel(timeSec);

    // Particles / rings / floating texts
    for (var i = 0; i < G.rings.length; i++) {
      var rg = G.rings[i];
      ctx.save(); ctx.globalAlpha = clamp(1 - rg.t / rg.life, 0, 1);
      ctx.strokeStyle = rg.color; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(rg.x, rg.y, rg.r, rg.r * 0.72, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    for (var j = 0; j < G.particles.length; j++) {
      var pt = G.particles[j];
      ctx.save();
      ctx.globalAlpha = clamp(1 - pt.t / pt.life, 0, 1);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'star') { drawStar(pt.x, pt.y, 5, pt.r, pt.r * 0.45, pt.spin + pt.t * 6); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    for (var f = 0; f < G.floats.length; f++) {
      var fl = G.floats[f];
      var pop = easeOutBack(Math.min(1, fl.t / 0.18));
      ctx.save();
      ctx.globalAlpha = clamp((fl.life - fl.t) / 0.3, 0, 1);
      ctx.translate(fl.x, fl.y); ctx.scale(pop, pop);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + (fl.big ? 56 : 42) + 'px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.lineWidth = 7; ctx.strokeStyle = '#FFFFFF';
      ctx.strokeText(fl.text, 0, 0); ctx.fillStyle = fl.color; ctx.fillText(fl.text, 0, 0);
      if (fl.sub) {
        ctx.font = '900 19px "Trebuchet MS","Segoe UI",sans-serif';
        ctx.lineWidth = 5; ctx.strokeText(fl.sub, 0, 33);
        ctx.fillStyle = fl.color; ctx.fillText(fl.sub, 0, 33);
      }
      ctx.restore();
    }

    for (var c = 0; c < G.confetti.length; c++) {
      var cf = G.confetti[c];
      ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
      ctx.fillStyle = cf.color; ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
      ctx.restore();
    }


  }

  function drawOverlayCard(kind, timeSec) {
    var cw = view.portrait ? view.LW - 64 : 780;
    var ch = kind === 'menu' ? 690 : (kind === 'paused' ? 520 : 590);
    var cx = (view.LW - cw) / 2;
    var cy = (view.LH - ch) / 2;
    ctx.fillStyle = 'rgba(70,35,25,0.36)';
    ctx.fillRect(0, 0, view.LW, view.LH);
    ctx.fillStyle = '#FFF9F2';
    rr(cx, cy, cw, ch, 36); ctx.fill();
    ctx.strokeStyle = '#F2C6AC'; ctx.lineWidth = 5; ctx.stroke();
    ctx.textAlign = 'center';

    if (kind === 'menu') {
      // Cute hero mochi trio above title
      drawMochi(cx + cw * 0.32, cy + 118, 58, 2, 1.06, 0.96, 'normal', timeSec, false);
      drawMochi(cx + cw * 0.50, cy + 104, 68, 5, 1.0, 1.0, 'normal', timeSec, true);
      drawMochi(cx + cw * 0.68, cy + 118, 58, 1, 0.96, 1.04, 'normal', timeSec, false);

      ctx.fillStyle = '#5B3428';
      ctx.font = '900 76px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Mochi Pop', cx + cw / 2, cy + 258);
      ctx.fillStyle = '#D14D72';
      ctx.font = '700 26px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Squish. Burst. Fill the order. Repeat.', cx + cw / 2, cy + 302);

      addButton('playLevel', cx + 90, cy + 336, cw - 180, 96, 'Play Level Rush', { kind: 'pink', fontSize: 32 });
      addButton('playZen', cx + 90, cy + 448, cw - 180, 88, 'Endless Zen Mode', { kind: 'outline', fontSize: 28 });

      var dexCnt = save.dex.filter(Boolean).length;
      ctx.fillStyle = '#8A6555';
      ctx.font = '700 21px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Album ' + dexCnt + '/6   •   Best ' + save.bestScore + '   •   Hidden Golden Lava inside!', cx + cw / 2, cy + 582);
      ctx.font = '600 17px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Mouse / Touch to pop  •  Space quick-pop  •  M Music  •  N Sound', cx + cw / 2, cy + 622);
    } else if (kind === 'paused') {
      ctx.fillStyle = '#5B3428';
      ctx.font = '900 54px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Paused', cx + cw / 2, cy + 110);
      ctx.fillStyle = '#8A6555';
      ctx.font = '600 22px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Take a breather. Your mochi will wait.', cx + cw / 2, cy + 158);
      addButton('resume', cx + 80, cy + 198, cw - 160, 90, 'Resume Popping', { kind: 'pink', fontSize: 30 });
      addButton('restart', cx + 80, cy + 304, cw - 160, 78, 'Restart This Round', { kind: 'outline', fontSize: 25 });
      addButton('home', cx + 80, cy + 396, cw - 160, 78, 'Back to Menu', { kind: 'outline', fontSize: 25 });
    } else if (kind === 'levelComplete') {
      ctx.fillStyle = '#43A047';
      ctx.font = '900 52px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Order Complete!', cx + cw / 2, cy + 96);
      for (var s = 0; s < 3; s++) {
        ctx.fillStyle = s < G.levelStars ? '#FFC107' : '#E6DCD3';
        drawStar(cx + cw / 2 + (s - 1) * 100, cy + 180 + (s === 1 ? -16 : 0), 5, 42, 20, 0);
        ctx.fill();
      }
      ctx.fillStyle = '#5B3428';
      ctx.font = '800 30px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Score ' + G.score + '   •   ' + Math.ceil(G.timeLeft) + 's left', cx + cw / 2, cy + 284);
      ctx.fillStyle = '#8A6555';
      ctx.font = '600 22px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('The next batch of mochi is steaming hot!', cx + cw / 2, cy + 330);
      addButton('nextLevel', cx + 80, cy + 374, cw - 160, 98, 'Next Level  ▶', { kind: 'green', fontSize: 32 });
      addButton('home', cx + 80, cy + 490, cw - 160, 70, 'Menu', { kind: 'outline', fontSize: 24 });
    } else if (kind === 'gameOver') {
      ctx.fillStyle = '#E14B5A';
      ctx.font = '900 50px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText("Time's Up!", cx + cw / 2, cy + 100);
      ctx.fillStyle = '#5B3428';
      ctx.font = '700 26px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('So close! The order still needs a few more pops.', cx + cw / 2, cy + 158);
      ctx.fillStyle = '#8A6555';
      ctx.font = '700 22px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Current Score: ' + G.score + '  •  Best: ' + save.bestScore, cx + cw / 2, cy + 212);
      addButton('reward', cx + 80, cy + 256, cw - 160, 92, 'Watch Ad: +3 Golden Chances', { kind: 'gold', fontSize: 27, subLabel: 'Golden bursts fill every order at once' });
      addButton('retry', cx + 80, cy + 368, cw - 160, 90, 'Retry Level ' + G.level, { kind: 'pink', fontSize: 30 });
      addButton('home', cx + 80, cy + 476, cw - 160, 70, 'Menu', { kind: 'outline', fontSize: 24 });
    }
  }

  function render() {
    ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    var sx = 0, sy = 0;
    if (G.shake > 0 && !isFrozen()) {
      sx = Math.sin(G.animTime * 92) * G.shake;
      sy = Math.cos(G.animTime * 78) * G.shake * 0.8;
    }
    ctx.save();
    ctx.translate(sx, sy);
    var timeSec = G.animTime;
    L.buttons.length = 0;
    if (G.screen === 'menu') {
      drawBackground(timeSec);
      drawOverlayCard('menu', timeSec);
    } else {
      drawPlayScene(timeSec);
      if (G.screen === 'levelComplete' || G.screen === 'gameOver' || G.screen === 'paused') {
        L.buttons.length = 0;
        drawOverlayCard(G.screen, timeSec);
      }
    }
    // Icon buttons always on top, never duplicated.
    var icons = iconSpecs(G.screen === 'play' || G.screen === 'paused');
    for (var i = 0; i < icons.length; i++) {
      L.buttons.push(icons[i]);
      drawIconButton(icons[i]);
    }
    // Draw text buttons once, in topmost order.
    for (var j = 0; j < L.buttons.length; j++) {
      var b = L.buttons[j];
      if (!b.opts || !b.opts.icon) drawButton(b, timeSec);
    }

    // Toast above card on modal screens
    if (G.toast) {
      var tw = view.portrait ? view.LW - 56 : Math.min(600, L.panelX - L.safeLeft - 16);
      var tx = view.portrait ? (view.LW - tw) / 2 : L.safeLeft + (L.panelX - L.safeLeft - tw) / 2;
      var ty = view.portrait ? 128 : 108;
      ctx.fillStyle = 'rgba(70,40,30,0.92)';
      rr(tx, ty, tw, 50, 25); ctx.fill();
      ctx.fillStyle = '#FFF7E8';
      ctx.font = '700 20px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(G.toast, tx + tw / 2, ty + 26);
    }
    ctx.restore();

    if (G.blurPaused) {
      L.buttons.length = 0;
      ctx.fillStyle = 'rgba(55,28,20,0.55)';
      ctx.fillRect(0, 0, view.LW, view.LH);
      var bw = view.portrait ? view.LW - 70 : 680, bx = (view.LW - bw) / 2, by = view.LH / 2 - 110;
      ctx.fillStyle = '#FFF9F2';
      rr(bx, by, bw, 220, 30); ctx.fill();
      ctx.fillStyle = '#5B3428';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 42px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText('Paused', view.LW / 2, by + 72);
      ctx.font = '700 23px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillStyle = '#8A6555';
      ctx.fillText('Paused — Tap to Continue / Press Space', view.LW / 2, by + 146);
    }
  }

  // Main loop
  var lastTs = 0, captureMode = false;
  function frame(ts) {
    if (!captureMode) {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      update(dt);
      render();
      requestAnimationFrame(frame);
    }
  }

  resize();
  resetBoard([0, 1, 2, 3, 4]);
  render();
  requestAnimationFrame(frame);

  window.__game = {
    state: function () {
      return {
        screen: G.blurPaused ? 'blurPaused' : G.screen,
        rawScreen: G.screen,
        mode: G.mode,
        level: G.level,
        score: G.score,
        bestScore: save.bestScore,
        bestLevel: save.bestLevel,
        orders: G.orders.map(function (o) { return { flavor: o.flavor, got: o.got, need: o.need }; }),
        timeLeft: G.timeLeft,
        goldenChances: G.goldenChances,
        goldenGrantedTotal: G.goldenGrantedTotal,
        popCount: G.popCount,
        dex: save.dex.slice(),
        dexCount: save.dex.filter(Boolean).length,
        musicOn: save.musicOn,
        sfxOn: save.sfxOn,
        adPauseCount: G.adPauseCount,
        adPaused: isAdPaused(),
        blurPaused: G.blurPaused,
        externalPause: G.externalPause,
        frozen: isFrozen(),
        audioMuted: isAudioMuted(),
        musicAudible: musicAudible(),
        sfxAudible: sfxAudible(),
        toast: G.toast,
        buttons: L.buttons.filter(function (b) { return !(b.opts && b.opts.invisible); }).map(function (b) {
          var tl = toClient(b.x, b.y);
          return { id: b.id, label: b.label, x: tl.x, y: tl.y, w: b.w * view.scale, h: b.h * view.scale, logical: { x: b.x, y: b.y, w: b.w, h: b.h } };
        }),
        mochis: G.mochis.map(function (m) {
          var p = mochiSlotPos(m.slot);
          var c = toClient(p.x, p.y);
          return { slot: m.slot, flavor: m.flavor, state: m.state, x: c.x, y: c.y, lx: p.x, ly: p.y, r: L.mochiR * view.scale };
        }),
        viewport: { w: view.w, h: view.h, LW: view.LW, LH: view.LH, scale: view.scale, portrait: view.portrait, coreLeft: view.portrait ? 0 : toClient(L.safeLeft, 0).x, coreRight: view.portrait ? view.w : toClient(L.safeRight, 0).x },
        lastBreakStatus: window.__lastBreakStatus || null
      };
    },
    tapAt: function (x, y) { return handleLogicalTap(x, y); },
    tapButton: function (id) { return triggerButton(id); },
    toClient: toClient,
    forceCompleteLevel: function () {
      for (var i = 0; i < G.orders.length; i++) G.orders[i].got = G.orders[i].need;
      checkRoundEnd();
      G.screen = 'levelComplete';
      render();
    },
    forceTimeout: function () { G.timeLeft = 0.01; update(0.05); render(); },
    setAdPaused: setAdPaused,
    resumeBlur: resumePlay,
    grantGoldenForCapture: function () {
      G.goldenChances += 3;
      G.rings.push({ x: L.plateCX, y: L.plateCY, r: 40, maxR: 340, t: 0, life: 0.7, color: '#FFD24A' });
      G.floats.push({ x: L.plateCX, y: L.plateCY - 30, text: '+3 GOLDEN!', sub: '3 pops turn Golden Lava', color: '#E59A00', t: 0, life: 1.7, big: true });
    },
    startForCapture: function (lv) {
      captureMode = true;
      startLevel(lv || 2, 'level');
      save.dex = [true, true, true, false, false, false];
      G.score = 148;
      G.level = 2;
      G.orders = [{ flavor: 1, need: 4, got: 1 }, { flavor: 2, need: 4, got: 1 }];
      G.timeLeft = 48; G.levelTime = 58;
      var fl = [1, 2, 0, 3, 2];
      for (var i = 0; i < 5; i++) { G.mochis[i].flavor = fl[i]; G.mochis[i].state = 'idle'; G.mochis[i].spawnT = 1; }
      update(1 / 30);
      render();
    },
    advanceCapture: function (dt) {
      update(dt);
      render();
      return canvas.toDataURL('image/png');
    },
    renderNow: function () { render(); },
    clearToast: function () { G.toast = ''; G.toastTimer = 0; render(); },
    canvasDataURL: function (type, q) { return canvas.toDataURL(type || 'image/png', q); }
  };
})();

(function () {
  'use strict';

  var canvas = document.getElementById('stage');
  var ctx = canvas.getContext('2d');

  var QUOTES = [
    { t: "We're a family here — and family doesn't bill overtime.", w: 4 },
    { t: "Think of the equity upside.", w: 3 },
    { t: "This is just a five-minute change.", w: 3 },
    { t: "Let's circle back on compensation next quarter.", w: 4 },
    { t: "Exposure is great for your portfolio.", w: 5 },
    { t: "We'll automate that later.", w: 2 },
    { t: "It's a flat-hierarchy culture.", w: 3 },
    { t: "You're doing this for your personal brand.", w: 4 },
    { t: "Can we take this offline? Into a 4pm meeting.", w: 2 },
    { t: "Let's put a pin in the budget and discuss synergies.", w: 3 },
    { t: "It's not unpaid work, it's a growth opportunity.", w: 5 },
    { t: "We need to do more with less. Starting with your budget.", w: 4 },
    { t: "That door badge isn't working? You're a cultural fit!", w: 3 },
    { t: "We're pivoting! Last quarter's bonus is pivoting too.", w: 4 },
    { t: "I have faith in you, so I'm delegating all of mine.", w: 4 },
    { t: "Per my last email, which you definitely read...", w: 2 },
    { t: "Quick sync! It'll only take ninety minutes.", w: 3 },
    { t: "The real perk is learning resilience.", w: 5 },
    { t: "Free office snacks count as a 10% raise.", w: 4 },
    { t: "We value radical transparency, except salaries.", w: 4 },
    { t: "Once-in-a-lifetime chance to carry the printer.", w: 3 },
    { t: "Friday at 5pm is the sweet spot for new ideas.", w: 5 },
    { t: "We don't have problems. You are my challenge.", w: 4 },
    { t: "That promotion is 99% approved, pending 99%.", w: 3 },
    { t: "Own it end-to-end — especially on your weekend.", w: 4 },
    { t: "We hire A-players and pay in free kombucha.", w: 4 },
    { t: "Let's align our bandwidths before bandwidths align us.", w: 3 },
    { t: "I don't micromanage, I hyper-support from 3 inches away.", w: 4 },
    { t: "Unlimited vacation! You'll be too busy to take any.", w: 4 },
    { t: "My door is always open. The building is not.", w: 3 },
    { t: "This 7am Zoom call is a stretch for your soul.", w: 3 },
    { t: "We move fast and break Friday plans.", w: 3 },
    { t: "Hit Q4 targets and next year's bonus gets a bonus.", w: 4 },
    { t: "The client wants it yesterday. You're already behind.", w: 4 },
    { t: "AI won't replace you — my intern's prompt might.", w: 3 },
    { t: "One big happy org chart with very flat pockets.", w: 3 },
    { t: "Don't call it a cut — call it flexible compensation.", w: 5 },
    { t: "Make it pop! What means pop? Great question. Pop it.", w: 3 },
    { t: "Teamwork makes the dream work — my dream, your work.", w: 4 },
    { t: "This pizza party runs on your enthusiasm.", w: 4 },
    { t: "We invested your bonus in a synergy hammock.", w: 4 },
    { t: "Congrats! You now manage managers' spreadsheets.", w: 3 }
  ];

  var SIZES = ['9 inch', '16 inch', '28 inch', '52 inch', '80 inch', 'One Acre'];
  var TRUTH = ['0.80%', '0.42%', '0.19%', '0.09%', '0.03%', '0.00%'];
  var RADII = [122, 144, 168, 190, 214, 262];
  var ENDINGS = [
    { title: "The Company Went Public... Without You", roast: "The IPO made three billionaires. You got a branded water bottle.", color: '#FF6B6B', art: 'rocket' },
    { title: "You Are Now Middle Management", roast: "Your new job is forwarding emails you also refuse to read.", color: '#5C8DFF', art: 'tie' },
    { title: "Free Pizza Friday (You Brought It)", roast: "Everyone cheered. Nobody asked why you paid for forty people.", color: '#FF9F43', art: 'pizza' },
    { title: "The Pie Is Still a Metaphor", roast: "You stared at the ceiling for six hours and understood nothing.", color: '#A66BFF', art: 'question' },
    { title: "Promoted to Chief Vision Officer", roast: "Unlimited vision, zero budget, and a folding chair in the hallway.", color: '#2EC4B6', art: 'badge' },
    { title: "Team Offsite Is Mandatory Fun", roast: "Trust falls off a yacht! Your expense report was respectfully denied.", color: '#F45B8C', art: 'stamp' },
    { title: "The Equity Vested as a Hoodie", roast: "Your shares are now 0.0000004%. The hoodie has one coffee stain.", color: '#7A8B99', art: 'hoodie' },
    { title: "Acquired by Synergy Corp", roast: "New logo, same meetings. Your desk plant got promoted; you got weekends.", color: '#D98A2B', art: 'merger' }
  ];

  var SAVE_KEY = 'boss_big_pie_save_v1';
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutBack(t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

  var seedState = 987654321;
  try {
    var m = (location.search || '').match(/[?&]seed=(\d+)/);
    if (m) seedState = parseInt(m[1], 10) >>> 0 || 987654321;
  } catch (e) {}
  function rand() {
    seedState |= 0; seedState = (seedState + 0x6D2B79F5) | 0;
    var t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  var save = { totalPies: 0, maxSizeIdx: 0, endings: [false, false, false, false, false, false, false, false], musicOn: true, sfxOn: true, pokesTotal: 0 };
  try {
    var raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      var p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        save.totalPies = Math.max(0, Number(p.totalPies) || 0);
        save.maxSizeIdx = clamp(Number(p.maxSizeIdx) || 0, 0, 5);
        if (Array.isArray(p.endings)) for (var i = 0; i < 8; i++) save.endings[i] = !!p.endings[i];
        if (typeof p.musicOn === 'boolean') save.musicOn = p.musicOn;
        if (typeof p.sfxOn === 'boolean') save.sfxOn = p.sfxOn;
        save.pokesTotal = Math.max(0, Number(p.pokesTotal) || 0);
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
    saveTimer = setTimeout(persistNow, 180);
    if (cloudToo && window.GameBridge && GameBridge.cloudSave) {
      try { GameBridge.cloudSave({ totalPies: save.totalPies, maxSizeIdx: save.maxSizeIdx, endings: save.endings, pokesTotal: save.pokesTotal }); } catch (e) {}
    }
  }

  // Audio
  var audioCtx = null, masterGain = null, musicGain = null, sfxGain = null, bgmTimer = null, bgmStep = 0;
  var BGM_NOTES = [392, 440, 494, 523, 494, 440, 392, 330, 349, 392, 440, 392, 349, 330, 294, 330];
  function musicAudible() { return save.musicOn && !isFrozen(); }
  function sfxAudible() { return save.sfxOn && !isFrozen(); }
  function isFrozen() { return isAdPaused() || G.blurPaused || G.externalPause || document.hidden === true; }
  function isAdPaused() { return G.adPauseCount > 0; }
  function isAudioMuted() { return isFrozen() || (!save.musicOn && !save.sfxOn); }

  function updateAudioGains() {
    try {
      if (!audioCtx) return;
      musicGain.gain.setTargetAtTime(musicAudible() ? 0.8 : 0.0001, audioCtx.currentTime, 0.02);
      sfxGain.gain.setTargetAtTime(sfxAudible() ? 1 : 0.0001, audioCtx.currentTime, 0.01);
    } catch (e) {}
  }
  function ensureAudio() {
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        masterGain = audioCtx.createGain(); masterGain.gain.value = 0.7; masterGain.connect(audioCtx.destination);
        musicGain = audioCtx.createGain(); musicGain.connect(masterGain);
        sfxGain = audioCtx.createGain(); sfxGain.connect(masterGain);
        updateAudioGains();
        bgmTimer = setInterval(function () {
          if (!musicAudible()) return;
          if (bgmStep % 2 === 0) tone(BGM_NOTES[(bgmStep / 2) % BGM_NOTES.length | 0], 0.22, 'triangle', 0.10, musicGain);
          if (bgmStep % 8 === 0) tone(130.8 * (1 + (bgmStep % 16) / 16 * 0.25), 0.6, 'sine', 0.10, musicGain);
          bgmStep++;
        }, 190);
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
    } catch (e) {}
  }
  function tone(freq, dur, type, vol, dest, slideTo) {
    try {
      if (!audioCtx || !dest) return;
      var now = audioCtx.currentTime;
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, now);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      o.connect(g); g.connect(dest); o.start(now); o.stop(now + dur + 0.02);
    } catch (e) {}
  }
  function playPokeSfx(stage) {
    if (!sfxAudible()) return;
    tone(190 + stage * 65, 0.15, 'sine', 0.32, sfxGain, 95 + stage * 30);
    tone(420 + stage * 90, 0.09, 'triangle', 0.14, sfxGain);
  }
  function playBoomSfx() {
    if (!sfxAudible()) return;
    tone(140, 0.55, 'sawtooth', 0.25, sfxGain, 32);
    tone(95, 0.6, 'triangle', 0.35, sfxGain, 28);
    var notes = [523, 659, 784, 1046];
    for (var i = 0; i < notes.length; i++) (function (f, d) { setTimeout(function () { tone(f, 0.35, 'triangle', 0.18, sfxGain); }, d); })(notes[i], 200 + i * 75);
  }
  function playWinSfx() {
    if (!sfxAudible()) return;
    var n = [523, 659, 784, 1046];
    for (var i = 0; i < n.length; i++) (function (f, d) { setTimeout(function () { tone(f, 0.3, 'sine', 0.2, sfxGain); }, d); })(n[i], i * 80);
  }

  // Game state
  var G = {
    screen: 'menu', // menu | play | ending | paused
    prevScreen: 'play',
    stage: 0,
    quoteIdx: -1,
    recentQuotes: [],
    roundQuotes: [],
    endingId: -1,
    endingPickedNew: false,
    pokeSquash: 0,
    pokeCount: 0,
    bossBounce: 0,
    bubblePop: 0,
    speechUntil: 0,
    bursting: false,
    burstT: 0,
    boomDone: false,
    pendingNextStage: 0,
    adPauseCount: 0,
    blurPaused: false,
    externalPause: false,
    toast: '',
    toastTimer: 0,
    shake: 0,
    animTime: 0,
    particles: [],
    rings: [],
    floats: [],
    confetti: [],
    pokesInRound: 0
  };

  function showToast(msg) { G.toast = msg; G.toastTimer = 2.4; }

  function pickQuote() {
    var avail = [];
    for (var i = 0; i < QUOTES.length; i++) if (G.recentQuotes.indexOf(i) === -1) avail.push(i);
    var idx = avail[Math.floor(rand() * avail.length)];
    G.recentQuotes.push(idx);
    if (G.recentQuotes.length > 6) G.recentQuotes.shift();
    return idx;
  }

  function spinStars() {
    if (!G.roundQuotes.length) return 3;
    var sum = 0;
    for (var i = 0; i < G.roundQuotes.length; i++) sum += QUOTES[G.roundQuotes[i]].w;
    return clamp(Math.round(sum / G.roundQuotes.length), 1, 5);
  }

  function pickEnding(preferNew) {
    if (preferNew) {
      var missing = [];
      for (var i = 0; i < 8; i++) if (!save.endings[i]) missing.push(i);
      if (missing.length) return missing[Math.floor(rand() * missing.length)];
    }
    return Math.floor(rand() * 8);
  }

  function startRound() {
    G.screen = 'play';
    G.stage = 0;
    G.bursting = false;
    G.burstT = 0;
    G.boomDone = false;
    G.pokeSquash = 0;
    G.roundQuotes = [];
    G.pokesInRound = 0;
    G.quoteIdx = pickQuote();
    G.roundQuotes.push(G.quoteIdx);
    G.bubblePop = 0;
    G.blurPaused = false;
    G.particles.length = 0; G.rings.length = 0; G.floats.length = 0; G.confetti.length = 0;
  }

  function explodePie(preferNew, forceEndingId) {
    if (G.bursting || G.screen !== 'play') return;
    G.stage = 5;
    if (G.stage > save.maxSizeIdx) save.maxSizeIdx = G.stage;
    G.bursting = true;
    G.burstT = 0;
    G.boomDone = false;
    G.forceNextEnding = forceEndingId;
    G.preferNewEnding = !!preferNew;
  }

  function finishBurst() {
    G.boomDone = true;
    var eid = G.forceNextEnding !== undefined && G.forceNextEnding !== null ? G.forceNextEnding : pickEnding(G.preferNewEnding);
    G.forceNextEnding = null;
    G.endingId = eid;
    G.endingPickedNew = !save.endings[eid];
    save.endings[eid] = true;
    save.totalPies += 1;
    if (G.maxSizeIdx !== undefined) {}
    queueSave(true);
    spawnConfetti(95);
    playBoomSfx();
    G.shake = 18;
    // Spawn massive pie explosion particles
    var cx = L.pieCX, cy = L.pieCY;
    for (var i = 0; i < 90; i++) {
      var a = rand() * Math.PI * 2, sp = 180 + rand() * 720;
      var cols = ['#E8A838', '#F7C948', '#C87A22', '#FFF1B8', '#8B4A1C', '#FFE08A'];
      G.particles.push({
        x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 260 - rand() * 240,
        r: 5 + rand() * 15, color: cols[i % cols.length], t: 0, life: 1.2 + rand() * 1.1, grav: 1150,
        kind: i % 5 === 0 ? 'crust' : 'drop', spin: rand() * 6
      });
    }
    for (var r = 0; r < 3; r++) G.rings.push({ x: cx, y: cy, r: 30 + r * 20, maxR: 420 + r * 80, t: -r * 0.08, life: 0.7, color: r === 1 ? '#FFF3C4' : '#F5B82E' });
    G.screen = 'ending';
    playWinSfx();
  }

  function pokePie() {
    if (G.screen !== 'play' || isFrozen() || G.bursting) return { hit: false };
    ensureAudio();
    G.pokeCount += 1;
    save.pokesTotal += 1;
    G.pokesInRound += 1;
    G.pokeSquash = 1;
    G.bossBounce = 1;
    G.bubblePop = 1;
    G.shake = Math.min(11, 4 + G.stage * 1.6);
    if (G.stage < 5) {
      G.stage += 1;
      if (G.stage > save.maxSizeIdx) save.maxSizeIdx = G.stage;
    }
    G.quoteIdx = pickQuote();
    G.roundQuotes.push(G.quoteIdx);
    if (G.roundQuotes.length > 5) G.roundQuotes.shift();

    var cx = L.pieCX, cy = L.pieCY;
    G.rings.push({ x: cx, y: cy, r: 50, maxR: 260, t: 0, life: 0.4, color: '#FFD970' });
    for (var i = 0; i < 22; i++) {
      var a = rand() * Math.PI * 2, sp = 120 + rand() * 300;
      G.particles.push({
        x: cx + Math.cos(a) * 40, y: cy + Math.sin(a) * 30,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 180,
        r: 4 + rand() * 7, color: i % 3 === 0 ? '#A85B22' : (i % 3 === 1 ? '#E9A93A' : '#FFE39E'),
        t: 0, life: 0.6 + rand() * 0.4, grav: 950, kind: 'drop', spin: rand() * 5
      });
    }
    playPokeSfx(G.stage);
    if (G.stage >= 5) {
      G.bursting = true;
      G.burstT = 0;
      G.boomDone = false;
      G.preferNewEnding = false;
      G.forceNextEnding = null;
    }
    queueSave(false);
    return { hit: true, stage: G.stage, size: SIZES[G.stage], quote: QUOTES[G.quoteIdx].t, bursting: G.bursting };
  }

  // Layout
  var view = { w: 1280, h: 720, dpr: 1, scale: 0.8, offX: 0, offY: 0, LW: 1600, LH: 900, portrait: false };
  var L = {};

  function computeLayout() {
    var w = view.w, h = view.h;
    var aspect = w / h;
    view.portrait = aspect < 1.25;
    if (view.portrait) {
      view.LW = 780; view.LH = 780 / aspect; view.scale = w / view.LW;
    } else {
      view.LH = 900; view.LW = 900 * aspect; view.scale = h / view.LH;
    }
    canvas.width = Math.round(w * view.dpr);
    canvas.height = Math.round(h * view.dpr);
    L.buttons = [];

    if (view.portrait) {
      L.safeLeft = 26; L.safeRight = view.LW - 26;
      L.statX = 26; L.statY = 130; L.statW = view.LW - 52; L.statH = 192;
      L.pieCX = view.LW / 2;
      L.pieCY = L.statY + L.statH + 285;
      L.bubbleX = 36; L.bubbleW = view.LW - 72; L.bubbleH = 228;
      L.bubbleY = L.pieCY + 224;
      L.bossX = view.LW - 108; L.bossY = L.bubbleY + L.bubbleH + 92;
    } else {
      L.safeLeft = view.LW >= 1400 ? 215 : 24;
      L.safeRight = Math.min(view.LW - 24, 1385);
      L.statX = L.safeLeft; L.statY = 124; L.statW = 222; L.statH = 438;
      L.bubbleW = 404; L.bubbleX = L.safeRight - L.bubbleW; L.bubbleY = 124; L.bubbleH = 296;
      var zoneL = L.statX + L.statW + 12, zoneR = L.bubbleX - 12;
      L.pieCX = (zoneL + zoneR) / 2;
      L.pieCY = 505;
      L.bossX = L.bubbleX + L.bubbleW / 2 + 24;
      L.bossY = 636;
    }
  }

  function pieMaxR() { return view.portrait ? 225 : 214; }
  L.pieMaxR = pieMaxR;

  function resize() {
    view.w = window.innerWidth || 1280;
    view.h = window.innerHeight || 720;
    view.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    computeLayout();
    render();
  }

  function toClient(lx, ly) { return { x: lx * view.scale + view.offX, y: ly * view.scale + view.offY }; }

  function addButton(id, x, y, w, h, label, opts) {
    L.buttons.push({ id: id, x: x, y: y, w: w, h: h, label: label, opts: opts || {} });
  }

  function triggerButton(id) {
    if (id === 'music') { save.musicOn = !save.musicOn; ensureAudio(); updateAudioGains(); persistNow(); return true; }
    if (id === 'sfx') { save.sfxOn = !save.sfxOn; ensureAudio(); updateAudioGains(); persistNow(); return true; }
    if (G.blurPaused) { resumePlay(); return true; }
    if (id === 'play') {
      ensureAudio();
      if (window.GameBridge) GameBridge.interstitial('start', 'start-game', function () { startRound(); });
      else startRound();
      return true;
    }
    if (id === 'reward') {
      ensureAudio();
      if (G.screen !== 'play' || G.bursting) { showToast('Start a pie and poke it first!'); return true; }
      if (window.GameBridge) {
        GameBridge.rewarded('max-out-pie', function () {
          // Grant: instant pie max-out + guaranteed uncollected ending (if any left).
          showToast('Maxed out! Direct line to the corner office...');
          var uncollected = -1;
          for (var i = 0; i < 8; i++) if (!save.endings[i]) { uncollected = i; break; }
          // Immediately balloon to max with 2 bonus quotes then explode.
          G.quoteIdx = pickQuote(); G.roundQuotes.push(G.quoteIdx);
          G.quoteIdx = pickQuote(); G.roundQuotes.push(G.quoteIdx);
          G.stage = 5;
          explodePie(uncollected !== -1, uncollected !== -1 ? uncollected : null);
        }, function (reason) {
          showToast(reason === 'dismissed' ? 'Watch the full ad to max out the pie' : 'Ad not available right now');
        });
      }
      return true;
    }
    if (id === 'another') {
      if (window.GameBridge) GameBridge.interstitial('next', 'make-another-pie', function () { startRound(); });
      else startRound();
      return true;
    }
    if (id === 'menuBtn') {
      if (G.screen === 'play' || G.screen === 'ending') { G.prevScreen = G.screen; G.screen = 'paused'; }
      else if (G.screen === 'paused') resumePlay();
      return true;
    }
    if (id === 'resume') { resumePlay(); return true; }
    if (id === 'restart') {
      G.screen = 'play';
      if (window.GameBridge) GameBridge.interstitial('next', 'restart-pie', function () { startRound(); });
      else startRound();
      return true;
    }
    if (id === 'home') { G.screen = 'menu'; G.blurPaused = false; persistNow(); return true; }
    return false;
  }

  function resumePlay() {
    G.blurPaused = false;
    G.screen = G.prevScreen || 'play';
    updateAudioGains();
  }

  function handleLogicalTap(lx, ly) {
    ensureAudio();
    if (G.blurPaused) { resumePlay(); return { resumed: true }; }
    if (!isAdPaused()) {
      for (var i = L.buttons.length - 1; i >= 0; i--) {
        var b = L.buttons[i];
        if (lx >= b.x && lx <= b.x + b.w && ly >= b.y && ly <= b.y + b.h) {
          triggerButton(b.id);
          return { button: b.id };
        }
      }
    }
    if (isFrozen() || G.screen !== 'play' || G.bursting) return { hit: false };
    var dx = lx - L.pieCX, dy = (ly - L.pieCY) / 0.88;
    var r = RADII[G.stage] + 18;
    if (Math.sqrt(dx * dx + dy * dy) <= r) return pokePie();
    return { hit: false };
  }

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    ensureAudio();
    var rect = canvas.getBoundingClientRect();
    var cx = (e.clientX - rect.left) * (view.w / rect.width);
    var cy = (e.clientY - rect.top) * (view.h / rect.height);
    handleLogicalTap(cx / view.scale - view.offX / view.scale, cy / view.scale - view.offY / view.scale);
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    ensureAudio();
    if (e.code === 'KeyM') triggerButton('music');
    else if (e.code === 'KeyN') triggerButton('sfx');
    else if (e.code === 'Escape') {
      if (G.screen === 'play' || G.screen === 'ending') { G.prevScreen = G.screen; G.screen = 'paused'; }
      else if (G.screen === 'paused') resumePlay();
    } else if (e.code === 'KeyR' && G.screen === 'play') {
      triggerButton('restart');
    } else if (e.code === 'Space' || e.code === 'Enter') {
      if (G.blurPaused) { resumePlay(); e.preventDefault(); return; }
      if (isFrozen()) return;
      if (G.screen === 'menu') triggerButton('play');
      else if (G.screen === 'ending') triggerButton('another');
      else if (G.screen === 'play') pokePie();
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
    if (document.hidden) handleBlur(); else updateAudioGains();
  });
  window.addEventListener('pagehide', persistNow);
  window.addEventListener('resize', resize);

  if (window.GameBridge) {
    try {
      GameBridge.init({
        setAdPaused: function (flag) { G.adPauseCount = flag ? G.adPauseCount + 1 : 0; updateAudioGains(); },
        onExternalPause: function (flag) { G.externalPause = !!flag; updateAudioGains(); }
      });
      GameBridge.cloudLoad(function (d) {
        if (d && typeof d === 'object') {
          if (typeof d.totalPies === 'number' && d.totalPies > save.totalPies) save.totalPies = d.totalPies;
          if (Array.isArray(d.endings)) for (var i = 0; i < 8; i++) if (d.endings[i]) save.endings[i] = true;
          persistNow();
        }
      });
    } catch (e) {}
  }

  function spawnConfetti(n) {
    var cols = ['#FF6B6B', '#F7C948', '#5C8DFF', '#2EC4B6', '#FF9F43', '#A66BFF'];
    for (var i = 0; i < n; i++) {
      G.confetti.push({
        x: (view.LW * 0.12) + rand() * (view.LW * 0.76), y: -30 - rand() * 400,
        vx: (rand() - 0.5) * 200, vy: 160 + rand() * 260, w: 10 + rand() * 10, h: 6 + rand() * 8,
        color: cols[i % cols.length], rot: rand() * 6.28, vr: (rand() - 0.5) * 9, t: 0, life: 3.4
      });
    }
  }

  function update(dt) {
    if (isFrozen()) return;
    G.animTime += dt;
    if (G.pokeSquash > 0) G.pokeSquash = Math.max(0, G.pokeSquash - dt * 4.8);
    if (G.bossBounce > 0) G.bossBounce = Math.max(0, G.bossBounce - dt * 3.2);
    if (G.bubblePop > 0) G.bubblePop = Math.max(0, G.bubblePop - dt * 6);
    if (G.bursting && !G.boomDone) {
      G.burstT += dt;
      if (G.burstT >= 0.52) finishBurst();
    }
    if (G.toastTimer > 0) {
      G.toastTimer -= dt;
      if (G.toastTimer <= 0) G.toast = '';
    }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 32);
    for (var p = G.particles.length - 1; p >= 0; p--) {
      var pt = G.particles[p]; pt.t += dt;
      pt.vy += pt.grav * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.spin += dt * 6;
      if (pt.t >= pt.life || pt.y > view.LH + 60) G.particles.splice(p, 1);
    }
    for (var r = G.rings.length - 1; r >= 0; r--) {
      var rg = G.rings[r]; rg.t += dt;
      var k = clamp(rg.t / rg.life, 0, 1);
      rg.r = lerp(30, rg.maxR, 1 - (1 - k) * (1 - k));
      if (rg.t >= rg.life) G.rings.splice(r, 1);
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
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function drawStar(cx, cy, spikes, outerR, innerR, rot) {
    ctx.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var a = (Math.PI * i) / spikes + (rot || 0) - Math.PI / 2;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
  }

  function drawOfficeBackground(t) {
    var g = ctx.createLinearGradient(0, 0, 0, view.LH);
    g.addColorStop(0, '#FFF7E0'); g.addColorStop(0.72, '#FBE8BE'); g.addColorStop(0.73, '#F1D59B'); g.addColorStop(1, '#EAC583');
    ctx.fillStyle = g; ctx.fillRect(0, 0, view.LW, view.LH);

    // Wall wainscoting line
    ctx.fillStyle = '#E5C288';
    ctx.fillRect(0, view.LH * 0.62, view.LW, 10);

    // Window behind pie
    var wx = view.portrait ? 70 : L.pieCX - 230, ww = view.portrait ? view.LW - 140 : 460, wy = 96, wh = 380;
    ctx.fillStyle = '#D9A76A'; rr(wx - 14, wy - 14, ww + 28, wh + 28, 18); ctx.fill();
    ctx.fillStyle = '#AEE3F5'; rr(wx, wy, ww, wh, 8); ctx.fill();
    // Sun & clouds
    ctx.fillStyle = '#FFE97D'; ctx.beginPath(); ctx.arc(wx + ww * 0.76, wy + 80, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(wx + 95, wy + 90, 24, 0, Math.PI * 2); ctx.arc(wx + 125, wy + 82, 30, 0, Math.PI * 2); ctx.arc(wx + 156, wy + 92, 22, 0, Math.PI * 2); ctx.fill();
    // City skyline
    var buildings = [[0, 80, 54], [58, 120, 46], [110, 64, 58], [175, 145, 52], [235, 92, 44], [285, 132, 50], [342, 76, 52], [400, 110, 60]];
    ctx.fillStyle = '#8CC5DC';
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var bx = wx + (b[0] / 460) * ww, bw = (b[2] / 460) * ww, bh = (b[1] / 380) * wh;
      ctx.fillRect(bx, wy + wh - bh, bw, bh);
    }
    // Window mullions
    ctx.fillStyle = '#D9A76A';
    ctx.fillRect(wx + ww / 2 - 6, wy, 12, wh); ctx.fillRect(wx, wy + wh / 2 - 6, ww, 12);

    // Conference table
    var ty = view.portrait ? L.pieCY + 78 : 690;
    ctx.fillStyle = '#B8743B'; ctx.fillRect(0, ty, view.LW, view.LH - ty);
    ctx.fillStyle = '#CC884B'; ctx.fillRect(0, ty, view.LW, 26);
    ctx.fillStyle = 'rgba(120,60,20,0.14)';
    for (var k = 0; k < 6; k++) ctx.fillRect(0, ty + 50 + k * 46, view.LW, 3);

    // Outer-margin office props (pure decor, cropped away in 4:3)
    if (!view.portrait) {
      drawPlant(88, ty - 22, t);
      drawWaterCooler(view.LW - 88, ty - 30, t);
      // Motivational poster on left wall (high above table, partly outside core)
      ctx.save();
      ctx.translate(100, 120);
      ctx.fillStyle = '#5C3D28'; rr(-62, -70, 124, 140, 8); ctx.fill();
      ctx.fillStyle = '#FFF4D6'; rr(-52, -60, 104, 120, 4); ctx.fill();
      ctx.fillStyle = '#E8A838'; drawStar(0, -16, 5, 28, 12, 0); ctx.fill();
      ctx.fillStyle = '#5C3D28'; ctx.font = '900 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('SYNERGY', 0, 38);
      ctx.restore();
    }
    // Coffee mug & nameplate on table (outside pie footprint)
    drawMug(view.portrait ? 86 : L.statX + 75, ty + 58);
  }

  function drawMug(x, y) {
    ctx.fillStyle = 'rgba(90,45,20,0.18)'; ctx.beginPath(); ctx.ellipse(x, y + 44, 42, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F4F7FA'; rr(x - 28, y, 56, 48, 9); ctx.fill();
    ctx.strokeStyle = '#E2E8EE'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(x + 28, y + 22, 13, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.fillStyle = '#6B4226'; ctx.beginPath(); ctx.ellipse(x, y + 4, 23, 6, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawPlant(x, y, t) {
    ctx.fillStyle = '#D97C4E'; rr(x - 38, y - 58, 76, 62, 10); ctx.fill();
    for (var l = 0; l < 6; l++) {
      ctx.save(); ctx.translate(x, y - 56); ctx.rotate(-1.0 + l * 0.4 + Math.sin(t + l) * 0.03);
      ctx.fillStyle = l % 2 ? '#4E9A58' : '#66B56E';
      ctx.beginPath(); ctx.ellipse(0, -52, 20, 52, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }

  function drawWaterCooler(x, y) {
    ctx.fillStyle = '#EEF2F6'; rr(x - 36, y - 150, 72, 150, 8); ctx.fill();
    ctx.fillStyle = '#C9D3DE'; ctx.fillRect(x - 36, y - 100, 72, 12);
    ctx.fillStyle = '#6EC1E4';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 28, y - 224, 56, 70, 16) : rr(x - 28, y - 224, 56, 70, 16); ctx.fill();
    ctx.fillStyle = '#E2574C'; ctx.fillRect(x - 20, y - 92, 12, 10);
    ctx.fillStyle = '#4E9AC9'; ctx.fillRect(x + 8, y - 92, 12, 10);
  }

  // Crimped crust pie with glossy pumpkin/savory filling and lattice + spice
  function drawPie(cx, cy, r, squash, t) {
    var sx = 1 + squash * 0.18, sy = 1 - squash * 0.14;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    // Table shadow
    ctx.fillStyle = 'rgba(95,45,10,0.22)';
    ctx.beginPath(); ctx.ellipse(0, r * 0.46, r * 1.2, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();

    // Pie tin dish
    ctx.fillStyle = '#D8E0E8';
    ctx.beginPath(); ctx.ellipse(0, r * 0.15, r * 1.14, r * 0.86, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#AEBCCB'; ctx.lineWidth = Math.max(2, r * 0.018); ctx.stroke();

    // Thick crimped crust side
    ctx.fillStyle = '#C97E27';
    ctx.beginPath(); ctx.ellipse(0, r * 0.1, r, r * 0.79, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E59E38';
    ctx.beginPath(); ctx.ellipse(0, r * 0.03, r * 0.99, r * 0.79, 0, 0, Math.PI * 2); ctx.fill();

    // Scalloped crust rim bumps
    var bumps = Math.max(22, Math.round(r * 0.18));
    ctx.fillStyle = '#F0B24E';
    for (var i = 0; i < bumps; i++) {
      var a = (i / bumps) * Math.PI * 2;
      var bx = Math.cos(a) * r * 0.92, by = Math.sin(a) * r * 0.73;
      ctx.beginPath(); ctx.ellipse(bx, by, r * 0.085, r * 0.07, a, 0, Math.PI * 2); ctx.fill();
    }

    // Golden filling top
    var fg = ctx.createRadialGradient(-r * 0.24, -r * 0.2, r * 0.1, 0, 0, r * 0.9);
    fg.addColorStop(0, '#FFDA75'); fg.addColorStop(0.55, '#F2B138'); fg.addColorStop(1, '#D88B22');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.ellipse(0, r * 0.01, r * 0.83, r * 0.65, 0, 0, Math.PI * 2); ctx.fill();

    // Pastry lattice strips
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, r * 0.01, r * 0.83, r * 0.65, 0, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = '#E9A546'; ctx.lineWidth = r * 0.095; ctx.lineCap = 'round';
    for (var k = -3; k <= 3; k++) {
      var off = k * r * 0.26;
      ctx.beginPath(); ctx.moveTo(off - r * 0.5, -r * 0.8); ctx.lineTo(off + r * 0.5, r * 0.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(off + r * 0.5, -r * 0.8); ctx.lineTo(off - r * 0.5, r * 0.8); ctx.stroke();
    }
    ctx.strokeStyle = '#F7C66B'; ctx.lineWidth = r * 0.03;
    for (var k2 = -3; k2 <= 3; k2++) {
      var off2 = k2 * r * 0.26 - r * 0.02;
      ctx.beginPath(); ctx.moveTo(off2 - r * 0.5, -r * 0.8); ctx.lineTo(off2 + r * 0.5, r * 0.8); ctx.stroke();
    }
    // Spice dusting specks
    ctx.fillStyle = 'rgba(138,62,15,0.45)';
    for (var s = 0; s < 34; s++) {
      var ang = s * 2.39996, rad = ((s * 37) % 100) / 100 * r * 0.76;
      ctx.beginPath(); ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.78, r * 0.011 + (s % 3) * r * 0.004, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Glossy highlight
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.3, r * 0.3, r * 0.11, -0.35, 0, Math.PI * 2); ctx.fill();

    // Steam wisps
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.15 * Math.sin(t * 3)) + ')';
    ctx.lineWidth = Math.max(3, r * 0.028); ctx.lineCap = 'round';
    for (var w = 0; w < 3; w++) {
      var sx2 = (w - 1) * r * 0.34 + Math.sin(t * 2 + w) * 8;
      ctx.beginPath(); ctx.moveTo(sx2, -r * 0.68);
      ctx.bezierCurveTo(sx2 - 18, -r * 0.92, sx2 + 18, -r * 1.1, sx2, -r * 1.32);
      ctx.stroke();
    }

    // Red stamp on crust rim
    ctx.save();
    ctx.rotate(-0.18);
    ctx.translate(0, r * 0.71);
    ctx.fillStyle = '#D93838';
    rr(-r * 0.36, -r * 0.09, r * 0.72, r * 0.18, 6); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 ' + Math.round(r * 0.085) + 'px "Trebuchet MS",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SYNERGY PIE', 0, 1);
    ctx.restore();

    ctx.restore();
  }

  // Cute suited boss cartoon
  function drawBoss(cx, cy, scaleB, t) {
    ctx.save();
    ctx.translate(cx, cy);
    var hop = -Math.sin(G.bossBounce * Math.PI) * 26;
    ctx.translate(0, hop);
    ctx.scale(scaleB, scaleB);
    // Body (navy suit + tie)
    ctx.fillStyle = '#283E6E';
    ctx.beginPath(); ctx.moveTo(-78, 105); ctx.quadraticCurveTo(-80, 30, -40, 22); ctx.lineTo(40, 22); ctx.quadraticCurveTo(80, 30, 78, 105); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.moveTo(-24, 22); ctx.lineTo(24, 22); ctx.lineTo(0, 76); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E03E3E';
    ctx.beginPath(); ctx.moveTo(-7, 28); ctx.lineTo(7, 28); ctx.lineTo(11, 62); ctx.lineTo(0, 76); ctx.lineTo(-11, 62); ctx.closePath(); ctx.fill();
    // Head
    ctx.fillStyle = '#FFD9B3';
    ctx.beginPath(); ctx.arc(0, -18, 52, 0, Math.PI * 2); ctx.fill();
    // Ears
    ctx.beginPath(); ctx.arc(-50, -14, 11, 0, Math.PI * 2); ctx.arc(50, -14, 11, 0, Math.PI * 2); ctx.fill();
    // Slick hair
    ctx.fillStyle = '#3A2A22';
    ctx.beginPath(); ctx.moveTo(-53, -24); ctx.quadraticCurveTo(-54, -76, 4, -72); ctx.quadraticCurveTo(56, -70, 53, -22);
    ctx.quadraticCurveTo(38, -50, 4, -46); ctx.quadraticCurveTo(-32, -48, -53, -24); ctx.fill();
    // Eyebrows & happy eyes
    ctx.strokeStyle = '#3A2A22'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-30, -34); ctx.quadraticCurveTo(-20, -40, -10, -34); ctx.moveTo(10, -34); ctx.quadraticCurveTo(20, -40, 30, -34); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-20, -20, 9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(20, -20, 9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    // Big grin (opens while talking)
    var open = (G.bossBounce > 0.15) ? 1 : 0.4;
    ctx.fillStyle = '#5B2020';
    ctx.beginPath(); ctx.ellipse(0, -2, 24, 13 * open, 0, 0, Math.PI * 2); ctx.fill();
    if (open > 0.6) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(0, -8, 20, 5, 0, 0, Math.PI); ctx.fill();
    }
    // Rosy cheeks
    ctx.fillStyle = 'rgba(255,110,110,0.35)';
    ctx.beginPath(); ctx.ellipse(-32, -4, 10, 6, 0, 0, Math.PI * 2); ctx.arc(32, -4, 10, 0, Math.PI * 2); ctx.fill();
    // Name tag
    ctx.fillStyle = '#FFFFFF'; rr(-40, 76, 80, 22, 5); ctx.fill();
    ctx.fillStyle = '#283E6E'; ctx.font = '800 13px "Trebuchet MS",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('THE BOSS', 0, 87);
    ctx.restore();
  }

  function drawButton(b, timeSec) {
    var o = b.opts || {};
    ctx.save();
    ctx.fillStyle = 'rgba(90,50,20,0.20)';
    rr(b.x + 3, b.y + 6, b.w, b.h, o.radius || 22); ctx.fill();
    var grad = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    if (o.kind === 'gold') { grad.addColorStop(0, '#FFE066'); grad.addColorStop(1, '#F5A623'); }
    else if (o.kind === 'green') { grad.addColorStop(0, '#7AD97C'); grad.addColorStop(1, '#3CA654'); }
    else if (o.kind === 'orange') { grad.addColorStop(0, '#FFB35C'); grad.addColorStop(1, '#EE7B2B'); }
    else { grad.addColorStop(0, '#FFFFFF'); grad.addColorStop(1, '#FFF5E4'); }
    ctx.fillStyle = grad;
    rr(b.x, b.y, b.w, b.h, o.radius || 22); ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = o.kind === 'gold' ? '#D98A0B' : '#E3C69B'; ctx.stroke();
    ctx.fillStyle = o.kind === 'green' ? '#FFFFFF' : '#4A2E1B';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var fs = o.fontSize || 25;
    ctx.font = '900 ' + fs + 'px "Trebuchet MS","Segoe UI",system-ui,sans-serif';
    if (o.subLabel) {
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h * 0.37);
      ctx.font = '700 ' + Math.round(fs * 0.6) + 'px "Trebuchet MS","Segoe UI",sans-serif';
      ctx.fillText(o.subLabel, b.x + b.w / 2, b.y + b.h * 0.73);
    } else ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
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

  function drawIconBtn(b) {
    ctx.save();
    ctx.fillStyle = 'rgba(90,50,20,0.15)'; rr(b.x + 2, b.y + 4, b.w, b.h, 20); ctx.fill();
    ctx.fillStyle = '#FFFDF7'; rr(b.x, b.y, b.w, b.h, 20); ctx.fill();
    ctx.strokeStyle = '#E7C896'; ctx.lineWidth = 2.5; ctx.stroke();
    var cx = b.x + b.w / 2, cy = b.y + b.h / 2, u = b.w / 76;
    ctx.strokeStyle = '#5B3A1E'; ctx.fillStyle = '#5B3A1E'; ctx.lineWidth = 3.5 * u; ctx.lineCap = 'round';
    if (b.id === 'menuBtn') {
      ctx.fillRect(cx - 12 * u, cy - 14 * u, 7 * u, 28 * u); ctx.fillRect(cx + 5 * u, cy - 14 * u, 7 * u, 28 * u);
      ctx.restore(); return;
    }
    ctx.beginPath(); ctx.moveTo(cx - 22 * u, cy - 8 * u); ctx.lineTo(cx - 12 * u, cy - 8 * u); ctx.lineTo(cx - 2 * u, cy - 18 * u); ctx.lineTo(cx - 2 * u, cy + 18 * u); ctx.lineTo(cx - 12 * u, cy + 8 * u); ctx.lineTo(cx - 22 * u, cy + 8 * u); ctx.closePath(); ctx.fill();
    if (b.id === 'music') {
      ctx.beginPath(); ctx.moveTo(cx + 3 * u, cy + 11 * u); ctx.lineTo(cx + 3 * u, cy - 15 * u); ctx.lineTo(cx + 20 * u, cy - 19 * u); ctx.lineTo(cx + 20 * u, cy + 7 * u); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(cx - 2 * u, cy + 11 * u, 6 * u, 4.5 * u, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + 15 * u, cy + 7 * u, 6 * u, 4.5 * u, -0.3, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(cx - 2 * u, cy, 14 * u, -0.8, 0.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx - 2 * u, cy, 23 * u, -0.8, 0.8); ctx.stroke();
    }
    var on = b.id === 'music' ? save.musicOn : save.sfxOn;
    if (!on) {
      ctx.strokeStyle = '#E03E3E'; ctx.lineWidth = 5 * u;
      ctx.beginPath(); ctx.moveTo(b.x + 16 * u, b.y + b.h - 16 * u); ctx.lineTo(b.x + b.w - 16 * u, b.y + 16 * u); ctx.stroke();
    }
    ctx.restore();
  }

  function wrapText(text, maxWidth) {
    var words = text.split(' '), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var test = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && cur) { lines.push(cur); cur = words[i]; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawStatCard() {
    var x = L.statX, y = L.statY, w = L.statW, h = L.statH;
    ctx.fillStyle = 'rgba(120,70,20,0.14)'; rr(x, y + 6, w, h, 24); ctx.fill();
    ctx.fillStyle = '#FFFDF7'; rr(x, y, w, h, 24); ctx.fill();
    ctx.strokeStyle = '#EACD9F'; ctx.lineWidth = 3; ctx.stroke();

    if (view.portrait) {
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#8A5A2B'; ctx.font = '800 20px "Trebuchet MS",sans-serif';
      ctx.fillText('PIE SIZE', x + 24, y + 36);
      ctx.fillStyle = '#D9531E'; ctx.font = '900 38px "Trebuchet MS",sans-serif';
      ctx.fillText(SIZES[G.stage], x + 24, y + 82);
      ctx.fillStyle = '#FFF3DC'; rr(x + w - 232, y + 18, 208, 74, 14); ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#6B4226'; ctx.font = '800 16px "Trebuchet MS",sans-serif';
      ctx.fillText('Truthfulness', x + w - 128, y + 42);
      ctx.fillStyle = '#C0392B'; ctx.font = '900 28px "Trebuchet MS",sans-serif';
      ctx.fillText(TRUTH[G.stage], x + w - 128, y + 78);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#8A5A2B'; ctx.font = '700 16px "Trebuchet MS",sans-serif';
      ctx.fillText('POKE ' + Math.min(G.stage, 5) + '/5', x + 24, y + 124);
      for (var i = 0; i < 5; i++) {
        ctx.fillStyle = i < Math.min(G.stage, 5) ? '#F5A623' : '#EFE3CE';
        ctx.beginPath(); ctx.arc(x + 124 + i * 30, y + 119, 11, 0, Math.PI * 2); ctx.fill();
      }
      ctx.textAlign = 'right';
      ctx.fillStyle = '#6B4226'; ctx.font = '800 18px "Trebuchet MS",sans-serif';
      var cnt = save.endings.filter(Boolean).length;
      ctx.fillText('Endings ' + cnt + '/8  •  Pies ' + save.totalPies, x + w - 24, y + 125);
      ctx.textAlign = 'center'; ctx.fillStyle = '#8A5A2B'; ctx.font = '700 16px "Trebuchet MS",sans-serif';
      ctx.fillText('5th poke = KABOOM!  •  Tap the pie (or press Space)', x + w / 2, y + 170);
      return;
    }

    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8A5A2B'; ctx.font = '800 20px "Trebuchet MS",sans-serif';
    ctx.fillText('PIE SIZE', x + w / 2, y + 38);

    ctx.fillStyle = '#D9531E';
    ctx.font = '900 ' + (SIZES[G.stage].length > 7 ? 30 : 38) + 'px "Trebuchet MS",sans-serif';
    ctx.fillText(SIZES[G.stage], x + w / 2, y + 90);

    ctx.fillStyle = '#8A5A2B'; ctx.font = '700 16px "Trebuchet MS",sans-serif';
    ctx.fillText('POKE METER  ' + Math.min(G.stage, 5) + '/5', x + w / 2, y + 132);
    for (var k = 0; k < 5; k++) {
      ctx.fillStyle = k < Math.min(G.stage, 5) ? '#F5A623' : '#EFE3CE';
      ctx.beginPath(); ctx.arc(x + w / 2 + (k - 2) * 34, y + 164, 12, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#C99B5B'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.fillStyle = '#8A5A2B'; ctx.font = '700 16px "Trebuchet MS",sans-serif';
    ctx.fillText('5th poke = KABOOM!', x + w / 2, y + 206);

    ctx.fillStyle = '#FFF3DC'; rr(x + 16, y + 224, w - 32, 74, 14); ctx.fill();
    ctx.fillStyle = '#6B4226'; ctx.font = '800 17px "Trebuchet MS",sans-serif';
    ctx.fillText('Truthfulness', x + w / 2, y + 251);
    ctx.fillStyle = '#C0392B'; ctx.font = '900 30px "Trebuchet MS",sans-serif';
    ctx.fillText(TRUTH[G.stage], x + w / 2, y + 285);

    var cnt2 = save.endings.filter(Boolean).length;
    ctx.fillStyle = '#6B4226'; ctx.font = '800 18px "Trebuchet MS",sans-serif';
    ctx.fillText('Endings  ' + cnt2 + '/8', x + w / 2, y + 334);
    for (var j = 0; j < 8; j++) {
      ctx.fillStyle = save.endings[j] ? ENDINGS[j].color : '#E7DAC6';
      ctx.beginPath(); ctx.arc(x + 33 + (j % 4) * 52, y + 364 + Math.floor(j / 4) * 38, 12, 0, Math.PI * 2); ctx.fill();
      if (save.endings[j]) {
        ctx.fillStyle = '#FFFFFF'; ctx.font = '800 12px sans-serif';
        ctx.fillText(String(j + 1), x + 33 + (j % 4) * 52, y + 368 + Math.floor(j / 4) * 38);
      }
    }
    ctx.fillStyle = '#9A7B56'; ctx.font = '700 14px "Trebuchet MS",sans-serif';
    ctx.fillText('Total Pies Baked: ' + save.totalPies, x + w / 2, y + 426);
  }

  function drawBubble() {
    var x = L.bubbleX, y = L.bubbleY, w = L.bubbleW, h = L.bubbleH;
    var pop = 1 + Math.sin(G.bubblePop * Math.PI) * 0.06;
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(pop, pop); ctx.translate(-(x + w / 2), -(y + h / 2));
    ctx.fillStyle = 'rgba(120,70,20,0.14)'; rr(x, y + 6, w, h, 26); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; rr(x, y, w, h, 26); ctx.fill();
    ctx.strokeStyle = '#E7BE86'; ctx.lineWidth = 3.5; ctx.stroke();
    // Tail toward boss
    ctx.beginPath(); ctx.moveTo(x + w * 0.48, y + h - 3); ctx.lineTo(x + w * 0.62, y + h + 28); ctx.lineTo(x + w * 0.66, y + h - 3); ctx.closePath();
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.strokeStyle = '#E7BE86'; ctx.lineWidth = 3; ctx.stroke();

    ctx.fillStyle = '#D9531E'; ctx.font = '900 16px "Trebuchet MS",sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('THE BOSS SAYS:', x + 24, y + 34);

    var quote = QUOTES[G.quoteIdx >= 0 ? G.quoteIdx : 1].t;
    var fs = 26;
    ctx.font = '800 ' + fs + 'px "Trebuchet MS","Segoe UI",sans-serif';
    var lines = wrapText(quote, w - 46);
    while (lines.length > 3 && fs > 19) { fs -= 1; ctx.font = '800 ' + fs + 'px "Trebuchet MS","Segoe UI",sans-serif'; lines = wrapText(quote, w - 46); }
    ctx.fillStyle = '#3E2614';
    var lh = fs + 10, blockH = lines.length * lh;
    var startY = y + 46 + (h - 52 - blockH) / 2 + fs * 0.8;
    for (var i = 0; i < lines.length && i < 3; i++) ctx.fillText(lines[i], x + 23, startY + i * lh);
    ctx.restore();
  }

  function drawEndingBadgeArt(art, cx, cy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4;
    ctx.save(); ctx.translate(cx, cy);
    if (art === 'rocket') {
      ctx.beginPath(); ctx.moveTo(0, -36); ctx.quadraticCurveTo(24, -8, 14, 20); ctx.lineTo(-14, 20); ctx.quadraticCurveTo(-24, -8, 0, -36); ctx.fill();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -8, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFD54A'; ctx.beginPath(); ctx.moveTo(-8, 22); ctx.lineTo(8, 22); ctx.lineTo(0, 38); ctx.closePath(); ctx.fill();
    } else if (art === 'tie') {
      ctx.beginPath(); ctx.arc(0, -20, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-26, 2, 52, 24);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-5, 4); ctx.lineTo(5, 4); ctx.lineTo(8, 24); ctx.lineTo(0, 31); ctx.lineTo(-8, 24); ctx.closePath(); ctx.fill();
    } else if (art === 'pizza') {
      ctx.beginPath(); ctx.moveTo(-30, -22); ctx.lineTo(30, -22); ctx.lineTo(0, 34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#E2574C'; ctx.beginPath(); ctx.arc(-10, -10, 5, 0, Math.PI * 2); ctx.arc(10, -8, 5, 0, Math.PI * 2); ctx.arc(0, 8, 5, 0, Math.PI * 2); ctx.fill();
    } else if (art === 'question') {
      ctx.font = '900 62px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 4);
    } else if (art === 'badge') {
      drawStar(0, -4, 6, 30, 14, 0); ctx.fill();
      ctx.fillRect(-18, 22, 36, 10);
    } else if (art === 'stamp') {
      ctx.fillRect(-28, -14, 56, 32); ctx.fillStyle = color; ctx.fillRect(-20, -6, 40, 16);
    } else if (art === 'hoodie') {
      ctx.beginPath(); ctx.arc(0, -12, 18, Math.PI, 0); ctx.lineTo(28, 0); ctx.lineTo(24, 32); ctx.lineTo(-24, 32); ctx.lineTo(-28, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, -8, 9, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillRect(-30, -18, 24, 46); ctx.fillRect(6, -32, 24, 60);
      ctx.fillRect(-14, -8, 28, 12);
    }
    ctx.restore();
  }

  function drawTopTitleBar() {
    var tx = view.portrait ? 26 : L.safeLeft;
    var fs = view.portrait ? 22 : 25;
    ctx.font = '900 ' + fs + 'px "Trebuchet MS","Segoe UI",sans-serif';
    var tw = ctx.measureText("The Boss Big Pie").width;
    ctx.fillStyle = 'rgba(255,253,247,0.94)';
    rr(tx - 12, 26, tw + 28, 64, 20); ctx.fill();
    ctx.strokeStyle = '#EACD9F'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#5B3A1E';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText("The Boss Big Pie", tx, 59);
  }

  function drawPlayScene(t) {
    drawOfficeBackground(t);

    drawTopTitleBar();
    drawStatCard();

    // Pie on table
    var r = RADII[G.stage];
    if (G.bursting) {
      var k = clamp(G.burstT / 0.52, 0, 1);
      r = lerp(RADII[4], RADII[5] * 1.12, easeOutBack(Math.min(1, k * 1.6)));
    }
    var floatY = Math.sin(t * 2.2) * 4;
    drawPie(L.pieCX, L.pieCY + floatY, r, G.pokeSquash, t);

    // Tempting visual ring on first pie
    if (G.stage === 0 && G.pokesInRound === 0) {
      var pulse = (t * 1.1) % 1;
      ctx.strokeStyle = 'rgba(255,150,40,' + (1 - pulse) * 0.8 + ')';
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(L.pieCX, L.pieCY, r + 14 + pulse * 44, (r + 14 + pulse * 44) * 0.82, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#C9491D';
      ctx.font = '900 24px "Trebuchet MS",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FRESH OUT OF THE BOARDROOM OVEN!', L.pieCX, L.pieCY - r - 58);
    }

    // Boss & speech bubble
    drawBubble();
    drawBoss(L.bossX, L.bossY, view.portrait ? 1.05 : 1.05, t);

    if (!view.portrait && G.screen === 'play') {
      addButton('reward', L.bubbleX, 782, L.bubbleW, 88, 'Watch Ad: Max Out the Pie!', { kind: 'gold', fontSize: 25, subLabel: G.screen === 'ending' ? 'Bake a new pie to use it' : 'Instant burst + straight into an Ending' });
    } else {
      addButton('reward', 36, Math.min(view.LH - 122, L.bubbleY + L.bubbleH + 228), view.LW - 72, 96, 'Watch Ad: Max Out the Pie!', { kind: 'gold', fontSize: 26, subLabel: 'Instant burst + straight into an Ending' });
    }

    // Particles & rings
    for (var i = 0; i < G.rings.length; i++) {
      var rg = G.rings[i];
      if (rg.t < 0) continue;
      ctx.save(); ctx.globalAlpha = clamp(1 - rg.t / rg.life, 0, 1);
      ctx.strokeStyle = rg.color; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(rg.x, rg.y, rg.r, rg.r * 0.84, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    for (var p = 0; p < G.particles.length; p++) {
      var pt = G.particles[p];
      ctx.save(); ctx.globalAlpha = clamp(1 - pt.t / pt.life, 0, 1);
      ctx.fillStyle = pt.color; ctx.translate(pt.x, pt.y); ctx.rotate(pt.spin || 0);
      if (pt.kind === 'crust') ctx.fillRect(-pt.r, -pt.r * 0.55, pt.r * 2, pt.r * 1.1);
      else { ctx.beginPath(); ctx.arc(0, 0, pt.r, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    for (var c = 0; c < G.confetti.length; c++) {
      var cf = G.confetti[c];
      ctx.save(); ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
      ctx.fillStyle = cf.color; ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h); ctx.restore();
    }
  }

  function drawMenuOverlay(t) {
    ctx.fillStyle = 'rgba(70,42,15,0.38)'; ctx.fillRect(0, 0, view.LW, view.LH);
    var cw = view.portrait ? view.LW - 56 : 780, ch = 640;
    var cx = (view.LW - cw) / 2, cy = (view.LH - ch) / 2;
    ctx.fillStyle = '#FFF9EE'; rr(cx, cy, cw, ch, 36); ctx.fill();
    ctx.strokeStyle = '#E8BD7F'; ctx.lineWidth = 5; ctx.stroke();

    drawPie(cx + cw / 2, cy + 126, 96, 0, t);
    drawBoss(cx + cw - 120, cy + 135, 0.72, t);

    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#5B3A1E'; ctx.font = '900 ' + (view.portrait ? 54 : 64) + "px \"Trebuchet MS\",\"Segoe UI\",sans-serif";
    ctx.fillText("The Boss Big Pie", cx + cw / 2, cy + 286);
    ctx.fillStyle = '#C9491D'; ctx.font = '700 25px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.fillText('Poke the pie. Believe the dream. Survive the meeting.', cx + cw / 2, cy + 328);

    addButton('play', cx + 90, cy + 360, cw - 180, 96, 'Clock In & Play', { kind: 'orange', fontSize: 33 });
    var cnt = save.endings.filter(Boolean).length;
    ctx.fillStyle = '#6B4226'; ctx.font = '800 22px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.fillText('Endings Collected: ' + cnt + ' / 8    •    Pies Exploded: ' + save.totalPies, cx + cw / 2, cy + 510);
    ctx.fillStyle = '#8A6B48'; ctx.font = '600 18px "Trebuchet MS","Segoe UI",sans-serif';
    ctx.fillText('Click the pie 5 times  •  Space = poke  •  R = restart  •  M/N = audio', cx + cw / 2, cy + 556);
  }

  function drawEndingOverlay(t) {
    ctx.fillStyle = 'rgba(55,32,12,0.50)'; ctx.fillRect(0, 0, view.LW, view.LH);
    var cw = view.portrait ? view.LW - 44 : 860, ch = view.portrait ? 880 : 694;
    var cx = (view.LW - cw) / 2, cy = (view.LH - ch) / 2;
    ctx.fillStyle = '#FFFBF2'; rr(cx, cy, cw, ch, 34); ctx.fill();
    ctx.strokeStyle = '#E8A838'; ctx.lineWidth = 6; ctx.stroke();

    var e = ENDINGS[G.endingId >= 0 ? G.endingId : 0];
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#D9531E'; ctx.font = '900 20px "Trebuchet MS",sans-serif';
    ctx.fillText('PIE EXPLODED  •  OFFICIAL HR OUTCOME  ' + (G.endingPickedNew ? '(NEW!)' : ''), cx + cw / 2, cy + 42);

    // Art badge
    drawEndingBadgeArt(e.art, cx + cw / 2, cy + 118, 54, e.color);

    // Ending title wrapped to 2 lines max
    var fs = view.portrait ? 32 : 36;
    ctx.font = '900 ' + fs + 'px "Trebuchet MS","Segoe UI",sans-serif';
    var tl = wrapText(e.title, cw - 80);
    while (tl.length > 2 && fs > 26) { fs -= 1; ctx.font = '900 ' + fs + 'px "Trebuchet MS","Segoe UI",sans-serif'; tl = wrapText(e.title, cw - 80); }
    ctx.fillStyle = '#4A2E1B';
    for (var i = 0; i < Math.min(2, tl.length); i++) ctx.fillText(tl[i], cx + cw / 2, cy + 204 + i * (fs + 6));

    var roastY = cy + (tl.length > 1 ? 278 : 246);
    ctx.fillStyle = '#6B4226'; ctx.font = '700 21px "Trebuchet MS",sans-serif';
    var rl = wrapText(e.roast, cw - 90);
    for (var r = 0; r < rl.length && r < 2; r++) ctx.fillText(rl[r], cx + cw / 2, roastY + r * 28);

    // Spin-o-meter stars
    var stars = spinStars();
    var sy = roastY + 62;
    ctx.fillStyle = '#8A5A2B'; ctx.font = '800 18px "Trebuchet MS",sans-serif';
    ctx.fillText('CORPORATE SPIN-O-METER', cx + cw / 2, sy);
    for (var s = 0; s < 5; s++) {
      ctx.fillStyle = s < stars ? '#FFC107' : '#E5D9C8';
      drawStar(cx + cw / 2 + (s - 2) * 42, sy + 34, 5, 17, 8, 0); ctx.fill();
    }

    // Quotes highlight strip (compact 2 lines on desktop)
    var qy = sy + 68;
    ctx.fillStyle = '#F7ECDC'; rr(cx + 36, qy, cw - 72, view.portrait ? 120 : 92, 16); ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8A5A2B'; ctx.font = '800 15px "Trebuchet MS",sans-serif';
    ctx.fillText('HIGHLIGHTS FROM THIS BRIEFING:', cx + 54, qy + 25);
    ctx.fillStyle = '#4A2E1B'; ctx.font = 'italic 600 17px "Trebuchet MS",sans-serif';
    var picks = [];
    if (G.roundQuotes.length) {
      picks.push(G.roundQuotes[0]);
      if (G.roundQuotes.length >= 4) picks.push(G.roundQuotes[Math.floor(G.roundQuotes.length / 2)]);
      if (G.roundQuotes.length >= 3) picks.push(G.roundQuotes[G.roundQuotes.length - 1]);
    }
    for (var q = 0; q < Math.min(3, picks.length); q++) {
      var qt = QUOTES[picks[q]].t;
      if (qt.length > 58) qt = qt.slice(0, 56) + '…';
      ctx.fillText('0' + (q + 1) + '  “' + qt + '”', cx + 54, qy + 49 + q * 21);
    }

    // Ending collection dots
    ctx.textAlign = 'center';
    var cnt = save.endings.filter(Boolean).length;
    ctx.fillStyle = '#6B4226'; ctx.font = '800 18px "Trebuchet MS",sans-serif';
    var endY = qy + (view.portrait ? 152 : 124);
    ctx.fillText('Endings Unlocked: ' + cnt + ' / 8', cx + cw / 2, endY);
    for (var d = 0; d < 8; d++) {
      ctx.fillStyle = save.endings[d] ? ENDINGS[d].color : '#E5D9C8';
      ctx.beginPath(); ctx.arc(cx + cw / 2 + (d - 3.5) * 36, endY + 28, 12, 0, Math.PI * 2); ctx.fill();
    }

    var by = view.portrait ? (endY + 64) : (endY + 52);
    addButton('another', cx + 48, by, cw - 96, 86, 'Make Another Pie', { kind: 'green', fontSize: 31 });
  }

  function drawPausedOverlay() {
    ctx.fillStyle = 'rgba(55,32,12,0.48)'; ctx.fillRect(0, 0, view.LW, view.LH);
    var cw = view.portrait ? view.LW - 60 : 660, ch = 470, cx = (view.LW - cw) / 2, cy = (view.LH - ch) / 2;
    ctx.fillStyle = '#FFFBF2'; rr(cx, cy, cw, ch, 32); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#5B3A1E'; ctx.font = '900 50px "Trebuchet MS",sans-serif';
    ctx.fillText('Meeting Paused', cx + cw / 2, cy + 96);
    addButton('resume', cx + 70, cy + 134, cw - 140, 86, 'Resume', { kind: 'green', fontSize: 29 });
    addButton('restart', cx + 70, cy + 236, cw - 140, 80, 'Fresh Pie', { kind: 'outline', fontSize: 26 });
    addButton('home', cx + 70, cy + 332, cw - 140, 76, 'Clock Out (Menu)', { kind: 'outline', fontSize: 25 });
  }

  function render() {
    ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
    ctx.save();
    if (G.shake > 0 && !isFrozen()) {
      ctx.translate(Math.sin(G.animTime * 92) * G.shake, Math.cos(G.animTime * 104) * G.shake * 0.8);
    }
    var t = G.animTime;
    L.buttons.length = 0;
    if (G.screen === 'menu') {
      drawOfficeBackground(t);
      drawMenuOverlay(t);
    } else {
      drawPlayScene(t);
      if (G.screen === 'ending') { L.buttons.length = 0; drawEndingOverlay(t); }
      else if (G.screen === 'paused') { L.buttons.length = 0; drawPausedOverlay(); }
    }
    var icons = iconSpecs(G.screen === 'play' || G.screen === 'ending' || G.screen === 'paused');
    for (var i = 0; i < icons.length; i++) {
      L.buttons.push(icons[i]);
      drawIconBtn(icons[i]);
    }
    for (var j = 0; j < L.buttons.length; j++) {
      var b = L.buttons[j];
      if (!b.opts || !b.opts.icon) drawButton(b, t);
    }
    if (G.toast) {
      var tw = view.portrait ? view.LW - 56 : Math.min(510, L.bubbleX - (L.statX + L.statW) - 30);
      var tx = view.portrait ? (view.LW - tw) / 2 : L.statX + L.statW + 15 + (L.bubbleX - (L.statX + L.statW) - 30 - tw) / 2;
      ctx.fillStyle = 'rgba(60,34,18,0.90)'; rr(tx, view.portrait ? 338 : 104, tw, 50, 25); ctx.fill();
      ctx.fillStyle = '#FFF6DF'; ctx.font = '700 20px "Trebuchet MS",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(G.toast, tx + tw / 2, (view.portrait ? 338 : 104) + 26);
    }
    ctx.restore();

    if (G.blurPaused) {
      L.buttons.length = 0;
      ctx.fillStyle = 'rgba(50,28,12,0.58)'; ctx.fillRect(0, 0, view.LW, view.LH);
      var bw = view.portrait ? view.LW - 56 : 720, bx = (view.LW - bw) / 2, by = view.LH / 2 - 105;
      ctx.fillStyle = '#FFFBF2'; rr(bx, by, bw, 210, 28); ctx.fill();
      ctx.fillStyle = '#5B3A1E'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 44px "Trebuchet MS",sans-serif'; ctx.fillText('Paused', view.LW / 2, by + 72);
      ctx.font = '700 23px "Trebuchet MS",sans-serif'; ctx.fillStyle = '#8A5A2B';
      ctx.fillText('Paused — Tap to Continue / Press Space', view.LW / 2, by + 140);
    }
  }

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
  G.quoteIdx = 1;
  render();
  requestAnimationFrame(frame);

  window.__game = {
    QUOTES: QUOTES.map(function (q) { return q.t; }),
    ENDINGS: ENDINGS.map(function (e) { return e.title; }),
    state: function () {
      return {
        screen: G.blurPaused ? 'blurPaused' : G.screen,
        rawScreen: G.screen,
        stage: G.stage,
        sizeLabel: SIZES[G.stage],
        truthfulness: TRUTH[G.stage],
        quote: G.quoteIdx >= 0 ? QUOTES[G.quoteIdx].t : '',
        quoteCount: QUOTES.length,
        endingId: G.endingId,
        endingTitle: G.endingId >= 0 ? ENDINGS[G.endingId].title : null,
        endingsCount: save.endings.filter(Boolean).length,
        endings: save.endings.slice(),
        totalPies: save.totalPies,
        pokeCount: G.pokeCount,
        bursting: G.bursting,
        adPauseCount: G.adPauseCount,
        adPaused: isAdPaused(),
        blurPaused: G.blurPaused,
        externalPause: G.externalPause,
        frozen: isFrozen(),
        audioMuted: isAudioMuted(),
        musicAudible: musicAudible(),
        sfxAudible: sfxAudible(),
        musicOn: save.musicOn,
        sfxOn: save.sfxOn,
        toast: G.toast,
        buttons: L.buttons.filter(function (b) { return b.w >= 20 && b.h >= 20; }).map(function (b) {
          var tl = toClient(b.x, b.y);
          return { id: b.id, label: b.label, x: tl.x, y: tl.y, w: b.w * view.scale, h: b.h * view.scale, logical: { x: b.x, y: b.y, w: b.w, h: b.h } };
        }),
        pie: (function () { var c = toClient(L.pieCX, L.pieCY); return { x: c.x, y: c.y, lx: L.pieCX, ly: L.pieCY, r: RADII[G.stage] * view.scale }; })(),
        viewport: { w: view.w, h: view.h, LW: view.LW, LH: view.LH, scale: view.scale, portrait: view.portrait, coreLeft: view.portrait ? 0 : toClient(L.safeLeft, 0).x, coreRight: view.portrait ? view.w : toClient(L.safeRight, 0).x },
        lastBreakStatus: window.__lastBreakStatus || null
      };
    },
    tapAt: function (x, y) { return handleLogicalTap(x, y); },
    poke: function () { return pokePie(); },
    tapButton: function (id) { return triggerButton(id); },
    toClient: toClient,
    setAdPaused: function (flag) { G.adPauseCount = flag ? G.adPauseCount + 1 : 0; updateAudioGains(); },
    resumeBlur: resumePlay,
    startForCapture: function () {
      captureMode = true;
      startRound();
      G.stage = 1;
      G.score = 0;
      G.quoteIdx = 4; // Exposure is great for your portfolio.
      G.roundQuotes = [0, 4, 2];
      for (var i = 0; i < 5; i++) save.endings[i] = false;
      save.endings[1] = true; save.endings[3] = true;
      update(1 / 30);
      render();
    },
    maxOutForCapture: function () {
      G.stage = 5;
      G.quoteIdx = 10; G.roundQuotes.push(10, 18, 4);
      explodePie(false, 0);
    },
    grantRewardForCapture: function () { explodePie(false, 6); },
    advanceCapture: function (dt) { update(dt); render(); return canvas.toDataURL('image/png'); },
    renderNow: function () { render(); },
    canvasDataURL: function (type, q) { return canvas.toDataURL(type || 'image/png', q); }
  };
})();

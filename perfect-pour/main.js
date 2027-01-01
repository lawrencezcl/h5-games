/* Shared canvas, audio, storage and lifecycle runtime for overseas HTML5 games */
(function (global) {
  'use strict';
  var TAU = Math.PI * 2;
  var FONT = '"Trebuchet MS","Segoe UI",Arial,Helvetica,sans-serif';
  var memStore = {};

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function rr(ctx, x, y, w, h, r) {
    w = Math.max(1, w); h = Math.max(1, h);
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.2, Math.abs(rx)), Math.max(0.2, Math.abs(ry)), 0, 0, TAU);
  }
  function hexA(hex, a) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2);
    var n = parseInt(h, 16);
    if (!isFinite(n)) return 'rgba(0,0,0,' + a + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function font(weight, size) { return weight + ' ' + Math.max(9, Math.round(size)) + 'px ' + FONT; }
  function text(ctx, str, x, y, size, color, align, weight, strokeColor, strokeW) {
    ctx.font = font(weight || 700, size);
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (strokeColor && strokeW) {
      ctx.strokeStyle = strokeColor; ctx.lineWidth = strokeW;
      ctx.strokeText(String(str), x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(String(str), x, y);
  }
  function fitText(ctx, str, x, y, maxW, size, color, align, weight, strokeColor, strokeW) {
    var s = Math.round(size);
    ctx.font = font(weight || 700, s);
    var w = ctx.measureText(String(str)).width;
    if (w > maxW && w > 0) s = Math.max(10, Math.floor(s * maxW / w));
    text(ctx, str, x, y, s, color, align, weight, strokeColor, strokeW);
    return s;
  }

  function loadLocal(key) {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(key) : null;
      if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') return o; }
    } catch (e) {}
    if (memStore[key]) return memStore[key];
    return {};
  }
  function saveLocal(key, obj) {
    memStore[key] = obj;
    try { if (global.localStorage) global.localStorage.setItem(key, JSON.stringify(obj)); } catch (e) {}
  }

  // WebAudio synth: melodic BGM loop + rich SFX + filtered-noise water/pour loop
  function createAudio() {
    var ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
    var musicOn = true, sfxOn = true, mutedAll = false, unlocked = false;
    var bgmTimer = null, bgmStep = 0, waterGain = null, waterFilter = null, waterOn = false;

    function ensure() {
      if (ctx) return true;
      try {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = mutedAll ? 0 : 0.9; master.connect(ctx.destination);
        musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 0.24 : 0; musicBus.connect(master);
        sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 0.75 : 0; sfxBus.connect(master);
        var len = Math.floor(ctx.sampleRate * 1.2);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        // continuous water stream loop (gain modulated)
        var ws = ctx.createBufferSource(); ws.buffer = noiseBuf; ws.loop = true;
        waterFilter = ctx.createBiquadFilter(); waterFilter.type = 'bandpass'; waterFilter.frequency.value = 900; waterFilter.Q.value = 0.8;
        waterGain = ctx.createGain(); waterGain.gain.value = 0;
        ws.connect(waterFilter); waterFilter.connect(waterGain); waterGain.connect(sfxBus);
        ws.start();
        return true;
      } catch (e) { return false; }
    }
    function unlock() {
      if (!ensure()) return;
      unlocked = true;
      if (ctx.state === 'suspended') { try { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
      startBgm();
    }
    function applyGains() {
      if (!ctx || !master) return;
      try {
        var now = ctx.currentTime;
        master.gain.setTargetAtTime(mutedAll ? 0 : 0.9, now, 0.02);
        musicBus.gain.setTargetAtTime(musicOn ? 0.24 : 0, now, 0.03);
        sfxBus.gain.setTargetAtTime(sfxOn ? 0.75 : 0, now, 0.02);
        if (mutedAll || !sfxOn) setWaterLevel(0);
      } catch (e) {}
    }
    var CHORDS = [
      [261.63, 329.63, 392.00, 493.88],
      [220.00, 261.63, 329.63, 392.00],
      [174.61, 220.00, 261.63, 349.23],
      [196.00, 246.94, 293.66, 392.00]
    ];
    var MELODY = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 523.25, 587.33, 659.25, 783.99, 987.77, 880.0, 783.99, 659.25, 587.33];
    function pluck(freq, t0, dur, vol, type, dest) {
      if (!ctx) return;
      try {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(dest || sfxBus);
        o.start(t0); o.stop(t0 + dur + 0.03);
      } catch (e) {}
    }
    function startBgm() {
      if (bgmTimer || !ctx) return;
      bgmTimer = setInterval(function () {
        if (!ctx || mutedAll || !musicOn || ctx.state !== 'running') return;
        try {
          var t0 = ctx.currentTime + 0.03;
          var bar = Math.floor(bgmStep / 4) % CHORDS.length;
          var ch = CHORDS[bar];
          if (bgmStep % 4 === 0) {
            pluck(ch[0] / 2, t0, 0.9, 0.22, 'triangle', musicBus);
            for (var c = 1; c < 4; c++) pluck(ch[c], t0 + 0.02 * c, 1.1, 0.075, 'sine', musicBus);
          }
          var m = MELODY[bgmStep % MELODY.length];
          if (bgmStep % 2 === 0 || bgmStep % 8 === 5) pluck(m, t0 + 0.01, 0.32, 0.11, 'triangle', musicBus);
          bgmStep = (bgmStep + 1) % 64;
        } catch (e) {}
      }, 275);
    }
    function noiseBurst(freq, q, dur, vol, delay) {
      if (!ctx || !noiseBuf || mutedAll || !sfxOn) return;
      try {
        var t0 = ctx.currentTime + (delay || 0);
        var s = ctx.createBufferSource(); s.buffer = noiseBuf;
        var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        s.connect(f); f.connect(g); g.connect(sfxBus);
        s.start(t0); s.stop(t0 + dur + 0.02);
      } catch (e) {}
    }
    function tone(f0, f1, dur, vol, type, delay) {
      if (!ctx || mutedAll || !sfxOn) return;
      try {
        var t0 = ctx.currentTime + (delay || 0);
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(f0, t0);
        if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(vol, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(sfxBus);
        o.start(t0); o.stop(t0 + dur + 0.02);
      } catch (e) {}
    }
    function setWaterLevel(v) {
      if (!ctx || !waterGain) return;
      try { waterGain.gain.setTargetAtTime(mutedAll || !sfxOn ? 0 : clamp(v, 0, 1) * 0.22, ctx.currentTime, 0.04); } catch (e) {}
    }
    return {
      unlock: unlock,
      isUnlocked: function () { return unlocked; },
      setPrefs: function (m, s) { musicOn = m !== false; sfxOn = s !== false; applyGains(); },
      getPrefs: function () { return { musicOn: musicOn, sfxOn: sfxOn, mutedAll: mutedAll }; },
      setMutedAll: function (m) { mutedAll = !!m; applyGains(); },
      toggleMusic: function () { unlock(); musicOn = !musicOn; applyGains(); return musicOn; },
      toggleSfx: function () { unlock(); sfxOn = !sfxOn; applyGains(); return sfxOn; },
      setWaterLevel: setWaterLevel,
      click: function () { unlock(); tone(720, 980, 0.06, 0.12, 'triangle', 0); },
      crunch: function (special) {
        unlock();
        noiseBurst(3600, 0.85, 0.085, 0.42, 0);
        noiseBurst(1750, 1.2, 0.07, 0.25, 0.028);
        tone(2300, 980, 0.065, 0.14, 'sine', 0);
        tone(920, 480, 0.05, 0.09, 'triangle', 0.005);
        if (special) { tone(1568, 1568, 0.24, 0.08, 'sine', 0.05); tone(2093, 2093, 0.28, 0.07, 'sine', 0.11); }
      },
      chime: function (tier) {
        unlock();
        var notes = tier === 0 ? [784, 988, 1175, 1568] : tier === 1 ? [659, 784, 988] : tier === 2 ? [523, 659] : [392, 330];
        for (var i = 0; i < notes.length; i++) tone(notes[i], notes[i], 0.28, 0.12, 'triangle', i * 0.075);
      },
      finish: function () {
        unlock();
        var ns = [784, 988, 1175, 1568]; for (var i = 0; i < ns.length; i++) tone(ns[i], ns[i], 0.36, 0.12, 'triangle', i * 0.09);
      },
      closeValve: function () { unlock(); tone(520, 260, 0.11, 0.14, 'triangle', 0); noiseBurst(1400, 1.5, 0.06, 0.15, 0); }
    };
  }

  function rectsOverlap(a, b, pad) {
    pad = pad || 0;
    return a.x < b.x + b.w + pad && a.x + a.w > b.x - pad && a.y < b.y + b.h + pad && a.y + a.h > b.y - pad;
  }

  // Main runtime bootstrap; gameDef supplies layout/update/render/onTap/onKey/menu actions
  global.__SHARED_UI = { rr: rr, ell: ell, hexA: hexA, text: text, fitText: fitText, font: font, clamp: clamp, lerp: lerp, TAU: TAU, rectsOverlap: rectsOverlap };

  function run(def, Platform) {
    var canvas = document.getElementById('stage');
    var ctx = canvas.getContext('2d');
    var audio = createAudio();
    var saveKey = def.saveKey;
    var saved = loadLocal(saveKey);
    var prefs = { musicOn: saved.musicOn !== false, sfxOn: saved.sfxOn !== false };
    audio.setPrefs(prefs.musicOn, prefs.sfxOn);

    var env = {
      vw: 1, vh: 1, dpr: 1, time: 0,
      landscape: true,
      stage: { x: 0, y: 0, w: 1, h: 1 },
      audio: audio,
      buttons: [],
      pressedId: null,
      hover: null,
      Platform: Platform,
      save: function (obj) {
        try { obj.musicOn = prefs.musicOn; obj.sfxOn = prefs.sfxOn; } catch (e) {}
        saveLocal(saveKey, obj);
        if (Platform && Platform.cloudSave) Platform.cloudSave(obj);
      },
      loadSaved: function () { return loadLocal(saveKey); },
      drawButton: function (b) { drawCommonButton(b, b.style || {}); },
      toastText: '', toastT: 0,
      toast: function (msg, dur) { env.toastText = String(msg); env.toastT = dur || 2.2; },
      adPauseCount: 0,
      blurPaused: false,
      manualPaused: false,
      pauseReason: '',
      isFrozen: function () { return env.adPauseCount > 0 || env.blurPaused || env.manualPaused; },
      openManualPause: function () {
        if (env.isFrozen()) return;
        env.manualPaused = true; env.pauseReason = 'manual';
        applyAudioMute();
        audio.click();
      }
    };

    function applyAudioMute() {
      audio.setMutedAll(env.adPauseCount > 0 || env.blurPaused || env.manualPaused);
      if (env.isFrozen()) audio.setWaterLevel(0);
    }

    var adSafetyTimer = null;
    function setAdPaused(on) {
      if (on) {
        env.adPauseCount = Math.min(10, env.adPauseCount + 1);
        applyAudioMute();
        if (adSafetyTimer) clearTimeout(adSafetyTimer);
        adSafetyTimer = setTimeout(function () {
          env.adPauseCount = 0; applyAudioMute();
        }, 90000);
      } else {
        env.adPauseCount = 0;
        if (adSafetyTimer) { clearTimeout(adSafetyTimer); adSafetyTimer = null; }
        applyAudioMute();
      }
    }
    env.setAdPaused = setAdPaused;

    Platform.audioMute = function (m) { audio.setMutedAll(!!m); };
    Platform.audioPrefs = prefs;
    Platform.saveAudioPrefs = function () {
      prefs.musicOn = audio.getPrefs().musicOn; prefs.sfxOn = audio.getPrefs().sfxOn;
      var s = env.loadSaved(); s.musicOn = prefs.musicOn; s.sfxOn = prefs.sfxOn; saveLocal(saveKey, s);
    };

    function layout() {
      var vw = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
      var vh = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 720);
      var dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      canvas.width = Math.round(vw * dpr); canvas.height = Math.round(vh * dpr);
      canvas.style.width = vw + 'px'; canvas.style.height = vh + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      env.vw = vw; env.vh = vh; env.dpr = dpr;
      env.landscape = (vw / vh) >= 1.2;
      if (env.landscape) {
        var sw = Math.min(vw, vh * 4 / 3);
        env.stage = { x: (vw - sw) / 2, y: 0, w: sw, h: vh };
      } else {
        env.stage = { x: 0, y: 0, w: vw, h: vh };
      }
      if (def.onLayout) def.onLayout(env);
    }

    function drawChromeButtons() {
      var st = env.stage;
      var size = 46;
      var right = st.x + st.w - 14;
      var y = 10;
      // Pause button
      env.buttons.push({ id: 'pause', x: right - size, y: y, w: size, h: size, label: 'Pause', action: function () { env.openManualPause(); } });
      drawIconButton(ctx, right - size, y, size, 'pause', false);
      right -= size + 8;
      env.buttons.push({ id: 'sfx', x: right - size, y: y, w: size, h: size, label: 'Sound', action: function () { audio.toggleSfx(); Platform.saveAudioPrefs(); audio.click(); } });
      drawIconButton(ctx, right - size, y, size, 'sfx', prefs.sfxOn !== false && audio.getPrefs().sfxOn);
      right -= size + 8;
      env.buttons.push({ id: 'music', x: right - size, y: y, w: size, h: size, label: 'Music', action: function () { audio.toggleMusic(); Platform.saveAudioPrefs(); audio.click(); } });
      drawIconButton(ctx, right - size, y, size, 'music', audio.getPrefs().musicOn);
      prefs.musicOn = audio.getPrefs().musicOn; prefs.sfxOn = audio.getPrefs().sfxOn;
    }

    function drawIconButton(c, x, y, s, kind, active) {
      rr(c, x, y + 3, s, s, 13); c.fillStyle = 'rgba(40,30,20,0.16)'; c.fill();
      rr(c, x, y, s, s, 13); c.fillStyle = active ? 'rgba(255,255,255,0.94)' : 'rgba(245,240,234,0.88)'; c.fill();
      c.strokeStyle = active ? 'rgba(70,90,110,0.35)' : 'rgba(120,120,120,0.4)'; c.lineWidth = 2; c.stroke();
      var cx = x + s / 2, cy = y + s / 2;
      c.save();
      if (kind === 'music') {
        c.strokeStyle = active ? '#E8456E' : '#9A948E'; c.fillStyle = c.strokeStyle; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx + 7, cy - 11); c.lineTo(cx + 7, cy + 6); c.stroke();
        c.beginPath(); c.moveTo(cx - 3, cy - 8); c.lineTo(cx + 7, cy - 11); c.lineTo(cx + 7, cy - 4); c.lineTo(cx - 3, cy - 1); c.closePath(); c.fill();
        ell(c, cx - 6, cy + 7, 5.5, 4.2); c.fill();
      } else if (kind === 'sfx') {
        c.fillStyle = active ? '#2694D8' : '#9A948E';
        c.beginPath(); c.moveTo(cx - 11, cy - 5); c.lineTo(cx - 5, cy - 5); c.lineTo(cx + 2, cy - 11); c.lineTo(cx + 2, cy + 11); c.lineTo(cx - 5, cy + 5); c.lineTo(cx - 11, cy + 5); c.closePath(); c.fill();
        c.strokeStyle = c.fillStyle; c.lineWidth = 2.4; c.lineCap = 'round';
        c.beginPath(); c.arc(cx + 3, cy, 7, -0.8, 0.8); c.stroke();
        c.beginPath(); c.arc(cx + 3, cy, 11, -0.75, 0.75); c.stroke();
      } else if (kind === 'pause') {
        c.fillStyle = '#5B6B7C';
        rr(c, cx - 8, cy - 9, 5.5, 18, 2); c.fill();
        rr(c, cx + 2.5, cy - 9, 5.5, 18, 2); c.fill();
      } else if (kind === 'home') {
        c.fillStyle = '#5B6B7C';
        c.beginPath(); c.moveTo(cx - 12, cy); c.lineTo(cx, cy - 11); c.lineTo(cx + 12, cy); c.closePath(); c.fill();
        rr(c, cx - 8, cy - 1, 16, 11, 2); c.fill();
      }
      if (!active && (kind === 'music' || kind === 'sfx')) {
        c.strokeStyle = '#E04444'; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(cx - 11, cy - 11); c.lineTo(cx + 11, cy + 11); c.stroke();
      }
      c.restore();
    }

    function drawCommonButton(b, style) {
      style = style || {};
      var isPressed = env.pressedId === b.id;
      var dis = b.disabled;
      env.buttons.push(b);
      var x = b.x, y = b.y, w = b.w, h = b.h, r = Math.min(22, h * 0.36);
      ctx.save();
      if (isPressed && !dis) { ctx.translate(x + w / 2, y + h / 2); ctx.scale(0.96, 0.96); ctx.translate(-(x + w / 2), -(y + h / 2)); }
      var bg = dis ? '#D8D2CA' : (b.bg || style.bg || '#FFFFFF');
      var bg2 = dis ? '#CFC8C0' : (b.bg2 || style.bg2 || '#F4ECE2');
      var fg = dis ? '#8C857D' : (b.fg || style.fg || '#4B3022');
      var border = dis ? '#BFB8B0' : (b.border || style.border || 'rgba(120,80,50,0.28)');
      rr(ctx, x, y + 5, w, h, r); ctx.fillStyle = dis ? 'rgba(0,0,0,0.12)' : (b.shadow || style.shadow || 'rgba(60,35,20,0.22)'); ctx.fill();
      var g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, bg); g.addColorStop(1, bg2);
      rr(ctx, x, y, w, h, r); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = b.lineW || 2.5; ctx.strokeStyle = border; ctx.stroke();
      ctx.save(); rr(ctx, x + 4, y + 3, w - 8, Math.max(4, h * 0.22), r * 0.5); ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fillRect(x, y, w, h * 0.25); ctx.restore();
      if (b.sub) {
        fitText(ctx, b.label, x + w / 2, y + h * 0.36, w - 18, b.fontSize || 21, fg, 'center', 900);
        fitText(ctx, b.sub, x + w / 2, y + h * 0.74, w - 18, (b.fontSize || 21) * 0.64, b.subColor || fg, 'center', 700);
      } else {
        fitText(ctx, b.label, x + w / 2, y + h / 2 + 1, w - 18, b.fontSize || 21, fg, 'center', 900);
      }
      ctx.restore();
    }

    function drawTopChrome() {
      drawChromeButtons();
      // Home button top-left when playing (not on menu)
      if (def.showHome && def.showHome(env)) {
        var st = env.stage;
        env.buttons.push({ id: 'home', x: st.x + 14, y: 10, w: 46, h: 46, label: 'Menu', action: function () { def.goHome(env); } });
        drawIconButton(ctx, st.x + 14, 10, 46, 'home', true);
      }
    }

    function drawPauseOverlay() {
      var isBlur = env.blurPaused;
      ctx.save();
      ctx.fillStyle = 'rgba(24,28,38,0.58)';
      ctx.fillRect(0, 0, env.vw, env.vh);
      var w = Math.min(env.vw - 40, 460), h = 220, x = (env.vw - w) / 2, y = (env.vh - h) / 2;
      rr(ctx, x, y, w, h, 26); ctx.fillStyle = '#FFFBF4'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(90,70,50,0.25)'; ctx.stroke();
      text(ctx, 'Paused', env.vw / 2, y + 56, 38, '#2E3542', 'center', 900);
      text(ctx, isBlur ? 'Tap to Continue or press Space' : 'Game is paused. Take a breath!', env.vw / 2, y + 102, 20, '#5B6575', 'center', 700);
      env.buttons.length = 0;
      drawCommonButton({ id: 'resume', x: x + 60, y: y + 136, w: w - 120, h: 58, label: 'Resume', bg: '#38C98B', bg2: '#1FAE6D', fg: '#FFFFFF', border: '#12804F', action: function () { resumeFromOverlay(); } }, {});
      ctx.restore();
    }

    function drawToast() {
      if (env.toastT <= 0 || !env.toastText) return;
      var a = clamp(env.toastT / 0.35, 0, 1);
      ctx.save(); ctx.globalAlpha = a;
      ctx.font = font(800, 19);
      var tw = Math.min(env.vw - 32, ctx.measureText(env.toastText).width + 44);
      var x = (env.vw - tw) / 2, y = Math.round(env.landscape ? env.vh - 148 : env.vh * 0.58);
      rr(ctx, x, y, tw, 46, 23); ctx.fillStyle = 'rgba(34,38,48,0.88)'; ctx.fill();
      text(ctx, env.toastText, env.vw / 2, y + 24, 19, '#FFFFFF', 'center', 800);
      ctx.restore();
    }

    function resumeFromOverlay() {
      if (env.adPauseCount > 0) return;
      env.blurPaused = false; env.manualPaused = false;
      audio.unlock(); applyAudioMute();
      audio.click();
      lastTs = 0;
    }

    function loseFocus() {
      if (env.adPauseCount > 0) { applyAudioMute(); audio.setWaterLevel(0); return; }
      env.blurPaused = true;
      audio.setWaterLevel(0);
      applyAudioMute();
    }

    window.addEventListener('blur', loseFocus);
    document.addEventListener('visibilitychange', function () { if (document.hidden) loseFocus(); });
    window.addEventListener('resize', function () { layout(); renderNow(); });
    document.addEventListener('pointerdown', function () { audio.unlock(); }, { passive: true });
    window.addEventListener('keydown', function (e) { audio.unlock(); });

    function pointerPos(e) { return { x: e.clientX, y: e.clientY }; }
    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      audio.unlock();
      var p = pointerPos(e);
      if (env.blurPaused || env.manualPaused) { env.pressedId = 'resume'; return; }
      if (env.adPauseCount > 0) return;
      var b = findButton(p.x, p.y);
      env.pressedId = b ? b.id : null;
      if (!b && def.onPress) def.onPress(p.x, p.y, env);
    }, { passive: false });
    canvas.addEventListener('pointermove', function (e) {
      var p = pointerPos(e);
      var b = findButton(p.x, p.y);
      canvas.style.cursor = b && !b.disabled ? 'pointer' : 'default';
    });
    canvas.addEventListener('pointerup', function (e) {
      e.preventDefault();
      var p = pointerPos(e);
      var pid = env.pressedId; env.pressedId = null;
      if (env.blurPaused || env.manualPaused) { if (pid) resumeFromOverlay(); return; }
      if (env.adPauseCount > 0) return;
      var b = findButton(p.x, p.y);
      if (b && !b.disabled) {
        audio.unlock();
        b.action(env);
        renderNow();
      } else if (!b && pid === null && def.onTap) {
        audio.unlock();
        def.onTap(p.x, p.y, env);
        renderNow();
      }
    }, { passive: false });
    canvas.addEventListener('pointercancel', function () { env.pressedId = null; });

    function findButton(x, y) {
      for (var i = env.buttons.length - 1; i >= 0; i--) {
        var b = env.buttons[i];
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
      }
      return null;
    }

    window.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('keydown', function (e) {
      if (e.code === 'Space') e.preventDefault();
      if (env.blurPaused || env.manualPaused) {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') resumeFromOverlay();
        return;
      }
      if (env.adPauseCount > 0) return;
      if (e.code === 'KeyM') {
        var m = audio.getPrefs().musicOn, s = audio.getPrefs().sfxOn;
        var next = !(m || s);
        audio.setPrefs(next, next); Platform.saveAudioPrefs();
        return;
      }
      if (e.code === 'Escape') { env.openManualPause(); return; }
      audio.unlock();
      def.onKey(e.code, env, bHit);
    });
    function bHit(id) {
      renderNow();
      for (var i = 0; i < env.buttons.length; i++) if (env.buttons[i].id === id && !env.buttons[i].disabled) { env.buttons[i].action(env); renderNow(); return true; }
      return false;
    }

    layout();
    if (Platform.init) Platform.init(env);
    def.init(env);

    var rafId = null, lastTs = 0, captureMode = false;
    function renderNow() {
      env.buttons.length = 0;
      ctx.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
      ctx.clearRect(0, 0, env.vw, env.vh);
      def.render(ctx, env);
      drawTopChrome();
      if (def.renderOverlay) def.renderOverlay(ctx, env);
      if (env.isFrozen()) drawPauseOverlay();
      drawToast();
    }
    function frame(ts) {
      rafId = requestAnimationFrame(frame);
      if (captureMode) return;
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      if (!env.isFrozen()) {
        env.time += dt;
        if (env.toastT > 0) env.toastT = Math.max(0, env.toastT - dt);
        def.update(dt, env);
      }
      renderNow();
    }
    renderNow();
    rafId = requestAnimationFrame(frame);

    window.__GAME__ = {
      env: env,
      state: function () { return def.getState(env); },
      buttons: function () { renderNow(); return env.buttons.map(function (b) { return { id: b.id, label: b.label, x: b.x, y: b.y, w: b.w, h: b.h, disabled: !!b.disabled }; }); },
      clickButton: function (id) { renderNow(); var b = findButtonById(id); if (!b) return { ok: false, reason: 'not-found' }; if (b.disabled) return { ok: false, reason: 'disabled' }; b.action(env); renderNow(); return { ok: true }; },
      tap: function (x, y) {
        if (env.isFrozen()) { resumeFromOverlay(); return; }
        renderNow(); var b = findButton(x, y);
        if (b && !b.disabled) b.action(env); else if (def.onTap) def.onTap(x, y, env);
        renderNow();
      },
      step: function (dt) { env.time += dt; if (env.toastT > 0) env.toastT = Math.max(0, env.toastT - dt); def.update(dt, env); renderNow(); },
      setCaptureMode: function (on) { captureMode = !!on; },
      renderPromo: function (c, w, h, kind) { def.renderPromo(c, w, h, kind); },
      action: function (name, arg) { if (def.action) def.action(name, arg, env); renderNow(); return def.getState(env); },
      def: def
    };
    function findButtonById(id) { for (var i = 0; i < env.buttons.length; i++) if (env.buttons[i].id === id) return env.buttons[i]; return null; }

    }

  global.GC = { run: run, loadLocal: loadLocal, saveLocal: saveLocal, createAudio: createAudio };
})(window);

/* Clean standalone platform bridge (no ad SDK, local progress only) */
(function (global) {
  'use strict';
  global.GC_PLATFORM = {
    name: 'standalone',
    rewardsEnabled: false,
    interstitialsEnabled: false,
    init: function () {},
    cloudSave: function () {},
    interstitial: function (placement, label, onDone) { if (onDone) onDone(); },
    rewarded: function () { return false; },
    getDebug: function () { return { rewardsEnabled: false, interstitialsEnabled: false }; }
  };
})(window);

/* Perfect Pour - precision timing game (pure Canvas 2D, English UI, landscape + portrait adaptive) */
(function (global) {
  'use strict';
  var GC;
  var TAU = Math.PI * 2;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function round1(v) { return Math.round(v * 10) / 10; }

  var TIERS = [
    { name: 'Flawless!', color: '#C98A00', bg: '#FFF3C4', ring: '#F7B500' },
    { name: 'Steady Hand', color: '#0CA868', bg: '#DDF8EB', ring: '#12B76A' },
    { name: 'So Close!', color: '#1782C4', bg: '#DFF3FE', ring: '#2CA8E8' },
    { name: 'Off Target', color: '#E0432B', bg: '#FFE6DD', ring: '#F0522A' }
  ];
  function scoreForError(errMl) { return Math.max(0, Math.round(100 - Math.abs(errMl) * 4)); }
  function tierIndexForError(errMl) {
    var e = Math.abs(errMl);
    if (e <= 1.5) return 0;
    if (e <= 4) return 1;
    if (e <= 10) return 2;
    return 3;
  }
  function titleForAvg(avg) {
    if (avg <= 1.5) return { name: 'Human Measuring Cup', color: '#D99400', medal: 0 };
    if (avg <= 3.5) return { name: 'Rock Steady', color: '#0CA868', medal: 1 };
    if (avg <= 7) return { name: 'Slight Tremor', color: '#1899D6', medal: 2 };
    return { name: 'Freestyle Pourer', color: '#EE4B28', medal: 3 };
  }

  var MAX_SET = 5;
  var st = {
    scene: 'menu', phase: 'idle',
    cupIndex: 0, targetMl: 120, volume: 0, flowSpeed: 62,
    inertiaLeft: 0, inertiaTotal: 0, slosh: 0, sloshVel: 0,
    streamAlpha: 0, valveOpen: 0, valveAngle: 0, resultTime: 0,
    lastCup: null, cups: [], sessionTotal: 0, retriesLeft: 2,
    report: null, scorePop: 0, stampPop: 0,
    drops: [], confs: []
  };
  var save = { bestTotalScore: 0, bestAvgErr: null, setsPlayed: 0, perfectCups: 0 };

  function computeLayout(env) {
    var vw = env.vw, vh = env.vh, s = env.stage;
    var sx = s.x, sw = s.w, cx = sx + sw / 2;
    var wings = env.landscape && sx >= 150;
    var L = { cx: cx, sx: sx, sw: sw, wings: wings, landscape: env.landscape };

    if (!env.landscape) {
      L.mode = 'portrait';
      L.statusY = 82;
      L.faucetTop = 108; L.valveY = 142; L.valveR = 24; L.spoutTipY = 194;
      L.resultH = 104;
      L.cupTopY = L.spoutTipY + 8 + L.resultH + 10;
      L.histY = vh - 180; L.histH = 38;
      L.btnY = vh - 72; L.btnH = 56;
      L.btnSecY = vh - 134; L.btnSecH = 52;
      L.cupBottomY = L.histY - 12;
    } else if (wings) {
      L.mode = 'wings';
      L.statusY = 80;
      L.faucetTop = 102; L.valveY = 130; L.valveR = 25; L.spoutTipY = 182;
      L.resultH = 120;
      L.cupTopY = L.spoutTipY + 10 + L.resultH + 12;
      L.btnY = vh - 80; L.btnH = 58;
      L.cupBottomY = L.btnY - 22;
      L.rightPanel = { x: sx + sw + 10, y: 68, w: vw - (sx + sw) - 20 };
      L.leftPanel = { x: 10, y: 68, w: sx - 20 };
    } else {
      L.mode = 'strip';
      L.statusY = 76;
      L.faucetTop = 98; L.valveY = 124; L.valveR = 22; L.spoutTipY = 172;
      L.resultH = 100;
      L.cupTopY = L.spoutTipY + 8 + L.resultH + 10;
      L.btnY = vh - 68; L.btnH = 56;
      L.histY = L.btnY - 46; L.histH = 38;
      L.cupBottomY = L.histY - 12;
    }

    var cupH = L.cupBottomY - L.cupTopY;
    L.cupHalfW = clamp(Math.min(cupH * 0.42, sw * 0.18), 62, 124);
    var rimHalfW = L.cupHalfW, botHalfW = rimHalfW * 0.88, glassT = 10;
    L.cup = {
      cx: cx, topY: L.cupTopY, bottomY: L.cupBottomY, h: cupH,
      rimHalfW: rimHalfW, botHalfW: botHalfW, wall: glassT,
      innerBottomY: L.cupBottomY - 22, maxFillY: L.cupTopY + 22,
      innerHalfTop: rimHalfW - glassT, innerHalfBot: botHalfW - glassT
    };
    L.resultCard = { x: cx - Math.min(430, sw * 0.62) / 2, w: Math.min(430, sw * 0.62), y: L.spoutTipY + 8, h: L.resultH, cx: cx };
    // Buttons
    if (L.mode === 'portrait') {
      L.btnPrimary = { x: sx + 14, y: L.btnY, w: sw - 28, h: L.btnH };
      L.btnSecondary = { x: sx + 14, y: L.btnSecY, w: sw - 28, h: L.btnSecH };
    } else {
      L.btnPrimary = { x: cx - Math.min(420, sw * 0.56) / 2, y: L.btnY, w: Math.min(420, sw * 0.56), h: L.btnH };
      if (wings) {
        L.btnPrimary = { x: cx - sw * 0.40, y: L.btnY, w: sw * 0.38, h: L.btnH };
        L.btnSecondary = { x: cx + sw * 0.02, y: L.btnY, w: sw * 0.38, h: L.btnH };
      } else {
        L.btnSecondary = { x: cx + 10, y: L.btnY, w: sw * 0.46 - 10, h: L.btnH };
        L.btnPrimary = { x: cx - sw * 0.48, y: L.btnY, w: sw * 0.46 - 10, h: L.btnH };
      }
    }
    L.histPills = [];
    if (wings) {
      var rp = L.rightPanel;
      var cardH = Math.min(88, (vh - 120 - rp.y - 4 * 10) / 5);
      for (var i = 0; i < 5; i++) L.histPills.push({ x: rp.x, y: rp.y + 34 + i * (cardH + 10), w: rp.w, h: cardH });
    } else {
      var pw = (sw - 28 - 4 * 8) / 5;
      for (var j = 0; j < 5; j++) L.histPills.push({ x: sx + 14 + j * (pw + 8), y: L.histY, w: pw, h: L.histH });
    }
    return L;
  }

  function mlToY(L, ml) {
    return L.cup.innerBottomY - (clamp(ml, 0, 200) / 200) * (L.cup.innerBottomY - L.cup.maxFillY);
  }

  function syncWaterSound(env) {
    if (st.scene !== 'play') { env.audio.setWaterLevel(0); return; }
    env.audio.setWaterLevel(st.streamAlpha * st.valveOpen * 0.9);
  }

  function startCup(idx, keepTarget) {
    var prevTarget = st.targetMl, prevFlow = st.flowSpeed;
    st.phase = 'pouring'; st.cupIndex = idx;
    st.volume = 0;
    if (!keepTarget) {
      st.targetMl = 70 + Math.floor(Math.random() * 111); // 70..180 ml
      st.flowSpeed = (56 + Math.random() * 18) + idx * 4;
    } else {
      st.targetMl = prevTarget; st.flowSpeed = prevFlow;
    }
    st.inertiaLeft = 0; st.inertiaTotal = 0;
    st.slosh = 0; st.sloshVel = 0.7; st.resultTime = 0;
    st.lastCup = null; st.streamAlpha = 1; st.valveOpen = 1; st.stampPop = 0;
  }

  function newSet(env) {
    st.scene = 'play'; st.cups = []; st.sessionTotal = 0; st.report = null; st.retriesLeft = 2;
    st.confs.length = 0; st.drops.length = 0;
    startCup(0, false);
    syncWaterSound(env);
  }

  function lockResult(env, L) {
    var actual = round1(st.volume);
    var signedErr = actual - st.targetMl;
    var err = Math.abs(signedErr);
    var tier = tierIndexForError(err);
    var score = scoreForError(err);
    st.volume = actual;
    st.lastCup = { target: st.targetMl, volume: actual, err: round1(err), signedErr: round1(signedErr), score: score, tier: tier };
    st.cups.push(st.lastCup);
    st.sessionTotal += score;
    st.scorePop = 1; st.stampPop = 1;
    st.phase = 'result'; st.resultTime = 0;
    st.sloshVel += (Math.random() - 0.5) * 1.4;
    if (tier === 0) {
      save.perfectCups += 1;
      spawnConfetti(L.cup.cx, L.resultCard.y + L.resultCard.h * 0.5);
    }
    persistSave(env);
    env.audio.chime(tier);
    syncWaterSound(env);
  }

  function beginStop(byFull, env) {
    if (st.phase !== 'pouring') return;
    if (byFull || st.volume >= 200) {
      st.volume = 200; st.inertiaTotal = 0; st.inertiaLeft = 0;
    } else {
      st.inertiaTotal = 1.5 + Math.random() * 1.5;
      st.inertiaLeft = st.inertiaTotal;
    }
    st.phase = 'settling'; st.resultTime = 0;
    st.sloshVel += byFull ? 0.6 : 1.15;
    env.audio.closeValve();
  }

  function enterReport(env) {
    var n = st.cups.length || 1, sumErr = 0, bestErr = Infinity;
    for (var i = 0; i < st.cups.length; i++) { sumErr += st.cups[i].err; if (st.cups[i].err < bestErr) bestErr = st.cups[i].err; }
    var avg = round1(sumErr / n), total = st.sessionTotal;
    if (bestErr === Infinity) bestErr = 0;
    st.scene = 'report'; st.phase = 'report'; st.streamAlpha = 0;
    st.report = { avgErr: avg, bestErr: bestErr, totalScore: total, titleObj: titleForAvg(avg) };
    save.setsPlayed += 1;
    save.bestTotalScore = Math.max(save.bestTotalScore, total);
    save.bestAvgErr = (save.bestAvgErr === null || avg < save.bestAvgErr) ? avg : save.bestAvgErr;
    persistSave(env);
    syncWaterSound(env);
    env.audio.finish();
  }

  function nextStep(env) {
    if (st.scene !== 'play') return;
    if (st.phase === 'pouring') beginStop(false, env);
    else if (st.phase === 'result') {
      if (st.cupIndex < MAX_SET - 1) {
        env.Platform.interstitial('next', 'next-cup', function () { startCup(st.cupIndex + 1, false); env.audio.click(); });
      } else {
        env.Platform.interstitial('next', 'round-report', function () { enterReport(env); });
      }
    }
  }

  function doRewardRetry(env) {
    if (st.scene !== 'play' || st.phase !== 'result' || st.retriesLeft <= 0 || !st.lastCup) return;
    var last = st.lastCup;
    st.retriesLeft--;
    st.sessionTotal = Math.max(0, st.sessionTotal - last.score);
    st.cups.pop();
    startCup(st.cupIndex, true); // retry SAME cup with SAME target ml
    env.audio.click();
    env.toast('Retrying Cup ' + (st.cupIndex + 1) + ' — Target ' + st.targetMl + ' ml', 2.0);
  }

  function persistSave(env) {
    env.save({ bestTotalScore: save.bestTotalScore, bestAvgErr: save.bestAvgErr, setsPlayed: save.setsPlayed, perfectCups: save.perfectCups });
  }

  function spawnConfetti(cx, cy) {
    var palette = ['#FFD24A', '#FF5C8A', '#2EC8F5', '#46D68A', '#9B6BFF'];
    for (var i = 0; i < 70; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 2.6, sp = 280 + Math.random() * 520;
      st.confs.push({ x: cx + (Math.random() - 0.5) * 120, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12, color: palette[i % palette.length], life: 1.2 + Math.random() * 0.7, maxLife: 1.9, w: 8 + Math.random() * 6, h: 5 + Math.random() * 4 });
    }
  }

  function update(dt, env) {
    var L = computeLayout(env);
    st.scorePop = Math.max(0, st.scorePop - dt * 3);
    var valveTarget = (st.scene === 'play' && st.phase === 'pouring') ? 1 : 0;
    st.valveOpen += (valveTarget - st.valveOpen) * Math.min(1, dt * 14);
    if (Math.abs(valveTarget - st.valveOpen) < 0.002) st.valveOpen = valveTarget;
    st.valveAngle = -st.valveOpen * 0.62;

    var acc = -95 * st.slosh - 7.5 * st.sloshVel;
    st.sloshVel += acc * dt; st.slosh += st.sloshVel * dt;

    if (st.scene === 'play') {
      if (st.phase === 'pouring') {
        st.volume += st.flowSpeed * dt;
        st.streamAlpha = 1;
        if (st.volume > 1.2 && st.drops.length < 42) {
          st.drops.push({ x: L.cup.cx + (Math.random() - 0.5) * 20, y: mlToY(L, st.volume) - 4, vx: (Math.random() - 0.5) * 160, vy: -(60 + Math.random() * 130), r: 2 + Math.random() * 3, life: 0.36 + Math.random() * 0.2 });
        }
        if (st.volume >= 200) { st.volume = 200; beginStop(true, env); }
      } else if (st.phase === 'settling') {
        if (st.inertiaLeft > 0) {
          var rate = (st.inertiaTotal / 0.24) * (st.inertiaLeft / st.inertiaTotal + 0.25);
          var add = Math.min(st.inertiaLeft, rate * dt);
          st.volume = Math.min(200, st.volume + add);
          st.inertiaLeft -= add;
          st.streamAlpha = Math.max(0, st.inertiaLeft / Math.max(0.001, st.inertiaTotal));
          if (st.inertiaLeft <= 0.001 || st.volume >= 200) { st.inertiaLeft = 0; st.streamAlpha = 0; lockResult(env, L); }
        } else { st.streamAlpha = 0; lockResult(env, L); }
      } else {
        st.streamAlpha = 0;
        st.resultTime += dt;
      }
      syncWaterSound(env);
    }

    for (var j = st.drops.length - 1; j >= 0; j--) {
      var dp = st.drops[j]; dp.life -= dt; dp.vy += 900 * dt; dp.x += dp.vx * dt; dp.y += dp.vy * dt;
      if (dp.life <= 0) st.drops.splice(j, 1);
    }
    for (var k = st.confs.length - 1; k >= 0; k--) {
      var cf = st.confs[k]; cf.life -= dt; cf.vy += 620 * dt; cf.vx *= (1 - dt * 1.4); cf.x += cf.vx * dt; cf.y += cf.vy * dt; cf.rot += cf.vr * dt;
      if (cf.life <= 0) st.confs.splice(k, 1);
    }
  }

  function metalGrad(ctx, x0, x1) {
    var g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, '#8FA5B5'); g.addColorStop(0.2, '#D6E3EC'); g.addColorStop(0.5, '#F4F9FC'); g.addColorStop(0.8, '#C2D2DE'); g.addColorStop(1, '#8FA5B5');
    return g;
  }

  function drawBackground(ctx, env, L) {
    var vw = env.vw, vh = env.vh;
    var g = ctx.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, '#C6F0F8'); g.addColorStop(0.45, '#E6FBF5'); g.addColorStop(1, '#CEF2E7');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    // Lab tile grid full bleed
    ctx.strokeStyle = 'rgba(80,170,190,0.10)'; ctx.lineWidth = 1.5;
    for (var x = 0; x <= vw; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, vh); ctx.stroke(); }
    for (var y = 0; y <= vh; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(vw, y); ctx.stroke(); }
    // Countertop strip under glass inside stage + wings bench shelf
    var benchY = L.cup.bottomY + 2;
    ctx.fillStyle = 'rgba(104,176,186,0.16)';
    ctx.fillRect(0, benchY + 16, vw, Math.max(0, vh - benchY - 16));
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(0, benchY + 16, vw, 4);
    // soft decorative beakers in far corners on landscape wings
    if (env.landscape) {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (var i = 0; i < 6; i++) { GC.ell(ctx, (i * 233 + env.time * 12) % vw, 140 + (i * 97) % (vh - 200), 10 + (i % 3) * 6, 10 + (i % 3) * 6); ctx.fill(); }
    }
  }

  function drawFaucet(ctx, L, time) {
    var c = L.cx, vy = L.valveY, tipY = L.spoutTipY, s = L.valveR / 25;
    ctx.fillStyle = metalGrad(ctx, c - 22 * s, c + 22 * s);
    ctx.fillRect(c - 22 * s, L.faucetTop - 8, 44 * s, vy - L.faucetTop + 12);
    ctx.strokeStyle = 'rgba(90,120,140,0.4)'; ctx.lineWidth = 2;
    ctx.strokeRect(c - 22 * s, L.faucetTop - 8, 44 * s, vy - L.faucetTop + 12);
    // wall mount collar
    GC.rr(ctx, c - 34 * s, L.faucetTop - 8, 68 * s, 12 * s, 5); ctx.fillStyle = '#B8CBD8'; ctx.fill();

    GC.rr(ctx, c - 50 * s, vy - 28 * s, 100 * s, 56 * s, 24 * s);
    ctx.fillStyle = metalGrad(ctx, c - 50 * s, c + 50 * s); ctx.fill();
    ctx.strokeStyle = '#6F889B'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; GC.rr(ctx, c - 36 * s, vy - 19 * s, 52 * s, 9 * s, 4); ctx.fill();

    ctx.beginPath(); ctx.arc(c + 33 * s, vy - 11 * s, 6.5 * s, 0, TAU);
    ctx.fillStyle = st.valveOpen > 0.5 ? '#1FE0C5' : '#FF7B66'; ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2; ctx.stroke();

    // conical spout
    ctx.beginPath();
    ctx.moveTo(c - 23 * s, vy + 26 * s); ctx.lineTo(c + 23 * s, vy + 26 * s);
    ctx.lineTo(c + 11 * s, tipY); ctx.lineTo(c - 11 * s, tipY); ctx.closePath();
    ctx.fillStyle = metalGrad(ctx, c - 23 * s, c + 23 * s); ctx.fill();
    ctx.strokeStyle = '#6F889B'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = '#38515F'; GC.ell(ctx, c, tipY, 11 * s, 4 * s); ctx.fill();

    // rotating handle
    ctx.save(); ctx.translate(c, vy);
    ctx.save(); ctx.rotate(st.valveAngle);
    ctx.strokeStyle = '#4E6E82'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-58 * s, 0); ctx.lineTo(58 * s, 0); ctx.stroke();
    ctx.strokeStyle = '#E8F1F7'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(-54 * s, -1); ctx.lineTo(54 * s, -1); ctx.stroke();
    ctx.fillStyle = '#2BB9F0'; ctx.beginPath(); ctx.arc(-60 * s, 0, 9 * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#FFF'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#FF6B5B'; ctx.beginPath(); ctx.arc(60 * s, 0, 9 * s, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#F2F8FC'; ctx.beginPath(); ctx.arc(0, 0, 11 * s, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5E7C90'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.restore();

    // small status lamp pill above valve
    var lampTxt = st.phase === 'pouring' && st.scene === 'play' ? 'OPEN' : 'CLOSED';
    GC.rr(ctx, c - 32 * s, L.faucetTop + 4 * s, 64 * s, 19 * s, 9); ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.fill();
    GC.text(ctx, lampTxt, c, L.faucetTop + 14 * s, 11 * s, lampTxt === 'OPEN' ? '#0AA894' : '#D9533B', 'center', 900);
    void time;
  }

  function glassOuterPath(ctx, c) {
    ctx.beginPath();
    ctx.moveTo(c.cx - c.rimHalfW, c.topY);
    ctx.lineTo(c.cx - c.botHalfW, c.bottomY - 12);
    ctx.quadraticCurveTo(c.cx - c.botHalfW, c.bottomY + 2, c.cx - c.botHalfW + 14, c.bottomY + 2);
    ctx.lineTo(c.cx + c.botHalfW - 14, c.bottomY + 2);
    ctx.quadraticCurveTo(c.cx + c.botHalfW, c.bottomY + 2, c.cx + c.botHalfW, c.bottomY - 12);
    ctx.lineTo(c.cx + c.rimHalfW, c.topY); ctx.closePath();
  }
  function glassInnerPath(ctx, c) {
    ctx.beginPath();
    ctx.moveTo(c.cx - c.innerHalfTop, c.topY + 4);
    ctx.lineTo(c.cx - c.innerHalfBot, c.innerBottomY);
    ctx.lineTo(c.cx + c.innerHalfBot, c.innerBottomY);
    ctx.lineTo(c.cx + c.innerHalfTop, c.topY + 4); ctx.closePath();
  }

  function drawStream(ctx, L, time) {
    if (st.streamAlpha <= 0.01 || st.volume >= 200 || st.scene !== 'play') return;
    var c = L.cup, surfY = mlToY(L, st.volume), topY = L.spoutTipY + 2;
    if (surfY <= topY + 4) return;
    var alpha = st.streamAlpha;
    var wob = Math.sin(time * 26) * 1.8;
    var halfW = (6.5 + st.flowSpeed * 0.045) * (0.35 + 0.65 * st.valveOpen) * alpha + 2.5 * alpha;
    ctx.save(); ctx.globalAlpha = 0.88 * alpha; ctx.fillStyle = '#2CC8F4';
    ctx.beginPath();
    ctx.moveTo(c.cx - halfW * 0.82, topY); ctx.lineTo(c.cx + halfW * 0.82, topY);
    ctx.quadraticCurveTo(c.cx + halfW + wob, (topY + surfY) / 2, c.cx + halfW * 1.18, surfY);
    ctx.lineTo(c.cx - halfW * 1.18, surfY);
    ctx.quadraticCurveTo(c.cx - halfW + wob, (topY + surfY) / 2, c.cx - halfW * 0.82, topY);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(220,250,255,0.8)'; ctx.fillRect(c.cx - halfW * 0.38, topY, halfW * 0.42, surfY - topY);
    ctx.restore();

    ctx.fillStyle = '#5BDCF8';
    for (var i = 0; i < st.drops.length; i++) {
      var d = st.drops[i];
      if (d.y > c.topY && Math.abs(d.x - c.cx) > c.innerHalfTop - 4) continue;
      ctx.globalAlpha = Math.min(0.85, d.life * 2.4);
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGlass(ctx, L, time, volOverride, targetOverride) {
    var c = L.cup;
    var vol = volOverride !== undefined ? volOverride : st.volume;
    var tgt = targetOverride !== undefined ? targetOverride : st.targetMl;
    var surfY = mlToY(L, vol);

    ctx.fillStyle = 'rgba(255,255,255,0.72)'; GC.ell(ctx, c.cx, c.topY, c.rimHalfW, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(90,150,175,0.45)'; ctx.lineWidth = 3; ctx.stroke();

    ctx.save(); glassOuterPath(ctx, c);
    var gg = ctx.createLinearGradient(c.cx - c.rimHalfW, 0, c.cx + c.rimHalfW, 0);
    gg.addColorStop(0, 'rgba(255,255,255,0.45)'); gg.addColorStop(0.5, 'rgba(255,255,255,0.16)'); gg.addColorStop(1, 'rgba(210,240,250,0.35)');
    ctx.fillStyle = gg; ctx.fill(); ctx.restore();

    if (vol > 0.05) {
      ctx.save(); glassInnerPath(ctx, c); ctx.clip();
      var wg = ctx.createLinearGradient(0, surfY, 0, c.innerBottomY);
      wg.addColorStop(0, '#3FD6F8'); wg.addColorStop(0.5, '#1CB8EE'); wg.addColorStop(1, '#1395D8');
      ctx.fillStyle = wg;
      ctx.fillRect(c.cx - c.rimHalfW - 6, surfY, (c.rimHalfW + 6) * 2, c.innerBottomY + 16 - surfY);

      ctx.fillStyle = 'rgba(235,252,255,0.65)';
      for (var i = 0; i < 18; i++) {
        var span = Math.max(12, c.innerBottomY - surfY);
        var by = c.innerBottomY - ((time * (26 + (i % 5) * 11) + i * 37) % Math.max(14, span - 6)) - 3;
        if (by < surfY + 8) continue;
        var bx = c.cx + Math.sin(i * 2.7 + time * 2) * (c.innerHalfBot * 0.72);
        ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3) * 1.3, 0, TAU); ctx.fill();
      }

      ctx.save(); ctx.translate(c.cx, surfY); ctx.rotate(clamp(st.slosh, -0.12, 0.12));
      var frac = clamp((surfY - c.topY) / Math.max(1, c.innerBottomY - c.topY), 0, 1);
      var topW = c.innerHalfTop + (c.innerHalfBot - c.innerHalfTop) * frac;
      GC.ell(ctx, 0, 0, topW + 1, 12); ctx.fillStyle = '#74EBFD'; ctx.fill();
      GC.ell(ctx, 0, 1, topW * 0.88, 8); ctx.fillStyle = 'rgba(210,250,255,0.75)'; ctx.fill();
      ctx.restore();
      ctx.restore();
    }

    // Red target line
    var ty = mlToY(L, tgt);
    var pulse = 0.5 + 0.5 * Math.sin(time * 6.5);
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,64,72,' + (0.12 + 0.12 * pulse).toFixed(3) + ')'; ctx.lineWidth = 24;
    ctx.beginPath(); ctx.moveTo(c.cx - c.rimHalfW - 8, ty); ctx.lineTo(c.cx + c.rimHalfW + 8, ty); ctx.stroke();
    ctx.strokeStyle = '#FF2E3E'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(c.cx - c.rimHalfW - 10, ty); ctx.lineTo(c.cx + c.rimHalfW + 10, ty); ctx.stroke();
    ctx.strokeStyle = '#FFD6D9'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(c.cx - c.rimHalfW - 8, ty); ctx.lineTo(c.cx + c.rimHalfW + 8, ty); ctx.stroke();
    ctx.fillStyle = '#FF2E3E';
    for (var s = -1; s <= 1; s += 2) {
      ctx.beginPath(); ctx.moveTo(c.cx + s * (c.rimHalfW + 20), ty);
      ctx.lineTo(c.cx + s * (c.rimHalfW + 6), ty - 9); ctx.lineTo(c.cx + s * (c.rimHalfW + 6), ty + 9); ctx.closePath(); ctx.fill();
    }
    // Target callout pill placed outside right glass wall (never over water, stream, or ticks)
    var availRight = (L.sx + L.sw - 6) - (c.cx + c.rimHalfW + 22);
    var pillW = clamp(availRight - 6, 50, 118);
    var pillCx = c.cx + c.rimHalfW + 24 + pillW / 2;
    var twoLine = pillW < 78;
    var pillH = twoLine ? 40 : 28;
    ctx.strokeStyle = '#FF3B47'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(c.cx + c.rimHalfW + 20, ty); ctx.lineTo(pillCx - pillW / 2, ty); ctx.stroke();
    GC.rr(ctx, pillCx - pillW / 2, ty - pillH / 2, pillW, pillH, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.fill();
    ctx.strokeStyle = '#FF3B47'; ctx.lineWidth = 2; ctx.stroke();
    if (twoLine) {
      GC.text(ctx, 'Target', pillCx, ty - 9, 10, '#E52938', 'center', 800);
      GC.fitText(ctx, tgt + ' ml', pillCx, ty + 9, pillW - 6, 13, '#E52938', 'center', 900);
    } else {
      GC.fitText(ctx, 'Target ' + tgt + ' ml', pillCx, ty + 1, pillW - 10, 14, '#E52938', 'center', 900);
    }
    ctx.restore();

    // Graduations
    ctx.save();
    for (var m = 50; m <= 200; m += 50) {
      var yy = mlToY(L, m);
      var f2 = (yy - c.topY) / Math.max(1, c.innerBottomY - c.topY);
      var innerL = c.cx - (c.innerHalfTop + (c.innerHalfBot - c.innerHalfTop) * f2);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(innerL + 4, yy); ctx.lineTo(innerL + 24, yy); ctx.stroke();
      ctx.strokeStyle = '#2D6B84'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(innerL + 4, yy); ctx.lineTo(innerL + 24, yy); ctx.stroke();
      GC.text(ctx, String(m), innerL + 28, yy, 13, '#1F556B', 'left', 800, 'rgba(255,255,255,0.92)', 4);
    }
    ctx.restore();

    // Glass highlights & base
    ctx.fillStyle = 'rgba(255,255,255,0.42)'; GC.rr(ctx, c.cx - c.rimHalfW + 14, c.topY + 22, 14, Math.max(30, c.h - 68), 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; GC.rr(ctx, c.cx + c.rimHalfW - 28, c.topY + 32, 7, Math.max(20, c.h - 100), 4); ctx.fill();
    ctx.fillStyle = 'rgba(210,244,252,0.7)'; GC.rr(ctx, c.cx - c.botHalfW - 2, c.bottomY - 32, (c.botHalfW + 2) * 2, 22, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(c.cx - c.botHalfW, c.bottomY - 12); ctx.lineTo(c.cx + c.botHalfW, c.bottomY - 12); ctx.stroke();
    glassOuterPath(ctx, c); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 4; ctx.stroke();
    GC.ell(ctx, c.cx, c.topY, c.rimHalfW, 18); ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3.5; ctx.stroke();
    GC.ell(ctx, c.cx, c.topY, c.rimHalfW - 8, 13); ctx.strokeStyle = 'rgba(90,155,180,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  }

  function drawResultCard(ctx, L) {
    var c = st.lastCup;
    if (!c) return;
    var t = TIERS[c.tier], rc = L.resultCard, rr = GC.rr;
    var pop = 1 + st.stampPop * 0.06;
    ctx.save(); ctx.translate(rc.cx, rc.y + rc.h / 2); ctx.scale(pop, pop); ctx.translate(-rc.cx, -(rc.y + rc.h / 2));
    rr(ctx, rc.x, rc.y + 5, rc.w, rc.h, 22); ctx.fillStyle = 'rgba(30,80,100,0.16)'; ctx.fill();
    rr(ctx, rc.x, rc.y, rc.w, rc.h, 22); ctx.fillStyle = t.bg; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = t.ring; ctx.stroke();
    var compact = rc.h < 112;
    GC.fitText(ctx, t.name, rc.cx, rc.y + (compact ? 23 : 28), rc.w - 30, compact ? 24 : 28, t.color, 'center', 900);
    GC.fitText(ctx, 'Error: ' + c.err.toFixed(1) + ' ml', rc.cx, rc.y + rc.h * (compact ? 0.56 : 0.56), rc.w - 24, compact ? 25 : 30, '#1D3442', 'center', 900);
    GC.fitText(ctx, '+' + c.score + ' pts  ·  ' + c.volume.toFixed(1) + ' / ' + c.target + ' ml', rc.cx, rc.y + rc.h - (compact ? 18 : 24), rc.w - 26, compact ? 14 : 16, t.color, 'center', 800);
    ctx.restore();
  }

  function drawConfetti(ctx) {
    for (var i = 0; i < st.confs.length; i++) {
      var p = st.confs[i];
      ctx.save(); ctx.globalAlpha = clamp(p.life / 0.4, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
  }

  function drawHistory(ctx, L) {
    var rr = GC.rr;
    if (L.wings) {
      var rp = L.rightPanel;
      rr(ctx, rp.x - 6, rp.y - 10, rp.w + 12, 6 * 78 + 56, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.58)'; ctx.fill();
      GC.fitText(ctx, 'Round Cups', rp.x + rp.w / 2, rp.y + 8, rp.w, 14, '#22708C', 'center', 900);
    }
    for (var i = 0; i < 5; i++) {
      var b = L.histPills[i];
      var cup = st.cups[i];
      var isCur = st.scene === 'play' && st.cupIndex === i;
      ctx.save();
      rr(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = cup ? TIERS[cup.tier].bg : (isCur ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.55)'); ctx.fill();
      ctx.lineWidth = isCur ? 2.5 : 1.6; ctx.strokeStyle = cup ? TIERS[cup.tier].ring : (isCur ? '#2CA8E8' : 'rgba(80,150,175,0.3)'); ctx.stroke();
      if (L.wings) {
        GC.text(ctx, '#' + (i + 1), b.x + 22, b.y + b.h * 0.32, 14, '#2A6B84', 'center', 900);
        if (cup) {
          GC.fitText(ctx, cup.err.toFixed(1) + ' ml', b.x + b.w * 0.62, b.y + b.h * 0.3, b.w - 48, 13, TIERS[cup.tier].color, 'center', 900);
          GC.fitText(ctx, cup.score + ' pts', b.x + b.w / 2, b.y + b.h * 0.74, b.w - 20, 13, '#3E6172', 'center', 800);
        } else {
          GC.fitText(ctx, isCur ? (st.phase === 'pouring' ? 'Pouring...' : 'Ready') : '—', b.x + b.w * 0.58, b.y + b.h / 2, b.w - 44, 12, '#5E95A8', 'center', 700);
        }
      } else {
        GC.text(ctx, '#' + (i + 1), b.x + 18, b.y + b.h / 2, 12, '#2A6B84', 'center', 900);
        GC.fitText(ctx, cup ? (cup.err.toFixed(1) + 'ml') : (isCur ? 'Now' : '—'), b.x + b.w * 0.6, b.y + b.h / 2, b.w - 34, 12, cup ? TIERS[cup.tier].color : '#5E95A8', 'center', 800);
      }
      ctx.restore();
    }
  }

  function drawLeftStats(ctx, L, env) {
    if (!L.wings) return;
    var p = L.leftPanel, rr = GC.rr;
    rr(ctx, p.x - 2, p.y - 8, p.w + 4, 224, 18); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    GC.text(ctx, 'Best Score', p.x + p.w / 2, p.y + 14, 12, '#3E7C92', 'center', 800);
    GC.fitText(ctx, String(save.bestTotalScore), p.x + p.w / 2, p.y + 40, p.w - 10, 26, '#1583B8', 'center', 900);
    GC.text(ctx, 'Best Avg Err', p.x + p.w / 2, p.y + 78, 12, '#3E7C92', 'center', 800);
    GC.fitText(ctx, save.bestAvgErr !== null ? save.bestAvgErr.toFixed(1) + ' ml' : '—', p.x + p.w / 2, p.y + 100, p.w - 10, 18, '#1C7E63', 'center', 900);
    GC.text(ctx, 'Flawless Cups', p.x + p.w / 2, p.y + 132, 12, '#3E7C92', 'center', 800);
    GC.text(ctx, String(save.perfectCups), p.x + p.w / 2, p.y + 154, 20, '#C98A00', 'center', 900);

    // Live digital readout box below
    rr(ctx, p.x - 2, p.y + 240, p.w + 4, 108, 18); ctx.fillStyle = 'rgba(22,54,70,0.86)'; ctx.fill();
    GC.text(ctx, 'LIVE VOLUME', p.x + p.w / 2, p.y + 260, 11, '#8BE4F5', 'center', 900);
    GC.fitText(ctx, (st.scene === 'play' ? st.volume : 0).toFixed(1), p.x + p.w / 2, p.y + 294, p.w - 10, 30, '#FFFFFF', 'center', 900);
    GC.text(ctx, 'ml', p.x + p.w / 2, p.y + 326, 13, '#8BE4F5', 'center', 700);
    void env;
  }

  function drawHudTop(ctx, L) {
    var rr = GC.rr;
    // Left HUD pill after home button, and score pill before music buttons
    var homePad = 64;
    var rightLimit = L.sx + L.sw - 178;
    var availW = Math.max(140, rightLimit - (L.sx + homePad));
    var cupW = Math.min(availW * 0.42, 160), scoreW = Math.min(availW * 0.5, 190);
    rr(ctx, L.sx + homePad, 12, cupW, 42, 21); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
    GC.fitText(ctx, cupW < 95 ? (Math.min(5, st.cupIndex + 1) + '/5') : ('Cup ' + Math.min(5, st.cupIndex + 1) + '/5'), L.sx + homePad + cupW / 2, 33, cupW - 10, 15, '#197396', 'center', 900);
    rr(ctx, rightLimit - scoreW, 12, scoreW, 42, 21); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
    GC.fitText(ctx, scoreW < 95 ? String(st.sessionTotal) : ('Score ' + st.sessionTotal), rightLimit - scoreW / 2, 33, scoreW - 10, 15, '#0E9C6A', 'center', 900);

    // Status / instruction line under HUD row
    var statusMsg = st.scene !== 'play' ? 'Precision Pouring Lab' : (st.phase === 'pouring' ? 'Target ' + st.targetMl + ' ml — Tap anywhere to stop!' : st.phase === 'settling' ? 'Closing valve...' : 'Cup ' + (st.cupIndex + 1) + ' result  ·  Retries left: ' + st.retriesLeft);
    GC.fitText(ctx, statusMsg, L.cx, L.statusY, Math.min(L.sw - 60, 620), 16, '#176D86', 'center', 800, 'rgba(255,255,255,0.7)', 4);
  }

  function renderPlay(ctx, env, L) {
    drawBackground(ctx, env, L);
    drawLeftStats(ctx, L, env);
    drawFaucet(ctx, L, env.time);
    drawStream(ctx, L, env.time);
    drawGlass(ctx, L, env.time);
    if (st.phase === 'result' && st.lastCup) drawResultCard(ctx, L);
    drawHistory(ctx, L);
    drawHudTop(ctx, L);
    drawConfetti(ctx);

    if (st.phase === 'pouring' || st.phase === 'settling') {
      var bp = L.mode === 'wings' ? { x: L.cx - Math.min(440, L.sw * 0.5) / 2, y: L.btnY, w: Math.min(440, L.sw * 0.5), h: L.btnH } : L.btnPrimary;
      env.drawButton({ id: 'stop', x: bp.x, y: bp.y, w: bp.w, h: bp.h, label: st.phase === 'pouring' ? 'Stop Pouring (Space)' : 'Closing Valve...', fontSize: 21, bg: '#33C7F2', bg2: '#139BD6', fg: '#FFFFFF', border: '#0E7AA8', shadow: 'rgba(15,110,150,0.25)', action: function (e) { beginStop(false, e); } });
    } else if (st.phase === 'result') {
      var nextLabel = st.cupIndex < MAX_SET - 1 ? 'Next Pour' : 'Set Report';
      if (L.mode === 'wings' || L.mode === 'strip') {
        env.drawButton({ id: 'next-cup', x: L.btnPrimary.x, y: L.btnPrimary.y, w: L.btnPrimary.w, h: L.btnPrimary.h, label: nextLabel + ' (Space)', fontSize: 20, bg: '#5CD6A6', bg2: '#28B884', fg: '#FFFFFF', border: '#178A5E', shadow: 'rgba(20,130,90,0.25)', action: function (e) { nextStep(e); } });
        var canRetry = st.retriesLeft > 0;
        if (env.Platform.rewardsEnabled) {
          env.drawButton({ id: 'retry-ad', x: L.btnSecondary.x, y: L.btnSecondary.y, w: L.btnSecondary.w, h: L.btnSecondary.h, label: 'Watch Ad: Retry This Pour', sub: canRetry ? (st.retriesLeft + ' retries left this set') : 'No retries left this set', fontSize: L.mode === 'strip' ? 15 : 16.5, bg: canRetry ? '#FFE9A8' : '#E4DED4', bg2: canRetry ? '#FFD05A' : '#D5CEC2', fg: canRetry ? '#6B3E08' : '#8C857D', border: canRetry ? '#D79A1B' : '#BEB5A8', disabled: !canRetry, action: function (e) {
            if (st.retriesLeft <= 0) return;
            e.Platform.rewarded('retry-pour', function () { doRewardRetry(e); });
          } });
        } else {
          env.drawButton({ id: 'retry-free', x: L.btnSecondary.x, y: L.btnSecondary.y, w: L.btnSecondary.w, h: L.btnSecondary.h, label: canRetry ? 'Free Retry (' + st.retriesLeft + ')' : 'No Retries Left', fontSize: 16, bg: canRetry ? '#FFE9A8' : '#E4DED4', bg2: canRetry ? '#FFD05A' : '#D5CEC2', fg: '#6B3E08', border: '#D79A1B', disabled: !canRetry, action: function (e) { doRewardRetry(e); } });
        }
      } else {
        env.drawButton({ id: 'next-cup', x: L.btnPrimary.x, y: L.btnPrimary.y, w: L.btnPrimary.w, h: L.btnPrimary.h, label: nextLabel, fontSize: 22, bg: '#5CD6A6', bg2: '#28B884', fg: '#FFFFFF', border: '#178A5E', action: function (e) { nextStep(e); } });
        var canRetryP = st.retriesLeft > 0;
        if (env.Platform.rewardsEnabled) {
          env.drawButton({ id: 'retry-ad', x: L.btnSecondary.x, y: L.btnSecondary.y, w: L.btnSecondary.w, h: L.btnSecondary.h, label: 'Watch Ad: Retry This Pour (' + st.retriesLeft + ')', fontSize: 17, bg: canRetryP ? '#FFE9A8' : '#E4DED4', bg2: canRetryP ? '#FFD05A' : '#D5CEC2', fg: canRetryP ? '#6B3E08' : '#8C857D', border: '#D79A1B', disabled: !canRetryP, action: function (e) { e.Platform.rewarded('retry-pour', function () { doRewardRetry(e); }); } });
        } else {
          env.drawButton({ id: 'retry-free', x: L.btnSecondary.x, y: L.btnSecondary.y, w: L.btnSecondary.w, h: L.btnSecondary.h, label: canRetryP ? 'Free Retry This Pour (' + st.retriesLeft + ')' : 'No Retries Left', fontSize: 17, bg: '#FFE9A8', bg2: '#FFD05A', fg: '#6B3E08', border: '#D79A1B', disabled: !canRetryP, action: function (e) { doRewardRetry(e); } });
        }
      }
    }
  }

  function drawMedal(ctx, x, y, r, idx) {
    var cols = ['#F7B500', '#12B76A', '#2CA8E8', '#F0522A'];
    var c = cols[idx] || '#F7B500';
    ctx.fillStyle = '#E04F5F'; ctx.beginPath(); ctx.moveTo(x - r * 0.4, y - r); ctx.lineTo(x - r * 0.05, y - r * 0.2); ctx.lineTo(x - r * 0.5, y - r * 0.1); ctx.fill();
    ctx.fillStyle = '#2E7DE0'; ctx.beginPath(); ctx.moveTo(x + r * 0.4, y - r); ctx.lineTo(x + r * 0.05, y - r * 0.2); ctx.lineTo(x + r * 0.5, y - r * 0.1); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0, TAU); ctx.fillStyle = c; ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var rr2 = (i % 2 === 0) ? r * 0.38 : r * 0.17, a = -Math.PI / 2 + i * Math.PI / 5; if (!i) ctx.moveTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); else ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fill();
  }

  function renderReport(ctx, env, L) {
    renderPlayBackdropOnly(ctx, env, L);
    var rr = GC.rr;
    ctx.fillStyle = 'rgba(18,60,78,0.34)'; ctx.fillRect(0, 0, env.vw, env.vh);
    var rep = st.report || { avgErr: 0, bestErr: 0, totalScore: 0, titleObj: titleForAvg(0) };
    var w = Math.min(L.sw - 24, 540), h = Math.min(env.vh - 24, 610);
    var x = L.cx - w / 2, y = (env.vh - h) / 2;
    rr(ctx, x, y, w, h, 28); ctx.fillStyle = '#FBFFFE'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#8AD9E8'; ctx.stroke();

    GC.fitText(ctx, 'Pour Report', L.cx, y + 34, w - 40, 28, '#14789E', 'center', 900);
    drawMedal(ctx, L.cx, y + 96, 38, rep.titleObj.medal);
    GC.fitText(ctx, rep.titleObj.name, L.cx, y + 146, w - 40, 24, rep.titleObj.color, 'center', 900);

    // 3 stat cards
    var sw = (w - 56 - 20) / 3;
    var labels = ['Total Score', 'Avg Error', 'Best Error'];
    var vals = [String(rep.totalScore), rep.avgErr.toFixed(1) + ' ml', rep.bestErr.toFixed(1) + ' ml'];
    for (var i = 0; i < 3; i++) {
      var sx = x + 28 + i * (sw + 10);
      rr(ctx, sx, y + 168, sw, 62, 14); ctx.fillStyle = '#EBF8FC'; ctx.fill();
      GC.text(ctx, labels[i], sx + sw / 2, y + 184, 12, '#3E7C92', 'center', 800);
      GC.fitText(ctx, vals[i], sx + sw / 2, y + 208, sw - 8, 20, '#146C8E', 'center', 900);
    }

    // Error bar chart
    var chY = y + 242, chH = Math.max(70, h - 470);
    rr(ctx, x + 28, chY, w - 56, chH + 34, 14); ctx.fillStyle = '#F4FBFD'; ctx.fill();
    GC.text(ctx, 'Error per cup (ml)', x + 42, chY + 14, 12, '#3E7C92', 'left', 800);
    var plotTop = chY + 28, plotBot = chY + chH + 14, plotH = plotBot - plotTop;
    var n = Math.max(1, st.cups.length), bw2 = Math.min(44, (w - 120) / n * 0.52);
    var maxE = 6; for (var m0 = 0; m0 < st.cups.length; m0++) maxE = Math.max(maxE, st.cups[m0].err * 1.25);
    for (var c = 0; c < st.cups.length; c++) {
      var cup = st.cups[c];
      var bh = Math.max(8, clamp(cup.err / maxE, 0, 1) * (plotH - 14));
      var bx = x + 56 + (c + 0.5) * ((w - 112) / n) - bw2 / 2;
      rr(ctx, bx, plotBot - bh, bw2, Math.max(3, bh), 5); ctx.fillStyle = TIERS[cup.tier].ring; ctx.fill();
      GC.fitText(ctx, cup.err.toFixed(1), bx + bw2 / 2, plotBot - bh - 10, 44, 11, TIERS[cup.tier].color, 'center', 800);
      GC.text(ctx, 'C' + (c + 1), bx + bw2 / 2, plotBot + 12, 11, '#5E8EA0', 'center', 700);
    }
    ctx.strokeStyle = 'rgba(80,150,175,0.3)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(x + 44, plotBot); ctx.lineTo(x + w - 44, plotBot); ctx.stroke();

    env.drawButton({ id: 'pour-again', x: x + 40, y: y + h - 126, w: w - 80, h: 58, label: 'Pour Again', fontSize: 23, bg: '#5CD6A6', bg2: '#28B884', fg: '#FFFFFF', border: '#178A5E', shadow: 'rgba(20,130,90,0.25)', action: function (e) { e.Platform.interstitial('next', 'pour-again', function () { newSet(e); }); } });
    env.drawButton({ id: 'report-menu', x: x + 40, y: y + h - 56, w: w - 80, h: 46, label: 'Back to Menu', fontSize: 16, bg: '#EAF5F8', bg2: '#D6ECF2', fg: '#22657E', border: '#A8D5E2', action: function (e) { st.scene = 'menu'; st.phase = 'idle'; e.audio.click(); } });
  }

  function renderPlayBackdropOnly(ctx, env, L) {
    drawBackground(ctx, env, L);
    drawFaucet(ctx, L, env.time);
    drawGlass(ctx, L, env.time);
    drawHistory(ctx, L);
  }

  function renderMenu(ctx, env, L) {
    drawBackground(ctx, env, L);
    var titleY = clamp(env.vh * 0.51, 344, 470);
    var heroBot = titleY - 44, heroH = clamp(env.vh * 0.21, 120, 172), heroTop = heroBot - heroH;
    var rim = clamp(heroH * 0.44, 54, 74), bot = rim * 0.88;
    var heroL = { cup: { cx: L.cx, topY: heroTop, bottomY: heroBot, h: heroH, rimHalfW: rim, botHalfW: bot, innerHalfTop: rim - 9, innerHalfBot: bot - 9, innerBottomY: heroBot - 18, maxFillY: heroTop + 20 }, cx: L.cx };
    var savedVol = st.volume, savedTgt = st.targetMl, savedAlpha = st.streamAlpha, savedPhase = st.phase;
    st.volume = 128; st.targetMl = 128; st.streamAlpha = 1; st.phase = 'idle';
    drawGlass(ctx, heroL, env.time, 124 + Math.sin(env.time * 2) * 3, 128);
    st.volume = savedVol; st.targetMl = savedTgt; st.streamAlpha = savedAlpha; st.phase = savedPhase;
    ctx.fillStyle = 'rgba(44,200,244,0.78)'; ctx.fillRect(L.cx - 4.5, heroTop - 36, 9, 38);

    GC.fitText(ctx, 'PERFECT POUR', L.cx, titleY, L.sw - 32, 44, '#0E8CC4', 'center', 900, '#FFFFFF', 8);
    GC.fitText(ctx, 'Stop right on the red line. Feel the flow!', L.cx, titleY + 38, L.sw - 40, 17, '#256D84', 'center', 700);

    var bw = Math.min(400, L.sw - 48), bx = L.cx - bw / 2;
    env.drawButton({ id: 'play', x: bx, y: titleY + 60, w: bw, h: 66, label: 'Play', sub: '5 cups per set · Auto-pour on start', fontSize: 27, bg: '#33C7F2', bg2: '#139BD6', fg: '#FFFFFF', border: '#0E7AA8', shadow: 'rgba(15,110,150,0.28)', action: function (e) {
      e.Platform.interstitial('start', 'start-pour', function () {});
      newSet(e); e.audio.click();
    } });

    GC.fitText(ctx, 'Best Score ' + save.bestTotalScore + '  ·  Sets ' + save.setsPlayed + '  ·  Flawless ' + save.perfectCups, L.cx, titleY + 148, L.sw - 32, 14, '#2A6B84', 'center', 800);
    if (env.vh >= 580) GC.fitText(ctx, 'Space / Click: stop water   ·   R: restart set', L.cx, titleY + 174, L.sw - 24, 13, '#4C8DA1', 'center', 600);
  }

  function render(ctx, env) {
    var L = computeLayout(env);
    if (st.scene === 'menu') renderMenu(ctx, env, L);
    else if (st.scene === 'report') renderReport(ctx, env, L);
    else renderPlay(ctx, env, L);
  }

  function renderPromo(ctx, w, h, kind) {
    var portrait = h > w;
    var bg = ctx.createLinearGradient(0, 0, w * 0.2, h);
    bg.addColorStop(0, '#9FE8F7'); bg.addColorStop(0.5, '#D8FBF3'); bg.addColorStop(1, '#B7F0E2');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // grid + bubbles
    ctx.strokeStyle = 'rgba(40,150,180,0.10)'; ctx.lineWidth = Math.max(2, w * 0.002);
    for (var gx = 0; gx < w; gx += w * 0.06) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (var gy = 0; gy < h; gy += w * 0.06) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
    for (var b = 0; b < 24; b++) {
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.beginPath(); ctx.arc(((b * 193.7) % 0.94 + 0.03) * w, ((b * 127.3) % 0.9 + 0.05) * h, (14 + (b % 4) * 12) * (w / 1200), 0, TAU); ctx.fill();
    }

    // Large hero glass in lower-middle area (top-down non-overlapping budget)
    var tSizeL = Math.min(h * 0.135, w * 0.088), tYL = h * 0.10 + tSizeL * 0.5;
    var pipeTopL = tYL + tSizeL * 0.62 + 8, vyL = pipeTopL + h * 0.075, cupTopL = vyL + h * 0.10, cupHL = h * 0.40;
    var cupW = portrait ? w * 0.56 : Math.min(w * 0.34, cupHL * 0.95), cupH = portrait ? h * 0.30 : cupHL;
    var cupTop = portrait ? h * 0.44 : cupTopL, cupBot = cupTop + cupH;
    var rim = cupW / 2, bot = rim * 0.88;
    // faucet above cup
    var fx = w / 2, vy = portrait ? (cupTop - h * 0.13) : vyL;
    ctx.fillStyle = metalGrad(ctx, fx - rim * 0.28, fx + rim * 0.28);
    var pipeH = portrait ? h * 0.08 : (vy - pipeTopL);
    ctx.fillRect(fx - rim * 0.2, vy - pipeH, rim * 0.4, pipeH);
    ctx.strokeStyle = 'rgba(90,120,140,0.4)'; ctx.lineWidth = Math.max(2, w * 0.002); ctx.strokeRect(fx - rim * 0.2, vy - pipeH, rim * 0.4, pipeH);
    GC.rr(ctx, fx - rim * 0.46, vy - rim * 0.22, rim * 0.92, rim * 0.46, rim * 0.16); ctx.fillStyle = metalGrad(ctx, fx - rim * 0.5, fx + rim * 0.5); ctx.fill();
    ctx.strokeStyle = '#6F889B'; ctx.lineWidth = Math.max(3, w * 0.004); ctx.stroke();
    ctx.fillStyle = '#2BB9F0'; ctx.beginPath(); ctx.arc(fx - rim * 0.6, vy, rim * 0.09, 0, TAU); ctx.fill();
    ctx.fillStyle = '#FF6B5B'; ctx.beginPath(); ctx.arc(fx + rim * 0.6, vy, rim * 0.09, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(fx - rim * 0.2, vy + rim * 0.2); ctx.lineTo(fx + rim * 0.2, vy + rim * 0.2); ctx.lineTo(fx + rim * 0.09, cupTop - h * 0.04); ctx.lineTo(fx - rim * 0.09, cupTop - h * 0.04); ctx.closePath(); ctx.fillStyle = '#C8D8E4'; ctx.fill();

    // water stream
    ctx.fillStyle = 'rgba(44,200,244,0.85)';
    ctx.beginPath(); ctx.moveTo(fx - rim * 0.07, cupTop - h * 0.04); ctx.lineTo(fx + rim * 0.07, cupTop - h * 0.04); ctx.lineTo(fx + rim * 0.1, cupTop + cupH * 0.2); ctx.lineTo(fx - rim * 0.1, cupTop + cupH * 0.2); ctx.closePath(); ctx.fill();

    // glass body + water
    ctx.beginPath(); ctx.moveTo(fx - rim, cupTop); ctx.lineTo(fx - bot, cupBot); ctx.lineTo(fx + bot, cupBot); ctx.lineTo(fx + rim, cupTop); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.fill();
    var surf = cupTop + cupH * 0.40;
    ctx.save(); ctx.beginPath(); ctx.moveTo(fx - rim * 0.9, cupTop + 8); ctx.lineTo(fx - bot * 0.9, cupBot - 8); ctx.lineTo(fx + bot * 0.9, cupBot - 8); ctx.lineTo(fx + rim * 0.9, cupTop + 8); ctx.closePath(); ctx.clip();
    var wg = ctx.createLinearGradient(0, surf, 0, cupBot); wg.addColorStop(0, '#45D9FB'); wg.addColorStop(1, '#0E8DD4');
    ctx.fillStyle = wg; ctx.fillRect(fx - rim, surf, cupW, cupBot - surf);
    GC.ell(ctx, fx, surf, rim * 0.92, cupH * 0.035); ctx.fillStyle = '#86F0FF'; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(4, w * 0.006);
    ctx.beginPath(); ctx.moveTo(fx - rim, cupTop); ctx.lineTo(fx - bot, cupBot); ctx.lineTo(fx + bot, cupBot); ctx.lineTo(fx + rim, cupTop); ctx.closePath(); ctx.stroke();
    GC.ell(ctx, fx, cupTop, rim, cupH * 0.04); ctx.stroke();
    // glass front highlight bar
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; GC.rr(ctx, fx - rim * 0.82, cupTop + cupH * 0.06, Math.max(8, rim * 0.12), cupH * 0.78, 10); ctx.fill();
    // red target line at water level
    ctx.strokeStyle = '#FF2E3E'; ctx.lineWidth = Math.max(5, w * 0.006); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(fx - rim * 1.12, surf - 6); ctx.lineTo(fx + rim * 1.12, surf - 6); ctx.stroke();

    // splash droplets
    for (var d = 0; d < 12; d++) {
      var ang = Math.PI + (d / 11) * Math.PI;
      var dx = fx + Math.cos(ang) * rim * 1.45, dy = surf + Math.sin(ang) * cupH * 0.22 - h * 0.02;
      ctx.fillStyle = '#5BDCF8'; ctx.beginPath(); ctx.arc(dx, dy, Math.max(6, w * 0.009), 0, TAU); ctx.fill();
    }

    // Badges (placed beside glass on landscape so they never cover faucet/title)
    if (portrait) {
      GC.rr(ctx, w * 0.64, h * 0.36, w * 0.25, h * 0.064, 28);
      ctx.fillStyle = '#FFF3C4'; ctx.fill(); ctx.strokeStyle = '#F7B500'; ctx.lineWidth = Math.max(3, w * 0.004); ctx.stroke();
      GC.fitText(ctx, 'Flawless!', w * 0.765, h * 0.392, w * 0.23, w * 0.036, '#C98A00', 'center', 900);
      GC.rr(ctx, w * 0.09, h * 0.67, w * 0.32, h * 0.068, 28);
      ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#2CA8E8'; ctx.lineWidth = Math.max(3, w * 0.004); ctx.stroke();
      GC.fitText(ctx, 'Error: 0.8 ml', w * 0.25, h * 0.704, w * 0.30, w * 0.034, '#1782C4', 'center', 900);
      GC.fitText(ctx, 'PERFECT', w / 2, h * 0.14, w * 0.78, 124, '#0E8CC4', 'center', 900, '#FFFFFF', 18);
      GC.fitText(ctx, 'POUR', w / 2, h * 0.225, w * 0.62, 124, '#13A37A', 'center', 900, '#FFFFFF', 18);
      GC.fitText(ctx, 'Stop on the Line. Nail the Target!', w / 2, h * 0.86, w * 0.82, 48, '#14607A', 'center', 900, '#FFFFFF', 8);
    } else {
      var bW = w * 0.25, bH = Math.min(h * 0.082, w * 0.1);
      GC.rr(ctx, w * 0.07, cupTop + cupH * 0.14, bW, bH, bH * 0.5);
      ctx.fillStyle = '#FFF3C4'; ctx.fill(); ctx.strokeStyle = '#F7B500'; ctx.lineWidth = Math.max(2, w * 0.003); ctx.stroke();
      GC.fitText(ctx, 'Flawless!', w * 0.07 + bW / 2, cupTop + cupH * 0.14 + bH / 2, bW - 14, bH * 0.52, '#C98A00', 'center', 900);
      GC.rr(ctx, w * 0.68, cupTop + cupH * 0.62, bW, bH, bH * 0.5);
      ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#2CA8E8'; ctx.lineWidth = Math.max(2, w * 0.003); ctx.stroke();
      GC.fitText(ctx, 'Error: 0.8 ml', w * 0.68 + bW / 2, cupTop + cupH * 0.62 + bH / 2, bW - 14, bH * 0.5, '#1782C4', 'center', 900);
      GC.fitText(ctx, 'PERFECT POUR', w / 2, tYL, w * 0.78, tSizeL, '#0E8CC4', 'center', 900, '#FFFFFF', Math.max(6, tSizeL * 0.13));
      GC.fitText(ctx, 'Stop on the Red Line · 5-Cup Challenge', w / 2, h * 0.89, w * 0.8, Math.min(42, w * 0.038), '#14607A', 'center', 900, '#FFFFFF', 7);
    }
  }

  var def = {
    saveKey: 'perfectPourOverseasSaveV1',
    init: function (env) {
      var s = env.loadSaved();
      save.bestTotalScore = Math.max(0, Number(s.bestTotalScore) || 0);
      save.setsPlayed = Math.max(0, Number(s.setsPlayed) || 0);
      save.perfectCups = Math.max(0, Number(s.perfectCups) || 0);
      var ba = Number(s.bestAvgErr);
      save.bestAvgErr = (s.bestAvgErr !== null && s.bestAvgErr !== undefined && isFinite(ba) && ba >= 0) ? ba : null;
    },
    showHome: function () { return st.scene !== 'menu'; },
    goHome: function (env) { st.scene = 'menu'; st.phase = 'idle'; syncWaterSound(env); env.audio.click(); },
    update: update,
    render: render,
    renderPromo: renderPromo,
    onTap: function (x, y, env) {
      if (st.scene !== 'play') return;
      var L = computeLayout(env);
      // Tapping play area (excluding HUD buttons & result card buttons) stops water when pouring
      if (y < L.btnY - 6 && y > 60) {
        if (st.phase === 'pouring') beginStop(false, env);
      }
    },
    onKey: function (code, env) {
      if (code === 'Space' || code === 'Enter') {
        if (st.scene === 'menu') { env.Platform.interstitial('start', 'start-pour', function () {}); newSet(env); }
        else if (st.scene === 'play') nextStep(env);
        else if (st.scene === 'report') env.Platform.interstitial('next', 'pour-again', function () { newSet(env); });
      } else if (code === 'KeyR') {
        if (st.scene !== 'menu') newSet(env);
      }
    },
    action: function (name, arg, env) {
      if (name === 'newSet') newSet(env);
      else if (name === 'setTarget') st.targetMl = Number(arg) || st.targetMl;
      else if (name === 'setFlow') st.flowSpeed = Number(arg) || st.flowSpeed;
      else if (name === 'setVolume') { st.volume = clamp(Number(arg) || 0, 0, 200); }
      else if (name === 'stopNow') beginStop(false, env);
    },
    getState: function () {
      return {
        scene: st.scene, phase: st.phase, cupIndex: st.cupIndex, volume: round1(st.volume),
        targetMl: st.targetMl, lastCup: st.lastCup, cups: st.cups.map(function (c) { return Object.assign({}, c); }),
        sessionTotal: st.sessionTotal, retriesLeft: st.retriesLeft, report: st.report,
        streamAlpha: st.streamAlpha, valveOpen: st.valveOpen,
        bestTotalScore: save.bestTotalScore, setsPlayed: save.setsPlayed, perfectCups: save.perfectCups
      };
    },
    debug: { startCup: startCup, lockResult: lockResult }
  };

  global.GC = global.GC || {};
  global.GC.bootPour = function (Platform) {
    var U = global.__SHARED_UI;
    GC = Object.assign(global.GC, U);
    global.GC.run(def, Platform);
  };
})(window);

window.GC.bootPour(window.GC_PLATFORM);

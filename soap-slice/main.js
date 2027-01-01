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

/* Soap Slice ASMR - core game module (pure Canvas 2D, English UI, landscape + portrait adaptive) */
(function (global) {
  'use strict';
  var U, GC;

  var HIDDEN_PROB = 1 / 20;
  var FLAVORS = [
    { id: 'strawberry', name: 'Strawberry Cream', short: 'Strawberry', motif: 0, skin: '#FFF1E2', skinLight: '#FFFFFF', skinDeep: '#EBCDB4', side: '#E2BEA4', core: '#FF5C8A', coreLight: '#FFA3BF', coreDeep: '#D93A68', accent: '#E83E6E', ink: '#6B3542' },
    { id: 'mint', name: 'Mint Choco', short: 'Mint Choco', motif: 2, skin: '#8BE0C1', skinLight: '#C4F5E3', skinDeep: '#55B38F', side: '#49A382', core: '#4B261B', coreLight: '#7D4A36', coreDeep: '#2D140E', accent: '#24876A', ink: '#1E5B49' },
    { id: 'lemon', name: 'Lemon Sea Salt', short: 'Lemon Salt', motif: 3, skin: '#FFE27D', skinLight: '#FFF6BE', skinDeep: '#E5B83D', side: '#D6A633', core: '#56B7F0', coreLight: '#A8DEFF', coreDeep: '#2688C9', accent: '#2280C4', ink: '#235E86' },
    { id: 'taro', name: 'Taro Milk', short: 'Taro Milk', motif: 1, skin: '#C7A4F0', skinLight: '#E7D5FF', skinDeep: '#9B70CC', side: '#8D62BE', core: '#FFF0DC', coreLight: '#FFFFFF', coreDeep: '#E4C9A8', accent: '#8752C4', ink: '#59338C' },
    { id: 'charcoal', name: 'Charcoal Gold', short: 'Charcoal', motif: 4, skin: '#30313A', skinLight: '#51535F', skinDeep: '#181920', side: '#1D1E25', core: '#F6A824', coreLight: '#FFDD78', coreDeep: '#C97A0B', accent: '#D68A12', ink: '#5A3505' },
    { id: 'rainbow', name: 'Hidden Rainbow Crystal', short: 'Rainbow', motif: 5, skin: '#F8F6FC', skinLight: '#FFFFFF', skinDeep: '#D9D3EE', side: '#CFC6E8', core: '#FF7AA2', coreLight: '#FFFFFF', coreDeep: '#C86BFF', accent: '#D94E9B', ink: '#8E3578', hidden: true }
  ];
  var RAINBOW = ['#FF5C7C', '#FF9A3D', '#FFD93D', '#46D68A', '#43B4FA', '#7E6BFF', '#DE63E8'];

  var S = {
    scene: 'menu', mode: 'classic',
    flavorIdx: 0, round: 0, barState: 'cutting', celebrateT: 0,
    knifeT: 9, cutTargetBottom: 0, flashT: 0, shakeT: 0, barIntroT: 0,
    combo: 0, lastSliceAgo: 99, score: 0, bestScore: 0, bestCombo: 0,
    totalSlices: 0, barsFinished: 0, dex: [], kingCount: 0,
    slices: [], particles: [], floaters: [],
    pickerOpen: false, pickerFromReward: false,
    bannerText: '', bannerT: 0, hiddenFlashT: 0, lift: 0,
    // Target mode order state
    orderLevel: 1, orderTargetMm: 5.0, orderTolMm: 1.2, orderGoal: 5, orderGood: 0,
    orderCutsLeft: 10, orderTimeLeft: 75, orderScore: 0, orderErrSum: 0,
    orderStatus: 'active', orderStars: 0, needleMm: 5.5, gaugePhase: 0
  };

  function hashSeed(seedValue) {
    var h = (Number(seedValue) >>> 0) ^ 0x9e3779b9;
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0);
  }
  function rollFlavor(seedValue) {
    var u = hashSeed(seedValue) / 4294967296;
    if (u < HIDDEN_PROB) return 5;
    return Math.floor((u - HIDDEN_PROB) / (1 - HIDDEN_PROB) * 5) % 5;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function drawMotif(ctx, type, x, y, size, color) {
    var T = GC.TAU;
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var s = size;
    if (type === 0) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.38);
      ctx.bezierCurveTo(-s * 0.62, -s * 0.02, -s * 0.52, -s * 0.52, -s * 0.22, -s * 0.48);
      ctx.bezierCurveTo(-s * 0.06, -s * 0.46, 0, -s * 0.32, 0, -s * 0.28);
      ctx.bezierCurveTo(0, -s * 0.32, s * 0.06, -s * 0.46, s * 0.22, -s * 0.48);
      ctx.bezierCurveTo(s * 0.52, -s * 0.52, s * 0.62, -s * 0.02, 0, s * 0.38);
      ctx.fill();
    } else if (type === 1 || type === 5) {
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var r = (i % 2 === 0) ? s * 0.5 : s * 0.22, a = -Math.PI / 2 + i * Math.PI / 5;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      if (type === 5) {
        var g = ctx.createLinearGradient(-s * 0.5, -s * 0.5, s * 0.5, s * 0.5);
        for (var k = 0; k < RAINBOW.length; k++) g.addColorStop(k / (RAINBOW.length - 1), RAINBOW[k]);
        ctx.fillStyle = g;
      }
      ctx.fill();
    } else if (type === 2) {
      ctx.lineWidth = Math.max(2, s * 0.09);
      for (var b = 0; b < 6; b++) {
        var an = b * Math.PI / 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * s * 0.46, Math.sin(an) * s * 0.46);
        ctx.moveTo(Math.cos(an) * s * 0.28, Math.sin(an) * s * 0.28); ctx.lineTo(Math.cos(an + 0.55) * s * 0.38, Math.sin(an + 0.55) * s * 0.38);
        ctx.moveTo(Math.cos(an) * s * 0.28, Math.sin(an) * s * 0.28); ctx.lineTo(Math.cos(an - 0.55) * s * 0.38, Math.sin(an - 0.55) * s * 0.38);
        ctx.stroke();
      }
    } else if (type === 3) {
      ctx.beginPath(); ctx.arc(0, 0, s * 0.48, 0, T); ctx.fill();
      ctx.lineWidth = Math.max(1.5, s * 0.06); ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      for (var c = 0; c < 6; c++) {
        var ca = c * Math.PI / 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ca) * s * 0.38, Math.sin(ca) * s * 0.38); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, T); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-s * 0.48, s * 0.32); ctx.lineTo(-s * 0.54, -s * 0.26); ctx.lineTo(-s * 0.24, -s * 0.04);
      ctx.lineTo(0, -s * 0.46); ctx.lineTo(s * 0.24, -s * 0.04); ctx.lineTo(s * 0.54, -s * 0.26); ctx.lineTo(s * 0.48, s * 0.32);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function coreGradient(ctx, f, x, y, w, h) {
    var g;
    if (f.id === 'rainbow') {
      g = ctx.createLinearGradient(x, y, x + w, y + h * 0.4);
      for (var i = 0; i < RAINBOW.length; i++) g.addColorStop(i / (RAINBOW.length - 1), RAINBOW[i]);
    } else {
      g = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
      g.addColorStop(0, f.coreLight); g.addColorStop(0.45, f.core); g.addColorStop(1, f.coreDeep);
    }
    return g;
  }
  function skinGradient(ctx, f, x, y, w, h) {
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, f.skinLight); g.addColorStop(0.38, f.skin); g.addColorStop(1, f.skinDeep);
    return g;
  }

  function drawMiniSoap(ctx, f, x, y, w, h, unlocked) {
    var R = GC.rr;
    if (!unlocked) {
      R(ctx, x - w / 2, y - h / 2, w, h, 7); ctx.fillStyle = '#E8E1D7'; ctx.fill();
      ctx.strokeStyle = '#C4B9AC'; ctx.lineWidth = 2; ctx.stroke();
      GC.text(ctx, '?', x, y + 1, Math.min(22, h * 0.55), '#A3978B', 'center', 900);
      return;
    }
    R(ctx, x - w / 2 + 4, y - h / 2 - 4, w, h, 6); ctx.fillStyle = f.skinDeep; ctx.fill();
    R(ctx, x - w / 2, y - h / 2, w, h, 7); ctx.fillStyle = f.skin; ctx.fill();
    ctx.strokeStyle = f.skinDeep; ctx.lineWidth = 1.6; ctx.stroke();
    R(ctx, x - w * 0.31, y - h * 0.31, w * 0.62, h * 0.62, 4);
    ctx.fillStyle = coreGradient(ctx, f, x - w * 0.31, y - h * 0.31, w * 0.62, h * 0.62); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    R(ctx, x - w / 2 + 5, y - h / 2 + 4, 4, h - 10, 2); ctx.fill();
  }

  // Compute full-screen responsive layout. Core soap action always inside central 4:3 stage on landscape.
  function computeLayout(env) {
    var vw = env.vw, vh = env.vh, st = env.stage;
    var sx = st.x, sw = st.w, cx = sx + sw / 2;
    var wings = env.landscape && st.x >= 150;
    var btnH = 56, btnY = vh - 14 - btnH;
    var L = { cx: cx, sw: sw, sx: sx, wings: wings, btnH: btnH, btnY: btnY, mode: 'landscape' };
    if (!env.landscape) {
      L.mode = 'portrait';
      var pH = 52, pY = vh - 148;
      L.btnSlice = { x: sx + 14, y: pY, w: sw * 0.53 - 18, h: 54 };
      L.btnChange = { x: L.btnSlice.x + L.btnSlice.w + 10, y: pY, w: sw - (L.btnSlice.w + 10) - 14, h: 54 };
      L.btnReward = { x: sx + 14, y: vh - 84, w: sw - 28, h: 50 };
      L.cards = [];
      var cols = 3, gap = 8, cw = (sw - 28 - gap * (cols - 1)) / cols, ch = 48;
      var gridBottom = pY - 12, gridTop = gridBottom - (ch * 2 + gap);
      for (var i = 0; i < 6; i++) {
        var r = Math.floor(i / cols), c = i % cols;
        L.cards.push({ x: sx + 14 + c * (cw + gap), y: gridTop + r * (ch + gap), w: cw, h: ch, cx: sx + 14 + c * (cw + gap) + cw / 2, cy: gridTop + r * (ch + gap) + ch / 2 });
      }
      L.boardY = gridTop - 20;
      L.boardW = Math.min(sw * 0.86, 460);
    } else if (wings) {
      L.btnSlice = { x: cx - sw * 0.31, y: btnY, w: sw * 0.28, h: btnH };
      L.btnChange = { x: cx - sw * 0.015, y: btnY, w: sw * 0.22, h: btnH };
      L.btnReward = { x: cx + sw * 0.215, y: btnY, w: sw * 0.30 - 4, h: btnH };
      L.rightPanel = { x: st.x + sw + 10, y: 68, w: vw - (st.x + sw) - 20 };
      L.leftPanel = { x: 10, y: 68, w: st.x - 20 };
      L.cards = [];
      var chW = L.rightPanel.w, gapY = 8, chH = Math.min(64, (vh - 130 - 10 - L.rightPanel.y - gapY * 5) / 6);
      for (var j = 0; j < 6; j++) {
        L.cards.push({ x: L.rightPanel.x, y: L.rightPanel.y + 38 + j * (chH + gapY), w: chW, h: chH, cx: L.rightPanel.x + chW / 2, cy: L.rightPanel.y + 38 + j * (chH + gapY) + chH / 2 });
      }
      L.boardY = btnY - 42;
      L.boardW = Math.min(sw * 0.64, 560);
    } else {
      L.btnSlice = { x: sx + 16, y: btnY, w: sw * 0.28, h: btnH };
      L.btnChange = { x: L.btnSlice.x + L.btnSlice.w + 10, y: btnY, w: sw * 0.24, h: btnH };
      L.btnReward = { x: L.btnChange.x + L.btnChange.w + 10, y: btnY, w: sx + sw - 16 - (L.btnChange.x + L.btnChange.w + 10), h: btnH };
      L.cards = [];
      var cols2 = 6, gap2 = 8, cw2 = (sw - 32 - gap2 * 5) / cols2, ch2 = 54;
      var stripY = btnY - 12 - ch2;
      for (var k = 0; k < 6; k++) {
        L.cards.push({ x: sx + 16 + k * (cw2 + gap2), y: stripY, w: cw2, h: ch2, cx: sx + 16 + k * (cw2 + gap2) + cw2 / 2, cy: stripY + ch2 / 2 });
      }
      L.boardY = stripY - 18;
      L.boardW = Math.min(sw * 0.72, 540);
    }
    L.bannerY = 86;
    L.gauge = { x: cx - Math.min(225, sw * 0.29), y: L.bannerY + 14, w: Math.min(450, sw * 0.58), h: 52 };
    L.soapTopMin = S.mode === 'target' ? (L.gauge.y + L.gauge.h + 22) : (L.bannerY + 32);
    var avail = Math.max(130, L.boardY - L.soapTopMin);
    L.soapH = clamp(avail * 0.62, 88, 288);
    L.soapW = clamp(Math.min(sw * 0.56, L.soapH * 0.95), 84, 276);
    L.soapTop = L.boardY - L.soapH;
    L.soapBaseY = L.boardY;
    L.coreH = L.soapH * 0.2;
    L.step = (L.soapH - L.coreH) / 10;
    L.soap = { cx: cx, w: L.soapW, fullH: L.soapH, baseY: L.soapBaseY, coreH: L.coreH, step: L.step, topFull: L.soapTop };
    L.knife = { cx: cx, restBottom: L.soapTop - 20, w: L.soapW * 1.38, scale: clamp(L.soapH / 265, 0.58, 1.04) };
    L.mainHit = { x: cx - L.boardW * 0.42, y: L.soapTop - 10, w: L.boardW * 0.84, h: L.boardY - L.soapTop + 42 };
    L.mainHit.cx = cx; L.mainHit.cy = (L.mainHit.y + L.mainHit.h / 2);
    return L;
  }

  function saveProgress(env) {
    env.save({ totalSlices: S.totalSlices, barsFinished: S.barsFinished, dex: S.dex.slice(), kingCount: S.kingCount, bestScore: S.bestScore });
  }

  function pickNextFlavor() {
    var u = Math.random();
    if (u < HIDDEN_PROB) return 5;
    var locked = [];
    for (var i = 0; i < 5; i++) if (S.dex.indexOf(FLAVORS[i].id) < 0) locked.push(i);
    if (locked.length && Math.random() < 0.72) return locked[Math.floor(Math.random() * locked.length)];
    return Math.floor(Math.random() * 5) % 5;
  }

  function addFloater(text, sub, x, y, color, size, life, pill) {
    if (S.floaters.length > 8) S.floaters.shift();
    S.floaters.push({ text: text, sub: sub || '', x: x, y: y, color: color, size: size, age: 0, life: life || 1.0, pill: !!pill });
  }

  function spawnParticles(cx, cy, f, boardW) {
    var colors = [f.core, f.skin, f.coreLight, f.accent, '#FFFFFF', f.core, f.id === 'charcoal' ? '#FFD24A' : f.skin];
    for (var i = 0; i < 36; i++) {
      if (S.particles.length > 320) S.particles.shift();
      var sideAng = i % 2 === 0 ? (-Math.PI * 0.88 + Math.random() * 0.65) : (-Math.PI * 0.12 - Math.random() * 0.65);
      var ang = i % 5 === 0 ? (-Math.PI * 0.75 + Math.random() * 0.5) : sideAng;
      var sp = 170 + Math.random() * 420;
      S.particles.push({
        x: cx + (Math.random() - 0.5) * boardW * 0.35, y: cy + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp * 0.72 - 90,
        g: 980 + Math.random() * 220, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 15,
        size: 7 + Math.random() * 10, age: 0, life: 0.6 + Math.random() * 0.45,
        color: colors[i % colors.length], shape: i % 3 !== 0 ? 1 : 0, flutter: Math.random() * 6
      });
    }
  }

  function spawnConfetti(cx, cy, spread) {
    var cols = ['#FFD24A', '#FFC531', '#FFE98F', '#F5B82E', '#FF7A9A', '#7BE3B8', '#7FC8FF', '#DE7CFF'];
    for (var i = 0; i < 80; i++) {
      if (S.particles.length > 360) S.particles.shift();
      var an = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
      var sp = 320 + Math.random() * 680;
      S.particles.push({
        x: cx + (Math.random() - 0.5) * spread, y: cy + (Math.random() - 0.5) * 30,
        vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 140,
        g: 640, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14,
        size: 6 + Math.random() * 8, age: 0, life: 1.0 + Math.random() * 0.6,
        color: cols[i % cols.length], shape: 2, flutter: Math.random() * 10
      });
    }
  }

  function unlockFlavor(env, idx) {
    var id = FLAVORS[idx].id;
    if (S.dex.indexOf(id) >= 0) return false;
    S.dex.push(id);
    env.audio.chime(0);
    saveProgress(env);
    return true;
  }

  function setNewBar(idx) {
    S.barSeq = (S.barSeq || 0) + 1;
    S.flavorIdx = idx;
    S.round = 0; S.barState = 'cutting'; S.celebrateT = 0;
    S.barIntroT = 0.32; S.bannerT = 0; S.knifeT = 0.5;
  }

  function startOrder(env, level) {
    S.orderLevel = level;
    var targets = [2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5];
    S.orderTargetMm = targets[(level + Math.floor(Math.random() * 4)) % targets.length] + (Math.floor(Math.random() * 2) * 0.5);
    S.orderTolMm = Math.max(0.8, 1.4 - (level - 1) * 0.08);
    S.orderGoal = Math.min(8, 4 + Math.floor((level - 1) / 2));
    S.orderGood = 0; S.orderCutsLeft = S.orderGoal + 5;
    S.orderTimeLeft = 75; S.orderScore = 0; S.orderErrSum = 0;
    S.orderStatus = 'active'; S.orderStars = 0; S.gaugePhase = 0;
    setNewBar(pickNextFlavor());
    unlockFlavor(env, S.flavorIdx);
  }

  function startGame(env, mode) {
    S.scene = 'play'; S.mode = mode || 'classic';
    S.score = 0; S.combo = 0; S.lastSliceAgo = 99; S.pickerOpen = false;
    S.particles.length = 0; S.slices.length = 0; S.floaters.length = 0;
    S.flavorIdx = S.dex.length ? rollFlavor(Date.now()) : 0;
    if (S.dex.indexOf(FLAVORS[S.flavorIdx].id) < 0 && Math.random() < 0.5) S.flavorIdx = 0;
    setNewBar(S.flavorIdx);
    if (S.mode === 'target') startOrder(env, 1);
  }

  function doSlice(env, L) {
    if (S.scene !== 'play' || S.pickerOpen || S.orderStatus === 'done') return false;
    if (S.barState !== 'cutting') return false;
    var f = FLAVORS[S.flavorIdx];
    var topY = L.soap.baseY - (L.soap.fullH - S.round * L.soap.step);

    if (S.mode === 'target') {
      S.needleMm = computeNeedleMm();
      var errMm = S.needleMm - S.orderTargetMm;
      var absErr = Math.abs(errMm);
      S.orderCutsLeft = Math.max(0, S.orderCutsLeft - 1);
      S.orderErrSum += absErr;
      var good = absErr <= S.orderTolMm;
      if (good) {
        S.orderGood++;
        var pts = Math.max(20, Math.round(110 - absErr * 45));
        S.orderScore += pts; S.score += pts;
        S.combo++;
      } else {
        S.combo = 0;
      }
      if (S.orderGood >= S.orderGoal) {
        S.orderStatus = 'done';
        var usedRatio = S.orderCutsLeft / Math.max(1, S.orderGoal + 5);
        S.orderStars = usedRatio > 0.45 ? 3 : usedRatio > 0.2 ? 2 : 1;
        env.audio.finish();
        spawnConfetti(L.cx, L.soapTop, 240);
      } else if (S.orderCutsLeft <= 0 || S.orderTimeLeft <= 0) {
        S.orderStatus = 'failed';
        env.audio.chime(3);
      }
      S.totalSlices++;
      S.round = Math.min(10, S.round + 1);
      S.knifeT = 0; S.shakeT = 0.16; S.flashT = 0.24;
      S.cutTargetBottom = topY - L.soap.step - 14;
      spawnSlicePhysical(L, f, good);
      spawnParticles(L.cx, topY, f, L.boardW);
      addFloater(good ? 'Perfect Slice!' : (errMm > 0 ? 'Too Thick!' : 'Too Thin!'), (errMm >= 0 ? '+' : '') + errMm.toFixed(1) + ' mm', L.cx + (good ? -1 : 1) * 120, topY - 10, good ? '#0E9E63' : '#E0472F', 30, 1.1, true);
      env.audio.crunch(good && absErr < 0.3);
      if (S.round >= 10) { setNewBar(pickNextFlavor()); }
      return true;
    }

    // Classic mode: 10 slices per bar reveals core motif
    S.lastSliceAgo = 0;
    S.combo = Math.min(99, S.combo + 1);
    if (S.combo > S.bestCombo) S.bestCombo = S.combo;
    S.round++;
    S.totalSlices++;
    S.score += 10 + S.combo * 2;
    if (S.score > S.bestScore) S.bestScore = S.score;
    S.knifeT = 0; S.shakeT = 0.18; S.flashT = 0.26;
    S.cutTargetBottom = L.soap.baseY - (L.soap.fullH - S.round * L.soap.step) - 14;

    spawnSlicePhysical(L, f, true);
    spawnParticles(L.cx, topY, f, L.boardW);
    // Keep only one active combo floater to avoid stacked text clutter
    S.floaters = S.floaters.filter(function (fl) { return fl.tag !== 'combo'; });
    var fxSafe = clamp(L.cx + (S.round % 2 ? -1 : 1) * (L.soap.w * 0.82), L.sx + 112, L.sx + L.sw - 112);
    var comboFl = { text: 'CRUNCH x' + S.combo, sub: S.round + ' / 10 slices', x: fxSafe, y: Math.max(L.bannerY + 64, topY - 40), color: f.accent, size: 22, age: 0, life: 0.95, pill: false, tag: 'combo' };
    S.floaters.push(comboFl);
    var firstOfFlavor = unlockFlavor(env, S.flavorIdx);
    if (firstOfFlavor) addFloater('NEW FLAVOR!', f.name, L.cx, L.soapTop - 52, '#E58E00', 28, 1.5, true);
    env.audio.crunch(!!f.hidden);
    saveProgress(env);

    if (S.round >= 10) {
      S.barState = 'celebrate';
      S.celebrateT = 1.45;
      S.barsFinished++;
      if (f.hidden) S.kingCount++;
      S.bannerT = 1.4;
      S.bannerText = f.name;
      spawnConfetti(L.cx, L.soap.baseY - L.soap.coreH, 220);
      addFloater('CORE REVEALED!', f.name, L.cx, L.bannerY + 78, f.hidden ? '#B542D9' : '#D98A00', 26, 1.42, true);
      env.audio.finish();
    }
    return true;
  }

  function computeNeedleMm() {
    return 5.5 + 4.5 * Math.sin(S.gaugePhase);
  }

  function spawnSlicePhysical(L, f, good) {
    var prevTop = L.soap.baseY - (L.soap.fullH - S.round * L.soap.step);
    var side = (S.totalSlices % 2 === 1) ? -1 : 1;
    var slw = L.soap.w * 0.46, slh = Math.max(22, L.soap.w * 0.17);
    S.slices.push({
      x: L.cx + (Math.random() - 0.5) * 16, y: prevTop - 8,
      vx: side * (360 + Math.random() * 240), vy: -(280 + Math.random() * 170),
      rot: (Math.random() - 0.5) * 0.2, vr: side * (5.5 + Math.random() * 4.5),
      w: slw, h: slh, side: side, age: 0,
      landY: L.boardY - 18 - (S.slices.length % 2) * 6,
      minLandX: L.cx - L.boardW * 0.44, maxLandX: L.cx + L.boardW * 0.44,
      targetRot: side * (0.12 + Math.random() * 0.38),
      landed: false, bounces: 0, alpha: 1, fade: false,
      skin: f.skin, skinDeep: f.skinDeep, core: f.core, flavorIdx: FLAVORS.indexOf(f), tint: !good
    });
    var activeCount = 0;
    for (var i = 0; i < S.slices.length; i++) if (!S.slices[i].fade) activeCount++;
    for (var j = 0; j < S.slices.length && activeCount > 8; j++) {
      if (!S.slices[j].fade) { S.slices[j].fade = true; activeCount--; }
    }
  }

  var LAST_L = null;
  function update(dt, env) {
    var L = LAST_L || computeLayout(env);
    S.lastSliceAgo += dt;
    if (S.mode === 'classic' && S.combo > 0 && S.lastSliceAgo > 1.5) S.combo = 0;
    if (S.mode === 'target' && S.scene === 'play' && !S.pickerOpen && S.orderStatus === 'active') {
      S.gaugePhase += dt * (2.9 + S.orderLevel * 0.22);
      S.orderTimeLeft = Math.max(0, S.orderTimeLeft - dt);
      S.needleMm = computeNeedleMm();
      if (S.orderTimeLeft <= 0) S.orderStatus = 'failed';
    }
    S.knifeT += dt;
    S.lift += ((S.barState === 'celebrate' ? 150 : 0) - S.lift) * Math.min(1, dt * 10);
    S.flashT = Math.max(0, S.flashT - dt);
    S.shakeT = Math.max(0, S.shakeT - dt);
    S.barIntroT = Math.max(0, S.barIntroT - dt);
    S.hiddenFlashT = Math.max(0, S.hiddenFlashT - dt);
    if (S.bannerT > 0) S.bannerT = Math.max(0, S.bannerT - dt);

    if (S.barState === 'celebrate' && S.scene === 'play') {
      S.celebrateT -= dt;
      if (S.celebrateT <= 0) setNewBar(pickNextFlavor());
    }

    var minX = env.stage.x + 46, maxX = env.stage.x + env.stage.w - 46;
    for (var i = S.slices.length - 1; i >= 0; i--) {
      var s = S.slices[i];
      s.age += dt;
      if (s.fade) { s.alpha -= dt * 3.6; if (s.alpha <= 0) { S.slices.splice(i, 1); continue; } }
      if (!s.landed) {
        s.vy += 1650 * dt;
        s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt;
        if (s.y >= s.landY && s.vy > 0) {
          if (s.bounces < 1) { s.y = s.landY; s.bounces++; s.vy = -Math.abs(s.vy) * 0.22; s.vx *= 0.32; s.vr *= 0.28; }
          else { s.landed = true; s.y = s.landY; s.rot += (s.targetRot - s.rot) * 0.6; }
        }
        var lo = Math.max(minX, s.minLandX || minX), hi = Math.min(maxX, s.maxLandX || maxX);
        if (s.x < lo) { s.x = lo; s.vx = Math.abs(s.vx) * 0.35; }
        if (s.x > hi) { s.x = hi; s.vx = -Math.abs(s.vx) * 0.35; }
      } else {
        s.rot += (s.targetRot - s.rot) * Math.min(1, dt * 12);
      }
    }
    for (var p = S.particles.length - 1; p >= 0; p--) {
      var pt = S.particles[p];
      pt.age += dt;
      if (pt.age >= pt.life) { S.particles.splice(p, 1); continue; }
      pt.vy += pt.g * dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.rot += pt.vr * dt;
    }
    for (var f = S.floaters.length - 1; f >= 0; f--) {
      S.floaters[f].age += dt;
      if (S.floaters[f].age >= S.floaters[f].life) S.floaters.splice(f, 1);
    }
  }

  function drawBackground(ctx, env) {
    var vw = env.vw, vh = env.vh;
    var g = ctx.createLinearGradient(0, 0, 0, vh);
    g.addColorStop(0, '#FFF4E4'); g.addColorStop(0.55, '#FBE4CF'); g.addColorStop(1, '#F2CEAE');
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
    // soft polka tile pattern full-bleed (no letterbox bars)
    ctx.fillStyle = 'rgba(210,145,95,0.08)';
    for (var y = 24; y < vh; y += 56) {
      for (var x = ((Math.floor(y / 56) % 2) ? 28 : 0); x < vw; x += 56) {
        ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      }
    }
    // ambient bokeh bubbles
    for (var i = 0; i < 12; i++) {
      var bx = (i * 197.3 + env.time * (6 + (i % 3) * 4)) % (vw + 80) - 40;
      var by = (i * 131.7) % vh;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.14 + (i % 3) * 0.04) + ')';
      ctx.beginPath(); ctx.arc(bx, by, 18 + (i % 4) * 9, 0, Math.PI * 2); ctx.fill();
    }
    // side wings decorative wood desk strip + warm edge seam
    if (env.landscape) {
      var st = env.stage;
      ctx.fillStyle = 'rgba(196,132,80,0.10)';
      ctx.fillRect(st.x - 2, 0, 2, vh); ctx.fillRect(st.x + st.w, 0, 2, vh);
    }
  }

  function drawBoard(ctx, L) {
    var bx = L.cx - L.boardW / 2, by = L.boardY - 6, bw = L.boardW, bh = 34;
    var rr = GC.rr;
    for (var sh = 3; sh >= 1; sh--) {
      ctx.fillStyle = 'rgba(110,65,30,' + (0.05 * sh) + ')';
      GC.ell(ctx, L.cx, by + bh + 2, bw * (0.5 + (3 - sh) * 0.03), 12 + (3 - sh) * 3); ctx.fill();
    }
    rr(ctx, bx, by + 10, bw, bh - 4, 14); ctx.fillStyle = '#9E6338'; ctx.fill();
    var g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, '#E5AA72'); g.addColorStop(1, '#C98752');
    rr(ctx, bx, by, bw, bh - 8, 14); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(120,68,30,0.3)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(140,80,40,0.16)'; ctx.lineWidth = 1.5;
    for (var i = 1; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(bx + 24, by + i * 6); ctx.lineTo(bx + bw - 24, by + i * 6 + (i % 2 ? 1 : -1)); ctx.stroke();
    }
  }

  function drawKnife(ctx, L, f, time) {
    var k = L.knife, ks = k.scale;
    var curTop = L.soap.baseY - (L.soap.fullH - S.round * L.soap.step);
    var rest = curTop - 26 * ks - S.lift;
    var bob = Math.sin(time * 2.6) * 3;
    var bottom = rest + bob, angle = -0.05 + Math.sin(time * 1.8) * 0.012;
    var t = S.knifeT;
    var target = S.cutTargetBottom || (curTop - 8);
    if (S.barState === 'celebrate') target = L.soap.baseY - L.soap.coreH - 16;
    if (t < 0.085) { var p = t / 0.085; bottom = rest + (target - rest) * p * p; angle = -0.05 * (1 - p); }
    else if (t < 0.135) { bottom = target; angle = 0; }
    else if (t < 0.265) { var r = (t - 0.135) / 0.13; var e = 1 - Math.pow(1 - r, 3); bottom = target + (rest - target) * e - Math.sin(r * Math.PI) * 12; angle = -0.05 * e - Math.sin(r * Math.PI) * 0.04; }

    if (S.flashT > 0) {
      var fa = clamp(S.flashT / 0.26, 0, 1);
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.92 * fa) + ')'; ctx.lineWidth = 9 * fa + 2;
      ctx.beginPath(); ctx.moveTo(k.cx - k.w * 0.6, bottom - 2); ctx.lineTo(k.cx + k.w * 0.58, bottom - 13); ctx.stroke();
      ctx.strokeStyle = GC.hexA(f.accent, 0.65 * fa); ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(k.cx - k.w * 0.64, bottom + 8); ctx.lineTo(k.cx + k.w * 0.64, bottom - 5); ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(k.cx, bottom); ctx.rotate(angle);
    var bw = k.w, bh = 50 * ks, hh = 86 * ks, hw = 76 * ks;
    // shadow of blade above cut line
    ctx.fillStyle = 'rgba(60,40,25,0.12)';
    GC.rr(ctx, -bw / 2 + 4, -bh + 5, bw, bh, 6); ctx.fill();
    // steel blade
    var bg = ctx.createLinearGradient(0, -bh, 0, 0);
    bg.addColorStop(0, '#E6EEF5'); bg.addColorStop(0.45, '#BCCCDA'); bg.addColorStop(0.85, '#F6FAFD'); bg.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-bw / 2, -bh); ctx.lineTo(bw / 2, -bh - 8 * ks); ctx.lineTo(bw / 2, -6 * ks); ctx.quadraticCurveTo(bw / 2 - 6 * ks, 0, bw / 2 - 16 * ks, 0);
    ctx.lineTo(-bw / 2 + 4 * ks, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7D92A3'; ctx.lineWidth = 2; ctx.stroke();
    // bevel stripe + blade sheen
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(-bw / 2 + 4, -7 * ks); ctx.lineTo(bw / 2 - 12 * ks, -9 * ks); ctx.lineTo(bw / 2 - 16 * ks, -2 * ks); ctx.lineTo(-bw / 2 + 4, -1 * ks); ctx.closePath(); ctx.fill();
    // handle
    var hg = ctx.createLinearGradient(-hw / 2, 0, hw / 2, 0);
    hg.addColorStop(0, '#6E3720'); hg.addColorStop(0.45, '#A85D38'); hg.addColorStop(1, '#5E2C19');
    GC.rr(ctx, -hw / 2, -bh - hh + 4, hw, hh, 12 * ks); ctx.fillStyle = hg; ctx.fill();
    ctx.strokeStyle = '#4E2414'; ctx.lineWidth = 2.5; ctx.stroke();
    GC.rr(ctx, -hw / 2 - 3, -bh - 6, hw + 6, 12 * ks, 4); ctx.fillStyle = '#D9DEE3'; ctx.fill();
    ctx.fillStyle = '#F5CE6B';
    for (var r = 0; r < 3; r++) { ctx.beginPath(); ctx.arc(0, -bh - hh + 20 * ks + r * 22 * ks, 4 * ks, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  function drawSoap(ctx, L, f, time) {
    var s = L.soap;
    var h = s.fullH - S.round * s.step;
    h = Math.max(s.coreH, h);
    var w = s.w;
    var topY = s.baseY - h;
    var introOff = 0;
    if (S.barIntroT > 0) { var bp = 1 - S.barIntroT / 0.32; introOff = -Math.pow(1 - bp, 3) * 64; }
    var shakeX = S.shakeT > 0 ? Math.sin(S.shakeT * 90) * S.shakeT * 18 : 0;

    ctx.save();
    for (var sh = 3; sh >= 1; sh--) {
      ctx.fillStyle = 'rgba(96,58,30,' + (0.055 * sh) + ')';
      GC.ell(ctx, s.cx, s.baseY + 4, w * (0.56 + (3 - sh) * 0.07), 13 + (3 - sh) * 4); ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(shakeX, introOff);
    var offX = w * 0.14, offY = -w * 0.1;
    // right 3D side face with embedded core stripe
    ctx.beginPath();
    ctx.moveTo(s.cx + w / 2 - 4, topY + 8); ctx.lineTo(s.cx + w / 2 + offX - 4, topY + offY + 8);
    ctx.lineTo(s.cx + w / 2 + offX - 4, s.baseY + offY); ctx.lineTo(s.cx + w / 2 - 4, s.baseY); ctx.closePath();
    ctx.fillStyle = f.side; ctx.fill();
    ctx.strokeStyle = 'rgba(80,45,30,0.18)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = GC.hexA(f.core, 0.85); ctx.lineWidth = Math.max(4, w * 0.06); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s.cx + w / 2 + offX * 0.45, topY + offY * 0.45 + 16); ctx.lineTo(s.cx + w / 2 + offX * 0.45, s.baseY + offY * 0.45 - 8); ctx.stroke();

    // top cross-section sandwich face
    var bx0 = s.cx - w / 2, by0 = topY;
    ctx.beginPath();
    ctx.moveTo(bx0 + 10, by0); ctx.lineTo(bx0 + 10 + offX, by0 + offY);
    ctx.lineTo(bx0 + w - 10 + offX, by0 + offY); ctx.lineTo(bx0 + w - 10, by0); ctx.closePath();
    ctx.fillStyle = coreGradient(ctx, f, bx0, by0 + offY, w, -offY); ctx.fill();
    ctx.lineWidth = 5.5; ctx.strokeStyle = f.skin; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx0 + 22, by0 - 4); ctx.lineTo(bx0 + w - 26, by0 - 8); ctx.stroke();

    // front skin body
    var rad = Math.min(26, h * 0.26);
    GC.rr(ctx, s.cx - w / 2, topY, w, h, rad); ctx.fillStyle = skinGradient(ctx, f, s.cx - w / 2, topY, w, h); ctx.fill();
    ctx.strokeStyle = f.id === 'charcoal' ? 'rgba(255,255,255,0.14)' : 'rgba(130,90,70,0.16)'; ctx.lineWidth = 2.2; ctx.stroke();

    ctx.save(); GC.rr(ctx, s.cx - w / 2, topY, w, h, rad); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.26)';
    GC.rr(ctx, s.cx - w / 2 + 12, topY + 16, 13, Math.max(10, h - 34), 7); ctx.fill();
    ctx.fillStyle = f.id === 'charcoal' ? 'rgba(255,255,255,0.10)' : 'rgba(120,80,60,0.055)';
    for (var p = 0; p < 22; p++) {
      ctx.fillRect(s.cx - w / 2 + 22 + ((p * 53) % 89) / 100 * (w - 42), topY + 18 + ((p * 31 + 7) % 83) / 100 * Math.max(8, h - 34), 2.4, 2.4);
    }
    ctx.restore();

    var my = S.round >= 10 ? topY + h * 0.5 : topY + h * 0.52;
    drawMotif(ctx, f.motif, s.cx + 2, my + 3, Math.min(36, Math.max(16, h * 0.32)), 'rgba(110,70,40,0.16)');
    drawMotif(ctx, f.motif, s.cx, my, Math.min(36, Math.max(16, h * 0.32)), f.id === 'rainbow' ? '#DE63E8' : f.accent);
    ctx.restore();
    return topY + introOff;
  }

  function drawSlice(ctx, s) {
    ctx.save(); ctx.globalAlpha = clamp(s.alpha, 0, 1);
    ctx.translate(s.x, s.y); ctx.rotate(s.rot);
    GC.rr(ctx, -s.w / 2 + 8, -s.h / 2 - 7, s.w, s.h, 6); ctx.fillStyle = s.skinDeep; ctx.fill();
    GC.rr(ctx, -s.w / 2, -s.h / 2, s.w, s.h, 7); ctx.fillStyle = s.skin; ctx.fill();
    var f = FLAVORS[s.flavorIdx] || FLAVORS[0];
    GC.rr(ctx, -s.w / 2 + 5, -s.h / 2 + 5, s.w - 10, s.h - 10, 4);
    ctx.fillStyle = coreGradient(ctx, f, -s.w / 2, -s.h / 2, s.w, s.h); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,40,0.2)'; ctx.lineWidth = 1.4;
    GC.rr(ctx, -s.w / 2, -s.h / 2, s.w, s.h, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.fillRect(-s.w / 2 + 9, -s.h / 2 + 7, s.w * 0.28, 2.5);
    ctx.restore();
  }

  function drawParticlesAndFloaters(ctx) {
    var T = GC.TAU, rr = GC.rr;
    for (var i = 0; i < S.particles.length; i++) {
      var p = S.particles[i], t = p.age / p.life;
      var alpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      ctx.save(); ctx.globalAlpha = clamp(alpha, 0, 1); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.shape === 0) { ctx.fillStyle = p.color; rr(ctx, -p.size * 0.7, -p.size * 0.42, p.size * 1.4, p.size * 0.84, 2.5); ctx.fill(); }
      else if (p.shape === 1) {
        ctx.lineCap = 'round'; ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.48;
        ctx.beginPath(); ctx.arc(0, 0, p.size * 0.56, 0.1, 4.6); ctx.stroke();
      } else {
        ctx.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(p.age * 14 + p.flutter)));
        ctx.fillStyle = p.color; ctx.fillRect(-p.size * 0.65, -p.size * 0.42, p.size * 1.3, p.size * 0.84);
      }
      ctx.restore();
    }
    void T;
    for (var f = 0; f < S.floaters.length; f++) {
      var fl = S.floaters[f], ft = fl.age / fl.life;
      var fa = ft < 0.75 ? 1 : (1 - ft) / 0.25;
      var yy = fl.y - fl.age * 48;
      ctx.save(); ctx.globalAlpha = clamp(fa, 0, 1);
      if (fl.pill) {
        ctx.font = GC.font(900, fl.size);
        var pw = Math.max(ctx.measureText(fl.text).width, fl.sub ? 120 : 0) + 34;
        rr(ctx, fl.x - pw / 2, yy - 24, pw, fl.sub ? 54 : 44, 22);
        ctx.fillStyle = 'rgba(255,252,246,0.95)'; ctx.fill();
        ctx.strokeStyle = fl.color; ctx.lineWidth = 2.5; ctx.stroke();
        GC.fitText(ctx, fl.text, fl.x, yy - (fl.sub ? 7 : 1), pw - 18, fl.size, fl.color, 'center', 900);
        if (fl.sub) GC.fitText(ctx, fl.sub, fl.x, yy + 15, pw - 18, 15, '#5C4A3E', 'center', 700);
      } else {
        GC.fitText(ctx, fl.text, fl.x, yy, 260, fl.size, fl.color, 'center', 900, '#FFFFFF', 5);
        if (fl.sub) GC.fitText(ctx, fl.sub, fl.x, yy + 22, 220, 16, '#6B4E3E', 'center', 800, '#FFFFFF', 4);
      }
      ctx.restore();
    }
  }

  function drawGauge(ctx, L) {
    var g = L.gauge, rr = GC.rr;
    rr(ctx, g.x, g.y, g.w, g.h, 16); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
    ctx.strokeStyle = 'rgba(160,110,70,0.32)'; ctx.lineWidth = 2; ctx.stroke();
    GC.fitText(ctx, 'Target ' + S.orderTargetMm.toFixed(1) + 'mm (±' + S.orderTolMm.toFixed(1) + ')', g.x + 14, g.y + 13, g.w * 0.56, 12.5, '#6B4A35', 'left', 900);
    GC.fitText(ctx, 'Good ' + S.orderGood + '/' + S.orderGoal + ' · ' + S.orderCutsLeft + ' cuts', g.x + g.w - 12, g.y + 13, g.w * 0.44, 12, '#1B9454', 'right', 900);
    var trackX = g.x + 14, trackW = g.w - 28, trackY = g.y + 31, trackH = 10;
    rr(ctx, trackX, trackY, trackW, trackH, 5); ctx.fillStyle = '#E9D8C6'; ctx.fill();
    var lMm = clamp(S.orderTargetMm - S.orderTolMm, 1, 10), rMm = clamp(S.orderTargetMm + S.orderTolMm, 1, 10);
    var bx = trackX + (lMm - 1) / 9 * trackW, bw = Math.max(6, (rMm - lMm) / 9 * trackW);
    rr(ctx, bx - 2, trackY - 4, bw + 4, trackH + 8, 7); ctx.fillStyle = 'rgba(46,204,113,0.24)'; ctx.fill();
    rr(ctx, bx, trackY - 1, bw, trackH + 2, 4); ctx.fillStyle = '#27C26D'; ctx.fill();
    var nx = trackX + (clamp(S.needleMm, 1, 10) - 1) / 9 * trackW;
    ctx.strokeStyle = '#2B2F38'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(nx, trackY - 4); ctx.lineTo(nx, trackY + trackH + 4); ctx.stroke();
    ctx.fillStyle = '#FF4F6D';
    ctx.beginPath(); ctx.moveTo(nx, trackY - 2); ctx.lineTo(nx - 6, trackY - 11); ctx.lineTo(nx + 6, trackY - 11); ctx.closePath(); ctx.fill();
  }

  function drawCollection(ctx, L, env) {
    var rr = GC.rr;
    if (L.wings) {
      var p = L.rightPanel;
      rr(ctx, p.x - 6, L.rightPanel.y - 8, p.w + 12, 6 * (L.cards[0].h + 8) + 48, 18);
      ctx.fillStyle = 'rgba(255,252,247,0.58)'; ctx.fill();
      GC.fitText(ctx, 'Flavors ' + S.dex.length + '/6', p.x + p.w / 2, L.rightPanel.y + 12, p.w, 15, '#7A4A2E', 'center', 900);
    }
    for (var i = 0; i < 6; i++) {
      var c = L.cards[i], f = FLAVORS[i];
      var un = S.dex.indexOf(f.id) >= 0;
      var active = S.scene === 'play' && S.flavorIdx === i;
      ctx.save();
      if (f.hidden) ctx.setLineDash(un || active ? [] : [5, 4]);
      rr(ctx, c.x, c.y, c.w, c.h, 12);
      ctx.fillStyle = un || active ? '#FFFCF6' : 'rgba(255,252,246,0.75)'; ctx.fill();
      ctx.lineWidth = active ? 3 : 2; ctx.strokeStyle = active ? f.accent : (f.hidden ? '#D6AE5A' : (un ? f.accent : '#CFC4B7')); ctx.stroke();
      ctx.setLineDash([]);
      if (L.wings) {
        drawMiniSoap(ctx, f, c.x + 27, c.cy, 34, 26, un || (active && i !== 5));
        GC.fitText(ctx, un || active ? f.short : (f.hidden ? 'Secret' : f.short), c.x + 48 + (c.w - 52) / 2, c.cy - (un ? 8 : 0), c.w - 54, 12, un || active ? f.ink : '#9B9084', 'center', 800);
        if (un) GC.fitText(ctx, f.hidden ? 'RARE' : 'Found', c.x + 48 + (c.w - 52) / 2, c.cy + 11, c.w - 56, 10, f.hidden ? '#C58A12' : '#2B9E6A', 'center', 700);
      } else {
        drawMiniSoap(ctx, f, c.cx, c.y + 19, 32, 22, un);
        GC.fitText(ctx, un ? f.short : (f.hidden ? '?' : f.short), c.cx, c.y + 42, c.w - 6, 10.5, un ? f.ink : '#9B9084', 'center', 800);
      }
      ctx.restore();
      env.buttons.push({ id: 'flavor-card-' + i, x: c.x, y: c.y, w: c.w, h: c.h, label: f.name, action: function (ix) {
        return function (e) {
          if (ix >= 0) {
            if (S.dex.indexOf(FLAVORS[ix].id) >= 0) { setNewBar(ix); env.audio.click(); env.toast(FLAVORS[ix].name); }
            else env.toast('Locked: ' + FLAVORS[ix].name + ' — slice bars or use Pick Flavor!');
          }
        };
      }(i) });
    }
  }

  function drawLeftPanel(ctx, L, env) {
    if (!L.wings) return;
    var p = L.leftPanel, rr = GC.rr;
    rr(ctx, p.x - 2, p.y - 8, p.w + 4, 236, 18); ctx.fillStyle = 'rgba(255,252,247,0.62)'; ctx.fill();
    GC.fitText(ctx, S.mode === 'target' ? 'Order #' + S.orderLevel : 'Score', p.x + p.w / 2, p.y + 14, p.w - 8, 13, '#8C5A3B', 'center', 800);
    GC.fitText(ctx, String(S.mode === 'target' ? S.orderScore : S.score), p.x + p.w / 2, p.y + 42, p.w - 8, 28, '#E83E6E', 'center', 900);
    GC.text(ctx, 'Best ' + S.bestScore, p.x + p.w / 2, p.y + 70, 12, '#8C6A50', 'center', 700);
    ctx.fillStyle = 'rgba(160,110,70,0.2)'; ctx.fillRect(p.x + 12, p.y + 88, p.w - 24, 1.5);
    GC.text(ctx, 'Bars cut', p.x + p.w / 2, p.y + 110, 12, '#8C6A50', 'center', 700);
    GC.text(ctx, String(S.barsFinished), p.x + p.w / 2, p.y + 130, 22, '#5B3622', 'center', 900);
    GC.text(ctx, 'Total slices', p.x + p.w / 2, p.y + 160, 12, '#8C6A50', 'center', 700);
    GC.text(ctx, String(S.totalSlices), p.x + p.w / 2, p.y + 180, 20, '#5B3622', 'center', 900);
    if (S.combo > 1 && S.mode === 'classic') {
      GC.fitText(ctx, 'COMBO x' + S.combo, p.x + p.w / 2, p.y + 214, p.w - 8, 16, '#FF5C8A', 'center', 900);
    } else if (S.mode === 'target') {
      GC.fitText(ctx, Math.ceil(S.orderTimeLeft) + 's left', p.x + p.w / 2, p.y + 214, p.w - 8, 15, S.orderTimeLeft < 15 ? '#E0442E' : '#2487B8', 'center', 900);
    }
  }

  function renderPlay(ctx, env, L) {
    var f = FLAVORS[S.flavorIdx];
    drawBackground(ctx, env);
    drawLeftPanel(ctx, L, env);
    drawBoard(ctx, L);
    // landed & flying slices behind/around board
    for (var i = 0; i < S.slices.length; i++) drawSlice(ctx, S.slices[i]);
    drawSoap(ctx, L, f, env.time);
    drawKnife(ctx, L, f, env.time);

    // Flavor banner (centered inside stage, below top buttons)
    GC.fitText(ctx, f.name, L.cx, L.bannerY - 4, Math.min(L.sw - 190, 440), 23, f.ink, 'center', 900);
    if (S.mode === 'target' && S.scene === 'play') {
      drawGauge(ctx, L);
    } else if (S.mode === 'classic' && S.bannerT <= 0) {
      GC.text(ctx, 'Slice ' + Math.min(10, S.round) + '/10  ·  Bars ' + S.barsFinished + '  ·  Best ' + S.bestScore, L.cx, L.bannerY + 20, 14, '#8C6246', 'center', 700);
    }

    drawParticlesAndFloaters(ctx);

    // Action buttons
    var b = L.btnSlice, b2 = L.btnChange, br = L.btnReward;
    var canSlice = S.barState === 'cutting' && !S.pickerOpen && S.orderStatus !== 'done';
    env.drawButton({ id: 'slice', x: b.x, y: b.y, w: b.w, h: b.h, label: S.mode === 'target' ? 'Cut Now!' : 'Slice!', fontSize: 23, bg: canSlice ? '#FF6E93' : '#D8C8BC', bg2: canSlice ? '#E8456E' : '#C6B4A6', fg: '#FFFFFF', border: canSlice ? '#C42B53' : '#B0A093', shadow: 'rgba(180,40,80,0.25)', disabled: false, action: function (e) { doSlice(e, computeLayout(e)); } });
    env.drawButton({ id: 'change', x: b2.x, y: b2.y, w: b2.w, h: b2.h, label: 'Change Bar', fontSize: L.mode === 'portrait' ? 17 : 19, bg: '#FFFDF8', bg2: '#F7E8D7', fg: '#7A4628', border: '#D9A879', action: function (e) {
      if (S.pickerOpen) return;
      e.Platform.interstitial('next', 'change-bar', function () { setNewBar(pickNextFlavor()); e.audio.click(); e.toast(FLAVORS[S.flavorIdx].name, 1.4); });
    } });

    if (env.Platform.rewardsEnabled) {
      env.drawButton({ id: 'reward', x: br.x, y: br.y, w: br.w, h: br.h, label: 'Watch Ad: Pick Flavor', fontSize: L.mode === 'portrait' ? 18 : 17.5, bg: '#FFE9A8', bg2: '#FFD05A', fg: '#6B3E08', border: '#D79A1B', shadow: 'rgba(180,120,10,0.22)', action: function (e) {
        if (S.pickerOpen) return;
        e.Platform.rewarded('pick-flavor', function () {
          S.pickerOpen = true; S.pickerFromReward = true;
          env.audio.chime(1);
        });
      } });
    } else {
      env.drawButton({ id: 'pick-flavor', x: br.x, y: br.y, w: br.w, h: br.h, label: 'Pick Any Flavor', fontSize: L.mode === 'portrait' ? 18 : 17.5, bg: '#FFE9A8', bg2: '#FFD05A', fg: '#6B3E08', border: '#D79A1B', action: function (e) { S.pickerOpen = true; S.pickerFromReward = false; e.audio.click(); } });
    }
    drawCollection(ctx, L, env);
  }

  function renderMenu(ctx, env, L) {
    drawBackground(ctx, env);
    var cx = L.cx, vh = env.vh;
    var heroBase = clamp(vh * 0.33, 178, 248), heroH = heroBase * 0.6;
    var f0 = FLAVORS[0], f1 = FLAVORS[5], f2 = FLAVORS[1];
    drawMiniSoap(ctx, f0, cx - Math.min(230, L.sw * 0.32), heroBase - 34, 92, 66, true);
    drawMiniSoap(ctx, f2, cx + Math.min(230, L.sw * 0.32), heroBase - 34, 92, 66, true);
    var savedRound = S.round, savedBarState = S.barState;
    S.round = 0; S.barState = 'cutting';
    var heroL = { soap: { cx: cx, w: heroH * 0.95, fullH: heroH, baseY: heroBase, coreH: heroH * 0.2, step: 12 }, cx: cx, boardY: heroBase };
    drawSoap(ctx, heroL, f1, env.time);
    S.round = savedRound; S.barState = savedBarState;
    drawBoard(ctx, { cx: cx, boardY: heroBase, boardW: Math.min(460, L.sw * 0.62) });

    var titleY = heroBase + Math.max(44, vh * 0.085);
    GC.fitText(ctx, 'SOAP SLICE', cx, titleY, L.sw - 40, 48, '#E83E6E', 'center', 900, '#FFFFFF', 8);
    GC.fitText(ctx, 'ASMR', cx, titleY + 40, 200, 30, '#24876A', 'center', 900, '#FFFFFF', 6);
    GC.fitText(ctx, 'Crunchy cuts. Rich fillings. 6 flavors to collect.', cx, titleY + 76, L.sw - 40, 16, '#7A5138', 'center', 700);

    var bw = Math.min(400, L.sw - 48), bx = cx - bw / 2;
    var y1 = titleY + 96, bh = 60;
    env.drawButton({ id: 'play-classic', x: bx, y: y1, w: bw, h: bh, label: 'Classic ASMR', sub: 'Endless slicing · Combo bonus', fontSize: 22, bg: '#FF6E93', bg2: '#E8456E', fg: '#FFFFFF', border: '#C42B53', shadow: 'rgba(180,40,80,0.28)', action: function (e) { e.Platform.interstitial('start', 'start-classic', function () {}); startGame(e, 'classic'); e.audio.click(); } });
    env.drawButton({ id: 'play-target', x: bx, y: y1 + bh + 12, w: bw, h: bh, label: 'Slice to Target', sub: 'Match thickness orders', fontSize: 22, bg: '#5CD6A6', bg2: '#28B884', fg: '#FFFFFF', border: '#178A5E', shadow: 'rgba(20,130,90,0.25)', action: function (e) { e.Platform.interstitial('start', 'start-target', function () {}); startGame(e, 'target'); e.audio.click(); } });

    var footY = y1 + 2 * bh + 12 + 26;
    if (footY < vh - 22) {
      GC.fitText(ctx, 'Flavors ' + S.dex.length + '/6   ·   Best Score ' + S.bestScore, cx, footY, L.sw - 32, 14, '#7A5138', 'center', 800);
    }
    if (vh - footY > 86) {
      GC.fitText(ctx, 'Click soap or press Space to slice  ·  R: new bar', cx, footY + 22, L.sw - 24, 13, '#8E6B52', 'center', 600);
      var showY = footY + 62;
      if (showY < vh - 30) {
        var span = Math.min(L.sw - 90, 480);
        for (var m = 0; m < 6; m++) {
          var mx = cx - span / 2 + span * (m / 5);
          drawMiniSoap(ctx, FLAVORS[m], mx, showY, 46, 34, S.dex.indexOf(FLAVORS[m].id) >= 0);
        }
      }
    }
  }

  function renderOrderEnd(ctx, env, L) {
    var rr = GC.rr;
    ctx.fillStyle = 'rgba(50,32,20,0.38)'; ctx.fillRect(0, 0, env.vw, env.vh);
    var w = Math.min(L.sw - 32, 460), h = 330, x = L.cx - w / 2, y = (env.vh - h) / 2;
    rr(ctx, x, y, w, h, 26); ctx.fillStyle = '#FFFBF4'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#E5B98A'; ctx.stroke();
    var win = S.orderStatus === 'done';
    GC.fitText(ctx, win ? 'Order Complete!' : 'Order Failed', L.cx, y + 44, w - 30, 30, win ? '#189B5E' : '#DE4634', 'center', 900);
    if (win) {
      for (var i = 0; i < 3; i++) drawMotif(ctx, 1, L.cx + (i - 1) * 54, y + 96, 42, i < S.orderStars ? '#F6B915' : '#E5DDD2');
    }
    GC.text(ctx, 'Order #' + S.orderLevel + ' · Target ' + S.orderTargetMm.toFixed(1) + ' mm', L.cx, y + (win ? 140 : 102), 17, '#6B4A35', 'center', 700);
    GC.text(ctx, 'Good slices ' + S.orderGood + '/' + S.orderGoal + '   ·   Score ' + S.orderScore, L.cx, y + (win ? 168 : 132), 17, '#3B2A20', 'center', 800);
    var bw = w - 80;
    env.drawButton({ id: win ? 'next-order' : 'retry-order', x: x + 40, y: y + h - 128, w: bw, h: 54, label: win ? 'Next Order' : 'Try Again', fontSize: 21, bg: '#5CD6A6', bg2: '#28B884', fg: '#FFFFFF', border: '#178A5E', action: function (e) {
      var nextLv = win ? S.orderLevel + 1 : S.orderLevel;
      e.Platform.interstitial('next', 'next-order', function () { startOrder(e, nextLv); });
    } });
    env.drawButton({ id: 'order-menu', x: x + 40, y: y + h - 64, w: bw, h: 46, label: 'Back to Menu', fontSize: 17, bg: '#FFF3E2', bg2: '#F5E2C8', fg: '#7A4A2E', border: '#DDB68E', action: function (e) { S.scene = 'menu'; S.orderStatus = 'active'; e.audio.click(); } });
  }

  function renderPicker(ctx, env, L) {
    var rr = GC.rr;
    ctx.fillStyle = 'rgba(44,28,18,0.55)'; ctx.fillRect(0, 0, env.vw, env.vh);
    var cols = 2, rows = 3;
    var w = Math.min(L.sw - 24, 540), h = Math.min(env.vh - 36, 500);
    var x = L.cx - w / 2, y = (env.vh - h) / 2;
    rr(ctx, x, y, w, h, 26); ctx.fillStyle = '#FFFBF4'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = '#F2C25B'; ctx.stroke();
    GC.fitText(ctx, S.pickerFromReward ? 'Choose Your Reward Flavor!' : 'Pick a Flavor', L.cx, y + 34, w - 30, 25, '#C9780B', 'center', 900);
    GC.text(ctx, 'Tap any bar to unlock & slice it now', L.cx, y + 66, 15, '#7A5A3C', 'center', 700);
    var pad = 20, gap = 12, top = y + 86;
    var bottomReserve = 66;
    var cw = (w - pad * 2 - gap) / cols;
    var ch = (h - (top - y) - bottomReserve - gap * (rows - 1) - 12) / rows;
    for (var i = 0; i < 6; i++) {
      var c = i % cols, r = Math.floor(i / cols);
      var fx = x + pad + c * (cw + gap), fy = top + r * (ch + gap);
      var f = FLAVORS[i], un = S.dex.indexOf(f.id) >= 0;
      ctx.save();
      rr(ctx, fx, fy, cw, ch, 14); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = f.hidden ? '#E3A21B' : f.accent; ctx.stroke();
      var mw = Math.min(56, cw * 0.26), mh = mw * 0.74;
      drawMiniSoap(ctx, f, fx + 16 + mw / 2, fy + ch / 2 - (un ? 0 : 0), mw, mh, true);
      GC.fitText(ctx, f.name, fx + 26 + mw + (cw - mw - 38) / 2, fy + ch / 2 - 10, cw - mw - 40, 14.5, f.ink, 'center', 900);
      GC.fitText(ctx, un ? 'Unlocked · Select' : 'Unlock Now!', fx + 26 + mw + (cw - mw - 38) / 2, fy + ch / 2 + 13, cw - mw - 40, 12, un ? '#1B9454' : '#D98900', 'center', 800);
      ctx.restore();
      env.buttons.push({ id: 'pick-flavor-' + i, x: fx, y: fy, w: cw, h: ch, label: f.name, action: function (idx) {
        return function (e) {
          unlockFlavor(e, idx); setNewBar(idx); S.pickerOpen = false;
          if (S.mode === 'target' && S.orderStatus !== 'active') startOrder(e, S.orderLevel);
          e.audio.crunch(idx === 5); saveProgress(e);
          e.toast('Loaded: ' + FLAVORS[idx].name, 1.8);
        };
      }(i) });
    }
    env.drawButton({ id: 'picker-close', x: L.cx - 90, y: y + h - 56, w: 180, h: 46, label: 'Close', fontSize: 17, bg: '#F4EAE0', bg2: '#E8D8C8', fg: '#6B4A35', border: '#CDB29A', action: function (e) { S.pickerOpen = false; e.audio.click(); } });
  }

  function render(ctx, env) {
    var L = computeLayout(env); LAST_L = L;
    if (S.scene === 'menu') renderMenu(ctx, env, L);
    else {
      renderPlay(ctx, env, L);
      if (S.mode === 'target' && (S.orderStatus === 'done' || S.orderStatus === 'failed') && !S.pickerOpen) renderOrderEnd(ctx, env, L);
    }
  }

  function renderOverlay(ctx, env) {
    if (S.pickerOpen) renderPicker(ctx, env, computeLayout(env));
  }

  function drawPosterSoap(ctx, f, x, y, w, h, rot, cutRatio) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    var hRem = h * (cutRatio || 1);
    var topY = -h / 2 + (h - hRem) / 2, wHalf = w / 2;
    var offX = w * 0.15, offY = -w * 0.11;
    ctx.beginPath();
    ctx.moveTo(wHalf - 6, topY + 14); ctx.lineTo(wHalf + offX - 6, topY + offY + 14);
    ctx.lineTo(wHalf + offX - 6, h / 2 - 8 + offY); ctx.lineTo(wHalf - 6, h / 2 - 8); ctx.closePath();
    ctx.fillStyle = f.side; ctx.fill();
    ctx.strokeStyle = f.core; ctx.lineWidth = w * 0.065; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(wHalf + offX * 0.45, topY + offY * 0.45 + 24); ctx.lineTo(wHalf + offX * 0.45, h / 2 - 26 + offY * 0.45); ctx.stroke();
    var bx0 = -wHalf, by0 = topY;
    ctx.beginPath();
    ctx.moveTo(bx0 + 14, by0); ctx.lineTo(bx0 + 14 + offX, by0 + offY); ctx.lineTo(bx0 + w - 14 + offX, by0 + offY); ctx.lineTo(bx0 + w - 14, by0); ctx.closePath();
    ctx.fillStyle = coreGradient(ctx, f, bx0, by0 + offY, w, -offY); ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = f.skin; ctx.stroke();
    GC.rr(ctx, -wHalf, topY, w, hRem - 4, 34); ctx.fillStyle = skinGradient(ctx, f, -wHalf, topY, w, hRem); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,30,0.18)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; GC.rr(ctx, -wHalf + 18, topY + 26, 20, Math.max(20, hRem - 60), 10); ctx.fill();
    drawMotif(ctx, f.motif, 2, topY + hRem * 0.54 + 3, Math.min(62, hRem * 0.3), 'rgba(110,70,40,0.2)');
    drawMotif(ctx, f.motif, 0, topY + hRem * 0.54, Math.min(62, hRem * 0.3), f.id === 'rainbow' ? '#DE63E8' : f.accent);
    ctx.restore();
  }

  function renderPromo(ctx, w, h, kind) {
    var portrait = h > w;
    var bg = ctx.createLinearGradient(0, 0, w * 0.4, h);
    bg.addColorStop(0, '#FFF3DE'); bg.addColorStop(0.5, '#FFD6E4'); bg.addColorStop(1, '#D7F6EC');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    // rich radial glow + bubbles + confetti art
    for (var i = 0; i < 26; i++) {
      var bx = ((i * 311.7) % 1.03) * w, by = ((i * 173.3) % 1.02) * h;
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.32)' : 'rgba(255,92,138,0.10)';
      ctx.beginPath(); ctx.arc(bx, by, (24 + (i % 5) * 18) * (w / 1280), 0, Math.PI * 2); ctx.fill();
    }
    // scattered mini slices around hero (kept inside 10% safe margins)
    var slicePos = portrait ? [[0.22, 0.36], [0.78, 0.34], [0.2, 0.62], [0.8, 0.63], [0.3, 0.7], [0.72, 0.71]] : [[0.14, 0.2], [0.86, 0.2], [0.13, 0.5], [0.87, 0.5], [0.16, 0.74], [0.84, 0.74]];
    for (var s = 0; s < slicePos.length; s++) {
      var fS = FLAVORS[(s * 2) % 6];
      drawPosterSoap(ctx, fS, w * slicePos[s][0], h * slicePos[s][1], w * 0.085, h * 0.075, (s - 2.5) * 0.32, 0.5);
    }
    // Hero soap trio & knife for portrait branch only (landscape draws its own non-overlapping layout)
    if (portrait) {
      drawPosterSoap(ctx, FLAVORS[0], w * 0.29, h * 0.50, w * 0.26, h * 0.20, -0.18, 0.9);
      drawPosterSoap(ctx, FLAVORS[1], w * 0.72, h * 0.50, w * 0.26, h * 0.20, 0.2, 0.9);
      drawPosterSoap(ctx, FLAVORS[5], w * 0.50, h * 0.52, w * 0.32, h * 0.23, -0.04, 0.86);
    }
    if (portrait) {
    ctx.save();
    var kx = w * 0.50, ky = h * 0.40, kRot = -0.09;
    ctx.translate(kx, ky); ctx.rotate(kRot);
    var bw = portrait ? w * 0.52 : w * 0.34, bh = h * 0.055, hh = h * 0.085, hw = w * (portrait ? 0.11 : 0.055);
    var bg2 = ctx.createLinearGradient(0, -bh, 0, 0); bg2.addColorStop(0, '#DCE8F2'); bg2.addColorStop(0.6, '#A8BCCB'); bg2.addColorStop(1, '#FFFFFF');
    ctx.fillStyle = bg2;
    ctx.beginPath(); ctx.moveTo(-bw / 2, -bh); ctx.lineTo(bw / 2, -bh - 16); ctx.lineTo(bw / 2, -8); ctx.lineTo(-bw / 2 + 8, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6E8597'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-bw * 0.46, -10, bw * 0.88, 5);
    var hg = ctx.createLinearGradient(-hw / 2, 0, hw / 2, 0); hg.addColorStop(0, '#6E3720'); hg.addColorStop(0.5, '#AD603A'); hg.addColorStop(1, '#5E2C19');
    GC.rr(ctx, -hw / 2, -bh - hh, hw, hh, 22); ctx.fillStyle = hg; ctx.fill();
    ctx.strokeStyle = '#4E2414'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#F5CE6B';
    for (var r = 0; r < 3; r++) {       ctx.beginPath(); ctx.arc(0, -bh - hh + hh * (0.22 + r * 0.28), Math.max(6, hw * 0.07), 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    }

    // Title lockup (top safe area, crisp stroke for contrast)
    if (portrait) {
      GC.fitText(ctx, 'SOAP SLICE', w / 2, h * 0.145, w * 0.78, 118, '#E83E6E', 'center', 900, '#FFFFFF', 18);
      GC.fitText(ctx, 'ASMR', w / 2, h * 0.225, w * 0.46, 96, '#24876A', 'center', 900, '#FFFFFF', 14);
      GC.fitText(ctx, '6 Rich Fillings to Collect!', w / 2, h * 0.79, w * 0.8, 44, '#6B3542', 'center', 900, '#FFFFFF', 8);
      GC.fitText(ctx, 'Slice · Crunch · Relax', w / 2, h * 0.835, w * 0.8, 34, '#7A5138', 'center', 800);
      drawMiniSoap(ctx, FLAVORS[3], w * 0.28, h * 0.885, 92, 66, true);
      drawMiniSoap(ctx, FLAVORS[2], w * 0.40, h * 0.89, 92, 66, true);
      drawMiniSoap(ctx, FLAVORS[4], w * 0.52, h * 0.885, 92, 66, true);
      drawMiniSoap(ctx, FLAVORS[0], w * 0.64, h * 0.89, 92, 66, true);
      drawMiniSoap(ctx, FLAVORS[5], w * 0.75, h * 0.885, 92, 66, true);
    } else {
      var tSize = Math.min(h * 0.115, w * 0.088);
      var t1y = h * 0.10 + tSize * 0.5, t2y = t1y + tSize * 0.98;
      var bh2 = h * 0.046, hh2 = h * 0.072;
      var ky2 = t2y + tSize * 0.5 + (bh2 + hh2) + h * 0.025;
      // Repaint knife in computed slot (previous decorative knife at old pos is overdrawn by bg patch? draw cleanly below)
      ctx.save(); ctx.translate(w / 2, ky2); ctx.rotate(-0.08);
      var bw2 = w * (w / h > 1.5 ? 0.34 : 0.46), hw2 = bw2 * 0.16;
      var bg3 = ctx.createLinearGradient(0, -bh2, 0, 0); bg3.addColorStop(0, '#DCE8F2'); bg3.addColorStop(0.6, '#A8BCCB'); bg3.addColorStop(1, '#FFFFFF');
      ctx.fillStyle = bg3;
      ctx.beginPath(); ctx.moveTo(-bw2 / 2, -bh2); ctx.lineTo(bw2 / 2, -bh2 - 12); ctx.lineTo(bw2 / 2, -7); ctx.lineTo(-bw2 / 2 + 8, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6E8597'; ctx.lineWidth = Math.max(2, w * 0.0025); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-bw2 * 0.45, -9, bw2 * 0.88, 4);
      var hg2 = ctx.createLinearGradient(-hw2 / 2, 0, hw2 / 2, 0); hg2.addColorStop(0, '#6E3720'); hg2.addColorStop(0.5, '#AD603A'); hg2.addColorStop(1, '#5E2C19');
      GC.rr(ctx, -hw2 / 2, -bh2 - hh2, hw2, hh2, Math.min(18, hw2 * 0.2)); ctx.fillStyle = hg2; ctx.fill();
      ctx.strokeStyle = '#4E2414'; ctx.lineWidth = Math.max(2, w * 0.0025); ctx.stroke();
      ctx.fillStyle = '#F5CE6B';
      for (var r2 = 0; r2 < 3; r2++) { ctx.beginPath(); ctx.arc(0, -bh2 - hh2 + hh2 * (0.22 + r2 * 0.28), Math.max(4, hw2 * 0.07), 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      // Hero soaps below knife
      var hH = Math.min(h * 0.265, w * 0.22), hW = hH * 0.66;
      var heroCY = ky2 + h * 0.012 + hH * 0.5;
      drawPosterSoap(ctx, FLAVORS[0], w * 0.33, heroCY, hW, hH, -0.15, 0.92);
      drawPosterSoap(ctx, FLAVORS[1], w * 0.67, heroCY, hW, hH, 0.16, 0.92);
      drawPosterSoap(ctx, FLAVORS[5], w * 0.50, heroCY + h * 0.012, hW * 1.18, hH * 1.1, -0.03, 0.9);
      GC.fitText(ctx, 'SOAP SLICE', w / 2, t1y, w * 0.66, tSize, '#E83E6E', 'center', 900, '#FFFFFF', Math.max(6, tSize * 0.13));
      GC.fitText(ctx, 'ASMR', w / 2, t2y, w * 0.28, tSize * 0.64, '#24876A', 'center', 900, '#FFFFFF', Math.max(5, tSize * 0.1));
      GC.fitText(ctx, 'Slice · Crunch · Collect All 6 Flavors', w / 2, h * 0.89, w * 0.78, Math.min(40, w * 0.038), '#6B3542', 'center', 900, '#FFFFFF', 7);
    }
}

  var def = {
    saveKey: 'soapSliceOverseasSaveV1',
    init: function (env) {
      var s = env.loadSaved();
      S.bestScore = Math.max(0, Number(s.bestScore) || 0);
      S.totalSlices = Math.max(0, Number(s.totalSlices) || 0);
      S.barsFinished = Math.max(0, Number(s.barsFinished) || 0);
      S.kingCount = Math.max(0, Number(s.kingCount) || 0);
      if (Array.isArray(s.dex)) S.dex = s.dex.filter(function (id) { return FLAVORS.some(function (f) { return f.id === id; }); });
    },
    showHome: function () { return S.scene === 'play'; },
    goHome: function (env) { S.scene = 'menu'; S.pickerOpen = false; env.audio.click(); },
    update: update,
    render: render,
    renderOverlay: renderOverlay,
    renderPromo: renderPromo,
    onTap: function (x, y, env) {
      if (S.pickerOpen || S.scene !== 'play') return;
      var L = computeLayout(env);
      if (x >= L.mainHit.x - 40 && x <= L.mainHit.x + L.mainHit.w + 40 && y >= L.mainHit.y - 30 && y <= L.mainHit.y + L.mainHit.h + 10) doSlice(env, L);
    },
    onKey: function (code, env) {
      if (code === 'Space') {
        if (S.pickerOpen) return;
        if (S.scene === 'menu') { env.Platform.interstitial('start', 'start-game', function () {}); startGame(env, 'classic'); }
        else if (S.mode === 'target' && (S.orderStatus === 'done' || S.orderStatus === 'failed')) { def.clickButtonById(code, env); }
        else doSlice(env, computeLayout(env));
      } else if (code === 'KeyR' && S.scene === 'play' && !S.pickerOpen) {
        if (S.mode === 'target') startOrder(env, S.orderLevel); else { setNewBar(pickNextFlavor()); env.audio.click(); }
      } else if (code === 'Digit1') { if (S.scene === 'menu') startGame(env, 'classic'); }
      else if (code === 'Digit2') { if (S.scene === 'menu') startGame(env, 'target'); }
    },
    getState: function (env) {
      var L = computeLayout(env);
      return {
        scene: S.scene, mode: S.mode, barSeq: S.barSeq || 0, flavorIdx: S.flavorIdx, flavorId: FLAVORS[S.flavorIdx].id,
        flavorName: FLAVORS[S.flavorIdx].name, round: S.round, combo: S.combo, score: S.score,
        bestScore: S.bestScore, barsFinished: S.barsFinished, totalSlices: S.totalSlices,
        dex: S.dex.slice(), pickerOpen: S.pickerOpen, barState: S.barState,
        orderStatus: S.orderStatus, orderLevel: S.orderLevel, orderGood: S.orderGood,
        orderTargetMm: S.orderTargetMm, orderTolMm: S.orderTolMm,
        layout: { landscape: env.landscape, wings: L.wings, stage: env.stage, soap: L.soap, mainHit: L.mainHit, boardY: L.boardY }
      };
    },
    action: function (name, arg, env) {
      if (name === 'setFlavor') setNewBar(clamp(Number(arg) || 0, 0, 5));
      else if (name === 'startClassic') startGame(env, 'classic');
      else if (name === 'startTarget') startGame(env, 'target');
    },
    // test helper used by QA keyboard path
    clickButtonById: function (code, env) {
      if (S.orderStatus === 'done') { var nl = S.orderLevel + 1; startOrder(env, nl); }
      else startOrder(env, S.orderLevel);
    }
  };

  global.GC = global.GC || {};
  global.GC.bootSoap = function (Platform) {
    U = global.__SHARED_UI; GC = Object.assign(global.GC, U);
    def.onKeyInternal = def.onKey;
    global.GC.run(def, Platform);
  };
})(window);

window.GC.bootSoap(window.GC_PLATFORM);

/* Sugar Shell Crunch - pure Canvas 2D candy-glaze fruit skewer ASMR workshop */
(function () {
  'use strict';

  const GAME_TITLE = "Sugar Shell Crunch";
  const SAVE_KEY = 'sugar_shell_crunch_save_v1';
  document.title = GAME_TITLE;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------------- Fruit & Glaze catalog ----------------
  const FRUITS = [
    { key: 'strawberry', name: 'Strawberry', short: 'Berry', color: '#ff3355', dark: '#b80d2c' },
    { key: 'grape', name: 'Green Grape', short: 'Grape', color: '#a4ea35', dark: '#4f9b10' },
    { key: 'mandarin', name: 'Mandarin', short: 'Citrus', color: '#ffa826', dark: '#d95700' },
    { key: 'kiwi', name: 'Kiwi', short: 'Kiwi', color: '#9be81e', dark: '#6b4c1e' },
    { key: 'blueberry', name: 'Blueberry', short: 'Blue', color: '#5b7cfa', dark: '#1f2f85' },
    { key: 'hawthorn', name: 'Hawthorn', short: 'Haw', color: '#f52838', dark: '#9e0b18' },
    { key: 'starfruit', name: 'Starfruit', short: 'Star', color: '#ffda44', dark: '#d18b00' },
    { key: 'pineapple', name: 'Pineapple', short: 'Pine', color: '#ffc82e', dark: '#c47f0a' }
  ];
  const FRUIT_MAP = {};
  for (const f of FRUITS) FRUIT_MAP[f.key] = f;

  const GLAZES = [
    { key: 'amber', name: 'Golden Amber', short: 'Amber', color: '#ffb92e', tint: 'rgba(255,190,45,0.34)', chip: '#ffcf5c' },
    { key: 'cinnamon', name: 'Cinnamon Sugar', short: 'Cinnamon', color: '#c47a35', tint: 'rgba(190,108,40,0.40)', chip: '#d99b52' },
    { key: 'berry', name: 'Berry Glaze', short: 'Berry', color: '#ff6fb0', tint: 'rgba(255,105,178,0.44)', chip: '#ff9ccb' },
    { key: 'sesame', name: 'Sesame Crunch', short: 'Sesame', color: '#d8a44e', tint: 'rgba(236,186,90,0.30)', chip: '#ead2a2' },
    { key: 'coconut', name: 'Coconut Snow', short: 'Coconut', color: '#f7f3ea', tint: 'rgba(255,252,246,0.62)', chip: '#ffffff' }
  ];
  const GLAZE_MAP = {};
  for (const g of GLAZES) GLAZE_MAP[g.key] = g;

  const ALBUM = [
    { id: 0, name: 'Berry Gold Crystal', fruit: 'strawberry', glaze: 'amber', rarity: 'Classic' },
    { id: 1, name: 'Grape Amber Dew', fruit: 'grape', glaze: 'amber', rarity: 'Classic' },
    { id: 2, name: 'Citrus Cinnamon Shine', fruit: 'mandarin', glaze: 'cinnamon', rarity: 'Spiced' },
    { id: 3, name: 'Kiwi Berry Glaze', fruit: 'kiwi', glaze: 'berry', rarity: 'Fruity' },
    { id: 4, name: 'Blueberry Sesame Pop', fruit: 'blueberry', glaze: 'sesame', rarity: 'Nutty' },
    { id: 5, name: 'Hawthorn Snow Coat', fruit: 'hawthorn', glaze: 'coconut', rarity: 'Snowy' },
    { id: 6, name: 'Starfruit Star Candy', fruit: 'starfruit', glaze: 'amber', rarity: 'Rare' },
    { id: 7, name: 'Pineapple Tropic Gold', fruit: 'pineapple', glaze: 'amber', rarity: 'Tropical' },
    { id: 8, name: 'Strawberry Rose Sugar', fruit: 'strawberry', glaze: 'berry', rarity: 'Sweet' },
    { id: 9, name: 'Grape Jade Sesame', fruit: 'grape', glaze: 'sesame', rarity: 'Nutty' },
    { id: 10, name: 'Mandarin Coconut Glow', fruit: 'mandarin', glaze: 'coconut', rarity: 'Snowy' },
    { id: 11, name: 'Golden Crystal Supreme', fruit: 'starfruit', glaze: 'golden', rarity: 'Legend' }
  ];

  const CUSTOMER_NAMES = ['Mia', 'Leo', 'Sofia', 'Kai', 'Lily', 'Noah', 'Aria', 'Max', 'Zoe', 'Finn', 'Ivy', 'Owen'];

  function makeLevelSpec(n) {
    const presets = [
      { time: 105, fruits: [['strawberry', 3], ['grape', 2]], glaze: 'amber', targetCombo: 3 },
      { time: 110, fruits: [['mandarin', 3], ['strawberry', 2]], glaze: 'berry', targetCombo: 4 },
      { time: 115, fruits: [['kiwi', 3], ['grape', 3]], glaze: 'amber', targetCombo: 5 },
      { time: 115, fruits: [['blueberry', 3], ['mandarin', 3]], glaze: 'sesame', targetCombo: 5 },
      { time: 120, fruits: [['hawthorn', 4], ['strawberry', 3]], glaze: 'coconut', targetCombo: 6 },
      { time: 125, fruits: [['starfruit', 3], ['grape', 4]], glaze: 'cinnamon', targetCombo: 6 },
      { time: 125, fruits: [['pineapple', 4], ['kiwi', 4]], glaze: 'amber', targetCombo: 7 },
      { time: 130, fruits: [['strawberry', 4], ['blueberry', 4], ['mandarin', 2]], glaze: 'berry', targetCombo: 8 },
      { time: 130, fruits: [['mandarin', 5], ['hawthorn', 4]], glaze: 'cinnamon', targetCombo: 8 },
      { time: 135, fruits: [['starfruit', 4], ['pineapple', 4], ['grape', 3]], glaze: 'coconut', targetCombo: 9 },
      { time: 140, fruits: [['kiwi', 4], ['blueberry', 4], ['strawberry', 4]], glaze: 'sesame', targetCombo: 10 },
      { time: 145, fruits: [['starfruit', 5], ['strawberry', 4], ['mandarin', 4]], glaze: 'amber', targetCombo: 12 }
    ];
    if (n <= presets.length) return presets[n - 1];
    const keys = FRUITS.map((f) => f.key);
    const a = keys[(n * 3) % keys.length], b = keys[(n * 5 + 1) % keys.length];
    return {
      time: 140, glaze: GLAZES[n % GLAZES.length].key,
      fruits: [[a, 5 + (n % 3)], [b, 4 + (n % 4)]], targetCombo: 8 + (n % 6)
    };
  }

  // ---------------- Persistent save ----------------
  function defaultSave() {
    return { musicOn: true, sfxOn: true, bestScore: 0, bestStage: 1, stars: {}, albumCounts: {}, totalSkewers: 0 };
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
          save.stars = Object.assign({}, d.stars || {});
          save.albumCounts = Object.assign({}, d.albumCounts || {});
        }
      }
    } catch (e) { storageOK = false; }
  }
  loadSave();
  let cloudTimer = null;
  function persist(withCloud) {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { storageOK = false; }
    if (withCloud && bridge) {
      if (cloudTimer) clearTimeout(cloudTimer);
      cloudTimer = setTimeout(() => {
        cloudTimer = null;
        try { bridge.cloudSave(save); } catch (e) {}
      }, 1200);
    }
  }

  // ---------------- Audio synthesis (WebAudio) ----------------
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
        musicGain.gain.value = 0.14;
        musicGain.connect(masterGain);
        sfxGain = audioCtx.createGain();
        sfxGain.gain.value = 0.6;
        sfxGain.connect(masterGain);
        const len = Math.floor(audioCtx.sampleRate * 1.5);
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
    if (!audioCtx || !musicGain || !sfxGain || !masterGain) return;
    try {
      const m = isMutedNow();
      masterGain.gain.setTargetAtTime(m ? 0 : 1, audioCtx.currentTime, 0.015);
      musicGain.gain.setTargetAtTime(save.musicOn && !m ? 0.14 : 0, audioCtx.currentTime, 0.03);
      sfxGain.gain.setTargetAtTime(save.sfxOn && !m ? 0.6 : 0, audioCtx.currentTime, 0.015);
    } catch (e) {}
  }
  function startBgmLoop() {
    if (bgmTimer) return;
    // Cozy music-box waltz in warm F major pentatonic
    const melody = [523.25, 659.25, 698.46, 783.99, 698.46, 659.25, 587.33, 523.25, 440.0, 523.25, 659.25, 587.33,
      523.25, 659.25, 783.99, 880.0, 783.99, 698.46, 659.25, 587.33, 523.25, 440.0, 523.25, 587.33];
    const bass = [174.61, 130.81, 146.83, 116.54];
    bgmTimer = setInterval(() => {
      if (!audioCtx || audioCtx.state !== 'running' || isMutedNow() || !save.musicOn) return;
      try {
        const t = audioCtx.currentTime;
        const s = bgmStep++;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(melody[s % melody.length], t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.75);
        osc.connect(g); g.connect(musicGain);
        osc.start(t); osc.stop(t + 0.8);
        if (s % 6 === 0) {
          const root = bass[Math.floor(s / 6) % bass.length];
          for (const mult of [1, 2]) {
            const bo = audioCtx.createOscillator(), bg = audioCtx.createGain();
            bo.type = 'sine'; bo.frequency.value = root * mult;
            bg.gain.setValueAtTime(0.0001, t);
            bg.gain.linearRampToValueAtTime(mult === 1 ? 0.13 : 0.05, t + 0.05);
            bg.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
            bo.connect(bg); bg.connect(musicGain);
            bo.start(t); bo.stop(t + 1.7);
          }
        }
      } catch (e) {}
    }, 340);
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!audioCtx || !save.sfxOn || isMutedNow()) return;
    try {
      const t = audioCtx.currentTime + (delay || 0);
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol || 0.25, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      o.connect(g); g.connect(sfxGain);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function noiseBurst(dur, filterFreq, q, vol, type, delay, freqEnd) {
    if (!audioCtx || !noiseBuf || !save.sfxOn || isMutedNow()) return;
    try {
      const t = audioCtx.currentTime + (delay || 0);
      const src = audioCtx.createBufferSource();
      src.buffer = noiseBuf;
      const f = audioCtx.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.setValueAtTime(filterFreq, t);
      if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
      f.Q.value = q || 1.2;
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol || 0.3, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      src.connect(f); f.connect(g); g.connect(sfxGain);
      src.start(t, Math.random() * 0.6); src.stop(t + dur + 0.02);
    } catch (e) {}
  }
  function sfxClick() { tone(620, 0.07, 'triangle', 0.18, 480); }
  function sfxPick(n) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    tone(scale[n % scale.length], 0.16, 'sine', 0.28, scale[n % scale.length] * 1.02);
    noiseBurst(0.04, 2600, 2, 0.12);
  }
  function sfxBubble() { tone(260 + Math.random() * 260, 0.11, 'sine', 0.08, 620); }
  function sfxDip() { tone(210, 0.28, 'sine', 0.22, 95); noiseBurst(0.22, 700, 2, 0.12, 'lowpass', 0, 320); }
  function sfxQuench() {
    noiseBurst(1.2, 5200, 0.8, 0.32, 'highpass', 0, 1400);
    noiseBurst(0.7, 1600, 1.5, 0.2, 'bandpass', 0.05, 600);
    tone(1320, 0.45, 'sine', 0.12, 1980, 0.35);
    tone(2093, 0.5, 'sine', 0.1, 2637, 0.5);
  }
  function sfxCrack(combo) {
    // Layered candy-shell ASMR crunch: crisp noise snaps + glassy crystalline partials
    const pitch = 1 + Math.min(combo, 10) * 0.045;
    noiseBurst(0.045, 4200, 1.1, 0.55, 'highpass', 0);
    noiseBurst(0.06, 3100, 1.8, 0.42, 'bandpass', 0.018);
    noiseBurst(0.035, 5600, 1.4, 0.34, 'highpass', 0.042);
    noiseBurst(0.05, 2400, 2.2, 0.26, 'bandpass', 0.07);
    tone(1900 * pitch, 0.14, 'triangle', 0.14, 2400 * pitch);
    tone(3180 * pitch, 0.18, 'sine', 0.11, 0);
    tone(4850 * pitch, 0.11, 'sine', 0.08, 0, 0.012);
    tone(160, 0.07, 'triangle', 0.24, 70);
  }
  function sfxServe() {
    const seq = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < seq.length; i++) tone(seq[i], 0.26, 'triangle', 0.2, 0, i * 0.075);
  }
  function sfxFanfare() {
    const seq = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5];
    for (let i = 0; i < seq.length; i++) tone(seq[i], 0.32, 'triangle', 0.22, 0, i * 0.09);
  }

  // ---------------- Offscreen sprites (fruits + crystal shells) ----------------
  const fruitSprites = {};
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  function getFruitSprite(key) {
    if (fruitSprites[key]) return fruitSprites[key];
    const S = 160, R = 56, cx = 80, cy = 80;
    const c = makeCanvas(S, S), g = c.getContext('2d');
    g.save();
    if (key === 'strawberry') {
      const gr = g.createRadialGradient(cx - 18, cy - 20, 6, cx, cy + 4, R + 8);
      gr.addColorStop(0, '#ff6b7f'); gr.addColorStop(0.45, '#f71d42'); gr.addColorStop(1, '#a80722');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(cx, cy + R * 0.98);
      g.bezierCurveTo(cx - R * 1.05, cy + R * 0.32, cx - R * 1.08, cy - R * 0.82, cx, cy - R * 0.68);
      g.bezierCurveTo(cx + R * 1.08, cy - R * 0.82, cx + R * 1.05, cy + R * 0.32, cx, cy + R * 0.98);
      g.fill();
      // Seeds
      g.fillStyle = '#ffe082';
      for (let row = 0; row < 5; row++) {
        const yy = cy - R * 0.42 + row * 18;
        const span = [3, 5, 5, 3, 1][row];
        for (let k = 0; k < span; k++) {
          const xx = cx + (k - (span - 1) / 2) * 18 + (row % 2 ? 4 : -4);
          g.beginPath(); g.ellipse(xx, yy, 2.4, 4, 0.1, 0, Math.PI * 2); g.fill();
        }
      }
      // Leafy calyx
      g.fillStyle = '#43b02a';
      for (let i = -2; i <= 2; i++) {
        g.save(); g.translate(cx + i * 10, cy - R * 0.66); g.rotate(i * 0.36);
        g.beginPath(); g.ellipse(0, -7, 8, 15, 0, 0, Math.PI * 2); g.fill(); g.restore();
      }
      g.fillStyle = '#2f8f1e';
      g.fillRect(cx - 3, cy - R - 8, 6, 16);
      // Gloss
      g.fillStyle = 'rgba(255,255,255,0.55)';
      g.beginPath(); g.ellipse(cx - 26, cy - 14, 9, 19, -0.45, 0, Math.PI * 2); g.fill();
    } else if (key === 'grape') {
      const gr = g.createRadialGradient(cx - 18, cy - 20, 6, cx, cy, R);
      gr.addColorStop(0, '#e6ff9e'); gr.addColorStop(0.45, '#a8ec36'); gr.addColorStop(1, '#4f9b10');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2.5; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.78)'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.arc(cx - 4, cy - 4, R * 0.68, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.7)';
      g.beginPath(); g.arc(cx + 24, cy + 24, 5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6b8f1e'; g.fillRect(cx - 3, cy - R - 8, 6, 14);
    } else if (key === 'mandarin') {
      // Juicy crescent citrus segment
      const gr = g.createRadialGradient(cx - 10, cy - 16, 8, cx, cy, R + 6);
      gr.addColorStop(0, '#ffd166'); gr.addColorStop(0.5, '#ff9f1c'); gr.addColorStop(1, '#e85d04');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(cx - R * 0.96, cy + R * 0.1);
      g.quadraticCurveTo(cx, cy - R * 1.28, cx + R * 0.96, cy + R * 0.1);
      g.quadraticCurveTo(cx, cy + R * 1.12, cx - R * 0.96, cy + R * 0.1);
      g.closePath(); g.fill();
      g.strokeStyle = '#ffe3a3'; g.lineWidth = 4; g.stroke();
      g.strokeStyle = 'rgba(255,236,180,0.75)'; g.lineWidth = 2.2;
      for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(cx + i * 16, cy - R * 0.62 + Math.abs(i) * 5);
        g.quadraticCurveTo(cx + i * 20, cy, cx + i * 13, cy + R * 0.62 - Math.abs(i) * 4);
        g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath(); g.ellipse(cx - 22, cy - 18, 16, 6, -0.2, 0, Math.PI * 2); g.fill();
    } else if (key === 'kiwi') {
      g.fillStyle = '#7a5228'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      const gr = g.createRadialGradient(cx, cy, 6, cx, cy, R - 6);
      gr.addColorStop(0, '#e9ffb0'); gr.addColorStop(0.3, '#b8f22e'); gr.addColorStop(1, '#69b800');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R - 5, 0, Math.PI * 2); g.fill();
      // Cream core star
      g.fillStyle = 'rgba(245,255,210,0.85)';
      g.beginPath();
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const rr = i % 2 === 0 ? 21 : 11;
        if (i === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
      g.fillStyle = '#2b1d0e';
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        g.beginPath(); g.ellipse(cx + Math.cos(a) * 31, cy + Math.sin(a) * 31, 2.2, 3.6, a, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.4)';
      g.beginPath(); g.arc(cx - 20, cy - 22, 10, 0, Math.PI * 2); g.fill();
    } else if (key === 'blueberry') {
      const gr = g.createRadialGradient(cx - 16, cy - 18, 6, cx, cy, R);
      gr.addColorStop(0, '#8aa6ff'); gr.addColorStop(0.45, '#4668e8'); gr.addColorStop(1, '#1d2a7a');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(190,210,255,0.28)';
      g.beginPath(); g.arc(cx - 10, cy - 10, R * 0.82, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1b2560';
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const rr = i % 2 === 0 ? 15 : 7;
        if (i === 0) g.moveTo(cx + Math.cos(a) * rr, cy - 14 + Math.sin(a) * rr);
        else g.lineTo(cx + Math.cos(a) * rr, cy - 14 + Math.sin(a) * rr);
      }
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.6)';
      g.beginPath(); g.ellipse(cx - 22, cy + 12, 7, 13, 0.5, 0, Math.PI * 2); g.fill();
    } else if (key === 'hawthorn') {
      const gr = g.createRadialGradient(cx - 18, cy - 20, 6, cx, cy, R);
      gr.addColorStop(0, '#ff8088'); gr.addColorStop(0.42, '#ee1c2e'); gr.addColorStop(1, '#970812');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,215,200,0.45)';
      let seed = 17;
      for (let i = 0; i < 26; i++) {
        seed = (seed * 16807) % 2147483647;
        const a = (seed % 628) / 100;
        seed = (seed * 16807) % 2147483647;
        const d = 14 + (seed % 34);
        g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.7, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = '#5c0a10';
      g.beginPath(); g.arc(cx + 10, cy - 6, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.65)';
      g.beginPath(); g.ellipse(cx - 24, cy - 22, 10, 17, -0.5, 0, Math.PI * 2); g.fill();
    } else if (key === 'starfruit') {
      g.fillStyle = '#d99300';
      starPath(g, cx, cy + 2, 5, R + 2, R * 0.52); g.fill();
      const gr = g.createRadialGradient(cx - 10, cy - 12, 4, cx, cy, R);
      gr.addColorStop(0, '#fff6a3'); gr.addColorStop(0.55, '#ffd633'); gr.addColorStop(1, '#f0a500');
      g.fillStyle = gr;
      starPath(g, cx, cy, 5, R - 3, R * 0.49); g.fill();
      g.strokeStyle = '#fff2a6'; g.lineWidth = 2.5; g.stroke();
      g.strokeStyle = 'rgba(210,140,0,0.4)'; g.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (R - 8), cy + Math.sin(a) * (R - 8)); g.stroke();
      }
      g.fillStyle = '#c98700'; g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill();
    } else if (key === 'pineapple') {
      const gr = g.createRadialGradient(cx - 16, cy - 18, 8, cx, cy, R);
      gr.addColorStop(0, '#fff08a'); gr.addColorStop(0.5, '#ffc928'); gr.addColorStop(1, '#d9830b');
      g.fillStyle = gr;
      g.beginPath(); g.roundRect(cx - R, cy - R * 0.92, R * 2, R * 1.84, 26); g.fill();
      g.strokeStyle = 'rgba(190,115,10,0.55)'; g.lineWidth = 2.4;
      for (let i = -3; i <= 3; i++) {
        g.beginPath(); g.moveTo(cx + i * 20 - 32, cy - R * 0.9); g.lineTo(cx + i * 20 + 32, cy + R * 0.9); g.stroke();
        g.beginPath(); g.moveTo(cx + i * 20 + 32, cy - R * 0.9); g.lineTo(cx + i * 20 - 32, cy + R * 0.9); g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.42)';
      g.beginPath(); g.ellipse(cx - 24, cy - 24, 14, 7, -0.4, 0, Math.PI * 2); g.fill();
    }
    g.restore();
    fruitSprites[key] = c;
    return c;
  }
  function starPath(g, cx, cy, n, r1, r2) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const r = i % 2 === 0 ? r1 : r2;
      if (i === 0) g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    g.closePath();
  }

  const shellSprites = {};
  function getShellSprite(glazeKey, golden) {
    const k = (golden ? 'gold_' : '') + glazeKey;
    if (shellSprites[k]) return shellSprites[k];
    const S = 180, R = 66, cx = 90, cy = 86;
    const c = makeCanvas(S, S), g = c.getContext('2d');
    const baseColor = golden ? 'rgba(255,214,45,0.52)' : (GLAZE_MAP[glazeKey] || GLAZE_MAP.amber).tint;
    g.save();
    // Slight candy drip silhouette at bottom
    g.beginPath();
    g.arc(cx, cy, R, Math.PI * 0.82, Math.PI * 0.18, true);
    // Draw full smooth dome with bumpy bottom
    g.beginPath();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const bump = Math.sin(a) > 0.5 ? Math.sin(a * 14) * 2.4 : 0;
      const rr = R + bump;
      if (i === 0) g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      else g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
    const gr = g.createRadialGradient(cx - 20, cy - 24, 8, cx, cy, R + 4);
    gr.addColorStop(0, golden ? 'rgba(255,248,190,0.65)' : 'rgba(255,255,255,0.36)');
    gr.addColorStop(0.45, baseColor);
    gr.addColorStop(1, golden ? 'rgba(235,155,10,0.62)' : 'rgba(200,120,20,0.30)');
    g.fillStyle = gr; g.fill();
    g.lineWidth = 3.2;
    g.strokeStyle = golden ? 'rgba(255,236,130,0.95)' : 'rgba(255,248,225,0.82)';
    g.stroke();

    // Sprinkles baked in shell
    let seed = glazeKey.length * 97 + 13;
    function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    if (glazeKey === 'cinnamon' && !golden) {
      for (let i = 0; i < 55; i++) {
        const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * R * 0.88;
        g.fillStyle = i % 2 ? '#7a3e12' : '#b5652a';
        g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.8 + rnd() * 1.4, 0, Math.PI * 2); g.fill();
      }
    } else if (glazeKey === 'sesame' && !golden) {
      for (let i = 0; i < 42; i++) {
        const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * R * 0.88;
        g.save(); g.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); g.rotate(rnd() * 3);
        g.fillStyle = i % 3 === 0 ? '#2b2118' : '#f7ecd2';
        g.beginPath(); g.ellipse(0, 0, 2.3, 4.1, 0, 0, Math.PI * 2); g.fill();
        g.restore();
      }
    } else if (glazeKey === 'coconut' && !golden) {
      for (let i = 0; i < 64; i++) {
        const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * R * 0.9;
        g.save(); g.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); g.rotate(rnd() * 3);
        g.fillStyle = 'rgba(255,255,255,0.92)';
        g.beginPath(); g.roundRect(-3.6, -2, 7.2, 4, 2); g.fill();
        g.restore();
      }
    } else if (glazeKey === 'berry' && !golden) {
      for (let i = 0; i < 26; i++) {
        const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * R * 0.86;
        g.fillStyle = 'rgba(255,235,248,0.85)';
        g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2.2, 0, Math.PI * 2); g.fill();
      }
    }
    if (golden) {
      for (let i = 0; i < 10; i++) {
        const a = rnd() * Math.PI * 2, d = (0.3 + rnd() * 0.55) * R;
        const sx = cx + Math.cos(a) * d, sy = cy + Math.sin(a) * d;
        g.fillStyle = 'rgba(255,255,240,0.92)';
        starPath(g, sx, sy, 4, 6, 1.8); g.fill();
      }
    }
    // Glossy crystal specular streaks
    g.strokeStyle = 'rgba(255,255,255,0.88)';
    g.lineCap = 'round'; g.lineWidth = 8;
    g.beginPath(); g.arc(cx, cy, R * 0.74, Math.PI * 1.12, Math.PI * 1.38); g.stroke();
    g.lineWidth = 4.5;
    g.beginPath(); g.arc(cx, cy, R * 0.76, Math.PI * 1.45, Math.PI * 1.56); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath(); g.ellipse(cx + 32, cy + 28, 6, 10, -0.7, 0, Math.PI * 2); g.fill();
    // Bottom refraction rim
    g.strokeStyle = golden ? 'rgba(255,190,40,0.75)' : 'rgba(255,255,255,0.42)';
    g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, R * 0.9, Math.PI * 0.2, Math.PI * 0.8); g.stroke();
    g.restore();
    shellSprites[k] = c;
    return c;
  }

  // ---------------- Game state ----------------
  let W = 1280, H = 720, dpr = 1;
  let view = { portrait: false, k: 1, ox: 0, oy: 0, vw: 960, vh: 720 };
  let screen = 'menu'; // menu | play | levelComplete | gameOver | served | collection
  let mode = 'order';  // order | cozy
  let level = 1, unlockedMax = 1, selectedLevel = 1;
  let score = 0, levelStartScore = 0, starsEarned = 0;
  let timeLimit = 100, timeLeft = 100;
  let ticket = null;
  let step = 'skewer'; // skewer | dip | quench | crack
  let skewer = [];     // { fruit, shell: 1|0.5|0, cracks: [[...pts]], rot }
  let glaze = 'amber';
  let coating = 0, perfectCoat = false, quench = 0, shellCrystal = false;
  let autoDip = true, dipDepth = 0, quenchDepth = 0, skewerScale = 1.2, skewerOffsetX = 0;
  let skewerGolden = false, goldenCharges = 0;
  let combo = 0, maxCombo = 0, lastStrikeTime = -99;
  let rewardCount = 0, serveTotal = 0, levelSkewers = 0;
  let avgCoatSum = 0, lastServeInfo = null, autoCompleted = false;
  let adPauseCount = 0, blurPaused = false, userPaused = false, gmPaused = false;
  let navBusy = false;
  let particles = [], floaters = [], rings = [], splashRings = [];
  let shake = 0, mallet = null, toastText = '', toastUntil = 0, simTime = 0;
  let lastToast = '', manualStep = false;
  let bubbles = [];
  for (let i = 0; i < 26; i++) bubbles.push({ x: (i * 53) % 300 - 150, y: (i * 31) % 90, r: 2.5 + (i % 4) * 1.8, sp: 22 + (i % 5) * 11 });
  let lastButtons = [];
  let pointerDownState = false, pointerPos = { x: 0, y: 0 }, spaceHeld = false;

  function isFrozen() {
    return adPauseCount > 0 || blurPaused || userPaused || gmPaused;
  }
  function toast(msg, dur) {
    toastText = msg; toastUntil = simTime + (dur || 2.6); lastToast = msg;
  }

  // ---------------- Bridge (platform SDK adapter) ----------------
  let bridge = window.GameBridge || null;
  function setAdPaused(flag) {
    if (flag) adPauseCount++; else adPauseCount = 0;
    applyAudioGains();
  }
  if (bridge && typeof bridge.init === 'function') {
    try {
      bridge.init({
        setAdPaused: setAdPaused,
        onExternalPause: function (flag) { gmPaused = !!flag; applyAudioGains(); },
        onSdkReady: function () {}
      });
    } catch (e) {}
  }

  // ---------------- Layout ----------------
  function computeView() {
    W = Math.max(1, window.innerWidth || W);
    H = Math.max(1, window.innerHeight || H);
    const portrait = W / H < 1.2;
    const vw = portrait ? 390 : 960, vh = portrait ? 844 : 720;
    const k = Math.min(W / vw, H / vh);
    view = { portrait, k, ox: (W - vw * k) / 2, oy: (H - vh * k) / 2, vw, vh };
  }
  function toVirtual(cx, cy) {
    return { x: (cx - view.ox) / view.k, y: (cy - view.oy) / view.k };
  }

  function buildButtons() {
    computeView();
    const p = view.portrait;
    const b = [];
    const add = (id, label, x, y, w, h, extra) => {
      b.push(Object.assign({ id, label: label || '', x, y, w, h }, extra || {}));
    };
    if (screen === 'menu') {
      add('musicToggle', '', p ? 12 : 14, p ? 10 : 10, p ? 50 : 58, p ? 50 : 58, { icon: 'music', active: save.musicOn });
      add('sfxToggle', '', p ? 68 : 82, p ? 10 : 10, p ? 50 : 58, p ? 50 : 58, { icon: 'sfx', active: save.sfxOn });
      if (!p) {
        add('play', 'Play', 280, 270, 400, 74, { style: 'primary' });
        add('playOrder', 'Order Rush', 170, 360, 300, 66, { sub: '12 Timed Orders' });
        add('playZen', 'Cozy ASMR', 490, 360, 300, 66, { sub: 'No Timer' });
        add('collectionOpen', 'Collection  ' + albumUnlocked() + '/12', 280, 442, 400, 64);
        add('stagePrev', '◀', 306, 526, 64, 58);
        add('stageNext', '▶', 590, 526, 64, 58);
      } else {
        add('play', 'Play', 35, 320, 320, 72, { style: 'primary' });
        add('playOrder', 'Order Rush', 35, 406, 320, 62, { sub: '12 Timed Orders' });
        add('playZen', 'Cozy ASMR', 35, 480, 320, 62, { sub: 'No Timer' });
        add('collectionOpen', 'Collection  ' + albumUnlocked() + '/12', 35, 556, 320, 60);
        add('stagePrev', '◀', 55, 636, 64, 54);
        add('stageNext', '▶', 271, 636, 64, 54);
      }
    } else if (screen === 'collection') {
      add('musicToggle', '', p ? 12 : 14, 10, p ? 50 : 58, p ? 50 : 58, { icon: 'music', active: save.musicOn });
      add('sfxToggle', '', p ? 68 : 82, 10, p ? 50 : 58, p ? 50 : 58, { icon: 'sfx', active: save.sfxOn });
      if (!p) add('backMenu', 'Back to Menu', 280, 604, 400, 64, { style: 'primary' });
      else add('backMenu', 'Back to Menu', 45, 718, 300, 60, { style: 'primary' });
    } else if (screen === 'play') {
      if (!p) {
        add('pauseToggle', '', 14, 10, 58, 58, { icon: 'pause' });
        add('musicToggle', '', 82, 10, 58, 58, { icon: 'music', active: save.musicOn });
        add('sfxToggle', '', 150, 10, 58, 58, { icon: 'sfx', active: save.sfxOn });
        add('collectionOpen', '', 766, 10, 62, 58, { icon: 'album' });
        add('home', 'Menu', 836, 10, 110, 58);
      } else {
        add('pauseToggle', '', 8, 8, 50, 50, { icon: 'pause' });
        add('musicToggle', '', 62, 8, 50, 50, { icon: 'music', active: save.musicOn });
        add('sfxToggle', '', 116, 8, 50, 50, { icon: 'sfx', active: save.sfxOn });
        add('home', 'Menu', 314, 8, 68, 50);
      }
      // Context strip
      if (step === 'skewer') {
        if (!p) {
          FRUITS.forEach((f, i) => add('fruit-' + f.key, f.short, 20 + i * 116, 552, 108, 74, { fruit: f.key, hotkey: i + 1 }));
          GLAZES.forEach((g, i) => add('glaze-' + g.key, g.short, 264 + i * 136, 488, 128, 54, { glaze: g.key }));
        } else {
          FRUITS.forEach((f, i) => {
            const col = i % 4, row = Math.floor(i / 4);
            add('fruit-' + f.key, f.short, 8 + col * 95, 544 + row * 64, 88, 58, { fruit: f.key, hotkey: i + 1 });
          });
          GLAZES.forEach((g, i) => add('glaze-' + g.key, g.short, 8 + i * 76, 672, 70, 48, { glaze: g.key }));
        }
      } else if (step === 'dip') {
        if (!p) {
          GLAZES.forEach((g, i) => add('glaze-' + g.key, g.short, 27 + i * 184, 552, 170, 74, { glaze: g.key }));
        } else {
          GLAZES.forEach((g, i) => add('glaze-' + g.key, g.short, 8 + i * 76, 672, 70, 48, { glaze: g.key }));
        }
      }
      if (step === 'skewer') {
        if (!p) {
          add('clearSkewer', 'Clear Stick', 20, 638, 164, 66);
          add('dipNext', 'Dip in Syrup →', 196, 638, 390, 66, { style: 'primary', disabled: skewer.length < 2 });
          add('reward', p ? 'Watch Ad: Gold' : 'Watch Ad: Golden Glaze', 598, 638, 348, 66, { sub: p ? '+ Auto-Fill' : '+ Auto-Fill Order', style: 'gold' });
        } else {
          add('clearSkewer', 'Clear', 8, 728, 104, 58);
          add('dipNext', 'Dip Syrup →', 120, 728, 126, 58, { style: 'primary', disabled: skewer.length < 2 });
          add('reward', 'Ad: Golden Glaze', 254, 728, 128, 58, { sub: '+ Auto-Fill', style: 'gold' });
        }
      } else {
        let pid = 'dipNext', plabel = 'Continue', plabelP = 'Next →';
        if (step === 'dip') { pid = 'quenchNext'; plabel = 'Quench in Ice →'; plabelP = 'Quench →'; }
        else if (step === 'quench') { pid = 'crackNext'; plabel = 'Crack the Shell →'; plabelP = 'Crack →'; }
        else if (step === 'crack') { pid = 'serve'; plabel = 'Serve Order →'; plabelP = 'Serve →'; }
        const secId = step === 'dip' ? 'backSkewer' : (step === 'quench' ? 'backDip' : 'collectionOpen');
        const secLabel = step === 'dip' ? (p ? 'Fruits' : '◀ Fruits') : (step === 'quench' ? (p ? 'Dip' : '◀ Dip') : (p ? 'Album' : 'Collection'));
        if (!p) {
          add(secId, secLabel, 20, 638, 164, 66);
          add(pid, plabel, 196, 638, 390, 66, { style: 'primary' });
          add('reward', 'Watch Ad: Golden Glaze', 598, 638, 348, 66, { sub: '+ Auto-Fill Order', style: 'gold' });
        } else {
          add(secId, secLabel, 8, 728, 104, 58);
          add(pid, plabelP, 120, 728, 126, 58, { style: 'primary' });
          add('reward', 'Ad: Golden Glaze', 254, 728, 128, 58, { sub: '+ Auto-Fill', style: 'gold' });
        }
      }
    } else if (screen === 'levelComplete') {
      add('musicToggle', '', p ? 12 : 14, 10, p ? 50 : 58, p ? 50 : 58, { icon: 'music', active: save.musicOn });
      add('sfxToggle', '', p ? 68 : 82, 10, p ? 50 : 58, p ? 50 : 58, { icon: 'sfx', active: save.sfxOn });
      if (!p) {
        add('nextLevel', 'Next Order →', 170, 444, 290, 64, { style: 'primary' });
        add('reward', 'Watch Ad: Golden Glaze', 500, 444, 290, 64, { sub: '+ Album Treat', style: 'gold' });
        add('menu', 'Menu', 170, 524, 290, 62);
        add('replayLevel', 'Replay Order', 500, 524, 290, 62);
      } else {
        add('nextLevel', 'Next Order →', 30, 430, 158, 58, { style: 'primary' });
        add('reward', 'Watch Ad: Gold', 202, 430, 158, 58, { sub: '+ Bonus', style: 'gold' });
        add('menu', 'Menu', 30, 500, 158, 56);
        add('replayLevel', 'Replay Order', 202, 500, 158, 56);
      }
    } else if (screen === 'gameOver') {
      add('musicToggle', '', p ? 12 : 14, 10, p ? 50 : 58, p ? 50 : 58, { icon: 'music', active: save.musicOn });
      add('sfxToggle', '', p ? 68 : 82, 10, p ? 50 : 58, p ? 50 : 58, { icon: 'sfx', active: save.sfxOn });
      if (!p) {
        add('retry', 'Retry Order', 170, 444, 290, 64, { style: 'primary' });
        add('menu', 'Menu', 500, 444, 290, 64);
      } else {
        add('retry', 'Retry Order', 30, 460, 158, 58, { style: 'primary' });
        add('menu', 'Menu', 202, 460, 158, 58);
      }
    } else if (screen === 'served') {
      add('musicToggle', '', p ? 12 : 14, 10, p ? 50 : 58, p ? 50 : 58, { icon: 'music', active: save.musicOn });
      add('sfxToggle', '', p ? 68 : 82, 10, p ? 50 : 58, p ? 50 : 58, { icon: 'sfx', active: save.sfxOn });
      if (!p) {
        add('nextSkewer', 'Next Skewer →', 170, 444, 290, 64, { style: 'primary' });
        add('servedCollection', 'Collection', 500, 444, 290, 64);
        add('menu', 'Menu', 335, 522, 290, 62);
      } else {
        add('nextSkewer', 'Next Skewer →', 30, 450, 158, 58, { style: 'primary' });
        add('servedCollection', 'Collection', 202, 450, 158, 58);
        add('menu', 'Menu', 115, 520, 160, 56);
      }
    }
    lastButtons = b;
    return b;
  }

  // ---------------- Workbench geometry ----------------
  function slotOffsets(n) {
    if (n <= 1) return [0];
    const spacing = 42;
    const out = [];
    for (let i = 0; i < n; i++) out.push((i - (n - 1) / 2) * spacing);
    return out;
  }
  function currentOffsets(listLen) {
    if (step === 'skewer') return [-60, -20, 20, 60];
    return slotOffsets(listLen);
  }
  function skewerAnchor() {
    const p = view.portrait;
    const targetScale = step === 'crack' ? (p ? 1.38 : 1.62) : (step === 'skewer' ? (p ? 1.08 : 1.3) : 1.06);
    skewerScale = lerp(skewerScale, targetScale, 0.22);
    const baseKx = p ? 195 : 600;
    let kx = baseKx;
    if (step === 'dip') {
      const holding = (autoDip || spaceHeld || pointerDownState) && coating < 100;
      const swirl = holding ? Math.sin(simTime * 4.6) * 28 : 0;
      const ptrInfluence = pointerDownState ? clamp(pointerPos.x - (view.ox + baseKx * view.k), -90, 90) * 0.3 : 0;
      kx += swirl + ptrInfluence / view.k;
    }
    skewerOffsetX = lerp(skewerOffsetX, kx - baseKx, 0.22);
    kx = baseKx + skewerOffsetX;

    const pg = potGeom();
    let baseKy;
    if (step === 'skewer') baseKy = p ? 360 : 288;
    else if (step === 'dip') baseKy = lerp(p ? 262 : 232, pg.rimY - 50, dipDepth);
    else if (step === 'quench') baseKy = lerp(p ? 258 : 228, pg.rimY - 52, quenchDepth);
    else baseKy = p ? 374 : 302;
    return { kx, ky: baseKy, scale: skewerScale };
  }
  function fruitPositions() {
    const a = skewerAnchor();
    const offs = currentOffsets(skewer.length);
    const out = [];
    for (let i = 0; i < skewer.length; i++) {
      out.push({ x: a.kx, y: a.ky + offs[i] * a.scale, r: 25 * a.scale, idx: i });
    }
    return out;
  }
  function potGeom() {
    const p = view.portrait;
    return p ? { cx: 195, rimY: 382, bottomY: 530, w: 290 } : { cx: 600, rimY: 392, bottomY: 538, w: 396 };
  }

  // ---------------- Game flow ----------------
  function makeTicket(lv) {
    const spec = makeLevelSpec(lv);
    return {
      fruits: spec.fruits.map(([k, n]) => ({ fruit: k, need: n, got: 0 })),
      glaze: spec.glaze, glazeDone: false,
      targetCombo: spec.targetCombo, timeLimit: spec.time
    };
  }
  function resetSkewer(preserveGolden) {
    step = 'skewer';
    skewer = [];
    coating = 0; perfectCoat = false; quench = 0; shellCrystal = false;
    autoDip = true; dipDepth = 0; quenchDepth = 0;
    skewerGolden = !!preserveGolden || goldenCharges > 0;
    mallet = null;
  }
  function startOrder(lv) {
    level = Math.max(1, lv);
    unlockedMax = Math.max(unlockedMax, level);
    if (level > save.bestStage) { save.bestStage = level; persist(true); }
    score = 0; levelStartScore = 0; levelSkewers = 0;
    timeLimit = makeLevelSpec(level).time; timeLeft = timeLimit;
    ticket = makeTicket(level);
    maxCombo = 0; combo = 0; lastStrikeTime = -99;
    resetSkewer(goldenCharges > 0);
    screen = 'play'; mode = 'order';
    blurPaused = false; userPaused = false; gmPaused = false; navBusy = false;
    particles = []; floaters = []; rings = [];
    applyAudioGains();
  }
  function startCozy() {
    mode = 'cozy'; level = 1; score = 0; levelStartScore = 0; levelSkewers = 0;
    ticket = null; maxCombo = 0; combo = 0; lastStrikeTime = -99;
    resetSkewer(goldenCharges > 0);
    screen = 'play';
    blurPaused = false; userPaused = false; gmPaused = false; navBusy = false;
    particles = []; floaters = []; rings = [];
    toast('Cozy ASMR · Pick fresh fruits to begin', 3);
    applyAudioGains();
  }

  function addFruit(key) {
    if (screen !== 'play' || step !== 'skewer') return false;
    if (!FRUIT_MAP[key]) return false;
    if (skewer.length >= 4) {
      toast('Skewer is full! Tap Dip in Syrup', 2);
      sfxClick();
      return false;
    }
    skewer.push({ fruit: key, shell: 1, cracks: [], rot: (skewer.length % 2 ? 0.08 : -0.08) });
    sfxPick(skewer.length - 1);
    const p = view.portrait ? { x: 195, y: 372 + (-56 + skewer.length * 19) } : { x: 600, y: 296 };
    spawnSparkles(p.x, p.y, 10, FRUIT_MAP[key].color);
    if (skewer.length === 4) toast('Juicy! Tap Dip in Syrup →', 2);
    return true;
  }

  function enterDip() {
    if (screen !== 'play' || step !== 'skewer') return;
    if (skewer.length < 2) { toast('Add at least 2 fruits to the skewer', 2.2); return; }
    step = 'dip'; coating = 0; perfectCoat = false; autoDip = true; dipDepth = 0;
    sfxDip();
    const pg = potGeom();
    spawnSplash(pg.cx, pg.rimY, 22, skewerGolden ? '#ffd84a' : GLAZE_MAP[glaze].color);
  }
  function enterQuench() {
    if (screen !== 'play' || step !== 'dip') return;
    if (coating < 25) { toast('Dip longer for a glossy candy coat!', 2.2); return; }
    step = 'quench'; quench = 0; quenchDepth = 0; autoDip = true;
    sfxDip();
    toast('Into the ice water — listen to the sizzle!', 2.4);
  }
  function enterCrack() {
    if (screen !== 'play' || (step !== 'quench' && step !== 'dip')) return;
    if (quench < 40 && quench > 0) quench = 40;
    step = 'crack'; quench = Math.max(quench, 100); shellCrystal = true; quenchDepth = 0;
    combo = 0; lastStrikeTime = -99;
    sfxServe();
    const cx = view.portrait ? 195 : 605, cy = view.portrait ? 376 : 300;
    rings.push({ x: cx, y: cy, r: 30, max: 210, life: 0.6, t: 0, color: '#aef4ff' });
    spawnSparkles(cx, cy, 30, '#ffffff');
    toast('Crystal shell set! Tap the skewer to CRACK!', 3);
  }

  function makeCracks(relX, relY, seedBase) {
    const lines = [];
    let s = seedBase * 131 + 7;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const branches = 6;
    const baseA = rnd() * Math.PI * 2;
    for (let b = 0; b < branches; b++) {
      const a = baseA + (b / branches) * Math.PI * 2 + (rnd() - 0.5) * 0.4;
      let x = relX, y = relY;
      const pts = [[x, y]];
      const segs = 3 + Math.floor(rnd() * 2);
      for (let k = 1; k <= segs; k++) {
        const d = 7 + rnd() * 8;
        x += Math.cos(a + (rnd() - 0.5) * 0.7) * d;
        y += Math.sin(a + (rnd() - 0.5) * 0.7) * d;
        pts.push([x, y]);
        if (k === 2) {
          const tx = x + Math.cos(a + 0.8) * 10, ty = y + Math.sin(a + 0.8) * 10;
          lines.push([[x, y], [tx, ty]]);
        }
      }
      lines.push(pts);
    }
    return lines;
  }

  function strikeFruit(idx, hitVx, hitVy) {
    if (screen !== 'play' || step !== 'crack') return false;
    if (!skewer.length) return false;
    // Find target fruit: prefer explicit idx if uncracked, else nearest uncracked
    const pos = fruitPositions();
    let target = (idx !== undefined && skewer[idx] && skewer[idx].shell > 0) ? idx : -1;
    if (target === -1) {
      let bestD = 1e9;
      for (let i = 0; i < pos.length; i++) {
        if (skewer[i].shell <= 0) continue;
        const d = (pos[i].x - hitVx) ** 2 + (pos[i].y - hitVy) ** 2;
        if (d < bestD) { bestD = d; target = i; }
      }
      if (target === -1) {
        // All shells already cracked -> strike spawns tiny sparkle clink
        sfxClick();
        spawnSparkles(hitVx, hitVy, 8, '#ffe680');
        return false;
      }
    }
    const p = pos[target], f = skewer[target];
    const hx = hitVx !== undefined ? clamp(hitVx, p.x - p.r, p.x + p.r) : p.x;
    const hy = hitVy !== undefined ? clamp(hitVy, p.y - p.r, p.y + p.r) : p.y;
    combo = (simTime - lastStrikeTime < 1.7) ? combo + 1 : 1;
    lastStrikeTime = simTime;
    if (combo > maxCombo) maxCombo = combo;
    f.shell = Math.max(0, Math.round((f.shell - 0.5) * 100) / 100);
    const newLines = makeCracks((hx - p.x) / skewerScale, (hy - p.y) / skewerScale, target * 7 + Math.round(coating) + (f.shell === 0 ? 3 : 1));
    for (const ln of newLines) f.cracks.push(ln);

    const shellCol = skewerGolden ? '#ffd633' : (GLAZE_MAP[glaze] || GLAZE_MAP.amber).color;
    const shardCount = f.shell === 0 ? 18 : 9;
    spawnShards(hx, hy, shardCount, shellCol, goldenActive());
    spawnSparkles(hx, hy, f.shell === 0 ? 18 : 8, '#fff6cc');
    rings.push({ x: hx, y: hy, r: 8, max: f.shell === 0 ? 95 : 62, life: 0.35, t: 0, color: shellCol });
    shake = Math.min(13, 6 + combo * 0.7);
    mallet = { x: hx, y: hy, t: 0, angle: -0.9 };
    sfxCrack(combo);

    let label = 'CRACK!';
    if (combo >= 4 || (f.shell === 0 && combo >= 3)) label = 'PERFECT CRACK!';
    else if (combo >= 2 || f.shell === 0) label = 'CRISP!';
    floaters = []; const fa = skewerAnchor(); const flText = combo > 1 && label !== 'PERFECT CRACK!' ? label + ' ×' + combo : label; floaters.push({ text: flText, sub: '', x: fa.kx, y: view.portrait ? 266 : 146, t: 0, life: 0.8, color: combo >= 4 ? '#ffe14d' : '#fff7d6' });
    score += (25 + combo * 8) * (combo >= 5 ? 2 : 1);
    if (score > save.bestScore) save.bestScore = score;
    if (skewer.every((s) => s.shell <= 0)) {
      toast('All shells cracked — Serve Order!', 2.6);
    }
    return true;
  }
  function goldenActive() { return skewerGolden || glaze === 'golden'; }

  function ticketSatisfied() {
    if (!ticket) return false;
    const fOk = ticket.fruits.every((o) => o.got >= o.need);
    return fOk && (!ticket.glaze || ticket.glazeDone);
  }
  function completeOrder(auto) {
    autoCompleted = !!auto;
    starsEarned = 1;
    const ratio = timeLeft / timeLimit;
    if (auto || (ratio >= 0.3 && coating >= 45)) starsEarned = 2;
    if (!auto && ratio >= 0.45 && avgCoatSum / Math.max(1, levelSkewers) >= 75) starsEarned = 3;
    if (auto) starsEarned = 3;
    save.stars[level] = Math.max(save.stars[level] || 0, starsEarned);
    if (level >= save.bestStage) { save.bestStage = Math.min(999, level + 1); }
    persist(true);
    screen = 'levelComplete';
    userPaused = false; blurPaused = false;
    sfxFanfare();
    confettiBurst();
    applyAudioGains();
  }

  function unlockAlbumItem(id) {
    const item = ALBUM[id];
    const isNew = !save.albumCounts[id];
    save.albumCounts[id] = (save.albumCounts[id] || 0) + 1;
    return isNew ? item.name : null;
  }
  function unlockNextLocked(preferGolden) {
    const order = preferGolden ? [11].concat(ALBUM.map((a) => a.id).filter((i) => i !== 11)) : ALBUM.map((a) => a.id);
    for (const id of order) {
      if (!save.albumCounts[id]) {
        unlockAlbumItem(id);
        persist(true);
        return ALBUM[id].name;
      }
    }
    return null;
  }
  function albumUnlocked() {
    return ALBUM.filter((a) => (save.albumCounts[a.id] || 0) > 0).length;
  }

  function serveSkewer() {
    if (screen !== 'play' || step !== 'crack') return false;
    if (skewer.some((s) => s.shell > 0)) {
      toast('Crack every candy shell first!', 2.2);
      // Auto strike next uncracked fruit to help player
      const nextIdx = skewer.findIndex((s) => s.shell > 0);
      const fp = fruitPositions();
      if (fp[nextIdx]) strikeFruit(nextIdx, fp[nextIdx].x, fp[nextIdx].y);
      return false;
    }
    const golden = goldenActive();
    if (skewerGolden && goldenCharges > 0) goldenCharges--;
    const earned = 120 + Math.round(coating * 3) + maxCombo * 25 + (golden ? 250 : 0);
    score += earned;
    if (score > save.bestScore) save.bestScore = score;
    serveTotal++; levelSkewers++;
    avgCoatSum += coating;
    save.totalSkewers = (save.totalSkewers || 0) + 1;

    const newUnlocks = [];
    lastServedPreview = skewer.map((s) => ({ fruit: s.fruit }));
    for (const s of skewer) {
      for (const a of ALBUM) {
        if (a.glaze !== 'golden' && a.fruit === s.fruit && a.glaze === glaze) {
          const u = unlockAlbumItem(a.id);
          if (u) newUnlocks.push(u);
        }
      }
    }
    if (newUnlocks.length === 0 && skewer.length) {
      // Friendly progression: any fruit on the stick can inspire a matching album recipe
      const firstFruit = skewer[0].fruit;
      const alt = ALBUM.find((a) => a.glaze !== 'golden' && a.fruit === firstFruit) || ALBUM[0];
      const u = unlockAlbumItem(alt.id);
      if (u) newUnlocks.push(u);
    }
    if (golden) {
      const u = unlockAlbumItem(11);
      if (u && newUnlocks.indexOf(u) === -1) newUnlocks.push(u);
    }

    const lastFruits = skewer.slice();
    sfxServe();
    confettiBurst();

    if (mode === 'order' && ticket) {
      for (const item of ticket.fruits) {
        const cnt = lastFruits.filter((s) => s.fruit === item.fruit).length;
        item.got = Math.min(item.need, item.got + cnt);
      }
      if (!ticket.glaze || glaze === ticket.glaze || golden) ticket.glazeDone = true;
      persist(true);
      if (ticketSatisfied()) {
        lastServeInfo = { earned, coating, maxCombo, newUnlocks };
        completeOrder(false);
      } else {
        const goldNext = goldenCharges > 0;
        resetSkewer(goldNext);
        toast(newUnlocks.length ? 'New Album Unlock: ' + newUnlocks[0] + '!' : 'Order progress saved — make the next skewer!', 3);
      }
    } else {
      persist(true);
      lastServeInfo = { earned, coating, maxCombo, newUnlocks };
      screen = 'served';
      toast(newUnlocks.length ? 'NEW COLLECTION: ' + newUnlocks[0] + '!' : 'Sweet crunch!', 3);
    }
    applyAudioGains();
    return true;
  }

  function grantReward() {
    rewardCount++;
    goldenCharges += 3;
    skewerGolden = true;
    if (step !== 'skewer' && coating > 0) {
      // Transform current shell into golden crystal live
      spawnSparkles(view.portrait ? 195 : 600, view.portrait ? 370 : 300, 36, '#ffd633');
    }
    const preferGold = true;
    if (screen === 'play' && mode === 'order' && ticket) {
      for (const o of ticket.fruits) o.got = o.need;
      ticket.glazeDone = true;
      unlockNextLocked(preferGold);
      toast('Golden Glaze granted — Order Auto-Filled!', 3);
      completeOrder(true);
    } else if (screen === 'levelComplete') {
      const u = unlockNextLocked(preferGold);
      if (u) toast('Golden Glaze + Unlocked: ' + u, 3.2);
      else { score += 500; toast('Golden Glaze + 500 Bonus Coins!', 3); }
      confettiBurst();
      sfxFanfare();
    } else {
      const u = unlockNextLocked(preferGold);
      if (u) toast('Golden Glaze + Unlocked: ' + u, 3.2);
      else { score += 500; toast('Golden Glaze + 500 Bonus Coins!', 3); }
      spawnSparkles(view.portrait ? 195 : 600, view.portrait ? 370 : 300, 40, '#ffd633');
      sfxFanfare();
    }
    persist(true);
  }

  function tryReward() {
    if (navBusy) return;
    sfxClick();
    if (bridge && typeof bridge.rewarded === 'function') {
      bridge.rewarded('golden-glaze-autofill', () => { grantReward(); }, () => {
        toast('Ad not available right now', 2.8);
        applyAudioGains();
      });
    } else {
      toast('Ad not available right now', 2.8);
    }
  }

  function goNextOrder() {
    if (navBusy) return;
    navBusy = true;
    const nextLv = level + 1;
    if (bridge && typeof bridge.interstitial === 'function') {
      bridge.interstitial('next', 'next-order', () => { navBusy = false; startOrder(nextLv); });
    } else { navBusy = false; startOrder(nextLv); }
  }
  function goRetryOrder() {
    if (navBusy) return;
    navBusy = true;
    const lv = level;
    if (bridge && typeof bridge.interstitial === 'function') {
      bridge.interstitial('next', 'retry-order', () => { navBusy = false; startOrder(lv); });
    } else { navBusy = false; startOrder(lv); }
  }

  // ---------------- Particles & FX ----------------
  function spawnSparkles(x, y, n, color) {
    for (let i = 0; i < n && particles.length < 420; i++) {
      const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 190;
      particles.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, g: 240, r: 2 + Math.random() * 3.5, life: 0.5 + Math.random() * 0.6, t: 0, color, rot: 0, vr: 0 });
    }
  }
  function spawnShards(x, y, n, color, gold) {
    for (let i = 0; i < n && particles.length < 420; i++) {
      const a = Math.random() * Math.PI * 2, sp = 110 + Math.random() * 330;
      particles.push({
        kind: 'shard', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 150, g: 820,
        r: 4 + Math.random() * 8, life: 0.75 + Math.random() * 0.65, t: 0, color, gold,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14, shape: i % 3
      });
    }
  }
  function spawnSplash(x, y, n, color) {
    for (let i = 0; i < n && particles.length < 420; i++) {
      const a = -Math.PI * Math.random(), sp = 120 + Math.random() * 260;
      particles.push({ kind: 'drop', x: x + (Math.random() - 0.5) * 120, y, vx: Math.cos(a) * sp, vy: -90 - Math.random() * 240, g: 760, r: 3 + Math.random() * 4, life: 0.65, t: 0, color, rot: 0, vr: 0 });
    }
  }
  function spawnMist(x, y, n) {
    for (let i = 0; i < n && particles.length < 420; i++) {
      particles.push({ kind: 'mist', x: x + (Math.random() - 0.5) * 240, y: y + (Math.random() - 0.5) * 24, vx: (Math.random() - 0.5) * 60, vy: -25 - Math.random() * 45, g: -20, r: 14 + Math.random() * 20, life: 1.1 + Math.random() * 0.8, t: 0, color: '#ffffff', rot: 0, vr: 0 });
    }
  }
  function confettiBurst() {
    const cx = view.portrait ? 195 : 480;
    for (let i = 0; i < 56; i++) {
      const x = cx + (Math.random() - 0.5) * (view.portrait ? 300 : 600);
      const y = (view.portrait ? 180 : 90) + Math.random() * 80;
      const cols = ['#ff5d8f', '#ffd166', '#4ecdc4', '#9bf00b', '#ff9f1c', '#ffffff'];
      particles.push({ kind: 'confetti', x, y, vx: (Math.random() - 0.5) * 180, vy: -60 + Math.random() * 80, g: 210, r: 4 + Math.random() * 4, life: 2.2, t: 0, color: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10 });
    }
  }

  // ---------------- Update ----------------
  function update(dt) {
    simTime += dt;
    // Decay shake/mallet & FX timers even during overlays? Only when not frozen
    if (!isFrozen()) {
      shake = Math.max(0, shake - dt * 34);
      if (mallet) { mallet.t += dt; if (mallet.t > 0.22) mallet = null; }

      // Ambient syrup pot bubbles on play & menu
      if (screen === 'play' && (step === 'dip' || step === 'skewer')) {
        for (const b of bubbles) {
          b.y -= b.sp * dt * (step === 'dip' && (autoDip || pointerDownState || spaceHeld) ? 2.2 : 1);
          if (b.y < -42) b.y = 44;
        }
        if (Math.random() < dt * (step === 'dip' ? 4 : 1.4)) sfxBubble();
      }

      if (screen === 'play') {
        if (mode === 'order' && !isFrozen()) {
          timeLeft -= dt;
          if (timeLeft <= 0) {
            timeLeft = 0;
            screen = 'gameOver';
            sfxClick();
            applyAudioGains();
          }
        }
        if (screen === 'play' && simTime - lastStrikeTime > 1.8 && combo > 0 && step === 'crack') combo = 0;

        if (step === 'dip') {
          const holding = autoDip || spaceHeld || pointerDownState;
          if (coating < 100) {
            dipDepth = lerp(dipDepth, holding ? 1 : 0.12, Math.min(1, dt * 7));
            if (dipDepth > 0.55) {
              const swirlBonus = (pointerDownState || Math.abs(Math.cos(simTime * 4.6)) > 0.2) ? 1.12 : 1;
              coating = Math.min(100, coating + dt * 52 * swirlBonus);
              if (Math.random() < dt * 14) {
                const a = skewerAnchor();
                particles.push({ kind: 'drop', x: a.kx + (Math.random() - 0.5) * 56, y: a.ky + 84 * a.scale, vx: (Math.random() - 0.5) * 40, vy: 30 + Math.random() * 60, g: 420, r: 2.5 + Math.random() * 3, life: 0.5, t: 0, color: goldenActive() ? '#ffd633' : GLAZE_MAP[glaze].color, rot: 0, vr: 0 });
              }
            }
            if (coating >= 100) {
              perfectCoat = true; autoDip = false; dipDepth = 0;
              score += 80;
              sfxServe();
              const a = skewerAnchor();
              spawnSparkles(a.kx, a.ky, 26, '#ffe066');
              toast('PERFECT COAT! Ready to quench in ice →', 2.6);
            }
          } else {
            dipDepth = lerp(dipDepth, 0, Math.min(1, dt * 6));
          }
        } else if (step === 'quench') {
          const holding = true;
          quenchDepth = lerp(quenchDepth, holding ? 1 : 0.2, Math.min(1, dt * 8));
          quench = Math.min(100, quench + dt * 62);
          if (Math.random() < dt * 22) {
            const pg = potGeom();
            spawnMist(pg.cx, pg.rimY, 2);
            if (Math.random() < 0.5) spawnSplash(pg.cx, pg.rimY, 3, '#9be8ff');
          }
          if (quench >= 100) enterCrack();
        }
      }
    }

    if (!isFrozen()) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.t += dt;
        if (p.t >= p.life) { particles.splice(i, 1); continue; }
        p.vy += (p.g || 0) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.rot += (p.vr || 0) * dt;
        if (p.kind === 'mist') p.r += dt * 18;
      }
      for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.t += dt; f.y -= dt * 46;
        if (f.t >= f.life) floaters.splice(i, 1);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.t += dt;
        if (r.t >= r.life) rings.splice(i, 1);
      }
    }
  }

  // ---------------- Input handlers ----------------
  function handleButton(id) {
    if (id === 'musicToggle') { save.musicOn = !save.musicOn; ensureAudio(); persist(false); applyAudioGains(); sfxClick(); return true; }
    if (id === 'sfxToggle') { save.sfxOn = !save.sfxOn; ensureAudio(); persist(false); applyAudioGains(); sfxClick(); return true; }
    ensureAudio();

    if (screen === 'menu') {
      if (id === 'play') { selectedLevel = Math.min(selectedLevel, Math.max(1, save.bestStage)); startOrder(selectedLevel); sfxClick(); return true; }
      if (id === 'playOrder') { startOrder(selectedLevel); sfxClick(); return true; }
      if (id === 'playZen') { startCozy(); sfxClick(); return true; }
      if (id === 'collectionOpen') { screen = 'collection'; sfxClick(); return true; }
      if (id === 'stagePrev') { selectedLevel = selectedLevel <= 1 ? 12 : selectedLevel - 1; sfxClick(); return true; }
      if (id === 'stageNext') { selectedLevel = selectedLevel >= 12 ? 1 : selectedLevel + 1; sfxClick(); return true; }
    }
    if (screen === 'collection') {
      if (id === 'backMenu' || id === 'home') { screen = 'menu'; sfxClick(); return true; }
    }
    if (screen === 'play') {
      if (id === 'home') { screen = 'menu'; userPaused = false; blurPaused = false; applyAudioGains(); sfxClick(); return true; }
      if (id === 'pauseToggle') { userPaused = !userPaused; blurPaused = false; applyAudioGains(); sfxClick(); return true; }
      if (id === 'collectionOpen') { screen = 'collection'; sfxClick(); return true; }
      if (id.startsWith('fruit-')) { addFruit(id.slice(6)); return true; }
      if (id.startsWith('glaze-')) {
        if (step === 'skewer' || step === 'dip') {
          glaze = id.slice(6);
          skewerGolden = glaze === 'golden';
          sfxClick();
          return true;
        }
      }
      if (id === 'clearSkewer') { skewer = []; sfxClick(); return true; }
      if (id === 'dipNext') { enterDip(); return true; }
      if (id === 'quenchNext') { enterQuench(); return true; }
      if (id === 'backSkewer') { step = 'skewer'; coating = 0; perfectCoat = false; dipDepth = 0; autoDip = false; for (const it of skewer) { it.shell = 1; it.cracks = []; } sfxClick(); return true; }
      if (id === 'crackNext') { if (quench < 40) { quench = 60; } enterCrack(); return true; }
      if (id === 'backDip') { step = 'dip'; autoDip = true; sfxClick(); return true; }
      if (id === 'serve') { serveSkewer(); return true; }
      if (id === 'reward') { tryReward(); return true; }
    }
    if (screen === 'levelComplete') {
      if (id === 'nextLevel') { goNextOrder(); return true; }
      if (id === 'replayLevel') { goRetryOrder(); return true; }
      if (id === 'menu') { screen = 'menu'; sfxClick(); return true; }
      if (id === 'reward') { tryReward(); return true; }
    }
    if (screen === 'gameOver') {
      if (id === 'retry') { goRetryOrder(); return true; }
      if (id === 'menu') { screen = 'menu'; sfxClick(); return true; }
    }
    if (screen === 'served') {
      if (id === 'nextSkewer') { resetSkewer(goldenCharges > 0); screen = 'play'; sfxClick(); return true; }
      if (id === 'servedCollection') { screen = 'collection'; sfxClick(); return true; }
      if (id === 'menu') { screen = 'menu'; sfxClick(); return true; }
    }
    return false;
  }

  function tapStage(vx, vy) {
    if (screen !== 'play') return false;
    if (step === 'skewer') {
      // Click on skewer fruit to remove it, or empty area to add smart fruit
      const pos = fruitPositions();
      for (let i = pos.length - 1; i >= 0; i--) {
        if (Math.hypot(vx - pos[i].x, vy - pos[i].y) < pos[i].r * 1.2) {
          skewer.splice(i, 1); sfxClick(); return true;
        }
      }
      return false;
    }
    if (step === 'dip') {
      autoDip = !autoDip;
      sfxDip();
      const pg = potGeom();
      spawnSplash(pg.cx, pg.rimY, 12, GLAZE_MAP[glaze].color);
      return true;
    }
    if (step === 'quench') {
      quench = Math.min(100, quench + 18);
      const pg = potGeom();
      spawnSplash(pg.cx, pg.rimY, 18, '#9be8ff');
      spawnMist(pg.cx, pg.rimY, 5);
      noiseBurst(0.4, 4600, 1, 0.25, 'highpass');
      if (quench >= 100) enterCrack();
      return true;
    }
    if (step === 'crack') {
      const pos = fruitPositions();
      let hitIdx = -1, bestD = 1e9;
      for (const p of pos) {
        const d = Math.hypot(vx - p.x, vy - p.y);
        if (d < bestD) { bestD = d; if (d < p.r * 1.5 && skewer[p.idx].shell > 0) hitIdx = p.idx; }
      }
      return strikeFruit(hitIdx >= 0 ? hitIdx : undefined, vx, vy);
    }
    return false;
  }

  function pointerDown(cx, cy) {
    ensureAudio();
    const v = toVirtual(cx, cy);
    pointerPos = v;
    buildButtons();
    // Buttons first (reverse so overlays win)
    for (let i = lastButtons.length - 1; i >= 0; i--) {
      const b = lastButtons[i];
      if (v.x >= b.x && v.x <= b.x + b.w && v.y >= b.y && v.y <= b.y + b.h) {
        if ((blurPaused || userPaused) && screen === 'play' && b.id !== 'musicToggle' && b.id !== 'sfxToggle' && b.id !== 'pauseToggle') {
          userPaused = false; blurPaused = false; applyAudioGains();
          return;
        }
        pointerDownState = false;
        handleButton(b.id);
        return;
      }
    }
    if (blurPaused || userPaused) {
      blurPaused = false; userPaused = false; applyAudioGains(); return;
    }
    pointerDownState = true;
    tapStage(v.x, v.y);
  }
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    pointerDown(e.clientX, e.clientY);
  }, { passive: false });
  window.addEventListener('pointermove', (e) => {
    pointerPos = toVirtual(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', () => { pointerDownState = false; });
  window.addEventListener('pointercancel', () => { pointerDownState = false; });

  function smartNextFruit() {
    if (mode === 'order' && ticket) {
      const cur = {};
      for (const s of skewer) cur[s.fruit] = (cur[s.fruit] || 0) + 1;
      for (const o of ticket.fruits) if ((cur[o.fruit] || 0) < o.need) return o.fruit;
    }
    return FRUITS[(skewer.length * 3 + Math.floor(simTime)) % FRUITS.length].key;
  }
  function primaryAction() {
    if (screen === 'menu') { handleButton('play'); return; }
    if (screen === 'levelComplete') { handleButton('nextLevel'); return; }
    if (screen === 'gameOver') { handleButton('retry'); return; }
    if (screen === 'served') { handleButton('nextSkewer'); return; }
    if (screen !== 'play') return;
    if (step === 'skewer') {
      if (skewer.length < 4) addFruit(smartNextFruit());
      else enterDip();
    } else if (step === 'dip') enterQuench();
    else if (step === 'quench') enterCrack();
    else if (step === 'crack') {
      if (skewer.every((s) => s.shell <= 0)) serveSkewer();
      else {
        const idx = skewer.findIndex((s) => s.shell > 0);
        const pos = fruitPositions();
        strikeFruit(idx, pos[idx].x, pos[idx].y);
      }
    }
  }
  window.addEventListener('keydown', (e) => {
    ensureAudio();
    if (e.repeat && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); return; }
    if (e.key === 'm' || e.key === 'M') handleButton('musicToggle');
    else if (e.key === 'n' || e.key === 'N' || e.key === 's' || e.key === 'S') handleButton('sfxToggle');
    else if (e.key === 'Escape') {
      if (screen === 'play') { userPaused = !userPaused; blurPaused = false; applyAudioGains(); }
      else if (screen === 'collection') screen = 'menu';
    } else if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      spaceHeld = true;
      if (blurPaused || userPaused) { blurPaused = false; userPaused = false; applyAudioGains(); }
      else primaryAction();
    } else if (e.key === 'r' || e.key === 'R') {
      if (screen === 'play' && mode === 'order') goRetryOrder();
      else if (screen === 'play' && mode === 'cozy') resetSkewer(false);
      else if (screen === 'gameOver' || screen === 'levelComplete') goRetryOrder();
    } else if (e.key >= '1' && e.key <= '8') {
      if (screen === 'play' && step === 'skewer') addFruit(FRUITS[Number(e.key) - 1].key);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.code === 'Space') spaceHeld = false;
  });

  function triggerBlurPause() {
    blurPaused = true;
    pointerDownState = false; spaceHeld = false;
    applyAudioGains();
  }
  window.addEventListener('blur', triggerBlurPause);
  window.addEventListener('focus', applyAudioGains);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) triggerBlurPause();
    applyAudioGains();
  });

  // ---------------- Rendering helpers ----------------
  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  }
  function fitFont(g, text, maxW, basePx, weight, family) {
    let px = basePx;
    const fam = family || '"Trebuchet MS", "Avenir Next", Arial, sans-serif';
    while (px > 8) {
      g.font = (weight || 700) + ' ' + px + 'px ' + fam;
      if (g.measureText(text).width <= maxW) return px;
      px -= 0.5;
    }
    return px;
  }
  function drawStarIcon(g, cx, cy, r, color) {
    g.save(); g.fillStyle = color;
    starPath(g, cx, cy, 5, r, r * 0.46);
    g.fill();
    g.restore();
  }

  // Background & wings drawn in full CSS pixel space so 16:9 and 4:3 have zero black bars
  function drawEnvironment() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Warm candy-shop wall gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#5d2433'); bg.addColorStop(0.5, '#8a3b45'); bg.addColorStop(1, '#4b1d28');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Subtle wallpaper stripes across full width
    ctx.fillStyle = 'rgba(255,214,170,0.055)';
    const stripeW = Math.max(18, W * 0.022);
    for (let x = 0; x < W; x += stripeW * 2) ctx.fillRect(x, 0, stripeW, H);

    const k = view.k, sx = view.ox, sy = view.oy, sw = view.vw * k, sh = view.vh * k;

    // Side wings decorations (outside central 4:3 stage on wide screens)
    const wingW = sx;
    if (!view.portrait && wingW > 30) {
      // Hanging bunting flags in wings
      for (const side of [0, 1]) {
        const x0 = side === 0 ? 0 : sx + sw;
        const ww = wingW;
        ctx.save();
        ctx.strokeStyle = '#f5c26b'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x0, 26); ctx.quadraticCurveTo(x0 + ww / 2, 52, x0 + ww, 26); ctx.stroke();
        const flagCols = ['#ff6b8b', '#ffd166', '#6ee7b7', '#7dd3fc'];
        for (let i = 0; i < 5; i++) {
          const fx = x0 + (ww / 5) * (i + 0.5), fy = 30 + Math.sin((i / 4) * Math.PI) * 18;
          ctx.fillStyle = flagCols[i % 4];
          ctx.beginPath(); ctx.moveTo(fx - ww * 0.075, fy); ctx.lineTo(fx + ww * 0.075, fy); ctx.lineTo(fx, fy + ww * 0.13); ctx.closePath(); ctx.fill();
        }
        // Candy jar shelves in wings
        for (let shelf = 0; shelf < 3; shelf++) {
          const yy = H * (0.27 + shelf * 0.22);
          ctx.fillStyle = '#6b3522';
          roundRect(ctx, x0 + ww * 0.08, yy, ww * 0.84, 10, 4); ctx.fill();
          ctx.fillStyle = 'rgba(255,220,170,0.25)'; ctx.fillRect(x0 + ww * 0.08, yy, ww * 0.84, 2);
          // Two candy jars per shelf
          for (let j = 0; j < 2; j++) {
            const jx = x0 + ww * (0.28 + j * 0.42), jy = yy - 6;
            const jw = Math.min(46, ww * 0.28), jh = jw * 1.18;
            ctx.fillStyle = 'rgba(255,250,235,0.26)';
            roundRect(ctx, jx - jw / 2, jy - jh, jw, jh, 10); ctx.fill();
            ctx.strokeStyle = 'rgba(255,245,220,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
            // Candies inside
            const cols = ['#ff4d6d', '#ffd166', '#80ed99', '#4cc9f0', '#f72585'];
            for (let c = 0; c < 10; c++) {
              const cx = jx + ((c * 17 + shelf * 7) % 20 - 10) * (jw / 46);
              const cy = jy - 10 - ((c * 13) % Math.floor(jh - 22));
              ctx.fillStyle = cols[(c + j + shelf) % cols.length];
              ctx.beginPath(); ctx.arc(cx, cy, jw * 0.13, 0, Math.PI * 2); ctx.fill();
            }
            // Jar lid
            ctx.fillStyle = j % 2 ? '#e63946' : '#f4a261';
            roundRect(ctx, jx - jw * 0.44, jy - jh - 7, jw * 0.88, 9, 4); ctx.fill();
          }
        }
        ctx.restore();
      }
    }

    // Central 4:3 stage backdrop panel (warm cream kitchen card, fills full height, soft border)
    ctx.save();
    const pg = ctx.createLinearGradient(0, sy, 0, sy + sh);
    pg.addColorStop(0, '#fff3dc'); pg.addColorStop(0.55, '#ffe5c4'); pg.addColorStop(1, '#f6c792');
    ctx.fillStyle = pg;
    ctx.fillRect(sx - 2, sy, sw + 4, sh);
    // Subtle tile grid on stage backdrop
    ctx.strokeStyle = 'rgba(196,120,60,0.07)'; ctx.lineWidth = 1;
    const tile = 46 * k;
    for (let x = sx; x < sx + sw; x += tile) { ctx.beginPath(); ctx.moveTo(x, sy); ctx.lineTo(x, sy + sh); ctx.stroke(); }
    for (let y = sy; y < sy + sh; y += tile) { ctx.beginPath(); ctx.moveTo(sx, y); ctx.lineTo(sx + sw, y); ctx.stroke(); }
    // Stage warm trim edges
    ctx.fillStyle = '#d99a5b';
    ctx.fillRect(sx, sy, 5 * k, sh); ctx.fillRect(sx + sw - 5 * k, sy, 5 * k, sh);
    // Wooden counter band at bottom of stage
    ctx.fillStyle = '#b86b35';
    ctx.fillRect(sx, sy + sh - 74 * k, sw, 74 * k);
    ctx.fillStyle = 'rgba(255,220,170,0.25)';
    ctx.fillRect(sx, sy + sh - 74 * k, sw, 4 * k);
    ctx.restore();
  }

  function drawButton(g, b) {
    g.save();
    const disabled = !!b.disabled;
    let fill = '#fff8ec', stroke = '#d88b3c', textCol = '#5b2c14';
    if (b.style === 'primary') { fill = disabled ? '#cbb9a6' : '#ff4d6d'; stroke = disabled ? '#a89988' : '#b81d3d'; textCol = '#ffffff'; }
    else if (b.style === 'gold') { fill = '#ffd166'; stroke = '#c47f0a'; textCol = '#4d2600'; }
    if (b.glaze) {
      const active = (glaze === b.glaze && !skewerGolden) || (b.glaze === 'golden' && skewerGolden);
      fill = active ? '#ffe3a3' : '#fff9ef';
      stroke = active ? '#e67e22' : '#d9b38c';
    }

    // Soft drop shadow drawn with layered rounded rects
    g.fillStyle = 'rgba(90,40,10,0.18)';
    roundRect(g, b.x + 2, b.y + 4, b.w, b.h, 14); g.fill();

    roundRect(g, b.x, b.y, b.w, b.h, 14);
    g.fillStyle = fill; g.fill();
    g.lineWidth = 2.2; g.strokeStyle = stroke; g.stroke();
    // Top glossy sheen
    g.fillStyle = 'rgba(255,255,255,0.22)';
    roundRect(g, b.x + 5, b.y + 3, b.w - 10, b.h * 0.36, 10); g.fill();

    if (b.icon) {
      drawIcon(g, b.icon, b.x + b.w / 2, b.y + b.h / 2, Math.min(b.w, b.h) * 0.32, b.active === false);
      g.restore(); return;
    }
    if (b.fruit) {
      const isP = view.portrait;
      const r = isP ? 14 : 20;
      const cx = b.x + b.w / 2, cy = b.y + (isP ? 21 : 27);
      g.drawImage(getFruitSprite(b.fruit), cx - r * 1.43, cy - r * 1.43, r * 2.86, r * 2.86);
      g.fillStyle = '#5b2c14';
      fitFont(g, b.label, b.w - 8, isP ? 10.5 : 13, 800);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(b.label, cx, b.y + b.h - (isP ? 10 : 14));
      // Hotkey badge
      g.fillStyle = '#f4a261';
      roundRect(g, b.x + 5, b.y + 5, 18, 18, 5); g.fill();
      g.fillStyle = '#fff'; g.font = '800 11px Arial'; g.textAlign = 'center';
      g.fillText(String(b.hotkey), b.x + 14, b.y + 14.5);
      if (skewer.some((s) => s.fruit === b.fruit) && step === 'skewer') {
        g.strokeStyle = '#ff4d6d'; g.lineWidth = 3; roundRect(g, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 13); g.stroke();
      }
      g.restore(); return;
    }
    if (b.glaze) {
      const active = glaze === b.glaze && !skewerGolden;
      if (active) {
        g.strokeStyle = '#ff6b35'; g.lineWidth = 3; roundRect(g, b.x + 2, b.y + 2, b.w - 4, b.h - 4, 12); g.stroke();
      }
      g.fillStyle = GLAZE_MAP[b.glaze].chip;
      if (b.w < 90) {
        const gx = b.x + b.w / 2, gy = b.y + 15;
        g.beginPath(); g.arc(gx, gy, 8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(120,60,10,0.4)'; g.lineWidth = 1.4; g.stroke();
        g.fillStyle = '#5b2c14';
        fitFont(g, b.label, b.w - 6, 10.5, 800);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(b.label, gx, b.y + b.h - 12);
      } else {
        const gx = b.x + 22, gy = b.y + b.h / 2;
        g.beginPath(); g.arc(gx, gy, Math.min(13, b.h * 0.2), 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(120,60,10,0.4)'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = '#5b2c14';
        fitFont(g, b.label, b.w - 50, 15, 800);
        g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText(b.label, b.x + 40, gy);
      }
      g.restore(); return;
    }

    const hasSub = !!b.sub;
    const px = fitFont(g, b.label, b.w - 20, b.style === 'primary' && !hasSub ? 23 : 17, 900, '"Trebuchet MS", Arial, sans-serif');
    g.fillStyle = textCol;
    g.font = '900 ' + px + 'px "Trebuchet MS", Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(b.label, b.x + b.w / 2, b.y + (hasSub ? b.h * 0.35 : b.h * 0.51));
    if (hasSub) {
      g.font = '700 ' + Math.max(10, px * 0.66) + 'px "Trebuchet MS", Arial, sans-serif';
      g.globalAlpha = 0.88;
      g.fillText(b.sub, b.x + b.w / 2, b.y + b.h * 0.74);
    }
    g.restore();
  }

  function drawIcon(g, type, cx, cy, r, off) {
    g.save();
    if (type === 'music') {
      g.strokeStyle = '#7a3b12'; g.fillStyle = '#7a3b12'; g.lineWidth = 3; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx + r * 0.5, cy - r * 0.9); g.lineTo(cx + r * 0.5, cy + r * 0.5); g.stroke();
      g.beginPath(); g.moveTo(cx + r * 0.5, cy - r * 0.9); g.lineTo(cx + r * 1.05, cy - r * 0.72); g.stroke();
      g.beginPath(); g.ellipse(cx + r * 0.2, cy + r * 0.6, r * 0.45, r * 0.34, -0.3, 0, Math.PI * 2); g.fill();
    } else if (type === 'sfx') {
      g.fillStyle = '#7a3b12';
      g.beginPath(); g.moveTo(cx - r, cy - r * 0.4); g.lineTo(cx - r * 0.4, cy - r * 0.4); g.lineTo(cx + r * 0.25, cy - r); g.lineTo(cx + r * 0.25, cy + r); g.lineTo(cx - r * 0.4, cy + r * 0.4); g.lineTo(cx - r, cy + r * 0.4); g.closePath(); g.fill();
      g.strokeStyle = '#7a3b12'; g.lineWidth = 2.6; g.lineCap = 'round';
      g.beginPath(); g.arc(cx + r * 0.3, cy, r * 0.7, -0.7, 0.7); g.stroke();
      g.beginPath(); g.arc(cx + r * 0.3, cy, r * 1.15, -0.65, 0.65); g.stroke();
    } else if (type === 'pause') {
      g.fillStyle = '#7a3b12';
      g.beginPath(); g.roundRect(cx - r * 0.65, cy - r * 0.85, r * 0.46, r * 1.7, 3); g.fill();
      g.beginPath(); g.roundRect(cx + r * 0.2, cy - r * 0.85, r * 0.46, r * 1.7, 3); g.fill();
    } else if (type === 'album') {
      g.strokeStyle = '#7a3b12'; g.lineWidth = 2.2;
      for (let i = 0; i < 4; i++) {
        const ox = (i % 2 - 0.5) * r * 1.2, oy = (Math.floor(i / 2) - 0.5) * r * 1.2;
        roundRect(g, cx + ox - r * 0.48, cy + oy - r * 0.48, r * 0.96, r * 0.96, 3);
        g.stroke();
      }
    }
    if (off) {
      g.strokeStyle = '#d62828'; g.lineWidth = 3.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx - r * 1.15, cy - r * 1.15); g.lineTo(cx + r * 1.15, cy + r * 1.15); g.stroke();
    }
    g.restore();
  }

  // Draw a single fruit with optional candy glaze coat
  function drawCandyFruit(g, item, x, y, r, coatAmt, glazeKey, isGolden) {
    const drawR = r * 1.43;
    g.drawImage(getFruitSprite(item.fruit || item.key || item), x - drawR, y - drawR, drawR * 2, drawR * 2);
    const coatA = coatAmt === undefined ? 1 : coatAmt;
    if (coatA > 0.01) {
      g.save();
      g.globalAlpha = clamp(coatA, 0, 1);
      const sr = r * 2.38;
      g.drawImage(getShellSprite(glazeKey || glaze, isGolden), x - sr / 2, y - sr / 2 - r * 0.04, sr, sr);
      g.restore();
    }
  }

  // ---------------- Draw skewer ----------------
  function drawSkewer(g, opts) {
    const a = skewerAnchor();
    const kx = a.kx, ky = a.ky, sc = a.scale;
    const list = (opts && opts.items) ? opts.items : skewer;
    const offs = currentOffsets(list.length);

    // Syrup strands stretching from lifting skewer back to liquid surface
    if (step === 'dip' && dipDepth > 0.04 && dipDepth < 0.86 && list.length) {
      const pg = potGeom();
      const coatCol = goldenActive() ? '#ffd84a' : GLAZE_MAP[glaze].color;
      g.save();
      g.strokeStyle = coatCol; g.lineCap = 'round';
      for (let i = 0; i < list.length; i++) {
        const fy = ky + offs[i] * sc;
        if (fy + 20 > pg.rimY - 26) {
          g.globalAlpha = 0.85 * (1 - dipDepth * 0.8);
          g.lineWidth = Math.max(1.5, 6 * (1 - dipDepth));
          const sx = kx + (i % 2 ? 11 : -10) * sc;
          g.beginPath(); g.moveTo(sx, fy + 22 * sc); g.quadraticCurveTo(sx + 2, (fy + pg.rimY) / 2, sx - 1, pg.rimY + 2); g.stroke();
        }
      }
      g.restore();
    }

    const topF = list.length ? offs[0] * sc - 30 * sc : -50 * sc;
    const botF = list.length ? offs[list.length - 1] * sc + 28 * sc : 50 * sc;
    const topStickY = ky + topF - 12 * sc, botStickY = ky + botF;

    // Bamboo stick
    g.save();
    const sg = g.createLinearGradient(kx - 5 * sc, 0, kx + 5 * sc, 0);
    sg.addColorStop(0, '#c9944c'); sg.addColorStop(0.4, '#f3d395'); sg.addColorStop(1, '#a87532');
    g.fillStyle = sg;
    g.beginPath();
    g.moveTo(kx - 4.5 * sc, topStickY); g.lineTo(kx + 4.5 * sc, topStickY);
    g.lineTo(kx + 4.5 * sc, botStickY - 10 * sc); g.lineTo(kx, botStickY + 5 * sc); g.lineTo(kx - 4.5 * sc, botStickY - 10 * sc);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(120,75,20,0.45)'; g.lineWidth = 1.5 * sc;
    for (let yy = topStickY + 24 * sc; yy < botStickY - 10 * sc; yy += 32 * sc) {
      g.beginPath(); g.moveTo(kx - 4.5 * sc, yy); g.lineTo(kx + 4.5 * sc, yy); g.stroke();
    }
    // Red ribbon bow at top of stick
    g.fillStyle = '#e63946';
    g.beginPath(); g.moveTo(kx, topStickY + 6 * sc); g.lineTo(kx - 13 * sc, topStickY - 3 * sc); g.lineTo(kx - 11 * sc, topStickY + 13 * sc); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(kx, topStickY + 6 * sc); g.lineTo(kx + 13 * sc, topStickY - 3 * sc); g.lineTo(kx + 11 * sc, topStickY + 13 * sc); g.closePath(); g.fill();
    g.beginPath(); g.arc(kx, topStickY + 6 * sc, 4.5 * sc, 0, Math.PI * 2); g.fill();
    g.restore();

    if (step === 'skewer' && !(opts && opts.items)) {
      const slotSc = 1.3;
      for (let i = skewer.length; i < 4; i++) {
        const fy = ky + offs[i] * sc;
        g.save();
        g.strokeStyle = 'rgba(180,100,40,0.4)'; g.lineWidth = 2; g.setLineDash([5, 5]);
        g.beginPath(); g.arc(kx, fy, 25 * slotSc * 0.92, 0, Math.PI * 2); g.stroke();
        g.setLineDash([]);
        g.fillStyle = 'rgba(150,85,30,0.5)'; g.font = '700 ' + Math.round(15 * sc) + 'px Arial';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(i + 1), kx, fy);
        g.restore();
      }
    }

    const coatAmt = step === 'dip' ? coating / 100 : 1;
    for (let i = 0; i < list.length; i++) {
      const fy = ky + offs[i] * sc;
      const item = list[i];
      g.save();
      g.translate(kx, fy); g.rotate(item.rot || 0); g.translate(-kx, -fy);
      if (step === 'skewer' || (opts && opts.bare)) {
        drawCandyFruit(g, item, kx, fy, 25 * sc, 0, glaze, goldenActive());
      } else {
        const cAmt = (step === 'crack' && item.shell <= 0) ? 0 : coatAmt;
        drawCandyFruit(g, item, kx, fy, 25 * sc, cAmt, glaze, goldenActive());
        if (item.cracks && item.cracks.length && item.shell > 0) {
          g.save();
          g.beginPath(); g.arc(kx, fy, 33 * sc, 0, Math.PI * 2); g.clip();
          g.lineCap = 'round'; g.lineJoin = 'round';
          for (const ln of item.cracks) {
            g.beginPath();
            for (let j = 0; j < ln.length; j++) {
              const px = kx + ln[j][0] * sc, py = fy + ln[j][1] * sc;
              if (j === 0) g.moveTo(px, py); else g.lineTo(px, py);
            }
            g.strokeStyle = 'rgba(95,45,8,0.7)'; g.lineWidth = 3 * sc;
            g.stroke();
            g.strokeStyle = 'rgba(255,255,255,0.96)'; g.lineWidth = 1.4 * sc;
            g.stroke();
          }
          g.restore();
        }
        // Glossy crystal sparkles on coated fruit
        if (item.shell > 0 && step !== 'skewer') {
          g.fillStyle = 'rgba(255,255,255,0.85)';
          const tw = 0.5 + 0.5 * Math.sin(simTime * 5 + i * 2);
          g.globalAlpha = 0.4 + tw * 0.6;
          starPath(g, kx - 18 * sc, fy - 20 * sc, 4, 6 * sc, 2 * sc); g.fill();
          g.globalAlpha = 1;
        }
      }
      g.restore();
    }
  }

  // ---------------- Scene drawing (pot, bowl, board) ----------------
  function drawPot(g) {
    const pg = potGeom();
    const { cx, rimY, bottomY, w } = pg;
    const glazeCol = skewerGolden ? '#ffd23f' : GLAZE_MAP[glaze].color;
    const liquidDark = skewerGolden ? '#d99300' : (glaze === 'coconut' ? '#e8dcc8' : (glaze === 'berry' ? '#d92b79' : (glaze === 'cinnamon' ? '#8c4316' : '#c96a08')));

    // Outer copper body + handles
    const cg = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    cg.addColorStop(0, '#8f3d14'); cg.addColorStop(0.25, '#e58b45'); cg.addColorStop(0.5, '#ffc078'); cg.addColorStop(0.78, '#d96e28'); cg.addColorStop(1, '#7c2f0d');
    g.fillStyle = cg;
    g.beginPath();
    g.moveTo(cx - w / 2, rimY);
    g.bezierCurveTo(cx - w / 2 - 8, bottomY - 30, cx - w * 0.32, bottomY, cx, bottomY);
    g.bezierCurveTo(cx + w * 0.32, bottomY, cx + w / 2 + 8, bottomY - 30, cx + w / 2, rimY);
    g.closePath(); g.fill();
    // Warm burner glow under pot
    const bg = g.createRadialGradient(cx, bottomY + 4, 10, cx, bottomY + 4, w * 0.52);
    bg.addColorStop(0, 'rgba(255,120,25,0.42)'); bg.addColorStop(1, 'rgba(255,120,25,0)');
    g.fillStyle = bg;
    g.beginPath(); g.ellipse(cx, bottomY + 4, w * 0.52, 20, 0, 0, Math.PI * 2); g.fill();
    // Handles
    g.strokeStyle = '#6e2810'; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.arc(cx - w / 2 - 6, rimY + 26, 20, Math.PI * 0.55, Math.PI * 1.5); g.stroke();
    g.beginPath(); g.arc(cx + w / 2 + 6, rimY + 26, 20, -Math.PI * 0.5, Math.PI * 0.45); g.stroke();
    // Liquid surface
    const lg = g.createRadialGradient(cx - 30, rimY - 4, 10, cx, rimY, w * 0.5);
    lg.addColorStop(0, '#ffe08a'); lg.addColorStop(0.4, glazeCol); lg.addColorStop(1, liquidDark);
    g.fillStyle = lg;
    g.beginPath(); g.ellipse(cx, rimY, w / 2 - 3, 23, 0, 0, Math.PI * 2); g.fill();
    // Ripples
    g.strokeStyle = 'rgba(255,250,220,0.5)'; g.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const rr = 24 + ((simTime * 48 + i * 40) % 130);
      g.globalAlpha = 0.6 * (1 - (rr - 24) / 130);
      g.beginPath(); g.ellipse(cx + Math.sin(i * 3 + simTime) * 40, rimY, rr, rr * 0.13, 0, 0, Math.PI * 2); g.stroke();
    }
    g.globalAlpha = 1;
    // Rising bubbles on surface
    for (const b of bubbles) {
      const bx = cx + b.x * (w / 340);
      const by = rimY + b.y * 0.22;
      const br = b.r * (0.85 + 0.3 * Math.sin(simTime * 8 + b.x));
      g.fillStyle = 'rgba(255,248,215,0.68)';
      g.beginPath(); g.ellipse(bx, by, br, br * 0.56, 0, 0, Math.PI * 2); g.fill();
    }
  }
  function drawPotFront(g) {
    const pg = potGeom();
    const { cx, rimY, w } = pg;
    const glazeCol = skewerGolden ? '#ffd23f' : GLAZE_MAP[glaze].color;
    // Translucent syrup sheen over dipped portion (top 14px below rimY)
    g.save();
    g.globalAlpha = 0.42;
    g.fillStyle = glazeCol;
    g.beginPath(); g.ellipse(cx, rimY, w / 2 - 3, 23, 0, 0, Math.PI); g.closePath(); g.fill();
    g.globalAlpha = 1;
    // Crisp copper front lip arc
    g.strokeStyle = '#8f3d14'; g.lineWidth = 8;
    g.beginPath(); g.ellipse(cx, rimY, w / 2 + 1, 23, 0, 0.02 * Math.PI, 0.98 * Math.PI); g.stroke();
    g.strokeStyle = '#ffcf8b'; g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(cx, rimY, w / 2 + 1, 23, 0, 0.02 * Math.PI, 0.98 * Math.PI); g.stroke();
    // Steam wisps above pot (sides so not obscuring skewer)
    g.strokeStyle = 'rgba(255,255,255,0.26)'; g.lineWidth = 5; g.lineCap = 'round';
    for (const side of [-1, 1]) {
      const sx = cx + side * 125, phase = simTime * 1.8 + side;
      g.beginPath();
      for (let k = 0; k < 5; k++) {
        const yy = rimY - 32 - k * 14, xx = sx + Math.sin(phase + k * 0.8) * 9;
        if (k === 0) g.moveTo(xx, yy); else g.lineTo(xx, yy);
      }
      g.stroke();
    }
    g.restore();
  }

  function drawIceBowl(g) {
    const pg = potGeom();
    const { cx, rimY, bottomY, w } = pg;
    const bg = g.createLinearGradient(cx - w / 2, rimY, cx + w / 2, bottomY);
    bg.addColorStop(0, '#5cc8ff'); bg.addColorStop(0.5, '#2f8fd8'); bg.addColorStop(1, '#1b5d99');
    g.fillStyle = bg;
    g.beginPath();
    g.moveTo(cx - w / 2 - 8, rimY);
    g.bezierCurveTo(cx - w / 2 - 10, bottomY - 12, cx - w * 0.3, bottomY + 4, cx, bottomY + 4);
    g.bezierCurveTo(cx + w * 0.3, bottomY + 4, cx + w / 2 + 10, bottomY - 12, cx + w / 2 + 8, rimY);
    g.closePath(); g.fill();
    g.fillStyle = '#8ee4ff';
    g.beginPath(); g.ellipse(cx, rimY, w / 2 + 2, 23, 0, 0, Math.PI * 2); g.fill();
    // Ice cubes floating on surface
    for (let i = 0; i < 9; i++) {
      const ix = cx - w * 0.38 + i * (w * 0.095);
      const iy = rimY + ((i % 3) - 1) * 7 + Math.sin(simTime * 2.2 + i) * 2.5;
      g.save(); g.translate(ix, iy); g.rotate(0.3 * Math.sin(simTime + i));
      g.fillStyle = 'rgba(235,252,255,0.9)';
      roundRect(g, -15, -11, 30, 22, 6); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2; g.stroke();
      g.restore();
    }
  }
  function drawIceBowlFront(g) {
    const pg = potGeom();
    const { cx, rimY, w } = pg;
    g.save();
    g.fillStyle = 'rgba(110,218,255,0.4)';
    g.beginPath(); g.ellipse(cx, rimY, w / 2 + 2, 23, 0, 0, Math.PI); g.closePath(); g.fill();
    g.strokeStyle = '#1b5d99'; g.lineWidth = 8;
    g.beginPath(); g.ellipse(cx, rimY, w / 2 + 4, 23, 0, 0.02 * Math.PI, 0.98 * Math.PI); g.stroke();
    g.strokeStyle = '#e3fbff'; g.lineWidth = 4;
    g.beginPath(); g.ellipse(cx, rimY, w / 2 + 4, 23, 0, 0.02 * Math.PI, 0.98 * Math.PI); g.stroke();
    // Cold frost ring around bowl base
    g.strokeStyle = 'rgba(160,240,255,0.4)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(cx, rimY + 118, w * 0.34, 10, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  function drawBoard(g) {
    const p = view.portrait;
    const cx = p ? 195 : 600, y = p ? 516 : 472;
    g.save();
    const pg = g.createLinearGradient(0, y - 26, 0, y + 34);
    pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#ffd6e0');
    g.fillStyle = pg;
    g.beginPath(); g.ellipse(cx, y, p ? 146 : 218, p ? 24 : 32, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ff8fab'; g.lineWidth = 3; g.stroke();
    g.strokeStyle = 'rgba(255,143,171,0.4)'; g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, y, p ? 118 : 182, p ? 16 : 21, 0, 0, Math.PI * 2); g.stroke();
    g.restore();
  }

  function drawParticles(g) {
    for (const p of particles) {
      const alpha = clamp(1 - p.t / p.life, 0, 1);
      g.save();
      g.globalAlpha = p.kind === 'mist' ? alpha * 0.32 : alpha;
      g.translate(p.x, p.y); g.rotate(p.rot || 0);
      if (p.kind === 'shard') {
        g.fillStyle = p.color;
        g.beginPath();
        if (p.shape === 0) { g.moveTo(-p.r, -p.r * 0.6); g.lineTo(p.r, -p.r * 0.2); g.lineTo(0, p.r); }
        else if (p.shape === 1) { g.moveTo(0, -p.r); g.lineTo(p.r * 0.9, p.r * 0.7); g.lineTo(-p.r * 0.8, p.r * 0.5); }
        else { g.rect(-p.r * 0.7, -p.r * 0.5, p.r * 1.4, p.r); }
        g.closePath(); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.2; g.stroke();
      } else if (p.kind === 'confetti') {
        g.fillStyle = p.color;
        g.fillRect(-p.r * 0.6, -p.r * 0.35, p.r * 1.2, p.r * 0.7);
      } else if (p.kind === 'spark') {
        g.fillStyle = p.color;
        starPath(g, 0, 0, 4, p.r * 1.5, p.r * 0.5); g.fill();
      } else {
        g.fillStyle = p.color;
        g.beginPath(); g.arc(0, 0, p.r, 0, Math.PI * 2); g.fill();
      }
      g.restore();
    }
    for (const r of rings) {
      const t = r.t / r.life;
      g.save();
      g.globalAlpha = (1 - t) * 0.85;
      g.strokeStyle = r.color; g.lineWidth = 5 * (1 - t) + 1;
      g.beginPath(); g.arc(r.x, r.y, r.r + (r.max - r.r) * t, 0, Math.PI * 2); g.stroke();
      g.restore();
    }
    for (const f of floaters) {
      const alpha = clamp(1 - f.t / f.life, 0, 1);
      g.save();
      g.globalAlpha = alpha;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const fs = f.text.length > 12 ? 22 : (f.text.length > 8 ? 26 : 30);
      g.font = '900 ' + fs + 'px "Arial Black", Impact, sans-serif';
      g.lineJoin = 'round';
      g.strokeStyle = '#8a2b00'; g.lineWidth = 6;
      g.strokeText(f.text, f.x, f.y);
      const tg = g.createLinearGradient(0, f.y - 16, 0, f.y + 16);
      tg.addColorStop(0, '#ffffff'); tg.addColorStop(1, f.color);
      g.fillStyle = tg; g.fillText(f.text, f.x, f.y);
      if (f.sub) {
        g.font = '900 17px "Trebuchet MS", Arial, sans-serif';
        g.strokeStyle = '#8a2b00'; g.lineWidth = 4; g.strokeText(f.sub, f.x, f.y + 26);
        g.fillStyle = '#ffe066'; g.fillText(f.sub, f.x, f.y + 26);
      }
      g.restore();
    }
    if (mallet) {
      g.save();
      g.translate(mallet.x + 30, mallet.y - 34);
      g.rotate(mallet.angle + Math.sin((mallet.t / 0.22) * Math.PI) * 1.1);
      g.fillStyle = '#a86428';
      roundRect(g, -4, -8, 8, 48, 4); g.fill();
      g.fillStyle = '#d99148';
      roundRect(g, -22, -26, 44, 24, 8); g.fill();
      g.strokeStyle = '#7a4215'; g.lineWidth = 2; g.stroke();
      g.restore();
    }
  }

  // ---------------- HUD & Ticket ----------------
  function drawTicketCard(g) {
    const p = view.portrait;
    const x = p ? 10 : 16, y = p ? 66 : 80, w = p ? 370 : 236, h = p ? 116 : 166;
    g.save();
    g.fillStyle = 'rgba(90,40,10,0.18)';
    roundRect(g, x + 3, y + 4, w, h, 14); g.fill();
    g.fillStyle = '#fffdf6';
    roundRect(g, x, y, w, h, 14); g.fill();
    g.strokeStyle = '#e09f3e'; g.lineWidth = 2.4; g.stroke();

    // Ticket serrated top strip
    g.fillStyle = '#ff4d6d';
    roundRect(g, x, y, w, 28, 14); g.fill();
    g.fillRect(x, y + 16, w, 12);

    if (mode === 'order' && ticket) {
      g.fillStyle = '#ffffff';
      g.font = '900 14px "Trebuchet MS", Arial'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText('Order #' + level + ' · ' + CUSTOMER_NAMES[(level - 1) % CUSTOMER_NAMES.length], x + 12, y + 14);
      // Timer on right of header
      g.textAlign = 'right'; g.font = '900 14px Arial';
      g.fillStyle = timeLeft < 20 ? '#7a0014' : '#fff6cc';
      g.fillText(Math.ceil(timeLeft) + 's', x + w - 12, y + 14);

      // Timer bar
      const tbW = w - 24;
      g.fillStyle = '#f1e3d3'; roundRect(g, x + 12, y + 33, tbW, 6, 3); g.fill();
      g.fillStyle = timeLeft < 20 ? '#e63946' : '#2ec4b6';
      roundRect(g, x + 12, y + 33, tbW * clamp(timeLeft / timeLimit, 0, 1), 6, 3); g.fill();

      if (!p) {
        // Landscape compact layout: fruit icons rows
        let fy = y + 62;
        for (const it of ticket.fruits.slice(0, 3)) {
          g.drawImage(getFruitSprite(it.fruit), x + 14, fy - 16, 32, 32);
          g.fillStyle = '#4a250e'; g.font = '800 12px "Trebuchet MS", Arial';
          g.textAlign = 'left';
          const shortN = FRUIT_MAP[it.fruit].short;
          g.fillText(shortN, x + 50, fy + 1);
          const done = it.got >= it.need;
          g.fillStyle = done ? '#1b9e77' : '#7a4b1e';
          g.font = '900 13px Arial';
          g.fillText(done ? '✓ ' + it.got + '/' + it.need : it.got + '/' + it.need, x + 104, fy + 1);
          fy += 31;
        }
        // Glaze requirement line at bottom of ticket
        const gy = y + h - 18;
        g.fillStyle = GLAZE_MAP[ticket.glaze].chip;
        g.beginPath(); g.arc(x + 25, gy, 8, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#b8791e'; g.lineWidth = 1.4; g.stroke();
        g.fillStyle = ticket.glazeDone ? '#1b9e77' : '#5b2c14';
        fitFont(g, (ticket.glazeDone ? '✓ ' : '') + GLAZE_MAP[ticket.glaze].name, w - 56, 11.5, 800);
        g.textAlign = 'left'; g.fillText((ticket.glazeDone ? '✓ ' : '') + GLAZE_MAP[ticket.glaze].name, x + 40, gy + 1);
      } else {
        // Portrait horizontal ticket layout
        const colW = (w - 24) / Math.max(1, ticket.fruits.length);
        ticket.fruits.forEach((it, i) => {
          const fx = x + 14 + i * colW + 18, fy = y + 64;
          g.drawImage(getFruitSprite(it.fruit), fx - 16, fy - 16, 32, 32);
          g.fillStyle = it.got >= it.need ? '#1b9e77' : '#5b2c14';
          g.font = '900 13px Arial'; g.textAlign = 'left';
          g.fillText(it.got + '/' + it.need, fx + 20, fy + 5);
        });
        const gy = y + 98;
        g.fillStyle = GLAZE_MAP[ticket.glaze].chip;
        g.beginPath(); g.arc(x + 22, gy, 7, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#b8791e'; g.lineWidth = 1.2; g.stroke();
        g.fillStyle = ticket.glazeDone ? '#1b9e77' : '#5b2c14';
        g.font = '800 12px "Trebuchet MS", Arial'; g.textAlign = 'left';
        g.fillText((ticket.glazeDone ? '✓ ' : 'Glaze: ') + GLAZE_MAP[ticket.glaze].name, x + 35, gy + 1);
        g.fillStyle = '#9c6b3c'; g.font = '700 11px Arial'; g.textAlign = 'right';
        g.fillText('Combo goal ×' + ticket.targetCombo, x + w - 14, gy + 1);
      }
    } else {
      g.fillStyle = '#ffffff'; g.font = '900 14px "Trebuchet MS", Arial'; g.textAlign = 'left';
      g.fillText('Cozy ASMR · No Timer', x + 12, y + 15);
      g.fillStyle = '#6b3b17'; g.font = '800 12.5px "Trebuchet MS", Arial'; g.textAlign = 'left';
      if (!p) {
        g.fillText('Relax & craft candy', x + 14, y + 54);
        g.fillText('skewers at your pace.', x + 14, y + 74);
        g.fillStyle = '#b45309'; g.font = '900 12px Arial';
        g.fillText('Album: ' + albumUnlocked() + '/12  ·  Sticks: ' + save.totalSkewers, x + 14, y + 104);
        g.fillText('Golden Glaze: ×' + goldenCharges, x + 14, y + 130);
      } else {
        g.fillText('Craft freely · Album ' + albumUnlocked() + '/12 · Sticks ' + save.totalSkewers, x + 12, y + 52);
        g.fillStyle = '#b45309'; g.font = '800 12px Arial';
        g.fillText('Golden Glaze ×' + goldenCharges + '  ·  Best Score ' + save.bestScore.toLocaleString('en-US'), x + 12, y + 76);
      }
    }
    g.restore();
  }

  function drawTopHud(g) {
    const p = view.portrait;
    g.save();
    // Step pills
    const labels = ['1 Skewer', '2 Dip', '3 Quench', '4 Crack'];
    const steps = ['skewer', 'dip', 'quench', 'crack'];
    const curIdx = steps.indexOf(step);
    if (!p) {
      for (let i = 0; i < 4; i++) {
        const x = 222 + i * 102, y = 18, w = 96, h = 40;
        roundRect(g, x, y, w, h, 20);
        g.fillStyle = i === curIdx ? '#ff4d6d' : (i < curIdx ? '#ffd6de' : 'rgba(255,250,240,0.75)');
        g.fill();
        g.fillStyle = i === curIdx ? '#ffffff' : '#7a4320';
        g.font = '800 12.5px "Trebuchet MS", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(labels[i], x + w / 2, y + h / 2 + 0.5);
      }
      // Score pill between steps and album icon
      g.fillStyle = '#5b2c14'; g.font = '900 14px "Trebuchet MS", Arial'; g.textAlign = 'center';
      g.fillText(score.toLocaleString('en-US'), 694, 32);
      g.fillStyle = '#9c5a22'; g.font = '700 10px Arial';
      g.fillText('SCORE', 694, 49);
    } else {
      g.fillStyle = '#5b2c14'; g.font = '900 14px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(score.toLocaleString('en-US'), 239, 33);
    }
    g.restore();
  }

  function drawWorkbenchBanner(g) {
    if (screen !== 'play') return;
    const p = view.portrait;
    const showingToast = simTime < toastUntil && !!toastText;
    let text = '';
    if (showingToast) text = toastText;
    else if (step === 'skewer') text = skewer.length === 0 ? 'Tap fresh fruits below to skewer!' : (skewer.length < 4 ? skewer.length + '/4 fruits · Tap Dip or add more' : 'Skewer ready — Dip in Syrup →');
    else if (step === 'dip') text = 'Swirling in ' + (goldenActive() ? 'Golden Crystal' : GLAZE_MAP[glaze].name) + ' syrup · Tap pot to ' + (autoDip ? 'lift' : 'dip');
    else if (step === 'quench') text = 'Quenching in ice water · Sizzle into crystal shell!';
    else {
      const cracked = skewer.filter((s) => s.shell <= 0).length;
      text = skewer.every((s) => s.shell <= 0) ? 'All cracked! Tap Serve Order →' : 'Tap to CRACK! ' + cracked + '/' + skewer.length + ' cracked · Combo ×' + Math.max(1, combo || 1);
    }
    g.save();
    fitFont(g, text, p ? 348 : 650, p ? 13.5 : 15.5, 800);
    const tw = Math.min(p ? 370 : 690, g.measureText(text).width + 34);
    const bx = (p ? 195 : 600) - tw / 2;
    const by = p ? 190 : 76;
    roundRect(g, bx, by, tw, 32, 16);
    g.fillStyle = showingToast ? 'rgba(158,54,16,0.94)' : 'rgba(91,44,20,0.88)'; g.fill();
    if (showingToast) { g.strokeStyle = '#ffd166'; g.lineWidth = 2; g.stroke(); }
    g.fillStyle = showingToast ? '#ffe680' : '#fff3d6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, bx + tw / 2, by + 16);
    g.restore();
  }

  function drawMeters(g) {
    const p = view.portrait;
    if (step === 'dip') {
      const x = p ? 30 : 292, y = p ? 226 : 112, w = p ? 330 : 614, h = 26;
      g.save();
      g.fillStyle = '#fffaf0'; roundRect(g, x, y, w, h, 10); g.fill();
      g.strokeStyle = '#d88b3c'; g.lineWidth = 2; g.stroke();
      const fillW = Math.max(0, (w - 4) * clamp(coating / 100, 0, 1));
      if (fillW > 2) {
        const gr = g.createLinearGradient(x, 0, x + w, 0);
        gr.addColorStop(0, '#ffb703'); gr.addColorStop(1, '#ff6b35');
        g.fillStyle = gr; roundRect(g, x + 2, y + 2, fillW, h - 4, 8); g.fill();
      }
      g.fillStyle = '#3d1c08';
      g.font = '900 13px "Trebuchet MS", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('Coating Uniformity  ' + Math.round(coating) + '%' + (perfectCoat ? '  PERFECT!' : ''), x + w / 2, y + h / 2 + 0.5);
      g.restore();
    } else if (step === 'quench') {
      const x = p ? 30 : 292, y = p ? 226 : 112, w = p ? 330 : 614, h = 26;
      g.save();
      g.fillStyle = '#fffaf0'; roundRect(g, x, y, w, h, 10); g.fill();
      g.strokeStyle = '#2f8fd8'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#48cae4';
      if (quench > 1) { roundRect(g, x + 2, y + 2, (w - 4) * clamp(quench / 100, 0, 1), h - 4, 8); g.fill(); }
      g.fillStyle = '#082f49'; g.font = '900 13px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('Crystal Set  ' + Math.round(quench) + '%', x + w / 2, y + h / 2 + 0.5);
      g.restore();
    } else if (step === 'crack') {
      // Crack progress is shown in the unified top banner pill (single hint at a time)
      void 0;
    } else if (step === 'skewer' && !p) {
      g.save();
      g.fillStyle = '#8a4b1c'; g.font = '800 13px "Trebuchet MS", Arial'; g.textAlign = 'center';
      const hint = goldenActive() ? '★ GOLDEN CRYSTAL GLAZE ARMED (' + goldenCharges + ') ★' : 'Shell Flavor: ' + GLAZE_MAP[glaze].name;
      g.fillText(hint, 600, 470);
      g.restore();
    }
  }

  function drawPlay(g) {
    drawTopHud(g);
    drawTicketCard(g);
    drawWorkbenchBanner(g);

    if (step === 'dip') {
      drawPot(g);
      const pg = potGeom();
      g.save();
      g.beginPath(); g.rect(-300, -300, 2000, pg.rimY + 15 + 300); g.clip();
      drawSkewer(g);
      g.restore();
      drawPotFront(g);
    } else if (step === 'quench') {
      drawIceBowl(g);
      const pg = potGeom();
      g.save();
      g.beginPath(); g.rect(-300, -300, 2000, pg.rimY + 14 + 300); g.clip();
      drawSkewer(g);
      g.restore();
      drawIceBowlFront(g);
    } else if (step === 'crack') {
      drawBoard(g);
      drawSkewer(g);
      if (skewer.some((s) => s.shell > 0)) {
        const pulse = 0.5 + 0.5 * Math.sin(simTime * 5);
        g.save();
        g.strokeStyle = 'rgba(255,77,109,' + (0.35 + pulse * 0.45) + ')';
        g.lineWidth = 2.5;
        for (const fp of fruitPositions()) {
          if (skewer[fp.idx].shell > 0) {
            g.beginPath(); g.arc(fp.x, fp.y, fp.r * (1.35 + pulse * 0.12), 0, Math.PI * 2); g.stroke();
          }
        }
        g.restore();
      }
    } else {
      drawSkewer(g);
    }

    drawMeters(g);
    drawParticles(g);

    // Golden glaze charge badge
    if (goldenCharges > 0 || skewerGolden) {
      g.save();
      const txt = 'GOLDEN GLAZE ×' + goldenCharges;
      g.font = '900 11px Arial';
      const w = g.measureText(txt).width + 20;
      const bx = view.portrait ? 10 : 266, by = view.portrait ? 118 : 252;
      if (!view.portrait) {
        roundRect(g, bx, by, w, 24, 12); g.fillStyle = '#ffd166'; g.fill();
        g.fillStyle = '#5b2c14'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(txt, bx + w / 2, by + 12);
      }
      g.restore();
    }

    if (step === 'quench' || step === 'crack') {
      // Draw current flavor summary card where glaze chips sit
      g.save();
      const p = view.portrait;
      const x = p ? 10 : 27, y = p ? 548 : 552, w = p ? 370 : 906, h = p ? 160 : 74;
      roundRect(g, x, y, w, h, 16);
      g.fillStyle = 'rgba(255,250,240,0.85)'; g.fill();
      g.strokeStyle = '#e2b483'; g.lineWidth = 2; g.stroke();
      const gObj = GLAZE_MAP[glaze];
      g.fillStyle = skewerGolden ? '#ffd633' : gObj.chip;
      g.beginPath(); g.arc(x + 32, y + h / 2, 20, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#b8791e'; g.stroke();
      g.fillStyle = '#5b2c14'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = '900 ' + (p ? 14 : 18) + 'px "Trebuchet MS", Arial';
      const label = (skewerGolden ? 'Golden Crystal · ' : '') + gObj.name;
      g.fillText(label, x + 64, y + (p ? 30 : h / 2 - 10));
      g.fillStyle = '#8a5329'; g.font = '700 ' + (p ? 12 : 14) + 'px "Trebuchet MS", Arial';
      if (step === 'crack') g.fillText(p ? 'Click fruits or press Space to crack!' : 'Click each fruit twice or swipe across · Combo hits earn CRISP! bonus points', x + 64, y + (p ? 56 : h / 2 + 16));
      else g.fillText(p ? 'Freezing candy shell...' : 'Ice bath locks in a thin, glassy, ultra-crisp shell', x + 64, y + (p ? 56 : h / 2 + 16));
      g.restore();
    }
  }
  function pX(v) { return view.ox + v * view.k; }
  function pY(v) { return view.oy + v * view.k; }

  // ---------------- Menu / Collection / Modals ----------------
  function drawMenuArt(g) {
    const p = view.portrait;
    // Decorative hero skewers flanking title or behind on portrait
    g.save();
    if (!p) {
      drawDecorSkewer(g, 150, 270, 0.86, -0.22, ['strawberry', 'grape', 'mandarin', 'kiwi'], 'amber');
      drawDecorSkewer(g, 810, 270, 0.86, 0.22, ['blueberry', 'starfruit', 'strawberry', 'pineapple'], 'berry');
    } else {
      drawDecorSkewer(g, 86, 260, 0.36, -0.2, ['strawberry', 'grape', 'mandarin', 'kiwi'], 'amber');
      drawDecorSkewer(g, 195, 262, 0.36, 0, ['blueberry', 'starfruit', 'strawberry', 'pineapple'], 'berry');
      drawDecorSkewer(g, 304, 260, 0.36, 0.2, ['hawthorn', 'mandarin', 'grape', 'kiwi'], 'coconut');
    }
    g.restore();

    // Logo text with thick candy outline and gradient
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const parts = splitTitleLines(GAME_TITLE);
    const cx = p ? 195 : 480;
    const t1Y = p ? 98 : 96, t2Y = p ? 148 : 156;
    drawCandyTitleLine(g, parts[0], cx, t1Y, p ? 330 : 560, p ? 44 : 64, '#fff6c8', '#ffb703', '#ff4d6d');
    if (parts[1]) drawCandyTitleLine(g, parts[1], cx, t2Y, p ? 330 : 520, p ? 40 : 60, '#ffffff', '#ff9f1c', '#ff4d6d');

    // Tagline pill
    const tag = 'Candy-Glaze Fruit Skewer ASMR';
    const tpx = fitFont(g, tag, p ? 300 : 460, p ? 14 : 18, 800);
    const tw = g.measureText(tag).width + 36;
    roundRect(g, cx - tw / 2, p ? 172 : 208, tw, 28, 14);
    g.fillStyle = 'rgba(91,44,20,0.86)'; g.fill();
    g.fillStyle = '#ffe8a3'; g.font = '800 ' + tpx + 'px "Trebuchet MS", Arial';
    g.fillText(tag, cx, p ? 186 : 223);
    g.restore();

    // Bottom stats / selected stage label
    g.save();
    g.fillStyle = '#5b2c14'; g.font = '900 ' + (p ? 17 : 22) + 'px "Trebuchet MS", Arial';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const selStars = save.stars[selectedLevel] || 0;
    g.fillText('Order Stage ' + selectedLevel + (selStars ? '  (' + '★'.repeat(selStars) + ')' : '') + ' / 12', p ? 195 : 480, p ? 663 : 555);
    g.fillStyle = '#7a4320'; g.font = '700 ' + (p ? 12 : 15) + 'px "Trebuchet MS", Arial';
    const foot = 'Best Score ' + save.bestScore.toLocaleString('en-US') + '   ·   Hotkeys: 1-8 fruit, Space step, Esc pause, M/N audio';
    fitFont(g, foot, p ? 360 : 900, p ? 11.5 : 15, 700);
    g.fillText(foot, p ? 195 : 480, p ? 744 : 634);
    g.restore();
  }
  function splitTitleLines(t) {
    const words = t.split(/\s+/);
    if (words.length <= 2) return [t, ''];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }
  function drawCandyTitleLine(g, text, cx, cy, maxW, size, c1, c2, c3) {
    const px = fitFont(g, text, maxW, size, 900, '"Arial Black", Impact, sans-serif');
    g.save();
    g.font = '900 ' + px + 'px "Arial Black", Impact, sans-serif';
    g.lineJoin = 'round';
    g.strokeStyle = '#4d171c'; g.lineWidth = px * 0.19; g.strokeText(text, cx, cy);
    g.strokeStyle = '#fff0d4'; g.lineWidth = px * 0.055; g.strokeText(text, cx, cy);
    const gr = g.createLinearGradient(0, cy - px * 0.5, 0, cy + px * 0.5);
    gr.addColorStop(0, c1); gr.addColorStop(0.48, c2); gr.addColorStop(1, c3);
    g.fillStyle = gr; g.fillText(text, cx, cy);
    g.restore();
  }

  function drawDecorSkewer(g, cx, cy, scale, rot, fruitKeys, glazeKey) {
    g.save();
    g.translate(cx, cy); g.rotate(rot); g.scale(scale, scale);
    // Stick
    g.fillStyle = '#e7c07d';
    roundRect(g, -4.5, -126, 9, 258, 4); g.fill();
    const offs = [-78, -26, 26, 78];
    fruitKeys.forEach((fk, i) => {
      drawCandyFruit(g, { fruit: fk }, 0, offs[i], 27, 1, glazeKey, false, null);
    });
    g.restore();
  }

  function drawCollection(g) {
    const p = view.portrait;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#5b2c14';
    g.font = '900 ' + (p ? 25 : 34) + 'px "Arial Black", Impact, sans-serif';
    g.fillText('Candy Collection', p ? 195 : 480, p ? 36 : 40);
    // Unlocked count subtitle
    const n = albumUnlocked();
    g.fillStyle = '#8a4b1c'; g.font = '800 ' + (p ? 13 : 17) + 'px "Trebuchet MS", Arial';
    g.fillText(n + ' / 12 Recipes Unlocked' + (n >= 12 ? '  ·  Crystal Legend Badge!' : (n >= 3 ? '  ·  Sweet Maker Badge!' : '')), p ? 195 : 480, p ? 76 : 78);
    // Progress bar (landscape between title and grid)
    const bw = p ? 260 : 380, bx = (p ? 195 : 480) - bw / 2, by = p ? 96 : 96;
    roundRect(g, bx, by, bw, 12, 6); g.fillStyle = '#f3d9bd'; g.fill();
    if (n > 0) { roundRect(g, bx, by, bw * (n / 12), 12, 6); g.fillStyle = '#ff4d6d'; g.fill(); }

    const cols = p ? 3 : 4;
    const cw = p ? 116 : 210, ch = p ? 136 : 138;
    const gx = p ? 7 : 18, gyGap = p ? 10 : 14;
    const startX = p ? 14 : 39, startY = p ? 118 : 122;
    ALBUM.forEach((item, idx) => {
      const col = idx % cols, row = Math.floor(idx / cols);
      const x = startX + col * (cw + gx), y = startY + row * (ch + gyGap);
      const unlocked = (save.albumCounts[item.id] || 0) > 0;
      roundRect(g, x, y, cw, ch, 14);
      g.fillStyle = unlocked ? '#fffdf7' : '#e6d2bc'; g.fill();
      g.lineWidth = 2.2; g.strokeStyle = unlocked ? (item.glaze === 'golden' ? '#e9a800' : '#e09f3e') : '#c8ad91'; g.stroke();

      const cx = x + cw / 2, cy = y + (p ? 48 : 50);
      if (unlocked) {
        if (item.glaze === 'golden') drawCandyFruit(g, { fruit: 'starfruit' }, cx, cy, p ? 25 : 29, 1, 'amber', true, null);
        else drawCandyFruit(g, { fruit: item.fruit }, cx, cy, p ? 25 : 29, 1, item.glaze, false, null);
      } else {
        g.globalAlpha = 0.25;
        drawCandyFruit(g, { fruit: item.fruit }, cx, cy, p ? 25 : 29, 0, item.glaze, false, null);
        g.globalAlpha = 1;
        g.fillStyle = '#8a6f55'; g.font = '900 ' + (p ? 24 : 30) + 'px Arial';
        g.fillText('?', cx, cy + 1);
      }
      g.fillStyle = unlocked ? '#4a250e' : '#7d644d';
      const nm = item.name;
      fitFont(g, nm, cw - 10, p ? 10.5 : 12.5, 800);
      g.fillText(nm, cx, y + ch - (p ? 26 : 32));
      g.font = '700 ' + (p ? 9.5 : 11) + 'px "Trebuchet MS", Arial';
      g.fillStyle = item.rarity === 'Legend' ? '#c47f0a' : '#a06838';
      g.fillText(unlocked ? (item.rarity + ' ×' + (save.albumCounts[item.id] || 0)) : item.rarity + ' · Locked', cx, y + ch - 12);
    });
    g.restore();
  }

  function drawModal(g) {
    if (screen !== 'levelComplete' && screen !== 'gameOver' && screen !== 'served') return;
    const p = view.portrait;
    g.save();
    g.fillStyle = 'rgba(58,20,24,0.48)';
    g.fillRect(-1000, -1000, view.vw + 2000, view.vh + 2000);
    const mw = p ? 350 : 660, mh = screen === 'levelComplete' ? (p ? 420 : 466) : (p ? 400 : 390);
    const mx = (p ? 195 : 480) - mw / 2;
    const my = screen === 'levelComplete' ? (p ? 236 : 120) : (p ? 236 : 154);
    roundRect(g, mx + 4, my + 8, mw, mh, 24); g.fillStyle = 'rgba(60,25,10,0.25)'; g.fill();
    roundRect(g, mx, my, mw, mh, 24);
    g.fillStyle = '#fffaf0'; g.fill();
    g.lineWidth = 3.5; g.strokeStyle = screen === 'gameOver' ? '#e63946' : '#f4a261'; g.stroke();

    const cx = p ? 195 : 480;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (screen === 'levelComplete') {
      g.fillStyle = '#e63946'; g.font = '900 ' + (p ? 26 : 36) + 'px "Arial Black", Impact, sans-serif';
      g.fillText(autoCompleted ? 'Order Auto-Filled!' : 'Order Complete!', cx, my + 48);
      for (let i = 0; i < 3; i++) {
        drawStarIcon(g, cx + (i - 1) * (p ? 58 : 76), my + (p ? 104 : 112), p ? 24 : 31, i < starsEarned ? '#ffbe0b' : '#ecd9c4');
      }
      g.fillStyle = '#5b2c14'; g.font = '800 ' + (p ? 15 : 19) + 'px "Trebuchet MS", Arial';
      g.fillText('Stage ' + level + '  ·  Score ' + score.toLocaleString('en-US'), cx, my + (p ? 152 : 166));
      g.fillStyle = '#8a5329'; g.font = '700 ' + (p ? 13 : 15) + 'px "Trebuchet MS", Arial';
      g.fillText('Time left ' + Math.ceil(timeLeft) + 's   ·   Best Crack Combo ×' + Math.max(1, maxCombo), cx, my + (p ? 180 : 198));
      g.fillStyle = '#b45309'; g.font = '800 ' + (p ? 12.5 : 15) + 'px "Trebuchet MS", Arial';
      const albumTxt = 'Collection: ' + albumUnlocked() + '/12  ·  Golden Glaze charges: ' + goldenCharges;
      fitFont(g, albumTxt, mw - 30, p ? 12.5 : 15, 800);
      g.fillText(albumTxt, cx, my + (p ? 214 : 232));
      // Preview next order preview strip
      const nextSpec = makeLevelSpec(level + 1);
      g.fillStyle = '#f4dfc4'; roundRect(g, mx + 26, my + (p ? 236 : 264), mw - 52, p ? 58 : 74, 14); g.fill();
      g.fillStyle = '#6b3412'; g.font = '800 ' + (p ? 12 : 14) + 'px "Trebuchet MS", Arial';
      g.fillText('Next Order #' + (level + 1) + ' · ' + GLAZE_MAP[nextSpec.glaze].name, cx, my + (p ? 252 : 282));
      const xs = mw - 120;
      nextSpec.fruits.forEach(([fk], i) => {
        const fx = cx - (nextSpec.fruits.length - 1) * 26 + i * 52;
        g.drawImage(getFruitSprite(fk), fx - 18, my + (p ? 262 : 292), 36, 36);
      });
    } else if (screen === 'gameOver') {
      g.fillStyle = '#d62828'; g.font = '900 ' + (p ? 24 : 34) + 'px "Arial Black", Impact, sans-serif';
      g.fillText('Time Up!', cx, my + 52);
      g.fillStyle = '#5b2c14'; g.font = '800 ' + (p ? 15 : 19) + 'px "Trebuchet MS", Arial';
      g.fillText('Order #' + level + ' ticket expired.', cx, my + 108);
      g.fillStyle = '#8a5329'; g.font = '700 ' + (p ? 13 : 16) + 'px "Trebuchet MS", Arial';
      g.fillText('Tip: Use Space or Auto-Dip for faster coating.', cx, my + 150);
      g.fillText('Collection: ' + albumUnlocked() + '/12  ·  Score ' + score.toLocaleString('en-US'), cx, my + 184);
    } else if (screen === 'served') {
      const info = lastServeInfo || { earned: 0, coating: 100, maxCombo: 1, newUnlocks: [] };
      g.fillStyle = '#e63946'; g.font = '900 ' + (p ? 26 : 34) + 'px "Arial Black", Impact, sans-serif';
      g.fillText('Served & Crunched!', cx, my + 48);
      // Draw mini finished skewer in modal
      drawDecorSkewer(g, p ? 92 : 230, my + (p ? 152 : 152), p ? 0.42 : 0.56, -0.18, lastServedPreview.map((s) => s.fruit), skewerGolden ? 'amber' : glaze);
      g.textAlign = 'left';
      g.fillStyle = '#5b2c14'; g.font = '800 ' + (p ? 14 : 17) + 'px "Trebuchet MS", Arial';
      g.fillText('+' + info.earned + ' points', p ? 150 : 330, my + (p ? 104 : 104));
      g.fillText('Coating: ' + Math.round(info.coating) + '%', p ? 150 : 330, my + (p ? 132 : 134));
      g.fillText('Max Combo ×' + Math.max(1, info.maxCombo), p ? 150 : 330, my + (p ? 160 : 164));
      g.fillStyle = '#b45309';
      g.fillText('Album: ' + albumUnlocked() + '/12', p ? 150 : 330, my + (p ? 188 : 194));
      g.textAlign = 'center';
      if (info.newUnlocks.length) {
        g.fillStyle = '#ff4d6d'; g.font = '900 ' + (p ? 12 : 15) + 'px "Trebuchet MS", Arial';
        fitFont(g, 'NEW ALBUM: ' + info.newUnlocks[0], mw - 40, p ? 12 : 15, 900);
        g.fillText('NEW ALBUM: ' + info.newUnlocks[0], cx, my + (p ? 222 : 252));
      }
    }
    g.restore();
  }
  let lastServedPreview = [];

  function drawPauseOverlay(g) {
    if (!blurPaused && !userPaused) return;
    g.save();
    g.fillStyle = 'rgba(40,16,22,0.62)';
    g.fillRect(-1000, -1000, view.vw + 2000, view.vh + 2000);
    const w = view.portrait ? 340 : 460, h = 140;
    const x = (view.portrait ? 195 : 480) - w / 2, y = (view.portrait ? 422 : 360) - h / 2;
    roundRect(g, x, y, w, h, 22); g.fillStyle = '#fff6e5'; g.fill();
    g.strokeStyle = '#ff4d6d'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#e63946'; g.font = '900 ' + (view.portrait ? 32 : 38) + 'px "Arial Black", Impact, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Paused', x + w / 2, y + 48);
    g.fillStyle = '#5b2c14'; g.font = '700 ' + (view.portrait ? 14 : 17) + 'px "Trebuchet MS", Arial';
    g.fillText('Tap to Continue / Press Space', x + w / 2, y + 100);
    g.restore();
  }

  function drawToast(g) {
    const txt = simTime < toastUntil ? toastText : '';
    if (!txt || blurPaused || userPaused) return;
    g.save();
    const alpha = clamp((toastUntil - simTime) / 0.4, 0, 1);
    g.globalAlpha = alpha;
    fitFont(g, txt, view.portrait ? 330 : 560, view.portrait ? 12.5 : 14, 800);
    const tw = g.measureText(txt).width + 36;
    const x = (view.portrait ? 195 : 480) - tw / 2;
    const ty = view.portrait ? 798 : 140;
    roundRect(g, x, ty, tw, 30, 15);
    g.fillStyle = 'rgba(76,30,12,0.92)'; g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#ffe8a3'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, x + tw / 2, ty + 15);
    g.restore();
  }

  function render() {
    drawEnvironment();
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.k, view.k);
    if (shake > 0 && screen === 'play') {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }
    if (screen === 'menu') drawMenuArt(ctx);
    else if (screen === 'collection') drawCollection(ctx);
    else {
      drawPlay(ctx);
      if (screen !== 'play') {
        // Keep last skewer visible in modal preview for served
        drawModal(ctx);
      }
    }
    const btns = buildButtons();
    for (const b of btns) drawButton(ctx, b);
    drawPauseOverlay(ctx);
    ctx.restore();
  }

  // ---------------- Resize & Main loop ----------------
  function resize() {
    W = Math.max(1, window.innerWidth);
    H = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    computeView();
  }
  window.addEventListener('resize', resize);
  resize();

  let lastTs = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (manualStep) { render(); lastTs = ts; return; }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
  }
  buildButtons();
  requestAnimationFrame(frame);

  // ---------------- Snapshot & Test API ----------------
  function snapshot() {
    buildButtons();
    const buttons = lastButtons.map((b) => ({
      id: b.id, label: b.label || '', x: b.x * view.k + view.ox, y: b.y * view.k + view.oy, w: b.w * view.k, h: b.h * view.k
    }));
    const frozen = isFrozen();
    return {
      title: GAME_TITLE, screen, mode, level, selectedLevel, step, lastServeInfo,
      score, bestScore: save.bestScore, timeLeft, timeLimit, starsEarned,
      buttons,
      skewer: skewer.map((s) => ({ fruit: s.fruit, shell: s.shell })),
      glaze, coating, perfectCoat, quench, shellCrystal, goldenActive: goldenActive(),
      combo, maxCombo, rewardCount, serveTotal, goldenCharges, goldenSkinsUsed: goldenCharges,
      collection: ALBUM.map((a) => ({ id: a.id, key: a.fruit + '-' + a.glaze, name: a.name, unlocked: (save.albumCounts[a.id] || 0) > 0, count: save.albumCounts[a.id] || 0 })),
      unlockedCount: albumUnlocked(), album: ALBUM.map((a) => ({ key: String(a.id), name: a.name, unlocked: (save.albumCounts[a.id] || 0) > 0, count: save.albumCounts[a.id] || 0 })),
      adPaused: adPauseCount > 0, adPauseCount, blurPaused, userPaused, gmPaused,
      frozen,
      musicOn: save.musicOn, sfxOn: save.sfxOn,
      audioMuted: isMutedNow() || (!save.musicOn && !save.sfxOn),
      audioCtxState: audioCtx ? audioCtx.state : 'none',
      autoDip, particles: particles.length,
      ticket: ticket ? { items: ticket.fruits.map((o) => ({ kind: 'fruit', fruit: o.fruit, type: o.fruit, label: FRUIT_MAP[o.fruit].name, need: o.need, got: o.got })), glaze: ticket.glaze, glazeDone: ticket.glazeDone, targetCombo: ticket.targetCombo } : null,
      simTime, lastToast: simTime < toastUntil ? lastToast : '',
      bridgeMode: bridge ? bridge.mode : 'none',
      view: { portrait: view.portrait, k: view.k, ox: view.ox, oy: view.oy, vw: view.vw, vh: view.vh },
      storageOK
    };
  }

  window.__gameState = snapshot;
  window.__game = {
    title: GAME_TITLE,
    state: snapshot,
    tapButton: function (id) { buildButtons(); return handleButton(id); },
    pointerDown: function (x, y) { pointerDown(x, y); },
    pointerUp: function () { pointerDownState = false; },
    tapAt: function (x, y) {
      // x,y given in CSS screen coordinates -> convert to virtual stage coords
      const v = toVirtual(x, y);
      return tapStage(v.x, v.y);
    },
    strikeNext: function () {
      const idx = skewer.findIndex((s) => s.shell > 0);
      if (idx < 0) return false;
      const fp = fruitPositions()[idx];
      return strikeFruit(idx, fp.x, fp.y);
    },
    setGlaze: function (g) { if (GLAZE_MAP[g]) { glaze = g; skewerGolden = false; } },
    forceCompleteLevel: function () {
      if (!ticket) return false;
      for (const o of ticket.fruits) o.got = o.need;
      ticket.glazeDone = true;
      avgCoatSum = Math.max(avgCoatSum, coating || 88 * levelSkewers);
      coating = Math.max(coating, 88);
      completeOrder(false);
      return true;
    },
    setTimeLeft: function (v) { timeLeft = v; },
    setManualStep: function (flag) { manualStep = !!flag; if (!flag) lastTs = 0; },
    stepSeconds: function (sec) {
      const n = Math.max(1, Math.round(sec * 60));
      for (let i = 0; i < n; i++) update(1 / 60);
      render();
    },
    advanceCapture: function (dt) {
      manualStep = true;
      update(dt);
      render();
      return canvas.toDataURL('image/jpeg', 0.88);
    },
    renderNow: function () { render(); },
    resetSave: function () { save = defaultSave(); persist(false); },
    fruitScreenPos: function () {
      return fruitPositions().map((p) => ({ x: p.x * view.k + view.ox, y: p.y * view.k + view.oy, r: p.r * view.k, idx: p.idx }));
    },
    startForCapture: function (lv) {
      manualStep = true;
      startOrder(lv || 2);
      // Pre-load 4 colorful fruits & plunge into syrup so frame 0 is real mid-action
      const spec = ticket ? ticket.fruits : [];
      const f1 = spec[0] ? spec[0].fruit : 'strawberry', f2 = spec[1] ? spec[1].fruit : 'grape';
      addFruit(f1); addFruit(f2); addFruit('strawberry'); addFruit('kiwi');
      enterDip();
      toastText = ''; toastUntil = 0;
      coating = 40; dipDepth = 0.95;
      for (let i = 0; i < 8; i++) update(1 / 30);
      spawnSplash(potGeom().cx, potGeom().rimY, 18, GLAZE_MAP[glaze].color);
      render();
      return true;
    }
  };
})();

// String Art Atelier — Pattern geometry, palettes & procedural board art helpers
'use strict';

const PEG_COUNT = 48;
const TAU = Math.PI * 2;

const SPOOLS = [
  { name: 'Ruby Red', hex: '#ff3b5c', hi: '#ff9aae', neon: '#ff2d6b', rgb: '255,59,92' },
  { name: 'Amber Gold', hex: '#ffb82e', hi: '#ffe29a', neon: '#ffb300', rgb: '255,184,46' },
  { name: 'Jade Mint', hex: '#3cefb0', hi: '#a6ffe0', neon: '#2dffa6', rgb: '60,239,176' },
  { name: 'Cyan Frost', hex: '#38e2ff', hi: '#b2f5ff', neon: '#00e5ff', rgb: '56,226,255' },
  { name: 'Violet Orchid', hex: '#b46bff', hi: '#e1c6ff', neon: '#c04dff', rgb: '180,107,255' },
  { name: 'Pearl White', hex: '#f4efff', hi: '#ffffff', neon: '#a8d8ff', rgb: '244,239,255' }
];

const NEON_CORE = ['#ff5c84', '#ffd058', '#6ff5c2', '#6ef0ff', '#cf90ff', '#d8ecff'];

function pegAngle(i) {
  const k = ((i % PEG_COUNT) + PEG_COUNT) % PEG_COUNT;
  return -Math.PI / 2 + (k / PEG_COUNT) * TAU;
}

function normMod(n, m) {
  return ((n % m) + m) % m;
}

// Convert normalized point (x,y in [-1,1]) to nearest peg index on ring
function xyToPeg(x, y) {
  const a = Math.atan2(y, x);
  return normMod(Math.round(((a + Math.PI / 2) / TAU) * PEG_COUNT), PEG_COUNT);
}

function pegNorm(i, r = 1) {
  const a = pegAngle(i);
  return [Math.cos(a) * r, Math.sin(a) * r];
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Sample parametric polyline smoothly into polyline points
function sampleFn(fn, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(fn(i / n));
  return pts;
}

function polar(cx, cy, r, a) {
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
}

function heartPt(t, scale = 1, cx = 0, cy = 0.04) {
  const x = 16 * Math.pow(Math.sin(t), 3);
  const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
  return [cx + (x / 16) * 0.82 * scale, cy + (y / 17) * 1.02 * scale];
}

// Final pure-envelope string art pattern generator (straight chords only)
function buildPatternDefs() {
  const R = 0.86;

  function tanPair(fn, t) {
    const e = 0.001;
    const p0 = fn(t), pa = fn(t - e);
    const px = fn(t + e);
    let dx = px[0] - pa[0], dy = px[1] - pa[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
        const bb = p0[0] * dx + p0[1] * dy;
    const c = p0[0] * p0[0] + p0[1] * p0[1] - R * R;
    const sq = Math.sqrt(Math.max(0, bb * bb - c));
    const s1 = -bb - sq, s2 = -bb + sq;
    return [xyToPeg(p0[0] + s1 * dx, p0[1] + s1 * dy), xyToPeg(p0[0] + s2 * dx, p0[1] + s2 * dy)];
  }

  function fam(fn, minGap = 7, maxGap = 40) {
    const out = [], seen = new Set();
    for (let i = 0; i < 1400; i++) {
      const t = i / 1400;
      const pr = tanPair(fn, t);
      const a = normMod(pr[0], 48), b = normMod(pr[1], 48);
      const df = normMod(b - a, 48), gap = Math.min(df, 48 - df);
      if (gap < minGap || gap > maxGap) continue;
      const key = Math.min(a, b) + ':' + Math.max(a, b);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ a, b, t });
    }
    return out;
  }

  function densify(list, target, minGap) {
    const seen = new Set(), out = [];
    const keyOf = (a, b) => Math.min(a, b) + ':' + Math.max(a, b);
    const ok = (a, b) => {
      const d = normMod(b - a, 48), g = Math.min(d, 48 - d);
      return a !== b && g >= minGap && !seen.has(keyOf(a, b));
    };
    const push = (a, b) => { seen.add(keyOf(a, b)); out.push({ a, b }); };
    for (const c of list) if (out.length < target) push(c.a, c.b);
    const steps = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (const [da, db] of steps) {
      for (let i = 0; i < list.length && out.length < target; i++) {
        const c = list[i], a = normMod(c.a + da, 48), b = normMod(c.b + db, 48);
        if (ok(a, b)) push(a, b);
      }
    }
    return out;
  }

  function polyCurve(verts) {
    const segs = [];
    let total = 0;
    for (let i = 0; i < verts.length; i++) {
      const a = verts[i], b = verts[(i + 1) % verts.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      segs.push({ a, b, l, s0: total });
      total += l;
    }
    return (t) => {
      const d = normMod(t, 1) * total;
      let sg = segs[segs.length - 1];
      for (const s of segs) {
        if (d >= s.s0 && d <= s.s0 + s.l + 1e-9) { sg = s; break; }
      }
      const u = sg.l > 0 ? (d - sg.s0) / sg.l : 0;
      return [sg.a[0] + (sg.b[0] - sg.a[0]) * u, sg.a[1] + (sg.b[1] - sg.a[1]) * u];
    };
  }

  function starV(n, rO, rI, rot = -Math.PI / 2, cx = 0, cy = 0) {
    const v = [];
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? rO : rI, a = rot + (i * Math.PI) / n;
      v.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    return v;
  }

  function circleAt(cx, cy, r) {
    return (t) => { const a = t * TAU; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  }

  function oneColorGroups(chords, colorsOrder, bandLen = 12) {
    return chords.map((ch, i) => ({
      a: ch.a, b: ch.b,
      c: colorsOrder[Math.floor(i / bandLen) % colorsOrder.length]
    }));
  }

  const P = [];

  // 1 Starry Burst — sharp 8-point starburst tangent envelope
  P.push({ name: 'Starry Burst', client: 'Nova', colors: [0, 1, 5],
    chords: oneColorGroups(densify(fam(polyCurve(starV(8, 0.8, 0.33)), 6, 40), 118, 6), [0, 1, 2], 14) });

  // 2 Lucky Koi — fish body silhouette envelope (red/gold) + wave tangent band (cyan)
  const koiV = [[-0.84, -0.02], [-0.6, -0.25], [-0.16, -0.33], [0.24, -0.27], [0.46, -0.12], [0.86, -0.42], [0.76, -0.04], [0.88, 0.34], [0.46, 0.1], [0.22, 0.26], [-0.2, 0.31], [-0.6, 0.21]];
  const koiArr = densify(fam(polyCurve(koiV), 6, 40), 86, 6);
  // Wave band chords: gentle wave curve on lower band, small radius region near y=0.56 -> its tangent chords hug bottom rim band
  const waveFn = (t) => [-0.62 + 1.24 * t, 0.58 + 0.045 * Math.sin(t * TAU * 1.5)];
  const waveCh = densify(fam(waveFn, 8, 24), 34, 8);
  P.push({ name: 'Lucky Koi', client: 'Mei', colors: [0, 1, 3],
    chordParts: [{ list: koiArr.slice(0, 46), slot: 0 }, { list: koiArr.slice(46), slot: 1 }, { list: waveCh, slot: 2 }] });

  // 3 Valentine Heart — single heart pure tangent envelope
  P.push({ name: 'Valentine Heart', client: 'Clara', colors: [0, 4, 5],
    chords: oneColorGroups(densify(fam((t) => heartPt(t * TAU, 0.76, 0, 0.05), 6, 40), 118, 6), [0, 1, 2], 15) });

  // 4 Frost Snowflake — 6-point star crystal with sharper arms (rI 0.33)
  P.push({ name: 'Frost Snowflake', client: 'Nora', colors: [3, 5, 4],
    chords: oneColorGroups(densify(fam(polyCurve(starV(6, 0.82, 0.33)), 6, 40), 118, 6), [0, 1, 2], 13) });

  // 5 Crescent Owl -> Crescent Moon & Star (rename? Keep spec name Crescent Owl #5! Keep Crescent Owl title in metadata/order names — use moon crescent + owl eye star companion: crescent moon + small 5-star companion is fine visually, or crescent moon lens only with gold/violet/mint color zones)
  const moonFn = (t) => {
    if (t < 0.56) { const u = t / 0.56, a = Math.PI * (0.6 + 0.8 * u); return [-0.14 + Math.cos(a) * 0.76, -0.02 + Math.sin(a) * 0.76]; }
    const u = (t - 0.56) / 0.44, a = Math.PI * (1.38 - 0.76 * u); return [0.2 + Math.cos(a) * 0.7, -0.04 + Math.sin(a) * 0.7];
  };
  const moonOuter = fam(moonFn, 7, 34);
  P.push({ name: 'Crescent Owl', client: 'Rowan', colors: [1, 4, 3],
    chords: oneColorGroups(densify(moonOuter, 118, 7), [0, 1, 2], 14) });

  // 6 Fire Goat — curled horn loops L & R + diamond head
  const hornL = (t) => {
    const a = t * TAU;
    return [-0.32 + Math.cos(a) * 0.3 + Math.sin(a) * 0.06, -0.34 + Math.sin(a) * 0.24];
  };
  const hornR = (t) => { const p = hornL(t); return [-p[0], p[1]]; };
  const headV = polyCurve([[0, -0.22], [0.26, 0.04], [0.2, 0.38], [0, 0.78], [-0.2, 0.38], [-0.26, 0.04]]);
  const hL = densifyPart(fam(hornL, 7, 40), 28, 7);
  const hR = densifyPart(fam(hornR, 7, 40), 28, 7);
  const hD = densify(fam(headV, 7, 40), 52, 7);
  P.push({ name: 'Fire Goat', client: 'Shen', colors: [0, 1, 5],
    chordParts: [{ list: hL, slot: 0 }, { list: hR, slot: 1 }, { list: hD, slot: 2 }] });

  function densifyPart(list, target, mg) { return densify(list, target, mg); }

  // 7 Phoenix Wing — sweeping feather-wing silhouette envelope
  const wingV = [[-0.62, 0.56], [-0.7, 0.1], [-0.56, -0.34], [-0.2, -0.76], [0.28, -0.84], [0.68, -0.64], [0.38, -0.34], [0.64, -0.2], [0.34, 0.04], [0.52, 0.2], [0.12, 0.4], [0.18, 0.64], [-0.2, 0.72]];
  P.push({ name: 'Phoenix Wing', client: 'Iris', colors: [0, 1, 4],
    chords: oneColorGroups(densify(fam(polyCurve(wingV), 6, 40), 118, 6), [0, 1, 2], 13) });

  // 8 Sailboat Moon — sail triangle + hull trapezoid + moon circle (3 separate convex loops, tangent families localized!)
  const sailT = polyCurve([[-0.1, -0.76], [0.64, 0.28], [-0.1, 0.28]]);
  const jibT = polyCurve([[-0.2, -0.54], [-0.7, 0.28], [-0.2, 0.28]]);
  const hullT = polyCurve([[-0.78, 0.42], [0.78, 0.42], [0.54, 0.66], [-0.54, 0.66]]);
  P.push({ name: 'Sailboat Moon', client: 'Marina', colors: [5, 3, 1],
    chordParts: [
      { list: densify(fam(sailT, 6, 40), 36, 6), slot: 0 },
      { list: densify(fam(jibT, 6, 40), 22, 6), slot: 2 },
      { list: densify(fam(hullT, 6, 40), 30, 6), slot: 1 },
      { list: densify(fam(circleAt(0.58, -0.5, 0.18), 6, 40), 22, 6), slot: 2 }
    ] });

  // 9 Cherry Blossom — 5 separate petal teardrop loops arranged around center (convex small loops -> localized envelopes!)
  const petalF = (k) => {
    const ang = -Math.PI / 2 + (k * TAU) / 5;
    return (t) => {
      const u = t * TAU, rad = Math.cos(u) * 0.5 + 0.5;
      const lx = 0.26 + 0.34 * rad, ly = Math.sin(u) * 0.19 * (1 - 0.2 * rad);
      return [lx * Math.cos(ang) - ly * Math.sin(ang), -0.02 + lx * Math.sin(ang) + ly * Math.cos(ang)];
    };
  };
  const petals = [];
  for (let k = 0; k < 5; k++) petals.push({ list: densify(fam(petalF(k), 6, 40), 21, 6), slot: k % 3 });
  P.push({ name: 'Cherry Blossom', client: 'Hana', colors: undefined });
  P[P.length - 1].name = 'Cherry Blossom';
  P[P.length - 1].client = 'Hana';
  P[P.length - 1].colors = [0, 4, 5];
  P[P.length - 1].chordParts = petals;

  // 10 Golden Butterfly — 4 separate convex wing ellipses (localized wing envelopes, no center cross!)
  P.push({ name: 'Golden Butterfly', client: 'Lea', colors: [1, 4, 2],
    chordParts: [
      { list: densify(fam(ellC(-0.42, -0.3, 0.29, 0.34, -0.5), 6, 40), 28, 6), slot: 0 },
      { list: densify(fam(ellC(0.42, -0.3, 0.29, 0.34, 0.5), 6, 40), 28, 6), slot: 0 },
      { list: densify(fam(ellC(-0.26, 0.34, 0.22, 0.26, 0.4), 6, 40), 26, 6), slot: 1 },
      { list: densify(fam(ellC(0.26, 0.34, 0.22, 0.26, -0.4), 6, 40), 26, 6), slot: 2 },
      { list: densify(fam(ellC(0, 0.02, 0.06, 0.36, 0), 6, 40), 14, 6), slot: 2 }
    ] });
  function ellC(cx, cy, rx, ry, rot) {
    return (t) => {
      const a = t * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry;
      return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)];
    };
  }

  // 11 Lighthouse Star — tower trapezoid + beacon 5-star + sea wave
  const towerT = polyCurve([[-0.2, -0.22], [-0.36, 0.66], [0.36, 0.66], [0.2, -0.22]]);
  const starB = polyCurve(starV(5, 0.26, 0.11, -Math.PI / 2, 0, -0.56));
  const waveT = polyCurve([[-0.8, 0.76], [-0.4, 0.7], [0, 0.78], [0.4, 0.7], [0.8, 0.76]]);
  P.push({ name: 'Lighthouse Star', client: 'Porto', colors: [0, 5, 1],
    chordParts: [
      { list: densify(fam(towerT, 6, 40), 46, 6), slot: 0 },
      { list: densify(fam(starB, 6, 40), 40, 6), slot: 1 },
      { list: densify(fam(waveT, 6, 40), 30, 6), slot: 2 }
    ] });

  // 12 Cosmic Deer — 2 antler branch loops L/R + deer head diamond envelope
  const antL = polyCurve([[-0.1, -0.24], [-0.32, -0.44], [-0.56, -0.82], [-0.66, -0.74], [-0.5, -0.44], [-0.62, -0.36], [-0.44, -0.24]]);
  const antR = (t) => { const p = antL(t); return [-p[0], p[1]]; };
  const faceD = polyCurve([[-0.2, -0.12], [0.2, -0.12], [0.24, 0.24], [0, 0.7], [-0.24, 0.24]]);
  P.push({ name: 'Cosmic Deer', client: 'Orion', colors: [4, 3, 5],
    chordParts: [
      { list: densify(fam(antL, 6, 40), 32, 6), slot: 0 },
      { list: densify(fam(antR, 6, 40), 32, 6), slot: 1 },
      { list: densify(fam(faceD, 6, 40), 52, 6), slot: 2 }
    ] });

  // Finalize chord arrays & normalize to [104, 126] with balanced color slots
  for (const d of P) {
    let chords = [];
    if (d.chordParts) {
      const qs = [0, 1, 2].map((s) => []);
      // dedupe globally across parts and gather per slot
      const seen = new Set();
      for (const cp of d.chordParts) {
        for (const ch of cp.list) {
          const k = Math.min(ch.a, ch.b) + ':' + Math.max(ch.a, ch.b);
          if (seen.has(k)) continue;
          seen.add(k);
          qs[cp.slot].push({ a: ch.a, b: ch.b, c: cp.slot });
        }
      }
      // Interleave blocks of 6 from non-empty slot queues (keeps all colors represented evenly)
      while (qs.some((q) => q.length)) {
        for (let s = 0; s < 3; s++) {
          for (let k = 0; k < 6 && qs[s].length; k++) chords.push(qs[s].shift());
        }
      }
      // Remove if over 126 (only tail chunks)
      chords = chords.slice(0, 126);
      // Pad to >=104 with supplementary unique wide chords assigned to least-filled slot
      const seen2 = new Set(chords.map((c) => Math.min(c.a, c.b) + ':' + Math.max(c.a, c.b)));
      let tries = 0;
      while (chords.length < 104 && tries < 400) {
        const a = (tries * 11 + 3) % 48, b = (a + 15 + (tries % 8)) % 48;
        const k = Math.min(a, b) + ':' + Math.max(a, b);
        const df = normMod(b - a, 48), g = Math.min(df, 48 - df);
        if (g >= 9 && !seen2.has(k)) {
          seen2.add(k);
          const counts = [0, 1, 2].map((s) => chords.filter((c) => c.c === s).length);
          let sl = 0; for (let j = 1; j < 3; j++) if (counts[j] < counts[sl]) sl = j;
          chords.push({ a, b, c: sl });
        }
        tries++;
      }
    } else {
      chords = d.chords.slice(0, 126);
    }
    d.chords = chords;
    delete d.chordParts;
    d.stencil = [];
    d.paletteGlow = d.colors.map((ci) => '#ffffff');
    d.seq = [chords[0].a];
    for (const ch of chords) d.seq.push(ch.b);
  }
  return P;
}

const PATTERNS = buildPatternDefs();

// Draw smoothed path through normalized points scaled to board
function traceNormPath(ctx, pts, cx, cy, r, closed = false, smooth = true) {
  if (!pts || pts.length < 2) return;
  ctx.beginPath();
  if (!smooth || pts.length < 3) {
    ctx.moveTo(cx + pts[0][0] * r, cy + pts[0][1] * r);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(cx + pts[i][0] * r, cy + pts[i][1] * r);
  } else {
    const n = pts.length;
    const P = (i) => pts[closed ? normMod(i, n) : Math.max(0, Math.min(n - 1, i))];
    const first = P(0);
    ctx.moveTo(cx + first[0] * r, cy + first[1] * r);
    const limit = closed ? n : n - 1;
    for (let i = 0; i < limit; i++) {
      const p0 = P(i), p1 = P(i + 1);
      const mx = (p0[0] + p1[0]) * 0.5, my = (p0[1] + p1[1]) * 0.5;
      ctx.quadraticCurveTo(cx + p0[0] * r, cy + p0[1] * r, cx + mx * r, cy + my * r);
    }
    if (!closed) {
      const lp = P(n - 1);
      ctx.lineTo(cx + lp[0] * r, cy + lp[1] * r);
    }
  }
  if (closed) ctx.closePath();
}

function drawWoodDisc(ctx, cx, cy, r, uvAmt = 0) {
  // Outer bevel shadow
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.035, r * 1.045, 0, TAU);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();

  const rim = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r * 1.05);
  rim.addColorStop(0, uvAmt > 0.3 ? '#3a2c1e' : '#7d5430');
  rim.addColorStop(0.55, uvAmt > 0.3 ? '#2a1e15' : '#58371d');
  rim.addColorStop(0.92, '#2d1a0e');
  rim.addColorStop(1, '#1b0f07');
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = rim; ctx.fill();

  // Inner walnut face
  const ir = r * 0.945;
  ctx.beginPath(); ctx.arc(cx, cy, ir, 0, TAU);
  ctx.clip();
  const wood = ctx.createRadialGradient(cx - r * 0.28, cy - r * 0.32, r * 0.05, cx, cy, ir);
  wood.addColorStop(0, uvAmt > 0.3 ? '#35231a' : '#5b3922');
  wood.addColorStop(0.55, uvAmt > 0.3 ? '#241710' : '#412714');
  wood.addColorStop(1, uvAmt > 0.3 ? '#160e0a' : '#2a180c');
  ctx.fillStyle = wood; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Wood grain rings & fibers (deterministic)
  const rng = mulberry32(9173);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.28);
  for (let i = 0; i < 54; i++) {
    const yy = (-1 + (i / 53) * 2) * r;
    ctx.beginPath();
    for (let s = 0; s <= 20; s++) {
      const xx = (-1 + (s / 20) * 2) * r * 1.1;
      const wob = Math.sin(s * 0.55 + i * 1.7) * r * 0.018 + Math.sin(i * 0.9) * r * 0.02;
      if (s === 0) ctx.moveTo(xx, yy + wob); else ctx.lineTo(xx, yy + wob);
    }
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(18,9,4,0.24)' : 'rgba(130,85,48,0.09)';
    ctx.lineWidth = (i % 4 === 0 ? 2.2 : 1.1) * (r / 240);
    ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.ellipse(r * (rng() - 0.5) * 0.6, r * (rng() - 0.5) * 0.6, r * (0.15 + rng() * 0.25), r * (0.035 + rng() * 0.03), rng() * 0.4, 0, TAU);
    ctx.strokeStyle = 'rgba(20,10,4,0.18)'; ctx.lineWidth = 1.4 * (r / 240); ctx.stroke();
  }
  ctx.restore();

  // Varnish sheen
  const sheen = ctx.createLinearGradient(cx - ir, cy - ir, cx + ir, cy + ir);
  sheen.addColorStop(0, 'rgba(255,220,170,0.08)');
  sheen.addColorStop(0.45, 'rgba(255,220,170,0.0)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = sheen; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // UV indigo wash
  if (uvAmt > 0) {
    ctx.globalAlpha = uvAmt * 0.55;
    ctx.fillStyle = '#12082e'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Brass trim ring around board edge
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.965, 0, TAU);
  ctx.strokeStyle = uvAmt > 0.3 ? 'rgba(170,130,255,0.45)' : 'rgba(214,166,74,0.55)';
  ctx.lineWidth = Math.max(1.5, r * 0.009); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.0, -Math.PI * 0.82, -Math.PI * 0.25);
  ctx.strokeStyle = 'rgba(255,226,168,0.38)'; ctx.lineWidth = Math.max(1.5, r * 0.012); ctx.stroke();
  ctx.restore();
}

function drawBrassNail(ctx, x, y, pr, hot = 0) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x + pr * 0.22, y + pr * 0.3, pr * 1.1, 0, TAU);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
  const g = ctx.createRadialGradient(x - pr * 0.35, y - pr * 0.38, pr * 0.08, x, y, pr * 1.05);
  g.addColorStop(0, '#fff6c8');
  g.addColorStop(0.35, '#f0c45c');
  g.addColorStop(0.75, '#a47424');
  g.addColorStop(1, '#57370d');
  ctx.beginPath(); ctx.arc(x, y, pr, 0, TAU);
  ctx.fillStyle = g; ctx.fill();
  if (hot > 0) {
    ctx.beginPath(); ctx.arc(x, y, pr * (1.15 + hot * 0.25), 0, TAU);
    ctx.strokeStyle = `rgba(255,235,150,${0.7 * hot})`; ctx.lineWidth = Math.max(1.5, pr * 0.45); ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x - pr * 0.28, y - pr * 0.3, pr * 0.26, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,240,0.85)'; ctx.fill();
  ctx.restore();
}

// Render a completed string-art mini board (gallery thumbnails, posters, covers)
// Pure real straight strings only — NO stencil overlay.
function renderStringArtBoard(ctx, pattern, cx, cy, r, opts = {}) {
  const uv = !!opts.uv;
  drawWoodDisc(ctx, cx, cy, r, uv ? 1 : 0);
  ctx.save();
  ctx.lineCap = 'round';
  const pegR = r * 0.86;
  if (uv) {
    ctx.globalCompositeOperation = 'lighter';
    for (let s = 0; s < 3; s++) {
      const colIdx = pattern.colors[s], sp = SPOOLS[colIdx];
      ctx.beginPath();
      for (const ch of pattern.chords) {
        if (ch.c !== s) continue;
        const a = pegAngle(ch.a), b = pegAngle(ch.b);
        ctx.moveTo(cx + Math.cos(a) * pegR, cy + Math.sin(a) * pegR);
        ctx.lineTo(cx + Math.cos(b) * pegR, cy + Math.sin(b) * pegR);
      }
      ctx.strokeStyle = sp.neon;
      ctx.globalAlpha = 0.1; ctx.lineWidth = r * 0.022; ctx.stroke();
      ctx.globalAlpha = 0.38; ctx.lineWidth = Math.max(1, r * 0.008); ctx.stroke();
      ctx.strokeStyle = NEON_CORE[colIdx];
      ctx.globalAlpha = 0.92; ctx.lineWidth = Math.max(0.9, r * 0.0048); ctx.stroke();
    }
  } else {
    // soft string drop shadow
    ctx.strokeStyle = 'rgba(0,0,0,0.32)'; ctx.lineWidth = Math.max(1, r * 0.01); ctx.globalAlpha = 0.55;
    ctx.beginPath();
    for (const ch of pattern.chords) {
      const a = pegAngle(ch.a), b = pegAngle(ch.b);
      ctx.moveTo(cx + Math.cos(a) * pegR, cy + Math.sin(a) * pegR + 1.5);
      ctx.lineTo(cx + Math.cos(b) * pegR, cy + Math.sin(b) * pegR + 1.5);
    }
    ctx.stroke();
    for (let s = 0; s < 3; s++) {
      const sp = SPOOLS[pattern.colors[s]];
      ctx.strokeStyle = sp.hex; ctx.lineWidth = Math.max(1.2, r * 0.0072); ctx.globalAlpha = 1;
      ctx.beginPath();
      for (const ch of pattern.chords) {
        
        if (ch.c !== s) continue;
        const a = pegAngle(ch.a), b = pegAngle(ch.b);
        ctx.moveTo(cx + Math.cos(a) * pegR, cy + Math.sin(a) * pegR); ctx.lineTo(cx + Math.cos(b) * pegR, cy + Math.sin(b) * pegR);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  const pr = Math.max(1.6, r * 0.022);
  for (let i = 0; i < PEG_COUNT; i++) {
    const a = pegAngle(i);
    drawBrassNail(ctx, cx + Math.cos(a) * pegR, cy + Math.sin(a) * pegR, Math.max(1.6, r * 0.022), 0);
  }
}

;
// String Art Atelier — Main Game Logic, WebAudio, Input, SDK Bridge & Test API
'use strict';

const GAME_TITLE = "String Art Atelier";
const SAVE_KEY = 'string_art_atelier_save_v1';
const SWEET_MIN = 0.62, SWEET_MAX = 0.88;

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
let VW = window.innerWidth || 1280, VH = window.innerHeight || 720, DPR = 1;

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51, 1567.98, 1760.00];

const MemStore = {};
function lsGet(k) {
  try { const v = window.localStorage.getItem(k); return v !== null ? v : (MemStore[k] || null); }
  catch (e) { return MemStore[k] || null; }
}
function lsSet(k, v) {
  MemStore[k] = String(v);
  try { window.localStorage.setItem(k, v); } catch (e) {}
}

function defaultSave() {
  return { coins: 0, orderStars: new Array(12).fill(0), unlocked: new Array(12).fill(false), musicOn: true, sfxOn: true };
}

function loadSave() {
  const base = defaultSave();
  try {
    const raw = lsGet(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (typeof d.coins === 'number' && isFinite(d.coins)) base.coins = d.coins;
        if (Array.isArray(d.orderStars)) for (let i = 0; i < 12; i++) base.orderStars[i] = Number(d.orderStars[i]) || 0;
        if (Array.isArray(d.unlocked)) for (let i = 0; i < 12; i++) base.unlocked[i] = !!d.unlocked[i];
        if (typeof d.musicOn === 'boolean') base.musicOn = d.musicOn;
        if (typeof d.sfxOn === 'boolean') base.sfxOn = d.sfxOn;
      }
    }
  } catch (e) {}
  return base;
}

const SAVE = loadSave();

const G = {
  screen: 'menu',
  phase: 'weave',
  mode: 'rush',
  orderIdx: 0,
  pattern: PATTERNS[0],
  seqPos: 0,
  placedChords: [],
  currentPeg: PATTERNS[0].seq[0],
  targetPeg: PATTERNS[0].seq[1],
  combo: 0, maxCombo: 0, tautCount: 0,
  coins: SAVE.coins,
  musicOn: SAVE.musicOn, sfxOn: SAVE.sfxOn,
  autoPalette: true, spoolColor: 0,
  pulling: false, pullT: 0, tension: 0.75,
  pointerX: 640, pointerY: 360, pointerDown: false, pointerActive: false,
  wrongPegIdx: -1, wrongPegT: 0,
  popups: [], sparks: [],
  sweepT: -1, sweepDur: 1, sweepFrom: 0, sweepTo: 0,
  revealT: 0, starsEarned: 0, earnedCoins: 0, starsShown: 0, tautRatioFinal: 0,
  userPaused: false, blurPaused: false, gmPaused: false, adPauseCount: 0,
  nextBusy: false, rewardBusy: false,
  toast: '', toastT: 0,
  time: 0,
  galleryDetail: -1,
  menuPatternIdx: 0, menuCount: 78, menuHold: 0, menuTick: 0,
  manualStep: false,
  lastRewardCount: 0,
  lastAdReason: ''
};

function totalStars() {
  return SAVE.orderStars.reduce((a, b) => a + b, 0);
}

function saveGame() {
  SAVE.coins = G.coins; SAVE.musicOn = G.musicOn; SAVE.sfxOn = G.sfxOn;
  try { lsSet(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {}
  try { if (window.GameBridge && GameBridge.cloudSave) GameBridge.cloudSave(SAVE); } catch (e) {}
}

// ---------------- WebAudio Synthesizer ----------------
const AudioEng = (function () {
  let ac = null, master = null, musicGain = null, sfxGain = null;
  let unlocked = false, bgmTimer = null, nextNoteTime = 0, stepIdx = 0;
  let lastPluckMs = 0;

  function ensure() {
    if (ac) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.85; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
      sfxGain = ac.createGain(); sfxGain.gain.value = 0; sfxGain.connect(master);
      return true;
    } catch (e) { return false; }
  }

  function isMutedNow() {
    return !!(G.blurPaused || G.userPaused || G.gmPaused || G.adPauseCount > 0 || (typeof document !== 'undefined' && document.hidden));
  }

  let lastMVal = -1, lastSVal = -1;
  function sync() {
    if (!ac || !musicGain || !sfxGain) return;
    try {
      const m = (G.musicOn && !isMutedNow()) ? 0.22 : 0;
      const s = (G.sfxOn && !isMutedNow()) ? 0.5 : 0;
      if (m === lastMVal && s === lastSVal) return;
      lastMVal = m; lastSVal = s;
      musicGain.gain.cancelScheduledValues(ac.currentTime);
      sfxGain.gain.cancelScheduledValues(ac.currentTime);
      musicGain.gain.value = m;
      sfxGain.gain.value = s;
    } catch (e) {}
  }

  function unlock() {
    if (!ensure()) return;
    try { if (ac.state === 'suspended') ac.resume(); } catch (e) {}
    unlocked = true;
    lastMVal = -1; lastSVal = -1;
    sync();
    if (!bgmTimer) {
      nextNoteTime = ac.currentTime + 0.1;
      bgmTimer = setInterval(scheduleBGM, 110);
    }
  }

  function tone(freq, dur, type, gainVal, when, dest, slideTo) {
    if (!ac || isMutedNow()) return;
    try {
      const t0 = Math.max(ac.currentTime, when || ac.currentTime);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest || sfxGain);
      o.start(t0); o.stop(t0 + dur + 0.04);
    } catch (e) {}
  }

  function noiseBurst(dur, filterFreq, gainVal, q, slideFreq) {
    if (!ac || isMutedNow()) return;
    try {
      const n = Math.max(64, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.5);
      const src = ac.createBufferSource(); src.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = 'bandpass';
      const t0 = ac.currentTime;
      f.frequency.setValueAtTime(filterFreq, t0);
      if (slideFreq) f.frequency.exponentialRampToValueAtTime(slideFreq, t0 + dur);
      f.Q.value = q || 1.6;
      const g = ac.createGain(); g.gain.value = gainVal;
      src.connect(f); f.connect(g); g.connect(sfxGain);
      src.start(t0);
    } catch (e) {}
  }

  const BGM_NOTES = [
    440.00, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25,
    349.23, 0, 440.00, 523.25, 587.33, 0, 440.00, 0,
    293.66, 440.00, 523.25, 0, 659.25, 587.33, 0, 523.25,
    392.00, 0, 440.00, 349.23, 329.63, 0, 261.63, 0
  ];
  const CHORDS = [
    [220.00, 261.63, 329.63], [174.61, 220.00, 261.63],
    [196.00, 246.94, 293.66], [164.81, 196.00, 246.94]
  ];

  function scheduleBGM() {
    if (!ac || !unlocked) return;
    if (isMutedNow() || !G.musicOn || ac.state === 'suspended') { nextNoteTime = ac.currentTime + 0.1; return; }
    const stepDur = 0.34;
    while (nextNoteTime < ac.currentTime + 0.35) {
      const bar = Math.floor(stepIdx / 8) % CHORDS.length;
      if (stepIdx % 8 === 0) {
        const ch = CHORDS[bar];
        for (let i = 0; i < ch.length; i++) tone(ch[i], 2.6, 'sine', 0.065, nextNoteTime + i * 0.03, musicGain);
      }
      const f = BGM_NOTES[stepIdx % BGM_NOTES.length];
      if (f > 0) {
        tone(f, 1.05, 'sine', 0.075, nextNoteTime, musicGain);
        tone(f * 2, 0.35, 'triangle', 0.018, nextNoteTime, musicGain);
      }
      stepIdx++;
      nextNoteTime += stepDur;
    }
  }

  return {
    unlock, sync, isUnlocked: () => unlocked,
    gains() { return musicGain && sfxGain ? { music: musicGain.gain.value, sfx: sfxGain.gain.value } : { music: 0, sfx: 0 }; },
    pluck(combo, taut) {
      if (!ac || !G.sfxOn || isMutedNow()) return;
      const nowMs = performance.now();
      if (nowMs - lastPluckMs < 24) return;
      lastPluckMs = nowMs;
      const idx = Math.min(PENTA.length - 1, Math.max(0, combo - 1));
      const f = PENTA[idx];
      const g = taut ? 0.24 : 0.13;
      tone(f, taut ? 0.9 : 0.45, 'triangle', g * 0.7);
      tone(f, taut ? 1.2 : 0.5, 'sine', g);
      tone(f * 2, 0.4, 'sine', taut ? 0.05 : 0.025);
      if (taut) noiseBurst(0.025, 3600, 0.035, 3);
    },
    click() { tone(1250, 0.045, 'sine', 0.12, 0, sfxGain, 680); },
    wrong() { tone(185, 0.14, 'triangle', 0.16, 0, sfxGain, 130); },
    star(n) {
      const base = [659.25, 783.99, 1046.5][Math.min(2, Math.max(0, n - 1))];
      tone(base, 0.9, 'sine', 0.25);
      tone(base * 1.25, 1.0, 'sine', 0.18, (ac ? ac.currentTime : 0) + 0.06);
      tone(base * 1.5, 1.1, 'sine', 0.14, (ac ? ac.currentTime : 0) + 0.12);
    },
    shimmer() {
      if (!ac) return;
      const t = ac.currentTime;
      [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => tone(f, 1.3, 'sine', 0.11, t + i * 0.06));
      noiseBurst(1.2, 2400, 0.06, 1.2, 6400);
    }
  };
})();

// ---------------- Bridge Integration ----------------
if (window.GameBridge) {
  GameBridge.init({
    setAdPaused: function (flag) {
      G.adPauseCount = flag ? 1 : 0;
      if (flag) G.pulling = false;
      AudioEng.sync();
    },
    onExternalPause: function (flag) {
      G.gmPaused = !!flag;
      G.pulling = false;
      AudioEng.sync();
    },
    onSdkReady: function () {}
  });
}

function isLogicPaused() {
  return G.userPaused || G.blurPaused || G.gmPaused || G.adPauseCount > 0 || (typeof document !== 'undefined' && document.hidden);
}

// ---------------- Layout ----------------
const L = { board: { cx: 640, cy: 360, r: 220 }, safeL: 0, safeR: 1280, safeW: 1280, safeCX: 640, isPortrait: false };

function computeLayout() {
  VW = window.innerWidth || VW; VH = window.innerHeight || VH;
  const isPortrait = VH > VW * 1.05;
  let safeL = 0, safeR = VW;
  if (!isPortrait && VW / VH > 1.32) {
    const sw = VH * (4 / 3);
    safeL = Math.max(0, (VW - sw) / 2);
    safeR = VW - safeL;
  }
  L.isPortrait = isPortrait; L.safeL = safeL; L.safeR = safeR;
  L.safeW = safeR - safeL; L.safeCX = (safeL + safeR) / 2;

  if (!isPortrait) {
    const topLimit = 114;
    const botLimit = VH - 100;
    let r = Math.min((botLimit - topLimit) / 2 - 20, L.safeW * 0.33);
    L.board.r = Math.max(80, r);
    L.board.cx = L.safeCX;
    L.board.cy = (topLimit + botLimit) / 2;
    if (G.screen === 'menu' && G.phase !== 'reveal') {
      const mr = Math.min(VH * 0.31, L.safeW * 0.215);
      L.board.r = mr; L.board.cx = safeL + L.safeW * 0.25; L.board.cy = VH * 0.56;
    } else if (G.screen === 'gallery') {
      const gr = Math.min(VH * 0.33, L.safeW * 0.24);
      L.board.r = gr; L.board.cx = L.safeCX; L.board.cy = VH * 0.52;
    }
  } else {
    const topLimit = 142, botLimit = VH - 202;
    let r = Math.min((botLimit - topLimit) / 2 - 20, L.safeW * 0.39);
    L.board.r = Math.max(80, r);
    L.board.cx = L.safeCX;
    L.board.cy = (topLimit + botLimit) / 2;
    if (G.screen === 'menu') {
      L.board.r = Math.min(120, L.safeW * 0.31);
      L.board.cx = L.safeCX; L.board.cy = 240;
    } else if (G.screen === 'gallery') {
      L.board.r = Math.min(126, L.safeW * 0.31);
      L.board.cx = L.safeCX; L.board.cy = Math.min(VH * 0.38, 340);
    }
  }
  L.pegR = L.board.r * 0.86;
  L.snapR = Math.max(32, L.board.r * 0.15);
}

function pegPos(i) {
  const a = pegAngle(i);
  return { x: L.board.cx + Math.cos(a) * L.pegR, y: L.board.cy + Math.sin(a) * L.pegR };
}

function resize() {
  VW = window.innerWidth || 1280; VH = window.innerHeight || 720;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
  canvas.style.width = VW + 'px'; canvas.style.height = VH + 'px';
  computeLayout();
  G.pulling = false; G.pointerDown = false; G.pointerX = L.board.cx; G.pointerY = L.board.cy;
}

// ---------------- Buttons & Hit Testing ----------------
function computeButtons() {
  const btns = [];
  const add = (id, x, y, w, h, label, extra) => {
    const b = { id, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Math.round(w * 10) / 10, h: Math.round(h * 10) / 10, label: label || '' };
    if (extra) Object.assign(b, extra);
    btns.push(b);
    return b;
  };

  if (G.userPaused || G.blurPaused || G.gmPaused) {
    if (G.userPaused || G.gmPaused) {
      const pw = Math.min(340, VW - 36);
      const bx = (VW - pw) / 2 + 24, bw = pw - 48;
      const py = Math.max(24, (VH - 356) / 2);
      const startY = py + 68;
      add('resumeBtn', bx, startY, bw, 46, 'Resume', { kind: 'primary' });
      add('restartBtn', bx, startY + 56, bw, 46, 'Restart');
      add('pauseMusicBtn', bx, startY + 112, bw, 46, 'Music: ' + (G.musicOn ? 'ON' : 'OFF'));
      add('pauseSfxBtn', bx, startY + 168, bw, 46, 'Sound: ' + (G.sfxOn ? 'ON' : 'OFF'));
      add('menuBtn', bx, startY + 224, bw, 46, 'Menu');
    }
    return btns;
  }

  if (G.screen === 'menu') {
    add('musicToggle', L.safeR - 118, 12, 46, 44, 'Music', { icon: 'music', active: G.musicOn });
    add('sfxToggle', L.safeR - 64, 12, 46, 44, 'Sound', { icon: 'sfx', active: G.sfxOn });
    if (!L.isPortrait) {
      const rx = L.safeCX + 20, rw = L.safeR - 24 - rx;
      add('playBtn', rx, VH * 0.515, rw, 58, 'Play', { kind: 'primary' });
      add('orderRushBtn', rx, VH * 0.515 + 70, rw, 48, 'Order Rush');
      add('cozyBtn', rx, VH * 0.515 + 128, rw, 48, 'Cozy Thread');
      add('galleryBtn', rx, VH * 0.515 + 186, rw, 48, 'Gallery');
    } else {
      const bw = Math.min(340, VW - 60), bx = (VW - bw) / 2;
      add('playBtn', bx, 450, bw, 58, 'Play', { kind: 'primary' });
      add('orderRushBtn', bx, 520, bw, 50, 'Order Rush');
      add('cozyBtn', bx, 582, bw, 50, 'Cozy Thread');
      add('galleryBtn', bx, 644, bw, 50, 'Gallery');
    }
    return btns;
  }

  if (G.screen === 'cozy') {
    add('cozyBackBtn', L.safeL + 12, 12, 96, 46, 'Back');
    add('musicToggle', L.safeR - 118, 12, 46, 44, 'Music', { icon: 'music', active: G.musicOn });
    add('sfxToggle', L.safeR - 64, 12, 46, 44, 'Sound', { icon: 'sfx', active: G.sfxOn });
    const cols = L.isPortrait ? 3 : 6;
    const rows = 4 / cols * 3; // 4 rows in portrait, 2 rows in landscape
    const totalRows = L.isPortrait ? 4 : 2;
    const gridTop = L.isPortrait ? 112 : 84;
    const availH = VH - gridTop - 14;
    const cellW = (L.safeW - 32 - (cols - 1) * 10) / cols;
    const cellH = Math.min(L.isPortrait ? 148 : 196, (availH - (totalRows - 1) * 10) / totalRows);
    for (let i = 0; i < 12; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      add('cozyPick' + i, L.safeL + 16 + c * (cellW + 10), gridTop + r * (cellH + 10), cellW, cellH, PATTERNS[i].name, { cardIdx: i, kind: 'patternCard' });
    }
    return btns;
  }

  if (G.screen === 'gallery') {
    if (G.galleryDetail >= 0) {
      const pw = Math.min(380, VW - 30);
      const by = VH - (L.isPortrait ? 122 : 78);
      const bw1 = (pw - 60) / 2;
      add('galleryReplayBtn', (VW - pw) / 2 + 20, by, bw1, 50, 'Replay', { kind: 'primary' });
      add('galleryCloseBtn', (VW - pw) / 2 + 40 + bw1, by, bw1, 50, 'Close');
      return btns;
    }
    add('galleryBackBtn', L.safeL + 12, 12, 96, 46, 'Back');
    add('musicToggle', L.safeR - 118, 12, 46, 44, 'Music', { icon: 'music', active: G.musicOn });
    add('sfxToggle', L.safeR - 64, 12, 46, 44, 'Sound', { icon: 'sfx', active: G.sfxOn });
    const cols = L.isPortrait ? 3 : 6;
    const totalRows = L.isPortrait ? 4 : 2;
    const gridTop = L.isPortrait ? 112 : 84;
    const availH = VH - gridTop - 14;
    const cellW = (L.safeW - 32 - (cols - 1) * 10) / cols;
    const cellH = Math.min(L.isPortrait ? 148 : 200, (availH - (totalRows - 1) * 10) / totalRows);
    for (let i = 0; i < 12; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      add('gallerySlot' + i, L.safeL + 16 + c * (cellW + 10), gridTop + r * (cellH + 10), cellW, cellH, PATTERNS[i].name, { cardIdx: i, kind: 'galleryCard', locked: !SAVE.unlocked[i] });
    }
    return btns;
  }

  // Play screen (weave & reveal)
  const tx = L.safeL + 10;
  add('pauseBtn', tx, 10, 48, 44, 'Pause', { icon: 'pause' });
  add('musicToggle', tx + 56, 10, 46, 44, 'Music', { icon: 'music', active: G.musicOn });
  add('sfxToggle', tx + 110, 10, 46, 44, 'Sound', { icon: 'sfx', active: G.sfxOn });

  if (G.phase === 'reveal') {
    const by = VH - 66;
    if (!L.isPortrait) {
      const ws = [210, 150, 136], gap = 16;
      const total = ws[0] + ws[1] + ws[2] + gap * 2;
      const x0 = L.safeCX - total / 2;
      add('nextArtBtn', x0, by, ws[0], 50, 'Next Art', { kind: 'primary' });
      add('revealGalleryBtn', x0 + ws[0] + gap, by, ws[1], 50, 'Gallery');
      add('revealReplayBtn', x0 + ws[0] + ws[1] + gap * 2, by, ws[2], 50, 'Replay');
    } else {
      const w1 = Math.min(300, VW - 40);
      add('nextArtBtn', (VW - w1) / 2, VH - 124, w1, 50, 'Next Art', { kind: 'primary' });
      const bw = (w1 - 12) / 2;
      add('revealGalleryBtn', (VW - w1) / 2, VH - 64, bw, 50, 'Gallery');
      add('revealReplayBtn', (VW - w1) / 2 + bw + 12, VH - 64, bw, 50, 'Replay');
    }
    return btns;
  }

  // WEAVE controls
  const rewardLabel = GameBridge.mode === 'clean' ? 'Free Auto-Weave 20%' : 'Watch Ad: Auto-Weave 20%';
  if (!L.isPortrait) {
    const rewardW = Math.min(268, Math.max(228, L.safeW * 0.27));
    const autoW = 62, spW = 50, gap = 8;
    const groupW = autoW + gap + 6 * spW + 5 * gap + gap * 2 + rewardW;
    let x = L.safeCX - groupW / 2;
    const y = VH - 62;
    add('autoPaletteBtn', x, y, autoW, 48, 'Auto', { active: G.autoPalette, kind: 'small' });
    x += autoW + gap;
    for (let i = 0; i < 6; i++) {
      add('spool' + i, x, y, spW, 48, SPOOLS[i].name, { spoolIdx: i, kind: 'spool', active: !G.autoPalette && G.spoolColor === i });
      x += spW + gap;
    }
    x += gap * 2 - gap;
    add('rewardBtn', x, y, rewardW, 48, rewardLabel, { kind: 'reward' });
  } else {
    const autoW = 44, gap = 5, y = VH - 154;
    const spW = Math.max(44, Math.min(48, (L.safeW - 28 - autoW - 7 * gap) / 6));
    const totalW = autoW + 6 * spW + 6 * gap;
    let x = (VW - totalW) / 2;
    add('autoPaletteBtn', x, y, autoW, 50, 'Auto', { active: G.autoPalette, kind: 'small' });
    x += autoW + gap;
    for (let i = 0; i < 6; i++) {
      add('spool' + i, x, y, spW, 48, SPOOLS[i].name, { spoolIdx: i, kind: 'spool', active: !G.autoPalette && G.spoolColor === i });
      x += spW + gap;
    }
    const rw = Math.min(330, VW - 36);
    add('rewardBtn', (VW - rw) / 2, VH - 94, rw, 48, rewardLabel, { kind: 'reward' });
  }
  return btns;
}

function hudRects() {
  const rects = [];
  if (G.screen === 'play') {
    if (G.phase === 'weave') {
      if (!L.isPortrait) {
        rects.push({ id: 'nextPill', x: L.safeCX - 188, y: 60, w: 228, h: 32 });
        rects.push({ id: 'comboPill', x: L.safeCX + 56, y: 60, w: 136, h: 32 });
        rects.push({ id: 'tensionBar', x: L.safeCX - 125, y: 98, w: 250, h: 8 });
        rects.push({ id: 'progressBar', x: L.safeCX - 160, y: VH - 92, w: 320, h: 26 });
      } else {
        rects.push({ id: 'orderPill', x: 16, y: 60, w: VW - 32, h: 26 });
        rects.push({ id: 'nextPill', x: 16, y: 92, w: Math.min(212, VW * 0.54), h: 30 });
        rects.push({ id: 'comboPill', x: VW - 132, y: 92, w: 116, h: 30 });
        rects.push({ id: 'tensionBar', x: 30, y: 128, w: VW - 60, h: 8 });
        rects.push({ id: 'progressBar', x: 28, y: VH - 182, w: VW - 56, h: 24 });
      }
    }
  }
  return rects;
}

function handleButton(id) {
  AudioEng.unlock();
  if (id !== 'musicToggle' && id !== 'sfxToggle') AudioEng.click();
  switch (id) {
    case 'musicToggle': case 'pauseMusicBtn':
      G.musicOn = !G.musicOn; saveGame(); AudioEng.sync(); break;
    case 'sfxToggle': case 'pauseSfxBtn':
      G.sfxOn = !G.sfxOn; saveGame(); AudioEng.sync(); break;
    case 'pauseBtn':
      if (G.screen === 'play') { G.userPaused = !G.userPaused; G.pulling = false; AudioEng.sync(); }
      break;
    case 'resumeBtn':
      G.userPaused = false; G.blurPaused = false; AudioEng.sync(); break;
    case 'restartBtn':
      G.userPaused = false; G.blurPaused = false; AudioEng.sync(); startOrder(G.orderIdx, G.mode); break;
    case 'menuBtn':
      goMenu(); break;
    case 'playBtn': case 'orderRushBtn':
      startOrder(nextRushOrder(), 'rush'); break;
    case 'cozyBtn':
      G.screen = 'cozy'; G.galleryDetail = -1; break;
    case 'cozyBackBtn':
      goMenu(); break;
    case 'galleryBtn':
      G.screen = 'gallery'; G.galleryDetail = -1; break;
    case 'galleryBackBtn':
      if (G.screen === 'gallery') goMenu(); break;
    case 'galleryCloseBtn':
      G.galleryDetail = -1; break;
    case 'galleryReplayBtn':
      if (G.galleryDetail >= 0) { const idx = G.galleryDetail; G.galleryDetail = -1; startOrder(idx, 'cozy'); }
      else startOrder(G.orderIdx, G.mode);
      break;
    case 'autoPaletteBtn':
      G.autoPalette = true; break;
    case 'rewardBtn':
      requestReward(); break;
    case 'nextArtBtn':
      requestNextArt(); break;
    case 'revealGalleryBtn':
      G.galleryDetail = -1; G.screen = 'gallery'; break;
    case 'revealReplayBtn':
      startOrder(G.orderIdx, G.mode); break;
    default:
      if (id.indexOf('spool') === 0 && id.length <= 7) {
        const n = parseInt(id.slice(5), 10);
        if (n >= 0 && n < 6) { G.autoPalette = false; G.spoolColor = n; }
      } else if (id.indexOf('cozyPick') === 0) {
        const n = parseInt(id.slice(8), 10);
        if (n >= 0 && n < 12) startOrder(n, 'cozy');
      } else if (id.indexOf('gallerySlot') === 0) {
        const n = parseInt(id.slice(11), 10);
        if (n >= 0 && n < 12) {
          if (SAVE.unlocked[n]) { G.galleryDetail = n; }
          else { showToast('Complete in Order Rush or Cozy Thread to unlock!'); }
        }
      }
  }
}

function nextRushOrder() {
  for (let k = 0; k < 12; k++) {
    const i = (G.orderIdx + k) % 12;
    if (!SAVE.unlocked[i]) return i;
  }
  for (let i = 0; i < 12; i++) if (SAVE.orderStars[i] < 3) return i;
  return G.orderIdx % 12;
}

function goMenu() {
  G.screen = 'menu'; G.phase = 'weave';
  G.userPaused = false; G.blurPaused = false; G.gmPaused = false;
  G.pulling = false; G.galleryDetail = -1;
  AudioEng.sync();
}

function startOrder(orderIdx, mode) {
  G.orderIdx = normMod(orderIdx, 12);
  G.mode = mode === 'cozy' ? 'cozy' : 'rush';
  G.pattern = PATTERNS[G.orderIdx];
  G.screen = 'play'; G.phase = 'weave';
  G.seqPos = 0; G.placedChords = [];
  G.currentPeg = G.pattern.chords[0].a; G.targetPeg = G.pattern.chords[0].b;
  G.combo = 0; G.maxCombo = 0; G.tautCount = 0;
  G.pulling = false; G.pullT = 0; G.tension = 0.75;
  G.wrongPegIdx = -1; G.wrongPegT = 0;
  G.popups = []; G.sparks = [];
  G.sweepT = -1; G.revealT = 0; G.starsEarned = 0; G.earnedCoins = 0; G.starsShown = 0;
  G.userPaused = false; G.blurPaused = false;
  G.nextBusy = false; G.galleryDetail = -1;
  computeLayout();
}

function showToast(text, dur) {
  G.toast = text; G.toastT = dur || 2.2;
}

function spawnSparks(x, y, color, n, spread) {
  for (let i = 0; i < n; i++) {
    if (G.sparks.length > 260) break;
    const a = Math.random() * TAU, sp = (0.3 + Math.random() * 0.9) * (spread || 90);
    G.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, t: 0, life: 0.45 + Math.random() * 0.5, color });
  }
}

function chordSpoolIndex(pattern, ch) {
  return pattern.colors[ch.c % 3];
}

function coreWeaveChord(taut, tQ, colorSpool, silent) {
  if (G.screen !== 'play' || G.phase !== 'weave') return false;
  const total = G.pattern.chords.length;
  if (G.seqPos >= total) return false;
  const ch = G.pattern.chords[G.seqPos];
  const a = ch.a, b = ch.b;
  const colIdx = colorSpool !== undefined && colorSpool !== null ? colorSpool : (G.autoPalette ? chordSpoolIndex(G.pattern, ch) : G.spoolColor);
  const sag = taut ? 0 : (4 + Math.random() * 5) * (L.board.r / 230);
  G.placedChords.push({ a, b, colorIdx: colIdx, taut: !!taut, sag });
  G.seqPos++;
  G.currentPeg = G.seqPos < total ? G.pattern.chords[G.seqPos].a : b;
  G.targetPeg = G.seqPos < total ? G.pattern.chords[G.seqPos].b : b;
  if (taut) { G.combo++; G.tautCount++; } else { G.combo = 0; }
  if (G.combo > G.maxCombo) G.maxCombo = G.combo;

  const p2 = pegPos(b);
  if (!silent) {
    AudioEng.pluck(Math.max(1, G.combo), taut);
    spawnSparks(p2.x, p2.y, SPOOLS[colIdx].hex, taut ? 14 : 6, taut ? 120 : 60);
    if (taut && (G.combo >= 2 || G.seqPos % 3 === 0)) {
      G.popups.push({ x: p2.x, y: p2.y - 22, text: G.combo >= 2 ? 'TAUT! x' + G.combo : 'TAUT!', color: '#ffd86b', t: 0, life: 0.95 });
    }
  }
  if (G.seqPos >= total) enterReveal();
  return true;
}

function enterReveal() {
  G.phase = 'reveal';
  G.revealT = 0; G.starsShown = 0; G.pulling = false;
  const total = G.pattern.chords.length;
  const ratio = total ? G.tautCount / total : 0;
  G.tautRatioFinal = ratio;
  if (G.mode === 'rush') {
    const stars = ratio >= 0.85 ? 3 : ratio >= 0.65 ? 2 : 1;
    G.starsEarned = stars;
    G.earnedCoins = 60 + stars * 20 + Math.round(ratio * 40);
  } else {
    G.starsEarned = 0;
    G.earnedCoins = 90;
  }
  G.coins += G.earnedCoins;
  if (G.mode === 'rush') SAVE.orderStars[G.orderIdx] = Math.max(SAVE.orderStars[G.orderIdx], G.starsEarned);
  SAVE.unlocked[G.orderIdx] = true;
  saveGame();
  AudioEng.shimmer();
  computeLayout();
}

function requestNextArt() {
  const advance = () => {
    G.nextBusy = false;
    startOrder((G.orderIdx + 1) % 12, G.mode);
  };
  if (GameBridge.mode === 'clean') { advance(); return; }
  if (G.nextBusy) return;
  G.nextBusy = true;
  try {
    GameBridge.interstitial('next', 'next-art', advance);
  } catch (e) {
    advance();
  }
}

function applyAutoWeaveReward() {
  if (G.screen !== 'play' || G.phase !== 'weave') return false;
  const total = G.pattern.chords.length;
  const remaining = total - G.seqPos;
  if (remaining <= 0) return false;
  const count = Math.min(remaining, Math.max(1, Math.round(remaining * 0.2)));
  G.sweepFrom = G.seqPos;
  for (let i = 0; i < count; i++) {
    coreWeaveChord(true, 0.8, undefined, i < count - 1);
  }
  G.lastRewardCount = count;
  G.coins += 30;
  SAVE.coins = G.coins;
  saveGame();
  G.sweepT = 0; G.sweepDur = Math.max(1.2, Math.min(2.6, count * 0.035)); G.sweepTo = G.seqPos;
  showToast('Golden Auto-Weave: +' + count + ' threads  +30 Coins', 3.0);
  AudioEng.shimmer();
  return true;
}

function requestReward() {
  if (G.rewardBusy) return;
  if (GameBridge.mode !== 'clean' && (G.screen !== 'play' || G.phase !== 'weave')) return;
  G.rewardBusy = true;
  try {
    GameBridge.rewarded('auto-weave-20-bonus', function () {
      G.rewardBusy = false;
      applyAutoWeaveReward();
    }, function (reason) {
      G.rewardBusy = false;
      G.lastAdReason = String(reason || 'fail');
      showToast('Ad not available right now', 2.4);
    });
  } catch (e) {
    G.rewardBusy = false;
    showToast('Ad not available right now', 2.4);
  }
}

// ---------------- Input ----------------
function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = e.touches && e.touches.length ? e.touches[0].clientX : (e.changedTouches && e.changedTouches.length ? e.changedTouches[0].clientX : e.clientX);
  const cy = e.touches && e.touches.length ? e.touches[0].clientY : (e.changedTouches && e.changedTouches.length ? e.changedTouches[0].clientY : e.clientY);
  return { x: cx - rect.left, y: cy - rect.top };
}

function nearestPeg(x, y) {
  let best = -1, bestD = Infinity;
  for (let i = 0; i < PEG_COUNT; i++) {
    const p = pegPos(i);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return { idx: best, dist: bestD };
}

function onPointerDown(x, y) {
  AudioEng.unlock();
  G.pointerX = x; G.pointerY = y; G.pointerDown = true; G.pointerActive = true;

  if (G.blurPaused) {
    G.blurPaused = false; AudioEng.sync(); return;
  }
  if (G.gmPaused || G.adPauseCount > 0) return;
  if (G.userPaused) {
    const b = buttonAt(x, y);
    if (b) handleButton(b.id);
    return;
  }

  const b = buttonAt(x, y);
  if (b) { handleButton(b.id); return; }

  if (G.screen === 'play' && G.phase === 'weave') {
    const np = nearestPeg(x, y);
    if (np.dist <= L.snapR) {
      if (np.idx === G.targetPeg) {
        G.pulling = true; G.pullT = 0; G.tension = 0;
        AudioEng.click();
      } else {
        G.wrongPegIdx = np.idx; G.wrongPegT = 0.55;
        showToast('Next nail is #' + (G.targetPeg + 1) + ' — follow the glowing ring', 2.0);
        AudioEng.wrong();
      }
      return;
    }
    // Drag from inside board or near current peg starts live pull
    const dCenter = Math.hypot(x - L.board.cx, y - L.board.cy);
    const cur = pegPos(G.currentPeg);
    if (dCenter < L.board.r || Math.hypot(x - cur.x, y - cur.y) < L.snapR * 1.4) {
      G.pulling = true; G.pullT = 0; G.tension = 0;
    }
  } else if (G.screen === 'gallery' && G.galleryDetail >= 0) {
    // tap outside panel buttons keeps detail open; Escape/Close closes
  }
}

function onPointerMove(x, y) {
  G.pointerX = x; G.pointerY = y; G.pointerActive = true;
}

function onPointerUp(x, y) {
  if (x !== undefined) { G.pointerX = x; G.pointerY = y; }
  G.pointerDown = false;
  if (G.pulling) {
    G.pulling = false;
    if (G.screen === 'play' && G.phase === 'weave' && !isLogicPaused()) {
      const tp = pegPos(G.targetPeg);
      const d = Math.hypot(G.pointerX - tp.x, G.pointerY - tp.y);
      if (d <= L.snapR * 2.3 || G.pullT < 0.4) {
        const holdT = G.pullT;
        let tQ;
        if (holdT < 0.08) tQ = 0.75; // quick-tap accessibility sweet spot
        else tQ = G.tension;
        const taut = tQ >= SWEET_MIN && tQ <= SWEET_MAX;
        coreWeaveChord(taut, tQ);
      }
    }
  }
}

function buttonAt(x, y) {
  const btns = computeButtons();
  for (let i = btns.length - 1; i >= 0; i--) {
    const b = btns[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

canvas.addEventListener('mousedown', (e) => { const p = canvasPoint(e); onPointerDown(p.x, p.y); });
window.addEventListener('mousemove', (e) => { const p = canvasPoint(e); onPointerMove(p.x, p.y); });
window.addEventListener('mouseup', (e) => { const p = canvasPoint(e); onPointerUp(p.x, p.y); });
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); const p = canvasPoint(e); onPointerDown(p.x, p.y); }, { passive: false });
window.addEventListener('touchmove', (e) => { if (G.pointerDown) e.preventDefault(); const p = canvasPoint(e); onPointerMove(p.x, p.y); }, { passive: false });
window.addEventListener('touchend', (e) => { e.preventDefault(); const p = canvasPoint(e); onPointerUp(p.x, p.y); }, { passive: false });

window.addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === ' ') e.preventDefault();
  AudioEng.unlock();
  if (G.blurPaused && (k === ' ' || k === 'Enter' || k === 'Escape')) {
    G.blurPaused = false; AudioEng.sync(); return;
  }
  if (k === 'm' || k === 'M') { handleButton('musicToggle'); return; }
  if (k === 's' || k === 'S') { handleButton('sfxToggle'); return; }
  if (k === 'Escape') {
    if (G.userPaused) { G.userPaused = false; AudioEng.sync(); return; }
    if (G.screen === 'gallery' && G.galleryDetail >= 0) { G.galleryDetail = -1; return; }
    if (G.screen === 'gallery' || G.screen === 'cozy') { goMenu(); return; }
    if (G.screen === 'play' && G.adPauseCount === 0 && !G.gmPaused) { G.userPaused = true; G.pulling = false; AudioEng.sync(); }
    return;
  }
  if (G.userPaused && (k === ' ' || k === 'Enter')) { G.userPaused = false; AudioEng.sync(); return; }
  if (G.screen === 'play' && G.phase === 'weave' && !isLogicPaused()) {
    if (k === ' ') {
      coreWeaveChord(true, 0.75);
    } else if (k === 'r' || k === 'R') {
      startOrder(G.orderIdx, G.mode);
    } else if (k >= '1' && k <= '6') {
      G.autoPalette = false; G.spoolColor = parseInt(k, 10) - 1;
    }
  }
});

function triggerBlurPause() {
  if (G.userPaused) { AudioEng.sync(); return; }
  G.blurPaused = true; G.pulling = false; G.pointerDown = false;
  AudioEng.sync();
}
window.addEventListener('blur', triggerBlurPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) triggerBlurPause(); });
window.addEventListener('resize', () => { resize(); render(); });

// ---------------- Logic Step ----------------
function stepLogic(dt) {
  G.time += dt;
  if (isLogicPaused()) return;

  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) G.toast = ''; }
  if (G.wrongPegT > 0) G.wrongPegT = Math.max(0, G.wrongPegT - dt);
  if (G.pulling) {
    G.pullT += dt;
    G.tension = 0.5 - 0.5 * Math.cos(G.pullT * 4.4);
  }
  if (G.sweepT >= 0) {
    G.sweepT += dt;
    if (G.sweepT > G.sweepDur + 0.3) G.sweepT = -1;
    // trailing sparkles along swept chords
    if (G.sweepT <= G.sweepDur && G.placedChords.length) {
      const frac = Math.min(1, G.sweepT / G.sweepDur);
      const idx = Math.min(G.placedChords.length - 1, Math.floor(G.sweepFrom + frac * (G.sweepTo - G.sweepFrom)));
      const pc = G.placedChords[idx];
      if (pc) {
        const pa = pegPos(pc.a), pb = pegPos(pc.b);
        const mx = pa.x + (pb.x - pa.x) * 0.5, my = pa.y + (pb.y - pa.y) * 0.5;
        spawnSparks(mx, my, '#ffe07a', 5, 130);
      }
    }
  }

  for (let i = G.popups.length - 1; i >= 0; i--) {
    const p = G.popups[i]; p.t += dt; p.y -= 24 * dt;
    if (p.t >= p.life) G.popups.splice(i, 1);
  }
  for (let i = G.sparks.length - 1; i >= 0; i--) {
    const s = G.sparks[i]; s.t += dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt;
    if (s.t >= s.life) G.sparks.splice(i, 1);
  }

  if (G.screen === 'menu') {
    if (G.menuCount < G.menuPatLen()) {
      G.menuTick += dt;
      if (G.menuTick > 0.055) { G.menuTick = 0; G.menuCount++; }
    } else {
      G.menuHold += dt;
      if (G.menuHold > 2.6) {
        G.menuHold = 0; G.menuCount = 0; G.menuPatternIdx = (G.menuPatternIdx + 1) % PATTERNS.length;
      }
    }
  }

  if (G.screen === 'play' && G.phase === 'reveal') {
    G.revealT += dt;
    const starSlots = G.mode === 'rush' ? G.starsEarned : 0;
    for (let s = 1; s <= starSlots; s++) {
      const trigger = 0.65 + (s - 1) * 0.52;
      if (G.revealT >= trigger && G.starsShown < s) {
        G.starsShown = s;
        AudioEng.star(s);
      }
    }
    if (G.revealT < 5 && Math.random() < dt * 18) {
      const a = Math.random() * TAU, rr = Math.random() * L.pegR;
      G.sparks.push({ x: L.board.cx + Math.cos(a) * rr, y: L.board.cy + Math.sin(a) * rr, vx: (Math.random() - 0.5) * 24, vy: -30 - Math.random() * 40, t: 0, life: 1.6, color: SPOOLS[G.pattern.colors[Math.floor(Math.random() * 3)]].neon });
    }
  }
}

G.menuPatLen = function () { return PATTERNS[G.menuPatternIdx].chords.length; };

// ---------------- Test / Capture API ----------------
window.__game = {
  state() {
    const btns = computeButtons().map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, label: b.label, locked: !!b.locked }));
    const total = G.pattern.chords.length;
    return {
      screen: G.screen, phase: G.phase, mode: G.mode,
      orderIdx: G.orderIdx, level: G.orderIdx + 1, artName: G.pattern.name, clientName: G.pattern.client,
      totalChords: total, wovenCount: G.seqPos, seqPos: G.seqPos, progressPct: (G.seqPos / total) * 100,
      currentPeg: G.currentPeg, targetPeg: G.targetPeg,
      combo: G.combo, maxCombo: G.maxCombo, tautCount: G.tautCount,
      tautRatio: G.seqPos ? G.tautCount / G.seqPos : 0,
      coins: G.coins, totalStars: totalStars(), orderStars: SAVE.orderStars.slice(),
      unlocked: SAVE.unlocked.filter(Boolean).length, unlockedArr: SAVE.unlocked.slice(),
      starsEarned: G.starsEarned, earnedCoins: G.earnedCoins, starsShown: G.starsShown, revealT: G.revealT,
      musicOn: G.musicOn, sfxOn: G.sfxOn,
      userPaused: G.userPaused, blurPaused: G.blurPaused, gmPaused: G.gmPaused,
      adPaused: G.adPauseCount > 0, adPauseCount: G.adPauseCount,
      autoPalette: G.autoPalette, selectedColor: G.spoolColor, spoolName: SPOOLS[G.spoolColor].name,
      lastPlacedColor: G.placedChords.length ? G.placedChords[G.placedChords.length - 1].colorIdx : -1,
      pulling: G.pulling, tension: G.tension,
      autoSweepActive: G.sweepT >= 0, autoSweepT: G.sweepT,
      adBusy: G.rewardBusy, nextBusy: G.nextBusy, lastRewardCount: G.lastRewardCount,
      toast: G.toast, wrongPegIdx: G.wrongPegIdx, wrongPegT: G.wrongPegT,
      galleryDetail: G.galleryDetail,
      buttons: btns, hud: hudRects(),
      board: { cx: L.board.cx, cy: L.board.cy, r: L.board.r, pegR: L.pegR },
      safeZone: { x: L.safeL, y: 0, w: L.safeW, h: VH }
    };
  },
  pegCss(i) { return pegPos(i); },
  boardInfo() { return { cx: L.board.cx, cy: L.board.cy, r: L.board.r, pegR: L.pegR, snapR: L.snapR, safeL: L.safeL, safeR: L.safeR }; },
  stepSeconds(dt) {
    let left = Math.max(0, dt);
    while (left > 0) { const s = Math.min(0.05, left); stepLogic(s); left -= s; }
    render();
  },
  setManualStep(v) { G.manualStep = !!v; },
  renderNow() { computeLayout(); render(); },
  tapButton(id) { handleButton(id); computeLayout(); render(); },
  buttonRect(id) { const b = computeButtons().find((x) => x.id === id); return b || null; },
  resetSave() {
    const d = defaultSave();
    SAVE.coins = d.coins; SAVE.orderStars = d.orderStars; SAVE.unlocked = d.unlocked;
    G.coins = 0; saveGame();
  },
  startForCapture(orderNum, mode, artIdx) {
    const idx = typeof artIdx === 'number' ? artIdx : (orderNum - 1);
    startOrder(idx, mode || 'rush');
  },
  openPattern(i, mode) { startOrder(i, mode || 'rush'); },
  fillRatio(r) {
    if (G.screen !== 'play') startOrder(G.orderIdx, G.mode);
    if (G.phase !== 'weave') return;
    const total = G.pattern.chords.length;
    const targetN = Math.min(total, Math.max(0, Math.round(total * r)));
    while (G.seqPos < targetN && G.phase === 'weave') {
      coreWeaveChord(true, 0.8, undefined, true);
    }
    G.combo = targetN > 0 ? Math.min(24, targetN % 25 + 4) : 0; G.tautCount = G.seqPos; // clean fill baseline
    for (let i = 0; i < G.placedChords.length; i++) G.placedChords[i].taut = true;
    if (r >= 1 && G.phase === 'weave') enterReveal();
    G.popups = []; G.sparks = [];
    computeLayout(); render();
  },
  weaveTarget(taut) { return coreWeaveChord(taut !== false, 0.75); },
  grantAutoWeaveReward() { return applyAutoWeaveReward(); },
  doReward() { requestReward(); },
  requestNextArt() { requestNextArt(); },
  audioGains() { const g = AudioEng.gains(); return { music: g.music, sfx: g.sfx, ctxState: AudioEng.isUnlocked() ? 'running' : 'locked' }; },
  setMusic(on) { G.musicOn = !!on; saveGame(); AudioEng.sync(); },
  setSfx(on) { G.sfxOn = !!on; saveGame(); AudioEng.sync(); },
  unlockAllGallery() { for (let i = 0; i < 12; i++) SAVE.unlocked[i] = true; saveGame(); },
  patternCounts() { return PATTERNS.map((p) => ({ name: p.name, chords: p.chords.length, colors: p.colors.slice() })); },
  poseDrag(tx, ty) { G.pulling = true; G.pullT = 0.08; G.tension = 0.76; G.pointerX = tx; G.pointerY = ty; G.pointerActive = true; G.pointerDown = true; render(); }
};


;
// String Art Atelier — Canvas 2D Renderer (full-bleed artisan studio, UV blacklight glow)
'use strict';

let bgCache = null, bgCacheKey = '';
const thumbNormal = new Map(), thumbUV = new Map();

function rrPath(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function fitFont(c, text, maxW, px, weight, family) {
  let s = px;
  c.font = (weight || 700) + ' ' + s + 'px ' + (family || 'system-ui, -apple-system, "Segoe UI", sans-serif');
  while (s > 8 && c.measureText(text).width > maxW) {
    s -= 0.5;
    c.font = (weight || 700) + ' ' + s + 'px ' + (family || 'system-ui, -apple-system, "Segoe UI", sans-serif');
  }
  return s;
}

function starPath(c, x, y, r, inner = 0.46) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}

function drawSpoolProp(c, x, y, s, colIdx, lying, rot) {
  c.save();
  c.translate(x, y);
  if (rot) c.rotate(rot);
  const w = 38 * s, h = 48 * s;
  if (lying) {
    c.scale(1.05, 0.72);
  }
  // soft shadow
  c.beginPath(); c.ellipse(4 * s, h * 0.52, w * 0.85, 12 * s, 0, 0, TAU);
  c.fillStyle = 'rgba(0,0,0,0.38)'; c.fill();
  const sp = SPOOLS[colIdx];
  // Thread barrel
  const tg = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  tg.addColorStop(0, sp.hex); tg.addColorStop(0.3, sp.hi); tg.addColorStop(0.65, sp.hex); tg.addColorStop(1, 'rgba(30,10,20,0.9)');
  c.fillStyle = tg;
  c.fillRect(-w / 2, -h * 0.4, w, h * 0.8);
  c.save();
  c.beginPath(); c.rect(-w / 2, -h * 0.4, w, h * 0.8); c.clip();
  c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 1;
  for (let yy = -h * 0.4; yy < h * 0.4; yy += 2.2 * s) {
    c.beginPath(); c.moveTo(-w / 2, yy); c.lineTo(w / 2, yy + 3 * s); c.stroke();
  }
  c.restore();
  // Wood rims
  for (const yy of [-h * 0.42, h * 0.42]) {
    const wg = c.createRadialGradient(-6 * s, yy - 2 * s, 2, 0, yy, w * 0.72);
    wg.addColorStop(0, '#f0c98f'); wg.addColorStop(0.6, '#b98347'); wg.addColorStop(1, '#6d4520');
    c.beginPath(); c.ellipse(0, yy, w * 0.62, 9 * s, 0, 0, TAU);
    c.fillStyle = wg; c.fill();
    c.strokeStyle = 'rgba(50,28,10,0.7)'; c.lineWidth = 1.2; c.stroke();
    c.beginPath(); c.ellipse(0, yy, 5.5 * s, 3 * s, 0, 0, TAU);
    c.fillStyle = '#2c1a0d'; c.fill();
  }
  // Loose thread curl on table
  if (!lying) {
    c.beginPath();
    c.moveTo(w * 0.45, h * 0.2);
    c.bezierCurveTo(w * 1.1, h * 0.55, -w * 0.8, h * 0.85, w * 0.95, h * 0.95);
    c.strokeStyle = sp.hex; c.lineWidth = 1.8 * s; c.stroke();
  }
  c.restore();
}

function drawScissorsProp(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  c.beginPath(); c.ellipse(10, 14, 85, 24, 0.2, 0, TAU);
  c.fillStyle = 'rgba(0,0,0,0.32)'; c.fill();
  // Blades
  for (const dir of [-1, 1]) {
    c.save(); c.rotate(dir * 0.17);
    const bg = c.createLinearGradient(0, -6, 0, 6);
    bg.addColorStop(0, '#e8edf2'); bg.addColorStop(0.5, '#aeb8c4'); bg.addColorStop(1, '#677280');
    c.fillStyle = bg;
    c.beginPath(); c.moveTo(-4, -5 * dir); c.lineTo(96, -1.5 * dir); c.lineTo(100, 0); c.lineTo(0, 5 * dir); c.closePath();
    c.fill();
    c.restore();
  }
  // Brass handles
  for (const dir of [-1, 1]) {
    c.save(); c.rotate(dir * 0.36);
    const hg = c.createLinearGradient(-95, -20, -20, 20);
    hg.addColorStop(0, '#f7d77e'); hg.addColorStop(0.5, '#c89634'); hg.addColorStop(1, '#7b5617');
    c.strokeStyle = hg; c.lineWidth = 8;
    c.beginPath(); c.moveTo(-22, 0); c.lineTo(-52, dir * 6); c.stroke();
    c.beginPath(); c.ellipse(-70, dir * 10, 20, 14, 0, 0, TAU); c.stroke();
    c.restore();
  }
  c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fillStyle = '#e7c265'; c.fill();
  c.strokeStyle = '#5c3e12'; c.lineWidth = 1.5; c.stroke();
  c.restore();
}

function buildBackground() {
  const key = [VW, VH, DPR, Math.round(L.safeL), Math.round(L.safeR)].join(':');
  if (bgCache && bgCacheKey === key) return bgCache;
  const bc = document.createElement('canvas');
  bc.width = Math.round(VW * DPR); bc.height = Math.round(VH * DPR);
  const c = bc.getContext('2d');
  c.scale(DPR, DPR);

  // Rich espresso/charcoal leather felt table (non-black corners guaranteed)
  const base = c.createRadialGradient(VW * 0.5, VH * 0.44, Math.min(VW, VH) * 0.1, VW * 0.5, VH * 0.5, Math.max(VW, VH) * 0.75);
  base.addColorStop(0, '#3d2c20');
  base.addColorStop(0.55, '#2d2119');
  base.addColorStop(1, '#221913');
  c.fillStyle = base; c.fillRect(0, 0, VW, VH);

  // Leather grain texture
  const rng = mulberry32(4242);
  c.save();
  for (let i = 0; i < Math.min(7000, (VW * VH) / 160); i++) {
    const x = rng() * VW, y = rng() * VH;
    c.fillStyle = rng() > 0.5 ? 'rgba(255,220,170,0.028)' : 'rgba(0,0,0,0.06)';
    c.fillRect(x, y, 1.6, 1.1);
  }
  c.restore();

  // Warm studio lamp pools from top-left
  const lamp = c.createRadialGradient(VW * 0.3, VH * 0.08, 10, VW * 0.35, VH * 0.2, Math.max(VW, VH) * 0.7);
  lamp.addColorStop(0, 'rgba(255,196,120,0.16)'); lamp.addColorStop(1, 'rgba(255,196,120,0)');
  c.fillStyle = lamp; c.fillRect(0, 0, VW, VH);

  // Central stitched artisan desk mat framing safe area
  if (!L.isPortrait) {
    const mx = L.safeL + 14, mw = L.safeW - 28, my = 6, mh = VH - 12;
    c.save();
    rrPath(c, mx, my, mw, mh, 26);
    c.strokeStyle = 'rgba(210,164,96,0.16)'; c.lineWidth = 2; c.setLineDash([8, 7]); c.stroke();
    c.restore();
  }

  // Ambient props outside central safe zone (16:9 side strips)
  const leftW = L.safeL, rightW = VW - L.safeR;
  if (leftW > 90) {
    drawSpoolProp(c, leftW * 0.46, VH * 0.2, Math.min(1.3, leftW / 130), 0, false, 0);
    drawSpoolProp(c, leftW * 0.62, VH * 0.47, Math.min(1.35, leftW / 125), 1, false, 0);
    drawSpoolProp(c, leftW * 0.42, VH * 0.76, Math.min(1.25, leftW / 130), 2, false, 0);
    // Brass thimble
    c.save();
    const tx = leftW * 0.25, ty = VH * 0.6;
    const tg = c.createLinearGradient(tx - 12, ty, tx + 12, ty);
    tg.addColorStop(0, '#8c6420'); tg.addColorStop(0.4, '#f3d27c'); tg.addColorStop(1, '#6b4a14');
    c.fillStyle = tg; c.beginPath(); c.moveTo(tx - 10, ty + 14); c.lineTo(tx - 8, ty - 8); c.arc(tx, ty - 8, 8, Math.PI, 0); c.lineTo(tx + 10, ty + 14); c.closePath(); c.fill();
    c.restore();
  }
  if (rightW > 90) {
    drawScissorsProp(c, L.safeR + rightW * 0.5, VH * 0.44, Math.min(1.0, rightW / 145), -0.85);
    drawSpoolProp(c, L.safeR + rightW * 0.55, VH * 0.17, Math.min(1.25, rightW / 130), 3, false, 0);
    drawSpoolProp(c, L.safeR + rightW * 0.42, VH * 0.77, Math.min(1.25, rightW / 130), 4, true, -0.4);
  }
  // Scattered wood shavings in outer margins & bottom corners
  for (let i = 0; i < 22; i++) {
    let sx, sy;
    if (leftW > 90 && i % 2 === 0) { sx = rng() * (leftW - 18) + 9; sy = rng() * VH; }
    else if (rightW > 90) { sx = L.safeR + 10 + rng() * Math.max(10, rightW - 20); sy = rng() * VH; }
    else { sx = (i % 2 ? rng() * 28 + 4 : VW - rng() * 28 - 30); sy = rng() * VH; }
    c.save(); c.translate(sx, sy); c.rotate(rng() * TAU);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(12, -10, 20, 4); c.quadraticCurveTo(12, 2, 2, 6);
    c.fillStyle = i % 3 === 0 ? 'rgba(196,144,82,0.42)' : 'rgba(140,94,48,0.45)';
    c.fill(); c.restore();
  }

  // Subtle corner vignette (keep min channel >= 20)
  const vg = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.45, VW / 2, VH / 2, Math.max(VW, VH) * 0.72);
  vg.addColorStop(0, 'rgba(18,10,6,0)'); vg.addColorStop(1, 'rgba(20,12,9,0.36)');
  c.fillStyle = vg; c.fillRect(0, 0, VW, VH);

  bgCache = bc; bgCacheKey = key;
  return bc;
}

function getThumb(idx, uv) {
  const map = uv ? thumbUV : thumbNormal;
  const key = idx;
  if (map.has(key)) return map.get(key);
  const size = 240;
  const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const cc = cv.getContext('2d');
  renderStringArtBoard(cc, PATTERNS[idx], size / 2, size / 2, size * 0.46, { uv: !!uv });
  map.set(key, cv);
  return cv;
}

function drawSpeakerIcon(c, cx, cy, on, scale) {
  const s = scale || 1;
  c.save(); c.translate(cx, cy); c.scale(s, s);
  c.fillStyle = on ? '#ffd86b' : 'rgba(210,200,185,0.55)';
  c.beginPath(); c.moveTo(-10, -4); c.lineTo(-5, -4); c.lineTo(1, -9); c.lineTo(1, 9); c.lineTo(-5, 4); c.lineTo(-10, 4); c.closePath(); c.fill();
  c.strokeStyle = on ? '#ffd86b' : 'rgba(210,200,185,0.5)'; c.lineWidth = 2; c.lineCap = 'round';
  if (on) {
    c.beginPath(); c.arc(2, 0, 6, -0.8, 0.8); c.stroke();
    c.beginPath(); c.arc(2, 0, 10, -0.8, 0.8); c.stroke();
  } else {
    c.strokeStyle = '#ff6b7d';
    c.beginPath(); c.moveTo(4, -6); c.lineTo(12, 6); c.moveTo(12, -6); c.lineTo(4, 6); c.stroke();
  }
  c.restore();
}

function drawMusicIcon(c, cx, cy, on, scale) {
  const s = scale || 1;
  c.save(); c.translate(cx, cy); c.scale(s, s);
  c.strokeStyle = on ? '#ffd86b' : 'rgba(210,200,185,0.55)';
  c.fillStyle = on ? '#ffd86b' : 'rgba(210,200,185,0.55)';
  c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-4, 6); c.lineTo(-4, -8); c.lineTo(7, -11); c.lineTo(7, 3); c.stroke();
  c.beginPath(); c.ellipse(-6.5, 6.5, 3.4, 2.5, -0.3, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(4.5, 3.5, 3.4, 2.5, -0.3, 0, TAU); c.fill();
  if (!on) { c.strokeStyle = '#ff6b7d'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-11, -11); c.lineTo(12, 11); c.stroke(); }
  c.restore();
}

function drawCoinIcon(c, cx, cy, r) {
  const g = c.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#fff3b0'); g.addColorStop(0.55, '#f0bd3c'); g.addColorStop(1, '#9e6b14');
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fillStyle = g; c.fill();
  c.strokeStyle = '#6b450b'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#7a4e0c'; c.font = 'bold ' + Math.round(r * 1.1) + 'px Georgia, serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', cx, cy + 0.5);
}

function drawButton(c, b) {
  const { x, y, w, h } = b;
  c.save();
  if (b.kind === 'primary') {
    c.shadowColor = 'rgba(255,186,60,0.35)'; c.shadowBlur = 16; c.shadowOffsetY = 4;
    const g = c.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#ffe084'); g.addColorStop(0.5, '#f7b733'); g.addColorStop(1, '#d98a18');
    rrPath(c, x, y, w, h, 14); c.fillStyle = g; c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = '#fff0b8'; c.lineWidth = 1.6; c.stroke();
    fitFont(c, b.label, w - 20, b.id === 'playBtn' ? 27 : 20, 900);
    c.fillStyle = '#2c1704'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(b.label, x + w / 2, y + h / 2 + 1);
  } else if (b.kind === 'reward') {
    const pulse = 0.5 + 0.5 * Math.sin(G.time * 3.5);
    c.shadowColor = `rgba(186,102,255,${0.3 + pulse * 0.2})`; c.shadowBlur = 14; c.shadowOffsetY = 2;
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#6c35d4'); g.addColorStop(0.5, '#963fd6'); g.addColorStop(1, '#c2389f');
    rrPath(c, x, y, w, h, 12); c.fillStyle = g; c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = '#f3c969'; c.lineWidth = 1.8; c.stroke();
    // little golden film/star icon
    starPath(c, x + 17, y + h / 2, 7); c.fillStyle = '#ffe17d'; c.fill();
    fitFont(c, b.label, w - 42, 14.5, 800);
    c.fillStyle = '#fff8e6'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(b.label, x + w / 2 + 9, y + h / 2 + 0.5);
  } else if (b.kind === 'spool') {
    rrPath(c, x, y, w, h, 11);
    c.fillStyle = b.active ? 'rgba(84,54,22,0.96)' : 'rgba(34,23,16,0.92)'; c.fill();
    c.strokeStyle = b.active ? '#ffd86b' : 'rgba(216,170,96,0.32)'; c.lineWidth = b.active ? 2.6 : 1.2; c.stroke();
    drawSpoolProp(c, x + w / 2, y + h / 2 + 2, 0.56, b.spoolIdx, false, 0);
    // key number chip
    c.fillStyle = 'rgba(0,0,0,0.55)';
    rrPath(c, x + 3, y + 3, 14, 14, 4); c.fill();
    c.fillStyle = b.active ? '#ffd86b' : '#e8d4b0'; c.font = 'bold 10px system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(b.spoolIdx + 1), x + 10, y + 10.5);
  } else if (b.icon) {
    rrPath(c, x, y, w, h, 12);
    c.fillStyle = 'rgba(32,22,15,0.88)'; c.fill();
    c.strokeStyle = 'rgba(232,186,104,0.42)'; c.lineWidth = 1.4; c.stroke();
    const cx = x + w / 2, cy = y + h / 2;
    if (b.icon === 'pause') {
      c.fillStyle = '#f6dca4';
      c.fillRect(cx - 6.5, cy - 8, 4.5, 16); c.fillRect(cx + 2, cy - 8, 4.5, 16);
    } else if (b.icon === 'music') {
      drawMusicIcon(c, cx, cy, b.active, 1.05);
      c.fillStyle = b.active ? '#4df0a8' : '#8d8075'; c.beginPath(); c.arc(x + w - 8, y + 8, 3, 0, TAU); c.fill();
    } else if (b.icon === 'sfx') {
      drawSpeakerIcon(c, cx - 1, cy, b.active, 1.05);
      c.fillStyle = b.active ? '#4df0a8' : '#8d8075'; c.beginPath(); c.arc(x + w - 8, y + 8, 3, 0, TAU); c.fill();
    }
  } else if (b.kind === 'small') {
    rrPath(c, x, y, w, h, 11);
    c.fillStyle = b.active ? 'rgba(74,52,22,0.95)' : 'rgba(34,23,16,0.92)'; c.fill();
    c.strokeStyle = b.active ? '#ffd86b' : 'rgba(216,170,96,0.35)'; c.lineWidth = b.active ? 2.4 : 1.2; c.stroke();
    fitFont(c, b.label, w - 6, 13, 800);
    c.fillStyle = b.active ? '#ffd86b' : '#e6d3b3'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(b.label, x + w / 2, y + h / 2);
  } else {
    rrPath(c, x, y, w, h, 12);
    const g = c.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(82,56,34,0.96)'); g.addColorStop(1, 'rgba(50,33,20,0.96)');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(235,192,112,0.45)'; c.lineWidth = 1.4; c.stroke();
    fitFont(c, b.label, w - 16, 17, 800);
    c.fillStyle = '#f8e7c4'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(b.label, x + w / 2, y + h / 2 + 0.5);
  }
  c.restore();
}

function drawPill(c, x, y, w, h, text, opt) {
  opt = opt || {};
  c.save();
  rrPath(c, x, y, w, h, h / 2);
  c.fillStyle = opt.bg || 'rgba(28,18,12,0.88)'; c.fill();
  c.strokeStyle = opt.border || 'rgba(240,190,95,0.5)'; c.lineWidth = 1.4; c.stroke();
  fitFont(c, text, w - 14, opt.fontSize || 15, opt.weight || 800);
  c.fillStyle = opt.color || '#ffe2a3'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, x + w / 2, y + h / 2 + 0.5);
  c.restore();
}

// ---------------- Board & Strings Drawing ----------------
function drawPartialBoard(c, pattern, count, uvAmt, sheenPos) {
  const cx = L.board.cx, cy = L.board.cy, r = L.board.r, pegR = L.pegR;
  const list = G.placedChords.slice(0, count);
  const lw = Math.max(1.2, r * 0.0064);

  if (uvAmt < 0.99) {
    const alpha = 1 - uvAmt * 0.92;
    c.save();
    c.lineCap = 'round';
    // shadow pass
    c.globalAlpha = 0.38 * alpha; c.strokeStyle = '#0d0603'; c.lineWidth = lw + 1.2;
    for (const ch of list) {
      const pa = pegPos(ch.a), pb = pegPos(ch.b);
      c.beginPath(); c.moveTo(pa.x + 1, pa.y + 1.6);
      if (ch.sag > 0.2) c.quadraticCurveTo((pa.x + pb.x) / 2 + 1, (pa.y + pb.y) / 2 + ch.sag + 1.6, pb.x + 1, pb.y + 1.6);
      else c.lineTo(pb.x + 1, pb.y + 1.6);
      c.stroke();
    }
    // color pass (batched per spool for clean lines)
    c.globalAlpha = alpha; c.lineWidth = lw;
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      c.strokeStyle = SPOOLS[sIdx].hex;
      c.beginPath();
      for (const ch of list) {
        if (ch.colorIdx !== sIdx) continue;
        const pa = pegPos(ch.a), pb = pegPos(ch.b);
        c.moveTo(pa.x, pa.y);
        if (ch.sag > 0.2) c.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 + ch.sag, pb.x, pb.y);
        else c.lineTo(pb.x, pb.y);
      }
      c.stroke();
    }
    c.restore();
  }

  if (uvAmt > 0.01) {
    c.save();
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    // Real strings only: batched glow + saturated neon core per spool
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      const has = list.some((ch) => ch.colorIdx === sIdx);
      if (!has) continue;
      c.beginPath();
      for (const ch of list) {
        if (ch.colorIdx !== sIdx) continue;
        const pa = pegPos(ch.a), pb = pegPos(ch.b);
        c.moveTo(pa.x, pa.y);
        if (ch.sag > 0.2) c.quadraticCurveTo((pa.x + pb.x) / 2, (pa.y + pb.y) / 2 + ch.sag, pb.x, pb.y);
        else c.lineTo(pb.x, pb.y);
      }
      c.strokeStyle = SPOOLS[sIdx].neon;
      c.globalAlpha = 0.11 * uvAmt; c.lineWidth = r * 0.021; c.stroke();
      c.globalAlpha = 0.36 * uvAmt; c.lineWidth = Math.max(1.4, r * 0.008); c.stroke();
      c.strokeStyle = NEON_CORE[sIdx];
      c.globalAlpha = 0.92 * uvAmt; c.lineWidth = Math.max(0.95, r * 0.0049); c.stroke();
    }
    // Specular metallic sheen sweep clipped precisely to band along each string
    if (sheenPos !== undefined) {
      const bandX = cx - r * 1.2 + sheenPos * r * 2.4, bw = r * 0.1;
      c.globalAlpha = 0.88 * uvAmt; c.strokeStyle = '#fff5d8'; c.lineWidth = Math.max(1.1, lw * 1.3);
      c.beginPath();
      for (const ch of list) {
        const pa = pegPos(ch.a), pb = pegPos(ch.b);
        const dx = pb.x - pa.x;
        if (Math.abs(dx) < 0.001) {
          if (Math.abs(pa.x - bandX) < bw) { c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); }
          continue;
        }
        let t0 = (bandX - bw - pa.x) / dx, t1 = (bandX + bw - pa.x) / dx;
        if (t0 > t1) { const tmp = t0; t0 = t1; t1 = tmp; }
        t0 = Math.max(0, t0); t1 = Math.min(1, t1);
        if (t1 > t0) {
          c.moveTo(pa.x + dx * t0, pa.y + (pb.y - pa.y) * t0);
          c.lineTo(pa.x + dx * t1, pa.y + (pb.y - pa.y) * t1);
        }
      }
      c.stroke();
      const bg = c.createRadialGradient(bandX, cy, 4, bandX, cy, r * 0.95);
      bg.addColorStop(0, `rgba(215,185,255,${0.13 * uvAmt})`); bg.addColorStop(1, 'rgba(180,140,255,0)');
      c.globalAlpha = 1; c.fillStyle = bg;
      c.beginPath(); c.arc(cx, cy, r * 0.94, 0, TAU); c.fill();
    }
    c.restore();
  }

  // Auto-Weave golden sweep highlight
  if (G.sweepT >= 0 && G.sweepTo > G.sweepFrom) {
    const frac = Math.min(1, G.sweepT / G.sweepDur);
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = G.sweepFrom; i < G.sweepTo && i < G.placedChords.length; i++) {
      const local = i - G.sweepFrom, span = G.sweepTo - G.sweepFrom;
      const wavePos = frac * (span + 18) - 9;
      const d = Math.abs(local - wavePos);
      if (d > 14) continue;
      const glow = Math.max(0, 1 - d / 14);
      const pc = G.placedChords[i], pa = pegPos(pc.a), pb = pegPos(pc.b);
      c.strokeStyle = '#ffd94a'; c.globalAlpha = glow * 0.55; c.lineWidth = lw * 4.5;
      c.beginPath(); c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); c.stroke();
      c.strokeStyle = '#fff8d0'; c.globalAlpha = glow * 0.9; c.lineWidth = lw * 1.6;
      c.beginPath(); c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); c.stroke();
      if (d < 1.4) {
        const hx = pa.x + (pb.x - pa.x) * frac, hy = pa.y + (pb.y - pa.y) * frac;
        const rg = c.createRadialGradient(hx, hy, 1, hx, hy, 34);
        rg.addColorStop(0, 'rgba(255,248,200,0.95)'); rg.addColorStop(0.3, 'rgba(255,210,80,0.5)'); rg.addColorStop(1, 'rgba(255,180,40,0)');
        c.globalAlpha = 1; c.fillStyle = rg; c.beginPath(); c.arc(hx, hy, 34, 0, TAU); c.fill();
      }
    }
    c.restore();
  }

  // Brass nails + thread wraps
  const pr = Math.max(4, r * 0.022);
  const lastColorAt = new Array(PEG_COUNT).fill(-1);
  for (const ch of list) lastColorAt[ch.b] = ch.colorIdx;
  for (let i = 0; i < PEG_COUNT; i++) {
    let p = pegPos(i);
    if (G.wrongPegIdx === i && G.wrongPegT > 0) {
      const a = pegAngle(i), off = Math.sin(G.wrongPegT * 44) * 5 * (G.wrongPegT / 0.55);
      p = { x: p.x + Math.cos(a) * off, y: p.y + Math.sin(a) * off };
    }
    if (lastColorAt[i] >= 0) {
      c.beginPath(); c.arc(p.x, p.y, pr * 1.35, 0, TAU);
      c.strokeStyle = SPOOLS[lastColorAt[i]].hex; c.lineWidth = 2.2; c.stroke();
    }
    drawBrassNail(c, p.x, p.y, pr, G.wrongPegIdx === i ? 0 : 0);
    if (G.wrongPegIdx === i && G.wrongPegT > 0) {
      c.beginPath(); c.arc(p.x, p.y, pr + 6, 0, TAU);
      c.strokeStyle = `rgba(255,110,100,${G.wrongPegT})`; c.lineWidth = 2.5; c.stroke();
    }
  }
}

function drawPegLabels(c, uvAmt, highlightTarget) {
  const labelR = L.pegR + Math.max(24, L.board.r * 0.105);
  const spacing = (TAU * labelR) / PEG_COUNT;
  const px = Math.max(8.5, Math.min(11.5, L.board.r * 0.045));
  c.save();
  c.font = '800 ' + px + 'px system-ui, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 0; i < PEG_COUNT; i++) {
    const isT = highlightTarget && i === G.targetPeg;
    if (!isT && highlightTarget && spacing < 23 && (normMod(i - G.targetPeg, PEG_COUNT) === 1 || normMod(i - G.targetPeg, PEG_COUNT) === PEG_COUNT - 1)) continue;
    const a = pegAngle(i);
    const x = L.board.cx + Math.cos(a) * labelR, y = L.board.cy + Math.sin(a) * labelR;
    const label = String(i + 1);
    if (isT) {
      const pw = Math.min(spacing - 3, 28), ph = px + 6;
      rrPath(c, x - pw / 2, y - ph / 2, pw, ph, ph / 2);
      c.fillStyle = '#ffd24d'; c.fill();
      c.strokeStyle = '#fff4c2'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#2a1502'; c.fillText(label, x, y + 0.5);
    } else {
      c.lineWidth = 3; c.strokeStyle = uvAmt > 0.4 ? 'rgba(12,6,28,0.88)' : 'rgba(22,11,5,0.88)';
      c.strokeText(label, x, y);
      const isCur = i === G.currentPeg;
      c.fillStyle = isCur && highlightTarget ? '#7ef3ff' : (uvAmt > 0.4 ? 'rgba(208,192,255,0.82)' : 'rgba(244,225,186,0.86)');
      c.fillText(label, x, y);
    }
  }
  c.restore();
}

function drawGuideAndPull(c) {
  if (G.screen !== 'play' || G.phase !== 'weave') return;
  const cur = pegPos(G.currentPeg), tar = pegPos(G.targetPeg);
  // Current peg anchor ring
  c.save();
  c.beginPath(); c.arc(cur.x, cur.y, 13 + Math.sin(G.time * 4) * 1.5, 0, TAU);
  c.strokeStyle = 'rgba(126,243,255,0.85)'; c.lineWidth = 2; c.stroke();

  // Dotted guide line from current to target
  const dx = tar.x - cur.x, dy = tar.y - cur.y, dist = Math.hypot(dx, dy);
  c.setLineDash([6, 7]); c.lineDashOffset = -G.time * 46;
  c.strokeStyle = 'rgba(255,220,115,0.78)'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(cur.x, cur.y); c.lineTo(tar.x, tar.y); c.stroke();
  c.setLineDash([]);
  if (dist > 50) {
    const mx = cur.x + dx * 0.55, my = cur.y + dy * 0.55, ang = Math.atan2(dy, dx);
    c.save(); c.translate(mx, my); c.rotate(ang);
    c.fillStyle = '#ffe08a';
    c.beginPath(); c.moveTo(7, 0); c.lineTo(-4, -5); c.lineTo(-2, 0); c.lineTo(-4, 5); c.closePath(); c.fill();
    c.restore();
  }

  // Target nail pulsing glow ring (brighter in sweet zone)
  const tvNow = G.pulling ? G.tension : 0.75;
  const inSweet = tvNow >= SWEET_MIN && tvNow <= SWEET_MAX;
  const pulse = 0.5 + 0.5 * Math.sin(G.time * (inSweet ? 12 : 6));
  const rg = c.createRadialGradient(tar.x, tar.y, 3, tar.x, tar.y, 40 + pulse * 8);
  rg.addColorStop(0, inSweet ? 'rgba(255,228,110,0.85)' : 'rgba(255,214,90,0.6)');
  rg.addColorStop(0.5, inSweet ? 'rgba(255,200,60,0.35)' : 'rgba(255,190,60,0.22)');
  rg.addColorStop(1, 'rgba(255,190,60,0)');
  c.fillStyle = rg; c.beginPath(); c.arc(tar.x, tar.y, 44, 0, TAU); c.fill();
  c.beginPath(); c.arc(tar.x, tar.y, 15 + pulse * 2.5, 0, TAU);
  c.strokeStyle = inSweet ? '#fff3a8' : '#ffe07d'; c.lineWidth = inSweet ? 3.4 : 2.6; c.stroke();

  // Tension ring gauge around target peg
  const gr = 17.5;
  c.lineCap = 'round';
  c.beginPath(); c.arc(tar.x, tar.y, gr, 0, TAU);
  c.strokeStyle = 'rgba(20,12,6,0.8)'; c.lineWidth = 5.5; c.stroke();
  c.beginPath(); c.arc(tar.x, tar.y, gr, 0, TAU);
  c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 3.5; c.stroke();
  const a0 = -Math.PI / 2 + SWEET_MIN * TAU, a1 = -Math.PI / 2 + SWEET_MAX * TAU;
  c.beginPath(); c.arc(tar.x, tar.y, gr, a0, a1);
  c.strokeStyle = '#ffcf40'; c.lineWidth = 5.5; c.stroke();
  const tv = tvNow;
  const ca = -Math.PI / 2 + tv * TAU;
  c.beginPath(); c.arc(tar.x, tar.y, gr, -Math.PI / 2, ca);
  c.strokeStyle = inSweet ? '#fff6c2' : '#58e6ff'; c.lineWidth = 3; c.stroke();
  const bx = tar.x + Math.cos(ca) * gr, by = tar.y + Math.sin(ca) * gr;
  c.beginPath(); c.arc(bx, by, 4.2, 0, TAU); c.fillStyle = '#ffffff'; c.fill();

  // Live thread from current peg to compact shuttle near target peg (never extends outside board)
  if (G.pulling) {
    const spoolIdx = G.autoPalette ? chordSpoolIndex(G.pattern, G.pattern.chords[G.seqPos]) : G.spoolColor;
    const sp = SPOOLS[spoolIdx];
    // Shuttle tip stays very close to target peg; tiny directional nudge toward pointer clamped to <= 18px
    let px = G.pointerX - tar.x, py = G.pointerY - tar.y;
    const pd = Math.hypot(px, py);
    if (pd > 0.001) { const nudge = Math.min(14, pd * 0.12); px = (px / pd) * nudge; py = (py / pd) * nudge; } else { px = 0; py = 0; }
    let endX = tar.x + px, endY = tar.y + py;
    // Hard clamp inside peg ring circle
    const bcx = endX - L.board.cx, bcy = endY - L.board.cy, bd = Math.hypot(bcx, bcy);
    const maxR = L.pegR - 2;
    if (bd > maxR) { endX = L.board.cx + (bcx / bd) * maxR; endY = L.board.cy + (bcy / bd) * maxR; }
    const vib = inSweet ? Math.sin(G.time * 95) * 1.1 : 0;
    const mx = (cur.x + endX) / 2 + vib, my = (cur.y + endY) / 2 + (1 - tv) * 12;
    if (inSweet) {
      c.beginPath(); c.moveTo(cur.x, cur.y); c.quadraticCurveTo(mx, my, endX, endY);
      c.strokeStyle = 'rgba(255,220,110,0.26)'; c.lineWidth = 5; c.stroke();
    }
    c.beginPath(); c.moveTo(cur.x, cur.y); c.quadraticCurveTo(mx, my, endX, endY);
    c.strokeStyle = sp.hex; c.lineWidth = 2.6; c.stroke();
    c.beginPath(); c.moveTo(cur.x, cur.y); c.quadraticCurveTo(mx, my, endX, endY);
    c.strokeStyle = sp.hi; c.lineWidth = 1.1; c.stroke();
    // Compact brass needle shuttle (22px) oriented along thread, centered at endX/endY
    const ang = Math.atan2(endY - my, endX - mx);
    c.save(); c.translate(endX, endY); c.rotate(ang);
    const ng = c.createLinearGradient(-11, -3, 11, 3);
    ng.addColorStop(0, '#8d6420'); ng.addColorStop(0.45, '#ffe594'); ng.addColorStop(1, '#b4832d');
    c.beginPath(); c.moveTo(12, 0); c.lineTo(2, -3.4); c.lineTo(-10, -2.6); c.lineTo(-10, 2.6); c.lineTo(2, 3.4); c.closePath();
    c.fillStyle = ng; c.fill();
    c.strokeStyle = '#4d3009'; c.lineWidth = 0.9; c.stroke();
    c.beginPath(); c.arc(-6, 0, 1.6, 0, TAU); c.fillStyle = sp.hex; c.fill();
    c.restore();
  }
  c.restore();
}

function drawTensionBar(c, rect) {
  const { x, y, w, h } = rect;
  const tv = G.pulling ? G.tension : 0.75;
  c.save();
  rrPath(c, x, y, w, h, h / 2); c.fillStyle = 'rgba(20,12,8,0.9)'; c.fill();
  const gx = x + w * SWEET_MIN, gw = w * (SWEET_MAX - SWEET_MIN);
  c.fillStyle = '#ffcb3d'; c.fillRect(gx, y - 1.5, gw, h + 3);
  const mx = x + w * tv;
  c.beginPath(); c.arc(mx, y + h / 2, 5.5, 0, TAU);
  c.fillStyle = (tv >= SWEET_MIN && tv <= SWEET_MAX) ? '#fffbe0' : '#6ae8ff'; c.fill();
  c.strokeStyle = '#2a1808'; c.lineWidth = 1.4; c.stroke();
  c.restore();
}

function drawParticlesAndPopups(c, uvMode) {
  c.save();
  if (G.sparks.length) {
    c.globalCompositeOperation = 'lighter';
    for (const s of G.sparks) {
      const a = Math.max(0, 1 - s.t / s.life);
      c.globalAlpha = a * 0.85;
      c.fillStyle = s.color;
      c.beginPath(); c.arc(s.x, s.y, uvMode ? 2.8 : 2.2, 0, TAU); c.fill();
    }
  }
  c.restore();
  for (const p of G.popups) {
    const a = Math.max(0, 1 - p.t / p.life);
    c.save();
    c.globalAlpha = a;
    c.font = '900 ' + Math.round(18 + Math.min(8, G.combo * 0.3)) + 'px system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = 'rgba(30,12,4,0.85)'; c.strokeText(p.text, p.x, p.y);
    c.fillStyle = p.color; c.fillText(p.text, p.x, p.y);
    c.restore();
  }
}

// ---------------- Screens ----------------
function drawTopBarCommon(c) {
  // Top order pill + coins
  const tx = L.safeL + 10;
  const coinW = L.isPortrait ? 104 : 168;
  const coinX = L.safeR - coinW - 8;
  const pillX = tx + 164;
  const pillW = Math.max(0, coinX - pillX - 10);
  if (!L.isPortrait && pillW > 70) {
    const label = G.mode === 'cozy' ? 'Cozy · ' + G.pattern.name : 'Order #' + (G.orderIdx + 1) + ' · ' + G.pattern.name;
    drawPill(c, pillX, 13, Math.min(pillW, L.isPortrait ? pillW : 380), 38, label, { fontSize: 15, color: '#f7e3bc' });
  }
  // Coins pill
  c.save();
  rrPath(c, coinX, 13, coinW, 38, 19); c.fillStyle = 'rgba(28,18,10,0.9)'; c.fill();
  c.strokeStyle = 'rgba(240,192,95,0.5)'; c.lineWidth = 1.4; c.stroke();
  drawCoinIcon(c, coinX + 19, 32, 10);
  c.fillStyle = '#ffe28a'; c.font = '800 15px system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle';
  const coinTxt = String(G.coins);
  c.fillText(coinTxt, coinX + 34, 32.5);
  if (!L.isPortrait) {
    c.fillStyle = '#ffd86b'; c.font = '800 13px system-ui, sans-serif';
    c.textAlign = 'right'; c.fillText('★ ' + totalStars(), coinX + coinW - 12, 32.5);
  }
  c.restore();
}

function drawMenu(c) {
  const mp = PATTERNS[G.menuPatternIdx];
  drawWoodDisc(c, L.board.cx, L.board.cy, L.board.r, 0);
  const savedPlaced = G.placedChords;
  const fakeList = mp.chords.slice(0, G.menuCount).map((ch) => ({ a: ch.a, b: ch.b, colorIdx: chordSpoolIndex(mp, ch), taut: true, sag: 0 }));
  G.placedChords = fakeList;
  drawPartialBoard(c, mp, fakeList.length, 0, undefined);
  G.placedChords = savedPlaced;
  drawPegLabels(c, 0, false);
  // Decorative ring glow on showcase board
  c.save();
  const g = c.createRadialGradient(L.board.cx, L.board.cy, L.board.r * 0.95, L.board.cx, L.board.cy, L.board.r * 1.3);
  g.addColorStop(0, 'rgba(255,196,90,0.18)'); g.addColorStop(1, 'rgba(255,196,90,0)');
  c.fillStyle = g; c.beginPath(); c.arc(L.board.cx, L.board.cy, L.board.r * 1.3, 0, TAU); c.fill();
  c.restore();
  drawPill(c, L.board.cx - 110, L.board.cy + L.board.r + (L.isPortrait ? 14 : 18), 220, 30, 'Showcase: ' + mp.name, { fontSize: 13, color: '#f6d99b' });

  // Title block
  const serif = 'Georgia, "Times New Roman", serif';
  c.save();
  c.textAlign = L.isPortrait ? 'center' : 'left';
  if (!L.isPortrait) {
    const rx = L.safeCX + 20, maxW = L.safeR - 24 - rx;
    const topY = VH * 0.15;
    c.fillStyle = '#ffcf70';
    c.font = 'italic 700 16px Georgia, serif';
    c.fillText('ARTISAN  DIY  ASMR', rx, topY);
    const f1 = fitFont(c, 'String Art', maxW, Math.min(60, VH * 0.082), 900, serif);
    c.textBaseline = 'alphabetic';
    c.shadowColor = 'rgba(255,170,60,0.35)'; c.shadowBlur = 18;
    c.fillStyle = '#ffe8b8'; c.fillText('String Art', rx, VH * 0.285);
    const f2 = fitFont(c, 'Atelier', maxW, Math.min(68, VH * 0.094), 900, serif);
    const lg = c.createLinearGradient(rx, VH * 0.31, rx + maxW, VH * 0.42);
    lg.addColorStop(0, '#ffd669'); lg.addColorStop(0.5, '#ff8fb1'); lg.addColorStop(1, '#7ef0ff');
    c.fillStyle = lg; c.fillText('Atelier', rx, VH * 0.398);
    c.shadowBlur = 0;
    const uy = VH * 0.426;
    const ug = c.createLinearGradient(rx, uy, rx + maxW * 0.9, uy);
    ug.addColorStop(0, '#ff3b5c'); ug.addColorStop(0.5, '#ffb82e'); ug.addColorStop(1, '#38e2ff');
    c.strokeStyle = ug; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(rx, uy); c.bezierCurveTo(rx + 80, uy - 9, rx + 170, uy + 9, rx + maxW * 0.85, uy - 2); c.stroke();
    c.fillStyle = '#e7d2b2'; c.font = '600 16px system-ui, sans-serif';
    c.fillText('Weave. Tension. Glow.', rx, VH * 0.468);
    c.textBaseline = 'middle';
  } else {
    c.font = '900 34px Georgia, serif'; c.fillStyle = '#ffe4a8';
    fitFont(c, 'String Art Atelier', VW - 44, 34, 900, serif);
    c.textBaseline = 'middle'; c.fillText('String Art Atelier', VW / 2, 72);
    c.fillStyle = '#e9cfa0'; c.font = '700 15px system-ui, sans-serif';
    c.fillText('Weave. Tension. Glow.', VW / 2, 418);
  }
  c.restore();

  for (const b of computeButtons()) drawButton(c, b);
  // Sub-caption on Play button
  const pb = computeButtons().find((b) => b.id === 'playBtn');
  if (pb) {
    // Draw small Order Rush tagline inside Play button bottom? Keep clean; draw tiny hint below title column
  }
}

function drawPlay(c) {
  const isReveal = G.phase === 'reveal';
  const uvAmt = isReveal ? Math.min(1, Math.max(0, (G.revealT - 0.12) / 1.15)) : 0;

  c.drawImage(buildBackground(), 0, 0, VW, VH);
  if (uvAmt > 0) {
    // Blacklight studio dim wash
    const vg = c.createRadialGradient(L.board.cx, L.board.cy, L.board.r * 0.3, VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
    vg.addColorStop(0, `rgba(24,10,56,${0.48 * uvAmt})`); vg.addColorStop(1, `rgba(12,6,32,${0.72 * uvAmt})`);
    c.fillStyle = vg; c.fillRect(0, 0, VW, VH);
  }

  // Board shadow / UV aura
  c.save();
  const aura = c.createRadialGradient(L.board.cx, L.board.cy, L.board.r * 0.7, L.board.cx, L.board.cy, L.board.r * 1.38);
  if (uvAmt > 0.1) {
    aura.addColorStop(0, `rgba(150,80,255,${0.26 * uvAmt})`); aura.addColorStop(1, 'rgba(120,50,255,0)');
  } else {
    aura.addColorStop(0, 'rgba(0,0,0,0.45)'); aura.addColorStop(1, 'rgba(0,0,0,0)');
  }
  c.fillStyle = aura; c.beginPath(); c.arc(L.board.cx, L.board.cy, L.board.r * 1.4, 0, TAU); c.fill();
  c.restore();

  // UV lamp bar & soft radial light halo (no hard polygon edges)
  if (isReveal) {
    const lampY = 54;
    const lampW = Math.min(300, L.board.r * 1.3), lx = L.board.cx - lampW / 2;
    c.save();
    const aLamp = Math.min(1, uvAmt * 1.5);
    c.globalAlpha = aLamp;
    // Soft wide radial wash centered below tube
    c.save();
    c.translate(L.board.cx, lampY + 26);
    c.scale(1, 2.4);
    const cg = c.createRadialGradient(0, 0, 6, 0, 0, lampW * 0.92);
    cg.addColorStop(0, 'rgba(186,125,255,0.24)');
    cg.addColorStop(0.45, 'rgba(150,85,255,0.1)');
    cg.addColorStop(1, 'rgba(120,60,255,0)');
    c.fillStyle = cg; c.beginPath(); c.arc(0, 0, lampW * 0.92, 0, TAU); c.fill();
    c.restore();
    // Tight tube halo
    const hg = c.createRadialGradient(L.board.cx, lampY + 4, 2, L.board.cx, lampY + 4, lampW * 0.62);
    hg.addColorStop(0, 'rgba(226,196,255,0.55)'); hg.addColorStop(0.35, 'rgba(178,112,255,0.22)'); hg.addColorStop(1, 'rgba(150,80,255,0)');
    c.fillStyle = hg;
    c.save(); c.translate(L.board.cx, lampY + 4); c.scale(1, 0.28); c.translate(-L.board.cx, -(lampY + 4));
    c.fillRect(L.board.cx - lampW, lampY - lampW, lampW * 2, lampW * 2);
    c.restore();
    c.restore();
  }

  drawWoodDisc(c, L.board.cx, L.board.cy, L.board.r, uvAmt);
  const sheen = isReveal ? ((G.revealT * 0.42) % 1.6) : undefined;
  drawPartialBoard(c, G.pattern, G.seqPos, uvAmt, sheen);
  drawGuideAndPull(c);
  drawPegLabels(c, uvAmt, !isReveal);

  // Top bar
  drawTopBarCommon(c);
  for (const b of computeButtons()) {
    if (b.id === 'pauseBtn' || b.icon === 'music' || b.icon === 'sfx') drawButton(c, b);
  }

  if (!isReveal) {
    // HUD pills & bars
    for (const r of hudRects()) {
      if (r.id === 'nextPill') drawPill(c, r.x, r.y, r.w, r.h, 'Next Nail: #' + (G.targetPeg + 1), { fontSize: 17, color: '#ffd86b', border: '#ffd86b' });
      else if (r.id === 'comboPill') drawPill(c, r.x, r.y, r.w, r.h, 'Combo x' + G.combo, { fontSize: 15, color: G.combo >= 5 ? '#7ef3ff' : '#e6d6ff' });
      else if (r.id === 'progressBar') {
        const pct = G.seqPos / G.pattern.chords.length;
        const fw = r.w * pct;
        rrPath(c, r.x, r.y, r.w, r.h, 13); c.fillStyle = 'rgba(26,16,10,0.94)'; c.fill();
        c.save(); rrPath(c, r.x, r.y, r.w, r.h, 13); c.clip();
        const pg = c.createLinearGradient(r.x, 0, r.x + r.w, 0);
        pg.addColorStop(0, '#c97c1e'); pg.addColorStop(1, '#ffd65a');
        c.fillStyle = pg; c.fillRect(r.x, r.y, fw, r.h);
        c.restore();
        c.strokeStyle = 'rgba(240,192,95,0.5)'; c.lineWidth = 1.2; rrPath(c, r.x, r.y, r.w, r.h, 13); c.stroke();
        const txt = 'Thread ' + Math.floor(pct * 100) + '%' + (G.mode === 'cozy' ? '' : '  ·  TAUT ' + (G.seqPos ? Math.round((G.tautCount / G.seqPos) * 100) : 100) + '%');
        c.font = '800 13px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        // Two-pass clipped text: dark text over bright fill, light text over dark remainder
        c.save(); c.beginPath(); c.rect(r.x, r.y - 2, fw, r.h + 4); c.clip();
        c.fillStyle = '#2a1503'; c.fillText(txt, r.x + r.w / 2, r.y + r.h / 2 + 0.5);
        c.restore();
        c.save(); c.beginPath(); c.rect(r.x + fw, r.y - 2, r.w - fw, r.h + 4); c.clip();
        c.fillStyle = '#fff3d6'; c.fillText(txt, r.x + r.w / 2, r.y + r.h / 2 + 0.5);
        c.restore();
      }
      else if (r.id === 'tensionBar') {
        drawTensionBar(c, r);
        const tv = G.pulling ? G.tension : 0.75;
        const sweet = tv >= SWEET_MIN && tv <= SWEET_MAX;
        let msg, col;
        if (G.pulling && sweet) {
          msg = 'Release now for TAUT!'; col = Math.sin(G.time * 14) > 0 ? '#ffe96b' : '#ffd13b';
        } else if (G.pulling) {
          msg = tv < SWEET_MIN ? 'Pull gently into the gold zone' : 'Ease off — tension too high';
          col = '#8feaff';
        } else {
          msg = 'Tap glowing nail #' + (G.targetPeg + 1) + ' or press Space to weave';
          col = 'rgba(245,222,178,0.86)';
        }
        c.save();
        fitFont(c, msg, r.w + 60, 12.5, 800);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.shadowColor = G.pulling && sweet ? 'rgba(255,200,40,0.75)' : 'rgba(0,0,0,0.85)';
        c.shadowBlur = G.pulling && sweet ? 10 : 6;
        c.fillStyle = col;
        c.fillText(msg, r.x + r.w / 2, r.y + r.h + 15);
        c.restore();
      }
      else if (r.id === 'orderPill') { const sp = G.autoPalette ? 'Auto Palette' : SPOOLS[G.spoolColor].name; drawPill(c, r.x, r.y, r.w, r.h, L.isPortrait ? ('Order #' + (G.orderIdx + 1) + ' · ' + G.pattern.name) : ('Client: ' + G.pattern.client + '  ·  ' + sp), { fontSize: L.isPortrait ? 14 : 12.5 }); }
    }
    for (const b of computeButtons()) {
      if (b.id !== 'pauseBtn' && b.icon !== 'music' && b.icon !== 'sfx') drawButton(c, b);
    }
  } else {
    // REVEAL stars / title & rewards
    const ry = 100;
    c.save();
    if (G.mode === 'rush') {
      for (let s = 1; s <= 3; s++) {
        const sx = L.safeCX + (s - 2) * 60, sy = ry;
        const shown = G.starsShown >= s;
        const popT = Math.max(0, G.revealT - (0.65 + (s - 1) * 0.52));
        const sc = shown ? (popT < 0.25 ? 1 + Math.sin((popT / 0.25) * Math.PI) * 0.35 : 1) : 1;
        c.save(); c.translate(sx, sy); c.scale(sc, sc);
        starPath(c, 0, 0, 22);
        if (shown) {
          const sg = c.createRadialGradient(-6, -8, 2, 0, 0, 30);
          sg.addColorStop(0, '#fff7c2'); sg.addColorStop(0.5, '#ffd13b'); sg.addColorStop(1, '#d98214');
          c.shadowColor = 'rgba(255,210,70,0.75)'; c.shadowBlur = 18;
          c.fillStyle = sg; c.fill(); c.shadowBlur = 0;
          c.strokeStyle = '#fff3b0'; c.lineWidth = 1.8; c.stroke();
        } else {
          c.fillStyle = 'rgba(40,26,70,0.7)'; c.fill();
          c.strokeStyle = 'rgba(190,160,255,0.35)'; c.lineWidth = 1.6; c.stroke();
        }
        c.restore();
      }
    } else {
      c.font = 'italic 900 28px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = 'rgba(200,120,255,0.8)'; c.shadowBlur = 16;
      c.fillStyle = '#ffe4a3'; c.fillText('Cozy Masterpiece!', L.safeCX, ry); c.shadowBlur = 0;
    }
    // Reward banner above action buttons
    const by = G.mode === 'rush' ? VH - 90 : VH - 90;
    c.font = '800 17px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const rewardTxt = G.mode === 'rush' ? `UV Masterpiece!  +${G.earnedCoins} Coins   ·   TAUT ${Math.round(G.tautRatioFinal * 100)}%` : `Saved to String Gallery!  +${G.earnedCoins} Coins`;
    const tw = Math.min(L.safeW - 24, c.measureText(rewardTxt).width + 36);
    rrPath(c, L.safeCX - tw / 2, by - 14, tw, 28, 14); c.fillStyle = 'rgba(20,10,42,0.85)'; c.fill();
    c.strokeStyle = 'rgba(206,164,255,0.55)'; c.lineWidth = 1.3; c.stroke();
    c.fillStyle = '#ffe08a'; c.fillText(rewardTxt, L.safeCX, by + 0.5);
    c.restore();
    for (const b of computeButtons()) {
      if (b.id !== 'pauseBtn' && b.icon !== 'music' && b.icon !== 'sfx') drawButton(c, b);
    }
  }

  drawParticlesAndPopups(c, uvAmt > 0.5);

  if (G.toast && G.toastT > 0) {
    c.save();
    const alpha = Math.min(1, G.toastT * 2);
    c.globalAlpha = alpha;
    c.font = '800 15px system-ui, sans-serif';
    const tw = Math.min(L.safeW - 32, c.measureText(G.toast).width + 36);
    const ty = L.board.cy - L.board.r * 0.08 - 16;
    rrPath(c, L.safeCX - tw / 2, ty, tw, 32, 16); c.fillStyle = 'rgba(24,12,36,0.94)'; c.fill();
    c.strokeStyle = '#ffd86b'; c.lineWidth = 1.6; c.stroke();
    fitFont(c, G.toast, tw - 20, 15, 800);
    c.fillStyle = '#ffe9a8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(G.toast, L.safeCX, ty + 16.5);
    c.restore();
  }
}

function drawGridScreen(c, isGallery) {
  c.drawImage(buildBackground(), 0, 0, VW, VH);
  c.save();
  // Header title & stars/coins
  const headerText = isGallery ? 'String Gallery' : 'Cozy Thread — Pick Any Design';
  c.font = '900 24px Georgia, serif'; c.fillStyle = '#ffe3a8'; c.textAlign = 'center'; c.textBaseline = 'middle';
  fitFont(c, headerText, L.isPortrait ? VW - 40 : L.safeW - 340, L.isPortrait ? 23 : 25, 900, 'Georgia, serif');
  c.fillText(headerText, L.safeCX, L.isPortrait ? 70 : 28);
  const st = isGallery ? `Unlocked ${SAVE.unlocked.filter(Boolean).length}/12    ★ ${totalStars()}    Coins ${G.coins}` : 'All 12 patterns open · No timer · Relax & weave';
  c.font = '700 13px system-ui, sans-serif'; c.fillStyle = '#f0d3a0';
  c.fillText(st, L.safeCX, L.isPortrait ? 98 : 60);
  c.restore();

  const btns = computeButtons();
  for (const b of btns) {
    if (b.kind === 'galleryCard' || b.kind === 'patternCard') {
      const idx = b.cardIdx, pat = PATTERNS[idx];
      const locked = isGallery && !SAVE.unlocked[idx];
      c.save();
      rrPath(c, b.x, b.y, b.w, b.h, 14);
      c.fillStyle = locked ? 'rgba(28,20,16,0.88)' : 'rgba(58,36,22,0.92)'; c.fill();
      c.strokeStyle = locked ? 'rgba(180,145,95,0.22)' : 'rgba(242,194,105,0.55)'; c.lineWidth = locked ? 1.2 : 1.8; c.stroke();
      const thumbSize = Math.min(b.w - 14, b.h - 40);
      const tx = b.x + (b.w - thumbSize) / 2, ty = b.y + 7;
      c.save();
      if (locked) c.globalAlpha = 0.22;
      c.drawImage(getThumb(idx, isGallery && !locked), tx, ty, thumbSize, thumbSize);
      c.restore();
      if (locked) {
        // Lock badge
        const lx = b.x + b.w / 2, ly = ty + thumbSize / 2;
        c.strokeStyle = '#d9b878'; c.lineWidth = 3.5;
        c.beginPath(); c.arc(lx, ly - 5, 8, Math.PI, 0); c.stroke();
        rrPath(c, lx - 11, ly - 5, 22, 18, 4); c.fillStyle = '#c89d52'; c.fill();
      }
      const labelY = ty + thumbSize + (b.h - thumbSize - 14) * 0.36;
      fitFont(c, pat.name, b.w - 10, L.isPortrait ? 11.5 : 13, 800);
      c.fillStyle = locked ? 'rgba(226,204,168,0.55)' : '#ffe6b5';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(pat.name, b.x + b.w / 2, labelY);
      // Stars or status row
      if (!L.isPortrait && b.h - thumbSize > 48) {
        if (isGallery) {
          for (let s = 0; s < 3; s++) {
            starPath(c, b.x + b.w / 2 + (s - 1) * 18, labelY + 17, 7);
            c.fillStyle = SAVE.orderStars[idx] > s ? '#ffd24d' : 'rgba(255,255,255,0.14)'; c.fill();
          }
        } else {
          c.font = '600 11px system-ui, sans-serif'; c.fillStyle = '#d8c2a0';
          c.fillText('Design #' + (idx + 1), b.x + b.w / 2, labelY + 16);
        }
      }
      c.restore();
    } else drawButton(c, b);
  }

  if (isGallery && G.galleryDetail >= 0) {
    const idx = G.galleryDetail, pat = PATTERNS[idx];
    c.save();
    c.fillStyle = 'rgba(14,8,28,0.93)'; c.fillRect(0, 0, VW, VH);
    const r = L.isPortrait ? Math.min(VW * 0.37, VH * 0.24) : Math.min(VW * 0.22, VH * 0.29);
    const cy = L.isPortrait ? VH * 0.39 : VH * 0.48;
    renderStringArtBoard(c, pat, VW / 2, cy, r, { uv: true });
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 28px Georgia, serif'; c.fillStyle = '#ffe6ad';
    c.shadowColor = 'rgba(170,100,255,0.7)'; c.shadowBlur = 14;
    c.fillText(pat.name, VW / 2, cy - r - 44);
    c.shadowBlur = 0;
    c.font = '700 15px system-ui, sans-serif'; c.fillStyle = '#e3ccff';
    const starsStr = G.mode === 'rush' || SAVE.orderStars[idx] > 0 ? '  ·  Stars ' + SAVE.orderStars[idx] + '/3' : '';
    c.fillText('Client: ' + pat.client + starsStr, VW / 2, cy - r - 18);
    c.restore();
    for (const b of btns) {
      if (b.id === 'galleryReplayBtn' || b.id === 'galleryCloseBtn') drawButton(c, b);
    }
  }
}

function drawPauseOverlays(c) {
  if (G.blurPaused) {
    c.save();
    c.fillStyle = 'rgba(16,9,28,0.78)'; c.fillRect(0, 0, VW, VH);
    const pw = Math.min(460, VW - 32), ph = 168, px = (VW - pw) / 2, py = VH / 2 - ph / 2;
    rrPath(c, px, py, pw, ph, 22); c.fillStyle = 'rgba(42,25,18,0.96)'; c.fill();
    c.strokeStyle = '#ffd86b'; c.lineWidth = 2.2; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    fitFont(c, 'Paused — Tap to Continue', pw - 32, 25, 900);
    c.fillStyle = '#ffe6ad'; c.fillText('Paused — Tap to Continue', VW / 2, py + 64);
    c.font = '600 15px system-ui, sans-serif'; c.fillStyle = '#dfc7a2';
    c.fillText('Tap anywhere or press Space to resume', VW / 2, py + 112);
    c.restore();
    return;
  }
  if (G.userPaused || G.gmPaused) {
    c.save();
    c.fillStyle = 'rgba(14,8,24,0.76)'; c.fillRect(0, 0, VW, VH);
    const pw = Math.min(340, VW - 36), ph = 356, px = (VW - pw) / 2, py = Math.max(52, VH / 2 - 178);
    rrPath(c, px, py, pw, ph, 22); c.fillStyle = 'rgba(46,29,20,0.97)'; c.fill();
    c.strokeStyle = '#ffd86b'; c.lineWidth = 2.2; c.stroke();
    c.font = '900 28px Georgia, serif'; c.fillStyle = '#ffe5ab';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Paused', VW / 2, py + 36);
    c.restore();
    for (const b of computeButtons()) drawButton(c, b);
  }
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  computeLayout();
  if (G.screen === 'menu') {
    ctx.drawImage(buildBackground(), 0, 0, VW, VH);
    drawMenu(ctx);
  } else if (G.screen === 'play') {
    drawPlay(ctx);
  } else if (G.screen === 'gallery') {
    drawGridScreen(ctx, true);
  } else if (G.screen === 'cozy') {
    drawGridScreen(ctx, false);
  }
  drawPauseOverlays(ctx);
}

// ---------------- Boot ----------------
resize();
render();
let lastRaf = performance.now();
function rafLoop(now) {
  const dt = Math.min(0.06, Math.max(0, (now - lastRaf) / 1000));
  lastRaf = now;
  if (!G.manualStep) {
    stepLogic(dt);
    render();
  }
  requestAnimationFrame(rafLoop);
}
requestAnimationFrame(rafLoop);

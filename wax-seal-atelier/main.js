// Wax Seal Atelier — Procedural Canvas 2D Art Library (no external assets)
'use strict';

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgba(hex, a) {
  const c = hexToRgb(hex);
  return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')';
}
function mixHex(h1, h2, t) {
  const a = hexToRgb(h1), b = hexToRgb(h2);
  const m = (x, y) => Math.round(x + (y - x) * t);
  return '#' + [m(a.r, b.r), m(a.g, b.g), m(a.b, b.b)].map((v) => v.toString(16).padStart(2, '0')).join('');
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
function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  if (typeof ctx.beginPath === 'function') ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

const WAXES = [
  { id: 'ruby', name: 'Ruby', base: '#ad192d', light: '#f25b6c', dark: '#5e0a17', deep: '#2b030a', spec: '#ffd0d6', rim: '#d93449' },
  { id: 'gold', name: 'Gold', base: '#d59620', light: '#ffe382', dark: '#7d4c09', deep: '#3a2102', spec: '#fff7d6', rim: '#f2b93b' },
  { id: 'emerald', name: 'Emerald', base: '#137d55', light: '#55dba0', dark: '#05422b', deep: '#022116', spec: '#d4ffe9', rim: '#28ab75' },
  { id: 'sapphire', name: 'Sapphire', base: '#2059b5', light: '#6dabff', dark: '#0b285c', deep: '#041330', spec: '#dcebff', rim: '#3f82e0' },
  { id: 'amethyst', name: 'Amethyst', base: '#7831a6', light: '#c07ef2', dark: '#3a1156', deep: '#1b0529', spec: '#f4deff', rim: '#a154d6' },
  { id: 'pearl', name: 'Pearl', base: '#e6d9c2', light: '#fffdf5', dark: '#9d8e75', deep: '#544836', spec: '#ffffff', rim: '#f3e9d6' },
  { id: 'blush', name: 'Blush', base: '#d96581', light: '#ffa9bf', dark: '#7c2642', deep: '#3f0e20', spec: '#ffe6ee', rim: '#ee87a1' },
  { id: 'onyx', name: 'Onyx', base: '#302c38', light: '#7d748f', dark: '#131018', deep: '#07050b', spec: '#e5dfff', rim: '#514a61' }
];

const ENVELOPES = [
  { name: 'Cream Parchment', short: 'Cream', color: '#efdcbc', light: '#fbf0da', dark: '#c5ab80', ink: '#7d5d37' },
  { name: 'Dusty Rose', short: 'Rose', color: '#e4b0b8', light: '#f8d9de', dark: '#b07883', ink: '#6c313d' },
  { name: 'Forest Green', short: 'Forest', color: '#2c5c4a', light: '#4a826f', dark: '#153529', ink: '#e2cf9e' },
  { name: 'Navy Blue', short: 'Navy', color: '#293f6d', light: '#4b6aa3', dark: '#12213d', ink: '#e2cf9e' },
  { name: 'Burgundy', short: 'Wine', color: '#6f1c2c', light: '#983449', dark: '#3c0a15', ink: '#e2cf9e' },
  { name: 'Charcoal', short: 'Slate', color: '#28242e', light: '#484154', dark: '#121017', ink: '#e2cf9e' }
];

const DESIGNS = [
  { id: 'star', name: 'Star of 2027', short: 'Star' },
  { id: 'snowflake', name: 'Snowflake', short: 'Frost' },
  { id: 'heart', name: 'Cupid Heart', short: 'Heart' },
  { id: 'rose', name: 'Velvet Rose', short: 'Rose' },
  { id: 'crown', name: 'Royal Crown', short: 'Crown' },
  { id: 'clover', name: 'Four-Leaf', short: 'Clover' },
  { id: 'moon', name: 'Moon & Star', short: 'Moon' },
  { id: 'butterfly', name: 'Butterfly', short: 'Flutter' },
  { id: 'sun', name: 'Sunburst', short: 'Sun' },
  { id: 'owl', name: 'Wise Owl', short: 'Owl' },
  { id: 'key', name: 'Vintage Key', short: 'Key' },
  { id: 'knot', name: 'Lucky Knot', short: 'Knot' }
];

let EMBLEM_OPS = null;
function starPolygon(p, cx, cy, spikes, outerR, innerR, rot) {
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (rot || -Math.PI / 2) + (i * Math.PI) / spikes;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
  }
  p.closePath();
}
function getEmblemOps(designIdx) {
  if (EMBLEM_OPS) return EMBLEM_OPS;
  EMBLEM_OPS = [];
  // 0 Star of 2027
  {
    const p = new Path2D(); starPolygon(p, 0, 0.04, 5, 0.72, 0.30, -Math.PI / 2);
    const s = new Path2D(); starPolygon(s, 0.52, -0.50, 4, 0.21, 0.065, -Math.PI / 2);
    const d = new Path2D(); d.arc(-0.50, 0.44, 0.065, 0, Math.PI * 2);
    EMBLEM_OPS.push([{ p, f: 1 }, { p: s, f: 1 }, { p: d, f: 1 }]);
  }
  // 1 Snowflake
  {
    const ops = [];
    const hex = new Path2D();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      const x = Math.cos(a) * 0.20, y = Math.sin(a) * 0.20;
      if (i === 0) hex.moveTo(x, y); else hex.lineTo(x, y);
    }
    hex.closePath();
    ops.push({ p: hex, s: 1, lw: 0.06 });
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      const dx = Math.cos(a), dy = Math.sin(a);
      const p = new Path2D();
      p.moveTo(dx * 0.12, dy * 0.12); p.lineTo(dx * 0.80, dy * 0.80);
      const bx = dx * 0.48, by = dy * 0.48;
      for (const side of [-1, 1]) {
        const ba = a + side * 0.72;
        p.moveTo(bx, by); p.lineTo(bx + Math.cos(ba) * 0.26, by + Math.sin(ba) * 0.26);
      }
      ops.push({ p, s: 1, lw: 0.082 });
    }
    const dot = new Path2D(); dot.arc(0, 0, 0.09, 0, Math.PI * 2);
    ops.push({ p: dot, f: 1 });
    EMBLEM_OPS.push(ops);
  }
  // 2 Cupid Heart with laurel wings
  {
    const h = new Path2D();
    h.moveTo(0, 0.58);
    h.bezierCurveTo(-0.78, 0.14, -0.74, -0.52, -0.30, -0.54);
    h.bezierCurveTo(-0.10, -0.55, -0.01, -0.42, 0, -0.34);
    h.bezierCurveTo(0.01, -0.42, 0.10, -0.55, 0.30, -0.54);
    h.bezierCurveTo(0.74, -0.52, 0.78, 0.14, 0, 0.58);
    h.closePath();
    const w = new Path2D();
    for (const s of [-1, 1]) {
      w.moveTo(s * 0.22, 0.66);
      w.quadraticCurveTo(s * 0.62, 0.60, s * 0.80, 0.24);
      w.moveTo(s * 0.42, 0.56); w.lineTo(s * 0.56, 0.68);
      w.moveTo(s * 0.58, 0.45); w.lineTo(s * 0.74, 0.52);
    }
    const spark = new Path2D(); starPolygon(spark, 0, -0.72, 4, 0.13, 0.04, -Math.PI / 2);
    EMBLEM_OPS.push([{ p: h, f: 1 }, { p: w, s: 1, lw: 0.06 }, { p: spark, f: 1 }]);
  }
  // 3 Rose
  {
    const pet = new Path2D();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const cx = Math.cos(a) * 0.33, cy = Math.sin(a) * 0.33;
      pet.moveTo(cx + 0.29, cy); pet.arc(cx, cy, 0.29, 0, Math.PI * 2);
    }
    const inner = new Path2D();
    inner.arc(0, 0, 0.36, 0.3, Math.PI * 1.65);
    inner.moveTo(Math.cos(2.4) * 0.23, Math.sin(2.4) * 0.23);
    inner.arc(0, 0, 0.23, 2.4, 2.4 + Math.PI * 1.5);
    inner.moveTo(0.11, 0); inner.arc(0, 0, 0.11, 0, Math.PI * 1.6);
    const leaves = new Path2D();
    leaves.moveTo(-0.12, 0.62); leaves.quadraticCurveTo(-0.55, 0.58, -0.58, 0.28); leaves.quadraticCurveTo(-0.30, 0.30, -0.12, 0.62);
    leaves.moveTo(0.12, 0.62); leaves.quadraticCurveTo(0.55, 0.58, 0.58, 0.28); leaves.quadraticCurveTo(0.30, 0.30, 0.12, 0.62);
    EMBLEM_OPS.push([{ p: pet, s: 1, lw: 0.07 }, { p: inner, s: 1, lw: 0.075 }, { p: leaves, f: 1 }]);
  }
  // 4 Crown
  {
    const shape = new Path2D();
    shape.moveTo(-0.66, 0.30); shape.lineTo(-0.78, -0.40); shape.lineTo(-0.36, -0.06);
    shape.lineTo(0, -0.64); shape.lineTo(0.36, -0.06); shape.lineTo(0.78, -0.40);
    shape.lineTo(0.66, 0.30); shape.closePath();
    const band = new Path2D(); roundRectPath(band, -0.67, 0.35, 1.34, 0.23, 0.07);
    const tips = new Path2D();
    for (const [x, y] of [[-0.78, -0.44], [0, -0.69], [0.78, -0.44], [-0.36, -0.09], [0.36, -0.09]]) {
      tips.moveTo(x + 0.095, y); tips.arc(x, y, 0.095, 0, Math.PI * 2);
    }
    const gem = new Path2D();
    gem.moveTo(0, -0.04); gem.lineTo(0.14, 0.12); gem.lineTo(0, 0.27); gem.lineTo(-0.14, 0.12); gem.closePath();
    EMBLEM_OPS.push([{ p: shape, f: 1 }, { p: band, f: 1 }, { p: tips, f: 1 }, { p: gem, f: 1 }]);
  }
  // 5 Four-Leaf Clover
  {
    const leaves = new Path2D();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      const cx = Math.cos(a) * 0.30, cy = Math.sin(a) * 0.30;
      leaves.moveTo(cx + 0.31, cy); leaves.arc(cx, cy, 0.31, 0, Math.PI * 2);
    }
    const stem = new Path2D();
    stem.moveTo(0.05, 0.28); stem.quadraticCurveTo(0.24, 0.60, 0.50, 0.76);
    const veins = new Path2D();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      veins.moveTo(Math.cos(a) * 0.14, Math.sin(a) * 0.14);
      veins.lineTo(Math.cos(a) * 0.42, Math.sin(a) * 0.42);
    }
    EMBLEM_OPS.push([{ p: leaves, f: 1 }, { p: stem, s: 1, lw: 0.11 }, { p: veins, s: 1, lw: 0.035 }]);
  }
  // 6 Moon & Star
  {
    const m = new Path2D();
    m.arc(-0.10, 0.04, 0.66, 0, Math.PI * 2, false);
    m.arc(0.20, -0.10, 0.56, 0, Math.PI * 2, true);
    const st = new Path2D(); starPolygon(st, 0.42, -0.36, 4, 0.28, 0.085, -Math.PI / 2);
    const d1 = new Path2D(); d1.arc(0.50, 0.18, 0.075, 0, Math.PI * 2);
    const d2 = new Path2D(); d2.arc(0.26, 0.46, 0.055, 0, Math.PI * 2);
    EMBLEM_OPS.push([{ p: m, f: 1 }, { p: st, f: 1 }, { p: d1, f: 1 }, { p: d2, f: 1 }]);
  }
  // 7 Butterfly
  {
    const wings = new Path2D();
    for (const s of [-1, 1]) {
      wings.moveTo(s * 0.05, -0.08);
      wings.bezierCurveTo(s * 0.42, -0.85, s * 0.92, -0.62, s * 0.80, -0.16);
      wings.bezierCurveTo(s * 0.74, 0.08, s * 0.42, 0.12, s * 0.06, 0.06);
      wings.closePath();
      wings.moveTo(s * 0.06, 0.12);
      wings.bezierCurveTo(s * 0.56, 0.08, s * 0.70, 0.52, s * 0.42, 0.64);
      wings.bezierCurveTo(s * 0.20, 0.74, s * 0.08, 0.48, s * 0.05, 0.26);
      wings.closePath();
    }
    const shape = new Path2D(); shape.ellipse(0, 0.05, 0.075, 0.44, 0, 0, Math.PI * 2);
    const head = new Path2D(); head.arc(0, -0.43, 0.095, 0, Math.PI * 2);
    const ant = new Path2D();
    for (const s of [-1, 1]) {
      ant.moveTo(s * 0.03, -0.48); ant.quadraticCurveTo(s * 0.20, -0.76, s * 0.32, -0.68);
    }
    const deco = new Path2D();
    for (const s of [-1, 1]) { deco.moveTo(s * 0.48 + 0.09, -0.28); deco.arc(s * 0.48, -0.28, 0.09, 0, Math.PI * 2); }
    EMBLEM_OPS.push([{ p: wings, f: 1 }, { p: shape, f: 1 }, { p: head, f: 1 }, { p: ant, s: 1, lw: 0.05 }, { p: deco, s: 1, lw: 0.04 }]);
  }
  // 8 Sunburst
  {
    const core = new Path2D(); core.arc(0, 0, 0.34, 0, Math.PI * 2);
    const ring = new Path2D(); ring.arc(0, 0, 0.24, 0, Math.PI * 2);
    const rays = new Path2D();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const rOut = i % 2 === 0 ? 0.80 : 0.62;
      const a0 = a - 0.11, a1 = a + 0.11;
      rays.moveTo(Math.cos(a0) * 0.42, Math.sin(a0) * 0.42);
      rays.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
      rays.lineTo(Math.cos(a1) * 0.42, Math.sin(a1) * 0.42);
      rays.closePath();
    }
    EMBLEM_OPS.push([{ p: rays, f: 1 }, { p: core, f: 1 }, { p: ring, s: 1, lw: 0.045 }]);
  }
  // 9 Wise Owl
  {
    const shape = new Path2D();
    shape.moveTo(-0.44, -0.48); shape.lineTo(-0.34, -0.72); shape.lineTo(-0.14, -0.56);
    shape.quadraticCurveTo(0, -0.60, 0.14, -0.56);
    shape.lineTo(0.34, -0.72); shape.lineTo(0.44, -0.48);
    shape.bezierCurveTo(0.66, -0.18, 0.62, 0.54, 0, 0.68);
    shape.bezierCurveTo(-0.62, 0.54, -0.66, -0.18, -0.44, -0.48);
    shape.closePath();
    const eyes = new Path2D();
    for (const s of [-1, 1]) { eyes.moveTo(s * 0.21 + 0.20, -0.20); eyes.arc(s * 0.21, -0.20, 0.20, 0, Math.PI * 2); }
    const pupils = new Path2D();
    for (const s of [-1, 1]) { pupils.moveTo(s * 0.20 + 0.09, -0.20); pupils.arc(s * 0.20, -0.20, 0.09, 0, Math.PI * 2); }
    const beak = new Path2D(); beak.moveTo(-0.09, -0.02); beak.lineTo(0.09, -0.02); beak.lineTo(0, 0.15); beak.closePath();
    const belly = new Path2D();
    for (let row = 0; row < 2; row++) {
      const y = 0.26 + row * 0.18, span = row === 0 ? 0.30 : 0.20;
      belly.moveTo(-span, y); belly.quadraticCurveTo(0, y + 0.16, span, y);
    }
    EMBLEM_OPS.push([{ p: shape, f: 1 }, { p: eyes, s: 1, lw: 0.065 }, { p: pupils, f: 1 }, { p: beak, f: 1 }, { p: belly, s: 1, lw: 0.05 }]);
  }
  // 10 Vintage Key
  {
    const bow = new Path2D();
    bow.arc(-0.38, -0.38, 0.28, 0, Math.PI * 2, false);
    bow.arc(-0.38, -0.38, 0.13, 0, Math.PI * 2, true);
    const knobs = new Path2D();
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + i * (Math.PI / 2) + Math.PI / 4;
      const x = -0.38 + Math.cos(a) * 0.28, y = -0.38 + Math.sin(a) * 0.28;
      knobs.moveTo(x + 0.08, y); knobs.arc(x, y, 0.08, 0, Math.PI * 2);
    }
    const shaft = new Path2D();
    shaft.moveTo(-0.20, -0.20); shaft.lineTo(0.48, 0.48);
    const collar = new Path2D(); roundRectPath(collar, -0.22, -0.08, 0.20, 0.16, 0.03);
    const teeth = new Path2D();
    teeth.moveTo(0.30, 0.48); teeth.lineTo(0.44, 0.34); teeth.lineTo(0.54, 0.44); teeth.lineTo(0.40, 0.58); teeth.closePath();
    teeth.moveTo(0.44, 0.62); teeth.lineTo(0.58, 0.48); teeth.lineTo(0.68, 0.58); teeth.lineTo(0.54, 0.72); teeth.closePath();
    EMBLEM_OPS.push([{ p: bow, f: 1 }, { p: knobs, f: 1 }, { p: shaft, s: 1, lw: 0.12 }, { p: collar, f: 1 }, { p: teeth, f: 1 }]);
  }
  // 11 Lucky Knot (interlaced endless diamond)
  {
    const p1 = new Path2D();
    const D = 0.66, d = 0.30;
    p1.moveTo(0, -D); p1.lineTo(D, 0); p1.lineTo(0, D); p1.lineTo(-D, 0); p1.closePath();
    p1.moveTo(0, -d); p1.lineTo(d, 0); p1.lineTo(0, d); p1.lineTo(-d, 0); p1.closePath();
    const loops = new Path2D();
    for (const [cx, cy] of [[0, -0.50], [0.50, 0], [0, 0.50], [-0.50, 0]]) {
      loops.moveTo(cx + 0.14, cy); loops.arc(cx, cy, 0.14, 0, Math.PI * 2);
    }
    const cross = new Path2D();
    cross.moveTo(-0.50, 0); cross.lineTo(0.50, 0); cross.moveTo(0, -0.50); cross.lineTo(0, 0.50);
    EMBLEM_OPS.push([{ p: p1, s: 1, lw: 0.13 }, { p: loops, s: 1, lw: 0.09 }, { p: cross, s: 1, lw: 0.10 }]);
  }
  return EMBLEM_OPS;
}

function traceLobed(ctx, cx, cy, r, seed, petalAmp) {
  const N = 72;
  const ph1 = (seed % 7) * 0.9 + 0.4, ph2 = (seed % 5) * 1.3 + 0.7;
  ctx.beginPath();
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const wob = 0.020 * Math.sin(a * 3 + ph1) + 0.015 * Math.cos(a * 5 + ph2);
    const petal = (petalAmp || 0.05) * (0.5 + 0.5 * Math.cos(a * 14 + ph1));
    const rr = r * (1 + wob + petal);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawEmblemPass(ctx, designIdx, s, mode, colorOrGrad, lwMul) {
  const ops = getEmblemOps(designIdx)[designIdx] || getEmblemOps(designIdx)[0];
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const op of ops) {
    if (op.f) {
      ctx.fillStyle = colorOrGrad;
      ctx.fill(op.p);
    }
    if (op.s) {
      ctx.strokeStyle = colorOrGrad;
      ctx.lineWidth = op.lw * (lwMul || 1);
      ctx.stroke(op.p);
    }
  }
}

function makeReliefGradient(ctx, s, waxIdx, gilded) {
  const g = ctx.createLinearGradient(-s * 0.8, -s * 0.9, s * 0.8, s * 0.95);
  const gold = waxIdx === 1 || gilded;
  if (waxIdx === 5) {
    // Pearl wax -> warm rose-gold relief
    g.addColorStop(0, '#fff8ec'); g.addColorStop(0.28, '#efd0a8'); g.addColorStop(0.52, '#b88450'); g.addColorStop(0.78, '#f7e2c2'); g.addColorStop(1, '#9c6a38');
  } else if (waxIdx === 1 || gilded) {
    g.addColorStop(0, '#fffbe0'); g.addColorStop(0.26, '#ffe38c'); g.addColorStop(0.52, '#c8871b'); g.addColorStop(0.76, '#fff0b0'); g.addColorStop(1, '#94580b');
  } else {
    // Rich satin metallic-gold embossed crest with tint of wax
    g.addColorStop(0, '#fff4cc'); g.addColorStop(0.25, '#f3cd6c'); g.addColorStop(0.50, '#b97d20'); g.addColorStop(0.74, '#ffe596'); g.addColorStop(1, '#87530d');
  }
  return g;
}

// Main wax seal renderer used in game, album, icons and posters
function drawSealRelief(ctx, cx, cy, r, waxIdx, designIdx, opts) {
  opts = opts || {};
  const wax = WAXES[waxIdx] || WAXES[0];
  const seed = opts.seed === undefined ? (waxIdx * 17 + designIdx * 31 + 3) : opts.seed;
  const petalAmp = opts.petalAmp === undefined ? 0.055 : opts.petalAmp;
  ctx.save();
  // Layered soft drop shadow without shadowBlur
  traceLobed(ctx, cx + r * 0.03, cy + r * 0.10, r * 1.04, seed, petalAmp);
  ctx.fillStyle = 'rgba(15,6,2,0.22)'; ctx.fill();
  traceLobed(ctx, cx + r * 0.015, cy + r * 0.065, r * 1.01, seed, petalAmp);
  ctx.fillStyle = 'rgba(15,6,2,0.30)'; ctx.fill();

  // Outer poured wax body
  traceLobed(ctx, cx, cy, r, seed, petalAmp);
  const bodyG = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.38, r * 0.08, cx, cy, r * 1.22);
  bodyG.addColorStop(0, wax.light);
  bodyG.addColorStop(0.42, wax.base);
  bodyG.addColorStop(0.85, mixHex(wax.base, wax.dark, 0.55));
  bodyG.addColorStop(1, wax.dark);
  ctx.fillStyle = bodyG; ctx.fill();

  // Rim glossy crescent & bottom bevel
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.925, Math.PI * 0.98, Math.PI * 1.88);
  ctx.strokeStyle = rgba(wax.spec, 0.42); ctx.lineWidth = r * 0.045; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.935, -Math.PI * 0.05, Math.PI * 0.88);
  ctx.strokeStyle = rgba(wax.deep, 0.36); ctx.lineWidth = r * 0.04; ctx.stroke();
  ctx.restore();

  // Inner recessed stamp field
  const inR = r * 0.76;
  ctx.beginPath(); ctx.arc(cx, cy, inR, 0, Math.PI * 2);
  const inG = ctx.createRadialGradient(cx + r * 0.18, cy + r * 0.22, r * 0.05, cx, cy, inR);
  inG.addColorStop(0, mixHex(wax.base, wax.light, 0.18));
  inG.addColorStop(0.72, wax.base);
  inG.addColorStop(1, mixHex(wax.dark, wax.base, 0.35));
  ctx.fillStyle = inG; ctx.fill();
  // Bevel inner ring: top-left dark inner shadow, bottom-right bright lip
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy, inR, Math.PI * 0.95, Math.PI * 1.98);
  ctx.strokeStyle = rgba(wax.deep, 0.52); ctx.lineWidth = r * 0.042; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, inR - r * 0.012, -Math.PI * 0.06, Math.PI * 0.92);
  ctx.strokeStyle = rgba(wax.light, 0.55); ctx.lineWidth = r * 0.032; ctx.stroke();

  // 3D metallic relief emblem: 4 passes (drop shadow, dark engraving rim, bright bevel, metallic face)
  const es = r * 0.46;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineWidth = 0.1;
  ctx.save(); ctx.translate(r * 0.026, r * 0.034); ctx.scale(es, es); drawEmblemPass(ctx, designIdx, es, 's', rgba(wax.deep, 0.72), 1.18); ctx.restore();
  ctx.save(); ctx.translate(r * 0.016, r * 0.022); ctx.scale(es, es); drawEmblemPass(ctx, designIdx, es, 's', rgba(wax.deep, 0.85), 1.06); ctx.restore();
  ctx.save(); ctx.translate(-r * 0.016, -r * 0.020); ctx.scale(es, es); drawEmblemPass(ctx, designIdx, es, 's', rgba(wax.spec, 0.78), 1.05); ctx.restore();
  ctx.save(); ctx.scale(es, es); drawEmblemPass(ctx, designIdx, es, 'm', makeReliefGradient(ctx, 1, waxIdx, !!opts.gilded), 1.0); ctx.restore();
  ctx.restore();

  // Optional gold dust flecks (endless / special orders)
  if (opts.goldDust) {
    const rnd = mulberry32(seed * 13 + 7);
    ctx.fillStyle = 'rgba(255,228,140,0.78)';
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2, rr = r * (0.30 + rnd() * 0.62);
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, r * (0.008 + rnd() * 0.012), 0, Math.PI * 2); ctx.fill();
    }
  }

  // Diagonal metallic shine sweep
  if (typeof opts.shine === 'number') {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2); ctx.clip();
    const sx = cx + opts.shine * r * 2.6;
    ctx.translate(sx, cy); ctx.rotate(-0.58);
    const sg = ctx.createLinearGradient(-r * 0.36, 0, r * 0.36, 0);
    sg.addColorStop(0, 'rgba(255,252,235,0)');
    sg.addColorStop(0.42, 'rgba(255,248,215,0.30)');
    sg.addColorStop(0.5, 'rgba(255,255,245,0.62)');
    sg.addColorStop(0.58, 'rgba(255,248,215,0.30)');
    sg.addColorStop(1, 'rgba(255,252,235,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-r * 0.36, -r * 1.8, r * 0.72, r * 3.6);
    ctx.restore();
  }
  ctx.restore();
}

// Flat crisp emblem icon for order cards and stamp choice buttons
function drawEmblemIcon(ctx, cx, cy, r, designIdx, color) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(r, r);
  drawEmblemPass(ctx, designIdx, r, 'i', color || '#f6d07b', 1.12);
  ctx.restore();
}

let PAPER_PATTERN = null;
function getPaperPattern(ctx) {
  if (PAPER_PATTERN) return PAPER_PATTERN;
  const c = document.createElement('canvas'); c.width = 96; c.height = 96;
  const g = c.getContext('2d');
  const rnd = mulberry32(90210);
  for (let i = 0; i < 2200; i++) {
    const v = rnd() > 0.5 ? 255 : 60;
    g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',' + (0.06 + rnd() * 0.12) + ')';
    g.fillRect(rnd() * 96, rnd() * 96, 1 + rnd() * 1.4, 1);
  }
  PAPER_PATTERN = ctx.createPattern(c, 'repeat');
  return PAPER_PATTERN;
}

function drawEnvelope(ctx, cx, cy, w, h, envIdx) {
  const env = ENVELOPES[envIdx] || ENVELOPES[0];
  const x = cx - w / 2, y = cy - h / 2;
  ctx.save();
  // Soft shadow on velvet
  roundRectPath(ctx, x - 8, y + h * 0.045, w + 16, h + 6, 14);
  ctx.fillStyle = 'rgba(12,3,5,0.26)'; ctx.fill();
  roundRectPath(ctx, x - 2, y + h * 0.022, w + 4, h, 12);
  ctx.fillStyle = 'rgba(12,3,5,0.30)'; ctx.fill();

  // Body card
  roundRectPath(ctx, x, y, w, h, 11);
  const bg = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  bg.addColorStop(0, env.light); bg.addColorStop(0.55, env.color); bg.addColorStop(1, mixHex(env.color, env.dark, 0.35));
  ctx.fillStyle = bg; ctx.fill();
  ctx.save(); roundRectPath(ctx, x, y, w, h, 11); ctx.clip();
  ctx.globalAlpha = 0.42; ctx.fillStyle = getPaperPattern(ctx); ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;

  // Bottom & side inner flap creases
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = rgba(env.dark, 0.45);
  ctx.beginPath(); ctx.moveTo(x + 4, y + h - 4); ctx.lineTo(cx, cy - h * 0.06); ctx.lineTo(x + w - 4, y + h - 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.moveTo(x + 4, y + h - 6); ctx.lineTo(cx, cy - h * 0.06 - 2); ctx.lineTo(x + w - 4, y + h - 6); ctx.stroke();

  // Lower calligraphy flourishes (decorative, left & right of seal area)
  ctx.strokeStyle = rgba(env.ink, 0.34); ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const lw = w * (0.19 - i * 0.035), ly = cy + h * (0.27 + i * 0.075);
    ctx.lineWidth = 1.7 - i * 0.3;
    ctx.beginPath(); ctx.moveTo(x + w * 0.075, ly);
    ctx.bezierCurveTo(x + w * 0.11, ly - 4, x + w * 0.16, ly + 4, x + w * 0.075 + lw, ly - 1); ctx.stroke();
  }

  // Top flap folded down with realistic shadow and highlight
  const tipY = cy + h * 0.10;
  ctx.beginPath(); ctx.moveTo(x + 1, y + 2); ctx.lineTo(x + w - 1, y + 2); ctx.lineTo(cx + 4, tipY + 6); ctx.closePath();
  ctx.fillStyle = 'rgba(20,8,2,0.17)'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 1, y + 1); ctx.lineTo(x + w - 1, y + 1); ctx.lineTo(cx, tipY); ctx.closePath();
  const fg = ctx.createLinearGradient(cx, y, cx, tipY);
  fg.addColorStop(0, env.light); fg.addColorStop(0.85, mixHex(env.color, env.light, 0.25)); fg.addColorStop(1, mixHex(env.color, env.dark, 0.18));
  ctx.fillStyle = fg; ctx.fill();
  ctx.strokeStyle = rgba(env.dark, 0.5); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + 1, y + 1); ctx.lineTo(cx, tipY); ctx.lineTo(x + w - 1, y + 1); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 3, y + 3); ctx.lineTo(cx - 2, tipY - 1); ctx.stroke();

  // Postage stamp in top-right corner with tiny emblem
  const pw = w * 0.105, ph = pw * 1.2, px = x + w - pw - w * 0.045, py = y + h * 0.07;
  roundRectPath(ctx, px, py, pw, ph, 3);
  ctx.fillStyle = 'rgba(255,250,238,0.72)'; ctx.fill();
  ctx.strokeStyle = rgba(env.ink, 0.45); ctx.lineWidth = 1.2; ctx.setLineDash([2, 2]); ctx.stroke(); ctx.setLineDash([]);
  roundRectPath(ctx, px + 4, py + 4, pw - 8, ph - 8, 2);
  ctx.fillStyle = rgba(env.color, 0.65); ctx.fill();
  drawEmblemIcon(ctx, px + pw / 2, py + ph / 2, pw * 0.28, 0, rgba(env.ink, 0.7));
  ctx.restore();
  ctx.restore();
}

function drawCopperHandle(ctx, x0, y0, x1, y1, thick) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.strokeStyle = '#3a1a0c'; ctx.lineWidth = thick * 1.18; ctx.stroke();
  const g = ctx.createLinearGradient(x0, y0 - thick, x0, y0 + thick);
  g.addColorStop(0, '#f4b078'); g.addColorStop(0.45, '#c96f37'); g.addColorStop(1, '#6b3015');
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
  ctx.strokeStyle = g; ctx.lineWidth = thick; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0, y0 - thick * 0.22); ctx.lineTo(x1, y1 - thick * 0.22);
  ctx.strokeStyle = 'rgba(255,224,180,0.65)'; ctx.lineWidth = thick * 0.18; ctx.stroke();
  // Hanging loop finial
  ctx.beginPath(); ctx.arc(x1, y1, thick * 0.68, 0, Math.PI * 2);
  ctx.strokeStyle = '#b96532'; ctx.lineWidth = thick * 0.30; ctx.stroke();
  ctx.restore();
}

// Ladle bowl centered at (x, y), rotated by angle (positive = tilting clockwise, pouring from +X lip)
function drawLadle(ctx, x, y, angle, waxIdx, fillRatio, melt, time, scale) {
  const s = scale || 1;
  const R = 48 * s;
  const wax = WAXES[waxIdx] || WAXES[0];
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  // Handle extends toward -X
  drawCopperHandle(ctx, -R * 0.86, -R * 0.12, -R * 2.95, -R * 0.62, R * 0.23);

  // Bowl outer copper body
  ctx.beginPath(); ctx.ellipse(0, R * 0.06, R * 1.08, R * 0.86, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 0, R * 1.08, R * 0.86, 0, 0, Math.PI * 2);
  const cg = ctx.createRadialGradient(-R * 0.42, -R * 0.42, R * 0.1, 0, 0, R * 1.2);
  cg.addColorStop(0, '#ffd09a'); cg.addColorStop(0.35, '#dd8448'); cg.addColorStop(0.75, '#9c461e'); cg.addColorStop(1, '#511e0a');
  ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = '#3c1708'; ctx.lineWidth = 2 * s; ctx.stroke();

  // Inner dark bowl
  ctx.beginPath(); ctx.ellipse(0, 0, R * 0.90, R * 0.68, 0, 0, Math.PI * 2);
  const ig = ctx.createRadialGradient(R * 0.2, R * 0.15, R * 0.05, 0, 0, R * 0.9);
  ig.addColorStop(0, '#5c2812'); ig.addColorStop(1, '#240d04');
  ctx.fillStyle = ig; ctx.fill();

  // Molten pool inside spoon
  const lv = Math.max(0.18, Math.min(1, fillRatio));
  if (lv > 0.19 || melt > 0.1) {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, R * 0.04, R * 0.86, R * 0.64, 0, 0, Math.PI * 2); ctx.clip();
    const poolR = R * (0.42 + lv * 0.48);
    ctx.beginPath(); ctx.ellipse(R * 0.04, R * 0.10 + (1 - lv) * R * 0.22, poolR, poolR * 0.74, 0, 0, Math.PI * 2);
    const pg = ctx.createRadialGradient(-poolR * 0.3, -poolR * 0.2, poolR * 0.05, 0, 0, poolR);
    pg.addColorStop(0, wax.light); pg.addColorStop(0.6, wax.base); pg.addColorStop(1, wax.dark);
    ctx.fillStyle = pg; ctx.fill();
    // Glowing molten sheen when hot
    if (melt > 0.4) {
      ctx.globalAlpha = (melt - 0.4) * 0.7;
      ctx.beginPath(); ctx.ellipse(-poolR * 0.22, poolR * 0.02, poolR * 0.55, poolR * 0.22, -0.25 + Math.sin(time * 2.4) * 0.08, 0, Math.PI * 2);
      ctx.fillStyle = wax.spec; ctx.fill();
      ctx.globalAlpha = 1;
    }
    // 6 wax beads that collapse and melt into liquid
    if (melt < 0.995) {
      const beadScale = Math.max(0, 1 - melt);
      const positions = [[-0.38, -0.12], [0.0, -0.28], [0.38, -0.12], [-0.30, 0.20], [0.12, 0.22], [0.44, 0.20]];
      for (let i = 0; i < 6; i++) {
        const stagger = Math.max(0, Math.min(1, (beadScale * 1.25 - i * 0.045)));
        if (stagger <= 0.02) continue;
        const br = R * 0.235 * stagger;
        const bx = positions[i][0] * R * (0.8 + 0.2 * stagger), by = positions[i][1] * R + (1 - stagger) * R * 0.12;
        // Bead drop shadow
        ctx.beginPath(); ctx.ellipse(bx + 2 * s, by + br * 0.55, br * 1.1, br * 0.55, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(20,5,0,0.35)'; ctx.fill();
        // Bead body (rounded wax pellet)
        ctx.beginPath();
        ctx.ellipse(bx, by, br, br * 0.92, 0, 0, Math.PI * 2);
        const bg = ctx.createRadialGradient(bx - br * 0.35, by - br * 0.4, br * 0.1, bx, by, br);
        bg.addColorStop(0, wax.light); bg.addColorStop(0.55, wax.rim); bg.addColorStop(1, wax.dark);
        ctx.fillStyle = bg; ctx.fill();
        ctx.beginPath(); ctx.ellipse(bx - br * 0.3, by - br * 0.36, br * 0.34, br * 0.20, -0.4, 0, Math.PI * 2);
        ctx.fillStyle = rgba(wax.spec, 0.7); ctx.fill();
      }
    }
    ctx.restore();
  }

  // Rim bevel highlight and pouring lip
  ctx.beginPath(); ctx.ellipse(0, 0, R * 1.02, R * 0.80, 0, -Math.PI * 0.92, Math.PI * 0.06);
  ctx.strokeStyle = 'rgba(255,214,165,0.85)'; ctx.lineWidth = 3 * s; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(R * 0.96, -R * 0.20); ctx.lineTo(R * 1.16, 0); ctx.lineTo(R * 0.96, R * 0.20);
  ctx.fillStyle = '#c97138'; ctx.fill();
  ctx.restore();
}

// Brass stamp with turned rosewood handle; (x, y) is base center on the wax plane
function drawBrassStamp(ctx, x, y, scale, tilt, glint) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt || 0);
  const w = 44 * s;

  // Ground shadow ellipse
  ctx.beginPath(); ctx.ellipse(0, 6 * s, w * 1.08, w * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12,4,0,0.36)'; ctx.fill();

  // Cylinder body side
  const bodyH = 30 * s, ry = 12 * s;
  ctx.beginPath();
  ctx.moveTo(-w, -bodyH); ctx.lineTo(-w, 0);
  ctx.ellipse(0, 0, w, ry, 0, Math.PI, 0, true);
  ctx.lineTo(w, -bodyH);
  ctx.ellipse(0, -bodyH, w, ry, 0, 0, Math.PI, true);
  ctx.closePath();
  const bg = ctx.createLinearGradient(-w, 0, w, 0);
  bg.addColorStop(0, '#5e3a0e'); bg.addColorStop(0.18, '#b8802c'); bg.addColorStop(0.36, '#ffe49c');
  bg.addColorStop(0.52, '#d8a441'); bg.addColorStop(0.80, '#8c5817'); bg.addColorStop(1, '#4a2c08');
  ctx.fillStyle = bg; ctx.fill();
  // Bottom brass face rim
  ctx.beginPath(); ctx.ellipse(0, 0, w, ry, 0, 0, Math.PI);
  ctx.strokeStyle = '#3d2506'; ctx.lineWidth = 2 * s; ctx.stroke();

  // Engraved band lines on brass collar
  for (const yy of [-bodyH + 5 * s, -bodyH + 10 * s]) {
    ctx.beginPath(); ctx.moveTo(-w * 0.98, yy); ctx.lineTo(w * 0.98, yy);
    ctx.strokeStyle = 'rgba(80,45,8,0.55)'; ctx.lineWidth = 1.3 * s; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.98, yy + 1.5 * s); ctx.lineTo(w * 0.98, yy + 1.5 * s);
    ctx.strokeStyle = 'rgba(255,236,175,0.45)'; ctx.stroke();
  }

  // Top face ellipse of cylinder
  ctx.beginPath(); ctx.ellipse(0, -bodyH, w, ry, 0, 0, Math.PI * 2);
  const tg = ctx.createRadialGradient(-w * 0.3, -bodyH - ry * 0.4, 2, 0, -bodyH, w);
  tg.addColorStop(0, '#fff2c4'); tg.addColorStop(0.6, '#d9a443'); tg.addColorStop(1, '#8a5614');
  ctx.fillStyle = tg; ctx.fill();

  // Neck collar
  const nw = w * 0.56, nh = 14 * s;
  roundRectPath(ctx, -nw, -bodyH - nh, nw * 2, nh, 4 * s);
  const ng = ctx.createLinearGradient(-nw, 0, nw, 0);
  ng.addColorStop(0, '#5e380c'); ng.addColorStop(0.35, '#f2cc72'); ng.addColorStop(0.65, '#b87f24'); ng.addColorStop(1, '#4d2d08');
  ctx.fillStyle = ng; ctx.fill();

  // Turned rosewood handle (baluster profile)
  const hy0 = -bodyH - nh + 2 * s, hy1 = hy0 - 74 * s;
  ctx.beginPath();
  ctx.moveTo(-nw * 0.86, hy0);
  ctx.bezierCurveTo(-nw * 1.05, hy0 - 14 * s, -nw * 0.52, hy0 - 24 * s, -nw * 0.66, hy0 - 34 * s);
  ctx.bezierCurveTo(-nw * 1.32, hy0 - 52 * s, -nw * 1.22, hy1 + 8 * s, 0, hy1);
  ctx.bezierCurveTo(nw * 1.22, hy1 + 8 * s, nw * 1.32, hy0 - 52 * s, nw * 0.66, hy0 - 34 * s);
  ctx.bezierCurveTo(nw * 0.52, hy0 - 24 * s, nw * 1.05, hy0 - 14 * s, nw * 0.86, hy0);
  ctx.closePath();
  const wg = ctx.createLinearGradient(-nw * 1.3, 0, nw * 1.3, 0);
  wg.addColorStop(0, '#260d06'); wg.addColorStop(0.28, '#7a341b'); wg.addColorStop(0.45, '#b45631'); wg.addColorStop(0.72, '#592410'); wg.addColorStop(1, '#1f0a04');
  ctx.fillStyle = wg; ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,150,0.28)'; ctx.lineWidth = 1.4 * s;
  ctx.beginPath(); ctx.moveTo(-nw * 0.55, hy0 - 16 * s); ctx.quadraticCurveTo(-nw * 0.95, hy0 - 46 * s, -nw * 0.35, hy1 + 8 * s); ctx.stroke();

  // Brass finial knob on top
  ctx.beginPath(); ctx.arc(0, hy1 - 4 * s, 11 * s, 0, Math.PI * 2);
  const kg = ctx.createRadialGradient(-4 * s, hy1 - 8 * s, 1, 0, hy1 - 4 * s, 12 * s);
  kg.addColorStop(0, '#fff8d8'); kg.addColorStop(0.45, '#e6b64f'); kg.addColorStop(1, '#6e420c');
  ctx.fillStyle = kg; ctx.fill();

  // Moving specular glint on brass
  if (typeof glint === 'number') {
    ctx.save(); ctx.globalAlpha = 0.28 * (1 - Math.abs(glint));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect((-w + (glint + 1) * w) - 5 * s, -bodyH + 3 * s, 8 * s, bodyH - 4 * s);
    ctx.restore();
  }
  ctx.restore();
}

// Cached warm radial glow sprite for flames and candles
let GLOW_SPRITE = null;
function getGlowSprite() {
  if (GLOW_SPRITE) return GLOW_SPRITE;
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,220,130,0.75)');
  rg.addColorStop(0.25, 'rgba(255,170,60,0.38)');
  rg.addColorStop(0.6, 'rgba(255,120,30,0.12)');
  rg.addColorStop(1, 'rgba(255,100,20,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  GLOW_SPRITE = c;
  return GLOW_SPRITE;
}

function drawFlame(ctx, x, y, size, time, intensity) {
  const k = intensity === undefined ? 1 : intensity;
  const fl = 1 + Math.sin(time * 17) * 0.07 + Math.sin(time * 29 + 1.3) * 0.05;
  const sway = Math.sin(time * 11) * size * 0.08;
  const spr = getGlowSprite();
  ctx.save();
  ctx.globalAlpha = 0.85 * Math.min(1.3, k);
  ctx.drawImage(spr, x - size * 2.3, y - size * 2.7, size * 4.6, size * 4.6);
  ctx.globalAlpha = 1;
  // Outer amber flame
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.bezierCurveTo(x - size * 0.72, y - size * 0.35, x - size * 0.48 + sway, y - size * 1.15 * fl, x + sway * 1.4, y - size * 1.85 * fl * k);
  ctx.bezierCurveTo(x + size * 0.48 + sway, y - size * 1.15 * fl, x + size * 0.72, y - size * 0.35, x, y);
  ctx.closePath();
  const fg = ctx.createLinearGradient(x, y, x, y - size * 1.8 * fl);
  fg.addColorStop(0, 'rgba(255,120,22,0.92)'); fg.addColorStop(0.5, 'rgba(255,194,54,0.96)'); fg.addColorStop(1, 'rgba(255,230,130,0.95)');
  ctx.fillStyle = fg; ctx.fill();
  // Inner bright core
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.08);
  ctx.bezierCurveTo(x - size * 0.34, y - size * 0.4, x - size * 0.2 + sway * 0.5, y - size * 0.85 * fl, x + sway * 0.6, y - size * 1.12 * fl);
  ctx.bezierCurveTo(x + size * 0.2 + sway * 0.5, y - size * 0.85 * fl, x + size * 0.34, y - size * 0.4, x, y - size * 0.08);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,250,214,0.96)'; ctx.fill();
  ctx.restore();
}

function drawCandle(ctx, x, y, w, h, time) {
  ctx.save();
  // Brass holder base & dish
  ctx.beginPath(); ctx.ellipse(x, y + 4, w * 0.98, w * 0.30, 0, 0, Math.PI * 2);
  const bg = ctx.createLinearGradient(x - w, 0, x + w, 0);
  bg.addColorStop(0, '#4f300b'); bg.addColorStop(0.4, '#d8a447'); bg.addColorStop(1, '#5c370e');
  ctx.fillStyle = bg; ctx.fill();
  roundRectPath(ctx, x - w * 0.68, y - 14, w * 1.36, 16, 4);
  ctx.fillStyle = bg; ctx.fill();
  // Wax pillar
  const topY = y - h;
  roundRectPath(ctx, x - w * 0.52, topY, w * 1.04, h - 6, 4);
  const pg = ctx.createLinearGradient(x - w * 0.52, 0, x + w * 0.52, 0);
  pg.addColorStop(0, '#b59a6a'); pg.addColorStop(0.35, '#f7ead0'); pg.addColorStop(0.75, '#dcc697'); pg.addColorStop(1, '#8f774b');
  ctx.fillStyle = pg; ctx.fill();
  // Wax drips
  ctx.beginPath();
  ctx.ellipse(x, topY + 2, w * 0.53, w * 0.16, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f3e3c2'; ctx.fill();
  for (const [dx, len] of [[-0.34, 0.26], [0.22, 0.34], [0.40, 0.17]]) {
    roundRectPath(ctx, x + dx * w - 2.5, topY + 2, 5, h * len, 3);
    ctx.fillStyle = '#e8d3ac'; ctx.fill();
  }
  // Wick + flame
  ctx.strokeStyle = '#2a180c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, topY - 7); ctx.stroke();
  drawFlame(ctx, x, topY - 6, w * 0.58, time, 1);
  ctx.restore();
}

// Brass melting lamp used in MELT stage; returns flame origin y
function drawSpiritLamp(ctx, x, y, r, time, heatIntensity) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.16, r * 1.12, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  // Lamp reservoir
  ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.48, 0, 0, Math.PI * 2);
  const lg = ctx.createLinearGradient(x - r, y, x + r, y);
  lg.addColorStop(0, '#3f2508'); lg.addColorStop(0.3, '#e8b24e'); lg.addColorStop(0.55, '#a96e1e'); lg.addColorStop(1, '#3d2307');
  ctx.fillStyle = lg; ctx.fill();
  roundRectPath(ctx, x - r * 0.32, y - r * 0.56, r * 0.64, r * 0.32, 3);
  ctx.fillStyle = '#b57d28'; ctx.fill();
  // Blue-orange spirit flame under spoon
  drawFlame(ctx, x, y - r * 0.5, r * 0.72, time, 0.75 + heatIntensity * 0.55);
  ctx.restore();
}

// Offscreen cached walnut wood background
function renderWoodBackground(canvas, W, H, dpr) {
  canvas.width = Math.max(1, Math.round(W * dpr));
  canvas.height = Math.max(1, Math.round(H * dpr));
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const base = ctx.createLinearGradient(0, 0, W, H);
  base.addColorStop(0, '#2b190e'); base.addColorStop(0.45, '#3b2314'); base.addColorStop(1, '#1d1008');
  ctx.fillStyle = base; ctx.fillRect(0, 0, W, H);

  const rnd = mulberry32(202701);
  const planks = Math.max(4, Math.round(H / 135));
  const ph = H / planks;
  for (let p = 0; p < planks; p++) {
    const py = p * ph;
    const tone = (rnd() - 0.5) * 0.16;
    ctx.fillStyle = tone > 0 ? 'rgba(255,190,120,' + (tone * 0.35) + ')' : 'rgba(0,0,0,' + (-tone * 0.5) + ')';
    ctx.fillRect(0, py, W, ph);
    // Wood grain curves
    for (let g = 0; g < 34; g++) {
      const gy = py + rnd() * ph;
      const amp = 1.5 + rnd() * 5;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(15,6,2,' + (0.05 + rnd() * 0.11) + ')' : 'rgba(150,92,48,' + (0.04 + rnd() * 0.06) + ')';
      ctx.lineWidth = 0.8 + rnd() * 1.6;
      ctx.beginPath(); ctx.moveTo(0, gy);
      const seg = 4;
      for (let s = 1; s <= seg; s++) {
        const nx = (W * s) / seg, ny = gy + Math.sin(s * 1.7 + p + g) * amp;
        ctx.quadraticCurveTo(nx - W / (seg * 2), gy + (rnd() - 0.5) * amp * 2, nx, ny);
      }
      ctx.stroke();
    }
    // Plank seam
    ctx.fillStyle = 'rgba(10,4,1,0.55)'; ctx.fillRect(0, py, W, 2);
    ctx.fillStyle = 'rgba(140,85,45,0.16)'; ctx.fillRect(0, py + 2, W, 1.5);
  }

  // Warm candlelight pools
  const g1 = ctx.createRadialGradient(W * 0.08, H * 0.12, 10, W * 0.08, H * 0.12, W * 0.62);
  g1.addColorStop(0, 'rgba(255,178,78,0.24)'); g1.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
  const g2 = ctx.createRadialGradient(W * 0.93, H * 0.22, 10, W * 0.93, H * 0.22, W * 0.5);
  g2.addColorStop(0, 'rgba(255,165,68,0.20)'); g2.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

  // Vignette
  const vg = ctx.createRadialGradient(W * 0.5, H * 0.48, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,3,1,0.62)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// Offscreen cached velvet mat with stitched gold trim
function renderVelvetMat(canvas, w, h, emeraldTheme) {
  canvas.width = Math.max(1, Math.round(w));
  canvas.height = Math.max(1, Math.round(h));
  const ctx = canvas.getContext('2d');
  const c1 = emeraldTheme ? '#1c5e47' : '#7d1930';
  const c2 = emeraldTheme ? '#0b2f23' : '#3d0a17';
  const g = ctx.createRadialGradient(w * 0.42, h * 0.34, w * 0.04, w * 0.5, h * 0.5, w * 0.65);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  roundRectPath(ctx, 0, 0, w, h, 26);
  ctx.fillStyle = g; ctx.fill();

  ctx.save();
  roundRectPath(ctx, 0, 0, w, h, 26); ctx.clip();
  const rnd = mulberry32(emeraldTheme ? 77 : 55);
  for (let i = 0; i < Math.floor(w * h / 65); i++) {
    const x = rnd() * w, y = rnd() * h;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,220,220,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  // Subtle diamond damask sheen
  ctx.strokeStyle = 'rgba(255,215,180,0.035)'; ctx.lineWidth = 1;
  const step = 42;
  for (let x = -h; x < w + h; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + h, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - h, h); ctx.stroke();
  }
  ctx.restore();

  // Gold trim borders
  roundRectPath(ctx, 9, 9, w - 18, h - 18, 20);
  ctx.strokeStyle = 'rgba(222,178,92,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  roundRectPath(ctx, 15, 15, w - 30, h - 30, 16);
  ctx.strokeStyle = 'rgba(222,178,92,0.38)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);

  // Corner filigree ornaments
  ctx.strokeStyle = 'rgba(232,190,105,0.48)'; ctx.lineWidth = 1.8;
  for (const [cx, cy, sx, sy] of [[24, 24, 1, 1], [w - 24, 24, -1, 1], [24, h - 24, 1, -1], [w - 24, h - 24, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(cx + sx * 34, cy); ctx.quadraticCurveTo(cx, cy, cx, cy + sy * 34); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + sx * 11, cy + sy * 11, 3, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawWaxPool(ctx2, cx, cy, r, waxIdx, seed, t) {
  const wax = WAXES[waxIdx];
  ctx2.save();
  traceLobed(ctx2, cx + 2, cy + r * 0.08, r * 1.03, seed, 0.022);
  ctx2.fillStyle = 'rgba(15,5,2,0.30)'; ctx2.fill();
  traceLobed(ctx2, cx, cy, r, seed, 0.020);
  const g = ctx2.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.08, cx, cy, r * 1.15);
  g.addColorStop(0, wax.light); g.addColorStop(0.52, wax.base); g.addColorStop(1, wax.dark);
  ctx2.fillStyle = g; ctx2.fill();
  // Meniscus bright rim & liquid gloss highlight
  ctx2.beginPath(); ctx2.arc(cx, cy, r * 0.88, Math.PI * 1.02, Math.PI * 1.85);
  ctx2.strokeStyle = rgba(wax.spec, 0.55); ctx2.lineWidth = Math.max(2, r * 0.06); ctx2.lineCap = 'round'; ctx2.stroke();
  ctx2.save();
  ctx2.translate(cx - r * 0.22, cy - r * 0.26); ctx2.rotate(-0.45 + Math.sin(t * 2.6) * 0.08);
  ctx2.beginPath(); ctx2.ellipse(0, 0, r * 0.42, r * 0.16, 0, 0, Math.PI * 2);
  ctx2.fillStyle = rgba(wax.spec, 0.32); ctx2.fill();
  ctx2.restore();
  ctx2.restore();
}


;
// Wax Seal Atelier — Main Game Logic, Audio, UI & Input
'use strict';

const GAME_TITLE = "Wax Seal Atelier";
const SAVE_KEY = 'wax_seal_atelier_save_v1';

const PHASE_LIST = [
  { id: 'melt', label: '1 MELT' },
  { id: 'pour', label: '2 POUR' },
  { id: 'press', label: '3 PRESS' },
  { id: 'reveal', label: '4 REVEAL' }
];

// 12 curated customer orders — all 12 original emblems, 6 classic waxes, 6 envelopes
const ORDERS = [
  { design: 0, wax: 1, env: 0, zoneHalf: 0.145, customer: 'Starlight Gala' },   // Star of 2027 · Gold · Cream
  { design: 1, wax: 5, env: 3, zoneHalf: 0.137, customer: 'Frost Society' },    // Snowflake · Pearl · Navy
  { design: 2, wax: 0, env: 1, zoneHalf: 0.130, customer: 'Valentine Mail' },   // Cupid Heart · Ruby · Rose
  { design: 3, wax: 0, env: 2, zoneHalf: 0.123, customer: 'Rose Garden' },      // Velvet Rose · Ruby · Forest
  { design: 4, wax: 1, env: 4, zoneHalf: 0.116, customer: 'Royal Dispatch' },   // Crown · Gold · Burgundy
  { design: 5, wax: 2, env: 0, zoneHalf: 0.110, customer: 'Lucky Botanist' },   // Clover · Emerald · Cream
  { design: 6, wax: 3, env: 0, zoneHalf: 0.104, customer: 'Lunar Archive' },    // Moon & Star · Sapphire · Cream
  { design: 7, wax: 4, env: 1, zoneHalf: 0.099, customer: 'Garden Party' },     // Butterfly · Amethyst · Rose
  { design: 8, wax: 1, env: 5, zoneHalf: 0.094, customer: 'Solar Atelier' },    // Sunburst · Gold · Charcoal
  { design: 9, wax: 5, env: 4, zoneHalf: 0.089, customer: 'Old Library' },      // Wise Owl · Pearl · Burgundy
  { design: 10, wax: 2, env: 3, zoneHalf: 0.084, customer: 'Key Keeper Guild' },// Vintage Key · Emerald · Navy
  { design: 11, wax: 4, env: 0, zoneHalf: 0.078, customer: 'Lucky Envoy' }      // Lucky Knot · Amethyst · Cream
];

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

function getOrderConfig(level, mode, cozyDesign) {
  if (mode === 'cozy') {
    const d = cozyDesign === undefined ? 0 : cozyDesign;
    return { design: d, wax: 0, env: 0, zoneHalf: 0.14, customer: 'Free Atelier' };
  }
  const lv = Math.max(1, level || 1);
  if (lv <= 12) return Object.assign({}, ORDERS[lv - 1], { level: lv, endless: false });
  const base = ORDERS[(lv - 1) % 12];
  const zh = Math.max(0.054, base.zoneHalf - (lv - 12) * 0.0015);
  return Object.assign({}, base, { level: lv, zoneHalf: zh, endless: true, customer: 'Endless Collector' });
}

// ---------------- WebAudio Procedural Music & SFX ----------------
const AudioEng = (function () {
  let ctx = null, master = null, musicGain = null, sfxGain = null;
  let unlocked = false, bgmTimer = null, nextNoteTime = 0, stepIdx = 0;
  let lastCrackle = 0, lastPourSfx = 0;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.85; master.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0; sfxGain.connect(master);
      return true;
    } catch (e) { return false; }
  }

  function isMutedNow() { return G.blurPaused || G.userPaused || G.gmPaused || G.adPauseCount > 0 || (typeof document !== 'undefined' && document.hidden); }

  function sync() {
    if (!ctx) return;
    try {
      const m = (G.musicOn && !isMutedNow()) ? 0.22 : 0;
      const s = (G.sfxOn && !isMutedNow()) ? 0.55 : 0;
      musicGain.gain.setTargetAtTime(m, ctx.currentTime, 0.06);
      sfxGain.gain.setTargetAtTime(s, ctx.currentTime, 0.03);
    } catch (e) {}
  }

  function tone(freq, dur, type, gainVal, when, dest, slideTo) {
    if (!ctx) return;
    const t0 = when || ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainVal, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, filterFreq, gainVal, q) {
    if (!ctx) return;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = q || 1.2;
    const g = ctx.createGain(); g.gain.value = gainVal;
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start();
  }

  // Warm harp / celesta loop in D minor / F major pentatonic
  const MELODY = [
    349.23, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00, 440.00,
    349.23, 293.66, 349.23, 440.00, 523.25, 0, 587.33, 523.25,
    440.00, 523.25, 659.25, 587.33, 523.25, 440.00, 349.23, 392.00,
    440.00, 392.00, 349.23, 293.66, 349.23, 0, 261.63, 293.66
  ];
  const CHORDS = [
    [174.61, 220.00, 261.63], [196.00, 246.94, 293.66], [146.83, 220.00, 261.63], [130.81, 196.00, 246.94]
  ];

  function scheduleBGM() {
    if (!ctx || !unlocked) return;
    if (ctx.state === 'suspended' || isMutedNow() || !G.musicOn) { nextNoteTime = ctx.currentTime + 0.1; return; }
    const stepDur = 0.285;
    while (nextNoteTime < ctx.currentTime + 0.35) {
      const f = MELODY[stepIdx % MELODY.length];
      if (f > 0) {
        tone(f, 1.25, 'triangle', 0.24, nextNoteTime, musicGain);
        tone(f * 2, 0.65, 'sine', 0.06, nextNoteTime + 0.006, musicGain);
      }
      if (stepIdx % 8 === 0) {
        const ch = CHORDS[Math.floor(stepIdx / 8) % CHORDS.length];
        for (let i = 0; i < ch.length; i++) tone(ch[i], 2.2, 'sine', 0.09, nextNoteTime + i * 0.03, musicGain);
      }
      nextNoteTime += stepDur;
      stepIdx++;
    }
  }

  return {
    unlock() {
      if (!ensure()) return;
      try {
        if (ctx.state === 'suspended') ctx.resume();
        unlocked = true;
        sync();
        if (!bgmTimer) {
          nextNoteTime = ctx.currentTime + 0.05;
          bgmTimer = setInterval(scheduleBGM, 120);
        }
      } catch (e) {}
    },
    sync,
    isUnlocked: () => unlocked,
    click() { if (!ctx || !G.sfxOn || isMutedNow()) return; tone(680, 0.09, 'triangle', 0.22, 0, sfxGain, 420); },
    crackle() {
      if (!ctx || !G.sfxOn || isMutedNow()) return;
      const now = performance.now(); if (now - lastCrackle < 110) return; lastCrackle = now;
      noiseBurst(0.055, 2400 + Math.random() * 1800, 0.16, 1.8);
      if (Math.random() < 0.35) tone(140 + Math.random() * 80, 0.08, 'sine', 0.07, 0, sfxGain, 60);
    },
    pour() {
      if (!ctx || !G.sfxOn || isMutedNow()) return;
      const now = performance.now(); if (now - lastPourSfx < 130) return; lastPourSfx = now;
      tone(260 + Math.random() * 90, 0.14, 'sine', 0.16, 0, sfxGain, 120);
      noiseBurst(0.10, 650, 0.10, 2.5);
    },
    pressDown() {
      if (!ctx || !G.sfxOn || isMutedNow()) return;
      tone(150, 0.32, 'sine', 0.65, 0, sfxGain, 42);
      noiseBurst(0.18, 420, 0.32, 0.9);
      tone(1240, 0.55, 'triangle', 0.08, ctx.currentTime + 0.01, sfxGain, 1180);
    },
    reveal() {
      if (!ctx || !G.sfxOn || isMutedNow()) return;
      const t = ctx.currentTime;
      [1046.5, 1318.5, 1568.0, 2093.0].forEach((f, i) => tone(f, 0.9, 'sine', 0.18, t + i * 0.055, sfxGain));
    },
    starChime(i) {
      if (!ctx || !G.sfxOn || isMutedNow()) return;
      tone([880, 1108.73, 1318.51][i % 3], 0.6, 'triangle', 0.28, 0, sfxGain);
    },
    fanfare(stars) {
      if (!ctx || !G.sfxOn || isMutedNow()) return;
      const t = ctx.currentTime;
      const notes = stars >= 3 ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : (stars === 2 ? [440, 523.25, 659.25] : [392, 493.88]);
      notes.forEach((f, i) => tone(f, 0.85, 'triangle', 0.22, t + i * 0.07, sfxGain));
    }
  };
})();

// ---------------- Game State ----------------
const G = {
  screen: 'menu', menuMode: 'rush', mode: 'rush', level: 1,
  phase: 'melt', phaseTime: 0, phaseBanner: '', phaseBannerT: 0,
  order: getOrderConfig(1, 'rush'),
  designUsed: 0, waxUsed: 1, selectedDesign: 0, selectedWax: 1, selectedEnv: 0,
  crestChoices: [0, 3, 7, 1], cozyWinStart: 0,
  melt: 0, heatHeld: false, spaceHeld: false, actionHeld: false,
  pressEngaged: false, poolR: 0, targetR: 80, pourRatio: 0, pourDoneRatio: 1, pouring: false, pourFinishTimer: -1, pourRipple: 0,
  charge: 0, zoneCenter: 0.74, zoneHalf: 0.14, pressReleased: false, pressHoldTimer: -1, pressQuality: 1, pressStars: 3,
  sealRevealed: false, petalAmp: 0.018, stampLift: 1, stampX: 0, stampY: 0,
  revealTime: 0, starsEarned: 0, starsPopped: 0, lastBanner: '', lastBaseCoins: 0, lastBonusCoins: 0, lastEarnedCoins: 0,
  coins: 0, rewardCount: 0, rewardUsed: false, rewardBonusPending: 0, rewardAutoTimer: -1,
  unlocked: new Array(12).fill(false), unlockedWax: new Array(12).fill(-1), starsMap: new Array(12).fill(0), levelBest: new Array(12).fill(0),
  musicOn: true, sfxOn: true,
  userPaused: false, blurPaused: false, adPauseCount: 0, gmPaused: false,
  albumOpen: false, pressedBtn: null, hoverBtn: null,
  pointerX: 0, pointerY: 0, pointerDown: false, spoonOffsetX: 0, spoonOffsetY: 0,
  ladleX: 0, ladleY: 0, ladleAngle: 0,
  particles: [], sparks: [], shockwaves: [], floatTexts: [], embers: [],
  shake: 0, toast: '', toastTimer: 0, lastToast: '',
  elapsed: 0, time: 0, manualStep: false, buttons: [], crestWinChoices: [],
  layout: {}, bgCanvas: null, matCanvas: null, bgDirty: true, matDirty: true, lastMatKey: '',
  rafLast: 0, endlessCount: 0, shineT: 0
};

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
let DPR = 1, VW = 1280, VH = 720;

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  VW = Math.max(320, window.innerWidth || 1280);
  VH = Math.max(320, window.innerHeight || 720);
  canvas.width = Math.round(VW * DPR);
  canvas.height = Math.round(VH * DPR);
  G.bgDirty = true; G.matDirty = true;
  computeLayout();
}

// ---------------- Persistence ----------------
function saveLocal() {
  const data = {
    coins: G.coins, unlocked: G.unlocked, unlockedWax: G.unlockedWax, starsMap: G.starsMap, levelBest: G.levelBest,
    musicOn: G.musicOn, sfxOn: G.sfxOn
  };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) {}
  try {
    if (window.GameBridge && GameBridge.cloudSave) GameBridge.cloudSave(data);
  } catch (e) {}
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (typeof d.coins === 'number') G.coins = Math.max(0, d.coins);
        if (Array.isArray(d.unlocked) && d.unlocked.length === 12) G.unlocked = d.unlocked.map(Boolean);
        if (Array.isArray(d.unlockedWax) && d.unlockedWax.length === 12) G.unlockedWax = d.unlockedWax.map((v) => Number(v) >= 0 ? Number(v) : -1);
        if (Array.isArray(d.starsMap) && d.starsMap.length === 12) G.starsMap = d.starsMap.map((v) => clamp(Number(v) || 0, 0, 3));
        if (Array.isArray(d.levelBest) && d.levelBest.length === 12) G.levelBest = d.levelBest.map((v) => clamp(Number(v) || 0, 0, 3));
        if (typeof d.musicOn === 'boolean') G.musicOn = d.musicOn;
        if (typeof d.sfxOn === 'boolean') G.sfxOn = d.sfxOn;
      }
    }
  } catch (e) {}
}

// ---------------- Layout & Buttons ----------------
function addBtn(id, label, x, y, w, h, extra) {
  const b = Object.assign({ id, label, x, y, w, h, subLabel: '', selected: false, disabled: false }, extra || {});
  G.buttons.push(b);
  return b;
}

function computeLayout() {
  const W = VW, H = VH;
  const portrait = W < H * 1.05;
  const safeW = Math.min(W, H * 4 / 3);
  const safeX = (W - safeW) / 2;
  G.buttons = [];
  const L = { W, H, portrait, safeW, safeX };
  G.layout = L;

  const padX = portrait ? 10 : Math.max(14, safeX + 12);
  const rightEdge = portrait ? W - 10 : safeX + safeW - 12;
  L.topY = 8; L.topH = 44;
  L.coinsRect = { x: padX, y: L.topY, w: portrait ? 78 : 96, h: 44 };
  const albumW = portrait ? 58 : 78;

  const modalMode = G.albumOpen ? 'album' : ((G.userPaused || G.blurPaused) ? 'pause' : null);
  if (!modalMode) {
    addBtn('sfxToggle', G.sfxOn ? 'Sound On' : 'Sound Off', rightEdge - 44, L.topY, 44, 44, { icon: 'sfx', on: G.sfxOn, shortLabel: 'Sound' });
    addBtn('musicToggle', G.musicOn ? 'Music On' : 'Music Off', rightEdge - 44 - 6 - 44, L.topY, 44, 44, { icon: 'music', on: G.musicOn, shortLabel: 'Music' });
    if (G.screen === 'play') addBtn('pauseBtn', 'Pause', rightEdge - 44 * 3 - 12, L.topY, 44, 44, { icon: 'pause', shortLabel: 'Pause' });
    addBtn('albumBtn', 'Album', padX + L.coinsRect.w + 6, L.topY, albumW, 44);
  }

  if (G.screen === 'menu') {
    const mw = Math.min(W - 32, portrait ? 360 : 460);
    const mx = (W - mw) / 2;
    const prevBottomEdge = H - 34;
    const prevBlockH = portrait ? 100 : 100;
    const prevTop = prevBottomEdge - prevBlockH;
    const segH = portrait ? 46 : 44, playH = portrait ? 62 : 56, stackH = segH + 10 + playH;
    const segY = prevTop - 14 - stackH;
    const segW = (mw - 10) / 2;
    if (!modalMode) {
      addBtn('modeRush', 'Order Rush', mx, segY, segW, segH, { selected: G.menuMode === 'rush', subLabel: '12 Orders' });
      addBtn('modeCozy', 'Cozy Atelier', mx + segW + 10, segY, segW, segH, { selected: G.menuMode === 'cozy', subLabel: 'Free DIY' });
      addBtn('playBtn', 'PLAY', mx + (portrait ? 0 : mw * 0.13), segY + segH + 10, portrait ? mw : mw * 0.74, playH, { primary: true, hero: true });
    }
    const upTop = 62, upBottom = segY - 34, upH = Math.max(150, upBottom - upTop);
    const hr = Math.min(portrait ? W * 0.235 : 96, upH * 0.275);
    const hcy = upTop + upH * 0.36;
    L.heroSeal = { cx: W / 2, cy: hcy, r: hr };
    L.menuTitleY = Math.min(upBottom - 34, hcy + hr * 1.52);
    L.prevRect = { top: prevTop, bottom: prevBottomEdge, cellAreaTop: prevTop + 26 };
  } else {
    // Play geometry
    const capsulesX0 = portrait ? 10 : padX + L.coinsRect.w + albumW + 14;
    const capsulesX1 = portrait ? W - 10 : rightEdge - 44 * 3 - 12 - 10;
    let capY = L.topY, capH = 40;
    if (portrait) { capY = 58; capH = 30; }
    L.capsules = { x: capsulesX0, y: capY, w: Math.max(120, capsulesX1 - capsulesX0), h: capH };

    const rowTop = portrait ? 96 : 58;
    const crestH = portrait ? 50 : 54;
    const nWaxNow = G.mode === 'cozy' ? 8 : 6;
    const waxRows = (portrait && nWaxNow > 6) ? 2 : 1;
    const waxVis = G.phase !== 'reveal';
    const envVis = G.mode === 'cozy' && G.phase !== 'reveal';
    const wbH = waxRows * 48 + (waxRows - 1) * 6;
    const actH = portrait ? 56 : 54;
    const dockInnerH = (waxVis ? wbH + 6 : 0) + (envVis ? 50 : 0) + 20 + actH;
    const dockTop = H - 8 - (dockInnerH + 6);
    L.dock = { x: 0, y: dockTop, w: W, h: dockInnerH + 14 };

    const crY = rowTop + 54;
    if (G.mode === 'rush') {
      if (portrait) {
        L.orderRect = { x: 10, y: rowTop, w: W - 20, h: 48 };
        const availW = W - 20;
        const rw = Math.max(128, Math.min(170, availW * 0.41));
        const cw = Math.floor((availW - rw - 8 - 3 * 6) / 4);
        for (let i = 0; i < 4; i++) {
          addBtn('crest-' + i, DESIGNS[G.crestChoices[i]].name, 10 + i * (cw + 6), crY, cw, crestH, { crestIdx: G.crestChoices[i], isCrest: true });
        }
        const rLabel = (window.GameBridge && GameBridge.mode === 'clean') ? 'Free Perfect Press' : 'Watch Ad: Perfect Press';
        L.rewardSlot = { x: 10 + 4 * (cw + 6) + 2, y: crY, w: rw - 2, h: crestH };
        if (G.phase !== 'reveal') addBtn('reward', G.rewardUsed ? 'Perfect Press Used' : rLabel, L.rewardSlot.x, L.rewardSlot.y, L.rewardSlot.w, L.rewardSlot.h, {
          subLabel: 'Auto 3-Star Stamp +80 Coins', isReward: true, disabled: G.rewardUsed
        });
        L.stageTop = crY + crestH + 6;
      } else {
        const ordW = Math.min(316, Math.round(safeW * 0.365));
        L.orderRect = { x: safeX + 12, y: rowTop, w: ordW, h: crestH };
        const rW = Math.min(214, Math.round(safeW * 0.255));
        const crestAreaX = L.orderRect.x + ordW + 10;
        const crestAreaW = (safeX + safeW - 12 - rW - 10) - crestAreaX;
        const cw = Math.min(64, Math.max(42, Math.floor((crestAreaW - 3 * 7) / 4)));
        const gap = cw * 4 + 3 * 7 < crestAreaW ? Math.min(12, (crestAreaW - cw * 4) / 3) : 6;
        const usedW = cw * 4 + gap * 3;
        const cx0 = crestAreaX + Math.max(0, (crestAreaW - usedW) / 2);
        for (let i = 0; i < 4; i++) {
          addBtn('crest-' + i, DESIGNS[G.crestChoices[i]].name, cx0 + i * (cw + gap), rowTop, cw, crestH, { crestIdx: G.crestChoices[i], isCrest: true });
        }
        const rLabel = (window.GameBridge && GameBridge.mode === 'clean') ? 'Free Perfect Press' : 'Watch Ad: Perfect Press';
        L.rewardSlot = { x: safeX + safeW - 12 - rW, y: rowTop, w: rW, h: crestH };
        if (G.phase !== 'reveal') addBtn('reward', G.rewardUsed ? 'Perfect Press Used' : rLabel, L.rewardSlot.x, L.rewardSlot.y, L.rewardSlot.w, L.rewardSlot.h, {
          subLabel: 'Auto 3-Star Stamp +80 Coins', isReward: true, disabled: G.rewardUsed
        });
        L.stageTop = rowTop + crestH + 6;
      }
    } else {
      L.orderRect = portrait ? { x: 10, y: rowTop, w: W - 20, h: 48 } : { x: safeX + 12, y: rowTop, w: Math.min(290, safeW * 0.34), h: crestH };
      const cy = portrait ? crY : rowTop;
      if (portrait) {
        const availW = W - 20, nBtn = 5, gap = 6;
        const cw = Math.floor((availW - (nBtn - 1) * gap) / nBtn);
        for (let i = 0; i < 4; i++) {
          const di = (G.cozyWinStart + i) % 12;
          addBtn('crest-' + i, DESIGNS[di].name, 10 + i * (cw + gap), cy, cw, crestH, { crestIdx: di, isCrest: true });
        }
        addBtn('crestNext', 'More Crests', 10 + 4 * (cw + gap), cy, cw, crestH, { icon: 'next' });
        L.stageTop = cy + crestH + 6;
      } else {
        const cx0 = L.orderRect.x + L.orderRect.w + 10;
        const avail = safeX + safeW - 12 - cx0;
        const cw = Math.min(62, Math.max(40, Math.floor((avail - 4 * 8 - 48) / 4)));
        for (let i = 0; i < 4; i++) {
          const di = (G.cozyWinStart + i) % 12;
          addBtn('crest-' + i, DESIGNS[di].name, cx0 + i * (cw + 8), cy, cw, crestH, { crestIdx: di, isCrest: true });
        }
        addBtn('crestNext', 'More Crests', cx0 + 4 * (cw + 8), cy, 48, crestH, { icon: 'next' });
        L.stageTop = cy + crestH + 6;
      }
    }

    const stageBottom = dockTop - 12;
    const stageH = Math.max(120, stageBottom - L.stageTop);
    L.stageCenterY = L.stageTop + stageH / 2;
    const matW = portrait ? W - 16 : Math.min(safeW - 20, stageH * 2.15 + 200);
    const matH = Math.max(100, stageH - (portrait ? 4 : 2));
    L.matRect = { x: (W - matW) / 2, y: L.stageCenterY - matH / 2, w: matW, h: matH };
    const envW = Math.max(150, Math.min(safeW * (portrait ? 0.88 : 0.66), stageH * (portrait ? 1.48 : 1.36)));
    const envH = envW * 0.62;
    const envCY = portrait ? (L.matRect.y + L.matRect.h * 0.63) : (L.stageCenterY - envH * 0.06);
    const sealX = W / 2, sealY = envCY + envH * 0.07;
    L.env = { cx: sealX, cy: envCY, w: envW, h: envH };
    L.seal = { cx: sealX, cy: sealY, r: envW * 0.15 };
    L.targetR = L.seal.r;
    L.ringR = L.targetR * 1.36;
    if (portrait) {
      // Burner placed directly below melting spoon above envelope top (never overlaps crest row or envelope)
      const envTop = envCY - envH * 0.5;
      const lampY = Math.max(L.matRect.y + 72, envTop - 24);
      const spY = Math.max(L.matRect.y + 26, lampY - 62);
      L.burner = { x: sealX, y: spY + 62, r: 20, spoonY: spY };
    } else {
      const marginL = (L.env.cx - envW / 2) - L.matRect.x;
      L.burner = { x: Math.max(L.matRect.x + 40, L.matRect.x + marginL * 0.50), y: sealY + L.targetR * 0.55, r: Math.max(20, L.targetR * 0.38) };
    }
    L.stampPark = { x: Math.min(L.matRect.x + L.matRect.w - 56, sealX + envW * 0.5 + 48), y: sealY + L.targetR * 0.55 };

    // Dock controls geometry (buttons only when not in modal)
    const innerX = portrait ? 12 : Math.max(safeX + 12, (W - Math.min(safeW - 16, 860)) / 2);
    const innerW = portrait ? W - 24 : Math.min(safeW - 24, 860);
    let ry = dockTop + 6;
    if (waxVis) {
      const nWax = nWaxNow;
      const perRow = waxRows === 2 ? 4 : nWax;
      const gap = portrait ? 6 : 8;
      const availW = portrait ? innerW : innerW * (G.mode === 'cozy' ? 0.80 : 0.88);
      const ww = Math.max(44, Math.min(78, (availW - (perRow - 1) * gap) / perRow));
      const rowW = ww * perRow + gap * (perRow - 1);
      for (let i = 0; i < nWax; i++) {
        const rIdx = Math.floor(i / perRow), cIdx = i % perRow;
        const rowItems = Math.min(perRow, nWax - rIdx * perRow);
        const thisRowW = ww * rowItems + gap * (rowItems - 1);
        const x0 = (W - thisRowW) / 2;
        if (!modalMode) addBtn('wax-' + i, WAXES[i].name, x0 + cIdx * (ww + gap), ry + rIdx * 54, ww, 48, { waxIdx: i, isWax: true, selected: G.selectedWax === i });
      }
      ry += wbH + 6;
    }
    if (envVis) {
      const nEnv = 6, egap = 8, ew = Math.min(92, (innerW - (nEnv - 1) * egap) / nEnv);
      const ex0 = (W - (ew * nEnv + egap * (nEnv - 1))) / 2;
      for (let i = 0; i < nEnv; i++) {
        if (!modalMode) addBtn('env-' + i, ENVELOPES[i].short, ex0 + i * (ew + egap), ry, ew, 44, { envIdx: i, isEnv: true, selected: G.selectedEnv === i });
      }
      ry += 50;
    }
    L.hintY = ry + 10;
    ry += 20;
    const actW = Math.min(380, portrait ? W - 28 : innerW * 0.62);
    let actLabel = 'HOLD ON SPOON TO MELT', actId = 'actionMain';
    if (G.phase === 'pour') actLabel = 'HOLD ABOVE RING TO POUR';
    else if (G.phase === 'press') {
      const holdingNow = G.actionHeld || G.spaceHeld || G.pointerDown || G.pressEngaged;
      actLabel = G.pressReleased ? 'PRESSING SEAL…' : (holdingNow ? 'RELEASE IN THE GOLDEN ZONE' : 'HOLD TO PRESS');
    }
    else if (G.phase === 'reveal') { actId = 'nextOrder'; actLabel = G.mode === 'cozy' ? 'New Seal' : 'Next Order'; }
    if (!modalMode) addBtn(actId, actLabel, (W - actW) / 2, ry, actW, actH, { primary: true, isAction: true });
    L.dockBottom = ry + actH;
  }

  if (modalMode === 'album') {
    const mw = Math.min(W - 24, 720), mh = Math.min(H - 24, 610);
    const mx = (W - mw) / 2, my = (H - mh) / 2;
    L.albumRect = { x: mx, y: my, w: mw, h: mh };
    G.buttons.length = 0;
    addBtn('closeAlbum', 'Close', mx + mw - 56, my + 10, 44, 44, { icon: 'close' });
  } else if (modalMode === 'pause') {
    G.buttons.length = 0;
    const bw = Math.min(300, W - 60);
    addBtn('resumeBtn', 'Resume — Tap to Continue', (W - bw) / 2, H * 0.58, bw, 58, { primary: true });
  }
  return L;
}

// ---------------- Order / Phase Flow ----------------
function buildCrestChoices(targetDesign) {
  const offsets = [0, 3 + (G.level % 3), 7, 5 + (G.level % 4)];
  const out = [];
  for (const o of offsets) {
    const d = (targetDesign + o) % 12;
    if (out.indexOf(d) === -1) out.push(d);
  }
  for (let d = 0; out.length < 4; d++) { if (out.indexOf(d) === -1) out.push(d); }
  // Ensure target is present & placed nicely (index 0..3 mixed per level)
  if (out.indexOf(targetDesign) === -1) out[0] = targetDesign;
  const rot = (G.level - 1) % 4;
  return out.slice(rot).concat(out.slice(0, rot));
}

function startLevel(level, mode, cozyDesign) {
  G.screen = 'play';
  G.mode = mode || G.menuMode || 'rush';
  G.level = Math.max(1, level || 1);
  G.order = getOrderConfig(G.level, G.mode, cozyDesign);
  const od = G.order;
  G.crestChoices = buildCrestChoices(od.design);
  G.cozyWinStart = Math.floor(od.design / 4) * 4;
  G.selectedDesign = od.design;
  G.selectedWax = G.mode === 'rush' ? od.wax : ((od.design + 1) % 6);
  G.selectedEnv = G.mode === 'rush' ? od.env : G.selectedEnv;
  G.designUsed = G.selectedDesign;
  G.waxUsed = G.selectedWax;
  G.phase = 'melt'; G.phaseTime = 0;
  G.melt = 0; G.heatHeld = false; G.pouring = false;
  G.poolR = 0; G.pourRatio = 0; G.pourDoneRatio = 1; G.pourFinishTimer = -1;
  G.charge = 0; G.zoneCenter = 0.74; G.zoneHalf = od.zoneHalf;
  G.pressReleased = false; G.pressHoldTimer = -1; G.pressStars = 3; G.pressQuality = 1;
  G.sealRevealed = false; G.petalAmp = 0.018; G.stampLift = 1;
  G.revealTime = 0; G.starsEarned = 0; G.starsPopped = 0; G.lastBanner = '';
  G.rewardUsed = false; G.rewardBonusPending = 0; G.rewardAutoTimer = -1;
  G.userPaused = false; G.blurPaused = false; G.albumOpen = false;
  G.actionHeld = false; G.spaceHeld = false; G.pressedBtn = null; G.pointerDown = false;
  G.particles.length = 0; G.sparks.length = 0; G.shockwaves.length = 0; G.floatTexts.length = 0;
  computeLayout();
  LsyncPositions(true);
  G.phaseBanner = G.mode === 'cozy' ? 'Cozy Atelier — Melt Your Wax' : ('Order #' + G.level + ' — ' + WAXES[G.order.wax].name + ' Wax');
  G.phaseBannerT = 2.0;
  AudioEng.sync();
}

function LsyncPositions(snap) {
  const L = G.layout, tR = L.targetR || 60;
  G.targetR = tR;
  let tx = L.seal.cx, ty = L.seal.cy - tR * 2.3, ta = 0.06;
  if (G.phase === 'melt') {
    tx = L.burner.x + G.spoonOffsetX;
    ty = (L.burner.spoonY !== undefined ? L.burner.spoonY : (L.burner.y - L.burner.r * 1.85 - tR * 0.30)) + G.spoonOffsetY;
    ta = 0.10 + Math.sin(G.time * 2.4) * 0.035;
  } else if (G.phase === 'pour') {
    tx = L.seal.cx - tR * 0.52 + G.spoonOffsetX * 0.35;
    ty = L.seal.cy - tR * 1.28; ta = 0.80;
  }
  if (snap) { G.ladleX = tx; G.ladleY = ty; G.ladleAngle = ta; }
  else { G.ladleX = lerp(G.ladleX, tx, 0.14); G.ladleY = lerp(G.ladleY, ty, 0.14); G.ladleAngle = lerp(G.ladleAngle, ta, 0.16); }
  G.stampX = tx; G.stampY = ty;
}

function enterPhase(p) {
  G.phase = p; G.phaseTime = 0;
  G.pressEngaged = false; G.actionHeld = false; G.spaceHeld = false; G.pointerDown = false; G.heatHeld = false; G.pouring = false;
  G.pressedBtn = null;
  if (p === 'pour') {
    G.poolR = 0; G.pourRatio = 0; G.pourFinishTimer = -1;
    G.phaseBanner = 'Pour into the golden ring'; G.phaseBannerT = 2.0;
    AudioEng.click();
  } else if (p === 'press') {
    G.charge = 0; G.pressReleased = false; G.pressHoldTimer = -1; G.stampLift = 1;
    G.phaseBanner = 'Hold to lower the stamp'; G.phaseBannerT = 2.0;
    AudioEng.click();
  } else if (p === 'reveal') {
    G.revealTime = 0; G.starsPopped = 0; G.sealRevealed = true; G.phaseBannerT = 0;
    G.petalAmp = 0.068;
    const base = G.pressStars === 3 ? 60 : (G.pressStars === 2 ? 40 : 25);
    const pourAcc = clamp(1 - Math.abs(G.pourDoneRatio - 1) / 0.25, 0, 1);
    const pourBonus = Math.round(pourAcc * 20);
    const crestMatch = G.selectedDesign === G.order.design ? 15 : 0;
    const waxMatch = G.selectedWax === G.order.wax ? 10 : 0;
    const matchSum = G.mode === 'rush' ? (pourBonus + crestMatch + waxMatch) : 0;
    const rewardBonus = G.rewardBonusPending || 0;
    G.lastBaseCoins = base;
    G.lastBonusCoins = matchSum + rewardBonus;
    G.lastEarnedCoins = base + matchSum + rewardBonus;
    G.starsEarned = G.pressStars;
    G.lastBanner = G.pressStars === 3 ? 'PERFECT SEAL' : (G.pressStars === 2 ? 'GREAT SEAL' : 'NICE SEAL');
    G.designUsed = G.selectedDesign;
    G.waxUsed = G.selectedWax;
    G.coins += G.lastEarnedCoins;
    G.unlocked[G.designUsed] = true;
    G.unlockedWax[G.designUsed] = G.waxUsed;
    G.starsMap[G.designUsed] = Math.max(G.starsMap[G.designUsed] || 0, G.starsEarned);
    G.levelBest[(G.level - 1) % 12] = Math.max(G.levelBest[(G.level - 1) % 12] || 0, G.starsEarned);
    saveLocal();
    spawnConfetti(L_sealX(), L_sealY(), G.pressStars);
    G.shineT = 0;
    AudioEng.reveal();
  }
  computeLayout();
}

function L_sealX() { return G.layout.seal ? G.layout.seal.cx : VW / 2; }
function L_sealY() { return G.layout.seal ? G.layout.seal.cy : VH / 2; }

function finishPour() {
  if (G.phase !== 'pour' || G.pourFinishTimer >= 0) return;
  G.pourDoneRatio = clamp(G.pourRatio, 0.85, 1.15);
  G.poolR = G.pourDoneRatio * G.targetR;
  G.pourFinishTimer = 0.32;
  G.pouring = false;
  G.phaseBanner = Math.abs(G.pourDoneRatio - 1) < 0.06 ? 'Perfect puddle size!' : 'Wax poured — ready to stamp';
  G.phaseBannerT = 1.6;
  AudioEng.click();
}

function releasePress() {
  if (G.phase !== 'press' || G.pressReleased) return;
  G.pressReleased = true;
  G.actionHeld = false; G.spaceHeld = false; G.pointerDown = false;
  const d = Math.abs(G.charge - G.zoneCenter);
  const zh = G.zoneHalf;
  let stars = 1;
  if (d <= zh) stars = 3;
  else if (d <= zh * 2.4 && G.charge < 1) stars = 2;
  G.pressStars = stars;
  G.pressQuality = clamp(1 - d / 0.5, 0, 1);
  G.petalAmp = 0.068;
  G.pressHoldTimer = 0;
  G.shake = 8;
  G.shockwaves.push({ x: L_sealX(), y: L_sealY(), r: G.targetR * 0.75, maxR: G.targetR * 2.6, alpha: 1 });
  G.shockwaves.push({ x: L_sealX(), y: L_sealY(), r: G.targetR * 0.4, maxR: G.targetR * 1.9, alpha: 0.85 });
  spawnSparks(L_sealX(), L_sealY(), 34 + stars * 10);
  AudioEng.pressDown();
}

function applyPerfectPressReward() {
  if (G.rewardUsed || G.phase === 'reveal') return;
  G.rewardUsed = true;
  G.rewardCount++;
  G.rewardBonusPending = 80;
  G.melt = 100;
  G.poolR = G.targetR; G.pourRatio = 1; G.pourDoneRatio = 1; G.pourFinishTimer = -1;
  G.selectedDesign = G.order.design; G.selectedWax = G.order.wax;
  if (G.phase !== 'press') { enterPhase('press'); }
  G.charge = G.zoneCenter;
  releasePress();
  G.rewardAutoTimer = 1.4;
  showToast('Perfect 3-Star Press! +80 Coins', 3.0);
}

function triggerRewardAd() {
  if (G.screen !== 'play' || (G.phase !== 'melt' && G.phase !== 'pour' && G.phase !== 'press') || G.rewardUsed || isFrozen()) return;
  try {
    GameBridge.rewarded('perfect-press-bonus', () => applyPerfectPressReward(), () => {
      showToast('Ad not available right now', 2.6);
    });
  } catch (e) {
    showToast('Ad not available right now', 2.6);
  }
}

function advanceNextOrderNow() {
  if (G.mode === 'cozy') {
    const nextD = (G.designUsed + 1) % 12;
    G.cozyWinStart = Math.floor(nextD / 4) * 4;
    G.selectedEnv = (G.selectedEnv + 1) % 6;
    startLevel(1, 'cozy', nextD);
    G.selectedWax = (G.selectedWax + 2) % 6;
  } else {
    G.endlessCount++;
    startLevel(G.level + 1, 'rush');
  }
}

function requestNextOrder() {
  if (G.phase !== 'reveal') return;
  let advanced = false;
  const go = () => { if (advanced) return; advanced = true; advanceNextOrderNow(); };
  try {
    if (window.GameBridge) GameBridge.interstitial('next', 'next-order', go);
    else go();
  } catch (e) { go(); }
}

function isFrozen() {
  return G.userPaused || G.blurPaused || G.adPauseCount > 0 || G.gmPaused || G.albumOpen;
}

function setAdPaused(flag) {
  if (flag) G.adPauseCount = Math.min(99, G.adPauseCount + 1);
  else G.adPauseCount = 0;
  clearHoldInputs();
  AudioEng.sync();
}

function clearHoldInputs() {
  G.pressEngaged = false; G.actionHeld = false; G.spaceHeld = false; G.heatHeld = false; G.pouring = false; G.pointerDown = false; G.pressedBtn = null;
}

function triggerBlurPause() {
  if (G.screen === 'play' || G.screen === 'menu') {
    if (!G.blurPaused) {
      G.blurPaused = true;
      clearHoldInputs();
      AudioEng.sync();
    }
  }
}

function resumeFromPause() {
  if (!G.blurPaused && !G.userPaused) return;
  G.blurPaused = false; G.userPaused = false;
  AudioEng.sync();
}

function showToast(msg, dur) {
  G.toast = msg; G.lastToast = msg; G.toastTimer = dur || 2.4;
}

// ---------------- Particles ----------------
function spawnSparks(x, y, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 240;
    G.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.5 + Math.random() * 0.5, maxLife: 1, size: 1.8 + Math.random() * 2.8, color: i % 3 === 0 ? '#fff4c2' : (i % 3 === 1 ? '#ffd058' : WAXES[G.selectedWax].light) });
  }
  if (G.sparks.length > 220) G.sparks.splice(0, G.sparks.length - 220);
}

function spawnConfetti(x, y, stars) {
  const colors = ['#ffd45e', '#ff6b81', '#5fe3a8', '#70b5ff', '#d593ff', '#fff4cc'];
  const n = 50 + stars * 24;
  for (let i = 0; i < n; i++) {
    const side = i % 2 === 0 ? -1 : 1, a = -Math.PI / 2 + side * (0.45 + Math.random() * 0.95), sp = 160 + Math.random() * 340;
    G.particles.push({ x: x + (Math.random() - 0.5) * 40, y: y - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 80, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 12, life: 1.8 + Math.random() * 1.4, maxLife: 3, color: colors[i % colors.length], star: i % 5 === 0, size: 4 + Math.random() * 5 });
  }
}

function spawnEmber(x, y) {
  if (G.embers.length > 60) return;
  G.embers.push({ x: x + (Math.random() - 0.5) * 22, y, vy: -25 - Math.random() * 40, vx: (Math.random() - 0.5) * 20, life: 0.8 + Math.random() * 0.8, size: 1.2 + Math.random() * 2 });
}

// ---------------- Step Logic ----------------
function stepLogic(dt) {
  dt = Math.min(0.06, Math.max(0, dt || 0));
  if (G.gmPaused || G.adPauseCount > 0 || G.blurPaused) { AudioEng.sync(); return; }
  G.time += dt;
  if (G.userPaused) { AudioEng.sync(); return; }
  G.elapsed += dt;
  if (G.toastTimer > 0) G.toastTimer = Math.max(0, G.toastTimer - dt);
  if (G.phaseBannerT > 0) G.phaseBannerT = Math.max(0, G.phaseBannerT - dt);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 28);

  // Ambient embers
  if (Math.random() < dt * 7) spawnEmber(VW * (0.07 + Math.random() * 0.06), VH * 0.35);
  const bn = G.layout.burner;
  if (G.phase === 'melt' && G.screen === 'play' && bn && Math.random() < dt * (G.heatHeld || G.actionHeld || G.spaceHeld || G.pointerDown ? 24 : 4)) {
    spawnEmber(bn.x, bn.y - 30);
  }
  updateParticles(dt);

  if (G.screen !== 'play') return;
  G.phaseTime += dt;

  if (G.phase === 'melt') {
    const heating = G.actionHeld || G.spaceHeld || G.heatHeld || (G.pointerDown && G.pressedInStage);
    G.heatHeld = !!heating;
    if (heating) G.phaseBannerT = 0;
    if (heating && G.melt < 100) {
      G.melt = Math.min(100, G.melt + dt * 33);
      AudioEng.crackle();
      G.spoonOffsetX = Math.sin(G.time * 9) * 4;
    } else {
      G.spoonOffsetX *= 0.9; G.spoonOffsetY *= 0.9;
    }
    if (G.melt >= 95) {
      G.melt = Math.max(G.melt, 95);
      if (G.melt >= 99.9 || G.meltReadyT === undefined) G.meltReadyT = 0;
      G.meltReadyT += dt;
      if (G.melt >= 100 || G.meltReadyT >= 0.85) { G.meltReadyT = 0; enterPhase('pour'); }
    } else G.meltReadyT = 0;
  } else if (G.phase === 'pour') {
    G.pourRipple += dt * 5;
    const active = G.pourFinishTimer < 0 && (G.actionHeld || G.spaceHeld || G.pouring || (G.pointerDown && G.pressedInStage));
    if (active) {
      G.phaseBannerT = 0;
      G.pouring = true;
      G.pourRatio = Math.min(1.15, G.pourRatio + dt * 0.47);
      G.poolR = G.pourRatio * G.targetR;
      AudioEng.pour();
      if (Math.random() < dt * 22) spawnSparks(G.poolR > 0 ? L_sealX() + (Math.random() - 0.5) * G.poolR : L_sealX(), L_sealY(), 1);
      if (G.pourRatio >= 1.15) finishPour();
    } else if (G.pourFinishTimer < 0) {
      G.pouring = false;
    }
    if (G.pourFinishTimer >= 0) {
      G.pourFinishTimer -= dt;
      if (G.pourFinishTimer <= 0) { G.pourFinishTimer = -1; enterPhase('press'); }
    }
  } else if (G.phase === 'press') {
    if (!G.pressReleased) {
      const holding = G.actionHeld || G.spaceHeld || G.pointerDown || G.rewardAutoTimer > 0;
      if (holding) G.phaseBannerT = 0;
      if (holding && G.phaseTime > 0.12) {
        G.charge = Math.min(1, G.charge + dt * 0.56);
      }
      // Brass stamp descends toward wax with charge
      G.stampLift = lerp(G.stampLift, holding ? Math.max(0.16, 0.85 - G.charge * 0.72) : 0.88, Math.min(1, dt * 12));
      if (G.charge >= 1) {
        G.maxChargeHold = (G.maxChargeHold || 0) + dt;
        if (G.maxChargeHold > 0.55) { G.maxChargeHold = 0; releasePress(); }
      } else G.maxChargeHold = 0;
    } else {
      G.stampLift = lerp(G.stampLift, 0, Math.min(1, dt * 28));
      G.pressHoldTimer += dt;
      if (G.pressHoldTimer >= 0.24) { enterPhase('reveal'); return; }
    }
  } else if (G.phase === 'reveal') {
    G.revealTime += dt;
    G.shineT += dt;
    // Lift stamp up and park to side
    G.stampLift = lerp(G.stampLift, 1, Math.min(1, dt * 6));
    while (G.starsPopped < G.starsEarned && G.revealTime >= 0.28 + G.starsPopped * 0.20) {
      AudioEng.starChime(G.starsPopped);
      G.starsPopped++;
      if (G.starsPopped === G.starsEarned) AudioEng.fanfare(G.starsEarned);
    }
  }
  LsyncPositions(false);
}

function updateParticles(dt) {
  for (let i = G.sparks.length - 1; i >= 0; i--) {
    const p = G.sparks[i];
    p.life -= dt; if (p.life <= 0) { G.sparks.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 340 * dt;
  }
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.life -= dt; if (p.life <= 0) { G.particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 290 * dt; p.vx *= 0.99; p.rot += p.vr * dt;
  }
  for (let i = G.shockwaves.length - 1; i >= 0; i--) {
    const w = G.shockwaves[i];
    w.r = lerp(w.r, w.maxR, Math.min(1, dt * 7)); w.alpha -= dt * 2.4;
    if (w.alpha <= 0.02) G.shockwaves.splice(i, 1);
  }
  for (let i = G.embers.length - 1; i >= 0; i--) {
    const e = G.embers[i];
    e.life -= dt; if (e.life <= 0) { G.embers.splice(i, 1); continue; }
    e.x += e.vx * dt; e.y += e.vy * dt;
  }
  for (let i = G.floatTexts.length - 1; i >= 0; i--) {
    const f = G.floatTexts[i]; f.life -= dt; f.y -= dt * 30;
    if (f.life <= 0) G.floatTexts.splice(i, 1);
  }
}

// ---------------- Drawing Helpers ----------------
function setFont(px, weight, serif) {
  ctx.font = (weight || '600') + ' ' + Math.round(px) + 'px ' + (serif ? 'Georgia, "Times New Roman", serif' : '"Trebuchet MS", "Segoe UI", Arial, sans-serif');
}
function textCenter(str, x, y, color, px, weight, serif) {
  setFont(px, weight, serif);
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function fitFontSize(str, maxW, basePx, weight, serif, minPx) {
  let px = basePx;
  while (px > (minPx || 8)) {
    setFont(px, weight, serif);
    if (ctx.measureText(str).width <= maxW) return px;
    px -= 1;
  }
  return minPx || 8;
}
function fitText(str, x, y, maxW, color, basePx, weight, align, serif) {
  const px = fitFontSize(str, maxW, basePx, weight || '700', serif, 8);
  setFont(px, weight || '700', serif);
  ctx.fillStyle = color; ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  return px;
}

function drawStarShape(x, y, r, color, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45, a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(70,35,4,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.restore();
}

// ---------------- Main Render ----------------
function render() {
  if (window.innerWidth && Math.round(window.innerWidth) !== VW) resize();
  computeLayout();
  const L = G.layout, W = L.W, H = L.H;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);

  if (G.bgDirty || !G.bgCanvas) {
    G.bgCanvas = document.createElement('canvas');
    renderWoodBackground(G.bgCanvas, W, H, DPR);
    G.bgDirty = false;
  }
  ctx.drawImage(G.bgCanvas, 0, 0, W, H);

  const shakeX = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  const shakeY = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  if (G.screen === 'menu') renderMenu(L);
  else renderPlay(L);

  ctx.restore();

  drawParticlesLayer();

  const paused = G.userPaused || G.blurPaused;
  if (G.screen === 'play' && !G.albumOpen && !paused && G.phaseBannerT > 0 && !(L.portrait && G.phase === 'melt')) drawPhaseBanner(L);

  if (paused) {
    renderPauseOverlay(L);
    for (const b of G.buttons) drawButton(b);
  } else if (G.albumOpen) {
    renderAlbumModal(L);
    for (const b of G.buttons) drawButton(b);
  } else {
    for (const b of G.buttons) drawButton(b);
    if (G.toastTimer > 0 && G.toast && G.phaseBannerT <= 0) {
      const ty = L.dock ? (L.dock.y - 16) : (H - 20);
      const tw = Math.min(W - 32, Math.max(220, G.toast.length * 7.4 + 34));
      roundRectPath(ctx, (W - tw) / 2, ty - 16, tw, 32, 16);
      ctx.fillStyle = 'rgba(30,16,9,0.93)'; ctx.fill();
      ctx.strokeStyle = 'rgba(238,192,104,0.75)'; ctx.lineWidth = 1.4; ctx.stroke();
      fitText(G.toast, W / 2, ty, tw - 20, '#ffe2a4', 12.5, '700');
    }
  }

  // In-canvas hint line above main action button
  if (G.screen === 'play' && !G.albumOpen && !G.userPaused && !G.blurPaused && L.hintY && G.phase !== 'reveal') {
    let hint = '';
    if (G.phase === 'melt') hint = 'Hold or drag on the spoon (or press Space) to melt';
    else if (G.phase === 'pour') hint = 'Hold above ring to pour · Release in golden ring';
    else if (G.phase === 'press') hint = G.pointerDown || G.actionHeld || G.spaceHeld ? 'Release in the golden zone!' : 'Hold to lower stamp · Release in golden zone';
    fitText(hint, W / 2, L.hintY, L.safeW - 40, 'rgba(255,232,196,0.92)', 12, '600');
  }
}

function drawSideDecor(L) {
  if (!L.portrait) {
    const leftSpace = L.safeX;
    if (leftSpace > 110) {
      drawCandle(ctx, leftSpace * 0.46, L.H * 0.86, 34, L.H * 0.38, G.time);
      drawCandle(ctx, leftSpace * 0.82, L.H * 0.92, 26, L.H * 0.27, G.time + 1.7);
      const rs = L.W - (L.safeX + L.safeW);
      if (rs > 110) {
        drawCandle(ctx, L.W - rs * 0.52, L.H * 0.84, 34, L.H * 0.36, G.time + 0.9);
        drawCandle(ctx, L.W - rs * 0.18, L.H * 0.93, 24, L.H * 0.24, G.time + 2.4);
      }
    }
  }
}

function drawMatAndEnvelope(L) {
  drawSideDecor(L);
  const m = L.matRect;
  const emerald = G.mode === 'cozy' && G.selectedEnv % 2 === 1;
  const key = Math.round(m.w) + 'x' + Math.round(m.h) + ':' + emerald;
  if (G.matDirty || G.lastMatKey !== key || !G.matCanvas) {
    G.matCanvas = document.createElement('canvas');
    renderVelvetMat(G.matCanvas, m.w, m.h, emerald);
    G.lastMatKey = key; G.matDirty = false;
  }
  roundRectPath(ctx, m.x + 6, m.y + 10, m.w, m.h, 26);
  ctx.fillStyle = 'rgba(8,3,1,0.38)'; ctx.fill();
  ctx.drawImage(G.matCanvas, m.x, m.y, m.w, m.h);

  drawEnvelope(ctx, L.env.cx, L.env.cy, L.env.w, L.env.h, G.mode === 'cozy' ? G.selectedEnv : G.order.env);
}

function drawStageScene(L, opts) {
  opts = opts || {};
  drawMatAndEnvelope(L);
  const s = L.seal, tR = L.targetR;
  const waxIdx = G.phase === 'reveal' ? G.waxUsed : G.selectedWax;
  const pourR = G.phase === 'pour' ? G.poolR : (G.phase === 'press' || G.phase === 'reveal' ? G.pourDoneRatio * tR : 0);

  // Burner lamp during MELT
  if (G.phase === 'melt') {
    const heat = (G.heatHeld || G.actionHeld || G.spaceHeld || (G.pointerDown && G.pressedInStage)) ? 1 : 0.35;
    drawSpiritLamp(ctx, L.burner.x, L.burner.y, L.burner.r, G.time, heat);
    // Spoon rests above burner
    const lScale = Math.min(1.02, tR / 70);
    drawLadle(ctx, G.ladleX, G.ladleY, G.ladleAngle, G.selectedWax, 0.75, G.melt / 100, G.time, lScale);
    // Temperature / melt gauge arc around spoon
    const gr = Math.min(tR * 1.02, 56 * lScale + 14);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(G.ladleX, G.ladleY, gr, Math.PI * 0.72, Math.PI * 2.28);
    ctx.strokeStyle = 'rgba(20,8,4,0.62)'; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(G.ladleX, G.ladleY, gr, Math.PI * 0.72, Math.PI * (0.72 + 1.56 * (G.melt / 100)));
    ctx.strokeStyle = G.melt >= 95 ? '#ffe178' : '#ff9e3d'; ctx.lineWidth = 7; ctx.stroke();
    ctx.restore();
    // Temp pill beside burner in open velvet space (never over lamp base)
    const temp = Math.round(22 + G.melt * 2.78);
    const label = G.melt >= 95 ? 'MELTED!' : (temp + '°C');
    const txp = L.portrait ? (L.burner.x + 90) : L.burner.x, typ = L.portrait ? (L.burner.y - 14) : (L.burner.y + L.burner.r * 0.95);
    roundRectPath(ctx, txp - 38, typ - 12, 76, 24, 12);
    ctx.fillStyle = 'rgba(25,12,6,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(240,180,90,0.45)'; ctx.lineWidth = 1; ctx.stroke();
    fitText(label, txp, typ, 68, G.melt >= 95 ? '#ffe178' : '#ffd6a4', 12, '700');
  }

  // Target golden ring during POUR (and faint marker in press)
  if (G.phase === 'pour' || (G.phase === 'press' && !G.pressReleased)) {
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(s.cx, s.cy, tR, 0, Math.PI * 2);
    ctx.strokeStyle = G.phase === 'pour' ? 'rgba(110,62,8,0.85)' : 'rgba(255,212,96,0.32)';
    ctx.lineWidth = G.phase === 'pour' ? 6.4 : 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(s.cx, s.cy, tR, 0, Math.PI * 2);
    ctx.strokeStyle = G.phase === 'pour' ? '#ffcf40' : 'rgba(255,212,96,0.32)';
    ctx.lineWidth = G.phase === 'pour' ? 3.2 : 2; ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    if (G.phase === 'pour') {
      // Golden completion band 85%-115% outer ticks
      ctx.beginPath(); ctx.arc(s.cx, s.cy, tR * 1.15, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,212,96,0.25)'; ctx.lineWidth = 1.2; ctx.stroke();
      // Label chip on ring bottom
      const pct = Math.round(G.pourRatio * 100);
      const ly = s.cy + tR * 1.22 + 10;
      roundRectPath(ctx, s.cx - 66, ly - 12, 132, 24, 12);
      ctx.fillStyle = 'rgba(24,12,5,0.86)'; ctx.fill();
      fitText('Size ' + pct + '% / 100%', s.cx, ly, 122, G.pourRatio >= 0.85 ? '#ffe178' : '#ffe9cc', 12, '700');
    }
  }

  // Wax pool on envelope (before press reveal)
  if (G.phase === 'pour' && G.poolR > 2) {
    drawWaxPool(ctx, s.cx, s.cy, G.poolR, G.selectedWax, G.level * 13 + 5, G.time);
    if (G.pouring) {
      // Molten stream from spoon lip to pool
      const lScale2 = Math.min(1.02, tR / 70), R = 48 * lScale2, a = G.ladleAngle;
      const lx = G.ladleX + Math.cos(a) * R * 1.08, ly = G.ladleY + Math.sin(a) * R * 1.08;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(lx - 5, ly); ctx.quadraticCurveTo(lx + 3, (ly + s.cy) / 2, s.cx - 3, s.cy);
      ctx.lineTo(s.cx + 3, s.cy); ctx.quadraticCurveTo(lx + 13, (ly + s.cy) / 2, lx + 5, ly);
      ctx.closePath();
      const sg = ctx.createLinearGradient(lx - 5, ly, lx + 6, ly);
      const wx = WAXES[waxIdx];
      sg.addColorStop(0, wx.dark); sg.addColorStop(0.45, wx.light); sg.addColorStop(1, wx.base);
      ctx.fillStyle = sg; ctx.fill();
      ctx.restore();
    }
  }

  // Stamp scene in PRESS
  if (G.phase === 'press' && !G.pressReleased && G.pourDoneRatio > 0) {
    drawWaxPool(ctx, s.cx, s.cy, G.pourDoneRatio * tR, G.selectedWax, G.level * 13 + 5, G.time);
  }
  if (G.phase === 'press') {
    const px = s.cx, py = s.cy - tR * (0.02 + G.stampLift * 1.85);
    // Pressure ring around pool — single clear timing indicator
    const rr = L.ringR;
    ctx.save();
    ctx.lineCap = 'butt';
    // Dark track with soft outer shadow
    ctx.beginPath(); ctx.arc(s.cx, s.cy, rr, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(16,7,3,0.82)'; ctx.lineWidth = 18; ctx.stroke();
    // Glowing Golden Zone band
    const a0 = -Math.PI / 2 + (G.zoneCenter - G.zoneHalf) * Math.PI * 2;
    const a1 = -Math.PI / 2 + (G.zoneCenter + G.zoneHalf) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(s.cx, s.cy, rr, a0 - 0.05, a1 + 0.05);
    ctx.strokeStyle = 'rgba(255,210,60,0.32)'; ctx.lineWidth = 26; ctx.stroke();
    ctx.beginPath(); ctx.arc(s.cx, s.cy, rr, a0, a1);
    ctx.strokeStyle = '#ffc933'; ctx.lineWidth = 19; ctx.stroke();
    // Inner bright perfect core band
    const p0 = -Math.PI / 2 + (G.zoneCenter - G.zoneHalf * 0.42) * Math.PI * 2;
    const p1 = -Math.PI / 2 + (G.zoneCenter + G.zoneHalf * 0.42) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(s.cx, s.cy, rr, p0, p1);
    ctx.strokeStyle = '#fff6c4'; ctx.lineWidth = 12; ctx.stroke();

    // Charge progress arc (only along inner radius so golden band stays clearly visible)
    const ca = -Math.PI / 2 + Math.min(1, G.charge) * Math.PI * 2;
    if (G.charge > 0.004) {
      ctx.beginPath(); ctx.arc(s.cx, s.cy, rr - 12, -Math.PI / 2, ca);
      ctx.strokeStyle = '#9ef5d0'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
    }
    // Pointer marker orb on ring with crisp pointer arrow toward center
    const nx = s.cx + Math.cos(ca) * rr, ny = s.cy + Math.sin(ca) * rr;
    ctx.beginPath(); ctx.arc(nx, ny, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf5'; ctx.fill();
    ctx.strokeStyle = '#5a3406'; ctx.lineWidth = 3; ctx.stroke();
    ctx.save();
    ctx.translate(nx, ny); ctx.rotate(ca + Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(-6, -9); ctx.lineTo(6, -9); ctx.closePath();
    ctx.fillStyle = '#ff6b2b'; ctx.fill();
    ctx.restore();

    // Gauge % hub on top of the ring track
    const hubX = s.cx, hubY = s.cy - rr;
    ctx.beginPath(); ctx.arc(hubX, hubY, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#241309'; ctx.fill();
    ctx.strokeStyle = '#f0c160'; ctx.lineWidth = 2; ctx.stroke();
    textCenter(Math.round(G.charge * 100) + '%', hubX, hubY + 0.5, '#ffe49e', 12, '800');
    ctx.restore();

    if (G.pressReleased) {
      drawSealRelief(ctx, s.cx, s.cy, G.pourDoneRatio * tR * 1.04, waxIdx, G.selectedDesign, { seed: G.level * 13 + 5, petalAmp: 0.068 });
    }
    drawBrassStamp(ctx, px, py, tR / 62, 0, Math.sin(G.time * 2));

    if (!G.pressReleased) {
      const holding = G.actionHeld || G.spaceHeld || G.pointerDown || G.pressEngaged;
      const inZone = holding && G.charge >= G.zoneCenter - G.zoneHalf && G.charge <= G.zoneCenter + G.zoneHalf;
      const msg = !holding ? 'HOLD TO PRESS' : (inZone ? 'RELEASE NOW!' : 'HOLDING… ' + Math.round(G.charge * 100) + '%');
      const bw = Math.min(250, L.safeW - 80), bh = 34;
      const pillY = s.cy + rr + 28;
      roundRectPath(ctx, s.cx - bw / 2, pillY - bh / 2, bw, bh, bh / 2);
      if (inZone) {
        const gg = ctx.createLinearGradient(0, pillY - bh / 2, 0, pillY + bh / 2);
        gg.addColorStop(0, '#27b568'); gg.addColorStop(1, '#147a42');
        ctx.fillStyle = gg; ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(28,15,8,0.94)'; ctx.fill();
      }
      ctx.strokeStyle = inZone ? '#b8ffda' : (holding ? '#f0c05a' : 'rgba(255,210,100,0.75)');
      ctx.lineWidth = inZone ? 2.8 : 1.8; ctx.stroke();
      fitText(msg, s.cx, pillY, bw - 16, inZone ? '#f4fff9' : '#ffe08a', inZone ? 16 : 14, '800');
    }
  }

  // Shockwaves & pressed stamp
  if (G.phase === 'press' && G.pressReleased) {
    for (const w of G.shockwaves) {
      ctx.beginPath(); ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,224,130,' + clamp(w.alpha, 0, 1) + ')'; ctx.lineWidth = 4; ctx.stroke();
    }
  }

  // REVEAL: stamped relief seal + shine + parked stamp + stars & banner
  if (G.phase === 'reveal') {
    const sweep = G.shineT < 1.6 ? (-1.25 + (G.shineT / 1.6) * 2.5) : (((G.shineT - 1.6) % 3.6) < 1.3 ? -1.25 + (((G.shineT - 1.6) % 3.6) / 1.3) * 2.5 : 99);
    drawConfettiLayer();
    drawSealRelief(ctx, s.cx, s.cy, G.pourDoneRatio * tR * 1.05, G.waxUsed, G.designUsed, {
      seed: G.level * 13 + 5, petalAmp: 0.068, shine: sweep, goldDust: G.order.endless
    });
    // Parked brass stamp on right side of mat
    const px = lerp(s.cx, L.stampPark.x, clamp(G.revealTime * 3.2, 0, 1));
    const py = lerp(s.cy - tR * 1.8, L.stampPark.y, clamp(G.revealTime * 3.2, 0, 1)) - (1 - clamp(G.revealTime * 2, 0, 1)) * tR * 1.5;
    drawBrassStamp(ctx, px, py, tR / 62, 0.22 * clamp(G.revealTime * 2, 0, 1), Math.sin(G.time * 2));

    // 3 popping stars above seal (golden gradient + warm halo once popped)
    for (let i = 0; i < 3; i++) {
      const popT = (G.revealTime - (0.28 + i * 0.20)) / 0.32;
      const cx = s.cx + (i - 1) * tR * 0.80, cy = s.cy - tR * 1.44 - (i === 1 ? tR * 0.15 : 0);
      const earned = i < G.starsEarned;
      const popped = earned && popT > 0;
      const sc = popped ? easeOutBack(clamp(popT, 0, 1)) : 0.86;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc);
      if (popped) {
        const halo = ctx.createRadialGradient(0, 0, tR * 0.1, 0, 0, tR * 0.52);
        halo.addColorStop(0, 'rgba(255,216,77,0.55)'); halo.addColorStop(1, 'rgba(255,216,77,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, tR * 0.52, 0, Math.PI * 2); ctx.fill();
        const sg = ctx.createLinearGradient(0, -tR * 0.32, 0, tR * 0.32);
        sg.addColorStop(0, '#fff7bd'); sg.addColorStop(0.45, '#ffd338'); sg.addColorStop(1, '#e29510');
        drawStarShape(0, 0, tR * 0.31, sg);
      } else {
        drawStarShape(0, 0, tR * 0.27, earned ? 'rgba(212,165,80,0.24)' : 'rgba(70,42,24,0.22)');
      }
      ctx.restore();
    }
    // Result ribbon banner
    if (G.revealTime > 0.15) {
      const bw = Math.min(L.safeW - 40, 286), bh = 34;
      const by = L.env.cy + L.env.h / 2 + bh / 2 + 7;
      const pulse = 1 + Math.sin(G.revealTime * 5) * 0.015;
      ctx.save(); ctx.translate(s.cx, by); ctx.scale(pulse, pulse);
      roundRectPath(ctx, -bw / 2, -bh / 2, bw, bh, 19);
      const bg = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2);
      if (G.starsEarned === 3) { bg.addColorStop(0, '#b87b18'); bg.addColorStop(1, '#6e4308'); }
      else if (G.starsEarned === 2) { bg.addColorStop(0, '#9b3c2c'); bg.addColorStop(1, '#5c1c12'); }
      else { bg.addColorStop(0, '#5e4b3c'); bg.addColorStop(1, '#38291f'); }
      ctx.fillStyle = bg; ctx.fill();
      ctx.strokeStyle = '#ffe292'; ctx.lineWidth = 2; ctx.stroke();
      fitText(G.lastBanner, 0, -2, bw - 24, '#fff4cf', 20, '800', 'center', true);
      ctx.restore();
    }
  }

  // Ladle during POUR hovers above ring (drawn after pool so handle/bowl read clearly)
  if (G.phase === 'pour') {
    drawLadle(ctx, G.ladleX, G.ladleY, G.ladleAngle, G.selectedWax, Math.max(0.25, 1 - G.pourRatio * 0.62), 1, G.time, Math.min(1.02, tR / 70));
  } else if (G.phase === 'press' && !L.portrait && L.matRect.w > 560) {
    // Parked ladle decor fully inside left velvet edge (handle never clips offscreen)
    const ls = Math.min(0.82, tR / 80);
    drawLadle(ctx, L.matRect.x + 24 + 152 * ls, L.matRect.y + L.matRect.h - 50, -0.22, G.selectedWax, 0.4, 1, G.time, ls);
  }
}

function drawTopHudButtonsOnly() {
  // Buttons drawn in order; skips HUD buttons if a modal/pause overlay is active
  for (const b of G.buttons) drawButton(b);
}

function drawButton(b) {
  ctx.save();
  if (b.disabled) ctx.globalAlpha = 0.62;
  const hover = G.hoverBtn === b.id;
  const down = G.pressedBtn === b.id;
  const r = b.h >= 50 ? 14 : 11;

  // Primary gold button style
  if (b.primary || b.hero) {
    roundRectPath(ctx, b.x, b.y + (down ? 3 : 5), b.w, b.h, r);
    ctx.fillStyle = 'rgba(20,8,2,0.45)'; ctx.fill();
    roundRectPath(ctx, b.x, b.y + (down ? 3 : 0), b.w, b.h, r);
    const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    g.addColorStop(0, b.hero ? '#ffe083' : '#f5c75c'); g.addColorStop(0.5, '#d5962b'); g.addColorStop(1, '#a86b12');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#fff1bd'; ctx.lineWidth = 2; ctx.stroke();
    const fsize = fitFontSize(b.label, b.w - 22, b.hero ? 30 : 20, '800', b.hero, 11);
    textCenter(b.label, b.x + b.w / 2, b.y + b.h / 2 + (down ? 3 : 1), '#2a1503', fsize, '800', b.hero);
    ctx.restore(); return;
  }

  // Mode toggle buttons
  if (b.id === 'modeRush' || b.id === 'modeCozy') {
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fillStyle = b.selected ? 'rgba(186,126,28,0.95)' : 'rgba(28,16,10,0.86)';
    ctx.fill();
    ctx.strokeStyle = b.selected ? '#ffe596' : 'rgba(214,170,100,0.4)'; ctx.lineWidth = b.selected ? 2.2 : 1.4; ctx.stroke();
    fitText(b.label, b.x + b.w / 2, b.y + b.h * 0.34, b.w - 12, b.selected ? '#fff8dc' : '#e8d2ab', 14, '700');
    fitText(b.subLabel, b.x + b.w / 2, b.y + b.h * 0.73, b.w - 12, b.selected ? '#fff0c2' : '#bfa375', 11, '600');
    ctx.restore(); return;
  }

  // Crest icon buttons
  if (b.isCrest) {
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = b.selected ? 'rgba(92,48,16,0.95)' : 'rgba(24,13,8,0.86)';
    ctx.fill();
    ctx.strokeStyle = b.selected ? '#ffd45e' : 'rgba(210,166,96,0.42)'; ctx.lineWidth = b.selected ? 2.6 : 1.4; ctx.stroke();
    // Target indicator ring (gold inner dashed border)
    if (G.mode === 'rush' && b.crestIdx === G.order.design && !b.selected) {
      roundRectPath(ctx, b.x + 4, b.y + 4, b.w - 8, b.h - 8, 8);
      ctx.strokeStyle = 'rgba(255,212,94,0.5)'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
    }
    drawEmblemIcon(ctx, b.x + b.w / 2, b.y + b.h * 0.39, Math.min(b.w * 0.31, b.h * 0.28), b.crestIdx, b.selected ? '#ffe28a' : '#e3b76a');
    const dn = DESIGNS[b.crestIdx].short;
    fitText(dn, b.x + b.w / 2, b.y + b.h * 0.81, b.w - 6, b.selected ? '#fff2cc' : '#d8be90', 10, '700');
    ctx.restore(); return;
  }

  // Wax color swatch buttons
  if (b.isWax) {
    const w = WAXES[b.waxIdx];
    const isTarget = G.mode === 'rush' && b.waxIdx === G.order.wax;
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 11);
    ctx.fillStyle = b.selected ? 'rgba(76,40,18,0.96)' : 'rgba(24,13,8,0.82)';
    ctx.fill();
    ctx.strokeStyle = b.selected ? '#ffe07a' : (isTarget ? 'rgba(255,212,94,0.65)' : 'rgba(210,166,96,0.32)');
    ctx.lineWidth = b.selected ? 2.4 : 1.3; ctx.stroke();
    const cx = b.x + b.w / 2, cy = b.y + b.h * 0.36, cr = Math.min(13, b.w * 0.22);
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(cx - cr * 0.35, cy - cr * 0.4, 1, cx, cy, cr);
    g.addColorStop(0, w.light); g.addColorStop(0.6, w.base); g.addColorStop(1, w.dark);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1; ctx.stroke();
    fitText(w.name, cx, b.y + b.h * 0.79, b.w - 6, b.selected ? '#fff2cc' : '#d9c09a', 10, '700');
    ctx.restore(); return;
  }

  // Envelope color swatch buttons
  if (b.isEnv) {
    const e = ENVELOPES[b.envIdx];
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fillStyle = b.selected ? 'rgba(76,40,18,0.96)' : 'rgba(24,13,8,0.85)';
    ctx.fill();
    ctx.strokeStyle = b.selected ? '#ffe07a' : 'rgba(210,166,96,0.35)';
    ctx.lineWidth = b.selected ? 2.4 : 1.2; ctx.stroke();
    roundRectPath(ctx, b.x + b.w * 0.26, b.y + 5, b.w * 0.48, b.h * 0.44, 3);
    ctx.fillStyle = e.color; ctx.fill();
    ctx.strokeStyle = e.dark; ctx.lineWidth = 1; ctx.stroke();
    fitText(e.short, b.x + b.w / 2, b.y + b.h * 0.79, b.w - 6, b.selected ? '#fff2cc' : '#d9c09a', 10, '700');
    ctx.restore(); return;
  }

  // Reward button
  if (b.isReward) {
    roundRectPath(ctx, b.x, b.y, b.w, b.h, 11);
    const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    if (b.disabled) { g.addColorStop(0, '#3c3228'); g.addColorStop(1, '#251e17'); }
    else { g.addColorStop(0, '#5e2d74'); g.addColorStop(1, '#351843'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = b.disabled ? '#6e5d4c' : '#e3a8ff'; ctx.lineWidth = 1.6; ctx.stroke();
    const lines = b.label.split(' ');
    const line1 = G.rewardUsed ? 'Perfect Press' : (b.label.indexOf('Free') === 0 ? 'Free' : 'Watch Ad:');
    const line2 = G.rewardUsed ? 'Used' : (b.label.indexOf('Free') === 0 ? 'Perfect Press' : 'Perfect Press');
    fitText(line1 + (b.w > 195 && !G.rewardUsed ? '' : ''), b.x + b.w / 2, b.y + b.h * 0.23, b.w - 10, '#f6dcff', 11.5, '700');
    if (!G.rewardUsed) fitText(line2, b.x + b.w / 2, b.y + b.h * 0.48, b.w - 10, '#ffffff', 12, '800');
    fitText(G.rewardUsed ? 'Per Order' : '+80 Coins · 3-Star', b.x + b.w / 2, b.y + b.h * (G.rewardUsed ? 0.62 : 0.79), b.w - 8, b.disabled ? '#c8b5d0' : '#ffe082', 9.5, '700');
    ctx.restore(); return;
  }

  // Standard dark buttons
  roundRectPath(ctx, b.x, b.y, b.w, b.h, r);
  ctx.fillStyle = down ? 'rgba(70,42,18,0.95)' : (hover ? 'rgba(54,32,16,0.95)' : 'rgba(26,15,9,0.88)');
  ctx.fill();
  ctx.strokeStyle = b.selected ? '#ffd45e' : 'rgba(222,178,102,0.55)'; ctx.lineWidth = b.selected ? 2 : 1.4; ctx.stroke();

  if (b.icon === 'music') {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const col = b.on ? '#ffd66b' : 'rgba(200,170,130,0.45)';
    ctx.fillStyle = col; ctx.strokeStyle = col;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.ellipse(cx - 6, cy + 7, 4.8, 3.6, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6, cy + 4, 4.8, 3.6, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx - 2, cy + 7); ctx.lineTo(cx - 2, cy - 9); ctx.lineTo(cx + 10, cy - 12); ctx.lineTo(cx + 10, cy + 4); ctx.stroke();
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(cx - 2, cy - 8); ctx.lineTo(cx + 10, cy - 11); ctx.stroke();
    if (!b.on) {
      ctx.strokeStyle = '#ff7b6b'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(b.x + 9, b.y + b.h - 9); ctx.lineTo(b.x + b.w - 9, b.y + 9); ctx.stroke();
    }
  } else if (b.icon === 'sfx') {
    const cx = b.x + b.w / 2 - 4, cy = b.y + b.h / 2;
    ctx.fillStyle = b.on ? '#ffd66b' : 'rgba(200,170,130,0.45)';
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 4); ctx.lineTo(cx - 4, cy - 4); ctx.lineTo(cx + 2, cy - 10);
    ctx.lineTo(cx + 2, cy + 10); ctx.lineTo(cx - 4, cy + 4); ctx.lineTo(cx - 9, cy + 4); ctx.closePath(); ctx.fill();
    if (b.on) {
      ctx.strokeStyle = '#ffd66b'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(cx + 3, cy, 6.5, -0.85, 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 3, cy, 11, -0.8, 0.8); ctx.stroke();
    } else {
      ctx.strokeStyle = '#ff7b6b'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(b.x + 9, b.y + b.h - 9); ctx.lineTo(b.x + b.w - 9, b.y + 9); ctx.stroke();
    }
  } else if (b.icon === 'pause') {
    ctx.fillStyle = '#f2cf7e';
    roundRectPath(ctx, b.x + b.w / 2 - 9, b.y + 12, 6, b.h - 24, 2); ctx.fill();
    roundRectPath(ctx, b.x + b.w / 2 + 3, b.y + 12, 6, b.h - 24, 2); ctx.fill();
  } else if (b.icon === 'close') {
    ctx.strokeStyle = '#f4d28a'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(b.x + 15, b.y + 15); ctx.lineTo(b.x + b.w - 15, b.y + b.h - 15);
    ctx.moveTo(b.x + b.w - 15, b.y + 15); ctx.lineTo(b.x + 15, b.y + b.h - 15); ctx.stroke();
  } else if (b.icon === 'next') {
    textCenter('»', b.x + b.w / 2, b.y + b.h * 0.34, '#f5d07c', 20, '800');
    fitText('More', b.x + b.w / 2, b.y + b.h * 0.78, b.w - 4, '#e3c493', 9.5, '700');
  } else {
    fitText(b.label, b.x + b.w / 2, b.y + b.h / 2, b.w - 12, '#f7e2ba', b.h >= 56 ? 16 : 13, '700');
  }
  ctx.restore();
}

function drawTopStageCapsules(L) {
  const c = L.capsules;
  const n = 4, gap = 6;
  const cw = (c.w - (n - 1) * gap) / n;
  const curIdx = PHASE_LIST.findIndex((p) => p.id === G.phase);
  for (let i = 0; i < n; i++) {
    const x = c.x + i * (cw + gap), y = c.y, h = c.h;
    const isCur = i === curIdx, isDone = i < curIdx;
    let prog = isDone ? 1 : 0;
    if (isCur) {
      if (G.phase === 'melt') prog = G.melt / 100;
      else if (G.phase === 'pour') prog = clamp(G.pourRatio / 1.0, 0, 1);
      else if (G.phase === 'press') prog = G.pressReleased ? 1 : clamp(G.charge / G.zoneCenter, 0, 1);
      else prog = 1;
    }
    roundRectPath(ctx, x, y, cw, h, h / 2);
    ctx.fillStyle = isCur ? 'rgba(58,32,12,0.95)' : (isDone ? 'rgba(74,52,20,0.85)' : 'rgba(22,12,7,0.82)');
    ctx.fill();
    if (prog > 0.005) {
      ctx.save();
      roundRectPath(ctx, x, y, cw, h, h / 2); ctx.clip();
      ctx.fillStyle = isCur ? '#f2c04e' : 'rgba(176,132,46,0.72)';
      ctx.fillRect(x, y, cw * prog, h);
      ctx.restore();
    }
    roundRectPath(ctx, x, y, cw, h, h / 2);
    ctx.strokeStyle = isCur ? '#ffe596' : 'rgba(210,168,96,0.38)'; ctx.lineWidth = isCur ? 2 : 1.1; ctx.stroke();

    // Two-color clipped text so label stays legible across progress fill
    const label = PHASE_LIST[i].label;
    const px = fitFontSize(label, cw - 14, c.h > 32 ? 12 : 11, '800', false, 8);
    setFont(px, '800', false); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = isDone ? '#fff0c8' : '#e7d2ae';
    ctx.fillText(label, x + cw / 2, y + h / 2 + 0.5);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, cw * prog, h); ctx.clip();
    ctx.fillStyle = '#2a1503';
    ctx.fillText(label, x + cw / 2, y + h / 2 + 0.5);
    ctx.restore();
  }
}

function drawOrderCard(L) {
  const o = L.orderRect;
  if (!o) return;
  roundRectPath(ctx, o.x, o.y, o.w, o.h, 12);
  ctx.fillStyle = 'rgba(28,15,9,0.92)'; ctx.fill();
  ctx.strokeStyle = G.mode === 'rush' ? '#d8a447' : 'rgba(216,164,71,0.65)'; ctx.lineWidth = 1.8; ctx.stroke();

  if (G.mode === 'rush') {
    const tWax = WAXES[G.order.wax], tEnv = ENVELOPES[G.order.env];
    // Mini target wax seal badge
    const sr = Math.min(21, o.h * 0.38);
    ctx.beginPath(); ctx.arc(o.x + sr + 9, o.y + o.h / 2, sr, 0, Math.PI * 2);
    ctx.fillStyle = tWax.base; ctx.fill();
    ctx.strokeStyle = tWax.light; ctx.lineWidth = 1.8; ctx.stroke();
    drawEmblemIcon(ctx, o.x + sr + 9, o.y + o.h / 2, sr * 0.62, G.order.design, '#fff0c2');
    const tx = o.x + sr * 2 + 16, tw = o.w - sr * 2 - 24;
    const line1 = (G.order.endless ? 'Endless Order #' + G.level : 'Customer Order #' + G.level) + ' · ' + G.order.customer;
    fitText(line1, tx, o.y + (o.h > 50 ? 15 : 13), tw, '#ffe29a', 11.5, '800', 'left');
    // Color dots + labels on line 2
    const txt = tWax.name + ' Wax · ' + tEnv.short + ' Envelope';
    setFont(11, '700', false);
    const waxColorName = tWax.name;
    fitText(waxColorName + ' Wax · ' + tEnv.short + ' Env.', tx, o.y + (o.h > 50 ? o.h - 16 : o.h - 12), tw, '#f3e4c8', 11, '700', 'left');
    // Wax dot right edge accent
    ctx.beginPath(); ctx.arc(o.x + o.w - 10, o.y + o.h / 2, 4, 0, Math.PI * 2); ctx.fillStyle = tWax.rim; ctx.fill();
  } else {
    drawEmblemIcon(ctx, o.x + 26, o.y + o.h / 2, Math.min(17, o.h * 0.32), G.selectedDesign, '#f4cf76');
    const tx = o.x + 48, tw = o.w - 56;
    fitText('Cozy Atelier', tx, o.y + (o.h > 50 ? 15 : 14), tw, '#ffe29a', 13, '800', 'left');
    fitText('Free DIY · ' + ENVELOPES[G.selectedEnv].name + ' Envelope', tx, o.y + (o.h > 50 ? o.h - 15 : o.h - 12), tw, '#e4d3b3', 10.5, '600', 'left');
  }
}

function drawCoinsPill(L) {
  if (!L.coinsRect) return;
  const r = L.coinsRect;
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = 'rgba(24,13,7,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(222,178,102,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
  const cx = r.x + 17, cy = r.y + r.h / 2;
  ctx.beginPath(); ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
  const cg = ctx.createLinearGradient(cx - 9, cy - 9, cx + 9, cy + 9);
  cg.addColorStop(0, '#ffe89c'); cg.addColorStop(1, '#c4861e');
  ctx.fillStyle = cg; ctx.fill();
  ctx.strokeStyle = '#7a4c0b'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 5.5, 0, Math.PI * 2); ctx.stroke();
  fitText(String(G.coins), r.x + r.w * 0.60, cy, r.w - 34, '#ffe49e', 14, '800');
}

function drawRewardSlotSummary(L) {
  if (G.mode !== 'rush' || G.phase !== 'reveal' || !L.rewardSlot) return;
  const r = L.rewardSlot;
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 11);
  ctx.fillStyle = 'rgba(58,36,12,0.94)'; ctx.fill();
  ctx.strokeStyle = '#e8b952'; ctx.lineWidth = 1.8; ctx.stroke();
  fitText('+' + G.lastEarnedCoins + ' Coins', r.x + r.w / 2, r.y + r.h * 0.34, r.w - 10, '#ffe07a', 15, '800');
  fitText('Base +' + G.lastBaseCoins + ' · Bonus +' + G.lastBonusCoins, r.x + r.w / 2, r.y + r.h * 0.73, r.w - 8, '#f2d9ad', 10, '600');
}

function renderPlay(L) {
  drawStageScene(L);
  drawTopStageCapsules(L);
  drawOrderCard(L);
  drawCoinsPill(L);
  drawRewardSlotSummary(L);
}

function drawConfettiLayer() {
  for (const p of G.particles) {
    ctx.save();
    ctx.globalAlpha = clamp(p.life / 0.8, 0, 1);
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    if (p.star) drawStarShape(0, 0, p.size, p.color);
    else { ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64); }
    ctx.restore();
  }
}

// ---------------- Menu, Pause, Album ----------------
function renderMenu(L) {
  drawSideDecor(L);
  drawCoinsPill(L);
  const hs = L.heroSeal;
  const mw = Math.min(L.W - 24, hs.r * 5.0), mh = hs.r * 2.18;
  const key = Math.round(mw) + 'x' + Math.round(mh) + ':menu';
  if (G.lastMatKey !== key || !G.matCanvas) {
    G.matCanvas = document.createElement('canvas');
    renderVelvetMat(G.matCanvas, mw, mh, false);
    G.lastMatKey = key;
  }
  roundRectPath(ctx, (L.W - mw) / 2 + 4, hs.cy - mh * 0.42 + 8, mw, mh, 24);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
  ctx.drawImage(G.matCanvas, (L.W - mw) / 2, hs.cy - hs.r * 0.04 - mh / 2, mw, mh);

  if (!L.portrait && hs.r > 52) {
    drawLadle(ctx, Math.max(74, hs.cx - hs.r * 2.4), hs.cy + hs.r * 0.42, -0.22, 0, 0.8, 0.1, G.time, hs.r / 112);
  }
  drawSealRelief(ctx, hs.cx, hs.cy, hs.r, 0, 0, { seed: 17, petalAmp: 0.062, shine: -1.1 + ((G.time * 0.55) % 1) * 2.2, gilded: true });

  const titleY = L.menuTitleY;
  const titleSize = fitFontSize(GAME_TITLE, L.W - 44, L.portrait ? 34 : 46, '700', true, 20);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  setFont(titleSize, '700', true);
  ctx.fillStyle = 'rgba(12,5,2,0.7)'; ctx.fillText(GAME_TITLE, L.W / 2 + 2, titleY + 3);
  const tg = ctx.createLinearGradient(0, titleY - titleSize * 0.6, 0, titleY + titleSize * 0.6);
  tg.addColorStop(0, '#fff4c8'); tg.addColorStop(0.45, '#f4c963'); tg.addColorStop(0.75, '#c98c26'); tg.addColorStop(1, '#ffdf85');
  ctx.fillStyle = tg; ctx.fillText(GAME_TITLE, L.W / 2, titleY);
  ctx.restore();
  const sloganY = titleY + titleSize * 0.82;
  textCenter('Melt. Press. Reveal.', L.W / 2, sloganY, '#f6dfba', L.portrait ? 15 : 17, '600', true);
  {
    const sPx = L.portrait ? 15 : 17;
    setFont(sPx, '600', true);
    const sw = ctx.measureText('Melt. Press. Reveal.').width;
    const lx = L.W / 2 - sw / 2 - 32, rx = L.W / 2 + sw / 2 + 32;
    if (lx > 32 && rx < L.W - 32) {
      drawSealRelief(ctx, lx, sloganY, 15, 1, 4, { petalAmp: 0.05 });
      drawSealRelief(ctx, rx, sloganY, 15, 2, 1, { petalAmp: 0.05 });
    }
  }

  // Feature strap just above mode toggle
  const segBtn = G.buttons.find((b) => b.id === 'modeRush');
  if (segBtn) fitText('12 Original Crests · 6 Wax Colors · 2 Modes', L.W / 2, segBtn.y - 14, L.W - 40, '#dfbf86', 11.5, '700');

  // 12-slot mini album preview strip inside L.prevRect
  const pr = L.prevRect;
  const availH = Math.max(40, pr.bottom - pr.cellAreaTop);
  const gap = 7, cols = 6, rows = 2;
  const cell = Math.min(40, (availH - 6) / 2, (Math.min(L.W - 40, 520) - 5 * gap) / 6);
  const totalW = cell * cols + gap * (cols - 1);
  const sx = (L.W - totalW) / 2;
  const totalStars = G.starsMap.reduce((a, b) => a + b, 0);
  textCenter('Stamp Album · ' + G.unlocked.filter(Boolean).length + '/12 Unlocked · ' + totalStars + ' Stars', L.W / 2, pr.top + 10, '#e5c58c', 10.5, '700');
  for (let i = 0; i < 12; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    const x = sx + col * (cell + gap) + cell / 2, y = pr.cellAreaTop + cell / 2 + row * (cell + 6);
    if (G.unlocked[i]) drawSealRelief(ctx, x, y, cell * 0.47, G.unlockedWax[i] >= 0 ? G.unlockedWax[i] : (i % 6), i, { petalAmp: 0.04, seed: i * 7 });
    else {
      ctx.beginPath(); ctx.arc(x, y, cell * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(22,12,7,0.78)'; ctx.fill();
      ctx.strokeStyle = 'rgba(212,168,98,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
      drawEmblemIcon(ctx, x, y, cell * 0.22, i, 'rgba(200,162,104,0.24)');
    }
  }
}

function renderPauseOverlay(L) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,6,3,0.68)'; ctx.fillRect(0, 0, L.W, L.H);
  const cw = Math.min(L.W - 36, 420), ch = 210, cx = L.W / 2 - cw / 2, cy = L.H * 0.58 - 125;
  roundRectPath(ctx, cx, cy, cw, ch, 20);
  ctx.fillStyle = 'rgba(38,20,11,0.97)'; ctx.fill();
  ctx.strokeStyle = '#e0b158'; ctx.lineWidth = 2.2; ctx.stroke();
  textCenter('Paused', L.W / 2, cy + 40, '#ffe4a6', 32, '700', true);
  textCenter('Paused — Tap to Continue', L.W / 2, cy + 84, '#f7e6c8', 16, '700');
  textCenter('Press Space or tap Resume', L.W / 2, cy + 112, '#cdb38a', 13, '600');
  textCenter('M Music · S Sound · R Restart', L.W / 2, cy + ch - 20, '#bfa074', 12, '600');
  ctx.restore();
}

function renderAlbumModal(L) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,5,2,0.74)'; ctx.fillRect(0, 0, L.W, L.H);
  const r = L.albumRect;
  roundRectPath(ctx, r.x, r.y, r.w, r.h, 20);
  const bg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  bg.addColorStop(0, '#3c2112'); bg.addColorStop(1, '#211208');
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = '#e0b158'; ctx.lineWidth = 2.2; ctx.stroke();

  textCenter('Stamp Album', r.x + r.w / 2, r.y + 32, '#ffe49e', 26, '700', true);
  const unlockedN = G.unlocked.filter(Boolean).length, starsSum = G.starsMap.reduce((a, b) => a + b, 0);
  textCenter('Unlocked ' + unlockedN + '/12  ·  ' + starsSum + '/36 Stars  ·  ' + G.coins + ' Coins', r.x + r.w / 2, r.y + 62, '#e7cfa4', 13, '700');

  const cols = 4, rows = 3;
  const padX = 18, gapX = 12, gapY = 12;
  const gridTop = r.y + 82;
  const gridBottom = r.y + r.h - 44;
  const cellW = (r.w - padX * 2 - gapX * (cols - 1)) / cols;
  const cellH = (gridBottom - gridTop - gapY * (rows - 1)) / rows;
  for (let i = 0; i < 12; i++) {
    const cx = r.x + padX + (i % cols) * (cellW + gapX);
    const cy = gridTop + Math.floor(i / cols) * (cellH + gapY);
    const un = G.unlocked[i];
    roundRectPath(ctx, cx, cy, cellW, cellH, 12);
    ctx.fillStyle = un ? 'rgba(88,42,24,0.65)' : 'rgba(16,9,5,0.68)'; ctx.fill();
    ctx.strokeStyle = un ? 'rgba(244,204,110,0.72)' : 'rgba(160,126,78,0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
    const sr = Math.min(cellW * 0.28, (cellH - 30) * 0.46);
    if (un) {
      drawSealRelief(ctx, cx + cellW / 2, cy + cellH * 0.43, sr, G.unlockedWax[i] >= 0 ? G.unlockedWax[i] : (i % 6), i, { petalAmp: 0.052, seed: i * 11 + 3 });
      fitText(DESIGNS[i].short, cx + cellW / 2, cy + cellH - 19, cellW - 8, '#ffe5ad', 10.5, '700');
      const st = G.starsMap[i];
      for (let s = 0; s < 3; s++) {
        drawStarShape(cx + cellW / 2 + (s - 1) * 13, cy + 12, 5.2, s < st ? '#ffd84d' : 'rgba(120,90,50,0.4)');
      }
    } else {
      ctx.beginPath(); ctx.arc(cx + cellW / 2, cy + cellH * 0.42, sr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(52,34,20,0.85)'; ctx.fill();
      ctx.strokeStyle = 'rgba(170,134,84,0.35)'; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]);
      textCenter('?', cx + cellW / 2, cy + cellH * 0.42, 'rgba(232,198,140,0.65)', sr * 1.05, '700', true);
      fitText('Locked', cx + cellW / 2, cy + cellH - 15, cellW - 8, '#a88c64', 10, '600');
    }
  }
  textCenter('Complete seals to unlock all 12 original emblems', r.x + r.w / 2, r.y + r.h - 21, '#d2b485', 11.5, '600');
  ctx.restore();
}

function drawPhaseBanner(L) {
  const t = G.phaseBannerT;
  const alpha = Math.min(1, t * 1.4) * 0.95;
  const bw = Math.min(L.safeW - 60, Math.max(230, G.phaseBanner.length * 8.0));
  const by = (L.dock ? L.dock.y - 16 : L.H - 20);
  ctx.save();
  ctx.globalAlpha = alpha;
  roundRectPath(ctx, (L.W - bw) / 2, by - 17, bw, 34, 17);
  ctx.fillStyle = 'rgba(34,18,8,0.90)'; ctx.fill();
  ctx.strokeStyle = 'rgba(244,198,100,0.78)'; ctx.lineWidth = 1.5; ctx.stroke();
  fitText(G.phaseBanner, L.W / 2, by, bw - 24, '#ffe6a8', 13, '700');
  ctx.restore();
}

function drawParticlesLayer() {
  // Sparks (additive feel via bright fills)
  for (const p of G.sparks) {
    ctx.globalAlpha = clamp(p.life / 0.7, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }

  // Ambient candle embers
  for (const e of G.embers) {
    ctx.globalAlpha = clamp(e.life, 0, 0.65);
    ctx.fillStyle = '#ffbe5c';
    ctx.beginPath(); ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}



// ---------------- Button Actions & Input ----------------
function handleButton(id) {
  if (id === 'musicToggle') { G.musicOn = !G.musicOn; AudioEng.unlock(); AudioEng.sync(); saveLocal(); return; }
  if (id === 'sfxToggle') { G.sfxOn = !G.sfxOn; AudioEng.unlock(); AudioEng.sync(); AudioEng.click(); saveLocal(); return; }
  if (G.albumOpen) {
    if (id === 'closeAlbum') G.albumOpen = false;
    return;
  }
  if (G.userPaused || G.blurPaused) {
    if (id === 'resumeBtn') resumeFromPause();
    return;
  }
  if (id === 'pauseBtn') {
    G.userPaused = true; clearHoldInputs(); AudioEng.sync(); return;
  }
  if (id === 'albumBtn') {
    G.albumOpen = true; clearHoldInputs(); AudioEng.click(); return;
  }
  if (G.screen === 'menu') {
    if (id === 'modeRush') { G.menuMode = 'rush'; AudioEng.unlock(); AudioEng.click(); }
    else if (id === 'modeCozy') { G.menuMode = 'cozy'; AudioEng.unlock(); AudioEng.click(); }
    else if (id === 'playBtn') { AudioEng.unlock(); AudioEng.click(); startLevel(1, G.menuMode); }
    return;
  }
  // Play screen
  if (id.indexOf('crest-') === 0 && id !== 'crestNext') {
    const k = Number(id.split('-')[1]);
    const b = G.buttons.find((bb) => bb.id === id);
    const di = b && b.crestIdx !== undefined ? b.crestIdx : G.crestChoices[k];
    if (di !== undefined) { G.selectedDesign = di; AudioEng.click(); }
    return;
  }
  if (id === 'crestNext') {
    G.cozyWinStart = (G.cozyWinStart + 4) % 12;
    G.selectedDesign = G.cozyWinStart;
    AudioEng.click(); return;
  }
  if (id.indexOf('wax-') === 0) {
    const b = G.buttons.find((bb) => bb.id === id);
    const wi = b ? b.waxIdx : Number(id.split('-')[1]);
    if (G.phase !== 'reveal' && wi >= 0) { G.selectedWax = wi; AudioEng.click(); }
    return;
  }
  if (id.indexOf('env-') === 0) {
    const b = G.buttons.find((bb) => bb.id === id);
    const ei = b ? b.envIdx : Number(id.split('-')[1]);
    G.selectedEnv = ei; AudioEng.click(); return;
  }
  if (id === 'reward') { triggerRewardAd(); return; }
  if (id === 'nextOrder') { requestNextOrder(); return; }
}

function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  const cx = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
  const cy = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
  return { x: cx - r.left, y: cy - r.top };
}

function findButtonAt(x, y) {
  computeLayout();
  for (let i = G.buttons.length - 1; i >= 0; i--) {
    const b = G.buttons[i];
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

function onPointerDown(x, y) {
  AudioEng.unlock();
  G.pointerX = x; G.pointerY = y;
  // Paused overlay: tap anywhere resumes (respecting pause state)
  if (G.blurPaused || G.userPaused) { resumeFromPause(); return; }
  if (G.albumOpen) {
    const b = findButtonAt(x, y);
    if (b) handleButton(b.id);
    return;
  }
  const b = findButtonAt(x, y);
  if (b) {
    G.pressedBtn = b.id;
    if (b.isAction && b.id === 'actionMain') {
      if (G.phase === 'melt') G.actionHeld = true;
      else if (G.phase === 'pour') { G.actionHeld = true; G.pouring = true; }
      else if (G.phase === 'press') { G.actionHeld = true; G.pressEngaged = true; }
      return;
    }
    handleButton(b.id);
    computeLayout();
    return;
  }
  // Stage interaction (spoon/melt zone, pour above ring, press hold)
  if (G.screen === 'play') {
    const L = G.layout;
    G.pressedInStage = y >= L.stageTop && y <= L.dock.y;
    if (!G.pressedInStage) return;
    if (G.phase === 'melt') {
      G.pointerDown = true; G.heatHeld = true;
      G.spoonOffsetX = clamp(x - G.ladleX, -24, 24) * 0.5;
      G.spoonOffsetY = clamp(y - G.ladleY, -18, 18) * 0.5;
    } else if (G.phase === 'pour') {
      if (G.pourFinishTimer < 0) {
        G.pointerDown = true; G.pouring = true;
        G.spoonOffsetX = clamp((x - L.seal.cx) * 0.35, -L.targetR * 0.6, L.targetR * 0.6);
      }
    } else if (G.phase === 'press') {
      G.pointerDown = true; G.pressEngaged = true;
    }
  }
}

function onPointerMove(x, y) {
  G.pointerX = x; G.pointerY = y;
  const b = findButtonAt(x, y);
  G.hoverBtn = b ? b.id : null;
  if (G.pointerDown && G.screen === 'play') {
    if (G.phase === 'melt') {
      G.spoonOffsetX = clamp((x - L_sealX()) * 0.12, -26, 26);
    } else if (G.phase === 'pour') {
      G.spoonOffsetX = clamp((x - L_sealX()) * 0.4, -G.targetR * 0.7, G.targetR * 0.7);
    }
  }
}

function onPointerUp(x, y) {
  const wasPouring = G.pouring || G.actionHeld || (G.pointerDown && G.pressedInStage);
  const wasPressEngaged = G.pressEngaged;
  G.pointerDown = false; G.heatHeld = false; G.actionHeld = false; G.pressEngaged = false;
  if (G.phase === 'pour') {
    G.pouring = false;
    if (wasPouring && !G.userPaused && !G.blurPaused && G.adPauseCount === 0 && G.pourRatio >= 0.85 && G.pourFinishTimer < 0) {
      finishPour();
    }
  } else if (G.phase === 'press') {
    if (wasPressEngaged && G.screen === 'play' && !isFrozen() && G.phaseTime > 0.05) releasePress();
  }
  G.pressedBtn = null;
  G.spoonOffsetX *= 0.4;
}

canvas.addEventListener('mousedown', (e) => { const p = canvasPoint(e); onPointerDown(p.x, p.y); });
window.addEventListener('mousemove', (e) => { const p = canvasPoint(e); onPointerMove(p.x, p.y); });
window.addEventListener('mouseup', (e) => { const p = canvasPoint(e); onPointerUp(p.x, p.y); });
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); const p = canvasPoint(e); onPointerDown(p.x, p.y); }, { passive: false });
window.addEventListener('touchmove', (e) => { if (G.pointerDown) e.preventDefault(); const p = canvasPoint(e); onPointerMove(p.x, p.y); }, { passive: false });
window.addEventListener('touchend', (e) => { e.preventDefault(); onPointerUp(G.pointerX, G.pointerY); }, { passive: false });

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat) return;
    AudioEng.unlock();
    if (G.blurPaused || G.userPaused) { resumeFromPause(); return; }
    if (G.albumOpen) { G.albumOpen = false; return; }
    if (G.screen === 'menu') { AudioEng.click(); startLevel(1, G.menuMode); return; }
    G.spaceHeld = true;
    if (G.phase === 'pour') G.pouring = true;
    if (G.phase === 'press') G.pressEngaged = true;
  } else if (e.code === 'KeyM') {
    G.musicOn = !G.musicOn; AudioEng.unlock(); AudioEng.sync(); saveLocal();
  } else if (e.code === 'KeyS') {
    G.sfxOn = !G.sfxOn; AudioEng.unlock(); AudioEng.sync(); saveLocal();
  } else if (e.code === 'KeyR') {
    if (G.screen === 'play' && G.adPauseCount === 0) { startLevel(G.level, G.mode, G.mode === 'cozy' ? G.selectedDesign : undefined); AudioEng.click(); }
  } else if (e.code === 'Escape') {
    if (G.albumOpen) { G.albumOpen = false; return; }
    if (G.blurPaused || G.userPaused) { resumeFromPause(); return; }
    if (G.screen === 'play') { G.userPaused = !G.userPaused; clearHoldInputs(); AudioEng.sync(); }
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    G.spaceHeld = false;
    if (G.phase === 'pour') {
      G.pouring = false;
      if (G.screen === 'play' && G.pourRatio >= 0.85 && G.pourFinishTimer < 0 && !isFrozen()) finishPour();
    } else if (G.phase === 'press') {
      const pe = G.pressEngaged; G.pressEngaged = false;
      if (pe && G.screen === 'play' && !isFrozen()) releasePress();
    }
  }
});

window.addEventListener('blur', triggerBlurPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) triggerBlurPause(); });
window.addEventListener('resize', () => { resize(); render(); });

if (window.GameBridge && window.GameBridge.init) {
  window.GameBridge.init({
    setAdPaused,
    onExternalPause(flag) {
      if (window.GameBridge && window.GameBridge.mode === 'gm') {
        G.gmPaused = !!flag;
        clearHoldInputs();
        AudioEng.sync();
      } else setAdPaused(!!flag);
    },
    onSdkReady() {}
  });
}

// ---------------- Debug & Capture API ----------------
window.__game = {
  state() {
    computeLayout();
    const mute = G.blurPaused || G.userPaused || G.gmPaused || G.adPauseCount > 0 || document.hidden;
    const mg = (G.musicOn && !mute) ? 0.22 : 0, sg = (G.sfxOn && !mute) ? 0.55 : 0;
    return {
      title: GAME_TITLE, screen: G.screen, menuMode: G.menuMode, mode: G.mode, level: G.level,
      phase: G.phase, phaseLabel: G.phase.toUpperCase(), phaseTime: G.phaseTime,
      buttons: G.buttons.map((b) => ({ id: b.id, label: b.label, subLabel: b.subLabel || '', x: b.x, y: b.y, w: b.w, h: b.h, selected: !!b.selected, disabled: !!b.disabled })),
      meltPct: G.melt, heatHeld: G.heatHeld,
      pourRatio: G.pourRatio, pourPct: G.pourRatio * 100, targetR: G.layout.targetR, poolR: G.poolR, pouring: G.pouring, pourFinishTimer: G.pourFinishTimer,
      charge: G.charge, zone: { start: G.zoneCenter - G.zoneHalf, end: G.zoneCenter + G.zoneHalf, center: G.zoneCenter, half: G.zoneHalf },
      pressReleased: G.pressReleased, pressEngaged: G.pressEngaged, pressStars: G.pressStars, starsEarned: G.starsEarned, lastBanner: G.lastBanner,
      selectedDesign: G.selectedDesign, designUsed: G.designUsed, designName: DESIGNS[G.designUsed].name, selectedWax: G.selectedWax, waxName: WAXES[G.selectedWax].name, selectedEnv: G.selectedEnv,
      order: { design: G.order.design, wax: G.order.wax, env: G.order.env, zoneHalf: G.order.zoneHalf, customer: G.order.customer, level: G.level },
      ordersCount: ORDERS.length, crestChoices: G.crestChoices.slice(),
      coins: G.coins, rewardCount: G.rewardCount, rewardUsed: G.rewardUsed, lastBaseCoins: G.lastBaseCoins, lastBonusCoins: G.lastBonusCoins, lastEarnedCoins: G.lastEarnedCoins,
      collection: G.unlocked.map((u, i) => ({ unlocked: u, stars: G.starsMap[i], name: DESIGNS[i].name })),
      unlocked: G.unlocked.slice(), starsMap: G.starsMap.slice(), unlockedCount: G.unlocked.filter(Boolean).length,
      musicOn: G.musicOn, sfxOn: G.sfxOn, audioMuted: mute, audioGains: { music: mg, sfx: sg }, audioUnlocked: AudioEng.isUnlocked(),
      userPaused: G.userPaused, blurPaused: G.blurPaused, adPaused: G.adPauseCount > 0, adPauseCount: G.adPauseCount, gmPaused: G.gmPaused, albumOpen: G.albumOpen,
      frozen: isFrozen() || G.adPauseCount > 0, elapsed: G.elapsed, particles: G.particles.length + G.sparks.length,
      ladleCss: { x: G.ladleX, y: G.ladleY, angle: G.ladleAngle }, burnerCss: G.layout.burner || null,
      sealCss: { cx: G.layout.seal ? G.layout.seal.cx : VW / 2, cy: G.layout.seal ? G.layout.seal.cy : VH / 2, r: G.layout.targetR },
      safeZone: { x: G.layout.safeX, w: G.layout.safeW, h: G.layout.H },
      lastToast: G.lastToast, toast: G.toastTimer > 0 ? G.toast : '',
      bridgeMode: (window.GameBridge && window.GameBridge.mode) || 'none',
      layout: { portrait: G.layout.portrait, env: G.layout.env, matRect: G.layout.matRect }
    };
  },
  tapButton(id) { computeLayout(); handleButton(id); computeLayout(); render(); return true; },
  startForCapture(level, mode, designIdx) { startLevel(level || 1, mode || 'rush', designIdx); render(); },
  setManualStep(b) { G.manualStep = !!b; },
  stepSeconds(dt) { let rem = Math.max(0, dt || 0); if (rem === 0) { stepLogic(0); } while (rem > 1e-6) { const h = Math.min(rem, 1 / 60); stepLogic(h); rem -= h; } computeLayout(); },
  renderNow() { computeLayout(); render(); },
  advanceCapture(dt) { stepLogic(dt); render(); return canvas.toDataURL('image/jpeg', 0.92); },
  resetSave() {
    G.coins = 0; G.unlocked = new Array(12).fill(false); G.unlockedWax = new Array(12).fill(-1); G.starsMap = new Array(12).fill(0); G.levelBest = new Array(12).fill(0);
    G.rewardCount = 0; saveLocal();
  },
  setMeltProgress(p) { G.melt = clamp(p, 0, 100); computeLayout(); render(); },
  setPourRatio(r) { G.pourRatio = clamp(r, 0, 1.15); G.poolR = G.pourRatio * G.targetR; computeLayout(); render(); },
  setCharge(v) { G.charge = clamp(v, 0, 1); G.stampLift = Math.max(0.16, 0.85 - G.charge * 0.72); computeLayout(); render(); },
  forceReveal(stars) {
    if (G.phase !== 'reveal') {
      G.melt = 100; G.poolR = G.targetR; G.pourRatio = 1; G.pourDoneRatio = 1;
      if (G.phase !== 'press') enterPhase('press');
      G.charge = stars === 1 ? 0.05 : (stars === 2 ? G.zoneCenter + G.zoneHalf * 1.7 : G.zoneCenter);
      releasePress();
    }
    enterPhase('reveal');
    G.revealTime = 1.3; G.starsPopped = G.starsEarned; G.stampLift = 1;
    computeLayout(); render();
  }
};

loadSave();
resize();
render();
(function loop(ts) {
  if (!G.rafLast) G.rafLast = ts || performance.now();
  const now = ts || performance.now();
  const dt = Math.min(0.05, Math.max(0, (now - G.rafLast) / 1000));
  G.rafLast = now;
  if (!G.manualStep) stepLogic(dt);
  render();
  requestAnimationFrame(loop);
})(performance.now());

/* Frost & Glow Studio — procedural ice, LED sculpture, tool & winter art */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)));
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    const v = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  function rgba(hex, a) {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }
  function mixHex(h1, h2, t) {
    const a = hexToRgb(h1), b = hexToRgb(h2);
    const c = (i) => Math.round(a[i] + (b[i] - a[i]) * t);
    return `rgb(${c(0)},${c(1)},${c(2)})`;
  }
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    const c = (v) => Math.round(clamp(v + (t - v) * p, 0, 255));
    return `rgb(${c(r)},${c(g)},${c(b)})`;
  }

  const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';
  function font(g, px, weight) {
    g.font = `${weight || 800} ${Math.round(px)}px ${FONT}`;
  }
  function fitFont(g, text, maxW, basePx, weight) {
    let px = basePx;
    while (px > 9) {
      font(g, px, weight);
      if (g.measureText(text).width <= maxW) return px;
      px -= 0.5;
    }
    font(g, px, weight);
    return px;
  }

  function drawStar(g, cx, cy, r, fill, stroke, lineW) {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? r : r * 0.46;
      const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lineW || Math.max(1.5, r * 0.12); g.lineJoin = 'round'; g.stroke(); }
  }

  function sparkle(g, x, y, r, color) {
    g.save();
    g.fillStyle = color || '#ffffff';
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
    g.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
    g.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
    g.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
    g.fill();
    g.restore();
  }

  function drawSnowflake(g, cx, cy, r, color, lw) {
    g.save();
    g.translate(cx, cy);
    g.strokeStyle = color;
    g.lineWidth = lw || Math.max(1, r * 0.11);
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -r);
      g.moveTo(0, -r * 0.52); g.lineTo(-r * 0.24, -r * 0.72);
      g.moveTo(0, -r * 0.52); g.lineTo(r * 0.24, -r * 0.72);
      g.stroke();
    }
    g.restore();
  }

  const LED_COLORS = [
    { name: 'Cyan', full: 'Cyan', hex: '#00f5ff', deep: '#0096c7', text: '#032b3a' },
    { name: 'Magenta', full: 'Magenta', hex: '#ff2bd6', deep: '#b5179e', text: '#3a0033' },
    { name: 'Amber', full: 'Amber', hex: '#ffb300', deep: '#e07a00', text: '#3a2100' },
    { name: 'Emerald', full: 'Emerald', hex: '#00ff88', deep: '#00a86b', text: '#00331c' },
    { name: 'Violet', full: 'Violet', hex: '#9d4edd', deep: '#5e17eb', text: '#f6ecff' },
    { name: 'Aurora', full: 'Rainbow Aurora', hex: '#72f7d4', deep: '#8338ec', rainbow: true, text: '#052b2c' }
  ];

  const DESIGN_DEFS = [
    { name: 'Penguin', detail: 'penguin', points: [[-0.08,-0.80],[0.10,-0.79],[0.22,-0.68],[0.27,-0.52],[0.40,-0.40],[0.50,-0.16],[0.44,-0.10],[0.34,-0.22],[0.36,0.18],[0.44,0.48],[0.36,0.66],[0.48,0.75],[0.34,0.82],[0.10,0.78],[0,0.82],[-0.12,0.78],[-0.36,0.82],[-0.48,0.75],[-0.36,0.66],[-0.44,0.48],[-0.36,0.18],[-0.34,-0.22],[-0.44,-0.10],[-0.50,-0.16],[-0.40,-0.40],[-0.27,-0.52],[-0.23,-0.68],[-0.18,-0.76]] },
    { name: 'Snowflake', detail: 'snowflake', points: null },
    { name: 'Ice Palace', detail: 'palace', points: [[-0.82,0.78],[-0.82,-0.18],[-0.74,-0.18],[-0.74,-0.34],[-0.64,-0.34],[-0.64,-0.18],[-0.56,-0.18],[-0.56,-0.58],[-0.64,-0.58],[-0.42,-0.84],[-0.20,-0.58],[-0.28,-0.58],[-0.28,-0.40],[-0.12,-0.40],[-0.12,-0.56],[0,-0.92],[0.12,-0.56],[0.12,-0.40],[0.28,-0.40],[0.28,-0.58],[0.20,-0.58],[0.42,-0.84],[0.64,-0.58],[0.56,-0.58],[0.56,-0.18],[0.64,-0.18],[0.64,-0.34],[0.74,-0.34],[0.74,-0.18],[0.82,-0.18],[0.82,0.78]] },
    { name: 'Swan', detail: 'swan', points: [[0.36,-0.74],[0.26,-0.84],[0.08,-0.88],[-0.10,-0.76],[-0.14,-0.44],[-0.06,-0.12],[-0.42,0.02],[-0.82,-0.12],[-0.68,0.24],[-0.42,0.50],[-0.08,0.64],[0.36,0.60],[0.64,0.40],[0.68,0.16],[0.30,0.06],[0.16,-0.18],[0.14,-0.50],[0.20,-0.68]] },
    { name: 'Star Lantern', detail: 'star', points: null },
    { name: 'Koi Fish', detail: 'koi', points: [[0.78,0.02],[0.64,-0.24],[0.40,-0.42],[0.10,-0.50],[-0.08,-0.68],[-0.18,-0.44],[-0.38,-0.32],[-0.62,-0.44],[-0.86,-0.30],[-0.70,0.02],[-0.86,0.34],[-0.62,0.46],[-0.38,0.32],[-0.18,0.44],[-0.08,0.68],[0.10,0.50],[0.40,0.42],[0.64,0.24]] },
    { name: 'Lucky Goat', detail: 'goat', points: [[0,0.78],[-0.22,0.52],[-0.34,0.22],[-0.52,0.08],[-0.72,-0.16],[-0.84,-0.44],[-0.76,-0.72],[-0.56,-0.86],[-0.34,-0.84],[-0.46,-0.70],[-0.58,-0.66],[-0.62,-0.46],[-0.48,-0.28],[-0.30,-0.32],[-0.22,-0.50],[-0.10,-0.60],[0,-0.54],[0.10,-0.60],[0.22,-0.50],[0.30,-0.32],[0.48,-0.28],[0.62,-0.46],[0.58,-0.66],[0.46,-0.70],[0.34,-0.84],[0.56,-0.86],[0.76,-0.72],[0.84,-0.44],[0.72,-0.16],[0.52,0.08],[0.34,0.22],[0.22,0.52]] },
    { name: 'Heart Crystal', detail: 'heart', points: [[0,0.80],[-0.30,0.50],[-0.62,0.20],[-0.80,-0.12],[-0.76,-0.44],[-0.54,-0.68],[-0.26,-0.72],[-0.08,-0.58],[0,-0.50],[0.08,-0.58],[0.26,-0.72],[0.54,-0.68],[0.76,-0.44],[0.80,-0.12],[0.62,0.20],[0.30,0.50]] },
    { name: 'Snowy Owl', detail: 'owl', points: [[-0.34,0.74],[-0.52,0.52],[-0.64,0.14],[-0.66,-0.30],[-0.58,-0.64],[-0.74,-0.86],[-0.40,-0.74],[-0.20,-0.80],[0,-0.78],[0.20,-0.80],[0.40,-0.74],[0.74,-0.86],[0.58,-0.64],[0.66,-0.30],[0.64,0.14],[0.52,0.52],[0.34,0.74],[0.14,0.70],[0,0.82],[-0.14,0.70]] },
    { name: 'Sailboat', detail: 'boat', points: [[0,-0.90],[0.68,0.16],[0.84,0.32],[0.62,0.68],[-0.62,0.68],[-0.84,0.32],[-0.66,0.24],[-0.12,-0.62]] },
    { name: 'Rocket', detail: 'rocket', points: [[0,-0.92],[0.24,-0.66],[0.34,-0.32],[0.34,0.16],[0.62,0.48],[0.62,0.70],[0.32,0.58],[0.18,0.60],[0.10,0.84],[0,0.96],[-0.10,0.84],[-0.18,0.60],[-0.32,0.58],[-0.62,0.70],[-0.62,0.48],[-0.34,0.16],[-0.34,-0.32],[-0.24,-0.66]] },
    { name: 'Winter Fox', detail: 'fox', points: [[-0.38,0.78],[-0.66,0.48],[-0.86,0.14],[-0.68,0.04],[-0.80,-0.26],[-0.72,-0.86],[-0.34,-0.54],[0,-0.62],[0.34,-0.54],[0.72,-0.86],[0.80,-0.26],[0.68,0.04],[0.86,0.14],[0.66,0.48],[0.38,0.78],[0,0.88]] }
  ];

  // Closed Catmull-Rom spline sampler for smooth organic silhouettes
  function smoothClosed(ctrl, samplesPerSeg) {
    const n = ctrl.length, out = [], k = samplesPerSeg || 6;
    for (let i = 0; i < n; i++) {
      const p0 = ctrl[(i - 1 + n) % n], p1 = ctrl[i], p2 = ctrl[(i + 1) % n], p3 = ctrl[(i + 2) % n];
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        out.push([x, y]);
      }
    }
    return out;
  }

  function buildPenguinPoints() {
    const right = [];
    const N = 56;
    for (let i = 0; i <= N; i++) {
      const y = -0.78 + (i / N) * 1.58;
      const u = (y - 0.08) / 0.72;
      const base = Math.abs(u) < 1 ? 0.39 * Math.pow(1 - u * u, 0.56) : 0;
      const hv = (y + 0.46) / 0.31;
      const head = Math.abs(hv) < 1 ? 0.31 * Math.sqrt(1 - hv * hv) : 0;
      const flip = 0.115 * Math.exp(-Math.pow((y - 0.08) / 0.22, 2));
      const foot = y > 0.64 ? 0.075 * Math.sin(((y - 0.64) / 0.16) * Math.PI) : 0;
      const w = Math.max(base, head) + flip + foot;
      right.push([w, y]);
    }
    const left = right.slice().reverse().map(([x, y]) => [-x, y]);
    return smoothClosed(right.concat(left).filter((p, i, a) => i % 2 === 0), 2);
  }

  // Procedural 6-arm geometric snowflake and 5-point star lantern
  (function buildSpecial() {
    DESIGN_DEFS[0].points = buildPenguinPoints();
    DESIGN_DEFS[3].points = smoothClosed([
      [0.40,-0.72],[0.28,-0.86],[0.06,-0.90],[-0.12,-0.78],[-0.13,-0.50],[-0.04,-0.14],[-0.36,0.02],[-0.78,-0.10],[-0.64,0.24],[-0.38,0.48],[0.02,0.62],[0.42,0.56],[0.68,0.34],[0.62,0.10],[0.30,0.02],[0.16,-0.22],[0.15,-0.52],[0.22,-0.68]
    ], 5);
    DESIGN_DEFS[5].points = smoothClosed([[0.80,0.02],[0.62,-0.24],[0.36,-0.40],[0.12,-0.44],[-0.04,-0.64],[-0.16,-0.40],[-0.40,-0.28],[-0.64,-0.42],[-0.88,-0.28],[-0.72,0.02],[-0.88,0.32],[-0.64,0.44],[-0.40,0.28],[-0.16,0.40],[-0.04,0.64],[0.12,0.44],[0.36,0.40],[0.62,0.24]], 4);
    const snow = [];
    const polar = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
    for (let s = 0; s < 6; s++) {
      const a = -Math.PI / 2 + s * Math.PI / 3;
      snow.push(polar(a - Math.PI / 6, 0.36), polar(a - 0.22, 0.50), polar(a - 0.09, 0.64), polar(a, 0.85), polar(a + 0.09, 0.64), polar(a + 0.22, 0.50));
    }
    DESIGN_DEFS[1].points = snow;
    const star = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 === 0 ? 0.84 : 0.44;
      star.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    DESIGN_DEFS[4].points = star;
  })();

  const measCanvas = document.createElement('canvas');
  const measCtx = measCanvas.getContext('2d');
  measCtx.setTransform(1, 0, 0, 1, 0, 0);

  const DESIGNS = DESIGN_DEFS.map((d, idx) => {
    const p = new Path2D();
    d.points.forEach(([x, y], i) => { if (i === 0) p.moveTo(x, y); else p.lineTo(x, y); });
    p.closePath();
    // Deterministic interior sparkle positions
    const sparkles = [];
    let seed = 911 + idx * 131;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let tries = 0; tries < 400 && sparkles.length < 16; tries++) {
      const nx = (rnd() * 2 - 1) * 0.78, ny = (rnd() * 2 - 1) * 0.82;
      if (measCtx.isPointInPath(p, nx, ny)) sparkles.push({ nx, ny, phase: rnd() * TAU, r: 3 + rnd() * 4 });
    }
    return { index: idx, name: d.name, detail: d.detail, points: d.points, unitPath: p, sparkles };
  });

  function insideDesign(idx, nx, ny) {
    return measCtx.isPointInPath(DESIGNS[idx].unitPath, nx, ny);
  }

  function pathScaled(g, idx, cx, cy, rx, ry) {
    const pts = DESIGNS[idx].points;
    g.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const x = cx + pts[i][0] * rx, y = cy + pts[i][1] * ry;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  }

  function traceDesignPath(idx, cx, cy, rx, ry) {
    const p = new Path2D();
    const pts = DESIGNS[idx].points;
    pts.forEach(([x, y], i) => { if (i === 0) p.moveTo(cx + x * rx, cy + y * ry); else p.lineTo(cx + x * rx, cy + y * ry); });
    p.closePath();
    return p;
  }

  function drawDesignDetail(g, idx, cx, cy, rx, ry, color, lw) {
    const kind = DESIGN_DEFS[idx].detail;
    const X = (nx) => cx + nx * rx, Y = (ny) => cy + ny * ry;
    g.save();
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = lw || Math.max(1.2, rx * 0.025);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    if (kind === 'penguin') {
      g.ellipse(X(0), Y(0.18), rx * 0.25, ry * 0.35, 0, 0, TAU);
      g.stroke();
      g.beginPath();
      g.moveTo(X(-0.11), Y(-0.50)); g.arc(X(-0.10), Y(-0.50), rx * 0.036, 0, TAU);
      g.moveTo(X(0.11), Y(-0.50)); g.arc(X(0.10), Y(-0.50), rx * 0.036, 0, TAU);
      g.fillStyle = color; g.fill();
      g.beginPath();
      g.moveTo(X(-0.06), Y(-0.40)); g.lineTo(X(0), Y(-0.32)); g.lineTo(X(0.06), Y(-0.40)); g.closePath();
    } else if (kind === 'snowflake') {
      for (let s = 0; s < 6; s++) {
        const a = -Math.PI / 2 + s * Math.PI / 3;
        g.moveTo(X(0), Y(0));
        g.lineTo(X(Math.cos(a) * 0.72), Y(Math.sin(a) * 0.72));
        const bx = Math.cos(a) * 0.42, by = Math.sin(a) * 0.42;
        g.moveTo(X(bx), Y(by)); g.lineTo(X(bx + Math.cos(a + 2.3) * 0.16), Y(by + Math.sin(a + 2.3) * 0.16));
        g.moveTo(X(bx), Y(by)); g.lineTo(X(bx + Math.cos(a - 2.3) * 0.16), Y(by + Math.sin(a - 2.3) * 0.16));
      }
    } else if (kind === 'palace') {
      for (const tx of [-0.42, 0, 0.42]) {
        const top = tx === 0 ? -0.34 : -0.34;
        g.moveTo(X(tx - 0.08), Y(0.42)); g.lineTo(X(tx - 0.08), Y(top));
        g.arc(X(tx), Y(top), rx * 0.08, Math.PI, 0);
        g.lineTo(X(tx + 0.08), Y(0.42));
      }
      g.moveTo(X(-0.74), Y(0.02)); g.lineTo(X(-0.58), Y(0.02));
      g.moveTo(X(0.58), Y(0.02)); g.lineTo(X(0.74), Y(0.02));
      g.moveTo(X(-0.78), Y(0.58)); g.lineTo(X(0.78), Y(0.58));
    } else if (kind === 'swan') {
      g.moveTo(X(-0.42), Y(0.34));
      g.bezierCurveTo(X(-0.10), Y(-0.02), X(0.30), Y(0.10), X(0.46), Y(0.32));
      g.bezierCurveTo(X(0.22), Y(0.46), X(-0.18), Y(0.50), X(-0.42), Y(0.34));
      g.moveTo(X(0.13), Y(-0.76)); g.arc(X(0.13), Y(-0.76), Math.max(1.2, rx * 0.026), 0, TAU);
    } else if (kind === 'star') {
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * TAU / 5;
        g.moveTo(X(Math.cos(a) * 0.12), Y(Math.sin(a) * 0.12));
        g.lineTo(X(Math.cos(a) * 0.68), Y(Math.sin(a) * 0.68));
      }
      g.moveTo(X(0), Y(-0.28));
      for (let i = 1; i <= 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; g.lineTo(X(Math.cos(a) * 0.28), Y(Math.sin(a) * 0.28)); }
    } else if (kind === 'koi') {
      g.arc(X(0.54), Y(-0.05), Math.max(1.4, rx * 0.035), 0, TAU);
      g.moveTo(X(0.35), Y(-0.24)); g.quadraticCurveTo(X(0.24), Y(0), X(0.34), Y(0.24));
      for (let s = 0; s < 4; s++) {
        const sx = 0.10 - s * 0.15;
        g.moveTo(X(sx), Y(-0.24)); g.quadraticCurveTo(X(sx - 0.08), Y(0), X(sx), Y(0.24));
      }
    } else if (kind === 'goat') {
      g.moveTo(X(-0.22), Y(-0.16)); g.lineTo(X(-0.08), Y(-0.12));
      g.moveTo(X(0.22), Y(-0.16)); g.lineTo(X(0.08), Y(-0.12));
      g.moveTo(X(0), Y(0.06)); g.lineTo(X(0), Y(0.56));
      g.moveTo(X(-0.12), Y(0.40)); g.quadraticCurveTo(X(0), Y(0.50), X(0.12), Y(0.40));
    } else if (kind === 'heart') {
      g.moveTo(X(-0.54), Y(-0.66)); g.lineTo(X(-0.22), Y(-0.12)); g.lineTo(X(0), Y(0.78));
      g.moveTo(X(0.54), Y(-0.66)); g.lineTo(X(0.22), Y(-0.12)); g.lineTo(X(0), Y(0.78));
      g.moveTo(X(-0.78), Y(-0.12)); g.lineTo(X(-0.22), Y(-0.12)); g.lineTo(X(0), Y(-0.50)); g.lineTo(X(0.22), Y(-0.12)); g.lineTo(X(0.78), Y(-0.12));
    } else if (kind === 'owl') {
      g.moveTo(X(-0.26), Y(-0.34)); g.arc(X(-0.22), Y(-0.34), rx * 0.14, 0, TAU);
      g.moveTo(X(0.36), Y(-0.34)); g.arc(X(0.22), Y(-0.34), rx * 0.14, 0, TAU);
      g.moveTo(X(-0.07), Y(-0.22)); g.lineTo(X(0), Y(-0.10)); g.lineTo(X(0.07), Y(-0.22));
      for (let r = 0; r < 3; r++) {
        const yy = 0.12 + r * 0.18;
        g.moveTo(X(-0.28), Y(yy)); g.quadraticCurveTo(X(0), Y(yy + 0.14), X(0.28), Y(yy));
      }
    } else if (kind === 'boat') {
      g.moveTo(X(-0.06), Y(-0.84)); g.lineTo(X(-0.06), Y(0.34));
      g.moveTo(X(-0.68), Y(0.30)); g.lineTo(X(0.68), Y(0.30));
      g.moveTo(X(-0.48), Y(0.46)); g.lineTo(X(0.52), Y(0.46));
      g.moveTo(X(0.10), Y(-0.44)); g.lineTo(X(0.48), Y(0.10));
    } else if (kind === 'rocket') {
      g.arc(X(0), Y(-0.28), rx * 0.13, 0, TAU);
      g.moveTo(X(-0.32), Y(0.12)); g.lineTo(X(0.32), Y(0.12));
      g.moveTo(X(-0.20), Y(0.58)); g.lineTo(X(-0.14), Y(0.22));
      g.moveTo(X(0.20), Y(0.58)); g.lineTo(X(0.14), Y(0.22));
    } else if (kind === 'fox') {
      g.moveTo(X(-0.68), Y(-0.70)); g.lineTo(X(-0.54), Y(-0.26));
      g.moveTo(X(0.68), Y(-0.70)); g.lineTo(X(0.54), Y(-0.26));
      g.moveTo(X(-0.46), Y(-0.12)); g.lineTo(X(-0.22), Y(-0.04));
      g.moveTo(X(0.46), Y(-0.12)); g.lineTo(X(0.22), Y(-0.04));
      g.moveTo(X(-0.62), Y(0.16)); g.quadraticCurveTo(X(-0.28), Y(0.34), X(0), Y(0.54)); g.quadraticCurveTo(X(0.28), Y(0.34), X(0.62), Y(0.16));
    }
    g.stroke();
    g.restore();
  }

  function drawIceSculpture(g, opts) {
    const idx = opts.index || 0;
    const cx = opts.cx, cy = opts.cy, rx = opts.rx, ry = opts.ry;
    const led = LED_COLORS[opts.ledIndex || 0];
    const glow = clamp(opts.glow === undefined ? 0.4 : opts.glow, 0, 1);
    const polish = clamp(opts.polish === undefined ? 0.5 : opts.polish, 0, 1);
    const t = opts.t || 0;
    const frost = clamp(opts.frost === undefined ? 0 : opts.frost, 0, 1);
    const path = traceDesignPath(idx, cx, cy, rx, ry);

    // Outer LED bloom halo (single radial gradient)
    const gr = g.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.2, cx, cy, Math.max(rx, ry) * 1.55);
    gr.addColorStop(0, led.rainbow ? `hsla(${Math.floor((t * 60) % 360)},95%,68%,${0.36 * glow})` : rgba(led.hex, 0.38 * glow));
    gr.addColorStop(0.6, rgba(led.deep, 0.16 * glow));
    gr.addColorStop(1, rgba(led.deep, 0));
    g.fillStyle = gr;
    g.beginPath(); g.arc(cx, cy, Math.max(rx, ry) * 1.55, 0, TAU); g.fill();

    // Translucent ice body gradient
    const bg2 = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    bg2.addColorStop(0, 'rgba(235,253,255,0.92)');
    bg2.addColorStop(0.45, frost > 0.3 ? 'rgba(176,224,246,0.82)' : (led.rainbow ? `hsla(${Math.floor((t * 50) % 360)},90%,76%,${0.55 + glow * 0.35})` : rgba(led.hex, 0.22 + glow * 0.48)));
    bg2.addColorStop(1, frost > 0.3 ? 'rgba(112,178,214,0.86)' : rgba(led.deep, 0.38 + glow * 0.42));

    g.save();
    g.fillStyle = bg2;
    g.fill(path);

    // Interior LED light veins + facets clipped to silhouette (soft, jewel-like)
    g.clip(path);
    if (glow > 0.01) {
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        const ox = (k - 1) * rx * 0.42;
        g.moveTo(cx + ox, cy + ry * 0.95);
        g.bezierCurveTo(cx - ox * 0.5 + Math.sin(t * 1.5 + k) * rx * 0.14, cy + ry * 0.30, cx + ox * 0.6, cy - ry * 0.28, cx - ox * 0.3, cy - ry * 0.95);
        g.lineCap = 'round';
        if (led.rainbow) g.strokeStyle = `hsla(${(t * 90 + k * 110) % 360},100%,68%,${0.16 + glow * 0.34})`;
        else g.strokeStyle = rgba(led.hex, 0.14 + glow * 0.34);
        g.lineWidth = Math.max(6, rx * 0.16) * (0.8 + glow * 0.3);
        g.stroke();
        if (led.rainbow) g.strokeStyle = `hsla(${(t * 90 + k * 110 + 40) % 360},100%,84%,${0.2 + glow * 0.45})`;
        else g.strokeStyle = `rgba(255,255,255,${0.14 + glow * 0.45})`;
        g.lineWidth = Math.max(1.5, rx * 0.024);
        g.stroke();
      }
    }

    // Crystal refraction diagonal facets (stronger as polish rises)
    g.fillStyle = `rgba(255,255,255,${0.08 + polish * 0.16})`;
    g.beginPath();
    g.moveTo(cx - rx * 1.2, cy - ry * 0.35); g.lineTo(cx - rx * 0.15, cy - ry * 1.2); g.lineTo(cx + rx * 0.28, cy - ry * 1.2); g.lineTo(cx - rx * 0.75, cy + ry * 0.1); g.closePath(); g.fill();
    g.fillStyle = `rgba(255,255,255,${0.06 + polish * 0.12})`;
    g.beginPath();
    g.moveTo(cx + rx * 0.15, cy + ry * 1.2); g.lineTo(cx + rx * 0.9, cy - ry * 0.1); g.lineTo(cx + rx * 1.1, cy + ry * 0.25); g.lineTo(cx + rx * 0.45, cy + ry * 1.2); g.closePath(); g.fill();

    // Engraved detail lines with soft dark outline for legibility on any LED color
    const baseLw = Math.max(1.2, rx * 0.022);
    drawDesignDetail(g, idx, cx, cy, rx, ry, frost > 0.4 ? 'rgba(40,115,160,0.45)' : 'rgba(12,72,118,0.42)', baseLw * 2.1);
    drawDesignDetail(g, idx, cx, cy, rx, ry, frost > 0.4 ? 'rgba(85,165,210,0.55)' : `rgba(255,255,255,${0.45 + polish * 0.38})`, baseLw);

    // Twinkling sparkles on polished ice
    if (polish > 0.2 && frost < 0.5) {
      const list = DESIGNS[idx].sparkles;
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        const a = Math.max(0, Math.sin(t * 2.8 + s.phase)) * polish * 0.85;
        if (a > 0.08) sparkle(g, cx + s.nx * rx, cy + s.ny * ry, s.r * (0.6 + polish * 0.6), `rgba(255,255,255,${a.toFixed(3)})`);
      }
    }
    g.restore();

    // Bevel rim + inner crisp highlight
    g.save();
    g.strokeStyle = led.rainbow ? `hsla(${Math.floor((t * 80) % 360)},95%,82%,0.95)` : rgba(led.hex, 0.45 + glow * 0.5);
    g.lineWidth = Math.max(3, rx * 0.045);
    g.lineJoin = 'round';
    g.stroke(path);
    g.strokeStyle = 'rgba(255,255,255,0.88)';
    g.lineWidth = Math.max(1.4, rx * 0.016);
    g.stroke(path);
    g.restore();
  }

  // Full-bleed winter aurora + ice lantern festival studio background
  function drawWinterBackdrop(g, W, H, t, snow, opts) {
    opts = opts || {};
    let grad = g._fgBgGrad;
    if (!grad || g._fgBgW !== W || g._fgBgH !== H || g._fgBgMode !== (opts.reveal ? 'reveal' : 'studio')) {
      grad = g.createLinearGradient(0, 0, W * 0.25, H);
      if (opts.reveal) {
        grad.addColorStop(0, '#070b2b'); grad.addColorStop(0.42, '#171457'); grad.addColorStop(0.78, '#142c66'); grad.addColorStop(1, '#0b3d68');
      } else {
        grad.addColorStop(0, '#071b38'); grad.addColorStop(0.38, '#0d345c'); grad.addColorStop(0.74, '#135c7d'); grad.addColorStop(1, '#1b7b92');
      }
      g._fgBgGrad = grad; g._fgBgW = W; g._fgBgH = H; g._fgBgMode = opts.reveal ? 'reveal' : 'studio';
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);

    // Aurora curtains (2 ribbons, shared gradient)
    let aurG = g._fgAurG;
    if (!aurG || g._fgAurW !== W) {
      aurG = g.createLinearGradient(0, 0, W, 0);
      aurG.addColorStop(0, 'rgba(0,255,170,0.05)');
      aurG.addColorStop(0.25, 'rgba(0,255,170,0.42)');
      aurG.addColorStop(0.55, 'rgba(56,224,255,0.38)');
      aurG.addColorStop(0.8, 'rgba(157,78,221,0.40)');
      aurG.addColorStop(1, 'rgba(157,78,221,0.04)');
      g._fgAurG = aurG; g._fgAurW = W;
    }
    for (let r = 0; r < 2; r++) {
      g.save();
      g.globalAlpha = 0.55 - r * 0.18;
      g.fillStyle = aurG;
      g.beginPath();
      const baseY = H * (0.12 + r * 0.09);
      g.moveTo(0, baseY);
      for (let x = 0; x <= W; x += Math.max(40, W / 20)) {
        const y = baseY + Math.sin(x * 0.004 + t * (0.45 + r * 0.2) + r * 2) * H * 0.06;
        g.lineTo(x, y);
      }
      for (let x = W; x >= 0; x -= Math.max(40, W / 20)) {
        const y = baseY + H * (0.13 + 0.04 * Math.sin(x * 0.005 - t * 0.35)) + Math.sin(x * 0.004 + t * 0.5 + r) * H * 0.05;
        g.lineTo(x, y);
      }
      g.closePath();
      g.fill();
      g.restore();
    }

    // Distant ice castle towers silhouette (deterministic)
    const horizon = H * (opts.reveal ? 0.74 : 0.80);
    g.fillStyle = opts.reveal ? 'rgba(40,56,132,0.62)' : 'rgba(18,78,118,0.55)';
    g.beginPath();
    g.moveTo(0, H);
    g.lineTo(0, horizon);
    const towers = [0.05, 0.11, 0.17, 0.83, 0.89, 0.95];
    for (const tx of towers) {
      const x = tx * W, tw = W * 0.036, th = H * (tx === 0.11 || tx === 0.89 ? 0.20 : 0.14);
      g.lineTo(x - tw, horizon); g.lineTo(x - tw, horizon - th * 0.55);
      g.lineTo(x, horizon - th); g.lineTo(x + tw, horizon - th * 0.55); g.lineTo(x + tw, horizon);
    }
    g.lineTo(W, horizon); g.lineTo(W, H);
    g.closePath(); g.fill();

    // Festival lantern glows in reveal mode
    if (opts.reveal) {
      const cols = ['#00f5ff', '#ff2bd6', '#ffb300', '#00ff88', '#9d4edd'];
      for (let i = 0; i < 12; i++) {
        const lx = ((i * 0.083 + 0.04) % 1) * W, ly = H * (0.55 + (i % 3) * 0.06);
        const lr = H * (0.08 + (i % 3) * 0.03);
        const rg = g.createRadialGradient(lx, ly, 0, lx, ly, lr);
        rg.addColorStop(0, rgba(cols[i % cols.length], 0.26));
        rg.addColorStop(1, rgba(cols[i % cols.length], 0));
        g.fillStyle = rg;
        g.beginPath(); g.arc(lx, ly, lr, 0, TAU); g.fill();
      }
    }

    // Snowfall
    if (snow && snow.length) {
      g.fillStyle = 'rgba(232,250,255,0.72)';
      for (let i = 0; i < snow.length; i++) {
        const s = snow[i];
        g.globalAlpha = s.a;
        g.beginPath(); g.arc(s.x, s.y, s.r, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }

    // Workbench surface at bottom (studio mode)
    if (!opts.reveal) {
      const ty = H * 0.86;
      let tg = g._fgBenchG;
      if (!tg || g._fgBenchH !== H) {
        tg = g.createLinearGradient(0, ty, 0, H);
        tg.addColorStop(0, '#3c8fb0'); tg.addColorStop(0.08, '#1d5878'); tg.addColorStop(1, '#0c2a46');
        g._fgBenchG = tg; g._fgBenchH = H;
      }
      g.fillStyle = tg;
      g.fillRect(0, ty, W, H - ty);
      g.fillStyle = 'rgba(170,245,255,0.45)';
      g.fillRect(0, ty, W, 2);
      g.strokeStyle = 'rgba(120,220,250,0.09)';
      g.lineWidth = 1;
      g.beginPath();
      for (let k = 1; k < 7; k++) {
        const yy = ty + (H - ty) * (k / 7);
        g.moveTo(0, yy); g.lineTo(W, yy);
      }
      g.stroke();
    }

    // Side decorative ice crystals & snowflakes (purely ornamental)
    const sideR = Math.min(W, H) * 0.05;
    drawSnowflake(g, W * 0.045, H * 0.16, sideR * 1.1, 'rgba(160,240,255,0.24)');
    drawSnowflake(g, W * 0.955, H * 0.20, sideR * 0.9, 'rgba(160,240,255,0.22)');
    drawSnowflake(g, W * 0.05, H * 0.58, sideR * 0.8, 'rgba(160,240,255,0.18)');
    drawSnowflake(g, W * 0.95, H * 0.62, sideR * 1.2, 'rgba(160,240,255,0.18)');
  }

  function drawChiselTool(g, x, y, active, t) {
    g.save();
    g.translate(x, y);
    g.rotate(-0.72 + (active ? Math.sin(t * 55) * 0.09 : 0));
    // Chisel blade pointing to origin
    const bg = g.createLinearGradient(-6, 0, 8, 0);
    bg.addColorStop(0, '#8fa8bc'); bg.addColorStop(0.45, '#f4fbff'); bg.addColorStop(1, '#6c879e');
    g.fillStyle = bg;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-6, -14); g.lineTo(-5, -58); g.lineTo(5, -58); g.lineTo(6, -14); g.closePath(); g.fill();
    // Brass collar
    g.fillStyle = '#ffd166'; g.fillRect(-6, -64, 12, 8);
    // Handle
    const hg = g.createLinearGradient(-9, -66, 10, -66);
    hg.addColorStop(0, '#9c4f23'); hg.addColorStop(0.5, '#e39a54'); hg.addColorStop(1, '#7a3817');
    g.fillStyle = hg; rr(g, -9, -118, 18, 54, 6); g.fill();
    g.fillStyle = 'rgba(255,230,190,0.45)'; g.fillRect(-5, -112, 3, 42);
    g.restore();
  }

  function drawPolishTool(g, x, y, active, t) {
    g.save();
    g.translate(x, y);
    // Spinning buffing pad
    g.save();
    g.rotate(active ? t * 28 : 0);
    g.fillStyle = active ? '#fff4c2' : '#d7f5ff';
    g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.fill();
    g.strokeStyle = '#5ec8e8'; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      g.rotate(Math.PI / 4);
      g.beginPath(); g.moveTo(0, 5); g.lineTo(0, 20); g.stroke();
    }
    g.restore();
    g.strokeStyle = '#ffffff'; g.lineWidth = 2.5;
    g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.stroke();
    // Motor housing angled up-right
    g.save();
    g.rotate(-0.72);
    g.fillStyle = '#ff7b54'; rr(g, -13, -68, 26, 46, 8); g.fill();
    g.fillStyle = '#2b3a55'; rr(g, -9, -92, 18, 28, 6); g.fill();
    g.fillStyle = '#ffd166'; g.fillRect(-13, -30, 26, 5);
    g.restore();
    g.restore();
  }

  window.FrostArt = {
    TAU, rr, hexToRgb, rgba, mixHex, shade, font, fitFont, FONT,
    drawStar, sparkle, drawSnowflake, LED_COLORS, DESIGNS, insideDesign,
    pathScaled, traceDesignPath, drawDesignDetail, drawIceSculpture,
    drawWinterBackdrop, drawChiselTool, drawPolishTool
  };
})();

;
/* Frost & Glow Studio — ice chisel, polish & LED reveal game engine */
(function () {
  'use strict';
  const GAME_TITLE = "Frost & Glow Studio";
  const Art = window.FrostArt;
  const { TAU, rr, rgba, fitFont, font, drawStar, sparkle, LED_COLORS, DESIGNS, insideDesign, traceDesignPath, drawIceSculpture, drawWinterBackdrop, drawChiselTool, drawPolishTool } = Art;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const SAVE_KEY = 'frost_glow_save_v1';
  const GRID_COLS = 34, GRID_ROWS = 28;
  const ORDER_LEDS = [0, 1, 2, 3, 4, 0, 2, 1, 3, 4, 5, 1];

  const G = {
    screen: 'menu', // menu | play | album
    mode: 'rush',   // rush | zen
    level: 1,
    designIndex: 0,
    phase: 'chisel', // chisel | polish | glow | reveal
    W: 1280, H: 720, dpr: 1,
    landscape: true, safeX: 160, safeW: 960,
    block: { x: 0, y: 0, w: 0, h: 0, cx: 0, cy: 0 },
    buttons: [],
    coins: 60,
    unlocked: new Array(12).fill(false),
    starsMap: new Array(12).fill(0),
    unlockedLed: new Array(12).fill(0),
    musicOn: true, sfxOn: true,
    userPaused: false, blurPaused: false, adPauseCount: 0, gmPaused: false,
    manualStep: false,
    elapsed: 0, animT: 0,
    precision: 100, crackCount: 0, crackTimer: 0, cracks: [],
    cells: [], wasteOrder: [], totalWaste: 0, removedWaste: 0, carvePct: 0,
    pCells: [], pOrder: [], pTotal: 0, pDone: 0, polishPct: 0,
    glowCharge: 0, glowFullTimer: 0, selectedLed: 0,
    chiselHeld: false, polishHeld: false, glowHeld: false, spaceHeld: false, pointerId: null,
    toolPos: { x: 640, y: 360 },
    particles: [], confetti: [],
    toast: '', toastTimer: 0, lastToast: '',
    starsEarned: 0, lastEarnedCoins: 0, revealT: 0, rewardCount: 0,
    albumReturn: 'menu',
    revealLayout: null,
    snow: [],
    sfxChiselCd: 0, sfxPolishCd: 0
  };

  // ---------- Save ----------
  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.coins === 'number') G.coins = d.coins;
        if (Array.isArray(d.unlocked)) for (let i = 0; i < 12; i++) G.unlocked[i] = !!d.unlocked[i];
        if (Array.isArray(d.stars)) for (let i = 0; i < 12; i++) G.starsMap[i] = Number(d.stars[i]) || 0;
        if (Array.isArray(d.unlockedLed)) for (let i = 0; i < 12; i++) G.unlockedLed[i] = Number(d.unlockedLed[i]) || 0;
        if (typeof d.musicOn === 'boolean') G.musicOn = d.musicOn;
        if (typeof d.sfxOn === 'boolean') G.sfxOn = d.sfxOn;
      }
    } catch (e) {}
  }
  function saveLocal() {
    const data = { coins: G.coins, unlocked: G.unlocked, stars: G.starsMap, unlockedLed: G.unlockedLed, musicOn: G.musicOn, sfxOn: G.sfxOn };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) {}
    try { if (window.GameBridge && GameBridge.cloudSave) GameBridge.cloudSave(data); } catch (e) {}
  }

  // ---------- WebAudio synthesized BGM & SFX ----------
  const AudioEng = {
    ctx: null, master: null, musicGain: null, sfxGain: null, humGain: null, humOsc: null,
    nextNote: 0, step: 0, timer: null,
    unlock() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = 0.85;
          this.master.connect(this.ctx.destination);
          this.musicGain = this.ctx.createGain();
          this.musicGain.connect(this.master);
          this.sfxGain = this.ctx.createGain();
          this.sfxGain.connect(this.master);
          this.humOsc = this.ctx.createOscillator();
          this.humOsc.type = 'sawtooth';
          this.humOsc.frequency.value = 118;
          const lp = this.ctx.createBiquadFilter();
          lp.type = 'lowpass'; lp.frequency.value = 480;
          this.humGain = this.ctx.createGain();
          this.humGain.gain.value = 0;
          this.humOsc.connect(lp); lp.connect(this.humGain); this.humGain.connect(this.sfxGain);
          this.humOsc.start();
          this.nextNote = this.ctx.currentTime + 0.08;
          this.timer = setInterval(() => this.scheduleBgm(), 160);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        this.sync();
      } catch (e) {}
    },
    isGlobalMute() {
      return G.blurPaused || G.adPauseCount > 0 || G.gmPaused;
    },
    sync() {
      const mute = this.isGlobalMute();
      const mv = (G.musicOn && !mute) ? 0.20 : 0;
      const sv = (G.sfxOn && !mute) ? 0.55 : 0;
      if (this.ctx && this.musicGain && this.sfxGain) {
        try {
          this.musicGain.gain.setTargetAtTime(mv, this.ctx.currentTime, 0.02);
          this.sfxGain.gain.setTargetAtTime(sv, this.ctx.currentTime, 0.015);
          if (this.humGain) {
            const hv = (G.sfxOn && !mute && G.screen === 'play' && G.phase === 'polish' && (G.polishHeld || G.spaceHeld) && !isFrozen()) ? 0.16 : 0;
            this.humGain.gain.setTargetAtTime(hv, this.ctx.currentTime, 0.04);
          }
        } catch (e) {}
      }
      return { music: mv, sfx: sv };
    },
    bell(freq, when, dur, vol, dest) {
      if (!this.ctx) return;
      try {
        const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        o2.type = 'triangle'; o2.frequency.value = freq * 2.756;
        const g2 = this.ctx.createGain(); g2.gain.value = 0.18;
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(vol, when + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
        o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest || this.sfxGain);
        o.start(when); o2.start(when); o.stop(when + dur + 0.05); o2.stop(when + dur + 0.05);
      } catch (e) {}
    },
    noise(when, dur, vol, filterFreq, type) {
      if (!this.ctx) return;
      try {
        const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = this.ctx.createBufferSource(); src.buffer = buf;
        const f = this.ctx.createBiquadFilter(); f.type = type || 'highpass'; f.frequency.value = filterFreq;
        const g = this.ctx.createGain(); g.gain.value = vol;
        src.connect(f); f.connect(g); g.connect(this.sfxGain);
        src.start(when);
      } catch (e) {}
    },
    scheduleBgm() {
      if (!this.ctx || !G.musicOn || this.isGlobalMute()) { if (this.ctx) this.nextNote = Math.max(this.nextNote, this.ctx.currentTime + 0.05); return; }
      try {
        const melody = [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33, 523.25, 659.25, 783.99, 1046.5, 987.77, 880, 783.99, 659.25];
        const bass = [130.81, 110.0, 87.31, 98.0];
        const now = this.ctx.currentTime;
        while (this.nextNote < now + 0.35) {
          const s = this.step % 16;
          this.bell(melody[s], this.nextNote, 1.1, 0.16, this.musicGain);
          if (s % 4 === 0) {
            const bf = bass[Math.floor(s / 4)];
            this.bell(bf, this.nextNote, 2.2, 0.12, this.musicGain);
            this.bell(bf * 1.5, this.nextNote + 0.02, 1.8, 0.07, this.musicGain);
          }
          this.step++;
          this.nextNote += 0.28;
        }
      } catch (e) {}
    },
    sfx(kind) {
      if (!this.ctx || !G.sfxOn || this.isGlobalMute()) return;
      const t = this.ctx.currentTime;
      if (kind === 'chisel') {
        this.noise(t, 0.045, 0.32, 2600, 'highpass');
        this.bell(1950 + Math.random() * 700, t, 0.09, 0.14);
      } else if (kind === 'crack') {
        this.noise(t, 0.14, 0.45, 900, 'lowpass');
        this.bell(320, t, 0.18, 0.2);
      } else if (kind === 'click') {
        this.bell(1180, t, 0.08, 0.18);
      } else if (kind === 'led') {
        this.bell(880, t, 0.25, 0.2); this.bell(1320, t + 0.04, 0.3, 0.16);
      } else if (kind === 'phase') {
        [523.25, 659.25, 783.99].forEach((f, i) => this.bell(f, t + i * 0.06, 0.5, 0.22));
      } else if (kind === 'reveal') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => this.bell(f, t + i * 0.07, 1.8, 0.28));
      }
    }
  };

  // ---------- Particles & Snow ----------
  function initSnow() {
    G.snow = [];
    let s = 4242;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < 78; i++) {
      G.snow.push({ x: rnd() * 1600, y: rnd() * 1000, r: 1 + rnd() * 2.6, vy: 14 + rnd() * 26, vx: -8 + rnd() * 16, a: 0.25 + rnd() * 0.55, ph: rnd() * TAU });
    }
  }

  function spawnIceBurst(x, y, n, power, ledHex) {
    for (let i = 0; i < n && G.particles.length < 520; i++) {
      const a = Math.random() * TAU, sp = (0.3 + Math.random() * 0.9) * power;
      G.particles.push({
        kind: i % 4 === 0 ? 'mist' : 'shard',
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - power * 0.45,
        size: 2.2 + Math.random() * 4.2, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 9,
        life: 0, maxLife: 0.55 + Math.random() * 0.65,
        col: ledHex || (Math.random() < 0.5 ? '#d8fbff' : '#8ee9ff')
      });
    }
  }

  function spawnConfettiBurst() {
    const cols = ['#00f5ff', '#ff2bd6', '#ffb300', '#00ff88', '#9d4edd', '#ffffff'];
    for (let i = 0; i < 170; i++) {
      const a = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.3;
      const sp = 220 + Math.random() * 480;
      G.confetti.push({
        x: G.W * 0.5 + (Math.random() - 0.5) * G.safeW * 0.4, y: G.H * 0.44,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        w: 5 + Math.random() * 6, h: 3 + Math.random() * 5,
        rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12,
        col: cols[i % cols.length], life: 0, maxLife: 2.8 + Math.random() * 1.6
      });
    }
  }

  function showToast(msg, dur) {
    G.toast = msg; G.lastToast = msg; G.toastTimer = dur || 2.2;
  }

  // ---------- Ice Grid & Frost Layer ----------
  const frostCanvas = document.createElement('canvas');
  frostCanvas.width = 480; frostCanvas.height = 392;
  const frostCtx = frostCanvas.getContext('2d');
  const brushCanvas = document.createElement('canvas');
  brushCanvas.width = 128; brushCanvas.height = 128;
  (function makeBrush() {
    const bctx = brushCanvas.getContext('2d');
    const gr = bctx.createRadialGradient(64, 64, 8, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(0.62, 'rgba(0,0,0,0.95)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    bctx.fillStyle = gr;
    bctx.fillRect(0, 0, 128, 128);
  })();

  function buildChiselGrid() {
    const { w, h } = G.block;
    G.cells = [];
    G.wasteOrder = [];
    G.totalWaste = 0; G.removedWaste = 0; G.carvePct = 0;
    const shades = ['#9adff5', '#a8e8fa', '#8fd6f0', '#b8efff', '#9be3f7'];
    let seed = 77 + G.designIndex * 97;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        const nx = ((c + 0.5) / GRID_COLS) * 2 - 1;
        const ny = ((r + 0.5) / GRID_ROWS) * 2 - 1;
        const keep = insideDesign(G.designIndex, nx, ny);
        const cell = { c, r, nx, ny, keep, removed: false, fill: shades[Math.floor(rnd() * shades.length)], hi: 'rgba(255,255,255,0.42)' };
        G.cells.push(cell);
        if (!keep) {
          G.totalWaste++;
          // Outer border first -> natural perimeter carving order
          const edgeDist = Math.max(Math.abs(nx), Math.abs(ny));
          const jitter = rnd() * 0.14;
          G.wasteOrder.push({ cell, ord: -edgeDist + jitter });
        }
      }
    }
    G.wasteOrder.sort((a, b) => a.ord - b.ord);
    G.wasteOrder = G.wasteOrder.map((o) => o.cell);
    G.crackCount = 0; G.cracks = []; G.precision = 100; G.crackTimer = 0;
    G.frostBlockW = w; G.frostBlockH = h;
  }

  function buildPolishGrid() {
    G.pCells = []; G.pTotal = 0; G.pDone = 0; G.polishPct = 0;
    for (const c of G.cells) {
      if (c.keep) {
        const pc = { nx: c.nx, ny: c.ny, done: false, key: c.ny * 2 + c.nx * 0.25 };
        G.pCells.push(pc); G.pTotal++;
      }
    }
    // Serpentine band order for deterministic partial polish
    G.pOrder = G.pCells.slice().sort((a, b) => (Math.round(a.ny * 14) - Math.round(b.ny * 14)) || ((Math.round(a.ny * 14) % 2 === 0 ? a.nx - b.nx : b.nx - a.nx)));
    paintFrost();
  }

  function paintFrost() {
    const bw = G.block.w || 320, bh = G.block.h || 256;
    frostCanvas.width = 480;
    frostCanvas.height = Math.max(200, Math.round(480 * bh / bw));
    const fw = frostCanvas.width, fh = frostCanvas.height;
    frostCtx.globalCompositeOperation = 'source-over';
    frostCtx.clearRect(0, 0, fw, fh);
    const sc = fw / (G.block.w || 1);
    const pts = DESIGNS[G.designIndex].points;
    // Build path in offscreen pixel space directly
    frostCtx.save();
    frostCtx.beginPath();
    pts.forEach(([x, y], i) => {
      const px = fw / 2 + x * (G.block.w * sc) / 2, py = fh / 2 + y * (G.block.h * sc) / 2;
      if (i === 0) frostCtx.moveTo(px, py); else frostCtx.lineTo(px, py);
    });
    frostCtx.closePath();
    frostCtx.clip();
    const g1 = frostCtx.createLinearGradient(0, 0, fw, fh);
    g1.addColorStop(0, 'rgba(214,236,250,0.97)');
    g1.addColorStop(0.5, 'rgba(172,210,236,0.97)');
    g1.addColorStop(1, 'rgba(206,234,250,0.97)');
    frostCtx.fillStyle = g1;
    frostCtx.fillRect(0, 0, fw, fh);
    let s = 991;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < 650; i++) {
      frostCtx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(130,190,225,0.22)';
      const r = 1 + rnd() * 3;
      frostCtx.beginPath(); frostCtx.arc(rnd() * fw, rnd() * fh, r, 0, TAU); frostCtx.fill();
    }
    frostCtx.strokeStyle = 'rgba(255,255,255,0.32)';
    frostCtx.lineWidth = 2.2;
    for (let i = 0; i < 26; i++) {
      const x = rnd() * fw, y = rnd() * fh, r = 12 + rnd() * 28;
      frostCtx.beginPath(); frostCtx.arc(x, y, r, rnd() * 3, rnd() * 3 + 1.6); frostCtx.stroke();
    }
    frostCtx.restore();
  }

  function eraseFrostAt(nx, ny, rFrac) {
    const fw = frostCanvas.width, fh = frostCanvas.height;
    const px = fw * (0.5 + nx * 0.5), py = fh * (0.5 + ny * 0.5);
    const r = Math.max(6, rFrac * fw);
    frostCtx.save();
    frostCtx.globalCompositeOperation = 'destination-out';
    frostCtx.drawImage(brushCanvas, px - r, py - r, r * 2, r * 2);
    frostCtx.restore();
  }

  // ---------- Game Flow ----------
  function isFrozen() {
    return G.userPaused || G.blurPaused || G.adPauseCount > 0 || G.gmPaused;
  }

  function getOrder() {
    if (G.mode !== 'rush') return null;
    const li = ORDER_LEDS[(G.designIndex) % 12];
    return { ledIndex: li, ledName: LED_COLORS[li].full, targetPrecision: 90, targetTime: 26 + (G.level % 4) * 3 };
  }

  function startLevel(level, mode, designIdx) {
    G.screen = 'play';
    G.mode = mode || 'rush';
    G.level = clamp(Math.round(level || 1), 1, 12);
    G.designIndex = designIdx !== undefined ? clamp(designIdx, 0, 11) : (G.level - 1) % 12;
    G.phase = 'chisel';
    G.userPaused = false; G.blurPaused = false; G.gmPaused = false; G.adPauseCount = 0;
    G.elapsed = 0; G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false; G.spaceHeld = false;
    G.glowCharge = 0; G.glowFullTimer = 0; G.selectedLed = 0;
    G.particles = []; G.confetti = []; G.toast = ''; G.toastTimer = 0; G.lastToast = '';
    G.starsEarned = 0; G.lastEarnedCoins = 0; G.revealT = 0;
    computeBlockRect();
    buildChiselGrid();
    buildPolishGrid();
    // Default tool position near outer top-left waste
    G.toolPos = { x: G.block.x + G.block.w * 0.16, y: G.block.y + G.block.h * 0.18 };
    computeLayout();
    AudioEng.sync();
  }

  function enterPolish() {
    if (G.carvePct < 95) { showToast('Carve at least 95% of outer ice first', 2.0); return; }
    for (const c of G.cells) if (!c.keep && !c.removed) { c.removed = true; G.removedWaste++; }
    G.carvePct = G.totalWaste ? (G.removedWaste / G.totalWaste) * 100 : 100;
    G.phase = 'polish';
    G.chiselHeld = false; G.spaceHeld = false;
    G.toolPos = { x: G.block.cx, y: G.block.cy };
    buildPolishGrid();
    computeLayout();
    showToast('Polish the frosty surface to crystal clarity!', 2.2);
    AudioEng.sfx('phase');
  }

  function enterGlow() {
    if (G.polishPct < 95) { showToast('Reach 95% clarity to switch on LED lights', 2.0); return; }
    G.phase = 'glow';
    G.polishHeld = false; G.spaceHeld = false;
    G.polishPct = 100; G.pDone = G.pTotal;
    for (const pc of G.pCells) pc.done = true;
    frostCtx.clearRect(0, 0, frostCanvas.width, frostCanvas.height);
    G.glowCharge = 0; G.glowFullTimer = 0;
    G.toolPos = { x: G.block.cx, y: G.block.cy };
    computeLayout();
    const ord = getOrder();
    showToast(ord ? `Order wants ${ord.ledName} LED! Pick a capsule & charge` : 'Pick an LED color and charge the sculpture!', 2.4);
    AudioEng.sfx('phase');
  }

  function computeStars() {
    const ord = getOrder();
    if (!ord) return G.precision >= 90 ? 3 : (G.precision >= 72 ? 2 : 1);
    let sc = G.precision;
    if (G.selectedLed !== ord.ledIndex) sc -= 14;
    sc -= Math.max(0, G.elapsed - ord.targetTime) * 0.45;
    return sc >= 88 ? 3 : (sc >= 70 ? 2 : 1);
  }

  function triggerReveal() {
    if (G.phase === 'reveal') return;
    G.phase = 'reveal';
    G.glowCharge = 100;
    G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false; G.spaceHeld = false;
    G.starsEarned = computeStars();
    G.lastEarnedCoins = 50;
    G.coins += 50;
    G.unlocked[G.designIndex] = true;
    G.unlockedLed[G.designIndex] = G.selectedLed;
    if (G.starsEarned > G.starsMap[G.designIndex]) G.starsMap[G.designIndex] = G.starsEarned;
    G.revealT = 0;
    saveLocal();
    spawnConfettiBurst();
    spawnIceBurst(G.block.cx, G.block.cy, 90, 320);
    AudioEng.sfx('reveal');
    computeLayout();
  }

  function advanceBlockNow() {
    let nextLv, nextIdx;
    if (G.mode === 'rush') {
      nextLv = (G.level % 12) + 1;
      nextIdx = nextLv - 1;
    } else {
      nextIdx = (G.designIndex + 1) % 12;
      nextLv = nextIdx + 1;
    }
    startLevel(nextLv, G.mode, nextIdx);
  }

  function requestNextBlock() {
    let advanced = false;
    const go = () => { if (advanced) return; advanced = true; advanceBlockNow(); };
    try {
      if (window.GameBridge) GameBridge.interstitial('next', 'next-block', go);
      else go();
    } catch (e) { go(); }
  }

  function applyCarveReward() {
    if (G.phase === 'chisel') {
      const remaining = G.wasteOrder.filter((c) => !c.removed);
      const n = Math.ceil(remaining.length * 0.30);
      for (let i = 0; i < n; i++) {
        const c = remaining[i];
        if (c && !c.removed) {
          c.removed = true; G.removedWaste++;
          if (i % 3 === 0) spawnIceBurst(G.block.cx + c.nx * G.block.w * 0.5, G.block.cy + c.ny * G.block.h * 0.5, 3, 150);
        }
      }
      G.carvePct = G.totalWaste ? (G.removedWaste / G.totalWaste) * 100 : 100;
      G.coins += 50; G.rewardCount++;
      showToast('+30% Auto-Carved! +50 Coins', 2.5);
    } else if (G.phase === 'polish') {
      const remaining = G.pCells.filter((p) => !p.done);
      const n = Math.ceil(remaining.length * 0.40);
      for (let i = 0; i < n; i++) {
        const pc = remaining[i];
        if (pc && !pc.done) {
          pc.done = true; G.pDone++;
          eraseFrostAt(pc.nx, pc.ny, 0.025);
        }
      }
      G.polishPct = G.pTotal ? (G.pDone / G.pTotal) * 100 : 100;
      G.coins += 50; G.rewardCount++;
      showToast('+40% Auto-Polished! +50 Coins', 2.5);
      spawnIceBurst(G.block.cx, G.block.cy, 36, 200, '#fff2b2');
    }
    saveLocal();
    computeLayout();
  }

  function triggerRewardAd() {
    if (G.phase !== 'chisel' && G.phase !== 'polish') return;
    const rName = G.phase === 'chisel' ? 'auto-carve-30' : 'auto-polish-40';
    try {
      GameBridge.rewarded(rName, () => applyCarveReward(), (reason) => {
        showToast(reason === 'dismissed' ? 'Ad closed early — no reward' : 'Ad not available right now', 2.5);
      });
    } catch (e) {
      showToast('Ad not available right now', 2.5);
    }
  }

  function setAdPaused(flag) {
    if (flag) G.adPauseCount = Math.min(99, G.adPauseCount + 1);
    else G.adPauseCount = 0;
    G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false; G.spaceHeld = false;
    AudioEng.sync();
  }

  function triggerBlurPause() {
    if (!G.blurPaused) {
      G.blurPaused = true; G.pressedBtn = null;
      G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false; G.spaceHeld = false;
      AudioEng.sync();
    }
  }

  function resumeFromBlur() {
    if (G.blurPaused) { G.blurPaused = false; AudioEng.sync(); }
  }

  function toggleMusic() {
    G.musicOn = !G.musicOn;
    AudioEng.unlock(); AudioEng.sync(); saveLocal();
    AudioEng.sfx('click');
  }
  function toggleSfx() {
    G.sfxOn = !G.sfxOn;
    AudioEng.unlock(); AudioEng.sync(); saveLocal();
    AudioEng.sfx('click');
  }

  function handleButton(id) {
    AudioEng.unlock();
    if (id === 'play' || id === 'playRush') { AudioEng.sfx('click'); startLevel(1, 'rush'); return; }
    if (id === 'playZen') { AudioEng.sfx('click'); startLevel(1, 'zen', G.designIndex); return; }
    if (id === 'home' && !(G.screen === 'album')) {
      AudioEng.sfx('click'); G.userPaused = false; G.screen = 'menu'; computeLayout(); return;
    }
    if (id === 'collection' || id === 'revealAlbum' || id === 'pauseAlbum') {
      AudioEng.sfx('click');
      G.albumReturn = G.screen === 'play' ? 'play' : 'menu';
      G.userPaused = false;
      G.screen = 'album';
      G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false; G.spaceHeld = false;
      computeLayout(); return;
    }
    if (id === 'musicToggle') { toggleMusic(); return; }
    if (id === 'sfxToggle') { toggleSfx(); return; }
    if (id === 'pauseBtn') {
      if (G.screen !== 'play') return;
      G.userPaused = !G.userPaused; G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false; G.spaceHeld = false;
      AudioEng.sfx('click'); computeLayout(); return;
    }
    if (G.screen === 'album') {
      if (id === 'home') { AudioEng.sfx('click'); G.screen = 'menu'; computeLayout(); return; }
      if (id.indexOf('card-') === 0) {
        const idx = Number(id.slice(5));
        if (idx >= 0 && idx < 12) { AudioEng.sfx('click'); startLevel(idx + 1, 'zen', idx); }
        return;
      }
      return;
    }
    if (G.screen === 'play') {
      if (G.userPaused) {
        if (id === 'resume') { G.userPaused = false; computeLayout(); AudioEng.sfx('click'); }
        else if (id === 'restart') { AudioEng.sfx('click'); startLevel(G.level, G.mode, G.designIndex); }
        else if (id === 'home') { G.userPaused = false; G.screen = 'menu'; computeLayout(); AudioEng.sfx('click'); }
        return;
      }
      if (id === 'polishBtn') { enterPolish(); return; }
      if (id === 'glowBtn') { enterGlow(); return; }
      if (id === 'lightUp') { if (G.glowCharge >= 99.5) triggerReveal(); return; }
      if (id === 'reward') { triggerRewardAd(); return; }
      if (id === 'nextLevel') { requestNextBlock(); return; }
      if (id === 'replay') { AudioEng.sfx('click'); startLevel(G.level, G.mode, G.designIndex); return; }
      if (id.indexOf('led-') === 0) { selectLed(Number(id.slice(4))); return; }
    }
  }

  function selectLed(i) {
    if (!(i >= 0 && i < LED_COLORS.length)) return;
    G.selectedLed = i;
    AudioEng.unlock(); AudioEng.sfx('led');
    computeLayout();
  }

  // ---------- Layout & Buttons ----------
  function computeBlockRect() {
    const W = G.W, H = G.H;
    G.landscape = (W / H) >= 1.15;
    if (G.landscape) {
      G.safeW = W * 0.75; G.safeX = W * 0.125;
      const sw = G.safeW;
      const bh = Math.min(H * 0.47, sw * 0.62);
      const bw = Math.min(sw - 24, bh * 1.24);
      const cx = W * 0.5, cy = H * 0.42;
      G.block = { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, cx, cy };
    } else {
      G.safeX = 14; G.safeW = W - 28;
      const bw = Math.min(W - 36, 340);
      const bh = bw * 0.80;
      const cx = W * 0.5, cy = Math.min(H * 0.33, 278);
      G.block = { x: cx - bw / 2, y: cy - bh / 2, w: bw, h: bh, cx, cy };
    }
  }

  function addBtn(id, label, x, y, w, h, kind, extra) {
    const b = Object.assign({ id, label, x, y, w, h, kind: kind || 'secondary', enabled: true }, extra || {});
    G.buttons.push(b);
    return b;
  }

  function computeLayout() {
    computeBlockRect();
    G.buttons = [];
    const W = G.W, H = G.H, sx = G.safeX, sw = G.safeW;
    if (G.screen === 'menu') {
      const rightM = (sw - 48) >= 44 ? (sx + sw - 48) : (W - 62);
      addBtn('musicToggle', 'Music', sx + sw - 104, 10, 44, 44, 'icon', { on: G.musicOn });
      addBtn('sfxToggle', 'Sound', sx + sw - 52, 10, 44, 44, 'icon', { on: G.sfxOn });
      void rightM;
      const bw = Math.min(360, sw * 0.86);
      const bx = W * 0.5 - bw / 2;
      if (G.landscape) {
        const h1 = clamp(Math.round(H * 0.082), 46, 58), h2 = 46, gap = 12;
        const total = h1 + h2 * 2 + gap * 2;
        const y0 = H - 22 - total;
        addBtn('playRush', 'Play Order Rush', bx, y0, bw, h1, 'primary');
        addBtn('playZen', 'Cozy Zen', bx, y0 + h1 + gap, bw, h2, 'cyan');
        addBtn('collection', 'Album', bx, y0 + (h1 + gap) * 2, bw, h2, 'violet');
      } else {
        const h1 = 56, h2 = 52, gap = 14;
        const y0 = Math.max(470, H - 300);
        addBtn('playRush', 'Play Order Rush', 14, y0, W - 28, h1, 'primary');
        addBtn('playZen', 'Cozy Zen', 14, y0 + h1 + gap, W - 28, h2, 'cyan');
        addBtn('collection', 'Album', 14, y0 + (h1 + gap) * 2, W - 28, h2, 'violet');
      }
      return;
    }
    if (G.screen === 'album') {
      addBtn('home', 'Back', sx + sw - 88, 10, 88, 44, 'secondary');
      const cols = G.landscape ? 4 : 3, rows = G.landscape ? 3 : 4;
      const gap = G.landscape ? 10 : 8;
      const top = 78, bot = H - 16;
      const cw = (sw - (cols - 1) * gap) / cols, ch = (bot - top - (rows - 1) * gap) / rows;
      for (let i = 0; i < 12; i++) {
        const r = Math.floor(i / cols), c = i % cols;
        addBtn('card-' + i, DESIGNS[i].name, sx + c * (cw + gap), top + r * (ch + gap), cw, ch, 'card');
      }
      return;
    }
    // Play screen common top HUD buttons
    addBtn('pauseBtn', 'Pause', sx + sw - 44, 10, 44, 44, 'icon');
    addBtn('sfxToggle', 'Sound', sx + sw - 96, 10, 44, 44, 'icon', { on: G.sfxOn });
    addBtn('musicToggle', 'Music', sx + sw - 148, 10, 44, 44, 'icon', { on: G.musicOn });

    if (G.phase === 'reveal') {
      if (G.landscape) {
        const gap = 12;
        const wMain = Math.min(236, sw * 0.42), wSide = Math.min(112, (sw - wMain - gap * 2) / 2);
        const total = wMain + wSide * 2 + gap * 2;
        const x0 = W * 0.5 - total / 2, y = H - 64;
        addBtn('replay', 'Replay', x0, y, wSide, 50, 'secondary');
        addBtn('nextLevel', 'Next Block', x0 + wSide + gap, y, wMain, 50, 'primary');
        addBtn('revealAlbum', 'Album', x0 + wSide + gap + wMain + gap, y, wSide, 50, 'violet');
      } else {
        const yMain = H - 118;
        addBtn('nextLevel', 'Next Block', sx, yMain, sw, 50, 'primary');
        const half = (sw - 10) / 2;
        addBtn('replay', 'Replay', sx, yMain + 58, half, 48, 'secondary');
        addBtn('revealAlbum', 'Album', sx + half + 10, yMain + 58, half, 48, 'violet');
      }
      return;
    }

    if (G.userPaused) {
      const pw = Math.min(340, sw - 12), ph = 320;
      const px = W * 0.5 - pw / 2, py = H * 0.5 - ph / 2;
      const bw = pw - 40, bx = px + 20;
      addBtn('resume', 'Resume', bx, py + 72, bw, 48, 'primary');
      addBtn('restart', 'Restart', bx, py + 130, bw, 48, 'cyan');
      addBtn('pauseAlbum', 'Album', bx, py + 188, bw, 48, 'violet');
      addBtn('home', 'Menu', bx, py + 246, bw, 48, 'secondary');
      return;
    }

    // Phase controls below block
    const by0 = G.block.y + G.block.h + 10;
    G.progressRow = { x: sx, y: by0, w: sw, h: 40 };
    const rowY = by0 + 46;
    G.actionRowY = rowY;

    if (G.phase === 'chisel' || G.phase === 'polish') {
      const isChisel = G.phase === 'chisel';
      const ready = isChisel ? G.carvePct >= 95 : G.polishPct >= 95;
      const nextId = isChisel ? 'polishBtn' : 'glowBtn';
      const nextLabel = isChisel ? 'Polish Next' : 'Glow Next';
      const rewardLabel = isChisel
        ? (window.GameBridge && GameBridge.mode === 'clean' ? 'Free Carve Boost' : 'Watch Ad: Auto-Carve 30%')
        : (window.GameBridge && GameBridge.mode === 'clean' ? 'Free Polish Boost' : 'Watch Ad: Auto-Polish 40%');
      if (G.landscape) {
        const nextW = Math.min(224, sw * 0.40), rW = sw - nextW - 12;
        addBtn('reward', rewardLabel, sx, rowY, rW, 48, 'amber');
        if (ready) addBtn(nextId, nextLabel, sx + rW + 12, rowY, nextW, 48, 'primary');
        G.hintPill = { x: sx + rW + 12, y: rowY, w: nextW, h: 48, text: isChisel ? 'Carve 95% to polish' : 'Polish 95% to glow' };
      } else {
        addBtn('reward', rewardLabel, sx, rowY, sw, 48, 'amber');
        if (ready) addBtn(nextId, nextLabel, sx, rowY + 58, sw, 48, 'primary');
        G.hintPill = ready ? null : { x: sx, y: rowY + 58, w: sw, h: 48, text: isChisel ? 'Drag on outer ice • Reach 95% for Polish Next' : 'Hold & drag on frost • Reach 95% for Glow Next' };
      }
    } else if (G.phase === 'glow') {
      if (G.landscape) {
        const gap = 8, cw = (sw - gap * 5) / 6;
        for (let i = 0; i < 6; i++) {
          addBtn('led-' + i, LED_COLORS[i].name, sx + i * (cw + gap), rowY, cw, 44, 'led', { ledIndex: i, selected: G.selectedLed === i });
        }
        const lw = Math.min(320, sw * 0.62);
        if (G.glowCharge >= 99.5) {
          addBtn('lightUp', 'Light Up', W * 0.5 - lw / 2, rowY + 52, lw, 46, 'rainbowBtn');
        }
        G.glowHintY = rowY + 52;
      } else {
        const gap = 8, cw = (sw - gap * 2) / 3;
        for (let i = 0; i < 6; i++) {
          const r = Math.floor(i / 3), c = i % 3;
          addBtn('led-' + i, LED_COLORS[i].name, sx + c * (cw + gap), rowY + r * 52, cw, 44, 'led', { ledIndex: i, selected: G.selectedLed === i });
        }
        if (G.glowCharge >= 99.5) addBtn('lightUp', 'Light Up', sx, rowY + 110, sw, 50, 'rainbowBtn');
        G.glowHintY = rowY + 110;
      }
    }
  }

  // ---------- Simulation Step ----------
  function updateChisel(dt) {
    const b = G.block;
    const brushR = b.w * 0.088;
    const active = (G.chiselHeld || G.spaceHeld) && !isFrozen();
    G.crackTimer = Math.max(0, G.crackTimer - dt);
    G.sfxChiselCd = Math.max(0, G.sfxChiselCd - dt);
    if (!active) return;
    if (G.spaceHeld && !G.chiselHeld) {
      const spot = findWasteNear(G.toolPos.x, G.toolPos.y, 1);
      if (spot) {
        const dx = spot.x - G.toolPos.x, dy = spot.y - G.toolPos.y;
        const d = Math.hypot(dx, dy) || 1;
        const step = Math.min(d, 520 * dt);
        G.toolPos.x += dx / d * step; G.toolPos.y += dy / d * step;
      }
    }
    const tx = G.toolPos.x, ty = G.toolPos.y;
    let hitWaste = false, hitKeep = false;
    const cw = b.w / GRID_COLS, ch = b.h / GRID_ROWS;
    for (const c of G.cells) {
      const cx = b.x + (c.c + 0.5) * cw, cy = b.y + (c.r + 0.5) * ch;
      const d = Math.hypot(cx - tx, cy - ty);
      if (c.keep) {
        if (d < brushR * 0.78) hitKeep = true;
      } else if (!c.removed && d < brushR) {
        c.removed = true; G.removedWaste++; hitWaste = true;
        spawnIceBurst(cx, cy, 4, 170);
      }
    }
    if (hitWaste) {
      G.carvePct = (G.removedWaste / G.totalWaste) * 100;
      if (G.sfxChiselCd <= 0) { AudioEng.sfx('chisel'); G.sfxChiselCd = 0.07; }
    }
    if (hitKeep && G.crackTimer <= 0) {
      G.precision = Math.max(15, Math.round((G.precision - 1.8) * 10) / 10);
      G.crackCount++;
      G.crackTimer = 0.30;
      G.cracks.push({ nx: (tx - b.cx) / (b.w * 0.5), ny: (ty - b.cy) / (b.h * 0.5), a: Math.random() * TAU, len: 0.12 + Math.random() * 0.10 });
      if (G.cracks.length > 42) G.cracks.shift();
      AudioEng.sfx('crack');
      showToast('Careful! Keep-zone crack (-2% precision)', 1.3);
    }
  }

  function updatePolish(dt) {
    if (!((G.polishHeld || G.spaceHeld) && !isFrozen())) return;
    const b = G.block;
    const rad = b.w * 0.085;
    const tx = G.toolPos.x, ty = G.toolPos.y;
    if (G.spaceHeld && !G.polishHeld) {
      const spot = nextPolishSpot();
      if (spot) {
        const dx = spot.x - tx, dy = spot.y - ty, d = Math.hypot(dx, dy) || 1;
        const st = Math.min(d, 480 * dt);
        G.toolPos.x += dx / d * st; G.toolPos.y += dy / d * st;
      }
    }
    const cxTool = G.toolPos.x, cyTool = G.toolPos.y;
    const px = ((cxTool - b.x) / b.w) * frostCanvas.width, py = ((cyTool - b.y) / b.h) * frostCanvas.height;
    const prx = (rad / b.w) * frostCanvas.width, pry = (rad / b.h) * frostCanvas.height;
    frostCtx.save();
    frostCtx.globalCompositeOperation = 'destination-out';
    frostCtx.drawImage(brushCanvas, px - prx, py - pry, prx * 2, pry * 2);
    frostCtx.restore();
    let changed = false;
    for (const pc of G.pCells) {
      if (!pc.done) {
        const cx = b.cx + pc.nx * b.w * 0.5, cy = b.cy + pc.ny * b.h * 0.5;
        if (Math.hypot(cx - cxTool, cy - cyTool) <= rad) {
          pc.done = true; G.pDone++; changed = true;
          if (Math.random() < 0.14) spawnIceBurst(cx, cy, 1, 65, '#ffffff');
        }
      }
    }
    if (changed) G.polishPct = (G.pDone / G.pTotal) * 100;
  }

  function updateGlow(dt) {
    if (G.glowCharge < 100) {
      if ((G.glowHeld || G.spaceHeld) && !isFrozen()) {
        G.glowCharge = Math.min(100, G.glowCharge + dt * 44);
        if (G.spaceHeld && !G.glowHeld) {
          G.toolPos.x = G.block.cx + Math.sin(G.animT * 4) * G.block.w * 0.2;
          G.toolPos.y = G.block.cy + Math.cos(G.animT * 3.2) * G.block.h * 0.2;
        }
        if (Math.random() < 0.55) {
          const tx = G.toolPos.x, ty = G.toolPos.y;
          G.particles.push({
            kind: 'mote', x: tx + (Math.random() - 0.5) * 26, y: ty + (Math.random() - 0.5) * 26,
            vx: (G.block.cx - tx) * 1.4, vy: (G.block.cy - ty) * 1.4 - 30,
            size: 2.5 + Math.random() * 3, life: 0, maxLife: 0.6, col: LED_COLORS[G.selectedLed].hex, rot: 0, vr: 0
          });
        }
        G.sfxPolishCd -= dt;
        if (G.sfxPolishCd <= 0) { AudioEng.sfx('led'); G.sfxPolishCd = 0.42; }
      }
      if (G.glowCharge >= 99.999) {
        G.glowCharge = 100;
        computeLayout();
      }
    } else if (!isFrozen()) {
      G.glowFullTimer += dt;
      if (G.glowFullTimer > 0.95) triggerReveal();
    }
  }

  function updateParticles(dt) {
    const gAcc = 640;
    for (let i = G.particles.length - 1; i >= 0; i--) {
      const p = G.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) { G.particles.splice(i, 1); continue; }
      if (p.kind === 'shard') p.vy += gAcc * dt;
      else if (p.kind === 'mist') { p.vx *= 0.96; p.vy -= 18 * dt; }
      else if (p.kind === 'mote') { p.vx *= 0.94; p.vy *= 0.94; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += (p.vr || 0) * dt;
    }
    for (let i = G.confetti.length - 1; i >= 0; i--) {
      const c = G.confetti[i];
      c.life += dt;
      if (c.life >= c.maxLife) { G.confetti.splice(i, 1); continue; }
      c.vy += 260 * dt; c.vx *= 0.99;
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt;
    }
  }

  function stepLogic(dt) {
    G.animT += dt;
    for (const s of G.snow) {
      s.y += s.vy * dt; s.x += (s.vx + Math.sin(G.animT + s.ph) * 8) * dt;
      if (s.y > G.H + 6) { s.y = -6; s.x = Math.random() * G.W; }
      if (s.x < -8) s.x = G.W + 4; if (s.x > G.W + 8) s.x = -4;
    }
    if (G.toastTimer > 0) G.toastTimer = Math.max(0, G.toastTimer - dt);
    if (isFrozen()) { AudioEng.sync(); return; }
    if (G.screen === 'play') {
      if (G.phase !== 'reveal') G.elapsed += dt;
      if (G.phase === 'chisel') updateChisel(dt);
      else if (G.phase === 'polish') updatePolish(dt);
      else if (G.phase === 'glow') updateGlow(dt);
      else if (G.phase === 'reveal') {
        G.revealT += dt;
        if (G.revealT < 3.2 && Math.random() < 0.22) {
          const led = LED_COLORS[G.selectedLed];
          spawnIceBurst(G.block.cx + (Math.random() - 0.5) * G.block.w, G.block.y + Math.random() * 60, 2, 90, led.hex);
        }
      }
    }
    updateParticles(dt);
    AudioEng.sync();
  }

  // ---------- Drawing Helpers ----------
  function drawBtn(b, t) {
    ctx.save();
    const hovered = b.kind === 'primary' || b.kind === 'rainbowBtn';
    let fill = '#1b4c73', stroke = '#7fd8f8', txt = '#f2fcff';
    if (b.kind === 'primary') {
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, '#ffcf54'); g.addColorStop(1, '#ff8f2b');
      fill = g; stroke = '#fff3c4'; txt = '#2c1800';
    } else if (b.kind === 'cyan') {
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, '#22d3ee'); g.addColorStop(1, '#0891b2');
      fill = g; stroke = '#c4f8ff'; txt = '#032530';
    } else if (b.kind === 'violet') {
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, '#a855f7'); g.addColorStop(1, '#6d28d9');
      fill = g; stroke = '#e9d5ff'; txt = '#ffffff';
    } else if (b.kind === 'amber') {
      const g = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      g.addColorStop(0, '#2b5478'); g.addColorStop(1, '#183b5c');
      fill = g; stroke = '#ffd166'; txt = '#ffe8a3';
    } else if (b.kind === 'rainbowBtn' || b.kind === 'rainbow') {
      const g = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
      for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsl(${(t * 80 + i * 60) % 360},95%,62%)`);
      fill = g; stroke = '#ffffff'; txt = '#101c3a';
    } else if (b.kind === 'led') {
      const led = LED_COLORS[b.ledIndex];
      const sel = b.selected;
      if (led.rainbow) {
        const g = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y);
        g.addColorStop(0, '#00f5ff'); g.addColorStop(0.33, '#00ff88'); g.addColorStop(0.66, '#ffb300'); g.addColorStop(1, '#ff2bd6');
        fill = g; txt = '#062036';
      } else {
        fill = sel ? led.hex : rgba(led.hex, 0.22); txt = sel ? led.text : '#eaffff';
      }
      stroke = sel ? '#ffffff' : rgba(led.hex, 0.65);
    }
    if (b.kind === 'led' && b.selected) {
      ctx.fillStyle = rgba(LED_COLORS[b.ledIndex].hex, 0.24);
      rr(ctx, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 13); ctx.fill();
    }
    ctx.fillStyle = fill;
    rr(ctx, b.x, b.y, b.w, b.h, Math.min(16, b.h * 0.34)); ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = b.kind === 'led' && b.selected ? 2.6 : 1.6; ctx.stroke();

    if (b.kind === 'icon') {
      // Draw crisp icons: music note or speaker + label tiny underneath? Draw symbol centered + accessible name in tooltip aria (canvas)
      ctx.strokeStyle = b.on ? '#ffffff' : '#ff8a8a';
      ctx.fillStyle = b.on ? '#ffffff' : '#ff8a8a';
      ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2 - 2;
      if (b.id === 'musicToggle') {
        ctx.beginPath(); ctx.moveTo(cx - 5, cy + 6); ctx.lineTo(cx - 5, cy - 7); ctx.lineTo(cx + 7, cy - 10); ctx.lineTo(cx + 7, cy + 4); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx - 7, cy + 6, 3.6, 0, TAU); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 5, cy + 4, 3.6, 0, TAU); ctx.fill();
      } else if (b.id === 'sfxToggle') {
        ctx.beginPath(); ctx.moveTo(cx - 10, cy - 3); ctx.lineTo(cx - 5, cy - 3); ctx.lineTo(cx + 1, cy - 9); ctx.lineTo(cx + 1, cy + 9); ctx.lineTo(cx - 5, cy + 3); ctx.lineTo(cx - 10, cy + 3); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 1, cy, 8, -0.7, 0.7); ctx.stroke();
      } else if (b.id === 'pauseBtn') {
        ctx.fillStyle = '#e8fbff';
        ctx.fillRect(cx - 6, cy - 8, 4.5, 16); ctx.fillRect(cx + 1.5, cy - 8, 4.5, 16);
      }
      if (b.on === false) {
        ctx.strokeStyle = '#ff5d73'; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(b.x + 9, b.y + 9); ctx.lineTo(b.x + b.w - 9, b.y + b.h - 9); ctx.stroke();
      }
      // Tiny caption bar under symbol inside 44px button
      ctx.fillStyle = b.on === false ? 'rgba(255,160,170,0.9)' : 'rgba(200,245,255,0.85)';
      font(ctx, 8, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillText(b.label, cx, b.y + b.h - 3);
      ctx.restore();
      return;
    }

    const maxTW = b.w - (b.kind === 'led' ? 8 : 18);
    const px = fitFont(ctx, b.label, maxTW, b.kind === 'primary' ? 21 : (b.kind === 'led' ? 13.5 : 16), 800);
    ctx.font = `${800} ${Math.round(px)}px ${Art.FONT}`;
    ctx.fillStyle = txt; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5);
    if (hovered && b.id === 'playRush') {
      sparkle(ctx, b.x + 16, b.y + 16, 5, 'rgba(255,255,255,0.85)');
    }
    ctx.restore();
  }

  function drawHintPill(hp) {
    if (!hp) return;
    ctx.save();
    ctx.fillStyle = 'rgba(10,42,72,0.66)';
    rr(ctx, hp.x, hp.y, hp.w, hp.h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(120,220,250,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#bfefff';
    const px = fitFont(ctx, hp.text, hp.w - 16, 13, 700);
    font(ctx, px, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(hp.text, hp.x + hp.w / 2, hp.y + hp.h / 2);
    ctx.restore();
  }

  function drawTopHud() {
    const sx = G.safeX, sw = G.safeW;
    const musicB = G.buttons.find((b) => b.id === 'musicToggle');
    const leftW = (musicB ? musicB.x : sx + sw - 100) - sx - 10;
    ctx.save();
    ctx.fillStyle = 'rgba(7,34,62,0.78)';
    rr(ctx, sx, 10, leftW, 44, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(120,235,255,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
    const pNum = G.phase === 'chisel' ? '1' : (G.phase === 'polish' ? '2' : '3');
    const pName = G.phase === 'chisel' ? 'CHISEL' : (G.phase === 'polish' ? 'POLISH' : (G.phase === 'glow' ? 'GLOW' : 'REVEAL'));
    const badgeW = Math.max(96, Math.min(124, leftW * 0.40));
    const bg = ctx.createLinearGradient(sx + 4, 14, sx + badgeW, 48);
    bg.addColorStop(0, '#00d4ff'); bg.addColorStop(1, '#0077b6');
    ctx.fillStyle = bg; rr(ctx, sx + 5, 15, badgeW - 8, 34, 10); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const badgeTxt = `${pNum} ${pName}`;
    const bf = fitFont(ctx, badgeTxt, badgeW - 24, 13, 900);
    font(ctx, bf, 900);
    ctx.fillText(badgeTxt, sx + 5 + (badgeW - 8) / 2, 32.5);

    // Design name (only drawn when enough room) + coins
    const coinW = 64, coinX = sx + leftW - coinW - 6;
    const nameX = sx + badgeW + 10;
    const avail = coinX - nameX - 8;
    if (avail >= 44) {
      const dName = DESIGNS[G.designIndex].name;
      ctx.fillStyle = '#e6fbff';
      const px = fitFont(ctx, dName, avail, 15, 800);
      font(ctx, px, 800); ctx.textAlign = 'left';
      ctx.fillText(dName, nameX, 32.5);
    }
    ctx.fillStyle = 'rgba(255,209,102,0.18)'; rr(ctx, coinX, 17, coinW, 30, 10); ctx.fill();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(coinX + 12, 32, 7.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#8a5a00'; font(ctx, 10, 900); ctx.textAlign = 'center'; ctx.fillText('$', coinX + 12, 32.5);
    ctx.fillStyle = '#ffe599'; font(ctx, 12.5, 800); ctx.textAlign = 'left';
    ctx.fillText(String(G.coins), coinX + 22, 32.5);
    ctx.restore();
  }

  function drawOrderBanner() {
    const ord = getOrder();
    const txt = ord ? `Order ${G.level}/12: ${ord.ledName} LED • Aim ${ord.targetPrecision}%+ precision` : `Cozy Zen • ${DESIGNS[G.designIndex].name} • No timer pressure`;
    const w = Math.min(G.safeW, 540);
    const x = G.W * 0.5 - w / 2, y = G.block.y - 32, h = 25;
    ctx.save();
    ctx.fillStyle = 'rgba(8,36,66,0.78)'; rr(ctx, x, y, w, h, 12); ctx.fill();
    if (ord) {
      const led = LED_COLORS[ord.ledIndex];
      ctx.fillStyle = led.rainbow ? '#72f7d4' : led.hex;
      ctx.beginPath(); ctx.arc(x + 15, y + h / 2, 5.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = led.hex; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.fillStyle = '#d8f8ff';
    const px = fitFont(ctx, txt, w - (ord ? 34 : 20), 12.5, 700);
    font(ctx, px, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, x + (ord ? 11 : 0) + w / 2 - (ord ? 5 : 0), y + h / 2 + 0.5);
    ctx.restore();
  }

  function drawProgressRow(label, pct, color) {
    const pr = G.progressRow;
    if (!pr) return;
    ctx.save();
    const r = 17, rcx = pr.x + r + 2, rcy = pr.y + pr.h / 2;
    ctx.strokeStyle = 'rgba(8,36,64,0.85)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(rcx, rcy, r, 0, TAU); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(rcx, rcy, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(pct / 100, 0, 1)); ctx.stroke();
    ctx.fillStyle = '#eaffff'; font(ctx, 10, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(pct)}`, rcx, rcy);

    const bx = pr.x + r * 2 + 12, bw = pr.w - (r * 2 + 12);
    ctx.fillStyle = 'rgba(6,30,56,0.82)'; rr(ctx, bx, pr.y + 9, bw, 22, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(130,230,255,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
    const fw = Math.max(0, (bw - 4) * clamp(pct / 100, 0, 1));
    if (fw > 2) {
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, color); g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g; rr(ctx, bx + 2, pr.y + 11, fw, 18, 9); ctx.fill();
    }
    const barTxt = `${label}  ${pct.toFixed(1)}%`;
    const px = fitFont(ctx, barTxt, bw - 24, 12.5, 800);
    font(ctx, px, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    // Two-pass clipped text: dark on bright fill, light on dark track -> crisp at any boundary
    ctx.save();
    ctx.beginPath(); ctx.rect(bx + 2, pr.y, Math.max(0, fw), 40); ctx.clip();
    ctx.fillStyle = '#062238';
    ctx.fillText(barTxt, bx + bw / 2, pr.y + 20);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(bx + 2 + fw, pr.y, Math.max(0, bw - fw), 40); ctx.clip();
    ctx.fillStyle = '#eaffff';
    ctx.fillText(barTxt, bx + bw / 2, pr.y + 20);
    ctx.restore();
    ctx.restore();
  }

  function drawPrecisionBadge() {
    const b = G.block;
    const w = Math.min(172, b.w * 0.52), h = 24;
    const x = b.x + b.w - w - 12, y = b.y + b.h - h - 10;
    ctx.save();
    ctx.fillStyle = 'rgba(5,26,50,0.90)'; rr(ctx, x, y, w, h, 11); ctx.fill();
    ctx.strokeStyle = G.precision >= 90 ? 'rgba(0,255,170,0.65)' : 'rgba(255,180,90,0.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = G.precision >= 90 ? '#7dffd4' : '#ffd166';
    font(ctx, 12, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`Precision ${Math.round(G.precision)}%`, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  function drawBlock() {
    const b = G.block;
    const pad = b.w * 0.06;
    // Cold floor reflection & outer glow
    ctx.save();
    const rg = ctx.createRadialGradient(b.cx, b.y + b.h + 18, 6, b.cx, b.y + b.h + 18, b.w * 0.65);
    rg.addColorStop(0, 'rgba(90,235,255,0.32)'); rg.addColorStop(1, 'rgba(90,235,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.ellipse(b.cx, b.y + b.h + 14, b.w * 0.62, b.h * 0.14, 0, 0, TAU); ctx.fill();
    ctx.restore();

    // Inner ice slab backdrop (translucent deep crystal behind silhouette & waste)
    ctx.save();
    const slabG = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
    slabG.addColorStop(0, 'rgba(150,232,255,0.20)');
    slabG.addColorStop(0.5, 'rgba(60,160,210,0.16)');
    slabG.addColorStop(1, 'rgba(140,225,255,0.22)');
    ctx.fillStyle = slabG;
    rr(ctx, b.x - pad * 0.35, b.y - pad * 0.35, b.w + pad * 0.7, b.h + pad * 0.7, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(205,250,255,0.55)'; ctx.lineWidth = 2; ctx.stroke();

    if (G.phase === 'chisel') {
      // Ghost inner sculpture visible through ice + solid keep body
      drawIceSculpture(ctx, {
        index: G.designIndex, cx: b.cx, cy: b.cy, rx: b.w * 0.5, ry: b.h * 0.5,
        ledIndex: G.selectedLed, glow: 0.10, polish: 0.18, frost: 1, t: G.animT
      });
      // Remaining waste cells as chunky beveled ice cubes
      const cw = b.w / GRID_COLS, ch = b.h / GRID_ROWS;
      for (const c of G.cells) {
        if (c.keep || c.removed) continue;
        const x = b.x + c.c * cw, y = b.y + c.r * ch;
        ctx.fillStyle = c.fill;
        ctx.fillRect(x - 0.3, y - 0.3, cw + 0.6, ch + 0.6);
        ctx.fillStyle = c.hi;
        ctx.fillRect(x, y, cw * 0.86, 2);
        ctx.fillRect(x, y, 2, ch * 0.8);
      }
      // Subtle diagonal sheen across ice block
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.moveTo(b.x + b.w * 0.12, b.y); ctx.lineTo(b.x + b.w * 0.28, b.y);
      ctx.lineTo(b.x + b.w * 0.08, b.y + b.h); ctx.lineTo(b.x - b.w * 0.08, b.y + b.h); ctx.closePath(); ctx.fill();

      // Glowing dashed keep-zone outline hint on top
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -G.animT * 22;
      ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = 2.4;
      ctx.stroke(traceDesignPath(G.designIndex, b.cx, b.cy, b.w * 0.5, b.h * 0.5));
      ctx.restore();

      // Cracks from keep-zone mistakes
      ctx.strokeStyle = 'rgba(20,65,100,0.72)'; ctx.lineWidth = 1.6;
      for (const cr of G.cracks) {
        const cx = b.cx + cr.nx * b.w * 0.5, cy = b.cy + cr.ny * b.h * 0.5;
        const L = cr.len * b.w;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(cr.a) * L * 0.5 + 3, cy + Math.sin(cr.a) * L * 0.5 - 3);
        ctx.lineTo(cx + Math.cos(cr.a) * L, cy + Math.sin(cr.a) * L);
        ctx.moveTo(cx + Math.cos(cr.a) * L * 0.45, cy + Math.sin(cr.a) * L * 0.45);
        ctx.lineTo(cx + Math.cos(cr.a + 0.9) * L * 0.65, cy + Math.sin(cr.a + 0.9) * L * 0.65);
        ctx.stroke();
      }
    } else {
      // POLISH, GLOW, or base for REVEAL: clear crystal sculpture + frost overlay
      const ledI = G.phase === 'glow' || G.phase === 'reveal' ? G.selectedLed : 0;
      const glow = G.phase === 'polish' ? 0.32 + (G.polishPct / 100) * 0.25 : (G.phase === 'glow' ? 0.25 + (G.glowCharge / 100) * 0.85 : 1);
      drawIceSculpture(ctx, {
        index: G.designIndex, cx: b.cx, cy: b.cy, rx: b.w * 0.5, ry: b.h * 0.5,
        ledIndex: ledI, glow, polish: G.polishPct / 100, frost: 0, t: G.animT
      });
      if (G.phase === 'polish') {
        // Frost overlay clipped visually by its own alpha (erase leaves 0 alpha)
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.drawImage(frostCanvas, b.cx - b.w * 0.5, b.cy - b.h * 0.5, b.w, b.h);
        ctx.restore();
      }
      if (G.phase === 'glow') {
        // Charge light ring on sculpture
        const cr = (Math.min(b.w, b.h) * 0.5) * (0.5 + G.glowCharge / 220);
        ctx.strokeStyle = rgba(LED_COLORS[G.selectedLed].hex, 0.35 + 0.3 * Math.sin(G.animT * 6));
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(b.cx, b.cy, cr * 0.65, -Math.PI / 2, -Math.PI / 2 + TAU * (G.glowCharge / 100)); ctx.stroke();
      }
    }

    // Ice block border bevel frame
    ctx.strokeStyle = 'rgba(220,252,255,0.65)'; ctx.lineWidth = 2;
    rr(ctx, b.x - pad * 0.35, b.y - pad * 0.35, b.w + pad * 0.7, b.h + pad * 0.7, 18); ctx.stroke();
    ctx.restore();
  }

  function drawParticles() {
    for (const p of G.particles) {
      const k = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      if (p.kind === 'mist') {
        ctx.fillStyle = 'rgba(220,250,255,0.45)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - k * 0.6), 0, TAU); ctx.fill();
      } else if (p.kind === 'mote') {
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * k + 1, 0, TAU); ctx.fill();
      } else {
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size * 0.8, 0); ctx.lineTo(0, p.size); ctx.lineTo(-p.size * 0.7, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.fillRect(-p.size * 0.3, -p.size * 0.5, p.size * 0.4, p.size * 0.4);
      }
      ctx.restore();
    }
    for (const c of G.confetti) {
      const a = clamp(1 - (c.life / c.maxLife), 0, 1);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(c.x, c.y); ctx.rotate(c.rot);
      ctx.fillStyle = c.col; ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
  }

  function drawTool() {
    if (G.screen !== 'play' || G.userPaused || G.blurPaused) return;
    const t = G.animT;
    if (G.phase === 'chisel') drawChiselTool(ctx, G.toolPos.x, G.toolPos.y, G.chiselHeld || G.spaceHeld, t);
    else if (G.phase === 'polish') drawPolishTool(ctx, G.toolPos.x, G.toolPos.y, G.polishHeld || G.spaceHeld, t);
    else if (G.phase === 'glow' && (G.glowHeld || G.spaceHeld)) {
      const led = LED_COLORS[G.selectedLed];
      ctx.save();
      ctx.strokeStyle = led.hex; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(G.toolPos.x, G.toolPos.y, 18 + Math.sin(t * 14) * 4, 0, TAU); ctx.stroke();
      sparkle(ctx, G.toolPos.x, G.toolPos.y, 10, '#ffffff');
      ctx.restore();
    }
  }

  function drawToast() {
    if (G.toastTimer <= 0 || !G.toast) return;
    const a = clamp(G.toastTimer / 0.35, 0, 1);
    ctx.save(); ctx.globalAlpha = a;
    font(ctx, 13, 800);
    const w = Math.min(G.safeW, ctx.measureText(G.toast).width + 36), h = 26;
    const x = G.W * 0.5 - w / 2, y = G.H - 34;
    ctx.fillStyle = 'rgba(10,42,74,0.94)'; rr(ctx, x, y, w, h, 13); ctx.fill();
    ctx.strokeStyle = '#7be9ff'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#fff6c8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(ctx, G.toast, w - 18, 13, 800);
    ctx.fillText(G.toast, G.W * 0.5, y + h / 2 + 0.5);
    ctx.restore();
  }

  function drawMenu() {
    drawWinterBackdrop(ctx, G.W, G.H, G.animT, G.snow, {});
    const sx = G.safeX, sw = G.safeW;
    const firstB = G.buttons.find((b) => b.id === 'playRush');
    const stackTop = firstB ? firstB.y : G.H * 0.6;
    const musicB = G.buttons.find((b) => b.id === 'musicToggle');
    const titleMaxW = G.landscape
      ? Math.min(sw - 16, ((musicB ? musicB.x : sx + sw - 110) - G.W * 0.5) * 2 - 16)
      : sw - 8;

    const tPx = fitFont(ctx, GAME_TITLE, titleMaxW, Math.min(64, G.H * 0.105), 900);
    const ty = G.landscape ? Math.max(62, tPx * 0.95) : 104;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    font(ctx, tPx, 900);
    ctx.strokeStyle = '#042c4f'; ctx.lineWidth = Math.max(5, tPx * 0.20); ctx.strokeText(GAME_TITLE, G.W * 0.5, ty);
    ctx.strokeStyle = '#9ef3ff'; ctx.lineWidth = Math.max(2, tPx * 0.065); ctx.strokeText(GAME_TITLE, G.W * 0.5, ty);
    const tg = ctx.createLinearGradient(0, ty - tPx * 0.5, 0, ty + tPx * 0.5);
    tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.5, '#b9f6ff'); tg.addColorStop(1, '#5fd8ff');
    ctx.fillStyle = tg; ctx.fillText(GAME_TITLE, G.W * 0.5, ty);
    ctx.restore();

    const slogan = 'Chisel. Polish. Glow. — 12 Crystal ASMR Sculptures';
    const sy = ty + tPx * 0.82 + 12;
    ctx.save();
    ctx.fillStyle = '#e2fbff';
    const sPx = fitFont(ctx, slogan, sw - 16, 16, 700);
    font(ctx, sPx, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(slogan, G.W * 0.5, sy);
    ctx.restore();

    // Hero glowing sculptures band
    const bandTop = sy + 20, bandBot = stackTop - 12;
    const bandH = Math.max(90, bandBot - bandTop);
    const heroCy = bandTop + bandH * 0.52;
    const heroRy = Math.min(bandH * 0.43, G.landscape ? sw * 0.15 : sw * 0.34);
    const heroRx = heroRy * 1.1;
    const cyc = [0, 1, 2, 5, 3, 4][Math.floor(G.animT * 0.25) % 6];
    // Side smaller sculptures
    if (sw > 480) {
      drawIceSculpture(ctx, { index: 7, cx: G.W * 0.5 - Math.min(sw * 0.34, heroRy * 2.5), cy: heroCy + heroRy * 0.12, rx: heroRx * 0.68, ry: heroRy * 0.68, ledIndex: 1, glow: 0.75, polish: 1, t: G.animT });
      drawIceSculpture(ctx, { index: 3, cx: G.W * 0.5 + Math.min(sw * 0.34, heroRy * 2.5), cy: heroCy + heroRy * 0.12, rx: heroRx * 0.72, ry: heroRy * 0.68, ledIndex: 2, glow: 0.75, polish: 1, t: G.animT + 1 });
    }
    drawIceSculpture(ctx, { index: 0, cx: G.W * 0.5, cy: heroCy, rx: heroRx, ry: heroRy, ledIndex: cyc, glow: 0.95, polish: 1, t: G.animT });

    // Step chips between hero and buttons if room, else skip
    const chipY = bandBot - 18;
    if (chipY - 10 > heroCy + heroRy * 0.88) {
      const labels = ['1 Chisel Ice', '2 Polish Clear', '3 Glow LED'];
      const cw = Math.min(140, (sw - 32) / 3), gap = 10;
      const total = cw * 3 + gap * 2, x0 = G.W * 0.5 - total / 2;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = 'rgba(10,48,82,0.8)'; rr(ctx, x0 + i * (cw + gap), chipY - 11, cw, 22, 11); ctx.fill();
        ctx.strokeStyle = 'rgba(110,235,255,0.45)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#c8f8ff'; font(ctx, 11.5, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(labels[i], x0 + i * (cw + gap) + cw / 2, chipY + 0.5);
      }
    }

    for (const b of G.buttons) drawBtn(b, G.animT);
    // Album count badge inside Album button right side
    const ab = G.buttons.find((b) => b.id === 'collection');
    if (ab) {
      const uc = G.unlocked.filter(Boolean).length;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.22)'; rr(ctx, ab.x + ab.w - 58, ab.y + 11, 48, ab.h - 22, 9); ctx.fill();
      ctx.fillStyle = '#ffffff'; font(ctx, 12, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${uc}/12`, ab.x + ab.w - 34, ab.y + ab.h / 2 + 0.5);
      ctx.restore();
    }
  }

  function drawAlbum() {
    drawWinterBackdrop(ctx, G.W, G.H, G.animT, G.snow, {});
    const sx = G.safeX, sw = G.safeW;
    ctx.save();
    ctx.fillStyle = '#eaffff'; font(ctx, G.landscape ? 28 : 24, 900); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('Crystal Album', sx, 30);
    const uc = G.unlocked.filter(Boolean).length;
    ctx.fillStyle = '#9ef3ff'; font(ctx, 12.5, 700);
    ctx.fillText(`${uc}/12 unlocked • Tap any card to carve in Cozy Zen`, sx, 60);
    ctx.restore();
    for (const b of G.buttons) if (b.id === 'home') drawBtn(b, G.animT);

    const cardBtns = G.buttons.filter((b) => b.id.indexOf('card-') === 0);
    for (const b of cardBtns) {
      const i = Number(b.id.slice(5));
      const { x, y, w: cw, h: ch } = b;
      const un = G.unlocked[i];
      ctx.save();
      ctx.fillStyle = un ? 'rgba(14,58,98,0.88)' : 'rgba(18,48,78,0.78)';
      rr(ctx, x, y, cw, ch, 14); ctx.fill();
      ctx.strokeStyle = un ? rgba(LED_COLORS[G.unlockedLed[i]].hex, 0.8) : 'rgba(140,205,235,0.32)';
      ctx.lineWidth = un ? 2 : 1.3; ctx.stroke();
      const miniR = Math.min(cw * 0.36, ch * 0.31);
      const cy = y + ch * 0.43;
      drawIceSculpture(ctx, { index: i, cx: x + cw / 2, cy, rx: miniR, ry: miniR, ledIndex: G.unlockedLed[i], glow: un ? 0.85 : 0.05, polish: un ? 1 : 0.2, frost: un ? 0 : 0.85, t: G.animT + i });
      ctx.fillStyle = un ? '#eaffff' : 'rgba(205,235,250,0.72)';
      const np = fitFont(ctx, un ? DESIGNS[i].name : `??? #${i + 1}`, cw - 12, 12.5, 800);
      font(ctx, np, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(un ? DESIGNS[i].name : `??? #${i + 1}`, x + cw / 2, y + ch - 18);
      // Star dots
      const st = G.starsMap[i];
      if (un && st > 0) {
        for (let s = 0; s < st; s++) drawStar(ctx, x + cw / 2 + (s - (st - 1) / 2) * 16, y + ch - 6 - (ch * 0.06), 5, '#ffd166');
      }
      ctx.restore();
    }
  }

  function drawReveal() {
    drawWinterBackdrop(ctx, G.W, G.H, G.animT, G.snow, { reveal: true });
    const sx = G.safeX, sw = G.safeW;
    for (const b of G.buttons) drawBtn(b, G.animT);

    const nextB = G.buttons.find((b) => b.id === 'nextLevel');
    const btnTop = nextB ? nextB.y : G.H - 70;
    // Star row rect
    const starH = 46, starsY = 60;
    const coinsY = starsY + starH + 6, coinsH = 36;
    const albumY = coinsY + coinsH + 6, albumH = 34;
    const albumBot = albumY + albumH;

    // Badge rects for QA spacing verification (no overlap, >=6px gaps)
    const starsRect = { id: 'stars', x: G.W * 0.5 - 118, y: starsY, w: 236, h: starH };
    const coinsRect = { id: 'coinsBadge', x: G.W * 0.5 - 102, y: coinsY, w: 204, h: coinsH };
    const albumRect = { id: 'albumBadge', x: G.W * 0.5 - 145, y: albumY, w: 290, h: albumH };

    // Stars
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const sxC = G.W * 0.5 + (i - 1) * 74;
      const syC = starsY + starH / 2 + (i === 1 ? -3 : 2);
      const on = i < G.starsEarned;
      const pop = clamp((G.revealT - i * 0.22) * 4, 0, 1);
      ctx.save(); ctx.translate(sxC, syC); ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
      drawStar(ctx, 0, 0, 24, on ? '#ffd166' : 'rgba(90,130,175,0.45)', on ? '#fff6c4' : 'rgba(180,220,255,0.45)', 2.5);
      ctx.restore();
    }
    ctx.restore();

    // +50 Coins pill (own row)
    ctx.save();
    ctx.fillStyle = 'rgba(255,209,102,0.18)'; rr(ctx, coinsRect.x, coinsRect.y, coinsRect.w, coinsRect.h, 18); ctx.fill();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(coinsRect.x + 26, coinsY + coinsH / 2, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#7a4f00'; font(ctx, 12, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', coinsRect.x + 26, coinsY + coinsH / 2 + 0.5);
    ctx.fillStyle = '#ffe8a3'; font(ctx, 19, 900); ctx.textAlign = 'left';
    ctx.fillText('+50 Coins', coinsRect.x + 44, coinsY + coinsH / 2 + 1);
    ctx.restore();

    // Album unlock pill (own row)
    ctx.save();
    ctx.fillStyle = 'rgba(20,66,110,0.86)'; rr(ctx, albumRect.x, albumRect.y, albumRect.w, albumRect.h, 16); ctx.fill();
    ctx.strokeStyle = '#7be9ff'; ctx.lineWidth = 1.5; ctx.stroke();
    const uc = G.unlocked.filter(Boolean).length;
    const ord = getOrder();
    const ledMatch = !ord || ord.ledIndex === G.selectedLed;
    const txt = `Album ${uc}/12 • ${DESIGNS[G.designIndex].name}${ledMatch && ord ? ' • Order Match!' : ''}`;
    ctx.fillStyle = '#dffbff'; font(ctx, 14, 800); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(ctx, txt, albumRect.w - 20, 14, 800);
    ctx.fillText(txt, G.W * 0.5, albumY + albumH / 2 + 0.5);
    ctx.restore();

    // Hero lit sculpture centered strictly below badges and above buttons
    const availTop = albumBot + 12, availBot = btnTop - 12;
    const cyR = (availTop + availBot) / 2;
    const ryR = Math.max(40, ((availBot - availTop) * 0.5) / 0.96);
    const rxR = Math.min(sw * 0.30, ryR * 1.12);
    drawIceSculpture(ctx, { index: G.designIndex, cx: G.W * 0.5, cy: cyR, rx: rxR, ry: ryR, ledIndex: G.selectedLed, glow: 1.25, polish: 1, t: G.animT });
    drawParticles();
    drawTopHud();

    G.revealLayout = {
      stars: starsRect, coins: coinsRect, album: albumRect,
      sculpture: { x: G.W * 0.5 - rxR * 0.92, y: cyR - ryR * 0.95, w: rxR * 1.84, h: ryR * 1.90 },
      buttonsTop: btnTop
    };
  }

  function drawOverlays() {
    if (G.userPaused) {
      ctx.save();
      ctx.fillStyle = 'rgba(4,18,36,0.72)'; ctx.fillRect(0, 0, G.W, G.H);
      const pw = Math.min(340, G.safeW - 12), ph = 320;
      const px = G.W * 0.5 - pw / 2, py = G.H * 0.5 - ph / 2;
      ctx.fillStyle = 'rgba(14,52,88,0.96)'; rr(ctx, px, py, pw, ph, 22); ctx.fill();
      ctx.strokeStyle = '#7be9ff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#eaffff'; font(ctx, 28, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Paused', G.W * 0.5, py + 38);
      for (const b of G.buttons) drawBtn(b, G.animT);
      ctx.restore();
    }
    if (G.blurPaused) {
      ctx.save();
      ctx.fillStyle = 'rgba(3,16,32,0.74)'; ctx.fillRect(0, 0, G.W, G.H);
      const bw = Math.min(420, G.safeW - 8), bh = 128;
      const bx = G.W * 0.5 - bw / 2, by = G.H * 0.5 - bh / 2;
      ctx.fillStyle = 'rgba(12,48,84,0.95)'; rr(ctx, bx, by, bw, bh, 22); ctx.fill();
      ctx.strokeStyle = '#9ef3ff'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      fitFont(ctx, 'Paused — Tap to Continue', bw - 28, 23, 900);
      ctx.fillText('Paused — Tap to Continue', G.W * 0.5, by + 48);
      ctx.fillStyle = '#b8f4ff'; fitFont(ctx, 'Press Space or tap anywhere to resume', bw - 28, 14, 700);
      ctx.fillText('Press Space or tap anywhere to resume', G.W * 0.5, by + 88);
      ctx.restore();
    }
  }

  function render() {
    ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    if (G.screen === 'menu') {
      computeLayout();
      drawMenu();
      AudioEng.sync();
      return;
    }
    if (G.screen === 'album') {
      computeLayout();
      drawAlbum();
      drawOverlays();
      AudioEng.sync();
      return;
    }
    computeLayout();
    if (G.phase === 'reveal') {
      drawReveal();
      drawOverlays();
      AudioEng.sync();
      return;
    }
    drawWinterBackdrop(ctx, G.W, G.H, G.animT, G.snow, {});
    drawBlock();
    drawParticles();
    drawTool();
    drawPrecisionBadge();
    drawOrderBanner();
    drawTopHud();

    if (G.phase === 'chisel') drawProgressRow('Outer Ice Carved', G.carvePct, '#00e5ff');
    else if (G.phase === 'polish') drawProgressRow('Crystal Clarity', G.polishPct, '#5ef2d6');
    else if (G.phase === 'glow') drawProgressRow('LED Charge', G.glowCharge, LED_COLORS[G.selectedLed].hex);

    for (const b of G.buttons) drawBtn(b, G.animT);
    if (G.phase === 'chisel' || G.phase === 'polish') drawHintPill(G.hintPill);
    if (G.phase === 'glow' && G.glowCharge < 99.5) {
      ctx.save();
      ctx.fillStyle = '#c8f8ff'; font(ctx, 13, 700); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Hold on sculpture to charge LED  •  Keys 1-6 pick color', G.W * 0.5, G.glowHintY + 23);
      ctx.restore();
    }
    drawToast();
    drawOverlays();
    AudioEng.sync();
  }

  // ---------- Resize ----------
  function resize() {
    const w = window.innerWidth || 1280, h = window.innerHeight || 720;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.W = w; G.H = h; G.dpr = dpr;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    computeBlockRect();
    // Remap relative cell positions via nx/ny so resize never loses progress
    computeLayout();
  }

  // ---------- Pointer & Keyboard Input ----------
  function canvasPoint(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (G.W / (r.width || G.W)), y: (e.clientY - r.top) * (G.H / (r.height || G.H)) };
  }
  function hitBtn(p) {
    for (let i = G.buttons.length - 1; i >= 0; i--) {
      const b = G.buttons[i];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return b;
    }
    return null;
  }
  function inBlock(p) {
    const b = G.block;
    return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  }

  canvas.addEventListener('pointerdown', (e) => {
    AudioEng.unlock();
    const p = canvasPoint(e);
    if (G.blurPaused) { G.pressedBtn = null; resumeFromBlur(); return; }
    computeLayout();
    if (G.userPaused) {
      const ub = hitBtn(p);
      if (ub) handleButton(ub.id);
      return;
    }
    const b = hitBtn(p);
    if (b) { G.pressedBtn = b.id; return; }
    G.pressedBtn = null;
    if (G.screen !== 'play' || isFrozen()) return;
    if (inBlock(p)) {
      G.toolPos = p;
      if (G.phase === 'chisel') G.chiselHeld = true;
      else if (G.phase === 'polish') G.polishHeld = true;
      else if (G.phase === 'glow') G.glowHeld = true;
      G.pointerId = e.pointerId;
    }
  });
  window.addEventListener('pointermove', (e) => {
    const p = canvasPoint(e);
    G.toolPos = p;
  });
  window.addEventListener('pointerup', (e) => {
    const p = canvasPoint(e);
    G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false;
    if (G.blurPaused) return;
    if (G.pressedBtn && !G.userPaused && G.screen !== null) {
      computeLayout();
      const b = hitBtn(p);
      if (b && b.id === G.pressedBtn) handleButton(b.id);
    }
    G.pressedBtn = null;
  });
  window.addEventListener('pointercancel', () => {
    G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false; G.pressedBtn = null;
  });

  window.addEventListener('keydown', (e) => {
    AudioEng.unlock();
    if (e.code === 'Escape') {
      e.preventDefault();
      if (G.blurPaused) { resumeFromBlur(); return; }
      if (G.screen === 'album') { G.screen = 'menu'; computeLayout(); return; }
      if (G.screen === 'play' && G.phase !== 'reveal') { G.userPaused = !G.userPaused; computeLayout(); }
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (G.blurPaused) { resumeFromBlur(); return; }
      if (G.userPaused) { G.userPaused = false; computeLayout(); return; }
      G.spaceHeld = true;
      return;
    }
    if (e.code === 'KeyM') { toggleMusic(); return; }
    if (e.code === 'KeyN' || e.code === 'KeyS') { toggleSfx(); return; }
    if (e.code === 'KeyR' && G.screen === 'play') { startLevel(G.level, G.mode, G.designIndex); return; }
    if (e.code === 'Enter') {
      if (G.blurPaused) { resumeFromBlur(); return; }
      if (G.screen === 'menu') { handleButton('playRush'); return; }
      if (G.screen === 'play') {
        if (G.phase === 'chisel' && G.carvePct >= 95) enterPolish();
        else if (G.phase === 'polish' && G.polishPct >= 95) enterGlow();
        else if (G.phase === 'glow' && G.glowCharge >= 99.5) triggerReveal();
        else if (G.phase === 'reveal') requestNextBlock();
      }
      return;
    }
    if (e.code && e.code.indexOf('Digit') === 0) {
      const d = Number(e.code.slice(5));
      if (d >= 1 && d <= 6) selectLed(d - 1);
    }
  });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') G.spaceHeld = false; });

  window.addEventListener('blur', triggerBlurPause);
  document.addEventListener('visibilitychange', () => { if (document.hidden) triggerBlurPause(); });
  window.addEventListener('resize', () => { resize(); render(); });

  // Bridge hooks
  if (window.GameBridge && window.GameBridge.init) {
    window.GameBridge.init({
      setAdPaused,
      onExternalPause(flag) {
        if (window.GameBridge && window.GameBridge.mode === 'gm') {
          G.gmPaused = !!flag;
          G.chiselHeld = false; G.polishHeld = false; G.glowHeld = false; G.spaceHeld = false;
          AudioEng.sync();
        } else setAdPaused(!!flag);
      },
      onSdkReady() {}
    });
  }

  // ---------- Debug & Capture API ----------
  function findWasteNear(x, y, seed) {
    const rem = G.wasteOrder.filter((c) => !c.removed);
    if (!rem.length) return null;
    let best = rem[0], bd = Infinity;
    for (let i = 0; i < rem.length; i++) {
      const c = rem[i];
      const cx = G.block.cx + c.nx * G.block.w * 0.5, cy = G.block.cy + c.ny * G.block.h * 0.5;
      const d = Math.hypot(cx - x, cy - y) - ((i * 37 + seed * 13) % 11);
      if (d < bd) { bd = d; best = c; }
    }
    return { x: G.block.cx + best.nx * G.block.w * 0.5, y: G.block.cy + best.ny * G.block.h * 0.5, cell: best };
  }

  function nextPolishSpot() {
    for (const pc of G.pCells) {
      if (!pc.done) return { x: G.block.cx + pc.nx * G.block.w * 0.5, y: G.block.cy + pc.ny * G.block.h * 0.5 };
    }
    return null;
  }

  window.__game = {
    state() {
      computeLayout();
      const mute = AudioEng.isGlobalMute();
      const mv = (G.musicOn && !mute) ? 0.2 : 0, sv = (G.sfxOn && !mute) ? 0.55 : 0;
      return {
        title: GAME_TITLE,
        screen: G.screen, mode: G.mode, level: G.level, designIndex: G.designIndex, designName: DESIGNS[G.designIndex].name,
        phase: G.phase, phaseLabel: G.phase.toUpperCase(),
        buttons: G.buttons.map((b) => ({ id: b.id, label: b.label, x: b.x, y: b.y, w: b.w, h: b.h, selected: !!b.selected })),
        blockCss: Object.assign({}, G.block), iceBlockCss: Object.assign({}, G.block),
        carvePct: G.carvePct, precision: G.precision, crackCount: G.crackCount,
        polishPct: G.polishPct, glowCharge: G.glowCharge, selectedLed: G.selectedLed, ledColors: LED_COLORS.map((l) => l.name),
        coins: G.coins, rewardCount: G.rewardCount, starsEarned: G.starsEarned, lastEarnedCoins: G.lastEarnedCoins,
        collection: G.unlocked.map((u, i) => ({ unlocked: u, stars: G.starsMap[i], name: DESIGNS[i].name })),
        unlocked: G.unlocked.slice(), unlockedCount: G.unlocked.filter(Boolean).length,
        musicOn: G.musicOn, sfxOn: G.sfxOn, audioMuted: mute, audioGains: { music: mv, sfx: sv },
        userPaused: G.userPaused, blurPaused: G.blurPaused, adPaused: G.adPauseCount > 0, adPauseCount: G.adPauseCount, gmPaused: G.gmPaused,
        frozen: isFrozen(), elapsed: G.elapsed, particles: G.particles.length + G.confetti.length,
        chiselHeld: G.chiselHeld, polishHeld: G.polishHeld, glowHeld: G.glowHeld,
        toolPos: { x: G.toolPos.x, y: G.toolPos.y },
        lastToast: G.lastToast, toast: G.toastTimer > 0 ? G.toast : '',
        order: getOrder(), siteUrl: (window.GM_CONFIG && window.GM_CONFIG.siteUrl) || '',
        bridgeMode: (window.GameBridge && window.GameBridge.mode) || 'none',
        revealLayout: G.revealLayout
      };
    },
    tapButton(id) {
      handleButton(id); render(); return true;
    },
    startForCapture(level, mode, designIdx) { startLevel(level, mode || 'rush', designIdx); render(); },
    setManualStep(b) { G.manualStep = !!b; },
    stepSeconds(dt) { stepLogic(dt); computeLayout(); },
    renderNow() { render(); },
    advanceCapture(dt) {
      stepLogic(dt);
      render();
      return canvas.toDataURL('image/jpeg', 0.92);
    },
    resetSave() {
      G.coins = 60; G.unlocked = new Array(12).fill(false); G.starsMap = new Array(12).fill(0); G.unlockedLed = new Array(12).fill(0);
      saveLocal();
    },
    selectLed(i) { selectLed(i); render(); },
    setCarveProgress(pct) {
      const target = clamp(pct, 0, 100) / 100 * G.totalWaste;
      let need = Math.round(target) - G.removedWaste;
      const ord = G.wasteOrder;
      if (need > 0) {
        for (let i = 0; i < ord.length && need > 0; i++) {
          if (!ord[i].removed) { ord[i].removed = true; G.removedWaste++; need--; }
        }
      } else if (need < 0) {
        for (let i = ord.length - 1; i >= 0 && need < 0; i--) {
          if (ord[i].removed) { ord[i].removed = false; G.removedWaste--; need++; }
        }
      }
      G.carvePct = G.totalWaste ? (G.removedWaste / G.totalWaste) * 100 : 100;
      computeLayout(); render();
    },
    setPolishProgress(pct) {
      if (G.phase !== 'polish') { for (const c of G.cells) if (!c.keep) c.removed = true; G.carvePct = 100; G.phase = 'polish'; buildPolishGrid(); }
      const target = Math.round(clamp(pct, 0, 100) / 100 * G.pTotal);
      for (let i = 0; i < G.pOrder.length; i++) {
        const pc = G.pOrder[i], should = i < target;
        if (should && !pc.done) { pc.done = true; G.pDone++; eraseFrostAt(pc.nx, pc.ny, 0.15); }
        else if (!should && pc.done) { pc.done = false; G.pDone--; }
      }
      paintFrost();
      for (const pc of G.pOrder) { if (pc.done) eraseFrostAt(pc.nx, pc.ny, 0.026); }
      G.polishPct = G.pTotal ? (G.pDone / G.pTotal) * 100 : 100;
      computeLayout(); render();
    },
    setGlowCharge(v) { G.glowCharge = clamp(v, 0, 100); computeLayout(); render(); },
    forceReveal() { if (G.phase === 'glow' || G.phase === 'polish' || G.phase === 'chisel') { G.glowCharge = 100; triggerReveal(); render(); } },
    getChiselTargets() {
      const out = [];
      for (const c of G.cells) {
        if (!c.keep && !c.removed) out.push({ x: G.block.x + (c.c + 0.5) * (G.block.w / GRID_COLS), y: G.block.y + (c.r + 0.5) * (G.block.h / GRID_ROWS), nx: c.nx, ny: c.ny });
      }
      return out;
    },
    getKeepPoint() {
      for (const c of G.cells) {
        if (c.keep && Math.abs(c.nx) < 0.3 && Math.abs(c.ny) < 0.3) return { x: G.block.x + (c.c + 0.5) * (G.block.w / GRID_COLS), y: G.block.y + (c.r + 0.5) * (G.block.h / GRID_ROWS) };
      }
      return { x: G.block.cx, y: G.block.cy };
    },
    nextCarveSpot(seed) {
      const rem = G.wasteOrder.filter((c) => !c.removed);
      if (!rem.length) return { x: G.block.cx, y: G.block.cy };
      const c = rem[(Math.floor(seed || 0) * 7) % rem.length];
      return { x: G.block.cx + c.nx * G.block.w * 0.5, y: G.block.cy + c.ny * G.block.h * 0.5 };
    },
    nextOuterWaste(nearX, nearY) {
      // Pick from the outermost 35% of remaining waste so carving stays clean & precise
      const rem = G.wasteOrder.filter((c) => !c.removed);
      if (!rem.length) return null;
      const pool = rem.slice(0, Math.max(4, Math.ceil(rem.length * 0.35)));
      let best = pool[0], bd = Infinity;
      for (const c of pool) {
        const cx = G.block.cx + c.nx * G.block.w * 0.5, cy = G.block.cy + c.ny * G.block.h * 0.5;
        const d = Math.hypot(cx - nearX, cy - nearY);
        if (d < bd) { bd = d; best = c; }
      }
      return { x: G.block.cx + best.nx * G.block.w * 0.5, y: G.block.cy + best.ny * G.block.h * 0.5 };
    },
    nextPolishSpot() { return nextPolishSpot() || { x: G.block.cx, y: G.block.cy }; },
    findWasteNear(x, y, s) { const r = findWasteNear(x, y, s); return r ? { x: r.x, y: r.y } : { x: G.block.cx, y: G.block.cy }; },
    getCellAtCss(x, y) {
      const b = G.block, nx = ((x - b.x) / b.w) * 2 - 1, ny = ((y - b.y) / b.h) * 2 - 1;
      let best = null, bd = 99;
      for (const c of G.cells) { const d = Math.hypot(c.nx - nx, c.ny - ny); if (d < bd) { bd = d; best = c; } }
      return best ? { keep: best.keep, removed: best.removed } : null;
    }
  };

  loadSave();
  initSnow();
  resize();
  startLevel(1, 'rush'); // initializes grids, then return to menu for Play start page
  G.screen = 'menu'; G.phase = 'chisel';
  computeLayout();
  render();

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    if (!G.manualStep) stepLogic(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

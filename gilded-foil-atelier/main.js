// Gilded Foil Atelier — Vector relief motifs, lacquer & gold-leaf material renderer
'use strict';

const TAU = Math.PI * 2;
const SIM = 400;
const IN0 = 36, IN1 = 364; // inner lacquer panel bounds in sim coords

function mulberry32(a) {
  return function () {
    let t = (a += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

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
  const fam = family || 'system-ui, -apple-system, "Segoe UI", sans-serif';
  c.font = (weight || 700) + ' ' + s + 'px ' + fam;
  while (s > 8 && c.measureText(text).width > maxW) {
    s -= 0.5;
    c.font = (weight || 700) + ' ' + s + 'px ' + fam;
  }
  return s;
}

const METALS = [
  { id: '24k', name: '24K Gold', short: '24K', hi: '#fff6c4', light: '#f9dc74', mid: '#e3ac28', dark: '#a16c0d', deep: '#5b3804', spark: '#fff8d8' },
  { id: 'rose', name: 'Rose Gold', short: 'Rose', hi: '#ffeadb', light: '#f8c6a8', mid: '#e29573', dark: '#9f4f34', deep: '#592413', spark: '#fff2ea' },
  { id: 'champagne', name: 'Champagne Silver-Gilt', short: 'Champagne', hi: '#ffffff', light: '#f5eed8', mid: '#d9caa0', dark: '#968458', deep: '#574a2b', spark: '#ffffff' }
];

function poly(c, pts) {
  c.beginPath();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) c.moveTo(pts[i][0], pts[i][1]); else c.lineTo(pts[i][0], pts[i][1]);
  }
  c.closePath();
  c.fill();
}

function circleFill(c, x, y, r) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

function leafPetal(c, x0, y0, angle, len, wid) {
  // Pointed oval petal from (x0,y0) pointing along angle
  c.save();
  c.translate(x0, y0);
  c.rotate(angle + Math.PI / 2); // petal drawn pointing up (-Y)
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-wid, -len * 0.28, -wid * 0.92, -len * 0.78, 0, -len);
  c.bezierCurveTo(wid * 0.92, -len * 0.78, wid, -len * 0.28, 0, 0);
  c.closePath();
  c.fill();
  c.restore();
}


function roundPetal(c, cx, cy, angle, len, wid) {
  c.save(); c.translate(cx, cy); c.rotate(angle + Math.PI / 2);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(-wid * 1.05, -len * 0.18, -wid * 1.18, -len * 0.86, -wid * 0.25, -len);
  c.quadraticCurveTo(0, -len * 1.06, wid * 0.25, -len);
  c.bezierCurveTo(wid * 1.18, -len * 0.86, wid * 1.05, -len * 0.18, 0, 0);
  c.closePath(); c.fill();
  c.restore();
}

function ribbon(c, p0, p1, p2, w0, w1, steps) {
  steps = steps || 28;
  const L = [], R = [], C = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const dl = Math.hypot(dx, dy) || 1;
    const w = (w0 + (w1 - w0) * t) * 0.5;
    L.push([x - (dy / dl) * w, y + (dx / dl) * w]);
    R.push([x + (dy / dl) * w, y - (dx / dl) * w]);
    C.push([x, y, Math.atan2(dy, dx), w]);
  }
  c.beginPath();
  c.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < L.length; i++) c.lineTo(L[i][0], L[i][1]);
  for (let i = R.length - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
  c.closePath();
  c.fill();
  circleFill(c, p0[0], p0[1], w0 * 0.48);
  circleFill(c, p2[0], p2[1], w1 * 0.46);
  return C;
}

function heartPath(c, cx, cy, s, rot) {
  c.save();
  c.translate(cx, cy);
  if (rot) c.rotate(rot);
  c.beginPath();
  for (let i = 0; i <= 96; i++) {
    const t = (i / 96) * TAU;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    const px = x * s, py = y * s + 4 * s;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
  c.restore();
}

function star4(c, cx, cy, r, ir) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : ir, a = -Math.PI / 2 + i * Math.PI / 4;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  poly(c, pts);
}

function spiralCarve(c, cx, cy, rMax, rMin, turns, startA, lw) {
  c.save();
  c.strokeStyle = '#000'; c.lineWidth = lw; c.lineCap = 'round';
  c.beginPath();
  const steps = 70;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, r = rMax + (rMin - rMax) * t, a = startA + t * TAU * turns;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  c.restore();
}

// Each motif: shapes(g) fills white raised relief faces; carve(g) cuts black lacquer channels.
const MOTIFS = [
  {
    name: 'Lunar Peony', sub: 'Royal Flower Commission',
    shapes(c) {
      for (let i = 0; i < 10; i++) roundPetal(c, 200, 200, i * TAU / 10, 140, 36);
      for (let i = 0; i < 8; i++) roundPetal(c, 200, 200, i * TAU / 8 + TAU / 16, 104, 31);
      for (let i = 0; i < 6; i++) roundPetal(c, 200, 200, i * TAU / 6 + 0.2, 68, 23);
      circleFill(c, 200, 200, 25);
    },
    carve(c) {
      c.save();
      c.strokeStyle = '#000'; c.lineCap = 'round';
      // Curved scalloped separation channels between outer petals
      c.lineWidth = 5.5;
      for (let i = 0; i < 10; i++) {
        const a = i * TAU / 10 + TAU / 20;
        c.beginPath();
        c.arc(200, 200, 134, a - 0.09, a + 0.09);
        c.moveTo(200 + Math.cos(a) * 134, 200 + Math.sin(a) * 134);
        c.quadraticCurveTo(200 + Math.cos(a + 0.05) * 108, 200 + Math.sin(a + 0.05) * 108, 200 + Math.cos(a) * 92, 200 + Math.sin(a) * 92);
        c.stroke();
        // small curved petal fold accents near outer edge
        const a0 = i * TAU / 10;
        c.lineWidth = 3.4;
        c.beginPath();
        c.arc(200 + Math.cos(a0) * 74, 200 + Math.sin(a0) * 74, 46, a0 - 0.22, a0 + 0.22);
        c.stroke();
      }
      // Inner ring separation scallops
      c.lineWidth = 5;
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + TAU / 8 * 0.5 + TAU / 16;
        const a2 = i * TAU / 8 + TAU / 16;
        c.beginPath();
        c.moveTo(200 + Math.cos(a2 + 0.19) * 66, 200 + Math.sin(a2 + 0.19) * 66);
        c.quadraticCurveTo(200 + Math.cos(a2 + 0.12) * 88, 200 + Math.sin(a2 + 0.12) * 88, 200 + Math.cos(a2 + 0.19) * 98, 200 + Math.sin(a2 + 0.19) * 98);
        c.stroke();
      }
      c.restore();
      // Carved ring around center boss + tiny carved stamen dots ring
      c.save(); c.strokeStyle = '#000'; c.lineWidth = 4; c.beginPath(); c.arc(200, 200, 27, 0, TAU); c.stroke();
      for (let i = 0; i < 10; i++) {
        const a = i * TAU / 10;
        circleFill(c, 200 + Math.cos(a) * 17, 200 + Math.sin(a) * 17, 2.3);
      }
      c.restore();
    }
  },
  {
    name: 'Auspicious Clouds', sub: 'Ruyi Sky Blessing',
    shapes(c) {
      rrPath(c, 52, 234, 296, 58, 28); c.fill();
      circleFill(c, 200, 150, 64);
      circleFill(c, 148, 172, 42);
      circleFill(c, 252, 172, 42);
      circleFill(c, 96, 214, 40);
      circleFill(c, 304, 214, 40);
      // Two detached small ruyi cloud puffs flanking above with clear red space
      circleFill(c, 84, 106, 20); circleFill(c, 108, 110, 15);
      rrPath(c, 64, 110, 60, 18, 9); c.fill();
      circleFill(c, 318, 106, 20); circleFill(c, 294, 110, 15);
      rrPath(c, 278, 110, 58, 18, 9); c.fill();
    },
    carve(c) {
      spiralCarve(c, 200, 152, 48, 8, 1.3, -0.4, 7);
      spiralCarve(c, 96, 216, 27, 6, 1.2, 0.4, 5.5);
      spiralCarve(c, 304, 216, 27, 6, 1.2, Math.PI - 0.4, 5.5);
      c.strokeStyle = '#000'; c.lineCap = 'round'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(70, 258); c.bezierCurveTo(130, 250, 170, 268, 222, 258); c.bezierCurveTo(262, 251, 296, 260, 330, 256); c.stroke();
      c.lineWidth = 4.5;
      c.beginPath(); c.moveTo(88, 276); c.lineTo(312, 276); c.stroke();
      c.lineWidth = 5.5;
      c.beginPath(); c.moveTo(130, 200); c.quadraticCurveTo(138, 226, 132, 236); c.stroke();
      c.beginPath(); c.moveTo(270, 200); c.quadraticCurveTo(262, 226, 268, 236); c.stroke();
      // spiral on small side clouds
      spiralCarve(c, 88, 110, 12, 3, 1, 0, 3.4);
      spiralCarve(c, 314, 110, 12, 3, 1, 0, 3.4);
    }
  },
  {
    name: 'Golden Koi', sub: 'River Current Fortune',
    shapes(c) {
      // Flowing fan tail fanning down-right from tail peduncle
      const tx = 246, ty = 266;
      for (let i = 0; i < 7; i++) {
        const a = -0.08 + (i / 6) * 1.5;
        leafPetal(c, tx, ty, a, 98, 22);
      }
      // Broad rounded pectoral fins on both sides of belly
      leafPetal(c, 180, 164, 2.36, 80, 28);
      leafPetal(c, 218, 152, 0.56, 72, 26);
      // Plump rounded curved body along S arc
      ribbon(c, [126, 110], [240, 106], [248, 266], 70, 28, 40);
      circleFill(c, 126, 110, 34);
      // Barbels (whiskers)
      ribbon(c, [110, 124], [88, 136], [78, 160], 8, 4, 12);
      ribbon(c, [118, 134], [104, 154], [104, 178], 8, 4, 12);
      // Dorsal ridge fin along back
      ribbon(c, [158, 84], [206, 100], [228, 154], 18, 12, 20);
    },
    carve(c) {
      c.strokeStyle = '#000'; c.lineCap = 'round';
      // Soft gill crescent separating round head from body
      c.lineWidth = 5.5;
      c.beginPath(); c.moveTo(158, 82); c.quadraticCurveTo(174, 114, 150, 146); c.stroke();
      // Clear fish eye (outer ring + bold red pupil dot)
      c.lineWidth = 3.6;
      c.beginPath(); c.arc(124, 102, 10, 0, TAU); c.stroke();
      circleFill(c, 124, 102, 5.4);
      // Small mouth curve at snout
      c.lineWidth = 4;
      c.beginPath(); c.moveTo(94, 114); c.quadraticCurveTo(102, 120, 110, 116); c.stroke();
      // Only 3 gentle sweeping curved scale bands (no comb-teeth grid)
      c.lineWidth = 4.2;
      for (const t of [0.40, 0.56, 0.72]) {
        const u = 1 - t;
        const cx = u * u * 126 + 2 * u * t * 240 + t * t * 248;
        const cy = u * u * 110 + 2 * u * t * 106 + t * t * 266;
        const ang = Math.atan2(2 * u * (106 - 110) + 2 * t * (266 - 106), 2 * u * (240 - 126) + 2 * t * (248 - 240)) + Math.PI / 2;
        c.save(); c.translate(cx, cy); c.rotate(ang);
        c.beginPath(); c.arc(0, -22, 28, 0.42, Math.PI - 0.42); c.stroke();
        c.restore();
      }
      // Tail rays (5 soft rays)
      c.lineWidth = 4;
      for (let i = 1; i < 6; i++) {
        const a = -0.08 + (i / 6) * 1.5;
        c.beginPath(); c.moveTo(246 + Math.cos(a) * 24, 266 + Math.sin(a) * 24); c.quadraticCurveTo(246 + Math.cos(a + 0.05) * 56, 266 + Math.sin(a + 0.05) * 56, 246 + Math.cos(a) * 84, 266 + Math.sin(a) * 84); c.stroke();
      }
      // Soft pectoral fin crease lines (2 each)
      c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(176, 172); c.lineTo(134, 204); c.stroke();
      c.beginPath(); c.moveTo(186, 178); c.lineTo(148, 212); c.stroke();
      c.beginPath(); c.moveTo(222, 160); c.lineTo(256, 190); c.stroke();
      c.beginPath(); c.moveTo(228, 154); c.lineTo(262, 180); c.stroke();
    }
  },
  {
    name: 'Fire Goat Medallion', sub: 'Horned Flame Crest',
    shapes(c) {
      // medallion ring
      c.save(); c.strokeStyle = '#fff'; c.lineWidth = 14; c.beginPath(); c.arc(200, 200, 144, 0, TAU); c.stroke(); c.restore();
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + TAU / 16;
        circleFill(c, 200 + Math.cos(a) * 144, 200 + Math.sin(a) * 144, 10);
      }
      // curled horns (draw wide ribbons)
      ribbon(c, [172, 134], [70, 66], [82, 194], 30, 22, 34);
      ribbon(c, [82, 194], [88, 240], [132, 222], 22, 13, 18);
      ribbon(c, [228, 134], [330, 66], [318, 194], 30, 22, 34);
      ribbon(c, [318, 194], [312, 240], [268, 222], 22, 13, 18);
      // ears
      leafPetal(c, 146, 174, -1.95, 52, 15);
      leafPetal(c, 254, 174, 1.95 - Math.PI, 52, 15); // mirror handled below explicitly
      c.save(); c.translate(400, 0); c.scale(-1, 1); leafPetal(c, 146, 174, -1.95, 52, 15); c.restore();
      // angular goat face
      c.beginPath();
      c.moveTo(156, 126); c.quadraticCurveTo(200, 108, 244, 126);
      c.bezierCurveTo(240, 188, 228, 240, 210, 274);
      c.lineTo(190, 274);
      c.bezierCurveTo(172, 240, 160, 188, 156, 126);
      c.closePath(); c.fill();
      // flame beard
      poly(c, [[180, 266], [220, 266], [212, 298], [200, 316], [188, 298]]);
    },
    carve(c) {
      c.strokeStyle = '#000'; c.lineCap = 'round';
      // horn ridges
      c.lineWidth = 4;
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        const lx = 162 - t * 72, ly = 128 - t * 22 + t * t * 68;
        c.beginPath(); c.moveTo(lx - 6, ly - 10); c.lineTo(lx + 8, ly + 9); c.stroke();
        const rx = 400 - lx;
        c.beginPath(); c.moveTo(rx + 6, ly - 10); c.lineTo(rx - 8, ly + 9); c.stroke();
      }
      // face bridge & eyes & nostrils
      c.lineWidth = 4.5;
      c.beginPath(); c.moveTo(200, 126); c.lineTo(200, 224); c.stroke();
      c.lineWidth = 6.5;
      c.beginPath(); c.moveTo(166, 174); c.lineTo(188, 182); c.stroke();
      c.beginPath(); c.moveTo(234, 174); c.lineTo(212, 182); c.stroke();
      c.lineWidth = 4.5;
      c.beginPath(); c.moveTo(188, 246); c.lineTo(200, 236); c.lineTo(212, 246); c.stroke();
      // beard flames
      c.lineWidth = 3.6;
      c.beginPath(); c.moveTo(194, 276); c.lineTo(196, 300); c.stroke();
      c.beginPath(); c.moveTo(206, 276); c.lineTo(204, 300); c.stroke();
    }
  },
  {
    name: 'Valentine Rose', sub: 'Heart in Full Bloom',
    shapes(c) {
      // leaves at base
      leafPetal(c, 176, 296, -2.15, 62, 22);
      leafPetal(c, 224, 296, 2.15 - Math.PI * 2 + Math.PI, 62, 22); // corrected below
      c.save(); c.translate(400, 0); c.scale(-1, 1); leafPetal(c, 176, 296, -2.15, 62, 22); c.restore();
      heartPath(c, 200, 178, 9.4, 0);
    },
    carve(c) {
      c.save();
      c.strokeStyle = '#000'; c.lineJoin = 'round'; c.lineCap = 'round';
      // Single outer heart contour channel framing the rose bloom
      const s = 7.7;
      c.lineWidth = 6.5;
      c.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = (i / 100) * TAU;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        const px = 200 + x * s, py = 178 + y * s + 4 * s;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath(); c.stroke();
      // Rose swirl: overlapping C-shaped petal cups in 3 concentric tiers (reads as a rose, not nested hearts)
      c.lineWidth = 6.2;
      const cups = [
        [58, -1.95, 1.05], [58, -0.12, 1.0], [58, 1.78, 1.05],
        [92, -2.35, 0.82], [92, -0.78, 0.8], [92, 0.68, 0.8], [92, 2.28, 0.78]
      ];
      for (const [rad, a0, span] of cups) {
        c.beginPath();
        c.arc(200, 184, rad, a0, a0 + span);
        c.stroke();
        // curled petal lip hook at the leading end of each cup
        const ex = 200 + Math.cos(a0) * rad, ey = 184 + Math.sin(a0) * rad;
        c.beginPath();
        c.arc(ex + Math.cos(a0 + 1.4) * 9, ey + Math.sin(a0 + 1.4) * 9, 9.5, a0 + Math.PI * 0.9, a0 + Math.PI * 1.85);
        c.stroke();
      }
      c.restore();
      spiralCarve(c, 200, 184, 33, 4.5, 2.3, 0.4, 5.8);
      // leaf veins
      c.strokeStyle = '#000'; c.lineCap = 'round'; c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(172, 298); c.lineTo(132, 326); c.stroke();
      c.beginPath(); c.moveTo(228, 298); c.lineTo(268, 326); c.stroke();
    }
  },
  {
    name: 'Lotus Lantern', sub: 'Palace Glow Festival',
    shapes(c) {
      // hanging ring & cord
      c.save(); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(200, 52, 15, 0, TAU); c.stroke(); c.restore();
      rrPath(c, 190, 64, 20, 20, 5); c.fill();
      // upper lotus crown petals
      leafPetal(c, 200, 122, 0, 56, 19);
      leafPetal(c, 176, 122, -0.48, 52, 18);
      leafPetal(c, 224, 122, 0.48, 52, 18);
      leafPetal(c, 148, 124, -0.9, 48, 17);
      leafPetal(c, 252, 124, 0.9, 48, 17);
      rrPath(c, 118, 116, 164, 18, 7); c.fill();
      // barrel body
      c.beginPath();
      c.moveTo(126, 130); c.lineTo(274, 130);
      c.bezierCurveTo(296, 166, 296, 212, 274, 248);
      c.lineTo(126, 248);
      c.bezierCurveTo(104, 212, 104, 166, 126, 130);
      c.closePath(); c.fill();
      // lower lotus bowl petals
      leafPetal(c, 200, 244, Math.PI, 50, 19);
      leafPetal(c, 176, 244, Math.PI + 0.48, 46, 18);
      leafPetal(c, 224, 244, Math.PI - 0.48, 46, 18);
      leafPetal(c, 148, 244, Math.PI + 0.9, 44, 17);
      leafPetal(c, 252, 244, Math.PI - 0.9, 44, 17);
      rrPath(c, 162, 280, 76, 14, 6); c.fill();
      // tassel
      rrPath(c, 192, 292, 16, 18, 5); c.fill();
      c.beginPath(); c.moveTo(182, 310); c.lineTo(218, 310); c.lineTo(226, 360); c.quadraticCurveTo(200, 366, 174, 360); c.closePath(); c.fill();
    },
    carve(c) {
      c.strokeStyle = '#000'; c.lineCap = 'round';
      c.lineWidth = 5;
      for (const off of [-52, -26, 0, 26, 52]) {
        c.beginPath();
        c.moveTo(200 + off * 0.92, 136);
        c.quadraticCurveTo(200 + off * 1.12, 189, 200 + off * 0.92, 242);
        c.stroke();
      }
      // center diamond motif carve? Keep central panel with small diamond frame
      c.lineWidth = 3.8;
      c.beginPath(); c.moveTo(200, 172); c.lineTo(216, 189); c.lineTo(200, 206); c.lineTo(184, 189); c.closePath(); c.stroke();
      // lotus petal veins
      c.lineWidth = 3.4;
      for (const [x0, y0, x1, y1] of [[200, 116, 200, 84], [176, 116, 162, 92], [224, 116, 238, 92], [200, 250, 200, 278], [176, 250, 162, 272], [224, 250, 238, 272]]) {
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      }
      // tassel strands
      c.lineWidth = 3.2;
      for (const x of [184, 192, 200, 208, 216]) {
        c.beginPath(); c.moveTo(x, 316); c.lineTo(x + (x - 200) * 0.14, 356); c.stroke();
      }
    }
  },
  {
    name: 'Sunburst Phoenix', sub: 'Dawn Firebird Medallion',
    shapes(c) {
      // Two grand symmetrical wings fanning wide up-outward (7 distinct primary feathers each)
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const aL = -2.86 + t * 1.06;
        leafPetal(c, 178, 198, aL, 134 - Math.abs(t - 0.5) * 22, 20);
        const aR = -0.28 - t * 1.06;
        leafPetal(c, 222, 198, aR, 134 - Math.abs(t - 0.5) * 22, 20);
      }
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        leafPetal(c, 180, 202, -2.72 + t * 0.85, 88, 18);
        leafPetal(c, 220, 202, -0.42 - t * 0.85, 88, 18);
      }
      // 5 long flowing tail plumes
      ribbon(c, [192, 254], [146, 294], [104, 346], 16, 7, 24);
      ribbon(c, [208, 254], [254, 294], [296, 346], 16, 7, 24);
      ribbon(c, [196, 258], [174, 310], [154, 354], 15, 6, 24);
      ribbon(c, [204, 258], [226, 310], [246, 354], 15, 6, 24);
      ribbon(c, [200, 260], [200, 314], [200, 356], 15, 7, 24);
      // Body, S-neck, head & beak (drawn after wings so body sits cleanly on top)
      ribbon(c, [200, 264], [174, 206], [204, 142], 44, 22, 32);
      circleFill(c, 206, 130, 19);
      poly(c, [[222, 122], [254, 116], [224, 140]]);
      // Crest plumes sweeping back
      ribbon(c, [202, 114], [174, 76], [144, 78], 10, 4, 18);
      ribbon(c, [206, 110], [188, 66], [164, 54], 10, 4, 18);
      ribbon(c, [200, 118], [166, 94], [138, 102], 8, 4, 16);
      // Legs tucked perch
      ribbon(c, [190, 250], [182, 268], [172, 280], 9, 6, 10);
      ribbon(c, [210, 250], [218, 268], [228, 280], 9, 6, 10);
    },
    carve(c) {
      c.strokeStyle = '#000'; c.lineCap = 'round';
      // Carve body separation outline against overlapping wing bases so bird torso & neck pop
      c.lineWidth = 5.5;
      c.beginPath(); c.moveTo(174, 250); c.quadraticCurveTo(152, 198, 188, 140); c.stroke();
      c.beginPath(); c.moveTo(224, 250); c.quadraticCurveTo(214, 198, 220, 140); c.stroke();
      // Primary feather shafts
      c.lineWidth = 3.4;
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        const aL = -2.86 + t * 1.06, lenL = 118 - Math.abs(t - 0.5) * 20;
        c.beginPath(); c.moveTo(178 + Math.cos(aL) * 34, 198 + Math.sin(aL) * 34); c.lineTo(178 + Math.cos(aL) * lenL, 198 + Math.sin(aL) * lenL); c.stroke();
        const aR = -0.28 - t * 1.06, lenR = lenL;
        c.beginPath(); c.moveTo(222 + Math.cos(aR) * 34, 198 + Math.sin(aR) * 34); c.lineTo(222 + Math.cos(aR) * lenR, 198 + Math.sin(aR) * lenR); c.stroke();
      }
      // Breast plumage arc & tail ribbon veins
      c.lineWidth = 3.8;
      c.beginPath(); c.arc(202, 182, 22, 0.3, 2.5); c.stroke();
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(192, 270); c.quadraticCurveTo(150, 300, 110, 340); c.stroke();
      c.beginPath(); c.moveTo(208, 270); c.quadraticCurveTo(250, 300, 290, 340); c.stroke();
      c.beginPath(); c.moveTo(196, 272); c.quadraticCurveTo(174, 312, 156, 348); c.stroke();
      c.beginPath(); c.moveTo(204, 272); c.quadraticCurveTo(226, 312, 244, 348); c.stroke();
      circleFill(c, 209, 127, 4.2);
    }
  },
  {
    name: 'Imperial Butterfly', sub: 'Gilded Wing Specimen',
    shapes(c) {
      // forewings (left + mirrored right)
      for (const side of [-1, 1]) {
        c.save(); c.translate(200, 0); c.scale(side, 1); c.translate(-200, 0);
        c.beginPath();
        c.moveTo(194, 172);
        c.bezierCurveTo(158, 108, 104, 62, 66, 82);
        c.bezierCurveTo(36, 100, 52, 152, 92, 174);
        c.quadraticCurveTo(140, 194, 194, 188);
        c.closePath(); c.fill();
        // hindwing + swallowtail
        c.beginPath();
        c.moveTo(194, 190);
        c.bezierCurveTo(138, 186, 88, 204, 84, 240);
        c.bezierCurveTo(82, 268, 116, 284, 134, 290);
        c.lineTo(118, 318);
        c.lineTo(146, 296);
        c.quadraticCurveTo(176, 282, 194, 244);
        c.closePath(); c.fill();
        // antenna
        ribbon(c, [194, 148], [172, 108], [152, 92], 6, 4, 16);
        circleFill(c, 152, 92, 5.5);
        c.restore();
      }
      // body
      circleFill(c, 200, 152, 12);
      c.save(); c.translate(200, 178); c.beginPath(); c.ellipse(0, 0, 13, 20, 0, 0, TAU); c.fill(); c.restore();
      ribbon(c, [200, 192], [200, 226], [200, 258], 19, 8, 16);
    },
    carve(c) {
      c.strokeStyle = '#000'; c.lineCap = 'round';
      for (const side of [-1, 1]) {
        c.save(); c.translate(200, 0); c.scale(side, 1); c.translate(-200, 0);
        c.lineWidth = 4.2;
        for (const [x1, y1] of [[72, 92], [58, 122], [74, 154], [108, 170]]) {
          c.beginPath(); c.moveTo(186, 174); c.quadraticCurveTo(140, 144, x1, y1); c.stroke();
        }
        c.lineWidth = 3.8;
        for (const [x1, y1] of [[96, 224], [100, 250], [128, 276]]) {
          c.beginPath(); c.moveTo(188, 196); c.lineTo(x1, y1); c.stroke();
        }
        // eye spot carved ring
        c.lineWidth = 5.5;
        c.beginPath(); c.arc(120, 120, 18, 0, TAU); c.stroke();
        c.lineWidth = 4;
        c.beginPath(); c.arc(134, 240, 11, 0, TAU); c.stroke();
        c.restore();
      }
      c.lineWidth = 3.2;
      for (const y of [208, 222, 236]) {
        c.beginPath(); c.moveTo(190, y); c.lineTo(210, y); c.stroke();
      }
    }
  },
  {
    name: 'Jade Rabbit Moon', sub: 'Moonlit Silhouette',
    shapes(c) {
      // Crescent moon: belly on left, horns top & bottom-right, wide open sky bowl in the middle
      circleFill(c, 202, 206, 128);
      c.save(); c.fillStyle = '#000'; circleFill(c, 276, 162, 114); c.restore();
      // Stars in open sky away from rabbit ears
      star4(c, 318, 76, 20, 6.5);
      star4(c, 336, 168, 13, 4.6);
      star4(c, 106, 68, 14, 5);
      // Seated rabbit silhouette inside open sky bowl (round head + two long upright ears + round body)
      // Ears (two long vertical ears pointing UP: angle = -PI/2)
      leafPetal(c, 261, 196, -Math.PI / 2 - 0.13, 66, 11.5);
      leafPetal(c, 279, 196, -Math.PI / 2 + 0.12, 70, 11.5);
      // Round head
      circleFill(c, 271, 211, 22);
      // Plump round body
      c.save(); c.translate(266, 246); c.beginPath(); c.ellipse(0, 0, 26, 24, -0.08, 0, TAU); c.fill(); c.restore();
      // Small round tail puff on back-left (in open sky, clear of moon rim)
      circleFill(c, 240, 249, 8.5);
      // Hind foot resting on the lower inner curve of the moon
      c.save(); c.translate(281, 268); c.rotate(-0.12); c.beginPath(); c.ellipse(0, 0, 14, 7, 0, 0, TAU); c.fill(); c.restore();
    },
    carve(c) {
      c.strokeStyle = '#000'; c.lineCap = 'round';
      // Inner ear channels emphasizing two separate long ears
      c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(261, 186); c.lineTo(254, 142); c.stroke();
      c.beginPath(); c.moveTo(279, 185); c.lineTo(283, 140); c.stroke();
      // Clear eye + tiny nose dot
      circleFill(c, 279, 207, 4.2);
      circleFill(c, 292, 214, 2.2);
      // Neck collar & round haunch curve
      c.lineWidth = 3.6;
      c.beginPath(); c.moveTo(254, 228); c.quadraticCurveTo(270, 233, 286, 225); c.stroke();
      c.beginPath(); c.arc(267, 250, 14, -0.7, 1.35); c.stroke();
      // Moon inner detail arcs on thick left crescent belly
      c.lineWidth = 4.2;
      c.beginPath(); c.arc(202, 206, 104, 2.1, 2.95); c.stroke();
      c.beginPath(); c.arc(202, 206, 88, 2.25, 2.85); c.stroke();
    }
  },
  {
    name: 'Snowflake Star', sub: 'Winter Crystal Lattice',
    shapes(c) {
      // central hexagon
      const hex = (r) => {
        const pts = [];
        for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; pts.push([200 + Math.cos(a) * r, 200 + Math.sin(a) * r]); }
        poly(c, pts);
      };
      hex(42);
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 3;
        // main spine
        c.save(); c.translate(200, 200); c.rotate(a + Math.PI / 2);
        poly(c, [[-9, 20], [-7, 132], [0, 152], [7, 132], [9, 20]]);
        c.restore();
        // V barbs at two stations
        for (const [r, len, w] of [[72, 40, 9], [106, 30, 7]]) {
          for (const s of [-1, 1]) {
            const ba = a + s * 0.72;
            leafPetal(c, 200 + Math.cos(a) * r, 200 + Math.sin(a) * r, ba, len, w);
          }
        }
        // secondary diamond spokes at 30 deg
        const sa = a + Math.PI / 6;
        leafPetal(c, 200, 200, sa, 62, 10);
      }
    },
    carve(c) {
      c.save(); c.fillStyle = '#000';
      const pts = [];
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i * Math.PI / 3; pts.push([200 + Math.cos(a) * 13, 200 + Math.sin(a) * 13]); }
      poly(c, pts);
      // small diamond notches along spines
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 3;
        c.save(); c.translate(200 + Math.cos(a) * 88, 200 + Math.sin(a) * 88); c.rotate(a);
        poly(c, [[-5, 0], [0, -7], [5, 0], [0, 7]]);
        c.restore();
      }
      c.restore();
    }
  },
  {
    name: 'Crane & Moon', sub: 'Moonrise Flight',
    shapes(c) {
      // full moon disc in upper-left sky (well separated from crane head)
      circleFill(c, 102, 96, 50);
      // long trailing legs
      ribbon(c, [164, 254], [130, 292], [98, 336], 8, 5, 18);
      ribbon(c, [174, 258], [144, 300], [116, 346], 8, 5, 18);
      // far wing (upper-left/upper fan of distinct primaries)
      for (let i = 0; i < 8; i++) {
        const a = -2.72 + i * 0.14;
        leafPetal(c, 192, 232, a, 126 - Math.abs(i - 3.5) * 4, 14);
      }
      // near wing sweeping right (distinct primaries)
      for (let i = 0; i < 7; i++) {
        const a = -0.62 + i * 0.12;
        leafPetal(c, 198, 232, a, 112 - i * 3, 14);
      }
      // body
      c.save(); c.translate(180, 246); c.rotate(-0.32); c.beginPath(); c.ellipse(0, 0, 46, 24, 0, 0, TAU); c.fill(); c.restore();
      // long S neck + head + pointed beak pointing right (clear red sky around beak)
      ribbon(c, [208, 236], [252, 186], [234, 118], 21, 13, 32);
      c.save(); c.translate(232, 116); c.rotate(-0.18); c.beginPath(); c.ellipse(0, 0, 13, 10, 0, 0, TAU); c.fill(); c.restore();
      poly(c, [[242, 110], [290, 102], [242, 122]]);
      // small cloud swirl bottom-right
      circleFill(c, 288, 316, 20); circleFill(c, 308, 322, 14); circleFill(c, 268, 324, 14);
      rrPath(c, 250, 322, 76, 15, 7); c.fill();
    },
    carve(c) {
      c.strokeStyle = '#000'; c.lineCap = 'round';
      c.lineWidth = 4.5;
      for (let i = 0; i < 8; i++) {
        const a = -2.72 + (i + 0.5) * 0.14;
        c.beginPath(); c.moveTo(192 + Math.cos(a) * 34, 232 + Math.sin(a) * 34); c.lineTo(192 + Math.cos(a) * 114, 232 + Math.sin(a) * 114); c.stroke();
      }
      for (let i = 0; i < 7; i++) {
        const a = -0.62 + (i + 0.5) * 0.12;
        c.beginPath(); c.moveTo(198 + Math.cos(a) * 32, 232 + Math.sin(a) * 32); c.lineTo(198 + Math.cos(a) * 104, 232 + Math.sin(a) * 104); c.stroke();
      }
      c.lineWidth = 4;
      c.beginPath(); c.moveTo(222, 228); c.quadraticCurveTo(240, 182, 226, 126); c.stroke();
      circleFill(c, 234, 114, 3.2);
      // cloud spiral
      spiralCarve(c, 288, 324, 14, 3, 1.1, 0, 3.6);
    }
  },
  {
    name: 'Festival Knot', sub: 'Interlaced Fortune Cord',
    shapes(c) {
      // top hanging loop + connector
      c.save(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.beginPath(); c.arc(200, 42, 13, 0, TAU); c.stroke(); c.restore();
      // woven diagonal square knot (45 deg rotated grid)
      c.save(); c.translate(200, 194); c.rotate(Math.PI / 4);
      const bandW = 25, gap = 48;
      for (const o of [-gap, 0, gap]) {
        rrPath(c, -82, o - bandW / 2, 164, bandW, 4); c.fill();
        rrPath(c, o - bandW / 2, -82, bandW, 164, 4); c.fill();
      }
      // carve under-passes at alternating intersections to create true over/under weave
      for (let ix = -1; ix <= 1; ix++) {
        for (let iy = -1; iy <= 1; iy++) {
          const cx = ix * gap, cy = iy * gap;
          const overVertical = ((ix + iy + 2) % 2 === 0);
          c.fillStyle = '#000';
          c.fillRect(cx - (overVertical ? 18 : bandW / 2 + 5), cy - (overVertical ? bandW / 2 + 5 : 18), overVertical ? 36 : bandW + 10, overVertical ? bandW + 10 : 36);
          c.fillStyle = '#fff';
          if (overVertical) c.fillRect(cx - bandW / 2, cy - 19, bandW, 38);
          else c.fillRect(cx - 19, cy - bandW / 2, 38, bandW);
        }
      }
      c.restore();
      // side ear loops
      for (const sx of [86, 314]) {
        c.save(); c.strokeStyle = '#fff'; c.lineWidth = 10; c.beginPath(); c.arc(sx, 194, 16, 0, TAU); c.stroke(); c.restore();
      }
      // bottom cords & double tassels
      rrPath(c, 178, 296, 12, 20, 4); c.fill();
      rrPath(c, 210, 296, 12, 20, 4); c.fill();
      circleFill(c, 184, 314, 9); circleFill(c, 216, 314, 9);
      c.beginPath(); c.moveTo(172, 322); c.lineTo(196, 322); c.lineTo(200, 360); c.lineTo(168, 360); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(204, 322); c.lineTo(228, 322); c.lineTo(232, 360); c.lineTo(200, 360); c.closePath(); c.fill();
    },
    carve(c) {
      c.strokeStyle = '#000'; c.lineCap = 'round'; c.lineWidth = 3.2;
      for (const x of [176, 184, 192, 208, 216, 224]) {
        c.beginPath(); c.moveTo(x, 328); c.lineTo(x, 356); c.stroke();
      }
    }
  }
];

// Clean up Peony center: add carved ring + stamen seed dots (done via extra carve on motif 0)


// ---------------- Offscreen relief cache & simulation data ----------------
const MOTIF_CACHE = new Array(12).fill(null);
const GOLD_TEX_CACHE = new Map();
const RELIEF_GOLD_CACHE = new Map();

function makeGoldTexture(metalIdx) {
  if (GOLD_TEX_CACHE.has(metalIdx)) return GOLD_TEX_CACHE.get(metalIdx);
  const m = METALS[metalIdx] || METALS[0];
  const cv = document.createElement('canvas'); cv.width = SIM; cv.height = SIM;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, SIM, SIM);
  g.addColorStop(0, m.dark); g.addColorStop(0.14, m.mid); g.addColorStop(0.26, m.hi);
  g.addColorStop(0.36, m.light); g.addColorStop(0.48, m.mid); g.addColorStop(0.62, m.light);
  g.addColorStop(0.74, m.hi); g.addColorStop(0.86, m.mid); g.addColorStop(1, m.dark);
  c.fillStyle = g; c.fillRect(0, 0, SIM, SIM);

  // Secondary sheen band (metallic anisotropy)
  const g2 = c.createLinearGradient(SIM, 0, 0, SIM);
  g2.addColorStop(0, 'rgba(255,255,240,0.10)'); g2.addColorStop(0.5, 'rgba(90,50,5,0.08)'); g2.addColorStop(1, 'rgba(255,255,240,0.10)');
  c.fillStyle = g2; c.fillRect(0, 0, SIM, SIM);

  // Gold leaf crinkle facets
  const rng = mulberry32(900 + metalIdx * 77);
  for (let i = 0; i < 420; i++) {
    const x = rng() * SIM, y = rng() * SIM, r = 6 + rng() * 20, a = rng() * TAU;
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.lineTo(x + Math.cos(a + 2.1) * r * 0.8, y + Math.sin(a + 2.1) * r * 0.8);
    c.lineTo(x + Math.cos(a + 4.3) * r * 0.7, y + Math.sin(a + 4.3) * r * 0.7);
    c.closePath();
    c.fillStyle = i % 2 === 0 ? 'rgba(255,252,225,0.075)' : 'rgba(90,50,0,0.06)';
    c.fill();
  }
  // Fine leaf square seams (subtle diagonal grid texture)
  c.strokeStyle = 'rgba(110,65,5,0.10)'; c.lineWidth = 1;
  for (let k = 0; k < SIM; k += 64) {
    c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 18, SIM); c.stroke();
    c.beginPath(); c.moveTo(0, k); c.lineTo(SIM, k + 12); c.stroke();
  }
  GOLD_TEX_CACHE.set(metalIdx, cv);
  return cv;
}

function plaqueOutline(c, x, y, size, chamferRatio) {
  const ch = size * (chamferRatio || 0.085);
  c.beginPath();
  c.moveTo(x + ch, y); c.lineTo(x + size - ch, y); c.lineTo(x + size, y + ch);
  c.lineTo(x + size, y + size - ch); c.lineTo(x + size - ch, y + size); c.lineTo(x + ch, y + size);
  c.lineTo(x, y + size - ch); c.lineTo(x, y + ch); c.closePath();
}

function buildMotif(idx) {
  if (MOTIF_CACHE[idx]) return MOTIF_CACHE[idx];
  const def = MOTIFS[idx];
  const mc = document.createElement('canvas'); mc.width = SIM; mc.height = SIM;
  const mctx = mc.getContext('2d');
  mctx.fillStyle = '#000'; mctx.fillRect(0, 0, SIM, SIM);
  mctx.fillStyle = '#fff'; mctx.strokeStyle = '#fff';
  def.shapes(mctx);
  def.carve(mctx);
  if (def.carveExtra) def.carveExtra(mctx);

  const mdata = mctx.getImageData(0, 0, SIM, SIM).data;
  const mask = new Uint8Array(SIM * SIM);
  let totalRelief = 0;
  for (let y = 0; y < SIM; y++) {
    for (let x = 0; x < SIM; x++) {
      const i = y * SIM + x;
      if (x >= IN0 && x < IN1 && y >= IN0 && y < IN1 && mdata[i * 4] > 110) {
        mask[i] = 1; totalRelief++;
      }
    }
  }

  // Build lacquer plaque canvas (400x400): outer bevel frame + gilt fillet + vermilion relief panel
  const lc = document.createElement('canvas'); lc.width = SIM; lc.height = SIM;
  const lctx = lc.getContext('2d');
  lctx.save();
  plaqueOutline(lctx, 1, 1, SIM - 2, 0.085); lctx.clip();
  const frameG = lctx.createLinearGradient(0, 0, SIM, SIM);
  frameG.addColorStop(0, '#c51f27'); frameG.addColorStop(0.35, '#961017'); frameG.addColorStop(0.75, '#6e080d'); frameG.addColorStop(1, '#4d0408');
  lctx.fillStyle = frameG; lctx.fillRect(0, 0, SIM, SIM);

  // Outer dark carved rim
  lctx.strokeStyle = '#3c0205'; lctx.lineWidth = 5;
  plaqueOutline(lctx, 3, 3, SIM - 6, 0.085); lctx.stroke();

  // Gilt pinstripe inlay
  lctx.strokeStyle = '#e6b84c'; lctx.lineWidth = 3.2;
  rrPath(lctx, 22, 22, SIM - 44, SIM - 44, 12); lctx.stroke();
  lctx.strokeStyle = 'rgba(255,232,150,0.65)'; lctx.lineWidth = 1.1;
  rrPath(lctx, 25, 25, SIM - 50, SIM - 50, 10); lctx.stroke();

  // Inner panel base
  rrPath(lctx, IN0, IN0, IN1 - IN0, IN1 - IN0, 8); lctx.clip();
  lctx.restore();

  // Inner pixel layer with relief bevels & channels
  const pixC = document.createElement('canvas'); pixC.width = SIM; pixC.height = SIM;
  const pctx = pixC.getContext('2d');
  const img = pctx.createImageData(SIM, SIM);
  const d = img.data;
  const rng = mulberry32(1200 + idx * 31);
  for (let y = 0; y < SIM; y++) {
    for (let x = 0; x < SIM; x++) {
      const i = y * SIM + x;
      if (x < IN0 || x >= IN1 || y < IN0 || y >= IN1) continue;
      const dx = x - IN0, dy = y - IN0, dw = IN1 - IN0;
      if ((dx < 4 || dx >= dw - 4 || dy < 4 || dy >= dw - 4)) continue;
      const n = (rng() - 0.5) * 7;
      const light = 1 - (x - 110) / 480 - (y - 110) / 560;
      let r, g, b;
      if (mask[i]) {
        r = 206 + light * 16 + n; g = 30 + light * 7 + n * 0.3; b = 34 + light * 6 + n * 0.3;
        // bevel highlight & shadow against channels
        const upLeft = (x > 1 && y > 1) ? mask[(y - 2) * SIM + (x - 2)] : 1;
        const dnRight = (x < SIM - 3 && y < SIM - 3) ? mask[(y + 2) * SIM + (x + 2)] : 1;
        const dnLeft = (x > 1 && y < SIM - 3) ? mask[(y + 2) * SIM + (x - 2)] : 1;
        if (!upLeft) { r = 255; g = 104; b = 92; }
        else if (!dnRight || !dnLeft) { r = 132; g = 12; b = 18; }
      } else {
        r = 156 + light * 18 + n; g = 18 + light * 4 + n * 0.3; b = 24 + light * 4 + n * 0.3;
        // carved wall inner shadow next to raised face
        let nearRaised = false;
        for (let oy = -3; oy <= 3 && !nearRaised; oy++) {
          for (let ox = -3; ox <= 3; ox++) {
            const xx = x + ox, yy = y + oy;
            if (xx >= 0 && xx < SIM && yy >= 0 && yy < SIM && mask[yy * SIM + xx]) { nearRaised = true; break; }
          }
        }
        if (nearRaised) { r *= 0.72; g *= 0.66; b *= 0.68; }
      }
      const o = i * 4;
      d[o] = Math.max(0, Math.min(255, r)); d[o + 1] = Math.max(0, Math.min(255, g)); d[o + 2] = Math.max(0, Math.min(255, b)); d[o + 3] = 255;
    }
  }
  pctx.putImageData(img, 0, 0);
  lctx.drawImage(pixC, 0, 0);

  // Inner panel bevel rim highlight
  lctx.save();
  lctx.strokeStyle = 'rgba(255,120,100,0.42)'; lctx.lineWidth = 2;
  rrPath(lctx, IN0 + 2, IN0 + 2, IN1 - IN0 - 4, IN1 - IN0 - 4, 6); lctx.stroke();
  lctx.strokeStyle = 'rgba(50,3,6,0.7)'; lctx.lineWidth = 3;
  rrPath(lctx, IN0, IN0, IN1 - IN0, IN1 - IN0, 8); lctx.stroke();
  lctx.restore();

  // Precompute relief highlight mask (for shine overlays)
  const reliefAlpha = document.createElement('canvas'); reliefAlpha.width = SIM; reliefAlpha.height = SIM;
  const rctx = reliefAlpha.getContext('2d');
  const rimg = rctx.createImageData(SIM, SIM);
  for (let i = 0; i < SIM * SIM; i++) {
    if (mask[i]) { rimg.data[i * 4] = 255; rimg.data[i * 4 + 1] = 255; rimg.data[i * 4 + 2] = 255; rimg.data[i * 4 + 3] = 255; }
  }
  rctx.putImageData(rimg, 0, 0);

  // Leaf lattice: 5x5 over inner panel
  const cells = [];
  const gx0 = 44, gy0 = 44, span = 312, pitch = span / 5, over = 4.5;
  for (let r = 0; r < 5; r++) {
    for (let col = 0; col < 5; col++) {
      const x0 = Math.max(IN0 + 1, Math.floor(gx0 + col * pitch - over));
      const y0 = Math.max(IN0 + 1, Math.floor(gy0 + r * pitch - over));
      const x1 = Math.min(IN1 - 1, Math.ceil(gx0 + (col + 1) * pitch + over));
      const y1 = Math.min(IN1 - 1, Math.ceil(gy0 + (r + 1) * pitch + over));
      let rc = 0, tot = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { tot++; rc += mask[yy * SIM + xx]; }
      cells.push({ idx: r * 5 + col, col, row: r, cx: gx0 + (col + 0.5) * pitch, cy: gy0 + (r + 0.5) * pitch, x0, y0, x1, y1, reliefFrac: rc / tot, target: false });
    }
  }
  const byRelief = cells.slice().sort((a, b) => b.reliefFrac - a.reliefFrac);
  let targets = byRelief.filter((c) => c.reliefFrac >= 0.045).slice(0, 20);
  if (targets.length < 15) targets = byRelief.slice(0, 15);
  for (const c of targets) c.target = true;

  const out = { def, baseCanvas: lc, mask, reliefAlpha, totalRelief, cells, targetCount: targets.length };
  MOTIF_CACHE[idx] = out;
  return out;
}

function getReliefGoldCanvas(motifIdx, metalIdx) {
  const key = motifIdx + ':' + metalIdx;
  if (RELIEF_GOLD_CACHE.has(key)) return RELIEF_GOLD_CACHE.get(key);
  const md = buildMotif(motifIdx);
  const cv = document.createElement('canvas'); cv.width = SIM; cv.height = SIM;
  const c = cv.getContext('2d');
  c.drawImage(md.reliefAlpha, 0, 0);
  c.globalCompositeOperation = 'source-in';
  c.drawImage(makeGoldTexture(metalIdx), 0, 0);
  c.globalCompositeOperation = 'source-over';
  RELIEF_GOLD_CACHE.set(key, cv);
  return cv;
}

// Static hero / poster plaque renderer (halfGilded or finished with shine sweep)
function drawArtPlaque(c, motifIdx, metalIdx, x, y, size, opts) {
  opts = opts || {};
  const md = buildMotif(motifIdx);
  c.save();
  // Soft drop shadow
  c.shadowColor = 'rgba(8,2,2,0.62)'; c.shadowBlur = size * 0.07; c.shadowOffsetY = size * 0.035;
  plaqueOutline(c, x, y, size, 0.085);
  c.fillStyle = '#4d0408'; c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.drawImage(md.baseCanvas, x, y, size, size);

  if (opts.halfGilded) {
    // Left half: finished mirror gilded relief with red channels
    c.save();
    c.beginPath(); c.rect(x, y, size * 0.54, size); c.clip();
    c.drawImage(getReliefGoldCanvas(motifIdx, metalIdx), x, y, size, size);
    c.restore();
    // Right half: raw overhanging gold leaf squares (covers channels too)
    c.save();
    c.beginPath(); c.rect(x + size * 0.54, y, size * 0.46, size); c.clip();
    const rng = mulberry32(55 + motifIdx);
    const tex = makeGoldTexture(metalIdx);
    for (const cell of md.cells) {
      if (cell.reliefFrac < 0.045) continue;
      const px = x + (cell.x0 / SIM) * size, py = y + (cell.y0 / SIM) * size;
      const pw = ((cell.x1 - cell.x0) / SIM) * size, ph = ((cell.y1 - cell.y0) / SIM) * size;
      c.drawImage(tex, (cell.x0 / SIM) * SIM, (cell.y0 / SIM) * SIM, cell.x1 - cell.x0, cell.y1 - cell.y0, px, py, pw, ph);
      c.strokeStyle = 'rgba(120,70,8,0.35)'; c.lineWidth = 1;
      c.strokeRect(px, py, pw, ph);
      c.strokeStyle = 'rgba(255,250,220,0.32)';
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.moveTo(px + rng() * pw * 0.6, py + rng() * ph);
        c.quadraticCurveTo(px + pw * 0.5, py + ph * rng(), px + pw * (0.4 + rng() * 0.6), py + rng() * ph);
        c.stroke();
      }
    }
    c.restore();
    // Seam glint between halves
    const sx = x + size * 0.54;
    const sg = c.createLinearGradient(sx - size * 0.05, y, sx + size * 0.03, y);
    sg.addColorStop(0, 'rgba(255,250,215,0)'); sg.addColorStop(0.7, 'rgba(255,250,215,0.5)'); sg.addColorStop(1, 'rgba(255,250,215,0)');
    c.fillStyle = sg; c.fillRect(sx - size * 0.05, y + size * 0.05, size * 0.08, size * 0.9);
  } else {
    c.drawImage(getReliefGoldCanvas(motifIdx, metalIdx), x, y, size, size);
  }

  // Spotlight diagonal sweep band
  if (opts.spotPos !== undefined && opts.spotPos !== null) {
    c.save();
    plaqueOutline(c, x, y, size, 0.085); c.clip();
    // Limit highlight mostly to raised gold: draw relief gold with screen-like light band
    const bandX = x - size * 0.6 + opts.spotPos * size * 2.1;
    const bg = c.createLinearGradient(bandX - size * 0.16, y, bandX + size * 0.16, y + size * 0.5);
    bg.addColorStop(0, 'rgba(255,255,235,0)');
    bg.addColorStop(0.5, 'rgba(255,252,225,0.55)');
    bg.addColorStop(1, 'rgba(255,255,235,0)');
    // Mask band to raised relief by compositing on offscreen
    const tmp = drawArtPlaque._band || (drawArtPlaque._band = document.createElement('canvas'));
    tmp.width = SIM; tmp.height = SIM;
    const tc = tmp.getContext('2d');
    tc.clearRect(0, 0, SIM, SIM);

    const relX = ((bandX - x) / size) * SIM;
    const tg = tc.createLinearGradient(relX - SIM * 0.16, 0, relX + SIM * 0.16, SIM * 0.5);
    tg.addColorStop(0, 'rgba(255,255,240,0)'); tg.addColorStop(0.5, 'rgba(255,253,235,0.65)'); tg.addColorStop(1, 'rgba(255,255,240,0)');
    tc.fillStyle = tg; tc.fillRect(0, 0, SIM, SIM);
    tc.globalCompositeOperation = 'destination-in';
    tc.drawImage(md.reliefAlpha, 0, 0);
    tc.globalCompositeOperation = 'source-over';
    c.drawImage(tmp, x, y, size, size);
    c.restore();
  }
  c.restore();
}

;
// Gilded Foil Atelier — Main Game Logic, WebAudio, Input, SDK Bridge & Test API
'use strict';

const GAME_TITLE = "Gilded Foil Atelier";
const SAVE_KEY = 'gilded_foil_atelier_save_v1';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
let VW = window.innerWidth || 1280, VH = window.innerHeight || 720, DPR = 1;

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 2093.0];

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
  return {
    coins: 0, orderStars: new Array(12).fill(0), unlocked: new Array(12).fill(false),
    plaqueMetal: new Array(12).fill(0), musicOn: true, sfxOn: true
  };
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
        if (Array.isArray(d.plaqueMetal)) for (let i = 0; i < 12; i++) base.plaqueMetal[i] = Number(d.plaqueMetal[i]) || 0;
        if (typeof d.musicOn === 'boolean') base.musicOn = d.musicOn;
        if (typeof d.sfxOn === 'boolean') base.sfxOn = d.sfxOn;
      }
    }
  } catch (e) {}
  return base;
}

const SAVE = loadSave();

const SIM_N = SIM * SIM;
const G = {
  screen: 'menu',
  phase: 'lay',          // lay | burnish | polish | reveal
  subStage: 'lay',       // lay | tamp | sweep | polish | reveal
  mode: 'rush',          // rush | cozy
  orderIdx: 0,
  motif: MOTIFS[0],
  md: buildMotif(0),
  metal: 0,
  foilAmt: new Float32Array(SIM_N),
  adhered: new Uint8Array(SIM_N),
  alphaBuf: new Uint8ClampedArray(SIM_N * 4),
  foilAlphaCanvas: null, foilAlphaCtx: null, foilAlphaImg: null,
  goldCompCanvas: null, goldCompCtx: null,
  cellState: [],
  laidCoverage: 0,
  laidCount: 0, laidTargetCount: 0,
  channelFoilCount: 0, initialChannelFoil: 1,
  tampAvg: 0, sweepClean: 0, polishShine: 0,
  tool: 'pad',
  combo: 0, maxCombo: 0, comboIdle: 0, sweetHoldT: 0,
  sweetX: 200, sweetY: 200,
  pointerX: 640, pointerY: 360, pointerDown: false, pointerActive: false, pointerInPlaque: false,
  lastPX: 0, lastPY: 0, lastLaidDragCell: -1, laySoundCd: 0, brushSoundCd: 0, shineSoundCd: 0,
  hoverCell: -1, ghostCell: -1,
  layFinishT: -1, subFinishT: -1, idleToolT: 0,
  popups: [], flakes: [], sparks: [], polishRings: [],
  autoWaveT: -1, autoWaveDur: 1.35, autoWaveCells: [], autoWaveDone: [], autoGildCoinGranted: false, lastRewardCount: 0,
  revealT: 0, starsEarned: 0, earnedCoins: 0, starsShown: 0, spotPos: -1,
  coverageFinal: 0, cleanRatioFinal: 0,
  coins: SAVE.coins, musicOn: SAVE.musicOn, sfxOn: SAVE.sfxOn,
  userPaused: false, blurPaused: false, gmPaused: false, adPauseCount: 0,
  nextBusy: false, rewardBusy: false,
  toast: '', toastT: 0,
  time: 0, manualStep: false,
  galleryDetail: -1, galleryPreviewMetal: 0,
  menuMetal: 0, menuMotif: 0, menuMotifT: 0,
  brushAngle: -0.6, lastAdReason: '',
  activeButtonIds: ''
};

// Offscreen canvases for foil alpha compositing
(function initFoilCanvases() {
  G.foilAlphaCanvas = document.createElement('canvas'); G.foilAlphaCanvas.width = SIM; G.foilAlphaCanvas.height = SIM;
  G.foilAlphaCtx = G.foilAlphaCanvas.getContext('2d');
  G.foilAlphaImg = G.foilAlphaCtx.createImageData(SIM, SIM);
  for (let i = 0; i < SIM_N; i++) {
    G.foilAlphaImg.data[i * 4] = 255; G.foilAlphaImg.data[i * 4 + 1] = 255; G.foilAlphaImg.data[i * 4 + 2] = 255;
  }
  G.goldCompCanvas = document.createElement('canvas'); G.goldCompCanvas.width = SIM; G.goldCompCanvas.height = SIM;
  G.goldCompCtx = G.goldCompCanvas.getContext('2d');
})();

function totalStars() { return SAVE.orderStars.reduce((a, b) => a + b, 0); }

function saveGame() {
  SAVE.coins = G.coins; SAVE.musicOn = G.musicOn; SAVE.sfxOn = G.sfxOn;
  try { lsSet(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {}
  try { if (window.GameBridge && GameBridge.cloudSave) GameBridge.cloudSave(SAVE); } catch (e) {}
}

// ---------------- WebAudio Synthesizer ----------------
const AudioEng = (function () {
  let ac = null, master = null, musicGain = null, sfxGain = null;
  let unlocked = false, bgmTimer = null, nextNoteTime = 0, stepIdx = 0;
  let lastCrinkleMs = 0, lastBrushMs = 0, lastPatMs = 0;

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
      const m = (G.musicOn && !isMutedNow()) ? 0.2 : 0;
      const s = (G.sfxOn && !isMutedNow()) ? 0.52 : 0;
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

  function noiseBurst(dur, filterFreq, gainVal, q, slideFreq, type) {
    if (!ac || isMutedNow()) return;
    try {
      const n = Math.max(64, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.35);
      const src = ac.createBufferSource(); src.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = type || 'bandpass';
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
    587.33, 0, 659.25, 739.99, 880.00, 0, 739.99, 659.25,
    587.33, 0, 440.00, 587.33, 659.25, 0, 587.33, 0,
    493.88, 587.33, 659.25, 0, 880.00, 739.99, 0, 659.25,
    739.99, 0, 659.25, 587.33, 440.00, 0, 587.33, 0
  ];
  const CHORDS = [
    [293.66, 369.99, 440.00], [220.00, 277.18, 329.63],
    [246.94, 293.66, 369.99], [196.00, 246.94, 293.66]
  ];

  function scheduleBGM() {
    if (!ac || !unlocked) return;
    if (isMutedNow() || !G.musicOn || ac.state === 'suspended') { nextNoteTime = ac.currentTime + 0.1; return; }
    const stepDur = 0.36;
    while (nextNoteTime < ac.currentTime + 0.35) {
      const bar = Math.floor(stepIdx / 8) % CHORDS.length;
      if (stepIdx % 8 === 0) {
        const ch = CHORDS[bar];
        for (let i = 0; i < ch.length; i++) tone(ch[i], 2.8, 'sine', 0.06, nextNoteTime + i * 0.04, musicGain);
      }
      const f = BGM_NOTES[stepIdx % BGM_NOTES.length];
      if (f > 0) {
        tone(f, 1.0, 'triangle', 0.06, nextNoteTime, musicGain);
        tone(f * 2, 0.42, 'sine', 0.022, nextNoteTime, musicGain);
      }
      stepIdx++;
      nextNoteTime += stepDur;
    }
  }

  return {
    unlock, sync, isUnlocked: () => unlocked,
    gains() { return musicGain && sfxGain ? { music: musicGain.gain.value, sfx: sfxGain.gain.value } : { music: 0, sfx: 0 }; },
    crinkle() {
      const now = performance.now(); if (now - lastCrinkleMs < 22) return; lastCrinkleMs = now;
      noiseBurst(0.075, 4200 + Math.random() * 1400, 0.24, 1.4, 7200, 'highpass');
      noiseBurst(0.11, 2600, 0.12, 2.4);
      tone(1567.98, 0.22, 'sine', 0.06);
    },
    pat() {
      const now = performance.now(); if (now - lastPatMs < 75) return; lastPatMs = now;
      tone(165, 0.09, 'sine', 0.24, 0, sfxGain, 82);
      noiseBurst(0.06, 700, 0.1, 1.5, 420);
    },
    brush(strength) {
      const now = performance.now(); if (now - lastBrushMs < 68) return; lastBrushMs = now;
      const g = 0.11 + 0.1 * Math.min(1, strength || 0.5);
      noiseBurst(0.16, 1100 + Math.random() * 300, g, 0.9, 2500);
    },
    chime(combo) {
      const idx = Math.min(PENTA.length - 1, Math.max(0, (combo || 1) - 1));
      const f = PENTA[idx];
      tone(f, 0.55, 'sine', 0.2);
      tone(f * 1.5, 0.4, 'triangle', 0.07);
      tone(f * 2, 0.3, 'sine', 0.045);
    },
    shine() { tone(2200 + Math.random() * 700, 0.18, 'sine', 0.05); },
    click() { tone(1250, 0.045, 'sine', 0.12, 0, sfxGain, 680); },
    wrong() { tone(210, 0.12, 'triangle', 0.12, 0, sfxGain, 150); },
    star(n) {
      const base = [659.25, 783.99, 1046.5][Math.min(2, Math.max(0, n - 1))];
      tone(base, 0.9, 'sine', 0.25);
      tone(base * 1.25, 1.0, 'sine', 0.18, (ac ? ac.currentTime : 0) + 0.06);
      tone(base * 1.5, 1.1, 'sine', 0.14, (ac ? ac.currentTime : 0) + 0.12);
    },
    shimmer() {
      if (!ac) return;
      const t = ac.currentTime;
      [587.33, 739.99, 880, 1174.66, 1479.98, 1760, 2349.32].forEach((f, i) => tone(f, 1.35, 'sine', 0.11, t + i * 0.055));
      noiseBurst(1.15, 2600, 0.06, 1.2, 7000);
    }
  };
})();

// ---------------- Bridge Integration ----------------
if (window.GameBridge) {
  GameBridge.init({
    setAdPaused: function (flag) {
      if (flag) { G.adPauseCount++; G.pointerDown = false; }
      else { G.adPauseCount = 0; }
      AudioEng.sync();
    },
    onExternalPause: function (flag) {
      G.gmPaused = !!flag;
      if (flag) G.pointerDown = false;
      AudioEng.sync();
    },
    onSdkReady: function () {}
  });
}

function isLogicPaused() {
  return G.userPaused || G.blurPaused || G.gmPaused || G.adPauseCount > 0 || (typeof document !== 'undefined' && document.hidden);
}

// ---------------- Layout ----------------
const L = {
  isPortrait: false, safeL: 0, safeR: 1280, safeW: 1280, safeCX: 640,
  px: 0, py: 0, psize: 480, pcx: 640, pcy: 360,
  simToScreen(sx, sy) { return { x: this.px + (sx / SIM) * this.psize, y: this.py + (sy / SIM) * this.psize }; },
  screenToSim(x, y) { return { x: ((x - this.px) / this.psize) * SIM, y: ((y - this.py) / this.psize) * SIM }; }
};

function computeLayout() {
  VW = window.innerWidth || VW; VH = window.innerHeight || VH;
  L.isPortrait = (VW / VH) < 1.15;
  if (!L.isPortrait) {
    L.safeL = VW * 0.125; L.safeR = VW * 0.875;
    L.safeW = L.safeR - L.safeL; L.safeCX = VW * 0.5;
    if (G.screen === 'play') {
      const topY = 116, botY = G.phase === 'reveal' ? VH - 104 : VH - 92;
      L.psize = Math.floor(Math.min(botY - topY - 4, L.safeW * 0.68));
      L.pcx = L.safeCX; L.pcy = (topY + botY) / 2;
      L.px = L.pcx - L.psize / 2; L.py = L.pcy - L.psize / 2;
    } else {
      L.psize = Math.floor(Math.min(VH * 0.6, L.safeW * 0.42));
      L.pcx = L.safeL + L.safeW * 0.25; L.pcy = VH * 0.54;
      L.px = L.pcx - L.psize / 2; L.py = L.pcy - L.psize / 2;
    }
  } else {
    L.safeL = 0; L.safeR = VW; L.safeW = VW; L.safeCX = VW / 2;
    L.psize = Math.floor(Math.min(VW - 32, VH * 0.44));
    L.pcx = VW / 2;
    if (G.screen === 'play') {
      L.pcy = 128 + L.psize / 2;
    } else {
      L.psize = Math.floor(Math.min(VW * 0.6, 224));
      L.pcy = 300;
    }
    L.px = L.pcx - L.psize / 2; L.py = L.pcy - L.psize / 2;
  }
}

function resize() {
  VW = window.innerWidth || 1280; VH = window.innerHeight || 720;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
  canvas.style.width = VW + 'px'; canvas.style.height = VH + 'px';
  computeLayout();
  G.pointerDown = false;
}

// ---------------- Buttons ----------------
function computeButtons() {
  const btns = [];
  const add = (id, x, y, w, h, label, extra) => {
    const b = { id, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Math.round(w * 10) / 10, h: Math.round(h * 10) / 10, label: label || '' };
    if (extra) Object.assign(b, extra);
    btns.push(b);
    return b;
  };

  if (G.userPaused || G.blurPaused) {
    const pw = Math.min(340, VW - 32), ph = 356;
    const px = (VW - pw) / 2, py = Math.max(24, (VH - ph) / 2);
    const bx = px + 24, bw = pw - 48, sy = py + 72;
    add('resumeBtn', bx, sy, bw, 46, 'Resume', { kind: 'primary' });
    add('restartBtn', bx, sy + 56, bw, 46, 'Restart');
    add('pauseMusicBtn', bx, sy + 112, bw, 46, 'Music: ' + (G.musicOn ? 'ON' : 'OFF'));
    add('pauseSfxBtn', bx, sy + 168, bw, 46, 'Sound: ' + (G.sfxOn ? 'ON' : 'OFF'));
    add('menuBtn', bx, sy + 224, bw, 46, 'Menu');
    return btns;
  }
  if (G.gmPaused) return btns;

  if (G.screen === 'menu') {
    add('musicToggle', L.safeR - 112, 12, 46, 44, 'Music', { icon: 'music', active: G.musicOn });
    add('sfxToggle', L.safeR - 58, 12, 46, 44, 'Sound', { icon: 'sfx', active: G.sfxOn });
    if (!L.isPortrait) {
      const rx = L.safeCX + 18, rw = Math.min(330, L.safeR - 16 - rx);
      const by = VH * 0.46;
      add('playBtn', rx, by, rw, 58, 'PLAY', { kind: 'primary' });
      add('orderRushBtn', rx, by + 70, rw, 48, 'Order Rush');
      add('cozyBtn', rx, by + 126, rw, 48, 'Cozy Gild');
      add('galleryBtn', rx, by + 182, rw, 48, 'Gallery');
    } else {
      const bw = Math.min(340, VW - 52), bx = (VW - bw) / 2;
      add('playBtn', bx, 436, bw, 58, 'PLAY', { kind: 'primary' });
      add('orderRushBtn', bx, 506, bw, 50, 'Order Rush');
      add('cozyBtn', bx, 566, bw, 50, 'Cozy Gild');
      add('galleryBtn', bx, 626, bw, 50, 'Gallery');
    }
    return btns;
  }

  if (G.screen === 'cozy' || G.screen === 'gallery') {
    const isG = G.screen === 'gallery';
    if (isG && G.galleryDetail >= 0) {
      const pw = Math.min(420, VW - 32), px = (VW - pw) / 2;
      const by = L.isPortrait ? VH - 196 : VH - 158;
      const bw3 = (pw - 48 - 16) / 3;
      add('gMetal0', px + 24, by, bw3, 46, '24K Gold', { metalIdx: 0, kind: 'metal', active: G.galleryPreviewMetal === 0 });
      add('gMetal1', px + 24 + bw3 + 8, by, bw3, 46, 'Rose Gold', { metalIdx: 1, kind: 'metal', active: G.galleryPreviewMetal === 1 });
      add('gMetal2', px + 24 + (bw3 + 8) * 2, by, bw3, 46, 'Champagne', { metalIdx: 2, kind: 'metal', active: G.galleryPreviewMetal === 2 });
      const bw2 = (pw - 56) / 2;
      add('galleryReplayBtn', px + 24, by + 58, bw2, 48, 'Gild Again', { kind: 'primary' });
      add('galleryCloseBtn', px + 32 + bw2, by + 58, bw2, 48, 'Close');
      return btns;
    }
    add(isG ? 'galleryBackBtn' : 'cozyBackBtn', L.safeL + 12, 12, 92, 46, 'Back');
    add('musicToggle', L.safeR - 112, 12, 46, 44, 'Music', { icon: 'music', active: G.musicOn });
    add('sfxToggle', L.safeR - 58, 12, 46, 44, 'Sound', { icon: 'sfx', active: G.sfxOn });
    const cols = L.isPortrait ? 3 : 6, totalRows = L.isPortrait ? 4 : 2;
    const gridTop = L.isPortrait ? 112 : 80;
    const availH = VH - gridTop - 14;
    const cellW = (L.safeW - 32 - (cols - 1) * 10) / cols;
    const cellH = Math.min(L.isPortrait ? 156 : 232, (availH - (totalRows - 1) * 10) / totalRows);
    for (let i = 0; i < 12; i++) {
      const c = i % cols, r = Math.floor(i / cols);
      add(isG ? 'gallerySlot' + i : 'cozyPick' + i, L.safeL + 16 + c * (cellW + 10), gridTop + r * (cellH + 10), cellW, cellH,
        MOTIFS[i].name, { cardIdx: i, kind: isG ? 'galleryCard' : 'cozyCard', locked: isG && !SAVE.unlocked[i] });
    }
    return btns;
  }

  // Play screen top bar buttons (inside safe zone)
  const tx = L.safeL + 8;
  add('pauseBtn', tx, 10, 48, 44, 'Pause', { icon: 'pause' });
  add('musicToggle', L.safeR - 112, 10, 46, 44, 'Music', { icon: 'music', active: G.musicOn });
  add('sfxToggle', L.safeR - 58, 10, 46, 44, 'Sound', { icon: 'sfx', active: G.sfxOn });

  if (G.phase === 'reveal') {
    if (!L.isPortrait) {
      const ws = [196, 128, 112], gap = 14, total = ws[0] + ws[1] + ws[2] + gap * 2;
      const x0 = L.safeCX - total / 2, by = VH - 62;
      add('nextPlaqueBtn', x0, by, ws[0], 50, 'Next Plaque', { kind: 'primary' });
      add('revealGalleryBtn', x0 + ws[0] + gap, by, ws[1], 50, 'Gallery');
      add('revealReplayBtn', x0 + ws[0] + ws[1] + gap * 2, by, ws[2], 50, 'Replay');
    } else {
      const w1 = Math.min(340, VW - 36);
      const by = L.py + L.psize + 24;
      add('nextPlaqueBtn', (VW - w1) / 2, by, w1, 52, 'Next Plaque', { kind: 'primary' });
      const bw = (w1 - 14) / 2;
      add('revealGalleryBtn', (VW - w1) / 2, by + 64, bw, 48, 'Gallery');
      add('revealReplayBtn', (VW - w1) / 2 + bw + 14, by + 64, bw, 48, 'Replay');
    }
    return btns;
  }

  // Bottom controls: 3 metal palettes + Reward button
  const rewardLabel = GameBridge.mode === 'clean' ? 'Auto-Gild Boost' : 'Watch Ad: Auto-Gild 20%';
  if (!L.isPortrait) {
    const rewardW = Math.min(256, Math.max(192, L.safeW * 0.4));
    const gap = 8, mGap = 7;
    const metalAreaW = (L.safeW - 24) - rewardW - gap;
    const mw = (metalAreaW - mGap * 2) / 3;
    const y = VH - 62;
    const startX = L.safeL + 12;
    let x = startX;
    const shortLabels = ['24K Gold', 'Rose Gold', 'Champagne'];
    for (let i = 0; i < 3; i++) {
      add('metal' + i, x, y, mw, 48, shortLabels[i], { kind: 'metal', metalIdx: i, active: G.metal === i });
      x += mw + mGap;
    }
    const rx = startX + metalAreaW + gap;
    add('rewardBtn', rx, y, rewardW, 48, rewardLabel, { kind: 'reward' });
  } else {
    const mGap = 8, mw = (VW - 36 - mGap * 2) / 3, y = L.py + L.psize + 14;
    const shortLabels = ['24K Gold', 'Rose Gold', 'Champagne'];
    for (let i = 0; i < 3; i++) add('metal' + i, 18 + i * (mw + mGap), y, mw, 48, shortLabels[i], { kind: 'metal', metalIdx: i, active: G.metal === i });
    const rw = VW - 36;
    add('rewardBtn', 18, y + 58, rw, 50, rewardLabel, { kind: 'reward' });
  }
  return btns;
}

function hudRects() {
  const rects = [];
  if (G.screen === 'play') {
    if (!L.isPortrait) {
      const y = 60;
      const spanL = L.safeL + 64, spanR = L.safeR - 120;
      const sw = Math.min(464, spanR - spanL), sx = (spanL + spanR) / 2 - sw / 2;
      rects.push({ id: 'stagePill', x: sx, y, w: sw, h: 30 });
      rects.push({ id: 'progressBar', x: sx, y: y + 34, w: sw, h: 14 });
      if (G.phase !== 'reveal') rects.push({ id: 'hintLine', x: L.safeCX - 230, y: L.py + L.psize + 4, w: 460, h: 20 });
    } else {
      rects.push({ id: 'stagePill', x: 18, y: 62, w: VW - 36, h: 28 });
      rects.push({ id: 'progressBar', x: 22, y: 94, w: VW - 44, h: 12 });
      if (G.phase !== 'reveal') rects.push({ id: 'paletteLabel', x: 24, y: L.py + L.psize + 132, w: VW - 48, h: 22 });
    }
  }
  return rects.filter((r) => {
    // avoid overlapping top buttons: stagePill centered between pause & music buttons
    if (r.id === 'hintLine' && !L.isPortrait) {
      r.w = Math.min(460, L.safeW - 40); r.x = L.safeCX - r.w / 2;
    }
    return true;
  });
}

function handleButton(id) {
  AudioEng.unlock();
  if (id !== 'musicToggle' && id !== 'sfxToggle' && id !== 'pauseMusicBtn' && id !== 'pauseSfxBtn') AudioEng.click();
  switch (id) {
    case 'musicToggle': case 'pauseMusicBtn':
      G.musicOn = !G.musicOn; saveGame(); AudioEng.sync(); break;
    case 'sfxToggle': case 'pauseSfxBtn':
      G.sfxOn = !G.sfxOn; saveGame(); AudioEng.sync(); break;
    case 'pauseBtn':
      if (G.screen === 'play') { G.userPaused = !G.userPaused; G.pointerDown = false; AudioEng.sync(); }
      break;
    case 'resumeBtn':
      G.userPaused = false; G.blurPaused = false; AudioEng.sync(); break;
    case 'restartBtn':
      G.userPaused = false; G.blurPaused = false; AudioEng.sync(); restartCurrentPlaque(); break;
    case 'menuBtn':
      goMenu(); break;
    case 'playBtn': case 'orderRushBtn':
      startOrder(nextRushOrder(), 'rush'); break;
    case 'cozyBtn':
      G.screen = 'cozy'; G.galleryDetail = -1; G.userPaused = false; G.blurPaused = false; computeLayout(); break;
    case 'cozyBackBtn':
      goMenu(); break;
    case 'galleryBtn':
      G.screen = 'gallery'; G.galleryDetail = -1; G.userPaused = false; G.blurPaused = false; computeLayout(); break;
    case 'galleryBackBtn':
      goMenu(); break;
    case 'galleryCloseBtn':
      G.galleryDetail = -1; break;
    case 'galleryReplayBtn':
      if (G.galleryDetail >= 0) { const idx = G.galleryDetail; G.galleryDetail = -1; startOrder(idx, 'cozy'); }
      else startOrder(G.orderIdx, G.mode);
      break;
    case 'rewardBtn':
      requestReward(); break;
    case 'nextPlaqueBtn':
      requestNextPlaque(); break;
    case 'revealGalleryBtn':
      G.galleryDetail = -1; G.screen = 'gallery'; computeLayout(); break;
    case 'revealReplayBtn':
      startOrder(G.orderIdx, G.mode); break;
    default:
      if (id.indexOf('metal') === 0 && id.length === 6) {
        const n = parseInt(id.slice(5), 10);
        if (n >= 0 && n < 3) { G.metal = n; showToast(METALS[n].name, 1.3); }
      } else if (id.indexOf('gMetal') === 0) {
        const n = parseInt(id.slice(6), 10);
        if (n >= 0 && n < 3) G.galleryPreviewMetal = n;
      } else if (id.indexOf('cozyPick') === 0) {
        const n = parseInt(id.slice(8), 10);
        if (n >= 0 && n < 12) startOrder(n, 'cozy');
      } else if (id.indexOf('gallerySlot') === 0) {
        const n = parseInt(id.slice(11), 10);
        if (n >= 0 && n < 12) {
          if (SAVE.unlocked[n]) { G.galleryDetail = n; G.galleryPreviewMetal = SAVE.plaqueMetal[n] || 0; }
          else showToast('Finish this motif to display it in the Gallery', 2.2);
        }
      }
  }
}

function nextRushOrder() {
  for (let i = 0; i < 12; i++) {
    if (!SAVE.unlocked[i]) return i;
  }
  for (let i = 0; i < 12; i++) if (SAVE.orderStars[i] < 3) return i;
  return 0;
}

function goMenu() {
  G.screen = 'menu'; G.phase = 'lay'; G.subStage = 'lay';
  G.userPaused = false; G.blurPaused = false; G.gmPaused = false;
  G.pointerDown = false; G.galleryDetail = -1;
  AudioEng.sync(); computeLayout();
}

function startOrder(orderIdx, mode) {
  G.orderIdx = ((orderIdx % 12) + 12) % 12;
  G.mode = mode === 'cozy' ? 'cozy' : 'rush';
  G.motif = MOTIFS[G.orderIdx];
  G.md = buildMotif(G.orderIdx);
  G.screen = 'play'; G.phase = 'lay'; G.subStage = 'lay'; G.tool = 'pad';
  G.foilAmt.fill(0); G.adhered.fill(0);
  G.cellState = G.md.cells.map((c) => ({ laid: false, tamp: 0, auto: false }));
  G.laidCoverage = 0; G.laidCount = 0; G.laidTargetCount = 0;
  G.channelFoilCount = 0; G.initialChannelFoil = 1;
  G.tampAvg = 0; G.sweepClean = 0; G.polishShine = 0;
  G.combo = 0; G.maxCombo = 0; G.comboIdle = 0; G.sweetHoldT = 0;
  G.pointerDown = false; G.lastLaidDragCell = -1;
  G.hoverCell = -1; G.ghostCell = -1;
  G.layFinishT = -1; G.subFinishT = -1; G.idleToolT = 0;
  G.popups = []; G.flakes = []; G.sparks = []; G.polishRings = [];
  G.autoWaveT = -1; G.autoWaveCells = []; G.autoWaveDone = []; G.autoGildCoinGranted = false; G.lastRewardCount = 0;
  G.spaceSweepOff = 0;
  G.revealT = 0; G.starsEarned = 0; G.earnedCoins = 0; G.starsShown = 0; G.spotPos = -1;
  G.coverageFinal = 0; G.cleanRatioFinal = 0;
  G.userPaused = false; G.blurPaused = false;
  G.nextBusy = false; G.rewardBusy = false; G.galleryDetail = -1;
  computeLayout();
}

function restartCurrentPlaque() {
  const idx = G.orderIdx, mode = G.mode;
  if (GameBridge.mode === 'clean') { startOrder(idx, mode); return; }
  try { GameBridge.interstitial('next', 'restart-plaque', function () { startOrder(idx, mode); }); }
  catch (e) { startOrder(idx, mode); }
}

function showToast(text, dur) { G.toast = text; G.toastT = dur || 2.2; }

// ---------------- Simulation Helpers ----------------
function computeCoverageStats() {
  const mask = G.md.mask, f = G.foilAmt;
  let relCov = 0, chFoil = 0;
  for (let y = IN0 + 2; y < IN1 - 2; y++) {
    const row = y * SIM;
    for (let x = IN0 + 2; x < IN1 - 2; x++) {
      const i = row + x;
      if (mask[i]) { if (f[i] > 0.5) relCov++; }
      else if (f[i] > 0.22) chFoil++;
    }
  }
  G.laidCoverage = G.md.totalRelief ? relCov / G.md.totalRelief : 0;
  G.channelFoilCount = chFoil;
}

function spawnSparks(x, y, color, n, spread) {
  for (let i = 0; i < n; i++) {
    if (G.sparks.length > 320) break;
    const a = Math.random() * TAU, sp = (0.3 + Math.random() * 0.9) * (spread || 90);
    G.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 24, t: 0, life: 0.45 + Math.random() * 0.55, color });
  }
}

function spawnFlakes(sx, sy, n, dirX, dirY) {
  const m = METALS[G.metal];
  const cols = [m.hi, m.light, m.mid, m.hi, m.dark];
  for (let i = 0; i < n; i++) {
    if (G.flakes.length >= 850) break;
    const a = Math.random() * TAU, sp = 30 + Math.random() * 150;
    G.flakes.push({
      x: sx + (Math.random() - 0.5) * 26, y: sy + (Math.random() - 0.5) * 26,
      vx: (dirX || 0) * 0.22 + Math.cos(a) * sp * 0.8 + 26,
      vy: (dirY || 0) * 0.18 - 40 - Math.random() * 95,
      rot: Math.random() * TAU, vrot: (Math.random() - 0.5) * 14,
      curl: 1 + Math.random() * 2.4, phase: Math.random() * TAU,
      w: 2.6 + Math.random() * 4.2, h: 1.8 + Math.random() * 2.8,
      t: 0, life: 1.3 + Math.random() * 1.2,
      color: cols[i % cols.length]
    });
  }
}

function layCell(idx, opts) {
  opts = opts || {};
  if (G.phase !== 'lay' || idx < 0 || idx >= 25) return false;
  const st = G.cellState[idx];
  if (st.laid) return false;
  const cell = G.md.cells[idx];
  st.laid = true; st.tamp = 0; st.auto = !!opts.auto;
  for (let y = cell.y0; y < cell.y1; y++) {
    for (let x = cell.x0; x < cell.x1; x++) {
      const i = y * SIM + x;
      G.foilAmt[i] = 1;
      if (opts.auto && G.md.mask[i]) { G.adhered[i] = 1; st.tamp = 1; }
    }
  }
  computeCoverageStats();
  G.laidCount++; if (cell.target) G.laidTargetCount++;
  const sp = L.simToScreen(cell.cx, cell.cy);
  if (!opts.silent) {
    AudioEng.crinkle();
    spawnSparks(sp.x, sp.y, METALS[G.metal].hi, 16, 120);
    if (!cell.target || cell.reliefFrac < 0.045) {
      G.popups.push({ x: sp.x, y: sp.y - 10, text: 'Sweep later', color: '#ffd89b', t: 0, life: 0.9 });
    } else if (G.laidTargetCount % 4 === 0) {
      G.popups.push({ x: sp.x, y: sp.y - 12, text: 'Crisp!', color: METALS[G.metal].hi, t: 0, life: 0.85 });
    }
  }
  if (!opts.noFinishCheck && G.laidCoverage >= 0.985) G.layFinishT = G.layFinishT < 0 ? 0 : G.layFinishT;
  return true;
}

function enterBurnish() {
  if (G.phase !== 'lay') return;
  G.phase = 'burnish'; G.subStage = 'tamp'; G.tool = 'pad';
  G.layFinishT = -1; G.subFinishT = -1; G.pointerDown = false;
  computeCoverageStats();
  computeLayout();
}

function enterSweep() {
  if (G.phase !== 'burnish' || G.subStage === 'sweep') return;
  G.subStage = 'sweep'; G.tool = 'brush';
  // Lock adhered relief on tamped cells, compute initial channel foil
  for (let idx = 0; idx < 25; idx++) {
    const st = G.cellState[idx];
    if (st.laid && st.tamp >= 0.98) {
      st.tamp = 1;
      const c = G.md.cells[idx];
      for (let y = c.y0; y < c.y1; y++) for (let x = c.x0; x < c.x1; x++) {
        const i = y * SIM + x;
        if (G.md.mask[i]) G.adhered[i] = 1;
      }
    }
  }
  computeCoverageStats();
  G.initialChannelFoil = Math.max(4000, G.channelFoilCount);
  G.sweepClean = 1 - G.channelFoilCount / G.initialChannelFoil;
  G.subFinishT = -1; G.idleToolT = 0;
  AudioEng.chime(4);
}

function enterPolish() {
  if (G.phase !== 'burnish') return;
  // Sweep away any remaining tiny residual crumbs cleanly so plaque reveals crisp channels
  for (let i = 0; i < SIM_N; i++) if (!G.md.mask[i]) G.foilAmt[i] = 0;
  G.channelFoilCount = 0; G.sweepClean = 1;
  G.phase = 'polish'; G.subStage = 'polish'; G.tool = 'burnisher';
  G.polishShine = 0; G.pointerDown = false; G.subFinishT = -1;
  computeLayout();
}

function enterReveal() {
  if (G.phase === 'reveal') return;
  computeCoverageStats();
  G.coverageFinal = G.laidCoverage;
  G.cleanRatioFinal = Math.max(0, Math.min(1, 1 - G.channelFoilCount / Math.max(4000, G.initialChannelFoil)));
  G.phase = 'reveal'; G.subStage = 'reveal';
  G.revealT = 0; G.starsShown = 0; G.pointerDown = false; G.spotPos = 0;
  const stars = (G.coverageFinal >= 0.98 && G.cleanRatioFinal >= 0.92) ? 3 : (G.coverageFinal >= 0.95 ? 2 : 1);
  G.starsEarned = stars;
  G.earnedCoins = 50 + stars * 25 + Math.round(G.coverageFinal * 30);
  G.coins += G.earnedCoins;
  if (G.mode === 'rush') SAVE.orderStars[G.orderIdx] = Math.max(SAVE.orderStars[G.orderIdx], G.starsEarned);
  SAVE.unlocked[G.orderIdx] = true;
  SAVE.plaqueMetal[G.orderIdx] = G.metal;
  saveGame();
  AudioEng.shimmer();
  computeLayout();
}

function requestNextPlaque() {
  const advance = () => { G.nextBusy = false; startOrder((G.orderIdx + 1) % 12, G.mode); };
  if (GameBridge.mode === 'clean') { advance(); return; }
  if (G.nextBusy) return;
  G.nextBusy = true;
  try { GameBridge.interstitial('next', 'next-plaque', advance); }
  catch (e) { advance(); }
}

// ---------------- Auto-Gild 20% Golden Wave Reward ----------------
function applyAutoGildReward() {
  if (G.screen !== 'play' || G.phase === 'reveal') return false;
  // Rank cells by how many ungilded relief pixels they can fill
  const mask = G.md.mask;
  const scores = [];
  for (const cell of G.md.cells) {
    let ung = 0;
    for (let y = cell.y0; y < cell.y1; y++) for (let x = cell.x0; x < cell.x1; x++) {
      const i = y * SIM + x;
      if (mask[i] && G.foilAmt[i] < 0.5) ung++;
    }
    if (ung > 0) scores.push({ cell, ung });
  }
  scores.sort((a, b) => b.ung - a.ung);
  let remTotal = 0;
  for (const s of scores) remTotal += s.ung;
  const want = Math.ceil(remTotal * 0.2);
  // If nearly finished, complete to 100% relief
  const fillAll = (G.laidCoverage + (want / G.md.totalRelief)) >= 0.94;
  let acc = 0;
  const chosen = [];
  for (const s of scores) {
    if (!fillAll && acc >= want && chosen.length > 0) break;
    chosen.push(s.cell.idx);
    acc += s.ung;
  }
  if (chosen.length === 0) {
    // Already fully gilded: pick a couple unlaid/untamped cells to polish & shine
    for (const c of G.md.cells.slice(0, 3)) chosen.push(c.idx);
  }
  G.autoWaveCells = chosen.slice();
  G.autoWaveDone = chosen.map(() => false);
  G.lastRewardCount = chosen.length;
  G.autoWaveT = 0;
  G.autoWaveDur = 1.35;
  const grantedCoin = !G.autoGildCoinGranted;
  if (grantedCoin) {
    G.autoGildCoinGranted = true;
    G.coins += 30;
  }
  saveGame();
  AudioEng.shimmer();
  showToast('Auto-Gild +' + chosen.length + ' sheets' + (grantedCoin ? ' · +30 Coins' : ''), 2.4);
  return true;
}

function processAutoWave(dt) {
  if (G.autoWaveT < 0) return;
  G.autoWaveT += dt;
  const dur = G.autoWaveDur;
  const frac = Math.min(1, G.autoWaveT / dur);
  const frontSimX = (IN0 - 10) + frac * ((IN1 - IN0) + 30);
  const mask = G.md.mask;
  // Clear loose channel foil along a trailing band and fill chosen cells as wave passes
  const clearX = frontSimX - 22;
  for (let y = IN0 + 1; y < IN1 - 1; y++) {
    const row = y * SIM;
    for (let x = Math.max(IN0 + 1, Math.floor(frontSimX - 52)); x < Math.min(IN1 - 1, Math.ceil(clearX)); x++) {
      const i = row + x;
      if (!mask[i] && G.foilAmt[i] > 0) {
        if (Math.random() < 0.035) {
          const sp = L.simToScreen(x, y);
          spawnFlakes(sp.x, sp.y, 1, 90, -40);
        }
        G.foilAmt[i] = 0;
      }
    }
  }
  let filledNew = false;
  G.autoWaveCells.forEach((idx, k) => {
    if (G.autoWaveDone[k]) return;
    const cell = G.md.cells[idx];
    if (cell.cx <= frontSimX + 10) {
      G.autoWaveDone[k] = true;
      const st = G.cellState[idx];
      if (!st.laid) { st.laid = true; G.laidCount++; if (cell.target) G.laidTargetCount++; }
      st.tamp = 1; st.auto = true;
      for (let y = cell.y0; y < cell.y1; y++) for (let x = cell.x0; x < cell.x1; x++) {
        const i = y * SIM + x;
        if (mask[i]) { G.foilAmt[i] = 1; G.adhered[i] = 1; filledNew = true; }
      }
      const sp = L.simToScreen(cell.cx, cell.cy);
      spawnSparks(sp.x, sp.y, METALS[G.metal].hi, 18, 140);
      if (k % 2 === 0) AudioEng.chime(3 + (k % 6));
    }
  });
  if (Math.random() < 0.85) {
    const sp = L.simToScreen(frontSimX, IN0 + 20 + Math.random() * (IN1 - IN0 - 40));
    spawnSparks(sp.x, sp.y, '#fff6c2', 4, 80);
  }
  computeCoverageStats();
  // If in lay and auto wave filled enough, let lay finish naturally
  if (G.autoWaveT > G.autoWaveDur + 0.35) {
    G.autoWaveT = -1;
    if (G.phase === 'lay' && G.laidCoverage >= 0.985) G.layFinishT = G.layFinishT < 0 ? 0 : G.layFinishT;
  }
}

function requestReward() {
  if (G.rewardBusy) return;
  if (G.screen !== 'play' || G.phase === 'reveal') return;
  G.rewardBusy = true;
  try {
    GameBridge.rewarded('auto-gild-20-bonus', function () {
      G.rewardBusy = false;
      applyAutoGildReward();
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

// ---------------- Brush & Tamp Application ----------------
function applyTampAt(sx, sy, dt, isSweet) {
  const r = 38, r2 = r * r;
  let changed = false;
  for (let idx = 0; idx < 25; idx++) {
    const cell = G.md.cells[idx], st = G.cellState[idx];
    if (!st.laid || st.tamp >= 1) continue;
    const nx = Math.max(cell.x0, Math.min(cell.x1, sx)), ny = Math.max(cell.y0, Math.min(cell.y1, sy));
    const d2 = (nx - sx) * (nx - sx) + (ny - sy) * (ny - sy);
    if (d2 > r2) continue;
    const falloff = 1 - (d2 / r2) * 0.45;
    st.tamp = Math.min(1, st.tamp + dt * (isSweet ? 3.1 : 1.85) * falloff);
    changed = true;
    if (st.tamp >= 1) {
      for (let y = cell.y0; y < cell.y1; y++) for (let x = cell.x0; x < cell.x1; x++) {
        const i = y * SIM + x;
        if (G.md.mask[i]) G.adhered[i] = 1;
      }
      const sp = L.simToScreen(cell.cx, cell.cy);
      spawnSparks(sp.x, sp.y, METALS[G.metal].hi, 8, 75);
      AudioEng.pat();
    } else {
      AudioEng.pat();
    }
  }
  if (changed) {
    let sum = 0, n = 0;
    for (let i = 0; i < 25; i++) if (G.cellState[i].laid) { sum += G.cellState[i].tamp; n++; }
    G.tampAvg = n ? sum / n : 0;
  }
}

function applySweepAt(sx, sy, dt, isSweet, moveX, moveY, silent) {
  const r = 38;
  const x0 = Math.max(IN0 + 1, Math.floor(sx - r)), x1 = Math.min(IN1 - 1, Math.ceil(sx + r));
  const y0 = Math.max(IN0 + 1, Math.floor(sy - r)), y1 = Math.min(IN1 - 1, Math.ceil(sy + r));
  const mask = G.md.mask, f = G.foilAmt;
  let cleared = 0;
  const power = (isSweet ? 10.5 : 6.4) * dt;
  for (let y = y0; y < y1; y++) {
    const row = y * SIM;
    for (let x = x0; x < x1; x++) {
      const dx = x - sx, dy = y - sy, d2 = dx * dx + dy * dy;
      if (d2 > r * r) continue;
      const i = row + x;
      if (mask[i]) continue; // never strip gold from raised motif faces
      const before = f[i];
      if (before > 0) {
        f[i] = Math.max(0, before - power * (1 - (d2 / (r * r)) * 0.5));
        if (before > 0.22 && f[i] <= 0.22) cleared++;
      }
    }
  }
  if (!silent && (cleared > 0 || (G.pointerDown && (Math.abs(moveX) + Math.abs(moveY)) > 0.5))) {
    AudioEng.brush(Math.min(1, (Math.abs(moveX) + Math.abs(moveY)) / 14 + 0.3));
  }
  if (cleared > 0 && !silent) {
    const sp = L.simToScreen(sx, sy);
    const n = Math.min(34, Math.floor(cleared / 26) + 4);
    spawnFlakes(sp.x, sp.y, n, moveX / Math.max(dt, 0.016), moveY / Math.max(dt, 0.016));
  }
  computeCoverageStats();
  G.sweepClean = Math.max(0, Math.min(1, 1 - G.channelFoilCount / G.initialChannelFoil));
}

function finishSweepCleanly() {
  // Final flourish: remaining crumbs flick off in a burst of golden flakes
  const mask = G.md.mask, f = G.foilAmt;
  for (let y = IN0 + 1; y < IN1 - 1; y += 2) {
    for (let x = IN0 + 1; x < IN1 - 1; x += 2) {
      const i = y * SIM + x;
      if (!mask[i] && f[i] > 0.1) {
        if (Math.random() < 0.025) {
          const sp = L.simToScreen(x, y);
          spawnFlakes(sp.x, sp.y, 2, 80, -60);
        }
      }
    }
  }
  for (let i = 0; i < SIM_N; i++) if (!mask[i]) f[i] = 0;
  G.channelFoilCount = 0; G.sweepClean = 1;
  AudioEng.shimmer();
  G.subFinishT = G.subFinishT < 0 ? 0 : G.subFinishT;
}

function applyPolishAt(sx, sy, dt, moveDist) {
  const gain = Math.min(0.09, dt * 0.065 + moveDist * 0.00048);
  if (gain > 0) {
    G.polishShine = Math.min(1, G.polishShine + gain);
    G.shineSoundCd -= dt;
    if (G.shineSoundCd <= 0) { AudioEng.shine(); G.shineSoundCd = 0.22; }
    if (Math.random() < dt * 16) {
      G.polishRings.push({ x: sx, y: sy, r: 8, t: 0, life: 0.7 });
      const sp = L.simToScreen(sx + (Math.random() - 0.5) * 44, sy + (Math.random() - 0.5) * 44);
      spawnSparks(sp.x, sp.y, '#fff7cf', 2, 50);
    }
    // Burnisher motion also dusts remaining channel flecks
    const x0 = Math.max(IN0 + 1, Math.floor(sx - 32)), x1 = Math.min(IN1 - 1, Math.ceil(sx + 32));
    const y0 = Math.max(IN0 + 1, Math.floor(sy - 32)), y1 = Math.min(IN1 - 1, Math.ceil(sy + 32));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * SIM + x;
      if (!G.md.mask[i] && G.foilAmt[i] > 0) G.foilAmt[i] = Math.max(0, G.foilAmt[i] - dt * 6);
    }
    computeCoverageStats();
    G.sweepClean = Math.max(0, Math.min(1, 1 - G.channelFoilCount / Math.max(4000, G.initialChannelFoil)));
  }
}

// Spacebar smart assist
function spaceAssist() {
  AudioEng.unlock();
  if (G.blurPaused || G.userPaused) { G.blurPaused = false; G.userPaused = false; AudioEng.sync(); return; }
  if (isLogicPaused()) return;
  if (G.screen === 'menu') { startOrder(nextRushOrder(), 'rush'); return; }
  if (G.screen !== 'play') return;
  if (G.phase === 'lay') {
    const unlaid = G.md.cells.filter((c) => c.target && !G.cellState[c.idx].laid).sort((a, b) => b.reliefFrac - a.reliefFrac);
    if (unlaid.length) layCell(unlaid[0].idx);
    else enterBurnish();
  } else if (G.phase === 'burnish' && G.subStage === 'tamp') {
    const targets = G.md.cells.filter((c) => G.cellState[c.idx].laid && G.cellState[c.idx].tamp < 1).slice(0, 6);
    for (const c of targets) applyTampAt(c.cx, c.cy, 0.24, true);
    if (G.tampAvg >= 0.97) enterSweep();
  } else if (G.phase === 'burnish' && G.subStage === 'sweep') {
    // Sweep 4 wide bands across the whole plaque with a shifting offset so Space assist never gets stuck
    const span = IN1 - IN0 - 36;
    const off = G.spaceSweepOff || 0;
    for (let k = 0; k < 4; k++) {
      const stripX = IN0 + 18 + ((k * span) / 4 + off) % span;
      for (let sy = IN0 + 20; sy <= IN1 - 20; sy += 18) {
        applySweepAt(stripX, sy, 0.32, true, 10, 12, k !== 0);
      }
    }
    G.spaceSweepOff = (off + 37) % span;
    G.pointerDown = false;
    G.idleToolT = 0;
    computeCoverageStats();
    if (G.sweepClean >= 0.965) finishSweepCleanly();
  } else if (G.phase === 'polish') {
    applyPolishAt(G.sweetX, G.sweetY, 0.05, 320 * 0.05);
    G.polishShine = Math.min(1, G.polishShine + 0.05);
    if (G.polishShine >= 1) enterReveal();
  } else if (G.phase === 'reveal') {
    requestNextPlaque();
  }
}

// ---------------- Input ----------------
function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const cx = e.touches && e.touches.length ? e.touches[0].clientX : (e.changedTouches && e.changedTouches.length ? e.changedTouches[0].clientX : e.clientX);
  const cy = e.touches && e.touches.length ? e.touches[0].clientY : (e.changedTouches && e.changedTouches.length ? e.changedTouches[0].clientY : e.clientY);
  return { x: cx - rect.left, y: cy - rect.top };
}

function cellAtSim(sx, sy) {
  for (const cell of G.md.cells) {
    const half = 31.5;
    if (Math.abs(sx - cell.cx) <= half && Math.abs(sy - cell.cy) <= half) return cell.idx;
  }
  return -1;
}

function buttonAt(x, y) {
  const btns = computeButtons();
  for (let i = btns.length - 1; i >= 0; i--) {
    const b = btns[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

function onPointerDown(x, y) {
  AudioEng.unlock();
  G.pointerX = x; G.pointerY = y; G.lastPX = x; G.lastPY = y;
  G.pointerDown = true; G.pointerActive = true; G.idleToolT = 0;

  if (G.blurPaused || G.userPaused) {
    const b = buttonAt(x, y);
    if (b) handleButton(b.id);
    else { G.userPaused = false; G.blurPaused = false; AudioEng.sync(); }
    G.pointerDown = false;
    return;
  }
  if (G.gmPaused || G.adPauseCount > 0) { G.pointerDown = false; return; }

  const b = buttonAt(x, y);
  if (b) { handleButton(b.id); G.pointerDown = false; return; }

  if (G.screen === 'play' && G.phase !== 'reveal' && !isLogicPaused()) {
    const s = L.screenToSim(x, y);
    G.pointerInPlaque = s.x >= IN0 && s.x <= IN1 && s.y >= IN0 && s.y <= IN1;
    if (G.phase === 'lay' && G.pointerInPlaque) {
      const ci = cellAtSim(s.x, s.y);
      G.hoverCell = ci; G.ghostCell = ci; G.lastLaidDragCell = ci;
      if (ci >= 0) layCell(ci);
    }
  }
}

function onPointerMove(x, y) {
  const ox = G.pointerX, oy = G.pointerY;
  G.pointerX = x; G.pointerY = y; G.pointerActive = true;
  if (!G.pointerDown || isLogicPaused() || G.screen !== 'play' || G.phase === 'reveal') return;
  const s = L.screenToSim(x, y);
  G.pointerInPlaque = s.x >= IN0 - 8 && s.x <= IN1 + 8 && s.y >= IN0 - 8 && s.y <= IN1 + 8;
  if (G.phase === 'lay' && G.pointerInPlaque) {
    const ci = cellAtSim(s.x, s.y);
    G.hoverCell = ci; G.ghostCell = ci;
    if (ci >= 0 && ci !== G.lastLaidDragCell && G.laySoundCd <= 0) {
      if (layCell(ci)) { G.lastLaidDragCell = ci; G.laySoundCd = 0.065; }
      else G.lastLaidDragCell = ci;
    }
  } else if (G.phase === 'burnish') {
    const mv = Math.hypot(x - ox, y - oy);
    G.idleToolT = 0;
    if (G.subStage === 'sweep' && G.pointerInPlaque) {
      G.brushAngle = Math.atan2(y - oy, x - ox || 0.001);
      applySweepAt(s.x, s.y, 0.025, Math.hypot(s.x - G.sweetX, s.y - G.sweetY) <= 62, (x - ox) * 6, (y - oy) * 6);
    }
  }
}

function onPointerUp(x, y) {
  if (x !== undefined) { G.pointerX = x; G.pointerY = y; }
  G.pointerDown = false; G.lastLaidDragCell = -1;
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
  if (k === 'm' || k === 'M') { handleButton('musicToggle'); return; }
  if (k === 's' || k === 'S') { handleButton('sfxToggle'); return; }
  if (k === 'Escape' || k === 'p' || k === 'P') {
    if (G.userPaused) { G.userPaused = false; AudioEng.sync(); return; }
    if (G.blurPaused) { G.blurPaused = false; AudioEng.sync(); return; }
    if (G.screen === 'gallery' && G.galleryDetail >= 0) { G.galleryDetail = -1; return; }
    if (G.screen === 'gallery' || G.screen === 'cozy') { goMenu(); return; }
    if (G.screen === 'play' && G.adPauseCount === 0 && !G.gmPaused) { G.userPaused = true; G.pointerDown = false; AudioEng.sync(); }
    return;
  }
  if (G.userPaused || G.blurPaused) {
    if (k === ' ' || k === 'Enter') spaceAssist();
    return;
  }
  if (G.screen === 'play' && !isLogicPaused()) {
    if (k === ' ') { spaceAssist(); }
    else if (k === 'r' || k === 'R') { restartCurrentPlaque(); }
    else if (k >= '1' && k <= '3') { G.metal = parseInt(k, 10) - 1; }
  } else if (G.screen === 'menu' && (k === ' ' || k === 'Enter')) {
    spaceAssist();
  }
});

function triggerBlurPause() {
  if (G.userPaused) { AudioEng.sync(); return; }
  G.blurPaused = true; G.pointerDown = false; G.lastLaidDragCell = -1;
  AudioEng.sync();
}
window.addEventListener('blur', triggerBlurPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) triggerBlurPause(); });
window.addEventListener('resize', () => { resize(); render(); });

// ---------------- Logic Step ----------------
function stepLogic(dt) {
  if (isLogicPaused()) return;
  G.time += dt;

  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) G.toast = ''; }
  if (G.laySoundCd > 0) G.laySoundCd -= dt;

  // Moving sweet-spot ring
  G.sweetX = 200 + Math.sin(G.time * 1.32) * 86;
  G.sweetY = 198 + Math.sin(G.time * 2.07) * 72;

  // Auto-Gild wave runs regardless of current sub-stage (paused during ads via isLogicPaused above)
  processAutoWave(dt);

  // Particles & popups
  for (let i = G.popups.length - 1; i >= 0; i--) {
    const p = G.popups[i]; p.t += dt; p.y -= 22 * dt;
    if (p.t >= p.life) G.popups.splice(i, 1);
  }
  for (let i = G.sparks.length - 1; i >= 0; i--) {
    const s = G.sparks[i]; s.t += dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 70 * dt;
    if (s.t >= s.life) G.sparks.splice(i, 1);
  }
  for (let i = G.flakes.length - 1; i >= 0; i--) {
    const f = G.flakes[i]; f.t += dt;
    f.vy += 235 * dt;
    f.vx *= (1 - 1.6 * dt);
    // Curling air-flutter horizontal oscillation
    f.x += (f.vx + Math.sin(f.t * f.curl * 6 + f.phase) * 46) * dt;
    f.y += f.vy * dt;
    f.rot += f.vrot * dt;
    if (f.t >= f.life) G.flakes.splice(i, 1);
  }
  for (let i = G.polishRings.length - 1; i >= 0; i--) {
    const r = G.polishRings[i]; r.t += dt; r.r += 70 * dt;
    if (r.t >= r.life) G.polishRings.splice(i, 1);
  }

  if (G.screen === 'menu') {
    G.menuMotifT += dt;
    if (G.menuMotifT > 8) { G.menuMotifT = 0; G.menuMotif = (G.menuMotif + 1) % MOTIFS.length; }
    return;
  }

  if (G.screen !== 'play') return;

  if (G.phase === 'reveal') {
    G.revealT += dt;
    G.spotPos = (G.revealT * 0.55) % 1.45;
    for (let s = 1; s <= G.starsEarned; s++) {
      const trigger = 0.32 + (s - 1) * 0.36;
      if (G.revealT >= trigger && G.starsShown < s) { G.starsShown = s; AudioEng.star(s); }
    }
    if (G.revealT < 6 && Math.random() < dt * 20) {
      const a = Math.random() * TAU, rr = Math.random() * L.psize * 0.4;
      G.sparks.push({ x: L.pcx + Math.cos(a) * rr, y: L.pcy + Math.sin(a) * rr, vx: (Math.random() - 0.5) * 20, vy: -24 - Math.random() * 36, t: 0, life: 1.5, color: METALS[G.metal].hi });
    }
    return;
  }

  const ps = L.screenToSim(G.pointerX, G.pointerY);
  const inInner = ps.x >= IN0 - 4 && ps.x <= IN1 + 4 && ps.y >= IN0 - 4 && ps.y <= IN1 + 4;
  const inSweet = Math.hypot(ps.x - G.sweetX, ps.y - G.sweetY) <= 62;

  if (G.phase === 'lay') {
    if (G.ghostCell < 0 && inInner) G.ghostCell = cellAtSim(ps.x, ps.y);
    if (G.laidCoverage >= 0.985) {
      if (G.layFinishT < 0) G.layFinishT = 0;
      G.layFinishT += dt;
      if (G.layFinishT >= 0.55) { enterBurnish(); return; }
    }
  } else if (G.phase === 'burnish') {
    if (G.subStage === 'tamp') {
      if (G.pointerDown && inInner) {
        G.idleToolT = 0;
        applyTampAt(ps.x, ps.y, dt, inSweet);
        if (inSweet) {
          G.sweetHoldT += dt;
          if (G.sweetHoldT >= 0.34) { G.combo++; if (G.combo > G.maxCombo) G.maxCombo = G.combo; AudioEng.chime(G.combo); G.sweetHoldT = 0; G.comboIdle = 0; }
        } else { G.comboIdle += dt; }
      } else {
        G.idleToolT += dt; G.comboIdle += dt;
      }
      if (G.comboIdle > 1.4) { G.combo = 0; G.sweetHoldT = 0; }
      if (G.tampAvg >= 0.97) {
        if (G.subFinishT < 0) G.subFinishT = 0;
        G.subFinishT += dt;
        if (G.subFinishT >= 0.4) { enterSweep(); return; }
      }
    } else if (G.subStage === 'sweep') {
      if (G.pointerDown && inInner) {
        G.idleToolT = 0;
        applySweepAt(ps.x, ps.y, dt, inSweet, (G.pointerX - G.lastPX) / Math.max(dt, 0.016), (G.pointerY - G.lastPY) / Math.max(dt, 0.016));
        if (inSweet) {
          G.sweetHoldT += dt;
          if (G.sweetHoldT >= 0.32) { G.combo++; if (G.combo > G.maxCombo) G.maxCombo = G.combo; AudioEng.chime(G.combo); G.sweetHoldT = 0; G.comboIdle = 0; }
        } else { G.comboIdle += dt; }
      } else {
        G.idleToolT += dt; G.comboIdle += dt;
      }
      if (G.comboIdle > 1.4) { G.combo = 0; G.sweetHoldT = 0; }
      if (G.subFinishT >= 0) {
        G.subFinishT += dt;
        if (G.subFinishT >= 0.5) { enterPolish(); return; }
      } else if (G.sweepClean >= 0.965 || (G.sweepClean >= 0.86 && G.idleToolT > 1.6) || (G.channelFoilCount < 250 && G.idleToolT > 1.8)) {
        finishSweepCleanly();
      }
    }
  } else if (G.phase === 'polish') {
    if (G.pointerDown && inInner) {
      G.idleToolT = 0;
      const moveDist = Math.hypot(G.pointerX - G.lastPX, G.pointerY - G.lastPY);
      applyPolishAt(ps.x, ps.y, dt, moveDist);
      if (G.polishShine >= 1) { enterReveal(); return; }
    } else {
      G.idleToolT += dt;
      if (G.polishShine >= 0.95 && G.idleToolT > 1.3) { G.polishShine = 1; enterReveal(); return; }
    }
  }

  G.lastPX = G.pointerX; G.lastPY = G.pointerY;
}

// ---------------- Test / Capture API ----------------
window.__game = {
  state() {
    const btns = computeButtons().map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, label: b.label, locked: !!b.locked }));
    let progressPct = 0;
    if (G.phase === 'lay') progressPct = Math.min(100, (G.laidCoverage / 0.985) * 100);
    else if (G.phase === 'burnish') progressPct = G.subStage === 'tamp' ? Math.min(100, (G.tampAvg / 0.97) * 100) : G.sweepClean * 100;
    else if (G.phase === 'polish') progressPct = G.polishShine * 100;
    else progressPct = 100;
    const sw = L.simToScreen(G.sweetX, G.sweetY);
    return {
      screen: G.screen, phase: G.phase, subStage: G.subStage, tool: G.tool, mode: G.mode,
      orderIdx: G.orderIdx, level: G.orderIdx + 1, artName: G.motif.name, motifName: G.motif.name,
      metal: G.metal, metalName: METALS[G.metal].name,
      targetCount: G.md.targetCount, totalCells: 25,
      laidCount: G.laidCount, laidTargetCount: G.laidTargetCount,
      laidCoverage: G.laidCoverage, coveragePct: G.laidCoverage * 100,
      tampAvg: G.tampAvg, tampPct: G.tampAvg * 100,
      sweepClean: G.sweepClean, sweepPct: G.sweepClean * 100,
      polishShine: G.polishShine, shinePct: G.polishShine * 100,
      progressPct, sweepCleanFinal: G.cleanRatioFinal, coverageFinal: G.coverageFinal,
      combo: G.combo, maxCombo: G.maxCombo,
      coins: G.coins, totalStars: totalStars(), orderStars: SAVE.orderStars.slice(),
      unlocked: SAVE.unlocked.filter(Boolean).length, unlockedArr: SAVE.unlocked.slice(),
      plaqueMetal: SAVE.plaqueMetal.slice(),
      starsEarned: G.starsEarned, earnedCoins: G.earnedCoins, starsShown: G.starsShown, revealT: G.revealT,
      musicOn: G.musicOn, sfxOn: G.sfxOn,
      userPaused: G.userPaused, blurPaused: G.blurPaused, gmPaused: G.gmPaused,
      adPaused: G.adPauseCount > 0, adPauseCount: G.adPauseCount,
      particles: G.flakes.length + G.sparks.length, flakeCount: G.flakes.length, sparkCount: G.sparks.length,
      autoWaveActive: G.autoWaveT >= 0, autoWaveT: G.autoWaveT,
      autoGildCoinGranted: G.autoGildCoinGranted,
      adBusy: G.rewardBusy, nextBusy: G.nextBusy, lastRewardCount: G.lastRewardCount, lastAdReason: G.lastAdReason,
      toast: G.toast, galleryDetail: G.galleryDetail,
      sweetSpot: { x: sw.x, y: sw.y, simX: G.sweetX, simY: G.sweetY },
      plaque: { x: L.px, y: L.py, size: L.psize, cx: L.pcx, cy: L.pcy },
      board: { cx: L.pcx, cy: L.pcy, r: L.psize / 2 },
      buttons: btns, hud: hudRects(),
      safeZone: { x: L.safeL, y: 0, w: L.safeW, h: VH }
    };
  },
  cellCss(i) {
    const c = G.md.cells[i];
    const tl = L.simToScreen(c.x0, c.y0), br = L.simToScreen(c.x1, c.y1);
    const ctr = L.simToScreen(c.cx, c.cy);
    return { x: tl.x, y: tl.y, w: br.x - tl.x, h: br.y - tl.y, cx: ctr.x, cy: ctr.y, laid: G.cellState[i] ? G.cellState[i].laid : false, tamp: G.cellState[i] ? G.cellState[i].tamp : 0, target: c.target, reliefFrac: c.reliefFrac };
  },
  cellList() { return G.md.cells.map((c, i) => ({ idx: i, target: c.target, reliefFrac: c.reliefFrac })); },
  plaqueCss() { return { x: L.px, y: L.py, size: L.psize, cx: L.pcx, cy: L.pcy }; },
  stepSeconds(dt) {
    let left = Math.max(0, dt);
    while (left > 0) { const s = Math.min(0.033, left); stepLogic(s); left -= s; }
    render();
  },
  setManualStep(v) { G.manualStep = !!v; },
  renderNow() { computeLayout(); render(); },
  tapButton(id) { handleButton(id); computeLayout(); render(); },
  buttonRect(id) { const b = computeButtons().find((x) => x.id === id); return b || null; },
  resetSave() {
    const d = defaultSave();
    SAVE.coins = d.coins; SAVE.orderStars = d.orderStars; SAVE.unlocked = d.unlocked; SAVE.plaqueMetal = d.plaqueMetal;
    G.coins = 0; saveGame();
  },
  startForCapture(orderNum, mode, artIdx) {
    const idx = typeof artIdx === 'number' ? artIdx : (orderNum - 1);
    startOrder(idx, mode || 'rush');
  },
  openPattern(i, mode) { startOrder(i, mode || 'rush'); },
  // Lay first target cells until coverage ratio >= r (raw sheets with overhang)
  layCoverage(r) {
    if (G.screen !== 'play') startOrder(G.orderIdx, G.mode);
    const order = G.md.cells.filter((c) => c.target).sort((a, b) => b.reliefFrac - a.reliefFrac);
    for (const c of order) {
      if (G.laidCoverage >= r) break;
      layCell(c.idx, { silent: true, noFinishCheck: true });
    }
    G.layFinishT = -1; G.combo = 6; G.maxCombo = 6;
    computeCoverageStats(); render();
  },
  // Direct jump to tamp or sweep stage with desired setup for screenshots/video
  setupTamp(rLay) {
    startOrder(G.orderIdx, G.mode);
    this.layCoverage(rLay || 1);
    enterBurnish();
    render();
  },
  setupSweep(rLay, cleanFrac, preSpawn) {
    startOrder(G.orderIdx, G.mode);
    this.layCoverage(rLay || 1);
    enterBurnish();
    // Tamp most foil squares (adhere relief) for crisp sweep reveal
    for (let i = 0; i < 25; i++) {
      const st = G.cellState[i];
      if (st.laid) {
        st.tamp = 1;
        const c = G.md.cells[i];
        for (let y = c.y0; y < c.y1; y++) for (let x = c.x0; x < c.x1; x++) {
          const ii = y * SIM + x;
          if (G.md.mask[ii]) G.adhered[ii] = 1;
        }
      }
    }
    G.tampAvg = 1;
    enterSweep();
      // Pre-sweep a top band so cleanFrac is already partially swept & red channels crisp above
    const fracClean = cleanFrac || 0.3;
    // Sweep a soft curved diagonal swath so remaining loose gold has an organic brushed boundary
    for (let y = IN0 + 1; y < IN1 - 1; y++) {
      const waveFront = (IN1 - IN0) * fracClean * 1.45 + Math.sin(y * 0.045) * 26 - 28;
      for (let x = IN0 + 1; x < IN1 - 1 && x < IN0 + waveFront; x++) {
        const ii = y * SIM + x;
        if (!G.md.mask[ii]) G.foilAmt[ii] = 0;
      }
    }
    computeCoverageStats();
    G.sweepClean = Math.max(0, Math.min(0.95, 1 - G.channelFoilCount / G.initialChannelFoil));
    G.subFinishT = -1; G.idleToolT = 0;
    if (preSpawn !== 0) {
      const n = preSpawn || 240;
      for (let k = 0; k < n; k++) {
        const sp = L.simToScreen(IN0 + (IN1 - IN0) * fracClean * 1.2 + (k % 12) * 6, IN0 + 40 + (k * 17) % 240);
        spawnFlakes(sp.x, sp.y, 1, 60, -50);
      }
      for (const f of G.flakes) { f.t = Math.random() * 0.6; }
    }
    render();
  },
  setupPolish(sh) {
    startOrder(G.orderIdx, G.mode);
    this.layCoverage(1);
    enterBurnish(); enterSweep(); finishSweepCleanly();
    G.subFinishT = -1;
    enterPolish();
    G.polishShine = sh || 0.35;
    render();
  },
  fillRatio(r) {
    if (G.screen !== 'play') startOrder(G.orderIdx, G.mode);
    // Lay target cells covering ratio r (raw sheets so overhang exists on partial fills)
    if (G.phase === 'lay') this.layCoverage(r);
    if (r >= 1) {
      if (G.phase === 'lay') enterBurnish();
      // Tamp all relief so coverage is retained
      for (let i = 0; i < SIM_N; i++) if (G.md.mask[i]) { G.foilAmt[i] = 1; G.adhered[i] = 1; } else G.foilAmt[i] = 0;
      computeCoverageStats();
      G.tampAvg = 1;
      if (G.phase === 'burnish') enterSweep();
      finishSweepCleanly();
      G.subFinishT = -1;
      enterPolish();
      G.polishShine = 1;
      enterReveal();
    }
    G.popups = []; render();
  },
  doReward() { requestReward(); },
  grantAutoGildReward() { return applyAutoGildReward(); },
  requestNextPlaque() { requestNextPlaque(); },
  audioGains() { const g = AudioEng.gains(); return { music: g.music, sfx: g.sfx, ctxState: AudioEng.isUnlocked() ? 'running' : 'locked' }; },
  setMusic(on) { G.musicOn = !!on; saveGame(); AudioEng.sync(); },
  setSfx(on) { G.sfxOn = !!on; saveGame(); AudioEng.sync(); },
  unlockAllGallery() { for (let i = 0; i < 12; i++) SAVE.unlocked[i] = true; saveGame(); },
  motifInfo() { return MOTIFS.map((m, i) => ({ name: m.name, targetCount: buildMotif(i).targetCount, totalRelief: buildMotif(i).totalRelief })); },
  poseTool(sx, sy, active, toolName) {
    const sp = L.simToScreen(sx, sy);
    G.pointerX = sp.x; G.pointerY = sp.y; G.pointerActive = true;
    G.pointerDown = !!active; G.pointerInPlaque = true;
    if (toolName) G.tool = toolName;
    render();
  }
};

;
// Gilded Foil Atelier — Canvas 2D Renderer (cinnabar lacquer workshop, gold leaf, hake brush, velvet gallery)
'use strict';

let bgCache = null, bgCacheKey = '';
const thumbCache = new Map();

function starPath(c, x, y, r, inner) {
  const ir = inner || 0.46;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * ir, a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}

function goldFill(c, x0, y0, x1, y1) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#f7d774'); g.addColorStop(0.35, '#fff2b2'); g.addColorStop(0.6, '#e2ac32'); g.addColorStop(1, '#b87d15');
  return g;
}

function drawSparkle(c, x, y, r, alpha, color) {
  c.save(); c.globalAlpha = alpha === undefined ? 0.85 : alpha; c.fillStyle = color || '#fff8dc';
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 === 0 ? r : r * 0.2, a = (i * Math.PI) / 4;
    if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath(); c.fill(); c.restore();
}

function drawGoldBarProp(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
  // Stack of gold leaf tissue booklets
  for (let k = 3; k >= 0; k--) {
    const oy = -k * 11;
    c.fillStyle = 'rgba(0,0,0,0.35)'; rrPath(c, -38, oy - 26 + 4, 80, 56, 4); c.fill();
    const g = c.createLinearGradient(-38, oy - 26, 38, oy + 26);
    g.addColorStop(0, k % 2 ? '#d94a2b' : '#b82820'); g.addColorStop(1, '#6f1312');
    rrPath(c, -40, oy - 28, 80, 56, 4); c.fillStyle = g; c.fill();
    c.strokeStyle = '#f0c464'; c.lineWidth = 1.6; rrPath(c, -35, oy - 23, 70, 46, 3); c.stroke();
  }
  // Loose gold leaf sheet peeking out on top
  c.save(); c.translate(12, -34); c.rotate(0.24);
  const lg = c.createLinearGradient(-26, -26, 26, 26);
  lg.addColorStop(0, '#f9dc74'); lg.addColorStop(0.5, '#fff5c4'); lg.addColorStop(1, '#d59d22');
  c.fillStyle = lg; c.fillRect(-26, -26, 52, 52);
  c.strokeStyle = 'rgba(255,255,230,0.7)'; c.strokeRect(-26, -26, 52, 52);
  c.restore();
  c.restore();
}

function drawLacquerBowlProp(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.ellipse(6, 32, 56, 20, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.38)'; c.fill();
  // Vermilion lacquer pot
  const bg = c.createLinearGradient(-52, -20, 52, 36);
  bg.addColorStop(0, '#b82222'); bg.addColorStop(0.5, '#6e0d13'); bg.addColorStop(1, '#3b0508');
  c.beginPath(); c.moveTo(-52, -12); c.bezierCurveTo(-56, 34, 56, 34, 52, -12); c.closePath(); c.fillStyle = bg; c.fill();
  c.beginPath(); c.ellipse(0, -12, 52, 17, 0, 0, TAU); c.fillStyle = '#3d0609'; c.fill();
  const lg = c.createRadialGradient(-12, -16, 3, 0, -12, 46);
  lg.addColorStop(0, '#ff5a44'); lg.addColorStop(0.5, '#c4151b'); lg.addColorStop(1, '#78090e');
  c.beginPath(); c.ellipse(0, -11, 45, 13, 0, 0, TAU); c.fillStyle = lg; c.fill();
  // Gold pinstripe on rim
  c.beginPath(); c.ellipse(0, -12, 51, 16, 0, 0, Math.PI); c.strokeStyle = '#e8b94f'; c.lineWidth = 2.2; c.stroke();
  // Wooden spatula stick resting
  c.save(); c.rotate(-0.5); rrPath(c, -5, -96, 10, 104, 4); c.fillStyle = '#d8a668'; c.fill(); c.restore();
  c.restore();
}

function drawHakeBrushProp(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
  // Soft hake brush lying diagonally: bristles fan left, handle right
  c.beginPath(); c.ellipse(22, 16, 96, 16, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.32)'; c.fill();
  // Fan of bristles
  for (let i = 0; i < 34; i++) {
    const t = i / 33, yy = -24 + t * 48;
    const shade = 210 + Math.floor(Math.sin(t * Math.PI) * 40);
    c.strokeStyle = `rgb(${shade},${shade - 12},${shade - 38})`;
    c.lineWidth = 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(26, yy * 0.62); c.quadraticCurveTo(-16, yy * 0.95, -48, yy * 1.35); c.stroke();
  }
  // Bamboo ferrule
  const fg = c.createLinearGradient(20, -24, 48, 24);
  fg.addColorStop(0, '#f3d99b'); fg.addColorStop(0.5, '#cfa85d'); fg.addColorStop(1, '#8c6a2d');
  rrPath(c, 20, -24, 30, 48, 5); c.fillStyle = fg; c.fill();
  c.strokeStyle = 'rgba(80,50,10,0.5)'; c.lineWidth = 1.4;
  for (const xx of [26, 44]) { c.beginPath(); c.moveTo(xx, -22); c.lineTo(xx, 22); c.stroke(); }
  // Wood handle
  const hg = c.createLinearGradient(50, -12, 50, 12);
  hg.addColorStop(0, '#a86430'); hg.addColorStop(0.4, '#d89552'); hg.addColorStop(1, '#5c2f12');
  rrPath(c, 48, -11, 104, 22, 8); c.fillStyle = hg; c.fill();
  // Red silk cord wrap
  c.strokeStyle = '#c8232c'; c.lineWidth = 4;
  for (const xx of [134, 140, 146]) { c.beginPath(); c.moveTo(xx, -11); c.lineTo(xx, 11); c.stroke(); }
  c.restore();
}

function drawAgateProp(c, x, y, s, rot) {
  c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
  c.beginPath(); c.ellipse(14, 20, 78, 14, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.32)'; c.fill();
  // Handle
  const hg = c.createLinearGradient(0, -10, 0, 10);
  hg.addColorStop(0, '#3d1d16'); hg.addColorStop(0.45, '#6e3524'); hg.addColorStop(1, '#220f0b');
  rrPath(c, -10, -10, 110, 20, 8); c.fillStyle = hg; c.fill();
  // Brass collar
  c.fillStyle = goldFill(c, -22, 0, -4, 0); rrPath(c, -24, -12, 18, 24, 4); c.fill();
  // Polished banded agate tip
  const ag = c.createRadialGradient(-48, -8, 3, -38, 0, 26);
  ag.addColorStop(0, '#ffd8b8'); ag.addColorStop(0.35, '#d9784c'); ag.addColorStop(0.75, '#8d3726'); ag.addColorStop(1, '#4d1712');
  c.beginPath(); c.ellipse(-38, 0, 24, 18, 0, 0, TAU); c.fillStyle = ag; c.fill();
  c.strokeStyle = 'rgba(255,232,205,0.55)'; c.lineWidth = 1.4;
  c.beginPath(); c.ellipse(-39, 0, 15, 10, 0.2, 0, Math.PI * 1.4); c.stroke();
  c.restore();
}

function buildBackground() {
  const key = [VW, VH, DPR, Math.round(L.safeL), Math.round(L.safeR)].join(':');
  if (bgCache && bgCacheKey === key) return bgCache;
  const bc = document.createElement('canvas');
  bc.width = Math.round(VW * DPR); bc.height = Math.round(VH * DPR);
  const c = bc.getContext('2d');
  c.scale(DPR, DPR);

  // Warm dark walnut-lacquer workshop table (never pure black at corners)
  const base = c.createRadialGradient(VW * 0.5, VH * 0.44, Math.min(VW, VH) * 0.08, VW * 0.5, VH * 0.5, Math.max(VW, VH) * 0.78);
  base.addColorStop(0, '#4a2519'); base.addColorStop(0.5, '#351910'); base.addColorStop(1, '#26120c');
  c.fillStyle = base; c.fillRect(0, 0, VW, VH);

  // Wood grain streaks
  const rng = mulberry32(9137);
  c.save();
  for (let i = 0; i < 240; i++) {
    const yy = rng() * VH;
    c.strokeStyle = i % 2 ? 'rgba(20,7,3,0.14)' : 'rgba(120,62,32,0.08)';
    c.lineWidth = 1 + rng() * 2.4;
    c.beginPath(); c.moveTo(0, yy);
    c.bezierCurveTo(VW * 0.3, yy + (rng() - 0.5) * 22, VW * 0.7, yy + (rng() - 0.5) * 22, VW, yy + (rng() - 0.5) * 14);
    c.stroke();
  }
  // Fine table grain noise
  for (let i = 0; i < Math.min(9000, (VW * VH) / 120); i++) {
    c.fillStyle = rng() > 0.5 ? 'rgba(255,205,130,0.03)' : 'rgba(0,0,0,0.06)';
    c.fillRect(rng() * VW, rng() * VH, 2.2, 1.2);
  }
  c.restore();

  // Warm overhead lamp glow
  const lamp = c.createRadialGradient(VW * 0.42, VH * 0.05, 10, VW * 0.5, VH * 0.25, Math.max(VW, VH) * 0.7);
  lamp.addColorStop(0, 'rgba(255,190,96,0.2)'); lamp.addColorStop(1, 'rgba(255,190,96,0)');
  c.fillStyle = lamp; c.fillRect(0, 0, VW, VH);

  // Stitched crimson-gold silk work mat under safe zone on landscape
  if (!L.isPortrait) {
    const mx = L.safeL + 8, mw = L.safeW - 16, my = 4, mh = VH - 8;
    rrPath(c, mx, my, mw, mh, 24);
    c.fillStyle = 'rgba(86,14,20,0.28)'; c.fill();
    c.strokeStyle = 'rgba(224,172,76,0.2)'; c.lineWidth = 1.6; c.setLineDash([7, 6]); c.stroke(); c.setLineDash([]);
  }

  // Side wing decorative workshop props (outside central 4:3 safe area)
  const leftW = L.safeL, rightW = VW - L.safeR;
  if (leftW > 95) {
    drawGoldBarProp(c, leftW * 0.46, VH * 0.22, Math.min(1.15, leftW / 165), -0.08);
    drawLacquerBowlProp(c, leftW * 0.48, VH * 0.56, Math.min(1.0, leftW / 180));
    drawGoldBarProp(c, leftW * 0.42, VH * 0.84, Math.min(1.05, leftW / 170), 0.14);
  }
  if (rightW > 95) {
    drawHakeBrushProp(c, L.safeR + rightW * 0.2, VH * 0.24, Math.min(0.95, rightW / 180), 0.62);
    drawAgateProp(c, L.safeR + rightW * 0.22, VH * 0.56, Math.min(1.0, rightW / 185), -0.5);
    drawLacquerBowlProp(c, L.safeR + rightW * 0.52, VH * 0.85, Math.min(0.95, rightW / 185));
  }

  // Scattered gold leaf scraps & dust specks on outer wings and corners
  for (let i = 0; i < 90; i++) {
    let sx, sy;
    if (leftW > 95 && i % 3 !== 2) { sx = rng() * (leftW - 12) + 6; sy = rng() * VH; }
    else if (rightW > 95 && i % 3 !== 2) { sx = L.safeR + 6 + rng() * Math.max(8, rightW - 12); sy = rng() * VH; }
    else { sx = rng() * VW; sy = (i % 2 ? rng() * 22 : VH - rng() * 22 - 2); }
    c.save(); c.translate(sx, sy); c.rotate(rng() * TAU);
    c.fillStyle = i % 4 === 0 ? 'rgba(255,226,120,0.55)' : 'rgba(214,158,42,0.36)';
    c.fillRect(-2.4, -1.4, 4.8, 2.8);
    c.restore();
  }

  // Subtle vignette (corners stay warm brown, sum RGB > 50)
  const vg = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * 0.45, VW / 2, VH / 2, Math.max(VW, VH) * 0.76);
  vg.addColorStop(0, 'rgba(16,6,3,0)'); vg.addColorStop(1, 'rgba(18,7,4,0.32)');
  c.fillStyle = vg; c.fillRect(0, 0, VW, VH);

  bgCache = bc; bgCacheKey = key;
  return bc;
}

// ---------------- Icons & Buttons ----------------
function drawSpeakerIcon(c, cx, cy, on, scale) {
  const s = scale || 1;
  c.save(); c.translate(cx, cy); c.scale(s, s);
  c.fillStyle = on ? '#ffd86b' : 'rgba(210,200,185,0.55)';
  c.beginPath(); c.moveTo(-10, -4); c.lineTo(-5, -4); c.lineTo(1, -9); c.lineTo(1, 9); c.lineTo(-5, 4); c.lineTo(-10, 4); c.closePath(); c.fill();
  c.strokeStyle = on ? '#ffd86b' : 'rgba(210,200,185,0.5)'; c.lineWidth = 2; c.lineCap = 'round';
  if (on) { c.beginPath(); c.arc(2, 0, 6, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(2, 0, 10, -0.8, 0.8); c.stroke(); }
  else { c.strokeStyle = '#ff6b7d'; c.beginPath(); c.moveTo(4, -6); c.lineTo(12, 6); c.moveTo(12, -6); c.lineTo(4, 6); c.stroke(); }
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
  c.save();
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
    c.shadowColor = `rgba(255,196,64,${0.32 + pulse * 0.22})`; c.shadowBlur = 14; c.shadowOffsetY = 2;
    const g = c.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#7d1d5a'); g.addColorStop(0.5, '#a62d6e'); g.addColorStop(1, '#7b1f52');
    rrPath(c, x, y, w, h, 12); c.fillStyle = g; c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = '#f7ca64'; c.lineWidth = 1.8; c.stroke();
    drawSparkle(c, x + 17, y + h / 2, 8, 1, '#ffe484');
    fitFont(c, b.label, w - 38, 14.5, 800);
    c.fillStyle = '#fff8e6'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(b.label, x + w / 2 + 9, y + h / 2 + 0.5);
  } else if (b.kind === 'metal') {
    const m = METALS[b.metalIdx || 0];
    rrPath(c, x, y, w, h, 12);
    c.fillStyle = b.active ? 'rgba(78,38,16,0.97)' : 'rgba(42,22,14,0.94)'; c.fill();
    c.strokeStyle = b.active ? '#ffd86b' : 'rgba(232,186,104,0.35)'; c.lineWidth = b.active ? 2.5 : 1.3; c.stroke();
    // Metal swatch coin on left
    const sx = x + Math.min(24, w * 0.2), sy = y + h / 2, sr = Math.min(13, h * 0.28);
    const sg = c.createRadialGradient(sx - 4, sy - 4, 1, sx, sy, sr);
    sg.addColorStop(0, m.hi); sg.addColorStop(0.5, m.light); sg.addColorStop(1, m.dark);
    c.beginPath(); c.arc(sx, sy, sr, 0, TAU); c.fillStyle = sg; c.fill();
    c.strokeStyle = b.active ? '#fff4c8' : 'rgba(255,220,150,0.5)'; c.lineWidth = 1.2; c.stroke();
    fitFont(c, b.label, w - (sx - x) - sr - 10, w > 120 ? 15 : 13.5, 800);
    c.fillStyle = b.active ? '#ffe8a8' : '#e8cfa0'; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(b.label, sx + sr + 7, y + h / 2 + 0.5);
  } else if (b.icon) {
    rrPath(c, x, y, w, h, 12);
    c.fillStyle = 'rgba(38,18,12,0.9)'; c.fill();
    c.strokeStyle = 'rgba(232,186,104,0.45)'; c.lineWidth = 1.4; c.stroke();
    const cx = x + w / 2, cy = y + h / 2;
    if (b.icon === 'pause') {
      c.fillStyle = '#f6dca4'; c.fillRect(cx - 6.5, cy - 8, 4.5, 16); c.fillRect(cx + 2, cy - 8, 4.5, 16);
    } else if (b.icon === 'music') {
      drawMusicIcon(c, cx, cy, b.active, 1.05);
      c.fillStyle = b.active ? '#4df0a8' : '#8d8075'; c.beginPath(); c.arc(x + w - 8, y + 8, 3, 0, TAU); c.fill();
    } else if (b.icon === 'sfx') {
      drawSpeakerIcon(c, cx - 1, cy, b.active, 1.05);
      c.fillStyle = b.active ? '#4df0a8' : '#8d8075'; c.beginPath(); c.arc(x + w - 8, y + 8, 3, 0, TAU); c.fill();
    }
  } else {
    rrPath(c, x, y, w, h, 12);
    const g = c.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(96,36,24,0.97)'); g.addColorStop(1, 'rgba(56,20,14,0.97)');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(235,192,112,0.48)'; c.lineWidth = 1.4; c.stroke();
    fitFont(c, b.label, w - 14, 16.5, 800);
    c.fillStyle = '#f8e7c4'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(b.label, x + w / 2, y + h / 2 + 0.5);
  }
  c.restore();
}

function drawPill(c, x, y, w, h, text, opt) {
  opt = opt || {};
  c.save();
  rrPath(c, x, y, w, h, h / 2);
  c.fillStyle = opt.bg || 'rgba(34,15,11,0.9)'; c.fill();
  c.strokeStyle = opt.border || 'rgba(240,190,95,0.55)'; c.lineWidth = 1.4; c.stroke();
  fitFont(c, text, w - 16, opt.fontSize || 15, opt.weight || 800);
  c.fillStyle = opt.color || '#ffe2a3'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, x + w / 2, y + h / 2 + 0.5);
  c.restore();
}

// ---------------- Live Foil Layer on Plaque ----------------
function drawLivePlaque(c, opts) {
  opts = opts || {};
  const { px, py, psize } = L;
  const md = G.md;
  c.save();
  // Silk cushion shadow under plaque
  c.shadowColor = 'rgba(6,1,2,0.65)'; c.shadowBlur = psize * 0.06; c.shadowOffsetY = psize * 0.03;
  plaqueOutline(c, px, py, psize, 0.085); c.fillStyle = '#3d0306'; c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;

  c.drawImage(md.baseCanvas, px, py, psize, psize);

  // Build foil alpha image (alpha = foilAmt)
  const ad = G.foilAlphaImg.data, f = G.foilAmt;
  for (let i = 0; i < SIM_N; i++) ad[i * 4 + 3] = (f[i] * 255) | 0;
  G.foilAlphaCtx.putImageData(G.foilAlphaImg, 0, 0);
  const gc = G.goldCompCtx;
  gc.globalCompositeOperation = 'source-over';
  gc.clearRect(0, 0, SIM, SIM);
  gc.drawImage(G.foilAlphaCanvas, 0, 0);
  gc.globalCompositeOperation = 'source-in';
  gc.drawImage(makeGoldTexture(G.metal), 0, 0);
  gc.globalCompositeOperation = 'source-over';
  c.drawImage(G.goldCompCanvas, px, py, psize, psize);

  const sc = psize / SIM;
  // Untamped crease lines & micro-bubbles + sheet outlines during lay / tamp
  if (G.phase === 'lay' || (G.phase === 'burnish' && G.subStage === 'tamp')) {
    c.save();
    plaqueOutline(c, px, py, psize, 0.085); c.clip();
    for (let idx = 0; idx < 25; idx++) {
      const st = G.cellState[idx]; if (!st.laid) continue;
      const cell = md.cells[idx];
      const x0 = px + cell.x0 * sc, y0 = py + cell.y0 * sc, w = (cell.x1 - cell.x0) * sc, h = (cell.y1 - cell.y0) * sc;
      c.strokeStyle = 'rgba(105,60,4,0.22)'; c.lineWidth = 1;
      c.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
      if (st.tamp < 0.98) {
        const unt = 1 - st.tamp;
        c.strokeStyle = `rgba(120,70,10,${0.32 * unt})`; c.lineWidth = Math.max(1, 1.4 * sc);
        c.beginPath();
        c.moveTo(x0 + w * 0.14, y0 + h * 0.28); c.quadraticCurveTo(x0 + w * 0.5, y0 + h * 0.1, x0 + w * 0.86, y0 + h * 0.34);
        c.moveTo(x0 + w * 0.2, y0 + h * 0.72); c.quadraticCurveTo(x0 + w * 0.55, y0 + h * 0.56, x0 + w * 0.82, y0 + h * 0.8);
        c.stroke();
        // Micro-bubbles dimples
        c.fillStyle = `rgba(255,246,200,${0.28 * unt})`;
        for (let b = 0; b < 4; b++) {
          const bx = x0 + w * (0.25 + 0.17 * b), by = y0 + h * (0.3 + ((b * 7 + idx) % 5) * 0.11);
          c.beginPath(); c.arc(bx, by, Math.max(1.5, 3.2 * sc * unt + 1), 0, TAU); c.fill();
          c.strokeStyle = `rgba(95,50,0,${0.25 * unt})`; c.stroke();
        }
      }
    }
    c.restore();
  }

  // Stage 1 target highlights & snapped ghost preview
  if (G.screen === 'play' && G.phase === 'lay') {
    c.save();
    plaqueOutline(c, px, py, psize, 0.085); c.clip();
    const pulse = 0.22 + 0.12 * Math.sin(G.time * 4.2);
    c.setLineDash([6, 5]); c.lineDashOffset = -G.time * 18;
    for (const cell of md.cells) {
      if (!cell.target || G.cellState[cell.idx].laid) continue;
      const x0 = px + (cell.x0 + 5) * sc, y0 = py + (cell.y0 + 5) * sc, w = (cell.x1 - cell.x0 - 10) * sc;
      c.strokeStyle = `rgba(255,226,130,${pulse + 0.22})`; c.lineWidth = 2;
      rrPath(c, x0, y0, w, w, 8); c.stroke();
    }
    c.setLineDash([]);
    // Ghost preview square
    const gcIdx = G.ghostCell >= 0 ? G.ghostCell : G.hoverCell;
    if (gcIdx >= 0 && !G.cellState[gcIdx].laid) {
      const cell = md.cells[gcIdx];
      const x0 = px + cell.x0 * sc, y0 = py + cell.y0 * sc, w = (cell.x1 - cell.x0) * sc;
      c.fillStyle = cell.reliefFrac >= 0.045 ? 'rgba(255,232,140,0.42)' : 'rgba(255,150,80,0.32)';
      rrPath(c, x0, y0, w, w, 6); c.fill();
      c.strokeStyle = cell.reliefFrac >= 0.045 ? '#fff4be' : '#ffb066'; c.lineWidth = 2.4;
      rrPath(c, x0, y0, w, w, 6); c.stroke();
    }
    c.restore();
  }

  // Sweet-spot ring in Stage 2 & 3
  if (G.phase === 'burnish' || G.phase === 'polish') {
    const sw = L.simToScreen(G.sweetX, G.sweetY);
    const sr = 62 * sc;
    const ps = L.screenToSim(G.pointerX, G.pointerY);
    const near = G.pointerDown && Math.hypot(ps.x - G.sweetX, ps.y - G.sweetY) <= 62;
    c.save();
    c.beginPath(); c.arc(sw.x, sw.y, sr, 0, TAU);
    c.fillStyle = near ? 'rgba(255,240,160,0.10)' : 'rgba(255,210,110,0.05)'; c.fill();
    c.strokeStyle = near ? 'rgba(255,252,205,0.92)' : 'rgba(255,220,120,0.58)';
    c.lineWidth = near ? 3 : 2;
    c.setLineDash([10, 8]); c.lineDashOffset = -G.time * 36;
    c.beginPath(); c.arc(sw.x, sw.y, sr, 0, TAU); c.stroke();
    c.setLineDash([]);
    // small sweet badge on ring top (only when tool cursor is elsewhere so brush never covers it)
    if (!G.pointerActive) {
      drawPill(c, sw.x - 26, sw.y - sr - 22, 52, 21, near ? 'GOLD' : 'SWEET', { fontSize: 10, bg: near ? 'rgba(110,70,8,0.98)' : 'rgba(24,10,7,0.96)', border: 'rgba(242,197,104,0.95)' });
    }
    c.restore();
  }

  // Polish mirror shine & ripples
  if (G.phase === 'polish' || G.phase === 'reveal') {
    drawReliefShineOverlay(c, px, py, psize, G.phase === 'reveal' ? Math.max(0.35, Math.min(1, G.revealT)) : G.polishShine, G.phase === 'reveal' ? G.spotPos : null);
    c.save();
    c.strokeStyle = 'rgba(255,246,200,0.45)'; c.lineWidth = 1.6;
    for (const r of G.polishRings) {
      c.globalAlpha = 1 - r.t / r.life;
      c.beginPath(); c.arc(px + r.x * sc, py + r.y * sc, r.r * sc, 0, TAU); c.stroke();
    }
    c.restore();
  }

  // Auto-Gild golden wave band
  if (G.autoWaveT >= 0) {
    const frac = Math.min(1, G.autoWaveT / G.autoWaveDur);
    const fx = (IN0 - 10) + frac * ((IN1 - IN0) + 30);
    const sx = px + fx * sc;
    c.save();
    plaqueOutline(c, px, py, psize, 0.085); c.clip();
    const wg = c.createLinearGradient(sx - psize * 0.16, py, sx + psize * 0.05, py);
    wg.addColorStop(0, 'rgba(255,226,110,0)'); wg.addColorStop(0.65, 'rgba(255,232,130,0.38)'); wg.addColorStop(0.86, 'rgba(255,252,220,0.85)'); wg.addColorStop(1, 'rgba(255,232,130,0)');
    c.fillStyle = wg; c.fillRect(sx - psize * 0.16, py, psize * 0.23, psize);
    c.restore();
  }

  // Flying gold flakes (curling & tumbling) and sparkles
  for (const f of G.flakes) {
    const a = 1 - Math.pow(f.t / f.life, 2);
    c.save(); c.translate(f.x, f.y); c.rotate(f.rot); c.globalAlpha = a;
    // Curling flake shape: folded quadrilateral with highlight face
    c.fillStyle = f.color;
    c.beginPath(); c.moveTo(-f.w / 2, -f.h / 2); c.lineTo(f.w / 2, -f.h / 2 * Math.cos(f.t * 7 + f.phase)); c.lineTo(f.w * 0.4, f.h / 2); c.lineTo(-f.w / 2, f.h * 0.3); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,235,0.5)'; c.fillRect(-f.w * 0.3, -f.h * 0.25, f.w * 0.45, f.h * 0.28);
    c.restore();
  }
  for (const s of G.sparks) {
    const a = 1 - s.t / s.life;
    drawSparkle(c, s.x, s.y, 4.5 * a + 1.2, a, s.color);
  }

  // Tool cursor
  if (G.screen === 'play' && G.phase !== 'reveal' && G.pointerActive && !isLogicPaused()) {
    drawToolCursor(c, G.pointerX, G.pointerY);
    // Sweet-spot badge anchored clear of brush sprite (upper-left of tip, handle goes up-right), drawn last on opaque gold-rimmed pill
    if (G.phase === 'burnish' || G.phase === 'polish') {
      const bw = 66, bh = 24;
      const bx = Math.max(px + 10, Math.min(px + psize - bw - 10, G.pointerX - bw - 40));
      const by = Math.max(py + 10, Math.min(py + psize - bh - 10, G.pointerY - bh - 34));
      drawPill(c, bx, by, bw, bh, nearSweetNow() ? 'GOLD' : 'SWEET', { fontSize: 11, bg: nearSweetNow() ? 'rgba(120,76,8,0.98)' : 'rgba(22,8,6,0.98)', border: '#f2c568' });
    }
  }
  c.restore();
}

function drawReliefShineOverlay(c, px, py, psize, shineAmt, spotPos) {
  const tmp = drawReliefShineOverlay._cv || (drawReliefShineOverlay._cv = document.createElement('canvas'));
  tmp.width = SIM; tmp.height = SIM;
  const tc = tmp.getContext('2d');
  tc.clearRect(0, 0, SIM, SIM);
  const baseA = 0.06 + shineAmt * 0.2;
  const sheen = tc.createLinearGradient(0, 0, SIM, SIM);
  sheen.addColorStop(0, `rgba(255,250,220,${baseA * 0.4})`);
  sheen.addColorStop(0.35, `rgba(255,252,230,${baseA})`);
  sheen.addColorStop(0.55, `rgba(255,240,190,${baseA * 0.5})`);
  sheen.addColorStop(1, `rgba(255,250,220,${baseA * 0.3})`);
  tc.fillStyle = sheen; tc.fillRect(0, 0, SIM, SIM);
  if (spotPos !== null && spotPos !== undefined) {
    const relX = (-0.5 + spotPos * 2.0) * SIM;
    const bg = tc.createLinearGradient(relX - 60, 0, relX + 60, SIM * 0.6);
    bg.addColorStop(0, 'rgba(255,255,240,0)'); bg.addColorStop(0.5, 'rgba(255,255,242,0.78)'); bg.addColorStop(1, 'rgba(255,255,240,0)');
    tc.fillStyle = bg; tc.fillRect(0, 0, SIM, SIM);
  }
  tc.globalCompositeOperation = 'destination-in';
  tc.drawImage(G.md.reliefAlpha, 0, 0);
  tc.globalCompositeOperation = 'source-over';
  c.drawImage(tmp, px, py, psize, psize);
}

function drawToolCursor(c, x, y) {
  c.save();
  if (G.phase === 'lay') {
    // Tweezers / paper leaf corner under finger? Show subtle snap ring around pointer
    c.strokeStyle = 'rgba(255,232,150,0.65)'; c.lineWidth = 1.6;
    c.beginPath(); c.arc(x, y, 12, 0, TAU); c.stroke();
  } else if (G.phase === 'burnish' && G.subStage === 'tamp') {
    // Suede tamping pad
    c.translate(x, y - 8); c.rotate(-0.12);
    c.beginPath(); c.ellipse(4, 14, 40, 15, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.32)'; c.fill();
    const g = c.createLinearGradient(-36, -20, 36, 22);
    g.addColorStop(0, '#e8c393'); g.addColorStop(0.55, '#c8965d'); g.addColorStop(1, '#8f5f31');
    rrPath(c, -36, -22, 72, 42, 14); c.fillStyle = g; c.fill();
    c.strokeStyle = '#6e4520'; c.lineWidth = 2; c.stroke();
    // Leather finger strap
    rrPath(c, -22, -34, 44, 18, 8); c.fillStyle = '#6b2b1b'; c.fill();
    c.strokeStyle = '#e8b855'; c.lineWidth = 1.5; rrPath(c, -20, -32, 40, 14, 7); c.stroke();
  } else if (G.phase === 'burnish' && G.subStage === 'sweep') {
    // Classic wide soft hake brush: bristle tips touch pointer (0,0), handle extends up-right
    c.translate(x, y);
    c.rotate(0.52 + Math.sin(G.brushAngle) * 0.14);
    // Local space: tip at (0,0), bristles up to y=-46, ferrule -62..-44, handle -148..-62
    c.beginPath(); c.ellipse(-8, -22, 38, 24, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.22)'; c.fill();
    // Ivory bristle body trapezoid fanning toward tip
    const bg = c.createLinearGradient(-36, 0, 36, 0);
    bg.addColorStop(0, '#cbb37f'); bg.addColorStop(0.25, '#fbf0d2'); bg.addColorStop(0.65, '#fff8e4'); bg.addColorStop(1, '#d8c28e');
    c.beginPath();
    c.moveTo(-34, -1); c.quadraticCurveTo(0, 3, 34, -1); c.lineTo(27, -46); c.lineTo(-27, -46); c.closePath();
    c.fillStyle = bg; c.fill();
    // Individual soft bristle strands
    c.lineCap = 'round';
    for (let i = 0; i < 33; i++) {
      const tt = i / 32;
      const tx0 = -27 + tt * 54, bx = -34 + tt * 68;
      c.strokeStyle = i % 3 === 0 ? 'rgba(150,118,62,0.55)' : 'rgba(255,252,236,0.75)';
      c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(tx0, -45); c.quadraticCurveTo((tx0 + bx) * 0.5, -22, bx, 0); c.stroke();
    }
    // Brass ferrule collar connecting bristles to handle
    const fg = c.createLinearGradient(-29, 0, 29, 0);
    fg.addColorStop(0, '#8d6322'); fg.addColorStop(0.35, '#f5dc9b'); fg.addColorStop(0.65, '#d9ae4e'); fg.addColorStop(1, '#75501a');
    rrPath(c, -29, -64, 58, 20, 4); c.fillStyle = fg; c.fill();
    c.strokeStyle = '#5e3f10'; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = 'rgba(110,70,15,0.45)'; c.fillRect(-28, -57, 56, 2);
    // Red lacquer handle with gold rings
    const hg = c.createLinearGradient(-10, 0, 10, 0);
    hg.addColorStop(0, '#5c0b10'); hg.addColorStop(0.45, '#d62f36'); hg.addColorStop(1, '#4b070b');
    rrPath(c, -10, -146, 20, 84, 8); c.fillStyle = hg; c.fill();
    c.strokeStyle = '#e9bd59'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-10, -74); c.lineTo(10, -74); c.moveTo(-9, -136); c.lineTo(9, -136); c.stroke();
  } else if (G.phase === 'polish') {
    // Agate burnisher: agate tip touches pointer, handle angled up-right
    c.translate(x, y); c.rotate(-0.68);
    const hg = c.createLinearGradient(-10, 0, 10, 0);
    hg.addColorStop(0, '#3a1b12'); hg.addColorStop(0.45, '#7c3b26'); hg.addColorStop(1, '#210d08');
    rrPath(c, -11, -128, 22, 104, 9); c.fillStyle = hg; c.fill();
    c.strokeStyle = '#d8ab4c'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = goldFill(c, -14, 0, 14, 0); rrPath(c, -14, -30, 28, 14, 4); c.fill();
    const ag = c.createRadialGradient(-6, -10, 2, 0, -8, 20);
    ag.addColorStop(0, '#ffe4cc'); ag.addColorStop(0.35, '#e5855a'); ag.addColorStop(0.75, '#9a3c28'); ag.addColorStop(1, '#511912');
    c.beginPath(); c.ellipse(0, -8, 17, 16, 0, 0, TAU); c.fillStyle = ag; c.fill();
    c.strokeStyle = 'rgba(255,240,215,0.7)'; c.lineWidth = 1.4; c.beginPath(); c.arc(-3, -10, 8, -2.4, 0.6); c.stroke();
  }
  c.restore();
}

// ---------------- HUD, Menu & Screens ----------------
function stageTitleText() {
  if (G.phase === 'lay') return '1 · LAY LEAF';
  if (G.phase === 'burnish') return G.subStage === 'tamp' ? '2 · PRESS FOIL' : '2 · SWEEP GOLD';
  if (G.phase === 'polish') return '3 · AGATE POLISH';
  return 'REVEAL';
}

function hintText() {
  if (G.phase === 'lay') return 'Tap or drag across glowing relief squares to lay foil';
  if (G.phase === 'burnish') return G.subStage === 'tamp' ? 'Drag the suede pad over foil to press out bubbles' : 'Sweep the soft brush to clear loose gold off red channels';
  if (G.phase === 'polish') return 'Circle the agate burnisher over gold to raise Mirror Shine';
  return 'Spotlight reveal · Mirror-gilded lacquer masterpiece';
}

function drawHUD(c) {
  const rects = hudRects();
  const rp = rects.find((r) => r.id === 'stagePill');
  const rb = rects.find((r) => r.id === 'progressBar');
  const rh = rects.find((r) => r.id === 'hintLine');
  const rl = rects.find((r) => r.id === 'paletteLabel');
  let pct = 0;
  if (G.phase === 'lay') pct = Math.min(100, (G.laidCoverage / 0.985) * 100);
  else if (G.phase === 'burnish') pct = G.subStage === 'tamp' ? Math.min(100, (G.tampAvg / 0.97) * 100) : G.sweepClean * 100;
  else if (G.phase === 'polish') pct = G.polishShine * 100;
  else pct = 100;

  if (rp) {
    let txt = G.phase === 'reveal' ? `${G.motif.name} · Complete!` : `${stageTitleText()}   ${Math.round(pct)}%`;
    if (G.combo >= 2 && G.phase !== 'reveal') txt += `  ×${G.combo}`;
    drawPill(c, rp.x, rp.y, rp.w, rp.h, txt, { fontSize: L.isPortrait ? 14 : 15 });
  }
  if (rb) {
    rrPath(c, rb.x, rb.y, rb.w, rb.h, rb.h / 2);
    c.fillStyle = 'rgba(28,12,9,0.9)'; c.fill();
    c.strokeStyle = 'rgba(232,184,88,0.45)'; c.lineWidth = 1.2; c.stroke();
    const fw = Math.max(0, (rb.w - 4) * (pct / 100));
    if (fw > 2) {
      rrPath(c, rb.x + 2, rb.y + 2, fw, rb.h - 4, (rb.h - 4) / 2);
      c.fillStyle = goldFill(c, rb.x, rb.y, rb.x, rb.y + rb.h); c.fill();
    }
  }
  if (rh) {
    c.font = '600 12.5px system-ui, -apple-system, sans-serif';
    c.fillStyle = '#f2d6a2'; c.textAlign = 'center'; c.textBaseline = 'middle';
    fitFont(c, hintText(), rh.w - 8, 12.5, 600);
    c.fillText(hintText(), rh.x + rh.w / 2, rh.y + rh.h / 2);
  }
  if (rl) {
    const txt = `${METALS[G.metal].name}   ·   Coins ${G.coins}`;
    c.font = '700 14px system-ui, sans-serif'; c.fillStyle = '#f6d88e';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(txt, rl.x + rl.w / 2, rl.y + rl.h / 2);
  }

  // Coins pill next to pause button on landscape / portrait center-top
  c.save();
  if (!L.isPortrait) {
    const cw = 112, cx = L.safeL + 64, cy = 10;
    // only draw if doesn't collide stagePill
    if (rp && cx + cw < rp.x - 8) {
      drawPill(c, cx, cy, cw, 44, String(G.coins), { fontSize: 15 });
      drawCoinIcon(c, cx + 20, cy + 22, 11);
    }
  }
  c.restore();
  // Draw order number small text inside top-left plaque margin? Show motif name on plaque frame bottom fillet (subtle)
  for (const b of computeButtons()) drawButton(c, b);
}

function drawPlay(c) {
  c.drawImage(buildBackground(), 0, 0, VW, VH);
  if (G.phase === 'reveal') {
    // Dark velvet reveal atmosphere — dim workshop around plaque, spotlight pool on plaque
    c.save();
    c.fillStyle = 'rgba(22,5,10,0.72)'; c.fillRect(0, 0, VW, VH);
    const sg = c.createRadialGradient(L.pcx, L.pcy, L.psize * 0.2, L.pcx, L.pcy, L.psize * 0.95);
    sg.addColorStop(0, 'rgba(120,24,28,0.18)'); sg.addColorStop(0.65, 'rgba(255,196,90,0.12)'); sg.addColorStop(1, 'rgba(255,196,90,0)');
    c.fillStyle = sg; c.fillRect(0, 0, VW, VH);
    c.restore();
  } else {
    // Deep burgundy velvet work pad under plaque
    const padW = L.psize * 1.1, padH = L.psize * 1.08;
    const mx = L.pcx - padW / 2, my = L.pcy - padH / 2 + 4;
    c.save();
    rrPath(c, mx, my, padW, padH, 26);
    c.fillStyle = 'rgba(66,10,22,0.85)'; c.fill();
    c.strokeStyle = 'rgba(232,184,92,0.42)'; c.lineWidth = 1.6; c.stroke();
    c.restore();
  }

  drawLivePlaque(c);

  // Reveal stars ribbon & title on plaque top
  if (G.phase === 'reveal') {
    const starsY = L.py + 44;
    // Velvet ribbon behind stars
    const bw = 230, bx = L.pcx - bw / 2;
    c.save();
    rrPath(c, bx, starsY - 28, bw, 56, 26);
    c.fillStyle = 'rgba(32,10,12,0.86)'; c.fill();
    c.strokeStyle = 'rgba(247,206,108,0.85)'; c.lineWidth = 2; c.stroke();
    c.restore();
    for (let i = 0; i < 3; i++) {
      const sx = L.pcx + (i - 1) * 68, sy = starsY + (i === 1 ? -4 : 4);
      const shown = i < G.starsShown;
      const pop = shown ? Math.min(1, 1 + 0.25 * Math.sin(G.revealT * 9)) : 1;
      c.save(); c.translate(sx, sy); c.scale(pop * (shown ? 1.12 : 1), pop * (shown ? 1.12 : 1));
      starPath(c, 0, 0, 23, 0.48);
      if (shown) {
        c.shadowColor = 'rgba(255,210,90,0.8)'; c.shadowBlur = 14;
        c.fillStyle = goldFill(c, -20, -20, 20, 20); c.fill();
        c.shadowBlur = 0; c.strokeStyle = '#fff4c4'; c.lineWidth = 1.5; c.stroke();
      } else {
        c.fillStyle = 'rgba(110,70,40,0.35)'; c.fill();
        c.strokeStyle = 'rgba(235,190,105,0.4)'; c.lineWidth = 1.4; c.stroke();
      }
      c.restore();
    }
    // Engraved motif name plate on bottom lacquer bevel of plaque
    drawPill(c, L.pcx - 150, L.py + L.psize - 35, 300, 28, `${G.motif.name} · ${METALS[G.metal].name}`, { fontSize: 14, bg: 'rgba(38,10,10,0.9)' });
  }

  drawHUD(c);
  drawToast(c);
}

function drawToast(c) {
  if (!G.toast || G.toastT <= 0) return;
  const w = Math.min(L.safeW - 32, 380), h = 32;
  const x = L.safeCX - w / 2;
  const y = G.screen === 'play' ? (L.py + L.psize * 0.5 - h / 2) : (VH - 108);
  c.save();
  c.globalAlpha = Math.min(1, G.toastT * 2);
  rrPath(c, x, y, w, h, 16); c.fillStyle = 'rgba(32,14,10,0.92)'; c.fill();
  c.strokeStyle = 'rgba(247,206,108,0.85)'; c.lineWidth = 1.5; c.stroke();
  fitFont(c, G.toast, w - 20, 14, 800);
  c.fillStyle = '#ffe8a8'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(G.toast, x + w / 2, y + h / 2 + 0.5);
  c.restore();
}

function drawMenu(c) {
  c.drawImage(buildBackground(), 0, 0, VW, VH);
  const serif = 'Georgia, "Times New Roman", serif';
  if (!L.isPortrait) {
    const size = Math.floor(Math.min(VH * 0.6, L.safeW * 0.4));
    const cx = L.safeL + L.safeW * 0.25, cy = VH * 0.535;
    const spot = (G.time * 0.22) % 1.5;
    // Velvet mat under hero
    rrPath(c, cx - size * 0.55, cy - size * 0.53, size * 1.1, size * 1.06, 24);
    c.fillStyle = 'rgba(64,10,20,0.85)'; c.fill();
    c.strokeStyle = 'rgba(232,184,92,0.5)'; c.lineWidth = 1.6; c.stroke();
    drawArtPlaque(c, G.menuMotif, G.menuMetal, cx - size / 2, cy - size / 2, size, { halfGilded: true, spotPos: spot });

    // Label under hero plaque
    drawPill(c, cx - 150, cy + size / 2 + 14, 300, 28, `${MOTIFS[G.menuMotif].name} · Half-Gilded`, { fontSize: 13 });

    // Floating decorative gold flakes near plaque
    for (let i = 0; i < 8; i++) {
      const a = G.time * 0.6 + i * 1.7;
      const fx = cx + Math.cos(a) * (size * 0.58), fy = cy + Math.sin(a * 1.3) * (size * 0.52);
      drawSparkle(c, fx, fy, 5 + (i % 3), 0.55 + 0.35 * Math.sin(G.time * 2 + i), '#ffe484');
    }

    // Right title & buttons inside safe zone
    const rx = L.safeCX + 18, rw = L.safeR - 16 - rx;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    fitFont(c, 'LACQUER & GOLD LEAF', rw, 15, 800);
    c.fillStyle = '#f0c874'; c.fillText('LACQUER & GOLD LEAF', rx, VH * 0.19);

    fitFont(c, 'Gilded Foil', rw, 50, 900, serif);
    c.fillStyle = goldFill(c, rx, VH * 0.21, rx + rw, VH * 0.28);
    c.fillText('Gilded Foil', rx, VH * 0.26);
    fitFont(c, 'Atelier', rw, 50, 900, serif);
    c.fillStyle = goldFill(c, rx, VH * 0.28, rx + rw, VH * 0.35);
    c.fillText('Atelier', rx, VH * 0.33);

    c.font = 'italic 700 20px Georgia, serif'; c.fillStyle = '#ffe6ad';
    c.fillText('Lay. Sweep. Shine.', rx + 2, VH * 0.38);

    // Stats line (stars & coins)
    drawCoinIcon(c, rx + 10, VH * 0.412, 10);
    c.font = '700 14px system-ui, sans-serif'; c.fillStyle = '#f2d49a'; c.textBaseline = 'middle'; c.textAlign = 'left';
    c.fillText(`${G.coins} Coins   ·   ${totalStars()} / 36 Stars`, rx + 26, VH * 0.412);
    c.textBaseline = 'alphabetic';
  } else {
    const serifS = 'Georgia, "Times New Roman", serif';
    c.textAlign = 'center';
    fitFont(c, 'Gilded Foil', VW - 36, 40, 900, serifS);
    c.fillStyle = goldFill(c, 20, 60, VW - 20, 110);
    c.fillText('Gilded Foil', VW / 2, 96);
    fitFont(c, 'Atelier', VW - 36, 40, 900, serifS);
    c.fillText('Atelier', VW / 2, 138);
    c.font = 'italic 700 18px Georgia, serif'; c.fillStyle = '#ffe2a3';
    c.fillText('Lay. Sweep. Shine.', VW / 2, 168);

    const size = L.psize;
    drawArtPlaque(c, G.menuMotif, G.menuMetal, VW / 2 - size / 2, L.pcy - size / 2, size, { halfGilded: true, spotPos: (G.time * 0.2) % 1.5 });
    drawPill(c, VW / 2 - 130, L.pcy + size / 2 - 35, 260, 24, `${MOTIFS[G.menuMotif].name} · ${G.coins} Coins`, { fontSize: 12 });
  }
  for (const b of computeButtons()) drawButton(c, b);
}

function getThumbCanvas(idx, metal, locked) {
  const key = idx + ':' + metal + ':' + (locked ? '1' : '0');
  if (thumbCache.has(key)) return thumbCache.get(key);
  const S = 220, cv = document.createElement('canvas'); cv.width = S; cv.height = S;
  const cc = cv.getContext('2d');
  drawArtPlaque(cc, idx, metal, 8, 8, S - 16, { halfGilded: false, spotPos: null });
  if (locked) {
    cc.globalCompositeOperation = 'source-atop';
    cc.fillStyle = 'rgba(40,10,10,0.58)'; cc.fillRect(0, 0, S, S);
  }
  thumbCache.set(key, cv);
  return cv;
}

function drawGridScreen(c, isGallery) {
  c.drawImage(buildBackground(), 0, 0, VW, VH);
  const title = isGallery ? `Gilded Gallery · ${G.screen === 'gallery' ? SAVE.unlocked.filter(Boolean).length : 0}/12` : 'Cozy Gild · Choose Any Motif';
  const tx = L.safeL + 112, tw = (L.safeR - 122) - tx;
  drawPill(c, tx, 12, Math.max(80, tw), 44, title, { fontSize: 17 });

  const btns = computeButtons();
  for (const b of btns) {
    if (b.kind !== 'galleryCard' && b.kind !== 'cozyCard') continue;
    const i = b.cardIdx, locked = b.locked;
    // Velvet display card
    c.save();
    rrPath(c, b.x, b.y, b.w, b.h, 12);
    c.fillStyle = locked ? 'rgba(38,18,22,0.94)' : 'rgba(66,16,34,0.96)'; c.fill();
    c.strokeStyle = locked ? 'rgba(190,140,90,0.3)' : 'rgba(240,194,102,0.75)'; c.lineWidth = locked ? 1.2 : 1.8; c.stroke();
    const textH = Math.min(38, b.h * 0.24);
    const ts = Math.max(24, Math.min(b.w - 10, b.h - textH - 12));
    const thumb = getThumbCanvas(i, isGallery && !locked ? (SAVE.plaqueMetal[i] || 0) : (i % 3), locked);
    c.drawImage(thumb, b.x + (b.w - ts) / 2, b.y + 4, ts, ts);
    fitFont(c, MOTIFS[i].name, b.w - 10, b.w > 110 ? 12.5 : 11, 800);
    c.fillStyle = locked ? '#b99a86' : '#ffe7ae'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(MOTIFS[i].name, b.x + b.w / 2, b.y + b.h - textH / 2 - 1);
    if (locked) {
      // Lock badge
      c.fillStyle = 'rgba(20,10,10,0.72)'; c.beginPath(); c.arc(b.x + b.w / 2, b.y + 4 + ts / 2, 16, 0, TAU); c.fill();
      c.fillStyle = '#e5b96b'; rrPath(c, b.x + b.w / 2 - 6, b.y + 4 + ts / 2 - 2, 12, 10, 2); c.fill();
      c.strokeStyle = '#e5b96b'; c.lineWidth = 2.4; c.beginPath(); c.arc(b.x + b.w / 2, b.y + 4 + ts / 2 - 3, 4.5, Math.PI, 0); c.stroke();
    } else if (isGallery) {
      for (let s = 0; s < 3; s++) {
        starPath(c, b.x + b.w / 2 + (s - 1) * 18, b.y + b.h - textH - 2, 6.5, 0.46);
        c.fillStyle = s < SAVE.orderStars[i] ? '#ffd75e' : 'rgba(120,80,50,0.4)'; c.fill();
      }
    }
    c.restore();
  }

  // Top-bar buttons (Back, Music, SFX) — always draw non-card, non-detail-modal controls
  for (const b of btns) {
    if (b.kind !== 'galleryCard' && b.kind !== 'cozyCard' && b.id.indexOf('gMetal') !== 0 && b.id !== 'galleryReplayBtn' && b.id !== 'galleryCloseBtn') drawButton(c, b);
  }

  if (isGallery && G.galleryDetail >= 0) {
    c.save();
    c.fillStyle = 'rgba(18,5,10,0.84)'; c.fillRect(0, 0, VW, VH);
    const size = Math.min(VW - 64, L.isPortrait ? 290 : Math.min(330, VH * 0.46));
    const by = L.isPortrait ? VH - 196 : VH - 158;
    const topSpace = 76, bottomLimit = by - 54;
    const avail = bottomLimit - topSpace;
    const sz = Math.min(size, avail);
    const cy = topSpace + avail / 2;
    drawArtPlaque(c, G.galleryDetail, G.galleryPreviewMetal, VW / 2 - sz / 2, cy - sz / 2, sz, { spotPos: (G.time * 0.35) % 1.6 });
    fitFont(c, MOTIFS[G.galleryDetail].name, Math.min(480, VW - 40), 24, 900, 'Georgia, serif');
    c.fillStyle = '#ffe4a3'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(MOTIFS[G.galleryDetail].name, VW / 2, Math.max(64, cy - sz / 2 - 24));
    c.restore();
    for (const b of btns) if (b.id.indexOf('gMetal') === 0 || b.id === 'galleryReplayBtn' || b.id === 'galleryCloseBtn') drawButton(c, b);
  }
}

function drawPauseOverlays(c) {
  if (G.blurPaused || G.userPaused) {
    c.save();
    c.fillStyle = 'rgba(18,7,6,0.76)'; c.fillRect(0, 0, VW, VH);
    const pw = Math.min(340, VW - 32), ph = 356, px = (VW - pw) / 2, py = Math.max(24, (VH - ph) / 2);
    rrPath(c, px, py, pw, ph, 22); c.fillStyle = 'rgba(58,22,15,0.98)'; c.fill();
    c.strokeStyle = '#f3ca67'; c.lineWidth = 2.2; c.stroke();
    fitFont(c, 'Paused — Tap to Continue', pw - 28, 21, 900);
    c.fillStyle = '#ffe6ad'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Paused — Tap to Continue', VW / 2, py + 38);
    c.restore();
    for (const b of computeButtons()) drawButton(c, b);
    return;
  }
  if (G.gmPaused || G.adPauseCount > 0) {
    c.save();
    c.fillStyle = 'rgba(18,7,6,0.55)'; c.fillRect(0, 0, VW, VH);
    drawPill(c, L.safeCX - 120, VH / 2 - 20, 240, 40, 'Paused', { fontSize: 18 });
    c.restore();
  }
}

function render() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  computeLayout();
  if (G.screen === 'menu') { ctx.drawImage(buildBackground(), 0, 0, VW, VH); drawMenu(ctx); }
  else if (G.screen === 'play') drawPlay(ctx);
  else if (G.screen === 'gallery') drawGridScreen(ctx, true);
  else if (G.screen === 'cozy') drawGridScreen(ctx, false);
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

function nearSweetNow() {
  const ps = L.screenToSim(G.pointerX, G.pointerY);
  return Math.hypot(ps.x - G.sweetX, ps.y - G.sweetY) <= 62;
}

// Fold & Snip Atelier — Artwork, D8 Papercut Geometry & Procedural Motifs
'use strict';

const SHEET = 900;
const SHEET_C = 450;
const PAPER_R = 408;
const WEDGE_HALF_DEG = 22.5;
const SERIF_FONT = 'Georgia, "Times New Roman", serif';
const SANS_FONT = '"Trebuchet MS", "Segoe UI", system-ui, -apple-system, sans-serif';

const PAPER_SHADES = [
  { name: 'Vermilion', light: '#eb2633', mid: '#d9202e', deep: '#a8111d', rim: '#ff8a7a', confetti: ['#ef3340', '#d9202e', '#ff5c57', '#b81424'] },
  { name: 'Crimson Rose', light: '#f04d72', mid: '#d0214d', deep: '#991136', rim: '#ff9bb5', confetti: ['#e83260', '#c91d49', '#ff6d8d', '#a31338'] },
  { name: 'Festive Gold-Red', light: '#f2482e', mid: '#d42c1e', deep: '#9c1a10', rim: '#ffd27a', confetti: ['#e83824', '#f6c453', '#cf2418', '#ff7b4f'] }
];

const MOTIFS = [
  { name: 'Plum Blossom Rosette', sub: 'Winter blossom petals', scallopN: 8, scallopAmp: 9, seed: 11 },
  { name: 'Lucky Goat Crown', sub: '2027 Year of the Goat', scallopN: 16, scallopAmp: 7, seed: 23 },
  { name: 'Koi Ripple Ring', sub: 'Flowing scales & waves', scallopN: 16, scallopAmp: 6, seed: 37 },
  { name: 'Snow Lace Crystal', sub: 'Delicate winter crystal', scallopN: 8, scallopAmp: 12, seed: 41 },
  { name: 'Butterfly Garden', sub: 'Spring wings & eye-spots', scallopN: 8, scallopAmp: 14, seed: 53 },
  { name: 'Palace Lantern Star', sub: 'Octagonal festival lantern', scallopN: 8, scallopAmp: 10, seed: 67 },
  { name: 'Peony Cloud Bloom', sub: 'Ruffled auspicious clouds', scallopN: 16, scallopAmp: 10, seed: 71 },
  { name: 'Phoenix Feather Fan', sub: 'Radiating feather barbs', scallopN: 16, scallopAmp: 8, seed: 83 },
  { name: 'Ginkgo Autumn Ring', sub: 'Golden fan leaves', scallopN: 16, scallopAmp: 9, seed: 97 },
  { name: 'Sweetheart Lace', sub: 'Valentine ribbon hearts', scallopN: 8, scallopAmp: 9, seed: 103 },
  { name: 'Bamboo & Cicada Ring', sub: 'Bamboo joints & leaves', scallopN: 8, scallopAmp: 7, seed: 109 },
  { name: 'Grand Festival Mandala', sub: 'Finale celebration lace', scallopN: 16, scallopAmp: 11, seed: 127 }
];

function TAU() { return Math.PI * 2; }
function deg2rad(d) { return (d * Math.PI) / 180; }
function pol(r, deg) { const a = deg2rad(deg); return [r * Math.cos(a), r * Math.sin(a)]; }

function arcPts(r, a0, a1, n, waveAmp, waveFreq, phase) {
  const pts = [];
  for (let i = 0; i <= (n || 20); i++) {
    const t = i / (n || 20);
    const rr = r + (waveAmp ? waveAmp * Math.sin((phase || 0) + t * (waveFreq || 1) * Math.PI * 2) : 0);
    pts.push(pol(rr, a0 + (a1 - a0) * t));
  }
  return pts;
}

function quadPts(p0, p1, p2, n) {
  const pts = [];
  for (let i = 0; i <= (n || 20); i++) {
    const t = i / (n || 20), u = 1 - t;
    pts.push([
      u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
      u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]
    ]);
  }
  return pts;
}

function smoothPts(ctrl, nPer) {
  // Bounded quadratic Bezier midpoint spline (never overshoots convex hull of ctrl)
  const out = [], m = ctrl.length, seg = nPer || 10;
  if (m < 2) return ctrl.slice();
  out.push([ctrl[0][0], ctrl[0][1]]);
  for (let i = 1; i < m - 1; i++) {
    const p0 = ctrl[i - 1], p1 = ctrl[i], p2 = ctrl[i + 1];
    const start = i === 1 ? [p0[0], p0[1]] : [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
    const end = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
    if (i === 1) out.length = 0, out.push(start);
    for (let j = 0; j <= seg; j++) {
      const t = j / seg, u = 1 - t;
      out.push([u * u * start[0] + 2 * u * t * p1[0] + t * t * end[0], u * u * start[1] + 2 * u * t * p1[1] + t * t * end[1]]);
    }
  }
  const lastMid = [(ctrl[m - 2][0] + ctrl[m - 1][0]) / 2, (ctrl[m - 2][1] + ctrl[m - 1][1]) / 2];
  // Final leg from lastMid to ctrl[m-1] with control ctrl[m-2]
  out.push(lastMid);
  for (let j = 1; j <= seg; j++) {
    const t = j / seg, u = 1 - t;
    out.push([u * u * lastMid[0] + 2 * u * t * ctrl[m - 2][0] + t * t * ctrl[m - 1][0], u * u * lastMid[1] + 2 * u * t * ctrl[m - 2][1] + t * t * ctrl[m - 1][1]]);
  }
  return out;
}

// Petal outline open at inner base (never closes loop -> leaves petal island attached to hub)
function petalOutline(rIn, rOut, halfAng, tipBow) {
  const left = smoothPts([pol(rIn, -halfAng * 0.55), pol(rIn + (rOut - rIn) * 0.46, -halfAng), pol(rIn + (rOut - rIn) * 0.76, -halfAng * 0.62), pol(rOut, tipBow || 0)], 8);
  const right = smoothPts([pol(rOut, tipBow || 0), pol(rIn + (rOut - rIn) * 0.76, halfAng * 0.62), pol(rIn + (rOut - rIn) * 0.46, halfAng), pol(rIn, halfAng * 0.55)], 8);
  return left.concat(right.slice(1));
}

// Heart curve pointing outward along angle centerDeg; gap left at inner stem so heart stays connected
function heartCurve(cR, cDeg, size, rotDeg) {
  const raw = [];
  for (let i = 0; i <= 40; i++) {
    const t = -Math.PI * 0.6 + (Math.PI * 1.2 * i) / 40;
    const hx = 16 * Math.pow(Math.sin(t), 3) * 1.1;
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    raw.push([-hy, hx]); // outward along +X, lateral along +Y
  }
  let minY = 1e9, maxY = -1e9;
  for (const p of raw) { minY = Math.min(minY, p[0]); maxY = Math.max(maxY, p[0]); }
  const midY = (minY + maxY) / 2, k = size / 16, base = pol(cR, cDeg), rot = deg2rad(rotDeg || 0);
  return raw.map((p) => {
    const ox = (p[0] - midY) * k * 1.15, oy = p[1] * k;
    return [base[0] + ox * Math.cos(rot) - oy * Math.sin(rot), base[1] + ox * Math.sin(rot) + oy * Math.cos(rot)];
  });
}

function spiralPts(r0, r1, a0, a1, n) {
  const pts = [];
  for (let i = 0; i <= (n || 28); i++) {
    const t = i / (n || 28);
    pts.push(pol(r0 + (r1 - r0) * t, a0 + (a1 - a0) * Math.pow(t, 0.85)));
  }
  return pts;
}

// Bisector-symmetric curve helpers (angle 0 = wedge bisector)
function symArc(r, halfDeg, amp, cycles, n, w) {
  const pts = [];
  const steps = n || 28;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rr = r + (amp ? amp * Math.cos((t - 0.5) * Math.PI * 2 * (cycles || 2)) : 0);
    pts.push(pol(rr, -halfDeg + 2 * halfDeg * t));
  }
  return { pts, w: w || 14 };
}
function symChevron(rOut, halfDeg, rIn, w) {
  const pts = [];
  const n = 10;
  const a = pol(rIn, -halfDeg), b = pol(rOut, 0), c = pol(rIn, halfDeg);
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    // slight curve via quadratic rounding handled by smoothPts-like lerp
    pts.push([u * u * a[0] + 2 * u * t * (a[0] * 0.3 + b[0] * 0.7) + t * t * b[0], u * u * a[1] + 2 * u * t * (a[1] * 0.3 + b[1] * 0.7) + t * t * b[1]]);
  }
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts.push([u * u * b[0] + 2 * u * t * (b[0] * 0.7 + c[0] * 0.3) + t * t * c[0], u * u * b[1] + 2 * u * t * (b[1] * 0.7 + c[1] * 0.3) + t * t * c[1]]);
  }
  return { pts, w: w || 14 };
}
function symScallop(rBase, halfDeg, lobes, amp, w) {
  const pts = [];
  const steps = lobes * 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0..1 over [-halfDeg, +halfDeg]; abs cos for rounded outward scallops symmetric
    const phase = (t - 0.5) * Math.PI * 2 * lobes;
    const rr = rBase + amp * Math.abs(Math.cos(phase * 0.5 * (cyclesFix(lobes)))) ;
    pts.push(pol(rr, -halfDeg + 2 * halfDeg * t));
  }
  return { pts, w: w || 14 };
}
function cyclesFix(l) { return l % 2 === 1 ? 1 : 1; }

// Even-cosine scallop with integer symmetry: cos((t-0.5)*PI*m) where m integer -> symmetric always
function symWave(rBase, halfDeg, mLobes, amp, w) {
  const pts = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const rr = rBase + amp * Math.cos((t - 0.5) * Math.PI * mLobes);
    pts.push(pol(rr, -halfDeg + 2 * halfDeg * t));
  }
  return { pts, w: w || 14 };
}

function petalLoopSymmetric(rIn, rOut, halfDeg, w) {
  // Symmetric open-at-base petal outline built directly in symmetric pairs
  const innerL = pol(rIn, -halfDeg * 0.5), outerTip = pol(rOut, 0), innerR = pol(rIn, halfDeg * 0.5);
  const left = smoothPts([innerL, pol(rIn + (rOut - rIn) * 0.5, -halfDeg), pol(rIn + (rOut - rIn) * 0.8, -halfDeg * 0.55), outerTip], 8);
  const right = left.slice(1, -1).reverse().map((p) => [p[0], -p[1]]);
  return { pts: left.concat(right), w: w || 14 };
}

function buildMotifData(index) {
  const S = [], P = [];
  const add = (pts, w) => { S.push({ pts, w: w || 14 }); };
  const addSym = (s) => S.push(s);
  const hole = (r, deg, rad) => { const p = pol(r, deg); P.push({ x: p[0], y: p[1], rad: rad || 9 }); };
  const safeA = (r, w) => {
    const need = (w + 15) / 2, s = Math.min(0.95, need / r);
    return Math.max(5, 22.5 - (2 * Math.asin(s) * 180 / Math.PI) / 2 - 0.6);
  };

  switch (index) {
    case 0: // 1 Plum Blossom Rosette — 8 outer petals + inner blossom ring
      addSym(petalLoopSymmetric(78, 118, 12, 13));
      addSym(symArc(146, safeA(146, 16), 0, 1, 24, 15));
      addSym(petalLoopSymmetric(174, 268, 15, 15));
      addSym(symArc(296, safeA(296, 15), 4, 2, 28, 14));
      addSym(petalLoopSymmetric(314, 362, 10, 12));
      addSym(symArc(206, 6.5, 2, 1, 14, 10)); // stamen inner petal arc inside big petal lane
      hole(58, 0, 9); hole(146, 0, 9); hole(222, 0, 10); hole(296, -9, 8); hole(296, 9, 8); hole(342, 0, 7);
      break;
    case 1: // 2 Lucky Goat Crown — horn curls & star points (symmetric chevrons & arcs)
      addSym(symArc(78, safeA(78, 13), 3, 1, 22, 13));
      addSym(symWave(132, 17, 4, 9, 13)); // ram-horn double curl wave
      addSym(symChevron(206, 17.5, 166, 15)); // horn crown chevron
      addSym(symArc(244, safeA(244, 15), 5, 2, 26, 14));
      addSym(symChevron(352, 16, 292, 16)); // royal star point crown
      addSym(symArc(366, 7, 0, 1, 12, 11));
      hole(56, 0, 8); hole(150, 0, 10); hole(226, 0, 9); hole(272, 0, 8); hole(330, -11, 6); hole(330, 11, 6);
      break;
    case 2: // 3 Koi Ripple Ring — symmetric ripple waves (bold open water channels)
      addSym(symWave(84, 14, 3, 5, 14));
      addSym(symWave(134, 16, 4, 6, 16));
      addSym(symChevron(206, 17, 164, 17)); // fish-fin V scales
      addSym(symWave(246, safeA(246, 18), 3, 7, 18));
      addSym(symWave(298, safeA(298, 18), 4, 7, 17));
      addSym(symArc(350, safeA(350, 15), 4, 2, 26, 15));
      hole(62, 0, 9); hole(108, -12, 7); hole(108, 12, 7); hole(164, 0, 10); hole(222, 0, 9); hole(324, 0, 8);
      break;
    case 3: // 4 Snow Lace Crystal — crisp geometric diamond lattice
      addSym(symChevron(110, 12, 72, 14));
      addSym(symArc(138, safeA(138, 14), 0, 1, 20, 14));
      addSym(symChevron(214, 18, 164, 17)); // big star facet
      addSym(symChevron(272, 17, 234, 15)); // nested star facet
      addSym(symArc(316, safeA(316, 15), 0, 1, 22, 14));
      addSym(symChevron(366, 15, 336, 14)); // outer ice points
      hole(64, 0, 8); hole(164, 0, 10); hole(224, 0, 10); hole(292, 0, 9); hole(348, -10, 6); hole(348, 10, 6);
      break;
    case 4: // 5 Butterfly Garden — wing arches + eye holes
      addSym(symArc(76, safeA(76, 13), 0, 1, 20, 13));
      addSym(petalLoopSymmetric(108, 212, 16, 16)); // upper butterfly wings outline open at base
      addSym(symArc(236, 14, 4, 1, 18, 14)); // inner wing bridge arch
      addSym(petalLoopSymmetric(258, 346, 14, 15)); // lower wing scallop petals
      addSym(symWave(366, 14, 4, 5, 12)); // outer wing trim wave
      hole(56, 0, 8); hole(158, 0, 12); hole(186, -11, 7); hole(186, 11, 7); hole(302, 0, 11); hole(348, -13, 5); hole(348, 13, 5);
      break;
    case 5: // 6 Palace Lantern Star — octagonal lantern facets
      addSym(symChevron(112, 16, 76, 14));
      addSym(symArc(140, safeA(140, 14), 0, 1, 20, 14));
      addSym(petalLoopSymmetric(164, 236, 15, 15)); // lantern panel frame
      addSym(symChevron(266, 17, 244, 13));
      addSym(symWave(308, safeA(308, 15), 4, 6, 14));
      addSym(symChevron(366, 14, 338, 13)); // tassel notches
      hole(60, 0, 8); hole(140, 0, 8); hole(200, 0, 10); hole(280, 0, 8); hole(330, 0, 7); hole(354, -11, 5); hole(354, 11, 5);
      break;
    case 6: // 7 Peony Cloud Bloom — lush ruffled cloud rings (wide channels, fat bridges)
      addSym(symWave(78, 15, 4, 4, 16));
      addSym(symWave(134, 17, 6, 7, 19));
      addSym(symWave(198, 18, 6, 8, 20));
      addSym(symWave(264, safeA(264, 20), 8, 8, 19));
      addSym(symWave(330, safeA(330, 18), 6, 7, 17));
      hole(52, 0, 8); hole(106, -11, 7); hole(106, 11, 7); hole(166, 0, 10); hole(232, 0, 10); hole(298, 0, 9); hole(356, 0, 7);
      break;
    case 7: // 8 Phoenix Feather Fan — symmetric V-feather chevrons + shaft slots
      addSym(symArc(78, safeA(78, 13), 0, 1, 20, 13));
      addSym(symChevron(150, 16, 112, 15)); // inner feather V barbs
      addSym(symChevron(222, 18, 168, 16)); // mid feather V barbs
      addSym(symChevron(296, 18, 242, 16)); // outer feather V barbs
      addSym(symArc(326, safeA(326, 14), 3, 1, 20, 14)); // eye-spot arc ring
      addSym(symWave(364, 14, 8, 4, 12)); // tail fringe
      hole(58, 0, 8); hole(140, 0, 8); hole(210, 0, 8); hole(282, 0, 8); hole(328, 0, 9); hole(350, -12, 5); hole(350, 12, 5);
      break;
    case 8: // 9 Ginkgo Autumn Ring — fan lobes & symmetric vein chevrons
      addSym(symArc(76, safeA(76, 13), 0, 1, 20, 13));
      addSym(symChevron(162, 17, 112, 16)); // fan vein chevron 1
      addSym(symChevron(232, 18, 182, 16)); // fan vein chevron 2
      addSym(symWave(276, safeA(276, 15), 5, 8, 15)); // ginkgo fan lobes
      addSym(symArc(330, safeA(330, 15), 0, 1, 22, 14));
      addSym(symWave(366, 15, 8, 4, 12)); // lobed fan rim trim
      hole(58, 0, 8); hole(134, 0, 8); hole(166, -12, 6); hole(166, 12, 6); hole(306, 0, 9); hole(348, 0, 8);
      break;
    case 9: // 10 Sweetheart Lace — Valentine hearts & ribbon arches
      addSym(symArc(68, safeA(68, 13), 0, 1, 18, 13));
      S.push({ pts: heartCurve(138, 0, 34, 0), w: 14 }); // symmetric heart centered on bisector
      addSym(symChevron(220, 17, 184, 15)); // ribbon bow chevron
      S.push({ pts: heartCurve(288, 0, 27, 0), w: 13 }); // outer symmetric heart
      addSym(symWave(344, safeA(344, 14), 4, 5, 14));
      hole(50, -10, 6); hole(50, 10, 6); hole(136, 0, 8); hole(238, 0, 9); hole(312, 0, 8); hole(364, 0, 6);
      break;
    case 10: // 11 Bamboo & Cicada Ring — segmented bamboo rings + symmetric leaf chevrons
      addSym(symArc(78, safeA(78, 14), 0, 1, 18, 14));
      addSym(symArc(124, safeA(124, 14), 0, 1, 18, 14)); // bamboo joint bar 1
      addSym(symChevron(196, 17, 152, 15)); // pointed bamboo leaf pair V
      addSym(symArc(224, safeA(224, 14), 0, 1, 18, 14)); // bamboo joint bar 2
      addSym(symChevron(304, 17, 252, 16)); // outer leaf chevron
      addSym(symArc(340, safeA(340, 14), 0, 1, 20, 14));
      hole(58, 0, 8); hole(102, 0, 8); hole(176, 0, 9); hole(238, 0, 8); hole(322, 0, 9); hole(358, -9, 6); hole(358, 9, 6);
      break;
    default: // 12 Grand Festival Mandala — 9 concentric lace tiers finale
      addSym(symArc(62, 12, 2, 1, 18, 11));
      addSym(petalLoopSymmetric(84, 128, 11, 12));
      addSym(symWave(152, 17, 4, 4, 13));
      addSym(symChevron(206, 16, 172, 13));
      addSym(symArc(228, safeA(228, 13), 3, 1, 20, 12));
      addSym(petalLoopSymmetric(250, 304, 13, 13));
      addSym(symWave(324, safeA(324, 14), 6, 5, 13));
      addSym(symArc(360, safeA(360, 11), 0, 1, 20, 11));
      hole(52, 0, 6); hole(108, 0, 7); hole(188, 0, 8); hole(276, 0, 8); hole(324, 0, 7); hole(344, 0, 5);
      break;
  }
  // Frozen tuned widths + extra center-lane stroke for 6-stroke minimum
  const FROZEN_WS = [[13,15,15,14,12,10],[13,13,15,14,16,11],[14,16,17,18,17,15],[14,14,17,15,14,14],[13,16,14,15,12,10],[14,14,15,13,14,13],[18,21,24,23,21,10],[17,19,20,20,18,16],[17,18,20,19,18,16],[17,18,19,17,18,10],[18,16,17,16,16,18],[11,12,13,13,12,13,13,11]];
  const EXTRA6 = [
    null, null, null, null,
    symArc(158, 4.4, 0, 1, 12, 10),
    null,
    symArc(103, 9, 0, 1, 14, 10),
    null, null,
    symArc(248, 7.5, 0, 1, 12, 10),
    null, null
  ];
  if (EXTRA6[index]) addSym(EXTRA6[index]);
  const fin = finalizeMotif(index, S, P);
  fin.strokes.forEach((st, j) => { st.w = FROZEN_WS[index][j] || st.w; });
  fin.totalLen = fin.strokes.reduce((a, s) => a + s.len, 0);
  return fin;
}

function segDistLocal(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function punchClearOfStrokes(x, y, rad, strokes, pad) {
  // Check all 16 D8 preimages of point against local wedge strokes (exact & fast)
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const lx = x * Math.cos(a) + y * Math.sin(a), ly = -x * Math.sin(a) + y * Math.cos(a);
    for (const lyT of [ly, -ly]) {
      for (const st of strokes) {
        for (let i = 1; i < st.pts.length; i++) {
          if (segDistLocal(lx, lyT, st.pts[i - 1][0], st.pts[i - 1][1], st.pts[i][0], st.pts[i][1]) < rad + st.w / 2 + (pad || 7)) return false;
        }
      }
    }
  }
  return true;
}

function finalizeMotif(index, rawStrokes, punches) {
  const meta = MOTIFS[index];
  const strokes = rawStrokes.map((st) => {
    const cum = [0];
    for (let i = 1; i < st.pts.length; i++) {
      const dx = st.pts[i][0] - st.pts[i - 1][0], dy = st.pts[i][1] - st.pts[i - 1][1];
      cum.push(cum[i - 1] + Math.hypot(dx, dy));
    }
    return { pts: st.pts, w: st.w, cum, len: cum[cum.length - 1] };
  });
  // Enumerate valid candidate spots inside wedge with exact mirror/rim clearance
  const cands = [];
  for (let r = 52; r <= 358; r += 6) {
    for (let a = -19; a <= 19; a += 2.5) {
      // fold-mirror hole bridge >= 14px: angular separation to neighbor mirror hole = 45 - 2*|a|
      const sepAng = deg2rad(45 - 2 * Math.abs(a));
      const rad = 8;
      if (2 * r * Math.sin(sepAng / 2) - 2 * rad < 14) continue;
      const p = pol(r, a);
      const th = Math.atan2(p[1], p[0]);
      if (paperOuterRadius(meta, th) - r - rad < 16) continue;
      if (!punchClearOfStrokes(p[0], p[1], rad, strokes, 7)) continue;
      cands.push({ x: p[0], y: p[1], rad: 8, r });
    }
  }
  // Farthest-point sampling starting from closest to desired hints for natural composition
  const kept = [];
  function farFromKept(c, minSep) {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4, ca = Math.cos(a), sa = Math.sin(a);
      for (const mir of [1, -1]) {
        const rx = (c.x * ca - c.y * mir * sa), ry = (c.x * sa + c.y * mir * ca);
        for (const h of kept) if (Math.hypot(rx - h.x, ry - h.y) < minSep) return false;
      }
    }
    return true;
  }
  // First pass with min separation 62px; relax to 48px if needed to reach >=4
  for (const minSep of [64, 52, 44]) {
    const order = [];
    for (const hint of punches) {
      let best = null, bd = 1e9;
      for (const c of cands) { const d = Math.hypot(c.x - hint.x, c.y - hint.y); if (d < bd) { bd = d; best = c; } }
      if (best && !order.includes(best)) order.push(best);
    }
    for (const c of cands) if (!order.includes(c)) order.push(c);
    for (const c of order) {
      if (kept.length >= 5) break;
      if (farFromKept(c, minSep) && farFromKept(c, 46)) kept.push(c);
    }
    if (kept.length >= 4) break;
  }
  const totalLen = strokes.reduce((a, s) => a + s.len, 0);
  return { index, name: meta.name, sub: meta.sub, scallopN: meta.scallopN, scallopAmp: meta.scallopAmp, seed: meta.seed, strokes, punches: kept, totalLen };
}

const MOTIF_CACHE = new Array(12);
function getMotifData(i) {
  if (!MOTIF_CACHE[i]) MOTIF_CACHE[i] = buildMotifData(i);
  return MOTIF_CACHE[i];
}

// Sample point along stroke from arc length s0 to s1 -> array of polyline pts
function sliceStroke(st, s0, s1) {
  if (s1 <= s0) return null;
  const pts = [];
  const n = st.pts.length;
  function interpAt(s) {
    let k = 1;
    while (k < n - 1 && st.cum[k] < s) k++;
    const l0 = st.cum[k - 1], l1 = st.cum[k];
    const t = l1 > l0 ? (s - l0) / (l1 - l0) : 0;
    return [st.pts[k - 1][0] + (st.pts[k][0] - st.pts[k - 1][0]) * t, st.pts[k - 1][1] + (st.pts[k][1] - st.pts[k - 1][1]) * t];
  }
  pts.push(interpAt(Math.max(0, Math.min(st.len, s0))));
  for (let i = 1; i < n - 1; i++) {
    if (st.cum[i] > s0 && st.cum[i] < s1) pts.push(st.pts[i]);
  }
  pts.push(interpAt(Math.max(0, Math.min(st.len, s1))));
  return pts;
}

function pointOnStroke(st, s) {
  const cl = Math.max(0, Math.min(st.len, s));
  let k = 1;
  while (k < st.pts.length - 1 && st.cum[k] < cl) k++;
  const l0 = st.cum[k - 1], l1 = st.cum[k];
  const t = l1 > l0 ? (cl - l0) / (l1 - l0) : 0;
  const x = st.pts[k - 1][0] + (st.pts[k][0] - st.pts[k - 1][0]) * t;
  const y = st.pts[k - 1][1] + (st.pts[k][1] - st.pts[k - 1][1]) * t;
  const ang = Math.atan2(st.pts[k][1] - st.pts[k - 1][1], st.pts[k][0] - st.pts[k - 1][0]);
  return { x, y, angle: ang };
}

// Closest distance from wedge-local point to stroke; returns { dist, s }
function closestOnStroke(st, x, y) {
  let best = { dist: Infinity, s: 0 };
  for (let i = 1; i < st.pts.length; i++) {
    const ax = st.pts[i - 1][0], ay = st.pts[i - 1][1], bx = st.pts[i][0], by = st.pts[i][1];
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 > 0 ? ((x - ax) * dx + (y - ay) * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const px = ax + dx * t, py = ay + dy * t;
    const d = Math.hypot(x - px, y - py);
    if (d < best.dist) best = { dist: d, s: st.cum[i - 1] + Math.sqrt(l2) * t };
  }
  return best;
}

// Draw path of 16 dihedral transforms (D8: 8 rotations x 2 mirror chiralities)
function forEachD8(ctx, fn) {
  for (let k = 0; k < 8; k++) {
    for (let m = 0; m < 2; m++) {
      ctx.save();
      ctx.translate(SHEET_C, SHEET_C);
      ctx.rotate((k * Math.PI) / 4);
      if (m) ctx.scale(1, -1);
      fn(ctx, k, m);
      ctx.restore();
    }
  }
}

function drawPolyD8(ctx, pts, width) {
  if (!pts || pts.length < 2) return;
  forEachD8(ctx, (c) => {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.lineWidth = width;
    c.stroke();
  });
}

function drawPunchD8(ctx, hole) {
  forEachD8(ctx, (c) => {
    c.beginPath(); c.arc(hole.x, hole.y, hole.rad, 0, Math.PI * 2); c.fill();
  });
}

// Outer silhouette radius at angle theta (radians)
function paperOuterRadius(m, theta) {
  if (!m.scallopAmp) return PAPER_R;
  return PAPER_R - 14 + m.scallopAmp * Math.cos(m.scallopN * theta);
}

// Deterministic PRNG
function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let PAPER_NOISE = null;
function getPaperNoisePattern(ctx) {
  if (PAPER_NOISE) return PAPER_NOISE;
  const nc = document.createElement('canvas'); nc.width = 128; nc.height = 128;
  const nx = nc.getContext('2d');
  const img = nx.createImageData(128, 128);
  const rnd = mulberry32(777);
  for (let i = 0; i < 128 * 128; i++) {
    const v = rnd();
    img.data[i * 4] = v > 0.5 ? 255 : 90;
    img.data[i * 4 + 1] = v > 0.5 ? 240 : 10;
    img.data[i * 4 + 2] = v > 0.5 ? 220 : 20;
    img.data[i * 4 + 3] = Math.floor(rnd() * 22);
  }
  nx.putImageData(img, 0, 0);
  PAPER_NOISE = ctx.createPattern(nc, 'repeat');
  return PAPER_NOISE;
}

// Draw paper silhouette path centered at (0,0)
function tracePaperOutline(c, m, radiusScale) {
  const rs = radiusScale === undefined ? 1 : radiusScale;
  c.beginPath();
  const steps = 240;
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * Math.PI * 2;
    const r = paperOuterRadius(m, th) * rs;
    const x = Math.cos(th) * r, y = Math.sin(th) * r;
    if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.closePath();
}

// Compose true-alpha red paper cut sheet into outCanvas (SHEET x SHEET)
function composePaperSheet(outCanvas, holesCanvas, m, shadeIdx) {
  const c = outCanvas.getContext('2d');
  const sh = PAPER_SHADES[shadeIdx || 0];
  c.save();
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, SHEET, SHEET);
  c.translate(SHEET_C, SHEET_C);
  tracePaperOutline(c, m, 1);
  const g = c.createRadialGradient(-60, -80, 30, 0, 0, PAPER_R + 10);
  g.addColorStop(0, sh.light); g.addColorStop(0.55, sh.mid); g.addColorStop(1, sh.deep);
  c.fillStyle = g; c.fill();
  // Paper fiber texture
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = getPaperNoisePattern(c);
  c.fillRect(-SHEET_C, -SHEET_C, SHEET, SHEET);
  // Subtle inner rim glow along silhouette
  c.globalCompositeOperation = 'source-atop';
  tracePaperOutline(c, m, 0.985);
  c.lineWidth = 7; c.strokeStyle = sh.rim; c.globalAlpha = 0.42; c.stroke();
  c.globalAlpha = 1;
  // Subtle crease rays from center (8-fold fold memory)
  c.strokeStyle = 'rgba(255,210,170,0.10)'; c.lineWidth = 2;
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    c.beginPath(); c.moveTo(Math.cos(a) * 38, Math.sin(a) * 38); c.lineTo(Math.cos(a) * (PAPER_R - 18), Math.sin(a) * (PAPER_R - 18)); c.stroke();
  }
  // Cut holes with real alpha removal
  if (holesCanvas) {
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'destination-out';
    c.translate(-SHEET_C, -SHEET_C);
    c.drawImage(holesCanvas, 0, 0);
  }
  c.restore();
}

function makeHolesCanvas() {
  const cv = document.createElement('canvas'); cv.width = SHEET; cv.height = SHEET;
  return cv;
}

// Build full-design cut holes canvas for a motif (all strokes + punches)
function buildFullHoles(m) {
  const hc = makeHolesCanvas();
  const h = hc.getContext('2d');
  h.lineCap = 'round'; h.lineJoin = 'round'; h.strokeStyle = '#000'; h.fillStyle = '#000';
  for (const st of m.strokes) drawPolyD8(h, st.pts, st.w);
  for (const p of m.punches) drawPunchD8(h, p);
  return hc;
}

const FULL_PAPER_CACHE = {};
function getFullPaper(motifIdx, shadeIdx) {
  const key = motifIdx + ':' + (shadeIdx || 0);
  if (FULL_PAPER_CACHE[key]) return FULL_PAPER_CACHE[key];
  const m = getMotifData(motifIdx);
  const cv = document.createElement('canvas'); cv.width = SHEET; cv.height = SHEET;
  composePaperSheet(cv, buildFullHoles(m), m, shadeIdx || 0);
  FULL_PAPER_CACHE[key] = cv;
  return cv;
}

// Connected component integrity check on downsampled mask (used by QA & tuning)
function checkPaperConnectivity(m) {
  const N = 300;
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const c = cv.getContext('2d');
  const sheet = getFullPaper(m.index, 0);
  c.drawImage(sheet, 0, 0, N, N);
  const data = c.getImageData(0, 0, N, N).data;
  const solid = new Uint8Array(N * N);
  let total = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = data[(y * N + x) * 4 + 3];
    const dx = x - N / 2, dy = y - N / 2;
    if (a > 128 && Math.hypot(dx, dy) < N * 0.455) { solid[y * N + x] = 1; total++; }
  }
  const seen = new Uint8Array(N * N), q = new Int32Array(N * N);
  let largest = 0, comps = 0;
  for (let i = 0; i < N * N; i++) {
    if (!solid[i] || seen[i]) continue;
    comps++; let head = 0, tail = 0; q[tail++] = i; seen[i] = 1;
    while (head < tail) {
      const p = q[head++], px = p % N, py = (p / N) | 0;
      const nb = [[px - 1, py], [px + 1, py], [px, py - 1], [px, py + 1]];
      for (const [nx2, ny2] of nb) {
        if (nx2 >= 0 && nx2 < N && ny2 >= 0 && ny2 < N) {
          const ni = ny2 * N + nx2;
          if (solid[ni] && !seen[ni]) { seen[ni] = 1; q[tail++] = ni; }
        }
      }
    }
    if (tail > largest) largest = tail;
  }
  return { total, largest, ratio: total ? largest / total : 0, comps };
}

// ---------------- Backgrounds, Window & Props ----------------

function roundRectPath(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function fitFontPx(c, text, maxW, px, weight, fam) {
  let s = px;
  c.font = (weight || 700) + ' ' + s + 'px ' + (fam || SANS_FONT);
  while (s > 9 && c.measureText(text).width > maxW) { s -= 0.5; c.font = (weight || 700) + ' ' + s + 'px ' + (fam || SANS_FONT); }
  return s;
}

let WOOD_CANVAS = null;
function getWoodPatternCanvas() {
  if (WOOD_CANVAS) return WOOD_CANVAS;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, '#2a1712'); g.addColorStop(0.5, '#351d16'); g.addColorStop(1, '#24130f');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  const rnd = mulberry32(4242);
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 512, wob = 2 + rnd() * 9;
    c.strokeStyle = rnd() > 0.45 ? 'rgba(20,9,6,' + (0.12 + rnd() * 0.18).toFixed(3) + ')' : 'rgba(92,52,35,' + (0.08 + rnd() * 0.1).toFixed(3) + ')';
    c.lineWidth = 0.8 + rnd() * 2.4;
    c.beginPath();
    c.moveTo(-10, y);
    for (let x = 0; x <= 522; x += 32) c.lineTo(x, y + Math.sin(x * 0.018 + i) * wob);
    c.stroke();
  }
  // Plank seams
  for (let y = 0; y < 512; y += 128) {
    c.fillStyle = 'rgba(12,5,4,0.55)'; c.fillRect(0, y, 512, 2);
    c.fillStyle = 'rgba(110,64,42,0.18)'; c.fillRect(0, y + 2, 512, 1);
  }
  WOOD_CANVAS = cv;
  return cv;
}

function drawWoodTable(c, W, H, time, matMode) {
  const t = time || 0;
  c.save();
  c.fillStyle = '#261511'; c.fillRect(0, 0, W, H);
  c.fillStyle = c.createPattern(getWoodPatternCanvas(), 'repeat');
  c.fillRect(0, 0, W, H);
  const warm = c.createRadialGradient(W * 0.5, H * 0.42, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
  warm.addColorStop(0, 'rgba(255,170,80,0.13)'); warm.addColorStop(0.6, 'rgba(60,20,10,0.08)'); warm.addColorStop(1, 'rgba(8,3,2,0.62)');
  c.fillStyle = warm; c.fillRect(0, 0, W, H);

  const land = W / H >= 1.2;
  if (matMode) {
    // Dark self-healing craft mat with warm subtle lamp rim (cut channels show as deep dark openings)
    const safeL = land ? W * 0.125 : 0, safeW = land ? W * 0.75 : W;
    const toolTop = (land ? H - 70 : H - 152) - 46;
    const my = land ? 78 : 86, matBot = toolTop - 16;
    const mx = land ? safeL + 12 : 16, mw = safeW - (land ? 24 : 32), mh = matBot - my;
    roundRectPath(c, mx, my, mw, mh, 22);
    const mg = c.createLinearGradient(mx, my, mx + mw, my + mh);
    mg.addColorStop(0, '#2b2320'); mg.addColorStop(0.5, '#1f1916'); mg.addColorStop(1, '#161210');
    c.fillStyle = mg; c.fill();
    const glow = c.createRadialGradient(W * 0.5, my + mh * 0.48, 10, W * 0.5, my + mh * 0.48, Math.min(mw, mh) * 0.52);
    glow.addColorStop(0, 'rgba(255,196,110,0.12)'); glow.addColorStop(0.6, 'rgba(255,170,80,0.05)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    c.save(); roundRectPath(c, mx, my, mw, mh, 22); c.clip();
    c.fillStyle = glow; c.fillRect(mx, my, mw, mh);
    c.strokeStyle = 'rgba(255,214,132,0.085)'; c.lineWidth = 1;
    for (let x = mx; x <= mx + mw; x += 26) { c.beginPath(); c.moveTo(x, my); c.lineTo(x, my + mh); c.stroke(); }
    for (let y = my; y <= my + mh; y += 26) { c.beginPath(); c.moveTo(mx, y); c.lineTo(mx + mw, y); c.stroke(); }
    c.restore();
    c.lineWidth = 2; c.strokeStyle = 'rgba(246,196,83,0.38)'; c.stroke();
  }

  // Decorative wings outside central 4:3 in landscape: spare red paper squares & scissors rest
  if (land) {
    drawPaperSquareStack(c, W * 0.055, H * 0.2, Math.min(84, W * 0.065), -0.22);
    drawPaperSquareStack(c, W * 0.93, H * 0.72, Math.min(78, W * 0.06), 0.3);
    drawScissors(c, W * 0.065, H * 0.73, 0.62, -0.9, 0.22, 0.85);
    drawScissors(c, W * 0.935, H * 0.27, 0.55, 2.2, 0.12, 0.6);
    // Small lantern glows in far corners (warm ambient light)
    for (const [lx, ly] of [[W * 0.045, H * 0.06], [W * 0.955, H * 0.94]]) {
      const lg = c.createRadialGradient(lx, ly, 2, lx, ly, 110);
      lg.addColorStop(0, 'rgba(255,196,96,0.22)'); lg.addColorStop(1, 'rgba(255,160,60,0)');
      c.fillStyle = lg; c.fillRect(lx - 110, ly - 110, 220, 220);
    }
  } else {
    // Portrait decorative paper corners at very edges (subtle)
    drawPaperSquareStack(c, 16, H * 0.31, 34, -0.35);
    drawScissors(c, W - 12, H * 0.36, 0.34, 1.9, 0.18, 0.5);
  }
  // Gentle drifting snow motes in warm lamp light (subtle background ambience)
  const rnd = mulberry32(91);
  c.fillStyle = 'rgba(255,244,220,0.22)';
  for (let i = 0; i < 26; i++) {
    const bx = rnd() * W, by = (rnd() * H + t * (6 + (i % 5) * 2)) % H;
    c.beginPath(); c.arc(bx + Math.sin(t * 0.5 + i) * 8, by, 1 + (i % 3) * 0.7, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawPaperSquareStack(c, x, y, size, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
  const cols = ['#9f1520', '#c61b28', '#e12a36'];
  for (let i = 0; i < 3; i++) {
    c.save(); c.rotate((i - 1) * 0.16); c.translate(i * 2, -i * 2);
    c.fillStyle = cols[i]; c.fillRect(-size / 2, -size / 2, size, size);
    c.strokeStyle = 'rgba(255,150,140,0.25)'; c.lineWidth = 1; c.strokeRect(-size / 2 + 3, -size / 2 + 3, size - 6, size - 6);
    c.restore();
  }
  c.restore();
}

function drawScissors(c, x, y, angle, open, shade, scale) {
  // Brass/gold scissors pointing along +X in local space; blades open angle `open` radians
  const s = (scale || 1);
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(s, s);
  // Soft drop shadow
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10; c.shadowOffsetX = 4; c.shadowOffsetY = 8;
  const o = open || 0.25;
  function halfBlade(a, ringDx, ringDy, ringR) {
    c.save(); c.rotate(a);
    const bg = c.createLinearGradient(0, -6, 62, 6);
    bg.addColorStop(0, '#fff4d2'); bg.addColorStop(0.45, '#f0cf7e'); bg.addColorStop(1, '#b8872e');
    c.fillStyle = bg;
    c.beginPath();
    c.moveTo(2, -4.2); c.quadraticCurveTo(36, -5.2, 66, -0.5); c.quadraticCurveTo(38, 3.2, 2, 4.4); c.closePath(); c.fill();
    c.strokeStyle = '#8d621c'; c.lineWidth = 1; c.stroke();
    // Handle shank & finger ring (behind pivot, negative X)
    c.strokeStyle = '#d9a53f'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-2, 0); c.quadraticCurveTo(-20, ringDy * 0.4, -36, ringDy); c.stroke();
    c.strokeStyle = '#f6d479'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(-4, -1); c.quadraticCurveTo(-20, ringDy * 0.4 - 1.5, -35, ringDy - 1.5); c.stroke();
    c.shadowColor = 'transparent';
    c.beginPath(); c.arc(-42 + ringDx, ringDy * 1.28, ringR, 0, Math.PI * 2);
    c.fillStyle = 'rgba(38,21,17,0.35)'; c.fill();
    c.lineWidth = 5.5; c.strokeStyle = '#d9a53f'; c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#ffe394';
    c.beginPath(); c.arc(-42 + ringDx, ringDy * 1.28, ringR + 2.2, -2.4, -0.6); c.stroke();
    c.restore();
  }
  halfBlade(o, 0, -14, 10.5);
  halfBlade(-o, -3, 14, 11.5);
  // Brass pivot screw
  c.beginPath(); c.arc(0, 0, 4.4, 0, Math.PI * 2); c.fillStyle = '#f6c453'; c.fill();
  c.strokeStyle = '#8d621c'; c.lineWidth = 1.2; c.stroke();
  c.beginPath(); c.moveTo(-2, -1); c.lineTo(2, 1); c.stroke();
  c.restore();
}

function drawStarShape(c, x, y, r, filled, glow) {
  c.save();
  if (glow) { c.shadowColor = 'rgba(255,206,92,0.85)'; c.shadowBlur = 18; }
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
  if (filled) {
    const g = c.createLinearGradient(x, y - r, x, y + r);
    g.addColorStop(0, '#fff3b8'); g.addColorStop(0.5, '#f6c453'); g.addColorStop(1, '#d48d1c');
    c.fillStyle = g; c.fill();
    c.lineWidth = 2; c.strokeStyle = '#8c5410'; c.stroke();
  } else {
    c.fillStyle = 'rgba(30,20,24,0.45)'; c.fill();
    c.lineWidth = 2; c.strokeStyle = 'rgba(246,196,83,0.4)'; c.stroke();
  }
  c.restore();
}

// Draw frosted window scene + red papercut sheet on top. r = glass radius.
function drawFrostedWindow(c, paperCanvas, cx, cy, r, opts) {
  const o = opts || {};
  const t = o.time || 0;
  const seed = o.seed || 11;
  c.save();
  // Outer warm ambient halo on wood
  const halo = c.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 1.32);
  halo.addColorStop(0, 'rgba(255,196,105,0.24)'); halo.addColorStop(1, 'rgba(255,180,80,0)');
  c.fillStyle = halo; c.beginPath(); c.arc(cx, cy, r * 1.32, 0, Math.PI * 2); c.fill();

  // Outer dark lacquer wooden window frame
  c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
  const fg = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  fg.addColorStop(0, '#4b2a1e'); fg.addColorStop(0.5, '#2a150f'); fg.addColorStop(1, '#1c0d09');
  c.fillStyle = fg; c.beginPath(); c.arc(cx, cy, r * 1.085, 0, Math.PI * 2); c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = Math.max(2, r * 0.018); c.strokeStyle = 'rgba(246,196,83,0.65)';
  c.beginPath(); c.arc(cx, cy, r * 1.055, 0, Math.PI * 2); c.stroke();

  // Glass interior clip
  c.save();
  c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();

  // Deep twilight frosted teal-blue glass gradient (cool luminous rim)
  const gg = c.createRadialGradient(cx - r * 0.15, cy - r * 0.12, r * 0.05, cx, cy, r * 1.08);
  gg.addColorStop(0, '#4787a2'); gg.addColorStop(0.55, '#2a637f'); gg.addColorStop(1, '#173c54');
  c.fillStyle = gg; c.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Luminous radial lantern glow: ivory-gold core -> warm amber mid -> frosted cool glass edge
  const glowR = r * (1.1 + 0.04 * Math.sin(t * 1.7));
  const lg = c.createRadialGradient(cx, cy, r * 0.03, cx, cy, glowR);
  lg.addColorStop(0, 'rgba(255,247,223,1)');
  lg.addColorStop(0.26, 'rgba(255,238,188,1)');
  lg.addColorStop(0.5, 'rgba(255,230,163,0.97)');
  lg.addColorStop(0.76, 'rgba(234,185,100,0.86)');
  lg.addColorStop(1, 'rgba(224,168,90,0.22)');
  c.fillStyle = lg; c.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Traditional window lattice bars behind paper (visible through cutouts!)
  c.strokeStyle = 'rgba(52,28,16,0.24)';
  c.lineWidth = Math.max(1.6, r * 0.02);
  const span = r * 1.5;
  for (const off of [-0.52, 0.52]) {
    c.beginPath(); c.moveTo(cx - span, cy + off * r); c.lineTo(cx + span, cy + off * r); c.stroke();
    c.beginPath(); c.moveTo(cx + off * r, cy - span); c.lineTo(cx + off * r, cy + span); c.stroke();
  }
  c.lineWidth = Math.max(1.5, r * 0.016); c.strokeStyle = 'rgba(46,26,18,0.36)';
  c.beginPath(); c.arc(cx, cy, r * 0.88, 0, Math.PI * 2); c.stroke();

  // Falling snow outside window glass
  const rnd = mulberry32(seed * 97 + 5);
  for (let i = 0; i < 64; i++) {
    const sx0 = (rnd() - 0.5) * 2 * r, sy0 = rnd() * 2 * r;
    const sy = ((sy0 + t * (14 + (i % 7) * 5)) % (2 * r)) - r;
    const sx = sx0 + Math.sin(t * 0.9 + i) * 6;
    const sr = 1.1 + rnd() * 2.2;
    c.fillStyle = 'rgba(240,250,255,' + (0.35 + rnd() * 0.5).toFixed(2) + ')';
    c.beginPath(); c.arc(cx + sx, cy + sy, sr, 0, Math.PI * 2); c.fill();
  }

  // Frosted glass edge vignette (ice crystals around rim)
  const ice = c.createRadialGradient(cx, cy, r * 0.72, cx, cy, r);
  ice.addColorStop(0, 'rgba(210,240,255,0)'); ice.addColorStop(1, 'rgba(205,238,255,0.28)');
  c.fillStyle = ice; c.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Warm god-rays slowly sweeping
  if (o.rays !== false) {
    c.save();
    c.globalCompositeOperation = 'screen';
    const rot = t * 0.18 + (o.rot || 0);
    for (let k = 0; k < 6; k++) {
      const a = rot + (k * Math.PI) / 3;
      c.save(); c.translate(cx, cy); c.rotate(a);
      const rg = c.createLinearGradient(0, 0, r * 1.1, 0);
      rg.addColorStop(0, 'rgba(255,230,155,0.26)'); rg.addColorStop(1, 'rgba(255,200,100,0)');
      c.fillStyle = rg;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(r * 1.1, -r * 0.11); c.lineTo(r * 1.1, r * 0.11); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
  }

  // Tiny warm light glints dancing on frosted glass behind cutouts
  const grnd = mulberry32(seed * 31 + 7);
  for (let i = 0; i < 22; i++) {
    const ga = grnd() * Math.PI * 2, gr = Math.sqrt(grnd()) * r * 0.88;
    const gx = cx + Math.cos(ga) * gr, gy = cy + Math.sin(ga) * gr;
    const tw = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7));
    c.fillStyle = 'rgba(255,250,222,' + tw.toFixed(2) + ')';
    c.beginPath(); c.arc(gx, gy, 1.2 + (i % 3) * 0.6, 0, Math.PI * 2); c.fill();
  }

  // The real red papercut with drop shadow & bevel edge on the glass (holes are true alpha!)
  if (paperCanvas) {
    c.save();
    c.translate(cx, cy);
    if (o.rot) c.rotate(o.rot);
    const scale = (r * (o.paperScale || 1.92)) / SHEET;
    c.scale(scale, scale);
    // Crisp paper-on-glass offset shadow (zero blur keeps interior cutout holes 100% bright and clear)
    c.shadowColor = 'rgba(48,20,8,0.38)'; c.shadowBlur = 0; c.shadowOffsetX = 1.5; c.shadowOffsetY = 2.5;
    c.drawImage(paperCanvas, -SHEET_C, -SHEET_C, SHEET, SHEET);
    c.shadowColor = 'transparent';
    c.restore();
  }

  // Soft glass sheen diagonal highlight
  c.save();
  c.globalAlpha = 0.035;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.moveTo(cx - r, cy - r * 0.3); c.lineTo(cx - r * 0.3, cy - r); c.lineTo(cx + r * 0.35, cy - r); c.lineTo(cx - r, cy + r * 0.35); c.closePath();
  c.fill();
  c.restore();

  c.restore(); // end glass clip
  c.restore();
}

// Expose motif contact sheet helper for visual inspection in QA
function renderContactSheet(c, W, H) {
  drawWoodTable(c, W, H, 0, false);
  const cols = 4, rows = 3;
  const cw = W / cols, ch = H / rows;
  for (let i = 0; i < 12; i++) {
    const cx = (i % cols) * cw + cw / 2, cy = Math.floor(i / cols) * ch + ch / 2 + 10;
    const r = Math.min(cw, ch) * 0.37;
    drawFrostedWindow(c, getFullPaper(i, i % 3 === 2 ? 0 : 0), cx, cy, r, { seed: MOTIFS[i].seed, rays: false, time: 0 });
    c.font = '700 14px ' + SANS_FONT; c.fillStyle = '#ffe8b8'; c.textAlign = 'center';
    c.fillText((i + 1) + '. ' + MOTIFS[i].name, cx, Math.min(H - 6, cy + r + 26));
  }
}

;
// Fold & Snip Atelier — Game State, Audio, Input, SDK Bridge & Test API
'use strict';

const GAME_TITLE = "Fold & Snip Atelier";
const SAVE_KEY = 'fold_snip_atelier_save_v1';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
let VW = window.innerWidth || 1280, VH = window.innerHeight || 720, DPR = 1;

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
    coins: 0,
    orderStars: new Array(12).fill(0),
    cozyStars: new Array(12).fill(0),
    unlocked: [true, false, false, false, false, false, false, false, false, false, false, false],
    musicOn: true, sfxOn: true, shade: 0
  };
}

function loadSave() {
  const base = defaultSave();
  try {
    const raw = lsGet(SAVE_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        if (typeof d.coins === 'number' && isFinite(d.coins)) base.coins = Math.max(0, Math.floor(d.coins));
        if (Array.isArray(d.orderStars)) for (let i = 0; i < 12; i++) base.orderStars[i] = Math.max(0, Math.min(3, Number(d.orderStars[i]) || 0));
        if (Array.isArray(d.cozyStars)) for (let i = 0; i < 12; i++) base.cozyStars[i] = Math.max(0, Math.min(3, Number(d.cozyStars[i]) || 0));
        if (Array.isArray(d.unlocked)) for (let i = 1; i < 12; i++) base.unlocked[i] = !!d.unlocked[i];
        if (typeof d.musicOn === 'boolean') base.musicOn = d.musicOn;
        if (typeof d.sfxOn === 'boolean') base.sfxOn = d.sfxOn;
        if (typeof d.shade === 'number' && d.shade >= 0 && d.shade < 3) base.shade = Math.floor(d.shade);
      }
    }
  } catch (e) {}
  base.unlocked[0] = true;
  return base;
}

const SAVE = loadSave();

const G = {
  screen: 'menu',           // menu | cozy | gallery | play
  phase: 'fold',            // fold | snip | reveal (in play)
  mode: 'rush',             // rush | cozy
  orderIdx: 0,
  motif: MOTIFS[0],
  md: getMotifData(0),
  shadeIdx: SAVE.shade || 0,
  cozyShade: SAVE.shade || 0,

  // Fold state
  foldStep: 0,              // 0,1,2
  foldProg: 0,              // current visual progress 0..1 of foldStep
  foldAnim: null,           // { from, to, t, dur }
  foldDrag: null,           // { p, startX, startY }
  foldExitT: -1,            // delay after 3rd fold before snip stage
  foldRotOffset: 0,         // rotate wedge from -67.5deg bisector to -90deg bisector

  // Snip state
  strokeS: new Float32Array(12),
  punched: new Uint8Array(12),
  holesCanvas: null, holesCtx: null,
  sheetCanvas: null, sheetDirty: true,
  wedgeCanvas: null,
  cutRatio: 0, precision: 1, penalty: 0,
  cutCountDone: 0, punchCountDone: 0,
  activeStroke: 0, keyboardStroke: 0,
  combo: 0, maxCombo: 0, comboHold: 0, comboIdle: 0, comboPop: 0,
  snipSoundCd: 0, snipSparkleT: 0,
  pointerX: 640, pointerY: 360, pointerDown: false, pointerActive: false,
  lastPX: 640, lastPY: 360, pointerNearGuide: false,
  scissors: { x: 640, y: 360, angle: -Math.PI / 2, open: 0.2, active: false, snipAnim: 0 },
  confetti: [], sparks: [], popups: [], rings: [],
  autoWaveT: -1, autoWaveDur: 1.2, autoWaveTargetLen: 0, autoWaveAdded: 0, wavePunches: 0,
  boostGranted: false, autoSnipCoinGranted: false, lastRewardCount: 0,
  rewardBusy: false, nextBusy: false,
  finishTimer: -1, toast: '', toastT: 0, lastAdReason: '',

  // Reveal state
  revealT: 0, starsEarned: 0, earnedCoins: 0, starsShown: 0, rustlePlayed: 0,

  // Global states
  coins: SAVE.coins, musicOn: SAVE.musicOn, sfxOn: SAVE.sfxOn,
  userPaused: false, blurPaused: false, gmPaused: false, adPauseCount: 0,
  time: 0, manualStep: false,
  galleryPage: 0, galleryDetail: -1,
  menuMotif: 0, menuMotifT: 0,
  cozyScrollGuard: 0
};

// Offscreen canvases
(function initPaperCanvases() {
  G.holesCanvas = makeHolesCanvas(); G.holesCtx = G.holesCanvas.getContext('2d');
  G.sheetCanvas = document.createElement('canvas'); G.sheetCanvas.width = SHEET; G.sheetCanvas.height = SHEET;
  G.wedgeCanvas = document.createElement('canvas'); G.wedgeCanvas.width = 760; G.wedgeCanvas.height = 760;
})();

function isLogicPaused() {
  return !!(G.userPaused || G.blurPaused || G.gmPaused || G.adPauseCount > 0 || (typeof document !== 'undefined' && document.hidden));
}

function totalStars() { return SAVE.orderStars.reduce((a, b) => a + b, 0); }
function unlockedCount() { return SAVE.unlocked.filter(Boolean).length; }

function saveGame() {
  SAVE.coins = G.coins; SAVE.musicOn = G.musicOn; SAVE.sfxOn = G.sfxOn; SAVE.shade = G.cozyShade;
  try { lsSet(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {}
  try { if (window.GameBridge && GameBridge.cloudSave) GameBridge.cloudSave(SAVE); } catch (e) {}
}

function showToast(msg, dur) {
  G.toast = msg; G.toastT = dur || 2.4;
}

// ---------------- WebAudio Synthesizer (Chinese pentatonic guzheng & SFX) ----------------
const AudioEng = (function () {
  let ac = null, master = null, musicGain = null, sfxGain = null, delayNode = null, delayGain = null;
  let unlocked = false, bgmTimer = null, nextNoteTime = 0, stepIdx = 0;
  let lastMVal = -1, lastSVal = -1;

  function ensure() {
    if (ac) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.85; master.connect(ac.destination);
      musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
      sfxGain = ac.createGain(); sfxGain.gain.value = 0; sfxGain.connect(master);
      delayNode = ac.createDelay(0.6); delayNode.delayTime.value = 0.23;
      delayGain = ac.createGain(); delayGain.gain.value = 0.22;
      delayNode.connect(delayGain); delayGain.connect(delayNode); delayGain.connect(musicGain);
      return true;
    } catch (e) { return false; }
  }

  window.__sfxLog = window.__sfxLog || {};
  function logSfx(name) { window.__sfxLog[name] = (window.__sfxLog[name] || 0) + 1; }

  function isMutedNow() {
    return !!(G.blurPaused || G.userPaused || G.gmPaused || G.adPauseCount > 0 || (typeof document !== 'undefined' && document.hidden));
  }

  function sync() {
    if (!ac || !musicGain || !sfxGain) return;
    try {
      const m = (G.musicOn && !isMutedNow()) ? 0.2 : 0;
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
      nextNoteTime = ac.currentTime + 0.08;
      bgmTimer = setInterval(scheduleBGM, 110);
    }
  }

  function tone(freq, dur, type, gainVal, when, dest, slideTo, sendDelay) {
    if (!ac) return;
    try {
      const t0 = Math.max(ac.currentTime, when || ac.currentTime);
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(dest || sfxGain);
      if (sendDelay && delayNode) g.connect(delayNode);
      o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) {}
  }

  function noise(dur, freq, q, gainVal, type, slideTo) {
    if (!ac || isMutedNow()) return;
    try {
      const n = Math.max(64, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 1.5);
      const src = ac.createBufferSource(); src.buffer = buf;
      const f = ac.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q || 1.4;
      const t0 = ac.currentTime;
      f.frequency.setValueAtTime(freq, t0);
      if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      const g = ac.createGain(); g.gain.setValueAtTime(gainVal, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(sfxGain); src.start(t0);
    } catch (e) {}
  }

  // D Gong pentatonic: D E F# A B
  const MELODY = [
    587.33, 0, 659.25, 739.99, 880.00, 0, 739.99, 587.33,
    659.25, 0, 587.33, 493.88, 440.00, 0, 493.88, 0,
    587.33, 0, 739.99, 880.00, 1174.66, 0, 880.00, 739.99,
    659.25, 739.99, 587.33, 0, 440.00, 0, 293.66, 0
  ];
  const CHORDS = [
    [293.66, 440.00], [246.94, 369.99], [220.00, 329.63], [196.00, 293.66]
  ];
  function scheduleBGM() {
    if (!ac || !unlocked) return;
    if (isMutedNow() || !G.musicOn || ac.state === 'suspended') { nextNoteTime = ac.currentTime + 0.1; return; }
    const stepDur = 0.38;
    while (nextNoteTime < ac.currentTime + 0.36) {
      const bar = Math.floor(stepIdx / 8) % CHORDS.length;
      if (stepIdx % 8 === 0) {
        const ch = CHORDS[bar];
        for (let i = 0; i < ch.length; i++) {
          tone(ch[i], 2.9, 'sine', 0.06, nextNoteTime + i * 0.05, musicGain, 0, true);
          tone(ch[i] * 2, 1.8, 'triangle', 0.018, nextNoteTime + 0.02 + i * 0.05, musicGain, 0, false);
        }
      }
      const f = MELODY[stepIdx % MELODY.length];
      if (f > 0) {
        tone(f, 1.3, 'triangle', 0.11, nextNoteTime, musicGain, f * 0.996, true);
        tone(f * 2, 0.5, 'sine', 0.025, nextNoteTime, musicGain, 0, false);
      }
      nextNoteTime += stepDur;
      stepIdx++;
    }
  }

  return {
    unlock, sync, ensure,
    isUnlocked: () => unlocked,
    gains: () => ({ music: musicGain ? musicGain.gain.value : 0, sfx: sfxGain ? sfxGain.gain.value : 0 }),
    fold() { logSfx('fold'); if (!ac || isMutedNow()) return; noise(0.32, 700, 1.2, 0.24, 'bandpass', 1900); tone(210, 0.18, 'sine', 0.18, 0, sfxGain, 95); },
    rustle() { logSfx('rustle'); if (!ac || isMutedNow()) return; noise(0.42, 1350, 0.9, 0.2, 'bandpass', 700); },
    snip(combo) {
      logSfx('snip');
      if (!ac || isMutedNow()) return;
      noise(0.05, 3600, 2.4, 0.22, 'highpass');
      const base = 2350 + Math.min(14, combo || 0) * 85;
      tone(base, 0.075, 'triangle', 0.09, 0, sfxGain, base * 0.72);
      tone(base * 1.52, 0.045, 'sine', 0.05, 0, sfxGain);
    },
    punch() { logSfx('punch'); if (!ac || isMutedNow()) return; tone(560, 0.11, 'sine', 0.3, 0, sfxGain, 135); noise(0.04, 1800, 1.5, 0.15, 'bandpass'); },
    chime() {
      logSfx('chime');
      if (!ac || isMutedNow()) return;
      const notes = [587.33, 659.25, 739.99, 880.00, 1174.66];
      for (let i = 0; i < notes.length; i++) {
        const w = ac.currentTime + i * 0.085;
        tone(notes[i], 1.3, 'sine', 0.15, w, sfxGain, 0, true);
        tone(notes[i] * 2, 0.7, 'sine', 0.05, w, sfxGain);
      }
    },
    sparkle() {
      logSfx('sparkle');
      if (!ac || isMutedNow()) return;
      tone(1567.98, 0.35, 'sine', 0.1, 0, sfxGain); tone(2093.0, 0.45, 'sine', 0.08, (ac ? ac.currentTime + 0.06 : 0), sfxGain);
    },
    starPop(i) { logSfx('starPop'); if (!ac || isMutedNow()) return; tone(880 + i * 220, 0.4, 'sine', 0.14, 0, sfxGain); tone(1760 + i * 220, 0.25, 'triangle', 0.05, 0, sfxGain); },
    tap() { logSfx('tap'); if (!ac || isMutedNow()) return; tone(660, 0.06, 'sine', 0.08, 0, sfxGain, 520); }
  };
})();

// ---------------- Fold Geometry & Cut Helpers ----------------
// Screen wedge transform: apex at (L.wApexX, L.wApexY), bisector pointing straight up (-PI/2)
function wedgeScale() { return L.wR / PAPER_R; }

function localToScreen(lx, ly) {
  const r = Math.hypot(lx, ly) * wedgeScale();
  const a = Math.atan2(ly, lx);
  const sa = -Math.PI / 2 + a;
  return { x: L.wApexX + Math.cos(sa) * r, y: L.wApexY + Math.sin(sa) * r, angle: a };
}

function screenToLocal(sx, sy) {
  const dx = sx - L.wApexX, dy = sy - L.wApexY;
  const rPx = Math.hypot(dx, dy);
  let a = Math.atan2(dy, dx) + Math.PI / 2;
  a = Math.atan2(Math.sin(a), Math.cos(a));
  const r = rPx / wedgeScale();
  return { x: r * Math.cos(a), y: r * Math.sin(a), rPx, angleDeg: a * 180 / Math.PI, inWedge: rPx <= L.wR + 32 && Math.abs(a) <= deg2rad(22.5) + 0.18 };
}

function recomposeSheet() {
  composePaperSheet(G.sheetCanvas, G.holesCanvas, G.md, G.mode === 'cozy' ? G.cozyShade : G.shadeIdx);
  G.sheetDirty = false;
}

function redrawHolesFromState() {
  const h = G.holesCtx;
  h.clearRect(0, 0, SHEET, SHEET);
  h.lineCap = 'round'; h.lineJoin = 'round'; h.strokeStyle = '#000'; h.fillStyle = '#000';
  for (let i = 0; i < G.md.strokes.length; i++) {
    const s = Math.min(G.strokeS[i], G.md.strokes[i].len);
    if (s > 0.5) {
      const sub = sliceStroke(G.md.strokes[i], 0, s);
      drawPolyD8(h, sub, G.md.strokes[i].w);
    }
  }
  for (let i = 0; i < G.md.punches.length; i++) {
    if (G.punched[i]) drawPunchD8(h, G.md.punches[i]);
  }
  recomposeSheet();
}

function computeCutStats() {
  let cut = 0, done = 0;
  for (let i = 0; i < G.md.strokes.length; i++) {
    const st = G.md.strokes[i];
    const s = Math.min(G.strokeS[i], st.len);
    cut += s;
    if (s >= st.len - 0.5) done++;
  }
  let pc = 0;
  for (let i = 0; i < G.md.punches.length; i++) if (G.punched[i]) pc++;
  G.cutCountDone = done; G.punchCountDone = pc;
  G.cutRatio = G.md.totalLen > 0 ? cut / G.md.totalLen : 0;
  G.precision = Math.max(0.5, Math.min(1, 1 - G.penalty));
}

function spawnConfetti(x, y, n, spread) {
  const cols = PAPER_SHADES[G.mode === 'cozy' ? G.cozyShade : G.shadeIdx].confetti;
  for (let i = 0; i < (n || 5); i++) {
    if (G.confetti.length > 260) G.confetti.shift();
    const a = -Math.PI / 2 + (Math.random() - 0.5) * (spread || 2.4);
    const sp = 45 + Math.random() * 140;
    G.confetti.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 25,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
      size: 5.5 + Math.random() * 6, col: cols[i % cols.length],
      shape: i % 3, t: 0, life: 1.1 + Math.random() * 0.9, curl: 3 + Math.random() * 5, phase: Math.random() * 6
    });
  }
}

function spawnSparks(x, y, n) {
  for (let i = 0; i < (n || 8); i++) {
    if (G.sparks.length > 180) G.sparks.shift();
    const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 150;
    G.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, r: 1.6 + Math.random() * 2.8, t: 0, life: 0.5 + Math.random() * 0.6 });
  }
}

function addPopup(x, y, text, col, big) {
  const kind = text.split(' ')[0];
  // Replace same-kind transient popup so duplicates never stack
  G.popups = G.popups.filter((p) => p.text.split(' ')[0] !== kind);
  const forbidden = G.popups.map(popupRect);
  const cb = comboBadgeRect(); if (cb) forbidden.push(cb);
  if (G.screen === 'play' && G.phase === 'snip') {
    forbidden.push({ x: G.scissors.x - 38, y: G.scissors.y - 34, w: 76, h: 68 }); // stay clear of scissors pivot
  }
  const probe = { text, big: !!big };
  const offsets = [[0, 0], [0, -46], [0, 46], [-78, -18], [78, -18], [-78, 22], [78, 22], [0, -92], [-130, 0], [130, 0], [0, 92], [-110, -70], [110, -70]];
  let placed = null;
  for (const [dx, dy] of offsets) {
    const cx = Math.max(90, Math.min(VW - 90, x + dx)), cy = Math.max(74, Math.min(VH - 110, y + dy));
    probe.x = cx; probe.y = cy;
    const r = popupRect(probe);
    let hit = false;
    for (const f of forbidden) if (rectsOverlap(r, f, 4)) { hit = true; break; }
    if (!hit) { placed = { x: cx, y: cy }; break; }
  }
  if (!placed) return null; // drop if no clean non-overlapping slot exists
  if (G.popups.length > 8) G.popups.shift();
  const rec = { x: placed.x, y: placed.y, text, col: col || '#ffe08a', t: 0, life: 0.95, big: !!big };
  G.popups.push(rec);
  return rec;
}

// Carve stroke segment [fromS, toS] into persistent D8 holes canvas and return carved length
function carveStrokeTo(si, toS) {
  const st = G.md.strokes[si];
  if (!st) return 0;
  const prev = Math.min(G.strokeS[si], st.len);
  const next = Math.max(prev, Math.min(st.len, toS));
  if (next - prev <= 0.001) return 0;
  const sub = sliceStroke(st, prev, next);
  const h = G.holesCtx;
  h.save();
  h.lineCap = 'round'; h.lineJoin = 'round'; h.strokeStyle = '#000';
  drawPolyD8(h, sub, st.w);
  h.restore();
  G.strokeS[si] = next;
  G.sheetDirty = true;
  computeCutStats();
  return next - prev;
}

function punchHole(pi, opts) {
  if (pi < 0 || pi >= G.md.punches.length || G.punched[pi]) return false;
  const hInfo = G.md.punches[pi];
  G.punched[pi] = 1;
  const h = G.holesCtx;
  h.save(); h.fillStyle = '#000'; drawPunchD8(h, hInfo); h.restore();
  G.sheetDirty = true;
  computeCutStats();
  const sp = localToScreen(hInfo.x, hInfo.y);
  if (!opts || !opts.silent) {
    AudioEng.punch();
    spawnConfetti(sp.x, sp.y, 12, 3.4);
    spawnSparks(sp.x, sp.y, 8);
    G.rings.push({ x: sp.x, y: sp.y, t: 0, life: 0.45, r0: 6, r1: 34 });
    addPopup(sp.x, sp.y - 24, 'POP!', '#ffe08a', false);
  }
  return true;
}

function comboBadgeRect() {
  computeLayout();
  if (G.combo < 3 || G.screen !== 'play' || G.phase !== 'snip' || isLogicPaused()) return null;
  const w = 164, h = 32;
  return { x: L.cx - w / 2, y: L.wApexY - L.wR - 46, w, h };
}

function popupRect(p) {
  const pw = Math.max(44, p.text.length * (p.big ? 11.2 : 8.8) + 14), ph = p.big ? 26 : 22;
  return { x: p.x - pw / 2, y: p.y - ph / 2, w: pw, h: ph, text: p.text };
}

function rectsOverlap(a, b, pad) {
  const k = pad || 0;
  return (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) > -k && (Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)) > -k;
}

// Advance a stroke smoothly with feedback (scissors position, particles, combo, sound)
function advanceStroke(si, ds, fromPointer) {
  const st = G.md.strokes[si];
  if (!st || G.strokeS[si] >= st.len - 0.01) return 0;
  const carved = carveStrokeTo(si, G.strokeS[si] + ds);
  if (carved <= 0) return 0;
  const tipLocal = pointOnStroke(st, G.strokeS[si]);
  const sp = localToScreen(tipLocal.x, tipLocal.y);
  G.scissors.x = sp.x; G.scissors.y = sp.y;
  const pA = localToScreen(tipLocal.x, tipLocal.y);
  const tipAhead = pointOnStroke(st, Math.min(st.len, G.strokeS[si] + 4));
  const pB = localToScreen(tipAhead.x, tipAhead.y);
  G.scissors.angle = Math.atan2(pB.y - pA.y, pB.x - pA.x) || G.scissors.angle;
  G.scissors.active = true; G.scissors.snipAnim += carved * 0.09;

  G.snipSparkleT += carved;
  if (G.snipSparkleT >= 13) {
    G.snipSparkleT = 0;
    spawnConfetti(sp.x, sp.y, 4, 2.2);
  }
  if (G.snipSoundCd <= 0) {
    AudioEng.snip(G.combo);
    G.snipSoundCd = 0.085;
  }
  G.comboIdle = 0; G.pointerNearGuide = true; G.comboPop = Math.max(G.comboPop || 0, 0.18);
  G.comboHold += fromPointer ? 0.04 : 0.07;
  if (G.comboHold >= 0.26) {
    G.comboHold = 0; G.combo++; if (G.combo > G.maxCombo) G.maxCombo = G.combo;
    if (G.combo >= 3 && G.combo % 3 === 0) {
      G.comboPop = 0.34; // anchored combo badge pops in place (no stacked world text)
    }
  }
  if (G.strokeS[si] >= st.len - 0.5 && G.strokeDoneMsg !== si) {
    G.strokeDoneMsg = si;
    spawnSparks(sp.x, sp.y, 10);
  }
  return carved;
}

function keyboardSnip() {
  if (G.phase !== 'snip') return;
  let target = -1;
  for (let k = 0; k < G.md.strokes.length; k++) {
    const idx = (G.keyboardStroke + k) % G.md.strokes.length;
    if (G.strokeS[idx] < G.md.strokes[idx].len - 0.5) { target = idx; break; }
  }
  if (target >= 0) {
    const st = G.md.strokes[target];
    const chunk = Math.max(18, st.len * 0.16);
    advanceStroke(target, chunk, false);
    G.keyboardStroke = (target + 1) % G.md.strokes.length;
    return;
  }
  for (let p = 0; p < G.md.punches.length; p++) {
    if (!G.punched[p]) { punchHole(p); return; }
  }
}

// Auto-Snip 30% golden wave (+30 coins once per paper)
function applyAutoSnipReward() {
  G.rewardBusy = false;
  if (G.boostGranted) {
    showToast('Auto-Snip already used on this paper', 2.0);
    G.lastRewardCount = 0;
    return false;
  }
  G.boostGranted = true; G.autoSnipCoinGranted = true;
  G.lastRewardCount = 1;
  G.coins += 30;
  computeCutStats();
  const remaining = Math.max(0, G.md.totalLen - G.cutRatio * G.md.totalLen);
  G.autoWaveTargetLen = remaining * 0.30;
  G.autoWaveAdded = 0; G.wavePunches = 0;
  G.autoWaveT = 0;
  showToast('+30 Coins · Auto-Snip wave!', 2.4);
  AudioEng.sparkle();
  saveGame();
  return true;
}

function processAutoWave(dt) {
  if (G.autoWaveT < 0) return;
  G.autoWaveT += dt;
  const p = Math.min(1, G.autoWaveT / G.autoWaveDur);
  const targetAdded = G.autoWaveTargetLen * easeInOut(p);
  let delta = targetAdded - G.autoWaveAdded;
  if (delta > 0.01) {
    let left = delta;
    for (let i = 0; i < G.md.strokes.length && left > 0.01; i++) {
      const st = G.md.strokes[i], rem = st.len - G.strokeS[i];
      if (rem <= 0.1) continue;
      const take = Math.min(rem, left);
      advanceStroke(i, take, false);
      left -= take;
    }
    G.autoWaveAdded += delta - left;
  }
  // Punch up to 2 holes during the golden wave
  if ((p >= 0.45 && G.wavePunches < 1) || (p >= 0.8 && G.wavePunches < 2)) {
    for (let i = 0; i < G.md.punches.length; i++) {
      if (!G.punched[i]) { punchHole(i); G.wavePunches++; break; }
    }
  }
  // Golden sweep glow sparks across wedge
  const wx = L.wApexX - L.wR * 0.7 + p * L.wR * 1.4;
  const wy = L.wApexY - L.wR * (0.3 + 0.45 * Math.random());
  spawnSparks(wx, wy, 4);
  if (p >= 1) {
    G.autoWaveT = -1;
    AudioEng.sparkle();
  }
}

function requestReward() {
  if (G.screen !== 'play' || G.phase !== 'snip') return;
  if (G.rewardBusy || G.boostGranted) {
    if (G.boostGranted) showToast('Auto-Snip already used on this paper', 2.0);
    return;
  }
  if (isLogicPaused()) return;
  AudioEng.unlock();
  if (window.GameBridge && GameBridge.mode === 'clean') {
    G.boostGranted = false;
    // Local immediate boost, once per paper, zero ad pause
    applyAutoSnipReward();
    return;
  }
  G.rewardBusy = true;
  try {
    GameBridge.rewarded('auto-snip-30-bonus', function () {
      applyAutoSnipReward();
    }, function (reason) {
      G.rewardBusy = false; G.lastRewardCount = 0;
      G.lastAdReason = reason || 'unavailable';
      if (G.adPauseCount > 0) G.adPauseCount = 0;
      AudioEng.sync();
      showToast('Ad not available right now', 2.6);
    });
  } catch (e) {
    G.rewardBusy = false;
    showToast('Ad not available right now', 2.6);
  }
}

function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

// ---------------- Order Lifecycle ----------------
function lowestUncompletedOrder() {
  for (let i = 0; i < 12; i++) if (SAVE.unlocked[i] && SAVE.orderStars[i] === 0) return i;
  for (let i = 0; i < 12; i++) if (SAVE.unlocked[i]) return i;
  return 0;
}

function startOrder(idx, mode) {
  G.screen = 'play';
  G.mode = mode === 'cozy' ? 'cozy' : 'rush';
  G.orderIdx = ((idx % 12) + 12) % 12;
  G.motif = MOTIFS[G.orderIdx];
  G.md = getMotifData(G.orderIdx);
  G.phase = 'fold';
  G.foldStep = 0; G.foldProg = 0; G.foldAnim = null; G.foldDrag = null; G.foldExitT = -1; G.foldRotOffset = 0;
  G.strokeS = new Float32Array(G.md.strokes.length);
  G.punched = new Uint8Array(G.md.punches.length);
  G.holesCtx.clearRect(0, 0, SHEET, SHEET);
  recomposeSheet();
  computeCutStats();
  G.penalty = 0; G.precision = 1; G.combo = 0; G.maxCombo = 0; G.comboHold = 0; G.comboIdle = 0; G.keyboardStroke = 0;
  G.activeStroke = 0; G.pointerDown = false; G.pointerNearGuide = false;
  G.confetti = []; G.sparks = []; G.popups = []; G.rings = [];
  G.autoWaveT = -1; G.boostGranted = false; G.autoSnipCoinGranted = false; G.lastRewardCount = 0;
  G.rewardBusy = false; G.nextBusy = false; G.finishTimer = -1;
  G.revealT = 0; G.starsEarned = 0; G.earnedCoins = 0; G.starsShown = 0; G.rustlePlayed = 0;
  G.userPaused = false; G.blurPaused = false;
  G.scissors.x = L.wApexX || VW / 2; G.scissors.y = (L.wApexY || VH / 2) - 120; G.scissors.active = false;
  AudioEng.rustle();
  computeLayout(); render();
}

function goMenu() {
  G.screen = 'menu'; G.userPaused = false; G.blurPaused = false; G.pointerDown = false;
  G.galleryDetail = -1;
  computeLayout(); render();
}

function triggerFoldStep(fromP) {
  if (G.screen !== 'play' || G.phase !== 'fold' || G.foldExitT >= 0) return;
  if (G.foldAnim) return;
  AudioEng.unlock();
  const p0 = typeof fromP === 'number' ? fromP : 0;
  G.foldAnim = { from: p0, to: 1, t: 0, dur: 0.45 * (1 - p0) + 0.08 };
  AudioEng.fold();
}

function finishFoldStep() {
  G.foldStep++;
  G.foldProg = 0; G.foldAnim = null; G.foldDrag = null;
  AudioEng.rustle();
  if (G.foldStep >= 3) {
    G.foldStep = 3;
    G.foldExitT = 0;
  }
}

function enterSnipPhase() {
  G.phase = 'snip';
  G.foldExitT = -1;
  G.foldRotOffset = 0;
  computeLayout();
  // Place scissors initially near start of first guide
  const p = pointOnStroke(G.md.strokes[0], 0);
  const sp = localToScreen(p.x, p.y);
  G.scissors.x = sp.x; G.scissors.y = sp.y; G.scissors.active = true;
  render();
}

function startRevealFromSnip() {
  if (G.phase !== 'snip') return;
  computeCutStats();
  G.cutRatio = Math.max(0, Math.min(1, G.cutRatio));
  const pr = G.precision;
  let stars = 1;
  if (G.cutRatio >= 0.93 && pr >= 0.88) stars = 3;
  else if (G.cutRatio >= 0.85) stars = 2;
  G.starsEarned = stars;
  G.earnedCoins = 20 + stars * 10; // 3 stars -> +50 Coins
  G.coins += G.earnedCoins;
  G.cutFinalPct = Math.round(G.cutRatio * 100);
  G.precFinalPct = Math.round(pr * 100);
  if (G.sheetDirty) recomposeSheet();
  // Final crisp paper snapshot for display (keeps exact cut alpha holes)
  G.phase = 'reveal';
  G.revealT = 0; G.starsShown = 0; G.rustlePlayed = 0;
  G.pointerDown = false; G.autoWaveT = -1;
  if (G.mode === 'rush') {
    SAVE.orderStars[G.orderIdx] = Math.max(SAVE.orderStars[G.orderIdx], stars);
    SAVE.unlocked[G.orderIdx] = true;
    if (G.orderIdx + 1 < 12) SAVE.unlocked[G.orderIdx + 1] = true;
  } else {
    SAVE.cozyStars[G.orderIdx] = Math.max(SAVE.cozyStars[G.orderIdx], stars);
  }
  saveGame();
  AudioEng.rustle(); AudioEng.chime();
  computeLayout(); render();
}

function advanceNextPattern() {
  const next = (G.orderIdx + 1) % 12;
  startOrder(next, G.mode);
}

function requestNextPattern() {
  if (G.nextBusy) return;
  AudioEng.unlock();
  G.nextBusy = true;
  try {
    GameBridge.interstitial('next', 'next-pattern', function () {
      advanceNextPattern();
      G.nextBusy = false;
    });
  } catch (e) {
    G.nextBusy = false;
    advanceNextPattern();
  }
}

// ---------------- Buttons & Hit Testing ----------------
function buttonEnabled(b) { return b.enabled !== false; }

function computeButtons() {
  computeLayout();
  const out = [];
  const land = VW / VH >= 1.2;
  const sl = land ? VW * 0.125 : 0, sr = land ? VW * 0.875 : VW;
  const sw = sr - sl;
  const icon = 46;

  // Global music / sfx placement per screen
  function addAudioButtons(y, rightX) {
    const rx = rightX !== undefined ? rightX : sr - 12 - icon;
    out.push({ id: 'musicToggle', x: rx - icon - 12, y, w: icon, h: icon, label: '', icon: 'music', on: G.musicOn });
    out.push({ id: 'sfxToggle', x: rx, y, w: icon, h: icon, label: '', icon: 'sfx', on: G.sfxOn });
  }

  if (isLogicPaused()) {
    // During SDK ad playback or GM pause, no interactive buttons (avoid double-advance); user/blur pause gets overlay buttons
    if (G.adPauseCount > 0 || G.gmPaused) return [];
    const bw = Math.min(300, sw - 48), bx = (sl + sr) / 2 - bw / 2;
    const bh = 52, gap = 12;
    const cx = (sl + sr) / 2;
    if (G.blurPaused) {
      const totalH = bh;
      const y0 = VH / 2 + 18;
      out.push({ id: 'resumeBtn', x: cx - bw / 2, y: y0, w: bw, h: bh, label: 'Resume' });
    } else {
      const totalH = bh * 3 + gap * 2, y0 = VH / 2 - totalH / 2 + 26;
      out.push({ id: 'resumeBtn', x: cx - bw / 2, y: y0, w: bw, h: bh, label: 'Resume' });
      out.push({ id: 'restartOrderBtn', x: cx - bw / 2, y: y0 + bh + gap, w: bw, h: bh, label: 'Restart Order' });
      out.push({ id: 'menuBtn', x: cx - bw / 2, y: y0 + (bh + gap) * 2, w: bw, h: bh, label: 'Main Menu' });
    }
    return out;
  }

  if (G.screen === 'menu') {
    const playW = Math.min(360, sw - 40), px = (sl + sr) / 2 - playW / 2;
    const y2 = VH - 102, y1 = y2 - 14 - 56;
    out.push({ id: 'playBtn', x: px, y: y1, w: playW, h: 56, label: 'PLAY', sub: G.mode === 'cozy' ? '' : 'Order #' + (lowestUncompletedOrder() + 1), primary: true });
    const subW = Math.min(176, (playW - 14) / 2);
    out.push({ id: 'cozyBtn', x: px, y: y2, w: subW, h: 48, label: 'Cozy Cut' });
    out.push({ id: 'galleryBtn', x: px + playW - subW, y: y2, w: subW, h: 48, label: 'Gallery' });
    addAudioButtons(14, sr - 12 - icon);
    return out;
  }

  if (G.screen === 'cozy') {
    out.push({ id: 'cozyBackBtn', x: sl + 12, y: 12, w: land ? 104 : 88, h: 46, label: 'Back' });
    addAudioButtons(12, sr - 12 - icon);
    const shadeY = land ? 66 : 96;
    const shadeW = land ? Math.min(168, (sw - 60) / 3) : (sw - 28 - 24) / 3;
    const shadeGap = 12;
    const totalSW = shadeW * 3 + shadeGap * 2, sx0 = (sl + sr) / 2 - totalSW / 2;
    for (let s = 0; s < 3; s++) {
      const names = ['Vermilion', 'Crimson Rose', 'Festive Gold-Red'];
      out.push({ id: 'shade' + s, x: sx0 + s * (shadeW + shadeGap), y: shadeY, w: shadeW, h: 46, label: names[s], shadeSwatch: s, selected: G.cozyShade === s, fontPx: 13 });
    }
    // 12 motif cards in 4x3 landscape or 3x4 portrait grid inside safe zone
    const gx0 = sl + (land ? 14 : 12), gw = sw - (land ? 28 : 24);
    const top = land ? 122 : 152, bottom = land ? VH - 12 : VH - 22;
    const cols = land ? 4 : 3, rows = land ? 3 : 4, gap = 12;
    const cw = (gw - (cols - 1) * gap) / cols, ch = (bottom - top - (rows - 1) * gap) / rows;
    for (let i = 0; i < 12; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      out.push({ id: 'cozyPick' + i, x: gx0 + c * (cw + gap), y: top + r * (ch + gap), w: cw, h: ch, label: MOTIFS[i].name, isCard: true, motifIdx: i, stars: SAVE.cozyStars[i], unlocked: true, shade: G.cozyShade });
    }
    return out;
  }

  if (G.screen === 'gallery') {
    if (G.galleryDetail >= 0) {
      const bw = Math.min(200, (sw - 48) / 2), cx = (sl + sr) / 2, y = VH - 88;
      out.push({ id: 'detailCutBtn', x: cx - bw - 8, y, w: bw, h: 52, label: 'Cut Again', primary: true });
      out.push({ id: 'detailCloseBtn', x: cx + 8, y, w: bw, h: 52, label: 'Back' });
      return out;
    }
    const pageStart = G.galleryPage * 6;
    // Landscape 3x2 cards; portrait 2x3 cards (6 per page on all viewports)
    const cols = land ? 3 : 2, rows = land ? 2 : 3, gap = land ? 14 : 12;
    const gx0 = sl + (land ? 14 : 12), gw = sw - (land ? 28 : 24);
    const top = land ? 108 : 112, bottom = VH - (land ? 78 : 86);
    const cw = (gw - (cols - 1) * gap) / cols, ch = (bottom - top - (rows - 1) * gap) / rows;
    for (let k = 0; k < 6; k++) {
      const idx = pageStart + k;
      if (idx >= 12) break;
      const r = Math.floor(k / cols), c = k % cols;
      out.push({
        id: 'gallerySlot' + idx, x: gx0 + c * (cw + gap), y: top + r * (ch + gap), w: cw, h: ch,
        label: MOTIFS[idx].name, isCard: true, galleryCard: true, motifIdx: idx,
        stars: SAVE.orderStars[idx], unlocked: !!SAVE.unlocked[idx]
      });
    }
    // Bottom navigation row
    const by = VH - (land ? 66 : 74), bh = 50;
    const padX = land ? sl + 14 : 12;
    const bwBack = land ? 130 : 114, bwNav = land ? 120 : 114;
    if (land) {
      const totW = bwBack + bwNav * 2 + 28, gx = (sl + sr) / 2 - totW / 2;
      out.push({ id: 'galleryBackBtn', x: gx, y: by, w: bwBack, h: bh, label: 'Menu' });
      out.push({ id: 'galleryPrevBtn', x: gx + bwBack + 14, y: by, w: bwNav, h: bh, label: 'Prev' });
      out.push({ id: 'galleryNextBtn', x: gx + bwBack + bwNav + 28, y: by, w: bwNav, h: bh, label: 'Next' });
    } else {
      const avail = VW - 24, w1 = (avail - 24) / 3;
      out.push({ id: 'galleryBackBtn', x: 12, y: by, w: w1, h: bh, label: 'Menu' });
      out.push({ id: 'galleryPrevBtn', x: 12 + w1 + 12, y: by, w: w1, h: bh, label: 'Prev' });
      out.push({ id: 'galleryNextBtn', x: 12 + (w1 + 12) * 2, y: by, w: w1, h: bh, label: 'Next' });
    }
    addAudioButtons(12, sr - 12 - icon);
    return out;
  }

  if (G.screen === 'play' && G.phase === 'fold') {
    out.push({ id: 'foldBtn', x: (sl + sr) / 2 - Math.min(270, sw * 0.5) / 2, y: VH - 74, w: Math.min(270, sw - 24), h: 54, label: 'Fold Paper', sub: 'Step ' + Math.min(3, G.foldStep + 1) + '/3 · drag or Space', primary: true });
    out.push({ id: 'pauseBtn', x: sr - 12 - icon, y: 14, w: icon, h: icon, label: '', icon: 'pause' });
    addAudioButtons(14, sr - 12 - icon - icon - 12);
    return out;
  }

  if (G.screen === 'play' && G.phase === 'snip') {
    const padX = land ? sl + 14 : 14, rowW = sw - (land ? 28 : 28);
    const bh = land ? 52 : 54;
    const yB = VH - (land ? 70 : 82);
    if (land) {
      const rewardW = Math.min(248, rowW * 0.44), unfoldW = Math.min(178, rowW * 0.31);
      out.push({ id: 'rewardBtn', x: padX, y: yB, w: rewardW, h: bh, label: GameBridge.mode === 'clean' ? 'Auto-Snip Boost' : 'Watch Ad: Auto-Snip 30%', sub: '+30 Coins', reward: true, enabled: !G.boostGranted, fontPx: land && rowW < 640 ? 14.5 : 15.5 });
      out.push({ id: 'unfoldBtn', x: sr - (land ? 14 : 14) - unfoldW, y: yB, w: unfoldW, h: bh, label: 'Unfold Reveal', primary: true, enabled: G.cutRatio >= 0.85, fontPx: 16 });
    } else {
      out.push({ id: 'rewardBtn', x: padX, y: VH - 152, w: rowW, h: 54, label: GameBridge.mode === 'clean' ? 'Auto-Snip Boost' : 'Watch Ad: Auto-Snip 30%', sub: '+30 Coins', reward: true, enabled: !G.boostGranted, fontPx: 16 });
      out.push({ id: 'unfoldBtn', x: padX, y: VH - 86, w: rowW, h: 54, label: 'Unfold Reveal', primary: true, enabled: G.cutRatio >= 0.85, fontPx: 17 });
    }
    out.push({ id: 'pauseBtn', x: sr - 12 - icon, y: 14, w: icon, h: icon, label: '', icon: 'pause' });
    addAudioButtons(14, sr - 12 - icon - icon - 12);
    return out;
  }

  if (G.screen === 'play' && G.phase === 'reveal') {
    if (land) {
      const bh = 50, yB = VH - 64;
      const nextW = Math.min(244, sw * 0.32), galW = Math.min(142, sw * 0.19), repW = Math.min(120, sw * 0.16);
      const totalW = nextW + galW + repW + 24, x0 = (sl + sr) / 2 - totalW / 2;
      out.push({ id: 'nextPatternBtn', x: x0, y: yB, w: nextW, h: bh, label: 'Next Pattern', primary: true });
      out.push({ id: 'revealGalleryBtn', x: x0 + nextW + 12, y: yB, w: galW, h: bh, label: 'Gallery' });
      out.push({ id: 'replayBtn', x: x0 + nextW + galW + 24, y: yB, w: repW, h: bh, label: 'Replay' });
    } else {
      const w = VW - 32, x = 16;
      out.push({ id: 'nextPatternBtn', x, y: VH - 224, w, h: 52, label: 'Next Pattern', primary: true });
      out.push({ id: 'revealGalleryBtn', x, y: VH - 160, w, h: 50, label: 'Gallery' });
      out.push({ id: 'replayBtn', x, y: VH - 98, w, h: 50, label: 'Replay' });
    }
    addAudioButtons(14, sr - 12 - icon);
    return out;
  }
  return out;
}

function hudRects() {
  computeLayout();
  const land = VW / VH >= 1.2;
  const sl = land ? VW * 0.125 : 0, sr = land ? VW * 0.875 : VW, sw = sr - sl;
  const out = [];
  if (isLogicPaused()) {
    const w = Math.min(sw - 36, 480);
    out.push({ id: 'pauseTitle', x: (sl + sr) / 2 - w / 2, y: VH / 2 - (G.blurPaused ? 74 : 108), w, h: 36 });
    return out;
  }
  if (G.screen === 'menu') {
    const y2 = VH - 102, y1 = y2 - 14 - 56;
    const fontPx = Math.min(46, (sw - 24) / 11.5);
    const tagY = y1 - 18, titleBase = tagY - 32;
    const heroBottom = titleBase - fontPx - 18;
    out.push({ id: 'titleText', x: sl + 8, y: titleBase - fontPx, w: sw - 16, h: fontPx + 4 });
    out.push({ id: 'taglineText', x: sl + 8, y: tagY - 18, w: sw - 16, h: 22 });
    out.push({ id: 'hintText', x: sl + 6, y: VH - 40, w: sw - 12, h: 24 });
    out.push({ id: 'coinPill', x: sl + 12, y: 15, w: 122, h: 42 });
    return out;
  }
  if (G.screen === 'gallery' && G.galleryDetail < 0) {
    if (land) out.push({ id: 'galleryHeader', x: sl + 116, y: 14, w: Math.max(80, sw - 116 - 130), h: 40 });
    else out.push({ id: 'galleryHeader', x: sl + 14, y: 14, w: Math.max(100, sw - 14 - 122), h: 40 });
    return out;
  }
  if (G.screen === 'gallery' && G.galleryDetail >= 0) {
    const r = Math.min(VH * 0.23, (sw - 60) * 0.3);
    out.push({ id: 'detailTitle', x: sl + 16, y: 20, w: sw - 32, h: 40 });
    return out;
  }
  if (G.screen === 'cozy') {
    if (land) out.push({ id: 'cozyTitle', x: sl + 126, y: 14, w: Math.max(60, sw - 126 - 130), h: 40 });
    else out.push({ id: 'cozyTitle', x: sl + 8, y: 62, w: sw - 16, h: 28 });
    return out;
  }
  if (G.screen === 'play' && G.phase === 'fold') {
    const iconsLeft = sr - 12 - 46 * 3 - 24;
    out.push({ id: 'foldHud', x: sl + 12, y: 14, w: Math.max(170, Math.min(340, iconsLeft - (sl + 12) - 8)), h: 46 });
    return out;
  }
  if (G.screen === 'play' && G.phase === 'snip') {
    const iconTotal = 46 * 3 + 24;
    const hudW = Math.min(sw - 14 - iconTotal - 22, 410);
    out.push({ id: 'snipHud', x: sl + 14, y: 14, w: hudW, h: 52 });
    const yB = land ? VH - 70 : VH - 152;
    const pillW = Math.min(land ? 380 : VW - 32, sw - 28);
    out.push({ id: 'toolPill', x: (sl + sr) / 2 - pillW / 2, y: yB - 46, w: pillW, h: 34 });
    return out;
  }
  if (G.screen === 'play' && G.phase === 'reveal') {
    const topY = land ? 16 : 72;
    const mbW = land ? Math.min(420, sw - 248) : Math.min(360, sw - 32); out.push({ id: 'motifBanner', x: (sl + sr) / 2 - mbW / 2, y: topY, w: mbW, h: 40 });
    const yStats = land ? VH - 122 : VH - 280;
    out.push({ id: 'statsPill', x: (sl + sr) / 2 - Math.min(430, sw - 32) / 2, y: yStats, w: Math.min(430, sw - 32), h: 34 });
    return out;
  }
  return out;
}

function handleButton(id) {
  AudioEng.unlock();
  if (id === 'musicToggle') { G.musicOn = !G.musicOn; saveGame(); AudioEng.sync(); return; }
  if (id === 'sfxToggle') { G.sfxOn = !G.sfxOn; saveGame(); AudioEng.sync(); AudioEng.tap(); return; }
  if (isLogicPaused()) {
    if (id === 'resumeBtn') {
      if (!G.gmPaused && G.adPauseCount === 0) { G.blurPaused = false; G.userPaused = false; AudioEng.unlock(); AudioEng.sync(); }
    } else if (id === 'restartOrderBtn' && !G.blurPaused) {
      startOrder(G.orderIdx, G.mode);
    } else if (id === 'menuBtn' && !G.blurPaused) {
      goMenu();
    }
    return;
  }
  if (id === 'playBtn') { startOrder(G.mode === 'rush' ? lowestUncompletedOrder() : 0, G.mode); return; }
  if (G.screen === 'menu') {
    if (id === 'cozyBtn') { G.screen = 'cozy'; G.galleryDetail = -1; AudioEng.tap(); computeLayout(); render(); return; }
    if (id === 'galleryBtn') { G.screen = 'gallery'; G.galleryPage = 0; G.galleryDetail = -1; AudioEng.tap(); computeLayout(); render(); return; }
  }
  if (G.screen === 'cozy') {
    if (id === 'cozyBackBtn') { goMenu(); return; }
    if (id.indexOf('shade') === 0) {
      G.cozyShade = Number(id.slice(5)) || 0; saveGame(); AudioEng.rustle(); return;
    }
    if (id.indexOf('cozyPick') === 0) {
      const idx = Number(id.slice(8)); if (isFinite(idx)) startOrder(idx, 'cozy');
      return;
    }
  }
  if (G.screen === 'gallery') {
    if (G.galleryDetail >= 0) {
      if (id === 'detailCloseBtn') { G.galleryDetail = -1; AudioEng.tap(); return; }
      if (id === 'detailCutBtn') { startOrder(G.galleryDetail, 'cozy'); return; }
      return;
    }
    if (id === 'galleryBackBtn') { goMenu(); return; }
    if (id === 'galleryPrevBtn') { G.galleryPage = (G.galleryPage + 1) % 2; AudioEng.tap(); return; }
    if (id === 'galleryNextBtn') { G.galleryPage = (G.galleryPage + 1) % 2; AudioEng.tap(); return; }
    if (id.indexOf('gallerySlot') === 0) {
      const idx = Number(id.slice(11));
      if (!SAVE.unlocked[idx]) {
        showToast('Locked — finish Rush #' + idx + ' or play it in Cozy Cut', 2.8);
        AudioEng.tap();
        return;
      }
      G.galleryDetail = idx; AudioEng.tap(); return;
    }
  }
  if (G.screen === 'play') {
    if (id === 'pauseBtn') { if (G.adPauseCount === 0 && !G.gmPaused) { G.userPaused = true; G.pointerDown = false; AudioEng.sync(); AudioEng.tap(); } return; }
    if (G.phase === 'fold' && id === 'foldBtn') { triggerFoldStep(G.foldDrag ? G.foldDrag.p : 0); return; }
    if (G.phase === 'snip') {
      if (id === 'rewardBtn') { requestReward(); return; }
      if (id === 'unfoldBtn') {
        computeCutStats();
        if (G.cutRatio >= 0.85) startRevealFromSnip();
        else { showToast('Snip at least 85% to unfold (' + Math.floor(G.cutRatio * 100) + '% now)', 2.4); AudioEng.tap(); }
        return;
      }
    }
    if (G.phase === 'reveal') {
      if (id === 'nextPatternBtn') { requestNextPattern(); return; }
      if (id === 'revealGalleryBtn') { G.screen = 'gallery'; G.galleryPage = G.orderIdx >= 6 ? 1 : 0; G.galleryDetail = -1; AudioEng.tap(); return; }
      if (id === 'replayBtn') { startOrder(G.orderIdx, G.mode); return; }
    }
  }
}

// ---------------- Input ----------------
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  let cx = e.clientX, cy = e.clientY;
  if (e.touches && e.touches.length) { cx = e.touches[0].clientX; cy = e.touches[0].clientY; }
  else if (e.changedTouches && e.changedTouches.length) { cx = e.changedTouches[0].clientX; cy = e.changedTouches[0].clientY; }
  return { x: (cx - r.left) * (VW / r.width), y: (cy - r.top) * (VH / r.height) };
}

// Fold drag handle geometry in screen coords
function foldHandleGeom() {
  const c = L.foldCx, cy = L.foldCy, A = L.foldA;
  if (G.foldStep === 0) {
    return { sx: c, sy: cy + A * 0.62, ex: c, ey: cy - A * 0.52, lineX0: c - A, lineY0: cy, lineX1: c + A, lineY1: cy };
  } else if (G.foldStep === 1) {
    return { sx: c - A * 0.62, sy: cy - A * 0.5, ex: c + A * 0.52, ey: cy - A * 0.5, lineX0: c, lineY0: cy - A, lineX1: c, lineY1: cy };
  } else {
    // Diagonal fold from center (c, cy) to (c+A, cy-A): moving corner (c+A*0.62, cy - A*0.12)? Start in bottom-right triangle (c + A*0.62, cy - A*0.08) -> target (c + A*0.08, cy - A*0.62)
    return { sx: c + A * 0.62, sy: cy - A * 0.1, ex: c + A * 0.1, ey: cy - A * 0.62, lineX0: c, lineY0: cy, lineX1: c + A, lineY1: cy - A };
  }
}

function onPointerDown(x, y) {
  G.pointerX = x; G.pointerY = y; G.lastPX = x; G.lastPY = y; G.pointerActive = true; G.pointerDown = true;
  AudioEng.unlock();

  // Blur pause: tapping anywhere (outside pause buttons handled below) resumes immediately
  if (G.blurPaused && G.adPauseCount === 0 && !G.gmPaused) {
    const btns = computeButtons();
    let onBtn = false;
    for (const b of btns) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) onBtn = true;
    if (!onBtn) { G.blurPaused = false; AudioEng.sync(); AudioEng.tap(); G.pointerDown = false; return; }
  }

  const btns = computeButtons();
  for (let i = btns.length - 1; i >= 0; i--) {
    const b = btns[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      handleButton(b.id);
      G.pointerDown = false;
      return;
    }
  }

  if (isLogicPaused() || G.screen !== 'play') { G.pointerDown = false; return; }

  if (G.phase === 'fold' && G.foldStep < 3 && G.foldExitT < 0) {
    G.foldDrag = { startX: x, startY: y, p: 0 };
    return;
  }

  if (G.phase === 'snip') {
    const sc = wedgeScale();
    // 1. Check punch circles within 34px snap
    let bestPunch = -1, bestPD = 1e9;
    for (let i = 0; i < G.md.punches.length; i++) {
      if (G.punched[i]) continue;
      const hInfo = G.md.punches[i], sp = localToScreen(hInfo.x, hInfo.y);
      const d = Math.hypot(x - sp.x, y - sp.y);
      if (d <= 34 && d < bestPD) { bestPD = d; bestPunch = i; }
    }
    if (bestPunch >= 0) {
      punchHole(bestPunch);
      G.pointerDown = false;
      return;
    }
    // 2. Find nearest incomplete guide stroke within snap radius 30px
    const loc = screenToLocal(x, y);
    let bestS = -1, bestDist = 1e9, bestProjS = 0;
    for (let i = 0; i < G.md.strokes.length; i++) {
      if (G.strokeS[i] >= G.md.strokes[i].len - 0.5) continue;
      const c = closestOnStroke(G.md.strokes[i], loc.x, loc.y);
      const dsPx = c.dist * sc;
      if (dsPx <= 32 && dsPx < bestDist) { bestDist = dsPx; bestS = i; bestProjS = c.s; }
    }
    G.activeStroke = bestS >= 0 ? bestS : nextIncompleteStroke();
    G.pointerNearGuide = bestS >= 0;
    if (bestS >= 0) {
      const st = G.md.strokes[bestS];
      // Catch up slightly toward where grabbed along guide so snipping starts under scissors
      if (bestProjS > G.strokeS[bestS] && bestProjS - G.strokeS[bestS] < 60) {
        advanceStroke(bestS, Math.min(14, bestProjS - G.strokeS[bestS]), true);
      }
    } else if (loc.inWedge) {
      G.toolHintOverride = 'scissors';
    }
  }
}

function nextIncompleteStroke() {
  for (let k = 0; k < G.md.strokes.length; k++) {
    const i = (G.keyboardStroke + k) % G.md.strokes.length;
    if (G.strokeS[i] < G.md.strokes[i].len - 0.5) return i;
  }
  return 0;
}

function onPointerMove(x, y) {
  const ox = G.pointerX, oy = G.pointerY;
  G.pointerX = x; G.pointerY = y; G.pointerActive = true;
  if (!G.pointerDown || isLogicPaused() || G.screen !== 'play') return;

  if (G.phase === 'fold' && G.foldDrag && !G.foldAnim && G.foldExitT < 0) {
    const h = foldHandleGeom();
    const dx = h.ex - h.sx, dy = h.ey - h.sy, l2 = dx * dx + dy * dy;
    const p = l2 > 0 ? ((x - h.sx) * dx + (y - h.sy) * dy) / l2 : 0;
    G.foldDrag.p = Math.max(0, Math.min(1, p));
    G.foldProg = G.foldDrag.p;
    return;
  }

  if (G.phase === 'snip') {
    const sc = wedgeScale();
    const moveDist = Math.hypot(x - ox, y - oy);
    // Auto-switch tool pill hint when near punch circle
    const loc = screenToLocal(x, y);
    let nearPunch = false;
    for (let i = 0; i < G.md.punches.length; i++) {
      if (G.punched[i]) continue;
      const sp = localToScreen(G.md.punches[i].x, G.md.punches[i].y);
      if (Math.hypot(x - sp.x, y - sp.y) <= 34) nearPunch = true;
    }
    G.pointerNearPunch = nearPunch;

    let si = G.activeStroke;
    if (si < 0 || G.strokeS[si] >= G.md.strokes[si].len - 0.5) {
      si = nextIncompleteStroke(); G.activeStroke = si;
    }
    const st = G.md.strokes[si];
    if (st && G.strokeS[si] < st.len - 0.5) {
      const cl = closestOnStroke(st, loc.x, loc.y);
      const dPx = cl.dist * sc;
      if (dPx <= 34) {
        G.pointerNearGuide = true;
        G.activeTool = 'scissors';
        const sNow = G.strokeS[si];
        const ahead = cl.s - sNow;
        // Distance-based advance along guide capped per frame for controlled speed
        let adv = 0;
        if (ahead > 0 && ahead < 120) adv = Math.min(ahead, 120 * 0.16 + moveDist / sc * 0.85, 22);
        else adv = Math.min(3.2, 140 * 0.016);
        if (adv > 0) advanceStroke(si, adv, true);
        G.scissors.active = true;
      } else {
        G.pointerNearGuide = false;
        if (loc.inWedge && moveDist > 0.5) G.penalty = Math.min(0.5, G.penalty + moveDist * 0.00006);
        G.scissors.x = x; G.scissors.y = y; G.scissors.active = true;
      }
      computeCutStats();
    }
  }
}

function onPointerUp(x, y) {
  if (x !== undefined) { G.pointerX = x; G.pointerY = y; }
  if (G.foldDrag && G.screen === 'play' && G.phase === 'fold' && !G.foldAnim) {
    const p = G.foldDrag.p;
    // A clean click/tap on the fold handle or small drag triggers fold too
    G.foldDrag = null;
    if (p >= 0.35) { G.foldAnim = { from: p, to: 1, t: 0, dur: 0.45 * (1 - p) + 0.06 }; AudioEng.fold(); }
    else if (p < 0.04) { triggerFoldStep(0); } // simple tap triggers smooth fold
    else { G.foldAnim = { from: p, to: 0, t: 0, dur: 0.22, springBack: true }; }
  }
  G.pointerDown = false; G.pointerNearGuide = false; G.pointerNearPunch = false;
}

function canvasPointFromTouchList(e) { return canvasPoint(e); }

canvas.addEventListener('mousedown', (e) => { const p = canvasPoint(e); onPointerDown(p.x, p.y); });
window.addEventListener('mousemove', (e) => { const p = canvasPoint(e); onPointerMove(p.x, p.y); });
window.addEventListener('mouseup', (e) => { const p = canvasPoint(e); onPointerUp(p.x, p.y); });
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); const p = canvasPointFromTouchList(e); onPointerDown(p.x, p.y); }, { passive: false });
window.addEventListener('touchmove', (e) => { if (G.pointerDown) e.preventDefault(); const p = canvasPointFromTouchList(e); onPointerMove(p.x, p.y); }, { passive: false });
window.addEventListener('touchend', (e) => { e.preventDefault(); const p = canvasPointFromTouchList(e); onPointerUp(p.x, p.y); }, { passive: false });

window.addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === ' ') e.preventDefault();
  AudioEng.unlock();
  if (k === 'm' || k === 'M') { handleButton('musicToggle'); return; }
  if (k === 's' || k === 'S' || k === 'n' || k === 'N') { handleButton('sfxToggle'); return; }
  if (k === 'Escape' || k === 'p' || k === 'P') {
    if (G.gmPaused || G.adPauseCount > 0) return;
    if (G.blurPaused || G.userPaused) { G.blurPaused = false; G.userPaused = false; AudioEng.sync(); return; }
    if (G.screen === 'gallery' && G.galleryDetail >= 0) { G.galleryDetail = -1; return; }
    if (G.screen === 'gallery' || G.screen === 'cozy') { goMenu(); return; }
    if (G.screen === 'play') { G.userPaused = true; G.pointerDown = false; AudioEng.sync(); }
    return;
  }
  if (G.blurPaused || G.userPaused) {
    if ((k === ' ' || k === 'Enter') && !G.gmPaused && G.adPauseCount === 0) {
      G.blurPaused = false; G.userPaused = false; AudioEng.sync(); AudioEng.tap();
    }
    return;
  }
  if (k === 'r' || k === 'R') {
    if (G.screen === 'play') startOrder(G.orderIdx, G.mode);
    return;
  }
  if (k === ' ') {
    if (G.screen === 'menu') { startOrder(lowestUncompletedOrder(), 'rush'); return; }
    if (G.screen === 'play' && !isLogicPaused()) {
      if (G.phase === 'fold') triggerFoldStep(G.foldDrag ? G.foldDrag.p : 0);
      else if (G.phase === 'snip') keyboardSnip();
    }
  }
});

function triggerBlurPause() {
  G.blurPaused = true; G.pointerDown = false; G.foldDrag = null;
  AudioEng.sync();
}
window.addEventListener('blur', triggerBlurPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) triggerBlurPause(); });
window.addEventListener('resize', () => { resizeCanvas(); computeLayout(); render(); });

// ---------------- Main Logic Step ----------------
function stepLogic(dt) {
  AudioEng.sync();
  if (isLogicPaused()) return;
  G.time += dt;
  if (G.toastT > 0) { G.toastT -= dt; if (G.toastT <= 0) G.toast = ''; }
  if (G.comboPop > 0) G.comboPop = Math.max(0, G.comboPop - dt);
  if (G.snipSoundCd > 0) G.snipSoundCd -= dt;
  G.scissors.open = 0.18 + 0.16 * (0.5 + 0.5 * Math.sin(G.scissors.snipAnim * 2.6));

  // Particles, sparks, popups, rings
  for (let i = G.confetti.length - 1; i >= 0; i--) {
    const f = G.confetti[i]; f.t += dt;
    f.vy += 260 * dt; f.vx *= (1 - 1.8 * dt);
    f.x += (f.vx + Math.sin(f.t * f.curl + f.phase) * 38) * dt; f.y += f.vy * dt;
    f.rot += f.vr * dt;
    if (f.t >= f.life) G.confetti.splice(i, 1);
  }
  for (let i = G.sparks.length - 1; i >= 0; i--) {
    const s = G.sparks[i]; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 70 * dt;
    if (s.t >= s.life) G.sparks.splice(i, 1);
  }
  for (let i = G.popups.length - 1; i >= 0; i--) {
    const p = G.popups[i]; p.t += dt; p.y -= 28 * dt;
    if (p.t >= p.life) G.popups.splice(i, 1);
  }
  for (let i = G.rings.length - 1; i >= 0; i--) {
    G.rings[i].t += dt; if (G.rings[i].t >= G.rings[i].life) G.rings.splice(i, 1);
  }

  if (G.screen === 'menu') {
    G.menuMotifT += dt;
    if (G.menuMotifT >= 9) { G.menuMotifT = 0; G.menuMotif = (G.menuMotif + 1) % 12; }
    return;
  }
  if (G.screen !== 'play') return;

  if (G.phase === 'fold') {
    if (G.foldAnim) {
      G.foldAnim.t += dt;
      const p = Math.min(1, G.foldAnim.t / G.foldAnim.dur);
      G.foldProg = G.foldAnim.from + (G.foldAnim.to - G.foldAnim.from) * easeInOut(p);
      if (p >= 1) {
        const back = G.foldAnim.springBack;
        G.foldAnim = null;
        if (back) G.foldProg = 0;
        else finishFoldStep();
      }
    } else if (G.foldExitT >= 0) {
      G.foldExitT += dt;
      // Smoothly rotate wedge bisector from -67.5deg to straight up (-90deg) and enlarge toward cutting mat
      if (G.foldExitT >= 0.5) enterSnipPhase();
    }
  } else if (G.phase === 'snip') {
    processAutoWave(dt);
    // Combo decay when idle
    G.comboIdle += dt;
    if (G.comboIdle > 1.3) { G.combo = 0; G.comboHold = 0; }
    G.pointerNearGuide = false;
    // Continuous hold-snipping when pointer held near guide (real-time only via stepLogic dt)
    if (G.pointerDown && G.activeStroke >= 0) {
      const si = G.activeStroke, st = G.md.strokes[si];
      if (G.strokeS[si] < st.len - 0.5) {
        const loc = screenToLocal(G.pointerX, G.pointerY);
        const cl = closestOnStroke(st, loc.x, loc.y);
        if (cl.dist * wedgeScale() <= 34) {
          const extra = Math.max(0, Math.min(cl.s - G.strokeS[si], 40));
          advanceStroke(si, Math.min(5.5, 150 * dt) + extra * 0.12, false);
        }
      } else {
        const nx = nextIncompleteStroke();
        if (G.strokeS[nx] < G.md.strokes[nx].len - 0.5) G.activeStroke = nx;
      }
    }
    computeCutStats();
    if (G.cutRatio >= 0.9985 && G.autoWaveT < 0) {
      G.finishTimer = G.finishTimer < 0 ? 0 : G.finishTimer + dt;
      if (G.finishTimer >= 0.6) { startRevealFromSnip(); return; }
    } else if (G.cutRatio < 0.9985) {
      G.finishTimer = -1;
    }
  } else if (G.phase === 'reveal') {
    G.revealT += dt;
    if (G.revealT >= 0.2 && G.rustlePlayed < 1) { G.rustlePlayed = 1; AudioEng.rustle(); }
    if (G.revealT >= 0.65 && G.rustlePlayed < 2) { G.rustlePlayed = 2; AudioEng.rustle(); }
    const thresholds = [0.85, 1.08, 1.31];
    let shown = 0;
    for (let i = 0; i < G.starsEarned; i++) if (G.revealT >= thresholds[i]) shown = i + 1;
    if (shown > G.starsShown) { for (let k = G.starsShown; k < shown; k++) AudioEng.starPop(k); G.starsShown = shown; }
  }
}

// ---------------- GameBridge SDK Wiring ----------------
if (window.GameBridge && typeof GameBridge.init === 'function') {
  try {
    GameBridge.init({
      setAdPaused: function (flag) {
        G.adPauseCount = flag ? 1 : 0;
        if (flag) G.pointerDown = false;
        AudioEng.sync();
      },
      onExternalPause: function (flag) {
        G.gmPaused = !!flag;
        if (flag) G.pointerDown = false;
        AudioEng.sync();
      },
      onSdkReady: function () {}
    });
  } catch (e) {}
}

function resizeCanvas() {
  VW = window.innerWidth || 1280; VH = window.innerHeight || 720;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(VW * DPR); canvas.height = Math.round(VH * DPR);
  canvas.style.width = VW + 'px'; canvas.style.height = VH + 'px';
}

// ---------------- Test / Capture / Automation API ----------------
window.__game = {
  state() {
    computeLayout();
    const btns = computeButtons().map((b) => ({ id: b.id, x: b.x, y: b.y, w: b.w, h: b.h, label: b.label || '', sub: b.sub || '', enabled: b.enabled !== false, locked: !!(b.isCard && b.unlocked === false) }));
    const hud = hudRects().map((h) => ({ id: h.id, x: h.x, y: h.y, w: h.w, h: h.h }));
    const fh = foldHandleGeom();
    return {
      screen: G.screen, phase: G.phase, mode: G.mode,
      orderIdx: G.orderIdx, level: G.orderIdx + 1, motifName: G.motif.name, artName: G.motif.name,
      foldStep: G.foldStep, foldProg: G.foldProg, foldsDone: G.foldStep,
      cutRatio: G.cutRatio, cutPct: G.cutRatio * 100, progressPct: G.phase === 'fold' ? G.foldStep * 33.3 + G.foldProg * 33.3 : G.phase === 'snip' ? G.cutRatio * 100 : 100,
      precision: G.precision, precisionPct: G.precision * 100,
      strokesDone: G.cutCountDone, totalStrokes: G.md.strokes.length,
      holesPunched: G.punchCountDone, totalPunches: G.md.punches.length,
      unfoldEnabled: G.cutRatio >= 0.85,
      combo: G.combo, maxCombo: G.maxCombo,
      coins: G.coins, totalStars: totalStars(), orderStars: SAVE.orderStars.slice(), cozyStars: SAVE.cozyStars.slice(),
      unlocked: unlockedCount(), unlockedArr: SAVE.unlocked.slice(),
      starsEarned: G.starsEarned, earnedCoins: G.earnedCoins, starsShown: G.starsShown, revealT: G.revealT,
      musicOn: G.musicOn, sfxOn: G.sfxOn,
      userPaused: G.userPaused, blurPaused: G.blurPaused, gmPaused: G.gmPaused,
      adPaused: G.adPauseCount > 0, adPauseCount: G.adPauseCount,
      paused: isLogicPaused(),
      particles: G.confetti.length + G.sparks.length, confettiCount: G.confetti.length, flakeCount: G.confetti.length, sparkCount: G.sparks.length,
      autoWaveActive: G.autoWaveT >= 0, autoWaveT: G.autoWaveT,
      boostGranted: G.boostGranted, autoSnipCoinGranted: G.autoSnipCoinGranted, autoGildCoinGranted: G.autoSnipCoinGranted,
      rewardBusy: G.rewardBusy, nextBusy: G.nextBusy, lastRewardCount: G.lastRewardCount, lastAdReason: G.lastAdReason,
      toast: G.toast, galleryDetail: G.galleryDetail, galleryPage: G.galleryPage, shade: G.cozyShade, shadeName: PAPER_SHADES[G.cozyShade].name,
      bridgeMode: window.GameBridge ? GameBridge.mode : 'none',
      buttons: btns, hud, safeZone: { x: VW / VH >= 1.2 ? VW * 0.125 : 0, y: 0, w: VW / VH >= 1.2 ? VW * 0.75 : VW, h: VH },
      foldHandle: { sx: fh.sx, sy: fh.sy, ex: fh.ex, ey: fh.ey },
      wedge: { apexX: L.wApexX, apexY: L.wApexY, r: L.wR },
      scissors: { x: G.scissors.x, y: G.scissors.y, angle: G.scissors.angle },
      sweetSpot: { x: G.scissors.x, y: G.scissors.y }
    };
  },
  stepSeconds(dt) {
    let left = Math.max(0, dt);
    while (left > 0.00001) { const s = Math.min(1 / 60, left); stepLogic(s); left -= s; }
    computeLayout(); render();
  },
  setManualStep(v) { G.manualStep = !!v; },
  renderNow() { computeLayout(); render(); },
  tapButton(id) { handleButton(id); computeLayout(); render(); },
  buttonRect(id) { const b = computeButtons().find((x) => x.id === id); return b ? { x: b.x, y: b.y, w: b.w, h: b.h, label: b.label, enabled: b.enabled !== false } : null; },
  resetSave() {
    const d = defaultSave();
    SAVE.coins = 0; SAVE.orderStars = d.orderStars; SAVE.cozyStars = d.cozyStars; SAVE.unlocked = d.unlocked; SAVE.shade = 0;
    G.coins = 0; G.shadeIdx = 0; G.cozyShade = 0; saveGame();
  },
  unlockAllGallery() { for (let i = 0; i < 12; i++) SAVE.unlocked[i] = true; saveGame(); },
  goMenu() { goMenu(); },
  startForCapture(orderNum, mode, artIdx) {
    const idx = typeof artIdx === 'number' ? artIdx : (orderNum - 1);
    startOrder(idx, mode || 'rush');
  },
  openPattern(i, mode) { startOrder(i, mode || 'rush'); },
  // Skip fold stage cleanly into snip for screenshots & scripted media
  enterSnip() { enterSnipPhase(); render(); },
  // Set specific stroke progress (0..1 per stroke) or overall target cut ratio
  setupSnip(cutFrac, preConfetti, motifIdx, mode) {
    if (typeof motifIdx === 'number') startOrder(motifIdx, mode || 'rush');
    if (G.phase === 'fold') enterSnipPhase();
    const frac = cutFrac === undefined ? 0.35 : cutFrac;
    for (let i = 0; i < G.md.strokes.length; i++) G.strokeS[i] = 0;
    G.holesCtx.clearRect(0, 0, SHEET, SHEET);
    G.punched.fill(0);
    // Cut all strokes proportionally so whole pattern shows lace partially formed
    for (let i = 0; i < G.md.strokes.length; i++) {
      const st = G.md.strokes[i];
      carveStrokeTo(i, st.len * frac);
    }
    // Punch ~1-2 holes if frac > 0.25
    if (frac >= 0.25 && G.md.punches.length) punchHole(0, { silent: true });
    computeCutStats();
    G.penalty = 0.012; G.precision = 0.988;
    G.combo = 7; G.maxCombo = 9; G.comboIdle = 0; G.comboHold = 0.1;
    // Pose scissors mid-stroke on longest unfinished stroke with red confetti in air
    let best = 0, bestRem = -1;
    for (let i = 0; i < G.md.strokes.length; i++) { const rem = G.md.strokes[i].len - G.strokeS[i]; if (rem > bestRem) { bestRem = rem; best = i; } }
    G.activeStroke = best; G.keyboardStroke = best;
    const tp = pointOnStroke(G.md.strokes[best], G.strokeS[best]);
    const sp = localToScreen(tp.x, tp.y);
    G.scissors.x = sp.x; G.scissors.y = sp.y;
    const tp2 = pointOnStroke(G.md.strokes[best], G.strokeS[best] + 5), sp2 = localToScreen(tp2.x, tp2.y);
    G.scissors.angle = Math.atan2(sp2.y - sp.y, sp2.x - sp.x);
    G.scissors.active = true; G.pointerActive = true; G.pointerX = sp.x; G.pointerY = sp.y;
    G.confetti = []; G.sparks = []; G.popups = [];
    if (preConfetti !== 0) {
      const n = preConfetti || 90;
      for (let k = 0; k < n; k++) {
        spawnConfetti(sp.x + (Math.random() - 0.5) * 240, sp.y + (Math.random() - 0.5) * 170, 1, 4.2);
      }
      for (const f of G.confetti) { f.t = Math.random() * 0.4; f.vy = 20 + Math.random() * 90; f.vx = (Math.random() - 0.5) * 150; }
      spawnSparks(sp.x, sp.y, 18);
      G.comboPop = 0.3;
    }
    G.toast = ''; G.toastT = 0; G.finishTimer = -1;
    computeCutStats(); render();
    return { x: sp.x, y: sp.y, angle: G.scissors.angle };
  },
  // Advance snipping along real guide strokes by target fraction of total guide length (simulates cutting)
  snipProgress(amount, animateConfetti) {
    if (G.phase === 'fold') enterSnipPhase();
    let budget = G.md.totalLen * amount;
    for (let i = 0; i < G.md.strokes.length && budget > 0; i++) {
      const rem = G.md.strokes[i].len - G.strokeS[i];
      if (rem <= 0) continue;
      const take = Math.min(rem, budget);
      advanceStroke(i, take, true);
      budget -= take;
    }
    computeCutStats(); render();
  },
  unfoldNow() { startRevealFromSnip(); render(); },
  fillRatio() { // Complete full pattern at 96% cut for instant reveal helpers
    if (G.screen !== 'play') startOrder(G.orderIdx, G.mode);
    if (G.phase === 'fold') enterSnipPhase();
    for (let i = 0; i < G.md.strokes.length; i++) carveStrokeTo(i, G.md.strokes[i].len * 0.96);
    for (let p = 0; p < G.md.punches.length; p++) punchHole(p, { silent: true });
    computeCutStats();
    startRevealFromSnip(); render();
  },
  doReward() { requestReward(); },
  grantAutoSnipReward() { return applyAutoSnipReward(); },
  requestNextPattern() { requestNextPattern(); },
  audioGains() { const g = AudioEng.gains(); return { music: g.music, sfx: g.sfx, ctxState: AudioEng.isUnlocked() ? 'running' : 'locked' }; },
  setMusic(on) { G.musicOn = !!on; saveGame(); AudioEng.sync(); },
  setSfx(on) { G.sfxOn = !!on; saveGame(); AudioEng.sync(); },
  paperCss() { return { apexX: L.wApexX, apexY: L.wApexY, r: L.wR }; },
  popupRects() { return G.popups.map(popupRect); },
  comboBadgeRect() { return comboBadgeRect(); },
  wedgePointLocal(lx, ly) { return localToScreen(lx, ly); },
  strokeInfo() {
    return G.md.strokes.map((st, i) => {
      const pts = [];
      for (let k = 0; k < st.pts.length; k++) { const p = localToScreen(st.pts[k][0], st.pts[k][1]); pts.push({ x: p.x, y: p.y }); }
      const endP = pointOnStroke(st, G.strokeS[i]), sp = localToScreen(endP.x, endP.y);
      return { idx: i, s: G.strokeS[i], len: st.len, pts, tipX: sp.x, tipY: sp.y };
    });
  },
  punchInfo() {
    return G.md.punches.map((p, i) => { const sp = localToScreen(p.x, p.y); return { idx: i, x: sp.x, y: sp.y, punched: !!G.punched[i] }; });
  },
  motifInfo() {
    return MOTIFS.map((_, i) => {
      const m = getMotifData(i);
      const conn = checkPaperConnectivity(m);
      return { index: i, name: m.name, strokes: m.strokes.length, punches: m.punches.length, totalLen: m.totalLen, connectivityRatio: conn.ratio };
    });
  },
  renderContactSheet(W, H) {
    resizeCanvas();
    ctx.save(); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    renderContactSheet(ctx, W || VW, H || VH);
    ctx.restore();
  },
  poseScissors(x, y, active) {
    G.scissors.x = x; G.scissors.y = y; G.scissors.active = active !== false;
    G.pointerX = x; G.pointerY = y; G.pointerActive = true; G.pointerDown = active !== false;
    render();
  },
  testForceUnfoldAtRatio(ratio) {
    if (G.phase !== 'snip') enterSnipPhase();
    for (let i = 0; i < G.md.strokes.length; i++) carveStrokeTo(i, G.md.strokes[i].len * ratio);
    computeCutStats(); startRevealFromSnip(); render();
  }
};

;
// Fold & Snip Atelier — Layout, Canvas Rendering & Button Painting
'use strict';

var L = {
  safeL: 160, safeR: 1120, safeW: 960, cx: 640,
  foldCx: 640, foldCy: 340, foldA: 160,
  wApexX: 640, wApexY: 560, wR: 270,
  heroCx: 640, heroCy: 190, heroR: 110,
  winCx: 640, winCy: 320, winR: 180
};

function computeLayout() {
  L.safeL = VW / VH >= 1.2 ? VW * 0.125 : 0;
  L.safeR = VW / VH >= 1.2 ? VW * 0.875 : VW;
  L.safeW = L.safeR - L.safeL;
  L.cx = (L.safeL + L.safeR) / 2;
  const sw = L.safeW, land = VW / VH >= 1.2;

  // Fold paper half-size A (square side 2A)
  L.foldA = Math.min(VH * 0.235, sw * 0.29);
  L.foldCy = land ? (74 + (VH - 156)) / 2 : (136 + (VH - 190)) / 2;
  L.foldCx = L.cx;

  // Snip wedge geometry (bisector pointing up) centered inside craft mat
  const yB = land ? VH - 70 : VH - 152;
  const toolTop = yB - 46;
  const matTop = land ? 78 : 86;
  const matBot = toolTop - 16;
  const matMid = (matTop + matBot) / 2;
  L.wApexX = L.cx;
  L.wR = land ? Math.min(285, (matBot - matTop) - 96, sw * 0.45) : Math.min(272, (matBot - matTop) - 110);
  L.wApexY = Math.min(matBot - 48, matMid + L.wR / 2 - 4);
  L.matTop = matTop; L.matBot = matBot;

  // Menu hero window placement (strictly above title text rect)
  const y2 = VH - 102, y1 = y2 - 14 - 56;
  const fontPx = Math.min(46, (sw - 24) / 11.5);
  const titleTop = (y1 - 18 - 32) - fontPx;
  const bandTop = 68, bandBot = titleTop - 14;
  L.heroR = Math.max(48, Math.min(132, (bandBot - bandTop) / 2 / 1.09 - 4));
  L.heroCy = (bandTop + bandBot) / 2;
  L.heroCx = L.cx;

  // Reveal window placement (between motif banner and stars/stats)
  const statsTop = land ? VH - 122 : VH - 280;
  const topB = land ? 64 : 122;
  const availH = Math.max(120, statsTop - topB - 48);
  L.winR = Math.min(196, sw * (land ? 0.28 : 0.42), (availH / 2) / 1.12);
  L.winCy = topB + availH / 2;
  L.winCx = L.cx;
  L.revealStarsY = statsTop - 22;
}

function drawPill(c, x, y, w, h, fill, stroke) {
  roundRectPath(c, x, y, w, h, Math.min(h / 2, 16));
  c.fillStyle = fill || 'rgba(34, 18, 13, 0.88)'; c.fill();
  if (stroke !== null) { c.lineWidth = 1.4; c.strokeStyle = stroke || 'rgba(246,196,83,0.36)'; c.stroke(); }
}

function wrapLines(c, text, maxW, px, maxLines, weight) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  c.font = (weight || 700) + ' ' + px + 'px ' + SANS_FONT;
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (c.measureText(test).width <= maxW || !cur) cur = test;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    lines.length = maxLines;
    while (lines[maxLines - 1].length > 4 && c.measureText(lines[maxLines - 1] + '…').width > maxW) {
      lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1);
    }
  }
  return lines;
}

function drawMusicNoteIcon(c, cx, cy, on) {
  c.save();
  c.strokeStyle = on ? '#ffe08a' : 'rgba(220,200,170,0.45)';
  c.fillStyle = c.strokeStyle; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(cx + 3, cy - 9); c.lineTo(cx + 3, cy + 5); c.stroke();
  c.beginPath(); c.moveTo(cx + 3, cy - 9); c.lineTo(cx + 10, cy - 7); c.lineTo(cx + 10, cy + 2); c.stroke();
  c.beginPath(); c.ellipse(cx, cy + 5, 4.5, 3.4, -0.25, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(cx + 7, cy + 2, 4.2, 3.2, -0.25, 0, Math.PI * 2); c.fill();
  if (!on) { c.strokeStyle = '#ef3340'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(cx - 11, cy - 11); c.lineTo(cx + 13, cy + 12); c.stroke(); }
  c.restore();
}

function drawSfxIcon(c, cx, cy, on) {
  c.save();
  c.fillStyle = on ? '#ffe08a' : 'rgba(220,200,170,0.45)';
  c.strokeStyle = c.fillStyle; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath();
  c.moveTo(cx - 10, cy - 4); c.lineTo(cx - 5, cy - 4); c.lineTo(cx + 1, cy - 10); c.lineTo(cx + 1, cy + 10); c.lineTo(cx - 5, cy + 4); c.lineTo(cx - 10, cy + 4);
  c.closePath(); c.fill();
  if (on) {
    c.beginPath(); c.arc(cx + 2, cy, 7, -0.7, 0.7); c.stroke();
    c.beginPath(); c.arc(cx + 2, cy, 11.5, -0.65, 0.65); c.stroke();
  } else {
    c.strokeStyle = '#ef3340'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(cx + 5, cy - 5); c.lineTo(cx + 13, cy + 5); c.moveTo(cx + 13, cy - 5); c.lineTo(cx + 5, cy + 5); c.stroke();
  }
  c.restore();
}

function drawPauseIcon(c, cx, cy) {
  c.fillStyle = '#ffe08a';
  roundRectPath(c, cx - 7, cy - 10, 5, 20, 2); c.fill();
  roundRectPath(c, cx + 2, cy - 10, 5, 20, 2); c.fill();
}

// Global drawButton — every interactive button (including cards & icons) is painted here
function drawButton(c, b) {
  c.save();
  const disabled = b.enabled === false;
  if (b.isCard) {
    const hov = b.selected;
    roundRectPath(c, b.x, b.y, b.w, b.h, 14);
    c.fillStyle = b.unlocked === false ? 'rgba(30,20,18,0.82)' : 'rgba(48,26,19,0.94)';
    c.fill();
    c.lineWidth = b.unlocked === false ? 1.2 : 2;
    c.strokeStyle = b.unlocked === false ? 'rgba(200,170,120,0.22)' : 'rgba(246,196,83,0.58)';
    c.stroke();

    const pad = 5, starBand = 18, nameBand = 34;
    const topW = b.y + pad, botW = Math.max(topW + 20, b.y + b.h - starBand - nameBand);
    const wr = Math.max(12, Math.min(b.w * 0.38, ((botW - topW) / 2) / 1.1));
    const wcy = (topW + botW) / 2, wcx = b.x + b.w / 2;
    const paper = getFullPaper(b.motifIdx, b.shade || 0);
    if (b.unlocked === false) {
      c.save(); c.globalAlpha = 0.36;
      drawFrostedWindow(c, paper, wcx, wcy, wr, { time: 0, seed: MOTIFS[b.motifIdx].seed, rays: false });
      c.restore();
      // Lock badge
      c.fillStyle = 'rgba(20,12,10,0.82)';
      c.beginPath(); c.arc(wcx, wcy, Math.min(13, wr * 0.45), 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(246,196,83,0.8)'; c.lineWidth = 2;
      c.strokeRect(wcx - 5, wcy - 1, 10, 8);
      c.beginPath(); c.arc(wcx, wcy - 2, 3.5, Math.PI, 0); c.stroke();
    } else {
      drawFrostedWindow(c, paper, wcx, wcy, wr, { time: G.time * 0.4, seed: MOTIFS[b.motifIdx].seed, rays: false });
    }

    // Two-line motif name fitted to card width
    const maxTW = b.w - 12;
    let fs = Math.min(13, Math.max(10.5, b.w / 14));
    const lines = wrapLines(c, b.label, maxTW, fs, 2, 700);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '700 ' + fs + 'px ' + SANS_FONT;
    while (fs > 9.5 && lines.some((ln) => c.measureText(ln).width > maxTW)) {
      fs -= 0.5; c.font = '700 ' + fs + 'px ' + SANS_FONT;
    }
    const lh = fs + 2.5, baseY = botW + fs;
    c.fillStyle = b.unlocked === false ? 'rgba(235,215,185,0.5)' : '#ffe8bd';
    lines.forEach((ln, i) => c.fillText(ln, wcx, baseY + i * lh));

    if (b.galleryCard && b.unlocked === false) {
      c.font = '700 11px ' + SANS_FONT; c.fillStyle = 'rgba(246,196,83,0.7)';
      c.fillText('Locked', wcx, b.y + b.h - 7);
    } else {
      const st = b.stars || 0;
      for (let s = 0; s < 3; s++) {
        drawStarShape(c, wcx + (s - 1) * 15, b.y + b.h - 11, 5.8, s < st, false);
      }
    }
    c.restore();
    return;
  }

  // Icon buttons (music / sfx / pause)
  if (b.icon) {
    roundRectPath(c, b.x, b.y, b.w, b.h, 12);
    c.fillStyle = 'rgba(36,20,15,0.88)'; c.fill();
    c.lineWidth = 1.5; c.strokeStyle = b.on === false ? 'rgba(200,170,120,0.3)' : 'rgba(246,196,83,0.5)'; c.stroke();
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    if (b.icon === 'music') drawMusicNoteIcon(c, cx - 2, cy, b.on !== false);
    else if (b.icon === 'sfx') drawSfxIcon(c, cx, cy, b.on !== false);
    else if (b.icon === 'pause') drawPauseIcon(c, cx, cy);
    c.restore();
    return;
  }

  // Swatch button (Cozy paper shade)
  if (b.shadeSwatch !== undefined && b.shadeSwatch !== null) {
    roundRectPath(c, b.x, b.y, b.w, b.h, 12);
    c.fillStyle = b.selected ? 'rgba(88,42,26,0.96)' : 'rgba(38,21,16,0.9)'; c.fill();
    c.lineWidth = b.selected ? 2.5 : 1.4;
    c.strokeStyle = b.selected ? '#f6c453' : 'rgba(246,196,83,0.35)'; c.stroke();
    const swR = 9, sx = b.x + 15, cy = b.y + b.h / 2;
    c.beginPath(); c.arc(sx, cy, swR, 0, Math.PI * 2);
    c.fillStyle = PAPER_SHADES[b.shadeSwatch].mid; c.fill();
    c.lineWidth = 1.5; c.strokeStyle = PAPER_SHADES[b.shadeSwatch].rim; c.stroke();
    c.textAlign = 'left'; c.textBaseline = 'middle';
    const px = fitFontPx(c, b.label, b.w - 32, b.fontPx || 13, 700, SANS_FONT);
    c.font = '700 ' + px + 'px ' + SANS_FONT;
    c.fillStyle = '#ffefc8';
    c.fillText(b.label, b.x + 29, cy + 0.5);
    c.restore();
    return;
  }

  // Standard pill button
  let bg0 = '#5a2c1e', bg1 = '#3b1b13', txtCol = '#ffedc2', border = 'rgba(246,196,83,0.45)';
  if (b.primary) {
    if (b.enabled === false) { bg0 = '#4c3830'; bg1 = '#33241f'; txtCol = 'rgba(255,236,200,0.55)'; border = 'rgba(246,196,83,0.2)'; }
    else { bg0 = '#f6c453'; bg1 = '#d99320'; txtCol = '#2d130b'; border = '#ffe9a8'; }
  } else if (b.reward) {
    if (b.enabled === false) { bg0 = '#4a2b25'; bg1 = '#2f1a16'; txtCol = 'rgba(255,230,200,0.52)'; border = 'rgba(246,196,83,0.22)'; }
    else { bg0 = '#e72f3b'; bg1 = '#b41722'; txtCol = '#fff3d0'; border = '#ffd979'; }
  }
  if (disabled && !b.primary && !b.reward) { txtCol = 'rgba(255,236,200,0.5)'; }

  c.shadowColor = 'rgba(0,0,0,0.36)'; c.shadowBlur = b.primary && !disabled ? 14 : 6; c.shadowOffsetY = 4;
  roundRectPath(c, b.x, b.y, b.w, b.h, 14);
  const g = c.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
  g.addColorStop(0, bg0); g.addColorStop(1, bg1);
  c.fillStyle = g; c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = b.primary ? 2.2 : 1.6; c.strokeStyle = border; c.stroke();

  // Subtle top gloss
  c.save(); roundRectPath(c, b.x + 2, b.y + 2, b.w - 4, b.h * 0.45, 10);
  c.fillStyle = 'rgba(255,255,255,0.08)'; c.fill(); c.restore();

  c.textAlign = 'center';
  if (b.sub) {
    const labelPx = fitFontPx(c, b.label, b.w - 16, b.fontPx || (b.primary && b.id === 'playBtn' ? 27 : 17), 800, SANS_FONT);
    c.font = '800 ' + labelPx + 'px ' + SANS_FONT; c.fillStyle = txtCol; c.textBaseline = 'alphabetic';
    c.fillText(b.label, b.x + b.w / 2, b.y + b.h * 0.45);
    const subPx = fitFontPx(c, b.sub, b.w - 14, b.id === 'foldBtn' ? 11.5 : 12.5, 700, SANS_FONT);
    c.font = '700 ' + subPx + 'px ' + SANS_FONT;
    c.fillStyle = b.primary ? 'rgba(45,19,11,0.85)' : (b.reward ? '#ffe08a' : 'rgba(255,224,138,0.88)');
    c.fillText(b.sub, b.x + b.w / 2, b.y + b.h - 8);
  } else {
    const labelPx = fitFontPx(c, b.label, b.w - 14, b.fontPx || (b.primary ? 21 : 16.5), 800, SANS_FONT);
    c.font = '800 ' + labelPx + 'px ' + SANS_FONT;
    c.textBaseline = 'middle';
    if (b.primary && !disabled) { c.fillStyle = 'rgba(255,248,210,0.45)'; c.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1.5); }
    c.fillStyle = txtCol; c.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }
  c.restore();
}

// ---------------- Fold Phase Rendering ----------------
// Project a point across fold line at angle alpha (radians) through paper center (cx, cy) by progress p
function projectFoldPt(px, py, cx, cy, alpha, prog, liftPx) {
  const nx = -Math.sin(alpha), ny = Math.cos(alpha); // normal to fold axis
  const dx = px - cx, dy = py - cy;
  const u = dx * nx + dy * ny; // signed distance along normal
  const v = dx * Math.cos(alpha) + dy * Math.sin(alpha); // along axis
  const k = Math.cos(Math.PI * prog);
  const uNew = u * k;
  const lift = Math.sin(Math.PI * prog) * (liftPx || 20);
  return [cx + uNew * nx + v * Math.cos(alpha), cy + uNew * ny + v * Math.sin(alpha) - lift];
}

function tracePoly(c, pts, close) {
  c.beginPath();
  pts.forEach((p, i) => { if (i === 0) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); });
  if (close !== false) c.closePath();
}

function drawPaperPoly(c, pts, isBack, isMoving) {
  c.save();
  if (isMoving) { c.shadowColor = 'rgba(0,0,0,0.38)'; c.shadowBlur = 14; c.shadowOffsetY = 8; }
  tracePoly(c, pts);
  const minX = Math.min.apply(null, pts.map((p) => p[0])), maxX = Math.max.apply(null, pts.map((p) => p[0]));
  const minY = Math.min.apply(null, pts.map((p) => p[1])), maxY = Math.max.apply(null, pts.map((p) => p[1]));
  const g = c.createLinearGradient(minX, minY, maxX, maxY);
  if (isBack) { g.addColorStop(0, '#c71c29'); g.addColorStop(1, '#98101b'); }
  else { g.addColorStop(0, '#f23944'); g.addColorStop(0.55, '#d9202e'); g.addColorStop(1, '#b41622'); }
  c.fillStyle = g; c.fill();
  c.shadowColor = 'transparent';
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = getPaperNoisePattern(c); c.fillRect(minX - 4, minY - 4, maxX - minX + 8, maxY - minY + 8);
  c.globalCompositeOperation = 'source-over';
  c.lineWidth = isBack ? 1.6 : 1.4;
  c.strokeStyle = isBack ? 'rgba(255,196,120,0.6)' : 'rgba(255,130,120,0.45)';
  c.stroke();
  c.restore();
}

function traceSectorPts(cx, cy, rad, centerAngleRad, halfAngleRad, m, steps) {
  const pts = [];
  for (let i = 0; i <= (steps || 30); i++) {
    const a = centerAngleRad - halfAngleRad + (2 * halfAngleRad * i) / (steps || 30);
    const r = m ? paperOuterRadius(m, a - centerAngleRad) / PAPER_R * rad : rad;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}

function wedgePolyGeneral(apexX, apexY, rad, bisectorAngle, m) {
  const arc = traceSectorPts(apexX, apexY, rad, bisectorAngle, Math.PI / 8, m, 36);
  return [[apexX, apexY]].concat(arc);
}

function drawFoldPhase(c) {
  computeLayout();
  const A = L.foldA, cx = L.foldCx, cy = L.foldCy;
  const p = G.foldProg;
  const t = G.time;

  // Soft table craft mat spotlight under paper
  const mg = c.createRadialGradient(cx, cy, 20, cx, cy, A * 2.2);
  mg.addColorStop(0, 'rgba(255,190,100,0.12)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = mg; c.fillRect(cx - A * 2.4, cy - A * 2.4, A * 4.8, A * 4.8);

  // Ghost outline of original square footprint
  c.save();
  c.strokeStyle = 'rgba(246,196,83,0.18)'; c.setLineDash([5, 7]); c.lineWidth = 1.5;
  c.strokeRect(cx - A, cy - A, 2 * A, 2 * A);
  c.restore();

  const lineAng = [0, Math.PI / 2, -Math.PI / 4][Math.min(2, G.foldStep)];

  if (G.foldStep === 0) {
    // Stationary top half (with diagonal sub-division aesthetic)
    drawPaperPoly(c, [[cx - A, cy - A], [cx + A, cy - A], [cx + A, cy], [cx - A, cy]], false, false);
    // Moving bottom half reflected about horizontal midline y=cy
    const quad = [[cx - A, cy], [cx + A, cy], [cx + A, cy + A], [cx - A, cy + A]].map((pt) => projectFoldPt(pt[0], pt[1], cx, cy, 0, p, 26));
    drawPaperPoly(c, quad, Math.cos(Math.PI * p) < 0, true);
  } else if (G.foldStep === 1) {
    // Stationary right half of rectangle x in [cx, cx+A], y in [cy-A, cy]
    drawPaperPoly(c, [[cx, cy - A], [cx + A, cy - A], [cx + A, cy], [cx, cy]], false, false);
    // Moving left half reflected about vertical line x=cx
    const quad = [[cx - A, cy - A], [cx, cy - A], [cx, cy], [cx - A, cy]].map((pt) => projectFoldPt(pt[0], pt[1], cx, cy, Math.PI / 2, p, 26));
    drawPaperPoly(c, quad, Math.cos(Math.PI * p) < 0, true);
  } else {
    // After step 2: quarter square in [cx, cx+A] x [cy-A, cy] with center at bottom-left (cx, cy)
    // Stationary sector angles [-90deg, -45deg] clipped to radius A; moving sector [-45deg, 0deg]
    const statPts = [[cx, cy]].concat(traceSectorPts(cx, cy, A, -Math.PI * 0.625, Math.PI / 8, null, 18));
    drawPaperPoly(c, statPts, false, false);
    const movLocal = [[0, 0]].concat(traceSectorPts(0, 0, A, -Math.PI / 8, Math.PI / 8, null, 18).map((q) => [q[0], q[1]]));
    const movScreen = movLocal.map((q) => projectFoldPt(cx + q[0], cy + q[1], cx, cy, -Math.PI / 4, p, 26));
    drawPaperPoly(c, movScreen, Math.cos(Math.PI * p) < 0, true);
  }

  // Fold line + animated arrow & handles when not animating
  if (!G.foldAnim && G.foldExitT < 0 && G.foldStep < 3) {
    const h = foldHandleGeom();
    c.save();
    c.strokeStyle = 'rgba(255,214,98,0.95)'; c.lineWidth = 3;
    c.setLineDash([10, 8]); c.lineDashOffset = -t * 26;
    c.beginPath(); c.moveTo(h.lineX0, h.lineY0); c.lineTo(h.lineX1, h.lineY1); c.stroke();
    c.setLineDash([]);

    // Curved glowing arrow from start handle toward target handle
    const mx = (h.sx + h.ex) / 2, my = (h.sy + h.ey) / 2;
    const dx = h.ex - h.sx, dy = h.ey - h.sy, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const cpx = mx + nx * 34, cpy = my + ny * 34;
    c.strokeStyle = '#ffe08a'; c.lineWidth = 4; c.lineCap = 'round';
    c.shadowColor = 'rgba(255,205,90,0.8)'; c.shadowBlur = 10;
    c.beginPath(); c.moveTo(h.sx, h.sy); c.quadraticCurveTo(cpx, cpy, h.ex, h.ey); c.stroke();
    // Arrowhead at quadratic end tangent
    const tx = h.ex - cpx, ty = h.ey - cpy, ta = Math.atan2(ty, tx);
    c.beginPath();
    c.moveTo(h.ex + Math.cos(ta) * 4, h.ey + Math.sin(ta) * 4);
    c.lineTo(h.ex - Math.cos(ta - 0.55) * 16, h.ey - Math.sin(ta - 0.55) * 16);
    c.lineTo(h.ex - Math.cos(ta + 0.55) * 16, h.ey - Math.sin(ta + 0.55) * 16);
    c.closePath(); c.fillStyle = '#ffe08a'; c.fill();
    c.shadowColor = 'transparent';

    // Ghost target corner ring
    c.strokeStyle = 'rgba(255,224,138,0.55)'; c.lineWidth = 2; c.setLineDash([4, 5]);
    c.beginPath(); c.arc(h.ex, h.ey, 17, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);

    // Pulsing start handle
    const pr = 17 + Math.sin(t * 5) * 3;
    const hg = c.createRadialGradient(h.sx - 4, h.sy - 4, 2, h.sx, h.sy, pr);
    hg.addColorStop(0, '#fff7cf'); hg.addColorStop(1, '#f0ad2b');
    c.beginPath(); c.arc(h.sx, h.sy, pr, 0, Math.PI * 2); c.fillStyle = hg; c.fill();
    c.lineWidth = 2.5; c.strokeStyle = '#6e3c08'; c.stroke();
    c.font = '800 11px ' + SANS_FONT; c.fillStyle = '#3b1b08'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('DRAG', h.sx, h.sy + 1);
    c.restore();
  }

  // Folded wedge rotation / scale transition to SNIP
  if (G.foldStep >= 3 && G.foldExitT >= 0) {
    const q = easeInOut(Math.min(1, G.foldExitT / 0.5));
    // Draw wedge interpolating apex position, radius, and bisector from -67.5deg to -90deg
    const ax = cx + (L.wApexX - cx) * q;
    const ay = cy + (L.wApexY - cy) * q;
    const rr = A + (L.wR - A) * q;
    const ba = -Math.PI * (0.375 + (0.5 - 0.375) * q);
    const pts = wedgePolyGeneral(ax, ay, rr, ba, G.md);
    drawPaperPoly(c, pts, false, true);
  }

  // Step instruction banner (HUD) painted matching hudRects()[0]
  const hud = hudRects().find((x) => x.id === 'foldHud');
  if (hud) {
    drawPill(c, hud.x, hud.y, hud.w, hud.h, 'rgba(34,18,13,0.9)');
    const stepNum = Math.min(3, G.foldStep + 1);
    const stepNames = ['Fold bottom up', 'Fold left right', 'Fold diagonal'];
    c.fillStyle = '#f6c453'; c.font = '800 13px ' + SANS_FONT; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText('FOLD ' + stepNum + '/3', hud.x + 12, hud.y + hud.h / 2);
    c.fillStyle = '#fff0d0';
    const lbl = G.foldStep >= 3 ? 'Mat ready…' : stepNames[Math.min(2, G.foldStep)];
    fitFontPx(c, lbl, hud.w - 94, 13.5, 700, SANS_FONT);
    c.fillText(lbl, hud.x + 86, hud.y + hud.h / 2);
  }
}

// ---------------- SNIP Phase Rendering ----------------
function renderWedgeCutoutCanvas() {
  const wc = G.wedgeCanvas, w = wc.getContext('2d');
  const S = wc.width, cx = S / 2, cy = S - 60; // local apex at (380, 700) for S=760
  const R = S * 0.74; // local outer radius ~562
  const k = R / PAPER_R;
  w.save();
  w.clearRect(0, 0, S, S);
  w.translate(cx, cy);
  w.rotate(-Math.PI / 2); // local wedge +X bisector rotated to point UP on screen

  // Sector silhouette path in local wedge frame (bisector along +X)
  w.beginPath();
  w.moveTo(0, 0);
  for (let i = 0; i <= 40; i++) {
    const a = -Math.PI / 8 + (Math.PI / 4 * i) / 40;
    const rr = paperOuterRadius(G.md, a) * k;
    w.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  w.closePath();
  const pg = w.createRadialGradient(0, 0, 12, 0, 0, R);
  pg.addColorStop(0, '#f23b46'); pg.addColorStop(0.6, '#d9202e'); pg.addColorStop(1, '#b21420');
  w.fillStyle = pg; w.fill();

  w.save();
  w.globalCompositeOperation = 'source-atop';
  w.fillStyle = getPaperNoisePattern(w);
  w.fillRect(0, -R, R, R * 2);
  // Soft inner fold highlight along bisector
  w.strokeStyle = 'rgba(255,190,150,0.22)'; w.lineWidth = 3;
  w.beginPath(); w.moveTo(20, 0); w.lineTo(R - 10, 0); w.stroke();

  // Uncut guide gold lines & punch rings drawn on paper before punching cut holes
  w.lineCap = 'round'; w.lineJoin = 'round';
  for (let i = 0; i < G.md.strokes.length; i++) {
    const st = G.md.strokes[i], sNow = G.strokeS[i];
    // Faint full guide baseline
    w.save();
    w.strokeStyle = 'rgba(255,220,125,0.22)'; w.lineWidth = Math.max(1.5, 2.4); w.setLineDash([5, 9]);
    w.beginPath();
    st.pts.forEach((p, idx) => { if (idx === 0) w.moveTo(p[0] * k, p[1] * k); else w.lineTo(p[0] * k, p[1] * k); });
    w.stroke(); w.restore();
    // Crisp thin bright gold dashed uncut guide from sNow -> len (strong contrast vs dark cut openings)
    if (sNow < st.len - 0.5) {
      const rem = sliceStroke(st, sNow, st.len);
      w.save();
      w.strokeStyle = '#ffd75e'; w.lineWidth = 5.0;
      w.setLineDash([13, 11]);
      w.shadowColor = 'rgba(255,205,85,0.75)'; w.shadowBlur = 5;
      w.beginPath();
      rem.forEach((p, idx) => { if (idx === 0) w.moveTo(p[0] * k, p[1] * k); else w.lineTo(p[0] * k, p[1] * k); });
      w.stroke(); w.restore();
    }
  }
  w.restore(); // end source-atop (paper grain + guides clipped to paper)

  // Carve real open channels into folded wedge via destination-out
  w.save();
  w.globalCompositeOperation = 'destination-out';
  w.lineCap = 'round'; w.lineJoin = 'round'; w.strokeStyle = '#000'; w.fillStyle = '#000';
  for (let i = 0; i < G.md.strokes.length; i++) {
    const sNow = G.strokeS[i];
    if (sNow > 0.2) {
      const sub = sliceStroke(G.md.strokes[i], 0, sNow);
      if (sub && sub.length >= 2) {
        w.beginPath(); w.moveTo(sub[0][0] * k, sub[0][1] * k);
        for (let j = 1; j < sub.length; j++) w.lineTo(sub[j][0] * k, sub[j][1] * k);
        w.lineWidth = G.md.strokes[i].w * k; w.stroke();
      }
    }
  }
  for (let p = 0; p < G.md.punches.length; p++) {
    if (G.punched[p]) {
      const h = G.md.punches[p];
      w.beginPath(); w.arc(h.x * k, h.y * k, h.rad * k, 0, Math.PI * 2); w.fill();
    }
  }
  w.restore();

  // Golden fold-edge rim accents on the two straight fold edges
  w.strokeStyle = 'rgba(255,210,115,0.55)'; w.lineWidth = 2;
  for (const ang of [-Math.PI / 8, Math.PI / 8]) {
    w.beginPath(); w.moveTo(Math.cos(ang) * 22, Math.sin(ang) * 22); w.lineTo(Math.cos(ang) * (R - 4), Math.sin(ang) * (R - 4)); w.stroke();
  }
  w.restore();

  return { S, localApexX: cx, localApexY: cy, localR: R };
}

function drawSnipPhase(c) {
  computeLayout();
  const info = renderWedgeCutoutCanvas();
  const scale = L.wR / info.localR;
  const dw = info.S * scale;
  const dx = L.wApexX - info.localApexX * scale, dy = L.wApexY - info.localApexY * scale;

  // Deep dark cutout backing (#120a07) so destination-out channels read as real dark holes through red paper
  c.save();
  const sectorShadow = wedgePolyGeneral(L.wApexX, L.wApexY, L.wR, -Math.PI / 2, G.md);
  c.shadowColor = 'rgba(0,0,0,0.58)'; c.shadowBlur = 22; c.shadowOffsetY = 11;
  tracePoly(c, sectorShadow);
  c.fillStyle = '#120a07'; c.fill();
  c.restore();
  c.drawImage(G.wedgeCanvas, dx, dy, dw, dw);

  // Gold fold-edge measurement ticks along the two fold edges + layer badge
  c.save();
  const edgeAngs = [-Math.PI / 2 - Math.PI / 8, -Math.PI / 2 + Math.PI / 8];
  c.strokeStyle = 'rgba(255,222,130,0.8)'; c.lineWidth = 2;
  for (const ea of edgeAngs) {
    for (let rr = L.wR * 0.18; rr < L.wR * 0.94; rr += L.wR * 0.11) {
      const px = L.wApexX + Math.cos(ea) * rr, py = L.wApexY + Math.sin(ea) * rr;
      const nx = -Math.sin(ea), ny = Math.cos(ea);
      c.beginPath(); c.moveTo(px - nx * 4, py - ny * 4); c.lineTo(px + nx * 4, py + ny * 4); c.stroke();
    }
  }
  // 16 LAYERS badge below apex on mat
  drawPill(c, L.wApexX - 62, L.wApexY + 8, 124, 26, 'rgba(22,14,11,0.94)', 'rgba(246,196,83,0.5)');
  c.fillStyle = '#ffe08a'; c.font = '800 12px ' + SANS_FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('16 LAYERS', L.wApexX, L.wApexY + 23);

  // (Anchored combo badge is drawn in drawComboBadge after particles so confetti never covers its text)

  // Un-punched glowing target rings (drawn over paper so clear & readable)
  for (let i = 0; i < G.md.punches.length; i++) {
    if (G.punched[i]) continue;
    const h = G.md.punches[i], sp = localToScreen(h.x, h.y);
    const rr = Math.max(12, h.rad * wedgeScale() + 5) + Math.sin(G.time * 6 + i) * 1.8;
    c.strokeStyle = 'rgba(255,224,138,0.95)'; c.lineWidth = 2.2;
    c.shadowColor = 'rgba(255,200,80,0.85)'; c.shadowBlur = 8;
    c.beginPath(); c.arc(sp.x, sp.y, rr, 0, Math.PI * 2); c.stroke();
    c.shadowColor = 'transparent';
    c.setLineDash([3, 4]); c.lineWidth = 1.4;
    c.beginPath(); c.arc(sp.x, sp.y, rr + 5, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#ffe08a';
    c.beginPath(); c.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  // Golden Auto-Snip wave overlay
  if (G.autoWaveT >= 0) {
    const p = Math.min(1, G.autoWaveT / G.autoWaveDur);
    const wx = L.wApexX - L.wR * 0.65 + p * L.wR * 1.3;
    c.save();
    c.beginPath(); c.arc(L.wApexX, L.wApexY, L.wR * 1.02, -Math.PI * 0.875, -Math.PI * 0.125, false); c.closePath();
    // sector clip around wedge
    const sectorPath = wedgePolyGeneral(L.wApexX, L.wApexY, L.wR, -Math.PI / 2, G.md);
    tracePoly(c, sectorPath); c.clip();
    const wg = c.createLinearGradient(wx - 70, 0, wx + 40, 0);
    wg.addColorStop(0, 'rgba(255,215,100,0)'); wg.addColorStop(0.75, 'rgba(255,222,110,0.45)'); wg.addColorStop(1, 'rgba(255,248,200,0.85)');
    c.fillStyle = wg; c.fillRect(wx - 80, L.wApexY - L.wR - 10, 130, L.wR + 40);
    c.restore();
  }

  // HUD pills: progress + tool pill
  drawSnipHUD(c);
}

function drawSnipHUD(c) {
  const hud = hudRects();
  const hProg = hud.find((x) => x.id === 'snipHud');
  const hTool = hud.find((x) => x.id === 'toolPill');
  if (hProg) {
    drawPill(c, hProg.x, hProg.y, hProg.w, hProg.h, 'rgba(34,18,13,0.92)');
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.font = '800 13px ' + SANS_FONT; c.fillStyle = '#f6c453';
    c.fillText('SNIP & PUNCH', hProg.x + 14, hProg.y + 16);
    if (hProg.w >= 265) {
      c.font = '700 12px ' + SANS_FONT; c.fillStyle = '#ffe9c4';
      const nameMax = Math.max(40, hProg.w - 136);
      fitFontPx(c, G.motif.name, nameMax, 12, 700, SANS_FONT);
      c.fillText(G.motif.name, hProg.x + 114, hProg.y + 16);
    }
    // Progress bar + percent
    const barX = hProg.x + 14, barW = hProg.w - 96, barY = hProg.y + 32;
    roundRectPath(c, barX, barY, barW, 9, 4.5); c.fillStyle = 'rgba(15,8,6,0.8)'; c.fill();
    const pw = Math.max(0, Math.min(1, G.cutRatio)) * barW;
    if (pw > 1) { roundRectPath(c, barX, barY, pw, 9, 4.5); c.fillStyle = G.cutRatio >= 0.85 ? '#7ee08a' : '#f6c453'; c.fill(); }
    c.font = '800 13px ' + SANS_FONT; c.fillStyle = G.cutRatio >= 0.85 ? '#9ff0a4' : '#ffe08a';
    c.fillText(Math.floor(G.cutRatio * 100) + '%', barX + barW + 10, barY + 5);
  }
  if (hTool) {
    const usePunch = G.pointerNearPunch || (G.cutCountDone >= G.md.strokes.length && G.punchCountDone < G.md.punches.length);
    const label = usePunch ? 'PUNCH — tap glowing circles' : 'SCISSORS — drag along gold lines';
    drawPill(c, hTool.x, hTool.y, hTool.w, hTool.h, usePunch ? 'rgba(92,46,18,0.94)' : 'rgba(30,22,18,0.92)', 'rgba(246,196,83,0.55)');
    c.font = '700 13px ' + SANS_FONT; c.fillStyle = '#ffe8b0'; c.textAlign = 'center'; c.textBaseline = 'middle';
    fitFontPx(c, label, hTool.w - 16, 13, 700, SANS_FONT);
    c.fillText(label, hTool.x + hTool.w / 2, hTool.y + hTool.h / 2 + 0.5);
  }
}

// ---------------- Particles & Overlays ----------------
function drawEffects(c) {
  // Punch ripple rings
  for (const r of G.rings) {
    const p = r.t / r.life, rr = r.r0 + (r.r1 - r.r0) * p;
    c.save(); c.globalAlpha = 1 - p; c.strokeStyle = '#ffe08a'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(r.x, r.y, rr, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  // Red paper confetti triangles & curls
  for (const f of G.confetti) {
    const alpha = Math.max(0, 1 - Math.max(0, (f.t - f.life * 0.65) / (f.life * 0.35)));
    c.save(); c.globalAlpha = alpha; c.translate(f.x, f.y); c.rotate(f.rot);
    if (f.shape === 0) {
      c.fillStyle = f.col; c.beginPath(); c.moveTo(0, -f.size * 0.7); c.lineTo(f.size * 0.7, f.size * 0.55); c.lineTo(-f.size * 0.7, f.size * 0.5); c.closePath(); c.fill();
    } else if (f.shape === 1) {
      c.fillStyle = f.col; c.fillRect(-f.size * 0.55, -f.size * 0.3, f.size * 1.1, f.size * 0.6);
    } else {
      c.strokeStyle = f.col; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, f.size * 0.5, 0, Math.PI * 1.4); c.stroke();
    }
    c.restore();
  }
  // Golden sparks
  for (const s of G.sparks) {
    const a = 1 - s.t / s.life;
    c.save(); c.globalAlpha = a; c.fillStyle = '#ffe58f';
    c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill(); c.restore();
  }
  // Floating combo / pop texts
  for (const p of G.popups) {
    const a = Math.max(0, 1 - p.t / p.life);
    c.save(); c.globalAlpha = a;
    c.font = '900 ' + (p.big ? 21 : 17) + 'px ' + SANS_FONT;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = 'rgba(40,14,10,0.85)'; c.strokeText(p.text, p.x, p.y);
    c.fillStyle = p.col; c.fillText(p.text, p.x, p.y);
    c.restore();
  }
}

function drawComboBadge(c) {
  if (G.screen !== 'play' || G.phase !== 'snip') return;
  const cbRect = comboBadgeRect();
  if (!cbRect) return;
  c.save();
  const popScale = 1 + (G.comboPop || 0) * 0.5;
  const bw = cbRect.w * popScale, bh = cbRect.h * popScale, bx = cbRect.x + (cbRect.w - bw) / 2, by = cbRect.y + (cbRect.h - bh) / 2;
  drawPill(c, bx, by, bw, bh, 'rgba(52,24,16,0.95)', G.comboPop > 0.05 ? '#ffe08a' : 'rgba(246,196,83,0.65)');
  c.fillStyle = '#ffe08a'; c.font = '800 ' + Math.round(14 * popScale) + 'px ' + SANS_FONT;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('COMBO x' + G.combo, L.cx, cbRect.y + cbRect.h / 2 + 0.5);
  c.restore();
}

function drawScissorsCursor(c) {
  if (G.screen !== 'play' || G.phase !== 'snip' || isLogicPaused()) return;
  if (!G.scissors.active && !G.pointerActive) return;
  const scale = Math.max(0.7, Math.min(0.95, L.wR / 300));
  const ang = G.scissors.angle;
  const open = G.pointerDown || G.autoWaveT >= 0 ? G.scissors.open + 0.12 * Math.sin(G.time * 40) : 0.16;
  // Offset pivot behind cut point so blade tips sit on cut point
  const bx = G.scissors.x - Math.cos(ang) * 26 * scale;
  const by = G.scissors.y - Math.sin(ang) * 26 * scale;
  drawScissors(c, bx, by, ang, Math.max(0.08, open), 0, scale);
}

// ---------------- Reveal & Window Display ----------------
function drawRevealPhase(c) {
  computeLayout();
  // Background snowy window ambiance across entire viewport (full-bleed, never black bars)
  drawSnowyBackdrop(c);

  // Three-flap unfold animation: span angle grows from 45deg -> 90deg -> 180deg -> 360deg over 1.3s
  const t = G.revealT;
  let frac = 1, spanAngle = Math.PI * 2, rotWob = 0, scalePop = 1;
  if (t < 1.3) {
    const p = Math.max(0, t) / 1.3;
    // Piecewise 3 graceful flaps: eighth->quarter (0..0.34), quarter->half (0.34..0.68), half->full (0.68..1.0)
    if (p < 0.34) { const u = easeInOut(p / 0.34); spanAngle = Math.PI * (0.25 + 0.25 * u); scalePop = 1 + 0.05 * Math.sin(u * Math.PI); rotWob = (1 - u) * 0.18; }
    else if (p < 0.68) { const u = easeInOut((p - 0.34) / 0.34); spanAngle = Math.PI * (0.5 + 0.5 * u); scalePop = 1 + 0.05 * Math.sin(u * Math.PI); rotWob = (1 - u) * -0.14; }
    else { const u = easeInOut((p - 0.68) / 0.32); spanAngle = Math.PI * (1 + 1 * u); scalePop = 1 + 0.06 * Math.sin(u * Math.PI); rotWob = 0; }
    frac = p;
  }

  // Frosted window without paper (draw custom so paper unfold can be sector-clipped)
  drawFrostedWindowBase(c, L.winCx, L.winCy, L.winR, { time: G.time, seed: G.motif.seed, raysBoost: 1 + frac });

  // Draw unfolding paper clipped to symmetric sector of spanAngle around -PI/2 (top)
  c.save();
  if (spanAngle < Math.PI * 2 - 0.01) {
    c.beginPath();
    c.moveTo(L.winCx, L.winCy);
    const steps = 90;
    for (let i = 0; i <= steps; i++) {
      const a = -Math.PI / 2 - spanAngle / 2 + (spanAngle * i) / steps;
      const r = L.winR * 2.4;
      c.lineTo(L.winCx + Math.cos(a) * r, L.winCy + Math.sin(a) * r);
    }
    c.closePath(); c.clip();
  }
  c.translate(L.winCx, L.winCy);
  c.rotate(rotWob);
  c.scale(scalePop, scalePop);
  const ds = (L.winR * 1.92) / SHEET;
  c.scale(ds, ds);
  c.shadowColor = 'rgba(48,20,8,0.38)'; c.shadowBlur = 0; c.shadowOffsetX = 1.5; c.shadowOffsetY = 2.5;
  c.drawImage(G.sheetCanvas, -SHEET_C, -SHEET_C, SHEET, SHEET);
  c.restore();

  // Subtle warm landing halo on glass outside the paper (keeps cinnabar red & ivory holes saturated)
  if (t > 1.0 && t < 1.9) {
    const p = (t - 1.0) / 0.9, a = Math.sin(p * Math.PI);
    c.save();
    const rg = c.createRadialGradient(L.winCx, L.winCy, L.winR * 0.98, L.winCx, L.winCy, L.winR * 1.42);
    rg.addColorStop(0, 'rgba(255,226,140,' + (0.32 * a).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(255,200,100,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(L.winCx, L.winCy, L.winR * 1.45, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  // Star row (pop in one by one)
  for (let s = 0; s < 3; s++) {
    const sx = L.cx + (s - 1) * 42, sy = L.revealStarsY;
    const shown = s < G.starsShown;
    const since = shown ? G.revealT - [0.85, 1.08, 1.31][s] : 99;
    const pop = since < 0.25 ? 1 + 0.5 * Math.sin((since / 0.25) * Math.PI) : 1;
    drawStarShape(c, sx, sy, 17 * pop, shown && G.revealT >= 0, shown);
  }

  // HUD banner & stats pill (matching hudRects)
  const hud = hudRects();
  const hb = hud.find((x) => x.id === 'motifBanner');
  const hs = hud.find((x) => x.id === 'statsPill');
  if (hb) {
    drawPill(c, hb.x, hb.y, hb.w, hb.h, 'rgba(32,18,14,0.9)', 'rgba(246,196,83,0.6)');
    c.font = '800 17px ' + SERIF_FONT; c.fillStyle = '#ffe08a'; c.textAlign = 'center'; c.textBaseline = 'middle';
    fitFontPx(c, G.motif.name, hb.w - 24, 17, 800, SERIF_FONT);
    c.fillText(G.motif.name, hb.x + hb.w / 2, hb.y + hb.h / 2 + 1);
  }
  if (hs && t >= 0.8) {
    drawPill(c, hs.x, hs.y, hs.w, hs.h, 'rgba(32,18,14,0.92)');
    const txt = 'Cut ' + Math.round(G.cutRatio * 100) + '% · Precision ' + Math.round(G.precision * 100) + '% · +' + G.earnedCoins + ' Coins';
    c.font = '700 13px ' + SANS_FONT; c.fillStyle = '#ffefc8'; c.textAlign = 'center'; c.textBaseline = 'middle';
    fitFontPx(c, txt, hs.w - 20, 13, 700, SANS_FONT);
    c.fillText(txt, hs.x + hs.w / 2, hs.y + hs.h / 2 + 0.5);
  }
}

function drawFrostedWindowBase(c, cx, cy, r, opts) {
  // Use art.js drawFrostedWindow with null paper to draw glass + lattice + snow + rays, then frame accent
  drawFrostedWindow(c, null, cx, cy, r, opts);
}

function drawSnowyBackdrop(c) {
  // Warm winter window wall scene: deep teal-blue window glow across top and warm wood below
  const g = c.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, '#152d3b'); g.addColorStop(0.5, '#1e3743'); g.addColorStop(1, '#2b1812');
  c.fillStyle = g; c.fillRect(0, 0, VW, VH);
  // Soft blurred window panes in side wings (decorative, outside safe zone)
  const land = VW / VH >= 1.2;
  for (const px of land ? [VW * 0.06, VW * 0.94] : [VW * 0.08, VW * 0.92]) {
    const pg = c.createRadialGradient(px, VH * 0.4, 10, px, VH * 0.4, VH * 0.45);
    pg.addColorStop(0, 'rgba(255,204,110,0.22)'); pg.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = pg; c.fillRect(0, 0, VW, VH);
  }
  // Drifting snow dots in ambient backdrop
  c.save();
  for (let i = 0; i < 70; i++) {
    const x0 = ((i * 197.3) % VW), y0 = ((i * 131.7 + G.time * (14 + (i % 6) * 5)) % VH);
    c.fillStyle = 'rgba(230,246,255,' + (0.16 + (i % 4) * 0.08).toFixed(2) + ')';
    c.beginPath(); c.arc(x0 + Math.sin(G.time * 0.6 + i) * 14, y0, 1.2 + (i % 3) * 0.9, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

// ---------------- Menu, Cozy, Gallery Screens ----------------
function drawCoinBadge(c, x, y) {
  c.save();
  c.beginPath(); c.arc(x, y, 12, 0, Math.PI * 2);
  const g = c.createLinearGradient(x - 10, y - 10, x + 10, y + 10);
  g.addColorStop(0, '#ffe79a'); g.addColorStop(1, '#d99624');
  c.fillStyle = g; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#7c4c10'; c.stroke();
  c.fillStyle = '#8a5312'; c.font = '900 13px ' + SERIF_FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('¥', x, y + 0.5);
  c.restore();
}

function renderMenu(c) {
  computeLayout();
  drawWoodTable(c, VW, VH, G.time, false);

  // Hero frosted window with rotating revealed papercut rosette
  const heroPaper = getFullPaper(G.menuMotif, 0);
  drawFrostedWindow(c, heroPaper, L.heroCx, L.heroCy, L.heroR, { time: G.time, seed: MOTIFS[G.menuMotif].seed, rot: G.time * 0.07, paperScale: 1.88 });

  // Decorative scissors & paper accents in side wings already from drawWoodTable

  // HUD texts (rects from hudRects)
  const hud = hudRects();
  const ht = hud.find((h) => h.id === 'titleText'), hg = hud.find((h) => h.id === 'taglineText'), hh = hud.find((h) => h.id === 'hintText'), hc = hud.find((h) => h.id === 'coinPill');
  if (hc) {
    drawPill(c, hc.x, hc.y, hc.w, hc.h, 'rgba(34,18,13,0.88)');
    drawCoinBadge(c, hc.x + 22, hc.y + hc.h / 2);
    c.font = '800 16px ' + SANS_FONT; c.fillStyle = '#ffe08a'; c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(String(G.coins), hc.x + 42, hc.y + hc.h / 2 + 0.5);
  }
  if (ht) {
    const fs = Math.min(46, (L.safeW - 24) / 11.5);
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '900 ' + fs + 'px ' + SERIF_FONT;
    c.shadowColor = 'rgba(15,6,4,0.85)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
    const tg = c.createLinearGradient(0, ht.y, 0, ht.y + ht.h);
    tg.addColorStop(0, '#fff3c8'); tg.addColorStop(0.6, '#f6c453'); tg.addColorStop(1, '#dca02d');
    c.fillStyle = tg;
    fitFontPx(c, GAME_TITLE, L.safeW - 22, fs, 900, SERIF_FONT);
    c.fillText(GAME_TITLE, L.cx, ht.y + ht.h - 4);
    c.restore();
  }
  if (hg) {
    c.font = 'italic 700 19px ' + SERIF_FONT; c.fillStyle = '#ffe6b3'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 6;
    fitFontPx(c, 'Fold. Snip. Unfold the magic.', L.safeW - 24, 19, 700, SERIF_FONT);
    c.fillText('Fold. Snip. Unfold the magic.', L.cx, hg.y + hg.h / 2);
    c.restore();
  }
  if (hh) {
    c.font = '600 13px ' + SANS_FONT; c.fillStyle = 'rgba(255,232,190,0.88)'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const hint = 'Drag to fold · Drag gold lines to snip · Tap circles to punch';
    fitFontPx(c, hint, L.safeW - 14, 13, 600, SANS_FONT);
    c.save(); c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 4;
    c.fillText(hint, L.cx, hh.y + hh.h / 2); c.restore();
  }
}

function renderCozy(c) {
  computeLayout();
  drawWoodTable(c, VW, VH, G.time, false);
  const hud = hudRects().find((h) => h.id === 'cozyTitle');
  if (hud) {
    const title = VW / VH >= 1.2 ? 'Cozy Cut — Pick a Flower' : 'Cozy Cut — Pick a Flower';
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 21px ' + SERIF_FONT; c.fillStyle = '#ffe08a';
    c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 8;
    fitFontPx(c, title, hud.w, 21, 900, SERIF_FONT);
    c.fillText(title, hud.x + hud.w / 2, hud.y + hud.h / 2);
    c.restore();
  }
}

function renderGallery(c) {
  computeLayout();
  drawWoodTable(c, VW, VH, G.time, false);

  if (G.galleryDetail >= 0) {
    // Darken background softly behind detail card (not pure black)
    c.fillStyle = 'rgba(18,10,8,0.45)'; c.fillRect(0, 0, VW, VH);
    const idx = G.galleryDetail;
    const land = VW / VH >= 1.2;
    const starsY = VH - 114;
    const topB = 72, botFrame = starsY - 26, bandH = Math.max(100, botFrame - topB);
    const wr = Math.min(L.safeW * 0.3, (bandH / 2) / 1.1, 196);
    const wcy = (topB + botFrame) / 2;
    drawFrostedWindow(c, getFullPaper(idx, 0), L.cx, wcy, wr, { time: G.time, seed: MOTIFS[idx].seed, rot: Math.sin(G.time * 0.4) * 0.08 });

    // Stars under window
    for (let s = 0; s < 3; s++) drawStarShape(c, L.cx + (s - 1) * 34, starsY, 13, s < SAVE.orderStars[idx], s < SAVE.orderStars[idx]);

    const hud = hudRects().find((h) => h.id === 'detailTitle');
    if (hud) {
      c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
      fitFontPx(c, MOTIFS[idx].name, L.safeW - 40, 24, 900, SERIF_FONT);
      c.font = '900 24px ' + SERIF_FONT; c.fillStyle = '#ffe08a';
      c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 8;
      c.fillText(MOTIFS[idx].name, L.cx, hud.y + hud.h / 2);
      c.restore();
    }
    return;
  }

  const hud = hudRects().find((h) => h.id === 'galleryHeader');
  if (hud) {
    c.save(); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 21px ' + SERIF_FONT; c.fillStyle = '#ffe08a';
    c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 6;
    fitFontPx(c, 'Window Flower Gallery · ' + (G.galleryPage + 1) + '/2', hud.w, VW / VH >= 1.2 ? 21 : 16, 900, SERIF_FONT);
    c.fillText('Window Flower Gallery · ' + (G.galleryPage + 1) + '/2', hud.x + hud.w / 2, hud.y + hud.h / 2);
    c.restore();
  }
}

function renderPauseOverlay(c) {
  c.save();
  c.fillStyle = 'rgba(20, 12, 10, 0.66)'; c.fillRect(0, 0, VW, VH);
  const land = VW / VH >= 1.2;
  const pw = Math.min(L.safeW - 32, 460), ph = G.blurPaused ? 230 : 360;
  const px = L.cx - pw / 2, py = Math.max(66, VH / 2 - ph / 2 - 10);
  roundRectPath(c, px, py, pw, ph, 22);
  c.fillStyle = 'rgba(48,25,18,0.96)'; c.fill();
  c.lineWidth = 2; c.strokeStyle = 'rgba(246,196,83,0.65)'; c.stroke();

  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '900 25px ' + SERIF_FONT; c.fillStyle = '#ffe08a';
  const title = G.gmPaused ? 'Ad Break' : 'Paused';
  c.fillText(title, L.cx, py + 42);
  c.font = '700 15px ' + SANS_FONT; c.fillStyle = '#ffefc8';
  const sub = G.gmPaused ? 'Game resumes when ad ends' : (G.blurPaused ? 'Paused — Tap to Continue' : 'Paused — Click or press Space');
  c.fillText(G.blurPaused ? 'Paused — Tap to Continue' : sub, L.cx, py + 74);
  if (!G.blurPaused && !G.gmPaused) {
    c.font = '600 12px ' + SANS_FONT; c.fillStyle = 'rgba(255,232,190,0.78)';
    c.fillText('Paused — Click or press Space to resume', L.cx, py + 96);
  }
  c.restore();
}

function renderToast(c) {
  if (!G.toast || G.toastT <= 0) return;
  c.save();
  const w = Math.min(VW - 24, L.safeW - 24, 520), h = 40;
  const x = L.cx - w / 2, y = VH - (G.screen === 'play' && G.phase === 'snip' ? 118 : 18) - h - (G.screen === 'play' && G.phase !== 'snip' ? 64 : 0);
  // Position toast near top-center below top buttons to never block buttons
  const ty = G.screen === 'play' ? 74 : 64;
  const a = Math.min(1, G.toastT / 0.35);
  c.globalAlpha = a;
  roundRectPath(c, x, ty, w, h, 20);
  c.fillStyle = 'rgba(38,20,14,0.95)'; c.fill();
  c.lineWidth = 1.6; c.strokeStyle = 'rgba(246,196,83,0.7)'; c.stroke();
  c.font = '700 14px ' + SANS_FONT; c.fillStyle = '#ffe8ad'; c.textAlign = 'center'; c.textBaseline = 'middle';
  fitFontPx(c, G.toast, w - 24, 14, 700, SANS_FONT);
  c.fillText(G.toast, L.cx, ty + h / 2 + 0.5);
  c.restore();
}

function render() {
  computeLayout();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';

  if (G.sheetDirty) recomposeSheet();

  if (G.screen === 'menu') {
    renderMenu(ctx);
  } else if (G.screen === 'cozy') {
    renderCozy(ctx);
  } else if (G.screen === 'gallery') {
    renderGallery(ctx);
  } else if (G.screen === 'play') {
    if (G.phase === 'reveal') {
      drawRevealPhase(ctx);
    } else {
      drawWoodTable(ctx, VW, VH, G.time, G.phase === 'snip');
      if (G.phase === 'fold') drawFoldPhase(ctx);
      else if (G.phase === 'snip') drawSnipPhase(ctx);
    }
  }

  drawEffects(ctx);
  drawComboBadge(ctx);
  drawScissorsCursor(ctx);

  // Paint all interactive buttons via drawButton (single source of truth for hit-test & visuals)
  const btns = computeButtons();
  for (const b of btns) drawButton(ctx, b);

  if (isLogicPaused() && G.adPauseCount === 0 && !G.gmPaused) renderPauseOverlay(ctx);
  else if (G.gmPaused) renderPauseOverlay(ctx);

  renderToast(ctx);
}

// Boot sequence (runs after main.js & render.js loaded)
(function bootGame() {
  resizeCanvas();
  G.md = getMotifData(G.orderIdx);
  G.motif = MOTIFS[G.orderIdx];
  recomposeSheet();
  computeCutStats();
  computeLayout();
  render();
  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    if (!G.manualStep) {
      stepLogic(dt);
      render();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

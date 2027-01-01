// Prism Dot Atelier — Original 16x16 jewel gem palettes, mosaics & faceted diamond rendering
'use strict';

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
function easeOutCubic(t) { const u = 1 - clamp(t, 0, 1); return 1 - u * u * u; }

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const v = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return { r: (v >> 16) & 255, g: (v >> 8) & 255, b: v & 255 };
}
function rgbToHex(r, g, b) {
  const c = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}
function shadeHex(hex, amt) {
  const { r, g, b } = hexToRgb(hex);
  if (amt >= 0) return rgbToHex(lerp(r, 255, amt), lerp(g, 255, amt), lerp(b, 255, amt));
  const k = 1 + amt;
  return rgbToHex(r * k, g * k, b * k);
}
function rgbaHex(hex, a) {
  const { r, g, b } = hexToRgb(hex);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fitFontSize(ctx, str, maxW, basePx, weight, family, minPx) {
  let px = basePx;
  const fam = family || '"Trebuchet MS", "Segoe UI", Arial, sans-serif';
  const wt = weight || '700';
  while (px > (minPx || 9)) {
    ctx.font = wt + ' ' + px + 'px ' + fam;
    if (ctx.measureText(str).width <= maxW) return px;
    px -= 1;
  }
  ctx.font = wt + ' ' + Math.max(minPx || 9, px) + 'px ' + fam;
  return Math.max(minPx || 9, px);
}

function makeGemColor(hex, code, name) {
  return {
    hex, name, code,
    light: shadeHex(hex, 0.36),
    pale: shadeHex(hex, 0.64),
    table: shadeHex(hex, 0.14),
    mid: hex,
    dark: shadeHex(hex, -0.34),
    deep: shadeHex(hex, -0.58),
    glow: rgbaHex(hex, 0.55)
  };
}

// Palette codes A..G per color slot; symbols drawn alongside on trays
const CODE_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

function pal(list) {
  return list.map((item, i) => makeGemColor(item[0], CODE_LETTERS[i], item[1]));
}

function buildGrid(rows) {
  if (rows.length !== 16) throw new Error('Artwork must have 16 rows, got ' + rows.length);
  const out = [];
  for (let r = 0; r < 16; r++) {
    const line = rows[r];
    if (line.length !== 16) throw new Error('Artwork row ' + r + ' length ' + line.length + ': ' + line);
    const arr = [];
    for (let c = 0; c < 16; c++) {
      const ch = line[c];
      arr.push(ch === '.' ? -1 : Number(ch) - 1);
    }
    out.push(arr);
  }
  return out;
}

const ART_DEFS = [
  {
    name: "New Year Starbell", shortName: "Starbell",
    colors: pal([["#f6c445", "Gold"], ["#d98a1e", "Amber"], ["#e53e5c", "Ruby"], ["#22b573", "Emerald"], ["#28c2c8", "Teal"], ["#fff2cf", "Pearl"]]),
    rows: [
      ".......11.......",
      "......1111......",
      "..111112211111..",
      ".11111222211111.",
      "..111111111111..",
      "...5511221155...",
      "..55511..11555..",
      "...5536666355...",
      "....66333333....",
      "....66633333....",
      ".44366633333344.",
      "4433333333333344",
      "4222222222222224",
      ".......11.......",
      "................",
      "................"
    ]
  },
  {
    name: "Lucky Red Koi", shortName: "Red Koi",
    colors: pal([["#ef3f4c", "Red"], ["#ff7b47", "Coral"], ["#fff3e6", "Pearl"], ["#25b7b4", "Teal"], ["#197a8c", "Lagoon"], ["#ff8fb8", "Pink"], ["#55b957", "Leaf"]]),
    rows: [
      ".....444444.....",
      "..442235553444..",
      ".54233133313344.",
      ".52211113311134.",
      "4431113313311234",
      "4511113331331124",
      "4551331333133114",
      "4331333133313114",
      "4333113313311344",
      ".453311111111344",
      "..4333133313347.",
      ".66432333333537.",
      "666642233332377.",
      "6666642433227777",
      ".55544..442.777.",
      "................"
    ]
  },
  {
    name: "Snowy Owl", shortName: "Snowy Owl",
    colors: pal([["#f7f4ee", "Pearl"], ["#b9c7d6", "Ice"], ["#3b4d8f", "Indigo"], ["#6fa8dc", "Sky"], ["#f2b735", "Gold"], ["#3a3f52", "Slate"]]),
    rows: [
      "4..3........3..4",
      "..33........33..",
      "..333333333333..",
      "4331111111111334",
      ".31166511166513.",
      ".31166511166513.",
      ".31155516655513.",
      "4.311111111113.4",
      ".22112211221122.",
      "..211221122112..",
      ".22112211221122.",
      "4.221111111222.4",
      ".4.2222222222.4.",
      "....44....44....",
      "6666666666666666",
      "................"
    ]
  },
  {
    name: "Ruby Valentine Rose Bouquet", shortName: "Rose Bouquet",
    colors: pal([["#e0284d", "Ruby"], ["#9e1736", "Crimson"], ["#ff759f", "Rose"], ["#ffb3c7", "Blush"], ["#28a864", "Emerald"], ["#166b40", "Forest"], ["#f4c249", "Gold"]]),
    rows: [
      "...222....222...",
      "..22232..22212..",
      "..243242214442..",
      "..133422224331..",
      "..221224442112..",
      "..223244412222..",
      ".55552433425556.",
      ".55552141125655.",
      "5556522122255555",
      ".65555522555555.",
      "..555776677556..",
      "...5776776775...",
      "......7667......",
      ".....7.66.7.....",
      "................",
      "................"
    ]
  },
  {
    name: "Emerald Peacock", shortName: "Peacock",
    colors: pal([["#1fb878", "Emerald"], ["#1ca7a8", "Teal"], ["#2f6fe4", "Sapphire"], ["#243b8b", "Royal"], ["#f3c33d", "Gold"], ["#8e55d6", "Violet"], ["#8fd14f", "Lime"]]),
    rows: [
      "................",
      "....77777777....",
      "..765666564677..",
      ".71164212446117.",
      "5446555315556445",
      "5465253733215645",
      "5552225333222555",
      "1222233443322221",
      "5223333433333225",
      "5233333343333325",
      "2233333433333322",
      ".33333332233333.",
      "....33332233....",
      "......33333.....",
      "......5..5......",
      "................"
    ]
  },
  {
    name: "Aurora Whale", shortName: "Aurora Whale",
    colors: pal([["#3b8eea", "Blue"], ["#27427a", "Navy"], ["#bfe7f5", "Ice"], ["#4ef2b3", "Mint"], ["#28b8c9", "Cyan"], ["#9a6bff", "Violet"], ["#ffe07a", "Star"]]),
    rows: [
      "7.7...74444..7..",
      "47...44744447..7",
      "44444446...44474",
      "6444456665...444",
      "677...5.56666766",
      "..7....5...6677.",
      ".......5........",
      ".....221222.....",
      "...2111111112...",
      "..21111111111211",
      ".211211111111211",
      "..11111111111211",
      "..23333333331111",
      "...333333333..11",
      "................",
      "5222522252225222"
    ]
  },
  {
    name: "Sakura Fox", shortName: "Sakura Fox",
    colors: pal([["#f27935", "Orange"], ["#c4511d", "Rust"], ["#fff0d9", "Cream"], ["#ff9cc2", "Sakura"], ["#e85d92", "Blossom"], ["#6d4432", "Bark"], ["#3aa68c", "Teal"]]),
    rows: [
      "..11........11..",
      ".1211......1121.",
      ".12311....11231.",
      ".12311111112321.",
      ".11331111113311.",
      ".11131111113111.",
      "..111111111111..",
      ".7.1113113111.7.",
      "6775413333315776",
      "6744153333545.76",
      "6645455331143446",
      "6654341553133566",
      "6774551111354776",
      "6676333333333766",
      "...2222222222...",
      "................"
    ]
  },
  {
    name: "Lotus Blossom", shortName: "Lotus",
    colors: pal([["#f56fa6", "Pink"], ["#c93676", "Rose"], ["#ffc7dc", "Petal"], ["#f5c542", "Gold"], ["#4dbb68", "Leaf"], ["#2bb6b3", "Water"], ["#1b7f88", "Lagoon"]]),
    rows: [
      "......1331......",
      "......3223......",
      "...1..3223..1...",
      "..131.1221.131..",
      "..121313313121..",
      ".11213122131211.",
      ".12211133111221.",
      "..122111111221..",
      ".44412222214444.",
      "5555551441555555",
      "6655555555555566",
      ".66666666666666.",
      "..777777777777..",
      "...6666666666...",
      "................",
      "................"
    ]
  },
  {
    name: "Crystal Unicorn", shortName: "Unicorn",
    colors: pal([["#fbf7ff", "Pearl"], ["#cbb8ee", "Lavender"], ["#f6c644", "Gold"], ["#ff85b3", "Pink"], ["#5fd9e8", "Cyan"], ["#a678f2", "Violet"], ["#69e2b0", "Mint"]]),
    rows: [
      ".7....33......7.",
      "7....333.......7",
      "....33111.......",
      "...3311111.4455.",
      "7.33111111145566",
      ".731112211115667",
      ".311661221664567",
      ".311661111644567",
      ".111111111154567",
      "..11111111145567",
      "...111111115667.",
      "...21111115467..",
      "..222111122226..",
      ".66.2.2222.2.66.",
      "66..2.....2.66..",
      "................"
    ]
  },
  {
    name: "Fire Goat Zodiac", shortName: "Fire Goat",
    colors: pal([["#e63946", "Red"], ["#b31e2e", "Crimson"], ["#f4bd36", "Gold"], ["#ffeed2", "Cream"], ["#f5852a", "Ember"], ["#8b4a2b", "Cocoa"], ["#2cb67d", "Jade"]]),
    rows: [
      "..7..........7..",
      ".7333......3337.",
      "73..33....33..37",
      ".3..33555533..3.",
      "7333555555553337",
      "..534444444435..",
      "..5.46644664.5..",
      "....46644664....",
      ".7..64444446..7.",
      ".7..44411444..7.",
      ".....444444.....",
      "..211113311112..",
      "..222123321222..",
      "....22....22....",
      "...422....114...",
      "....11.....1...."
    ]
  },
  {
    name: "Winter Penguin", shortName: "Penguin",
    colors: pal([["#26344f", "Navy"], ["#465c82", "Slate"], ["#f7f5ef", "Snow"], ["#ff9d2e", "Orange"], ["#e63e4d", "Red"], ["#8fd8f2", "Ice"]]),
    rows: [
      "................",
      ".....111111.....",
      "....11111111....",
      "...1313113131...",
      "...1333443331...",
      "..111114411111..",
      "..155555555551..",
      "..225533333122..",
      ".22255333331222.",
      ".22253333333222.",
      ".2.2333333332.2.",
      "...2133333312...",
      "....13333331....",
      ".....111111.....",
      "....44411444....",
      "6666666666666666"
    ]
  },
  {
    name: "Royal Butterfly", shortName: "Butterfly",
    colors: pal([["#2d6cdf", "Sapphire"], ["#8d50d8", "Amethyst"], ["#e83e6b", "Ruby"], ["#f5c531", "Gold"], ["#34c6e3", "Cyan"], ["#26255c", "Indigo"]]),
    rows: [
      ".....6....6.....",
      "..61466..66416..",
      ".64111466411146.",
      "6413311661133146",
      "6414311441134146",
      "6413311661133146",
      "6411111661111146",
      ".64444444444446.",
      "..666666666666..",
      "..522256652225..",
      ".65442244224456.",
      ".65242266224256.",
      "..222256652222..",
      "...6526..6256...",
      "..6..........6..",
      "................"
    ]
  }
];

// Fix Royal Butterfly row 0 length via safe pad/slice in builder check below
ART_DEFS[11].rows[14] = '..6..........6..';

const ARTWORKS = ART_DEFS.map((d) => {
  const matrix = buildGrid(d.rows);
  let total = 0;
  const counts = new Array(d.colors.length).fill(0);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) {
    const v = matrix[r][c];
    if (v >= 0) { total++; counts[v]++; }
  }
  const parTime = Math.round(42 + total * 0.2);
  return { name: d.name, shortName: d.shortName, colors: d.colors, matrix, total, counts, parTime };
});

// Cute original geometric customer avatars & order lines
const CUSTOMERS = [
  { name: 'Mochi Fox', line: 'A lucky starbell for my New Year window!', bg: '#ffcf8c', fur: '#ef7d3b', accent: '#fff3de' },
  { name: 'Pip Rabbit', line: 'Please dot a lucky koi for good fortune!', bg: '#ffd2e2', fur: '#f7a8c4', accent: '#ffffff' },
  { name: 'Bramble Bear', line: 'A snowy friend for our winter cabin.', bg: '#cde6ff', fur: '#a8764f', accent: '#f5e6d3' },
  { name: 'Clover Bunny', line: 'Red roses say be mine, always!', bg: '#ffe0d1', fur: '#f2b8d0', accent: '#ffffff' },
  { name: 'Zazu Bird', line: 'Make my feathers shimmer like jewels!', bg: '#d8ffe9', fur: '#37b87f', accent: '#f8d558' },
  { name: 'Nori Otter', line: 'I dream of whales swimming under lights.', bg: '#d4ecff', fur: '#8c6a52', accent: '#f3e5d5' },
  { name: 'Suki Cat', line: 'Sakura petals and a sleepy fox, purr-fect.', bg: '#ffe3f0', fur: '#f4b26a', accent: '#fff5e8' },
  { name: 'Lumi Frog', line: 'A glowing lotus for my pond lantern!', bg: '#e2ffd6', fur: '#7ccf63', accent: '#fff7c2' },
  { name: 'Celeste Star', line: 'A crystal unicorn to guard my dreams.', bg: '#e8dcff', fur: '#b393f5', accent: '#fff6fb' },
  { name: 'Kiki Kid', line: '2027 Fire Goat with gold horns and red scarf!', bg: '#ffe1c4', fur: '#f6d7a7', accent: '#e63946' },
  { name: 'Pogo Chick', line: 'A cozy penguin in his warmest scarf.', bg: '#d8f4ff', fur: '#ffd15c', accent: '#ff9d2e' },
  { name: 'Iris Moth', line: 'One royal butterfly for my collection!', bg: '#e5dcff', fur: '#9b7ef5', accent: '#7ce6ff' }
];

function drawSymbolMark(ctx, shapeIdx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  const k = shapeIdx % 7;
  if (k === 0) { ctx.arc(x, y, r * 0.78, 0, Math.PI * 2); }
  else if (k === 1) { ctx.moveTo(x, y - r * 0.95); ctx.lineTo(x + r * 0.9, y + r * 0.75); ctx.lineTo(x - r * 0.9, y + r * 0.75); ctx.closePath(); }
  else if (k === 2) { ctx.rect(x - r * 0.72, y - r * 0.72, r * 1.44, r * 1.44); }
  else if (k === 3) { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); }
  else if (k === 4) {
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.44;
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  } else if (k === 5) {
    ctx.moveTo(x, y + r * 0.85);
    ctx.bezierCurveTo(x - r * 1.25, y - r * 0.05, x - r * 0.6, y - r * 1.0, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.0, x + r * 1.25, y - r * 0.05, x, y + r * 0.85);
  } else {
    ctx.moveTo(x - r * 0.3, y - r); ctx.lineTo(x + r * 0.3, y - r); ctx.lineTo(x + r * 0.3, y - r * 0.3);
    ctx.lineTo(x + r, y - r * 0.3); ctx.lineTo(x + r, y + r * 0.3); ctx.lineTo(x + r * 0.3, y + r * 0.3);
    ctx.lineTo(x + r * 0.3, y + r); ctx.lineTo(x - r * 0.3, y + r); ctx.lineTo(x - r * 0.3, y + r * 0.3);
    ctx.lineTo(x - r, y + r * 0.3); ctx.lineTo(x - r, y - r * 0.3); ctx.lineTo(x - r * 0.3, y - r * 0.3); ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

// Vector faceted 3D diamond — crisp at any size
function drawFacetedGem(ctx, cx, cy, r, col, rot, scalePop) {
  const s = scalePop === undefined ? 1 : scalePop;
  if (s <= 0.02) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (rot) ctx.rotate(rot);

  // Soft contact shadow
  ctx.fillStyle = 'rgba(40,20,50,0.28)';
  ctx.beginPath(); ctx.ellipse(r * 0.07, r * 0.14, r * 0.96, r * 0.86, 0, 0, Math.PI * 2); ctx.fill();

  // Octagonal outer crown
  const N = 8;
  const outer = [], inner = [];
  for (let i = 0; i < N; i++) {
    const a = -Math.PI / 2 + (i + 0.5) * (Math.PI * 2 / N);
    outer.push([Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92]);
    const ai = -Math.PI / 2 + (i + 0.5) * (Math.PI * 2 / N);
    inner.push([Math.cos(ai) * r * 0.47, Math.sin(ai) * r * 0.47]);
  }

  ctx.beginPath();
  outer.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.fillStyle = col.mid; ctx.fill();

  // 8 crown facets (alternating bright & dark)
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    ctx.beginPath();
    ctx.moveTo(outer[i][0], outer[i][1]);
    ctx.lineTo(outer[j][0], outer[j][1]);
    ctx.lineTo(inner[j][0], inner[j][1]);
    ctx.lineTo(inner[i][0], inner[i][1]);
    ctx.closePath();
    const t = ((i + 2) % 8);
    ctx.fillStyle = (t === 0 || t === 1) ? col.pale : (t === 4 || t === 5 ? col.dark : col.light);
    ctx.fill();
  }
  // Table octagon
  ctx.beginPath();
  inner.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.fillStyle = col.table; ctx.fill();

  // Specular sheen on table
  ctx.beginPath();
  ctx.moveTo(inner[6][0], inner[6][1]); ctx.lineTo(inner[7][0], inner[7][1]);
  ctx.lineTo(0, 0); ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();

  // Crisp rim stroke
  ctx.beginPath();
  outer.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.strokeStyle = col.deep; ctx.globalAlpha = 0.65; ctx.lineWidth = Math.max(0.6, r * 0.06); ctx.stroke();
  ctx.globalAlpha = 1;

  // Small static specular glint star on top-left crown
  drawGlintStar(ctx, -r * 0.34, -r * 0.38, Math.max(1.5, r * 0.28), 0.88);
  ctx.restore();
}

function drawGlintStar(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, rr = i % 2 === 0 ? r : r * 0.24;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// Cached diamond sprites keyed by hex + radius bucket for fast full-board draws
const GEM_SPRITE_CACHE = new Map();
function getGemSprite(col, rBucket) {
  const key = col.hex + '_' + rBucket;
  let spr = GEM_SPRITE_CACHE.get(key);
  if (spr) return spr;
  const pad = Math.ceil(rBucket * 1.3);
  spr = document.createElement('canvas');
  spr.width = spr.height = pad * 2;
  const sctx = spr.getContext('2d');
  drawFacetedGem(sctx, pad, pad, rBucket, col, 0, 1);
  GEM_SPRITE_CACHE.set(key, spr);
  return spr;
}

function drawCustomerAvatar(ctx, cx, cy, r, custIdx) {
  const c = CUSTOMERS[((custIdx % CUSTOMERS.length) + CUSTOMERS.length) % CUSTOMERS.length];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = c.bg; ctx.fill();
  ctx.lineWidth = Math.max(1.2, r * 0.1); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.stroke();
  // Ears
  ctx.fillStyle = c.fur;
  if (custIdx % 3 === 0 || custIdx % 3 === 2) {
    // pointed / round ears
    ctx.beginPath();
    ctx.moveTo(-r * 0.68, -r * 0.2); ctx.lineTo(-r * 0.62, -r * 0.86); ctx.lineTo(-r * 0.15, -r * 0.55); ctx.closePath();
    ctx.moveTo(r * 0.68, -r * 0.2); ctx.lineTo(r * 0.62, -r * 0.86); ctx.lineTo(r * 0.15, -r * 0.55); ctx.closePath();
    ctx.fill();
  } else if (custIdx % 3 === 1) {
    roundRectPath(ctx, -r * 0.58, -r * 1.0, r * 0.36, r * 0.72, r * 0.18); ctx.fill();
    roundRectPath(ctx, r * 0.22, -r * 1.0, r * 0.36, r * 0.72, r * 0.18); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(-r * 0.52, -r * 0.48, r * 0.28, 0, Math.PI * 2); ctx.arc(r * 0.52, -r * 0.48, r * 0.28, 0, Math.PI * 2); ctx.fill();
  }
  // Head
  ctx.beginPath(); ctx.arc(0, r * 0.08, r * 0.64, 0, Math.PI * 2); ctx.fillStyle = c.fur; ctx.fill();
  // Muzzle
  ctx.beginPath(); ctx.ellipse(0, r * 0.26, r * 0.32, r * 0.22, 0, 0, Math.PI * 2); ctx.fillStyle = c.accent; ctx.fill();
  // Eyes
  ctx.fillStyle = '#252033';
  ctx.beginPath(); ctx.arc(-r * 0.23, -r * 0.02, r * 0.085, 0, Math.PI * 2); ctx.arc(r * 0.23, -r * 0.02, r * 0.085, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(-r * 0.21, -r * 0.045, r * 0.03, 0, Math.PI * 2); ctx.arc(r * 0.25, -r * 0.045, r * 0.03, 0, Math.PI * 2); ctx.fill();
  // Nose
  ctx.fillStyle = '#3a2836';
  ctx.beginPath(); ctx.arc(0, r * 0.2, r * 0.07, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Draw a full mosaic (used for gallery, reference cards, posters, preview, board)
function drawMiniMosaic(ctx, art, x, y, size, opts) {
  const o = opts || {};
  const cell = size / 16;
  if (o.backdrop !== false) {
    roundRectPath(ctx, x - cell * 0.6, y - cell * 0.6, size + cell * 1.2, size + cell * 1.2, cell * 1.6);
    ctx.fillStyle = o.bg || '#fff3e2'; ctx.fill();
  }
  for (let r = 0; r < 16; r++) {
    for (let c = 0; c < 16; c++) {
      const v = art.matrix[r][c];
      if (v < 0) continue;
      if (o.silhouette) {
        ctx.fillStyle = 'rgba(155,140,190,0.36)';
        ctx.beginPath(); ctx.arc(x + (c + 0.5) * cell, y + (r + 0.5) * cell, cell * 0.38, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      const col = art.colors[v];
      if (o.flat) {
        ctx.fillStyle = col.mid;
        ctx.fillRect(x + c * cell + 0.5, y + r * cell + 0.5, cell - 1, cell - 1);
      } else {
        drawFacetedGem(ctx, x + (c + 0.5) * cell, y + (r + 0.5) * cell, cell * 0.46, col, 0, 1);
      }
    }
  }
}

function drawMosaicFramed(ctx, art, cx, cy, size, stars, frameStyle) {
  const gold = frameStyle !== 'plain';
  const pad = size * 0.085;
  const outer = size + pad * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = size * 0.08; ctx.shadowOffsetY = size * 0.03;
  roundRectPath(ctx, cx - outer / 2, cy - outer / 2, outer, outer, size * 0.05);
  const g = ctx.createLinearGradient(cx - outer / 2, cy - outer / 2, cx + outer / 2, cy + outer / 2);
  if (gold) { g.addColorStop(0, '#f8d889'); g.addColorStop(0.3, '#b87b28'); g.addColorStop(0.55, '#ffe9ad'); g.addColorStop(0.8, '#a86b1d'); g.addColorStop(1, '#e7bc62'); }
  else { g.addColorStop(0, '#f5dfd0'); g.addColorStop(0.5, '#d6a78e'); g.addColorStop(1, '#f3d8c6'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  roundRectPath(ctx, cx - size / 2 - pad * 0.2, cy - size / 2 - pad * 0.2, size + pad * 0.4, size + pad * 0.4, size * 0.02);
  ctx.fillStyle = '#3b2430'; ctx.fill();
  drawMiniMosaic(ctx, art, cx - size / 2, cy - size / 2, size, { bg: '#fff4e4', backdrop: true });
  if (stars !== undefined && stars > 0) {
    for (let i = 0; i < stars; i++) {
      const sx = cx + (i - (stars - 1) / 2) * size * 0.22;
      drawStarShape(ctx, sx, cy + outer / 2 - size * 0.01, size * 0.085, '#ffd54f', '#7a4a10');
    }
  }
}

function drawStarShape(ctx, cx, cy, r, fill, stroke) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : r * 0.45;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = fill || '#ffd54f'; ctx.fill();
  if (stroke) { ctx.lineWidth = Math.max(1, r * 0.14); ctx.strokeStyle = stroke; ctx.stroke(); }
  ctx.restore();
}

;
// Prism Dot Atelier — Main Game Logic, WebAudio, Input, SDK Bridge & Test API
'use strict';

const GAME_TITLE = "Prism Dot Atelier";
const SAVE_KEY = 'prism_dot_atelier_save_v1';
const GRID_N = 16;
const CELL_COUNT = GRID_N * GRID_N;
const PLACE_INTERVAL = 0.05; // 20 gems per second max on pen swipes

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
let VW = window.innerWidth || 1280, VH = window.innerHeight || 720, DPR = 1;

const PENTA = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51, 1567.98, 1760.00];

// ---------------- WebAudio Synthesizer ----------------
const AudioEng = (function () {
  let ac = null, master = null, musicGain = null, sfxGain = null;
  let unlocked = false, bgmTimer = null, nextNoteTime = 0, stepIdx = 0;
  let lastClink = 0, lastWrong = 0, lastSweepNote = 0;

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

  // Cozy celesta/marimba chord loop (F major pentatonic warmth)
  const BGM_NOTES = [
    523.25, 0, 659.25, 587.33, 440.00, 0, 392.00, 349.23,
    440.00, 523.25, 0, 659.25, 587.33, 0, 523.25, 440.00,
    349.23, 440.00, 523.25, 587.33, 659.25, 0, 783.99, 659.25,
    587.33, 0, 440.00, 523.25, 392.00, 0, 349.23, 0
  ];
  const CHORDS = [
    [174.61, 220.00, 261.63], [196.00, 246.94, 293.66],
    [146.83, 220.00, 261.63], [130.81, 196.00, 261.63]
  ];

  function scheduleBGM() {
    if (!ac || !unlocked) return;
    if (isMutedNow() || !G.musicOn || ac.state === 'suspended') { nextNoteTime = ac.currentTime + 0.1; return; }
    const stepDur = 0.29;
    while (nextNoteTime < ac.currentTime + 0.35) {
      const bar = Math.floor(stepIdx / 8) % CHORDS.length;
      if (stepIdx % 8 === 0) {
        const ch = CHORDS[bar];
        for (let i = 0; i < ch.length; i++) tone(ch[i], 2.2, 'sine', 0.075, nextNoteTime + i * 0.02, musicGain);
      }
      const f = BGM_NOTES[stepIdx % BGM_NOTES.length];
      if (f > 0) {
        tone(f, 0.85, 'sine', 0.09, nextNoteTime, musicGain);
        tone(f * 2, 0.32, 'sine', 0.022, nextNoteTime, musicGain);
      }
      stepIdx++;
      nextNoteTime += stepDur;
    }
  }

  return {
    unlock, sync, isUnlocked: () => unlocked,
    gains() { return musicGain && sfxGain ? { music: musicGain.gain.value, sfx: sfxGain.gain.value } : { music: 0, sfx: 0 }; },
    clink(combo) {
      if (!ac || !G.sfxOn || isMutedNow()) return;
      const nowMs = performance.now();
      if (nowMs - lastClink < 22) return;
      lastClink = nowMs;
      const idx = Math.min(PENTA.length - 1, Math.max(0, combo - 1));
      const oct = combo > 25 ? 1.25 : 1;
      const f = PENTA[idx % PENTA.length] * (idx >= PENTA.length ? 1.2 : 1) * oct;
      tone(f, 0.24, 'sine', 0.26);
      tone(f * 2.76, 0.09, 'sine', 0.065);
      tone(f * 1.5, 0.15, 'triangle', 0.05);
      noiseBurst(0.03, 4200, 0.05, 3);
    },
    multiClink(combo) {
      if (!ac || !G.sfxOn || isMutedNow()) return;
      const base = Math.min(6, Math.max(0, combo % 6));
      for (let i = 0; i < 5; i++) {
        const f = PENTA[(base + i) % PENTA.length] * 1.1;
        tone(f, 0.2, 'sine', 0.2, ac.currentTime + i * 0.032);
        tone(f * 2.76, 0.08, 'sine', 0.05, ac.currentTime + i * 0.032);
      }
      noiseBurst(0.22, 2600, 0.14, 1.4, 6200);
    },
    sweepTick(step) {
      if (!ac || !G.sfxOn || isMutedNow()) return;
      const nowMs = performance.now();
      if (nowMs - lastSweepNote < 38) return;
      lastSweepNote = nowMs;
      const f = PENTA[step % PENTA.length];
      tone(f, 0.22, 'sine', 0.15);
    },
    beamStart() {
      noiseBurst(0.9, 800, 0.22, 1.2, 5400);
      for (let i = 0; i < 6; i++) tone(PENTA[i % PENTA.length], 0.4, 'triangle', 0.12, ac ? ac.currentTime + i * 0.07 : 0);
    },
    wrong() {
      if (!ac || !G.sfxOn || isMutedNow()) return;
      const nowMs = performance.now();
      if (nowMs - lastWrong < 130) return;
      lastWrong = nowMs;
      tone(210, 0.11, 'triangle', 0.16, 0, sfxGain, 155);
    },
    streak() {
      if (!ac || !G.sfxOn) return;
      [659.25, 880, 1174.66, 1318.51].forEach((f, i) => tone(f, 0.35, 'sine', 0.16, ac ? ac.currentTime + i * 0.055 : 0));
    },
    star(i) {
      const f = [659.25, 783.99, 1046.50][i % 3];
      tone(f, 0.55, 'sine', 0.26);
      tone(f * 2, 0.35, 'sine', 0.1);
      tone(f * 1.5, 0.5, 'triangle', 0.12);
    },
    fanfare() {
      if (!ac || !G.sfxOn || isMutedNow()) return;
      [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
        tone(f, 0.9, 'triangle', 0.15, ac.currentTime + i * 0.09);
        tone(f * 2, 0.4, 'sine', 0.06, ac.currentTime + i * 0.09);
      });
      noiseBurst(0.8, 3200, 0.12, 1.1, 7800);
    },
    click() {
      if (!ac || !G.sfxOn || isMutedNow()) return;
      tone(880, 0.06, 'triangle', 0.12);
      tone(1320, 0.08, 'sine', 0.07);
    }
  };
})();

// ---------------- Game State ----------------
function defaultUnlocked() {
  const u = new Array(12).fill(false);
  u[0] = u[1] = u[2] = u[3] = true;
  return u;
}

const G = {
  screen: 'menu', menuMode: 'rush', mode: 'rush', level: 1, artIdx: 0, phase: 'dotting',
  board: new Array(CELL_COUNT).fill(-1), placed: new Array(CELL_COUNT).fill(false),
  placedAt: new Array(CELL_COUNT).fill(-99), lucky: new Array(CELL_COUNT).fill(false),
  remByColor: new Array(7).fill(0), remTotal: 0, totalCells: 0, placedCount: 0,
  selectedColor: 0, attempts: 0, validPlacements: 0, combo: 0, maxCombo: 0,
  coins: 0, starsMap: new Array(12).fill(0), unlocked: defaultUnlocked(), completed: new Array(12).fill(false),
  highestOrder: 1, levelTime: 0, parTime: 70,
  starsEarned: 0, starsPopped: 0, lastBaseCoins: 0, lastBonusCoins: 0, lastEarnedCoins: 0, luckyCoins: 0, runBonusCoins: 0,
  accuracy: 100, multiUnlocked: false, multiActive: false,
  musicOn: true, sfxOn: true,
  userPaused: false, blurPaused: false, adPauseCount: 0, gmPaused: false,
  time: 0, elapsed: 0, rafLast: 0, manualStep: false, revealT: 0,
  particles: [], floaters: [], callout: null, queue: [], queuedSet: new Set(), placeCooldown: 0,
  autoDot: null, rewardCount: 0, lastRewardTime: -99,
  toast: '', lastToast: '', toastTimer: 0, wiggle: 0,
  pointerX: -999, pointerY: -999, pointerDown: false, pointerActive: false, penHideT: 0, penDownOnBoard: false, lastPtrCell: -1,
  hoverBtn: null, pressedBtn: null, nextPending: false,
  galleryMode: 'album', gallerySelected: -1,
  previewPlaced: new Array(CELL_COUNT).fill(false), previewArt: 0, previewTimer: 0, previewCount: 0, previewTick: 0,
  buttons: [], layout: null, bgCache: null, bgKey: '',
  rng: mulberry32(20270101),
  dust: []
};

for (let i = 0; i < 42; i++) {
  G.dust.push({ x: (i * 73.7) % 1, y: (i * 41.3) % 1, r: 1 + (i % 4) * 0.7, sp: 6 + (i % 5) * 3, ph: i * 1.7 });
}

function art() { return ARTWORKS[G.artIdx] || ARTWORKS[0]; }
function totalStars() { return G.starsMap.reduce((s, v) => s + (v || 0), 0); }
function completedCount() { return G.completed.filter(Boolean).length; }
function unlockedCount() { return G.unlocked.filter(Boolean).length; }
function accuracyNow() { return G.attempts > 0 ? (G.validPlacements / G.attempts) * 100 : 100; }

function isFrozen() {
  return !!(G.userPaused || G.blurPaused || G.adPauseCount > 0 || G.gmPaused || (typeof document !== 'undefined' && document.hidden));
}

// ---------------- Persistence ----------------
function saveLocal() {
  try {
    const data = {
      coins: G.coins, starsMap: G.starsMap, unlocked: G.unlocked, completed: G.completed,
      highestOrder: G.highestOrder, musicOn: G.musicOn, sfxOn: G.sfxOn,
      multiUnlocked: G.multiUnlocked, rewardCount: G.rewardCount
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    if (window.GameBridge && GameBridge.cloudSave) GameBridge.cloudSave(data);
  } catch (e) {}
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (typeof d.coins === 'number' && isFinite(d.coins)) G.coins = Math.max(0, d.coins);
    if (Array.isArray(d.starsMap) && d.starsMap.length === 12) G.starsMap = d.starsMap.map((v) => clamp(Number(v) || 0, 0, 3));
    if (Array.isArray(d.unlocked) && d.unlocked.length === 12) {
      G.unlocked = d.unlocked.map(Boolean);
      for (let i = 0; i < 4; i++) G.unlocked[i] = true;
    }
    if (Array.isArray(d.completed) && d.completed.length === 12) G.completed = d.completed.map(Boolean);
    if (typeof d.highestOrder === 'number') G.highestOrder = clamp(Math.round(d.highestOrder), 1, 12);
    if (typeof d.musicOn === 'boolean') G.musicOn = d.musicOn;
    if (typeof d.sfxOn === 'boolean') G.sfxOn = d.sfxOn;
    if (d.multiUnlocked) G.multiUnlocked = true;
    if (typeof d.rewardCount === 'number') G.rewardCount = d.rewardCount;
  } catch (e) {}
  if (totalStars() >= 12) G.multiUnlocked = true;
}

function clearInputs() {
  G.pointerDown = false; G.penDownOnBoard = false; G.lastPtrCell = -1;
  G.queue = []; G.queuedSet.clear();
}

// ---------------- Toast & Particles ----------------
function showToast(msg, dur) {
  G.toast = msg; G.lastToast = msg; G.toastTimer = dur || 2.4;
}

function spawnSparks(x, y, colHex, n, power) {
  const rng = G.rng;
  const count = n || 14, pw = power || 1;
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, sp = (50 + rng() * 170) * pw;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 35 * pw,
      life: 0.42 + rng() * 0.42, maxLife: 0.85,
      size: 2 + rng() * 3.4, color: i % 3 === 0 ? '#fffbe6' : (i % 3 === 1 ? colHex : '#ffe38a'),
      kind: 'spark', rot: rng() * 6.28, vr: (rng() - 0.5) * 10
    });
  }
  if (G.particles.length > 380) G.particles.splice(0, G.particles.length - 380);
}

function spawnRainbow(x0, y0, x1, y1) {
  const cols = ['#ff5f7a', '#ffc44d', '#5ef2b0', '#5bc8ff', '#b388ff'];
  for (let i = 0; i < 24; i++) {
    const t = i / 23, x = lerp(x0, x1, t), y = lerp(y0, y1, t);
    G.particles.push({
      x, y: y + Math.sin(t * 9) * 6, vx: (G.rng() - 0.5) * 60, vy: -30 - G.rng() * 60,
      life: 0.6, maxLife: 0.6, size: 3.2, color: cols[i % cols.length], kind: 'diamond', rot: t * 3, vr: 4
    });
  }
}

function spawnConfetti(cx, cy, spreadW) {
  const colors = ['#ffd54f', '#ff5f7a', '#4ef2b3', '#5bc8ff', '#b388ff', '#fff5d6'];
  const rng = G.rng;
  for (let i = 0; i < 110; i++) {
    G.particles.push({
      x: cx + (rng() - 0.5) * spreadW, y: cy - 20 - rng() * 40,
      vx: (rng() - 0.5) * 380, vy: -120 - rng() * 260,
      life: 2.0 + rng() * 1.5, maxLife: 3.5,
      size: 4 + rng() * 5, color: colors[i % colors.length],
      kind: i % 4 === 0 ? 'spark' : 'confetti', rot: rng() * 6.28, vr: (rng() - 0.5) * 12
    });
  }
}

function addFloater(x, y, text, color, big) {
  G.callout = { text, color: color || '#fff4c2', life: 1.35, maxLife: 1.35, big: !!big };
}

// ---------------- Level Setup ----------------
function resetBoardForArt(artIdx) {
  G.artIdx = clamp(artIdx, 0, ARTWORKS.length - 1);
  const a = art();
  G.board = new Array(CELL_COUNT).fill(-1);
  G.placed = new Array(CELL_COUNT).fill(false);
  G.placedAt = new Array(CELL_COUNT).fill(-99);
  G.lucky = new Array(CELL_COUNT).fill(false);
  G.remByColor = new Array(a.colors.length).fill(0);
  let tot = 0;
  const artCells = [];
  for (let r = 0; r < GRID_N; r++) for (let c = 0; c < GRID_N; c++) {
    const idx = r * GRID_N + c, v = a.matrix[r][c];
    G.board[idx] = v;
    if (v >= 0) { G.remByColor[v]++; tot++; artCells.push(idx); }
  }
  G.totalCells = tot; G.remTotal = tot; G.placedCount = 0;

  // 2 Lucky Drill cells randomly chosen among art cells (deterministic seed)
  const pool = artCells.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(G.rng() * (i + 1));
    const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
  }
  for (let i = 0; i < Math.min(2, pool.length); i++) G.lucky[pool[i]] = true;

  // Pick initial selected color as the most plentiful color for immediate satisfaction
  let bestC = 0;
  for (let i = 1; i < G.remByColor.length; i++) if (G.remByColor[i] > G.remByColor[bestC]) bestC = i;
  G.selectedColor = bestC;
  G.attempts = 0; G.validPlacements = 0; G.combo = 0; G.maxCombo = 0;
  G.levelTime = 0; G.parTime = a.parTime; G.accuracy = 100;
  G.phase = 'dotting'; G.revealT = 0; G.starsEarned = 0; G.starsPopped = 0;
  G.lastBaseCoins = 0; G.lastBonusCoins = 0; G.lastEarnedCoins = 0; G.luckyCoins = 0; G.runBonusCoins = 0;
  G.autoDot = null; G.queue = []; G.queuedSet.clear(); G.placeCooldown = 0;
  G.particles = []; G.floaters = []; G.callout = null; G.toastTimer = 0; G.wiggle = 0;
  G.multiActive = false; G.nextPending = false;
}

function startLevel(level, mode, artIdxOverride) {
  G.mode = mode === 'cozy' ? 'cozy' : 'rush';
  if (G.mode === 'cozy') {
    const idx = artIdxOverride !== undefined ? artIdxOverride : clamp((level || 1) - 1, 0, 11);
    G.level = G.artIdxForOrder(idx);
    G.rng = mulberry32(7001 + idx * 131);
    resetBoardForArt(idx);
  } else {
    const lv = Math.max(1, Math.round(level || 1));
    const wrapped = ((lv - 1) % 12 + 12) % 12;
    G.level = lv;
    G.rng = mulberry32(3109 + wrapped * 977);
    resetBoardForArt(wrapped);
  }
  G.screen = 'play';
  G.userPaused = false; G.blurPaused = false; G.gmPaused = false; G.adPauseCount = 0;
  G.gallerySelected = -1;
  clearInputs();
  AudioEng.sync();
  computeLayout();
  render();
}
G.artIdxForOrder = (idx) => idx + 1;

// ---------------- Core Dotting ----------------
function nextIncompleteColor(fromIdx) {
  const n = art().colors.length;
  for (let k = 1; k <= n; k++) {
    const i = (fromIdx + k) % n;
    if (G.remByColor[i] > 0) return i;
  }
  return fromIdx;
}

function placeOne(idx, source) {
  if (idx < 0 || idx >= CELL_COUNT || G.placed[idx]) return false;
  const v = G.board[idx];
  if (v < 0) return false;
  if ((source === 'pen' || source === 'multi') && v !== G.selectedColor) return false;
  G.placed[idx] = true;
  G.placedAt[idx] = G.time;
  G.remByColor[v]--; G.remTotal--; G.placedCount++;

  const r = Math.floor(idx / GRID_N), c = idx % GRID_N;
  const L = G.layout;
  const cell = L ? L.board.cell : 26;
  const bx = L ? L.board.x : 0, by = L ? L.board.y : 0;
  const px = bx + (c + 0.5) * cell, py = by + (r + 0.5) * cell;
  const col = art().colors[v];

  if (source === 'pen' || source === 'multi') {
    G.attempts++; G.validPlacements++;
    G.combo++; if (G.combo > G.maxCombo) G.maxCombo = G.combo;
    if (source === 'multi') AudioEng.multiClink(G.combo);
    else AudioEng.clink(G.combo);
  } else {
    AudioEng.sweepTick(G.placedCount);
  }

  spawnSparks(px, py, col.hex, source === 'auto' ? 10 : (source === 'multi' ? 12 : 15), source === 'multi' ? 1.3 : 1);

  if (G.lucky[idx]) {
    G.lucky[idx] = false;
    G.luckyCoins += 15; G.runBonusCoins += 15; G.coins += 15;
    spawnSparks(px, py, '#ff6b9d', 22, 1.5);
    addFloater(px, py - 10, 'LUCKY DRILL +15!', '#ffe066', true);
    AudioEng.streak();
  }

  if (G.combo > 0 && (G.combo === 10 || G.combo === 25 || G.combo === 50 || G.combo === 100)) {
    addFloater(px, py - 14, 'STREAK x' + G.combo + '!', '#7cf3ff', true);
    AudioEng.streak();
  } else if (G.combo > 0 && G.combo % 25 === 0) {
    addFloater(px, py - 14, 'PERFECT x' + G.combo + '!', '#ffd54f', false);
  }

  if (G.remByColor[G.selectedColor] === 0 && G.remTotal > 0) {
    G.selectedColor = nextIncompleteColor(G.selectedColor);
  }

  G.accuracy = accuracyNow();
  if (G.remTotal <= 0 && G.phase === 'dotting') triggerComplete();
  return true;
}

function wrongTap(idx) {
  if (G.phase !== 'dotting' || isFrozen() || G.remTotal <= 0) return;
  const v = G.board[idx];
  if (v < 0 || G.placed[idx]) return;
  G.wiggle = 0.42;
  const r = Math.floor(idx / GRID_N), c = idx % GRID_N;
  const L = G.layout;
  const px = L ? L.board.x + (c + 0.5) * L.board.cell : VW / 2;
  const py = L ? L.board.y + (r + 0.5) * L.board.cell : VH / 2;
  if (G.mode !== 'cozy') {
    G.attempts++;
    G.combo = 0;
    G.accuracy = accuracyNow();
    const col = art().colors[v];
    showToast('Needs ' + col.name.toLowerCase() + ' gem (' + col.code + ')', 2.1);
  } else {
    showToast('Cozy Zen: dot ' + art().colors[v].code + ' cells here', 1.6);
  }
  AudioEng.wrong();
}

function cellIndexAt(x, y) {
  if (!G.layout) computeLayout();
  const b = G.layout.board;
  if (x < b.x || y < b.y || x >= b.x + b.size || y >= b.y + b.size) return -1;
  const c = Math.floor((x - b.x) / b.cell), r = Math.floor((y - b.y) / b.cell);
  if (r < 0 || r >= GRID_N || c < 0 || c >= GRID_N) return -1;
  return r * GRID_N + c;
}

function tryPenAt(x, y, isClick) {
  if (G.phase !== 'dotting' || G.screen !== 'play' || isFrozen()) return;
  const idx = cellIndexAt(x, y);
  if (idx < 0) return;
  if (G.board[idx] < 0 || G.placed[idx]) return;
  if (G.multiActive && G.multiUnlocked) {
    doMultiplacer(x, y);
    return;
  }
  if (G.board[idx] === G.selectedColor) {
    if (G.placeCooldown <= 0) {
      placeOne(idx, 'pen');
      G.placeCooldown = PLACE_INTERVAL;
    } else if (!G.queuedSet.has(idx)) {
      G.queue.push(idx); G.queuedSet.add(idx);
    }
  } else if (isClick) {
    wrongTap(idx);
  }
}

function doMultiplacer(x, y) {
  if (G.autoDot) return;
  const nowT = G.time;
  if (G.placeCooldown > 0) return;
  const b = G.layout.board;
  const cc = (x - b.x) / b.cell, cr = (y - b.y) / b.cell;
  const cand = [];
  for (let idx = 0; idx < CELL_COUNT; idx++) {
    if (G.placed[idx] || G.board[idx] !== G.selectedColor) continue;
    const c = idx % GRID_N, r = Math.floor(idx / GRID_N);
    const dx = Math.abs(c - cc), dy = Math.abs(r - cr);
    if (dx <= 3.4 && dy <= 2.2) {
      cand.push({ idx, d: dx + dy * 1.35 });
    }
  }
  cand.sort((a, b2) => a.d - b2.d);
  const take = cand.slice(0, 5);
  if (take.length === 0) {
    G.wiggle = 0.16; G.placeCooldown = 0.12;
    return;
  }
  for (const t of take) placeOne(t.idx, 'multi');
  const tx = b.x + ((take[0].idx % GRID_N) + 0.5) * b.cell;
  const ty = b.y + (Math.floor(take[0].idx / GRID_N) + 0.5) * b.cell;
  spawnRainbow(x, y, tx, ty);
  G.placeCooldown = 0.14;
}

function completeRemainingInstant() {
  for (let i = 0; i < CELL_COUNT; i++) {
    if (!G.placed[i] && G.board[i] >= 0) placeOne(i, 'auto');
    if (G.phase === 'reveal') break;
  }
}

function triggerComplete() {
  if (G.phase === 'reveal') return;
  G.phase = 'reveal'; G.revealT = 0; G.starsPopped = 0;
  G.autoDot = null; G.queue = []; G.queuedSet.clear(); G.placeCooldown = 0;
  G.accuracy = accuracyNow();
  let stars = 1;
  if (G.accuracy >= 95) stars++;
  if (G.mode === 'cozy' || G.levelTime <= G.parTime) stars++;
  G.starsEarned = stars;
  G.lastBaseCoins = stars * 25;
  G.coins += G.lastBaseCoins;
  G.lastEarnedCoins = G.lastBaseCoins + G.runBonusCoins;
  G.starsMap[G.artIdx] = Math.max(G.starsMap[G.artIdx] || 0, stars);
  G.completed[G.artIdx] = true;
  G.unlocked[G.artIdx] = true;
  const nextIdx = G.artIdx + 1 < 12 ? G.artIdx + 1 : -1;
  if (nextIdx >= 0) {
    G.unlocked[nextIdx] = true;
    G.highestOrder = Math.max(G.highestOrder, Math.min(12, nextIdx + 1));
  }
  if (totalStars() >= 12 && !G.multiUnlocked) {
    G.multiUnlocked = true;
    showToast('5-Gem Multiplacer Unlocked!', 3.2);
  }
  clearInputs();
  spawnConfetti(G.layout ? G.layout.board.x + G.layout.board.size / 2 : VW / 2, G.layout ? G.layout.board.y : 180, G.layout ? G.layout.board.size : 360);
  AudioEng.fanfare();
  saveLocal();
}

// ---------------- Auto-Dot 15% Reward ----------------
function applyAutoDotReward() {
  if (G.screen !== 'play' || G.phase !== 'dotting' || G.remTotal <= 0) return false;
  const rem = G.remTotal;
  const count = Math.max(1, Math.min(rem, Math.round(rem * 0.15)));
  const first = [], rest = [];
  for (let i = 0; i < CELL_COUNT; i++) {
    if (G.placed[i] || G.board[i] < 0) continue;
    if (G.board[i] === G.selectedColor) first.push(i); else rest.push(i);
  }
  // Order along diagonal beam projection so light beam sweeps naturally through dots
  const proj = (i) => (i % GRID_N) * 0.82 + Math.floor(i / GRID_N) * 0.57;
  first.sort((a, b) => proj(a) - proj(b));
  rest.sort((a, b) => proj(a) - proj(b));
  const picked = first.concat(rest).slice(0, count);
  picked.sort((a, b) => proj(a) - proj(b));
  G.autoDot = { targets: picked, total: picked.length, placedCount: 0, t: 0, dur: 1.85 };
  G.rewardCount++;
  G.coins += 30; G.runBonusCoins += 30;
  AudioEng.beamStart();
  saveLocal();
  return true;
}

function triggerRewardButton() {
  if (G.screen !== 'play' || G.phase !== 'dotting' || isFrozen()) return;
  if (G.autoDot || G.remTotal <= 0) return;
  AudioEng.unlock();
  if (window.GameBridge && GameBridge.mode === 'clean') {
    GameBridge.rewarded('auto-dot-15', () => applyAutoDotReward(), () => {});
    return;
  }
  if (window.GameBridge) {
    GameBridge.rewarded('auto-dot-15', () => { applyAutoDotReward(); }, () => {
      showToast('Ad not available right now', 2.5);
    });
  } else {
    applyAutoDotReward();
  }
}

function nextArtNow() {
  if (G.mode === 'cozy') {
    // Next unlocked artwork in Cozy
    for (let k = 1; k <= 12; k++) {
      const ni = (G.artIdx + k) % 12;
      if (G.unlocked[ni]) { startLevel(ni + 1, 'cozy', ni); return; }
    }
    startLevel(G.level, 'cozy', G.artIdx);
    return;
  }
  const nextLv = G.level >= 12 ? 1 : G.level + 1;
  startLevel(nextLv, 'rush');
}

function requestNextArt() {
  if (G.screen !== 'play' || G.phase !== 'reveal' || G.nextPending) return;
  if (G.mode === 'cozy') { AudioEng.click(); nextArtNow(); return; }
  G.nextPending = true;
  let ran = false;
  const go = () => {
    if (ran) return;
    ran = true; G.nextPending = false;
    nextArtNow();
  };
  try {
    if (window.GameBridge) GameBridge.interstitial('next', 'next-art', go);
    else go();
  } catch (e) { go(); }
}

// ---------------- Pause / Resume ----------------
function setAdPaused(flag) {
  if (flag) G.adPauseCount = Math.min(99, G.adPauseCount + 1);
  else G.adPauseCount = 0;
  clearInputs();
  AudioEng.sync();
}

function triggerBlurPause() {
  if (!G.blurPaused) {
    G.blurPaused = true;
    clearInputs();
    AudioEng.sync();
  }
}

function resumeFromPause() {
  if (!G.blurPaused && !G.userPaused) return;
  G.blurPaused = false; G.userPaused = false;
  AudioEng.unlock();
  AudioEng.sync();
}

// ---------------- Buttons & Layout ----------------
function addBtn(id, label, x, y, w, h, opts) {
  const b = Object.assign({ id, label: label || '', subLabel: '', x, y, w, h, selected: false, disabled: false, custom: false }, opts || {});
  G.buttons.push(b);
  return b;
}

function computeLayout() {
  const L = computeLayoutBase();
  G.layout = L;
  if (G.userPaused || G.blurPaused) {
    const safeW = L.safeW, safeX = L.safeX;
    const rw = 210, rh = 50;
    G.buttons = [{ id: 'resumeBtn', label: 'Resume', subLabel: '', x: safeX + (safeW - rw) / 2, y: L.H / 2 + 34, w: rw, h: rh, selected: false, disabled: false, custom: false }];
  }
  return L;
}

function computeLayoutBase() {
  const W = VW, H = VH;
  const portrait = W < H * 0.92;
  const safeW = Math.min(W, H * 4 / 3), safeX = (W - safeW) / 2;
  const L = { W, H, portrait, safeX, safeW, topH: 48, board: {}, traysRect: null, actionRow: null };
  G.buttons = [];

  // Audio toggles always >=44x44 and top safe corner inside center safe zone
  if (G.screen === 'menu') {
    const bs = 44, gap = 7;
    const bx1 = safeX + safeW - 10 - bs, bx0 = bx1 - gap - bs;
    const by = 10;
    L.musicRect = { x: bx0, y: by, w: bs, h: bs };
    L.sfxRect = { x: bx1, y: by, w: bs, h: bs };
    addBtn('musicToggle', '', bx0, by, bs, bs, { icon: 'music' });
    addBtn('sfxToggle', '', bx1, by, bs, bs, { icon: 'sfx' });

    if (portrait) {
      const pad = 14, fullW = W - pad * 2;
      L.menuTitleY = 82;
      L.heroCardRect = { x: pad, y: 140, w: fullW, h: 258 };
      L.previewBox = { cx: W / 2, cy: 246, size: 176 };
      const mY = 418, mH = 48, mW = (fullW - 10) / 2;
      addBtn('modeRush', 'Order Rush', pad, mY, mW, mH, { selected: G.menuMode === 'rush', modeBtn: true });
      addBtn('modeCozy', 'Cozy Zen', pad + mW + 10, mY, mW, mH, { selected: G.menuMode === 'cozy', modeBtn: true });
      addBtn('albumBtn', 'Gem Gallery', pad, 484, fullW, 48, { modeBtn: true });
      addBtn('playBtn', 'Play', (W - 252) / 2, 546, 252, 60, { hero: true, primary: true });
      L.menuHintY = 634;
      L.menuCoinPill = { x: pad, y: 10, w: 166, h: 44 };
    } else {
      const colW = safeW * 0.5 - 24;
      const lx = safeX + 28;
      L.menuTitleY = H * 0.21;
      const my = H * 0.34, mH = 48, mGap = 10;
      const bw2 = (colW - mGap) / 2;
      addBtn('modeRush', 'Order Rush', lx, my, bw2, mH, { selected: G.menuMode === 'rush', modeBtn: true });
      addBtn('modeCozy', 'Cozy Zen', lx + bw2 + mGap, my, bw2, mH, { selected: G.menuMode === 'cozy', modeBtn: true });
      addBtn('albumBtn', 'Gem Gallery', lx, my + mH + 10, colW, mH, { modeBtn: true });
      addBtn('playBtn', 'Play', lx, my + 2 * mH + 26, Math.min(colW * 0.72, 268), 60, { hero: true, primary: true });
      L.menuHintY = my + 2 * mH + 108;
      const pSize = Math.min(H * 0.54, safeW * 0.33, 340);
      const pPad = 16;
      const outer = pSize + pPad * 2;
      const cxp = safeX + safeW * 0.745, cyp = H * 0.49;
      L.previewBox = { cx: cxp, cy: cyp, size: pSize, frameX: cxp - outer / 2, frameY: cyp - outer / 2 - 10, outer };
      L.menuLeft = { x: lx, w: colW };
      L.menuCoinPill = { x: lx, y: 12, w: 190, h: 44 };
    }
    return L;
  }

  if (G.screen === 'gallery') {
    const bs = 44;
    const mx = safeX + safeW - 10 - bs;
    addBtn('musicToggle', '', mx, 10, bs, bs, { icon: 'music' });
    addBtn('sfxToggle', '', mx - 10 - bs, 10, bs, bs, { icon: 'sfx' });
    addBtn('closeAlbum', 'Close', safeX + 12, 10, 92, bs);
    L.galleryIconsLeft = mx - 10 - bs;

    // 12-slot grid inside safe zone
    const cols = portrait ? 3 : 4;
    const rows = portrait ? 4 : 3;
    const gx0 = safeX + (portrait ? 12 : 28), gw = safeW - (portrait ? 24 : 56);
    const topY = portrait ? 94 : 68;
    const bottomReserve = G.gallerySelected >= 0 ? (portrait ? 84 : 78) : 28;
    const availH = H - topY - bottomReserve - (portrait ? 24 : 20);
    const gap = portrait ? 8 : 12;
    const cellW = Math.min((gw - (cols - 1) * gap) / cols, (availH - (rows - 1) * gap) / rows * (portrait ? 0.92 : 1.12));
    const cellH = Math.min((availH - (rows - 1) * gap) / rows, cellW * 1.38);
    const gridW = cellW * cols + gap * (cols - 1);
    const gridH = cellH * rows + gap * (rows - 1);
    const sx = safeX + (safeW - gridW) / 2, sy = topY + Math.max(0, (availH - gridH) * 0.45);
    L.slotRects = [];
    for (let i = 0; i < 12; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      const x = sx + c * (cellW + gap), y = sy + r * (cellH + gap);
      const rect = { x, y, w: cellW, h: cellH };
      L.slotRects.push(rect);
      if (G.unlocked[i]) addBtn('slot-' + i, ARTWORKS[i].shortName, x, y, cellW, cellH, { custom: true, slotIdx: i, selected: G.gallerySelected === i });
    }
    L.galleryGrid = { x: sx, y: sy, w: gridW, h: gridH };
    if (G.gallerySelected >= 0 && G.unlocked[G.gallerySelected]) {
      const bw = Math.min(206, (safeW - 48) / 2 - 6);
      const cx = safeX + safeW / 2;
      const by = Math.min(sy + gridH + 10, H - 44 - 26);
      const b1 = addBtn('zenLaunchBtn', 'Dot in Cozy Zen', cx - bw - 6, by, bw, 44, { primary: true });
      addBtn('rushLaunchBtn', 'Play Order #' + (G.gallerySelected + 1), cx + 6, by, bw, 44, {});
      L.galleryActionY = by;
    }
    return L;
  }

  // ---------------- PLAY SCREEN LAYOUT ----------------
  const nColors = art().colors.length;
  if (portrait) {
    const pad = 10, bs = 44, gap = 8;
    const iconsX = W - pad - 4 * bs - 3 * gap;
    addBtn('homeBtn', '', iconsX, pad, bs, bs, { icon: 'home' });
    addBtn('pauseBtn', '', iconsX + (bs + gap), pad, bs, bs, { icon: 'pause' });
    addBtn('musicToggle', '', iconsX + 2 * (bs + gap), pad, bs, bs, { icon: 'music' });
    addBtn('sfxToggle', '', iconsX + 3 * (bs + gap), pad, bs, bs, { icon: 'sfx' });
    L.coinPill = { x: pad, y: pad, w: iconsX - pad - 12, h: bs };

    L.hudText = { x: pad + 8, y: 64, w: W - pad * 2 - 16, h: 22 };
    L.progressBar = { x: pad + 8, y: 88, w: W - pad * 2 - 16, h: 14 };
    L.hudCard = { x: pad, y: 60, w: W - pad * 2, h: 48 };
    L.topBanner = L.hudCard;

    // Canvas light-pad frame wrapping ONLY the gem canvas
    const framePad = 16, size = 348, cell = size / GRID_N;
    const outerW = size + framePad * 2, outerH = size + framePad * 2;
    const outerX = (W - outerW) / 2, outerY = 114;
    L.frame = { x: outerX, y: outerY, w: outerW, h: outerH };
    L.board = { x: outerX + framePad, y: outerY + framePad, size, cell };

    // Bottom-anchored Gem Guide card (>=30px from bottom edge)
    const guideH = 94;
    const guideY = H - 32 - guideH;
    L.gemGuideRect = { x: pad, y: guideY, w: W - pad * 2, h: guideH };

    if (G.phase !== 'reveal') {
      const actH = 54, gapA = 10;
      let actY;
      if (G.mode === 'cozy') {
        const changeY = guideY - 8 - 44;
        actY = changeY - 8 - actH;
        addBtn('changeArtBtn', 'Change Artwork', pad, changeY, W - pad * 2, 44, { subLabel: '' });
      } else {
        actY = guideY - 10 - actH;
      }
      const rewardW = Math.floor((W - pad * 2 - 8) * 0.65), multiW = (W - pad * 2) - rewardW - 8;
      const rewardLabel = (window.GameBridge && GameBridge.mode === 'clean') ? 'Free Auto-Dot 15%' : 'Watch Ad: Auto-Dot 15%';
      addBtn('reward', rewardLabel, pad, actY, rewardW, actH, {
        subLabel: '+15% gems & +30 coins', primary: true, rewardBtn: true,
        disabled: !!G.autoDot || G.remTotal <= 0 || G.phase !== 'dotting'
      });
      addBtn('multiBtn', G.multiActive ? 'Multiplacer ON' : 'Multiplacer', pad + rewardW + 8, actY, multiW, actH, {
        subLabel: G.multiUnlocked ? '5 gems / tap' : '12 stars',
        selected: G.multiActive, multiBtn: true, disabled: G.phase !== 'dotting'
      });
      L.actionRow = { y: actY, h: actH };

      const trayH = G.mode === 'cozy' ? 64 : 68, trayY = actY - 10 - trayH;
      const tGap = 5, totalTW = W - pad * 2 - 12;
      const tw = (totalTW - (nColors - 1) * tGap) / nColors;
      const tx0 = pad + 6;
      for (let i = 0; i < nColors; i++) {
        addBtn('tray-' + i, art().colors[i].code, tx0 + i * (tw + tGap), trayY, tw, trayH, { custom: true, trayIdx: i, selected: G.selectedColor === i });
      }
      L.traysRect = { x: pad + 2, y: trayY - 4, w: W - pad * 2 - 4, h: trayH + 8 };
      L.toastY = Math.round((L.frame.y + L.frame.h + trayY) / 2);
      L.lowestControlBottom = actY + actH;
    }
  } else {
    // Landscape play
    const bs = 44, iGap = 7;
    const iconsTotal = 4 * bs + 3 * iGap;
    const ix = safeX + safeW - 10 - iconsTotal, iy = 8;
    addBtn('homeBtn', '', ix, iy, bs, bs, { icon: 'home' });
    addBtn('pauseBtn', '', ix + (bs + iGap), iy, bs, bs, { icon: 'pause' });
    addBtn('musicToggle', '', ix + 2 * (bs + iGap), iy, bs, bs, { icon: 'music' });
    addBtn('sfxToggle', '', ix + 3 * (bs + iGap), iy, bs, bs, { icon: 'sfx' });
    L.coinPill = null;
    L.hudText = { x: safeX + 12, y: 6, w: (ix - (safeX + 12)) - 10, h: 48 };
    L.topBanner = { x: safeX + 8, y: 6, w: (ix - (safeX + 8)) - 4, h: 50 };

    const marginBottom = H <= 600 ? 32 : 34;
    const topFrameY = 62;
    const actionH = 48, trayH = 56, gapV = 10, toastLane = 32;
    const availBottom = H - marginBottom;
    const frameBottomMax = availBottom - actionH - gapV - trayH - toastLane - gapV;
    const maxOuterFrameH = frameBottomMax - topFrameY;
    const maxSizeByH = maxOuterFrameH - 32;
    const maxSizeByW = safeW * 0.66;
    const cell = Math.max(12, Math.floor(Math.min(maxSizeByH, maxSizeByW) / GRID_N));
    const size = cell * GRID_N;
    const framePad = 16;
    const outerW = size + framePad * 2, outerH = size + framePad * 2;
    const outerX = safeX + (safeW - outerW) / 2, outerY = topFrameY;
    L.frame = { x: outerX, y: outerY, w: outerW, h: outerH };
    L.board = { x: outerX + framePad, y: outerY + framePad, size, cell };
    L.toastY = outerY + outerH + 16;

    if (G.phase !== 'reveal') {
      const tGap = 8;
      const maxRowW = Math.min(safeW - 24, nColors * 134);
      const tw = (maxRowW - (nColors - 1) * tGap) / nColors;
      const tx0 = safeX + (safeW - maxRowW) / 2;
      const trayY = outerY + outerH + toastLane;
      for (let i = 0; i < nColors; i++) {
        addBtn('tray-' + i, art().colors[i].code, tx0 + i * (tw + tGap), trayY, tw, trayH, { custom: true, trayIdx: i, selected: G.selectedColor === i });
      }
      L.traysRect = { x: tx0 - 6, y: trayY - 4, w: maxRowW + 12, h: trayH + 8 };

      const actY = trayY + trayH + gapV;
      const aGap = 10;
      const actTotalW = Math.min(safeW - 24, 780);
      const ax0 = safeX + (safeW - actTotalW) / 2;
      const rewardLabel = (window.GameBridge && GameBridge.mode === 'clean') ? 'Free Auto-Dot 15%' : 'Watch Ad: Auto-Dot 15%';
      let rewardW, multiW;
      if (G.mode === 'cozy') {
        rewardW = Math.floor((actTotalW - 2 * aGap) * 0.5);
        multiW = Math.floor((actTotalW - 2 * aGap - rewardW) * 0.52);
        addBtn('reward', rewardLabel, ax0, actY, rewardW, actionH, {
          subLabel: '+15% gems & +30 coins', primary: true, rewardBtn: true,
          disabled: !!G.autoDot || G.remTotal <= 0 || G.phase !== 'dotting'
        });
        addBtn('multiBtn', G.multiActive ? 'Multiplacer ON' : 'Multiplacer', ax0 + rewardW + aGap, actY, multiW, actionH, {
          subLabel: G.multiUnlocked ? 'Up to 5 / tap' : 'Unlock: 12 stars', selected: G.multiActive, multiBtn: true, disabled: G.phase !== 'dotting'
        });
        addBtn('changeArtBtn', 'Change Art', ax0 + rewardW + aGap + multiW + aGap, actY, actTotalW - rewardW - multiW - 2 * aGap, actionH, { subLabel: 'Cozy Zen' });
      } else {
        rewardW = Math.floor((actTotalW - aGap) * 0.63);
        multiW = actTotalW - rewardW - aGap;
        addBtn('reward', rewardLabel, ax0, actY, rewardW, actionH, {
          subLabel: 'Dots 15% left · +30 coins', primary: true, rewardBtn: true,
          disabled: !!G.autoDot || G.remTotal <= 0 || G.phase !== 'dotting'
        });
        addBtn('multiBtn', G.multiActive ? 'Multiplacer ON' : 'Multiplacer', ax0 + rewardW + aGap, actY, multiW, actionH, {
          subLabel: G.multiUnlocked ? '5 gems per tap · ON/OFF' : 'Unlock with 12 stars', selected: G.multiActive, multiBtn: true, disabled: G.phase !== 'dotting'
        });
      }
      L.actionRow = { y: actY, h: actionH };
      L.lowestControlBottom = actY + actionH;

      const leftSpace = outerX - safeX, rightSpace = (safeX + safeW) - (outerX + outerW);
      if (leftSpace >= 130) L.leftPanel = { x: safeX + 8, y: outerY + 4, w: outerX - (safeX + 8) - 10, h: outerH - 8 };
      if (rightSpace >= 130) L.rightPanel = { x: outerX + outerW + 10, y: outerY + 4, w: (safeX + safeW - 8) - (outerX + outerW + 10), h: outerH - 8 };
    }
  }

  // Shared REVEAL layout override for BOTH portrait and landscape
  if (G.phase === 'reveal') {
    G.buttons = G.buttons.filter((b) => b.icon);
    const marginB = H <= 600 ? 32 : 34;
    const rBtnH = 48, rGap = 12;
    const rBtnY = H - marginB - rBtnH;
    const rTotalW = Math.min(safeW - 32, 720);
    const bx = safeX + (safeW - rTotalW) / 2;
    const wMain = Math.floor(rTotalW * 0.44), wSide = Math.floor((rTotalW - wMain - 2 * rGap) / 2);
    addBtn('nextArt', 'Next Art', bx, rBtnY, wMain, rBtnH, { primary: true });
    addBtn('replayBtn', 'Replay', bx + wMain + rGap, rBtnY, wSide, rBtnH, {});
    addBtn('albumBtn', 'Album', bx + wMain + wSide + 2 * rGap, rBtnY, wSide, rBtnH, {});

    const statsH = 28;
    const statsY = rBtnY - 8 - statsH;
    const stripH = 48;
    const stripY = statsY - 8 - stripH;
    const hudBottom = portrait ? 108 : 56;
    const bandTop = hudBottom + 10, bandBottom = stripY - 8;
    const availH = Math.max(120, bandBottom - bandTop);
    const padOuter = portrait ? 13 : 15;
    const revFrameSize = Math.min(availH, safeW - 32, portrait ? 362 : 490);
    const revX = safeX + (safeW - revFrameSize) / 2;
    const revY = bandTop + Math.max(0, (availH - revFrameSize) / 2);
    const frameInnerM = padOuter + 20; // cream mat width around golden frame
    const artSize = revFrameSize - 2 * (frameInnerM + 13);
    L.revFrame = { x: revX, y: revY, w: revFrameSize, h: revFrameSize };
    L.revFramePad = frameInnerM;
    L.revArtSize = artSize;
    L.revBoard = { x: revX + revFrameSize / 2 - artSize / 2, y: revY + revFrameSize / 2 - artSize / 2, size: artSize, cell: artSize / GRID_N };
    L.revealStripRect = { x: safeX + (safeW - Math.min(safeW - 40, 440)) / 2, y: stripY, w: Math.min(safeW - 40, 440), h: stripH };
    L.statsStrip = { y: statsY, h: statsH };
    L.revealBarY = rBtnY;
    L.lowestControlBottom = rBtnY + rBtnH;

    // Side panels on wide landscape if space clear of revFrame
    const lSpace = revX - safeX, rSpace = (safeX + safeW) - (revX + revFrameSize);
    if (lSpace >= 126) L.leftPanel = { x: safeX + 6, y: revY, w: lSpace - 12, h: revFrameSize };
    if (rSpace >= 126) L.rightPanel = { x: revX + revFrameSize + 6, y: revY, w: rSpace - 12, h: revFrameSize };
    // Sync layout.board to reveal board so pen/cell coords not stale (no dotting on reveal)
    L.board = L.revBoard;
    L.frame = L.revFrame;
  }

  return L;
}

function computePauseButtonsOnly() {
  if (G.userPaused || G.blurPaused) {
    const safeW = Math.min(VW, VH * 4 / 3), safeX = (VW - safeW) / 2;
    G.buttons = [{ id: 'resumeBtn', label: 'Resume', subLabel: '', x: safeX + (safeW - 210) / 2, y: VH / 2 + 30, w: 210, h: 50, selected: false, disabled: false }];
  } else if (G.screen === 'play' && G.phase !== 'reveal') {
    computeLayout();
  }
}

function findButtonAt(x, y) {
  computeLayout();
  for (let i = G.buttons.length - 1; i >= 0; i--) {
    const b = G.buttons[i];
    if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
  }
  return null;
}

// ---------------- Button Handler ----------------
function handleButton(id) {
  const b = G.buttons.find((bb) => bb.id === id);
  AudioEng.unlock();

  if (id === 'musicToggle') { G.musicOn = !G.musicOn; AudioEng.sync(); saveLocal(); return; }
  if (id === 'sfxToggle') { G.sfxOn = !G.sfxOn; AudioEng.sync(); AudioEng.click(); saveLocal(); return; }

  if (G.userPaused || G.blurPaused) {
    if (id === 'resumeBtn') resumeFromPause();
    return;
  }

  if (G.screen === 'menu') {
    if (id === 'modeRush') { G.menuMode = 'rush'; AudioEng.click(); }
    else if (id === 'modeCozy') { G.menuMode = 'cozy'; AudioEng.click(); openGallery('zen'); }
    else if (id === 'albumBtn') { AudioEng.click(); openGallery('album'); }
    else if (id === 'playBtn') {
      AudioEng.click();
      if (G.menuMode === 'cozy') openGallery('zen');
      else startLevel(G.highestOrder || 1, 'rush');
    }
    return;
  }

  if (G.screen === 'gallery') {
    if (id === 'closeAlbum') {
      AudioEng.click();
      const backPlay = !!G.galleryReturnPlay;
      G.galleryReturnPlay = false; G.gallerySelected = -1;
      G.screen = backPlay ? 'play' : 'menu';
      computeLayout(); render();
      return;
    }
    if (id.indexOf('slot-') === 0) {
      const idx = Number(id.split('-')[1]);
      if (G.unlocked[idx]) {
        G.gallerySelected = (G.gallerySelected === idx && G.galleryMode === 'zen') ? idx : idx;
        AudioEng.click();
      }
      return;
    }
    if (id === 'zenLaunchBtn' && G.gallerySelected >= 0) {
      AudioEng.click(); startLevel(G.gallerySelected + 1, 'cozy', G.gallerySelected); return;
    }
    if (id === 'rushLaunchBtn' && G.gallerySelected >= 0) {
      AudioEng.click(); startLevel(G.gallerySelected + 1, 'rush', G.gallerySelected); return;
    }
    return;
  }

  // Play screen
  if (id === 'pauseBtn') {
    if (G.phase === 'reveal') { G.userPaused = true; clearInputs(); AudioEng.sync(); return; }
    G.userPaused = true; clearInputs(); AudioEng.sync(); return;
  }
  if (id === 'homeBtn') {
    AudioEng.click(); G.screen = 'menu'; G.phase = 'dotting'; G.autoDot = null; G.galleryReturnPlay = false; G.callout = null; G.particles = []; G.floaters = []; clearInputs(); computeLayout(); render(); return;
  }
  if (id.indexOf('tray-') === 0) {
    const ci = b && b.trayIdx !== undefined ? b.trayIdx : Number(id.split('-')[1]);
    if (ci >= 0 && ci < art().colors.length) { G.selectedColor = ci; AudioEng.click(); }
    return;
  }
  if (id === 'reward') { triggerRewardButton(); return; }
  if (id === 'multiBtn') {
    if (!G.multiUnlocked) { showToast('Earn 12 stars to unlock Multiplacer', 2.4); AudioEng.wrong(); return; }
    G.multiActive = !G.multiActive; AudioEng.click();
    showToast(G.multiActive ? 'Multiplacer ON: dots up to 5 matching gems' : 'Diamond Pen active', 1.8);
    return;
  }
  if (id === 'changeArtBtn') { openGallery('zen', true); return; }
  if (id === 'nextArt') { requestNextArt(); return; }
  if (id === 'replayBtn') { AudioEng.click(); startLevel(G.level, G.mode, G.mode === 'cozy' ? G.artIdx : undefined); return; }
  if (id === 'albumBtn') { AudioEng.click(); openGallery('album', true); return; }
}

function openGallery(mode, fromPlay) {
  G.screen = 'gallery'; G.galleryMode = mode || 'album'; G.gallerySelected = -1;
  G.galleryReturnPlay = !!fromPlay;
  G.callout = null; G.particles = []; G.floaters = [];
  clearInputs(); computeLayout(); render();
}

// ---------------- Pointer & Keyboard Input ----------------
function canvasPoint(e) {
  const r = canvas.getBoundingClientRect();
  const cx = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
  const cy = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : 0);
  return { x: cx - r.left, y: cy - r.top };
}

function onPointerDown(x, y) {
  AudioEng.unlock();
  G.pointerX = x; G.pointerY = y; G.pointerActive = true; G.penHideT = 1.5;

  if (G.blurPaused || G.userPaused) { resumeFromPause(); return; }
  if (isFrozen()) return;

  const b = findButtonAt(x, y);
  if (b) {
    G.pressedBtn = b.id;
    handleButton(b.id);
    computeLayout();
    return;
  }

  if (G.screen === 'gallery') {
    // tapping backdrop in gallery keeps selection or closes if zen quick-pick? Keep open
    return;
  }
  if (G.screen === 'play' && G.phase === 'dotting' && !G.autoDot) {
    const idx = cellIndexAt(x, y);
    if (idx >= 0) {
      G.pointerDown = true; G.penDownOnBoard = true; G.lastPtrCell = idx;
      tryPenAt(x, y, true);
    }
  }
}

function onPointerMove(x, y) {
  const prevX = G.pointerX, prevY = G.pointerY;
  G.pointerX = x; G.pointerY = y; G.pointerActive = true; G.penHideT = 1.5;
  const b = findButtonAt(x, y);
  G.hoverBtn = b ? b.id : null;

  if (G.pointerDown && G.penDownOnBoard && G.screen === 'play' && G.phase === 'dotting' && !isFrozen()) {
    if (G.multiActive && G.multiUnlocked) {
      doMultiplacer(x, y);
      return;
    }
    const dist = Math.hypot(x - prevX, y - prevY);
    const stepLen = (G.layout ? G.layout.board.cell : 24) * 0.42;
    const steps = Math.max(1, Math.ceil(dist / stepLen));
    for (let s = 1; s <= steps; s++) {
      const px = lerp(prevX, x, s / steps), py = lerp(prevY, y, s / steps);
      tryPenAt(px, py, false);
    }
  }
}

function onPointerUp() {
  G.pointerDown = false; G.penDownOnBoard = false; G.lastPtrCell = -1;
  G.pressedBtn = null;
  G.penHideT = 0.8;
}

canvas.addEventListener('mousedown', (e) => { const p = canvasPoint(e); onPointerDown(p.x, p.y); });
window.addEventListener('mousemove', (e) => { const p = canvasPoint(e); onPointerMove(p.x, p.y); });
window.addEventListener('mouseup', (e) => { const p = canvasPoint(e); onPointerUp(); });
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); const p = canvasPoint(e); onPointerDown(p.x, p.y); }, { passive: false });
window.addEventListener('touchmove', (e) => { if (G.pointerDown) e.preventDefault(); const p = canvasPoint(e); onPointerMove(p.x, p.y); }, { passive: false });
window.addEventListener('touchend', (e) => { e.preventDefault(); onPointerUp(); }, { passive: false });

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (e.repeat) return;
    AudioEng.unlock();
    if (G.blurPaused || G.userPaused) { resumeFromPause(); return; }
    if (G.screen === 'menu') {
      if (G.menuMode === 'cozy') openGallery('zen'); else startLevel(G.highestOrder || 1, 'rush');
      return;
    }
    if (G.screen === 'play' && G.phase === 'dotting' && !isFrozen()) {
      G.selectedColor = nextIncompleteColor(G.selectedColor);
      AudioEng.click();
    }
  } else if (e.code === 'KeyM') {
    G.musicOn = !G.musicOn; AudioEng.unlock(); AudioEng.sync(); saveLocal();
  } else if (e.code === 'KeyS') {
    G.sfxOn = !G.sfxOn; AudioEng.unlock(); AudioEng.sync(); saveLocal();
  } else if (e.code === 'KeyR') {
    if (G.screen === 'play' && G.adPauseCount === 0 && !G.blurPaused && !G.gmPaused) {
      startLevel(G.level, G.mode, G.mode === 'cozy' ? G.artIdx : undefined); AudioEng.click();
    }
  } else if (e.code === 'Escape') {
    if (G.screen === 'gallery') { G.screen = G.galleryReturnPlay ? 'play' : 'menu'; G.galleryReturnPlay = false; G.gallerySelected = -1; computeLayout(); render(); return; }
    if (G.blurPaused || G.userPaused) { resumeFromPause(); return; }
    if (G.screen === 'play') { G.userPaused = !G.userPaused; clearInputs(); AudioEng.sync(); }
  } else if (e.code.indexOf('Digit') === 0) {
    const num = Number(e.code.slice(5));
    if (num >= 1 && num <= 7 && G.screen === 'play' && G.phase === 'dotting' && !isFrozen()) {
      if (num - 1 < art().colors.length) { G.selectedColor = num - 1; AudioEng.click(); }
    }
  } else if (e.code === 'KeyQ' || e.code === 'KeyT') {
    if (G.screen === 'play' && G.multiUnlocked && !isFrozen()) { G.multiActive = !G.multiActive; AudioEng.click(); }
  }
});

window.addEventListener('blur', triggerBlurPause);
document.addEventListener('visibilitychange', () => { if (document.hidden) triggerBlurPause(); });
window.addEventListener('resize', () => { resize(); computeLayout(); render(); });

// ---------------- Bridge Init ----------------
if (window.GameBridge && window.GameBridge.init) {
  window.GameBridge.init({
    setAdPaused,
    onExternalPause(flag) {
      if (window.GameBridge && window.GameBridge.mode === 'gm') {
        G.gmPaused = !!flag; clearInputs(); AudioEng.sync();
      } else setAdPaused(!!flag);
    },
    onSdkReady() {}
  });
}

// ---------------- Step Logic ----------------
function stepLogic(dt) {
  dt = clamp(dt || 0, 0, 0.08);
  AudioEng.sync();
  if (isFrozen()) return;

  G.time += dt;
  G.elapsed += dt;
  if (G.toastTimer > 0) G.toastTimer = Math.max(0, G.toastTimer - dt);
  if (G.wiggle > 0) G.wiggle = Math.max(0, G.wiggle - dt);
  if (G.penHideT > 0) { G.penHideT -= dt; if (G.penHideT <= 0 && !G.pointerDown) G.pointerActive = false; }

  // Update particles & floaters
  for (let i = G.particles.length - 1; i >= 0; i--) {
    const p = G.particles[i];
    p.life -= dt;
    if (p.life <= 0) { G.particles.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.kind === 'confetti' ? 230 : 190) * dt;
    p.vx *= (1 - dt * 1.8);
    p.rot += p.vr * dt;
  }
  if (G.callout) { G.callout.life -= dt; if (G.callout.life <= 0) G.callout = null; }

  if (G.screen === 'menu' || G.screen === 'gallery') {
    // Animated preview mosaic auto-dotting on menu
    G.previewTimer += dt; G.previewTick += dt;
    if (G.previewTimer > 7.5) {
      G.previewTimer = 0; G.previewArt = (G.previewArt + 2) % ARTWORKS.length;
      G.previewPlaced.fill(false); G.previewCount = 0;
    }
    const pa = ARTWORKS[G.previewArt];
    const maxT = Math.min(pa.total, Math.floor(pa.total * (G.previewTimer / 6.4)));
    if (!G.previewOrder || G.previewOrderArt !== G.previewArt) {
      G.previewOrderArt = G.previewArt;
      G.previewOrder = [];
      for (let idx = 0; idx < CELL_COUNT; idx++) if (pa.matrix[Math.floor(idx / 16)][idx % 16] >= 0) G.previewOrder.push(idx);
      G.previewOrder.sort((a, b) => ((a % 16) * 0.8 + Math.floor(a / 16) * 0.6) - ((b % 16) * 0.8 + Math.floor(b / 16) * 0.6));
    }
    if (G.previewCount < maxT && G.previewCount < pa.total) {
      const pickIdx = G.previewOrder[G.previewCount];
      if (pickIdx !== undefined) { G.previewPlaced[pickIdx] = true; G.previewCount++; }
    }
    if (G.previewTick > 0.11) {
      G.previewTick = 0;
      // sprinkle preview sparkles
      if (G.layout && G.previewCount > 0) {
        const pb = G.layout.previewBoard;
        if (pb) {
          const cx = pb.x + G.rng() * pb.size, cy = pb.y + G.rng() * pb.size;
          if (G.particles.length < 120) spawnSparks(cx, cy, '#ffe38a', 3, 0.6);
        }
      }
    }
    return;
  }

  if (G.screen !== 'play') return;

  if (G.phase === 'dotting') {
    G.levelTime += dt;
    G.accuracy = accuracyNow();
    if (G.placeCooldown > 0) G.placeCooldown = Math.max(0, G.placeCooldown - dt);
    while (G.queue.length > 0 && G.placeCooldown <= 0 && !G.autoDot && G.phase === 'dotting') {
      const idx = G.queue.shift();
      G.queuedSet.delete(idx);
      if (!G.placed[idx] && G.board[idx] === G.selectedColor) {
        placeOne(idx, 'pen');
        G.placeCooldown = PLACE_INTERVAL;
      }
    }
    // Auto-Dot beam sweep progression
    if (G.autoDot) {
      const ad = G.autoDot;
      ad.t += dt;
      const prog = clamp(ad.t / ad.dur, 0, 1.2);
      const b = G.layout.board;
      const sweepEased = clamp((ad.t / ad.dur) * 1.18 - 0.08, 0, 1);
      // Place targets progressively across beam duration
      const want = Math.min(ad.total, Math.floor((ad.t / (ad.dur * 0.86)) * ad.total) + 1);
      while (ad.placedCount < want) {
        const idx = ad.targets[ad.placedCount];
        ad.placedCount++;
        if (idx !== undefined && !G.placed[idx] && G.phase === 'dotting') placeOne(idx, 'auto');
        if (G.phase === 'reveal') break;
      }
      if (G.phase === 'dotting' && ad.t >= ad.dur + 0.25) {
        // Finish any remaining picked targets immediately at tail
        for (const idx of ad.targets) {
          if (G.phase !== 'dotting') break;
          if (idx !== undefined && !G.placed[idx]) placeOne(idx, 'auto');
        }
        G.autoDot = null;
      }
    }
  } else if (G.phase === 'reveal') {
    G.revealT += dt;
    const times = [0.42, 0.78, 1.14];
    for (let i = G.starsPopped; i < G.starsEarned; i++) {
      if (G.revealT >= times[i]) {
        G.starsPopped = i + 1;
        AudioEng.star(i);
        if (G.layout) spawnSparks(G.layout.W / 2 + (i - 1) * 52, G.layout.revealStarsY || 150, '#ffd54f', 18, 1.2);
      }
    }
  }
}

// ---------------- Resize & Loop ----------------
function resize() {
  VW = window.innerWidth || 1280;
  VH = window.innerHeight || 720;
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(VW * DPR);
  canvas.height = Math.round(VH * DPR);
  canvas.style.width = VW + 'px';
  canvas.style.height = VH + 'px';
  G.bgKey = '';
  computeLayout();
}

;
// Prism Dot Atelier — Canvas 2D Rendering, UI, Posters helpers hooks & Test API
'use strict';

// Add soft LED glow halo into gem sprite cache via custom wrapper
const BASE_GEM_CACHE = GEM_SPRITE_CACHE;
function drawGemFast(c, cx, cy, r, col, scalePop) {
  const s = scalePop === undefined ? 1 : scalePop;
  if (s <= 0.02) return;
  if (s < 0.97) {
    drawFacetedGem(c, cx, cy, r * s, col, 0, 1);
    return;
  }
  const rBucket = Math.max(6, Math.round(r));
  const spr = getGemSprite(col, rBucket);
  const drawSize = spr.width * (r / rBucket);
  c.drawImage(spr, cx - drawSize / 2, cy - drawSize / 2, drawSize, drawSize);
}

function drawGlowStar(ctx, x, y, r, alpha, color) {
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.6);
  g.addColorStop(0, color || 'rgba(255,250,210,0.55)');
  g.addColorStop(1, 'rgba(255,250,210,0)');
  ctx.globalAlpha = alpha === undefined ? 1 : alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 1.6, 0, Math.PI * 2); ctx.fill();
  drawGlintStar(ctx, x, y, r, alpha === undefined ? 0.95 : alpha);
  ctx.restore();
}

function buildDeskCache() {
  const key = VW + 'x' + VH + '_' + DPR;
  if (G.bgKey === key && G.bgCache) return G.bgCache;
  const c = document.createElement('canvas');
  c.width = Math.round(VW * DPR); c.height = Math.round(VH * DPR);
  const g = c.getContext('2d');
  g.scale(DPR, DPR);
  const W = VW, H = VH;

  // Rich teal / plum-indigo dusk craft desk gradient
  const lin = g.createLinearGradient(0, 0, W, H);
  lin.addColorStop(0, '#153b43');
  lin.addColorStop(0.38, '#1d2c43');
  lin.addColorStop(0.72, '#2b1e3d');
  lin.addColorStop(1, '#132d35');
  g.fillStyle = lin; g.fillRect(0, 0, W, H);

  // Warm lamp pools from upper corners
  const lamp1 = g.createRadialGradient(W * 0.08, -H * 0.05, 10, W * 0.08, -H * 0.05, W * 0.62);
  lamp1.addColorStop(0, 'rgba(255,190,105,0.30)'); lamp1.addColorStop(0.5, 'rgba(240,150,90,0.10)'); lamp1.addColorStop(1, 'rgba(240,150,90,0)');
  g.fillStyle = lamp1; g.fillRect(0, 0, W, H);
  const lamp2 = g.createRadialGradient(W * 0.94, H * 0.05, 10, W * 0.94, H * 0.05, W * 0.52);
  lamp2.addColorStop(0, 'rgba(255,155,130,0.20)'); lamp2.addColorStop(1, 'rgba(255,155,130,0)');
  g.fillStyle = lamp2; g.fillRect(0, 0, W, H);

  // Subtle felt & wood grain texture (seeded)
  const rnd = mulberry32(90210);
  for (let i = 0; i < 190; i++) {
    const y = rnd() * H;
    g.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.018)' : 'rgba(0,0,0,0.035)';
    g.lineWidth = 0.8 + rnd() * 1.8;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(W * 0.33, y + (rnd() - 0.5) * 14, W * 0.66, y + (rnd() - 0.5) * 14, W, y + (rnd() - 0.5) * 10);
    g.stroke();
  }
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * W, y = rnd() * H;
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,235,210,0.025)' : 'rgba(0,0,0,0.05)';
    g.fillRect(x, y, 1.2, 1.2);
  }

  // Warm craft desk mat under center (soft plum-teal mat border glow, still zero black bars)
  const vig = g.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(12,8,24,0.42)');
  g.fillStyle = vig; g.fillRect(0, 0, W, H);

  G.bgCache = c; G.bgKey = key;
  return c;
}

function drawJar(ctx, cx, cy, scale, seed) {
  ctx.save();
  ctx.translate(cx, cy); ctx.scale(scale, scale);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(4, 46, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
  // glass body
  roundRectPath(ctx, -34, -34, 68, 80, 16);
  const gg = ctx.createLinearGradient(-34, -34, 34, 46);
  gg.addColorStop(0, 'rgba(180,240,255,0.30)'); gg.addColorStop(0.5, 'rgba(110,190,210,0.14)'); gg.addColorStop(1, 'rgba(180,240,255,0.26)');
  ctx.fillStyle = gg; ctx.fill();
  // gems inside jar (clipped)
  ctx.save();
  roundRectPath(ctx, -32, -32, 64, 76, 14); ctx.clip();
  const cols = ['#f6c445', '#ef3f4c', '#28c2c8', '#a678f2', '#2f6fe4', '#f56fa6', '#4ef2b3'];
  const rnd = mulberry32(seed || 11);
  for (let i = 0; i < 34; i++) {
    const gx = -24 + (i % 5) * 11.5 + (rnd() - 0.5) * 3, gy = 38 - Math.floor(i / 5) * 9.5 + (rnd() - 0.5) * 3;
    drawFacetedGem(ctx, gx, gy, 6.4, makeGemColorCached(cols[i % cols.length]), rnd() * 0.4, 1);
  }
  ctx.restore();
  // glass outline & shine
  roundRectPath(ctx, -34, -34, 68, 80, 16);
  ctx.strokeStyle = 'rgba(210,248,255,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.30)';
  roundRectPath(ctx, -26, -24, 5, 54, 3); ctx.fill();
  // cork lid & neck
  roundRectPath(ctx, -24, -44, 48, 12, 4); ctx.fillStyle = '#c99a6b'; ctx.fill();
  ctx.strokeStyle = '#8d6441'; ctx.lineWidth = 1.5; ctx.stroke();
  roundRectPath(ctx, -28, -36, 56, 5, 2); ctx.fillStyle = '#d7b18b'; ctx.fill();
  ctx.restore();
}

const LOOSE_COL_CACHE = new Map();
function makeGemColorCached(hex) {
  let c = LOOSE_COL_CACHE.get(hex);
  if (!c) { c = makeGemColor(hex, '', ''); LOOSE_COL_CACHE.set(hex, c); }
  return c;
}

function drawDeskDecor(ctx, L) {
  const W = VW, H = VH;
  // Floating warm dust motes (animated via G.time — frozen when paused)
  for (const m of G.dust) {
    const x = ((m.x * W + Math.sin(G.time * 0.25 + m.ph) * 22) % W + W) % W;
    const y = ((m.y * H - G.time * m.sp) % H + H) % H;
    ctx.fillStyle = 'rgba(255,226,170,0.11)';
    ctx.beginPath(); ctx.arc(x, y, m.r * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,205,0.22)';
    ctx.beginPath(); ctx.arc(x, y, m.r * 0.75, 0, Math.PI * 2); ctx.fill();
  }

  const outerSide = L.safeX;
  if (outerSide >= 120) {
    // Gem jars strictly outside center safe zone on wide screens
    drawJar(ctx, outerSide * 0.48, H * 0.30, 0.92, 11);
    drawJar(ctx, W - outerSide * 0.48, H * 0.36, 1.0, 29);
    drawJar(ctx, outerSide * 0.45, H * 0.76, 0.72, 47);
    drawJar(ctx, W - outerSide * 0.45, H * 0.80, 0.70, 63);
    // Decorative label-free brass lamp ring glow top corners
    drawLooseDeskGems(ctx, 14, outerSide - 12, H * 0.46, H * 0.66);
    drawLooseDeskGems(ctx, W - outerSide + 12, W - 14, H * 0.58, H * 0.74);
  } else {
    // On 4:3 screens place small gem clusters only in corners clear of buttons/panels
    drawLooseCornerGems(ctx, L);
  }
}

function drawLooseDeskGems(ctx, xMin, xMax, yMin, yMax) {
  if (xMax - xMin < 24) return;
  const cols = ['#f6c445', '#ef3f4c', '#28c2c8', '#a678f2', '#ff85b3', '#4ef2b3'];
  const rnd = mulberry32(Math.round(xMin * 13 + yMin));
  for (let i = 0; i < 8; i++) {
    const x = lerp(xMin + 12, xMax - 12, rnd()), y = lerp(yMin, yMax, rnd());
    drawFacetedGem(ctx, x, y, 6 + rnd() * 4, makeGemColorCached(cols[i % cols.length]), rnd() * 0.8, 1);
  }
}

function drawLooseCornerGems(ctx, L) {
  const cols = ['#f6c445', '#ef3f4c', '#28c2c8', '#a678f2'];
  const pts = [[16, VH - 18], [36, VH - 12], [VW - 16, VH - 18], [VW - 36, VH - 12]];
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    let hit = false;
    for (const b of G.buttons) if (x > b.x - 10 && x < b.x + b.w + 10 && y > b.y - 10 && y < b.y + b.h + 10) hit = true;
    if (!hit) drawFacetedGem(ctx, x, y, 6.5, makeGemColorCached(cols[i % cols.length]), i * 0.4, 1);
  }
}

function drawLightPad(ctx, frame, board, opts) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.52)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  roundRectPath(ctx, frame.x, frame.y, frame.w, frame.h, 20);
  const fg = ctx.createLinearGradient(frame.x, frame.y, frame.x + frame.w, frame.y + frame.h);
  fg.addColorStop(0, '#fbeadd'); fg.addColorStop(0.28, '#ecc4b0'); fg.addColorStop(0.62, '#d99f88'); fg.addColorStop(1, '#f6dccb');
  ctx.fillStyle = fg; ctx.fill();
  ctx.restore();

  // Rose-gold metallic rim
  roundRectPath(ctx, frame.x + 1.5, frame.y + 1.5, frame.w - 3, frame.h - 3, 18);
  ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(255,248,236,0.88)'; ctx.stroke();
  roundRectPath(ctx, frame.x + 4.5, frame.y + 4.5, frame.w - 9, frame.h - 9, 15);
  ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(168,104,82,0.42)'; ctx.stroke();

  // Tight inner LED light-pad panel wrapping ONLY the grid + >=8px inner margin
  const innerM = Math.max(4, Math.min(8, (frame.w - board.size) / 2 - 7));
  const px = board.x - innerM, py = board.y - innerM;
  const pw = board.size + innerM * 2, ph = board.size + innerM * 2;

  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, 12);
  ctx.clip();
  const bg = ctx.createRadialGradient(board.x + board.size * 0.5, board.y + board.size * 0.45, 10, board.x + board.size * 0.5, board.y + board.size * 0.5, board.size * 0.78);
  bg.addColorStop(0, '#fffdf6'); bg.addColorStop(0.65, '#fff3e4'); bg.addColorStop(1, '#fce5d5');
  ctx.fillStyle = bg; ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);
  const halo = ctx.createRadialGradient(board.x + board.size / 2, board.y + board.size / 2, board.size * 0.2, board.x + board.size / 2, board.y + board.size / 2, board.size * 0.75);
  halo.addColorStop(0, 'rgba(255,236,170,0.22)'); halo.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = halo; ctx.fillRect(px, py, pw, ph);
  ctx.restore();

  roundRectPath(ctx, px, py, pw, ph, 12);
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(214,156,130,0.6)'; ctx.stroke();

  // Tiny cyan power LED dot on bottom-right bezel
  ctx.fillStyle = '#4df2ff';
  ctx.shadowColor = '#4df2ff'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(frame.x + frame.w - 15, frame.y + frame.h - 8, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

function outerInnerBottomMargin() { return 0; }

function drawBoardCells(ctx, L, boardMatrix, placedArr, opts) {
  const o = opts || {};
  const b = L.board, cell = b.cell, colR = cell * 0.465;
  const time = G.time;
  const activeColor = G.selectedColor;
  const palette = o.palette || art().colors;
  const selPulse = 0.5 + 0.5 * Math.sin(time * 5.4);
  const glintPhase = Math.floor(time * 2.6);

  // Pre-compute dynamic twinkle picks
  for (let r = 0; r < GRID_N; r++) {
    for (let c = 0; c < GRID_N; c++) {
      const idx = r * GRID_N + c;
      const v = boardMatrix[idx];
      const cx = b.x + (c + 0.5) * cell, cy = b.y + (r + 0.5) * cell;

      if (v < 0) {
        ctx.fillStyle = 'rgba(228,186,164,0.10)';
        roundRectPath(ctx, cx - cell * 0.44, cy - cell * 0.44, cell * 0.88, cell * 0.88, cell * 0.18);
        ctx.fill();
        continue;
      }

      if (placedArr[idx]) {
        const col = palette[v];
        const age = time - (G.placedAt ? G.placedAt[idx] : -99);
        let sc = 1;
        if (!o.mini && age >= 0 && age < 0.2) sc = easeOutBack(age / 0.2);
        // LED glow halo beneath gem
        ctx.fillStyle = rgbaHex(col.hex, o.mini ? 0.12 : 0.20);
        ctx.beginPath(); ctx.arc(cx, cy, colR * 1.24, 0, Math.PI * 2); ctx.fill();
        drawGemFast(ctx, cx, cy, colR, col, sc);
        // Dynamic twinkling glints on a few placed gems each frame
        if (!o.mini && ((idx * 7 + glintPhase * 13) % 23 === 0 || (idx * 5 + glintPhase * 7) % 31 === 0)) {
          const tw = 0.65 + 0.35 * Math.sin(time * 9 + idx);
          drawGlowStar(ctx, cx - colR * 0.34, cy - colR * 0.36, colR * 0.62 * tw, 0.92);
        }
      } else {
        const col = palette[v];
        const isSel = !o.mini && v === activeColor && o.highlight !== false;
        // Faint color tint in unplaced well so artwork ghost is visible
        ctx.fillStyle = isSel ? rgbaHex(col.hex, 0.22 + 0.16 * selPulse) : rgbaHex(col.hex, 0.085);
        roundRectPath(ctx, cx - cell * 0.45, cy - cell * 0.45, cell * 0.9, cell * 0.9, cell * 0.18);
        ctx.fill();
        if (isSel) {
          ctx.save();
          ctx.strokeStyle = col.hex;
          ctx.globalAlpha = 0.65 + 0.35 * selPulse;
          ctx.lineWidth = Math.max(1.4, cell * 0.075);
          ctx.stroke();
          ctx.restore();
        } else {
          ctx.strokeStyle = 'rgba(180,135,125,0.15)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
        // Symbol / letter code
        if (cell >= 13) {
          ctx.font = '700 ' + Math.max(8, Math.floor(cell * (isSel ? 0.46 : 0.42))) + 'px "Trebuchet MS", Arial, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = isSel ? col.dark : 'rgba(104,78,102,0.52)';
          ctx.fillText(col.code, cx, cy + 0.5);
        }
        // Lucky Drill shimmer ring
        if (!o.mini && G.lucky && G.lucky[idx] && !o.noLucky) {
          const hue = (time * 90 + idx * 23) % 360;
          ctx.save();
          ctx.strokeStyle = 'hsl(' + hue + ',92%,58%)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([3, 3]);
          ctx.lineDashOffset = -time * 18;
          ctx.beginPath(); ctx.arc(cx, cy, cell * 0.47, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
          drawGlintStar(ctx, cx + cell * 0.3, cy - cell * 0.3, Math.max(2.4, cell * 0.13), 0.95);
        }
      }
    }
  }

  // Diagonal shine sweep across mosaic
  if (o.shineT !== undefined && o.shineT >= 0) {
    ctx.save();
    ctx.beginPath(); ctx.rect(b.x, b.y, b.size, b.size); ctx.clip();
    const t = ((o.shineT % 1) + 1) % 1;
    const diag = b.size * 1.5;
    const sx = b.x - b.size * 0.4 + t * diag * 1.25;
    ctx.translate(sx, b.y + b.size / 2);
    ctx.rotate(-0.55);
    const sg = ctx.createLinearGradient(-b.size * 0.18, 0, b.size * 0.18, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.45, 'rgba(255,255,255,0.22)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    sg.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(-b.size * 0.2, -diag, b.size * 0.4, diag * 2);
    ctx.restore();
  }

  // Auto-Dot 15% gorgeous light beam sweep
  if (!o.mini && G.autoDot) {
    const ad = G.autoDot;
    const p = clamp(ad.t / ad.dur, 0, 1);
    ctx.save();
    ctx.beginPath(); ctx.rect(b.x, b.y, b.size, b.size); ctx.clip();
    ctx.translate(b.x + b.size / 2, b.y + b.size / 2);
    ctx.rotate(-0.62);
    const span = b.size * 1.9;
    const bx = (p - 0.5) * b.size * 1.9;
    const bg = ctx.createLinearGradient(bx - b.size * 0.16, 0, bx + b.size * 0.16, 0);
    bg.addColorStop(0, 'rgba(110,255,235,0)');
    bg.addColorStop(0.32, 'rgba(120,255,240,0.34)');
    bg.addColorStop(0.5, 'rgba(255,255,255,0.88)');
    bg.addColorStop(0.68, 'rgba(255,225,120,0.36)');
    bg.addColorStop(1, 'rgba(255,225,120,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(bx - b.size * 0.16, -span, b.size * 0.32, span * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(bx - 1.5, -span, 3, span * 2);
    ctx.restore();
  }
}

function drawGoldenWoodFrame(ctx, cx, cy, size, frameT) {
  const t = frameT || Math.max(10, size * 0.045);
  const x = cx - size / 2 - t, y = cy - size / 2 - t, w = size + t * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(60,25,10,0.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 10;
  roundRectPath(ctx, x, y, w, w, 10);
  const g = ctx.createLinearGradient(x, y, x + w, y + w);
  g.addColorStop(0, '#f7d889'); g.addColorStop(0.22, '#c58b32'); g.addColorStop(0.45, '#ffebad');
  g.addColorStop(0.7, '#b37924'); g.addColorStop(0.88, '#e9be62'); g.addColorStop(1, '#9e681b');
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();

  // Inner bevel & wood grain lines
  roundRectPath(ctx, cx - size / 2 - 2, cy - size / 2 - 2, size + 4, size + 4, 4);
  ctx.strokeStyle = '#7a4c15'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,70,20,0.28)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + t * 0.45, y + t * 0.45, w - t * 0.9, w - t * 0.9);
  ctx.strokeStyle = 'rgba(255,244,200,0.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + 6, y + 2); ctx.lineTo(x + w - 6, y + 2); ctx.stroke();

  // Corner studs
  for (const [sx, sy] of [[x + t * 0.5, y + t * 0.5], [x + w - t * 0.5, y + t * 0.5], [x + t * 0.5, y + w - t * 0.5], [x + w - t * 0.5, y + w - t * 0.5]]) {
    ctx.fillStyle = '#fff0bd'; ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, t * 0.14), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8f5c18'; ctx.lineWidth = 1; ctx.stroke();
  }

}

function drawFramePlaque(ctx, cx, boardTop, t) {
  const pw = Math.min(sizePlaqueW(boardTop), 158), ph = Math.max(15, Math.min(20, t * 0.82));
  const py = boardTop - t / 2 - ph / 2;
  roundRectPath(ctx, cx - pw / 2, py, pw, ph, ph * 0.5);
  ctx.fillStyle = '#2e1c2e'; ctx.fill();
  ctx.strokeStyle = '#ffd875'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.font = '800 ' + Math.round(ph * 0.6) + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe082'; ctx.fillText('COMPLETE!', cx, py + ph / 2 + 0.5);
}
function sizePlaqueW() { return 140; }

function drawCoinIcon(ctx, x, y, r) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#fff2a8'); g.addColorStop(0.6, '#f6c138'); g.addColorStop(1, '#c98816');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#8d5a10'; ctx.lineWidth = Math.max(1, r * 0.14); ctx.stroke();
  ctx.fillStyle = '#9a6412';
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.52); ctx.lineTo(x + r * 0.45, y); ctx.lineTo(x, y + r * 0.52); ctx.lineTo(x - r * 0.45, y); ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMusicIcon(ctx, cx, cy, r, on) {
  ctx.save();
  ctx.fillStyle = on ? '#ffe3a8' : '#9c90ad';
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = Math.max(2.2, r * 0.16); ctx.lineCap = 'round';
  // Double eighth note (beamed pair)
  const x1 = cx - r * 0.42, x2 = cx + r * 0.34;
  const topY = cy - r * 0.62, headY = cy + r * 0.42;
  ctx.beginPath();
  ctx.moveTo(x1, headY - r * 0.05); ctx.lineTo(x1, topY); ctx.lineTo(x2 + r * 0.16, topY - r * 0.16); ctx.lineTo(x2 + r * 0.16, headY - r * 0.2);
  ctx.stroke();
  // beam thick
  ctx.lineWidth = Math.max(3, r * 0.22);
  ctx.beginPath(); ctx.moveTo(x1 + 1, topY + r * 0.08); ctx.lineTo(x2 + r * 0.16, topY - r * 0.08); ctx.stroke();
  // note heads
  ctx.beginPath(); ctx.ellipse(x1 - r * 0.12, headY, r * 0.30, r * 0.22, -0.35, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x2 + r * 0.04, headY - r * 0.15, r * 0.30, r * 0.22, -0.35, 0, Math.PI * 2); ctx.fill();
  if (!on) drawSlash(ctx, cx, cy, r * 1.15);
  ctx.restore();
}

function drawSfxIcon(ctx, cx, cy, r, on) {
  ctx.save();
  ctx.fillStyle = on ? '#ffe3a8' : '#9c90ad';
  // speaker body & cone
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy - r * 0.24); ctx.lineTo(cx - r * 0.34, cy - r * 0.24);
  ctx.lineTo(cx + r * 0.02, cy - r * 0.58); ctx.lineTo(cx + r * 0.02, cy + r * 0.58);
  ctx.lineTo(cx - r * 0.34, cy + r * 0.24); ctx.lineTo(cx - r * 0.62, cy + r * 0.24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = on ? '#ffe3a8' : '#9c90ad';
  ctx.lineWidth = Math.max(2, r * 0.15); ctx.lineCap = 'round';
  if (on) {
    ctx.beginPath(); ctx.arc(cx + r * 0.05, cy, r * 0.42, -0.85, 0.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + r * 0.05, cy, r * 0.72, -0.85, 0.85); ctx.stroke();
  }
  if (!on) drawSlash(ctx, cx, cy, r * 1.15);
  ctx.restore();
}

function drawSlash(ctx, cx, cy, r) {
  ctx.save();
  ctx.strokeStyle = '#2a1e33'; ctx.lineWidth = 5.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - r * 0.7, cy - r * 0.7); ctx.lineTo(cx + r * 0.7, cy + r * 0.7); ctx.stroke();
  ctx.strokeStyle = '#ff6478'; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.moveTo(cx - r * 0.7, cy - r * 0.7); ctx.lineTo(cx + r * 0.7, cy + r * 0.7); ctx.stroke();
  ctx.restore();
}

function drawHomeIcon(ctx, cx, cy, r) {
  ctx.save();
  ctx.strokeStyle = '#ffe3a8'; ctx.fillStyle = 'rgba(255,227,168,0.2)'; ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy - r * 0.05); ctx.lineTo(cx, cy - r * 0.62); ctx.lineTo(cx + r * 0.62, cy - r * 0.05);
  ctx.lineTo(cx + r * 0.46, cy - r * 0.05); ctx.lineTo(cx + r * 0.46, cy + r * 0.55);
  ctx.lineTo(cx - r * 0.46, cy + r * 0.55); ctx.lineTo(cx - r * 0.46, cy - r * 0.05); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawPauseIcon(ctx, cx, cy, r) {
  ctx.save();
  ctx.fillStyle = '#ffe3a8';
  roundRectPath(ctx, cx - r * 0.4, cy - r * 0.48, r * 0.28, r * 0.96, 2); ctx.fill();
  roundRectPath(ctx, cx + r * 0.12, cy - r * 0.48, r * 0.28, r * 0.96, 2); ctx.fill();
  ctx.restore();
}

function drawButton(ctx, b) {
  if (b.custom) return;
  const x = b.x, y = b.y, w = b.h === 0 ? b.w : b.w, h = b.h;
  const hover = G.hoverBtn === b.id && !b.disabled;
  ctx.save();
  if (b.icon) {
    roundRectPath(ctx, x, y, w, h, 11);
    ctx.fillStyle = 'rgba(34,28,54,0.92)'; ctx.fill();
    ctx.lineWidth = 1.6; ctx.strokeStyle = hover ? '#5ef0ff' : 'rgba(246,205,150,0.55)'; ctx.stroke();
    const cx = x + w / 2, cy = y + h / 2, r = w * 0.34;
    if (b.icon === 'music') drawMusicIcon(ctx, cx, cy, r * 1.25, G.musicOn);
    else if (b.icon === 'sfx') drawSfxIcon(ctx, cx, cy, r * 1.3, G.sfxOn);
    else if (b.icon === 'pause') drawPauseIcon(ctx, cx, cy, r * 1.25);
    else if (b.icon === 'home') drawHomeIcon(ctx, cx, cy, r * 1.3);
    ctx.restore();
    return;
  }

  if (b.disabled) ctx.globalAlpha = 0.62;
  if (b.primary || b.rewardBtn) {
    ctx.shadowColor = 'rgba(0,0,0,0.38)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
  }
  roundRectPath(ctx, x, y, w, h, Math.min(15, h * 0.32));
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (b.disabled) {
    g.addColorStop(0, '#6d8d99'); g.addColorStop(1, '#4b6976');
  } else if (b.hero) {
    g.addColorStop(0, '#ffec9f'); g.addColorStop(0.48, '#f8c546'); g.addColorStop(1, '#e19b1e');
  } else if (b.rewardBtn) {
    g.addColorStop(0, '#74f2fb'); g.addColorStop(0.5, '#2cc6e6'); g.addColorStop(1, '#1b93ba');
  } else if (b.primary) {
    g.addColorStop(0, '#ffe592'); g.addColorStop(0.5, '#f6c244'); g.addColorStop(1, '#dc9a22');
  } else if (b.selected) {
    g.addColorStop(0, '#3f6780'); g.addColorStop(1, '#283d5c');
  } else {
    g.addColorStop(0, '#3b3058'); g.addColorStop(1, '#28213f');
  }
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;

  ctx.lineWidth = b.selected ? 2.6 : (b.primary || b.rewardBtn ? 2 : 1.5);
  ctx.strokeStyle = b.selected ? '#5ef0ff' : (b.primary || b.rewardBtn ? 'rgba(255,248,220,0.85)' : 'rgba(244,196,152,0.55)');
  ctx.stroke();

  const darkText = b.hero || b.primary || (b.rewardBtn && !b.disabled);
  const labelColor = b.disabled ? '#e2eef2' : (darkText ? '#281728' : '#fbeeda');
  const subColor = b.disabled ? '#d3e3ea' : (b.rewardBtn ? '#0d3849' : (darkText ? '#4a2a18' : '#d8c8e8'));

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (b.subLabel) {
    const fs = fitFontSize(ctx, b.label, w - 12, b.label.length > 20 ? 15 : 16, '800');
    ctx.font = '800 ' + fs + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = labelColor;
    ctx.fillText(b.label, x + w / 2, y + h * 0.33);
    const ss = fitFontSize(ctx, b.subLabel, w - 10, 11, '700');
    ctx.font = '700 ' + ss + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = subColor;
    ctx.fillText(b.subLabel, x + w / 2, y + h * 0.75);
  } else {
    const fs = fitFontSize(ctx, b.label, w - 14, b.hero ? 28 : 16, '800');
    ctx.font = '800 ' + fs + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = labelColor;
    ctx.fillText(b.label, x + w / 2, y + h / 2 + 1);
  }
  ctx.restore();
}

// ---------------- Title & Pills ----------------
function drawTitleText(ctx, text, cx, cy, maxW, basePx) {
  ctx.save();
  const sz = fitFontSize(ctx, text, maxW, basePx, '900', 'Georgia, "Trebuchet MS", serif');
  ctx.font = '900 ' + sz + 'px Georgia, "Trebuchet MS", serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(255,210,110,0.4)'; ctx.shadowBlur = 18;
  ctx.strokeStyle = '#261331'; ctx.lineWidth = Math.max(4, sz * 0.13);
  ctx.strokeText(text, cx, cy);
  ctx.shadowBlur = 0;
  const g = ctx.createLinearGradient(0, cy - sz * 0.6, 0, cy + sz * 0.6);
  g.addColorStop(0, '#fffbe2'); g.addColorStop(0.35, '#ffe07a'); g.addColorStop(0.7, '#f0a832'); g.addColorStop(1, '#ffe9a3');
  ctx.fillStyle = g;
  ctx.fillText(text, cx, cy);
  drawGlintStar(ctx, cx - Math.min(maxW * 0.47, ctx.measureText(text).width * 0.52), cy - sz * 0.52, sz * 0.18, 0.95);
  drawGlintStar(ctx, cx + Math.min(maxW * 0.47, ctx.measureText(text).width * 0.52), cy + sz * 0.32, sz * 0.14, 0.9);
  ctx.restore();
}

function drawSolidPill(ctx, cx, cy, text, bgColor, textColor, borderColor, baseFontPx, padX, h) {
  const fs0 = baseFontPx || 13, height = h || 24;
  ctx.save();
  ctx.font = '800 ' + fs0 + 'px "Trebuchet MS", Arial, sans-serif';
  const w = Math.min(ctx.measureText(text).width + (padX || 12) * 2, VW - 16);
  roundRectPath(ctx, cx - w / 2, cy - height / 2, w, height, height / 2);
  ctx.fillStyle = bgColor || 'rgba(24,22,42,0.92)'; ctx.fill();
  if (borderColor) { ctx.lineWidth = 1.4; ctx.strokeStyle = borderColor; ctx.stroke(); }
  const fs = fitFontSize(ctx, text, w - 10, fs0, '800');
  ctx.font = '800 ' + fs + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = textColor || '#fff4d6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
  return w;
}

// ---------------- Menu Rendering ----------------
function renderMenu(ctx) {
  const L = G.layout;
  const pa = ARTWORKS[G.previewArt];
  const flat = G.previewFlat || (G.previewFlat = new Array(CELL_COUNT));
  for (let r = 0; r < GRID_N; r++) for (let c = 0; c < GRID_N; c++) flat[r * GRID_N + c] = pa.matrix[r][c];

  let boardRect;
  if (L.portrait && L.heroCardRect) {
    const hc = L.heroCardRect;
    const size = Math.min(176, hc.h - 78);
    boardRect = { x: hc.x + (hc.w - size) / 2, y: hc.y + 14, size, cell: size / GRID_N };
    drawLightPad(ctx, hc, boardRect);
    G.layout.previewBoard = boardRect;
    const savedB = L.board;
    L.board = boardRect;
    drawBoardCells(ctx, L, flat, G.previewPlaced, { palette: pa.colors, mini: true, highlight: false, shineT: (G.previewTimer % 3.2) / 3.2 });
    L.board = savedB;

    // Small bobbing faceted diamonds on left/right cream margins inside hero card
    const fCols = ['#f6c445', '#ef3f4c', '#28c2c8', '#a678f2', '#ff85b3', '#4ef2b3'].map((h) => makeGemColorCached(h));
    const pts = [
      [hc.x + 32, hc.y + 58], [hc.x + hc.w - 32, hc.y + 58],
      [hc.x + 26, hc.y + 128], [hc.x + hc.w - 26, hc.y + 128],
      [hc.x + 32, hc.y + 186], [hc.x + hc.w - 32, hc.y + 186]
    ];
    for (let i = 0; i < pts.length; i++) {
      const bob = Math.sin(G.time * 2.2 + i * 1.3) * 3.5;
      drawGemFast(ctx, pts[i][0], pts[i][1] + bob, 10.5, fCols[(i + G.previewArt) % fCols.length], 1);
    }
    drawParticlesAndFloaters(ctx, L);
    drawSolidPill(ctx, hc.x + hc.w / 2, hc.y + hc.h - 28, '12 Original Jewel Mosaics', '#2a203e', '#ffe6a8', 'rgba(214,156,130,0.8)', 12, 14, 24);
  } else {
    const pb = L.previewBox;
    const outer = pb.outer || (pb.size * 1.1);
    const pad = (outer - pb.size) / 2;
    const frame = { x: pb.frameX !== undefined ? pb.frameX : (pb.cx - outer / 2), y: pb.frameY !== undefined ? pb.frameY : (pb.cy - outer / 2), w: outer, h: outer };
    boardRect = { x: frame.x + pad, y: frame.y + pad, size: pb.size, cell: pb.size / GRID_N };
    G.layout.previewBoard = boardRect;
    drawLightPad(ctx, frame, boardRect);
    const savedB = L.board;
    L.board = boardRect;
    drawBoardCells(ctx, L, flat, G.previewPlaced, { palette: pa.colors, mini: true, highlight: false, shineT: (G.previewTimer % 3.2) / 3.2 });
    L.board = savedB;

    const fCols = ['#f6c445', '#ef3f4c', '#28c2c8', '#a678f2', '#ff85b3', '#4ef2b3'].map((h) => makeGemColorCached(h));
    const orb = [
      [frame.x - 22, frame.y + outer * 0.2], [frame.x + outer + 22, frame.y + outer * 0.24],
      [frame.x - 20, frame.y + outer * 0.78], [frame.x + outer + 20, frame.y + outer * 0.82]
    ];
    for (let i = 0; i < orb.length; i++) {
      const bob = Math.sin(G.time * 2 + i * 1.6) * 4;
      drawGemFast(ctx, orb[i][0], orb[i][1] + bob, 12, fCols[(i + G.previewArt) % fCols.length], 1);
    }
    drawParticlesAndFloaters(ctx, L);
    drawSolidPill(ctx, pb.cx, frame.y + frame.h + 25, '12 Original Jewel Mosaics', 'rgba(30,24,50,0.94)', '#ffe6a8', 'rgba(255,214,120,0.55)', 12, 14, 26);
  }

  // Titles & coins AFTER particles
  drawTitleText(ctx, GAME_TITLE, L.portrait ? VW / 2 : (L.menuLeft.x + L.menuLeft.w * 0.5), L.menuTitleY, L.portrait ? VW - 34 : L.menuLeft.w + 40, L.portrait ? 33 : 45);
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(20,10,35,0.85)'; ctx.shadowBlur = 6;
  ctx.font = '700 ' + (L.portrait ? 17 : 21) + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#8ef2ff';
  ctx.fillText('Place. Sparkle. Shine.', L.portrait ? VW / 2 : L.menuLeft.x + L.menuLeft.w * 0.5, L.menuTitleY + (L.portrait ? 38 : 44));
  ctx.restore();

  const cp = L.menuCoinPill;
  roundRectPath(ctx, cp.x, cp.y, cp.w, cp.h, 14);
  ctx.fillStyle = 'rgba(30,24,50,0.88)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,120,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  drawCoinIcon(ctx, cp.x + 20, cp.y + 22, 10);
  ctx.font = '800 ' + fitFontSize(ctx, String(G.coins), 48, 14, '800') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#ffe08a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(String(G.coins), cp.x + 35, cp.y + 22);
  drawStarShape(ctx, cp.x + cp.w * 0.63, cp.y + 22, 10, '#ffd54f', '#8a5a12');
  ctx.fillStyle = '#fff3d1';
  ctx.fillText(String(totalStars()), cp.x + cp.w * 0.63 + 15, cp.y + 22);

  for (const b of G.buttons) drawButton(ctx, b);

  const hx = L.portrait ? VW / 2 : L.menuLeft.x + L.menuLeft.w * 0.5;
  const hw = L.portrait ? VW - 32 : L.menuLeft.w + 10;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 ' + fitFontSize(ctx, 'Click or drag highlighted cells to dot gems.', hw, 14, '700') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#f6e6d0';
  ctx.fillText('Click or drag highlighted cells to dot gems.', hx, L.menuHintY);
  const line2 = 'Trays / 1-7 pick color · Space next · Esc pause';
  ctx.font = '600 ' + fitFontSize(ctx, line2, hw, 12, '600') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#b9dce4';
  ctx.fillText(line2, hx, L.menuHintY + 23);
  ctx.restore();

  // Portrait bottom decorative jewel strip card filling desk down toward ~770
  if (L.portrait) {
    const dy = L.menuHintY + 54, dh = 108, dx = 34, dw = VW - 68;
    roundRectPath(ctx, dx, dy, dw, dh, 18);
    ctx.fillStyle = 'rgba(24,22,44,0.72)'; ctx.fill();
    ctx.strokeStyle = 'rgba(246,200,145,0.3)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.font = '800 12px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#ffd978'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('COLLECT GEMS · COMPLETE THE GALLERY', dx + dw / 2, dy + 22);
    const stripCols = ['#f6c445', '#ef3f4c', '#28c2c8', '#2f6fe4', '#a678f2', '#ff85b3', '#4ef2b3'];
    for (let i = 0; i < 7; i++) {
      const gx = dx + dw / 2 + (i - 3) * 38;
      drawGemFast(ctx, gx, dy + 54, 11, makeGemColorCached(stripCols[i]), 1);
    }
    ctx.font = '600 11px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#b8e8f2';
    ctx.fillText('Order Rush  ·  Cozy Zen  ·  Gem Gallery', dx + dw / 2, dy + 87);
  }
  drawBadgesTop(ctx, L);
}

// Badges & top-most UI pass so particles never cover badges
function drawBadgesTop(ctx, L) {
  // Toasts rendered in their own dark pill away from top banner
  if (G.toastTimer > 0 && G.toast) {
    const ty = L.toastY || (VH - 120);
    drawSolidPill(ctx, VW / 2, ty, G.toast, 'rgba(18,16,34,0.95)', '#fff2cc', '#5ef0ff', 13, 16, 26);
  }
}

function drawParticlesAndFloaters(ctx, L) {
  for (const p of G.particles) {
    const a = clamp(p.life / (p.maxLife || 1), 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0);
    if (p.kind === 'spark') {
      drawGlintStar(ctx, 0, 0, p.size * 1.5, a);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'diamond') {
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size, 0); ctx.lineTo(0, p.size); ctx.lineTo(-p.size, 0); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 0.5, -p.size * 0.32, p.size, p.size * 0.64);
    }
    ctx.restore();
  }
  drawCallout(ctx, L);
}

function drawCallout(ctx, L) {
  if (!G.callout || G.screen !== 'play' || G.phase !== 'dotting' || G.blurPaused || G.userPaused || G.adPauseCount > 0 || G.gmPaused) return;
  const co = G.callout;
  const b = L.board;
  if (!b || !b.size) return;
  const alpha = clamp(co.life / 0.32, 0, 1);
  const age = (co.maxLife || 1.35) - co.life;
  let sc = age < 0.17 ? easeOutBack(Math.max(0.01, age / 0.17)) : 1;
  sc = Math.max(0.2, sc);
  const baseFs = L.portrait ? 15 : 17;
  ctx.save();
  ctx.font = '900 ' + baseFs + 'px "Trebuchet MS", Arial, sans-serif';
  const minX = Math.max(L.safeX + 10, L.portrait ? 20 : L.safeX + 10, b.x + 6);
  const maxX = Math.min(L.safeX + L.safeW - 10, L.portrait ? L.W - 20 : L.safeX + L.safeW - 10, b.x + b.size - 6);
  const maxW = Math.max(90, maxX - minX - 8);
  const ph = 28;
  const pw = Math.min(maxW, ctx.measureText(co.text).width + 30);
  const rawCx = b.x + b.size * 0.5;
  const cx = clamp(rawCx, minX + pw / 2, maxX - pw / 2);
  const rawCy = b.y + b.size * 0.87;
  const cy = clamp(rawCy, b.y + ph / 2 + 6, b.y + b.size - ph / 2 - 6);
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2);
  ctx.fillStyle = 'rgba(20,15,36,0.95)'; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2; ctx.strokeStyle = co.color || '#ffd54f'; ctx.stroke();
  const fs = fitFontSize(ctx, co.text, pw - 16, baseFs, '900');
  ctx.font = '900 ' + fs + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#fff6dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(co.text, 0, 0.5);
  ctx.restore();
}

// ---------------- Stylus Pen ----------------
function drawStylusPen(ctx, L) {
  if (G.screen !== 'play' || G.phase !== 'dotting' || G.userPaused || G.blurPaused) return;
  const b = L.board;
  const px = G.pointerActive ? G.pointerX : (b.x + b.size * 0.78);
  const py = G.pointerActive ? G.pointerY : (b.y + b.size * 0.80);
  const scale = clamp(b.cell / 24, 0.8, 1.35);
  const wig = G.wiggle > 0 ? Math.sin(G.wiggle * 58) * G.wiggle * 1.4 : 0;
  const ang = 0.56 + wig; // pen nib at (px, py), barrel angled up-right

  ctx.save();
  // Rainbow aura around tip when multiplacer active
  if (G.multiActive && G.multiUnlocked) {
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = ['#ff5f7a', '#ffc44d', '#5ef2b0', '#5bc8ff', '#b388ff', '#ff85d0'][i];
      ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, py, (8 + i * 2.6) * scale, G.time * 4 + i, G.time * 4 + i + 1.4); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Gem preview floating just above tip when off-canvas or selected
  const tipR = 5.5 * scale;
  ctx.save();
  ctx.translate(px, py); ctx.rotate(ang);
  // Soft pen shadow on light-pad
  ctx.save();
  ctx.translate(8 * scale, 10 * scale);
  ctx.fillStyle = 'rgba(50,25,60,0.20)';
  roundRectPath(ctx, -8 * scale, -106 * scale, 16 * scale, 102 * scale, 7 * scale); ctx.fill();
  ctx.restore();

  // Tip cone
  ctx.fillStyle = '#d9c6b8';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-5.2 * scale, -14 * scale); ctx.lineTo(5.2 * scale, -14 * scale); ctx.closePath(); ctx.fill();
  // Wax putty pink tip
  ctx.fillStyle = '#ff9ec4';
  ctx.beginPath(); ctx.arc(0, -1 * scale, 2.8 * scale, 0, Math.PI * 2); ctx.fill();
  // Dark grip section
  const gg = ctx.createLinearGradient(-8 * scale, 0, 8 * scale, 0);
  gg.addColorStop(0, '#2d2438'); gg.addColorStop(0.4, '#5a4a6b'); gg.addColorStop(1, '#221b2b');
  ctx.fillStyle = gg;
  roundRectPath(ctx, -6.4 * scale, -36 * scale, 12.8 * scale, 23 * scale, 4 * scale); ctx.fill();
  // Gold ferrule ring
  ctx.fillStyle = '#f6c453';
  ctx.fillRect(-6.6 * scale, -40 * scale, 13.2 * scale, 5 * scale);
  // Rose-gold metallic barrel
  const bg = ctx.createLinearGradient(-9 * scale, 0, 9 * scale, 0);
  bg.addColorStop(0, '#b98997'); bg.addColorStop(0.28, '#fbe9ee'); bg.addColorStop(0.55, '#e6b8c4'); bg.addColorStop(1, '#8f6376');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(-6.4 * scale, -40 * scale); ctx.lineTo(6.4 * scale, -40 * scale);
  ctx.lineTo(8.2 * scale, -100 * scale); ctx.quadraticCurveTo(0, -108 * scale, -8.2 * scale, -100 * scale);
  ctx.closePath(); ctx.fill();
  // Specular line along barrel
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6 * scale;
  ctx.beginPath(); ctx.moveTo(-3.4 * scale, -43 * scale); ctx.lineTo(-4.6 * scale, -97 * scale); ctx.stroke();
  ctx.restore();

  // Small held gem preview floating beside tip (shows current gem color)
  if (G.selectedColor < art().colors.length) {
    drawGemFast(ctx, px - 14 * scale, py - 6 * scale, 6.8 * scale, art().colors[G.selectedColor], 1);
  }
  ctx.restore();
}

// ---------------- Palette Trays & Play HUD ----------------
function drawPaletteTrays(ctx, L) {
  if (G.phase === 'reveal') return;
  const t = L.traysRect;
  if (t) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
    roundRectPath(ctx, t.x, t.y, t.w, t.h, 14);
    const g = ctx.createLinearGradient(t.x, t.y, t.x, t.y + t.h);
    g.addColorStop(0, '#332a4a'); g.addColorStop(1, '#221c35');
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    roundRectPath(ctx, t.x, t.y, t.w, t.h, 14);
    ctx.strokeStyle = 'rgba(246,200,145,0.38)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  const cols = art().colors;
  for (const b of G.buttons) {
    if (b.trayIdx === undefined) continue;
    const ci = b.trayIdx, col = cols[ci], rem = G.remByColor[ci] || 0;
    const sel = G.selectedColor === ci && G.phase === 'dotting';
    ctx.save();
    if (sel) {
      ctx.shadowColor = 'rgba(94,240,255,0.85)'; ctx.shadowBlur = 12;
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = '#fffaf0'; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.8; ctx.strokeStyle = '#22cbe4'; ctx.stroke();
    } else {
      roundRectPath(ctx, b.x, b.y, b.w, b.h, 10);
      ctx.fillStyle = rem === 0 ? '#e7d8c8' : '#fbf1e4'; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(160,110,90,0.45)'; ctx.stroke();
    }

    if (b.w >= 76) {
      // Key badge top-left
      roundRectPath(ctx, b.x + 4, b.y + 4, 16, 16, 4);
      ctx.fillStyle = sel ? '#1d7f96' : '#5e4a5e'; ctx.fill();
      ctx.font = '800 10px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(ci + 1), b.x + 12, b.y + 12);
      drawSymbolMark(ctx, ci, b.x + b.w - 12, b.y + 12, 5, col.hex);
      drawGemFast(ctx, b.x + Math.min(28, b.w * 0.27), b.y + b.h * 0.55, Math.min(13.5, b.w * 0.13), col, 1);
      const tx = b.x + Math.min(47, b.w * 0.43);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.font = '800 14px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = col.dark;
      ctx.fillText(col.code, tx, b.y + b.h * 0.33);
      ctx.font = '800 15px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = rem === 0 ? '#3d7a52' : '#2c2038';
      ctx.fillText(rem === 0 ? 'Done' : String(rem), tx, b.y + b.h * 0.71);
    } else {
      // Compact mobile well: tiny key top-left, shape top-right, gem center, code+count bottom
      roundRectPath(ctx, b.x + 2, b.y + 2, 11, 13, 3);
      ctx.fillStyle = sel ? '#1d7f96' : '#5e4a5e'; ctx.fill();
      ctx.font = '800 9px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(ci + 1), b.x + 7.5, b.y + 8.5);
      drawSymbolMark(ctx, ci, b.x + b.w - 7.5, b.y + 8.5, 3.4, col.hex);
      drawGemFast(ctx, b.x + b.w / 2, b.y + b.h * 0.37, Math.min(9.5, b.w * 0.2), col, 1);
      const txt = col.code + ' ' + (rem === 0 ? '✓' : rem);
      const fs = fitFontSize(ctx, txt, b.w - 4, 12, '800');
      ctx.font = '800 ' + fs + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = rem === 0 ? '#3d7a52' : '#2c2038'; ctx.textAlign = 'center';
      ctx.fillText(txt, b.x + b.w / 2, b.y + b.h - 12);
    }
    ctx.restore();
  }
}

function drawProgressPillBar(ctx, x, y, w, h, frac, label, fillA, fillB) {
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(20,18,36,0.85)'; ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * (w - 4);
  if (fw > 1) {
    ctx.save();
    roundRectPath(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2); ctx.clip();
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, fillA || '#5ef0ff'); g.addColorStop(1, fillB || '#ffd54f');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
  // Solid dark pill behind label so text never conflicts with partial fill
  const tw = Math.min(w - 6, 54);
  roundRectPath(ctx, x + (w - tw) / 2, y + (h - 16) / 2, tw, 16, 8);
  ctx.fillStyle = 'rgba(20,18,36,0.92)'; ctx.fill();
  ctx.font = '800 10px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#fff5dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 0.5);
}

function drawPlayTopHUD(ctx, L) {
  const hb = L.topBanner;
  const a = art();
  if (L.portrait) {
    if (L.hudCard) {
      roundRectPath(ctx, L.hudCard.x, L.hudCard.y, L.hudCard.w, L.hudCard.h, 12);
      ctx.fillStyle = 'rgba(24,22,44,0.92)'; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(246,200,145,0.38)'; ctx.stroke();
    }
    if (L.coinPill) {
      const cp = L.coinPill;
      roundRectPath(ctx, cp.x, cp.y, cp.w, cp.h, 12);
      ctx.fillStyle = 'rgba(28,22,48,0.92)'; ctx.fill();
      ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(255,214,120,0.45)'; ctx.stroke();
      drawCoinIcon(ctx, cp.x + 17, cp.y + 22, 9);
      ctx.font = '800 ' + fitFontSize(ctx, String(G.coins), 42, 13, '800') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#ffe08a'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(String(G.coins), cp.x + 29, cp.y + 22);
      drawStarShape(ctx, cp.x + cp.w * 0.64, cp.y + 22, 8.5, '#ffd54f', '#8a5a12');
      ctx.fillStyle = '#fff3d1';
      ctx.font = '800 12px "Trebuchet MS", Arial, sans-serif';
      ctx.fillText(String(totalStars()), cp.x + cp.w * 0.64 + 12, cp.y + 22);
    }
  } else {
    const textEnd = L.hudText ? (L.hudText.x + L.hudText.w) : (L.safeX + 220);
    roundRectPath(ctx, hb.x, hb.y, (textEnd - hb.x) + 8, hb.h, 13);
    ctx.fillStyle = 'rgba(24,22,44,0.88)'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(246,200,145,0.4)'; ctx.stroke();
  }

  if (G.mode === 'rush') {
    const cust = CUSTOMERS[G.artIdx % CUSTOMERS.length];
    if (L.portrait) {
      drawCustomerAvatar(ctx, L.safeX + 24, L.hudText.y + 11, 12, G.artIdx);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const titleStr = G.phase === 'reveal' ? a.name : ('Order ' + Math.min(12, G.level) + '/12 · ' + a.shortName);
      ctx.font = '800 ' + fitFontSize(ctx, titleStr, L.hudText.w - 36, 13, '800') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#fff1d6';
      ctx.fillText(titleStr, L.hudText.x + 38, L.hudText.y + 11);
      drawProgressPillBar(ctx, L.progressBar.x, L.progressBar.y, L.progressBar.w * 0.62, L.progressBar.h, G.placedCount / Math.max(1, G.totalCells), Math.round(G.placedCount / Math.max(1, G.totalCells) * 100) + '%');
      ctx.font = '800 ' + fitFontSize(ctx, Math.floor(G.levelTime) + 's · ' + Math.round(accuracyNow()) + '%', L.progressBar.w * 0.36 - 12, 11, '800') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#8ef2ff'; ctx.textAlign = 'left';
      ctx.fillText(Math.floor(G.levelTime) + 's · ' + Math.round(accuracyNow()) + '%', L.progressBar.x + L.progressBar.w * 0.62 + 8, L.progressBar.y + 7);
    } else {
      const tx = L.hudText.x;
      drawCustomerAvatar(ctx, tx + 23, hb.y + 25, 19, G.artIdx);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const line1 = G.phase === 'reveal' ? ('Order #' + G.level + ' Complete · ' + a.name) : ('Order #' + G.level + ' · ' + cust.name + ' — "' + cust.line + '"');
      const avail1 = L.hudText.w - 54;
      ctx.font = '700 ' + fitFontSize(ctx, line1, avail1, 13, '700') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#ffedd2'; ctx.fillText(line1, tx + 50, hb.y + 16);
      const bw = Math.min(170, (avail1 - 12) * 0.42);
      ctx.font = '700 11px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#ffd97a';
      ctx.fillText('Orders ' + completedCount() + '/12', tx + 50, hb.y + 35);
      drawMiniBar(ctx, tx + 124, hb.y + 30, bw, 9, completedCount() / 12, '#ff8fb8', '#ffd54f');
      const pct = Math.round(G.placedCount / Math.max(1, G.totalCells) * 100);
      const px2 = tx + 134 + bw;
      drawMiniBar(ctx, px2, hb.y + 30, bw, 9, G.placedCount / Math.max(1, G.totalCells), '#4ef2d0', '#5bc8ff');
      drawSolidPill(ctx, px2 + bw + 28, hb.y + 34, pct + '%', 'rgba(18,16,34,0.95)', '#8ef2ff', 'rgba(94,240,255,0.5)', 11, 7, 18);
    }
  } else {
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const zx = L.hudText.x;
    if (L.portrait) {
      const t1 = 'Cozy Zen · ' + a.shortName;
      ctx.font = '800 ' + fitFontSize(ctx, t1, L.hudText.w, 13, '800') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#ffe7b8'; ctx.fillText(t1, zx, L.hudText.y + 11);
      drawProgressPillBar(ctx, L.progressBar.x, L.progressBar.y, L.progressBar.w * 0.62, L.progressBar.h, G.placedCount / Math.max(1, G.totalCells), Math.round(G.placedCount / Math.max(1, G.totalCells) * 100) + '%');
      ctx.font = '700 11px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#b8f5e0';
      ctx.fillText('No timer · relax', L.progressBar.x + L.progressBar.w * 0.62 + 10, L.progressBar.y + 7);
    } else {
      const t1 = G.phase === 'reveal' ? ('Cozy Zen · ' + a.name + ' — Complete!') : ('Cozy Zen · ' + a.name + ' — no timer, pure sparkle');
      ctx.font = '700 ' + fitFontSize(ctx, t1, L.hudText.w - 24, 14, '700') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#ffe7b8'; ctx.fillText(t1, zx + 14, hb.y + 17);
      const pct = Math.round(G.placedCount / Math.max(1, G.totalCells) * 100);
      ctx.font = '700 11px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#8ef2ff';
      ctx.fillText('Artwork progress', zx + 14, hb.y + 36);
      drawMiniBar(ctx, zx + 108, hb.y + 31, 170, 9, G.placedCount / Math.max(1, G.totalCells), '#4ef2d0', '#ffd54f');
      drawSolidPill(ctx, zx + 310, hb.y + 35, pct + '%', 'rgba(18,16,34,0.95)', '#8ef2ff', 'rgba(94,240,255,0.5)', 11, 7, 18);
    }
  }

  for (const b of G.buttons) if (b.icon) drawButton(ctx, b);
}

function drawMiniBar(ctx, x, y, w, h, frac, cA, cB) {
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
  const fw = clamp(frac, 0, 1) * (w - 2);
  if (fw > 1) {
    ctx.save();
    roundRectPath(ctx, x + 1, y + 1, fw, h - 2, (h - 2) / 2); ctx.clip();
    const g = ctx.createLinearGradient(x, y, x + w, y); g.addColorStop(0, cA); g.addColorStop(1, cB);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.restore();
  }
}

function drawSidePanels(ctx, L) {
  const a = art();
  const isRev = G.phase === 'reveal';
  if (L.leftPanel) {
    const p = L.leftPanel;
    roundRectPath(ctx, p.x, p.y, p.w, p.h, 14);
    ctx.fillStyle = 'rgba(28,24,48,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(246,200,145,0.38)'; ctx.lineWidth = 1.3; ctx.stroke();
    const cx = p.x + p.w / 2;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const hdr = isRev ? 'MASTERPIECE' : 'TARGET ART';
    ctx.font = '800 ' + fitFontSize(ctx, hdr, p.w - 14, 11, '800') + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = '#ffd978'; ctx.fillText(hdr, cx, p.y + 18);

    const miniS = Math.min(p.w * 0.66, p.h * (isRev ? 0.34 : 0.36));
    const mY = p.y + 32 + miniS / 2;
    roundRectPath(ctx, cx - miniS / 2 - 5, mY - miniS / 2 - 5, miniS + 10, miniS + 10, 6);
    ctx.fillStyle = '#d6a257'; ctx.fill();
    drawMiniMosaic(ctx, a, cx - miniS / 2, mY - miniS / 2, miniS, { bg: '#fff4e4' });

    let ty = mY + miniS / 2 + 20;
    const nameFS = fitFontSize(ctx, a.shortName, p.w - 14, 14, '800');
    ctx.font = '800 ' + nameFS + 'px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#fff3de';
    ctx.fillText(a.shortName, cx, ty); ty += 24;

    if (isRev) {
      ctx.font = '700 12px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#8ef2c4';
      ctx.fillText(G.totalCells + ' gems placed', cx, ty); ty += 22;
      ctx.fillStyle = '#ffe08a';
      ctx.fillText('Time ' + Math.floor(G.levelTime) + 's', cx, ty); ty += 24;
      drawSolidPill(ctx, cx, ty + 4, 'FRAMED!', 'rgba(90,58,20,0.95)', '#ffe08a', '#ffd54f', 11, 12, 24);
    } else {
      ctx.font = '700 12px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#b8e8f2';
      ctx.fillText('Time ' + Math.floor(G.levelTime) + 's / ' + G.parTime + 's', cx, ty); ty += 21;
      ctx.fillStyle = accuracyNow() >= 95 ? '#8ef2c4' : '#ffb88c';
      ctx.fillText('Accuracy ' + Math.round(accuracyNow()) + '%', cx, ty); ty += 24;

      const selCol = a.colors[G.selectedColor];
      drawGemFast(ctx, cx - 32, ty, 10, selCol, 1);
      ctx.textAlign = 'left';
      ctx.font = '800 ' + fitFontSize(ctx, 'Gem ' + selCol.code, p.w - 62, 12, '800') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#ffe9bd'; ctx.fillText('Gem ' + selCol.code, cx - 17, ty);
    }
  }

  if (L.rightPanel) {
    const p = L.rightPanel, cx = p.x + p.w / 2;
    roundRectPath(ctx, p.x, p.y, p.w, p.h, 14);
    ctx.fillStyle = 'rgba(28,24,48,0.88)'; ctx.fill();
    ctx.strokeStyle = 'rgba(246,200,145,0.38)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '800 ' + fitFontSize(ctx, isRev ? 'STUDIO STREAK' : (G.mode === 'cozy' ? 'COZY ZEN' : 'COMBO STREAK'), p.w - 12, 11, '800') + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = '#8ef2ff';
    ctx.fillText(isRev ? 'STUDIO STREAK' : (G.mode === 'cozy' ? 'COZY ZEN' : 'COMBO STREAK'), cx, p.y + 18);

    ctx.font = '900 ' + Math.round(Math.min(32, p.w * 0.26)) + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = G.combo >= 10 ? '#ffd54f' : '#fff2d6';
    ctx.fillText('x' + G.combo, cx, p.y + 48);
    ctx.font = '700 11px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#cbbbe0';
    ctx.fillText('Best x' + G.maxCombo, cx, p.y + 73);

    drawCoinIcon(ctx, cx - 32, p.y + 104, 9);
    ctx.textAlign = 'left'; ctx.font = '800 ' + fitFontSize(ctx, String(G.coins), p.w - 70, 14, '800') + 'px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#ffe08a';
    ctx.fillText(String(G.coins), cx - 18, p.y + 104);

    drawStarShape(ctx, cx - 30, p.y + 130, 8.5, '#ffd54f', '#7a4c10');
    ctx.font = '700 ' + fitFontSize(ctx, totalStars() + ' stars', p.w - 60, 12, '700') + 'px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#fff2d0';
    ctx.fillText(totalStars() + ' stars', cx - 16, p.y + 130);

    let ly = p.y + 162;
    const luckyLeft = G.lucky.filter((v, i) => v && !G.placed[i]).length;
    ctx.textAlign = 'center';
    ctx.font = '700 ' + fitFontSize(ctx, isRev ? 'Lucky Drills hit!' : ('Lucky Drills: ' + luckyLeft), p.w - 14, 11, '700') + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = '#ff9ec8'; ctx.fillText(isRev ? 'Lucky Drills hit!' : ('Lucky Drills: ' + luckyLeft), cx, ly); ly += 23;

    ctx.font = '700 ' + fitFontSize(ctx, G.multiActive && G.multiUnlocked ? 'Multiplacer x5' : 'Diamond Pen', p.w - 14, 12, '700') + 'px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = G.multiActive ? '#5ef0ff' : '#ffe6b8';
    ctx.fillText(G.multiActive && G.multiUnlocked ? 'Multiplacer x5' : 'Diamond Pen', cx, ly);

    if ((G.mode === 'cozy' || isRev) && p.h > 270) {
      ctx.font = '700 ' + fitFontSize(ctx, isRev ? 'Album updated' : 'No streak penalty', p.w - 14, 11, '700') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#b8f5d8'; ctx.fillText(isRev ? 'Album updated' : 'No streak penalty', cx, ly + 26);
    }
  }
}

// ---------------- Reveal Celebration ----------------
function drawRevealStrip(ctx, L) {
  const strip = L.revealStripRect;
  if (strip) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
    roundRectPath(ctx, strip.x, strip.y, strip.w, strip.h, 16);
    ctx.fillStyle = 'rgba(24,20,42,0.94)'; ctx.fill();
    ctx.restore();
    roundRectPath(ctx, strip.x, strip.y, strip.w, strip.h, 16);
    ctx.lineWidth = 1.8; ctx.strokeStyle = 'rgba(255,213,79,0.65)'; ctx.stroke();

    const starsCy = strip.y + strip.h / 2 + 1;
    L.revealStarsY = starsCy;
    const starR = Math.min(18, strip.h * 0.36);
    const gapX = starR * 2.9;
    for (let i = 0; i < 3; i++) {
      const sx = L.W / 2 + (i - 1) * gapX;
      let sc = 1;
      const popT = [0.42, 0.78, 1.14][i];
      if (i < G.starsEarned) {
        if (i < G.starsPopped) sc = G.revealT - popT < 0.24 ? easeOutBack(Math.max(0.01, (G.revealT - popT) / 0.24)) : 1;
        else sc = 0.6;
      }
      ctx.save();
      if (i < G.starsPopped && i < G.starsEarned) {
        ctx.shadowColor = '#ffd54f'; ctx.shadowBlur = 20;
      }
      drawStarShape(ctx, sx, starsCy, starR * sc, (i < G.starsPopped && i < G.starsEarned) ? '#ffd54f' : 'rgba(110,98,128,0.42)', i < G.starsPopped && i < G.starsEarned ? '#8a5410' : 'rgba(70,55,90,0.6)');
      ctx.restore();
    }
  }

  // 3 stat badges row below stars above Next Art/Replay/Album
  const st = L.statsStrip || { y: (L.revealBarY || VH - 80) - 42, h: 28 };
  const texts = [
    { t: 'Accuracy ' + Math.round(G.accuracy) + '%', bg: G.accuracy >= 95 ? 'rgba(20,92,70,0.96)' : 'rgba(92,52,32,0.96)', fg: '#b8ffe0' },
    { t: 'Coins +' + G.lastEarnedCoins, bg: 'rgba(56,38,18,0.96)', fg: '#ffe08a' },
    { t: G.mode === 'cozy' ? aShort() + ' Framed' : (G.artIdx < 11 ? 'Order #' + Math.min(12, G.artIdx + 2) + ' Unlocked!' : 'All 12 Unlocked!'), bg: 'rgba(30,34,68,0.96)', fg: '#9ef0ff' }
  ];
  function aShort() { return art().shortName; }
  const totalPillW = Math.min(L.safeW - 24, 720);
  const gap = L.portrait ? 6 : 10;
  const eachW = (totalPillW - 2 * gap) / 3;
  const startX = L.W / 2 - totalPillW / 2 + eachW / 2;
  for (let i = 0; i < 3; i++) {
    drawPillFixedWidth(ctx, startX + i * (eachW + gap), st.y + st.h / 2, eachW, st.h, texts[i].t, texts[i].bg, texts[i].fg, 'rgba(255,220,150,0.5)');
  }

  for (const b of G.buttons) if (b.id === 'nextArt' || b.id === 'replayBtn' || b.id === 'albumBtn') drawButton(ctx, b);
}

function drawFrameRibbons(ctx, L, artSize) {
  const b = L.revBoard || L.board;
  const cx = b.x + b.size / 2, ft = 14;
  // Top gold ribbon COMPLETE! on top rail (spans slightly above onto cream mat, never HUD)
  const pw = Math.min(158, artSize * 0.5), ph = 22;
  const py = b.y - ft / 2 - ph / 2;
  ctx.save();
  // Ribbon tails
  ctx.fillStyle = '#b87d18';
  ctx.beginPath();
  ctx.moveTo(cx - pw / 2 - 10, py + 4); ctx.lineTo(cx - pw / 2 + 4, py + 4); ctx.lineTo(cx - pw / 2 + 4, py + ph - 2);
  ctx.lineTo(cx - pw / 2 - 10, py + ph - 2); ctx.lineTo(cx - pw / 2 - 4, py + ph / 2); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx + pw / 2 + 10, py + 4); ctx.lineTo(cx + pw / 2 - 4, py + 4); ctx.lineTo(cx + pw / 2 - 4, py + ph - 2);
  ctx.lineTo(cx + pw / 2 + 10, py + ph - 2); ctx.lineTo(cx + pw / 2 + 4, py + ph / 2); ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'rgba(40,20,5,0.4)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
  roundRectPath(ctx, cx - pw / 2, py, pw, ph, 6);
  const g = ctx.createLinearGradient(0, py, 0, py + ph);
  g.addColorStop(0, '#fff0a6'); g.addColorStop(0.5, '#ffd24f'); g.addColorStop(1, '#eaa824');
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  roundRectPath(ctx, cx - pw / 2, py, pw, ph, 6);
  ctx.lineWidth = 1.4; ctx.strokeStyle = '#8a5810'; ctx.stroke();
  ctx.font = '900 ' + fitFontSize(ctx, 'COMPLETE!', pw - 18, 13, '900') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#3a1e10'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('COMPLETE!', cx, py + ph / 2 + 0.5);

  // Bottom nameplate with artwork name on bottom rail
  const nw = Math.min(230, artSize * 0.74), nh = 22;
  const ny = b.y + b.size + ft / 2 - nh / 2;
  roundRectPath(ctx, cx - nw / 2, ny, nw, nh, 7);
  ctx.fillStyle = '#2d1b26'; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = '#f2c765'; ctx.stroke();
  ctx.font = '800 ' + fitFontSize(ctx, art().name, nw - 16, 12, '800') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#ffe8a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(art().name, cx, ny + nh / 2 + 0.5);
}

function drawGemGuideCard(ctx, L) {
  const g = L.gemGuideRect;
  if (!g || G.phase === 'reveal') return;
  const a = art();
  const col = a.colors[G.selectedColor];
  const rem = G.remByColor[G.selectedColor] || 0;
  ctx.save();
  roundRectPath(ctx, g.x, g.y, g.w, g.h, 14);
  ctx.fillStyle = 'rgba(24,22,44,0.86)'; ctx.fill();
  ctx.lineWidth = 1.3; ctx.strokeStyle = 'rgba(246,200,145,0.34)'; ctx.stroke();

  drawGemFast(ctx, g.x + 34, g.y + g.h / 2, 19, col, 1);
  const tx = g.x + 64, tw = g.w - 74;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const t1 = 'Gem ' + col.code + ' · ' + col.name;
  ctx.font = '800 ' + fitFontSize(ctx, t1, tw - 64, 14, '800') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#fff1d6';
  ctx.fillText(t1, tx, g.y + 21);
  drawSymbolMark(ctx, G.selectedColor, g.x + g.w - 22, g.y + 21, 8, col.hex);
  // Bright color swatch dot beside symbol so symbol stands out
  ctx.font = '700 ' + fitFontSize(ctx, rem + ' cells remaining · ' + (G.multiActive ? 'Multiplacer x5' : 'Diamond Pen'), tw, 12, '700') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#8ef2ff';
  ctx.fillText(rem + ' cells remaining · ' + (G.multiActive ? 'Multiplacer x5' : 'Diamond Pen'), tx, g.y + 45);
  const tip = G.mode === 'cozy' ? 'Cozy Zen: relax & sparkle, no streak penalty' : 'Keys 1-7 pick color · Space next color · R restart';
  ctx.font = '600 ' + fitFontSize(ctx, tip, tw, 11, '600') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#d8cbe8';
  ctx.fillText(tip, tx, g.y + 69);
  ctx.restore();
}

function drawPillFixedWidth(ctx, cx, cy, w, h, text, bg, fg, border) {
  ctx.save();
  roundRectPath(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = bg; ctx.fill();
  if (border) { ctx.lineWidth = 1.3; ctx.strokeStyle = border; ctx.stroke(); }
  const fs = fitFontSize(ctx, text, w - 12, 12, '800');
  ctx.font = '800 ' + fs + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

// ---------------- Gallery / Album Screen ----------------
function renderGallery(ctx) {
  const L = G.layout;
  ctx.fillStyle = 'rgba(14,14,30,0.62)'; ctx.fillRect(0, 0, VW, VH);
  roundRectPath(ctx, L.safeX + 6, 6, L.safeW - 12, L.portrait ? 80 : 56, 16);
  ctx.fillStyle = 'rgba(30,24,52,0.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(246,200,145,0.45)'; ctx.lineWidth = 1.4; ctx.stroke();

  const title = G.galleryMode === 'zen' ? 'Choose a Cozy Zen Artwork' : 'Gem Gallery';
  if (L.portrait) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tfs = fitFontSize(ctx, title, L.safeW - 36, 18, '800');
    ctx.font = '800 ' + tfs + 'px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#ffe08a';
    ctx.fillText(title, VW / 2, 70);
  } else {
    const sub = unlockedCount() + ' / 12 unlocked · tap a slot to play';
    ctx.font = '700 12px "Trebuchet MS", Arial, sans-serif';
    const subMaxW = Math.min(290, L.safeW * 0.34);
    const subFS = fitFontSize(ctx, sub, subMaxW, 12, '700');
    ctx.font = '700 ' + subFS + 'px "Trebuchet MS", Arial, sans-serif';
    const subW = ctx.measureText(sub).width;
    const subRight = (L.galleryIconsLeft || (L.safeX + L.safeW - 120)) - 24;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#b8e8f2';
    ctx.fillText(sub, subRight, 35);
    const tx = L.safeX + 120;
    const titleMaxW = Math.max(90, subRight - subW - 18 - tx);
    const tfs = fitFontSize(ctx, title, titleMaxW, 21, '800');
    ctx.font = '800 ' + tfs + 'px "Trebuchet MS", Arial, sans-serif'; ctx.fillStyle = '#ffe08a';
    ctx.textAlign = 'left';
    ctx.fillText(title, tx, 35);
  }

  for (let i = 0; i < 12; i++) {
    const rect = L.slotRects[i];
    const artItem = ARTWORKS[i];
    const unlocked = G.unlocked[i];
    const sel = G.gallerySelected === i;
    const x = rect.x, y = rect.y, w = rect.w, h = rect.h;
    ctx.save();
    roundRectPath(ctx, x, y, w, h, 12);
    ctx.fillStyle = unlocked ? 'rgba(40,32,66,0.96)' : 'rgba(24,22,40,0.86)'; ctx.fill();
    ctx.lineWidth = sel ? 3 : 1.4;
    ctx.strokeStyle = sel ? '#5ef0ff' : (unlocked ? 'rgba(246,200,145,0.5)' : 'rgba(130,120,160,0.28)');
    ctx.stroke();

    const mosaicS = Math.min(w - 20, h - 52);
    const mx = x + (w - mosaicS) / 2, my = y + 8;
    if (unlocked) {
      drawMosaicFramed(ctx, artItem, x + w / 2, my + mosaicS / 2, mosaicS * 0.84, 0, 'plain');
      const st = G.starsMap[i] || 0;
      for (let s = 0; s < 3; s++) {
        drawStarShape(ctx, x + w / 2 + (s - 1) * 16, my + mosaicS + 10, 6.2, s < st ? '#ffd54f' : 'rgba(130,120,150,0.4)', s < st ? '#7a4c10' : null);
      }
      ctx.font = '700 ' + fitFontSize(ctx, artItem.shortName, w - 10, 11, '700') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff1d6';
      ctx.fillText(artItem.shortName, x + w / 2, y + h - 11);
    } else {
      drawMiniMosaic(ctx, artItem, mx, my, mosaicS - 6, { silhouette: true, bg: 'rgba(255,245,230,0.04)' });
      ctx.font = '800 ' + fitFontSize(ctx, 'Lv. ' + (i + 1), w - 12, 12, '800') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#b8accf'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Lv. ' + (i + 1), x + w / 2, y + h - 13);
    }
    ctx.restore();
  }

  for (const b of G.buttons) drawButton(ctx, b);
}

// ---------------- Pause Overlay ----------------
function drawPauseOverlay(ctx, L) {
  ctx.fillStyle = 'rgba(12,10,26,0.70)';
  ctx.fillRect(0, 0, VW, VH);
  const safeW = L.safeW;
  const cw = Math.min(safeW - 40, 470), ch = 200;
  const cx = L.safeX + safeW / 2, cy = VH / 2;
  roundRectPath(ctx, cx - cw / 2, cy - ch / 2 - 10, cw, ch, 20);
  ctx.fillStyle = '#262040'; ctx.fill();
  ctx.lineWidth = 2.2; ctx.strokeStyle = '#ffd978'; ctx.stroke();

  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const msg = G.blurPaused ? 'Paused — Tap to Continue' : 'Paused';
  ctx.font = '900 ' + fitFontSize(ctx, msg, cw - 28, 25, '900') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#ffe59a';
  ctx.fillText(msg, cx, cy - 48);
  const sub = 'Audio muted · tap or press Space to resume';
  ctx.font = '700 ' + fitFontSize(ctx, sub, cw - 28, 13, '700') + 'px "Trebuchet MS", Arial, sans-serif';
  ctx.fillStyle = '#c8f0ff';
  ctx.fillText(sub, cx, cy - 18);

  for (const b of G.buttons) drawButton(ctx, b);
}

// ---------------- Main Render Entry ----------------
function render() {
  computeLayout();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, VW, VH);
  ctx.drawImage(buildDeskCache(), 0, 0, VW, VH);
  drawDeskDecor(ctx, G.layout);

  const L = G.layout;
  if (G.screen === 'menu') {
    renderMenu(ctx);
    if (G.blurPaused) drawPauseOverlay(ctx, L);
    return;
  }
  if (G.screen === 'gallery') {
    renderGallery(ctx);
    drawParticlesAndFloaters(ctx, L);
    if (G.blurPaused || G.userPaused) drawPauseOverlay(ctx, L);
    return;
  }

  // Play screen
  if (G.phase === 'reveal') {
    const rf = L.revFrame || L.frame;
    const b = L.revBoard || L.board;
    // Warm cream light-pad mat slab behind the golden frame
    const matBoard = { x: rf.x + 12, y: rf.y + 12, size: rf.w - 24 };
    drawLightPad(ctx, rf, matBoard);
    // Cream inner art mat & golden wooden frame (never solid gold over canvas)
    ctx.save();
    roundRectPath(ctx, b.x - 6, b.y - 6, b.size + 12, b.size + 12, 4);
    ctx.fillStyle = '#fff4e4'; ctx.fill();
    ctx.restore();
    drawGoldenWoodFrame(ctx, b.x + b.size / 2, b.y + b.size / 2, b.size, 14);
    ctx.fillStyle = '#fff4e4'; ctx.fillRect(b.x - 1, b.y - 1, b.size + 2, b.size + 2);
    drawBoardCells(ctx, L, G.board, G.placed, { shineT: G.revealT < 3.2 ? (G.revealT * 0.38) : (G.revealT % 4.5) * 0.35, noLucky: true });
    drawFrameRibbons(ctx, L, b.size);
  } else {
    drawLightPad(ctx, L.frame, L.board);
    drawBoardCells(ctx, L, G.board, G.placed, {});
  }

  drawSidePanels(ctx, L);
  drawPlayTopHUD(ctx, L);
  drawPaletteTrays(ctx, L);

  // Stylus pen below particles so sparkles sparkle on top of nib? Draw pen above board, particles over gems
  drawStylusPen(ctx, L);
  drawParticlesAndFloaters(ctx, L);

  // Badges, action buttons & reveal strip drawn AFTER particles
  drawGemGuideCard(ctx, L);
  for (const b of G.buttons) {
    if (b.trayIdx !== undefined) continue;
    if (b.icon) continue; // icons already drawn in top HUD
    if (b.id === 'nextArt' || b.id === 'replayBtn' || b.id === 'albumBtn') continue; // drawn in reveal strip
    drawButton(ctx, b);
  }
  if (G.phase === 'reveal') drawRevealStrip(ctx, L);
  else if (G.mode !== 'cozy' && L.tipStripY) {
    // Subtle non-interactive hint under action bar (only if fits well above bottom)
    if (L.tipStripY + 20 < VH - 10 && !L.portrait) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tip = 'Tip: hold and swipe across glowing cells for pentatonic streak chimes · Space picks next color';
      ctx.font = '700 ' + fitFontSize(ctx, tip, L.safeW - 40, 12, '700') + 'px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = 'rgba(255,232,200,0.78)';
      ctx.fillText(tip, L.safeX + L.safeW / 2, L.tipStripY + 6);
    }
  }

  // Toasts on very top in dark pill away from top banner
  if (G.toastTimer > 0 && G.toast) {
    const ty = L.toastY || (VH - 120);
    drawSolidPill(ctx, L.portrait ? VW / 2 : (L.safeX + L.safeW / 2), ty, G.toast, 'rgba(16,14,32,0.96)', '#fff2cc', '#5ef0ff', 12, 14, 24);
  }

  if (G.blurPaused || G.userPaused) drawPauseOverlay(ctx, L);
}

// ---------------- Test & Capture API ----------------
window.__game = {
  state() {
    const L = computeLayout();
    const mute = G.blurPaused || G.userPaused || G.gmPaused || G.adPauseCount > 0 || (typeof document !== 'undefined' && document.hidden);
    const mg = (G.musicOn && !mute) ? 0.22 : 0, sg = (G.sfxOn && !mute) ? 0.5 : 0;
    const b = L.board;
    const remByColor = G.remByColor.slice(0, art().colors.length);
    return {
      title: GAME_TITLE, screen: G.screen, menuMode: G.menuMode, mode: G.mode,
      level: G.level, artIdx: G.artIdx, artName: art().name, artworkCount: ARTWORKS.length, ordersCount: 12,
      phase: G.phase, revealT: G.revealT,
      buttons: G.buttons.map((bb) => ({ id: bb.id, label: bb.label, subLabel: bb.subLabel || '', x: bb.x, y: bb.y, w: bb.w, h: bb.h, selected: !!bb.selected, disabled: !!bb.disabled })),
      gridN: GRID_N,
      placedCount: G.placedCount, totalCells: G.totalCells, remainingCount: G.remTotal,
      progress: G.totalCells ? G.placedCount / G.totalCells : 0,
      progressPct: G.totalCells ? (G.placedCount / G.totalCells) * 100 : 0,
      selectedColor: G.selectedColor, remainingByColor: remByColor,
      colorCodes: art().colors.map((c) => c.code),
      colorCount: art().colors.length,
      attempts: G.attempts, validPlacements: G.validPlacements, accuracy: accuracyNow(),
      combo: G.combo, maxCombo: G.maxCombo,
      levelTime: G.levelTime, parTime: G.parTime,
      starsEarned: G.starsEarned, starsPopped: G.starsPopped,
      lastBaseCoins: G.lastBaseCoins, lastBonusCoins: G.runBonusCoins, lastEarnedCoins: G.lastEarnedCoins,
      coins: G.coins, starsMap: G.starsMap.slice(), totalStars: totalStars(),
      completed: G.completed.slice(), completedCount: completedCount(),
      unlocked: G.unlocked.slice(), unlockedCount: unlockedCount(),
      multiUnlocked: G.multiUnlocked, multiActive: G.multiActive,
      rewardCount: G.rewardCount, autoDotActive: !!G.autoDot,
      musicOn: G.musicOn, sfxOn: G.sfxOn, audioMuted: mute, audioGains: { music: mg, sfx: sg }, audioUnlocked: AudioEng.isUnlocked(), actualAudioGains: AudioEng.gains(),
      userPaused: G.userPaused, blurPaused: G.blurPaused, adPaused: G.adPauseCount > 0, adPauseCount: G.adPauseCount, gmPaused: G.gmPaused,
      albumOpen: G.screen === 'gallery', galleryMode: G.galleryMode, gallerySelected: G.gallerySelected,
      frozen: isFrozen(), elapsed: G.elapsed, levelElapsed: G.levelTime, time: G.time,
      particles: G.particles.length, toast: G.toastTimer > 0 ? G.toast : '', lastToast: G.lastToast, toastY: L.toastY || 0,
      wiggle: G.wiggle, queueLength: G.queue.length,
      boardRect: b && b.size ? { x: b.x, y: b.y, w: b.size, h: b.size, size: b.size, cell: b.cell } : { x: 0, y: 0, w: 0, h: 0, size: 0, cell: 0 },
      frameRect: L.frame || null, traysRect: L.traysRect || null, topBanner: L.topBanner || null,
      lowestControlBottom: L.lowestControlBottom || 0,
      safeZone: { x: L.safeX, y: 0, w: L.safeW, h: L.H },
      bridgeMode: (window.GameBridge && window.GameBridge.mode) || 'none',
      layout: { portrait: L.portrait },
      callout: G.callout ? { text: G.callout.text, life: G.callout.life } : null,
      gemGuideRect: L.gemGuideRect || null, revealStripRect: L.revealStripRect || null, statsStrip: L.statsStrip || null, heroCardRect: L.heroCardRect || null,
      leftPanel: L.leftPanel || null, rightPanel: L.rightPanel || null
    };
  },
  tapButton(id) { computeLayout(); handleButton(id); computeLayout(); render(); return true; },
  startForCapture(level, mode, artIdxOverride) { startLevel(level || 1, mode || 'rush', artIdxOverride); render(); },
  selectColor(ci) { if (ci >= 0 && ci < art().colors.length) { G.selectedColor = ci; render(); } return G.selectedColor; },
  cellCss(r, c) {
    computeLayout();
    const b = G.layout.board;
    return { x: b.x + (c + 0.5) * b.cell, y: b.y + (r + 0.5) * b.cell };
  },
  unplacedCells(ci) {
    computeLayout();
    const out = [];
    const targetC = ci === undefined ? G.selectedColor : ci;
    for (let i = 0; i < CELL_COUNT; i++) {
      if (!G.placed[i] && G.board[i] === targetC && G.board[i] >= 0) {
        const r = Math.floor(i / GRID_N), c = i % GRID_N;
        out.push({ r, c, idx: i, x: G.layout.board.x + (c + 0.5) * G.layout.board.cell, y: G.layout.board.y + (r + 0.5) * G.layout.board.cell });
      }
    }
    return out;
  },
  dotCell(r, c) {
    const idx = r * GRID_N + c;
    if (!Number.isInteger(idx) || idx < 0 || idx >= CELL_COUNT || G.placed[idx] || G.board[idx] === undefined || G.board[idx] < 0) return false;
    G.selectedColor = G.board[idx];
    const ok = placeOne(idx, 'pen');
    G.placedAt[idx] = G.time - 0.4;
    if (ok && G.phase !== 'reveal') G.placeCooldown = 0;
    computeLayout(); render();
    return ok;
  },
  placeColorBatch(ci, n) {
    let done = 0;
    for (let i = 0; i < CELL_COUNT && done < n; i++) {
      if (!G.placed[i] && G.board[i] === ci && G.board[i] >= 0) { G.selectedColor = ci; if (placeOne(i, 'pen')) done++; }
    }
    computeLayout(); render();
    return done;
  },
  fillRatio(ratio) {
    const want = Math.round(clamp(ratio, 0, 1) * G.totalCells);
    const before = G.placed.slice();
    let guard = 0;
    while (G.placedCount < want && G.phase === 'dotting' && guard < 40) {
      const col = G.remByColor[G.selectedColor] > 0 ? G.selectedColor : nextIncompleteColor(G.selectedColor);
      G.selectedColor = col;
      const got = window.__game.placeColorBatch(col, Math.min(G.remByColor[col], Math.max(1, want - G.placedCount)));
      guard++;
      if (got === 0) break;
    }
    const newly = [];
    for (let i = 0; i < CELL_COUNT; i++) if (G.placed[i] && !before[i]) newly.push(i);
    newly.forEach((idx, k) => { G.placedAt[idx] = k >= newly.length - 5 ? (G.time - 0.02) : (G.time - 0.5); });
    // Ensure particles & last placed timestamp active for fresh visual state
    computeLayout(); render();
    return G.placedCount;
  },
  grantStars(n) {
    let rem = Math.max(0, Math.round(n));
    for (let i = 0; i < 12 && rem > 0; i++) {
      const cur = G.starsMap[i] || 0, add = Math.min(3 - cur, rem);
      G.starsMap[i] = cur + add; rem -= add;
    }
    if (totalStars() >= 12) G.multiUnlocked = true;
    saveLocal(); render();
    return totalStars();
  },
  unlockMultiplacer() { G.multiUnlocked = true; render(); },
  grantAutoDotReward() { const r = applyAutoDotReward(); computeLayout(); render(); return r; },
  forceReveal(stars) {
    for (let i = 0; i < CELL_COUNT; i++) { G.placed[i] = G.board[i] >= 0; G.placedAt[i] = G.time - 1; }
    G.placedCount = G.totalCells; G.remTotal = 0; G.remByColor = G.remByColor.map(() => 0);
    G.accuracy = stars === 3 ? 100 : (stars === 2 ? 96 : 80);
    G.levelTime = stars === 3 ? G.parTime * 0.5 : (stars === 2 ? G.parTime * 1.4 : G.parTime * 1.3);
    G.attempts = 100; G.validPlacements = Math.round(G.accuracy);
    G.phase = 'dotting';
    triggerComplete();
    computeLayout(); render();
  },
  resetSave() {
    G.coins = 0; G.starsMap = new Array(12).fill(0); G.unlocked = defaultUnlocked(); G.completed = new Array(12).fill(false);
    G.highestOrder = 1; G.multiUnlocked = false; G.multiActive = false; G.rewardCount = 0;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    render();
  },
  setManualStep(b) { G.manualStep = !!b; },
  step(dt) { window.__game.stepSeconds(dt); },
  stepSeconds(dt) {
    let rem = Math.max(0, dt || 0);
    if (rem === 0) { stepLogic(0); computeLayout(); render(); return; }
    while (rem > 1e-6) { const h = Math.min(rem, 1 / 60); stepLogic(h); rem -= h; }
    computeLayout(); render();
  },
  renderNow() { computeLayout(); render(); },
  advanceCapture(dt) { stepLogic(dt); render(); return canvas.toDataURL('image/jpeg', 0.92); },
  boardInfo() { const b = G.layout ? G.layout.board : { cell: 20, x: 0, y: 0 }; return { matrix: G.board.slice(), placed: G.placed.slice(), lucky: G.lucky.slice(), cell: b.cell, bx: b.x, by: b.y }; },
  completeNow() { completeRemainingInstant(); computeLayout(); render(); return G.phase; },
  triggerBlur() { triggerBlurPause(); render(); },
  resume() { resumeFromPause(); computeLayout(); render(); }
};

loadLocal();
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

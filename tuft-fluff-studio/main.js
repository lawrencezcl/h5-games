/* Tuft & Fluff Studio — procedural yarn, tools & 12 original rug pattern art */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const GRID = 44;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  }

  function hexToRgb(hex) {
    const h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function shade(hex, amt) {
    const [r, g, b] = hexToRgb(hex);
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    const c = (v) => Math.round(clamp(v + (t - v) * p, 0, 255));
    return 'rgb(' + c(r) + ',' + c(g) + ',' + c(b) + ')';
  }
  function colorObj(name, hex) {
    return { name, hex, dark: shade(hex, -0.28), deeper: shade(hex, -0.45), light: shade(hex, 0.34), pale: shade(hex, 0.55) };
  }

  function fitFont(g, text, maxW, basePx, weight) {
    let px = basePx;
    while (px > 9) {
      g.font = (weight || 800) + ' ' + Math.round(px) + 'px "Trebuchet MS", "Segoe UI", Arial, sans-serif';
      if (g.measureText(text).width <= maxW) return px;
      px -= 1;
    }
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
    g.fillStyle = color || '#fff6c8';
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
    g.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
    g.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
    g.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
    g.fill();
    g.restore();
  }

  // ---------------- 12 Rug Designs ----------------
  const PAL = {
    cream: () => colorObj('Cream', '#fff3dc'),
    milk: () => colorObj('Milk White', '#fff9f2'),
    blush: () => colorObj('Blush', '#ffdbe8'),
    coral: () => colorObj('Coral', '#ef476f'),
    pink: () => colorObj('Pink', '#ff8fab'),
    rose: () => colorObj('Rose', '#fb6f92'),
    yellow: () => colorObj('Sunny', '#ffd166'),
    orange: () => colorObj('Tangerine', '#f78c3b'),
    mint: () => colorObj('Mint', '#2ec4b6'),
    leaf: () => colorObj('Leaf Green', '#52b788'),
    sky: () => colorObj('Sky Blue', '#56c8f5'),
    blue: () => colorObj('Ocean Blue', '#1d8cf0'),
    deepBlue: () => colorObj('Deep Blue', '#0077b6'),
    lavender: () => colorObj('Lavender', '#9b5de5'),
    plum: () => colorObj('Plum', '#5f3b6e'),
    navy: () => colorObj('Midnight', '#2e3066'),
    brown: () => colorObj('Cocoa', '#5a3636'),
    choc: () => colorObj('Caramel', '#c98d5f'),
    tan: () => colorObj('Biscuit', '#f1cfa0'),
    red: () => colorObj('Cherry Red', '#e63946'),
    gold: () => colorObj('Gold', '#ffc300'),
    aqua: () => colorObj('Aqua', '#9be7f5')
  };

  // Simple 3x5 bitmap font for 2027 ribbon
  const FONT3 = {
    '2': ['111', '001', '111', '100', '111'],
    '0': ['111', '101', '101', '101', '111'],
    '7': ['111', '001', '010', '010', '010']
  };
  function inDigits(str, x, y, x0, y0, cell) {
    // cell size in normalized units; x0,y0 top-left
    const wTotal = str.length * 4 - 1;
    const gx = Math.floor((x - x0) / cell), gy = Math.floor((y - y0) / cell);
    if (gx < 0 || gy < 0 || gx >= wTotal || gy >= 5) return false;
    const ci = Math.floor(gx / 4);
    if (gx % 4 === 3) return false;
    const ch = str[ci];
    return FONT3[ch] && FONT3[ch][gy][gx % 4] === '1';
  }

  function ellipse(x, y, cx, cy, rx, ry, rot) {
    const dx = x - cx, dy = y - cy;
    const a = rot || 0;
    const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a);
    return (u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1;
  }
  function heartVal(x, y, scale, cyOff) {
    const u = x * scale, v = -y * scale + (cyOff || 0.1);
    const q = u * u + v * v - 1;
    return q * q * q - u * u * v * v * v;
  }

  function starPoly(cx, cy, rOut, rIn, n, x, y, rotOff) {
    const dx = x - cx, dy = y - cy;
    if (dx * dx + dy * dy > rOut * rOut) return false;
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (rotOff === undefined ? -Math.PI / 2 : rotOff) + i * Math.PI / n;
      const r = i % 2 === 0 ? rOut : rIn;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  const DESIGNS = [
    {
      name: 'Cozy Heart', sub: 'Sweet & classic', targetTime: 80,
      palette: [PAL.cream(), PAL.coral(), PAL.pink(), PAL.blush(), PAL.yellow(), PAL.mint()],
      colorFn(x, y) {
        if (heartVal(x, y, 1.52, 0.08) <= 0) {
          if (heartVal(x, y, 2.42, 0.08) <= 0) {
            return heartVal(x, y, 3.95, 0.08) <= 0 ? 3 : 2;
          }
          return 1;
        }
        if (ellipse(x, y, -0.83, -0.26, 0.09, 0.09) || ellipse(x, y, 0.83, -0.26, 0.09, 0.09) || ellipse(x, y, -0.8, 0.14, 0.09, 0.09) || ellipse(x, y, 0.8, 0.14, 0.09, 0.09)) return 5;
        if (ellipse(x, y, -0.74, 0.42, 0.095, 0.095) || ellipse(x, y, 0.74, 0.42, 0.095, 0.095) || ellipse(x, y, 0.82, 0.06, 0.085, 0.085) || ellipse(x, y, -0.36, 0.8, 0.08, 0.08) || ellipse(x, y, 0.36, 0.8, 0.08, 0.08)) return 4;
        return 0;
      }
    },
    {
      name: 'Strawberry Milk', sub: 'Sweet berry treat', targetTime: 85,
      palette: [PAL.blush(), PAL.cream(), PAL.red(), PAL.yellow(), PAL.leaf()],
      colorFn(x, y) {
        const wave = Math.sin(x * 5.2) * 0.07;
        const bg = (Math.abs(y + 0.6 + wave) < 0.1 || Math.abs(y - 0.66 + wave) < 0.095) ? 1 : 0;
        // Bigger strawberry berry body
        const by = y + 0.05;
        const halfW = by < 0 ? 0.56 + by * 0.14 : 0.56 * Math.sqrt(Math.max(0, 1 - Math.pow(by / 0.74, 2)));
        const inBerry = by > -0.32 && by < 0.75 && Math.abs(x) <= halfW;
        if (inBerry) {
          const seeds = [[-0.3, -0.05], [0, -0.08], [0.3, -0.05], [-0.4, 0.14], [-0.14, 0.12], [0.14, 0.12], [0.4, 0.14], [-0.3, 0.32], [0, 0.3], [0.3, 0.32], [-0.15, 0.48], [0.15, 0.48], [0, 0.62]];
          for (const s of seeds) if (ellipse(x, y, s[0], s[1], 0.046, 0.062, s[0] * 0.5)) return 3;
          return 2;
        }
        // Lush leafy cap
        if ((ellipse(x, y, 0, -0.36, 0.5, 0.13) || ellipse(x, y, -0.32, -0.3, 0.23, 0.11, 0.42) || ellipse(x, y, 0.32, -0.3, 0.23, 0.11, -0.42) || (Math.abs(x) < 0.06 && y < -0.34 && y > -0.56))) return 4;
        return bg;
      }
    },
    {
      name: 'Sunny Daisy', sub: 'Fresh garden bloom', targetTime: 85,
      palette: [colorObj('Mint Mist', '#d5f3e3'), PAL.yellow(), PAL.milk(), colorObj('Honey', '#ffb703'), PAL.orange(), PAL.pink()],
      colorFn(x, y) {
        const r = Math.hypot(x, y);
        const a = Math.atan2(y, x);
        if (r < 0.205) return 3;
        if (r < 0.3) return 4;
        const petalAngle = Math.PI / 12;
        const localA = ((a % (Math.PI / 6)) + Math.PI / 6) % (Math.PI / 6) - petalAngle;
        const tang = Math.sin(localA) * r, rad = Math.cos(localA) * r;
        if (rad > 0.25 && rad < 0.8 && (tang * tang) / (0.135 * 0.135) + ((rad - 0.51) * (rad - 0.51)) / (0.3 * 0.3) <= 1) return 2;
        if (r < 0.8) return 1;
        if (ellipse(x, y, -0.72, -0.48, 0.105, 0.105) || ellipse(x, y, 0.72, -0.48, 0.105, 0.105) || ellipse(x, y, -0.72, 0.48, 0.105, 0.105) || ellipse(x, y, 0.72, 0.48, 0.105, 0.105)) return 5;
        return 0;
      }
    },
    {
      name: 'Rainbow Cloud', sub: 'Pastel sky magic', targetTime: 95,
      palette: [colorObj('Sky Mist', '#b8e7ff'), PAL.coral(), PAL.orange(), PAL.yellow(), PAL.leaf(), PAL.lavender(), PAL.milk()],
      colorFn(x, y) {
        // Rainbow arch centered at (0, 0.38), outer R=0.86
        const dx = x, dy = y - 0.36;
        const r = Math.hypot(dx, dy);
        let c = 0;
        if (y < 0.38 && r < 0.88) {
          if (r >= 0.77) c = 1;
          else if (r >= 0.66) c = 2;
          else if (r >= 0.55) c = 3;
          else if (r >= 0.44) c = 4;
          else c = 5;
        }
        // Fluffy white clouds left & right at base of rainbow
        const cloudL = ellipse(x, y, -0.62, 0.42, 0.3, 0.22) || ellipse(x, y, -0.44, 0.34, 0.22, 0.22) || ellipse(x, y, -0.76, 0.32, 0.18, 0.17) || (y > 0.42 && y < 0.6 && x < -0.32);
        const cloudR = ellipse(x, y, 0.62, 0.42, 0.3, 0.22) || ellipse(x, y, 0.44, 0.34, 0.22, 0.22) || ellipse(x, y, 0.76, 0.32, 0.18, 0.17) || (y > 0.42 && y < 0.6 && x > 0.32);
        // Little bottom rainbow center cloud puffs
        const cloudMid = ellipse(x, y, 0, 0.68, 0.26, 0.14);
        if (cloudL || cloudR || cloudMid) return 6;
        return c;
      }
    },
    {
      name: 'Berry Boba', sub: 'Bubble tea treat', targetTime: 85,
      palette: [colorObj('Oat Cream', '#f7e8d4'), PAL.choc(), PAL.pink(), PAL.brown(), PAL.coral(), PAL.milk()],
      colorFn(x, y) {
        const top = -0.34, bot = 0.76;
        if (y > top && y < bot) {
          const hw = 0.57 - (y - top) / (bot - top) * 0.17;
          if (Math.abs(x) <= hw) {
            if (y < -0.1) return 5;
            const pearls = [[-0.28, 0.5], [-0.09, 0.55], [0.11, 0.55], [0.29, 0.5], [-0.19, 0.34], [0.19, 0.34], [-0.34, 0.65], [-0.17, 0.69], [0.03, 0.7], [0.22, 0.67], [0.34, 0.64]];
            for (const p of pearls) if (ellipse(x, y, p[0], p[1], 0.09, 0.09)) return 3;
            if (heartVal(x, y - 0.07, 3.5, 0.08) <= 0) return 4;
            return 1;
          }
        }
        if (Math.abs(x - (0.16 + (y + 0.3) * 0.24)) < 0.072 && y < -0.28 && y > -0.84) return 2;
        if (y > -0.44 && y <= top && Math.abs(x) < 0.62) return 2;
        if (ellipse(x, y, 0, -0.44, 0.56, 0.14) && y < -0.44) return 5;
        return 0;
      }
    },
    {
      name: 'Cosmic Planet', sub: 'Saturn ring dream', targetTime: 90,
      palette: [PAL.navy(), PAL.coral(), PAL.pink(), PAL.yellow(), PAL.milk(), PAL.mint()],
      colorFn(x, y) {
        if (ellipse(x, y, 0.58, -0.56, 0.17, 0.17) || ellipse(x, y, -0.64, 0.6, 0.11, 0.11)) return 5;
        const stars = [[-0.62, -0.55], [-0.68, 0.48], [0.66, 0.6], [0.14, -0.8], [-0.16, 0.82]];
        for (const s of stars) if (starPoly(s[0], s[1], 0.15, 0.075, 5, x, y)) return 4;
        const a = -0.34;
        const u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a);
        const er = Math.sqrt((u * u) / (0.88 * 0.88) + (v * v) / (0.26 * 0.26));
        const rp = Math.hypot(x, y + 0.04);
        const inRing = er > 0.68 && er < 0.97;
        if (rp > 0.5 && inRing) return 3;
        if (rp <= 0.5) {
          if (inRing && (v > -0.02)) return 3;
          const band = Math.sin((y + 0.04) * 16);
          if (band > 0.35) return 2;
          return 1;
        }
        return 0;
      }
    },
    {
      name: 'Retro Mushroom', sub: 'Woodland cutie', targetTime: 85,
      palette: [colorObj('Butter Cream', '#fdf0d2'), PAL.red(), PAL.milk(), PAL.tan(), PAL.leaf()],
      colorFn(x, y) {
        const groundY = 0.58 + Math.sin(x * 6) * 0.04;
        if (y > groundY) return 4;
        if (Math.abs(x) < 0.28 && y > 0.04 && y < groundY + 0.05) return 3;
        const cap = ellipse(x, y, 0, 0.16, 0.8, 0.66) && y < 0.2 + 0.05 * (1 - Math.min(1, Math.abs(x) / 0.8));
        if (cap) {
          const spots = [[0, -0.3, 0.14], [-0.42, -0.1, 0.13], [0.42, -0.1, 0.13], [-0.2, 0.07, 0.1], [0.22, 0.07, 0.1], [-0.22, -0.3, 0.09], [0.22, -0.3, 0.09]];
          for (const s of spots) if (ellipse(x, y, s[0], s[1], s[2], s[2])) return 2;
          return 1;
        }
        return 0;
      }
    },
    {
      name: 'Sakura Bloom', sub: 'Spring blossom', targetTime: 90,
      palette: [colorObj('Petal Mist', '#ffe4ee'), colorObj('Branch', '#7a4452'), PAL.pink(), PAL.blush(), PAL.yellow(), PAL.rose()],
      colorFn(x, y) {
        const bx = x + 0.15 - y * 0.65;
        const branch = Math.abs(bx + 0.45) < 0.056 && y > -0.85 && y < 0.9;
        const twig = Math.abs(x - (0.12 + y * 0.5)) < 0.042 && y < 0.2 && y > -0.55;
        function flower(cx, cy, rad, baseC, innerC) {
          const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
          const lobes = 0.72 + 0.28 * Math.cos(5 * (a + Math.PI / 2));
          if (r < rad * lobes) {
            if (r < rad * 0.3) return 4;
            return r < rad * 0.62 ? innerC : baseC;
          }
          return -1;
        }
        const f1 = flower(-0.04, -0.06, 0.64, 2, 3);
        if (f1 >= 0) return f1;
        const f2 = flower(0.46, -0.48, 0.34, 5, 2);
        if (f2 >= 0) return f2;
        const f3 = flower(-0.48, 0.5, 0.37, 5, 3);
        if (f3 >= 0) return f3;
        if (branch || twig) return 1;
        if (ellipse(x, y, 0.52, 0.48, 0.065, 0.05, 0.6) || ellipse(x, y, -0.56, -0.5, 0.065, 0.05, -0.6)) return 2;
        return 0;
      }
    },
    {
      name: 'Ocean Whale', sub: 'Splashy friend', targetTime: 85,
      palette: [PAL.aqua(), colorObj('Sea Foam', '#d8f8fc'), PAL.deepBlue(), PAL.milk(), PAL.sky()],
      colorFn(x, y) {
        const bubbles = [[-0.64, -0.44, 0.11], [0.64, -0.54, 0.13], [0.74, -0.24, 0.085], [-0.72, 0.44, 0.095], [0.56, 0.68, 0.085]];
        for (const b of bubbles) if (ellipse(x, y, b[0], b[1], b[2], b[2])) return 1;
        if ((ellipse(x, y, -0.08, -0.52, 0.068, 0.14) || ellipse(x, y, 0.09, -0.56, 0.068, 0.14) || ellipse(x, y, -0.23, -0.42, 0.06, 0.09) || ellipse(x, y, 0.23, -0.46, 0.06, 0.09))) return 4;
        const body = ellipse(x, y, -0.02, 0.18, 0.68, 0.46) || ellipse(x, y, 0.46, 0.0, 0.27, 0.3);
        const tail = ellipse(x, y, -0.68, -0.06, 0.2, 0.11, -0.5) || ellipse(x, y, -0.74, 0.14, 0.19, 0.1, 0.4);
        if (body || tail) {
          if (ellipse(x, y, 0.1, 0.34, 0.52, 0.28) && y > 0.2) return 3;
          if (ellipse(x, y, 0.05, 0.25, 0.17, 0.08, 0.35)) return 4;
          if (ellipse(x, y, 0.36, 0.05, 0.035, 0.035)) return 3;
          return 2;
        }
        return 0;
      }
    },
    {
      name: 'Golden Star', sub: 'Shimmer wish', targetTime: 80,
      palette: [colorObj('Twilight Plum', '#593a68'), PAL.gold(), colorObj('Light Gold', '#ffe57f'), PAL.milk(), PAL.pink()],
      colorFn(x, y) {
        if (starPoly(0, 0.03, 0.8, 0.36, 5, x, y)) {
          if (starPoly(0, 0.03, 0.56, 0.25, 5, x, y)) return 2;
          return 1;
        }
        if (starPoly(-0.62, -0.55, 0.19, 0.085, 5, x, y) || starPoly(0.64, -0.5, 0.18, 0.08, 5, x, y) || starPoly(0.58, 0.62, 0.18, 0.08, 5, x, y)) return 3;
        if (ellipse(x, y, -0.66, 0.5, 0.105, 0.105) || ellipse(x, y, 0.08, -0.8, 0.095, 0.095) || ellipse(x, y, -0.28, 0.8, 0.095, 0.095) || ellipse(x, y, 0.8, 0.16, 0.09, 0.09)) return 4;
        return 0;
      }
    },
    {
      name: 'Sweet Cupcake', sub: 'Bakery delight', targetTime: 85,
      palette: [colorObj('Pistachio Mist', '#dff3dc'), PAL.pink(), PAL.coral(), PAL.cream(), PAL.blush(), PAL.red()],
      colorFn(x, y) {
        const ux = x * 0.8, uy = y * 0.8;
        if (uy > 0.06 && uy < 0.68) {
          const hw = 0.5 - (uy - 0.06) / 0.62 * 0.16;
          if (Math.abs(ux) < hw) {
            const stripe = Math.floor((ux / hw + 1) * 4);
            return stripe % 2 === 0 ? 1 : 2;
          }
        }
        const t1 = ellipse(ux, uy, 0, 0.04, 0.53, 0.2);
        const t2 = ellipse(ux, uy, 0.02, -0.16, 0.41, 0.18);
        const t3 = ellipse(ux, uy, -0.01, -0.33, 0.28, 0.16);
        if (t1 || t2 || t3) {
          if (t3 || (t2 && uy < -0.15)) return 4;
          if (ellipse(ux, uy, -0.26, 0.02, 0.045, 0.026) || ellipse(ux, uy, 0.25, 0.03, 0.045, 0.026) || ellipse(ux, uy, 0.12, -0.14, 0.04, 0.025)) return 2;
          return 3;
        }
        if (ellipse(ux, uy, 0, -0.53, 0.175, 0.16) || (Math.abs(ux - 0.05) < 0.04 && uy > -0.78 && uy < -0.6)) return 5;
        return 0;
      }
    },
    {
      name: 'Heart & Spark 2027', sub: 'New Year sparkle', targetTime: 95,
      palette: [colorObj('Berry Velvet', '#5c2142'), PAL.coral(), PAL.pink(), PAL.gold(), PAL.cream()],
      colorFn(x, y) {
        const inH = heartVal(x, y, 1.24, 0.06) <= 0;
        if (inH) {
          if (inDigits('2027', x, y, -0.5, -0.08, 0.056)) return 3;
          if (heartVal(x, y, 2.0, 0.08) <= 0) return 2;
          return 1;
        }
        const bursts = [[-0.64, -0.54], [0.64, -0.54], [-0.64, 0.54], [0.64, 0.54]];
        for (const b of bursts) {
          const dx = Math.abs(x - b[0]), dy = Math.abs(y - b[1]);
          if ((dx < 0.04 && dy < 0.15) || (dy < 0.04 && dx < 0.15)) return 3;
        }
        const dots = [[-0.34, -0.78], [0.34, -0.78], [-0.84, -0.22], [0.84, -0.22], [-0.84, 0.22], [0.84, 0.22], [-0.32, 0.8], [0.32, 0.8]];
        for (const d of dots) if (ellipse(x, y, d[0], d[1], 0.082, 0.082)) return 4;
        return 0;
      }
    }
  ];

  const gridCache = new Map();
  function buildGrid(designIdx) {
    if (gridCache.has(designIdx)) return gridCache.get(designIdx);
    const d = DESIGNS[designIdx];
    const grid = new Int16Array(GRID * GRID).fill(-1);
    const counts = new Array(d.palette.length).fill(0);
    let total = 0;
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const x = (c + 0.5) / GRID * 2 - 1, y = (r + 0.5) / GRID * 2 - 1;
        if (Math.hypot(x, y) > 0.988) continue;
        const ci = clamp(d.colorFn(x, y), 0, d.palette.length - 1);
        grid[r * GRID + c] = ci;
        counts[ci]++;
        total++;
      }
    }
    const out = { grid, counts, total };
    gridCache.set(designIdx, out);
    return out;
  }

  // ---------------- Cached Fluffy Tuft Sprites ----------------
  const tuftSprites = new Map();
  function getTuftSprite(color, kind) {
    const key = color.hex + '_' + kind;
    if (tuftSprites.has(key)) return tuftSprites.get(key);
    const S = 64, c = document.createElement('canvas');
    c.width = S; c.height = S;
    const g = c.getContext('2d');
    const cx = S / 2, cy = S / 2;
    if (kind === 'fuzzy') {
      // Long fuzzy pile puff
      g.fillStyle = color.deeper;
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU;
        g.beginPath(); g.arc(cx + Math.cos(a) * S * 0.22, cy + Math.sin(a) * S * 0.22, S * 0.19, 0, TAU); g.fill();
      }
      const gr = g.createRadialGradient(cx - S * 0.12, cy - S * 0.14, S * 0.05, cx, cy, S * 0.44);
      gr.addColorStop(0, color.light); gr.addColorStop(0.5, color.hex); gr.addColorStop(1, color.dark);
      g.fillStyle = gr;
      g.beginPath(); g.arc(cx, cy, S * 0.42, 0, TAU); g.fill();
      // Plush yarn loop strokes (short soft arcs, not concentric shells)
      g.lineCap = 'round';
      for (let i = 0; i < 14; i++) {
        const a = i * 2.39996, rad = ((i * 37) % 10) / 10 * S * 0.27;
        const lx = cx + Math.cos(a) * rad, ly = cy + Math.sin(a) * rad;
        g.strokeStyle = i % 3 === 0 ? color.pale : (i % 3 === 1 ? color.light : color.dark);
        g.globalAlpha = i % 3 === 2 ? 0.45 : 0.65;
        g.lineWidth = 3.2;
        g.beginPath(); g.arc(lx, ly, S * 0.075, a, a + 2.1); g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.beginPath(); g.ellipse(cx - S * 0.13, cy - S * 0.16, S * 0.1, S * 0.06, -0.6, 0, TAU); g.fill();
    } else {
      // Velvety flat sheared finish (rich saturated yarn color with soft sheen)
      const gr = g.createRadialGradient(cx - S * 0.12, cy - S * 0.14, S * 0.05, cx, cy, S * 0.5);
      gr.addColorStop(0, shade(color.hex, 0.1)); gr.addColorStop(0.45, color.hex); gr.addColorStop(1, shade(color.hex, -0.06));
      g.fillStyle = gr;
      g.beginPath(); g.arc(cx, cy, S * 0.5, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.14)';
      g.beginPath(); g.ellipse(cx - S * 0.12, cy - S * 0.16, S * 0.24, S * 0.1, -0.5, 0, TAU); g.fill();
      g.strokeStyle = color.dark; g.globalAlpha = 0.14; g.lineWidth = 1.4;
      for (let i = -2; i <= 2; i++) {
        g.beginPath(); g.moveTo(cx + i * 6 - 5, cy - 10); g.quadraticCurveTo(cx + i * 6, cy, cx + i * 6 + 5, cy + 10); g.stroke();
      }
      g.globalAlpha = 1;
    }
    tuftSprites.set(key, c);
    return c;
  }

  // Pre-rendered full rug thumbnail (fluffy rug in hoop) for menu/album/cards
  const thumbCache = new Map();
  function getThumbnail(designIdx, golden) {
    const key = designIdx + '_' + (golden ? 'g' : 'n');
    if (thumbCache.has(key)) return thumbCache.get(key);
    const S = 320, c = document.createElement('canvas');
    c.width = S; c.height = S;
    const g = c.getContext('2d');
    drawHoopRugFull(g, S / 2, S / 2, S * 0.46, designIdx, 1, 0, { golden: !!golden, noHoop: false });
    thumbCache.set(key, c);
    return c;
  }

  // Draws hoop + full/partly tufted rug at given center & outer radius
  function drawHoopRugFull(g, cx, cy, R, designIdx, fillRatio, timeSec, opts) {
    opts = opts || {};
    const d = DESIGNS[designIdx];
    const { grid, counts, total } = buildGrid(designIdx);
    const innerR = R * 0.83;
    // Drop shadow under hoop
    g.fillStyle = 'rgba(48,22,32,0.24)';
    g.beginPath(); g.ellipse(cx, cy + R * 0.07, R * 1.03, R * 0.99, 0, 0, TAU); g.fill();
    // Outer beechwood ring
    const wg = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    wg.addColorStop(0, '#e9b97e'); wg.addColorStop(0.45, '#c98e50'); wg.addColorStop(1, '#925d2e');
    g.fillStyle = wg; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    g.strokeStyle = '#7b4a24'; g.lineWidth = Math.max(2, R * 0.018); g.stroke();
    // Wood grain arcs on ring
    g.strokeStyle = 'rgba(122,74,36,0.25)'; g.lineWidth = Math.max(1, R * 0.008);
    for (let i = 0; i < 3; i++) {
      g.beginPath(); g.arc(cx, cy, R * (0.92 + i * 0.024), -0.5 + i * 1.7, 1.1 + i * 1.7); g.stroke();
    }
    // Brass clamp at top of hoop
    g.save();
    g.translate(cx, cy - R);
    g.fillStyle = '#b8863b'; rr(g, -R * 0.095, -R * 0.1, R * 0.19, R * 0.15, R * 0.03); g.fill();
    g.fillStyle = '#e5c168'; rr(g, -R * 0.08, -R * 0.09, R * 0.16, R * 0.05, R * 0.02); g.fill();
    g.fillStyle = '#d8a94e'; g.fillRect(-R * 0.028, -R * 0.15, R * 0.056, R * 0.07);
    g.beginPath(); g.arc(0, -R * 0.155, R * 0.055, 0, TAU); g.fill();
    g.restore();

    // Inner cloth base (cream canvas)
    const inner = g.createRadialGradient(cx - innerR * 0.2, cy - innerR * 0.25, innerR * 0.1, cx, cy, innerR);
    inner.addColorStop(0, '#fffaf1'); inner.addColorStop(1, '#efe3cf');
    g.fillStyle = inner; g.beginPath(); g.arc(cx, cy, innerR, 0, TAU); g.fill();

    g.save();
    g.beginPath(); g.arc(cx, cy, innerR, 0, TAU); g.clip();

    const cs = (innerR * 2) / GRID;
    const x0 = cx - innerR, y0 = cy - innerR;
    const maxCells = Math.floor(total * clamp(fillRatio, 0, 1));
    let seen = 0;
    // For thumbnails fillRatio=1 draws all; for partial fill draw pattern cells where index % total < maxCells interleaved spatially
    const drawAll = fillRatio >= 0.999;
    for (let r = 0; r < GRID; r++) {
      for (let col = 0; col < GRID; col++) {
        const ci = grid[r * GRID + col];
        if (ci < 0) continue;
        let tufted = drawAll;
        if (!tufted && fillRatio > 0) {
          // Deterministic checkerboard + spiral-ish partial fill for preview
          const h = ((r * 73 + col * 151 + designIdx * 37) % 100) / 100;
          tufted = h < fillRatio;
        }
        const px = x0 + col * cs, py = y0 + r * cs;
        if (tufted) {
          g.drawImage(getTuftSprite(d.palette[ci], 'fuzzy'), px - cs * 0.24, py - cs * 0.24, cs * 1.48, cs * 1.48);
        } else if (fillRatio > 0) {
          g.fillStyle = d.palette[ci].hex; g.globalAlpha = 0.16;
          g.fillRect(px, py, cs + 0.5, cs + 0.5);
          g.globalAlpha = 1;
        }
      }
    }
    if (!drawAll) {
      // Crisp pattern guide lines on top for unfilled preview
      g.strokeStyle = 'rgba(95,55,65,0.35)'; g.lineWidth = Math.max(1, cs * 0.12);
      g.beginPath();
      for (let r = 0; r < GRID; r++) {
        for (let col = 0; col < GRID; col++) {
          const ci = grid[r * GRID + col]; if (ci < 0) continue;
          const px = x0 + col * cs, py = y0 + r * cs;
          const right = col + 1 < GRID ? grid[r * GRID + col + 1] : -1;
          const down = r + 1 < GRID ? grid[(r + 1) * GRID + col] : -1;
          if (right !== ci) { g.moveTo(px + cs, py); g.lineTo(px + cs, py + cs); }
          if (down !== ci) { g.moveTo(px, py + cs); g.lineTo(px + cs, py + cs); }
        }
      }
      g.stroke();
    }
    if (opts.golden) {
      g.strokeStyle = 'rgba(255,214,90,0.7)'; g.lineWidth = innerR * 0.045;
      g.beginPath(); g.arc(cx, cy, innerR * 0.96, 0, TAU); g.stroke();
    }
    // Inner hoop rim shadow ring
    g.restore();
    g.strokeStyle = 'rgba(90,52,24,0.4)'; g.lineWidth = Math.max(2, R * 0.025);
    g.beginPath(); g.arc(cx, cy, innerR + R * 0.012, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,232,190,0.45)'; g.lineWidth = Math.max(1.5, R * 0.012);
    g.beginPath(); g.arc(cx, cy, R * 0.95, Math.PI * 0.9, Math.PI * 1.7); g.stroke();
  }

  // ---------------- Yarn Ball, Spool, Scissors & Tools ----------------
  function drawYarnBall(g, x, y, r, color, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot || 0);
    g.fillStyle = 'rgba(40,20,30,0.2)';
    g.beginPath(); g.ellipse(r * 0.08, r * 0.16, r * 0.96, r * 0.88, 0, 0, TAU); g.fill();
    const gr = g.createRadialGradient(-r * 0.32, -r * 0.36, r * 0.1, 0, 0, r);
    gr.addColorStop(0, color.light); gr.addColorStop(0.55, color.hex); gr.addColorStop(1, color.dark);
    g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
    g.save();
    g.beginPath(); g.arc(0, 0, r * 0.98, 0, TAU); g.clip();
    g.strokeStyle = color.deeper; g.globalAlpha = 0.32; g.lineWidth = Math.max(1.2, r * 0.09); g.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      g.beginPath(); g.ellipse(i * r * 0.26, 0, r * 0.55, r * 1.1, 0.35, 0, TAU); g.stroke();
    }
    g.strokeStyle = color.pale; g.globalAlpha = 0.4; g.lineWidth = Math.max(1, r * 0.055);
    for (let i = -2; i <= 2; i++) {
      g.beginPath(); g.ellipse(i * r * 0.3, 0, r * 0.5, r * 1.05, -0.45, 0, TAU); g.stroke();
    }
    g.restore();
    g.restore();
  }

  function drawSpool(g, x, y, s, color) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = 'rgba(40,20,30,0.18)';
    g.beginPath(); g.ellipse(0, 40, 26, 8, 0, 0, TAU); g.fill();
    // Yarn wound body
    const gr = g.createLinearGradient(-20, 0, 20, 0);
    gr.addColorStop(0, color.dark); gr.addColorStop(0.4, color.hex); gr.addColorStop(1, color.dark);
    g.fillStyle = gr; rr(g, -20, -26, 40, 52, 6); g.fill();
    g.strokeStyle = color.pale; g.globalAlpha = 0.28; g.lineWidth = 1.5;
    for (let yy = -22; yy <= 22; yy += 4) { g.beginPath(); g.moveTo(-19, yy); g.lineTo(19, yy + 2); g.stroke(); }
    g.globalAlpha = 1;
    // Wood flanges
    g.fillStyle = '#d9a266'; rr(g, -26, -34, 52, 9, 4); g.fill();
    g.fillStyle = '#b97e44'; rr(g, -26, 25, 52, 9, 4); g.fill();
    g.fillStyle = '#8b5a2e'; g.beginPath(); g.ellipse(0, -30, 8, 3, 0, 0, TAU); g.fill();
    g.restore();
  }

  function drawScissors(g, x, y, s, rot) {
    g.save(); g.translate(x, y); g.rotate(rot || -0.5); g.scale(s, s);
    g.fillStyle = 'rgba(40,20,30,0.16)';
    g.beginPath(); g.ellipse(0, 26, 44, 10, 0, 0, TAU); g.fill();
    // Blades
    g.fillStyle = '#cfd8dc';
    g.beginPath(); g.moveTo(-4, -4); g.lineTo(6, -4); g.lineTo(12, -58); g.lineTo(4, -62); g.closePath(); g.fill();
    g.fillStyle = '#b0bec5';
    g.beginPath(); g.moveTo(-4, -4); g.lineTo(6, -4); g.lineTo(-12, -58); g.lineTo(-4, -62); g.closePath(); g.fill();
    // Gold handles
    g.strokeStyle = '#d4a017'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -2); g.lineTo(-14, 24); g.stroke();
    g.beginPath(); g.moveTo(0, -2); g.lineTo(14, 24); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0)'; g.strokeStyle = '#e8bc3c'; g.lineWidth = 7;
    g.beginPath(); g.arc(-20, 34, 12, 0, TAU); g.stroke();
    g.beginPath(); g.arc(20, 34, 12, 0, TAU); g.stroke();
    g.fillStyle = '#8d6e63'; g.beginPath(); g.arc(0, -4, 3.5, 0, TAU); g.fill();
    g.restore();
  }

  // Chunky handheld tufting gun: contact needle point at (0,0) after translate
  function drawTuftingGun(g, x, y, s, color, active, t, angleOverride) {
    g.save();
    g.translate(x, y);
    const ang = angleOverride === undefined ? -0.82 : angleOverride; // gun extends up-right from needle tip
    g.rotate(ang);
    g.scale(s, s);
    const vib = active ? Math.sin(t * 95) * 2.2 : 0;
    g.translate(vib, active ? Math.cos(t * 110) * 1.5 : 0);

    // Nozzle / needle assembly along +x axis from (0,0) to body at x=18
    g.fillStyle = '#546e7a'; rr(g, 0, -5, 24, 10, 3); g.fill();
    g.fillStyle = '#cfd8dc'; rr(g, -2, -3.5, 14, 7, 2); g.fill();
    // Yarn feed thread coming from above into eyelet & down to needle
    g.strokeStyle = color.hex; g.lineWidth = 4.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(42, -66); g.quadraticCurveTo(36, -34, 12, -16); g.lineTo(2, -2); g.stroke();
    g.strokeStyle = color.light; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(41, -66); g.quadraticCurveTo(35, -34, 12, -16); g.stroke();

    // Metal yarn guide arm
    g.strokeStyle = '#78909c'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(38, -20); g.lineTo(42, -42); g.stroke();
    g.strokeStyle = '#b0bec5'; g.lineWidth = 3;
    g.beginPath(); g.arc(42, -45, 5, 0, TAU); g.stroke();

    // Main chunky body shell (rounded rectangle along x=20..104)
    const bodyG = g.createLinearGradient(20, -30, 20, 26);
    bodyG.addColorStop(0, '#fff4e4'); bodyG.addColorStop(0.5, '#f6dec2'); bodyG.addColorStop(1, '#d7b48d');
    g.fillStyle = bodyG; rr(g, 18, -28, 86, 48, 15); g.fill();
    g.strokeStyle = '#8d6346'; g.lineWidth = 2.5; g.stroke();
    // Colored accent stripe & rear cap in yarn color
    g.fillStyle = color.hex; rr(g, 24, -26, 16, 44, 7); g.fill();
    g.fillStyle = color.dark; rr(g, 96, -23, 12, 38, 6); g.fill();
    // Cute fluff logo circle on body
    g.fillStyle = color.hex; g.beginPath(); g.arc(62, -5, 11, 0, TAU); g.fill();
    g.fillStyle = color.light; g.beginPath(); g.arc(59, -8, 5, 0, TAU); g.fill();

    // Grip handle going down-right from body
    g.save();
    g.translate(70, 16); g.rotate(0.38);
    const hg = g.createLinearGradient(-12, 0, 12, 0);
    hg.addColorStop(0, '#4e6e6b'); hg.addColorStop(1, '#2e4c4a');
    g.fillStyle = hg; rr(g, -13, -2, 26, 58, 9); g.fill();
    g.strokeStyle = '#1f3836'; g.lineWidth = 2; g.stroke();
    g.fillStyle = color.hex; rr(g, -13, 48, 26, 9, 4); g.fill();
    g.restore();

    // Trigger
    g.fillStyle = color.hex; rr(g, 48, 19, 12, 12, 4); g.fill();
    g.restore();
  }

  // Electric carpet trimmer: wide shearing head centered at (0,0)
  function drawTrimmer(g, x, y, s, active, t) {
    g.save();
    g.translate(x, y);
    if (active) g.translate(Math.sin(t * 120) * 2, Math.cos(t * 100) * 1.4);
    g.scale(s, s);
    // Shearing head block (wide horizontal bar)
    const hg = g.createLinearGradient(-44, 0, 44, 0);
    hg.addColorStop(0, '#90a4ae'); hg.addColorStop(0.5, '#eceff1'); hg.addColorStop(1, '#78909c');
    g.fillStyle = hg; rr(g, -46, -12, 92, 26, 7); g.fill();
    g.strokeStyle = '#455a64'; g.lineWidth = 2; g.stroke();
    // Teeth blades along bottom edge
    g.fillStyle = '#546e7a';
    for (let tx = -42; tx <= 40; tx += 6) {
      g.beginPath(); g.moveTo(tx, 13); g.lineTo(tx + 3, 20); g.lineTo(tx + 6, 13); g.fill();
    }
    // Teal motor body angled up-right
    g.save(); g.rotate(-0.45);
    const bg = g.createLinearGradient(0, -28, 0, 24);
    bg.addColorStop(0, '#4fd1c5'); bg.addColorStop(0.6, '#2ec4b6'); bg.addColorStop(1, '#168c80');
    g.fillStyle = bg; rr(g, -26, -26, 96, 48, 16); g.fill();
    g.strokeStyle = '#0f635b'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#fff4e4'; rr(g, -22, -22, 24, 40, 10); g.fill();
    // Power indicator light
    g.fillStyle = active ? '#d9ff66' : '#ffd166'; g.beginPath(); g.arc(48, -8, 5, 0, TAU); g.fill();
    // Grip end
    g.fillStyle = '#334e4a'; rr(g, 62, -22, 16, 40, 7); g.fill();
    g.restore();
    g.restore();
  }

  window.TuftArt = {
    GRID, DESIGNS, TAU, clamp, rr, hexToRgb, shade, colorObj, fitFont, drawStar, sparkle,
    buildGrid, getTuftSprite, getThumbnail, drawHoopRugFull, drawYarnBall, drawSpool, drawScissors, drawTuftingGun, drawTrimmer
  };
})();

;
/* Tuft & Fluff Studio — cozy rug tufting, trim & reveal craft game */
(function () {
  'use strict';

  const GAME_TITLE = "Tuft & Fluff Studio";
  const SAVE_KEY = 'tuft_fluff_studio_save_v1';
  document.title = GAME_TITLE;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });
  const Art = window.TuftArt;
  const DESIGNS = Art.DESIGNS;
  const GRID = Art.GRID;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rr = Art.rr;

  // ---------------- Persistent save ----------------
  function defaultSave() {
    return { musicOn: true, sfxOn: true, coins: 0, unlocked: {}, bestStars: {}, golden: {}, rushMax: 0, lastLevel: 1 };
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
          for (const k of ['unlocked', 'bestStars', 'golden']) save[k] = Object.assign({}, d[k] || {});
        }
      }
    } catch (e) { storageOK = false; }
  }
  loadSave();
  let cloudTimer = null;
  const bridge = window.GameBridge || { mode: 'none', init: function () {}, interstitial: function (t, n, cb) { if (cb) cb(); }, rewarded: function (n, ok, fail) { if (fail) fail('none'); }, cloudSave: function () {}, cloudLoad: function () {} };
  function persist(withCloud) {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { storageOK = false; }
    if (withCloud) {
      if (cloudTimer) clearTimeout(cloudTimer);
      cloudTimer = setTimeout(() => { cloudTimer = null; try { bridge.cloudSave(save); } catch (e) {} }, 900);
    }
  }
  function unlockedCount() {
    let n = 0;
    for (let i = 0; i < 12; i++) if (save.unlocked[i]) n++;
    return n;
  }

  // ---------------- WebAudio Synth ----------------
  let audioCtx = null, masterGain = null, musicGain = null, sfxGain = null;
  let noiseBuf = null, humGain = null, humFilter = null, humOsc = null, humOscGain = null, bgmTimer = null, bgmStep = 0;
  function ensureAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        masterGain = audioCtx.createGain(); masterGain.gain.value = 1; masterGain.connect(audioCtx.destination);
        musicGain = audioCtx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(masterGain);
        sfxGain = audioCtx.createGain(); sfxGain.gain.value = 0.6; sfxGain.connect(masterGain);
        const len = Math.floor(audioCtx.sampleRate * 1.5);
        noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        // Trimmer hum loop
        const src = audioCtx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
        humFilter = audioCtx.createBiquadFilter(); humFilter.type = 'bandpass'; humFilter.frequency.value = 1200; humFilter.Q.value = 1.2;
        humGain = audioCtx.createGain(); humGain.gain.value = 0;
        src.connect(humFilter); humFilter.connect(humGain); humGain.connect(sfxGain);
        src.start();
        // Motor buzz osc for trimmer
        humOsc = audioCtx.createOscillator(); humOsc.type = 'sawtooth'; humOsc.frequency.value = 135;
        const hf = audioCtx.createBiquadFilter(); hf.type = 'lowpass'; hf.frequency.value = 420;
        humOscGain = audioCtx.createGain(); humOscGain.gain.value = 0;
        humOsc.connect(hf); hf.connect(humOscGain); humOscGain.connect(sfxGain);
        humOsc.start();
        startBgmLoop();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      applyAudioGains();
    } catch (e) {}
  }
  function isFrozen() { return adPauseCount > 0 || blurPaused || userPaused || gmPaused; }
  function isMutedNow() { return isFrozen() || document.hidden; }
  function applyAudioGains() {
    if (!audioCtx || !masterGain) return;
    try {
      const m = isMutedNow();
      masterGain.gain.setTargetAtTime(m ? 0 : 1, audioCtx.currentTime, 0.015);
      musicGain.gain.setTargetAtTime(save.musicOn && !m ? 0.16 : 0, audioCtx.currentTime, 0.03);
      sfxGain.gain.setTargetAtTime(save.sfxOn && !m ? 0.6 : 0, audioCtx.currentTime, 0.02);
      const active = screen === 'play' && phase === 'trim' && (trimmingNow || trimmingHeldActive()) && !m && save.sfxOn;
      if (humGain) humGain.gain.setTargetAtTime(active ? 0.22 : 0, audioCtx.currentTime, 0.05);
      if (humOscGain) humOscGain.gain.setTargetAtTime(active ? 0.09 : 0, audioCtx.currentTime, 0.05);
    } catch (e) {}
  }
  function tone(freq, dur, type, vol, when, slideTo) {
    if (!audioCtx || audioCtx.state !== 'running' || !save.sfxOn || isMutedNow()) return;
    try {
      const t = audioCtx.currentTime + (when || 0);
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur * 0.85);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.14, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(sfxGain);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function kalimba(freq, dur, vol, when) {
    if (!audioCtx || audioCtx.state !== 'running' || !save.musicOn || isMutedNow()) return;
    try {
      const t = audioCtx.currentTime + (when || 0);
      const o = audioCtx.createOscillator(), o2 = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq, t);
      o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 2, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const g2 = audioCtx.createGain(); g2.gain.value = 0.18;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(musicGain);
      o.start(t); o2.start(t); o.stop(t + dur + 0.03); o2.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function startBgmLoop() {
    if (bgmTimer) return;
    const tune = [523.25, 0, 659.25, 783.99, 0, 659.25, 587.33, 0, 523.25, 587.33, 659.25, 0, 880, 0, 783.99, 659.25, 587.33, 0, 523.25, 587.33, 659.25, 0, 783.99, 0, 659.25, 587.33, 523.25, 0, 440, 523.25, 0, 0];
    const bass = [261.63, 220, 174.61, 196];
    bgmTimer = setInterval(() => {
      if (!audioCtx || audioCtx.state !== 'running' || isMutedNow() || !save.musicOn) return;
      const f = tune[bgmStep % tune.length];
      if (f) kalimba(f, 0.55, 0.22);
      if (bgmStep % 8 === 0) kalimba(bass[Math.floor(bgmStep / 8) % bass.length] * 0.5, 1.1, 0.2);
      bgmStep++;
    }, 265);
  }
  let lastPopSoundAt = 0;
  function sfxTuftPop() {
    if (!audioCtx || audioCtx.currentTime - lastPopSoundAt < 0.042) return;
    lastPopSoundAt = audioCtx.currentTime;
    tone(230 + Math.random() * 90, 0.075, 'triangle', 0.24, 0, 95);
    tone(620 + Math.random() * 180, 0.035, 'sine', 0.08);
  }
  function sfxClick() { ensureAudio(); tone(740, 0.07, 'triangle', 0.14); }
  function sfxColorChime() { const ns = [523.25, 659.25, 783.99, 1046.5]; ns.forEach((f, i) => tone(f, 0.32, 'sine', 0.2, i * 0.07)); }
  function sfxStage() { [392, 523.25, 659.25].forEach((f, i) => tone(f, 0.24, 'triangle', 0.18, i * 0.09)); }
  function sfxFanfare() { [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => tone(f, 0.45, 'triangle', 0.2, i * 0.09)); }
  function sfxReject() { tone(190, 0.09, 'sine', 0.08); }

  // ---------------- State & lifecycle ----------------
  let adPauseCount = 0, blurPaused = false, userPaused = false, gmPaused = false;
  function setAdPaused(flag) {
    adPauseCount = flag ? 1 : 0;
    applyAudioGains();
  }

  let W = 1280, H = 720, dpr = 1;
  let screen = 'menu'; // menu, collection, play
  let mode = 'rush';   // rush, zen
  let level = 1;       // 1..12
  let phase = 'tuft';  // tuft, trim, reveal
  let elapsed = 0, simTime = 0;
  let selectedColor = 1, colorDoneShown = [];
  let tufted = new Uint8Array(GRID * GRID);
  let cellPile = new Float32Array(GRID * GRID);
  let cellPop = new Float32Array(GRID * GRID);
  let tuftCounts = new Int32Array(8);
  let totalTufted = 0, totalCells = 0;
  let guideCanvas = null;
  let overshoot = 0, overshootAcc = 0, wrongShake = 0, wrongSoundCd = 0;
  let starsEarned = 0, lastEarnedCoins = 0, isGoldenRun = false, revealT = 0, revealStarsShown = 0;
  let rewardCount = 0, lastToast = '', toastUntil = 0;
  let tuftHeld = false, spaceHeld = false, trimmingNow = false, tuftingNow = false;
  let toolX = 640, toolY = 360, lastToolX = 640, lastToolY = 360;
  let pointerX = 640, pointerY = 360;
  let particles = [], floaters = [], trail = [];
  let autoTuftQueue = [], autoTuftTick = 0;
  let manualStep = false, navBusy = false;
  let lastButtons = [];
  let L = null; // cached layout metrics

  function computeLayout() {
    const portrait = W / H < 1.2;
    const compact = !portrait && W < 1050;
    const safeL = portrait ? 0 : W * 0.125;
    const safeR = portrait ? W : W * 0.875;
    const safeW = safeR - safeL;
    const cx = W / 2;
    const l = { portrait, compact, safeL, safeR, safeW, cx };

    const pal = DESIGNS[level - 1].palette;
    const N = pal.length;
    if (!portrait) {
      l.swW = compact ? 50 : 56; l.swH = compact ? 52 : 56; l.swGap = 10;
      l.rowW = N * l.swW + (N - 1) * l.swGap;
      l.swX0 = cx - l.rowW / 2;
      l.swY = H - (compact ? 118 : 120);
      l.actY = H - (compact ? 58 : 60); l.actH = 48;
      const topClear = compact ? 88 : 98; // bottom of progress bar + margin
      const botLimit = l.swY - 10;
      l.cardW = clamp((safeW - 560) / 2, 180, 226);
      l.showCards = !compact;
      const maxRWByW = l.showCards ? Math.min((safeW - 2 * (l.cardW + 54)) / 2, W * 0.225, 350) : (safeW - 48) / 2;
      const maxRWByH = (botLimit - topClear) / 2.14;
      l.hoopR = Math.max(100, Math.min(maxRWByW, maxRWByH));
      const cyMin = topClear + l.hoopR * 1.14, cyMax = botLimit - l.hoopR;
      l.hoopCx = cx;
      l.hoopCy = (cyMin + cyMax) / 2;
      l.topLimit = topClear; l.botLimit = botLimit;
    } else {
      l.swH = 54; l.swGap = 6;
      l.swW = Math.min(50, (W - 24 - (N - 1) * l.swGap) / N);
      l.rowW = N * l.swW + (N - 1) * l.swGap;
      l.swX0 = cx - l.rowW / 2;
      l.swY = H - 122;
      l.actY = H - 60; l.actH = 48;
      const topClear = 176, botLimit = l.swY - 44;
      const D = Math.min(W - 18, (botLimit - topClear) / 1.08);
      l.hoopR = D / 2; l.hoopCx = cx;
      const cyMin = topClear + l.hoopR * 1.15, cyMax = botLimit - l.hoopR;
      l.hoopCy = Math.max(cyMin, Math.min(cyMax, (cyMin + cyMax) / 2));
      l.topLimit = topClear; l.botLimit = botLimit;
      l.showCards = false;
    }
    l.innerR = l.hoopR * 0.83;
    return l;
  }

  function loadLevelData(lv) {
    const d = DESIGNS[lv - 1];
    const bgInfo = Art.buildGrid(lv - 1);
    tufted.fill(0); cellPile.fill(1); cellPop.fill(0);
    tuftCounts = new Int32Array(d.palette.length);
    totalTufted = 0; totalCells = bgInfo.total;
    colorDoneShown = new Array(d.palette.length).fill(false);
    overshoot = 0; overshootAcc = 0; wrongShake = 0;
    autoTuftQueue = []; trail = [];
    // Build crisp guide canvas (tinted regions + crisp outlines + soft weave)
    guideCanvas = document.createElement('canvas');
    const S = 900; guideCanvas.width = S; guideCanvas.height = S;
    const g = guideCanvas.getContext('2d');
    const cell = S / GRID;
    g.fillStyle = '#fbf4e8'; g.fillRect(0, 0, S, S);
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const ci = bgInfo.grid[r * GRID + c];
        if (ci < 0) continue;
        g.fillStyle = d.palette[ci].hex;
        g.globalAlpha = 0.2;
        g.fillRect(c * cell, r * cell, cell + 0.5, cell + 0.5);
      }
    }
    g.globalAlpha = 1;
    // Soft fabric cross weave lines
    g.strokeStyle = 'rgba(150,120,100,0.035)'; g.lineWidth = 1;
    for (let k = 0; k <= S; k += cell / 2) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k, S); g.stroke();
      g.beginPath(); g.moveTo(0, k); g.lineTo(S, k); g.stroke();
    }
    // Crisp region outlines
    g.strokeStyle = 'rgba(84,45,58,0.62)'; g.lineWidth = 2.1; g.lineCap = 'round';
    g.beginPath();
    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const ci = bgInfo.grid[r * GRID + c]; if (ci < 0) continue;
        const px = c * cell, py = r * cell;
        const right = c + 1 < GRID ? bgInfo.grid[r * GRID + c + 1] : -1;
        const down = r + 1 < GRID ? bgInfo.grid[(r + 1) * GRID + c] : -1;
        if (right !== ci) { g.moveTo(px + cell, py); g.lineTo(px + cell, py + cell); }
        if (down !== ci) { g.moveTo(px, py + cell); g.lineTo(px + cell, py + cell); }
      }
    }
    g.stroke();
  }

  function getSuggestedColor() {
    const d = DESIGNS[level - 1];
    const info = Art.buildGrid(level - 1);
    let best = -1, bestRem = -1;
    for (let i = 0; i < d.palette.length; i++) {
      const rem = info.counts[i] - tuftCounts[i];
      if (rem > 0 && (best === -1 || i === selectedColor ? rem > bestRem : rem > bestRem)) { if (rem > bestRem) { bestRem = rem; best = i; } }
    }
    // Prefer the currently selected color while it still has cells so palette highlight stays steady
    if (selectedColor >= 0 && selectedColor < d.palette.length) {
      if (info.counts[selectedColor] - tuftCounts[selectedColor] > 0) return selectedColor;
    }
    return best >= 0 ? best : 0;
  }

  function startLevel(lv, m) {
    level = clamp(Math.round(lv) || 1, 1, 12);
    mode = m || 'rush';
    screen = 'play';
    phase = 'tuft';
    elapsed = 0; revealT = 0; starsEarned = 0; lastEarnedCoins = 0; revealStarsShown = 0;
    isGoldenRun = !!save.golden[level - 1];
    loadLevelData(level);
    cellGrid = Art.buildGrid(level - 1).grid;
    // Pick a colorful initial yarn (index 2 or 1) so first 3 seconds pop with color
    const pal = DESIGNS[level - 1].palette;
    selectedColor = pal.length > 2 ? 1 : 0;
    if (level === 1) selectedColor = 2; // Pink heart center for Cozy Heart
    particles = []; floaters = [];
    tuftingNow = false; trimmingNow = false; tuftHeld = false;
    computeLayout();
    toolX = L.hoopCx - L.innerR * 0.2; toolY = L.hoopCy - L.innerR * 0.1;
    lastToolX = toolX; lastToolY = toolY;
    pointerX = toolX; pointerY = toolY;
    userPaused = false; blurPaused = false;
    L = computeLayout();
    applyAudioGains();
  }

  function tuftPct() { return totalCells ? (totalTufted / totalCells) * 100 : 0; }
  function trimPct() {
    let sum = 0;
    for (let i = 0; i < GRID * GRID; i++) {
      if (tufted[i]) sum += clamp((1 - cellPile[i]) / 0.8, 0, 1);
    }
    return totalCells ? (sum / totalCells) * 100 : 0;
  }
  function colorPct(i) {
    const c = Art.buildGrid(level - 1).counts[i];
    return c ? (tuftCounts[i] / c) * 100 : 100;
  }

  function showToast(msg, dur) {
    lastToast = msg;
    toastUntil = simTime + (dur || 3.0);
  }

  function spawnParticles(x, y, n, color, kind) {
    for (let i = 0; i < n; i++) {
      if (particles.length > 520) particles.shift();
      const a = Math.random() * TAU, sp = 40 + Math.random() * 170;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.45 + Math.random() * 0.55, maxLife: 1,
        size: 3 + Math.random() * 5, color: color || '#ff8fab',
        kind: kind || 'fiber', rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12
      });
    }
  }

  function addFloater(text, x, y, color) {
    floaters.push({ text, x, y, life: 1.4, color: color || '#fff3d6' });
  }

  function tuftCell(idx) {
    if (tufted[idx] || cellGrid[idx] < 0) return false;
    const ci = cellGrid[idx];
    tufted[idx] = 1; cellPile[idx] = 1; cellPop[idx] = 1;
    tuftCounts[ci]++;
    totalTufted++;
    return true;
  }

  let cellGrid = new Int16Array(GRID * GRID).fill(-1);
  function syncCellGrid() { cellGrid = Art.buildGrid(level - 1).grid; }

  function checkColorCompletion() {
    const d = DESIGNS[level - 1];
    let allDone = true;
    for (let i = 0; i < d.palette.length; i++) {
      const done = colorPct(i) >= 99.999;
      if (done && !colorDoneShown[i]) {
        colorDoneShown[i] = true;
        sfxColorChime();
        // Sparkle burst over cells of this color
        let burst = 0;
        for (let k = 0; k < GRID * GRID && burst < 34; k++) {
          if (cellGrid[k] === i && k % 3 === 0) {
            const p = cellToCss(k);
            spawnParticles(p.x, p.y, 3, d.palette[i].light, 'spark');
            burst++;
          }
        }
        showToast(d.palette[i].name + ' yarn complete!');
      }
      if (!done) allDone = false;
    }
    const sg = getSuggestedColor();
    if (colorDoneShown[selectedColor] && sg !== selectedColor) selectedColor = sg;
    if (allDone || tuftPct() >= 99.999) {
      enterTrimPhase();
    }
  }

  function enterTrimPhase() {
    if (phase !== 'tuft') return;
    phase = 'trim';
    tuftingNow = false;
    sfxStage();
    showToast('Tufting complete! Trim the fluffy pile for a velvety finish', 3.6);
    applyAudioGains();
  }

  function cellToCss(idx) {
    const r = Math.floor(idx / GRID), c = idx % GRID;
    const ux = ((c + 0.5) / GRID * 2 - 1), uy = ((r + 0.5) / GRID * 2 - 1);
    return { x: L.hoopCx + ux * L.innerR, y: L.hoopCy + uy * L.innerR };
  }

  function tuftAtPoint(x, y, radiusScale) {
    if (phase !== 'tuft') return 0;
    const dx = x - L.hoopCx, dy = y - L.hoopCy;
    if (Math.hypot(dx, dy) > L.innerR * 1.02) return 0;
    const gx = (dx / L.innerR + 1) * 0.5 * GRID, gy = (dy / L.innerR + 1) * 0.5 * GRID;
    const rad = GRID * 0.064 * (radiusScale || 1);
    const r0 = Math.max(0, Math.floor(gy - rad - 1)), r1 = Math.min(GRID - 1, Math.ceil(gy + rad + 1));
    const c0 = Math.max(0, Math.floor(gx - rad - 1)), c1 = Math.min(GRID - 1, Math.ceil(gx + rad + 1));
    let added = 0, wrong = 0;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const idx = r * GRID + c;
        const ci = cellGrid[idx];
        if (ci < 0) continue;
        const d2 = (c + 0.5 - gx) * (c + 0.5 - gx) + (r + 0.5 - gy) * (r + 0.5 - gy);
        if (d2 > rad * rad) continue;
        if (!tufted[idx]) {
          if (ci === selectedColor) {
            if (tuftCell(idx)) added++;
          } else wrong++;
        }
      }
    }
    if (added > 0) {
      sfxTuftPop();
      const col = DESIGNS[level - 1].palette[selectedColor];
      const pCount = Math.min(10, 2 + Math.floor(added * 0.25));
      spawnParticles(x, y, pCount, Math.random() < 0.7 ? col.hex : col.light, 'fiber');
    }
    if (wrong > 0 && added === 0) {
      wrongShake = Math.min(1, wrongShake + 0.12);
      overshootAcc += wrong * 0.35;
      if (overshootAcc > 4) { overshoot += Math.floor(overshootAcc); overshootAcc = overshootAcc % 4; }
      if (simTime - wrongSoundCd > 0.35) { wrongSoundCd = simTime; sfxReject(); }
    }
    return added;
  }

  function trimAtPoint(x, y) {
    if (phase !== 'trim') return;
    const dx = x - L.hoopCx, dy = y - L.hoopCy;
    if (Math.hypot(dx, dy) > L.innerR * 1.04) return;
    const gx = (dx / L.innerR + 1) * 0.5 * GRID, gy = (dy / L.innerR + 1) * 0.5 * GRID;
    const rad = GRID * 0.088;
    const r0 = Math.max(0, Math.floor(gy - rad - 1)), r1 = Math.min(GRID - 1, Math.ceil(gy + rad + 1));
    const c0 = Math.max(0, Math.floor(gx - rad - 1)), c1 = Math.min(GRID - 1, Math.ceil(gx + rad + 1));
    let shaved = 0;
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const idx = r * GRID + c;
        if (cellGrid[idx] < 0) continue;
        const d2 = (c + 0.5 - gx) * (c + 0.5 - gx) + (r + 0.5 - gy) * (r + 0.5 - gy);
        if (d2 > rad * rad) continue;
        if (cellPile[idx] > 0.13) {
          const before = cellPile[idx];
          cellPile[idx] = lerp(cellPile[idx], 0.13, 0.42);
          shaved += before - cellPile[idx];
          if (Math.random() < 0.08) {
            const col = DESIGNS[level - 1].palette[cellGrid[idx]];
            spawnParticles(x + (Math.random() - 0.5) * 30, y, 1, col.hex, 'fuzz');
          }
        }
      }
    }
    trimmingNow = true;
  }

  function computeStars() {
    const target = DESIGNS[level - 1].targetTime;
    if (mode === 'zen') return overshoot < 80 ? 3 : 2;
    const timeOk = elapsed <= target;
    const precisionOk = overshoot <= 45;
    if (timeOk && precisionOk) return 3;
    if (elapsed <= target * 1.8 || overshoot <= 110) return 2;
    return 1;
  }

  function startReveal() {
    if (phase === 'reveal') return;
    phase = 'reveal';
    tuftingNow = false; trimmingNow = false; tuftHeld = false; toastUntil = 0;
    for (let i = 0; i < GRID * GRID; i++) if (tufted[i] && cellPile[i] > 0.34) cellPile[i] = 0.34;
    revealT = 0; revealStarsShown = 0;
    starsEarned = computeStars();
    lastEarnedCoins = 50;
    save.coins += 50;
    save.unlocked[level - 1] = true;
    save.bestStars[level - 1] = Math.max(save.bestStars[level - 1] || 0, starsEarned);
    if (level < 12) save.rushMax = Math.max(save.rushMax || 0, level);
    save.lastLevel = level < 12 ? level + 1 : 1;
    // Rare Golden Yarn unlock (18% chance, or guaranteed on level 12 first clear)
    if (!save.golden[level - 1] && (Math.random() < 0.18 || (level === 12 && !save.golden[11]))) {
      save.golden[level - 1] = true;
      isGoldenRun = true;
    }
    persist(true);
    sfxFanfare();
    const cx = L ? L.hoopCx : W / 2, cy = L ? L.hoopCy : H / 2;
    for (let i = 0; i < 90; i++) {
      const col = ['#ffd166', '#ef476f', '#2ec4b6', '#ff8fab', '#56c8f5', '#fff3dc'][i % 6];
      const a = Math.random() * TAU, sp = 90 + Math.random() * 340;
      particles.push({ x: cx, y: cy - 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 160, life: 2.2 + Math.random() * 1.4, maxLife: 3, size: 6 + Math.random() * 6, color: col, kind: i % 2 ? 'confetti' : 'spark', rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 12 });
    }
    addFloater('+50 Coins', cx, cy - (L ? L.hoopR : 200) * 0.42, '#ffd166');
    applyAudioGains();
  }

  function requestReward() {
    if (phase !== 'tuft') { showToast('Bonus auto-tuft is for the tufting stage'); return; }
    if (tuftPct() >= 99.5) { showToast('Rug is already fully tufted!'); return; }
    bridge.rewarded('auto-tuft-30-percent', function () {
      // Grant ONLY here (adViewed / GM rewarded:true / clean build)
      rewardCount++;
      save.coins += 50;
      persist(false);
      // Collect remaining untufted cells & fill 30% of remaining in a rapid cascade
      const rem = [];
      for (let i = 0; i < GRID * GRID; i++) if (cellGrid[i] >= 0 && !tufted[i]) rem.push(i);
      // Sort diagonally so cascade sweeps across pattern in coherent bands
      rem.sort((a, b) => ((a % GRID) + Math.floor(a / GRID) * 0.7) - ((b % GRID) + Math.floor(b / GRID) * 0.7));
      const n = Math.max(1, Math.ceil(rem.length * 0.3));
      // Take evenly across sorted list so cascade covers whole rug nicely
      autoTuftQueue = [];
      for (let k = 0; k < n; k++) autoTuftQueue.push(rem[Math.min(rem.length - 1, Math.floor(k * rem.length / n))]);
      showToast('+30% Auto-Tufted! +50 Coins', 3.6);
      addFloater('+50 Coins', L.hoopCx, L.hoopCy - L.innerR * 0.8, '#ffd166');
      sfxColorChime();
    }, function (reason) {
      showToast('Ad not available right now', 3.2);
      applyAudioGains();
    });
  }

  function goNextRug() {
    if (navBusy) return;
    navBusy = true;
    const nextLv = (level % 12) + 1;
    bridge.interstitial('next', 'next-rug', function () {
      navBusy = false;
      startLevel(nextLv, mode);
    });
  }

  // ---------------- Buttons & Input ----------------
  function buildButtons() {
    const btns = [];
    const rightEdge = L.portrait ? W - 10 : L.safeR - 8;
    if (adPauseCount > 0 || gmPaused || userPaused || blurPaused) {
      // Pause overlay modal buttons only (plus audio toggles)
      btns.push({ id: 'musicToggle', label: 'Music', x: rightEdge - 100, y: 10, w: 46, h: 46, kind: 'icon', icon: 'music', on: save.musicOn });
      btns.push({ id: 'sfxToggle', label: 'Sound', x: rightEdge - 46, y: 10, w: 46, h: 46, kind: 'icon', icon: 'sfx', on: save.sfxOn });
      const pw = Math.min(L.portrait ? W - 48 : L.safeW - 60, 380);
      const px = (W - pw) / 2, py = H / 2 - 86;
      btns.push({ id: 'resume', label: 'Resume', x: px + 22, y: py + 118, w: pw - 44, h: 48, kind: 'primary', color: '#2ec4b6' });
      btns.push({ id: 'restart', label: 'Restart', x: px + 22, y: py + 178, w: pw - 44, h: 46, kind: 'secondary' });
      return btns;
    }

    // Top HUD buttons
    if (screen === 'album') {
      btns.push({ id: 'back', label: 'Back', x: L.portrait ? 10 : L.safeL + 8, y: 10, w: 62, h: 46, kind: 'secondary' });
    } else if (screen === 'play') {
      btns.push({ id: 'home', label: 'Menu', x: L.portrait ? 10 : L.safeL + 8, y: 10, w: 46, h: 46, kind: 'icon', icon: 'home' });
    }
    btns.push({ id: 'sfxToggle', label: 'Sound', x: rightEdge - 46, y: 10, w: 46, h: 46, kind: 'icon', icon: 'sfx', on: save.sfxOn });
    btns.push({ id: 'musicToggle', label: 'Music', x: rightEdge - 100, y: 10, w: 46, h: 46, kind: 'icon', icon: 'music', on: save.musicOn });
    if (screen === 'play') {
      btns.push({ id: 'pauseBtn', label: 'Pause', x: rightEdge - 154, y: 10, w: 46, h: 46, kind: 'icon', icon: 'pause' });
    }

    if (screen === 'menu') {
      const bw = L.portrait ? Math.min(310, W - 44) : Math.min(300, L.safeW - 80);
      const bx = (W - bw) / 2;
      let playY, modeY, albumY;
      if (L.portrait) { playY = H * 0.59; modeY = playY + 72; albumY = modeY + 62; }
      else if (L.compact) { playY = 296; modeY = 356; albumY = 412; }
      else { playY = H * 0.55; modeY = playY + 68; albumY = modeY + 60; }
      btns.push({ id: 'play', label: 'Play', x: bx, y: playY, w: bw, h: 56, kind: 'primary', color: '#ef476f', fontPx: 26 });
      const gap = 12, mw = (bw - gap) / 2;
      btns.push({ id: 'playRush', label: 'Order Rush', x: bx, y: modeY, w: mw, h: 48, kind: 'secondary', fontPx: 16 });
      btns.push({ id: 'playZen', label: 'Cozy Zen', x: bx + mw + gap, y: modeY, w: mw, h: 48, kind: 'secondary', fontPx: 16 });
      btns.push({ id: 'collection', label: 'Album (' + unlockedCount() + '/12)', x: (W - Math.min(250, bw)) / 2, y: albumY, w: Math.min(250, bw), h: 48, kind: 'accent', fontPx: 17 });
    } else if (screen === 'collection') {
      const cols = L.portrait ? 3 : 4, rows = L.portrait ? 4 : 3;
      const gridW = L.portrait ? W - 28 : Math.min(L.safeW - 32, 720);
      const gx = (W - gridW) / 2;
      const topY = L.portrait ? 80 : 76, botY = H - 14;
      const gap = L.portrait ? 10 : 12;
      const cw = (gridW - gap * (cols - 1)) / cols, ch = (botY - topY - gap * (rows - 1)) / rows;
      for (let i = 0; i < 12; i++) {
        const r = Math.floor(i / cols), c = i % cols;
        btns.push({ id: 'card-' + i, label: DESIGNS[i].name, x: gx + c * (cw + gap), y: topY + r * (ch + gap), w: cw, h: ch, kind: 'card', idx: i });
      }
    } else if (screen === 'play') {
      const pal = DESIGNS[level - 1].palette;
      for (let i = 0; i < pal.length; i++) {
        btns.push({ id: 'color-' + i, label: pal[i].name, x: L.swX0 + i * (L.swW + L.swGap), y: L.swY, w: L.swW, h: L.swH, kind: 'swatch', colorIdx: i });
      }
      if (phase === 'tuft') {
        const rw = L.portrait ? Math.min(226, W - 164) : (L.compact ? 236 : 268);
        const tw = L.portrait ? (W - 20 - rw - 10) : (L.compact ? 152 : 176);
        const totalW = rw + tw + 10;
        const x0 = L.portrait ? 10 : (L.cx - totalW / 2);
        btns.push({ id: 'reward', label: 'Watch Ad: Auto-Tuft 30%', x: x0, y: L.actY, w: rw, h: L.actH, kind: 'gold', fontPx: L.portrait ? 13 : 14 });
        btns.push({ id: 'trimBtn', label: tuftPct() >= 95 ? 'Trim & Reveal' : ('Trim ' + Math.floor(tuftPct()) + '%'), x: x0 + rw + 10, y: L.actY, w: tw, h: L.actH, kind: tuftPct() >= 95 ? 'primary' : 'muted', color: '#2ec4b6', fontPx: 15 });
      } else if (phase === 'reveal') {
        const nw = L.portrait ? 200 : 220, rw2 = L.portrait ? 132 : 150, gap = 14;
        const x0 = L.cx - (nw + rw2 + gap) / 2;
        btns.push({ id: 'nextLevel', label: 'Next Rug', x: x0, y: L.actY, w: nw, h: L.actH + 2, kind: 'primary', color: '#ef476f', fontPx: 20 });
        btns.push({ id: 'replay', label: 'Replay', x: x0 + nw + gap, y: L.actY, w: rw2, h: L.actH + 2, kind: 'secondary', fontPx: 17 });
      }
    }
    lastButtons = btns;
    return btns;
  }

  function handleButton(id) {
    if (!id) return false;
    const aliases = { homeBtn: 'home', menuBtn: 'home', album: 'collection', albumBtn: 'collection', nextRug: 'nextLevel', retry: 'restart' };
    if (aliases[id]) id = aliases[id];
    if (id === 'musicToggle') { ensureAudio(); save.musicOn = !save.musicOn; persist(false); applyAudioGains(); return true; }
    if (id === 'sfxToggle') { ensureAudio(); save.sfxOn = !save.sfxOn; persist(false); applyAudioGains(); sfxClick(); return true; }

    if (adPauseCount > 0 || gmPaused) return false;
    if (userPaused || blurPaused) {
      if (id === 'restart') { userPaused = false; blurPaused = false; applyAudioGains(); startLevel(level, mode); return true; }
      blurPaused = false; userPaused = false; applyAudioGains(); return true;
    }

    sfxClick();
    if (id === 'play' || id === 'playRush') { startLevel(Math.min(11, save.rushMax || 0) + 1, 'rush'); return true; }
    if (id === 'playZen') { startLevel(Math.min(11, save.rushMax || 0) + 1, 'zen'); return true; }
    if (id === 'collection') { screen = 'collection'; userPaused = false; return true; }
    if (id === 'back' || id === 'home') { screen = 'menu'; phase = 'tuft'; tuftHeld = false; spaceHeld = false; tuftingNow = false; trimmingNow = false; applyAudioGains(); return true; }
    if (id === 'pauseBtn') { userPaused = true; tuftHeld = false; applyAudioGains(); return true; }
    if (id === 'resume') { userPaused = false; blurPaused = false; applyAudioGains(); return true; }
    if (id === 'restart') { startLevel(level, mode); return true; }
    if (id === 'replay') { startLevel(level, mode); return true; }
    if (id === 'reward') { requestReward(); return true; }
    if (id === 'trimBtn') {
      if (phase === 'tuft' && tuftPct() >= 95) enterTrimPhase();
      else if (phase === 'tuft') showToast('Tuft to 95% to unlock Trim & Reveal');
      return true;
    }
    if (id === 'nextLevel') { goNextRug(); return true; }
    if (id.indexOf('color-') === 0) {
      const ci = Number(id.slice(6));
      const pal = DESIGNS[level - 1].palette;
      if (ci >= 0 && ci < pal.length) { selectedColor = ci; spawnParticles(toolX, toolY, 5, pal[ci].light, 'spark'); }
      return true;
    }
    if (id.indexOf('card-') === 0) {
      const idx = Number(id.slice(5));
      if (idx >= 0 && idx < 12) {
        // Any design in Album can be tried immediately in Cozy Zen (and unlocked ones show stars)
        startLevel(idx + 1, 'zen');
      }
      return true;
    }
    return false;
  }

  function hitButton(vx, vy) {
    for (let i = lastButtons.length - 1; i >= 0; i--) {
      const b = lastButtons[i];
      if (vx >= b.x && vx <= b.x + b.w && vy >= b.y && vy <= b.y + b.h) return b.id;
    }
    return null;
  }

  function pointerDownCss(x, y) {
    ensureAudio();
    pointerX = x; pointerY = y;
    L = computeLayout();
    buildButtons();
    if (adPauseCount > 0 || gmPaused) return;
    if (blurPaused || userPaused) {
      const id = hitButton(x, y);
      if (id === 'musicToggle' || id === 'sfxToggle' || id === 'restart') handleButton(id);
      else { blurPaused = false; userPaused = false; applyAudioGains(); }
      return;
    }
    const id = hitButton(x, y);
    if (id) { handleButton(id); return; }
    if (screen === 'play' && (phase === 'tuft' || phase === 'trim')) {
      tuftHeld = true; spaceHeld = false;
      toolX = x; toolY = y; lastToolX = x; lastToolY = y;
      if (phase === 'tuft') { tuftAtPoint(x, y); checkColorCompletion(); }
      else trimAtPoint(x, y);
      applyAudioGains();
    }
  }
  function pointerMoveCss(x, y) {
    pointerX = x; pointerY = y;
  }
  function pointerUp() {
    tuftHeld = false;
    applyAudioGains();
  }

  window.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    pointerDownCss(e.clientX - r.left, e.clientY - r.top);
  });
  window.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointerMoveCss(e.clientX - r.left, e.clientY - r.top);
  });
  window.addEventListener('pointerup', pointerUp);
  window.addEventListener('pointercancel', pointerUp);
  window.addEventListener('blur', () => {
    if (screen === 'play') blurPaused = true;
    else blurPaused = true;
    tuftHeld = false; spaceHeld = false; tuftingNow = false; trimmingNow = false;
    applyAudioGains();
  });
  window.addEventListener('focus', () => { /* user tap/Space required to resume */ });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { blurPaused = true; tuftHeld = false; spaceHeld = false; tuftingNow = false; trimmingNow = false; }
    applyAudioGains();
  });

  window.addEventListener('keydown', (e) => {
    const code = e.code || '';
    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') e.preventDefault();
    ensureAudio();
    if (code === 'KeyM') { handleButton('musicToggle'); return; }
    if (code === 'KeyN' || code === 'KeyS') { handleButton('sfxToggle'); return; }
    if (code === 'Escape') {
      if (screen === 'play') { if (adPauseCount === 0 && gmPaused === false) { userPaused = !userPaused; blurPaused = false; tuftHeld = false; applyAudioGains(); } }
      else if (screen === 'collection') { screen = 'menu'; }
      return;
    }
    if (adPauseCount > 0 || gmPaused) return;
    if (blurPaused || userPaused) {
      if (code === 'Space' || code === 'Enter' || code === 'KeyR') { blurPaused = false; userPaused = false; applyAudioGains(); }
      return;
    }
    if (screen === 'menu') {
      if (code === 'Space' || code === 'Enter' || code === 'Digit1') { handleButton('play'); return; }
      if (code === 'Digit2') { handleButton('playZen'); return; }
      if (code === 'Digit3') { handleButton('collection'); return; }
    }
    if (code === 'KeyR' && screen === 'play') { handleButton('restart'); return; }
    if (screen === 'play' && code.indexOf('Digit') === 0) {
      const n = Number(code.slice(5)) - 1;
      if (n >= 0 && n < DESIGNS[level - 1].palette.length) selectedColor = n;
    }
    if (screen === 'play' && code === 'Space') { spaceHeld = true; }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') spaceHeld = false;
  });

  if (bridge && bridge.init) {
    bridge.init({
      setAdPaused,
      onExternalPause: function (flag) { gmPaused = !!flag; if (flag) { tuftHeld = false; spaceHeld = false; tuftingNow = false; trimmingNow = false; } applyAudioGains(); }
    });
  }

  // ---------------- Update Loop ----------------
  function trimmingHeldActive() { return phase === 'trim' && tuftHeld; }

  function update(dt) {
    simTime += dt;
    // Update particles always (menus stay alive too)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'confetti') { p.vy += 210 * dt; p.vx *= 0.985; p.rot += p.vr * dt; }
      else if (p.kind === 'fuzz') { p.vy += 130 * dt; p.vx *= 0.96; p.x += Math.sin(simTime * 8 + p.rot) * 22 * dt; p.rot += p.vr * dt * 0.4; }
      else if (p.kind === 'spark') { p.vy += 60 * dt; p.vx *= 0.95; }
      else { p.vy += 340 * dt; p.vx *= 0.97; p.rot += p.vr * dt; }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt; floaters[i].y -= 34 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }
    for (let i = 0; i < GRID * GRID; i++) if (cellPop[i] > 0) cellPop[i] = Math.max(0, cellPop[i] - dt * 5.5);
    if (wrongShake > 0) wrongShake = Math.max(0, wrongShake - dt * 4);

    if (isFrozen()) { tuftingNow = false; trimmingNow = false; applyAudioGains(); return; }

    // Ambient trail decay
    for (let i = trail.length - 1; i >= 0; i--) { trail[i].life -= dt; if (trail[i].life <= 0) trail.splice(i, 1); }

    // Auto-tuft cascade from reward (also progresses smoothly even if paused? No: frozen check above already stopped on ad pause)
    if (autoTuftQueue.length && screen === 'play' && phase === 'tuft') {
      const perTick = Math.max(8, Math.ceil(autoTuftQueue.length * 0.18));
      for (let k = 0; k < perTick && autoTuftQueue.length; k++) {
        const idx = autoTuftQueue.shift();
        if (!tufted[idx]) {
          const colBefore = cellGrid[idx];
          tufted[idx] = 1; cellPile[idx] = 1; cellPop[idx] = 1; tuftCounts[colBefore]++; totalTufted++;
          const p = cellToCss(idx);
          const col = DESIGNS[level - 1].palette[colBefore];
          spawnParticles(p.x, p.y, 2, col.light, 'spark');
          toolX = lerp(toolX, p.x, 0.4); toolY = lerp(toolY, p.y, 0.4);
          toolX = clamp(toolX, L.hoopCx - L.innerR * 0.85, L.hoopCx + L.innerR * 0.85);
          toolY = clamp(toolY, L.hoopCy - L.innerR * 0.85, L.hoopCy + L.innerR * 0.85);
        }
      }
      tuftingNow = true;
      sfxTuftPop();
      if (!autoTuftQueue.length) { tuftingNow = false; checkColorCompletion(); }
      applyAudioGains();
      return;
    }

    if (screen !== 'play') { tuftingNow = false; trimmingNow = false; return; }

    if (phase === 'reveal') {
      revealT += dt;
      const wantStars = Math.min(starsEarned, Math.floor(revealT / 0.42));
      if (wantStars > revealStarsShown) { revealStarsShown = wantStars; tone(660 + wantStars * 180, 0.35, 'triangle', 0.22); }
      for (let i = 0; i < GRID * GRID; i++) if (tufted[i] && cellPile[i] > 0.131) cellPile[i] = lerp(cellPile[i], 0.13, Math.min(1, dt * 9));
      // Continuous sparkle rain during glam reveal so frame is always alive
      if (Math.random() < dt * 22) {
        const a = Math.random() * TAU, rr2 = L.innerR * (0.2 + Math.random() * 0.95);
        spawnParticles(L.hoopCx + Math.cos(a) * rr2, L.hoopCy + Math.sin(a) * rr2, 2, Math.random() < 0.5 ? '#ffd166' : '#ffffff', 'spark');
      }
      if (Math.random() < dt * 14) {
        particles.push({ x: L.safeL + Math.random() * L.safeW, y: -10, vx: (Math.random() - 0.5) * 40, vy: 80 + Math.random() * 90, life: 4.5, color: ['#ffd166', '#ef476f', '#2ec4b6', '#ff8fab'][Math.floor(Math.random() * 4)], kind: 'confetti', size: 7, rot: 0, vr: 5 });
      }
      return;
    }

    elapsed += dt;
    if (phase === 'tuft') {
      const active = tuftHeld || spaceHeld;
      tuftingNow = active;
      if (spaceHeld && !tuftHeld) {
        // Auto-sweep Space assist over untufted cells of selected color
        const d = DESIGNS[level - 1];
        const info = Art.buildGrid(level - 1);
        if (info.counts[selectedColor] - tuftCounts[selectedColor] <= 0) selectedColor = getSuggestedColor();
        // Pick a target untufted cell of selected color, scan spiraling from simTime
        let found = -1, bestScore = 1e9;
        const startIdx = Math.floor(simTime * 7) % (GRID * GRID);
        for (let k = 0; k < GRID * GRID; k += 3) {
          const idx = (startIdx + k) % (GRID * GRID);
          if (cellGrid[idx] === selectedColor && !tufted[idx]) {
            const p = cellToCss(idx);
            const dist = Math.hypot(p.x - toolX, p.y - toolY);
            if (dist < bestScore) { bestScore = dist; found = idx; }
          }
        }
        if (found >= 0) {
          const tp = cellToCss(found);
          pointerX = tp.x + Math.sin(simTime * 9) * 12; pointerY = tp.y + Math.cos(simTime * 7) * 12;
        }
      }
      if (active) {
        if (tuftHeld) { toolX = pointerX; toolY = pointerY; }
        else { toolX = lerp(toolX, pointerX, 0.42); toolY = lerp(toolY, pointerY, 0.42); }
        // Interpolate along segment for continuous yarn trail
        const dist = Math.hypot(toolX - lastToolX, toolY - lastToolY);
        const steps = Math.max(1, Math.ceil(dist / (L.innerR * 0.03)));
        for (let s = 1; s <= steps; s++) {
          tuftAtPoint(lerp(lastToolX, toolX, s / steps), lerp(lastToolY, toolY, s / steps));
        }
        trail.push({ x: toolX, y: toolY, life: 0.65, color: DESIGNS[level - 1].palette[selectedColor].hex });
        lastToolX = toolX; lastToolY = toolY;
        checkColorCompletion();
      } else {
        lastToolX = toolX; lastToolY = toolY;
      }
    } else if (phase === 'trim') {
      let active = tuftHeld;
      if (spaceHeld && !tuftHeld) {
        active = true;
        const t = simTime * 2.8;
        pointerX = L.hoopCx + Math.sin(t) * L.innerR * 0.78;
        pointerY = L.hoopCy + Math.cos(t * 2) * L.innerR * 0.72;
      }
      trimmingNow = active;
      if (active) {
        if (tuftHeld) { toolX = pointerX; toolY = pointerY; }
        else { toolX = lerp(toolX, pointerX, 0.4); toolY = lerp(toolY, pointerY, 0.4); }
        const dist = Math.hypot(toolX - lastToolX, toolY - lastToolY);
        const steps = Math.max(1, Math.ceil(dist / (L.innerR * 0.03)));
        for (let s = 1; s <= steps; s++) trimAtPoint(lerp(lastToolX, toolX, s / steps), lerp(lastToolY, toolY, s / steps));
        // Relax partially sheared pile toward velvety target
        for (let i = 0; i < GRID * GRID; i++) if (tufted[i] && cellPile[i] < 0.45) cellPile[i] = lerp(cellPile[i], 0.13, dt * 3.5);
        lastToolX = toolX; lastToolY = toolY;
      } else { lastToolX = toolX; lastToolY = toolY; }
      if (trimPct() >= 90) startReveal();
    }
    applyAudioGains();
  }

  // ---------------- Background & Environment Art ----------------
  let bgCanvas = null, bgW = 0, bgH = 0;
  function buildBackground() {
    bgCanvas = document.createElement('canvas');
    bgCanvas.width = Math.max(1, Math.ceil(W)); bgCanvas.height = Math.max(1, Math.ceil(H));
    bgW = W; bgH = H;
    const g = bgCanvas.getContext('2d');
    const warm = g.createLinearGradient(0, 0, 0, H);
    warm.addColorStop(0, '#7a3f58'); warm.addColorStop(0.5, '#9b4f6d'); warm.addColorStop(1, '#6d354d');
    g.fillStyle = warm; g.fillRect(0, 0, W, H);
    // Warm wooden table planks in rich plum-terracotta craft studio tone
    const plankH = Math.max(58, H / 8);
    for (let py = 0; py < H + plankH; py += plankH) {
      const pg = g.createLinearGradient(0, py, 0, py + plankH);
      pg.addColorStop(0, '#b8735c'); pg.addColorStop(0.5, '#a86550'); pg.addColorStop(1, '#965744');
      g.fillStyle = pg; g.fillRect(0, py, W, plankH);
      g.fillStyle = 'rgba(70,30,28,0.28)'; g.fillRect(0, py + plankH - 2, W, 2);
      g.fillStyle = 'rgba(255,220,190,0.12)'; g.fillRect(0, py, W, 2);
      // Wood grain curves
      g.strokeStyle = 'rgba(112,52,38,0.16)'; g.lineWidth = 1.4;
      for (let k = 0; k < 5; k++) {
        const gy = py + (k + 0.5) * (plankH / 5);
        g.beginPath();
        for (let x = 0; x <= W; x += 40) {
          const yy = gy + Math.sin(x * 0.012 + py * 0.3 + k) * 3.5;
          if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
        }
        g.stroke();
      }
    }
    // Soft warm spotlight vignette in center
    const rad = g.createRadialGradient(W * 0.5, H * 0.46, Math.min(W, H) * 0.1, W * 0.5, H * 0.5, Math.max(W, H) * 0.68);
    rad.addColorStop(0, 'rgba(255,240,214,0.28)'); rad.addColorStop(0.55, 'rgba(255,230,200,0.06)'); rad.addColorStop(1, 'rgba(46,16,34,0.36)');
    g.fillStyle = rad; g.fillRect(0, 0, W, H);
  }

  function drawSideDecor(g) {
    // Decorative yarn balls, spools & scissors on side regions (never overlapping core stage, no text)
    if (!L.portrait) {
      const outerL = Math.max(0, L.safeL - 6), outerR = Math.min(W, L.safeR + 6);
      if (outerL > 95) {
        Art.drawYarnBall(g, outerL * 0.42, H * 0.2, Math.min(44, outerL * 0.22), DESIGNS[level - 1].palette[1], simTime * 0.08);
        Art.drawYarnBall(g, outerL * 0.62, H * 0.36, Math.min(30, outerL * 0.15), { hex: '#2ec4b6', dark: '#179c8f', light: '#7ce8dc', deeper: '#0f6e65', pale: '#baf5ef' }, -simTime * 0.06);
        Art.drawSpool(g, outerL * 0.48, H * 0.72, Math.min(1.3, outerL / 130), DESIGNS[level - 1].palette[2]);
        Art.drawScissors(g, outerL * 0.4, H * 0.88, 0.85, 0.35);
        // Curly yarn trail connecting balls
        g.strokeStyle = DESIGNS[level - 1].palette[1].hex; g.lineWidth = 4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(outerL * 0.42, H * 0.2 + 40);
        g.bezierCurveTo(outerL * 0.15, H * 0.48, outerL * 0.95, H * 0.5, outerL * 0.62, H * 0.72 - 40); g.stroke();
      }
      const wR = W - outerR;
      if (wR > 95) {
        const cx2 = outerR + wR * 0.5;
        Art.drawYarnBall(g, outerR + wR * 0.56, H * 0.24, Math.min(46, wR * 0.24), { hex: '#ffd166', dark: '#d9a428', light: '#ffe599', deeper: '#b07d14', pale: '#fff0bd' }, simTime * 0.05);
        Art.drawYarnBall(g, outerR + wR * 0.36, H * 0.42, Math.min(32, wR * 0.16), DESIGNS[level - 1].palette[0], simTime * 0.07);
        Art.drawSpool(g, cx2, H * 0.75, Math.min(1.25, wR / 135), { hex: '#56c8f5', dark: '#2b98c4', light: '#9be3ff', deeper: '#1f759c', pale: '#c8f1ff' });
        Art.drawScissors(g, outerR + wR * 0.62, H * 0.9, 0.8, -0.45);
      }
    }
  }

  // ---------------- Rendering ----------------
  function drawHoopScene(g) {
    const cx = L.hoopCx + (wrongShake > 0 ? Math.sin(simTime * 70) * 4 * wrongShake : 0);
    const cy = L.hoopCy;
    const R = L.hoopR, innerR = L.innerR;
    const isReveal = phase === 'reveal';
    const lift = isReveal ? Math.sin(Math.min(1, revealT / 0.7) * Math.PI * 0.5) * (R * 0.05) + Math.sin(simTime * 2.4) * 4 : 0;
    const tiltScale = isReveal ? 1 + Math.sin(Math.min(1, revealT / 0.7) * Math.PI) * 0.04 : 1;
    const pal = DESIGNS[level - 1].palette;

    g.save();
    // Soft circular placemat under hoop
    g.fillStyle = 'rgba(255,244,226,0.16)';
    g.beginPath(); g.arc(L.hoopCx, cy, R * 1.14, 0, TAU); g.fill();
    // Ground shadow (stronger when rug lifts in reveal)
    g.fillStyle = isReveal ? 'rgba(42,16,30,0.32)' : 'rgba(42,16,30,0.25)';
    g.beginPath(); g.ellipse(L.hoopCx, cy + R * (isReveal ? 1.06 : 0.08), R * (isReveal ? 1.04 : 1.03), R * (isReveal ? 0.34 : 0.99), 0, 0, TAU);
    if (!isReveal) { /* full circle shadow */ }
    g.fill();
    if (isReveal) {
      // Re-draw a soft rectangular shadow footprint
      g.fillStyle = 'rgba(42,16,30,0.18)';
      g.beginPath(); g.ellipse(L.hoopCx, cy + R * 1.02, R * 0.9, R * 0.16, 0, 0, TAU); g.fill();
    }

    g.translate(L.hoopCx, cy - lift);
    g.scale(tiltScale, tiltScale * (isReveal ? 1 : 1));
    g.translate(-L.hoopCx, -cy);

    // Golden glow halo if golden yarn unlocked
    if (isGoldenRun) {
      const gg = g.createRadialGradient(cx, cy, innerR * 0.8, cx, cy, R * 1.22);
      gg.addColorStop(0, 'rgba(255,205,70,0)'); gg.addColorStop(0.6, 'rgba(255,205,70,0.35)'); gg.addColorStop(1, 'rgba(255,205,70,0)');
      g.fillStyle = gg; g.beginPath(); g.arc(cx, cy, R * 1.22, 0, TAU); g.fill();
    }

    // Drop shadow under hoop
    g.fillStyle = 'rgba(48,20,30,0.28)';
    g.beginPath(); g.arc(L.hoopCx + 3, cy + R * 0.06, R * 1.03, 0, TAU); g.fill();
    // Beechwood outer hoop ring
    const wg = g.createLinearGradient(L.hoopCx - R, cy - R, L.hoopCx + R, cy + R);
    wg.addColorStop(0, '#f0c58c'); wg.addColorStop(0.45, '#ce9353'); wg.addColorStop(1, '#8e5729');
    g.fillStyle = wg; g.beginPath(); g.arc(L.hoopCx, cy, R, 0, TAU); g.fill();
    g.strokeStyle = '#6e3f1c'; g.lineWidth = Math.max(2, R * 0.016); g.stroke();

    // Brass clamp at top
    g.save(); g.translate(L.hoopCx, cy - R);
    g.fillStyle = '#a8742c'; rr(g, -R * 0.095, -R * 0.1, R * 0.19, R * 0.15, R * 0.03); g.fill();
    g.fillStyle = '#ecd07a'; rr(g, -R * 0.08, -R * 0.09, R * 0.16, R * 0.05, R * 0.02); g.fill();
    g.fillStyle = '#d8a94e'; g.fillRect(-R * 0.028, -R * 0.15, R * 0.056, R * 0.07);
    g.beginPath(); g.arc(0, -R * 0.155, R * 0.055, 0, TAU); g.fill();
    g.restore();

    // Inner cloth circle
    const clothG = g.createRadialGradient(L.hoopCx - innerR * 0.2, cy - innerR * 0.25, innerR * 0.1, L.hoopCx, cy, innerR);
    clothG.addColorStop(0, '#fffaf1'); clothG.addColorStop(1, '#ecdfc9');
    g.fillStyle = clothG; g.beginPath(); g.arc(L.hoopCx, cy, innerR, 0, TAU); g.fill();

    // Clip to canvas circle for cells
    g.save();
    g.beginPath(); g.arc(L.hoopCx, cy, innerR, 0, TAU); g.clip();
    // Draw pattern guide canvas
    if (guideCanvas) g.drawImage(guideCanvas, L.hoopCx - innerR, cy - innerR, innerR * 2, innerR * 2);

    const cs = (innerR * 2) / GRID;
    const x0 = L.hoopCx - innerR, y0 = cy - innerR;
    const suggested = getSuggestedColor();
    const pulse = 0.5 + 0.5 * Math.sin(simTime * 4.5);

    // Subtle highlight on untufted cells of currently selected yarn so players know where to drag
    if (phase === 'tuft') {
      g.fillStyle = pal[selectedColor].hex;
      g.globalAlpha = 0.1 + 0.06 * pulse;
      for (let i = 0; i < GRID * GRID; i++) {
        if (!tufted[i] && cellGrid[i] === selectedColor) {
          const c = i % GRID, r = Math.floor(i / GRID);
          g.fillRect(x0 + c * cs - 0.3, y0 + r * cs - 0.3, cs + 0.6, cs + 0.6);
        }
      }
      g.globalAlpha = 1;
    }

    // Draw tufted cells: velvety flat base + fuzzy pile layer scaled by pile height & pop bounce
    for (let i = 0; i < GRID * GRID; i++) {
      if (!tufted[i]) continue;
      const col = pal[cellGrid[i]];
      const c = i % GRID, r = Math.floor(i / GRID);
      const px = x0 + (c + 0.5) * cs, py = y0 + (r + 0.5) * cs;
      const pile = cellPile[i];
      const popS = 1 + cellPop[i] * 0.35;
      const sc = (0.62 + pile * 0.62) * popS;
      if (pile >= 0.72) {
        g.drawImage(Art.getTuftSprite(col, 'fuzzy'), px - cs * sc, py - cs * sc, cs * 2 * sc, cs * 2 * sc);
      } else {
        // Fuzzy underneath, saturated velvety flat finish crossfading on top
        g.drawImage(Art.getTuftSprite(col, 'fuzzy'), px - cs * sc, py - cs * sc, cs * 2 * sc, cs * 2 * sc);
        const fa = clamp((0.72 - pile) / 0.3, 0, 1);
        g.globalAlpha = fa;
        g.drawImage(Art.getTuftSprite(col, 'flat'), px - cs * 0.64, py - cs * 0.64, cs * 1.28, cs * 1.28);
        g.globalAlpha = 1;
      }
    }

    // Velvety sheen sweep across shaved areas during trim/reveal
    if (phase === 'trim' || phase === 'reveal') {
      const sweep = ((simTime * 0.55) % 1.8) - 0.4;
      const sg = g.createLinearGradient(L.hoopCx - innerR + sweep * innerR * 2 - innerR * 0.3, cy - innerR, L.hoopCx - innerR + sweep * innerR * 2 + innerR * 0.3, cy + innerR);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.14)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = sg; g.fillRect(L.hoopCx - innerR, cy - innerR, innerR * 2, innerR * 2);
    }
    if (isGoldenRun) {
      g.strokeStyle = 'rgba(255,214,90,0.65)'; g.lineWidth = innerR * 0.04;
      g.beginPath(); g.arc(L.hoopCx, cy, innerR * 0.96, 0, TAU); g.stroke();
    }
    g.restore();

    // Inner hoop rim dark line + wood highlight
    g.strokeStyle = 'rgba(84,46,20,0.45)'; g.lineWidth = Math.max(2, R * 0.024);
    g.beginPath(); g.arc(L.hoopCx, cy, innerR + R * 0.012, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,236,198,0.5)'; g.lineWidth = Math.max(1.5, R * 0.012);
    g.beginPath(); g.arc(L.hoopCx, cy, R * 0.95, Math.PI * 0.85, Math.PI * 1.75); g.stroke();

    // Circular progress ring around outer hoop (progress of current phase)
    const ringP = phase === 'tuft' ? tuftPct() / 100 : (phase === 'trim' ? trimPct() / 100 : 1);
    if (phase !== 'reveal') {
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = Math.max(4, R * 0.026); g.lineCap = 'round';
      g.beginPath(); g.arc(L.hoopCx, cy, R * 1.065, 0, TAU); g.stroke();
      g.strokeStyle = phase === 'tuft' ? pal[selectedColor].light : '#5eead4';
      g.beginPath(); g.arc(L.hoopCx, cy, R * 1.065, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(ringP, 0, 1)); g.stroke();
      // Progress % badge on bottom-right of hoop ring
      const bx = L.hoopCx + R * 0.78, by = cy + R * 0.78;
      const bw2 = Math.max(62, R * 0.44), bh2 = Math.max(30, R * 0.2);
      g.fillStyle = '#3d1c2d'; rr(g, bx - bw2 / 2, by - bh2 / 2, bw2, bh2, bh2 / 2); g.fill();
      g.strokeStyle = pal[selectedColor].light; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#fff7e8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      Art.fitFont(g, Math.floor(ringP * 100) + '%', bw2 - 10, bh2 * 0.56, 900);
      g.fillText(Math.floor(ringP * 100) + '%', bx, by + 1);
    }

    // Particles (world space)
    for (const p of particles) {
      const a = clamp(p.life / 0.5, 0, 1);
      g.globalAlpha = a;
      if (p.kind === 'spark') {
        Art.sparkle(g, p.x, p.y, p.size * 1.5, p.color);
      } else if (p.kind === 'confetti') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
        g.fillStyle = p.color; g.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
        g.restore();
      } else if (p.kind === 'fuzz') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot);
        g.strokeStyle = p.color; g.lineWidth = 2.4; g.lineCap = 'round';
        g.beginPath(); g.moveTo(-p.size, 0); g.quadraticCurveTo(0, -p.size * 0.8, p.size, 0); g.stroke();
        g.restore();
      } else {
        g.fillStyle = p.color;
        g.beginPath(); g.arc(p.x, p.y, p.size * 0.6, 0, TAU); g.fill();
      }
    }
    g.globalAlpha = 1;

    // Tools on top during active play phases (not during reveal)
    if (phase === 'tuft' || phase === 'trim') {
      const col = pal[selectedColor];
      // Yarn thread trail
      if (trail.length > 1) {
        g.strokeStyle = trail[trail.length - 1].color; g.lineWidth = Math.max(2.5, L.innerR * 0.018); g.lineCap = 'round';
        g.beginPath(); g.moveTo(trail[0].x, trail[0].y);
        for (let i = 1; i < trail.length; i++) g.lineTo(trail[i].x, trail[i].y);
        g.globalAlpha = 0.75; g.stroke(); g.globalAlpha = 1;
      }
      const showTool = tuftingNow || tuftHeld || spaceHeld || (pointerX > 0);
      if (showTool) {
        if (phase === 'tuft') {
          // Yarn strand from top of hoop feeding into gun
          const gunScale = clamp(L.innerR / 155, 0.65, 1.35);
          g.strokeStyle = col.hex; g.lineWidth = Math.max(3, 4.5 * gunScale); g.lineCap = 'round';
          g.beginPath(); g.moveTo(L.hoopCx - L.innerR * 0.1, L.hoopCy - L.innerR * 1.05);
          g.quadraticCurveTo(toolX + 60 * gunScale, toolY - 95 * gunScale, toolX + 38 * gunScale, toolY - 52 * gunScale);
          g.stroke();
          Art.drawTuftingGun(g, toolX, toolY, gunScale, col, tuftingNow || tuftHeld, simTime, -0.86);
        } else {
          const tScale = clamp(L.innerR / 150, 0.62, 1.25);
          Art.drawTrimmer(g, toolX, toolY, tScale, trimmingNow, simTime);
        }
      }
    }
    g.restore();

    // Reveal banner & stars drawn outside hoop transform
    if (isReveal) {
      drawRevealOverlay(g);
    }
  }

  function drawRevealOverlay(g) {
    const cx = L.hoopCx;
    const pop = clamp(revealT / 0.35, 0, 1);
    // Glam badge above hoop inside safe area
    const by = Math.max(L.topLimit + 32, L.hoopCy - L.hoopR + 12);
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const label = 'REVEAL!';
    Art.fitFont(g, label, Math.min(L.safeW - 40, 360), L.compact ? 30 : 38, 900);
    const tw = g.measureText(label).width + 60;
    g.fillStyle = '#5c1f3d'; rr(g, cx - tw / 2, by - 22, tw, 44, 22); g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ffd166'; g.fillText(label, cx, by + 1);

    // Stars row overlapping bottom-center of hoop rim or above buttons
    const starY = Math.min(L.botLimit + 6, L.swY - 26);
    for (let i = 0; i < 3; i++) {
      const sx = cx + (i - 1) * (L.portrait ? 58 : 66);
      const shown = i < revealStarsShown;
      const r = (shown ? 24 : 20) * (shown ? (1 + Math.max(0, 0.4 - (revealT - i * 0.42)) * 1.6) : 1);
      Art.drawStar(g, sx, starY, r, shown ? (i === 1 ? '#ffe066' : '#ffd166') : 'rgba(60,25,45,0.45)', '#fff7e0', 2.5);
    }
    g.restore();
  }

  function drawTopHudInfo(g) {
    // Non-interactive info pills inside safe area (no button overlap)
    if (screen === 'play') {
      const d = DESIGNS[level - 1];
      const leftX = L.portrait ? 62 : (L.safeL + 66);
      const rightBtnsX = (L.portrait ? (W - 10) : (L.safeR - 8)) - 154;
      const availW = Math.max(120, rightBtnsX - leftX - 12);
      const pillW = Math.min(L.portrait ? 158 : 340, availW);
      const px = leftX + 6, py = 14, ph = 38;
      g.fillStyle = 'rgba(56,24,40,0.78)'; rr(g, px, py, pillW, ph, 19); g.fill();
      g.strokeStyle = 'rgba(255,214,102,0.45)'; g.lineWidth = 1.5; g.stroke();
      // Coin icon
      g.fillStyle = '#ffd166'; g.beginPath(); g.arc(px + 20, py + ph / 2, 10, 0, TAU); g.fill();
      g.fillStyle = '#a86e14'; g.font = '900 12px "Trebuchet MS", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', px + 20, py + ph / 2 + 1);
      g.fillStyle = '#fff6e5'; g.textAlign = 'left';
      Art.fitFont(g, save.coins + '', pillW * 0.28, 16, 900);
      g.fillText(save.coins + '', px + 35, py + ph / 2 + 1);

      if (!L.portrait && pillW > 210) {
        g.fillStyle = '#ffd166'; g.textAlign = 'right';
        const tag = (mode === 'rush' ? 'Order #' + level : 'Cozy Zen') + ' · ' + d.name;
        Art.fitFont(g, tag, pillW * 0.58, 14, 800);
        g.fillText(tag, px + pillW - 12, py + ph / 2 + 1);
      }

      // Progress bar strip (landscape below HUD / portrait below HUD)
      if (!L.portrait) {
        const barY = L.compact ? 60 : 62, barH = L.compact ? 22 : 26;
        const barW = Math.min(L.safeW - 48, L.showCards ? L.safeW * 0.62 : L.safeW - 48);
        const bx = L.cx - barW / 2;
        g.fillStyle = 'rgba(54,22,38,0.78)'; rr(g, bx, barY, barW, barH, barH / 2); g.fill();
        const pct = phase === 'tuft' ? tuftPct() : (phase === 'trim' ? trimPct() : 100);
        const pcol = phase === 'trim' ? '#2ec4b6' : (phase === 'reveal' ? '#c85a7c' : DESIGNS[level - 1].palette[selectedColor].hex);
        if (pct > 0.5) { g.fillStyle = pcol; rr(g, bx + 3, barY + 3, Math.max(8, (barW - 6) * clamp(pct / 100, 0, 1)), barH - 6, (barH - 6) / 2); g.fill(); }
        g.save(); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const label = phase === 'tuft' ? ('Tufting ' + Math.floor(pct) + '% · ' + DESIGNS[level - 1].palette[selectedColor].name + ' yarn') : (phase === 'trim' ? ('Trimming ' + Math.floor(pct) + '% · Carpet Trimmer') : ('REVEAL!  ' + starsEarned + ' Stars'));
        Art.fitFont(g, label, barW - 20, L.compact ? 13 : 14, 900);
        g.strokeStyle = 'rgba(54,22,38,0.85)'; g.lineWidth = 3; g.strokeText(label, L.cx, barY + barH / 2 + 1);
        g.fillStyle = '#fff8ec'; g.fillText(label, L.cx, barY + barH / 2 + 1);
        g.restore();
      } else {
        const barY = 62, barW = W - 36, bx = 18;
        g.fillStyle = 'rgba(54,22,38,0.78)'; rr(g, bx, barY, barW, 32, 16); g.fill();
        const pct = phase === 'tuft' ? tuftPct() : (phase === 'trim' ? trimPct() : 100);
        const pcol = phase === 'trim' ? '#2ec4b6' : (phase === 'reveal' ? '#c85a7c' : DESIGNS[level - 1].palette[selectedColor].hex);
        if (pct > 0.5) { g.fillStyle = pcol; rr(g, bx + 3, barY + 3, Math.max(10, (barW - 6) * clamp(pct / 100, 0, 1)), 26, 13); g.fill(); }
        g.save(); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const tag = (mode === 'rush' ? 'Order #' + level : 'Zen') + ' · ' + d.name + '  ' + Math.floor(pct) + '%';
        Art.fitFont(g, tag, barW - 18, 14, 900);
        g.strokeStyle = 'rgba(54,22,38,0.85)'; g.lineWidth = 3; g.strokeText(tag, L.cx, barY + 16);
        g.fillStyle = '#fff8ec'; g.fillText(tag, L.cx, barY + 16);
        g.restore();
      }

      // Side cards on wide landscape (all inside central 75%)
      if (L.showCards) {
        const cw = L.cardW;
        const lx = L.safeL + 10, cy0 = L.hoopCy - L.hoopR * 0.92;
        const ch = Math.min(L.hoopR * 1.5, 250);
        // Left: Order card
        g.fillStyle = 'rgba(255,248,236,0.95)'; rr(g, lx, cy0, cw, ch, 20); g.fill();
        g.strokeStyle = '#d69a73'; g.lineWidth = 3; g.stroke();
        g.drawImage(Art.getThumbnail(level - 1, isGoldenRun), lx + cw / 2 - cw * 0.28, cy0 + 10, cw * 0.56, cw * 0.56);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#5c2a42';
        Art.fitFont(g, (mode === 'rush' ? 'Order #' + level : 'Design #' + level), cw - 16, 13, 800);
        g.fillText(mode === 'rush' ? 'Order #' + level : 'Design #' + level, lx + cw / 2, cy0 + cw * 0.62 + 6);
        Art.fitFont(g, d.name, cw - 16, 17, 900);
        g.fillText(d.name, lx + cw / 2, cy0 + cw * 0.62 + 26);
        g.fillStyle = '#8d5468'; Art.fitFont(g, mode === 'rush' ? ('3★ target: ' + d.targetTime + 's') : 'Relaxed Cozy Zen', cw - 20, 12, 700);
        g.fillText(mode === 'rush' ? ('3★ target: ' + d.targetTime + 's') : 'Relaxed Cozy Zen', lx + cw / 2, cy0 + cw * 0.62 + 46);
        if (mode === 'rush') {
          g.fillStyle = '#5c2a42'; Art.fitFont(g, 'Time: ' + Math.floor(elapsed) + 's', cw - 20, 14, 800);
          g.fillText('Time: ' + Math.floor(elapsed) + 's', lx + cw / 2, cy0 + ch - 22);
        }

        // Right: Per-color yarn progress card
        const rx = L.safeR - 10 - cw;
        g.fillStyle = 'rgba(255,248,236,0.95)'; rr(g, rx, cy0, cw, ch, 20); g.fill();
        g.strokeStyle = '#d69a73'; g.lineWidth = 3; g.stroke();
        g.fillStyle = '#5c2a42'; g.font = '900 14px "Trebuchet MS", Arial, sans-serif'; g.textAlign = 'left';
        g.fillText('Yarn Progress', rx + 16, cy0 + 24);
        const pal = d.palette;
        const rowH = Math.min(32, (ch - 44) / pal.length);
        for (let i = 0; i < pal.length; i++) {
          const yy = cy0 + 44 + i * rowH;
          g.fillStyle = pal[i].hex; g.beginPath(); g.arc(rx + 22, yy + rowH / 2, 8, 0, TAU); g.fill();
          g.strokeStyle = pal[i].dark; g.lineWidth = 1.5; g.stroke();
          const bxx = rx + 38, bww = cw - 92;
          g.fillStyle = 'rgba(92,42,66,0.14)'; rr(g, bxx, yy + rowH / 2 - 5, bww, 10, 5); g.fill();
          const cp = colorPct(i);
          if (cp > 1) { g.fillStyle = pal[i].hex; rr(g, bxx, yy + rowH / 2 - 5, Math.max(6, bww * cp / 100), 10, 5); g.fill(); }
          g.fillStyle = '#5c2a42'; g.textAlign = 'right'; Art.fitFont(g, Math.floor(cp) + '%', 40, 12, 900);
          g.fillText(Math.floor(cp) + '%', rx + cw - 12, yy + rowH / 2 + 1);
          g.textAlign = 'left';
        }
      }

      // Portrait extra decorative/info cards above & below hoop so vertical space is rich
      if (L.portrait) {
        const topCardBottom = L.hoopCy - L.hoopR * 1.15 - 8;
        const cardTop = 100;
        if (topCardBottom - cardTop > 34) {
          const hh = Math.min(66, topCardBottom - cardTop);
          g.fillStyle = 'rgba(255,248,236,0.93)'; rr(g, 16, cardTop, W - 32, hh, 16); g.fill();
          g.strokeStyle = '#d69a73'; g.lineWidth = 2; g.stroke();
          g.drawImage(Art.getThumbnail(level - 1, false), 24, cardTop + 5, hh - 10, hh - 10);
          g.fillStyle = '#5c2a42'; g.textAlign = 'left'; g.textBaseline = 'middle';
          Art.fitFont(g, (mode === 'rush' ? 'Order #' + level : 'Cozy Zen') + ': ' + d.name, W - 130, 15, 900);
          g.fillText((mode === 'rush' ? 'Order #' + level : 'Cozy Zen') + ': ' + d.name, hh + 24, cardTop + hh * 0.35);
          g.fillStyle = '#8d5468';
          const tip = phase === 'tuft' ? ('Drag with ' + d.palette[selectedColor].name + ' yarn!') : (phase === 'trim' ? 'Shave fuzzy pile smooth!' : 'Velvety masterpiece!');
          Art.fitFont(g, tip, W - 130, 13, 700);
          g.fillText(tip, hh + 24, cardTop + hh * 0.73);
        }
        // Palette header strip just above swatches
        const aboveSwY = L.swY - 34;
        if (phase !== 'reveal' && aboveSwY - (L.hoopCy + L.hoopR) > 22) {
          const sy = (L.hoopCy + L.hoopR + L.swY) / 2;
          g.fillStyle = 'rgba(56,24,40,0.78)'; rr(g, 22, sy - 14, W - 44, 28, 14); g.fill();
          g.fillStyle = '#fff3dc'; g.textAlign = 'center';
          const txt = phase === 'tuft' ? ('Yarn: ' + d.palette[selectedColor].name + ' · Tap color below') : (phase === 'trim' ? ('Trimming Pile ' + Math.floor(trimPct()) + '% · Shave smooth!') : 'Star finish unlocked!');
          Art.fitFont(g, txt, W - 60, 13, 800);
          g.fillText(txt, W / 2, sy + 1);
        }
      } else {
        // Landscape tool strip below hoop (between hoop bottom and swatches)
        const gapY = phase === 'reveal' ? 0 : L.swY - (L.hoopCy + L.hoopR);
        if (gapY > 20) {
          const ty = (L.swY + L.hoopCy + L.hoopR) / 2;
          g.fillStyle = 'rgba(56,24,40,0.8)'; rr(g, L.cx - Math.min(280, L.safeW * 0.44), ty - 15, Math.min(560, L.safeW * 0.88), 30, 15); g.fill();
          g.fillStyle = '#fff3dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
          const txt = phase === 'tuft' ? ('Tool: Tufting Gun · ' + d.palette[selectedColor].name + ' yarn · Hold & drag') : (phase === 'trim' ? ('Tool: Carpet Trimmer · ' + Math.floor(trimPct()) + '% trimmed') : 'Finished with love!');
          Art.fitFont(g, txt, Math.min(530, L.safeW * 0.84), 13, 800);
          g.fillText(txt, L.cx, ty + 1);
        }
      }

      // Palette swatch labels (drawn in drawButtons for buttons) — extra palette name label row is inside buttons
      if (phase === 'trim' && !L.portrait) {
        // Bottom trim hint pill where buttons row is
        g.fillStyle = 'rgba(56,24,40,0.82)'; rr(g, L.cx - Math.min(250, L.safeW * 0.4), L.actY, Math.min(500, L.safeW * 0.8), L.actH, 22); g.fill();
        g.strokeStyle = '#5eead4'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#ecfeff'; g.textAlign = 'center';
        const msg = trimPct() >= 90 ? 'Revealing!' : ('Drag trimmer to shave pile · ' + Math.floor(trimPct()) + '% / 90%');
        Art.fitFont(g, msg, L.safeW * 0.8 - 24, 15, 900);
        g.fillText(msg, L.cx, L.actY + L.actH / 2 + 1);
      } else if (phase === 'trim' && L.portrait) {
        g.fillStyle = 'rgba(56,24,40,0.85)'; rr(g, 14, L.actY, W - 28, L.actH, 20); g.fill();
        g.strokeStyle = '#5eead4'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#ecfeff'; g.textAlign = 'center';
        Art.fitFont(g, 'Shave pile smooth · ' + Math.floor(trimPct()) + '%', W - 50, 15, 900);
        g.fillText('Shave pile smooth · ' + Math.floor(trimPct()) + '%', W / 2, L.actY + L.actH / 2 + 1);
      }
      if (phase === 'reveal') {
        const infoY = L.actY + L.actH + 18;
        if (H - infoY > 30) {
          g.fillStyle = '#fff6dc'; g.textAlign = 'center'; g.textBaseline = 'middle';
          const t = '+' + lastEarnedCoins + ' Coins  ·  ' + (isGoldenRun ? 'Golden Yarn!' : DESIGNS[level - 1].name + ' unlocked!');
          Art.fitFont(g, t, L.safeW - 40, 15, 900);
          g.fillText(t, L.cx, infoY + 6);
        }
      }
    }
  }

  function drawMenu(g) {
    const d = DESIGNS[0];
    // Animated sparkles backdrop
    for (let i = 0; i < 18; i++) {
      const sx = L.cx + Math.sin(i * 2.7 + simTime * 0.5) * (L.safeW * 0.44);
      const sy = (H * (0.12 + ((i * 0.061 + simTime * 0.02) % 0.78)));
      Art.sparkle(g, sx, sy, 6 + (i % 4) * 3, i % 2 ? 'rgba(255,214,102,0.65)' : 'rgba(255,182,206,0.6)');
    }
    // Decorative side yarn on menu too
    const cx = L.cx;
    const titleY = L.portrait ? 112 : (L.compact ? 58 : 76);
    const titleMaxW = L.portrait ? W - 36 : (L.compact ? L.safeW - 230 : Math.min(L.safeW * 0.72, 640));
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const tpx = Art.fitFont(g, GAME_TITLE, titleMaxW, L.portrait ? 40 : (L.compact ? 36 : 54), 900);
    g.strokeStyle = '#4a1830'; g.lineWidth = tpx * 0.18; g.strokeText(GAME_TITLE, cx, titleY);
    g.strokeStyle = '#fff6ea'; g.lineWidth = tpx * 0.06; g.strokeText(GAME_TITLE, cx, titleY);
    const tg = g.createLinearGradient(0, titleY - tpx * 0.5, 0, titleY + tpx * 0.5);
    tg.addColorStop(0, '#ffe8a3'); tg.addColorStop(0.5, '#ffd166'); tg.addColorStop(1, '#f7a928');
    g.fillStyle = tg; g.fillText(GAME_TITLE, cx, titleY);
    // Subtitle pill
    const sub = 'Tuft · Trim · Reveal!';
    Art.fitFont(g, sub, titleMaxW, L.portrait ? 17 : 16, 800);
    const sw = g.measureText(sub).width + 36;
    g.fillStyle = '#2ec4b6'; rr(g, cx - sw / 2, titleY + (L.compact ? 26 : 34), sw, 28, 14); g.fill();
    g.fillStyle = '#123f3b'; g.fillText(sub, cx, titleY + (L.compact ? 26 : 34) + 14);
    g.restore();

    // Animated fluffy rug preview (Cozy Heart & Rainbow Cloud alternate slowly)
    const rugY = L.portrait ? H * 0.38 : (L.compact ? 206 : 286);
    const rR = L.portrait ? Math.min(112, W * 0.29) : (L.compact ? 70 : Math.min(98, H * 0.137));
    const bob = Math.sin(simTime * 2.2) * 5;
    const idxPrev = Math.floor(simTime / 4.5) % 2 === 0 ? 0 : 3;
    g.save();
    g.translate(cx, rugY + bob); g.rotate(Math.sin(simTime * 0.9) * 0.06); g.translate(-cx, -(rugY + bob));
    Art.drawHoopRugFull(g, cx, rugY, rR, idxPrev, 1, simTime, { golden: idxPrev === 0 });
    g.restore();

    // Floating mini yarn balls around preview
    Art.drawYarnBall(g, cx - rR - 34, rugY + 10, 22, DESIGNS[0].palette[1], simTime * 0.3);
    Art.drawYarnBall(g, cx + rR + 34, rugY - 8, 22, DESIGNS[3].palette[4], -simTime * 0.25);

    // Little tool icons drawn next to subtitle? Keep clean.
  }

  function drawCollection(g) {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const title = 'Collection Album';
    Art.fitFont(g, title, L.safeW - (L.portrait ? 140 : 260), L.portrait ? 24 : 28, 900);
    g.fillStyle = '#ffe8a3';
    g.fillText(title, L.cx, 33);
  }

  function drawButton(g, b) {
    g.save();
    if (b.kind === 'card') {
      const unlocked = !!save.unlocked[b.idx];
      const col = b.idx;
      g.fillStyle = unlocked ? 'rgba(255,248,236,0.96)' : 'rgba(76,38,56,0.9)';
      rr(g, b.x, b.y, b.w, b.h, 16); g.fill();
      g.strokeStyle = unlocked ? (save.golden[b.idx] ? '#ffd166' : '#e3a97e') : 'rgba(255,214,102,0.35)';
      g.lineWidth = unlocked && save.golden[b.idx] ? 3.5 : 2; g.stroke();

      const inner = Math.min(b.w * 0.88, (b.h - 44) * 0.98);
      const ix = b.x + b.w / 2 - inner / 2, iy = b.y + 6;
      if (unlocked) {
        g.drawImage(Art.getThumbnail(b.idx, save.golden[b.idx]), ix, iy, inner, inner);
      } else {
        // Locked silhouette (dark heart-rug silhouette) + lock badge
        g.save();
        g.globalAlpha = 0.32;
        g.drawImage(Art.getThumbnail(b.idx, false), ix, iy, inner, inner);
        g.globalAlpha = 1;
        // Darken overlay circle
        g.fillStyle = 'rgba(52,22,38,0.68)';
        g.beginPath(); g.arc(b.x + b.w / 2, iy + inner / 2, inner * 0.43, 0, TAU); g.fill();
        g.strokeStyle = '#ffd166'; g.lineWidth = 2.5;
        const lx = b.x + b.w / 2, ly = iy + inner / 2;
        rr(g, lx - 7, ly - 2, 14, 11, 2); g.stroke();
        g.beginPath(); g.arc(lx, ly - 3, 5, Math.PI, 0); g.stroke();
        g.restore();
      }
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = unlocked ? '#4e2236' : '#ffd9e6';
      const name = DESIGNS[b.idx].name;
      Art.fitFont(g, name, b.w - 10, Math.min(13, b.w * 0.11), 900);
      g.fillText(name, b.x + b.w / 2, b.y + b.h - 22);
      if (unlocked) {
        const st = save.bestStars[b.idx] || 0;
        for (let s = 0; s < 3; s++) Art.drawStar(g, b.x + b.w / 2 + (s - 1) * 16, b.y + b.h - 8, 6.5, s < st ? '#ffb703' : '#d8c9c0', null);
      } else {
        g.fillStyle = '#ffcba4'; Art.fitFont(g, 'Lv ' + (b.idx + 1) + ' · Tap Zen', b.w - 10, 10, 800);
        g.fillText('Lv ' + (b.idx + 1) + ' · Tap Zen', b.x + b.w / 2, b.y + b.h - 8);
      }
      g.restore();
      return;
    }

    if (b.kind === 'swatch') {
      const pal = DESIGNS[level - 1].palette;
      const col = pal[b.colorIdx];
      const sel = b.colorIdx === selectedColor;
      const sug = getSuggestedColor() === b.colorIdx && phase === 'tuft';
      g.fillStyle = sel ? '#fff7e8' : 'rgba(62,26,44,0.85)';
      rr(g, b.x, b.y, b.w, b.h, 12); g.fill();
      g.strokeStyle = sel ? '#ffd166' : (sug ? '#ffffff' : col.dark);
      g.lineWidth = sel ? 3.5 : 2; g.stroke();
      Art.drawYarnBall(g, b.x + b.w / 2, b.y + b.h * 0.38, Math.min(b.w, b.h) * 0.3, col, simTime * 0.2 * (b.colorIdx % 2 ? 1 : -1));
      const cp = Math.floor(colorPct(b.colorIdx));
      g.fillStyle = sel ? '#4b2032' : '#fff5e8'; g.textAlign = 'center'; g.textBaseline = 'middle';
      Art.fitFont(g, cp >= 100 ? '✓' : (cp + '%'), b.w - 6, 12, 900);
      g.fillText(cp >= 100 ? '✓' : (cp + '%'), b.x + b.w / 2, b.y + b.h - 10);
      g.restore();
      return;
    }

    if (b.kind === 'icon') {
      g.fillStyle = b.on === false ? 'rgba(74,34,52,0.88)' : 'rgba(255,248,236,0.95)';
      rr(g, b.x, b.y, b.w, b.h, 13); g.fill();
      g.strokeStyle = '#e8b88a'; g.lineWidth = 2; g.stroke();
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      if (b.icon === 'music') {
        g.fillStyle = b.on === false ? '#b58c9a' : '#8c2d52';
        g.beginPath(); g.ellipse(cx - 5, cy + 6, 5.5, 4.5, -0.3, 0, TAU); g.fill();
        g.fillRect(cx - 1, cy - 11, 3, 17);
        g.beginPath(); g.moveTo(cx - 1, cy - 11); g.quadraticCurveTo(cx + 9, cy - 9, cx + 10, cy - 2); g.lineTo(cx + 2, cy - 4); g.fill();
        if (b.on === false) { g.strokeStyle = '#ff8fab'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx - 11, cy - 11); g.lineTo(cx + 11, cy + 11); g.stroke(); }
      } else if (b.icon === 'sfx') {
        g.fillStyle = b.on === false ? '#b58c9a' : '#8c2d52';
        g.beginPath(); g.moveTo(cx - 10, cy - 4); g.lineTo(cx - 4, cy - 4); g.lineTo(cx + 2, cy - 10); g.lineTo(cx + 2, cy + 10); g.lineTo(cx - 4, cy + 4); g.lineTo(cx - 10, cy + 4); g.closePath(); g.fill();
        g.strokeStyle = b.on === false ? '#ff8fab' : '#8c2d52'; g.lineWidth = 2.2; g.lineCap = 'round';
        if (b.on === false) { g.beginPath(); g.moveTo(cx + 6, cy - 6); g.lineTo(cx + 13, cy + 6); g.moveTo(cx + 13, cy - 6); g.lineTo(cx + 6, cy + 6); g.stroke(); }
        else { g.beginPath(); g.arc(cx + 3, cy, 7, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(cx + 3, cy, 11, -0.8, 0.8); g.stroke(); }
      } else if (b.icon === 'pause') {
        g.fillStyle = '#8c2d52'; rr(g, cx - 7, cy - 9, 5, 18, 2); g.fill(); rr(g, cx + 2, cy - 9, 5, 18, 2); g.fill();
      } else if (b.icon === 'home') {
        g.fillStyle = '#8c2d52';
        g.beginPath(); g.moveTo(cx - 11, cy - 1); g.lineTo(cx, cy - 11); g.lineTo(cx + 11, cy - 1); g.closePath(); g.fill();
        rr(g, cx - 8, cy - 1, 16, 11, 2); g.fill();
      }
      g.restore();
      return;
    }

    // Standard pill buttons
    let bg = '#fff5e8', border = '#d69a73', txt = '#4d2235';
    if (b.kind === 'primary') { bg = b.color || '#ef476f'; border = 'rgba(255,255,255,0.85)'; txt = '#ffffff'; }
    else if (b.kind === 'gold') { bg = '#ffd166'; border = '#fff3c4'; txt = '#4a2410'; }
    else if (b.kind === 'accent') { bg = '#2ec4b6'; border = '#a7f3ec'; txt = '#103d39'; }
    else if (b.kind === 'muted') { bg = 'rgba(130,95,110,0.78)'; border = 'rgba(255,255,255,0.35)'; txt = '#f5e8ee'; }
    g.fillStyle = 'rgba(40,14,28,0.28)'; rr(g, b.x + 1, b.y + 4, b.w, b.h, b.h * 0.32); g.fill();
    g.fillStyle = bg; rr(g, b.x, b.y, b.w, b.h, b.h * 0.32); g.fill();
    g.strokeStyle = border; g.lineWidth = 2.2; g.stroke();
    g.fillStyle = txt; g.textAlign = 'center'; g.textBaseline = 'middle';
    Art.fitFont(g, b.label, b.w - 14, b.fontPx || 16, 900);
    g.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    g.restore();
  }

  function drawFloatersAndToast(g) {
    const revealBadgeBottom = Math.max(L.topLimit + 32, L.hoopCy - L.hoopR + 12) + 22;
    for (const f of floaters) {
      const fy = phase === 'reveal' ? Math.max(f.y, revealBadgeBottom + 32) : f.y;
      g.save(); g.globalAlpha = clamp(f.life / 0.5, 0, 1);
      g.font = '900 22px "Trebuchet MS", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeStyle = '#4a1830'; g.lineWidth = 5; g.strokeText(f.text, f.x, fy);
      g.fillStyle = f.color; g.fillText(f.text, f.x, fy);
      g.restore();
    }
    if (simTime < toastUntil && lastToast && phase !== 'reveal') {
      g.save();
      g.globalAlpha = clamp((toastUntil - simTime) / 0.35, 0, 1);
      const maxW = L.portrait ? W - 32 : L.safeW - 32;
      const px = Art.fitFont(g, lastToast, maxW - 32, L.portrait ? 14 : 16, 900);
      const tw = Math.min(maxW, g.measureText(lastToast).width + 38);
      const tx = L.cx - tw / 2;
      const drawY = L.hoopCy - L.innerR * 0.72;
      g.fillStyle = 'rgba(58,20,40,0.94)'; rr(g, tx, drawY - 17, tw, 34, 17); g.fill();
      g.strokeStyle = '#ffd166'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#fff6e5'; g.textAlign = 'center'; g.textBaseline = 'middle';
      Art.fitFont(g, lastToast, tw - 20, 15, 900);
      g.fillText(lastToast, L.cx, drawY + 1);
      g.restore();
    }
  }

  function drawPauseOverlay(g) {
    if (adPauseCount > 0 || gmPaused || userPaused || blurPaused) {
      g.save();
      g.fillStyle = 'rgba(36,14,30,0.64)'; g.fillRect(0, 0, W, H);
      const pw = Math.min(L.portrait ? W - 48 : L.safeW - 60, 380);
      const ph = 264;
      const px = (W - pw) / 2, py = H / 2 - 86;
      g.fillStyle = '#fff6ea'; rr(g, px, py, pw, ph + 14, 24); g.fill();
      g.strokeStyle = '#e8a87c'; g.lineWidth = 4; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#5a233b'; Art.fitFont(g, 'Paused', pw - 40, 32, 900); g.fillText('Paused', W / 2, py + 38);
      g.fillStyle = '#8c4b63'; Art.fitFont(g, 'Tap to Continue / Press Space', pw - 28, 16, 800);
      g.fillText('Tap to Continue / Press Space', W / 2, py + 80);
      if (adPauseCount > 0 || gmPaused) {
        g.fillStyle = '#2ec4b6'; g.font = '800 13px "Trebuchet MS", Arial, sans-serif';
        g.fillText('Ad playing — game & audio paused', W / 2, py + 102);
      }
      g.restore();
      for (const b of lastButtons) drawButton(g, b);
    }
  }

  function render() {
    L = computeLayout();
    if (!bgCanvas || bgW !== W || bgH !== H) buildBackground();
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.drawImage(bgCanvas, 0, 0, W, H);
    drawSideDecor(ctx);

    if (screen === 'menu') drawMenu(ctx);
    else if (screen === 'collection') drawCollection(ctx);
    else drawHoopScene(ctx);

    drawTopHudInfo(ctx);
    const btns = buildButtons();
    for (const b of btns) drawButton(ctx, b);

    drawFloatersAndToast(ctx);
    drawPauseOverlay(ctx);
    ctx.restore();
  }

  function resize() {
    W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    L = computeLayout();
    // Clamp tool inside view
    toolX = clamp(toolX, 20, W - 20); toolY = clamp(toolY, 20, H - 20);
  }
  window.addEventListener('resize', resize);
  resize();
  loadLevelData(1);
  cellGrid = Art.buildGrid(1).grid;

  L = computeLayout();
  toolX = L.hoopCx; toolY = L.hoopCy;
  lastToolX = toolX; lastToolY = toolY;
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

  // ---------------- Snapshot & Automation API ----------------
  function snapshot() {
    const btns = buildButtons();
    const pal = DESIGNS[level - 1].palette;
    return {
      title: GAME_TITLE, screen, mode, level, designName: DESIGNS[level - 1].name,
      phase, tuftPct: tuftPct(), trimPct: trimPct(), progress: phase === 'tuft' ? tuftPct() : (phase === 'trim' ? trimPct() : 100),
      overallProgress: tuftPct() * 0.7 + trimPct() * 0.3,
      colorProgress: pal.map((_, i) => colorPct(i)),
      selectedColor, suggestedColor: getSuggestedColor(),
      starsEarned, stars: starsEarned, lastEarnedCoins, coins: save.coins, rewardCount,
      overshoot, elapsed, targetTime: DESIGNS[level - 1].targetTime,
      unlockedCount: unlockedCount(), goldenCount: Object.keys(save.golden).length, isGoldenRun,
      collection: DESIGNS.map((d, i) => ({ id: i, name: d.name, unlocked: !!save.unlocked[i], stars: save.bestStars[i] || 0, golden: !!save.golden[i] })),
      adPaused: adPauseCount > 0, adPauseCount, blurPaused, userPaused, gmPaused, frozen: isFrozen(),
      musicOn: save.musicOn, sfxOn: save.sfxOn,
      audioMuted: isMutedNow() || (!save.musicOn && !save.sfxOn),
      audioCtxState: audioCtx ? audioCtx.state : 'none',
      tuftingNow: tuftingNow || tuftHeld, tuftHeld, trimmingNow, particles: particles.length, autoTufting: autoTuftQueue.length > 0,
      buttons: btns.map((b) => ({ id: b.id, label: b.label, x: b.x, y: b.y, w: b.w, h: b.h })),
      hoopCss: { x: L.hoopCx - L.hoopR, y: L.hoopCy - L.hoopR, w: L.hoopR * 2, h: L.hoopR * 2, cx: L.hoopCx, cy: L.hoopCy, r: L.hoopR },
      itemBoxCss: { x: L.hoopCx - L.innerR, y: L.hoopCy - L.innerR, w: L.innerR * 2, h: L.innerR * 2, cx: L.hoopCx, cy: L.hoopCy },
      innerCanvasCss: { cx: L.hoopCx, cy: L.hoopCy, r: L.innerR },
      toolPos: { x: toolX, y: toolY },
      view: { portrait: L.portrait, compact: L.compact, safeL: L.safeL, safeR: L.safeR },
      bridgeMode: bridge ? bridge.mode : 'none',
      lastToast: simTime < toastUntil ? lastToast : '',
      siteUrl: (window.GM_CONFIG && window.GM_CONFIG.siteUrl) || '',
      storageOK
    };
  }

  window.renderNow = function () { render(); };
  window.__gameState = snapshot;
  window.__game = {
    title: GAME_TITLE,
    state: snapshot,
    tapButton: function (id) { L = computeLayout(); buildButtons(); return handleButton(id); },
    pointerDown: function (x, y) { pointerDownCss(x, y); },
    pointerMove: function (x, y) { pointerMoveCss(x, y); },
    pointerUp: function () { pointerUp(); },
    tapAt: function (x, y) { pointerDownCss(x, y); pointerUp(); },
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
      return canvas.toDataURL('image/jpeg', 0.92);
    },
    renderNow: function () { render(); },
    resetSave: function () { save = defaultSave(); persist(false); },
    selectColor: function (i) { selectedColor = clamp(i, 0, DESIGNS[level - 1].palette.length - 1); },
    setTuftProgress: function (pct) {
      if (screen !== 'play' || phase !== 'tuft') return tuftPct();
      const target = clamp(pct, 0, 100);
      const untufted = [];
      for (let i = 0; i < GRID * GRID; i++) if (cellGrid[i] >= 0 && !tufted[i]) untufted.push(i);
      // Spatial diagonal order for coherent pretty coverage bands
      untufted.sort((a, b) => {
        const ax = a % GRID, ay = Math.floor(a / GRID), bx = b % GRID, by = Math.floor(b / GRID);
        return (ax * 0.9 + ay * 0.6) - (bx * 0.9 + by * 0.6);
      });
      const wantTotal = Math.round(totalCells * target / 100);
      const need = Math.max(0, wantTotal - totalTufted);
      const step = need > 0 ? Math.max(1, Math.floor(untufted.length / need)) : 1;
      // Fill `need` cells sampled evenly from untufted sorted list (or first `need` for clean wipe)
      for (let k = 0; k < Math.min(need, untufted.length); k++) {
        tuftCell(untufted[k]);
      }
      // Update colorDoneShown flags silently without triggering auto-phase jump past target
      const d = DESIGNS[level - 1];
      for (let i = 0; i < d.palette.length; i++) colorDoneShown[i] = colorPct(i) >= 99.999;
      if (target >= 100) enterTrimPhase();
      render();
      return tuftPct();
    },
    fillColor: function (ci) {
      if (screen !== 'play') return;
      for (let i = 0; i < GRID * GRID; i++) if (cellGrid[i] === ci && !tufted[i]) tuftCell(i);
      checkColorCompletion();
      render();
    },
    setColorProgress: function (ci, pct) {
      if (screen !== 'play' || phase !== 'tuft') return;
      ci = clamp(ci, 0, DESIGNS[level - 1].palette.length - 1);
      const want = Math.round(Art.buildGrid(level - 1).counts[ci] * clamp(pct, 0, 100) / 100);
      const cur = tuftCounts[ci];
      const list = [];
      for (let i = 0; i < GRID * GRID; i++) if (cellGrid[i] === ci) list.push(i);
      // Cluster from upper-left focal point for organic tufting patch
      list.sort((a, b) => {
        const ax = a % GRID, ay = Math.floor(a / GRID), bx = b % GRID, by = Math.floor(b / GRID);
        const da = (ax - 14) * (ax - 14) + (ay - 12) * (ay - 12), db = (bx - 14) * (bx - 14) + (by - 12) * (by - 12);
        return da - db;
      });
      if (want > cur) for (let k = 0; k < list.length && tuftCounts[ci] < want; k++) tuftCell(list[k]);
      else if (want < cur) for (let k = list.length - 1; k >= 0 && tuftCounts[ci] > want; k--) {
        const idx = list[k]; if (tufted[idx]) { tufted[idx] = 0; tuftCounts[ci]--; totalTufted--; }
      }
      render();
    },
    enterTrim: function () { enterTrimPhase(); render(); },
    setTrimProgress: function (pct) {
      if (phase !== 'trim') return trimPct();
      const target = clamp(pct, 0, 99.9) / 100;
      const pileTarget = 1 - target * 0.8;
      for (let i = 0; i < GRID * GRID; i++) if (tufted[i]) cellPile[i] = Math.min(cellPile[i], pileTarget);
      render();
      return trimPct();
    },
    forceReveal: function () { if (screen !== 'play') return; startReveal(); render(); },
    nextSpot: function (seedStep) {
      // Deterministic patch target for automation drivers (sticky per seedStep)
      const sd = seedStep || 1;
      if (phase === 'tuft') {
        const info = Art.buildGrid(level - 1);
        if (info.counts[selectedColor] - tuftCounts[selectedColor] <= 0) selectedColor = getSuggestedColor();
        const dirA = sd * 2.39996; // golden-angle smooth spiral walk through matching yarn
        const wantR = L.innerR * 0.24;
        let bestScore = 1e12, tx = toolX, ty = toolY, found = false;
        for (let i = 0; i < GRID * GRID; i += 2) {
          if (tufted[i] || cellGrid[i] !== selectedColor) continue;
          const p = cellToCss(i);
          const dx = p.x - toolX, dy = p.y - toolY, d = Math.hypot(dx, dy);
          if (d < 6) continue;
          let da = Math.atan2(dy, dx) - dirA;
          da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
          const score = da * 95 + Math.abs(d - wantR) * 0.75;
          if (score < bestScore) { bestScore = score; tx = p.x; ty = p.y; found = true; }
        }
        if (!found) {
          for (let i = 0; i < GRID * GRID; i++) if (!tufted[i] && cellGrid[i] === selectedColor) { const p = cellToCss(i); tx = p.x; ty = p.y; break; }
        }
        return { x: tx, y: ty, phase, selectedColor, tuftPct: tuftPct(), trimPct: trimPct() };
      } else if (phase === 'trim') {
        const a = sd * 0.85;
        const tx = L.hoopCx + Math.cos(a) * L.innerR * 0.68, ty = L.hoopCy + Math.sin(a * 1.7) * L.innerR * 0.4 - L.innerR * 0.2;
        return { x: tx, y: ty, phase, selectedColor, tuftPct: tuftPct(), trimPct: trimPct() };
      }
      return { x: L.hoopCx, y: L.hoopCy, phase, selectedColor, tuftPct: tuftPct(), trimPct: trimPct() };
    },
    getCellAtCss: function (x, y) {
      const c = Math.floor(((x - L.hoopCx) / L.innerR + 1) * 0.5 * GRID);
      const r = Math.floor(((y - L.hoopCy) / L.innerR + 1) * 0.5 * GRID);
      if (r < 0 || r >= GRID || c < 0 || c >= GRID) return null;
      const idx = r * GRID + c;
      return { ci: cellGrid[idx], tufted: !!tufted[idx], pile: cellPile[idx] };
    },
    getToolTargets: function (colorIdx) {
      // Returns CSS px points useful for active tool: untufted cells of colorIdx (or any if -1), or unshaved cells in trim
      L = computeLayout();
      const out = [];
      for (let i = 0; i < GRID * GRID; i += 1) {
        const ci = cellGrid[i];
        if (ci < 0) continue;
        let ok = false;
        if (phase === 'tuft') ok = !tufted[i] && (colorIdx === undefined || colorIdx < 0 || ci === colorIdx);
        else if (phase === 'trim') ok = cellPile[i] > 0.3;
        if (ok) { const p = cellToCss(i); out.push({ x: p.x, y: p.y, ci }); }
      }
      return out;
    },
    startForCapture: function (lv, m) {
      manualStep = true;
      startLevel(lv || 1, m || 'rush');
      toastUntil = 0;
      render();
      return true;
    }
  };
})();

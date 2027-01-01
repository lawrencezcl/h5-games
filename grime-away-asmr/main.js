/* Grime Away ASMR - original procedural vector art for 12 items & cleaning tools */
(function () {
  'use strict';
  const TAU = Math.PI * 2;

  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function ell(g, x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
  function circle(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  function lg(g, x1, y1, x2, y2, stops) {
    const gr = g.createLinearGradient(x1, y1, x2, y2);
    for (const [o, c] of stops) gr.addColorStop(o, c);
    return gr;
  }
  function rg(g, x1, y1, r1, x2, y2, r2, stops) {
    const gr = g.createRadialGradient(x1, y1, r1, x2, y2, r2);
    for (const [o, c] of stops) gr.addColorStop(o, c);
    return gr;
  }
  function stroke(g, color, w) { g.strokeStyle = color || 'rgba(38,26,48,0.55)'; g.lineWidth = w || 3.5; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
  function star(g, cx, cy, n, r1, r2, rot) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = (rot || 0) + (i * Math.PI) / n - Math.PI / 2;
      const r = i % 2 === 0 ? r1 : r2;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath();
  }
  function sparkle(g, cx, cy, r, color) {
    g.fillStyle = color || '#fff8d6';
    g.beginPath();
    g.moveTo(cx, cy - r);
    g.quadraticCurveTo(cx, cy, cx + r, cy);
    g.quadraticCurveTo(cx, cy, cx, cy + r);
    g.quadraticCurveTo(cx, cy, cx - r, cy);
    g.quadraticCurveTo(cx, cy, cx, cy - r);
    g.fill();
  }

  // Each item draws in a 400x400 coordinate box centered around (200,200).
  const ITEMS = [
    {
      key: 'sneaker', name: 'Muddy Sneaker', short: 'Sneaker',
      draw(g) {
        g.save(); g.translate(200, 210); g.rotate(-0.1); g.translate(-200, -210);
        // Heel & ankle collar backing
        g.fillStyle = '#e84d5b'; rr(g, 232, 104, 92, 108, 26); g.fill(); stroke(g);
        g.fillStyle = '#2d3548'; rr(g, 242, 110, 70, 36, 16); g.fill();
        // Main upper body
        g.beginPath();
        g.moveTo(44, 270); g.bezierCurveTo(46, 226, 98, 216, 142, 206);
        g.lineTo(198, 132); g.bezierCurveTo(216, 118, 256, 124, 272, 148);
        g.bezierCurveTo(296, 186, 326, 214, 344, 242); g.lineTo(344, 286); g.closePath();
        g.fillStyle = lg(g, 50, 130, 340, 286, [[0, '#ff7b6b'], [0.45, '#f2545b'], [1, '#c92d47']]); g.fill(); stroke(g, 'rgba(60,20,35,0.65)', 4);
        // Side panel wave stripe
        g.beginPath(); g.moveTo(112, 250); g.quadraticCurveTo(190, 170, 296, 210);
        g.quadraticCurveTo(232, 206, 156, 266); g.closePath();
        g.fillStyle = '#fff6ea'; g.fill(); stroke(g, 'rgba(60,20,35,0.35)', 2.5);
        // Toe cap
        g.beginPath(); g.moveTo(46, 270); g.bezierCurveTo(48, 232, 86, 222, 116, 220);
        g.quadraticCurveTo(102, 254, 108, 276); g.closePath();
        g.fillStyle = '#f7f3eb'; g.fill(); stroke(g, 'rgba(60,20,35,0.4)', 3);
        // Laces
        g.strokeStyle = '#fffdf7'; g.lineWidth = 7; g.lineCap = 'round';
        for (let i = 0; i < 4; i++) {
          const lx = 152 + i * 20, ly = 196 - i * 15;
          g.beginPath(); g.moveTo(lx - 12, ly + 6); g.lineTo(lx + 16, ly - 4); g.stroke();
        }
        g.strokeStyle = 'rgba(60,20,35,0.35)'; g.lineWidth = 1.6;
        // Midsole & gum outsole
        g.fillStyle = '#fffaf0'; rr(g, 36, 268, 316, 34, 15); g.fill(); stroke(g, 'rgba(40,28,40,0.6)', 3.5);
        g.fillStyle = '#c68b43'; rr(g, 40, 294, 308, 16, 8); g.fill(); stroke(g, 'rgba(40,28,40,0.5)', 2.5);
        g.strokeStyle = '#d8cdb8'; g.lineWidth = 2;
        for (let x = 64; x < 330; x += 24) { g.beginPath(); g.moveTo(x, 280); g.lineTo(x + 12, 280); g.stroke(); }
        // Gloss highlight
        g.fillStyle = 'rgba(255,255,255,0.35)'; ell(g, 290, 178, 22, 9, -0.6); g.fill();
        g.restore();
      }
    },
    {
      key: 'gnome', name: 'Garden Gnome', short: 'Gnome',
      draw(g) {
        // Boots
        g.fillStyle = '#5b3b2b'; ell(g, 146, 334, 36, 24); g.fill(); stroke(g, 'rgba(30,20,20,0.6)', 4);
        ell(g, 254, 334, 36, 24); g.fill(); stroke(g, 'rgba(30,20,20,0.6)', 4);
        // Tunic body
        g.beginPath(); g.moveTo(126, 196); g.quadraticCurveTo(200, 176, 274, 196);
        g.lineTo(292, 324); g.quadraticCurveTo(200, 340, 108, 324); g.closePath();
        g.fillStyle = lg(g, 120, 190, 280, 330, [[0, '#39b5c9'], [1, '#1a6f96']]); g.fill(); stroke(g, 'rgba(15,40,60,0.6)', 4);
        // Hands
        g.fillStyle = '#f7c6a0'; circle(g, 114, 264, 21); g.fill(); stroke(g); circle(g, 286, 264, 21); g.fill(); stroke(g);
        // Belt
        g.fillStyle = '#4a2c20'; rr(g, 110, 276, 180, 24, 6); g.fill();
        g.fillStyle = '#f6c34a'; rr(g, 182, 271, 36, 34, 6); g.fill(); stroke(g, '#7a4d12', 3);
        g.fillStyle = '#4a2c20'; rr(g, 193, 282, 14, 12, 2); g.fill();
        // Face
        g.fillStyle = '#f8caa5'; ell(g, 200, 154, 68, 54); g.fill(); stroke(g, 'rgba(70,35,20,0.5)', 3);
        // Beard fluffy
        g.beginPath();
        g.moveTo(128, 176);
        g.quadraticCurveTo(110, 236, 152, 286); g.quadraticCurveTo(174, 312, 200, 318);
        g.quadraticCurveTo(226, 312, 248, 286); g.quadraticCurveTo(290, 236, 272, 176);
        g.quadraticCurveTo(200, 192, 128, 176); g.closePath();
        g.fillStyle = lg(g, 150, 175, 220, 315, [[0, '#ffffff'], [0.7, '#e8edf4'], [1, '#c5d0de']]); g.fill(); stroke(g, 'rgba(45,55,75,0.4)', 3);
        g.strokeStyle = 'rgba(140,155,180,0.55)'; g.lineWidth = 3;
        for (const bx of [166, 188, 212, 234]) { g.beginPath(); g.moveTo(bx, 214); g.quadraticCurveTo(bx - 8, 250, bx, 282); g.stroke(); }
        // Eyes & nose
        g.fillStyle = '#26202c'; circle(g, 174, 158, 6.5); g.fill(); circle(g, 226, 158, 6.5); g.fill();
        g.fillStyle = '#f28b82'; ell(g, 200, 174, 21, 16); g.fill(); stroke(g, 'rgba(90,30,25,0.45)', 2.5);
        g.fillStyle = 'rgba(255,255,255,0.6)'; circle(g, 194, 169, 5); g.fill();
        // Hat (tall red curved cone)
        g.beginPath();
        g.moveTo(114, 144); g.bezierCurveTo(112, 74, 176, 32, 262, 42);
        g.bezierCurveTo(292, 46, 300, 68, 274, 76); g.bezierCurveTo(238, 86, 256, 116, 286, 144);
        g.quadraticCurveTo(200, 128, 114, 144); g.closePath();
        g.fillStyle = lg(g, 120, 40, 280, 148, [[0, '#ff5b52'], [0.55, '#e02836'], [1, '#a81424']]); g.fill(); stroke(g, 'rgba(70,10,20,0.6)', 4);
        g.fillStyle = '#fff4f0'; circle(g, 279, 58, 14); g.fill(); stroke(g, 'rgba(70,10,20,0.35)', 2.5);
        g.fillStyle = 'rgba(255,255,255,0.25)'; ell(g, 168, 86, 12, 32, 0.35); g.fill();
      }
    },
    {
      key: 'camera', name: 'Retro Camera', short: 'Camera',
      draw(g) {
        // Strap lugs
        g.fillStyle = '#444b58'; rr(g, 46, 124, 24, 26, 6); g.fill(); stroke(g); rr(g, 330, 124, 24, 26, 6); g.fill(); stroke(g);
        // Body
        g.fillStyle = lg(g, 0, 110, 0, 300, [[0, '#eef2f6'], [0.28, '#c6cfd9'], [0.3, '#2b303c'], [1, '#151922']]);
        rr(g, 54, 112, 292, 190, 24); g.fill(); stroke(g, 'rgba(10,14,22,0.75)', 4.5);
        // Top plate ridge & prism
        g.fillStyle = '#dde3ea'; rr(g, 140, 88, 120, 30, 8); g.fill(); stroke(g, 'rgba(15,20,30,0.6)', 3);
        // Leatherette texture
        g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 2;
        for (let y = 152; y < 292; y += 8) { g.beginPath(); g.moveTo(64, y); g.lineTo(336, y); g.stroke(); }
        // Shutter button & dial
        g.fillStyle = '#d7dee8'; rr(g, 84, 96, 44, 18, 4); g.fill(); stroke(g, '#3a414d', 2.5);
        g.fillStyle = '#e63946'; circle(g, 106, 96, 7); g.fill();
        g.fillStyle = '#cbd4df'; rr(g, 278, 98, 38, 14, 4); g.fill(); stroke(g, '#3a414d', 2);
        // Lens barrel
        circle(g, 200, 208, 86); g.fillStyle = '#1d222c'; g.fill(); stroke(g, '#090c10', 5);
        circle(g, 200, 208, 74); g.fillStyle = lg(g, 140, 150, 260, 270, [[0, '#e5ebf2'], [1, '#8794a6']]); g.fill(); stroke(g, '#2a313d', 3);
        circle(g, 200, 208, 60); g.fillStyle = '#161b24'; g.fill();
        circle(g, 200, 208, 48); g.fillStyle = rg(g, 184, 190, 6, 200, 208, 52, [[0, '#5e9cff'], [0.35, '#234a9e'], [0.8, '#121a3a'], [1, '#080b16']]); g.fill();
        circle(g, 200, 208, 22); g.fillStyle = 'rgba(8,12,26,0.85)'; g.fill();
        g.fillStyle = 'rgba(255,255,255,0.65)'; ell(g, 178, 184, 16, 8, -0.6); g.fill();
        g.fillStyle = 'rgba(140,210,255,0.4)'; ell(g, 222, 232, 10, 5, -0.6); g.fill();
        // Side viewfinder window & gold badge
        g.fillStyle = '#202938'; rr(g, 76, 122, 44, 24, 5); g.fill(); stroke(g, '#98a6b8', 2);
        g.fillStyle = '#f4c14d'; rr(g, 286, 124, 42, 12, 4); g.fill();
      }
    },
    {
      key: 'skateboard', name: 'Grime Skateboard', short: 'Skateboard',
      draw(g) {
        g.save(); g.translate(200, 205); g.rotate(-0.22); g.translate(-200, -205);
        // Trucks & wheels (back row)
        g.fillStyle = '#8b98a8'; rr(g, 96, 238, 30, 30, 6); g.fill(); stroke(g, '#333c4a', 3);
        rr(g, 274, 238, 30, 30, 6); g.fill(); stroke(g, '#333c4a', 3);
        g.fillStyle = '#f3e8cc'; ell(g, 104, 266, 22, 26); g.fill(); stroke(g, '#4d4230', 3.5);
        ell(g, 296, 266, 22, 26); g.fill(); stroke(g, '#4d4230', 3.5);
        // Deck
        g.beginPath();
        g.moveTo(42, 172); g.quadraticCurveTo(20, 176, 28, 204); g.quadraticCurveTo(34, 230, 64, 226);
        g.lineTo(336, 226); g.quadraticCurveTo(366, 230, 372, 204); g.quadraticCurveTo(380, 176, 358, 172);
        g.closePath();
        g.fillStyle = lg(g, 0, 170, 0, 230, [[0, '#2ec4b6'], [0.5, '#1b8fa8'], [1, '#16537e']]); g.fill(); stroke(g, '#102f47', 4.5);
        // Deck graphic stripes
        g.save(); g.clip();
        g.fillStyle = '#ff5d73'; g.beginPath(); g.moveTo(110, 165); g.lineTo(152, 165); g.lineTo(112, 234); g.lineTo(70, 234); g.closePath(); g.fill();
        g.fillStyle = '#ffd166'; g.beginPath(); g.moveTo(152, 165); g.lineTo(176, 165); g.lineTo(136, 234); g.lineTo(112, 234); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.22)'; rr(g, 36, 180, 328, 10, 5); g.fill();
        g.restore();
        star(g, 222, 198, 5, 26, 11); g.fillStyle = '#ffe066'; g.fill(); stroke(g, '#7a4b00', 2.5);
        // Front wheels & bolts
        g.fillStyle = '#fff4d6'; ell(g, 84, 252, 22, 28); g.fill(); stroke(g, '#4d4230', 3.5);
        ell(g, 316, 252, 22, 28); g.fill(); stroke(g, '#4d4230', 3.5);
        g.fillStyle = '#5d6675'; circle(g, 84, 252, 7); g.fill(); circle(g, 316, 252, 7); g.fill();
        g.fillStyle = '#b9c4d0'; circle(g, 72, 204, 3.5); g.fill(); circle(g, 84, 204, 3.5); g.fill();
        circle(g, 316, 204, 3.5); g.fill(); circle(g, 328, 204, 3.5); g.fill();
        g.restore();
      }
    },
    {
      key: 'lantern', name: 'Golden Lantern', short: 'Lantern',
      draw(g) {
        // Hanging cord & top cap
        g.strokeStyle = '#d4a017'; g.lineWidth = 6; g.beginPath(); g.moveTo(200, 22); g.lineTo(200, 66); g.stroke();
        g.fillStyle = lg(g, 140, 60, 260, 90, [[0, '#ffe382'], [0.5, '#f2b735'], [1, '#a86e0b']]);
        rr(g, 136, 62, 128, 30, 9); g.fill(); stroke(g, '#6e4405', 3);
        // Body
        ell(g, 200, 182, 136, 112); g.fillStyle = rg(g, 178, 148, 12, 200, 182, 148, [[0, '#ff7a59'], [0.4, '#f0242e'], [0.85, '#b80f22'], [1, '#820818']]); g.fill(); stroke(g, '#5e0610', 4);
        // Gold ribs
        g.strokeStyle = 'rgba(255,206,74,0.78)'; g.lineWidth = 3.5;
        for (const k of [-0.82, -0.52, -0.24, 0, 0.24, 0.52, 0.82]) {
          g.beginPath(); g.ellipse(200, 182, Math.abs(k) * 136 + 0.01, 112, 0, k < 0 ? Math.PI * 0.5 - Math.acos(Math.min(0.99, -k)) : 0, 0);
        }
        for (let i = -3; i <= 3; i++) {
          g.beginPath(); g.ellipse(200, 182, Math.abs(i) * 38 + 2, 112, 0, 0, Math.PI * 2);
          if (i === 0) { g.beginPath(); g.moveTo(200, 70); g.lineTo(200, 294); g.stroke(); }
          else if (Math.abs(i) === 1) { g.beginPath(); g.moveTo(200 - 62, 80); g.quadraticCurveTo(200 - 88, 182, 200 - 62, 284); g.moveTo(200 + 62, 80); g.quadraticCurveTo(200 + 88, 182, 200 + 62, 284); g.stroke(); }
          else if (Math.abs(i) === 2) { g.beginPath(); g.moveTo(200 - 112, 92); g.quadraticCurveTo(200 - 150, 182, 200 - 112, 272); g.moveTo(200 + 112, 92); g.quadraticCurveTo(200 + 150, 182, 200 + 112, 272); g.stroke(); }
        }
        // Center diamond medallion
        g.save(); g.translate(200, 182); g.rotate(Math.PI / 4);
        g.fillStyle = lg(g, -45, -45, 45, 45, [[0, '#ffe999'], [1, '#e2a51f']]); rr(g, -44, -44, 88, 88, 10); g.fill(); stroke(g, '#7c4f06', 3);
        g.fillStyle = '#d21f2b'; circle(g, 0, 0, 25); g.fill();
        g.fillStyle = '#ffd45e'; star(g, 0, 0, 4, 20, 8); g.fill();
        g.restore();
        // Bottom cap & tassel
        g.fillStyle = lg(g, 140, 278, 260, 306, [[0, '#ffe382'], [1, '#b97a10']]);
        rr(g, 142, 278, 116, 26, 8); g.fill(); stroke(g, '#6e4405', 3);
        g.strokeStyle = '#f2b735'; g.lineWidth = 5; g.beginPath(); g.moveTo(200, 304); g.lineTo(200, 324); g.stroke();
        g.fillStyle = '#e02836'; circle(g, 200, 326, 11); g.fill(); stroke(g, '#7a0d16', 2.5);
        g.fillStyle = lg(g, 180, 334, 220, 386, [[0, '#ff4d4d'], [1, '#b01122']]);
        g.beginPath(); g.moveTo(186, 334); g.lineTo(214, 334); g.lineTo(226, 386); g.quadraticCurveTo(200, 394, 174, 386); g.closePath(); g.fill(); stroke(g, '#7a0d16', 2.5);
      }
    },
    {
      key: 'cat', name: 'Lucky Cat', short: 'Lucky Cat',
      draw(g) {
        // Raised left paw (viewer left)
        g.fillStyle = lg(g, 70, 90, 120, 210, [[0, '#fffdf8'], [1, '#ece2cf']]);
        rr(g, 66, 86, 54, 128, 26); g.fill(); stroke(g, 'rgba(65,50,40,0.55)', 3.5);
        g.fillStyle = '#f497a8'; ell(g, 93, 112, 16, 20); g.fill();
        g.strokeStyle = 'rgba(120,70,80,0.5)'; g.lineWidth = 2.5;
        g.beginPath(); g.moveTo(82, 102); g.lineTo(82, 118); g.moveTo(93, 98); g.lineTo(93, 118); g.moveTo(104, 102); g.lineTo(104, 118); g.stroke();
        // Body
        ell(g, 200, 262, 100, 86); g.fillStyle = lg(g, 120, 190, 280, 350, [[0, '#fffdf8'], [0.65, '#f5ecdc'], [1, '#d9cbb3']]); g.fill(); stroke(g, 'rgba(65,50,40,0.55)', 4);
        // Feet
        g.fillStyle = '#f7efe0'; ell(g, 148, 336, 36, 22); g.fill(); stroke(g, 'rgba(65,50,40,0.5)', 3);
        ell(g, 252, 336, 36, 22); g.fill(); stroke(g, 'rgba(65,50,40,0.5)', 3);
        // Ears
        g.beginPath(); g.moveTo(124, 118); g.lineTo(132, 62); g.lineTo(172, 94); g.closePath(); g.fillStyle = '#fffaf0'; g.fill(); stroke(g, 'rgba(65,50,40,0.55)', 3.5);
        g.beginPath(); g.moveTo(276, 118); g.lineTo(268, 62); g.lineTo(228, 94); g.closePath(); g.fill(); stroke(g);
        // Head
        ell(g, 200, 146, 90, 72); g.fillStyle = lg(g, 130, 80, 270, 210, [[0, '#ffffff'], [1, '#efe4d0']]); g.fill(); stroke(g, 'rgba(65,50,40,0.55)', 4);
        // Inner ears pink
        g.fillStyle = '#f6a7b6'; g.beginPath(); g.moveTo(134, 106); g.lineTo(138, 76); g.lineTo(160, 96); g.closePath(); g.fill();
        g.beginPath(); g.moveTo(266, 106); g.lineTo(262, 76); g.lineTo(240, 96); g.closePath(); g.fill();
        // Eyes (happy arcs), nose, whiskers
        g.strokeStyle = '#2c2328'; g.lineWidth = 4.5; g.lineCap = 'round';
        g.beginPath(); g.arc(168, 144, 12, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        g.beginPath(); g.arc(232, 144, 12, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
        g.fillStyle = '#e86a7c'; ell(g, 200, 158, 7, 5); g.fill();
        g.beginPath(); g.moveTo(188, 166); g.quadraticCurveTo(194, 173, 200, 167); g.quadraticCurveTo(206, 173, 212, 166); g.stroke();
        g.lineWidth = 2.5; g.strokeStyle = 'rgba(60,45,50,0.55)';
        for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(200 + s * 46, 152 + i * 10); g.lineTo(200 + s * 72, 146 + i * 14); g.stroke(); } }
        g.fillStyle = 'rgba(255,140,160,0.4)'; circle(g, 152, 164, 12); g.fill(); circle(g, 248, 164, 12); g.fill();
        // Red collar & bell
        g.fillStyle = '#e02e3d'; rr(g, 122, 196, 156, 20, 10); g.fill(); stroke(g, '#7a101a', 2.5);
        g.fillStyle = rg(g, 196, 216, 2, 200, 222, 18, [[0, '#fff0a6'], [0.6, '#f0b429'], [1, '#a86d08']]); circle(g, 200, 224, 17); g.fill(); stroke(g, '#7a5006', 2.5);
        // Coin held by right paw
        g.fillStyle = lg(g, 236, 216, 288, 282, [[0, '#ffe27a'], [1, '#d99412']]); ell(g, 262, 250, 26, 34); g.fill(); stroke(g, '#7c4f06', 3);
        g.fillStyle = '#fffdf8'; rr(g, 254, 240, 16, 16, 3); g.fill(); stroke(g, '#7c4f06', 2);
        g.fillStyle = '#f7efe0'; ell(g, 232, 272, 28, 22); g.fill(); stroke(g, 'rgba(65,50,40,0.45)', 3);
      }
    },
    {
      key: 'radio', name: 'Retro Radio', short: 'Radio',
      draw(g) {
        // Antenna
        g.strokeStyle = '#8a97a6'; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(282, 122); g.lineTo(344, 32); g.stroke();
        g.fillStyle = '#cfd8e3'; circle(g, 344, 32, 10); g.fill(); stroke(g, '#3e4956', 3);
        // Handle
        g.strokeStyle = '#4c3b2d'; g.lineWidth = 16; g.beginPath(); g.moveTo(118, 120); g.lineTo(118, 76); g.lineTo(282, 76); g.lineTo(282, 120); g.stroke();
        g.strokeStyle = 'rgba(30,20,15,0.5)'; g.lineWidth = 3; g.stroke();
        // Outer body
        g.fillStyle = lg(g, 50, 110, 350, 326, [[0, '#5fd3c7'], [0.5, '#2ea8a4'], [1, '#18767c']]);
        rr(g, 48, 116, 304, 212, 30); g.fill(); stroke(g, '#113e46', 4.5);
        // Cream face
        g.fillStyle = '#f6ecd7'; rr(g, 66, 134, 268, 176, 20); g.fill(); stroke(g, 'rgba(40,40,30,0.35)', 3);
        // Speaker grille
        g.fillStyle = '#2d3b3d'; rr(g, 82, 152, 146, 140, 14); g.fill();
        g.fillStyle = '#c9d6d4';
        for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) { circle(g, 96 + c * 20, 166 + r * 19, 4.5); g.fill(); }
        // Dial window
        g.fillStyle = '#25363d'; rr(g, 242, 152, 78, 42, 8); g.fill();
        g.strokeStyle = '#ffcf5c'; g.lineWidth = 3; g.beginPath(); g.moveTo(286, 156); g.lineTo(292, 190); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2;
        for (let x = 250; x < 316; x += 10) { g.beginPath(); g.moveTo(x, 160); g.lineTo(x, 170); g.stroke(); }
        // Big tuning dial & knobs
        circle(g, 280, 246, 32); g.fillStyle = lg(g, 254, 220, 306, 272, [[0, '#ffe082'], [1, '#c88a18']]); g.fill(); stroke(g, '#6b4708', 3);
        circle(g, 280, 246, 18); g.fillStyle = '#f6ecd7'; g.fill(); stroke(g, '#6b4708', 2);
        g.strokeStyle = '#7a4d0c'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(280, 246); g.lineTo(288, 234); g.stroke();
        for (const kx of [252, 310]) { circle(g, kx, 298, 11); g.fillStyle = '#5d4636'; g.fill(); stroke(g, '#2d2118', 2.5); }
      }
    },
    {
      key: 'teapot', name: 'Tea-Stained Teapot', short: 'Teapot',
      draw(g) {
        // Handle right
        g.strokeStyle = '#2d5aa8'; g.lineWidth = 22; g.lineCap = 'round';
        g.beginPath(); g.arc(300, 210, 48, -Math.PI * 0.46, Math.PI * 0.46); g.stroke();
        g.strokeStyle = '#f7fbff'; g.lineWidth = 13;
        g.beginPath(); g.arc(300, 210, 48, -Math.PI * 0.46, Math.PI * 0.46); g.stroke();
        // Spout left
        g.beginPath(); g.moveTo(104, 242); g.bezierCurveTo(70, 236, 58, 198, 44, 164);
        g.lineTo(76, 154); g.bezierCurveTo(84, 186, 96, 198, 124, 202); g.closePath();
        g.fillStyle = lg(g, 44, 160, 120, 240, [[0, '#ffffff'], [1, '#cfdff0']]); g.fill(); stroke(g, '#1e437e', 4);
        // Body
        ell(g, 196, 228, 108, 98); g.fillStyle = rg(g, 166, 192, 12, 196, 228, 122, [[0, '#ffffff'], [0.6, '#eaf3fc'], [1, '#b4cde6']]); g.fill(); stroke(g, '#1e437e', 4);
        // Foot
        g.fillStyle = '#d8e8f8'; rr(g, 138, 312, 116, 22, 9); g.fill(); stroke(g, '#1e437e', 3);
        // Cobalt blue floral motif
        g.fillStyle = '#2456a6';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU; ell(g, 196 + Math.cos(a) * 30, 228 + Math.sin(a) * 26, 15, 9, a); g.fill();
        }
        circle(g, 196, 228, 11); g.fillStyle = '#2d5aa8'; g.fill();
        g.strokeStyle = '#2456a6'; g.lineWidth = 3.5;
        g.beginPath(); g.moveTo(122, 252); g.quadraticCurveTo(196, 298, 270, 252); g.stroke();
        for (const [lx, ly, lr] of [[138, 200, -0.5], [250, 196, 0.6], [140, 270, 0.4], [252, 266, -0.4]]) {
          g.save(); g.translate(lx, ly); g.rotate(lr); ell(g, 0, 0, 13, 6); g.fillStyle = '#2456a6'; g.fill(); g.restore();
        }
        // Neck & lid
        g.fillStyle = '#eaf3fc'; rr(g, 136, 124, 120, 20, 8); g.fill(); stroke(g, '#1e437e', 3.5);
        g.beginPath(); g.moveTo(130, 126); g.quadraticCurveTo(196, 80, 262, 126); g.closePath();
        g.fillStyle = lg(g, 140, 92, 250, 128, [[0, '#ffffff'], [1, '#c3daf2']]); g.fill(); stroke(g, '#1e437e', 4);
        circle(g, 196, 88, 14); g.fillStyle = '#2d5aa8'; g.fill(); stroke(g, '#17386e', 3);
        g.fillStyle = 'rgba(255,255,255,0.85)'; ell(g, 156, 184, 14, 28, -0.35); g.fill();
      }
    },
    {
      key: 'robot', name: 'Toy Robot', short: 'Robot',
      draw(g) {
        // Antenna
        g.strokeStyle = '#6c7a8c'; g.lineWidth = 8; g.beginPath(); g.moveTo(200, 88); g.lineTo(200, 48); g.stroke();
        circle(g, 200, 44, 15); g.fillStyle = '#ff4757'; g.fill(); stroke(g, '#5e1220', 3.5);
        // Arms (corrugated)
        g.fillStyle = '#7f8ea3'; rr(g, 74, 184, 30, 78, 10); g.fill(); stroke(g, '#2c3542', 3);
        rr(g, 296, 184, 30, 78, 10); g.fill(); stroke(g, '#2c3542', 3);
        // Claws
        g.strokeStyle = '#ff4757'; g.lineWidth = 14; g.lineCap = 'round';
        g.beginPath(); g.arc(88, 278, 20, -0.4, Math.PI + 0.4); g.stroke();
        g.beginPath(); g.arc(312, 278, 20, -0.4, Math.PI + 0.4); g.stroke();
        // Legs
        g.fillStyle = '#4f7cac'; rr(g, 136, 308, 42, 40, 8); g.fill(); stroke(g, '#1c304d', 3.5);
        rr(g, 222, 308, 42, 40, 8); g.fill(); stroke(g, '#1c304d', 3.5);
        g.fillStyle = '#2d3a4d'; rr(g, 122, 340, 62, 22, 8); g.fill(); rr(g, 216, 340, 62, 22, 8); g.fill(); stroke(g, '#141d29', 3);
        // Torso
        g.fillStyle = lg(g, 116, 166, 284, 314, [[0, '#ff6b6b'], [1, '#c9283e']]);
        rr(g, 116, 166, 168, 144, 20); g.fill(); stroke(g, '#4d0f1c', 4.5);
        // Chest panel
        g.fillStyle = '#e9f1f8'; rr(g, 136, 188, 128, 94, 12); g.fill(); stroke(g, '#28384d', 3);
        circle(g, 168, 222, 20); g.fillStyle = '#2ec4b6'; g.fill(); stroke(g, '#153f4a', 3);
        circle(g, 232, 222, 20); g.fillStyle = '#ffd166'; g.fill(); stroke(g, '#5c420c', 3);
        g.fillStyle = '#ff4757'; circle(g, 160, 262, 8); g.fill();
        g.fillStyle = '#2ec4b6'; circle(g, 186, 262, 8); g.fill();
        g.fillStyle = '#5c7cfa'; circle(g, 212, 262, 8); g.fill();
        g.fillStyle = '#ffd166'; circle(g, 238, 262, 8); g.fill();
        // Head
        g.fillStyle = lg(g, 128, 90, 272, 168, [[0, '#b8e1f7'], [1, '#5ca6d1']]);
        rr(g, 126, 88, 148, 80, 24); g.fill(); stroke(g, '#1c3d59', 4.5);
        // Ears
        g.fillStyle = '#ffd166'; rr(g, 110, 112, 18, 34, 6); g.fill(); stroke(g, '#5c420c', 3); rr(g, 272, 112, 18, 34, 6); g.fill(); stroke(g, '#5c420c', 3);
        // Eyes & mouth
        rr(g, 144, 104, 38, 30, 9); g.fillStyle = '#1c2433'; g.fill();
        rr(g, 218, 104, 38, 30, 9); g.fill();
        g.fillStyle = '#ffe66d'; circle(g, 163, 119, 9); g.fill(); circle(g, 237, 119, 9); g.fill();
        g.fillStyle = '#1c2433'; rr(g, 162, 144, 76, 14, 5); g.fill();
        g.strokeStyle = '#e9f1f8'; g.lineWidth = 2.5;
        for (let x = 170; x < 236; x += 10) { g.beginPath(); g.moveTo(x, 145); g.lineTo(x, 156); g.stroke(); }
      }
    },
    {
      key: 'vase', name: 'Ceramic Vase', short: 'Vase',
      draw(g) {
        // Handles
        g.strokeStyle = '#147d88'; g.lineWidth = 15;
        g.beginPath(); g.arc(128, 150, 30, Math.PI * 0.55, Math.PI * 1.6); g.stroke();
        g.beginPath(); g.arc(272, 150, 30, -Math.PI * 0.6, Math.PI * 0.45); g.stroke();
        // Vase silhouette
        g.beginPath();
        g.moveTo(166, 66); g.lineTo(234, 66); g.lineTo(230, 108);
        g.bezierCurveTo(230, 134, 306, 152, 304, 232);
        g.bezierCurveTo(302, 302, 254, 326, 246, 342); g.lineTo(252, 354); g.lineTo(148, 354); g.lineTo(154, 342);
        g.bezierCurveTo(146, 326, 98, 302, 96, 232); g.bezierCurveTo(94, 152, 170, 134, 170, 108); g.closePath();
        g.fillStyle = lg(g, 100, 70, 304, 354, [[0, '#63e2d8'], [0.45, '#20b2aa'], [0.85, '#0f7c85'], [1, '#0a5b66']]); g.fill(); stroke(g, '#083f48', 4.5);
        // Cream bands & lip
        g.fillStyle = '#f7efdc'; rr(g, 162, 62, 76, 18, 8); g.fill(); stroke(g, '#0b5560', 3);
        g.fillStyle = '#f7efdc'; rr(g, 146, 338, 108, 16, 6); g.fill(); stroke(g, '#0b5560', 3);
        // Decorative band & floral motif
        g.strokeStyle = 'rgba(247,239,220,0.85)'; g.lineWidth = 5;
        g.beginPath(); g.moveTo(104, 194); g.quadraticCurveTo(200, 212, 296, 194); g.stroke();
        g.beginPath(); g.moveTo(106, 290); g.quadraticCurveTo(200, 306, 294, 290); g.stroke();
        g.fillStyle = '#f7efdc';
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; ell(g, 200 + Math.cos(a) * 26, 246 + Math.sin(a) * 24, 15, 8, a); g.fill(); }
        circle(g, 200, 246, 11); g.fillStyle = '#ffcf5c'; g.fill();
        g.fillStyle = 'rgba(255,255,255,0.45)'; ell(g, 146, 236, 11, 46, 0.12); g.fill();
      }
    },
    {
      key: 'chest', name: 'Treasure Chest', short: 'Chest',
      draw(g) {
        // Base box
        g.fillStyle = lg(g, 64, 196, 336, 330, [[0, '#a8612d'], [0.5, '#8b4820'], [1, '#5e2d12']]);
        rr(g, 62, 196, 276, 134, 10); g.fill(); stroke(g, '#2f1708', 4.5);
        g.strokeStyle = 'rgba(45,20,6,0.45)'; g.lineWidth = 3;
        for (const y of [230, 264, 298]) { g.beginPath(); g.moveTo(64, y); g.lineTo(336, y); g.stroke(); }
        // Arched lid
        g.beginPath(); g.moveTo(60, 198); g.bezierCurveTo(60, 110, 340, 110, 340, 198); g.closePath();
        g.fillStyle = lg(g, 60, 120, 340, 198, [[0, '#c97b3e'], [0.5, '#a95f2b'], [1, '#7d3f19']]); g.fill(); stroke(g, '#2f1708', 4.5);
        g.strokeStyle = 'rgba(45,20,6,0.35)'; g.lineWidth = 3;
        for (const x of [128, 200, 272]) { g.beginPath(); g.moveTo(x, 130); g.lineTo(x, 196); g.stroke(); }
        // Gold seam glow
        g.fillStyle = '#ffe27a'; rr(g, 64, 190, 272, 10, 4); g.fill();
        // Brass bands
        g.fillStyle = lg(g, 0, 112, 0, 330, [[0, '#ffe082'], [0.5, '#d99b26'], [1, '#9c660d']]);
        for (const bx of [96, 280]) { rr(g, bx, 124, 24, 206, 5); g.fill(); stroke(g, '#5e3c05', 3); }
        g.fillStyle = '#d99b26'; rr(g, 62, 184, 276, 14, 4); g.fill(); stroke(g, '#5e3c05', 2.5);
        rr(g, 62, 314, 276, 16, 4); g.fill(); stroke(g, '#5e3c05', 2.5);
        // Lock plate
        g.fillStyle = lg(g, 180, 180, 220, 252, [[0, '#fff0a8'], [1, '#d99b26']]);
        rr(g, 176, 176, 48, 66, 10); g.fill(); stroke(g, '#5e3c05', 3.5);
        g.fillStyle = '#3a2205'; circle(g, 200, 202, 9); g.fill();
        g.beginPath(); g.moveTo(195, 206); g.lineTo(205, 206); g.lineTo(209, 224); g.lineTo(191, 224); g.closePath(); g.fill();
      }
    },
    {
      key: 'trophy', name: 'Crystal Trophy', short: 'Trophy',
      draw(g) {
        // Outer glow halo (soft radial, no blur filter)
        circle(g, 200, 156, 142); g.fillStyle = rg(g, 200, 156, 20, 200, 156, 142, [[0, 'rgba(160,240,255,0.35)'], [1, 'rgba(160,240,255,0)']]); g.fill();
        // Prism stem
        g.beginPath(); g.moveTo(168, 226); g.lineTo(232, 226); g.lineTo(248, 308); g.lineTo(152, 308); g.closePath();
        g.fillStyle = lg(g, 152, 226, 248, 308, [[0, '#e0fbff'], [0.5, '#7ddff2'], [1, '#3aa6d8']]); g.fill(); stroke(g, '#176d96', 3.5);
        // Base pedestal
        g.fillStyle = lg(g, 122, 300, 278, 362, [[0, '#3b4254'], [1, '#171b26']]);
        rr(g, 126, 304, 148, 52, 8); g.fill(); stroke(g, '#0a0d14', 4);
        g.fillStyle = lg(g, 118, 292, 282, 312, [[0, '#ffe894'], [1, '#d49418']]);
        rr(g, 116, 290, 168, 20, 6); g.fill(); stroke(g, '#6e4706', 3);
        g.fillStyle = '#f2b735'; rr(g, 162, 320, 76, 22, 4); g.fill(); stroke(g, '#6e4706', 2);
        // Crystal star facets
        star(g, 200, 152, 5, 108, 48); g.fillStyle = lg(g, 110, 60, 290, 250, [[0, '#f2feff'], [0.4, '#9eeeff'], [1, '#3ea8e8']]); g.fill(); stroke(g, '#1378b5', 4);
        // Inner facets triangles
        const outer = [], inner = [];
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + i * TAU / 5, b = a + Math.PI / 5;
          outer.push([200 + Math.cos(a) * 108, 152 + Math.sin(a) * 108]);
          inner.push([200 + Math.cos(b) * 48, 152 + Math.sin(b) * 48]);
        }
        for (let i = 0; i < 5; i++) {
          const o = outer[i], inn = inner[i], prevInn = inner[(i + 4) % 5];
          g.beginPath(); g.moveTo(200, 152); g.lineTo(inn[0], inn[1]); g.lineTo(o[0], o[1]); g.closePath();
          g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(60,160,230,0.28)'; g.fill();
          g.beginPath(); g.moveTo(200, 152); g.lineTo(prevInn[0], prevInn[1]); g.lineTo(o[0], o[1]); g.closePath();
          g.fillStyle = i % 2 === 0 ? 'rgba(120,220,255,0.35)' : 'rgba(255,255,255,0.45)'; g.fill();
        }
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2;
        for (const o of outer) { g.beginPath(); g.moveTo(200, 152); g.lineTo(o[0], o[1]); g.stroke(); }
        star(g, 200, 152, 5, 34, 15); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill();
        sparkle(g, 126, 92, 18, '#ffffff'); sparkle(g, 284, 118, 14, '#ffffff'); sparkle(g, 258, 214, 10, '#fff6c8');
      }
    }
  ];

  const spriteCache = {};
  const dirtSeedCache = {};
  function getSprite(itemId) {
    if (spriteCache[itemId]) return spriteCache[itemId];
    const c = document.createElement('canvas');
    c.width = 400; c.height = 400;
    const g = c.getContext('2d');
    ITEMS[itemId].draw(g);
    spriteCache[itemId] = c;
    return c;
  }
  function getVariantSprite(itemId, variant) {
    const key = itemId + ':' + variant;
    if (spriteCache[key]) return spriteCache[key];
    const base = getSprite(itemId);
    const c = document.createElement('canvas');
    c.width = 400; c.height = 400;
    const g = c.getContext('2d');
    if (variant === 'golden') {
      // Warm golden halo behind silhouette
      circle(g, 200, 205, 180); g.fillStyle = rg(g, 200, 205, 30, 200, 205, 180, [[0, 'rgba(255,214,90,0.45)'], [1, 'rgba(255,214,90,0)']]); g.fill();
    }
    g.drawImage(base, 0, 0);
    if (variant === 'mint' || variant === 'golden') {
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = variant === 'mint' ? 'rgba(46, 212, 170, 0.22)' : 'rgba(255, 190, 40, 0.26)';
      g.fillRect(0, 0, 400, 400);
      g.restore();
    }
    spriteCache[key] = c;
    return c;
  }

  function drawToolIcon(g, idx, cx, cy, s) {
    g.save(); g.translate(cx, cy); g.scale(s / 64, s / 64);
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (idx === 0) {
      // Pressure washer lance
      g.save(); g.rotate(-0.55);
      g.fillStyle = '#28313f'; rr(g, -36, -7, 58, 14, 5); g.fill();
      g.fillStyle = '#ffb703'; rr(g, -28, -12, 28, 24, 6); g.fill(); g.strokeStyle = '#3c2a05'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#28313f'; rr(g, -28, 8, 13, 22, 4); g.fill();
      g.fillStyle = '#d7e0ea'; rr(g, 16, -4, 22, 8, 3); g.fill();
      g.restore();
      // Water droplet
      g.fillStyle = '#4cc9f0'; g.beginPath(); g.moveTo(24, -6); g.quadraticCurveTo(36, 12, 25, 18); g.quadraticCurveTo(14, 12, 24, -6); g.fill();
    } else if (idx === 1) {
      // Foam sponge
      g.fillStyle = '#2ec4b6'; rr(g, -26, -22, 52, 18, 7); g.fill(); g.strokeStyle = '#12655e'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#ffd166'; rr(g, -26, -8, 52, 28, 8); g.fill(); g.strokeStyle = '#7a4d0c'; g.stroke();
      g.fillStyle = 'rgba(200,130,20,0.4)';
      circle(g, -12, 4, 3); g.fill(); circle(g, 6, 10, 4); g.fill(); circle(g, 14, 0, 2.5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.92)';
      circle(g, 20, -20, 8); g.fill(); circle(g, 28, -8, 6); g.fill(); circle(g, -22, -24, 6); g.fill();
    } else {
      // Polish cloth
      g.save(); g.rotate(0.25);
      g.fillStyle = '#b388ff'; rr(g, -24, -20, 48, 40, 12); g.fill(); g.strokeStyle = '#4c2a85'; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2.5; g.setLineDash([4, 4]); rr(g, -17, -13, 34, 26, 8); g.stroke(); g.setLineDash([]);
      g.restore();
      sparkle(g, 24, -20, 11, '#ffd166'); sparkle(g, -26, -22, 7, '#fff3b0');
    }
    g.restore();
  }

  // Full interactive tool drawn in screen/virtual coordinates at cleaning impact point (tx, ty).
  function drawActiveTool(g, stage, tx, ty, angle, time, active) {
    g.save();
    if (stage === 0) {
      // Water jet from nozzle (tx + 118, ty + 128) to impact point (tx, ty)
      const nx = tx + 108, ny = ty + 126;
      g.save();
      const sprayGrad = g.createLinearGradient(nx - 12, ny - 12, tx, ty);
      sprayGrad.addColorStop(0, 'rgba(186,230,253,0.95)'); sprayGrad.addColorStop(0.55, 'rgba(56,189,248,0.68)'); sprayGrad.addColorStop(1, 'rgba(224,242,254,0.85)');
      g.fillStyle = sprayGrad;
      g.beginPath(); g.moveTo(nx - 12, ny - 13); g.lineTo(tx - 30, ty - 10); g.quadraticCurveTo(tx, ty - 24, tx + 32, ty + 8); g.lineTo(tx - 22, ty + 24); g.lineTo(nx + 7, ny + 8); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        g.beginPath(); g.moveTo(nx - 4 + i * 2, ny - 4 + i * 2); g.quadraticCurveTo((nx + tx) / 2 + i * 5, (ny + ty) / 2 + Math.sin(time * 40 + i) * 4, tx + i * 7, ty + i * 3); g.stroke();
      }
      if (active) {
        // Splash crown at impact
        g.strokeStyle = 'rgba(210,248,255,0.85)'; g.lineWidth = 3;
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI + (i / 6) * Math.PI * 1.4 + 0.4;
          const r = 22 + Math.sin(time * 35 + i * 2) * 7;
          g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + Math.cos(a) * r, ty + Math.sin(a) * r); g.stroke();
        }
      }
      g.restore();
      // Nozzle & gun body
      g.save(); g.translate(nx + 8, ny + 10); g.rotate(-0.86 + angle * 0.15);
      g.fillStyle = '#2b3445'; rr(g, -118, -11, 116, 22, 7); g.fill(); g.strokeStyle = '#131a26'; g.lineWidth = 3.5; g.stroke();
      g.fillStyle = '#c7d3e0'; rr(g, -12, -8, 26, 16, 4); g.fill();
      g.fillStyle = '#ffb703'; rr(g, -148, -18, 42, 36, 9); g.fill(); g.strokeStyle = '#4a3204'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#202938'; rr(g, -142, 14, 20, 42, 6); g.fill();
      // Hose loop
      g.strokeStyle = '#1e2532'; g.lineWidth = 9; g.beginPath(); g.moveTo(-132, 52); g.quadraticCurveTo(-150, 108, -56, 120); g.stroke();
      g.restore();
    } else if (stage === 1) {
      // Foam sponge with suds
      g.save(); g.translate(tx, ty); g.rotate(Math.sin(time * 9) * (active ? 0.18 : 0.04) + 0.12);
      if (active) {
        g.fillStyle = 'rgba(255,255,255,0.28)'; circle(g, 0, 0, 54 + Math.sin(time * 25) * 5); g.fill();
      }
      g.fillStyle = 'rgba(0,0,0,0.14)'; rr(g, -44, -28 + 8, 88, 60, 16); g.fill();
      g.fillStyle = '#2ec4b6'; rr(g, -46, -34, 92, 30, 12); g.fill(); g.strokeStyle = '#115e57'; g.lineWidth = 3.5; g.stroke();
      g.fillStyle = lg(g, -40, -6, 40, 30, [[0, '#ffe08a'], [1, '#f5b82e']]);
      rr(g, -46, -8, 92, 38, 12); g.fill(); g.strokeStyle = '#7a4d0c'; g.lineWidth = 3.5; g.stroke();
      g.fillStyle = 'rgba(185,115,20,0.45)';
      circle(g, -26, 8, 4); g.fill(); circle(g, -6, 18, 5); g.fill(); circle(g, 18, 8, 4.5); g.fill(); circle(g, 30, 20, 3); g.fill();
      // Bubbles
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + time * 0.7, br = 7 + (i % 3) * 4;
        const bx = Math.cos(a) * 52, by = Math.sin(a) * 34 - 8;
        g.fillStyle = 'rgba(255,255,255,0.88)'; circle(g, bx, by, br); g.fill();
        g.fillStyle = 'rgba(160,225,255,0.55)'; circle(g, bx - br * 0.3, by - br * 0.3, br * 0.35); g.fill();
      }
      g.restore();
    } else {
      // Polish microfiber cloth + gleam
      g.save(); g.translate(tx, ty); g.rotate(Math.sin(time * 7) * (active ? 0.24 : 0.06) - 0.2);
      g.fillStyle = 'rgba(40,20,60,0.16)'; ell(g, 4, 12, 52, 40); g.fill();
      g.fillStyle = lg(g, -46, -36, 46, 36, [[0, '#d9b8ff'], [0.6, '#b07cf5'], [1, '#8a55d8']]);
      g.beginPath(); g.moveTo(-48, -20); g.quadraticCurveTo(-40, -42, -12, -38); g.lineTo(44, -30); g.quadraticCurveTo(54, -10, 42, 34);
      g.lineTo(-30, 40); g.quadraticCurveTo(-54, 26, -48, -20); g.closePath();
      g.fill(); g.strokeStyle = '#4b2788'; g.lineWidth = 3.5; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2.5; g.setLineDash([5, 5]);
      g.beginPath(); g.moveTo(-34, -18); g.lineTo(30, -20); g.lineTo(30, 24); g.lineTo(-28, 26); g.closePath(); g.stroke(); g.setLineDash([]);
      g.restore();
      if (active) { sparkle(g, tx - 42, ty - 42, 15, '#fff4b8'); sparkle(g, tx + 44, ty - 30, 11, '#ffffff'); }
    }
    g.restore();
  }

  window.GrimeArt = { ITEMS, getSprite, getVariantSprite, drawToolIcon, drawActiveTool, sparkle, star, rr };
})();

;
/* Grime Away ASMR - 3-step pressure wash, foam scrub & polish restoration game */
(function () {
  'use strict';

  const GAME_TITLE = "Grime Away ASMR";
  const SAVE_KEY = 'grime_away_asmr_save_v1';
  document.title = GAME_TITLE;

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });
  const Art = window.GrimeArt;
  const ITEMS = Art.ITEMS;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  const STAGES = [
    { key: 'wash', label: 'Power Wash', tool: 'Power Washer', threshold: 92, color: '#0ea5e9', light: '#7dd3fc', brushR: 36 },
    { key: 'foam', label: 'Foam Scrub', tool: 'Foam Sponge', threshold: 92, color: '#14b8a6', light: '#99f6e4', brushR: 34 },
    { key: 'polish', label: 'Polish', tool: 'Polish Cloth', threshold: 92, color: '#8b5cf6', light: '#ddd6fe', brushR: 38 }
  ];
  const QUALITY_NAMES = ['Classic', 'Mint', 'Golden'];

  // ---------------- Persistent save ----------------
  function defaultSave() {
    return { musicOn: true, sfxOn: true, coins: 0, unlocked: {}, bestStars: {}, bestQuality: {}, bestTime: {}, lastLevel: 1 };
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
          for (const k of ['unlocked', 'bestStars', 'bestQuality', 'bestTime']) save[k] = Object.assign({}, d[k] || {});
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
      cloudTimer = setTimeout(() => { cloudTimer = null; try { bridge.cloudSave(save); } catch (e) {} }, 900);
    }
  }
  function unlockedCount() {
    let n = 0;
    for (let i = 0; i < 12; i++) if (save.unlocked[i]) n++;
    return n;
  }

  // ---------------- Audio (WebAudio) ----------------
  let audioCtx = null, masterGain = null, musicGain = null, sfxGain = null;
  let noiseBuf = null, toolNoiseGain = null, toolFilter = null, bgmTimer = null, bgmStep = 0;
  function ensureAudio() {
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        masterGain = audioCtx.createGain(); masterGain.gain.value = 1; masterGain.connect(audioCtx.destination);
        musicGain = audioCtx.createGain(); musicGain.gain.value = 0.14; musicGain.connect(masterGain);
        sfxGain = audioCtx.createGain(); sfxGain.gain.value = 0.6; sfxGain.connect(masterGain);
        const len = Math.floor(audioCtx.sampleRate * 2);
        noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = audioCtx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
        toolFilter = audioCtx.createBiquadFilter(); toolFilter.type = 'bandpass'; toolFilter.frequency.value = 950; toolFilter.Q.value = 1.1;
        toolNoiseGain = audioCtx.createGain(); toolNoiseGain.gain.value = 0;
        src.connect(toolFilter); toolFilter.connect(toolNoiseGain); toolNoiseGain.connect(sfxGain);
        src.start();
        startBgmLoop();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      applyAudioGains();
    } catch (e) {}
  }
  function isFrozen() { return adPauseCount > 0 || blurPaused || userPaused || gmPaused; }
  function isMutedNow() { return isFrozen() || document.hidden; }
  function applyAudioGains() {
    if (!audioCtx || !musicGain || !sfxGain || !masterGain) return;
    try {
      const m = isMutedNow();
      masterGain.gain.setTargetAtTime(m ? 0 : 1, audioCtx.currentTime, 0.015);
      musicGain.gain.setTargetAtTime(save.musicOn && !m ? 0.14 : 0, audioCtx.currentTime, 0.03);
      sfxGain.gain.setTargetAtTime(save.sfxOn && !m ? 0.55 : 0, audioCtx.currentTime, 0.015);
      if (toolNoiseGain) {
        const active = screen === 'play' && !celebrating && cleaningNow && !m && save.sfxOn;
        toolNoiseGain.gain.setTargetAtTime(active ? (stage === 0 ? 0.5 : 0.32) : 0, audioCtx.currentTime, 0.04);
        if (active && toolFilter) {
          toolFilter.frequency.setTargetAtTime(stage === 0 ? 820 : (stage === 1 ? 1550 : 3100), audioCtx.currentTime, 0.05);
          toolFilter.type = stage === 2 ? 'highpass' : 'bandpass';
        }
      }
    } catch (e) {}
  }
  function tone(freq, dur, type, vol, when) {
    if (!audioCtx || audioCtx.state !== 'running' || !save.sfxOn || isMutedNow()) return;
    try {
      const t = audioCtx.currentTime + (when || 0);
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.14, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(sfxGain);
      o.start(t); o.stop(t + dur + 0.03);
    } catch (e) {}
  }
  function startBgmLoop() {
    if (bgmTimer) return;
    const melody = [523.25, 659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 880, 1046.5, 880, 783.99, 659.25, 587.33];
    const bass = [261.63, 220, 174.61, 196];
    bgmTimer = setInterval(() => {
      if (!audioCtx || audioCtx.state !== 'running' || isMutedNow() || !save.musicOn) return;
      try {
        const t = audioCtx.currentTime;
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(melody[bgmStep % melody.length], t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        o.connect(g); g.connect(musicGain); o.start(t); o.stop(t + 0.45);
        if (bgmStep % 4 === 0) {
          const b = audioCtx.createOscillator(), bg = audioCtx.createGain();
          b.type = 'sine'; b.frequency.setValueAtTime(bass[Math.floor(bgmStep / 4) % bass.length], t);
          bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.2, t + 0.03); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
          b.connect(bg); bg.connect(musicGain); b.start(t); b.stop(t + 0.8);
        }
        bgmStep++;
      } catch (e) {}
    }, 250);
  }
  function sfxClick() { ensureAudio(); tone(660, 0.08, 'triangle', 0.12); }
  function sfxStage() { tone(523.25, 0.16, 'triangle', 0.16, 0); tone(659.25, 0.18, 'triangle', 0.16, 0.08); tone(783.99, 0.3, 'triangle', 0.18, 0.16); }
  function sfxFanfare() { const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]; notes.forEach((f, i) => tone(f, 0.35, 'triangle', 0.2, i * 0.085)); }
  function sfxBubble() { tone(500 + Math.random() * 500, 0.07, 'sine', 0.07); }

  // ---------------- Lifecycle & pause state ----------------
  let adPauseCount = 0, blurPaused = false, userPaused = false, gmPaused = false;
  function setAdPaused(flag) {
    adPauseCount = flag ? 1 : 0;
    applyAudioGains();
  }

  // ---------------- Game state ----------------
  let W = 1280, H = 720, dpr = 1;
  const view = { portrait: false, k: 1, ox: 0, oy: 0, vw: 960, vh: 720 };
  let screen = 'menu'; // menu, collection, play, complete, gameOver
  let mode = 'rush'; // rush, zen
  let level = 1, selectedLevel = 1;
  let stage = 0, progress = 0, overallProgress = 0;
  let timeLeft = 80, timeLimit = 80, elapsed = 0, simTime = 0;
  let starsEarned = 0, lastEarnedCoins = 0, lastQuality = 0, newBestStars = false;
  let celebrating = false, celebrateTimer = 0;
  let toolSwitchFlash = 0, bannerText = '', bannerUntil = 0;
  let cleaningHeld = false, spaceHeld = false, autoCleanToggle = false, cleaningNow = false;
  let toolX = 410, toolY = 360, lastCleanX = 410, lastCleanY = 360;
  let pointerX = 410, pointerY = 360;
  let particles = [], floaters = [], sparkles = [];
  let rewardCount = 0, lastToast = '', toastUntil = 0;
  let manualStep = false;
  let lastButtons = [];
  let runSeed = 1;
  const bridge = window.GameBridge || null;

  // Dirt layers in local 360x360 coordinate space
  const DIRT = 360, GRID = 60, CELL = DIRT / GRID;
  let itemSprite = null, dirtySnapshot = null, dirtLayers = [];
  const ITEM_BOX_V = { landscape: 432, portrait: 330 };

  function seededRnd(seedObj) {
    seedObj.s = (seedObj.s * 1664525 + 1013904223) >>> 0;
    return seedObj.s / 4294967296;
  }

  function computeCellSums(layer) {
    const data = layer.g.getImageData(0, 0, DIRT, DIRT).data;
    let sum = 0;
    for (let cy = 0; cy < GRID; cy++) {
      for (let cx = 0; cx < GRID; cx++) {
        let s = 0;
        for (let y = cy * CELL; y < (cy + 1) * CELL; y++) {
          let idx = (y * DIRT + cx * CELL) * 4 + 3;
          for (let x = 0; x < CELL; x++, idx += 4) s += data[idx];
        }
        layer.cells[cy * GRID + cx] = s;
        sum += s;
      }
    }
    layer.curSum = sum;
  }

  function buildDirtLayers(itemId) {
    itemSprite = Art.getSprite(itemId);
    const spritePixels = itemSprite.getContext('2d').getImageData(0, 0, 400, 400).data;
    dirtLayers = [];
    for (let s = 0; s < 3; s++) {
      const c = document.createElement('canvas'); c.width = DIRT; c.height = DIRT;
      const g = c.getContext('2d');
      const rngObj = { s: ((itemId + 1) * 7919 + (s + 1) * 104729 + runSeed * 977) >>> 0 };
      const rng = () => seededRnd(rngObj);
      function sampleOnItem() {
        for (let tries = 0; tries < 14; tries++) {
          const x = 40 + rng() * (DIRT - 80), y = 40 + rng() * (DIRT - 80);
          const sx = Math.floor(x * 400 / DIRT), sy = Math.floor(y * 400 / DIRT);
          if (spritePixels[(sy * 400 + sx) * 4 + 3] > 110) return [x, y];
        }
        return [DIRT / 2, DIRT / 2];
      }
      if (s === 0) {
        // Mud clods & splashes
        for (let i = 0; i < 30; i++) {
          const [x, y] = sampleOnItem();
          const R = 22 + rng() * 34;
          g.beginPath();
          const pts = 10;
          for (let k = 0; k <= pts; k++) {
            const a = (k / pts) * TAU, rad = R * (0.72 + rng() * 0.42);
            const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad * 0.82;
            if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
          const cols = [['#6b421e', '#8c5a2c'], ['#4e3016', '#734a24'], ['#8a5b2d', '#a37340']][i % 3];
          g.fillStyle = 'rgba(' + (i % 3 === 0 ? '105,64,30' : (i % 3 === 1 ? '82,50,22' : '134,90,44')) + ',0.94)';
          g.fill();
          g.fillStyle = cols[1]; g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1;
          for (let d = 0; d < 6; d++) {
            g.fillStyle = 'rgba(66,40,18,0.85)';
            g.beginPath(); g.arc(x + (rng() - 0.5) * R * 2.4, y + (rng() - 0.5) * R * 2, 2 + rng() * 5, 0, TAU); g.fill();
          }
        }
      } else if (s === 1) {
        // Grease smudges, oil drips & tea rings
        for (let i = 0; i < 24; i++) {
          const [x, y] = sampleOnItem();
          const rx = 18 + rng() * 26, ry = 14 + rng() * 22;
          const gr = g.createRadialGradient(x, y, 2, x, y, Math.max(rx, ry));
          gr.addColorStop(0, 'rgba(74,70,28,0.86)'); gr.addColorStop(0.65, 'rgba(96,88,38,0.62)'); gr.addColorStop(1, 'rgba(96,88,38,0)');
          g.fillStyle = gr;
          g.beginPath(); g.ellipse(x, y, rx, ry, rng() * 3, 0, TAU); g.fill();
          if (i % 3 === 0) {
            g.strokeStyle = 'rgba(122,72,24,0.7)'; g.lineWidth = 4.5;
            g.beginPath(); g.arc(x + 8, y - 6, 14 + rng() * 10, 0, TAU); g.stroke();
          }
          if (i % 4 === 0) {
            g.fillStyle = 'rgba(64,58,22,0.72)'; rr(g, x - 4, y, 8, 26 + rng() * 20, 4); g.fill();
          }
        }
      } else {
        // Cloudy haze, chalky water spots & dust film
        for (let i = 0; i < 24; i++) {
          const [x, y] = sampleOnItem();
          const R = 34 + rng() * 38;
          const gr = g.createRadialGradient(x, y, 2, x, y, R);
          gr.addColorStop(0, 'rgba(206,214,226,0.66)'); gr.addColorStop(0.7, 'rgba(216,224,234,0.4)'); gr.addColorStop(1, 'rgba(216,224,234,0)');
          g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
        }
        for (let i = 0; i < 65; i++) {
          const [x, y] = sampleOnItem();
          g.strokeStyle = 'rgba(248,252,255,0.72)'; g.lineWidth = 2;
          g.beginPath(); g.arc(x, y, 3 + rng() * 7, 0, TAU); g.stroke();
          g.fillStyle = 'rgba(240,246,252,0.5)';
          g.beginPath(); g.arc(x, y, 2 + rng() * 4, 0, TAU); g.fill();
        }
      }
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(itemSprite, 0, 0, DIRT, DIRT);
      g.globalCompositeOperation = 'source-over';
      const layer = { canvas: c, g, cells: new Float32Array(GRID * GRID), curSum: 1, initialSum: 1, cleanPct: 0 };
      computeCellSums(layer);
      layer.initialSum = Math.max(1, layer.curSum);
      dirtLayers.push(layer);
    }
    // Composite dirty snapshot for Before thumbnail
    const snap = document.createElement('canvas'); snap.width = 400; snap.height = 400;
    const sg = snap.getContext('2d');
    sg.drawImage(itemSprite, 0, 0);
    sg.drawImage(dirtLayers[0].canvas, 0, 0, 400, 400);
    sg.globalAlpha = 0.65;
    sg.drawImage(dirtLayers[1].canvas, 0, 0, 400, 400);
    sg.globalAlpha = 1;
    dirtySnapshot = snap;
  }

  function brushErase(px, py, R, strength) {
    const l = dirtLayers[stage];
    if (!l || l.curSum <= 0.5) return;
    const g = l.g;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    const gr = g.createRadialGradient(px, py, R * 0.15, px, py, R);
    gr.addColorStop(0, 'rgba(0,0,0,' + Math.min(1, 0.95 * strength).toFixed(3) + ')');
    gr.addColorStop(0.62, 'rgba(0,0,0,' + Math.min(1, 0.75 * strength).toFixed(3) + ')');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(px, py, R, 0, TAU); g.fill();
    g.restore();

    const minX = Math.max(0, Math.floor((px - R) / CELL)), maxX = Math.min(GRID - 1, Math.floor((px + R) / CELL));
    const minY = Math.max(0, Math.floor((py - R) / CELL)), maxY = Math.min(GRID - 1, Math.floor((py + R) / CELL));
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        const ccx = (cx + 0.5) * CELL, ccy = (cy + 0.5) * CELL;
        const dist = Math.hypot(ccx - px, ccy - py);
        const half = CELL * 0.62;
        if (dist - half >= R) continue;
        let frac;
        if (dist + half <= R * 0.62) frac = 0.92;
        else frac = clamp(1 - (dist - half) / (R * 0.55), 0, 1) * 0.92;
        const factor = clamp(frac * strength, 0, 1);
        const idx = cy * GRID + cx;
        l.cells[idx] *= (1 - factor);
      }
    }
    let sum = 0;
    for (let i = 0; i < l.cells.length; i++) sum += l.cells[i];
    l.curSum = sum;
    l.cleanPct = clamp((1 - sum / l.initialSum) * 100, 0, 100);
  }

  function cleanSegment(x0, y0, x1, y1, strengthScale) {
    const R = STAGES[stage].brushR;
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const steps = Math.max(1, Math.ceil(dist / (R * 0.42)));
    const strength = clamp((0.68 + Math.min(dist, 40) * 0.014) * (strengthScale || 1), 0.3, 0.96);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      brushErase(lerp(x0, x1, t), lerp(y0, y1, t), R, strength);
    }
    progress = dirtLayers[stage].cleanPct;
    overallProgress = (stage + progress / 100) / 3 * 100;
  }

  function stageToVirtual(px, py) {
    const b = getItemBoxVirtual();
    return [((px - b.x) / b.w) * DIRT, ((py - b.y) / b.h) * DIRT];
  }
  function getItemBoxVirtual() {
    const box = view.portrait ? ITEM_BOX_V.portrait : ITEM_BOX_V.landscape;
    const cx = view.portrait ? 210 : 480, cy = view.portrait ? 404 : 364;
    return { x: cx - box / 2, y: cy - box / 2, w: box, h: box, cx, cy };
  }

  function spawnParticles(x, y, count, kind) {
    for (let i = 0; i < count; i++) {
      if (particles.length > 380) particles.shift();
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, sp = 40 + Math.random() * 170;
      const p = { x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: 0.4 + Math.random() * 0.45, maxLife: 0.85, r: 2.5 + Math.random() * 5, kind, rot: Math.random() * TAU };
      if (kind === 'confetti') { p.vx = (Math.random() - 0.5) * 480; p.vy = -220 - Math.random() * 260; p.life = p.maxLife = 2.0 + Math.random(); p.r = 4 + Math.random() * 5; }
      particles.push(p);
    }
  }
  function addFloater(text, x, y, color) {
    floaters.push({ text, x, y, color: color || '#ffffff', life: 1.2, maxLife: 1.2 });
    if (floaters.length > 14) floaters.shift();
  }
  function showToast(msg, dur) {
    lastToast = msg; toastUntil = simTime + (dur || 2.3);
  }

  function startLevel(lv, m) {
    level = ((lv - 1) % 12 + 12) % 12 + 1;
    selectedLevel = level;
    mode = m || mode || 'rush';
    save.lastLevel = level; persist(false);
    runSeed = (runSeed + 1) % 100000;
    buildDirtLayers(level - 1);
    stage = 0; progress = 0; overallProgress = 0;
    timeLimit = Math.max(78, 88 - level); timeLeft = timeLimit;
    elapsed = 0; celebrating = false; celebrateTimer = 0;
    rewardCount = 0; cleaningHeld = false; autoCleanToggle = false; cleaningNow = false;
    particles = []; floaters = [];
    const b = getItemBoxVirtual();
    toolX = b.cx - 60; toolY = b.cy - 30; lastCleanX = toolX; lastCleanY = toolY;
    userPaused = false; blurPaused = false;
    screen = 'play';
    bannerText = 'Stage 1 · ' + STAGES[0].tool; bannerUntil = simTime + 1.8;
    applyAudioGains();
  }

  function advanceStageIfReady() {
    if (screen !== 'play' || celebrating) return;
    if (progress >= STAGES[stage].threshold - 0.001) {
      if (stage < 2) {
        stage++;
        progress = dirtLayers[stage].cleanPct;
        overallProgress = (stage + progress / 100) / 3 * 100;
        toolSwitchFlash = 1;
        bannerText = 'Stage ' + (stage + 1) + ' · ' + STAGES[stage].tool;
        bannerUntil = simTime + 2.0;
        const b = getItemBoxVirtual();
        spawnParticles(b.cx, b.cy, 28, stage === 1 ? 'bubble' : 'spark');
        sfxStage();
      } else {
        completeItem();
      }
    }
  }

  function completeItem() {
    celebrating = true; celebrateTimer = 1.35;
    cleaningHeld = false; cleaningNow = false;
    progress = dirtLayers[2].cleanPct;
    overallProgress = 100;
    bannerText = ''; bannerUntil = 0;
    const b = getItemBoxVirtual();
    spawnParticles(b.cx, b.cy - 80, 85, 'confetti');
    spawnParticles(b.cx, b.cy, 36, 'spark');
    addFloater('SPOTLESS!', b.cx, b.cy - 130, '#ffd166');
    sfxFanfare();
  }

  function finalizeComplete() {
    celebrating = false;
    const par = 46;
    starsEarned = elapsed <= par ? 3 : (elapsed <= par * 1.8 ? 2 : 1);
    lastQuality = starsEarned === 3 ? 2 : (starsEarned === 2 ? 1 : 0);
    lastEarnedCoins = 60 + starsEarned * 30 + Math.max(0, Math.round((timeLimit - elapsed) * 0.8));
    save.coins += lastEarnedCoins;
    const id = level - 1;
    newBestStars = starsEarned > (save.bestStars[id] || 0);
    save.bestStars[id] = Math.max(save.bestStars[id] || 0, starsEarned);
    save.bestQuality[id] = Math.max(save.bestQuality[id] || 0, lastQuality);
    save.bestTime[id] = Math.min(save.bestTime[id] || 9999, Math.round(elapsed * 10) / 10);
    save.unlocked[id] = true;
    screen = 'complete';
    persist(true);
    applyAudioGains();
  }

  function applyReward() {
    rewardCount++;
    save.coins += 50;
    // Remove 40% of the dirt that currently remains on the active stage
    const l = dirtLayers[stage];
    const rem = l.curSum;
    const target = rem * 0.4;
    const order = Array.from(l.cells.keys()).sort((a, b) => l.cells[b] - l.cells[a]);
    let removed = 0;
    const cellIdxList = [];
    for (const idx of order) {
      if (removed >= target || l.cells[idx] <= 0.01) break;
      removed += l.cells[idx];
      cellIdxList.push(idx);
    }
    if (cellIdxList.length) {
      l.g.save();
      l.g.globalCompositeOperation = 'destination-out';
      l.g.fillStyle = 'rgba(0,0,0,1)';
      for (const idx of cellIdxList) {
        const cx = (idx % GRID + 0.5) * CELL, cy = (Math.floor(idx / GRID) + 0.5) * CELL;
        l.g.beginPath(); l.g.arc(cx, cy, CELL * 1.55, 0, TAU); l.g.fill();
      }
      l.g.restore();
      computeCellSums(l);
      l.cleanPct = clamp((1 - l.curSum / l.initialSum) * 100, 0, 100);
    }
    progress = l.cleanPct;
    overallProgress = (stage + progress / 100) / 3 * 100;
    persist(true);
    const b = getItemBoxVirtual();
    spawnParticles(b.cx, b.cy, 36, stage === 1 ? 'bubble' : 'spark');
    addFloater('+50 Coins & Clean Boost!', b.cx, b.cy - 110, '#ffd166');
    tone(880, 0.15, 'sine', 0.16, 0); tone(1318.5, 0.3, 'sine', 0.16, 0.1);
    advanceStageIfReady();
  }

  function requestReward(fromRealGesture) {
    ensureAudio();
    sfxClick();
    if (screen !== 'play' || celebrating || isFrozen()) return;
    bridge.rewarded('auto-clean-40', function () {
      applyReward();
    }, function (reason) {
      if (reason === 'dismissed' || reason === 'skipped') {
        showToast('Ad skipped — no bonus. Try again anytime!');
      } else {
        showToast('Ad not available right now');
      }
    });
  }

  function showNextItemAdAndGo() {
    sfxClick();
    if (navBusy) return;
    navBusy = true;
    const nextLv = (level % 12) + 1;
    bridge.interstitial('next', 'next-item', function () {
      navBusy = false;
      startLevel(nextLv, mode);
    });
  }
  let navBusy = false;

  function handleButton(id) {
    if (!id) return false;
    if (id === 'musicToggle') {
      ensureAudio(); save.musicOn = !save.musicOn; persist(false); applyAudioGains(); return true;
    }
    if (id === 'sfxToggle') {
      ensureAudio(); save.sfxOn = !save.sfxOn; persist(false); applyAudioGains(); sfxClick(); return true;
    }
    if (blurPaused || userPaused || adPauseCount > 0 || gmPaused) {
      blurPaused = false; userPaused = false; applyAudioGains();
      return true;
    }
    sfxClick();
    if (id === 'play' || id === 'playRush') { startLevel(save.lastLevel || 1, 'rush'); return true; }
    if (id === 'playZen') { startLevel(selectedLevel || save.lastLevel || 1, 'zen'); return true; }
    if (id === 'collection' || id === 'albumBtn') { screen = 'collection'; return true; }
    if (id === 'back' || id === 'home' || id === 'menuBtn') { screen = 'menu'; applyAudioGains(); return true; }
    if (id === 'pauseBtn') {
      userPaused = !userPaused;
      applyAudioGains(); return true;
    }
    if (id === 'restart' || id === 'retry') { startLevel(level, mode); return true; }
    if (id === 'reward') { requestReward(true); return true; }
    if (id === 'nextLevel') { showNextItemAdAndGo(); return true; }
    if (id === 'replay') { startLevel(level, mode); return true; }
    if (id === 'zenInstead') { startLevel(level, 'zen'); return true; }
    if (id.indexOf('card-') === 0) {
      const idx = Number(id.slice(5));
      if (idx >= 0 && idx < 12) {
        if (save.unlocked[idx]) startLevel(idx + 1, 'zen');
        else showToast('Unlock at Level ' + (idx + 1) + ' — keep cleaning!');
      }
      return true;
    }
    return false;
  }

  // ---------------- Pointer & keyboard ----------------
  function toVirtual(x, y) { return { x: (x - view.ox) / view.k, y: (y - view.oy) / view.k }; }
  function hitButton(vx, vy) {
    for (let i = lastButtons.length - 1; i >= 0; i--) {
      const b = lastButtons[i];
      if (vx >= b.x && vx <= b.x + b.w && vy >= b.y && vy <= b.y + b.h) return b.id;
    }
    return null;
  }
  function pointerDownCss(x, y) {
    ensureAudio();
    pointerX = (x - view.ox) / view.k; pointerY = (y - view.oy) / view.k;
    if (adPauseCount > 0 || gmPaused) return;
    if (blurPaused || userPaused) { blurPaused = false; userPaused = false; applyAudioGains(); return; }
    if (celebrating && screen === 'play') { celebrateTimer = 0; finalizeComplete(); return; }
    buildButtons();
    const id = hitButton(pointerX, pointerY);
    if (id) { handleButton(id); return; }
    if (screen === 'play') {
      cleaningHeld = true;
      toolX = pointerX; toolY = pointerY;
      lastCleanX = toolX; lastCleanY = toolY;
      cleanAtPointer(0.016);
      applyAudioGains();
    }
  }
  function pointerMoveCss(x, y) {
    pointerX = (x - view.ox) / view.k; pointerY = (y - view.oy) / view.k;
  }
  function pointerUp() { cleaningHeld = false; applyAudioGains(); }

  function cleanAtPointer(dt) {
    const d0 = dirtLayers[stage]; if (!d0) return;
    const b = getItemBoxVirtual();
    const lx0 = ((lastCleanX - b.x) / b.w) * DIRT, ly0 = ((lastCleanY - b.y) / b.h) * DIRT;
    const lx1 = ((toolX - b.x) / b.w) * DIRT, ly1 = ((toolY - b.y) / b.h) * DIRT;
    cleanSegment(lx0, ly0, lx1, ly1, clamp(dt * 60, 0.5, 2.2));
    lastCleanX = toolX; lastCleanY = toolY;
    if (Math.random() < 0.88) {
      const kinds = ['water', 'bubble', 'spark'];
      spawnParticles(toolX, toolY, stage === 0 ? 4 : (stage === 1 ? 6 : 4), kinds[stage]);
    }
    if (Math.random() < 0.025) sfxBubble();
    advanceStageIfReady();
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
    blurPaused = true; cleaningHeld = false; spaceHeld = false;
    applyAudioGains();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { blurPaused = true; cleaningHeld = false; spaceHeld = false; }
    applyAudioGains();
  });

  window.addEventListener('keydown', (e) => {
    const code = e.code || '';
    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') e.preventDefault();
    ensureAudio();
    if (code === 'KeyM') { handleButton('musicToggle'); return; }
    if (code === 'KeyN' || code === 'KeyS') { handleButton('sfxToggle'); return; }
    if (code === 'Escape') {
      if (screen === 'play') { userPaused = !userPaused; blurPaused = false; applyAudioGains(); }
      else if (screen === 'collection' || screen === 'complete' || screen === 'gameOver') { screen = 'menu'; }
      return;
    }
    if (blurPaused || userPaused) {
      if (code === 'Space' || code === 'Enter' || code === 'KeyR') { blurPaused = false; userPaused = false; applyAudioGains(); }
      return;
    }
    if (screen === 'menu') {
      if (code === 'Space' || code === 'Digit1') { handleButton('playRush'); return; }
      if (code === 'Digit2') { handleButton('playZen'); return; }
    }
    if (code === 'KeyR' && (screen === 'play' || screen === 'complete' || screen === 'gameOver')) { handleButton('restart'); return; }
    if (screen === 'play' && code === 'Space') {
      if (!e.repeat) spaceDownAt = simTime;
      spaceHeld = true;
    }
    if (screen === 'play' && code === 'KeyA' && !e.repeat) { autoCleanToggle = !autoCleanToggle; }
  });
  let spaceDownAt = -10;
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      spaceHeld = false;
      if (screen === 'play' && simTime - spaceDownAt < 0.24) autoCleanToggle = !autoCleanToggle;
    }
  });

  if (bridge && bridge.init) {
    bridge.init({
      setAdPaused,
      onExternalPause: function (flag) { gmPaused = !!flag; if (flag) { cleaningHeld = false; spaceHeld = false; } applyAudioGains(); }
    });
  }

  // ---------------- Update loop ----------------
  function update(dt) {
    simTime += dt;
    if (toolSwitchFlash > 0) toolSwitchFlash = Math.max(0, toolSwitchFlash - dt * 2.4);
    // Ambient particles update even on menus (not frozen)
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]; p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'confetti') { p.vy += 260 * dt; p.vx *= 0.985; p.rot += dt * 6; }
      else if (p.kind === 'bubble') { p.vy -= 60 * dt; p.vx *= 0.96; }
      else { p.vy += 420 * dt; p.vx *= 0.97; }
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      floaters[i].life -= dt; floaters[i].y -= 38 * dt;
      if (floaters[i].life <= 0) floaters.splice(i, 1);
    }

    if (isFrozen()) { cleaningNow = false; applyAudioGains(); return; }

    if (screen === 'play') {
      if (celebrating) {
        cleaningNow = false;
        celebrateTimer -= dt;
        if (celebrateTimer <= 0) finalizeComplete();
        applyAudioGains();
        return;
      }
      elapsed += dt;
      if (mode === 'rush') {
        timeLeft -= dt;
        if (timeLeft <= 0) { timeLeft = 0; screen = 'gameOver'; cleaningNow = false; applyAudioGains(); tone(240, 0.4, 'sawtooth', 0.12); return; }
      }
      const active = cleaningHeld || spaceHeld || autoCleanToggle;
      cleaningNow = active;
      if (active) {
        if (cleaningHeld) { toolX = pointerX; toolY = pointerY; }
        else {
          // Serpentine lawnmower sweep across item bounding box
          const b = getItemBoxVirtual();
          const sweepT = simTime * 3.4;
          const rowCount = 10;
          const phase = sweepT % (rowCount * 2);
          const rowIdx = Math.floor(phase / 2);
          const dir = (rowIdx % 2 === 0) ? 1 : -1;
          const local = (phase % 2) / 2;
          const fx = dir === 1 ? local : (1 - local);
          toolX = b.x + b.w * (0.12 + fx * 0.76);
          toolY = b.y + b.h * (0.1 + (rowIdx / (rowCount - 1)) * 0.8);
        }
        cleanAtPointer(dt);
      } else {
        lastCleanX = toolX; lastCleanY = toolY;
      }
      applyAudioGains();
      if (screen === 'play' && !celebrating && progress >= STAGES[stage].threshold) advanceStageIfReady();
    }
  }

  // ---------------- Layout & Buttons ----------------
  function computeView() {
    view.portrait = W / H < 1.2;
    if (view.portrait) {
      view.vw = 420; view.vh = 908;
      view.k = Math.min(W / 420, H / 908);
      view.ox = (W - view.vw * view.k) / 2; view.oy = (H - view.vh * view.k) / 2;
    } else {
      view.vw = 960; view.vh = 720;
      view.k = Math.min(W / 960, H / 720);
      view.ox = (W - view.vw * view.k) / 2; view.oy = (H - view.vh * view.k) / 2;
    }
  }

  function mkBtn(id, label, x, y, w, h, opts) {
    const minH = Math.max(54, 46 / view.k);
    const minW = Math.max(w, 46 / view.k);
    if (h < minH) { y -= (minH - h) / 2; h = minH; }
    if (w < minW) { x -= (minW - w) / 2; w = minW; }
    return Object.assign({ id, label: label || '', x, y, w, h, sub: '', style: 'light', icon: '' }, opts || {});
  }

  function buildButtons() {
    const btns = [];
    const P = view.portrait;
    if (screen === 'menu') {
      btns.push(mkBtn('musicToggle', '', P ? 300 : 790, 12, P ? 54 : 54, 54, { icon: 'music' }));
      btns.push(mkBtn('sfxToggle', '', P ? 358 : 852, 12, 54, 54, { icon: 'sfx' }));
      if (!P) {
        btns.push(mkBtn('play', 'PLAY', 280, 366, 400, 66, { style: 'primary', fontSize: 30 }));
        btns.push(mkBtn('playRush', 'Clean Rush (12 Levels)', 206, 446, 270, 58, { style: 'teal', fontSize: 17 }));
        btns.push(mkBtn('playZen', 'Cozy Zen (No Timer)', 486, 446, 270, 58, { style: 'light', fontSize: 17 }));
        btns.push(mkBtn('collection', 'Collection', 315, 518, 330, 58, { style: 'gold', fontSize: 19, icon: 'star' }));
      } else {
        btns.push(mkBtn('play', 'PLAY', 36, 472, 348, 68, { style: 'primary', fontSize: 32 }));
        btns.push(mkBtn('playRush', 'Clean Rush (12 Levels)', 36, 554, 348, 58, { style: 'teal', fontSize: 18 }));
        btns.push(mkBtn('playZen', 'Cozy Zen (No Timer)', 36, 624, 348, 58, { style: 'light', fontSize: 18 }));
        btns.push(mkBtn('collection', 'Collection', 36, 694, 348, 58, { style: 'gold', fontSize: 20, icon: 'star' }));
      }
    } else if (screen === 'collection') {
      btns.push(mkBtn('back', 'Back', 16, 10, 86, 54, { style: 'light' }));
      btns.push(mkBtn('musicToggle', '', P ? 300 : 790, 10, 54, 54, { icon: 'music' }));
      btns.push(mkBtn('sfxToggle', '', P ? 358 : 852, 10, 54, 54, { icon: 'sfx' }));
      if (!P) {
        for (let i = 0; i < 12; i++) {
          const col = i % 4, row = Math.floor(i / 4);
          btns.push(mkBtn('card-' + i, '', 44 + col * 222, 82 + row * 194, 206, 182, { style: 'card', cardIdx: i }));
        }
      } else {
        for (let i = 0; i < 12; i++) {
          const col = i % 3, row = Math.floor(i / 3);
          btns.push(mkBtn('card-' + i, '', 12 + col * 135, 86 + row * 192, 126, 180, { style: 'card', cardIdx: i }));
        }
      }
    } else {
      // play, complete, gameOver share top audio toggles
      btns.push(mkBtn('musicToggle', '', P ? 300 : 790, 10, 54, 54, { icon: 'music' }));
      btns.push(mkBtn('sfxToggle', '', P ? 358 : 852, 10, 54, 54, { icon: 'sfx' }));
      if (screen === 'play') {
        if (!P) {
          btns.push(mkBtn('home', 'Menu', 16, 10, 64, 54, { style: 'light', fontSize: 14 }));
          btns.push(mkBtn('pauseBtn', 'Pause', 88, 10, 60, 54, { style: 'light', fontSize: 14 }));
          btns.push(mkBtn('reward', 'Watch Ad: Auto-Clean 40%', 340, 624, 350, 58, { style: 'gold', sub: '+50 Coins · Instant Clean Boost', fontSize: 17 }));
          btns.push(mkBtn('restart', 'Retry (R)', 702, 624, 110, 58, { style: 'light', fontSize: 15 }));
        } else {
          btns.push(mkBtn('home', 'Menu', 12, 10, 66, 54, { style: 'light', fontSize: 14 }));
          btns.push(mkBtn('pauseBtn', 'II', 86, 10, 54, 54, { style: 'light', fontSize: 18 }));
          btns.push(mkBtn('reward', 'Watch Ad: Auto-Clean 40%', 16, 662, 388, 62, { style: 'gold', sub: '+50 Coins · Instant Clean Boost', fontSize: 18 }));
          btns.push(mkBtn('restart', 'Retry (R)', 16, 736, 186, 56, { style: 'light', fontSize: 16 }));
          btns.push(mkBtn('albumBtn', 'Album', 218, 736, 186, 56, { style: 'teal', fontSize: 16 }));
        }
      } else if (screen === 'complete') {
        if (!P) {
          btns.push(mkBtn('menuBtn', 'Menu', 176, 560, 110, 58, { style: 'light', fontSize: 16 }));
          btns.push(mkBtn('replay', 'Replay', 298, 560, 140, 58, { style: 'teal', fontSize: 17 }));
          btns.push(mkBtn('nextLevel', 'Next Item', 450, 560, 334, 58, { style: 'primary', fontSize: 22 }));
        } else {
          btns.push(mkBtn('menuBtn', 'Menu', 40, 700, 102, 56, { style: 'light', fontSize: 16 }));
          btns.push(mkBtn('replay', 'Replay', 154, 700, 102, 56, { style: 'teal', fontSize: 16 }));
          btns.push(mkBtn('nextLevel', 'Next Item', 268, 700, 122, 56, { style: 'primary', fontSize: 17 }));
        }
      } else if (screen === 'gameOver') {
        if (!P) {
          btns.push(mkBtn('retry', 'Retry', 268, 404, 200, 58, { style: 'primary', fontSize: 20 }));
          btns.push(mkBtn('zenInstead', 'Cozy Zen', 492, 404, 200, 58, { style: 'teal', fontSize: 20 }));
          btns.push(mkBtn('menuBtn', 'Menu', 385, 478, 190, 56, { style: 'light', fontSize: 17 }));
        } else {
          btns.push(mkBtn('retry', 'Retry', 58, 520, 144, 58, { style: 'primary', fontSize: 20 }));
          btns.push(mkBtn('zenInstead', 'Cozy Zen', 218, 520, 144, 58, { style: 'teal', fontSize: 20 }));
          btns.push(mkBtn('menuBtn', 'Menu', 110, 592, 200, 56, { style: 'light', fontSize: 18 }));
        }
      }
    }
    lastButtons = btns;
    return btns;
  }

  // ---------------- Drawing helpers ----------------
  function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
  function circle2(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function fitFont(g, text, maxW, basePx, weight) {
    let px = basePx;
    const fam = '"Trebuchet MS", "Arial", sans-serif';
    while (px > 8) {
      g.font = (weight || 800) + ' ' + px + 'px ' + fam;
      if (g.measureText(text).width <= maxW) return px;
      px -= 0.5;
    }
    return px;
  }

  const silhouetteCache = {};
  function getSilhouette(id) {
    if (silhouetteCache[id]) return silhouetteCache[id];
    const c = document.createElement('canvas'); c.width = 400; c.height = 400;
    const g = c.getContext('2d');
    g.drawImage(Art.getSprite(id), 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = '#26404f'; g.fillRect(0, 0, 400, 400);
    silhouetteCache[id] = c;
    return c;
  }

  function drawEnvironment() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Fresh aqua tile wall & warm oak counter across 100% viewport
    const wallH = H * 0.80;
    const wg = ctx.createLinearGradient(0, 0, W * 0.25, wallH);
    wg.addColorStop(0, '#a8ebe6'); wg.addColorStop(0.45, '#cdf5f0'); wg.addColorStop(1, '#e6fcf9');
    ctx.fillStyle = wg; ctx.fillRect(0, 0, W, H);
    // Tiles
    const ts = Math.max(48, Math.round(H / 11));
    ctx.strokeStyle = 'rgba(34,150,155,0.11)'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = -((W % ts) / 2); x < W + ts; x += ts) { ctx.moveTo(x, 0); ctx.lineTo(x, wallH); }
    for (let y = 0; y < wallH; y += ts) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
    ctx.stroke();
    // Diagonal sunlight shafts
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath(); ctx.moveTo(W * 0.15, 0); ctx.lineTo(W * 0.36, 0); ctx.lineTo(W * 0.62, wallH); ctx.lineTo(W * 0.41, wallH); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W * 0.68, 0); ctx.lineTo(W * 0.78, 0); ctx.lineTo(W * 0.98, wallH); ctx.lineTo(W * 0.88, wallH); ctx.closePath(); ctx.fill();

    // Ambient floating bubbles & sparkles
    for (let i = 0; i < 22; i++) {
      const bx = ((i * 173.3) % (W + 80)) - 40 + Math.sin(simTime * 0.6 + i) * 18;
      const by = H - ((simTime * (14 + (i % 5) * 6) + i * 97) % (H + 60)) + 30;
      const br = 4 + (i % 4) * 3.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.stroke();
    }

    // Oak counter surface
    const cg = ctx.createLinearGradient(0, wallH, 0, H);
    cg.addColorStop(0, '#e5b98c'); cg.addColorStop(0.12, '#d4a170'); cg.addColorStop(1, '#a97447');
    ctx.fillStyle = cg; ctx.fillRect(0, wallH, W, H - wallH);
    ctx.fillStyle = 'rgba(255,246,230,0.7)'; ctx.fillRect(0, wallH, W, Math.max(3, H * 0.006));
    ctx.fillStyle = 'rgba(120,70,30,0.12)';
    for (let x = 0; x < W; x += 120) ctx.fillRect(x, wallH + 8, 2, H - wallH);

    // Side wing decorations outside central 4:3 on wide screens
    const wingW = view.portrait ? 0 : view.ox;
    if (wingW > 110) {
      const cxL = wingW * 0.5, cxR = W - wingW * 0.5;
      // Left tool shelf cards
      for (let i = 0; i < 3; i++) {
        const cy = H * 0.24 + i * Math.min(110, H * 0.14);
        const w = Math.min(124, wingW - 24), h = Math.min(98, H * 0.13);
        ctx.fillStyle = 'rgba(255,255,255,0.78)'; rr(ctx, cxL - w / 2, cy - h / 2, w, h, 18); ctx.fill();
        ctx.strokeStyle = STAGES[i].color; ctx.lineWidth = 3; ctx.stroke();
        Art.drawToolIcon(ctx, i, cxL, cy - 10, h * 0.52);
        ctx.fillStyle = '#14505e'; ctx.font = '800 ' + Math.round(13) + 'px "Trebuchet MS", Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(['WASH', 'FOAM', 'SHINE'][i], cxL, cy + h * 0.32);
      }
      // Right coin & album decorative cards
      const cw = Math.min(130, wingW - 22), ch = Math.min(118, H * 0.16);
      ctx.fillStyle = 'rgba(255,255,255,0.78)'; rr(ctx, cxR - cw / 2, H * 0.24, cw, ch, 20); ctx.fill();
      ctx.strokeStyle = '#f0b429'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#f5b82e'; ctx.beginPath(); ctx.arc(cxR, H * 0.24 + 34, 18, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#9c660d'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#7c4f06'; ctx.font = '800 18px "Trebuchet MS", Arial'; ctx.fillText('$', cxR, H * 0.24 + 35);
      ctx.fillStyle = '#14505e'; ctx.font = '800 14px "Trebuchet MS", Arial'; ctx.fillText(String(save.coins) + ' Coins', cxR, H * 0.24 + ch - 20);

      const y2 = H * 0.24 + ch + 26;
      ctx.fillStyle = 'rgba(255,255,255,0.78)'; rr(ctx, cxR - cw / 2, y2, cw, ch, 20); ctx.fill();
      ctx.strokeStyle = '#2ec4b6'; ctx.stroke();
      Art.sparkle(ctx, cxR, y2 + 34, 19, '#14b8a6');
      ctx.fillStyle = '#14505e'; ctx.font = '800 14px "Trebuchet MS", Arial';
      ctx.fillText('Album ' + unlockedCount() + '/12', cxR, y2 + ch - 20);

      // Decorative potted leaf at bottom wings
      drawPlant(ctx, cxL, H * 0.84, Math.min(1.2, wingW / 140));
      drawPlant(ctx, cxR, H * 0.84, Math.min(1.2, wingW / 140));
    }
  }

  function drawPlant(g, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.fillStyle = '#c96f45'; g.beginPath(); g.moveTo(-32, -20); g.lineTo(32, -20); g.lineTo(23, 28); g.lineTo(-23, 28); g.closePath(); g.fill();
    g.fillStyle = '#a8552d'; g.fillRect(-35, -26, 70, 10);
    g.fillStyle = '#2ea86f';
    for (const [lx, ly, rot] of [[-18, -50, -0.5], [18, -54, 0.5], [0, -68, 0], [-8, -38, -0.25], [10, -40, 0.3]]) {
      g.save(); g.translate(lx, ly); g.rotate(rot); g.beginPath(); g.ellipse(0, 0, 11, 26, 0, 0, TAU); g.fill(); g.restore();
    }
    g.restore();
  }

  function drawButton(g, b) {
    const pal = {
      primary: ['#34d399', '#0d9488', '#065f5b', '#ffffff'],
      teal: ['#5eead4', '#14b8a6', '#0f766e', '#083f45'],
      gold: ['#ffe082', '#f59e0b', '#b45309', '#4a2c04'],
      light: ['#ffffff', '#e6f4f3', '#94d4d0', '#134e4a'],
      card: ['#ffffff', '#f2fbfa', '#b2e8e3', '#134e4a']
    }[b.style] || ['#ffffff', '#eeeeee', '#cccccc', '#222222'];
    g.save();
    // Soft solid offset shadow (no blur filter)
    g.fillStyle = 'rgba(13,64,72,0.2)'; rr(g, b.x, b.y + 5, b.w, b.h, 18); g.fill();
    const gr = g.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    gr.addColorStop(0, pal[0]); gr.addColorStop(1, pal[1]);
    g.fillStyle = gr; rr(g, b.x, b.y, b.w, b.h, 18); g.fill();
    g.strokeStyle = pal[2]; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.35)'; rr(g, b.x + 8, b.y + 4, b.w - 16, Math.max(5, b.h * 0.14), 7); g.fill();

    if (b.style === 'card') {
      drawCollectionCard(g, b);
      g.restore(); return;
    }

    if (b.icon === 'music' || b.icon === 'sfx') {
      const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
      const on = b.icon === 'music' ? save.musicOn : save.sfxOn;
      g.fillStyle = on ? '#0f766e' : '#64748b'; g.strokeStyle = on ? '#0f766e' : '#64748b';
      if (b.icon === 'music') {
        g.beginPath(); g.ellipse(cx - 8, cy + 9, 7, 5.5, -0.3, 0, TAU); g.fill();
        g.beginPath(); g.ellipse(cx + 10, cy + 5, 7, 5.5, -0.3, 0, TAU); g.fill();
        g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 2, cy + 8); g.lineTo(cx - 2, cy - 14); g.lineTo(cx + 16, cy - 18); g.lineTo(cx + 16, cy + 5); g.stroke();
      } else {
        g.beginPath(); g.moveTo(cx - 16, cy - 6); g.lineTo(cx - 8, cy - 6); g.lineTo(cx + 2, cy - 15); g.lineTo(cx + 2, cy + 15); g.lineTo(cx - 8, cy + 6); g.lineTo(cx - 16, cy + 6); g.closePath(); g.fill();
        g.lineWidth = 3.5;
        g.beginPath(); g.arc(cx + 4, cy, 11, -0.85, 0.85); g.stroke();
        g.beginPath(); g.arc(cx + 4, cy, 19, -0.75, 0.75); g.stroke();
      }
      if (!on) {
        g.strokeStyle = '#ef4444'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 18, cy - 18); g.lineTo(cx + 20, cy + 18); g.stroke();
      }
      g.restore(); return;
    }

    g.textAlign = 'center'; g.textBaseline = 'middle';
    const cx = b.x + b.w / 2;
    if (b.sub) {
      fitFont(g, b.label, b.w - 24, b.fontSize || 17, 900);
      g.fillStyle = pal[3]; g.fillText(b.label, cx, b.y + b.h * 0.37);
      fitFont(g, b.sub, b.w - 24, 12, 700);
      g.globalAlpha = 0.86; g.fillText(b.sub, cx, b.y + b.h * 0.75); g.globalAlpha = 1;
    } else {
      let tx = cx;
      if (b.icon === 'star') {
        const starSpace = 30;
        fitFont(g, b.label, b.w - 22 - starSpace, b.fontSize || 18, 900);
        const labelW = g.measureText(b.label).width;
        const groupLeft = cx - (labelW + starSpace) / 2;
        Art.star(g, groupLeft + 10, b.y + b.h / 2, 5, 11, 5.2); g.fillStyle = '#92400e'; g.fill();
        g.textAlign = 'left';
        g.fillStyle = pal[3]; g.fillText(b.label, groupLeft + starSpace, b.y + b.h / 2 + 1);
      } else {
        fitFont(g, b.label, b.w - 22, b.fontSize || 18, 900);
        g.fillStyle = pal[3]; g.fillText(b.label, tx, b.y + b.h / 2 + 1);
      }
    }
    g.restore();
  }

  function drawStarsRow(g, cx, cy, count, r, gap) {
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * (gap || r * 2.4);
      Art.star(g, x, cy, 5, r, r * 0.46);
      g.fillStyle = i < count ? '#ffc93c' : 'rgba(120,140,150,0.28)'; g.fill();
      g.strokeStyle = i < count ? '#b4690e' : 'rgba(90,110,120,0.4)'; g.lineWidth = 2.2; g.stroke();
    }
  }

  function drawCollectionCard(g, b) {
    const i = b.cardIdx, unlocked = !!save.unlocked[i];
    const q = unlocked ? (save.bestQuality[i] || 0) : 0;
    const colors = ['#9fb3c8', '#2ec4a6', '#f5b82e'];
    const col = colors[q];
    g.fillStyle = 'rgba(255,255,255,0.95)'; rr(g, b.x + 4, b.y + 4, b.w - 8, b.h - 8, 14); g.fill();
    g.strokeStyle = unlocked ? col : '#9fb6bf'; g.lineWidth = q === 2 ? 4 : 3; g.stroke();
    // Level badge
    g.fillStyle = unlocked ? col : '#64748b';
    rr(g, b.x + 10, b.y + 10, 46, 22, 9); g.fill();
    g.fillStyle = '#ffffff'; g.font = '800 12px "Trebuchet MS", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Lv.' + (i + 1), b.x + 33, b.y + 21);

    const sp = unlocked ? Art.getVariantSprite(i, q === 2 ? 'golden' : (q === 1 ? 'mint' : 'clean')) : getSilhouette(i);
    const imgSize = b.h * 0.58;
    g.drawImage(sp, b.x + b.w / 2 - imgSize / 2, b.y + 22, imgSize, imgSize);

    if (!unlocked) {
      const px = b.x + b.w - 24, py = b.y + 22;
      g.fillStyle = 'rgba(38,64,79,0.85)'; circle2(g, px, py, 14);
      g.fillStyle = '#ffffff'; rr(g, px - 6, py - 1, 12, 10, 2.5); g.fill();
      g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.beginPath(); g.arc(px, py - 1, 4.5, Math.PI, 0); g.stroke();
      g.fillStyle = '#26404f'; circle2(g, px, py + 3.5, 1.6);
    }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    fitFont(g, ITEMS[i].short, b.w - 16, b.w > 150 ? 15 : 13, 800);
    g.fillStyle = '#133e4a'; g.fillText(ITEMS[i].short, b.x + b.w / 2, b.y + b.h - (b.w > 150 ? 44 : 42));
    drawStarsRow(g, b.x + b.w / 2, b.y + b.h - (b.w > 150 ? 18 : 17), unlocked ? (save.bestStars[i] || 0) : 0, b.w > 150 ? 9 : 7.5, b.w > 150 ? 24 : 19);
  }

  // ---------------- Scene drawing ----------------
  function drawProgressBar(g, x, y, w, h, pct, color) {
    g.fillStyle = 'rgba(14,74,86,0.16)'; rr(g, x, y, w, h, h / 2); g.fill();
    const fw = Math.max(h, (w * clamp(pct, 0, 100)) / 100);
    g.fillStyle = color; rr(g, x, y, fw, h, h / 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.45)'; rr(g, x + 4, y + 2, Math.max(0, fw - 8), h * 0.32, h / 3); g.fill();
  }

  function drawStepCards(g, x, y, cardW, cardH, gap) {
    for (let i = 0; i < 3; i++) {
      const cx = x + i * (cardW + gap);
      const active = i === stage, done = i < stage || celebrating;
      g.save();
      if (active) {
        g.fillStyle = 'rgba(255,255,255,0.96)'; rr(g, cx, y, cardW, cardH, 14); g.fill();
        g.strokeStyle = STAGES[i].color; g.lineWidth = 3.5; g.stroke();
      } else {
        g.fillStyle = done ? 'rgba(220,252,240,0.92)' : 'rgba(255,255,255,0.66)';
        rr(g, cx, y, cardW, cardH, 14); g.fill();
        g.strokeStyle = done ? '#10b981' : 'rgba(40,120,130,0.25)'; g.lineWidth = 2; g.stroke();
      }
      Art.drawToolIcon(g, i, cx + 22, y + cardH / 2, Math.min(34, cardH * 0.66));
      const names = ['Wash', 'Foam', 'Polish'];
      g.fillStyle = done ? '#047857' : (active ? '#0f3f4c' : '#4b6b74');
      g.textAlign = 'left'; g.textBaseline = 'middle';
      fitFont(g, names[i], cardW - 42, cardW > 100 ? 14 : 13, 900);
      g.fillText((done ? '✓ ' : '') + names[i], cx + 40, y + cardH * 0.36);
      g.font = '700 10px "Trebuchet MS", Arial'; g.fillStyle = active ? STAGES[i].color : '#6b8a93';
      g.fillText(done ? 'Done' : (active ? 'Active' : 'Next'), cx + 40, y + cardH * 0.72);
      g.restore();
    }
  }

  function drawPlayScene(g) {
    const b = getItemBoxVirtual();
    // Soft surface shadow under item
    g.save();
    g.fillStyle = 'rgba(40,80,90,0.16)';
    g.beginPath(); g.ellipse(b.cx, b.y + b.h * 0.92, b.w * 0.42, b.h * 0.09, 0, 0, TAU); g.fill();

    // Draw item clean sprite (or with Golden/Mint aura after spotless)
    if (celebrating || screen === 'complete') {
      g.drawImage(Art.getVariantSprite(level - 1, starsEarned === 3 ? 'golden' : (starsEarned === 2 ? 'mint' : 'clean')), b.x, b.y, b.w, b.h);
    } else {
      g.drawImage(itemSprite, b.x, b.y, b.w, b.h);
      // Draw only the active stage's dirt layer so the reveal of each cleaning step is crisp
      g.drawImage(dirtLayers[stage].canvas, b.x, b.y, b.w, b.h);
      // Wet sheen shimmer when cleaning
      if (cleaningNow && stage === 0) {
        g.save(); g.globalAlpha = 0.16; g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(toolX, toolY, 46 + Math.sin(simTime * 20) * 6, 0, TAU); g.fill();
        g.restore();
      }
    }

    // Header HUD (landscape)
    if (!view.portrait) {
      // Header plate between x=164 and x=778
      g.fillStyle = 'rgba(255,255,255,0.86)'; rr(g, 160, 8, 616, 58, 18); g.fill();
      g.strokeStyle = 'rgba(20,150,155,0.25)'; g.lineWidth = 2; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#0f4c5c'; fitFont(g, 'Lv.' + level + '/12  ' + ITEMS[level - 1].name, 440, 20, 900);
      g.fillText('Lv.' + level + '/12  ' + ITEMS[level - 1].name, 448, 25);
      g.fillStyle = STAGES[stage].color; g.font = '800 12px "Trebuchet MS", Arial';
      g.fillText(celebrating ? 'All clean!' : ('Stage ' + (stage + 1) + '/3 · ' + STAGES[stage].tool + ' · ' + Math.round(progress) + '%'), 448, 44);
      drawProgressBar(g, 188, 52, 520, 9, celebrating ? 100 : progress, STAGES[stage].color);
      // Timer pill
      g.fillStyle = timeLeft < 15 && mode === 'rush' ? '#fee2e2' : '#e0f7f4'; rr(g, 666, 18, 98, 36, 12); g.fill();
      g.fillStyle = timeLeft < 15 && mode === 'rush' ? '#dc2626' : '#0f766e';
      g.font = '900 19px "Trebuchet MS", Arial';
      const tl = mode === 'zen' ? 'ZEN' : Math.floor(Math.ceil(timeLeft) / 60) + ':' + String(Math.ceil(timeLeft) % 60).padStart(2, '0');
      g.fillText(tl, 715, 37);
    } else {
      // Portrait header info
      g.fillStyle = 'rgba(255,255,255,0.88)'; rr(g, 146, 14, 148, 46, 14); g.fill();
      g.fillStyle = timeLeft < 15 && mode === 'rush' ? '#dc2626' : '#0f766e';
      g.font = '900 20px "Trebuchet MS", Arial'; g.textAlign = 'center';
      const tl = mode === 'zen' ? 'ZEN' : Math.floor(Math.ceil(timeLeft) / 60) + ':' + String(Math.ceil(timeLeft) % 60).padStart(2, '0');
      g.fillText(tl, 220, 38);
      g.fillStyle = '#0f4c5c'; fitFont(g, ITEMS[level - 1].name, 340, 24, 900);
      g.fillText(ITEMS[level - 1].name, 210, 96);
      g.fillStyle = '#16727c'; g.font = '800 13px "Trebuchet MS", Arial';
      g.fillText('Lv.' + level + '/12 · Stage ' + (stage + 1) + '/3 · ' + STAGES[stage].tool, 210, 122);
      drawProgressBar(g, 30, 136, 360, 13, celebrating ? 100 : progress, STAGES[stage].color);
      g.fillStyle = '#0f4c5c'; g.font = '800 13px "Trebuchet MS", Arial';
      g.fillText(Math.round(celebrating ? 100 : progress) + '% Clean   ·   ' + save.coins + ' Coins', 210, 168);
      drawStepCards(g, 14, 588, 124, 58, 10);
      g.fillStyle = '#134e4a'; g.font = '700 13px "Trebuchet MS", Arial';
      g.fillText('Drag to clean · Hold Space to auto-clean', 210, 834);
    }

    // Landscape bottom step cards + hint
    if (!view.portrait) {
      drawStepCards(g, 16, 624, 104, 58, 3);
      g.fillStyle = '#134e4a'; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.font = '800 11px "Trebuchet MS", Arial';
      g.fillText('Hold Space', 826, 646); g.fillText('to auto-clean', 826, 664);
    }

    // Active tool & jet while playing (not complete modal)
    if (screen === 'play' && !celebrating) {
      Art.drawActiveTool(g, stage, toolX, toolY, 0, simTime, cleaningNow);
      // Custom clean ring reticle
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2.5;
      g.beginPath(); g.arc(toolX, toolY, STAGES[stage].brushR * (b.w / 400) * 0.62, 0, TAU); g.stroke();
    }

    // Banner on stage switch
    if (simTime < bannerUntil && bannerText) {
      const a = clamp((bannerUntil - simTime) / 0.35, 0, 1);
      g.save(); g.globalAlpha = a;
      fitFont(g, bannerText, 380, 26, 900);
      const tw = Math.min(440, g.measureText(bannerText).width + 56);
      g.fillStyle = 'rgba(12,68,80,0.92)'; rr(g, b.cx - tw / 2, b.y - 30, tw, 44, 22); g.fill();
      g.strokeStyle = STAGES[stage].light; g.lineWidth = 2.5; g.stroke();
      g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(bannerText, b.cx, b.y - 8);
      g.restore();
    }

    // Particles (drawn in virtual coords)
    for (const p of particles) {
      const a = clamp(p.life / (p.maxLife || 1), 0, 1);
      g.save(); g.globalAlpha = a;
      if (p.kind === 'water') {
        g.fillStyle = p.vy > 0 ? '#7dd3fc' : '#bae6fd';
        g.beginPath(); g.ellipse(p.x, p.y, p.r * 0.8, p.r * 1.3, 0, 0, TAU); g.fill();
      } else if (p.kind === 'bubble') {
        g.fillStyle = 'rgba(255,255,255,0.55)'; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 2;
        g.beginPath(); g.arc(p.x, p.y, p.r * 1.5, 0, TAU); g.fill(); g.stroke();
      } else if (p.kind === 'confetti') {
        const cols = ['#ff5d73', '#ffd166', '#2ec4b6', '#5b8def', '#b07cf5'];
        g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = cols[Math.floor(Math.abs(p.x + p.y)) % cols.length];
        g.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2);
      } else {
        Art.sparkle(g, p.x, p.y, p.r * 1.7, p.kind === 'spark' ? '#ffe066' : '#ffffff');
      }
      g.restore();
    }
    for (const f of floaters) {
      g.save(); g.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      g.font = '900 28px "Trebuchet MS", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeStyle = '#0c3c48'; g.lineWidth = 6; g.strokeText(f.text, f.x, f.y);
      g.fillStyle = f.color; g.fillText(f.text, f.x, f.y);
      g.restore();
    }

    if (celebrating) {
      // SPOTLESS! burst banner
      g.save();
      const cx = b.cx, cy = b.cy - 30;
      const gr = g.createLinearGradient(cx - 200, cy - 40, cx + 200, cy + 40);
      gr.addColorStop(0, '#f59e0b'); gr.addColorStop(0.5, '#fde047'); gr.addColorStop(1, '#f59e0b');
      g.fillStyle = 'rgba(255,255,255,0.9)'; rr(g, cx - 218, cy - 48, 436, 96, 48); g.fill();
      g.strokeStyle = '#f59e0b'; g.lineWidth = 6; g.stroke();
      g.fillStyle = gr; g.font = '900 56px "Trebuchet MS", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeStyle = '#92400e'; g.lineWidth = 3; g.strokeText('SPOTLESS!', cx, cy);
      g.fillStyle = '#d97706'; g.fillText('SPOTLESS!', cx, cy);
      g.restore();
    }
  }

  function drawMenu(g) {
    const P = view.portrait;
    const cx = P ? 210 : 480;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    // Coins pill top-left inside safe area
    g.fillStyle = 'rgba(255,255,255,0.86)'; rr(g, P ? 14 : 16, 14, P ? 124 : 138, 46, 16); g.fill();
    g.fillStyle = '#f5b82e'; g.beginPath(); g.arc((P ? 14 : 16) + 25, 37, 13, 0, TAU); g.fill();
    g.strokeStyle = '#9c660d'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#14505e'; g.font = '900 16px "Trebuchet MS", Arial'; g.textAlign = 'left'; g.fillText(String(save.coins), (P ? 14 : 16) + 46, 38);
    g.textAlign = 'center';

    // Title
    const titleY = P ? 118 : 92;
    fitFont(g, GAME_TITLE, P ? 368 : 780, P ? 44 : 62, 900);
    g.lineWidth = P ? 9 : 12; g.strokeStyle = '#ffffff'; g.lineJoin = 'round'; g.strokeText(GAME_TITLE, cx, titleY);
    const tg = g.createLinearGradient(0, titleY - 34, 0, titleY + 30);
    tg.addColorStop(0, '#0e7490'); tg.addColorStop(0.55, '#0d9488'); tg.addColorStop(1, '#115e59');
    g.fillStyle = tg; g.fillText(GAME_TITLE, cx, titleY);
    // Slogan pill
    const sw = P ? 240 : 286;
    g.fillStyle = '#0f5e6e'; rr(g, cx - sw / 2, titleY + 38, sw, 34, 17); g.fill();
    g.fillStyle = '#d9fffb'; g.font = '800 ' + (P ? 15 : 17) + 'px "Trebuchet MS", Arial';
    g.fillText('Wash. Foam. Shine! · Fresh Start', cx, titleY + 55);

    // Hero art with half-mud wipe effect (shows Before/After magic instantly)
    const heroY = P ? 322 : 262, heroSize = P ? 250 : 206;
    const heroId = 0; // Muddy Sneaker hero
    g.save();
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.beginPath(); g.ellipse(cx, heroY + heroSize * 0.38, heroSize * 0.62, heroSize * 0.12, 0, 0, TAU); g.fill();
    // Clean right half & muddy left half on Sneaker
    const sprite = Art.getSprite(heroId);
    g.drawImage(sprite, cx - heroSize / 2, heroY - heroSize / 2, heroSize, heroSize);
    // Reuse dirt layer 0 procedurally on mini offscreen for static hero preview
    const heroMud = getHeroMud();
    g.drawImage(heroMud, cx - heroSize / 2, heroY - heroSize / 2, heroSize, heroSize);
    g.restore();

    // Flanking decorative items on landscape
    if (!P) {
      g.drawImage(Art.getVariantSprite(4, 'golden'), 204, 196, 138, 138); // Lantern
      g.drawImage(Art.getVariantSprite(11, 'clean'), 618, 196, 138, 138); // Trophy
      // Decorative spray & bubbles around hero
      Art.drawToolIcon(g, 0, cx - 130, heroY - 78, 48);
      Art.drawToolIcon(g, 1, cx + 138, heroY - 64, 44);
      Art.drawToolIcon(g, 2, cx + 130, heroY + 76, 44);
      Art.sparkle(g, cx - 100, heroY - 50, 16, '#f5b82e');
      Art.sparkle(g, cx + 96, heroY + 24, 14, '#14b8a6');
    } else {
      Art.drawToolIcon(g, 0, cx - 132, heroY - 62, 42);
      Art.drawToolIcon(g, 1, cx + 132, heroY + 52, 40);
      Art.sparkle(g, cx + 106, heroY - 70, 14, '#f5b82e');
    }

    g.fillStyle = '#14505e'; g.font = '700 ' + (P ? 13 : 15) + 'px "Trebuchet MS", Arial';
    g.fillText('Press Space or 1: Clean Rush   ·   Press 2: Cozy Zen', cx, P ? 788 : 604);
    g.fillStyle = '#0f766e'; g.font = '800 ' + (P ? 12 : 14) + 'px "Trebuchet MS", Arial';
    g.fillText('3-Step Restore:  Power Washer  →  Foam Sponge  →  Polish Cloth', cx, P ? 816 : 636);
    g.restore();
  }

  let heroMudCanvas = null;
  function getHeroMud() {
    if (heroMudCanvas) return heroMudCanvas;
    const c = document.createElement('canvas'); c.width = 400; c.height = 400;
    const g = c.getContext('2d');
    const sprite = Art.getSprite(0);
    g.save();
    g.beginPath(); g.rect(0, 0, 206, 400); g.clip();
    const blobs = [[120, 230, 46], [78, 262, 38], [162, 200, 34], [58, 288, 26], [148, 268, 30], [192, 164, 28], [112, 178, 32], [96, 214, 40]];
    for (let i = 0; i < blobs.length; i++) {
      const [bx, by, br] = blobs[i];
      const gr = g.createRadialGradient(bx - 6, by - 6, 4, bx, by, br);
      gr.addColorStop(0, 'rgba(108,68,30,0.96)'); gr.addColorStop(0.75, 'rgba(90,54,22,0.92)'); gr.addColorStop(1, 'rgba(90,54,22,0.25)');
      g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(sprite, 0, 0);
    g.restore();
    heroMudCanvas = c;
    return c;
  }

  function drawCollection(g) {
    const P = view.portrait;
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const cx = P ? 210 : 480;
    fitFont(g, 'Fresh Start Collection', P ? 200 : 420, P ? 24 : 28, 900);
    g.fillStyle = '#0f4c5c'; g.fillText('Fresh Start Collection', cx, P ? 34 : 32);
    g.fillStyle = '#16727c'; g.font = '700 ' + (P ? 12 : 14) + 'px "Trebuchet MS", Arial';
    fitFont(g, 'Unlocked ' + unlockedCount() + '/12 · Tap an unlocked treasure to clean in Cozy Zen', P ? 250 : 520, P ? 12 : 14, 700);
    g.fillText('Unlocked ' + unlockedCount() + '/12 · Tap an item to clean in Zen', cx, P ? 66 : 56);
    if (P) { g.fillStyle = '#0f766e'; g.font = '800 12px "Trebuchet MS", Arial'; g.fillText(save.coins + ' Coins · Classic / Mint / Golden finishes', cx, 882); }
    else { g.fillStyle = '#0f766e'; g.font = '800 13px "Trebuchet MS", Arial'; g.fillText('Quality tiers: Classic · Mint · Golden   |   ' + save.coins + ' Coins', cx, 684); }
    g.restore();
  }

  function drawModal(g) {
    const P = view.portrait;
    g.save();
    g.fillStyle = 'rgba(10,48,60,0.5)'; g.fillRect(-view.ox / view.k - 10, -view.oy / view.k - 10, W / view.k + 20, H / view.k + 20);

    if (screen === 'complete') {
      const mx = P ? 22 : 150, my = P ? 168 : 82, mw = P ? 376 : 660, mh = P ? 610 : 568;
      g.fillStyle = '#fffdf8'; rr(g, mx, my, mw, mh, 28); g.fill();
      g.strokeStyle = '#f5b82e'; g.lineWidth = 5; g.stroke();
      const cx = mx + mw / 2;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#0f766e'; g.font = '900 ' + (P ? 38 : 46) + 'px "Trebuchet MS", Arial';
      g.fillText('SPOTLESS!', cx, my + (P ? 54 : 50));
      drawStarsRow(g, cx, my + (P ? 114 : 110), starsEarned, P ? 26 : 32, P ? 66 : 80);

      // Before / After thumbnails
      const boxW = P ? 134 : 196, boxH = P ? 134 : 196;
      const lx = P ? mx + 28 : 182, rx = P ? mx + mw - 28 - boxW : 582, by = my + (P ? 178 : 178);
      g.fillStyle = '#7c6249'; g.font = '800 ' + (P ? 13 : 15) + 'px "Trebuchet MS", Arial';
      g.fillText('Before', lx + boxW / 2, by - 16);
      g.fillStyle = '#0d9488'; g.fillText('After', rx + boxW / 2, by - 16);
      g.fillStyle = '#f1e9dc'; rr(g, lx - 4, by - 4, boxW + 8, boxH + 8, 18); g.fill();
      g.strokeStyle = '#c8b8a2'; g.lineWidth = 2.5; g.stroke();
      g.drawImage(dirtySnapshot, lx, by, boxW, boxH);
      g.fillStyle = '#e6fbf8'; rr(g, rx - 4, by - 4, boxW + 8, boxH + 8, 18); g.fill();
      g.strokeStyle = '#5eead4'; g.stroke();
      const qSprite = Art.getVariantSprite(level - 1, lastQuality === 2 ? 'golden' : (lastQuality === 1 ? 'mint' : 'clean'));
      g.drawImage(qSprite, rx, by, boxW, boxH);
      // Arrow between
      g.fillStyle = '#14b8a6';
      const ax = (lx + boxW + rx) / 2, ay = by + boxH / 2;
      g.beginPath(); g.moveTo(ax - 22, ay - 9); g.lineTo(ax + 6, ay - 9); g.lineTo(ax + 6, ay - 20); g.lineTo(ax + 26, ay); g.lineTo(ax + 26, ay); g.lineTo(ax + 6, ay + 20); g.lineTo(ax + 6, ay + 9); g.lineTo(ax - 22, ay + 9); g.closePath(); g.fill();

      const infoY = by + boxH + (P ? 26 : 30);
      g.fillStyle = '#134e4a'; fitFont(g, ITEMS[level - 1].name + ' · ' + QUALITY_NAMES[lastQuality] + ' Finish', mw - 40, P ? 14 : 19, 900);
      g.fillText(ITEMS[level - 1].name + ' · ' + QUALITY_NAMES[lastQuality] + ' Finish', cx, infoY);
      g.fillStyle = '#b45309'; g.font = '900 ' + (P ? 20 : 25) + 'px "Trebuchet MS", Arial';
      g.fillText('+' + lastEarnedCoins + ' Coins   ·   ' + elapsed.toFixed(1) + 's', cx, infoY + (P ? 30 : 36));
      if (save.unlocked[level - 1]) {
        g.fillStyle = '#047857'; g.font = '800 ' + (P ? 12 : 14) + 'px "Trebuchet MS", Arial';
        g.fillText('Added to Collection (' + unlockedCount() + '/12)', cx, infoY + (P ? 54 : 62));
      }
    } else if (screen === 'gameOver') {
      const mx = P ? 30 : 230, my = P ? 360 : 160, mw = P ? 360 : 500, mh = P ? 316 : 380;
      g.fillStyle = '#fffdf8'; rr(g, mx, my, mw, mh, 28); g.fill();
      g.strokeStyle = '#fb923c'; g.lineWidth = 5; g.stroke();
      const cx = mx + mw / 2;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ea580c'; g.font = '900 ' + (P ? 34 : 40) + 'px "Trebuchet MS", Arial';
      g.fillText("Time's Up!", cx, my + 56);
      g.fillStyle = '#134e4a'; g.font = '700 ' + (P ? 14 : 17) + 'px "Trebuchet MS", Arial';
      g.fillText(ITEMS[level - 1].name + ' is ' + Math.round(progress) + '% clean.', cx, my + 112);
      g.fillText('No penalty — unwind without a clock in Cozy Zen,', cx, my + 150);
      g.fillText('or Retry this item right away.', cx, my + 176);
    }
    g.restore();
  }

  function drawPauseOverlay(g) {
    if (!blurPaused && !userPaused) return;
    g.save();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = 'rgba(8,40,52,0.64)'; g.fillRect(0, 0, W, H);
    const pw = Math.min(460, W - 40), ph = 172;
    const x = (W - pw) / 2, y = (H - ph) / 2;
    g.fillStyle = '#f4fffd'; rr(g, x, y, pw, ph, 26); g.fill();
    g.strokeStyle = '#14b8a6'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#0f766e'; g.font = '900 40px "Trebuchet MS", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Paused', W / 2, y + 56);
    g.fillStyle = '#134e4a'; fitFont(g, 'Tap to Continue / Press Space', pw - 30, 19, 800);
    g.fillText('Tap to Continue / Press Space', W / 2, y + 118);
    g.restore();
  }

  function drawToast(g) {
    if (simTime >= toastUntil || !lastToast || blurPaused || userPaused || adPauseCount > 0) return;
    g.save();
    g.globalAlpha = clamp((toastUntil - simTime) / 0.4, 0, 1);
    const P = view.portrait;
    fitFont(g, lastToast, P ? 350 : 560, P ? 14 : 15, 800);
    const tw = Math.min(P ? 380 : 620, g.measureText(lastToast).width + 40);
    const x = (P ? 210 : 480) - tw / 2, y = P ? 626 : 584;
    g.fillStyle = 'rgba(12,62,76,0.94)'; rr(g, x, y, tw, 34, 17); g.fill();
    g.strokeStyle = '#5eead4'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#ecfeff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(lastToast, x + tw / 2, y + 17);
    g.restore();
  }

  function render() {
    computeView();
    drawEnvironment();
    ctx.save();
    ctx.translate(view.ox, view.oy); ctx.scale(view.k, view.k);
    if (screen === 'menu') drawMenu(ctx);
    else if (screen === 'collection') drawCollection(ctx);
    else drawPlayScene(ctx);
    if (screen === 'complete' || screen === 'gameOver') drawModal(ctx);
    const btns = buildButtons();
    for (const b of btns) drawButton(ctx, b);
    drawToast(ctx);
    ctx.restore();
    drawPauseOverlay(ctx);
  }

  function resize() {
    W = Math.max(1, window.innerWidth); H = Math.max(1, window.innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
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

  // ---------------- Snapshot & automation API ----------------
  function snapshot() {
    const btns = buildButtons();
    const buttons = btns.map((b) => ({ id: b.id, label: b.label, x: b.x * view.k + view.ox, y: b.y * view.k + view.oy, w: b.w * view.k, h: b.h * view.k }));
    const b = getItemBoxVirtual();
    return {
      title: GAME_TITLE, screen, mode, level, stage, stageKey: STAGES[stage].key,
      progress, stageProgress: progress, overallProgress,
      timeLeft, timeLimit, elapsed, celebrating,
      starsEarned, stars: starsEarned, lastEarnedCoins, lastQuality, rewardCount, coins: save.coins,
      unlockedCount: unlockedCount(),
      collection: ITEMS.map((it, i) => ({ id: i, key: it.key, name: it.name, unlocked: !!save.unlocked[i], stars: save.bestStars[i] || 0, quality: save.bestQuality[i] || 0, qualityName: QUALITY_NAMES[save.bestQuality[i] || 0] })),
      adPaused: adPauseCount > 0, adPauseCount, blurPaused, userPaused, gmPaused, frozen: isFrozen(),
      musicOn: save.musicOn, sfxOn: save.sfxOn,
      audioMuted: isMutedNow() || (!save.musicOn && !save.sfxOn),
      audioCtxState: audioCtx ? audioCtx.state : 'none',
      cleaningNow, particles: particles.length, autoClean: autoCleanToggle || spaceHeld,
      buttons, bridgeMode: bridge ? bridge.mode : 'none',
      lastToast: simTime < toastUntil ? lastToast : '',
      toolPos: { x: toolX * view.k + view.ox, y: toolY * view.k + view.oy },
      itemBoxCss: { x: b.x * view.k + view.ox, y: b.y * view.k + view.oy, w: b.w * view.k, h: b.h * view.k, cx: b.cx * view.k + view.ox, cy: b.cy * view.k + view.oy },
      view: { portrait: view.portrait, k: view.k, ox: view.ox, oy: view.oy, vw: view.vw, vh: view.vh },
      siteUrl: (window.GM_CONFIG && window.GM_CONFIG.siteUrl) || '',
      storageOK
    };
  }

  window.__gameState = snapshot;
  window.__game = {
    title: GAME_TITLE,
    state: snapshot,
    tapButton: function (id) { buildButtons(); return handleButton(id); },
    pointerDown: function (x, y) { pointerDownCss(x, y); },
    pointerMove: function (x, y) { pointerMoveCss(x, y); },
    pointerUp: pointerUp,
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
      return canvas.toDataURL('image/jpeg', 0.9);
    },
    renderNow: function () { render(); },
    resetSave: function () { save = defaultSave(); persist(false); },
    setStageProgress: function (pct) {
      if (screen !== 'play') return false;
      const target = clamp(pct, 0, 99.5);
      for (let pass = 0; pass < 6; pass++) {
        const l = dirtLayers[stage];
        l.cleanPct = clamp((1 - l.curSum / l.initialSum) * 100, 0, 100);
        if (l.cleanPct >= target) break;
        const indices = Array.from(l.cells.keys()).filter((k) => l.cells[k] > 1).sort((a, b) => l.cells[b] - l.cells[a]);
        const needFrac = clamp((target - l.cleanPct) / Math.max(1, 100 - l.cleanPct), 0.05, 1);
        const count = Math.max(1, Math.ceil(indices.length * needFrac * 1.05));
        l.g.save(); l.g.globalCompositeOperation = 'destination-out';
        l.g.fillStyle = 'rgba(0,0,0,1)';
        for (let k = 0; k < count; k++) {
          const idx = indices[k];
          const cx = (idx % GRID + 0.5) * CELL, cy = (Math.floor(idx / GRID) + 0.5) * CELL;
          l.g.beginPath(); l.g.arc(cx, cy, CELL * 1.2, 0, TAU); l.g.fill();
        }
        l.g.restore();
        computeCellSums(l);
      }
      const l = dirtLayers[stage];
      l.cleanPct = clamp((1 - l.curSum / l.initialSum) * 100, 0, 100);
      progress = l.cleanPct; overallProgress = (stage + progress / 100) / 3 * 100;
      advanceStageIfReady();
      render();
      return progress;
    },
    setTimeLeft: function (v) { timeLeft = v; },
    setToolVirtual: function (vx, vy) { toolX = vx; toolY = vy; lastCleanX = vx; lastCleanY = vy; },
    getDirtyCellTargets: function () {
      const l = dirtLayers[stage]; if (!l) return [];
      const b = getItemBoxVirtual(), out = [];
      for (let i = 0; i < l.cells.length; i++) {
        if (l.cells[i] < 20) continue;
        const cx = (i % GRID + 0.5) * CELL, cy = (Math.floor(i / GRID) + 0.5) * CELL;
        out.push({ vx: b.x + (cx / DIRT) * b.w, vy: b.y + (cy / DIRT) * b.h, w: l.cells[i], x: (b.x + (cx / DIRT) * b.w) * view.k + view.ox, y: (b.y + (cy / DIRT) * b.h) * view.k + view.oy });
      }
      return out;
    },
    startForCapture: function (lv, m) {
      manualStep = true;
      startLevel(lv || 1, m || 'zen');
      toastUntil = 0; bannerUntil = 0;
      render();
      return true;
    }
  };
})();

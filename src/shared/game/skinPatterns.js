// ── ลายผิว (skin patterns) สำหรับตัวละคร: สร้าง canvas tile 512 แบบ procedural ──
// ใช้ร่วมกันทั้ง texture บนโมเดล (character3d) และภาพตัวอย่างในหน้าต่างแต่งตัว (screens)

export const SKIN_PATTERNS = [
  { id: 'solid',    label: 'เรียบ',        icon: '⬜' },
  { id: 'stripe',   label: 'ลายแถบ',       icon: '▬' },
  { id: 'vstripe',  label: 'แถบตั้ง',       icon: '▮' },
  { id: 'diag',     label: 'เฉียง',         icon: '／' },
  { id: 'dot',      label: 'จุด',           icon: '•' },
  { id: 'bigdot',   label: 'จุดยักษ์',      icon: '⚫' },
  { id: 'star',     label: 'ดาว',           icon: '⭐' },
  { id: 'heart',    label: 'หัวใจ',         icon: '💖' },
  { id: 'checker',  label: 'หมากรุก',       icon: '🏁' },
  { id: 'diamond',  label: 'ข้าวหลามตัด',   icon: '◆' },
  { id: 'chevron',  label: 'ซิกแซก',        icon: '🔺' },
  { id: 'zigzag',   label: 'ฟันเลื่อย',     icon: '〰️' },
  { id: 'camo',     label: 'ลายพราง',       icon: '🪖' },
  { id: 'leopard',  label: 'เสือดาว',       icon: '🐆' },
  { id: 'tiger',    label: 'ลายเสือ',       icon: '🐯' },
  { id: 'galaxy',   label: 'กาแล็กซี่',     icon: '🌌' },
  { id: 'flame',    label: 'เปลวไฟ',        icon: '🔥' },
  { id: 'melon',    label: 'แตงโม',         icon: '🍉' },
  { id: 'rainbow',  label: 'สายรุ้ง',        icon: '🌈' },
  { id: 'bubbles',  label: 'ฟองสบู่',        icon: '🫧' },
  { id: 'scales',   label: 'เกล็ดมังกร',    icon: '🐉' },
  { id: 'honeycomb',label: 'รังผึ้ง',        icon: '🍯' },
  { id: 'plaid',    label: 'สกอต',          icon: '🧣' },
  { id: 'paw',      label: 'อุ้งเท้า',       icon: '🐾' },
  { id: 'pixel',    label: 'พิกเซล',        icon: '👾' },
  { id: 'lightning',label: 'สายฟ้า',        icon: '⚡' },
];

// จำนวน tile ที่ทาบรอบตัว (u รอบตัว, v บน-ล่าง)
export const SKIN_PATTERN_REPEAT = {
  stripe: [2, 1], vstripe: [2, 1], diag: [2, 2], dot: [2, 2], bigdot: [2, 2],
  star: [2, 2], heart: [2, 2], checker: [2, 2], diamond: [2, 2], chevron: [2, 2],
  zigzag: [2, 2], camo: [2, 2], leopard: [2, 2], tiger: [2, 1], galaxy: [2, 2],
  flame: [2, 2], melon: [2, 1], rainbow: [2, 1], bubbles: [2, 2], scales: [2, 2],
  honeycomb: [2, 2], plaid: [2, 2], paw: [2, 2], pixel: [2, 2], lightning: [2, 2],
};

const S = 512;

function hexToRgb(hex) {
  let h = String(hex || '#3b82f6').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}
function rgbStr(r, g, b, a = 1) {
  return a >= 1
    ? '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
    : `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
}
function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbStr(A.r + (B.r - A.r) * t, A.g + (B.g - A.g) * t, A.b + (B.b - A.b) * t);
}
function darken(a, f) {
  const A = hexToRgb(a);
  return rgbStr(A.r * (1 - f), A.g * (1 - f), A.b * (1 - f));
}
function alpha(hex, a) {
  const A = hexToRgb(hex);
  return `rgba(${A.r},${A.g},${A.b},${a})`;
}

// วาดซ้ำ 3×3 เพื่อให้ motif คร่อมขอบ tile ต่อเนื่องกัน
function wrap(x, fn) {
  for (const dx of [-S, 0, S]) {
    for (const dy of [-S, 0, S]) {
      x.save(); x.translate(dx, dy); fn(x); x.restore();
    }
  }
}

function starPath(x, cx, cy, R, r, rot = -Math.PI / 2, points = 5) {
  x.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rr = i % 2 === 0 ? R : r;
    const a = rot + (i * Math.PI) / points;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.closePath();
}
function heartPath(x, cx, cy, s) {
  x.beginPath();
  x.moveTo(cx, cy + s * 0.78);
  x.bezierCurveTo(cx - s * 1.25, cy - s * 0.1, cx - s * 0.62, cy - s * 1.0, cx, cy - s * 0.36);
  x.bezierCurveTo(cx + s * 0.62, cy - s * 1.0, cx + s * 1.25, cy - s * 0.1, cx, cy + s * 0.78);
  x.closePath();
}
function roundRect(x, rx, ry, w, h, r) {
  x.beginPath();
  x.roundRect(rx, ry, w, h, r);
}

function drawPattern(x, id, baseColor) {
  const base = baseColor || '#3b82f6';
  const light = mix(base, '#ffffff', 0.86);
  const soft = mix(base, '#ffffff', 0.42);
  const dark = darken(base, 0.42);
  const deep = darken(base, 0.62);
  const gold = '#FFD600';
  const pink = '#FF4FA3';
  const white = '#FFFFFF';
  const ink = '#0B0B12';

  // พื้นฐาน
  x.fillStyle = base;
  x.fillRect(0, 0, S, S);

  switch (id) {
    case 'stripe': {
      for (const y of [10, 138, 266, 394]) {
        x.fillStyle = dark; roundRect(x, 0, y + 46, S, 12, 0); x.fill();
        x.fillStyle = light; roundRect(x, 0, y, S, 52, 0); x.fill();
        x.fillStyle = gold; roundRect(x, 0, y + 52, S, 8, 0); x.fill();
      }
      break;
    }
    case 'vstripe': {
      for (const vx of [0, 128, 256, 384]) {
        x.fillStyle = dark; x.fillRect(vx + 46, 0, 16, S);
        x.fillStyle = light; x.fillRect(vx + 10, 0, 52, S);
        x.fillStyle = soft; x.fillRect(vx + 66, 0, 14, S);
      }
      break;
    }
    case 'diag': {
      for (let i = -2; i <= 8; i++) {
        const bx = i * 128;
        x.fillStyle = dark; x.beginPath(); x.moveTo(bx + 50, 0); x.lineTo(bx + 118, 0); x.lineTo(bx + 118 - S, S); x.lineTo(bx + 50 - S, S); x.closePath(); x.fill();
        x.fillStyle = light; x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx + 62, 0); x.lineTo(bx + 62 - S, S); x.lineTo(bx - S, S); x.closePath(); x.fill();
      }
      break;
    }
    case 'dot': {
      wrap(x, (c) => {
        c.fillStyle = dark; c.beginPath(); c.arc(132, 132, 54, 0, Math.PI * 2); c.fill();
        c.fillStyle = light; c.beginPath(); c.arc(126, 126, 52, 0, Math.PI * 2); c.fill();
        c.fillStyle = dark; c.beginPath(); c.arc(388, 388, 54, 0, Math.PI * 2); c.fill();
        c.fillStyle = gold; c.beginPath(); c.arc(382, 382, 52, 0, Math.PI * 2); c.fill();
        c.fillStyle = light; c.beginPath(); c.arc(388, 126, 28, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(126, 388, 28, 0, Math.PI * 2); c.fill();
      });
      break;
    }
    case 'bigdot': {
      wrap(x, (c) => {
        for (const [cx, cy, col] of [[132, 132, light], [384, 384, soft]]) {
          c.fillStyle = dark; c.beginPath(); c.arc(cx, cy, 102, 0, Math.PI * 2); c.fill();
          c.fillStyle = col; c.beginPath(); c.arc(cx, cy, 94, 0, Math.PI * 2); c.fill();
          c.fillStyle = alpha(col, 0.0);
        }
        c.fillStyle = gold; c.beginPath(); c.arc(132, 132, 34, 0, Math.PI * 2); c.fill();
        c.fillStyle = dark; c.beginPath(); c.arc(384, 384, 30, 0, Math.PI * 2); c.fill();
      });
      break;
    }
    case 'star': {
      wrap(x, (c) => {
        c.lineJoin = 'round';
        starPath(c, 128, 128, 86, 38, -Math.PI / 2);
        c.fillStyle = dark; c.lineWidth = 14; c.strokeStyle = dark; c.stroke(); c.fill();
        starPath(c, 122, 122, 82, 35, -Math.PI / 2); c.fillStyle = light; c.fill();
        starPath(c, 384, 384, 86, 38, Math.PI / 2 + 0.3);
        c.fillStyle = dark; c.lineWidth = 14; c.strokeStyle = dark; c.stroke(); c.fill();
        starPath(c, 378, 378, 82, 35, Math.PI / 2 + 0.3); c.fillStyle = gold; c.fill();
        starPath(c, 388, 122, 38, 17, -0.4); c.fillStyle = light; c.fill();
        starPath(c, 122, 388, 38, 17, 0.5); c.fillStyle = light; c.fill();
      });
      break;
    }
    case 'heart': {
      wrap(x, (c) => {
        c.lineJoin = 'round';
        heartPath(c, 126, 124, 78); c.fillStyle = ink; c.lineWidth = 16; c.strokeStyle = ink; c.stroke(); c.fill();
        heartPath(c, 120, 118, 74); c.fillStyle = '#ff7ab8'; c.fill();
        heartPath(c, 104, 98, 18); c.fillStyle = alpha(white, 0.75); c.fill();
        heartPath(c, 386, 386, 78); c.fillStyle = ink; c.lineWidth = 16; c.strokeStyle = ink; c.stroke(); c.fill();
        heartPath(c, 380, 380, 74); c.fillStyle = white; c.fill();
        heartPath(c, 386, 126, 40); c.fillStyle = gold; c.fill();
        heartPath(c, 126, 386, 40); c.fillStyle = gold; c.fill();
      });
      break;
    }
    case 'checker': {
      for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
        if ((r + c) % 2 === 0) continue;
        x.fillStyle = light; x.fillRect(c * 256, r * 256, 256, 256);
      }
      x.fillStyle = gold;
      x.fillRect(0, 0, S, 14); x.fillRect(0, 0, 14, S);
      x.fillRect(0, S - 14, S, 14); x.fillRect(S - 14, 0, 14, S);
      x.strokeStyle = ink; x.lineWidth = 12;
      x.strokeRect(0, 0, 256, 256); x.strokeRect(256, 256, 256, 256);
      x.strokeRect(256, 0, 256, 256); x.strokeRect(0, 256, 256, 256);
      break;
    }
    case 'diamond': {
      wrap(x, (c) => {
        for (const [cx, cy, big] of [[128, 128, true], [384, 384, true], [384, 128, false], [128, 384, false]]) {
          const w = big ? 104 : 64, h = big ? 132 : 80;
          c.fillStyle = dark; c.beginPath(); c.moveTo(cx, cy - h); c.lineTo(cx + w, cy); c.lineTo(cx, cy + h); c.lineTo(cx - w, cy); c.closePath(); c.fill();
          c.fillStyle = big ? light : soft; c.beginPath(); c.moveTo(cx, cy - h + 14); c.lineTo(cx + w - 14, cy); c.lineTo(cx, cy + h - 14); c.lineTo(cx - w + 14, cy); c.closePath(); c.fill();
          if (big) {
            c.fillStyle = gold; c.beginPath(); c.moveTo(cx, cy - 40); c.lineTo(cx + 30, cy); c.lineTo(cx, cy + 40); c.lineTo(cx - 30, cy); c.closePath(); c.fill();
          }
        }
      });
      break;
    }
    case 'chevron': {
      for (let k = 0; k < 4; k++) {
        const y0 = k * 128;
        x.fillStyle = dark;
        x.beginPath();
        x.moveTo(0, y0 + 30); x.lineTo(128, y0 - 26); x.lineTo(256, y0 + 30); x.lineTo(384, y0 - 26); x.lineTo(512, y0 + 30);
        x.lineTo(512, y0 + 92); x.lineTo(384, y0 + 36); x.lineTo(256, y0 + 92); x.lineTo(128, y0 + 36); x.lineTo(0, y0 + 92); x.closePath(); x.fill();
        x.fillStyle = k % 2 === 0 ? light : gold;
        x.beginPath();
        x.moveTo(0, y0 + 24); x.lineTo(128, y0 - 32); x.lineTo(256, y0 + 24); x.lineTo(384, y0 - 32); x.lineTo(512, y0 + 24);
        x.lineTo(512, y0 + 72); x.lineTo(384, y0 + 16); x.lineTo(256, y0 + 72); x.lineTo(128, y0 + 16); x.lineTo(0, y0 + 72); x.closePath(); x.fill();
      }
      break;
    }
    case 'zigzag': {
      x.fillStyle = soft; x.fillRect(0, 0, S, S);
      for (let col = 0; col < 4; col++) {
        const cxm = col * 128 + 48;
        const pts = [];
        for (let y = -64; y <= S + 64; y += 64) {
          const px = cxm + ((y / 64) % 2 === 0 ? -30 : 30);
          pts.push([px, y]);
        }
        x.lineJoin = 'round'; x.lineCap = 'round';
        x.strokeStyle = dark; x.lineWidth = 62;
        x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
        x.strokeStyle = col % 2 === 0 ? light : gold; x.lineWidth = 44;
        x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke();
      }
      break;
    }
    case 'camo': {
      x.fillStyle = soft; x.fillRect(0, 0, S, S);
      const blobs = [
        [40, 60, 130, 82, -0.4, light], [300, 20, 150, 88, 0.3, dark], [150, 250, 165, 96, 0.25, light],
        [430, 220, 140, 86, -0.3, deep], [60, 430, 150, 92, 0.2, dark], [300, 420, 150, 88, -0.2, light],
        [360, 120, 92, 58, 0.5, deep], [220, 120, 80, 52, -0.5, base],
      ];
      wrap(x, (c) => {
        for (const [bx, by, rx, ry, rot, col] of blobs) {
          c.fillStyle = col; c.beginPath(); c.ellipse(bx, by, rx, ry, rot, 0, Math.PI * 2); c.fill();
        }
      });
      break;
    }
    case 'leopard': {
      x.fillStyle = '#f6a723'; x.fillRect(0, 0, S, S);
      const spots = [[70, 70, 56], [250, 30, 46], [430, 86, 60], [160, 220, 64], [360, 250, 52], [60, 360, 50], [250, 420, 62], [450, 420, 56], [400, 160, 30], [120, 470, 30], [480, 300, 28]];
      wrap(x, (c) => {
        for (const [sx, sy, r] of spots) {
          c.fillStyle = '#3d1f0a';
          c.beginPath(); c.ellipse(sx, sy, r, r * 0.82, 0.3, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#f9bd45';
          c.beginPath(); c.ellipse(sx + r * 0.08, sy - r * 0.05, r * 0.52, r * 0.42, 0.3, 0, Math.PI * 2); c.fill();
        }
        for (const [sx, sy, r] of [[200, 140, 15], [330, 110, 13], [60, 270, 14], [470, 190, 12], [300, 350, 15], [150, 400, 12], [500, 440, 13], [20, 480, 12]]) {
          c.fillStyle = '#3d1f0a'; c.beginPath(); c.arc(sx, sy, r, 0, Math.PI * 2); c.fill();
        }
      });
      break;
    }
    case 'tiger': {
      x.fillStyle = '#ffa41b'; x.fillRect(0, 0, S, S);
      x.fillStyle = '#ffd166'; x.fillRect(0, 0, S, 26); x.fillRect(0, S - 26, S, 26);
      x.lineCap = 'round';
      for (const [cx, w] of [[64, 46], [192, 54], [320, 46], [448, 54]]) {
        x.strokeStyle = '#2b1204'; x.lineWidth = w;
        x.beginPath();
        for (let y = -24; y <= S + 24; y += 16) {
          const px = cx + Math.sin((y / S) * Math.PI * 4 + cx * 0.02) * 38;
          if (y === -24) x.moveTo(px, y); else x.lineTo(px, y);
        }
        x.stroke();
      }
      break;
    }
    case 'galaxy': {
      const g = x.createLinearGradient(0, 0, S, S);
      g.addColorStop(0, '#1b0b46'); g.addColorStop(0.5, '#3b137a'); g.addColorStop(1, '#0b1e5b');
      x.fillStyle = g; x.fillRect(0, 0, S, S);
      const neb = (cx, cy, r, col) => {
        const rg = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = rg; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
      };
      wrap(x, (c) => {
        neb(140, 150, 190, 'rgba(236,72,153,0.75)'); neb(390, 330, 200, 'rgba(56,189,248,0.7)');
        neb(360, 110, 150, 'rgba(168,85,247,0.8)'); neb(120, 400, 150, 'rgba(250,204,21,0.45)');
      });
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 46; i++) {
        const sx = rnd() * S, sy = rnd() * S, r = 3 + rnd() * 9;
        x.fillStyle = ['#ffffff', '#fde047', '#7dd3fc', '#f9a8d4'][i % 4];
        if (i % 7 === 0) { starPath(x, sx, sy, r * 2.6, r * 0.7, rnd() * 3); x.fill(); }
        else { x.beginPath(); x.arc(sx, sy, r * 0.62, 0, Math.PI * 2); x.fill(); }
      }
      wrap(x, (c) => {
        // ดาวเคราะห์น้อย
        c.fillStyle = '#fb923c'; c.beginPath(); c.arc(380, 140, 34, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#fde68a'; c.lineWidth = 10; c.beginPath(); c.ellipse(380, 140, 62, 20, -0.4, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#22d3ee'; c.beginPath(); c.arc(120, 360, 22, 0, Math.PI * 2); c.fill();
      });
      break;
    }
    case 'flame': {
      x.fillStyle = '#240a08'; x.fillRect(0, 0, S, S);
      const tongue = (cx, baseY, w, h, col) => {
        x.fillStyle = col;
        x.beginPath();
        x.moveTo(cx - w / 2, baseY);
        x.bezierCurveTo(cx - w * 0.8, baseY - h * 0.45, cx - w * 0.1, baseY - h * 0.55, cx, baseY - h);
        x.bezierCurveTo(cx + w * 0.22, baseY - h * 0.6, cx + w * 0.82, baseY - h * 0.4, cx + w / 2, baseY);
        x.closePath(); x.fill();
      };
      wrap(x, (c) => {
        c.fillStyle = '#7f1d1d'; c.fillRect(0, 380, S, 132);
        tongue(128, 470, 190, 420, '#ef4444'); tongue(384, 470, 190, 420, '#ef4444');
        tongue(128, 460, 130, 290, '#f97316'); tongue(384, 460, 130, 290, '#f97316');
        tongue(128, 450, 76, 170, '#fde047'); tongue(384, 450, 76, 170, '#fde047');
        for (const [ex, ey] of [[280, 120], [470, 190], [40, 240], [300, 300], [470, 360]]) {
          c.fillStyle = '#fbbf24'; c.beginPath(); c.arc(ex, ey, 11, 0, Math.PI * 2); c.fill();
        }
      });
      break;
    }
    case 'melon': {
      x.fillStyle = '#16a34a'; x.fillRect(0, 0, S, S);
      x.lineCap = 'round';
      for (const cx of [32, 128, 224, 320, 416, 512]) {
        x.strokeStyle = '#14532d'; x.lineWidth = 30;
        x.beginPath();
        for (let y = -20; y <= 310; y += 14) {
          const px = cx + Math.sin(y * 0.028 + cx) * 16;
          if (y === -20) x.moveTo(px, y); else x.lineTo(px, y);
        }
        x.stroke();
      }
      x.fillStyle = '#fef9c3'; x.fillRect(0, 300, S, 26);
      x.fillStyle = '#ef4444'; x.fillRect(0, 326, S, S - 326);
      x.fillStyle = '#fca5a5'; x.fillRect(0, 326, S, 14);
      const seeds = [[60, 400, 0.3], [150, 460, -0.4], [250, 400, 0.2], [340, 470, -0.25], [440, 405, 0.35], [120, 500, 0.1], [300, 500, -0.3], [480, 495, 0.2]];
      for (const [sx, sy, rot] of seeds) {
        x.save(); x.translate(sx, sy); x.rotate(rot);
        x.fillStyle = '#111827'; x.beginPath(); x.ellipse(0, 0, 13, 8, 0, 0, Math.PI * 2); x.fill();
        x.restore();
      }
      break;
    }
    case 'rainbow': {
      const cols = ['#ef4444', '#f97316', '#fde047', '#22c55e', '#3b82f6', '#8b5cf6'];
      cols.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, (i * S) / 6, S, S / 6 + 1); });
      x.fillStyle = 'rgba(255,255,255,0.28)';
      for (const [px, py] of [[90, 60], [330, 250], [430, 430], [140, 440], [260, 100]]) { x.beginPath(); x.arc(px, py, 26, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,0.9)';
      for (const [px, py, r] of [[80, 50, 14], [420, 410, 18], [260, 90, 10], [150, 440, 12]]) { starPath(x, px, py, r * 1.9, r * 0.6, 0.3); x.fill(); }
      break;
    }
    case 'bubbles': {
      x.fillStyle = soft; x.fillRect(0, 0, S, S);
      const bubs = [[90, 110, 62], [330, 70, 40], [450, 180, 34], [220, 240, 56], [110, 380, 44], [400, 360, 66], [290, 470, 38], [30, 260, 28]];
      wrap(x, (c) => {
        for (const [bx, by, r] of bubs) {
          c.fillStyle = 'rgba(255,255,255,0.26)'; c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.fill();
          c.strokeStyle = 'rgba(255,255,255,0.92)'; c.lineWidth = 9; c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.stroke();
          c.strokeStyle = '#ffffff'; c.lineWidth = 8; c.lineCap = 'round';
          c.beginPath(); c.arc(bx, by, r * 0.58, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
        }
      });
      break;
    }
    case 'scales': {
      const R = 60;
      const rows = 6, cols = 4;
      wrap(x, (c) => {
        for (let r = 0; r < rows + 1; r++) {
          for (let col = -1; col <= cols; col++) {
            const cx = col * 128 + (r % 2 === 0 ? 64 : 0);
            const cy = r * 86;
            c.fillStyle = r % 2 === 0 ? soft : dark;
            c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
            c.strokeStyle = light; c.lineWidth = 11; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
          }
        }
      });
      break;
    }
    case 'honeycomb': {
      x.fillStyle = '#f59e0b'; x.fillRect(0, 0, S, S);
      const R = 58, dx = R * 1.5, dy = R * Math.sqrt(3);
      wrap(x, (c) => {
        for (let row = -1; row <= 7; row++) {
          for (let col = -1; col <= 7; col++) {
            const cx = col * dx * 1.62 + (row % 2 ? dx * 0.81 : 0);
            const cy = row * dy * 0.72 + 20;
            if (cx < -80 || cx > S + 80 || cy < -80 || cy > S + 80) continue;
            const rr = R * 0.92;
            c.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = (i * Math.PI) / 3 + Math.PI / 6;
              const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
              if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
            }
            c.closePath();
            c.fillStyle = (row + col) % 2 === 0 ? '#fde047' : '#fbbf24';
            c.fill();
            c.strokeStyle = '#3b1f0b'; c.lineWidth = 11; c.lineJoin = 'round'; c.stroke();
            c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.arc(cx - rr * 0.28, cy - rr * 0.3, rr * 0.18, 0, Math.PI * 2); c.fill();
          }
        }
      });
      break;
    }
    case 'plaid': {
      x.fillStyle = base; x.fillRect(0, 0, S, S);
      x.fillStyle = alpha(light, 0.55);
      for (const p of [20, 148, 276, 404]) { x.fillRect(p, 0, 96, S); x.fillRect(0, p, S, 96); }
      x.fillStyle = alpha(gold, 0.7);
      for (const p of [64, 192, 320, 448]) { x.fillRect(p, 0, 22, S); x.fillRect(0, p, S, 22); }
      x.fillStyle = alpha(ink, 0.42);
      for (const p of [0, 128, 256, 384, 512]) { x.fillRect(p - 4, 0, 8, S); x.fillRect(0, p - 4, S, 8); }
      x.fillStyle = alpha(pink, 0.55);
      for (const p of [106, 234, 362, 490]) { x.fillRect(p, 0, 8, S); x.fillRect(0, p, S, 8); }
      break;
    }
    case 'paw': {
      const paw = (cx, cy, s, rot, colPad, colToe) => {
        x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s);
        x.fillStyle = colPad;
        x.beginPath(); x.ellipse(0, 24, 44, 36, 0, 0, Math.PI * 2); x.fill();
        x.fillStyle = colToe;
        for (const [tx, ty, tr] of [[-46, -18, 19], [-16, -46, 21], [18, -46, 21], [48, -18, 19]]) {
          x.beginPath(); x.ellipse(tx, ty, tr, tr * 1.2, 0, 0, Math.PI * 2); x.fill();
        }
        x.restore();
      };
      wrap(x, (c) => {
        paw(120, 130, 1.25, -0.35, light, gold);
        paw(380, 360, 1.25, 0.3, gold, light);
        paw(390, 110, 0.62, 0.5, light, light);
        paw(120, 400, 0.62, -0.5, soft, soft);
      });
      break;
    }
    case 'pixel': {
      let seed = 31;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const cols = [soft, light, dark, gold, pink, base, light, soft, gold];
      const cs = S / 8;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const v = cols[Math.floor(rnd() * cols.length)];
          x.fillStyle = v; x.fillRect(c * cs, r * cs, cs + 1, cs + 1);
        }
      }
      x.fillStyle = ink; x.globalAlpha = 0.18;
      for (let i = 0; i <= 8; i++) { x.fillRect(i * cs - 2, 0, 4, S); x.fillRect(0, i * cs - 2, S, 4); }
      x.globalAlpha = 1;
      break;
    }
    case 'lightning': {
      x.fillStyle = soft; x.fillRect(0, 0, S, S);
      const bolt = (cx, cy, sc, rot, fill) => {
        x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(sc, sc);
        x.beginPath();
        x.moveTo(-10, -150); x.lineTo(58, -150); x.lineTo(6, -30); x.lineTo(64, -30); x.lineTo(-38, 160); x.lineTo(-2, 26); x.lineTo(-62, 26); x.closePath();
        x.lineJoin = 'round'; x.lineWidth = 26; x.strokeStyle = ink; x.stroke();
        x.fillStyle = fill; x.fill();
        x.restore();
      };
      wrap(x, (c) => {
        bolt(120, 250, 1.05, 0.12, '#FFD600');
        bolt(390, 260, 1.05, -0.15, '#ffffff');
        c.fillStyle = gold;
        for (const [sx, sy, r] of [[220, 70, 16], [60, 80, 10], [300, 420, 14], [470, 90, 12], [180, 450, 10]]) {
          starPath(c, sx, sy, r * 1.9, r * 0.55, 0); c.fill();
        }
      });
      break;
    }
    default:
      break;
  }
}

export function makeSkinCanvas(patternId, baseColor = '#3b82f6', size = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.save();
  x.scale(size / S, size / S);
  drawPattern(x, patternId || 'solid', baseColor);
  x.restore();
  return c;
}

// ภาพตัวอย่าง (dataURL) แคชตาม pattern|color|size
const _urlCache = new Map();
export function skinPatternDataURL(patternId, baseColor = '#3b82f6', size = 96) {
  const key = patternId + '|' + baseColor + '|' + size;
  if (_urlCache.has(key)) return _urlCache.get(key);
  const url = makeSkinCanvas(patternId, baseColor, size).toDataURL('image/png');
  _urlCache.set(key, url);
  return url;
}

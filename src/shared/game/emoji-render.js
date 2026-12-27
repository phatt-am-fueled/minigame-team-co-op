import { EMOJI_ART, FACE_EMOJI } from './emoji-svg.js';

// ── รีเดนเดอร์เส้นขาวดำอีโมจิลง canvas (ที่เดียว ใช้ทั้งหัวตัวละคร/UI/สไปรต์) ──
// หน้าคน: ตัดวงกลมขอบหน้าออก (เหลือตา/ปาก/สัญลักษณ์) + fit bbox ให้เต็มช่อง
const FACE_SET = new Set(FACE_EMOJI);

function paintNodes(x, art, skip) {
  art.n.forEach((n, idx) => {
    if (skip && skip.has(idx)) return;
    const none = n.fill === 'none';
    switch (n.k) {
      case 'path': {
        const p = new Path2D(n.d);
        if (none) x.stroke(p); else x.fill(p);
        break;
      }
      case 'polyline': {
        x.beginPath();
        let first = true;
        for (const [px, py] of n.pts) {
          if (first) { x.moveTo(px, py); first = false; } else x.lineTo(px, py);
        }
        if (none) x.stroke(); else x.fill();
        break;
      }
      case 'polygon': {
        x.beginPath();
        let first2 = true;
        for (const [px, py] of n.pts) {
          if (first2) { x.moveTo(px, py); first2 = false; } else x.lineTo(px, py);
        }
        x.closePath();
        if (none) x.stroke(); else x.fill();
        break;
      }
      case 'line': {
        x.beginPath();
        x.moveTo(n.x1, n.y1);
        x.lineTo(n.x2, n.y2);
        x.stroke();
        break;
      }
      case 'rect': {
        if (none) x.strokeRect(n.x, n.y, n.w, n.h);
        else x.fillRect(n.x, n.y, n.w, n.h);
        break;
      }
      case 'circle': {
        x.beginPath();
        x.arc(n.cx, n.cy, n.r, 0, Math.PI * 2);
        if (none) x.stroke(); else x.fill();
        break;
      }
      case 'ellipse': {
        x.beginPath();
        x.ellipse(n.cx, n.cy, n.rx, n.ry, 0, 0, Math.PI * 2);
        if (none) x.stroke(); else x.fill();
        break;
      }
    }
  });
}

// index ของ node ที่เป็น "เส้นวงกลมขอบหน้า" (r=23 center 36,36) ของแต่ละหน้า —
// ข้ามเฉพาะ node นั้น (ตา/ปาก/ลิ้น/น้ำตา/มือ ที่คาบวงไม่ถูกตัดขาด)
const FACE_OUTLINE = {
  '😀': [0], '😄': [0], '😁': [0], '😂': [0, 1], '😊': [0], '🙂': [0], '😉': [6],
  '😎': [0], '😍': [0], '🥰': [4, 5, 6], '😋': [0], '😝': [0], '😜': [0], '🤪': [0],
  '🤩': [4, 5], '🥳': [5, 6], '🤓': [0], '🤔': [3], '🤗': [0], '😇': [1, 2],
  '🫡': [0], '😤': [2], '😴': [0], '🥺': [0],
};

// ภาพขาวโปร่ง (ย้อมสีผ่าน material.color / globalAlpha)
export function drawEmojiCanvas(emoji, { size = 256, padding = 0.14 } = {}) {
  const art = EMOJI_ART[emoji];
  if (!art) {
    // fallback: กากบาท
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    x.strokeStyle = '#fff';
    x.lineWidth = 12;
    x.beginPath();
    x.moveTo(size * 0.35, size * 0.35); x.lineTo(size * 0.65, size * 0.65);
    x.moveTo(size * 0.65, size * 0.35); x.lineTo(size * 0.35, size * 0.65);
    x.stroke();
    return c;
  }

  const [vx, vy, vw, vh] = art.vb.split(/[ ,]+/).map(Number);

  // ── ไม่ใช่หน้าคน (มงกุฎ) — วาดตาม vb เดิม ──
  if (!FACE_SET.has(emoji)) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d');
    const pad = size * padding;
    const sc = (size - pad * 2) / Math.max(vw, vh);
    const ox = (size - vw * sc) / 2;
    const oy = (size - vh * sc) / 2;
    x.translate(ox, oy);
    x.scale(sc, sc);
    x.strokeStyle = '#fff';
    x.fillStyle = '#fff';
    x.lineWidth = 3.2;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    paintNodes(x, art);
    return c;
  }

  // ── หน้าคน: วาดความละเอียด 2 เท่า → ลบเส้นวงกลมขอบหน้า (r=23) → fit bbox ──
  const hi = Math.max(128, Math.min(1024, size * 2));
  const tmp = document.createElement('canvas');
  tmp.width = tmp.height = hi;
  const t = tmp.getContext('2d');
  const sc = hi / Math.max(vw, vh);
  const ox = (hi - vw * sc) / 2;
  const oy = (hi - vh * sc) / 2;
  t.translate(ox, oy);
  t.scale(sc, sc);
  t.strokeStyle = '#fff';
  t.fillStyle = '#fff';
  t.lineWidth = 3.2;
  t.lineCap = 'round';
  t.lineJoin = 'round';
  // วาดทุก node ยกเว้นเส้นวงกลมขอบหน้า (ไม่ตัด pixels → ลิ้น/น้ำตา/มือ ครบ)
  const outline = FACE_OUTLINE[emoji];
  paintNodes(t, art, outline ? new Set(outline) : null);

  // หา bbox ของสิ่งที่เหลือ (ตา/ปาก/สัญลักษณ์) แล้วขยายให้เต็มช่อง
  const data = t.getImageData(0, 0, hi, hi).data;
  let minX = hi, minY = hi, maxX = -1, maxY = -1;
  for (let y = 0; y < hi; y++) {
    for (let x2 = 0; x2 < hi; x2++) {
      if (data[(y * hi + x2) * 4 + 3] > 20) {
        if (x2 < minX) minX = x2;
        if (x2 > maxX) maxX = x2;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = c.height = size;
  if (maxX < 0) return c;
  const x = c.getContext('2d');
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  const avail = size - size * padding * 2;
  const s2 = Math.min(avail / bw, avail / bh);
  const dw = bw * s2, dh = bh * s2;
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(tmp, minX, minY, bw, bh, (size - dw) / 2, (size - dh) / 2, dw, dh);
  return c;
}

// ภาพพร้อมสี (ใส่สีโดยตรง สำหรับ sprite/UI ที่ไม่ผ่าน material)
export function drawEmojiCanvasTinted(emoji, { size = 256, color = '#ffffff', bg = null } = {}) {
  const c = drawEmojiCanvas(emoji, { size });
  const x = c.getContext('2d');
  // ย้อม: composite source-in แล้วทาทับ
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, size, size);
  x.globalCompositeOperation = 'source-over';
  if (bg) {
    x.globalCompositeOperation = 'destination-over';
    x.fillStyle = bg;
    x.fillRect(0, 0, size, size);
    x.globalCompositeOperation = 'source-over';
  }
  return c;
}

// dataURL สำหรับ <img> ใน HTML (preview UI)
const _previewCache = new Map();
export function emojiPreviewURL(emoji, { size = 64, color = '#3b82f6', bg = 'rgba(30,41,59,0.9)' } = {}) {
  const key = emoji + '|' + size + '|' + color + '|' + (bg || '');
  if (_previewCache.has(key)) return _previewCache.get(key);
  const url = drawEmojiCanvasTinted(emoji, { size, color, bg }).toDataURL('image/png');
  _previewCache.set(key, url);
  return url;
}

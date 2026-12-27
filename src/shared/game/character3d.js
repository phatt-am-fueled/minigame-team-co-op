import * as THREE from 'three';
import { drawEmojiCanvasTinted } from './emoji-render.js';

// ── ตัวละคร chibi: หน้าเส้นขาวดำวาดบนเปลือกทรงกลม (โค้งตามหัว, ย้อมสีได้) ──
// ฟิสิกส์: กระโดด = gravity จริง + squash/stretch (ยืดตัวตอนพุ่ง, แบนตอนลงพื้น), เดิน = bob + แกว่งแขนขา + โน้มตัว

export const NAMETAG_Y = 3.15;
export const CROWN_Y = 2.62;

const HEAD_Y = 1.42;   // ตัวเตี้ยลง: หัวอยู่ต่ำมาก ตัวสั้นป้อม
const HEAD_R = 0.98;   // หัวใหญ่ขึ้น

export function makeTextSprite(text, { color = '#ffffff', font = '52px ui-sans-serif, sans-serif', ready = false, hostCount = null } = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const cx = c.getContext('2d');
  const hasBadge = hostCount !== null || ready;
  const availW = hasBadge ? 380 : 448;   // ความกว้างกรอบที่ให้ชื่อ (เหลือที่ให้ badge ขวา)
  const pillX = hasBadge ? 16 : 32;
  const pillW = hasBadge ? 480 : 448;

  // auto-fit: ชื่อสั้น = ตัวใหญ่เต็มกรอบ, ชื่อยาว = ย่อลงพอดี
  let fs = 92;
  cx.font = 'bold ' + fs + 'px ui-sans-serif, sans-serif';
  let tw = cx.measureText(text).width;
  if (tw > availW) fs = Math.max(36, Math.floor(fs * availW / tw));

  cx.beginPath();
  cx.roundRect(pillX, 16, pillW, 96, 48);
  cx.fillStyle = 'rgba(76,29,149,0.92)';
  cx.fill();
  cx.strokeStyle = 'rgba(253,224,71,0.85)';
  cx.lineWidth = 4;
  cx.stroke();

  cx.fillStyle = color;
  cx.font = 'bold ' + fs + 'px ui-sans-serif, sans-serif';
  cx.textAlign = 'center';
  cx.textBaseline = 'middle';
  const tx = hasBadge ? pillX + (pillW - 52) / 2 : 256;
  cx.fillText(text, tx, 66);

  const bx = 466, by = 64, r = 28;
  if (hostCount !== null) {
    // วงกลมขวากรอบชื่อ = ตัวเลขนับถอยหลังโฮสต์ (3→2→1)
    cx.beginPath();
    cx.arc(bx, by, r, 0, Math.PI * 2);
    cx.fillStyle = '#ffffff';
    cx.fill();
    cx.beginPath();
    cx.arc(bx, by, r - 5, 0, Math.PI * 2);
    cx.fillStyle = '#fbbf24';
    cx.fill();
    cx.fillStyle = '#4c1d95';
    cx.font = 'bold 36px ui-sans-serif, sans-serif';
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.fillText(String(hostCount), bx, by + 2);
  } else if (ready) {
    // ติ๊กถูกเขียวในวงกลมขวาของกรอบชื่อ
    cx.beginPath();
    cx.arc(bx, by, r, 0, Math.PI * 2);
    cx.fillStyle = '#ffffff';
    cx.fill();
    cx.beginPath();
    cx.arc(bx, by, r - 6, 0, Math.PI * 2);
    cx.fillStyle = '#22c55e';
    cx.fill();
    cx.strokeStyle = '#ffffff';
    cx.lineWidth = 7;
    cx.lineCap = 'round';
    cx.lineJoin = 'round';
    cx.beginPath();
    cx.moveTo(bx - 11, by + 1);
    cx.lineTo(bx - 3, by + 10);
    cx.lineTo(bx + 12, by - 9);
    cx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  sp.renderOrder = 10;   // วาดหลังแผ่นพื้น READY/เอฟเฟกต์ทรานสปอเรนต์บนพื้น — กันชื่อ/มงกุฎโดนบัง
  if (!text || !String(text).trim()) sp.visible = false;   // ชื่อว่าง = ไม่โชว์ป้าย
  return sp;
}

// sprite อีโมจิเส้น (ย้อมสีได้) — ใช้ชื่อ tag/มงกุฎ/UI
export function makeEmojiSprite(emoji, { tint = '#ffffff', size = 128, bg = null } = {}) {
  const c = drawEmojiCanvasTinted(emoji, { size, color: tint, bg });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
  sp.renderOrder = 10;
  return sp;
}

export function makeCrownSprite() {
  return makeEmojiSprite('👑', { tint: '#fde047', size: 128 });
}

function makeToon(color) {
  const m = new THREE.MeshToonMaterial({ color });
  m.color.convertSRGBToLinear();
  return m;
}

function starShape(points = 5, outer = 0.16, inner = 0.075) {
  const sh = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) sh.moveTo(x, y);
    else sh.lineTo(x, y);
  }
  sh.closePath();
  return sh;
}

// ลายลำตัว: ติดผิวจริงแนบรอบตัว+แขน+ขา (มองเห็นได้จากมุมข้าง/หลังเหมือนด้านหน้า)
function addPattern(group, pattern, headRef = null) {
  if (headRef) group.userData.head = headRef;
  if (pattern === 'solid' || !pattern) return;
  const dirs = [
    { az: 0 }, { az: Math.PI * 0.5 }, { az: -Math.PI * 0.5 }, { az: Math.PI },
  ];
  const col = pattern === 'stripe' ? '#ffffff' : pattern === 'dot' ? '#f8fafc' : '#fbbf24';
  if (pattern === 'stripe') {
    const mat = makeToon(col);
    const armRim = makeToon(col);
    for (const d of dirs) {
      for (let h = 0; h < 2; h++) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.505 + h * 0.05, 0.035, 10, 40), mat);
        band.rotation.x = Math.PI / 2;
        band.position.set(Math.sin(d.az) * 0.008, 0.62 + h * 0.13, Math.cos(d.az) * 0.008);
        band.castShadow = true;
        group.add(band);
      }
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.034, 8, 30), armRim);
      rib.rotation.x = Math.PI / 2;
      rib.position.set(Math.sin(d.az) * 0.008, 0.95, Math.cos(d.az) * 0.008);
      rib.castShadow = true;
      group.add(rib);
    }
    const sleeveMat = makeToon(col);
    const armSleeve = (sx) => {
      const sleeve = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.03, 8, 20), sleeveMat);
      sleeve.position.set(0, -0.055, 0);
      sleeve.castShadow = true;
      const arm = group.children.find((c) => c.type === 'Mesh' && c.geometry && c.geometry.type === 'CapsuleGeometry' && Math.abs(c.position.x - sx * 0.64) < 0.01 && c.position.y > 0.85);
      if (arm) arm.add(sleeve);
    };
    armSleeve(-1); armSleeve(1);
  } else if (pattern === 'dot') {
    const dotG = new THREE.SphereGeometry(0.085, 12, 10);
    for (const d of dirs) {
      for (const y of [0.5, 0.68, 0.86]) {
        const size = Math.max(0.55, 1 - Math.abs(y - 0.68) * 0.55);
        const dd = new THREE.Mesh(dotG, makeToon(col));
        dd.position.set(Math.sin(d.az) * 0.42 * size, y, Math.cos(d.az) * 0.42 * size);
        dd.scale.set(size, size, 0.38);
        dd.castShadow = true;
        group.add(dd);
      }
    }
    const dotLeg = new THREE.Mesh(dotG, makeToon(col));
    dotLeg.position.set(0, 0.18, 0.17);
    dotLeg.scale.set(0.8, 0.8, 0.34);
    dotLeg.castShadow = true;
    group.add(dotLeg);
  } else if (pattern === 'star') {
    const starM = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: false });
    for (const d of dirs) {
      const st = new THREE.Mesh(new THREE.ShapeGeometry(starShape(5, 0.14, 0.06), 20), starM);
      st.position.set(Math.sin(d.az) * 0.49, 0.78, Math.cos(d.az) * 0.49);
      st.lookAt(Math.sin(d.az) * 3, 0.78, Math.cos(d.az) * 3);
      group.add(st);
      const sm = new THREE.Mesh(new THREE.ShapeGeometry(starShape(5, 0.07, 0.03), 16), starM);
      sm.position.set(Math.sin(d.az) * 0.49, 0.52, Math.cos(d.az) * 0.49);
      sm.lookAt(Math.sin(d.az) * 3, 0.52, Math.cos(d.az) * 3);
      group.add(sm);
    }
  }
}

export function removeFaceShell(group) {
  const u = group.userData;
  const old = u.faceShell;
  if (old) {
    group.remove(old);
    if (old.geometry) old.geometry.dispose();
    if (old.material) {
      if (old.material.map) old.material.map.dispose();
      old.material.dispose();
    }
    u.faceShell = null;
  }
  u.faceBg = null;
}

// ── หน้า: ป้ายวงกลมขาว + อีโมจิสีเข้ม วาดลงใน texture ของเปลือกหัวทรงกลม ──
// ป้ายแนบโค้งไปกับหัว (เปลือกรัศมี ×1.015) — ป้ายใหญ่ชัด มีขอบม่วงเข้ม + เงาขาว
const FACE_SHELL_R = HEAD_R * 1.015;
const BADGE_FRAC = 0.50;   // ครึ่งมุม cap (เรเดียน) → ป้ายเห็นกว้าง ~48% ของเส้นผ่านศูนย์กลางหัว (user: เล็กลงอีก)
const EMOJI_FILL = 0.74;    // อีโมจิ = 74% ของป้ายขาว

// สีเส้นอีโมจิ: ถ้าสีตัวสว่างเกินไป (เหลือง/ฟ้า) ให้เข้มลงเพื่อตัดกับป้ายขาว
function emojiInk(hex) {
  if (!hex || hex === '#ffffff') return '#4c1d95';
  try {
    const c = new THREE.Color(hex);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    // HSL ของ three เป็น linear — ประมาณสว่างจาก sRGB ตรง ๆ แทน
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 0.58) return '#' + new THREE.Color(hex).multiplyScalar(0.55).getHexString();
    return hex;
  } catch (e) { return '#4c1d95'; }
}

function makeFaceTexture(emoji, inkColor) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const cx = S / 2;
  const R = (BADGE_FRAC / Math.PI) * S;   // ~127 px
  // เงาขาวนุ่มรอบป้าย (ให้ป้ายเด้งออกจากหัวสี)
  const halo = x.createRadialGradient(cx, cx, R * 0.88, cx, cx, R * 1.18);
  halo.addColorStop(0, 'rgba(255,255,255,0.95)');
  halo.addColorStop(0.55, 'rgba(255,255,255,0.55)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = halo;
  x.beginPath();
  x.arc(cx, cx, R * 1.18, 0, Math.PI * 2);
  x.fill();
  // วงกลมขาวทึบ
  x.fillStyle = '#ffffff';
  x.beginPath();
  x.arc(cx, cx, R * 0.97, 0, Math.PI * 2);
  x.fill();
  // ขอบม่วงเข้มหนา (ตัดชัดกับหัวทุกสี)
  x.strokeStyle = '#4c1d95';
  x.lineWidth = 11;
  x.beginPath();
  x.arc(cx, cx, R * 0.97, 0, Math.PI * 2);
  x.stroke();
  // เส้นในบาง ๆ สีม่วงอ่อน
  x.strokeStyle = '#c4b5fd';
  x.lineWidth = 4;
  x.beginPath();
  x.arc(cx, cx, R * 0.97 - 13, 0, Math.PI * 2);
  x.stroke();
  // อีโมจิ (render ใหญ่ 256 → ย่อลง = เส้นคม)
  const d = R * 2 * EMOJI_FILL;
  const art = drawEmojiCanvasTinted(emoji, { size: 256, color: inkColor });
  x.drawImage(art, cx - d / 2, cx - d / 2, d, d);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function setFaceShell(group, { emoji, tint, bodyColor }) {
  removeFaceShell(group);
  if (!emoji) return null;
  // tint ขาว (default) = ตามสีตัวละคร (เข้มพอตัดป้ายขาว); เลือกสีเส้นเฉพาะ = ใช้สีนั้น
  const eff = tint && tint !== '#ffffff' ? tint : emojiInk(bodyColor);
  const tex = makeFaceTexture(emoji, eff);
  // หน้า +Z ของ sphere = geo-u 0.25 → offset +0.25 ดันกึ่งกลาง texture ไปตรงหน้า
  tex.wrapS = THREE.RepeatWrapping;
  tex.offset.set(0.25, 0);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    fog: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -2,
  });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(FACE_SHELL_R, 36, 28), mat);
  shell.position.set(0, HEAD_Y, 0);
  shell.renderOrder = 1;
  group.add(shell);
  group.userData.faceShell = shell;
  group.userData.faceTint = eff;
  stampMaterialBases(group);
  return shell;
}

export function createCharacter({ color: bodyColor, emoji, name, pattern = 'solid', host = false, faceTint = '#ffffff' }) {
  const group = new THREE.Group();
  const u = group.userData = {
    baseY: 0,
    hop: { y: 0, vy: 0 },
    landT: 0,
    phase: Math.random() * Math.PI * 2,
    profile: { color: bodyColor, emoji, name, pattern, host: !!host, faceTint },
    walk: { moving: false, lastX: 0, lastZ: 0, sinT: 0 },
    faceShell: null,
  };

  const bodyMat = makeToon(bodyColor);
  const legMat = makeToon(new THREE.Color(bodyColor).multiplyScalar(0.72));
  const lightMat = makeToon(new THREE.Color(bodyColor).lerp(new THREE.Color('#ffffff'), 0.45));

  // ── ขาสั้นป้อม + เท้ากลมแบน (เตี้ย ๆ) ──
  const legGeom = new THREE.CylinderGeometry(0.15, 0.17, 0.2, 14);
  const legL = new THREE.Mesh(legGeom, legMat);
  legL.position.set(-0.25, 0.13, 0);
  legL.castShadow = true;
  group.add(legL);
  const legR = new THREE.Mesh(legGeom, legMat);
  legR.position.set(0.25, 0.13, 0);
  legR.castShadow = true;
  group.add(legR);

  const footGeom = new THREE.SphereGeometry(0.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  const footL = new THREE.Mesh(footGeom, legMat);
  footL.position.set(-0.25, 0.03, 0.05);
  footL.rotation.x = -0.15;
  footL.castShadow = true;
  group.add(footL);
  const footR = new THREE.Mesh(footGeom, legMat);
  footR.position.set(0.25, 0.03, 0.05);
  footR.rotation.x = -0.15;
  footR.castShadow = true;
  group.add(footR);

  // ── ตัวกลมป้อม (capsule สั้น) หลอมกับหัว ──
  const bodyGeom = new THREE.CapsuleGeometry(0.5, 0.26, 8, 20);
  const body = new THREE.Mesh(bodyGeom, bodyMat);
  body.position.y = 0.68;
  body.castShadow = true;
  group.add(body);

  // ── แขนป้อม + มือกลม (hand ติดเป็นลูกแขน → แกว่งตามแขน) ──
  const handGeom = new THREE.SphereGeometry(0.15, 12, 10);
  const armGeom = new THREE.CapsuleGeometry(0.13, 0.22, 6, 12);
  const armL = new THREE.Mesh(armGeom, bodyMat);
  armL.position.set(-0.64, 0.9, 0.02);
  armL.rotation.z = 0.55;
  armL.rotation.x = -0.2;
  armL.castShadow = true;
  const handL = new THREE.Mesh(handGeom, lightMat);
  handL.position.set(0, -0.25, 0);
  handL.castShadow = true;
  armL.add(handL);
  group.add(armL);
  const armR = new THREE.Mesh(armGeom, bodyMat);
  armR.position.set(0.64, 0.9, 0.02);
  armR.rotation.z = -0.55;
  armR.rotation.x = -0.2;
  armR.castShadow = true;
  const handR = new THREE.Mesh(handGeom, lightMat);
  handR.position.set(0, -0.25, 0);
  handR.castShadow = true;
  armR.add(handR);
  group.add(armR);

  // ── หัวใหญ่กลม ──
  const headGeom = new THREE.SphereGeometry(HEAD_R, 40, 30);
  const head = new THREE.Mesh(headGeom, bodyMat);
  head.position.y = HEAD_Y;
  head.castShadow = true;
  group.add(head);

  // ── หูกลม top-side (หมีน้อย) + หูในสีอ่อน ──
  const earGeom = new THREE.SphereGeometry(0.25, 18, 14);
  const earInnerGeom = new THREE.SphereGeometry(0.13, 14, 10);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeom, bodyMat);
    ear.position.set(0.62 * sx, 2.15, 0.0);
    ear.castShadow = true;
    group.add(ear);
    const earIn = new THREE.Mesh(earInnerGeom, lightMat);
    earIn.position.set(0.62 * sx, 2.14, 0.2);
    earIn.scale.set(1, 1, 0.5);
    group.add(earIn);
  }

  // ── แก้มชมพู 2 ข้าง (ติดหัว หมุนตามตัว) ──
  const cheekMat = new THREE.MeshBasicMaterial({ color: '#fb7185', transparent: true, opacity: 0.55, depthWrite: false, fog: false });
  for (const sx of [-1, 1]) {
    const dir = new THREE.Vector3(0.68 * sx, -0.32, 0.72).normalize();
    const pos = new THREE.Vector3(0, HEAD_Y, 0).addScaledVector(dir, HEAD_R + 0.03);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.115, 20), cheekMat);
    cheek.position.copy(pos);
    cheek.lookAt(pos.clone().add(dir));
    group.add(cheek);
  }

  // ── จุกผมชี้ขึ้น (ahoge) เล็ก ๆ ──
  const ahoge = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.05, 0.28, 8), bodyMat);
  ahoge.position.set(0, 2.52, 0);
  ahoge.rotation.z = 0.25;
  group.add(ahoge);
  const ahogeTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), lightMat);
  ahogeTip.position.set(0.07, 2.65, 0);
  group.add(ahogeTip);

  addPattern(group, pattern, head);

  // หน้าบนผิวหัว (อีโมจิสีเข้มตามสีตัว หรือสีที่เลือก)
  setFaceShell(group, { emoji, tint: faceTint, bodyColor });

  const nameSprite = makeTextSprite(name, { font: 'bold 64px ui-sans-serif, sans-serif', ready: false });
  nameSprite.position.set(0, NAMETAG_Y, 0);
  nameSprite.scale.set(2.2, 0.55, 1);
  group.add(nameSprite);
  u.nametag = nameSprite;
  u.ntBoost = 0; // >0 = ป้ายชื่อขยาย (ลอบบี้)

  const crown = makeCrownSprite();
  crown.position.set(0, CROWN_Y, 0);
  crown.scale.set(1.3, 1.3, 1);
  crown.visible = !!host;
  group.add(crown);

  // refs ส่วนร่างกาย (ใช้แอนิเมชันทุกเฟรม ไม่ต้อง children.find)
  u.legL = legL; u.legR = legR;
  u.footL = footL; u.footR = footR;
  u.body = body; u.armL = armL; u.armR = armR;
  u.head = head;
  u.armLBaseZ = armL.rotation.z;
  u.armRBaseZ = armR.rotation.z;

  stampMaterialBases(group);
  return group;
}

// ── stamp ค่าเดิมของ material ไว้กู้คืนตอนออกจากโหมดวิญญาณ ──
function stampMaterialBases(group) {
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.__castShadow === undefined) o.userData.__castShadow = o.castShadow;
    const m = o.material;
    if (!m || !m.userData || m.userData.__base) return;
    m.userData.__base = {
      color: m.color ? m.color.clone() : null,
      opacity: m.opacity,
      transparent: !!m.transparent,
      depthWrite: m.depthWrite,
    };
  });
}

const GHOST_PALE = new THREE.Color('#dbeafe');

function ensureGhostTail(group) {
  const u = group.userData;
  if (u.ghostTail) return u.ghostTail;
  const tail = new THREE.Group();
  // หางควัน: ก้อนควันกลมเล็กลงเรื่อย ๆ ต่อกันเป็นหาง
  const specs = [
    [0.0, 0.42, 0.0, 0.34, 0.5],
    [0.1, 0.14, 0.03, 0.25, 0.4],
    [-0.09, -0.08, 0.0, 0.18, 0.32],
    [0.07, -0.26, 0.03, 0.12, 0.24],
  ];
  u.ghostWisps = [];
  specs.forEach(([x, y, z, r, op], i) => {
    const mat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: op, depthWrite: false, fog: false });
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    m.position.set(x, y, z);
    tail.add(m);
    u.ghostWisps.push({ mesh: m, baseX: x, baseY: y, phase: i * 1.3, baseOp: op });
  });
  tail.visible = false;
  group.add(tail);
  u.ghostTail = tail;
  return tail;
}

// เปิด/ปิดโหมดวิญญาณ: สีจางลง + ไร้ขา (ซ่อนขา/เท้า) + หางควัน
export function setGhostVisual(group, ghost) {
  const u = group.userData;
  if (u.ghostVisual === ghost) return;
  u.ghostVisual = ghost;
  for (const part of [u.legL, u.legR, u.footL, u.footR]) if (part) part.visible = !ghost;
  group.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (!m || !m.userData || !m.userData.__base) return;
    const b = m.userData.__base;
    if (ghost) {
      if (m.color && b.color) m.color.copy(b.color).lerp(GHOST_PALE, 0.58);
      m.transparent = true;
      m.opacity = b.opacity * 0.62;
      m.depthWrite = false;
      o.castShadow = false;
    } else {
      if (m.color && b.color) m.color.copy(b.color);
      m.transparent = b.transparent;
      m.opacity = b.opacity;
      m.depthWrite = b.depthWrite;
      o.castShadow = !!o.userData.__castShadow;
    }
    m.needsUpdate = true;
  });
  if (u.ghostTail) u.ghostTail.visible = !!ghost;
  if (!ghost) {
    if (u.armL) u.armL.rotation.z = u.armLBaseZ != null ? u.armLBaseZ : 0.55;
    if (u.armR) u.armR.rotation.z = u.armRBaseZ != null ? u.armRBaseZ : -0.55;
    if (u.armL) u.armL.rotation.x = -0.15;
    if (u.armR) u.armR.rotation.x = -0.15;
  }
}

export function setGhost(group, on) {
  const u = group.userData;
  const ghost = !!on;
  if (u.ghost === ghost && u.ghostVisual === ghost) return;
  u.ghost = ghost;
  if (ghost) {
    u.celebrate = false;
    u.ko = false;
    u.dying = null;
    u.hop.y = 0; u.hop.vy = 0; u.landT = 0;
    ensureGhostTail(group);
  }
  setGhostVisual(group, ghost);
  if (u.nametag) rebuildNametag(group, { ready: false, hostCount: null });
}

// rebuild ป้ายชื่อ (ติ๊กถูก / ตัวเลขโฮสต์)
function rebuildNametag(group, { ready, hostCount }) {
  const u = group.userData;
  const old = u.nametag;
  if (!old) return;
  const nd = makeTextSprite((u.ghost ? '👻 ' : '') + u.profile.name, {
    font: 'bold 64px ui-sans-serif, sans-serif',
    ready: !!ready,
    hostCount: hostCount === null || hostCount === undefined ? null : hostCount,
  });
  nd.position.copy(old.position);
  nd.scale.copy(old.scale);
  nd.renderOrder = old.renderOrder || 10;
  const np = old.parent;
  if (old.material && old.material.map) old.material.map.dispose();
  old.material.dispose();
  if (np) { np.remove(old); np.add(nd); }
  u.nametag = nd;
}

// เปลี่ยนแค่ชื่อบนป้ายชื่อ (ไม่สร้างตัวละครใหม่)
export function setCharacterName(group, name) {
  const u = group.userData;
  if (!u || !u.profile) return;
  const next = String(name == null ? '' : name);
  if (u.profile.name === next) return;
  u.profile.name = next;
  if (u.nametag) rebuildNametag(group, { ready: !!u.profile.ready, hostCount: u.hostCount === undefined ? null : u.hostCount });
}

// ติ๊กถูกเขียวในกรอบชื่อ (พร้อม/ไม่พร้อม) — user: ออกจากโซนแล้วติ๊กหาย
export function setReadyBadge(group, ready) {
  const u = group.userData;
  if (u.ghost) ready = false;
  u.profile.ready = !!ready;
  if (u.nametag) rebuildNametag(group, { ready: !!ready, hostCount: u.hostCount || null });
}

// ตัวเลขนับถอยหลังในกรอบชื่อโฮสต์ (3→2→1, null = ซ่อน)
export function setHostCountBadge(group, n) {
  const u = group.userData;
  u.hostCount = n;
  if (u.nametag) rebuildNametag(group, { ready: !!u.profile.ready, hostCount: n });
}

export function setHostCrown(group, on) {
  const crown = group.children.find((ch) => Math.abs(ch.position.y - CROWN_Y) < 0.01 && ch.position.x === 0 && ch.position.z === 0);
  if (crown) crown.visible = on;
  if (group.userData.profile) group.userData.profile.host = on;
}

// ── แอนิเมชัน ──
export function setBaseY(group, y) {
  group.userData.baseY = y;
}

// กระโดด — โดดได้เฉพาะตอนยืนพื้น (กันโดดกลางอากาศ)
export function removePattern(group) {
  const u = group.userData;
  if (!u || !u.patternParts) return;
  const head = u.head;
  for (const part of u.patternParts) part.parent?.remove(part);
  if (head) {
    for (let i = head.children.length - 1; i >= 0; i--) {
      const c = head.children[i];
      if (c.userData && c.userData.isPat) head.remove(c);
    }
  }
  u.patternParts = [];
}

export function hopCharacter(group, airFactor = 0) {
  if (group.userData.ghost) return;
  const h = group.userData.hop;
  if (h.y > 0.001 || h.vy !== 0) return;
  h.vy = 7.5;
  group.userData.airFactor = airFactor;
}

export function tickCharacter(group, t, dt) {
  const u = group.userData;
  const w = u.walk || (u.walk = { moving: false, lastX: 0, lastZ: 0, sinT: 0 });
  const dx = group.position.x - w.lastX;
  const dz = group.position.z - w.lastZ;
  const dist = Math.hypot(dx, dz);
  w.moving = dist > 0.001;
  w.lastX = group.position.x;
  w.lastZ = group.position.z;
  if (w.moving) w.sinT += dt * 14;

  // ── ฟิสิกส์กระโดด: gravity จริง + squash/stretch ──
  // apex = vy0²/2g = 7.5²/52 ≈ 1.08 (chibi hop กำลังดี)
  const HOP_H = 1.08;
  const hop = u.hop;
  let sy = 1, sxz = 1;
  if (hop.vy !== 0 || hop.y > 0) {
    hop.vy -= 26 * dt;
    const ny = hop.y + hop.vy * dt;
    if (ny <= 0) {
      if (hop.y > 0) u.landT = 0.18; // วินาทีที่แตะพื้น → squash
      hop.y = 0;
      hop.vy = 0;
    } else {
      hop.y = ny;
    }
  }
  if (hop.y > 0) {
    const k = Math.min(1, hop.y / HOP_H);
    sy = 1 + k * 0.22;                     // ยืดตัวตอนพุ่งขึ้น / apex (stretch)
    sxz = 1 - k * 0.1;
    const af0 = u.airFactor || 0;
    if (af0 !== 0) {
      // บิดน่ารัก: ผอม/อ้วนสลับตามเวลาที่ลอยอยู่
      group.rotation.z += Math.sin(t * 5) * dt * af0 * 0.8;
      group.rotation.x += Math.cos(t * 4.5) * dt * af0 * 0.5;
    }
  }
  if (u.landT > 0) {
    u.landT = Math.max(0, u.landT - dt);
    const q = u.landT / 0.18;              // 1 → 0
    const sq = Math.sin(q * Math.PI) * 0.3; // peak ที่ q=0.5
    sy = 1 - sq;
    sxz = 1 + sq * 0.6;
  }
  group.scale.set(sxz, sy, sxz);
  // ── โดนโจมตี: ยุบตัวสั้น ๆ (hit squash) ──
  if (u.hitT > 0) {
    u.hitT = Math.max(0, u.hitT - dt);
    const hk = Math.sin((u.hitT / 0.26) * Math.PI);
    group.scale.x *= 1 + hk * 0.26;
    group.scale.z *= 1 + hk * 0.26;
    group.scale.y *= 1 - hk * 0.24;
  }

  // ── วิญญาณ (HP หมด): ลอยตัว ไร้ขา แขนชู หางควันไหว มีสีจาง ──
  if (u.ghost) {
    const gp = t * 2.2 + u.phase;
    group.position.y = u.baseY + Math.sin(gp) * 0.16 + 0.1;
    group.rotation.z += (Math.sin(t * 1.5 + u.phase) * 0.07 - group.rotation.z) * Math.min(1, dt * 6);
    group.rotation.x *= 0.9;
    if (u.nametag) {
      const b = (u.ntBoost || 1) * 0.6;
      u.nametag.scale.set(3.2 * b, 0.8 * b, 1);
    }
    if (u.armL) { u.armL.rotation.x = -0.7 + Math.sin(gp) * 0.25; u.armL.rotation.z = 0.95 + Math.sin(gp * 0.8) * 0.12; }
    if (u.armR) { u.armR.rotation.x = -0.7 - Math.sin(gp) * 0.25; u.armR.rotation.z = -0.95 - Math.sin(gp * 0.8) * 0.12; }
    if (u.ghostWisps) {
      for (const wsp of u.ghostWisps) {
        const m = wsp.mesh;
        m.position.x = wsp.baseX + Math.sin(t * 3 + wsp.phase) * 0.12;
        m.position.y = wsp.baseY + Math.sin(t * 2.4 + wsp.phase * 1.4) * 0.07;
        const sc = 0.9 + Math.sin(t * 5 + wsp.phase) * 0.18;
        m.scale.set(sc, sc * 1.25, sc);
        m.material.opacity = wsp.baseOp * (0.7 + Math.sin(t * 3.3 + wsp.phase) * 0.3);
      }
    }
    return;
  }

  // ── เบส Y: bob เดิน + หายใจ (เดิน = หายใจเบา) ──
  const breathe = Math.sin(t * 3 + u.phase) * (w.moving ? 0.012 : 0.035);
  // เดิน = เด้งดึ้งเร็ว ๆ (ความถี่ 2× จังหวะก้าว) — เหมือนเจลลี่นิด ๆ
  const stepBob = w.moving ? Math.abs(Math.sin(w.sinT * 2)) * 0.125 : 0;
  const cheer = (u.celebrate && hop.y === 0) ? Math.abs(Math.sin(t * 3.4 + u.phase)) * 0.22 : 0;
  group.position.y = u.baseY + hop.y + breathe + stepBob + cheer;

  // nametag ขยาย/หดตาม ntBoost (กล้องลอบบี้ห่าง = อ่านชื่อชัด)
  if (u.nametag) {
    const b = u.ntBoost || 1;
    u.nametag.scale.set(3.2 * b, 0.8 * b, 1);
  }

  // ── แกว่งแขนขา + โน้มตัว (เหมือนมีน้ำหนัก/ฟิสิกส์) ──
  const { legL, legR, footL, footR, body, armL, armR } = u;
  if (w.moving) {
    const s = Math.sin(w.sinT) * 0.28;
    if (legL) legL.rotation.x = s;
    if (legR) legR.rotation.x = -s;
    if (footL) footL.rotation.x = s * 0.7;
    if (footR) footR.rotation.x = -s * 0.7;
    if (armL) armL.rotation.x = -0.15 - s * 0.65; // แขนสวิงสวนขา
    if (armR) armR.rotation.x = -0.15 + s * 0.65;
    if (body) {
      body.rotation.z = Math.sin(w.sinT * 0.5) * 0.07; // สะโพกส่าย
      body.rotation.x = -0.1;                          // โน้มตัวไปข้างหน้า
    }
  } else {
    const idle = Math.sin(t * 1.6 + u.phase) * 0.03;
    if (legL) legL.rotation.x = 0;
    if (legR) legR.rotation.x = 0;
    if (footL) footL.rotation.x = 0;
    if (footR) footR.rotation.x = 0;
    if (u.celebrate) {
      const wave = Math.sin(t * 6 + u.phase) * 0.3;
      if (armL) armL.rotation.x = -2.35 + wave;
      if (armR) armR.rotation.x = -2.35 - wave;
    } else {
      if (armL) armL.rotation.x = -0.15 + idle; // แขนแกว่งเบา ๆ ตอนยืน
      if (armR) armR.rotation.x = -0.15 - idle;
    }
    if (body) { body.rotation.z = 0; body.rotation.x = 0; }
  }
}

import * as THREE from 'three';
import { drawEmojiCanvasTinted } from './emoji-render.js';
import { MODES } from '../config/presets.js';

// ── ฉาก: แท่นสร้างตัวละคร + เวที + ลอบบี้ (โทนสี Kahoot ม่วง/เหลือง) ──

export const PODS = Array.from({ length: 10 }, (_, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  return { x: (col - 0.5) * 4.3, z: (row - 2) * 3.3, i };
});

// ── สนามแข่งแนวตั้ง (portrait): กว้าง 10.4 ลึก 17.6 วางกลางลานม่วง 16×26 ──
export const ARENA = { w: 10.4, d: 17.6, gw: 16, gd: 26 };

// ── บอส 3D ของโหมด Fight Boss: "จอมมารทะเล | Kraken King" — ธีมทะเลเขตร้อนเดียวกับ lobby ──
// สี: ตัวเขียวทะเลเข้ม #0f7f8c, ครีบ/หนวดปะการัง #ff6255, ท้องครีม, มงกุฎทอง, หนวดดูดสีครีม
export const BOSS_POS = { x: 0, y: 2.4, z: -10.6 };
// โซนหลบฝั่งซ้ายของโหมด Fight Boss — สี่เหลี่ยมผืนผ้าแนวกว้าง 5.3 × 3.7 (ขยับซ้าย-ขวาได้เยอะ หลบเลเซอร์/ระเบิด/กระสุน/คลื่นได้สบาย)
// ใช้ร่วมกับ BOSS_TUNE (ขอบเขตการเคลื่อนที่) และแผ่นพื้นโซนในฉาก 3D
export const BOSS_ZONE = { x0: -4.85, x1: 0.45, z0: -6.85, z1: -3.15 };
// แท่นไม้ฝั่งขวา (ทีมโจมตี) ของโหมด Fight Boss — กระดานไม้เล็กสำหรับยืนทำภารกิจ (ไม่ให้ลอยน้ำตอนตัดดาดฟ้าหลักออก)
export const BOSS_ATTACK_BOARD = { x0: 1.5, x1: 4.4, z0: -6.9, z1: -0.9 };
function buildBoss() {
  const g = new THREE.Group();
  g.name = 'boss';
  g.position.set(BOSS_POS.x, BOSS_POS.y, BOSS_POS.z);

  const skin = new THREE.MeshStandardMaterial({ color: '#0f7f8c', roughness: 0.5 });
  const skinD = new THREE.MeshStandardMaterial({ color: '#0a5a68', roughness: 0.55 });
  const skinL = new THREE.MeshStandardMaterial({ color: '#1fa9b3', roughness: 0.48 });
  const coral = new THREE.MeshStandardMaterial({ color: '#ff6255', roughness: 0.5 });
  const coralD = new THREE.MeshStandardMaterial({ color: '#d9433a', roughness: 0.55 });
  const cream = new THREE.MeshStandardMaterial({ color: '#fde9c0', roughness: 0.6 });
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a2b', roughness: 0.8 });
  const woodD = new THREE.MeshStandardMaterial({ color: '#5f3a1a', roughness: 0.85 });
  const gold = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3, metalness: 0.45, emissive: '#f59e0b', emissiveIntensity: 0.25 });
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: '#0b2530', roughness: 0.5 });

  // ── หัว/ลำตัว: โดมทะเล + หน้าท้องครีม ──
  const body = new THREE.Mesh(new THREE.SphereGeometry(2.05, 36, 26), skin);
  body.scale.set(1.12, 1.05, 0.94); body.castShadow = true; body.receiveShadow = true; g.add(body);
  // ครีบหลังสีปะการัง 3 อัน
  for (const [fx, fy, fs, rz] of [[0, 2.05, 1.0, 0], [-0.72, 1.82, 0.8, 0.38], [0.72, 1.82, 0.8, -0.38]]) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.36 * fs, 0.98 * fs, 4), coralD);
    fin.position.set(fx, fy, -1.15 + Math.abs(fx) * 0.35);
    fin.rotation.z = rz; fin.scale.z = 0.42; fin.castShadow = true; g.add(fin);
  }
  // ตุ่ม/เกล็ดนูนบนหัว (skinL)
  for (const [sx, sy, sz, r] of [[-1.45, 0.85, 0.35, 0.22], [1.4, 0.98, 0.22, 0.19], [-0.85, 1.62, -0.28, 0.24], [0.9, 1.68, -0.34, 0.2], [1.68, 0.22, 0.25, 0.17], [-1.7, 0.18, 0.22, 0.16]]) {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), skinL);
    bump.position.set(sx, sy, sz); g.add(bump);
  }
  // หน้าอก/ท้องครีม
  const belly = new THREE.Mesh(new THREE.SphereGeometry(1.52, 28, 20), cream);
  belly.scale.set(1.03, 0.84, 0.46); belly.position.set(0, -0.52, 1.52); g.add(belly);

  // ── หน้ากากทิกิไม้บนหน้าผาก (ลายเดียวกับซุ้ม/โทเท็ม) ──
  const mask = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.5, 0.24), wood);
  mask.position.set(0, 1.18, 1.68); mask.rotation.x = -0.14; mask.castShadow = true; g.add(mask);
  const maskEdge = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.1, 0.28), gold);
  maskEdge.position.set(0, 1.44, 1.66); maskEdge.rotation.x = -0.14; g.add(maskEdge);
  for (let k = -2; k <= 2; k++) {
    const stud = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 4), k % 2 ? coral : gold);
    stud.position.set(k * 0.44, 1.16, 1.83); stud.rotation.x = Math.PI / 2; stud.rotation.y = Math.PI / 4; g.add(stud);
  }

  // ── ตา + คิ้วโกรธ + เขี้ยว/เขาโค้ง ──
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 16), white);
    eye.scale.set(1, 1.1, 0.5); eye.position.set(sx * 0.82, 0.3, 1.76); g.add(eye);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: '#ffb703', emissive: '#ff8a00', emissiveIntensity: 0.5, roughness: 0.3 }));
    iris.scale.set(1, 1, 0.5); iris.position.set(sx * 0.78, 0.26, 2.02); g.add(iris);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), dark);
    pupil.position.set(sx * 0.76, 0.24, 2.15); g.add(pupil);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }));
    glint.position.set(sx * 0.69, 0.37, 2.24); g.add(glint);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.24, 0.2), coral);
    brow.position.set(sx * 0.82, 0.96, 1.96); brow.rotation.z = sx * 0.36; brow.rotation.x = -0.16; g.add(brow);
    // เขาโค้งแบบงาช้างทะเล
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.15, 12), cream);
    horn.position.set(sx * 1.42, 1.72, 0.18); horn.rotation.z = -sx * 0.52; horn.castShadow = true; g.add(horn);
    // ปุ่มหนวด/กระพุ้งแก้ม
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 12), skinD);
    cheek.scale.set(1, 0.8, 0.7); cheek.position.set(sx * 1.62, -0.25, 1.05); g.add(cheek);
  }
  // ปากกว้าง + เขี้ยว
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.82, 22, 14), dark);
  mouth.scale.set(1.28, 0.5, 0.34); mouth.position.set(0, -0.46, 1.86); g.add(mouth);
  for (const sx of [-1, 1]) {
    const fangT = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.46, 8), white);
    fangT.position.set(sx * 0.5, -0.3, 2.04); fangT.rotation.x = Math.PI; g.add(fangT);
    const fangB = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), white);
    fangB.position.set(sx * 0.86, -0.58, 1.99); g.add(fangB);
  }
  // ลิ้น/ในปากสีปะการัง
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), coralD);
  tongue.scale.set(1.15, 0.35, 0.3); tongue.position.set(0, -0.68, 1.92); g.add(tongue);

  // ── มงกุฎทอง + อัญมณีทะเล (เทอร์ควอยซ์/ปะการัง) ──
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.58, 0.46, 10), gold);
  crown.position.set(0, 2.46, 0.16); crown.rotation.y = Math.PI / 10; crown.castShadow = true; g.add(crown);
  for (let k = 0; k < 10; k++) {
    const ang = (k / 10) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 6), gold);
    spike.position.set(Math.sin(ang) * 0.66, 2.86, 0.16 + Math.cos(ang) * 0.66); g.add(spike);
  }
  const gemT = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), new THREE.MeshStandardMaterial({ color: '#2dd4bf', emissive: '#14b8a6', emissiveIntensity: 0.7, roughness: 0.25 }));
  gemT.position.set(0, 2.46, 0.89); g.add(gemT);
  for (const sx of [-1, 1]) {
    const gemC = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshStandardMaterial({ color: '#ff6255', emissive: '#ff3b30', emissiveIntensity: 0.6, roughness: 0.3 }));
    gemC.position.set(sx * 0.5, 2.6, 0.72); g.add(gemC);
  }

  // ── หนวดยักษ์ 6 เส้น (ปะการัง + ตุ่มดูดครีม) ขยับเบา ๆ ใน updateBoss ──
  const tentacles = [];
  const addTentacle = (bx, by, bz, ctrl, radius, phase, mat) => {
    const base = new THREE.Vector3(bx, by, bz);
    const grp = new THREE.Group();
    grp.position.copy(base);
    const curve = new THREE.CatmullRomCurve3(ctrl.map((p) => new THREE.Vector3(p[0], p[1], p[2]).sub(base)));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, radius, 9, false), mat);
    tube.castShadow = true; grp.add(tube);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.92, 12, 10), mat);
    tip.position.copy(curve.getPoint(1)); grp.add(tip);
    for (const k of [0.4, 0.62, 0.84]) {
      const pt = curve.getPoint(k);
      const s1 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.36, 8, 6), cream);
      s1.position.copy(pt); s1.position.z += radius * 0.8; s1.position.y += radius * 0.12; grp.add(s1);
      if (k < 0.7) {
        const s2 = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.3, 8, 6), cream);
        s2.position.copy(pt); s2.position.z += radius * 0.62; s2.position.x += (bx < 0 ? -1 : 1) * radius * 0.55; grp.add(s2);
      }
    }
    grp.userData = { phase };
    g.add(grp); tentacles.push(grp);
  };
  // ซ้าย/ขวา: กางออกแล้วม้วนชูขึ้น (คล้ายมงกุฎหนวด)
  addTentacle(-1.1, -1.0, 0.8, [[-1.1, -1.0, 0.8], [-2.2, -1.55, 1.25], [-2.95, -1.05, 1.45], [-3.02, 0.1, 1.35], [-2.5, 0.72, 1.15]], 0.33, 0.0, coral);
  addTentacle(1.1, -1.0, 0.8, [[1.1, -1.0, 0.8], [2.2, -1.55, 1.25], [2.95, -1.05, 1.45], [3.02, 0.1, 1.35], [2.5, 0.72, 1.15]], 0.33, 1.3, coral);
  // หน้า: ชี้เข้าหาผู้เล่นแล้วม้วนงอ
  addTentacle(-0.95, -1.25, 1.35, [[-0.95, -1.25, 1.35], [-1.5, -1.85, 2.0], [-1.92, -1.3, 2.35], [-1.62, -0.62, 2.5], [-1.18, -0.5, 2.5]], 0.3, 2.4, coralD);
  addTentacle(0.95, -1.25, 1.35, [[0.95, -1.25, 1.35], [1.5, -1.85, 2.0], [1.92, -1.3, 2.35], [1.62, -0.62, 2.5], [1.18, -0.5, 2.5]], 0.3, 3.5, coralD);
  // ข้างลำตัวล่าง: ม้วนรับโขดหิน
  addTentacle(-1.65, -1.35, 0.15, [[-1.65, -1.35, 0.15], [-2.5, -1.7, 0.25], [-3.05, -1.35, 0.3], [-3.0, -0.75, 0.28], [-2.65, -0.5, 0.25]], 0.28, 4.6, coral);
  addTentacle(1.65, -1.35, 0.15, [[1.65, -1.35, 0.15], [2.5, -1.7, 0.25], [3.05, -1.35, 0.3], [3.0, -0.75, 0.28], [2.65, -0.5, 0.25]], 0.28, 5.7, coral);

  const tag = makeTextSprite('👹 จอมมารทะเล', { color: '#ffe27a', bg: 'rgba(8,47,73,0.9)', font: 'bold 52px ui-sans-serif, sans-serif' });
  tag.position.set(0, 4.02, 0.4); tag.scale.set(5.4, 1.05, 1); g.add(tag);
  g.userData.tentacles = tentacles;
  g.visible = false;
  return g;
}

// ── [boss] ฉากประชันจอมมารทะเล: โขดหินกลาง lagoon + โทเท็มทิกิ 2 ข้าง + คบเพลิง + โฟมคลื่น + ธงตุงตุง (โชว์เฉพาะโหมด Fight Boss) ──
function buildBossStage() {
  const g = new THREE.Group();
  g.name = 'bossStage';

  // โขดหินภูเขาไฟกลางทะเลด้านหลังบอส
  const rockMats = [
    new THREE.MeshStandardMaterial({ color: '#3c4f5c', roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: '#4b6472', roughness: 0.95 }),
    new THREE.MeshStandardMaterial({ color: '#2c7a5c', roughness: 0.9 }),
  ];
  const rockDefs = [
    [0, 0.1, -13.8, 3.2, 2.5, 1.8, 0], [-2.8, -0.35, -13.6, 1.7, 1.35, 1.2, 1], [2.9, -0.4, -13.5, 1.9, 1.45, 1.3, 1],
    [-1.25, 1.55, -14.3, 1.5, 1.45, 1.05, 1], [1.4, 1.75, -14.1, 1.65, 1.55, 1.1, 1],
    [3.7, 0.15, -13.8, 1.05, 0.95, 0.85, 2], [-3.6, 0.1, -13.9, 1.0, 0.9, 0.85, 2],
  ];
  for (const [x, y, z, sx, sy, sz, m] of rockDefs) {
    const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), rockMats[m]);
    rock.position.set(x, y, z); rock.scale.set(sx, sy, sz); rock.rotation.y = x * 0.7;
    rock.castShadow = true; rock.receiveShadow = true; g.add(rock);
  }
  // พืชเขียวบนยอดโขดหิน (กลม ๆ แบบ lobby)
  for (const [x, y, z, r] of [[-1.1, 2.9, -14.2, 0.72], [1.25, 3.2, -14.0, 0.82], [0.1, 2.55, -13.9, 0.6], [3.65, 0.95, -13.8, 0.5], [-3.55, 0.9, -13.9, 0.46]]) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), new THREE.MeshStandardMaterial({ color: '#22a25a', roughness: 0.85 }));
    bush.scale.y = 0.72; bush.position.set(x, y, z); bush.castShadow = true; g.add(bush);
  }
  // โฟมคลื่นล้อมโขดหิน (เด้ง/จางผ่าน isShoreFoam)
  for (const [rx, rz, op, ph, y] of [[5.4, 2.2, 0.9, 0.4, 0.05], [6.3, 3.0, 0.48, 1.9, 0.03]]) {
    const foam = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 60), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: op, depthWrite: false }));
    foam.rotation.x = Math.PI / 2; foam.position.set(0, y, -13.7); foam.scale.set(rx, rz, 1);
    foam.userData = { isShoreFoam: true, amp: 0.02, phase: ph, baseOpacity: op };
    g.add(foam);
  }

  // เสาโทเท็มทิกิ 2 ข้าง (ซ้าย/ขวาของบอส)
  const woodA = new THREE.MeshStandardMaterial({ color: '#a2703f', roughness: 0.8 });
  const woodB = new THREE.MeshStandardMaterial({ color: '#7a4f2a', roughness: 0.85 });
  const faceM = new THREE.MeshStandardMaterial({ color: '#f4c26b', roughness: 0.7 });
  const inkM = new THREE.MeshStandardMaterial({ color: '#2a1608', roughness: 0.8 });
  const coralM = new THREE.MeshStandardMaterial({ color: '#ff6255', roughness: 0.6 });
  const tealM = new THREE.MeshStandardMaterial({ color: '#2dd4bf', roughness: 0.6 });
  const thatchM = new THREE.MeshStandardMaterial({ color: '#e3b660', roughness: 0.85 });
  const addTotem = (x, z, s = 1) => {
    const t = new THREE.Group();
    const n = 3;
    for (let i = 0; i < n; i++) {
      const y = 0.55 + i * 1.05;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.95, 10), i % 2 ? woodB : woodA);
      seg.position.y = y; seg.castShadow = true; t.add(seg);
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.64, 0.16), faceM);
      mask.position.set(0, y + 0.02, 0.43); t.add(mask);
      for (const ex of [-0.16, 0.16]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.05), inkM);
        eye.position.set(ex, y + 0.1, 0.52); t.add(eye);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.05), coralM);
        brow.position.set(ex, y + 0.22, 0.52); brow.rotation.z = ex > 0 ? -0.35 : 0.35; t.add(brow);
      }
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 4), coralM);
      nose.position.set(0, y - 0.02, 0.55); nose.rotation.x = Math.PI / 2; t.add(nose);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.05), inkM);
      mouth.position.set(0, y - 0.2, 0.52); t.add(mouth);
      for (const tx of [-0.11, 0.11]) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.05), tealM);
        tooth.position.set(tx, y - 0.19, 0.53); t.add(tooth);
      }
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.66, 8), thatchM);
    cap.position.y = 0.55 + n * 1.05 + 0.16; cap.rotation.y = Math.PI / 8; cap.castShadow = true; t.add(cap);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.35, metalness: 0.4, emissive: '#f59e0b', emissiveIntensity: 0.3 }));
    knob.position.y = 0.55 + n * 1.05 + 0.56; t.add(knob);
    t.position.set(x, 0, z); t.scale.setScalar(s);
    g.add(t);
  };
  addTotem(-3.85, -11.4, 0.86);
  addTotem(3.85, -11.4, 0.86);

  // คบเพลิงทิกิ 4 ต้น (เด่น 2 ต้นริมทาง + 2 ต้นกลาง) — ใช้ addTikiTorch ที่มี flame/halo เด้งอยู่แล้ว
  addTikiTorch(g, -4.35, -9.5, 3.0);
  addTikiTorch(g, 4.35, -9.5, 3.0);
  addTikiTorch(g, -3.1, -10.4, 2.5);
  addTikiTorch(g, 3.1, -10.4, 2.5);

  // ธงตุงตุงสองข้าง (ไม่บังบอสตรงกลาง): จากยอดคบเพลิงนอก → ยอดโทเท็ม
  addBunting(g, -4.35, 3.48, -9.5, -3.82, 3.82, -11.4, 0.5, 6);
  addBunting(g, 4.35, 3.48, -9.5, 3.82, 3.82, -11.4, 0.5, 6);

  // ทุ่นไฟลอยน้ำสองข้างทางเข้า
  for (const bx of [-6.0, 6.0]) {
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.15, 8, 18), new THREE.MeshStandardMaterial({ color: '#ff5a5f', roughness: 0.5 }));
    buoy.position.set(bx, 0.08, -8.4); buoy.rotation.x = Math.PI / 2; g.add(buoy);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.14, 12), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
    inner.position.set(bx, 0.07, -8.4); g.add(inner);
  }

  // ── พื้นที่เล่นโหมดบอส: กระดานไม้โซนหลบ (ตัดขนาด = พื้นที่หลบ) + แท่นไม้ทีมโจมตี + คลื่นยักษ์ + จุดเตือนบนพื้น ──
  g.add(buildBossZone());
  g.add(buildBossAttackDeck());
  g.add(buildBossWave());
  g.add(buildBossMarks());
  // โฟมคลื่นล้อมกระดานทั้งสอง (โทนเดียวกับโฟมรอบดาดฟ้าหลัก)
  for (const b of [BOSS_ZONE, BOSS_ATTACK_BOARD]) {
    const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, w = b.x1 - b.x0, d = b.z1 - b.z0;
    for (const [pad, ow, op, col, y, ph] of [[0.28, 0.7, 0.9, '#ffffff', 0.006, 0.2], [0.6, 1.3, 0.5, '#e6fbff', 0.002, 1.6]]) {
      const f = foamCollarMesh(w + pad, d + pad, w + ow, d + ow, y, col, op, 0.008, ph);
      f.position.set(cx, y, cz);
      g.add(f);
    }
  }

  g.visible = false;
  return g;
}

// ── [boss] คลื่นยักษ์: กำแพงคลื่นม้วนตัว (Extrude ตามแนว x) — parts.scale.x = ความกว้างโซน ──
// profile 2D: x = ไปข้างหน้า (+z เข้าหาผู้เล่น), y = ความสูง (ยอด ~1.58)
function buildBossWave() {
  const g = new THREE.Group(); g.name = 'bossWave';
  const parts = new THREE.Group(); parts.name = 'parts'; g.add(parts);
  const water = new THREE.MeshStandardMaterial({ color: '#0ea5c6', roughness: 0.28, metalness: 0.05, transparent: true, opacity: 0.95, emissive: '#0b6f86', emissiveIntensity: 0.55, side: THREE.DoubleSide });
  const waterL = new THREE.MeshStandardMaterial({ color: '#7fe3f0', roughness: 0.22, transparent: true, opacity: 0.95, emissive: '#22d3ee', emissiveIntensity: 0.42, side: THREE.DoubleSide });
  const foam = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.4 });

  const extrudeX = (shape, mat) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 10 });
    geo.translate(0, 0, -0.5);
    geo.rotateY(-Math.PI / 2);   // local z → world x (ช่วง -0.5..0.5), local x → world z
    return new THREE.Mesh(geo, mat);
  };

  // ลำคลื่นหลักม้วนหัวมาข้างหน้า (C-shape คว่ำ)
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-0.8, 0);
  bodyShape.lineTo(-0.78, 0.45);
  bodyShape.lineTo(-0.62, 0.95);
  bodyShape.lineTo(-0.3, 1.32);
  bodyShape.lineTo(0.15, 1.5);
  bodyShape.lineTo(0.58, 1.44);
  bodyShape.lineTo(0.86, 1.12);
  bodyShape.quadraticCurveTo(0.62, 1.02, 0.38, 0.98);
  bodyShape.quadraticCurveTo(0.22, 0.62, 0.42, 0.3);
  bodyShape.lineTo(0.68, 0);
  bodyShape.closePath();
  parts.add(extrudeX(bodyShape, water));

  // ครีบยอดคลื่นสีอ่อน (ทับหัวคลื่นให้เห็นการม้วนชัดขึ้น)
  const crestShape = new THREE.Shape();
  crestShape.moveTo(-0.34, 1.27);
  crestShape.lineTo(0.14, 1.55);
  crestShape.lineTo(0.58, 1.49);
  crestShape.lineTo(0.93, 1.12);
  crestShape.lineTo(0.7, 1.07);
  crestShape.quadraticCurveTo(0.5, 1.34, 0.1, 1.42);
  crestShape.lineTo(-0.2, 1.22);
  crestShape.closePath();
  parts.add(extrudeX(crestShape, waterL));

  // แถบฟองน้ำยาวตลอดแนวคลื่น (ท่อกลมตามแกน x ยาว 1 หน่วย — สเกล x ตามความกว้างได้โดยหน้าตัดไม่เพี้ยน)
  const foamTube = (y, z, r) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.5, y, z), new THREE.Vector3(-0.15, y + 0.02, z), new THREE.Vector3(0.15, y + 0.02, z), new THREE.Vector3(0.5, y, z),
    ]);
    const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, r, 8, false), foam);
    parts.add(t); return t;
  };
  foamTube(1.555, 0.22, 0.12);    // ปากคลื่น
  foamTube(1.47, 0.62, 0.085);    // ริมปากคลื่นด้านหน้า
  foamTube(0.995, 0.45, 0.09);    // ใต้โพรงคลื่น
  foamTube(0.14, 0.7, 0.1);       // ฐานคลื่นด้านหน้า

  // ผืนฟองน้ำกระจายด้านหน้าคลื่น (ระนาบเรียบ ยาว 1 กว้าง 1.2)
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.2), new THREE.MeshBasicMaterial({ color: '#dff8ff', transparent: true, opacity: 0.32, depthWrite: false }));
  wake.rotation.x = -Math.PI / 2; wake.position.set(0, 0.012, 0.2); parts.add(wake);

  // ฟองน้ำหัว/ท้ายคลื่น (ไม่ยืดตามความกว้าง — App วางตำแหน่ง x = frac * w)
  const blobs = [];
  const blobDefs = [
    [-0.5, 1.5, 0.3, 0.22], [-0.5, 1.12, 0.55, 0.17], [-0.5, 0.55, 0.42, 0.2], [-0.5, 0.16, 0.65, 0.16],
    [0.5, 1.5, 0.3, 0.22], [0.5, 1.12, 0.55, 0.17], [0.5, 0.55, 0.42, 0.2], [0.5, 0.16, 0.65, 0.16],
  ];
  for (const [frac, by, bz, br] of blobDefs) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), foam);
    b.position.set(frac, by, bz); b.userData.frac = frac; g.add(b); blobs.push(b);
  }
  g.visible = false;
  g.userData = { parts, blobs };
  return g;
}

// ── [boss] จุดเตือนการโจมตีบนพื้นเวที: เลเซอร์ / วงระเบิด / วงกระสุน (salvo 3 นัด) ──
function buildBossMarks() {
  const g = new THREE.Group(); g.name = 'bossMarks';
  // แถบเลเซอร์กว้าง 0.9 ตรงกับ hitbox (half-width 0.45)
  const laser = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.9), new THREE.MeshBasicMaterial({ color: '#ff2f2a', transparent: true, opacity: 0.62, depthWrite: false }));
  laser.name = 'bossLaser'; laser.rotation.x = -Math.PI / 2; laser.position.y = 0.04; laser.visible = false; g.add(laser);
  const bombFill = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshBasicMaterial({ color: '#ff7a2f', transparent: true, opacity: 0.32, depthWrite: false }));
  bombFill.name = 'bossBombFill'; bombFill.rotation.x = -Math.PI / 2; bombFill.position.y = 0.038; bombFill.visible = false; g.add(bombFill);
  const bomb = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 8, 40), new THREE.MeshBasicMaterial({ color: '#ff5a1f', transparent: true, opacity: 1, depthWrite: false }));
  bomb.name = 'bossBomb'; bomb.rotation.x = -Math.PI / 2; bomb.position.y = 0.05; bomb.visible = false; g.add(bomb);
  // วงกระสุนหลายนัด (สเกลทั้งกลุ่มตามรัศมีจริง — App วางตำแหน่ง x,z ตาม pat.shots)
  const bulletsG = new THREE.Group(); bulletsG.name = 'bossBullets'; g.add(bulletsG);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group(); b.name = 'bossBullet' + (i + 1); b.visible = false; bulletsG.add(b);
    const fill = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ color: '#ffb703', transparent: true, opacity: 0.28, depthWrite: false }));
    fill.rotation.x = -Math.PI / 2; fill.position.y = 0.034; b.add(fill);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.085, 8, 36), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 1, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05; b.add(ring);
    b.userData = { fill, ring };
  }
  g.visible = false;
  return g;
}

// ── [boss] แผ่นกระดานไม้ plank (โซนหลบ + แท่นทีมโจมตี): ยกขอบ + ลายไม้ต่อเนื่องกับดาดฟ้าหลัก + กรอบไม้เข้ม + เส้นสี + หมุดมุม ──
function plankBoard({ name, x0, x1, z0, z1, line = '#ffd23f', posts = false, topColor = '#f6d9a6' }) {
  const g = new THREE.Group(); g.name = name;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const w = x1 - x0, d = z1 - z0;
  // ลาย plank ต่อกับดาดฟ้าหลัก (stageTop ใช้ plankTexture repeat 5×3 บนผืน ARENA.w×ARENA.d)
  const tex = plankTexture();
  tex.repeat.set((w * 5) / ARENA.w, (d * 3) / ARENA.d);
  tex.offset.set(((x0 + ARENA.w / 2) / ARENA.w) * 5, 1.5 - (3 * z1) / ARENA.d);
  const TH = 0.032;   // ความหนากระดาน (ยกขอบขึ้นเล็กน้อย เห็นเป็นแผ่นไม้จริง)
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(w, TH, d),
    new THREE.MeshStandardMaterial({ color: '#985f30', roughness: 0.78 })
  );
  slab.position.set(cx, TH / 2, cz); slab.receiveShadow = true; slab.castShadow = true; g.add(slab);
  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.82, map: tex })
  );
  top.rotation.x = -Math.PI / 2; top.position.set(cx, TH + 0.004, cz); top.receiveShadow = true; g.add(top);
  // กรอบไม้เข้มรอบกระดาน 4 ด้าน
  const rimMat = new THREE.MeshStandardMaterial({ color: '#6f4520', roughness: 0.8 });
  const rimW = 0.12, rimH = 0.06, rimY = TH + 0.018;
  const rimDefs = [
    [w + rimW * 2, rimW, cx, z0 - rimW / 2], [w + rimW * 2, rimW, cx, z1 + rimW / 2],
    [rimW, d, x0 - rimW / 2, cz], [rimW, d, x1 + rimW / 2, cz],
  ];
  for (const [rw, rd, rx, rz] of rimDefs) {
    const rim = new THREE.Mesh(new THREE.BoxGeometry(rw, rimH, rd), rimMat);
    rim.position.set(rx, rimY, rz); rim.castShadow = true; g.add(rim);
  }
  // เส้นสีบางในกรอบ (อ่านขอบเขตชัด)
  const lineMat = new THREE.MeshBasicMaterial({ color: line, transparent: true, opacity: 0.95, depthWrite: false });
  const li = 0.075, lw = 0.055, yL = TH + 0.011;
  const lineDefs = [
    [w - li * 2, lw, cx, z0 + li], [w - li * 2, lw, cx, z1 - li],
    [lw, d - li * 2, x0 + li, cz], [lw, d - li * 2, x1 - li, cz],
  ];
  for (const [a, b, lx, lz] of lineDefs) {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(a, b), lineMat);
    ln.rotation.x = -Math.PI / 2; ln.position.set(lx, yL, lz); g.add(ln);
  }
  if (posts) {
    const pinMat = new THREE.MeshStandardMaterial({ color: '#ffd600', emissive: '#f59e0b', emissiveIntensity: 0.55, roughness: 0.4 });
    for (const px of [x0, x1]) for (const pz of [z0, z1]) {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 0.2, 10), pinMat);
      pin.position.set(px, rimY + 0.09, pz); pin.castShadow = true; g.add(pin);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), pinMat);
      cap.position.set(px, rimY + 0.22, pz); g.add(cap);
    }
  }
  return g;
}
// โซนหลบฝั่งซ้าย — กระดานไม้ตัดขนาด = BOSS_ZONE พอดี (กว้าง 5.3 × ลึก 3.7) + หมุดมุม 4 จุด
function buildBossZone() {
  return plankBoard({ name: 'bossZone', ...BOSS_ZONE, line: '#ffd23f', posts: true });
}
// แท่นยืนทีมโจมตีฝั่งขวา — กระดานไม้ plank โทนเดียวกัน เส้นสีส้มปะการัง
function buildBossAttackDeck() {
  return plankBoard({ name: 'bossAttackDeck', ...BOSS_ATTACK_BOARD, line: '#ff8a6b', posts: false, topColor: '#f3d5a4' });
}

export function buildArena() {
  const g = new THREE.Group();
  g.name = 'arena';
  const SW = ARENA.w, SD = ARENA.d;
  // กลุ่มดาดฟ้าหลัก (เวทีพิมพ์เร็ว) — โหมด Fight Boss ซ่อนทั้งกลุ่ม แล้วใช้กระดานไม้ที่ตัดขนาด = โซนหลบ + แท่นทีมโจมตีแทน
  const deckG = new THREE.Group();
  deckG.name = 'arenaDeck';
  g.add(deckG);
  g.userData.deck = deckG;

  // ── 1) ทะเลลากูนแบบเดียวกับ lobby: น้ำเทอร์ควอยซ์ + ผิวคลื่นเลื่อนได้ (เร่งใน 10 วิท้าย) ──
  const waterTex = waveTexture();
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  waterTex.repeat.set(8, 9);
  const waterMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: waterTex, roughness: 0.28, metalness: 0.08, emissive: '#000000', emissiveIntensity: 0 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 80), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.02, -24);   // z −64..+16
  water.receiveShadow = true;
  water.name = 'arenaWater';
  g.add(water);
  g.userData.water = { mesh: water, mat: waterMat, tex: waterTex };

  // เส้นคลื่น/ระลอกจาง ๆ ลอยบนผิวน้ำรอบเวที
  const foams = [];
  const foamTex = foamTexture();
  foamTex.wrapS = THREE.RepeatWrapping;
  const streakDefs = [
    [-8.4, -5.2, 3.6, 0.4, 0.2], [8.2, -6.8, 4.2, 0.25, 1.2], [-9.2, 1.8, 4.6, -0.35, 2.4], [9.0, 2.6, 3.8, 0.3, 3.1],
    [-7.8, 8.2, 4.4, 0.5, 4.0], [7.6, 8.8, 4.0, -0.42, 5.2], [-10.4, -9.6, 3.2, 0.15, 0.8], [10.6, -10.2, 3.4, -0.2, 2.0],
  ];
  for (const [fx, fz, len, rot, ph] of streakDefs) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(len, 0.42),
      new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.55, depthWrite: false, color: '#eafcff' })
    );
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rot;
    m.position.set(fx, -0.006, fz);
    m.userData = { baseOpacity: 0.5, opAmp: 0.16, phase: ph, baseX: fx, baseZ: fz };
    g.add(m); foams.push(m);
  }
  g.userData.foams = foams;

  // ตะแกรง diamond จาง ๆ (ลายผิวน้ำ) — ลดความเด่นลงจากเดิม
  const grid = diamondGrid(13, 1.2, '#0e8ba6');
  grid.rotation.x = -Math.PI / 2;
  grid.position.y = -0.008;
  grid.material.opacity = 0.18;
  g.add(grid);

  // ── 2) โฟมวนรอบดาดฟ้า 3 ชั้น (เหมือนขอบเกาะ lobby) ──
  const foamLayers = [
    { iw: SW + 0.42, id: SD + 0.42, ow: SW + 1.25, od: SD + 1.25, y: 0.006, col: '#ffffff', op: 0.92, amp: 0.007, ph: 0.0 },
    { iw: SW + 1.15, id: SD + 1.15, ow: SW + 2.15, od: SD + 2.15, y: 0.002, col: '#e6fbff', op: 0.55, amp: 0.01, ph: 1.4 },
    { iw: SW + 2.0, id: SD + 2.0, ow: SW + 3.2, od: SD + 3.2, y: -0.002, col: '#9be7ff', op: 0.3, amp: 0.013, ph: 2.7 },
  ];
  for (const L of foamLayers) deckG.add(foamCollarMesh(L.iw, L.id, L.ow, L.od, L.y, L.col, L.op, L.amp, L.ph));

  // ── 3) ดาดฟ้าไม้ (เวทีหลัก) ──
  const stage = new THREE.Mesh(
    new THREE.BoxGeometry(SW, 0.34, SD),
    new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.7 })
  );
  stage.position.y = -0.17;
  stage.castShadow = true;
  stage.receiveShadow = true;
  deckG.add(stage);
  const stageTop = new THREE.Mesh(
    new THREE.PlaneGeometry(SW, SD),
    new THREE.MeshStandardMaterial({ color: '#e2c08f', roughness: 0.85, map: plankTexture() })
  );
  stageTop.rotation.x = -Math.PI / 2;
  stageTop.position.y = 0.005;
  stageTop.receiveShadow = true;
  deckG.add(stageTop);

  const edge = new THREE.Mesh(
    new THREE.PlaneGeometry(SW + 0.5, SD + 0.5),
    new THREE.MeshBasicMaterial({ map: edgeRingCanvas(), transparent: true, depthWrite: false })
  );
  edge.rotation.x = -Math.PI / 2;
  edge.position.y = 0.012;
  deckG.add(edge);

  // เส้นทองเรืองแสงสองข้างเวที + เส้นแบ่งกลาง (เน้นความลึกแนวตั้ง)
  const railMat = new THREE.MeshStandardMaterial({ color: '#ffd27a', emissive: '#ffab3d', emissiveIntensity: 0.4, roughness: 0.4, metalness: 0.2 });
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, SD - 0.3), railMat);
    rail.position.set(sx * (SW / 2 - 0.14), 0.04, 0);
    deckG.add(rail);
  }
  const mid = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, SD - 0.8),
    new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.22, depthWrite: false })
  );
  mid.rotation.x = -Math.PI / 2;
  mid.position.set(0, 0.012, 0);
  deckG.add(mid);

  // ── 4) ช่องยืนในดาดฟ้า: วงไม้ฝังขอบทอง + เลขจาง (ซ่อนเมื่อมีคนยืน/แท่นยกทับ) ──
  const pods = [];
  for (const p of PODS) {
    const podG = new THREE.Group();
    podG.position.set(p.x, 0, p.z);
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.02, 36),
      new THREE.MeshStandardMaterial({ color: '#c99a63', roughness: 0.7, transparent: true, opacity: 0.72 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.011;
    disc.receiveShadow = true;
    podG.add(disc);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.045, 6, 40),
      new THREE.MeshBasicMaterial({ color: '#ffe9b8', transparent: true, opacity: 0.6 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.016;
    podG.add(ring);
    const num = makeNumberSprite(p.i + 1);
    num.position.set(0, 0.12, 0.4);
    num.scale.set(0.5, 0.5, 1);
    podG.add(num);
    deckG.add(podG);
    pods.push(podG);
  }
  g.userData.pods = pods;

  // โพเดียมถ้วยรางวัล (ของตกแต่ง — ซ่อนตอนเข้าโหมดแข่ง/ผลรางวัล)
  const podium = new THREE.Group();
  podium.name = 'arenaCup';
  podium.position.set(0, 0, -12.3);
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(3, 0.5, 3),
    new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.35, metalness: 0.2 })
  );
  base.position.y = 0.26;
  base.castShadow = true;
  base.receiveShadow = true;
  podium.add(base);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(1.3, 0.09, 10, 40),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 })
  );
  band.rotation.x = -Math.PI / 2;
  band.position.y = 0.53;
  podium.add(band);
  const cupMat = new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.25, metalness: 0.7 });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.6, 24), cupMat);
  cup.position.y = 1.05;
  cup.castShadow = true;
  podium.add(cup);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.05, 8, 20, Math.PI), cupMat);
  handle.position.set(0.42, 1.02, 0);
  handle.rotation.y = Math.PI / 2;
  podium.add(handle);
  const spot = new THREE.SpotLight('#fde047', 55, 12, 0.55, 0.5);
  spot.position.set(0, 7.5, -12.3);
  spot.target.position.set(0, 0, -12.3);
  podium.add(spot, spot.target);
  g.add(podium);

  // ── 5) ซุ้มทิกิไม้ไผ่ 4 มุม (โชว์): 2 ข้างริมน้ำ + 2 หลังบนเกาะ ──
  addTikiHut(g, -8.3, -1.8, 0.44, 0.8);
  addTikiHut(g, 8.3, -1.8, -0.44, 0.8);
  addTikiHut(g, -6.9, -11.3, -0.2, 0.84);
  addTikiHut(g, 6.9, -11.3, 0.2, 0.84);
  // สะพานไม้สั้นเชื่อมดาดฟ้า → ซุ้มข้าง
  for (const sx of [-1, 1]) {
    const walk = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 0.08, 1.05),
      new THREE.MeshStandardMaterial({ color: '#b98a55', roughness: 0.8 })
    );
    walk.position.set(sx * 6.3, 0.16, -1.8);
    walk.receiveShadow = true;
    deckG.add(walk);
  }

  // ── 6) เกาะไกลหลังเวที (โทนเดียวกับ lobby): ทรายโค้ง + เนินหญ้า + ปาล์มโค้ง + ร่ม/เซิร์ฟบอร์ด/บอล + โฟมขอบเกาะ ──
  const far = new THREE.Group();
  far.name = 'arenaFarShore';
  const farSand = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 16),
    new THREE.MeshStandardMaterial({ color: '#fbe7b4', roughness: 0.9 })
  );
  farSand.scale.set(9.6, 0.62, 2.8);
  farSand.position.set(0, -0.2, -15.4);
  farSand.receiveShadow = true;
  far.add(farSand);
  const farHill = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color: '#1fa855', roughness: 0.85 }));
  farHill.scale.set(2.7, 1.0, 1.35);
  farHill.position.set(3.9, 0.18, -16.1);
  far.add(farHill);
  const farHill2 = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), new THREE.MeshStandardMaterial({ color: '#27b45f', roughness: 0.85 }));
  farHill2.scale.set(1.7, 0.72, 1.05);
  farHill2.position.set(-4.8, 0.08, -16.2);
  far.add(farHill2);
  addPalm(far, -3.1, -14.9, 1.18, 0.16);
  addPalm(far, 2.5, -15.0, 1.05, -0.14);
  addPalm(far, 5.6, -15.4, 1.12, 0.18);
  addPalm(far, -6.6, -15.6, 1.0, -0.16);
  addPalm(far, 0.2, -15.9, 0.92, 0.08);
  addUmbrella(far, -1.0, -14.5, '#ff8fae', 0.9);
  addSurfboard(far, 1.5, -14.45, 0.45, '#2d9cdb', '#fde047');
  addBeachBall(far, -4.0, -14.4);
  for (const [rx, rz, op, col] of [[10.4, 3.3, 0.85, '#ffffff'], [11.4, 3.9, 0.42, '#d9fbff']]) {
    const fr = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.05, 8, 60),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false })
    );
    fr.rotation.x = Math.PI / 2;
    fr.position.set(0, 0.015, -15.0);
    fr.scale.set(rx, rz, 1);
    far.add(fr);
  }
  g.add(far);
  addIsland(g, -13.2, -22.0, 1.7);
  addIsland(g, 14.0, -24.0, 1.5);
  // ธงตุงตุงหลากสีพาดระหว่างต้นปาล์มบนเกาะหลังเวที
  addBunting(g, -6.3, 3.35, -14.8, 6.4, 3.35, -15.0, 0.75, 22);

  // ── 7) ฉากหลังขอบฟ้าแบบ lobby: ท้องฟ้าไล่เฉด + พระอาทิตย์ + เมฆ + เกาะไกล ──
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(170, 62),
    new THREE.MeshBasicMaterial({ map: arenaSkyTexture(), fog: false, depthWrite: false })
  );
  back.name = 'arenaBackdrop';
  back.position.set(0, 7, -64);   // y −24..+38
  back.renderOrder = -5;
  g.add(back);
  addCloud(g, -16, 9.5, -52, 2.6);
  addCloud(g, 14, 10.5, -55, 3.0);
  addCloud(g, -3, 12.0, -58, 2.0);
  addCloud(g, 24, 8.0, -50, 1.9);

  // ทุ่นลอยน้ำตามแนวขอบเวที 4 จุด
  for (const [bx, bz] of [[-6.7, 2.5], [-6.7, 6.2], [6.7, 2.5], [6.7, 6.2]]) {
    const buoy = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.15, 8, 18),
      new THREE.MeshStandardMaterial({ color: '#ff5a5f', roughness: 0.5 })
    );
    buoy.position.set(bx, 0.06, bz);
    buoy.rotation.x = Math.PI / 2;
    g.add(buoy);
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
    );
    inner.position.set(bx, 0.05, bz);
    g.add(inner);
  }

  // ต้นไม้ดอกเล็ก ๆ สองฟากเวที + หลังเวที
  const plantMat = [
    new THREE.MeshStandardMaterial({ color: '#ff8fae', roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.5 }),
  ];
  const positions = [];
  for (let i = 0; i < 10; i++) {
    const z = -8.1 + i * 1.8;
    positions.push([-SW / 2 - 0.5, z], [SW / 2 + 0.5, z]);
  }
  for (const x of [-4.2, -1.4, 1.4, 4.2]) positions.push([x, -SD / 2 - 0.5]);
  positions.forEach(([x, z], i) => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), plantMat[i % 3]);
    s.position.set(x, 0.16, z);
    s.castShadow = true;
    deckG.add(s);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6),
      new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.8 })
    );
    stem.position.set(x, 0.08, z);
    deckG.add(stem);
  });

  // บอสโหมด Fight Boss + ฉากประชันจอมมารทะเล (ซ่อนไว้ก่อน — โชว์เฉพาะโหมด boss)
  g.add(buildBoss());
  g.add(buildBossStage());

  return g;
}
// ── [arena] ผิวน้ำเทอร์ควอยซ์แบบลากูน (tile ได้ + เลื่อน offset ในเกม) ──
function waveTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const bg = x.createLinearGradient(0, 0, 256, 256);
  bg.addColorStop(0, '#2cc6dd'); bg.addColorStop(0.5, '#24b9d3'); bg.addColorStop(1, '#2cc6dd');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++) {
    x.fillStyle = i % 2 ? 'rgba(14,139,166,0.20)' : 'rgba(120,232,240,0.16)';
    x.beginPath();
    x.ellipse((i * 73 + 30) % 256, (i * 97 + 40) % 256, 46, 20, 0.4, 0, Math.PI * 2);
    x.fill();
  }
  // เส้นระลอกคลื่นขาว (คาบครบ 2π ในแนว x → tile ไร้รอยต่อ)
  for (let k = 0; k < 9; k++) {
    const base = 14 + k * 28;
    const amp = 5 + (k % 3) * 2;
    x.strokeStyle = 'rgba(255,255,255,' + (0.15 + (k % 3) * 0.06) + ')';
    x.lineWidth = 2 + (k % 2);
    x.lineCap = 'round';
    x.beginPath();
    for (let px = 0; px <= 256; px += 4) {
      const py = base + Math.sin((px / 256) * Math.PI * 2 * (k % 2 ? 2 : 1) + k * 1.3) * amp;
      if (px === 0) x.moveTo(px, py); else x.lineTo(px, py);
    }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── [arena] จุดมุมโค้งของสี่เหลี่ยมมน (ใช้สร้างโฟมรอบดาดฟ้า) ──
function roundRectPts(w, d, r, seg = 6) {
  const hw = w / 2, hd = d / 2;
  const pts = [];
  const corner = (cx, cz, a0) => {
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cz + Math.sin(a) * r));
    }
  };
  corner(hw - r, hd - r, 0);
  corner(-hw + r, hd - r, Math.PI / 2);
  corner(-hw + r, -hd + r, Math.PI);
  corner(hw - r, -hd + r, Math.PI * 1.5);
  return pts;
}

// ── [arena] วงโฟมวนรอบดาดฟ้า (พอง/จางเป็นจังหวะผ่าน animateLobbyLife.isShoreFoam) ──
function foamCollarMesh(iw, id, ow, od, y, color, opacity, amp, phase) {
  const sh = new THREE.Shape(roundRectPts(ow, od, 1.5));
  sh.holes.push(new THREE.Path(roundRectPts(iw, id, 1.05).reverse()));
  const geo = new THREE.ShapeGeometry(sh, 10);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.renderOrder = 1;
  m.userData = { isShoreFoam: true, baseK: 1, amp, phase, baseOpacity: opacity };
  return m;
}

// ── [arena] ภาพฉากหลังขอบฟ้าแบบ painterly (ท้องฟ้าไล่เฉด + พระอาทิตย์ + เมฆ + เกาะไกล) โทนเดียวกับ skyDome ของ lobby ──
function arenaSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 1024;
  const x = c.getContext('2d');
  const W = 2048, H = 1024, hz = 900;
  const sky = x.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0.0, '#0a55a6');
  sky.addColorStop(0.35, '#0f84d4');
  sky.addColorStop(0.6, '#24aeea');
  sky.addColorStop(0.78, '#5ccdf0');
  sky.addColorStop(0.9, '#bfeef8');
  sky.addColorStop(0.965, '#fff0c2');
  sky.addColorStop(1.0, '#ffde96');
  x.fillStyle = sky; x.fillRect(0, 0, W, hz);
  const sx = 1290, sy = hz - 72;
  let rg = x.createRadialGradient(sx, sy, 6, sx, sy, 240);
  rg.addColorStop(0, 'rgba(255,246,196,0.98)');
  rg.addColorStop(0.14, 'rgba(255,230,150,0.62)');
  rg.addColorStop(0.42, 'rgba(255,210,120,0.18)');
  rg.addColorStop(1, 'rgba(255,210,120,0)');
  x.fillStyle = rg; x.beginPath(); x.arc(sx, sy, 240, 0, Math.PI * 2); x.fill();
  const sunG = x.createRadialGradient(sx - 8, sy - 8, 2, sx, sy, 30);
  sunG.addColorStop(0, '#fffbe6'); sunG.addColorStop(1, '#ffe07a');
  x.fillStyle = sunG; x.beginPath(); x.arc(sx, sy, 28, 0, Math.PI * 2); x.fill();
  const cloud = (cx, cy, s, alpha) => {
    x.save(); x.globalAlpha = alpha;
    x.fillStyle = 'rgba(255,236,196,0.65)';
    [[0, 22, 46], [46, 26, 34], [-48, 26, 34], [86, 20, 24], [-86, 22, 24]].forEach(([dx, dy, r]) => {
      x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); x.fill();
    });
    x.fillStyle = '#ffffff';
    [[0, 0, 50], [46, 6, 38], [-48, 8, 40], [20, -22, 33], [-22, -16, 31], [88, 12, 26], [-86, 14, 24]].forEach(([dx, dy, r]) => {
      x.beginPath(); x.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); x.fill();
    });
    x.restore();
  };
  cloud(735, 798, 1.05, 0.96);
  cloud(950, 770, 0.66, 0.84);
  cloud(1140, 846, 0.78, 0.9);
  cloud(1400, 800, 0.82, 0.9);
  cloud(860, 862, 0.55, 0.92);
  cloud(1020, 874, 0.45, 0.86);
  cloud(1345, 752, 0.42, 0.5);
  cloud(1110, 725, 0.5, 0.55);
  cloud(700, 862, 0.46, 0.88);
  cloud(1270, 868, 0.4, 0.72);
  const sea = x.createLinearGradient(0, hz, 0, H);
  sea.addColorStop(0, '#5fd6ea'); sea.addColorStop(0.22, '#27b2d8'); sea.addColorStop(0.6, '#0f84c6'); sea.addColorStop(1, '#0a5aa8');
  x.fillStyle = sea; x.fillRect(0, hz, W, H - hz);
  const gl = x.createLinearGradient(0, hz, 0, H);
  gl.addColorStop(0, 'rgba(255,238,170,0.75)'); gl.addColorStop(1, 'rgba(255,238,170,0)');
  x.fillStyle = gl; x.beginPath(); x.ellipse(sx, hz + 4, 100, 40, 0, 0, Math.PI * 2); x.fill();
  const isl = (cx, w, h, hasLight) => {
    x.fillStyle = '#1a8a4c';
    x.beginPath(); x.ellipse(cx + w * 0.12, hz - h * 0.55, w * 0.34, h * 0.62, 0, Math.PI, 0); x.fill();
    x.fillStyle = '#22a25a';
    x.beginPath(); x.ellipse(cx - w * 0.16, hz - h * 0.3, w * 0.24, h * 0.42, 0, Math.PI, 0); x.fill();
    x.fillStyle = '#fbe7b0';
    x.beginPath(); x.ellipse(cx, hz, w * 0.5, h * 0.16 + 5, 0, 0, Math.PI * 2); x.fill();
    for (const k of [-0.3, 0.05, 0.34]) {
      const px = cx + w * k, py = hz - h * 0.5;
      x.strokeStyle = '#7a4a22'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, hz - h * 0.15); x.quadraticCurveTo(px + 8, py + 14, px + 14, py); x.stroke();
      x.fillStyle = '#15803d';
      for (let a = 0; a < 5; a++) {
        x.save(); x.translate(px + 14, py); x.rotate(-1.1 + a * 0.55);
        x.beginPath(); x.ellipse(12, 0, 15, 4, 0, 0, Math.PI * 2); x.fill(); x.restore();
      }
    }
    if (hasLight) {
      const lx = cx - w * 0.34;
      x.fillStyle = '#ffffff'; x.fillRect(lx - 7, hz - h * 1.45, 14, h * 1.35);
      x.fillStyle = '#e8a598'; x.fillRect(lx - 7, hz - h * 1.1, 14, 10);
      x.fillStyle = '#ffd27a'; x.beginPath(); x.arc(lx, hz - h * 1.5, 8, 0, Math.PI * 2); x.fill();
    }
  };
  isl(760, 220, 34, false);
  isl(1040, 150, 24, false);
  isl(1400, 200, 30, true);
  const haze = x.createLinearGradient(0, hz - 90, 0, hz + 20);
  haze.addColorStop(0, 'rgba(255,236,190,0)'); haze.addColorStop(0.75, 'rgba(255,232,180,0.32)'); haze.addColorStop(1, 'rgba(255,232,180,0)');
  x.fillStyle = haze; x.fillRect(0, hz - 90, W, 110);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── [arena] ซุ้มทิกิไม้ไผ่ริมน้ำ: แพลตฟอร์ม+ขาตั้ง, เสาไม้ไผ่, หลังคาจาก 2 ชั้น, โคมไฟ, ป้ายไม้ขอบทอง ──
function addTikiHut(parent, x, z, rotY = 0, s = 1) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#a2703f', roughness: 0.75 });
  const woodD = new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.8 });
  const bamboo = new THREE.MeshStandardMaterial({ color: '#c79a5b', roughness: 0.6 });
  const thatch = new THREE.MeshStandardMaterial({ color: '#e3b660', roughness: 0.85 });
  const thatchD = new THREE.MeshStandardMaterial({ color: '#c9923f', roughness: 0.85 });
  const plat = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 2.9), wood);
  plat.position.y = 0.25; plat.castShadow = true; plat.receiveShadow = true; g.add(plat);
  for (const [px, pz] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) {
    const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.0, 8), woodD);
    stilt.position.set(px, -0.25, pz); g.add(stilt);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 2.0, 8), bamboo);
    post.position.set(px, 1.33, pz); post.castShadow = true; g.add(post);
  }
  for (const [px, pz, w, d] of [[0, -1.15, 2.3, 0.08], [-1.15, 0, 0.08, 2.3], [1.15, 0, 0.08, 2.3]]) {
    for (const ry of [0.86, 1.34]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), bamboo);
      rail.position.set(px, ry, pz); g.add(rail);
    }
  }
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.25, 1.05, 8), thatch);
  roof1.position.y = 2.82; roof1.rotation.y = Math.PI / 8; roof1.castShadow = true; g.add(roof1);
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.62, 8), thatchD);
  roof2.position.y = 3.52; roof2.rotation.y = Math.PI / 8; g.add(roof2);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8),
    new THREE.MeshStandardMaterial({ color: '#ffd257', roughness: 0.3, metalness: 0.4, emissive: '#ffb01f', emissiveIntensity: 0.3 }));
  finial.position.y = 3.9; g.add(finial);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffe7a8', fog: false }));
  lamp.position.set(0, 2.18, 0.25); g.add(lamp);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.26, depthWrite: false, fog: false }));
  halo.position.copy(lamp.position); g.add(halo);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.44, 0.08), woodD);
  sign.position.set(0, 2.56, 1.22); g.add(sign);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.26), new THREE.MeshBasicMaterial({ color: '#ffd97a' }));
  face.position.set(0, 2.56, 1.266); g.add(face);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(s);
  parent.add(g);
}

// ── ค่าคงที่ล็อบบี้ ──
export const LOBBY = { w: 24, d: 17 };
// ผัง "อ่าวเสี้ยว + ลาน READY กลางหาด" v7 (START GAME / CUSTOM อยู่บนแผงขวา):
// กลาง = ลานไม้ READY ผืนใหญ่ (team/boss แบ่งซ้าย-ขวาด้วยตาข่ายวอลเลย์บอลกลางลาน) · ด้านหลัง = ท่าเรือ + เรือสปีดโบ๊ท/เรือพาย · ซ้าย/ขวา = ทรายเล่น + พร็อพชายหาด
// กลางล่าง = จุดรวมพล (spawn) · ด้านหลัง = ทะเล/เกาะ/ประภาคารติดขอบฟ้า
export const READY_ZONE = { x: 0, z: 2.5, w: 13.4, d: 7.4 };     // x −6.7..6.7 · z −1.2..6.2 · team/boss: ซ้าย A (แดง) x<0 · ขวา B (น้ำเงิน) x>0
export const READY_CHAMFER = 1.8;                                 // ตัดมุมแปดเหลี่ยม (Tropical Atoll: ลานไม้ขอบมนเข้ากับเกาะ)
export const SPAWN = { x: 0, z: 11.15 };
const LOBBY_Z_MIN = -6.9;
const LOBBY_Z_MAX = 11.5;
const LOBBY_X_LIMIT = 12.0;
// กันเดินทะลุท่าเรือ: กลางอ่าว (|x| ≤ 1.95 = ความกว้าง landing) หยุดที่ z −2.55 แล้วผายออกเป็นตัว V ไปบรรจบแนวน้ำ
const PIER_BLOCK_Z = -3.0;
const PIER_BLOCK_HALF_W = 1.95;
const PIER_FUNNEL_SLOPE = 1.42;

// ช่องเกิดผู้เล่น 12 ช่อง แบบสองแถวโค้ง (รองรับ 10+ คน) — 0 = ผู้เล่นหลัก, 1..10 = ผู้เล่นที่เข้าห้อง, 11 = โฮสต์โหมด host
// ช่องเกิด 12 ช่อง อยู่ "ด้านหลังโซน" (ฝั่งใต้) พ้นระยะเงาของตัวละครที่ทอดขึ้นไปทับโซน:
// แถวหน้า 5 ช่อง (ห่างกัน 1.8) + แถวหลัง 6 ช่อง + ช่องกลางหลังสุดสำหรับโฮสต์/คนที่ 12
const SPAWN_SLOTS = [
  { x: 0, z: 11.15 },                                                // 0 ผู้เล่นหลัก (ยืนบนทรายหน้าลาน ชัดกับคนที่ขึ้นลานแล้ว)
  { x: -1.6, z: 11.12 }, { x: 1.6, z: 11.12 },                       // 1-2 ขนาบซ้าย-ขวา
  { x: -3.15, z: 11.05 }, { x: 3.15, z: 11.05 },                     // 3-4 ปีกนอก
  { x: -0.85, z: 10.62 }, { x: 0.85, z: 10.62 },                     // 5-6 แถวหลังชิดกลาง
  { x: -1.7, z: 10.58 }, { x: 1.7, z: 10.58 },                       // 7-8 แถวหลังปีกใน
  { x: -2.55, z: 10.55 }, { x: 2.55, z: 10.55 },                     // 9-10 แถวหลังปีกนอก
  { x: 0, z: 10.6 },                                                 // 11 โฮสต์โหมด host / คนสุดท้าย (กลางแถวหลัง)
];
export function lobbySpawnSlot(i) {
  const s = SPAWN_SLOTS[((i % SPAWN_SLOTS.length) + SPAWN_SLOTS.length) % SPAWN_SLOTS.length];
  return { x: s.x, z: s.z };
}
// เส้นชายฝั่งอ่าวเสี้ยว: กลางอ่าวถอยลึกไปทางเหนือ (z −5.6) สองปีก(headland) ยื่นเข้ามา (z −3.0 ที่ขอบหาด x ±13)
export function shoreZ(x) {
  const t = Math.max(-1.05, Math.min(1.05, x / 12.5));
  return -5.6 + 2.1 * t * t;
}

export function inReadyZone(p) {
  // ลานไม้แปดเหลี่ยมยืด (ตัดมุมเฉียง c): กรอบนอกยังเป็น READY_ZONE เดิม แต่มุมเฉียงไม่นับว่าอยู่บนลาน
  const dx = Math.abs(p.x - READY_ZONE.x), dz = Math.abs(p.z - READY_ZONE.z);
  const hw = READY_ZONE.w / 2, hd = READY_ZONE.d / 2, c = READY_CHAMFER;
  if (dx > hw || dz > hd) return false;
  if (dx <= hw - c || dz <= hd - c) return true;
  return dx + dz <= hw + hd - c;
}
// ฝั่งของ READY ที่ยืนอยู่ (ตาข่ายกลางลาน x = READY_ZONE.x): 'A' = ฝั่งซ้าย (ทีมแดง/หลบ) · 'B' = ฝั่งขวา (ทีมน้ำเงิน/โจมตี) · null = อยู่นอกลาน
export function readyLaneOf(p) {
  if (!inReadyZone(p)) return null;
  return p.x < READY_ZONE.x ? 'A' : 'B';
}
// ช่องยืนในเลนทีม (2 คอลัมน์ × 5 แถวต่อฝั่ง = 10 ที่/ทีม) — ใช้กับผู้เล่นที่ถูกจัดทีมจากแผง CUSTOM
export function readyLaneSpot(lane = 'A', k = 0) {
  const col = ((k % 2) + 2) % 2, row = Math.floor(Math.max(0, k) / 2) % 5;
  const dir = lane === 'B' ? 1 : -1;
  const cx = READY_ZONE.x + dir * (READY_ZONE.w / 4 + 0.15);
  return { x: cx + dir * (col - 0.5) * 1.85, z: READY_ZONE.z - 2.1 + row * 1.05 };
}
// ลักษณะลาน READY ตามโหมด: ปกติ/Attack = พรมเขียวผืนเดียว · Team = ซ้ายแดง/ขวาน้ำเงิน · Boss = ซ้ายฟ้า/ขวาแดง
export function readyZoneLayout(mode) {
  const v = mode && mode.variant;
  const tc = (mode && mode.teamColors) || ['#ef4444', '#3b82f6'];
  if (v === 'team') {
    return { split: true, halves: [
      { team: 'A', color: tc[0] || '#ef4444', neon: '#FF5A5A', icon: '🔴', title: 'TEAM A', sub: '🔴 ทีมแดง · ซ้าย' },       // ซ้าย
      { team: 'B', color: tc[1] || '#3b82f6', neon: '#4DA3FF', icon: '🔵', title: 'TEAM B', sub: '🔵 ทีมน้ำเงิน · ขวา' },    // ขวา
    ] };
  }
  if (v === 'boss') {
    return { split: true, halves: [
      { team: 'A', color: tc[0] || '#3b82f6', neon: '#4DA6FF', icon: '🛡️', title: 'TEAM A', sub: '🛡️ หลบ · ซ้าย' },
      { team: 'B', color: tc[1] || '#ef4444', neon: '#FF6B6B', icon: '⚔️', title: 'TEAM B', sub: '⚔️ โจมตี · ขวา' },
    ] };
  }
  return { split: false, color: '#00E0A4', neon: '#2BFFD0', icon: '✅', title: 'READY', sub: 'ยืนบนลานไม้ = พร้อมเล่น' };
}
export function clampLobby(x, z) {
  const cx = Math.max(-LOBBY_X_LIMIT, Math.min(LOBBY_X_LIMIT, x));
  // เดินได้เฉพาะบนทราย (เลยแนวโฟมไม่ได้) — ท่าเรือเป็นฉากประดับ
  const bayMin = shoreZ(cx) + 1.0;
  // กันเดินทะลุท่าเรือ: ช่วงกลางอ่าวถูกดันมาที่ z −2.55 ผายเป็นตัว V ไปบรรจบขอบอ่าว (ต่อเนื่อง ไม่กระโดด)
  const funnel = PIER_BLOCK_Z - PIER_FUNNEL_SLOPE * Math.max(0, Math.abs(cx) - PIER_BLOCK_HALF_W);
  const zMin = Math.max(LOBBY_Z_MIN, bayMin, funnel);
  let zOut = Math.max(zMin, Math.min(LOBBY_Z_MAX, z));
  let xOut = cx;
  // เกาะกลม (Tropical Atoll): ด้านหน้า/ข้างห้ามเดินตกขอบทราย — บีบเป็นวงรีตามแนวชายหาด
  const ECZ = 3.4, RX = 14.2, RZ = 9.45;
  if (zOut > ECZ) {
    const nx = xOut / RX, nz = (zOut - ECZ) / RZ;
    const d = Math.hypot(nx, nz);
    if (d > 1) { xOut = (nx / d) * RX; zOut = ECZ + (nz / d) * RZ; }
  }
  return { x: xOut, z: zOut };
}

// ── ไม้กระดานเรียงยาว (canvas texture) สำหรับดาดฟ้าเวทีเบอร์รีซอร์ท ──
export function plankTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#d9b98a'; x.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 10; r++) {
    const y = r * 51 + 24 + (r % 2) * 10;
    x.fillStyle = '#c8a06e'; x.fillRect(0, y, 256, 34);
    x.fillStyle = 'rgba(122,74,34,0.4)';
    x.fillRect(0, y, 256, 3);
    x.fillRect(0, y + 31, 256, 3);
    x.fillStyle = 'rgba(122,74,34,0.28)';
    x.beginPath(); x.arc(18 + (r % 3) * 40, y + 17, 4.5, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.arc(150 + (r % 2) * 60, y + 9, 3.5, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(5, 3);
  return t;
}

// ── ตะแกรง diamond พื้นหลังลาน/แท่น (canvas texture) ──
function diamondGrid(half, tile, color) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  x.strokeStyle = color; x.lineWidth = 1.5;
  for (let a = 0; a <= 512; a += 48) {
    x.beginPath(); x.moveTo(a, 0); x.lineTo(a + 256, 512); x.stroke();
    x.beginPath(); x.moveTo(a, 512); x.lineTo(a + 256, 0); x.stroke();
  }
  for (let a = 0; a <= 512; a += 48) {
    x.beginPath(); x.moveTo(0, a); x.lineTo(512, a + 256); x.stroke();
    x.beginPath(); x.moveTo(0, a); x.lineTo(512, a - 256); x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const rep = Math.max(1, Math.round(half / tile));
  t.repeat.set(rep, rep);
  return new THREE.Mesh(
    new THREE.PlaneGeometry(half * 2, half * 2),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.45, depthWrite: false })
  );
}

// ── สไปรต์จาก canvas ──
function makeCanvasSprite(w, h, draw, opts = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, ...opts }));
}

function makeTextSprite(text, { color = '#ffffff', bg = 'rgba(91,33,182,0.55)', font = 'bold 46px ui-sans-serif, sans-serif', pad = 1.6 } = {}) {
  return makeCanvasSprite(768, 150, (x, w, h) => {
    x.font = font;
    const tw = x.measureText(text).width;
    const bw = Math.min(w - 24, tw + 60);
    x.beginPath();
    x.roundRect((w - bw) / 2, 12, bw, h - 24, 34);
    x.fillStyle = bg; x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 3; x.stroke();
    x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 2);
  });
}

function makeNumberSprite(n) {
  return makeCanvasSprite(128, 128, (x) => {
    x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2);
    x.fillStyle = 'rgba(52,32,14,0.62)'; x.fill();
    x.lineWidth = 6; x.strokeStyle = 'rgba(255,226,150,0.85)'; x.stroke();
    x.fillStyle = '#fff3d1'; x.font = '900 62px ui-sans-serif, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(n), 64, 69);
  });
}

// ── texture ป้ายลอย: แสดงโหมดปัจจุบัน / วิธีเล่น ──
function modePanelTexture(mode, settings = null) {
  const c = document.createElement('canvas');
  c.width = 1152; c.height = 648;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 648);
  g.addColorStop(0, '#7c3aed'); g.addColorStop(0.5, '#6d28d9'); g.addColorStop(1, '#4c1d95');
  x.fillStyle = g; x.fillRect(0, 0, 1152, 648);
  x.strokeStyle = '#fde047'; x.lineWidth = 12; x.strokeRect(26, 26, 1100, 596);
  x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.fillStyle = '#fde047'; x.font = 'bold 50px ui-sans-serif, sans-serif';
  x.fillText('🎮 MODE ปัจจุบัน', 576, 88);
  x.fillStyle = 'rgba(255,255,255,0.18)';
  x.beginPath(); x.roundRect(96, 106, 960, 96, 22); x.fill();
  x.fillStyle = '#ffffff'; x.font = 'bold 66px ui-sans-serif, sans-serif';
  x.fillText((mode.icon || '') + ' ' + mode.name, 576, 172);
  x.fillStyle = '#ede9fe'; x.font = 'bold 34px ui-sans-serif, sans-serif';
  x.fillText(mode.desc, 576, 252, 1020);
  x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.font = 'bold 34px ui-sans-serif, sans-serif';
  (mode.rules || []).slice(0, 6).forEach((r, i) => x.fillText('▸ ' + r, 128, 316 + i * 46));
  let sub = '';
  if (settings && mode.variant === 'attack') sub = '⚙ กำลังเล่น: HP = เวลา • ' + settings.duration / 60 + ' นาที (HP เริ่ม ' + settings.duration + ')';
  else if (settings && mode.variant === 'team') sub = '⚙ กำลังเล่น: ' + (settings.teamRule === 'hp' ? 'HP = เวลา' : 'เวลารวม') + ' • ' + settings.duration / 60 + ' นาที';
  else if (mode.variant === 'normal') sub = '⚙ กำลังเล่น: 1 นาที • ต่างคนต่างพิมพ์';
  else if (mode.variant === 'boss') sub = '⚙ HP บอส ' + ((settings && settings.bossHp) || 800) + ' • ซ้ายหลบ / ขวาโจมตี';
  if (sub) {
    x.fillStyle = '#fde047'; x.font = 'bold 30px ui-sans-serif, sans-serif'; x.textAlign = 'center';
    x.fillText(sub, 576, 602, 1040);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function howToTexture() {
  const c = document.createElement('canvas');
  c.width = 1152; c.height = 648;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 648);
  g.addColorStop(0, '#16a34a'); g.addColorStop(1, '#15803d');
  x.fillStyle = g; x.fillRect(0, 0, 1152, 648);
  x.strokeStyle = '#fde047'; x.lineWidth = 10; x.strokeRect(26, 26, 1100, 596);
  x.textAlign = 'center'; x.fillStyle = '#fde047'; x.font = 'bold 60px ui-sans-serif, sans-serif';
  x.fillText('📝 วิธีเล่น', 576, 104);
  ['เดินเข้าโซนสีเขียว READY = พร้อมเล่น', 'โฮสต์ยืนจุด START GAME 3 วินาที = เริ่มเกม', 'คนไม่พร้อม = ผู้ชม (spectator)', 'โฮสต์เปลี่ยนโหมดได้ที่จุด CUSTOM', 'จบรอบ → ดูอันดับ แล้วกลับ lobby'].forEach((r, i) => {
    const y = 234 + i * 84;
    x.fillStyle = '#fde047';
    x.beginPath(); x.arc(150, y, 27, 0, Math.PI * 2); x.fill();
    x.fillStyle = '#4c1d95'; x.font = 'bold 34px ui-sans-serif, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(i + 1), 150, y + 1);
    x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.font = 'bold 38px ui-sans-serif, sans-serif';
    x.fillText(r, 204, y + 1);
  });
  x.textBaseline = 'alphabetic';
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── ป้ายตั้งพื้นมีขาตั้ง (ใช้ทั้งป้าย MODE และ HOW TO PLAY) ──
// ป้ายกระดาน 3D: ขนาดมาตรฐาน 7.7 x 4.45 หน่วย — scale=2 คือขยายใหญ่ 2 เท่า (ขาตั้งแตะพื้นเมื่อ y = 3.03 * scale)
const BOARD_SCALE = 1.85;
function addBoard(parent, tex, x, y, z, flagKey, rotY = 0, scale = BOARD_SCALE) {
  tex.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group();
  g.userData[flagKey] = true;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(7.7, 4.45, 0.22),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.65 })
  );
  frame.castShadow = true; frame.receiveShadow = true; frame.position.z = -0.14;
  frame.userData[flagKey] = true;
  g.add(frame);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(7.3, 4.1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: false, fog: false })
  );
  face.userData[flagKey + 'Face'] = true;
  g.add(face);
  const legMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.7 });
  for (const h of [-2.7, 2.7]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 1.35, 10), legMat);
    leg.position.set(h, -2.45, -0.2); leg.castShadow = true; g.add(leg);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.18, 14), legMat);
    foot.position.set(h, -2.94, -0.2); foot.receiveShadow = true; g.add(foot);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.7, 8), legMat);
    strut.position.set(h, -2.35, -0.85); strut.rotation.x = -0.6; g.add(strut);
  }
  g.scale.setScalar(scale);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
  return g;
}
function addModePanel(parent, { x, y, z, rotY = 0, mode, settings = null }) {
  return addBoard(parent, modePanelTexture(mode, settings), x, y, z, 'isModePanel', rotY);
}
function addHowToPanel(parent, { x, y, z, rotY = 0 }) {
  return addBoard(parent, howToTexture(), x, y, z, 'isHowToPanel', rotY);
}
// ตำแหน่งกระดาน HOW TO / MODE (ขยาย 2 เท่า: ฐานขาตั้งอยู่ที่ y=0 → y = 3.03 * 2 = 6.06)
const BOARD_POS = {
  // ฝังขาตั้งลงในเนินทรายเล็กน้อย (y = 4.9) ให้ขอบบนกระดานไม่ชนขอบจอที่ zoom 0.62
  howTo: { x: -6.2, y: 5.0, z: -10.9, rotY: 0.12 },
  mode: { x: 6.2, y: 5.0, z: -10.9, rotY: -0.12 },
};
export function rebuildLobbyModePanels(lobby, mode, settings = null) {
  // modern minimal: ข้อมูลโหมดย้ายไป DOM overlay แล้ว — เคลียร์ป้าย 3D เก่าถ้ามี
  if (!lobby) return;
  const old = [];
  lobby.traverse((o) => { if (o.userData && o.userData.isModePanel) old.push(o); });
  old.forEach((o) => {
    lobby.remove(o);
    o.traverse((c) => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) { if (c.material.map) c.material.map.dispose(); c.material.dispose(); }
    });
  });
  rebuildReadyZone(lobby, mode);
}

// ── เสาธงเล็ก ๆ (ขอบโซน READY) ──
function addFlag(parent, { x, z, color }) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 2.6, 8),
    new THREE.MeshStandardMaterial({ color: '#f5f3ff', roughness: 0.4 })
  );
  pole.position.y = 1.3; pole.castShadow = true; g.add(pole);
  const flag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.85, 0.55),
    new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.6 })
  );
  flag.position.set(0.42, 1.05, 0); flag.castShadow = true; g.add(flag);
  flag.userData = { isBuntingFlag: true, phase: x * 0.6 + z * 0.4, sway: 0.3 };
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.3 })
  );
  ball.position.y = 2.65; g.add(ball);
  g.position.set(x, 0, z);
  parent.add(g);
  return g;
}

// ── แท่นสร้างตัวละคร (HOME / JOIN / CUSTOMIZE) ──
export function buildBooth() {
  const g = new THREE.Group();
  g.name = 'booth';
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 3.8, 0.45, 48),
    new THREE.MeshStandardMaterial({ color: '#7c3aed', roughness: 0.5 })
  );
  base.position.y = -0.225; base.receiveShadow = true; g.add(base);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.15, 0.09, 10, 56),
    new THREE.MeshBasicMaterial({ color: '#fde047' })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.012; g.add(ring);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(3.15, 48),
    new THREE.MeshStandardMaterial({ color: '#ede9fe', roughness: 0.8 })
  );
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.005; floor.receiveShadow = true; g.add(floor);
  const grid = diamondGrid(3.15, 0.35, '#c4b5fd');
  grid.rotation.x = -Math.PI / 2; grid.position.y = 0.012; g.add(grid);

  // ── ของตกแต่งรอบแท่น ──
  // ชิ้นเล็กบนพื้นแท่น (เห็นทุกหน้า)
  addTropicalBush(g, -3.35, 0.95, 0.82, '#FF4FA3');
  addTropicalBush(g, 3.35, 0.7, 0.78, '#FFD600');
  addTropicalBush(g, -2.7, -2.55, 0.66, '#FFD600');
  addTropicalBush(g, 3.42, -1.1, 0.6, '#FFFFFF');
  addBeachBall(g, -2.62, -1.35);
  addBeachBall(g, 2.62, 1.22);
  addStarfish(g, -2.45, -0.3, 0.24, '#FFD600', 0.5);
  addShell(g, 2.42, 0.55, '#FFB4C8', 0.8, 1.1);
  addStarfish(g, 2.55, -0.95, 0.22, '#FF7A00', 0.9);
  // ชิ้นใหญ่ฉากหลัง (โชว์เต็มตาในหน้าแต่งตัว — หน้า home ซ่อนไว้ให้ฟอร์มอ่านง่าย)
  const deco = new THREE.Group();
  deco.name = 'boothBigDecor';
  g.add(deco);
  addPalm(deco, -3.05, -2.35, 0.95, -0.25, 0.04);
  addPalm(deco, 3.25, -2.2, 0.9, 0.22, 0.04);
  addSurfboard(deco, -2.68, 1.42, 0.5, '#00E5FF', '#FFD600');
  addBalloonCluster(deco, -3.12, 2.95, -1.45, ['#FF4FA3', '#FFD600', '#00E5FF'], 1.05);
  addBalloonCluster(deco, 3.25, 2.9, -1.3, ['#8B5CF6', '#FF7A00', '#22C55E'], 0.95);
  addCloud(deco, -2.5, 4.35, -5.5, 1.35);
  const bc1 = deco.children[deco.children.length - 1]; bc1.userData.drift = 0.03;
  addCloud(deco, 3.1, 4.2, -6.2, 1.5);
  const bc2 = deco.children[deco.children.length - 1]; bc2.userData.drift = 0.025;
  return g;
}

// ── ลอบบี้ (Kahoot ม่วง + โซน READY/START + จอมode) ──
// ── พื้นล็อบบี้: กระเบื้องตารางหมากรุกม่วงอ่อน + ขอบทอง + เงาขอบ ──
function lobbyFloorTexture(w, d) {
  const S = 1024, H = Math.round(1024 * d / w);
  const c = document.createElement('canvas');
  c.width = S; c.height = H;
  const x = c.getContext('2d');
  x.fillStyle = '#c9bdfa';
  x.fillRect(0, 0, S, H);
  const tile = 64;
  for (let ty = 0; ty < H; ty += tile) {
    for (let tx = 0; tx < S; tx += tile) {
      if (((tx / tile) + (ty / tile)) % 2 === 0) {
        x.fillStyle = '#ded6ff';
        x.fillRect(tx, ty, tile, tile);
      }
    }
  }
  x.strokeStyle = 'rgba(124,58,237,0.16)';
  x.lineWidth = 2;
  for (let tx = 0; tx <= S; tx += tile) { x.beginPath(); x.moveTo(tx, 0); x.lineTo(tx, H); x.stroke(); }
  for (let ty = 0; ty <= H; ty += tile) { x.beginPath(); x.moveTo(0, ty); x.lineTo(S, ty); x.stroke(); }
  // เงาเข้มรอบขอบ (depth)
  const vg = x.createRadialGradient(S / 2, H / 2, S * 0.22, S / 2, H / 2, S * 0.66);
  vg.addColorStop(0, 'rgba(76,29,149,0)');
  vg.addColorStop(1, 'rgba(76,29,149,0.42)');
  x.fillStyle = vg;
  x.fillRect(0, 0, S, H);
  // ขอบทอง + ขอบขาวบาง
  x.strokeStyle = '#fde047';
  x.lineWidth = 15;
  x.beginPath(); x.roundRect(9, 9, S - 18, H - 18, 38); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,0.7)';
  x.lineWidth = 4;
  x.beginPath(); x.roundRect(30, 30, S - 60, H - 60, 26); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── ผนังหลังเวที: ม่วงเข้ม + จุดลายน่ารัก + ไล่เฉดเพิ่มมิติ ──
function wallTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 340;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 340);
  g.addColorStop(0, '#3b1580');
  g.addColorStop(0.55, '#4c1d95');
  g.addColorStop(1, '#5b21b6');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 340);
  // จุดลาย (polka) จาง ๆ
  x.fillStyle = 'rgba(255,255,255,0.07)';
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 18; col++) {
      const px = col * 62 + (row % 2 ? 31 : 0);
      const py = row * 42 + 16;
      x.beginPath(); x.arc(px, py, 7, 0, Math.PI * 2); x.fill();
    }
  }
  // แถบสีม่วงอ่อนด้านล่าง
  x.fillStyle = 'rgba(167,139,250,0.16)';
  x.fillRect(0, 250, 1024, 90);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── ตรากลางพื้น (วงแหวน + ดาวทอง) ──
function medallionTexture() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const cx = 256;
  x.beginPath(); x.arc(cx, cx, 236, 0, Math.PI * 2); x.fillStyle = '#f5f3ff'; x.fill();
  x.strokeStyle = '#fde047'; x.lineWidth = 18; x.beginPath(); x.arc(cx, cx, 232, 0, Math.PI * 2); x.stroke();
  x.strokeStyle = '#a78bfa'; x.lineWidth = 6; x.beginPath(); x.arc(cx, cx, 196, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#ede9fe'; x.beginPath(); x.arc(cx, cx, 186, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#c4b5fd';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    x.beginPath(); x.arc(cx + Math.cos(a) * 160, cx + Math.sin(a) * 160, 9, 0, Math.PI * 2); x.fill();
  }
  x.fillStyle = '#fbbf24';
  x.strokeStyle = '#7c3aed'; x.lineWidth = 6; x.lineJoin = 'round';
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 104 : 46;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = cx + Math.cos(a) * r, py = cx + Math.sin(a) * r;
    if (i === 0) x.moveTo(px, py); else x.lineTo(px, py);
  }
  x.closePath(); x.fill(); x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── แสงนุ่ม (radial glow) ใช้เป็นพูลแสงบนพื้น ──
function glowTexture() {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.4)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, S, S);
  return new THREE.CanvasTexture(c);
}

// ── ป้ายโซนสไตล์ bold neo-brutalist: สีทึบ + ขอบดำหนา + เงาแข็ง + ตัวอักษรดำหนา ──
function zoneTexture(w, d, color, label, sub) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = Math.round(1024 * (d / w));
  const x = c.getContext('2d');
  const h = c.height;
  // hard shadow block
  x.fillStyle = '#0B0B12';
  x.beginPath(); x.roundRect(38, 44, c.width - 76, h - 76, 46); x.fill();
  // solid fill
  x.fillStyle = color;
  x.beginPath(); x.roundRect(20, 20, c.width - 76, h - 76, 46); x.fill();
  x.strokeStyle = '#0B0B12'; x.lineWidth = 20; x.lineJoin = 'round';
  x.beginPath(); x.roundRect(20, 20, c.width - 76, h - 76, 46); x.stroke();
  // inner white thin line
  x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 7;
  x.beginPath(); x.roundRect(54, 54, c.width - 144, h - 144, 30); x.stroke();
  // big label black with white halo
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  let fs = 160;
  x.font = '900 ' + fs + 'px ui-sans-serif, sans-serif';
  if (x.measureText(label).width > 760) fs = Math.floor(fs * 760 / x.measureText(label).width);
  x.font = '900 ' + fs + 'px ui-sans-serif, sans-serif';
  x.lineJoin = 'round';
  x.strokeStyle = '#ffffff'; x.lineWidth = 24;
  x.strokeText(label, 478, h / 2 - 44);
  x.fillStyle = '#0B0B12';
  x.fillText(label, 478, h / 2 - 44);
  // sub in white pill
  x.font = '800 52px ui-sans-serif, sans-serif';
  const tw = x.measureText(sub).width + 58;
  x.fillStyle = '#0B0B12';
  x.beginPath(); x.roundRect(478 - tw / 2 + 5, h / 2 + 40 + 5, tw, 72, 36); x.fill();
  x.fillStyle = '#ffffff';
  x.beginPath(); x.roundRect(478 - tw / 2, h / 2 + 40, tw, 72, 36); x.fill();
  x.fillStyle = '#0B0B12';
  x.fillText(sub, 478, h / 2 + 78);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── เงาใต้ฐาน/สัมผัส (contact blob shadow) แบบนุ่ม: วงรีดำจางขอบหาย ──
let _contactShadowTex = null;
function contactShadowTexture() {
  if (_contactShadowTex) return _contactShadowTex;
  const S = 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(18,10,2,0.78)');
  g.addColorStop(0.5, 'rgba(18,10,2,0.48)');
  g.addColorStop(0.8, 'rgba(18,10,2,0.2)');
  g.addColorStop(1, 'rgba(18,10,2,0)');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  _contactShadowTex = new THREE.CanvasTexture(c);
  return _contactShadowTex;
}
function addContactShadow(parent, x, z, w, d, opacity = 0.34, y = 0.013, rot = 0) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: contactShadowTexture(), transparent: true, opacity, depthWrite: false, fog: false })
  );
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot;
  m.position.set(x, y, z); m.renderOrder = 0;
  parent.add(m);
  return m;
}

// ── แผ่นป้ายมงกุฎ+คำบนลานไม้ (สไตล์เดียวกับ hero mode card: พื้นเข้ม + accent glow + ตัวหนังสือขาว) ──
// canvas 1024×640 → plane กว้าง w × ลึก w*0.625 (แป้น); ตัวหนังสือใช้ plane กว้าง wl × ลึก wl*0.97 (ชดเชยกล้องก้มต่ำ)
const READY_FONT = 'ui-sans-serif, "Apple Color Emoji", "Noto Color Emoji", sans-serif';
function readyDeckPlateTexture(color = '#2BFFD0') {
  const W = 1024, H = 640;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  const m = 44, r = 104, bw = W - m * 2, bh = H - m * 2;
  // เงาเรืองแสง accent + แผ่นเข้มไล่เฉด
  x.save();
  x.shadowColor = color; x.shadowBlur = 46;
  const g = x.createLinearGradient(m, m, W - m, H - m);
  g.addColorStop(0, '#1b2730'); g.addColorStop(0.45, '#0d1017'); g.addColorStop(1, '#0B0B12');
  x.fillStyle = g;
  x.beginPath(); x.roundRect(m, m, bw, bh, r); x.fill();
  x.restore();
  // แสง accent จากมุมบนซ้าย (ในแผ่น)
  x.save();
  x.beginPath(); x.roundRect(m, m, bw, bh, r); x.clip();
  const rg = x.createRadialGradient(m + bw * 0.18, m + 30, 10, m + bw * 0.18, m + 30, bw * 0.55);
  rg.addColorStop(0, color); rg.addColorStop(0.28, color); rg.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalAlpha = 0.22; x.fillStyle = rg; x.fillRect(0, 0, W, H);
  x.globalAlpha = 1;
  // เส้นกริดจาง ๆ ให้ดูเป็นแผ่นไฟ LED
  x.globalAlpha = 0.06; x.strokeStyle = '#ffffff'; x.lineWidth = 1.5;
  for (let gy = m + 34; gy < H - m; gy += 34) { x.beginPath(); x.moveTo(m + 1, gy); x.lineTo(W - m - 1, gy); x.stroke(); }
  x.globalAlpha = 1;
  x.restore();
  // ขอบ accent หนา + ขอบขาวบางด้านใน
  x.lineWidth = 13; x.strokeStyle = color; x.lineJoin = 'round';
  x.beginPath(); x.roundRect(m, m, bw, bh, r); x.stroke();
  x.globalAlpha = 0.4; x.lineWidth = 3.5; x.strokeStyle = '#ffffff';
  x.beginPath(); x.roundRect(m + 22, m + 22, bw - 44, bh - 44, r - 20); x.stroke();
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function readyDeckLabelTexture(label = 'READY', color = '#2BFFD0') {
  const W = 1024, H = 640;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const cx = W / 2 + 5, cy = H / 2 + 4;
  x.clearRect(0, 0, W, H);
  // มงกุฎด้านบน (ขาว + accent glow)
  x.save();
  x.shadowColor = color; x.shadowBlur = 18;
  x.translate(cx, cy - 128); x.scale(1, 0.94);
  drawCrownGlyph(x, 0, 0, 46, '#ffffff');
  x.restore();
  x.save(); x.shadowColor = color; x.shadowBlur = 20;
  x.strokeStyle = color; x.lineWidth = 5; x.globalAlpha = 0.9;
  x.translate(cx, cy - 128); x.scale(1, 0.94);
  x.beginPath();
  drawCrownOutline(x, 46);
  x.stroke();
  x.restore();
  // คำหลัก: accent glow หนา + ตัวอักษรขาวสว่าง
  let fs = 200;
  const maxW = 860;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const setFont = () => { x.font = '900 ' + fs + 'px ' + READY_FONT; x.letterSpacing = '12px'; };
  setFont();
  if (x.measureText(label).width > maxW) { fs = Math.floor(fs * maxW / x.measureText(label).width); setFont(); }
  const ty = cy + 26;
  // glow 2 ชั้น
  x.save();
  x.shadowColor = color; x.shadowBlur = 42;
  x.fillStyle = color; x.globalAlpha = 0.95;
  x.fillText(label, cx, ty);
  x.shadowBlur = 16; x.fillStyle = color;
  x.fillText(label, cx, ty);
  x.restore();
  // ตัวอักษรขาวขอบ accent เข้ม
  x.lineWidth = 10; x.strokeStyle = color; x.globalAlpha = 0.9;
  x.strokeText(label, cx, ty);
  x.globalAlpha = 1;
  x.fillStyle = '#ffffff';
  x.fillText(label, cx, ty);
  x.letterSpacing = '0px';
  // ขีด accent + ดาว 3 ดวงด้านล่าง
  x.fillStyle = color;
  x.beginPath(); x.roundRect(cx - 78, cy + 138, 150, 9, 5); x.fill();
  for (const dx of [-52, 0, 52]) {
    const sx = cx + dx, sy = cy + 174 + (dx === 0 ? -8 : 0);
    x.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? 4 : 9.5;
      const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
      if (k === 0) x.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
      else x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    x.closePath(); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// โครงเส้นมงกุฎ (ใช้ตีเส้นขอบ accent — รูปเดียวกับ drawCrownGlyph)
function drawCrownOutline(x, s) {
  x.moveTo(-s, s * 0.5);
  x.lineTo(-s, -s * 0.3);
  x.lineTo(-s * 0.45, s * 0.12);
  x.lineTo(0, -s * 0.6);
  x.lineTo(s * 0.45, s * 0.12);
  x.lineTo(s, -s * 0.3);
  x.lineTo(s, s * 0.5);
  x.closePath();
  x.moveTo(-s, s * 0.5); x.lineTo(-s, s * 0.78); x.lineTo(s, s * 0.78); x.lineTo(s, s * 0.5);
}

// ── ลายแผ่นไม้ระแนงของลาน READY (canvas texture) ──
function deckPlankTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const base = ['#c68a4f', '#ba7c43', '#d29a5e', '#b2733b', '#c98b50', '#daa56c'];
  const rows = 10, rh = 512 / rows;
  let seed = 17;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let r = 0; r < rows; r++) {
    let x0 = -rnd() * 160;
    while (x0 < 1024) {
      const w = 180 + rnd() * 190;
      x.fillStyle = base[Math.floor(rnd() * base.length)];
      x.fillRect(x0, r * rh, w, rh);
      x.strokeStyle = 'rgba(90,55,25,0.24)'; x.lineWidth = 2;
      for (let g = 0; g < 3; g++) {
        const gy = r * rh + 6 + rnd() * (rh - 12);
        x.beginPath(); x.moveTo(x0 + 6, gy); x.lineTo(x0 + w - 6, gy + (rnd() - 0.5) * 6); x.stroke();
      }
      x.fillStyle = 'rgba(86,52,24,0.58)';
      x.fillRect(x0 + w - 3, r * rh, 3, rh);
      x.fillStyle = 'rgba(66,40,18,0.65)';
      x.beginPath(); x.arc(x0 + 12, r * rh + rh / 2, 2.6, 0, Math.PI * 2); x.fill();
      x.beginPath(); x.arc(x0 + w - 14, r * rh + rh / 2, 2.6, 0, Math.PI * 2); x.fill();
      x0 += w;
    }
    x.fillStyle = 'rgba(92,56,26,0.55)';
    x.fillRect(0, (r + 1) * rh - 2.5, 1024, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── ลายตาข่ายวอลเลย์บอลชายหาด (โปร่งใส + เทปขาวบน/ล่าง) ──
function volleyNetTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 512, 128);
  x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 4;
  for (let i = 0; i <= 32; i++) { const px = i * 16; x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 128); x.stroke(); }
  for (let j = 0; j <= 6; j++) { const py = j * 21.3; x.beginPath(); x.moveTo(0, py); x.lineTo(512, py); x.stroke(); }
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 512, 14); x.fillRect(0, 116, 512, 12);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function disposeReadyNode(parent, node) {
  parent.remove(node);
  node.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const mt of ms) { if (mt.map) mt.map.dispose(); mt.dispose(); }
    }
  });
}

// ── รูปทรงลาน READY: แปดเหลี่ยมยืด (มุมเฉียง c) — shape coords (x, y=−(z−cz)) หมุน x −90° แล้ววางราบที่ y ──
function readyOctagonShape(pts2d, cz, asPath = false) {
  const s = asPath ? new THREE.Path() : new THREE.Shape();
  pts2d.forEach(([x, z], i) => {
    const sy = -(z - cz);
    if (i === 0) s.moveTo(x, sy); else s.lineTo(x, sy);
  });
  s.closePath();
  return s;
}
function readyOctagonPts(cx, cz, hw, hd, c) {
  return [
    [cx - hw + c, cz - hd], [cx + hw - c, cz - hd], [cx + hw, cz - hd + c], [cx + hw, cz + hd - c],
    [cx + hw - c, cz + hd], [cx - hw + c, cz + hd], [cx - hw, cz + hd - c], [cx - hw, cz - hd + c],
  ];
}

// ── ลานไม้แปดเหลี่ยม READY (Circular Beach Deck) + ฐานขอบเตี้ย + กรอบไม้ + ขั้นบันได + เสาไม้เตี้ย/เชือกป่าน ──
function buildReadyDeck(parent) {
  const g = new THREE.Group();
  g.name = 'readyDeck';
  const RZ = READY_ZONE;
  const hw = RZ.w / 2, hd = RZ.d / 2, c = READY_CHAMFER;

  // 0) เงาเข้มใต้ฐานลาน (contact shadow) ให้ลานดูตั้งอยู่บนทรายจริง
  addContactShadow(g, RZ.x, RZ.z + 0.06, RZ.w + 4.6, RZ.d + 3.6, 0.26, 0.012);

  // 1) ฐานขอบเตี้ยติดทราย (เงา/ขอบไม้เข้มรอบลาน)
  const baseMat = new THREE.MeshStandardMaterial({ color: '#6b4526', roughness: 0.9 });
  const baseGeo = new THREE.ExtrudeGeometry(readyOctagonShape(readyOctagonPts(RZ.x, RZ.z, hw + 0.26, hd + 0.26, c + 0.15), RZ.z), { depth: 0.05, bevelEnabled: false, curveSegments: 1 });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.rotation.x = -Math.PI / 2; base.position.set(0, 0, RZ.z);
  base.receiveShadow = true; base.castShadow = true; g.add(base);

  // 2) แผ่นไม้ระแนงแปดเหลี่ยม (UV ระดับโลก → ลายไม้ต่อเนื่องเป็นเมตร)
  const plankTex = deckPlankTexture();
  plankTex.wrapS = plankTex.wrapT = THREE.RepeatWrapping;
  plankTex.repeat.set(1 / 7.4, 1 / 3.2);
  const topMat = new THREE.MeshStandardMaterial({ map: plankTex, color: '#ffe9d2', roughness: 0.8 });
  const sideMat = new THREE.MeshStandardMaterial({ color: '#8d5b32', roughness: 0.86 });
  const deckGeo = new THREE.ExtrudeGeometry(readyOctagonShape(readyOctagonPts(RZ.x, RZ.z, hw, hd, c), RZ.z), { depth: 0.06, bevelEnabled: false, curveSegments: 1 });
  const deck = new THREE.Mesh(deckGeo, [topMat, sideMat]);
  deck.rotation.x = -Math.PI / 2; deck.position.set(0, 0, RZ.z);
  deck.receiveShadow = true; deck.castShadow = true; g.add(deck);

  // 3) กรอบไม้บาง ๆ รอบขอบลาน (วงแหวนแปดเหลี่ยม)
  const frameShape = readyOctagonShape(readyOctagonPts(RZ.x, RZ.z, hw + 0.13, hd + 0.13, c + 0.08), RZ.z);
  frameShape.holes.push(readyOctagonShape(readyOctagonPts(RZ.x, RZ.z, hw - 0.07, hd - 0.07, c - 0.04), RZ.z, true));
  const frame = new THREE.Mesh(new THREE.ShapeGeometry(frameShape), new THREE.MeshStandardMaterial({ color: '#7d512c', roughness: 0.82 }));
  frame.rotation.x = -Math.PI / 2; frame.position.set(0, 0.068, RZ.z);
  frame.receiveShadow = true; g.add(frame);

  // 4) ขั้นบันไดไม้ด้านหน้า 2 ขั้น (ตรงช่องทางเข้ากลาง)
  const stepMat = new THREE.MeshStandardMaterial({ color: '#a67545', roughness: 0.85 });
  const stepMat2 = new THREE.MeshStandardMaterial({ color: '#8f6238', roughness: 0.86 });
  for (let i = 0; i < 2; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(3.46 - i * 0.34, i ? 0.036 : 0.056, 0.37), i ? stepMat2 : stepMat);
    step.position.set(RZ.x, i ? 0.018 : 0.028, RZ.z + hd + 0.4 + i * 0.34);
    step.castShadow = true; step.receiveShadow = true; g.add(step);
  }

  // 5) เสาไม้เตี้ย + ราวเชือกป่าน รอบลานแปดเหลี่ยม (เว้นช่องทางเข้ากลางด้านหน้ากว้าง 3.8)
  const postMat = new THREE.MeshStandardMaterial({ color: '#7a5636', roughness: 0.86 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#f1dcb6', roughness: 0.55 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#ead2a8', roughness: 0.82 });
  const postH = 0.56;
  const hwP = hw + 0.52, hdP = hd + 0.52, cP = c + 0.21, gapPost = 1.9;
  const chainRel = [
    [-gapPost, hdP],
    [-(hwP - cP), hdP], [-hwP, hdP - cP], [-hwP, -(hdP - cP)], [-(hwP - cP), -hdP],
    [hwP - cP, -hdP], [hwP, -(hdP - cP)], [hwP, hdP - cP], [hwP - cP, hdP],
    [gapPost, hdP],
  ];
  const addPost = (x, z) => {
    const pst = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.085, postH, 10), postMat);
    pst.position.set(x, postH / 2, z); pst.castShadow = true; g.add(pst);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), capMat);
    cap.position.set(x, postH + 0.02, z); cap.castShadow = true; g.add(cap);
    return { x, y: postH - 0.07, z };
  };
  const posts = chainRel.map(([x, z]) => addPost(RZ.x + x, RZ.z + z));
  const addRope = (a, b, sag = 0.15) => {
    const mid = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 - sag, (a.z + b.z) / 2);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a.x, a.y, a.z), mid, new THREE.Vector3(b.x, b.y, b.z));
    const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.03, 5), ropeMat);
    rope.castShadow = true; g.add(rope);
  };
  for (let i = 0; i < posts.length - 1; i++) addRope(posts[i], posts[i + 1]);

  parent.add(g);
  return g;
}

// ── ตาข่ายวอลเลย์บอลกลางลาน (กั้นฝั่งซ้าย A / ขวา B) ──
function addBeachNet(parent, { x, z1, z2, postH = 1.42 }) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#FFD600', roughness: 0.4 });
  for (const z of [z1, z2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, postH, 10), postMat);
    post.position.set(x, postH / 2, z); post.castShadow = true; g.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), capMat);
    cap.position.set(x, postH + 0.03, z); g.add(cap);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.07, 12), postMat);
    base.position.set(x, 0.06, z); g.add(base);
  }
  const len = Math.abs(z2 - z1);
  const netH = 0.78;
  const netMid = postH - netH / 2 - 0.06;
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(len, netH),
    new THREE.MeshBasicMaterial({ map: volleyNetTexture(), transparent: true, opacity: 0.96, side: THREE.DoubleSide, depthWrite: false })
  );
  net.rotation.y = Math.PI / 2;               // ระนาบ YZ ตามแนวซ้าย-ขวา
  net.position.set(x, netMid, (z1 + z2) / 2);
  net.renderOrder = 3;
  g.add(net);
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 });
  for (const y of [postH - 0.06, postH - netH - 0.06]) {
    const tape = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.075, len), tapeMat);
    tape.position.set(x, y, (z1 + z2) / 2);
    g.add(tape);
  }
  // เชือกดึงยอดเสาไปปักพื้น (สองฝั่ง)
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.7 });
  for (const [zPost, dir] of [[z1, -1], [z2, 1]]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, postH * 1.15, 5), ropeMat);
    rope.position.set(x, postH / 2 - 0.06, zPost + dir * 0.33);
    rope.rotation.x = dir * 0.46;
    g.add(rope);
  }
  parent.add(g);
  return g;
}

// ── ครึ่งลาน tint ฝั่งทีม (จาง ๆ รับกับเส้นนีออน) ──
function clipPolyHalfX(pts, side) {
  // side = -1 เก็บ x <= -0.03 · +1 เก็บ x >= 0.03 (เว้นช่องกลางแนวแบ่ง)
  const out = [];
  const bx = 0.03 * side;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ina = side * (a[0] - bx) >= 0, inb = side * (b[0] - bx) >= 0;
    if (ina) out.push(a);
    if (ina !== inb) {
      const t = (bx - a[0]) / (b[0] - a[0]);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}
function addHalfWash(zone, RZ, side, color) {
  const hw = RZ.w / 2 - 0.34, hd = RZ.d / 2 - 0.34, c = READY_CHAMFER - 0.2;
  const pts = readyOctagonPts(0, 0, hw, hd, c);
  const half = clipPolyHalfX(pts, side);
  if (half.length < 3) return;
  const sh = new THREE.Shape();
  half.forEach(([x, z], i) => { const sy = -z; if (i === 0) sh.moveTo(x, sy); else sh.lineTo(x, sy); });
  sh.closePath();
  const m = new THREE.Mesh(
    new THREE.ShapeGeometry(sh),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })
  );
  m.rotation.x = -Math.PI / 2; m.position.set(RZ.x, 0.0675, RZ.z); m.renderOrder = 1;
  zone.add(m);
}

// ── ธงทีมประจำฝั่ง (เสาไม้ + ผ้าธงหางเหยี่ยวสีทีม + ตัวอักษร A/B) ──
function teamBannerTexture(color, letter) {
  const W = 256, H = 420;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  const m = 10;
  // ผืนธงหางเหยี่ยว
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(m, m); x.lineTo(W - m, m); x.lineTo(W - m, H - m); x.lineTo(W / 2, H - m - 62); x.lineTo(m, H - m); x.closePath(); x.fill();
  x.lineWidth = 10; x.strokeStyle = 'rgba(255,255,255,0.85)'; x.stroke();
  x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(m, m, W - 2 * m, 40);
  // วงกลม + ตัวอักษรทีม
  x.fillStyle = 'rgba(0,0,0,0.24)'; x.beginPath(); x.arc(W / 2, 152, 76, 0, Math.PI * 2); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 8; x.beginPath(); x.arc(W / 2, 152, 76, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#ffffff'; x.font = '900 102px ' + READY_FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(letter, W / 2, 160);
  // แถบ + ดาวล่าง
  x.fillStyle = 'rgba(255,255,255,0.92)';
  x.beginPath(); x.roundRect(W / 2 - 52, 262, 104, 8, 4); x.fill();
  for (const dx of [-30, 0, 30]) {
    const sx = W / 2 + dx, sy = 292 - (dx === 0 ? 6 : 0);
    x.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? 3.4 : 7.6;
      const a = (k / 8) * Math.PI * 2 - Math.PI / 2;
      if (k === 0) x.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); else x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
    }
    x.closePath(); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function addTeamBanner(parent, { x, z, color = '#ef4444', letter = 'A', side = 1, rotY = 0, h = 2.6 }) {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#5f4126', roughness: 0.85 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, h, 8), poleMat);
  pole.position.y = h / 2; pole.castShadow = true; g.add(pole);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 0.11, 10), poleMat);
  foot.position.y = 0.055; foot.castShadow = true; g.add(foot);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffe7a6', roughness: 0.35, metalness: 0.3 }));
  finial.position.y = h + 0.06; g.add(finial);
  const armX = side * 0.42;
  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.95, 6), poleMat);
  cross.rotation.z = Math.PI / 2; cross.position.set(armX, h - 0.22, 0); cross.castShadow = true; g.add(cross);
  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(0.78, 1.28),
    new THREE.MeshStandardMaterial({ map: teamBannerTexture(color, letter), transparent: true, alphaTest: 0.12, side: THREE.DoubleSide, roughness: 0.76 })
  );
  cloth.position.set(armX, h - 0.9, 0.02); cloth.castShadow = true;
  cloth.userData = { isBuntingFlag: true, phase: x * 0.5 + z * 0.3, sway: 0.1 };
  g.add(cloth);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  parent.add(g);
  return g;
}

// ── ป้าย VS กลางแนวแบ่ง ──
function vsBadgeTexture() {
  const W = 320, H = 200;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.clearRect(0, 0, W, H);
  x.save();
  x.shadowColor = '#ffd27a'; x.shadowBlur = 26;
  const g = x.createLinearGradient(0, 20, 0, H - 20);
  g.addColorStop(0, '#2a1f34'); g.addColorStop(1, '#0b0b12');
  x.fillStyle = g;
  x.beginPath(); x.roundRect(18, 22, W - 36, H - 44, 46); x.fill();
  x.restore();
  x.lineWidth = 8; x.strokeStyle = '#FFD97A';
  x.beginPath(); x.roundRect(18, 22, W - 36, H - 44, 46); x.stroke();
  x.lineWidth = 2.5; x.strokeStyle = 'rgba(255,255,255,0.5)';
  x.beginPath(); x.roundRect(30, 34, W - 60, H - 68, 36); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'italic 900 112px ' + READY_FONT;
  x.save();
  x.shadowColor = '#ffd27a'; x.shadowBlur = 16;
  x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,0.85)';
  x.fillStyle = '#FF6B6B'; x.strokeText('V', W / 2 - 46, H / 2 + 6); x.fillText('V', W / 2 - 46, H / 2 + 6);
  x.fillStyle = '#5AB0FF'; x.strokeText('S', W / 2 + 46, H / 2 + 6); x.fillText('S', W / 2 + 46, H / 2 + 6);
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── เส้นแบ่งกลางลานแบบมีมิติ: เสาไม้เตี้ย + เชือกกั้น + เส้นไฟเรืองแสง + ป้าย VS ──
function addTeamDivider(parent, { x, z1, z2 }) {
  const g = new THREE.Group();
  const zc = (z1 + z2) / 2;
  const deckY = 0.06;
  const postH = 0.9;
  const postMat = new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: 0.7 });
  for (const z of [z1, z2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, postH, 10), postMat);
    post.position.set(x, deckY + postH / 2, z); post.castShadow = true; g.add(post);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.07, 12), postMat);
    base.position.set(x, deckY + 0.035, z); g.add(base);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), new THREE.MeshBasicMaterial({ color: '#FFE7A0', toneMapped: false, fog: false }));
    cap.position.set(x, deckY + postH + 0.07, z); g.add(cap);
  }
  // เชือกกั้นเตี้ยห้อยโค้ง
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#f1dfbf', roughness: 0.8 });
  const yTop = deckY + postH - 0.12, yMid = deckY + postH - 0.5;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(x, yTop, z1), new THREE.Vector3(x, yMid, zc), new THREE.Vector3(x, yTop, z2)
  );
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.03, 6), ropeMat);
  rope.castShadow = true; g.add(rope);
  // แนวเส้นไฟเรืองแสงกลางลาน (ทองอบอุ่น) — แกนสว่าง + ฮาโล additive
  const lineCurve = new THREE.LineCurve3(new THREE.Vector3(x, 0.105, z1 + 0.1), new THREE.Vector3(x, 0.105, z2 - 0.1));
  const mkGlowLine = (radius, opacity, additive, order, boost) => {
    const m = new THREE.Mesh(
      new THREE.TubeGeometry(lineCurve, 12, radius, 8, false),
      new THREE.MeshBasicMaterial({ color: '#FFE9A8', transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending })
    );
    m.renderOrder = order; m.frustumCulled = false;
    m.userData = { isReadyGlow: true, baseOpacity: opacity, opAmp: 0.05, boost, speed: 2.0, phase: 0.4 };
    g.add(m);
  };
  mkGlowLine(0.04, 0.95, false, 6, 0.05);
  mkGlowLine(0.12, 0.26, true, 5, 0.25);
  mkGlowLine(0.22, 0.1, true, 4, 0.15);
  // ป้าย VS ห้อยกลางเชือก
  const vs = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.55),
    new THREE.MeshBasicMaterial({ map: vsBadgeTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })
  );
  vs.position.set(x, 0.8, zc + 0.03); vs.renderOrder = 7;
  vs.userData = { isVsBadge: true, baseY: 0.8, phase: 1.2 };
  g.add(vs);
  parent.add(g);
  return g;
}

// ── ลาน READY: ลายมงกุฎจางบนแปดเหลี่ยม + แถบไฟนีออนเรืองแสงรอบขอบ (เขียวปกติ / แดง-น้ำเงินเมื่อแบ่งทีม) ──
function rebuildReadyZone(parent, mode) {
  if (!parent) return;
  const lay = readyZoneLayout(mode);
  const sig = JSON.stringify(lay);
  if (parent.userData.readyZoneSig === sig && parent.children.some(c => c.userData && c.userData.isReadyZone)) return;
  parent.userData.readyZoneSig = sig;
  for (const c of [...parent.children]) {
    if (c.userData && c.userData.isReadyZone) disposeReadyNode(parent, c);
  }
  const RZ = READY_ZONE;
  const hw = RZ.w / 2, hd = RZ.d / 2, c = READY_CHAMFER;
  const zone = new THREE.Group();
  zone.userData.isReadyZone = true;

  // แสงนุ่มใต้ลาน ( additive plane ถูกบังด้วยตัวลาน เห็นเป็นออร่ารอบขอบ )
  const glowT = glowTexture();
  const addGlow = (x, z, color, gw, gd, opacity) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(gw, gd),
      new THREE.MeshBasicMaterial({ map: glowT, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    );
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z);
    m.userData = { isReadyGlow: true, baseOpacity: opacity, opAmp: 0.05, boost: 0.12, phase: x * 0.3 + z * 0.2 };
    m.renderOrder = 1;
    zone.add(m);
  };

  // แผ่นป้ายพื้นเข้ม + แสง accent (แป้น) วางบนไม้ → ตัวหนังสือเด้งออกจากสีพื้นไม้
  const addDeckPlate = (cx, cz, width, color) => {
    const depth = width * 0.625;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshBasicMaterial({ map: readyDeckPlateTexture(color), transparent: true, opacity: 1, depthWrite: false, fog: false, toneMapped: false })
    );
    m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.074, cz); m.renderOrder = 2;
    zone.add(m);
  };
  // คำ READY / TEAM A / TEAM B สีขาวเรืองแสงบนแป้น (ระนาบลึก 0.97 เท่าของกว้าง → บนจอได้สัดส่วน)
  const addDeckLabel = (cx, cz, width, label, color) => {
    const depth = width * 0.97;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      new THREE.MeshBasicMaterial({ map: readyDeckLabelTexture(label, color), transparent: true, opacity: 1, depthWrite: false, fog: false, toneMapped: false })
    );
    m.rotation.x = -Math.PI / 2; m.position.set(cx, 0.08, cz); m.renderOrder = 3;
    zone.add(m);
  };

  // แถบไฟนีออน (แกนท่อสว่าง + ฮาโล additive 2 ชั้น) ตามเส้นทางที่กำหนด
  const addNeon = (pts2d, closed, neonColor, phaseBase = 0) => {
    const cps = pts2d.map(([px, pz]) => new THREE.Vector3(px, 0.1, pz));
    const curve = new THREE.CatmullRomCurve3(cps, closed, 'centripetal', 0.5);
    const segs = Math.max(48, Math.round(curve.getLength() * 5));
    const layers = [
      { r: 0.048, op: 0.95, amp: 0.03, boost: 0.05, add: false, order: 6, speed: 2.2 },
      { r: 0.15, op: 0.28, amp: 0.07, boost: 0.38, add: true, order: 5, speed: 1.8 },
      { r: 0.27, op: 0.1, amp: 0.03, boost: 0.18, add: true, order: 4, speed: 1.5 },
    ];
    layers.forEach((L, i) => {
      const geo = new THREE.TubeGeometry(curve, segs, L.r, 8, closed);
      const mat = new THREE.MeshBasicMaterial({
        color: neonColor, transparent: true, opacity: L.op, depthWrite: false, fog: false, toneMapped: false,
        blending: L.add ? THREE.AdditiveBlending : THREE.NormalBlending,
      });
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = L.order; m.frustumCulled = false;
      m.userData = { isReadyGlow: true, baseOpacity: L.op, opAmp: L.amp, boost: L.boost, speed: L.speed, phase: phaseBase + i * 0.9 };
      zone.add(m);
    });
  };

  // เส้นทางนีออน (เยื้องเข้าในจากขอบลาน 0.24) — เต็มวง / ซีกซ้าย-ขวา
  const hwN = hw - 0.24, hdN = hd - 0.24, cN = c - 0.14;
  const fullNeonPts = [
    [0, -hdN], [hwN - cN, -hdN], [hwN, -(hdN - cN)], [hwN, 0], [hwN, hdN - cN], [hwN - cN, hdN],
    [0, hdN], [-(hwN - cN), hdN], [-hwN, hdN - cN], [-hwN, 0], [-hwN, -(hdN - cN)], [-(hwN - cN), -hdN],
  ].map(([px, pz]) => [RZ.x + px, RZ.z + pz]);
  const halfNeonPts = (side) => [
    [0, -hdN], [side * (hwN - cN), -hdN], [side * hwN, -(hdN - cN)], [side * hwN, 0],
    [side * hwN, hdN - cN], [side * (hwN - cN), hdN], [0, hdN],
  ].map(([px, pz]) => [RZ.x + px, RZ.z + pz]);

  const flagZ = RZ.z - hd - 0.82;
  if (!lay.split) {
    addGlow(RZ.x, RZ.z, lay.neon, RZ.w + 4.2, RZ.d + 3.0, 0.18);
    addDeckPlate(RZ.x, RZ.z, 6.3, lay.neon);
    addDeckLabel(RZ.x, RZ.z, 5.3, 'READY', lay.neon);
    addNeon(fullNeonPts, true, lay.neon, 0);
    addFlag(zone, { x: RZ.x - hw * 0.5, z: flagZ, color: '#00E0A4' });
    addFlag(zone, { x: RZ.x + hw * 0.5, z: flagZ, color: '#00E0A4' });
  } else {
    const matW = RZ.w - 0.6, gap = 0.5;
    const halfW = (matW - gap) / 2;
    lay.halves.forEach((h, i) => {
      const dir = i === 0 ? -1 : 1;             // A = ฝั่งซ้าย (แดง) · B = ฝั่งขวา (น้ำเงิน)
      const cx = RZ.x + dir * (gap / 2 + halfW / 2);
      const neonColor = h.neon || h.color;
      addGlow(cx, RZ.z, neonColor, halfW + 3.2, RZ.d + 2.8, 0.18);
      addDeckPlate(cx, RZ.z, 5.3, neonColor);
      addDeckLabel(cx, RZ.z, 4.3, h.title, neonColor);
      addNeon(halfNeonPts(dir), false, neonColor, dir * 0.7);
      addFlag(zone, { x: RZ.x + dir * hw * 0.5, z: flagZ, color: neonColor });
      // ย้อมพื้นครึ่งฝั่งทีมจาง ๆ + ธงทีมประจำฝั่ง (แดงซ้าย / น้ำเงินขวา · บอสสลับสีตาม layout)
      addHalfWash(zone, RZ, dir, neonColor);
      for (const dz of [-1.7, 1.7]) {
        addTeamBanner(zone, { x: RZ.x + dir * (hw + 0.9), z: RZ.z + dz, color: h.color || neonColor, letter: h.team, side: dir, rotY: -dir * 0.28 });
      }
    });
    addTeamDivider(zone, { x: RZ.x, z1: RZ.z - hd + 0.3, z2: RZ.z + hd - 0.3 });
  }
  parent.add(zone);
}

// ── ไอคอนวาดบน texture: มงกุฎ / เกียร์ (ขาว) ──
function drawCrownGlyph(x, cx, cy, s, color) {
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(cx - s, cy + s * 0.5);
  x.lineTo(cx - s, cy - s * 0.3);
  x.lineTo(cx - s * 0.45, cy + s * 0.12);
  x.lineTo(cx, cy - s * 0.6);
  x.lineTo(cx + s * 0.45, cy + s * 0.12);
  x.lineTo(cx + s, cy - s * 0.3);
  x.lineTo(cx + s, cy + s * 0.5);
  x.closePath();
  x.fill();
  x.fillRect(cx - s, cy + s * 0.5, s * 2, s * 0.28);
  x.beginPath(); x.arc(cx - s, cy - s * 0.42, s * 0.15, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(cx, cy - s * 0.8, s * 0.17, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(cx + s, cy - s * 0.42, s * 0.15, 0, Math.PI * 2); x.fill();
}

function drawGearGlyph(x, cx, cy, s, color, holeColor = null) {
  x.fillStyle = color;
  for (let i = 0; i < 8; i++) {
    x.save();
    x.translate(cx, cy);
    x.rotate((i * Math.PI) / 4);
    x.fillRect(-s * 0.17, -s * 1.08, s * 0.34, s * 0.32);
    x.restore();
  }
  x.beginPath(); x.arc(cx, cy, s * 0.86, 0, Math.PI * 2); x.fill();
  if (holeColor) {
    x.fillStyle = holeColor;
    x.beginPath(); x.arc(cx, cy, s * 0.4, 0, Math.PI * 2); x.fill();
  } else {
    x.save();
    x.globalCompositeOperation = 'destination-out';
    x.beginPath(); x.arc(cx, cy, s * 0.4, 0, Math.PI * 2); x.fill();
    x.restore();
  }
}

// ── texture ด้านบนของแผ่น pad (สไตล์ bold: สีทึบ + ขอบดำ + เงาแข็ง) ──
function padTexture(color, icon, title, sub, dark = false) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const x = c.getContext('2d');
  const cx = S / 2;
  // solid disc
  x.fillStyle = color;
  x.beginPath(); x.arc(cx, cx, 252, 0, Math.PI * 2); x.fill();
  // dotted white ring
  x.strokeStyle = 'rgba(255,255,255,0.92)';
  x.lineWidth = 9;
  x.setLineDash([22, 18]);
  x.beginPath(); x.arc(cx, cx, 196, 0, Math.PI * 2); x.stroke();
  x.setLineDash([]);
  // black outer rim
  x.strokeStyle = '#0B0B12'; x.lineWidth = 20;
  x.beginPath(); x.arc(cx, cx, 240, 0, Math.PI * 2); x.stroke();
  const ink = dark ? '#0B0B12' : '#ffffff';
  const shadow = dark ? 'rgba(255,255,255,0.9)' : '#0B0B12';
  const drawIcon = (col, ox, oy, hole = null) => {
    x.save(); x.translate(ox, oy);
    if (icon === 'crown') drawCrownGlyph(x, cx, 160, 56, col);
    else drawGearGlyph(x, cx, 160, 50, col, hole);
    x.restore();
  };
  // shadow pass (ไม่ใส่ hole เพื่อให้เงาทึบ) — เว้นแต่ gear ต้องใช้สีพื้นแทน hole
  if (icon === 'gear') { drawIcon(shadow, 4, 5, color); drawIcon(ink, 0, 0, color); }
  else { drawIcon(shadow, 4, 5, '#0B0B12'); drawIcon(ink, 0, 0, '#0B0B12'); }
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.font = '900 58px ui-sans-serif, sans-serif';
  if (!dark) { x.strokeStyle = '#0B0B12'; x.lineWidth = 14; x.strokeText(title, cx, 294); }
  x.fillStyle = ink;
  x.fillText(title, cx, 294);
  x.font = '800 25px ui-sans-serif, sans-serif';
  if (!dark) { x.strokeStyle = '#0B0B12'; x.lineWidth = 9; x.strokeText(sub, cx, 348); }
  x.fillStyle = ink;
  x.fillText(sub, cx, 348);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── แผ่นวงกลม Pad มาตรฐาน (START GAME / CUSTOM) — ขอบดำหนา เงาแข็ง ──
function addPad(parent, { x, z, r, color, icon, title, sub, label, labelColor, labelDx = 0, dark = false, labelPos = null, labelW = 4.0 }) {
  const top = new THREE.Mesh(
    new THREE.CircleGeometry(r - 0.08, 64),
    new THREE.MeshBasicMaterial({ map: padTexture(color, icon, title, sub, dark), transparent: true, depthWrite: false })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.set(x, 0.14, z);   // สูงกว่าฝา cylinder ชัดเจน กัน z-fighting
  top.renderOrder = 2;
  parent.add(top);
  const base3d = new THREE.Mesh(
    new THREE.CylinderGeometry(r + 0.16, r + 0.28, 0.16, 64),
    new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.65 })
  );
  base3d.position.set(x, 0.01, z);
  base3d.receiveShadow = true;
  parent.add(base3d);
  // colored ring on top of black base
  const colRing = new THREE.Mesh(
    new THREE.TorusGeometry(r + 0.02, 0.11, 10, 72),
    new THREE.MeshBasicMaterial({ color, fog: false })
  );
  colRing.rotation.x = -Math.PI / 2;
  colRing.position.set(x, 0.115, z);
  parent.add(colRing);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r - 0.02, 0.06, 8, 72), new THREE.MeshBasicMaterial({ color: '#0B0B12', fog: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.17, z);
  parent.add(ring);
  if (label) {
    const lbl = makePadLabel(label, labelColor || '#ffffff');
    if (labelPos) lbl.position.set(labelPos[0], labelPos[1], labelPos[2]);
    else lbl.position.set(x + labelDx, 0.1, z + r + 1.0);
    lbl.scale.set(labelW, labelW * 0.1875, 1);
    parent.add(lbl);
  }
}

// ป้ายคำอธิบายใต้ pad — แคปซูลดำขอบสีสด (bold sticker)
function makePadLabel(text, color = '#FFD600') {
  const t = padLabelTexture(text, color);
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false }));
}

// ป้ายแบบแบนติดทราย (decal) — ใช้กับป้าย CUSTOM ริมโซน
function makePadLabelDecal(text, color = '#FFD600', w = 3.4) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w * 0.1875),
    new THREE.MeshBasicMaterial({ map: padLabelTexture(text, color), transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.06;
  m.renderOrder = 3;
  return m;
}

function padLabelTexture(text, color = '#FFD600') {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 192;
  const x = c.getContext('2d');
  const r = 70;
  // hard shadow
  x.fillStyle = '#0B0B12';
  x.beginPath(); x.roundRect(18, 28, 992, 144, r); x.fill();
  // main pill
  x.fillStyle = '#0B0B12';
  x.beginPath(); x.roundRect(8, 14, 992, 144, r); x.fill();
  x.strokeStyle = color; x.lineWidth = 9;
  x.beginPath(); x.roundRect(8, 14, 992, 144, r); x.stroke();
  let fs = 72;
  x.font = '900 ' + fs + 'px ui-sans-serif, sans-serif';
  const tw = x.measureText(text).width;
  if (tw > 900) fs = Math.max(40, Math.floor(fs * 900 / tw));
  x.fillStyle = '#ffffff';
  x.font = '900 ' + fs + 'px ui-sans-serif, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, 504, 88);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ═══════════════════════════════════════════════════════════════
//  หาดปาร์ตี้ 3D (มีมิติ): ฟ้าไล่เฉด + เมฆลอย + ทะเลไล่สี+คลื่น+โฟม
//  เกาะไกล ๆ + เนินทราย 3D + ต้นปาล์มมีเงา + อุปกรณ์ชายหาด
// ═══════════════════════════════════════════════════════════════
function beachSandTexture(W, D) {
  const S = 1024, H = Math.round(1024 * D / W);
  const c = document.createElement('canvas');
  c.width = S; c.height = H;
  const x = c.getContext('2d');
  // ฐานทรายไล่เฉด (สว่างกลางหาด → เข้มริมทะเล)
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#f6e0ad');
  g.addColorStop(0.14, '#fdeec4');
  g.addColorStop(0.6, '#fef3d2');
  g.addColorStop(1, '#f9e4b0');
  x.fillStyle = g;
  x.fillRect(0, 0, S, H);
  // ริ้วทราย/ลอนคลื่นลม (ชัดขึ้นให้พื้นดูมีผิว ไม่เรียบเหมือนพลาสติก)
  for (let i = 0; i < 34; i++) {
    const y0 = (i / 34) * H + Math.sin(i * 1.7) * 10;
    const bright = i % 2 === 0;
    x.strokeStyle = bright ? 'rgba(255,255,255,0.44)' : 'rgba(217,168,96,0.18)';
    x.lineWidth = 7 + (i % 3) * 3.5;
    x.beginPath();
    for (let px = 0; px <= S; px += 14) {
      const wy = y0 + Math.sin(px * 0.013 + i * 1.3) * 11 + Math.sin(px * 0.031 + i * 0.7) * 4.5;
      if (px === 0) x.moveTo(px, wy); else x.lineTo(px, wy);
    }
    x.stroke();
  }
  // ลอนทรายสั้น ๆ แทรก (เพิ่มรายละเอียดไกล้ ๆ)
  for (let i = 0; i < 46; i++) {
    const sx0 = (i * 173.3) % S, sy0 = ((i * 271.9) % (H - 80)) + 40;
    const len = 90 + (i % 5) * 34;
    x.strokeStyle = i % 2 ? 'rgba(255,255,255,0.32)' : 'rgba(217,168,96,0.14)';
    x.lineWidth = 4 + (i % 3) * 2;
    x.beginPath();
    for (let px = 0; px <= len; px += 10) {
      const wy = sy0 + Math.sin(px * 0.04 + i) * 5;
      if (px === 0) x.moveTo(sx0 + px, wy); else x.lineTo(sx0 + px, wy);
    }
    x.stroke();
  }
  // เม็ดทราย
  for (let i = 0; i < 3000; i++) {
    const px = Math.random() * S, py = Math.random() * H, rr = 0.8 + Math.random() * 2.2;
    x.fillStyle = Math.random() < 0.5 ? 'rgba(214,168,92,0.3)' : 'rgba(255,255,255,0.5)';
    x.beginPath(); x.arc(px, py, rr, 0, Math.PI * 2); x.fill();
  }
  // เปลือกหอย/จุดน่ารัก
  for (let i = 0; i < 40; i++) {
    const px = Math.random() * S, py = Math.random() * H;
    x.fillStyle = ['rgba(251,146,60,0.45)', 'rgba(244,114,182,0.4)', 'rgba(56,189,248,0.4)'][i % 3];
    x.beginPath(); x.ellipse(px, py, 4 + Math.random() * 3, 2.2 + Math.random() * 1.5, Math.random() * 3, 0, Math.PI * 2); x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function skyDomeTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#0a55a6');
  g.addColorStop(0.2, '#0f84d4');
  g.addColorStop(0.36, '#24aeea');
  g.addColorStop(0.45, '#82e2f6');
  g.addColorStop(0.478, '#fff0c2');
  g.addColorStop(0.50, '#ffde96');
  g.addColorStop(0.522, '#82e2f6');
  g.addColorStop(0.64, '#1a9fd8');
  g.addColorStop(0.82, '#0a68b2');
  g.addColorStop(1.0, '#074a87');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function foamTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 128;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 1024, 128);
  const wave = (yBase, amp, freq, phase, lw, alpha) => {
    x.strokeStyle = 'rgba(255,255,255,' + alpha + ')';
    x.lineWidth = lw;
    x.lineCap = 'round';
    x.beginPath();
    for (let px = 0; px <= 1024; px += 8) {
      const wy = yBase + Math.sin(px * freq + phase) * amp + Math.sin(px * freq * 2.3 + phase * 1.7) * amp * 0.35;
      if (px === 0) x.moveTo(px, wy); else x.lineTo(px, wy);
    }
    x.stroke();
  };
  wave(54, 9, 0.022, 0.4, 12, 0.95);
  wave(42, 7, 0.028, 2.1, 6, 0.7);
  wave(70, 6, 0.018, 4.2, 7, 0.6);
  // ฟองเล็ก
  for (let i = 0; i < 90; i++) {
    x.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.5) + ')';
    x.beginPath();
    x.arc(Math.random() * 1024, 40 + Math.random() * 44, 1.5 + Math.random() * 4, 0, Math.PI * 2);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function wetSandTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.35, 'rgba(120,140,160,0.28)');
  g.addColorStop(0.8, 'rgba(90,120,150,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── เมฆ 3D (กลุ่มทรงกลมแบน) ──
function addCloud(parent, x, y, z, s) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#fff7ed', emissiveIntensity: 0.35, fog: false });
  const geo = new THREE.SphereGeometry(1, 14, 10);
  [[0, 0, 0, 1.6], [1.7, 0.12, 0, 1.2], [-1.8, 0.05, 0.2, 1.3], [0.7, 0.55, 0.3, 1.05], [-0.8, 0.48, -0.2, 1.1], [2.9, -0.1, 0, 0.8]].forEach(([cx, cy, cz, r]) => {
    const b = new THREE.Mesh(geo, mat);
    b.position.set(cx, cy, cz);
    b.scale.set(r, r * 0.62, r * 0.82);
    g.add(b);
  });
  g.position.set(x, y, z);
  g.scale.setScalar(s);
  g.userData.isCloud = true;
  g.userData.drift = 0.18 + Math.random() * 0.22;
  parent.add(g);
}

// ── เกาะไกล ๆ (มีต้นปาล์ม) ──
function addIsland(parent, x, z, s) {
  const g = new THREE.Group();
  const sand = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10), new THREE.MeshStandardMaterial({ color: '#fcd34d', roughness: 0.9 }));
  sand.scale.set(3.2 * s, 0.62 * s, 1.7 * s);
  sand.position.y = 0.15 * s;
  g.add(sand);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.85 }));
  hill.scale.set(1.9 * s, 0.95 * s, 1.2 * s);
  hill.position.set(0.3 * s, 0.62 * s, -0.15 * s);
  g.add(hill);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.09 * s, 2.0 * s, 6), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 }));
  trunk.position.set(-0.9 * s, 1.45 * s, 0.05 * s);
  trunk.rotation.z = 0.22;
  g.add(trunk);
  for (let k = 0; k < 6; k++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.2 * s, 1.35 * s, 5), new THREE.MeshStandardMaterial({ color: k % 2 ? '#15803d' : '#22c55e', roughness: 0.7 }));
    leaf.position.set(-1.12 * s, 2.5 * s, 0.05 * s);
    leaf.rotation.z = Math.cos(k * 1.05) * 1.25;
    leaf.rotation.x = Math.sin(k * 1.05) * 0.7;
    leaf.rotation.y = k * 0.5;
    g.add(leaf);
  }
  g.position.set(x, 0, z);
  parent.add(g);
}

// ── ริบบอนโค้งตามแนวชายฝั่ง: edge1 = ฝั่งทราย (v=1), edge2 = ฝั่งทะเล (v=0) ──
const BAY_HALF_W = 14.2;
function bayShore(x) { return shoreZ(x); }
function shoreRibbonGeometry(xMin, xMax, zEdge1Fn, zEdge2Fn, { segs = 64, uRepeat = 1, c1 = null, c2 = null } = {}) {
  const pos = [], uv = [], idx = [], col = [];
  const col1 = c1 ? new THREE.Color(c1) : null, col2 = c2 ? new THREE.Color(c2) : null;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const x = xMin + (xMax - xMin) * t;
    pos.push(x, 0, zEdge1Fn(x), x, 0, zEdge2Fn(x));
    uv.push(t * uRepeat, 1, t * uRepeat, 0);
    if (col1) { col.push(col1.r, col1.g, col1.b, col2.r, col2.g, col2.b); }
    if (i < segs) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (col1) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ── ทะเล 3D: ผืนน้ำไล่สี (เข้มไกล → ฟ้าใสใกล้ฝั่ง) + อ่าวเสี้ยวโค้ง + โฟมริบฝั่ง ──
function buildOcean(parent) {
  const foamTex = foamTexture();
  foamTex.wrapS = THREE.RepeatWrapping;

  // 1) ผืนทะเลไกล (ขอบฝั่งตรงเริ่มที่ z = −7.4 — เวฟจะถูก fade เป็น 0 ใกล้ขอบใน App.js)
  const oceanGeo = new THREE.PlaneGeometry(190, 120, 64, 40);
  oceanGeo.rotateX(-Math.PI / 2);
  const pos = oceanGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cFar = new THREE.Color('#075985'), cMid = new THREE.Color('#0ea5e9'), cNear = new THREE.Color('#67e8f9');
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);           // -60 (ไกล) .. +60 (ใกล้ฝั่ง)
    const tt = Math.min(1, Math.max(0, (z + 60) / 120));
    if (tt < 0.55) tmp.copy(cFar).lerp(cMid, tt / 0.55);
    else tmp.copy(cMid).lerp(cNear, (tt - 0.55) / 0.45);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  oceanGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ocean = new THREE.Mesh(oceanGeo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.22, metalness: 0.22, color: '#ffffff',
  }));
  ocean.position.set(0, 0.02, -67.4);   // world z: −127.4 .. −7.4
  ocean.receiveShadow = true;
  ocean.userData.isOcean = true;
  parent.add(ocean);

  // 2) น้ำตื้นในอ่าวเสี้ยว — ไล่สีจากริมฝั่ง (ฟ้าใสมาก) ไปรวมกับผืนทะเล (สีเดียวกับขอบ ocean)
  const bay = new THREE.Mesh(
    shoreRibbonGeometry(-BAY_HALF_W, BAY_HALF_W, (x) => bayShore(x) - 0.02, (x) => bayShore(x) - 3.3, { segs: 64, c1: '#cffafe', c2: '#67e8f9' }),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.15, color: '#ffffff' })
  );
  bay.position.y = 0.03;
  bay.receiveShadow = true;
  parent.add(bay);

  // 3) แถบคลื่นเงา (specular streaks) บนผิวน้ำไกล
  for (let i = 0; i < 4; i++) {
    const geo = new THREE.PlaneGeometry(58, 2.4, 32, 1);
    geo.rotateX(-Math.PI / 2);
    const baseOp = 0.2 - i * 0.03;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: baseOp, depthWrite: false, color: '#e0f2fe' }));
    m.position.set((i % 2 ? 1 : -1) * 6, 0.2, -19 - i * 8.5);
    m.userData = { isFoam: true, phase: i * 1.9, baseZ: m.position.z, baseOpacity: baseOp, opAmp: 0.07, sway: 0.6, uTex: true };
    parent.add(m);
  }

  // 4) โฟมคลื่นโค้งริมฝั่ง 3 ชั้น (ตามแนวอ่าวเสี้ยว)
  const layers = [
    { near: 0.42, far: 0.06, y: 0.052, op: 0.98, ph: 0.6, u: 5.2, sway: 0.3, opAmp: 0.06 },
    { near: 0.16, far: -0.95, y: 0.05, op: 0.92, ph: 0, u: 4.2, sway: 0.24, opAmp: 0.14 },
    { near: -0.6, far: -1.5, y: 0.062, op: 0.62, ph: 1.7, u: 3.4, sway: 0.2, opAmp: 0.16 },
    { near: -1.3, far: -2.05, y: 0.074, op: 0.42, ph: 3.2, u: 2.8, sway: 0.16, opAmp: 0.16 },
  ];
  layers.forEach((L, i) => {
    const geo = shoreRibbonGeometry(-BAY_HALF_W, BAY_HALF_W,
      (x) => bayShore(x) + L.near, (x) => bayShore(x) + L.far, { segs: 72, uRepeat: L.u });
    const foam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      map: foamTex, transparent: true, opacity: L.op, depthWrite: false, color: '#ffffff',
    }));
    foam.position.y = L.y;
    foam.renderOrder = 1;
    foam.userData = { isFoam: true, phase: L.ph, baseZ: 0, baseOpacity: L.op, opAmp: L.opAmp ?? 0.16, sway: L.sway ?? 0.2 };
    parent.add(foam);
  });
  return ocean;
}

// ── ต้นปาล์ม (ลำต้นโค้ง + ใบมีมิติ + เงา) ──
function addPalm(parent, x, z, scale = 1, lean = 0.16, baseY = 0) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#9a5b2e', roughness: 0.85 });
  const segs = 6;
  let px = 0, py = 0;
  for (let i = 0; i < segs; i++) {
    const hSeg = 0.62 * scale;
    const r0 = (0.2 - i * 0.018) * scale, r1 = (0.19 - i * 0.018) * scale;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, hSeg, 10), trunkMat);
    px += lean * i * 0.1 * scale;
    seg.position.set(px, py + hSeg / 2, 0);
    seg.rotation.z = -lean * i * 0.12;
    seg.castShadow = true;
    g.add(seg);
    py += hSeg;
  }
  const topX = px, topY = py;
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + k * 0.22;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.26 * scale, 2.0 * scale, 6),
      new THREE.MeshStandardMaterial({ color: k % 2 === 0 ? '#12b76a' : '#2ed47f', roughness: 0.5, side: THREE.DoubleSide })
    );
    leaf.scale.set(1, 1, 0.34);
    leaf.position.set(topX + Math.cos(a) * 0.72 * scale, topY + 0.22 * scale, Math.sin(a) * 0.72 * scale);
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a;
    leaf.rotation.z = -1.15 + Math.sin(k * 2.1) * 0.14;
    leaf.castShadow = true;
    g.add(leaf);
  }
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * Math.PI * 2 + 0.3;
    const coconut = new THREE.Mesh(new THREE.SphereGeometry(0.17 * scale, 10, 8), new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.5 }));
    coconut.position.set(topX + Math.cos(a) * 0.34 * scale, topY - 0.1 * scale, Math.sin(a) * 0.34 * scale);
    coconut.castShadow = true;
    g.add(coconut);
  }
  g.position.set(x, baseY, z);
  g.userData.isPalm = true;
  g.userData.phase = x * 0.37 + z * 0.21;
  parent.add(g);
}

// ── ร่มชายหาด (มีเงา) ──
function addUmbrella(parent, x, z, color, s = 1) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.8, 8), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.5 }));
  pole.position.y = 1.4;
  pole.castShadow = true;
  g.add(pole);
  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.55, 0.62, 16),
    new THREE.MeshStandardMaterial({ color, roughness: 0.4, side: THREE.DoubleSide })
  );
  canopy.position.y = 2.72;
  canopy.castShadow = true;
  g.add(canopy);
  // แถบสีขาวบนร่ม
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.4, 16), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4, side: THREE.DoubleSide }));
  cap.position.y = 2.86;
  g.add(cap);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.3 }));
  tip.position.y = 3.12;
  g.add(tip);
  g.position.set(x, 0, z);
  g.scale.setScalar(s);
  parent.add(g);
}

// ── บีชบอล (มีเงา) ──
function addBeachBall(parent, x, z) {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 16), new THREE.MeshStandardMaterial({ color: '#f1d68a', roughness: 0.25 }));
  ball.castShadow = true;
  g.add(ball);
  const stripeB = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.08, 8, 24), new THREE.MeshStandardMaterial({ color: '#e8a598', roughness: 0.3 }));
  stripeB.rotation.x = Math.PI / 2;
  stripeB.rotation.y = 0.6;
  stripeB.castShadow = true;
  g.add(stripeB);
  const stripeW = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.06, 8, 20), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
  stripeW.rotation.x = Math.PI / 3;
  stripeW.rotation.y = 2.2;
  g.add(stripeW);
  g.position.set(x, 0.38, z);
  parent.add(g);
}

// ── ไม้กระดานโต้คลื่น ──
function addSurfboard(parent, x, z, rotY, color, stripe) {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.75, 6, 14), new THREE.MeshStandardMaterial({ color, roughness: 0.32 }));
  board.scale.set(1, 1, 0.15);
  board.position.y = 1.22;
  board.rotation.z = 0.2;
  board.castShadow = true;
  g.add(board);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.07), new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.4 }));
  st.position.set(-0.005, 1.22, 0.04);
  st.rotation.z = 0.2;
  g.add(st);
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  parent.add(g);
}

// ── ดาวทะเล (Extrude) ──
function addStarfish(parent, x, z, r, color, rot = 0) {
  const shape = new THREE.Shape();
  const pts = 5;
  for (let i = 0; i < pts * 2; i++) {
    const ang = (i / (pts * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.42;
    const sx = Math.cos(ang) * rr, sy = Math.sin(ang) * rr;
    if (i === 0) shape.moveTo(sx, sy); else shape.lineTo(sx, sy);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
  m.position.set(x, 0.02, z);
  m.rotation.y = rot;
  m.castShadow = true;
  parent.add(m);
}

function addShell(parent, x, z, color, rot = 0, s = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.18 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.4 }));
  body.scale.set(1.25, 0.75, 1);
  body.castShadow = true;
  g.add(body);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.06 * s, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, metalness: 0.3 }));
  pearl.position.set(0, 0.1 * s, 0.02);
  g.add(pearl);
  g.position.set(x, 0, z);
  g.rotation.y = rot;
  parent.add(g);
}

// ── ธงสามเหลี่ยมแขวน (bunting) ──
function addBunting(parent, x1, y1, z1, x2, y2, z2, sag, count) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push(new THREE.Vector3(
      x1 + (x2 - x1) * t,
      y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * sag,
      z1 + (z2 - z1) * t
    ));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.025, 5), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.6 }));
  parent.add(rope);
  const cols = ['#e8a598', '#f1dc9a', '#a9d3b8', '#a6c6e4', '#ecc0d2', '#c9b8e0'];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const p = curve.getPoint(t);
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 3), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.5, side: THREE.DoubleSide }));
    flag.position.set(p.x, p.y - 0.24, p.z);
    flag.rotation.x = Math.PI;
    flag.userData.isBuntingFlag = true;
    flag.userData.phase = i * 0.55;
    parent.add(flag);
  }
}

// ── เนินทราย 3D: เนินทรายกลม ๆ หลายลูก ──
function addDune(parent, x, z, sx, sy, sz, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.MeshStandardMaterial({ color, roughness: 0.9 }));
  m.scale.set(sx, sy, sz);
  m.position.set(x, 0, z);
  m.receiveShadow = true;
  m.castShadow = true;
  parent.add(m);
}

// ── ลูกศรนำทางบนทราย (สไตล์ bold: ขอบดำ + สีสด) ──
const _arrowTexCache = new Map();
function arrowTrailTexture(color) {
  if (_arrowTexCache.has(color)) return _arrowTexCache.get(color);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.lineJoin = 'round';
  x.beginPath();
  x.moveTo(64, 12); x.lineTo(114, 62); x.lineTo(84, 62); x.lineTo(84, 114);
  x.lineTo(44, 114); x.lineTo(44, 62); x.lineTo(14, 62); x.closePath();
  x.fillStyle = color; x.fill();
  x.strokeStyle = '#0B0B12'; x.lineWidth = 13; x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  _arrowTexCache.set(color, t);
  return t;
}
function addStepTrail(parent, x1, z1, x2, z2, color = '#FFD600', opacity = 1, n = 5) {
  const dx = x2 - x1, dz = z2 - z1;
  const ang = Math.atan2(-dx, -dz);
  const geo = new THREE.PlaneGeometry(0.82, 0.82);
  const mat = new THREE.MeshBasicMaterial({ map: arrowTrailTexture(color), transparent: true, opacity, depthWrite: false });
  for (let i = 0; i < n; i++) {
    const t = 0.12 + (0.76 * i) / Math.max(1, n - 1);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ang;
    m.position.set(x1 + dx * t, 0.055, z1 + dz * t);
    parent.add(m);
  }
}

// ── ลูกศรนำทางแบบโค้ง (ตามเส้นทางเดินจริง) ──
function addCurvedStepTrail(parent, x1, z1, x2, z2, bow, color = '#FFD600', opacity = 1, n = 4, size = 0.78) {
  const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len, nz = dx / len;
  const cx = mx + nx * bow, cz = mz + nz * bow;
  const geo = new THREE.PlaneGeometry(size, size);
  const mat = new THREE.MeshBasicMaterial({ map: arrowTrailTexture(color), transparent: true, opacity, depthWrite: false });
  for (let i = 0; i < n; i++) {
    const t = 0.14 + (0.72 * i) / Math.max(1, n - 1);
    const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    const px = a * x1 + b * cx + c * x2, pz = a * z1 + b * cz + c * z2;
    const tx = 2 * (1 - t) * (cx - x1) + 2 * t * (x2 - cx);
    const tz = 2 * (1 - t) * (cz - z1) + 2 * t * (z2 - cz);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.atan2(-tx, -tz);
    m.position.set(px, 0.055, pz);
    parent.add(m);
  }
}

// ── ไม้กระดานท่าเรือ: แผ่นกระดานเรียงขวาง + คานรอง + เสาเข็ม + ราวเชือก + โคม + วงชูชีพ ──
function addPier(parent, { x = 0, zRoot = -3.15, zLandingEnd = -5.75, zEnd = -13.2, w = 2.5, landingW = 3.8, y = 0.36 } = {}) {
  const g = new THREE.Group();
  const rnd = (() => { let s = 7; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();
  const woods = ['#b45309', '#c2703a', '#a16207', '#bd7a3c', '#9a5b1b'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 }));
  const plankGeo = new THREE.BoxGeometry(1, 0.13, 0.4);

  // แผ่นกระดานนั่งเล่น (landing) ตรงโคนท่า
  for (let z = zRoot - 0.22; z > zLandingEnd; z -= 0.47) {
    const p = new THREE.Mesh(plankGeo, woods[Math.floor(rnd() * woods.length)]);
    p.scale.x = landingW + (rnd() - 0.5) * 0.16;
    p.position.set(x + (rnd() - 0.5) * 0.08, y - 0.065, z);
    p.castShadow = true; p.receiveShadow = true;
    g.add(p);
  }
  // แผ่นกระดานทางเดินยาวออกไปกลางทะเล
  for (let z = zLandingEnd - 0.02; z > zEnd; z -= 0.47) {
    const p = new THREE.Mesh(plankGeo, woods[Math.floor(rnd() * woods.length)]);
    p.scale.x = w + (rnd() - 0.5) * 0.14;
    p.position.set(x + (rnd() - 0.5) * 0.07, y - 0.065, z);
    p.castShadow = true; p.receiveShadow = true;
    g.add(p);
  }
  // คานรองใต้กระดาน
  const beamMat = new THREE.MeshStandardMaterial({ color: '#6b3f14', roughness: 0.85 });
  const landLen = zRoot - zLandingEnd;
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, landLen), beamMat);
    b.position.set(x + sx * (landingW / 2 - 0.32), y - 0.25, (zRoot + zLandingEnd) / 2);
    g.add(b);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, zLandingEnd - zEnd), beamMat);
    b2.position.set(x + sx * (w / 2 - 0.26), y - 0.25, (zLandingEnd + zEnd) / 2);
    g.add(b2);
  }
  // เสาเข็ม + ราวเชือก + โคมไฟ
  const postMat = new THREE.MeshStandardMaterial({ color: '#7c4a1e', roughness: 0.88 });
  const postGeo = new THREE.CylinderGeometry(0.105, 0.135, 2.0, 8);
  const postTop = y + 1.38;
  const addPost = (px, pz, tall = 0) => {
    const p = new THREE.Mesh(postGeo, postMat);
    p.scale.y = (2.0 + tall) / 2.0;
    p.position.set(px, y - 0.5 + (2.0 + tall) / 2, pz);
    p.castShadow = true;
    g.add(p);
    return postTop + tall;
  };
  // เสามุม landing (โผล่พ้นน้ำเป็นทุ่นผูกเรือ)
  for (const sx of [-1, 1]) for (const pz of [zRoot - 0.18, zLandingEnd]) addPost(x + sx * (landingW / 2 - 0.14), pz, 0.18);
  const walkPosts = [];
  for (let pz = zLandingEnd - 1.55; pz > zEnd + 0.2; pz -= 1.75) {
    for (const sx of [-1, 1]) walkPosts.push({ sx, pz, top: addPost(x + sx * (w / 2 - 0.1), pz) });
  }
  // เชือกพาดเสาแต่ละฝั่ง (โค้งย้อย)
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.75 });
  for (const sx of [-1, 1]) {
    const side = walkPosts.filter((p) => p.sx === sx);
    for (let k = 0; k < side.length - 1; k++) {
      const a = side[k], b = side[k + 1];
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x + sx * (w / 2 - 0.1), a.top - 0.12, a.pz),
        new THREE.Vector3(x + sx * (w / 2 - 0.1), (a.top + b.top) / 2 - 0.42, (a.pz + b.pz) / 2),
        new THREE.Vector3(x + sx * (w / 2 - 0.1), b.top - 0.12, b.pz)
      );
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.034, 5), ropeMat);
      rope.castShadow = true;
      g.add(rope);
    }
  }
  // โคมไฟบนยอดเสา (2 คู่: ต้นทางเดิน + ปลายท่า)
  const lampGlass = new THREE.MeshBasicMaterial({ color: '#fff3a3', fog: false });
  const lampCap = new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.6 });
  const haloMat = new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.22, depthWrite: false, fog: false });
  const lampPosts = walkPosts.filter((p) => Math.abs(p.pz - (zLandingEnd - 1.55)) < 0.1 || p.pz < zEnd + 1.2);
  lampPosts.forEach((p, i) => {
    const px = x + p.sx * (w / 2 - 0.1), py = p.top + 0.3;
    const glass = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), lampGlass);
    glass.position.set(px, py, p.pz); g.add(glass);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 10), lampCap);
    cap.position.set(px, py + 0.2, p.pz); g.add(cap);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), haloMat);
    halo.position.set(px, py, p.pz); g.add(halo);
    halo.userData = { isLampHalo: true, phase: i * 1.7 };
  });
  // วงชูชีพแขวนเสาฝั่งขวาใกล้ทางลงบันได
  const buoy = new THREE.Group();
  const ringW = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.09, 10, 24), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
  buoy.add(ringW);
  for (let k = 0; k < 4; k++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.094, 8, 8, Math.PI * 0.22), new THREE.MeshStandardMaterial({ color: '#FF3B30', roughness: 0.5 }));
    seg.rotation.z = k * Math.PI / 2 + 0.2;
    buoy.add(seg);
  }
  buoy.rotation.y = Math.PI / 2;
  buoy.position.set(x + (w / 2 - 0.1) + 0.16, y + 0.62, zLandingEnd - 1.55);
  g.add(buoy);

  g.userData.walkPosts = walkPosts.map((p) => ({ x: x + p.sx * (w / 2 - 0.1), top: p.top, z: p.pz }));
  parent.add(g);
  return g;
}

// ── ป้ายไม้จริง (board + สองเสา) สำหรับ START GAME ที่ landing ท่าเรือ ──
function woodSignTexture(title, sub, color = '#FFD600') {
  const c = document.createElement('canvas');
  c.width = 768; c.height = 272;
  const x = c.getContext('2d');
  // hard shadow + board
  x.fillStyle = 'rgba(11,11,18,0.45)';
  x.beginPath(); x.roundRect(24, 30, 730, 230, 26); x.fill();
  x.fillStyle = color;
  x.beginPath(); x.roundRect(12, 14, 730, 230, 26); x.fill();
  x.strokeStyle = '#0B0B12'; x.lineWidth = 16; x.lineJoin = 'round';
  x.beginPath(); x.roundRect(12, 14, 730, 230, 26); x.stroke();
  x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 5;
  x.beginPath(); x.roundRect(32, 34, 690, 190, 16); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '900 112px ui-sans-serif, sans-serif';
  x.lineJoin = 'round'; x.strokeStyle = '#ffffff'; x.lineWidth = 16;
  x.strokeText(title, 377, 96); x.fillStyle = '#0B0B12'; x.fillText(title, 377, 96);
  // sub pill
  x.font = '800 42px ui-sans-serif, sans-serif';
  let sfs = 42;
  if (x.measureText(sub).width > 620) sfs = Math.floor(42 * 620 / x.measureText(sub).width);
  x.font = '800 ' + sfs + 'px ui-sans-serif, sans-serif';
  const tw = x.measureText(sub).width + 54;
  x.fillStyle = '#0B0B12';
  x.beginPath(); x.roundRect(377 - tw / 2, 156, tw, 64, 32); x.fill();
  x.fillStyle = '#ffffff'; x.fillText(sub, 377, 189);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function addWoodSign(parent, { x = 0, y = 0.38, z = -4.6, rotY = 0, w = 3.1, h = 1.1, title = 'READY ZONE', sub = 'ยืนบนลานไม้ = พร้อมเล่น', color = '#00E0A4' } = {}) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#7c4a1e', roughness: 0.86 });
  const lift = 0.72;                         // ยกป้ายให้พ้นแนวราวเชือก/ขอบลาน
  const postH = h + lift + 0.62;
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, postH, 8), postMat);
    post.position.set(sx * w * 0.34, postH / 2 - 0.08, 0);
    post.castShadow = true; g.add(post);
  }
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), new THREE.MeshStandardMaterial({ color: '#8a5524', roughness: 0.8 }));
  board.position.set(0, h / 2 + lift, 0.0); board.castShadow = true; g.add(board);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.06, h + 0.06), new THREE.MeshBasicMaterial({ map: woodSignTexture(title, sub, color) }));
  face.position.set(0, h / 2 + lift, 0.075); g.add(face);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
  return g;
}

// ── เรือพายผูกกับท่าเรือ (ลอยน้ำ โคลงเบา ๆ) ──
function addMooredRowboat(parent, { x, z, rotY = 0.4, hullColor = '#FF3B30', accent = '#ffffff', s = 1 } = {}) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.95);
  shape.quadraticCurveTo(0.44, 0.4, 0.4, -0.5);
  shape.lineTo(0.3, -0.85); shape.lineTo(-0.3, -0.85); shape.lineTo(-0.4, -0.5);
  shape.quadraticCurveTo(-0.44, 0.4, 0, 0.95);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.42, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 16 });
  const hull = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.55 }));
  hull.rotation.x = -Math.PI / 2; hull.position.set(0, 0.05, 0.85); hull.castShadow = true; g.add(hull);
  // ขอบเรือขาว + พื้นไม้ + ม้านั่ง
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 1.35), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.8 }));
  floor.position.set(0, 0.3, 0.0); g.add(floor);
  for (const bz of [-0.3, 0.32]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.16), new THREE.MeshStandardMaterial({ color: accent, roughness: 0.6 }));
    bench.position.set(0, 0.44, bz); g.add(bench);
  }
  g.scale.setScalar(s);
  g.position.set(x, 0.05, z);
  g.rotation.y = rotY;
  g.userData = { isBoat: true, baseY: 0.05, baseRotZ: 0, phase: 1.3 };
  parent.add(g);
  return g;
}

// ── เรือหัวโทง (long-tail boat) ขึ้นหาดบน headland ฝั่งซ้าย + ผูกโบว์หลากสีที่หัวเรือ ──
function addLongTailBoat(parent, { x, z, rotY = 0.6, s = 1, hullColor = '#1d4ed8', baseY = 0.16 } = {}) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 2.15);
  shape.quadraticCurveTo(0.55, 1.5, 0.62, 0.2);
  shape.quadraticCurveTo(0.62, -0.9, 0.42, -1.55);
  shape.lineTo(-0.42, -1.55);
  shape.quadraticCurveTo(-0.62, -0.9, -0.62, 0.2);
  shape.quadraticCurveTo(-0.55, 1.5, 0, 2.15);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.56, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 18 });
  const hull = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.5 }));
  hull.rotation.x = -Math.PI / 2; hull.position.set(0, 0.06, 1.55); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
  // แถบสีขาว-แดงข้างเรือ
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.12, 0.9), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }));
  stripe.position.set(0, 0.5, -0.1); g.add(stripe);
  const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 0.42), new THREE.MeshStandardMaterial({ color: '#FF3B30', roughness: 0.5 }));
  stripe2.position.set(0, 0.56, -0.1); g.add(stripe2);
  // พื้นไม้ + ม้านั่ง
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 2.5), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.85 }));
  floor.position.set(0, 0.46, 0.0); g.add(floor);
  for (const bz of [-0.7, 0.05, 0.72]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 0.22), new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.7 }));
    bench.position.set(0, 0.62, bz); g.add(bench);
  }
  // หัวเรือเชิดสูง + พู่ผ้าหลากสี
  const prow = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.1, 2.2, 8), new THREE.MeshStandardMaterial({ color: '#7c4a1e', roughness: 0.8 }));
  prow.position.set(0, 1.35, -1.72); prow.rotation.x = -0.34; prow.castShadow = true; g.add(prow);
  const ribCols = ['#FF3B30', '#FFD600', '#FF2D87', '#00E5FF', '#22c55e', '#f97316'];
  for (let k = 0; k < 6; k++) {
    const rib = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.62), new THREE.MeshStandardMaterial({ color: ribCols[k], roughness: 0.6, side: THREE.DoubleSide }));
    rib.position.set((k - 2.5) * 0.055, 2.32 - Math.abs(k - 2.5) * 0.04, -1.98 - (k - 2.5) * 0.02);
    rib.rotation.x = -0.34 + Math.sin(k * 1.7) * 0.12;
    rib.rotation.z = (k - 2.5) * 0.06;
    g.add(rib);
  }
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#FF2D87', roughness: 0.6 }));
  pom.position.set(0, 2.5, -2.02); g.add(pom);
  // เครื่องยนต์ท้ายเรือ (pole + propeller)
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 8), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.3 }));
  pole.position.set(0, 0.85, 2.25); pole.rotation.x = 0.62; g.add(pole);
  const prop = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.5 }));
  prop.rotation.x = Math.PI / 2; prop.position.set(0, 0.18, 3.18); g.add(prop);
  // วางขึ้นหาด: หัวเรือชี้ขึ้นฝั่ง/ทะเลตาม rotY และเชิดหัวขึ้นเล็กน้อย
  g.scale.setScalar(s);
  g.position.set(x, baseY, z);
  g.rotation.order = 'YXZ';
  g.rotation.y = rotY;
  g.rotation.x = 0.1;
  g.rotation.z = -0.12;
  parent.add(g);
  return g;
}

// ── ประภาคารบนเกาะกลางทะเล (ป้ายตาชี้นำสายตา) ──
function addLighthouse(parent, { x, z, baseY = 0, s = 1 } = {}) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
  const red = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.55 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15 * s, 1.4 * s, 0.7 * s, 18), new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.8 }));
  plinth.position.y = 0.35 * s; plinth.castShadow = true; g.add(plinth);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.58 * s, 0.95 * s, 5.0 * s, 20), white);
  tower.position.y = 3.2 * s; tower.castShadow = true; g.add(tower);
  for (const [by, r0, r1] of [[1.75, 0.86, 0.91], [3.55, 0.66, 0.71]]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(r1 * s, r0 * s, 0.8 * s, 20), red);
    band.position.y = by * s; g.add(band);
  }
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.98 * s, 0.98 * s, 0.16 * s, 20), dark);
  gallery.position.y = 5.78 * s; g.add(gallery);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(0.9 * s, 0.045 * s, 6, 24), dark);
  rail.rotation.x = Math.PI / 2; rail.position.y = 6.32 * s; g.add(rail);
  const lampRoom = new THREE.Mesh(new THREE.CylinderGeometry(0.52 * s, 0.52 * s, 0.86 * s, 16), new THREE.MeshBasicMaterial({ color: '#ffe066', fog: false }));
  lampRoom.position.y = 6.3 * s; g.add(lampRoom);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.36 * s, 12, 10), new THREE.MeshBasicMaterial({ color: '#fffbe6', fog: false }));
  core.position.y = 6.3 * s; g.add(core);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.76 * s, 0.95 * s, 16), red);
  roof.position.y = 7.24 * s; roof.castShadow = true; g.add(roof);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.12 * s, 8, 6), dark);
  finial.position.y = 7.78 * s; g.add(finial);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1.25 * s, 16, 12), new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.22, depthWrite: false, fog: false }));
  halo.position.y = 6.3 * s; g.add(halo);
  g.position.set(x, baseY, z);
  g.userData = { isLighthouse: true, phase: 0.4, halo };
  parent.add(g);
  return g;
}

// ── นกนางนวลเกาะเสา (หันหัวไปมา) ──
function addPerchedGull(parent, { x, y, z, rotY = 0, s = 1 } = {}) {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  const greyMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), whiteMat);
  body.scale.set(0.85, 0.8, 1.35); body.position.y = 0.2; g.add(body);
  for (const sd of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), greyMat);
    wing.scale.set(0.35, 0.6, 1.2); wing.position.set(sd * 0.15, 0.22, -0.04); g.add(wing);
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 6), greyMat);
  tail.rotation.x = -Math.PI / 2 - 0.25; tail.position.set(0, 0.22, -0.34); g.add(tail);
  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), whiteMat);
  skull.position.y = 0.07; head.add(skull);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.17, 6), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.5 }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.05, 0.17); head.add(beak);
  for (const sd of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 5), new THREE.MeshStandardMaterial({ color: '#0B0B12' }));
    eye.position.set(sd * 0.055, 0.09, 0.085); head.add(eye);
  }
  head.position.set(0, 0.36, 0.16); g.add(head);
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  g.scale.setScalar(s);
  g.userData = { isPerchedGull: true, phase: x * 1.7 + z, head, baseRotY: rotY, baseY: y };
  parent.add(g);
  return g;
}

// ── เสาไผ่สูงสำหรับผูกป้ายธง (bunting) ริมหัวหาด ──
function addBuntingPole(parent, x, z, h = 4.3, color = '#b45309') {
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, h, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
  pole.position.set(x, h / 2, z); pole.castShadow = true; parent.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#FFD600', roughness: 0.4 }));
  knob.position.set(x, h + 0.05, z); parent.add(knob);
  return { x, y: h, z };
}

// ═══════════════════════════════════════════════════════════════
//  โมเดลเสริมให้ทะเล/หาดมีชีวิตชีวา (ปราสาททราย, เก้าอี้ผ้าใบ, นกนางนวล,
//  ปลากระโดด, ว่าว, เรือใบแล่น, ประกายน้ำ)
// ═══════════════════════════════════════════════════════════════
function addSandcastle(parent, x, z, s = 1) {
  const g = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({ color: '#ecd39a', roughness: 0.88 });
  const sandDark = new THREE.MeshStandardMaterial({ color: '#d9b77c', roughness: 0.88 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82 * s, 1.02 * s, 0.36 * s, 18), sandMat);
  base.position.y = 0.18 * s; base.castShadow = true; base.receiveShadow = true; g.add(base);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * s, 0.48 * s, 0.95 * s, 14), sandMat);
  tower.position.y = 0.75 * s; tower.castShadow = true; g.add(tower);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.44 * s, 0.55 * s, 14), sandDark);
  roof.position.y = 1.48 * s; roof.castShadow = true; g.add(roof);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const tx = Math.cos(a) * 0.66 * s, tz = Math.sin(a) * 0.66 * s;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 0.27 * s, 0.66 * s, 10), sandMat);
    t.position.set(tx, 0.52 * s, tz); t.castShadow = true; g.add(t);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.26 * s, 0.36 * s, 10), sandDark);
    c.position.set(tx, 1.03 * s, tz); c.castShadow = true; g.add(c);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.28 * s, 0.44 * s, 0.1 * s), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.8 }));
  door.position.set(0, 0.4 * s, 0.42 * s); g.add(door);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.03 * s, 1.0 * s, 6), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.6 }));
  pole.position.set(0, 2.15 * s, 0); g.add(pole);
  const fs = new THREE.Shape();
  fs.moveTo(0, 0); fs.lineTo(0.56 * s, 0.2 * s); fs.lineTo(0, 0.4 * s); fs.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(fs), new THREE.MeshStandardMaterial({ color: '#e8a598', side: THREE.DoubleSide, roughness: 0.5 }));
  flag.position.set(0.02 * s, 2.3 * s, 0);
  flag.userData.isBuntingFlag = true; flag.userData.phase = x * 0.7; flag.userData.sway = 0.35;
  g.add(flag);
  g.position.set(x, 0, z); g.scale.setScalar(s);
  parent.add(g);
  return g;
}

// เก้าอี้ผ้าใบชายหาด (โครงดำ + ผ้าสีสด)
function addDeckChair(parent, x, z, rotY, color) {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.55 });
  const fabric = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 1.35), fabric);
  seat.position.set(0, 0.46, 0.05); seat.rotation.x = -0.1; seat.castShadow = true; g.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 0.95), fabric);
  back.position.set(0, 0.74, -0.92); back.rotation.x = -0.95; back.castShadow = true; g.add(back);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.34), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 }));
  head.position.set(0, 1.02, -1.16); head.rotation.x = -0.95; g.add(head);
  // frame legs (black bars)
  [[-0.42, 0.24, 0.55], [0.42, 0.24, 0.55], [-0.42, 0.3, -0.55], [0.42, 0.3, -0.55]].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, ly + 0.2, 0.07), frameMat);
    leg.position.set(lx, ly / 2 + 0.05, lz); leg.castShadow = true; g.add(leg);
  });
  g.position.set(x, 0, z); g.rotation.y = rotY;
  parent.add(g);
  return g;
}

// นกนางนวล (บินวนเหนือทะเล + กระพือปีก)
function addSeagull(parent, { cx = -4, cz = -22, rx = 9, rz = 4.5, y = 6.2, speed = 0.42, phase = 0, size = 1 }) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 });
  const grey = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), white);
  body.scale.set(0.8, 0.72, 1.9); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), white);
  head.position.set(0, 0.12, 0.42); g.add(head);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), new THREE.MeshStandardMaterial({ color: '#FFD600', roughness: 0.5 }));
  beak.rotation.x = Math.PI / 2; beak.position.set(0, 0.1, 0.58); g.add(beak);
  const wings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(0.12 * side, 0.06, 0);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.035, 0.34), white);
    wing.position.x = 0.475 * side; pivot.add(wing);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.26), grey);
    tip.position.x = 1.02 * side; pivot.add(tip);
    g.add(pivot); wings.push({ pivot, side });
  }
  g.scale.setScalar(size);
  g.userData = { isGull: true, cx, cz, rx, rz, y, speed, phase, wings };
  parent.add(g);
}

// ปลากระโดด + วงน้ำกระเพื่อม
function addJumpFish(parent, { x, z, color = '#FF7A00', length = 2.1, dir = 1, period = 5.5, phase = 0, height = 1.35 }) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.32, metalness: 0.15 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), mat);
  body.scale.set(2.4, 0.9, 0.7); g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 4), mat);
  tail.rotation.z = Math.PI / 2; tail.position.x = -0.58; tail.scale.set(1, 1, 0.35); g.add(tail);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 3), mat);
  fin.position.set(0, 0.2, 0); fin.rotation.z = 0.2; g.add(fin);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshStandardMaterial({ color: '#0B0B12' }));
  eye.position.set(0.36, 0.08, 0.12); g.add(eye);
  g.visible = false;
  g.userData = { isFish: true, x, z, dir, period, phase, height, len: length };
  parent.add(g);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.48, 28),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.18, z);
  ring.userData = { isSplash: true, period, phase, x, z, dir, len: length };
  parent.add(ring);
}

// ว่าว (ลอยไหวในอากาศ)
function addKite(parent, { x, y, z, color = '#FFD600', color2 = '#FF3B30', size = 1.2, phase = 0 }) {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.72); shape.lineTo(0.5, 0); shape.lineTo(0, -0.82); shape.lineTo(-0.5, 0); shape.closePath();
  const kite = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.55 }));
  g.add(kite);
  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.2, 4), new THREE.MeshStandardMaterial({ color: color2, side: THREE.DoubleSide, roughness: 0.55 }));
  inner.rotation.z = Math.PI / 4; inner.position.z = 0.02; inner.scale.set(0.9, 1.4, 1); g.add(inner);
  const tail = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 2.0), new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide }));
  tail.position.set(0, -1.75, 0); g.add(tail);
  for (let i = 0; i < 4; i++) {
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 3), new THREE.MeshStandardMaterial({ color: i % 2 ? color2 : '#ffffff', side: THREE.DoubleSide }));
    bow.rotation.z = Math.PI; bow.position.set(0, -0.95 - i * 0.48, 0); g.add(bow);
  }
  g.position.set(x, y, z); g.scale.setScalar(size);
  g.userData = { isKite: true, baseY: y, phase };
  parent.add(g);
}

// เรือใบแล่นช้า ๆ (เลื่อน x วนซ้ำ + โคลงตามคลื่น)
function makeSailboat({ hullColor = '#ffffff', sailColor = '#FF3B30', sail2Color = '#FFD600', scale = 1.4, x = 0, z = -24, speed = 0.5, dir = 1, phase = 0 }) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.3, 1.3, 4, 12), new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.5 }));
  hull.rotation.z = Math.PI / 2; hull.scale.set(0.75, 1, 0.85); hull.position.y = 0.18; g.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.44), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.6 }));
  deck.position.y = 0.36; g.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.0, 6), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.6 }));
  mast.position.set(0.08, 1.22, 0); g.add(mast);
  const sailGeo = new THREE.BufferGeometry();
  sailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 2.15, 0, 0, 0.5, 0, 1.12, 0.58, 0], 3));
  sailGeo.computeVertexNormals();
  const sail = new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({ color: sailColor, roughness: 0.5, side: THREE.DoubleSide }));
  g.add(sail);
  const sail2 = new THREE.Mesh(sailGeo, new THREE.MeshStandardMaterial({ color: sail2Color, roughness: 0.5, side: THREE.DoubleSide }));
  sail2.rotation.y = Math.PI; sail2.scale.set(0.68, 0.8, 1); g.add(sail2);
  g.scale.setScalar(scale);
  g.position.set(x, 0.1, z);
  if (dir < 0) g.rotation.y = Math.PI;
  g.userData = { isMovingBoat: true, x, z, speed, dir, phase };
  return g;
}

// ประกายน้ำ (จาง ๆ ระยิบระยับ)
function addSeaSparkles(parent) {
  const geo = new THREE.CircleGeometry(0.12, 8);
  const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false });
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(geo, mat.clone());
    const z = -11 - Math.random() * 22;
    const spread = 11 + (-z - 11) * 0.35;
    m.position.set((Math.random() - 0.5) * 2 * spread, 0.24, z);
    m.rotation.x = -Math.PI / 2;
    m.scale.setScalar(0.6 + Math.random() * 0.9);
    m.userData = { isSparkle: true, phase: Math.random() * Math.PI * 2, speed: 1.4 + Math.random() * 1.8, base: 0.35 + Math.random() * 0.45 };
    parent.add(m);
  }
}

// ผ้าปูชายหาดลาย stripes ขอบดำ
function addBeachTowel(parent, x, z, rot = 0, c1 = '#FF3B30', c2 = '#FFFDF7') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 352;
  const g2 = c.getContext('2d');
  g2.fillStyle = '#0B0B12'; g2.fillRect(0, 0, 256, 352);
  const cols = [c1, c2, c1, '#FFD600', c2, c1, '#00E0A4', c2, c1];
  const bh = 328 / cols.length;
  cols.forEach((col, i) => { g2.fillStyle = col; g2.fillRect(10, 10 + i * bh, 236, bh + 1); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, 0.05, z);
  m.receiveShadow = true; parent.add(m);
}

// กระเป๋าชายหาด + ผ้าม้วน
function addBeachBag(parent, x, z, rot = 0, color = '#FFD600') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.5, 0.36), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  body.position.y = 0.25; body.castShadow = true; g.add(body);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.4), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.6 }));
  trim.position.y = 0.47; g.add(trim);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.035, 8, 18, Math.PI), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.5 }));
  handle.position.y = 0.5; g.add(handle);
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.56, 12), new THREE.MeshStandardMaterial({ color: '#FF2D87', roughness: 0.7 }));
  roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.6, 0.04); roll.castShadow = true; g.add(roll);
  g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
}

// ปูทะเลเดินเล่นริมชายหาด
function addCrab(parent, x, z, color = '#FF3B30') {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 10), mat);
  body.scale.set(1.25, 0.62, 0.95); body.position.y = 0.2; body.castShadow = true; g.add(body);
  for (const s of [-1, 1]) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 6), mat);
    st.position.set(0.11 * s, 0.4, 0.12); g.add(st);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    eye.position.set(0.11 * s, 0.5, 0.12); g.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 5), new THREE.MeshStandardMaterial({ color: '#0B0B12' }));
    pupil.position.set(0.11 * s, 0.51, 0.17); g.add(pupil);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 6), mat);
    arm.rotation.z = s * 1.05; arm.position.set(0.36 * s, 0.25, 0.14); g.add(arm);
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), mat);
    claw.scale.set(1.2, 0.72, 0.9); claw.position.set(0.52 * s, 0.32, 0.18); claw.castShadow = true; g.add(claw);
    for (let l = 0; l < 3; l++) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.22, 5), mat);
      leg.rotation.z = s * (0.95 + l * 0.12);
      leg.position.set((0.3 + l * 0.02) * s, 0.13, -0.12 + l * 0.11); g.add(leg);
    }
  }
  g.position.set(x, 0, z);
  g.userData = { isCrab: true, baseX: x, baseZ: z, phase: x * 1.3 };
  parent.add(g);
}

// ── โต๊ะเครื่องดื่มริมชายหาด (โต๊ะไม้กลมเตี้ย + แก้วน้ำหวาน + มะพร้าว) ──
function addDrinkTable(parent, x, z, rot = 0) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#b89a76', roughness: 0.84 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.09, 20), woodMat);
  top.position.y = 0.62; top.castShadow = true; top.receiveShadow = true; g.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.58, 10), woodMat);
  leg.position.y = 0.31; leg.castShadow = true; g.add(leg);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.07, 14), woodMat);
  base.position.y = 0.035; base.castShadow = true; g.add(base);
  // แก้วน้ำส้ม + น้ำแดง (cylinder ใส + หลอด)
  const drinks = [['#f3b58c', -0.2, 0.08], ['#e8a9b8', 0.18, -0.1]];
  for (const [col, dx, dz] of drinks) {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.22, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, transparent: true, opacity: 0.9 }));
    glass.position.set(dx, 0.78, dz); glass.castShadow = true; g.add(glass);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 5), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
    straw.position.set(dx + 0.03, 0.93, dz); straw.rotation.z = -0.22; g.add(straw);
  }
  // มะพร้าว (ลูกกลมน้ำตาล + ฝาขาว + หลอด)
  const coco = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: '#86a873', roughness: 0.7 }));
  coco.position.set(0.02, 0.8, 0.2); coco.castShadow = true; g.add(coco);
  const cocoTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.5 }));
  cocoTop.position.set(0.02, 0.955, 0.2); g.add(cocoTop);
  const cocoStraw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 5), new THREE.MeshStandardMaterial({ color: '#e8a9b8', roughness: 0.5 }));
  cocoStraw.position.set(0.07, 1.1, 0.2); cocoStraw.rotation.z = -0.28; g.add(cocoStraw);
  g.position.set(x, 0, z); g.rotation.y = rot;
  parent.add(g);
  return g;
}

// ── เรือสปีดโบ๊ทผูกท่าเรือ (ตัวถังขาว-แดง กระจกหน้ารถ ที่นั่ง มอเตอร์ท้าย — โคลงเบา ๆ ตามคลื่น) ──
function addSpeedBoat(parent, { x, z, rotY = 0, s = 1, hullColor = '#f8fafc', accent = '#FF3B30' } = {}) {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: hullColor, roughness: 0.4, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.6 });
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.44, 2.05, 5, 16), hullMat);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.0, 1.0, 0.56);
  hull.position.y = 0.26;
  hull.castShadow = true; g.add(hull);
  // แถบสีแดงข้างลำเรือ + ดาดฟ้าด้านใน
  const stripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.455, 1.55, 4, 14), accentMat);
  stripe.rotation.x = Math.PI / 2;
  stripe.scale.set(1.0, 1.0, 0.2);
  stripe.position.y = 0.4;
  g.add(stripe);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 1.95), new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.75 }));
  deck.position.y = 0.5; deck.castShadow = true; g.add(deck);
  // กระจกหน้ารถ (เอียง) + กรอบดำ
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.36, 0.07), new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85 }));
  windshield.position.set(0, 0.72, -0.42); windshield.rotation.x = -0.42; g.add(windshield);
  const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.06), darkMat);
  wsFrame.position.set(0, 0.9, -0.49); g.add(wsFrame);
  // ที่นั่งคนขับ 2 ตัว
  for (const sx of [-0.2, 0.2]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), accentMat);
    seat.position.set(sx, 0.62, 0.05); seat.castShadow = true; g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.08), accentMat);
    back.position.set(sx, 0.78, 0.2); back.rotation.x = -0.12; g.add(back);
  }
  // มอเตอร์ท้ายเรือ
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.34), darkMat);
  motor.position.set(0, 0.62, 1.5); motor.castShadow = true; g.add(motor);
  const motorTop = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.42), new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5 }));
  motorTop.position.set(0, 0.92, 1.48); g.add(motorTop);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), darkMat);
  shaft.position.set(0, 0.22, 1.58); g.add(shaft);
  // ขอบกันชนหน้าเรือ
  const bumper = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 6, 14, Math.PI), darkMat);
  bumper.position.set(0, 0.34, -1.68); bumper.rotation.y = Math.PI / 2; bumper.rotation.z = -Math.PI / 2; g.add(bumper);
  g.scale.setScalar(s);
  g.position.set(x, 0.03, z);
  g.rotation.order = 'YXZ';
  g.rotation.y = rotY;
  g.userData = { isBoat: true, baseY: 0.03, baseRotZ: 0, phase: 2.1 };
  parent.add(g);
  return g;
}

// ── เชือกผูกเรือ (เส้นโค้งหย่อนจากท่าเรือถึงเรือ) ──
function addMooringRope(parent, a, b, sag = 0.16) {
  const mid = new THREE.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 - sag, (a.z + b.z) / 2);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a.x, a.y, a.z), mid, new THREE.Vector3(b.x, b.y, b.z));
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.026, 5), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.8 }));
  parent.add(rope);
  return rope;
}

// ── โขดหินมน low-poly ขนาบท่าเรือ (icosahedron flatShading ก้อนละสี/สัดส่วนต่างกัน) ──
function addSmoothRocks(parent, ...rocks) {
  const mat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.82, flatShading: true });
  rocks.forEach(([x, z, s], i) => {
    const geo = new THREE.IcosahedronGeometry(s, 1);
    const rock = new THREE.Mesh(geo, mat.clone());
    const tone = ['#94a3b8', '#7c8ba1', '#a8b3c4'][i % 3];
    rock.material.color.set(tone);
    rock.position.set(x, s * 0.42, z);
    rock.scale.set(1.25, 0.72, 1.05);
    rock.rotation.set(i * 0.9 + 0.3, i * 1.7, i * 0.5);
    rock.castShadow = true; rock.receiveShadow = true;
    parent.add(rock);
  });
}

// ── พุ่มไม้เขตร้อน + ดอกไม้ (เติมสีสันริมเนิน/มุมหาด) ──
function addTropicalBush(parent, x, z, s = 1, flower = '#FF4FA3') {
  const g = new THREE.Group();
  const greens = ['#15803d', '#16a34a', '#22c55e', '#166534'];
  const blobs = [[0, 0.28, 0, 0.42], [0.32, 0.2, 0.08, 0.3], [-0.3, 0.18, 0.1, 0.28], [0.05, 0.36, -0.26, 0.27], [-0.08, 0.16, -0.28, 0.24]];
  blobs.forEach(([bx, by, bz, r], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), new THREE.MeshStandardMaterial({ color: greens[i % greens.length], roughness: 0.8 }));
    m.position.set(bx, by, bz); m.scale.y = 0.82; m.castShadow = true; m.receiveShadow = true; g.add(m);
  });
  const petals = [[0.12, 0.58, 0.12], [-0.22, 0.5, 0.18], [0.28, 0.44, -0.08], [-0.04, 0.56, -0.2], [0.34, 0.36, 0.16]];
  for (const [fx, fy, fz] of petals) {
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshStandardMaterial({ color: flower, roughness: 0.45 }));
    fl.position.set(fx, fy, fz); fl.scale.z = 0.6; g.add(fl);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.4 }));
    core.position.set(fx, fy + 0.02, fz + 0.04); g.add(core);
  }
  g.position.set(x, 0, z); g.scale.setScalar(s);
  parent.add(g);
  return g;
}

// ── เสาไฟลังเลา/โคมไฟริมหาด (เสาไผ่ + โคมเรืองแสง) ──
function addLanternPost(parent, x, z, h = 2.5, glow = '#FFE08A') {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, h, 8), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.85 }));
  pole.position.y = h / 2; pole.castShadow = true; g.add(pole);
  for (const ry of [h * 0.32, h * 0.62]) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 5, 10), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.7 }));
    wrap.rotation.x = Math.PI / 2; wrap.position.y = ry; g.add(wrap);
  }
  // โคม: กรอบไม้ + หลอดเรืองแสง
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.2, 6), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 }));
  cage.position.y = h + 0.03; g.add(cage);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: glow, transparent: true, opacity: 0.95, fog: false }));
  bulb.position.y = h + 0.1; g.add(bulb);
  bulb.userData = { isLanternGlow: true, phase: x * 0.4 + z * 0.3, base: 0.95 };
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: glowTexture(), color: glow, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  halo.position.y = h + 0.1; g.add(halo);
  halo.userData = { isLanternHalo: true, phase: x * 0.4 + z * 0.3, base: 0.32 };
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 6), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.7 }));
  cap.position.y = h + 0.24; g.add(cap);
  g.position.set(x, 0, z);
  parent.add(g);
  return g;
}

// ── ไฟประดับเส้นหย่อน (string lights) ระหว่างสองเสา ──
function addStringLights(parent, x1, y1, z1, x2, y2, z2, sag = 0.45, count = 12) {
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const tt = i / 12;
    pts.push(new THREE.Vector3(x1 + (x2 - x1) * tt, y1 + (y2 - y1) * tt - Math.sin(tt * Math.PI) * sag, z1 + (z2 - z1) * tt));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.022, 5), new THREE.MeshStandardMaterial({ color: '#3b2a1a', roughness: 0.8 }));
  parent.add(rope);
  const cols = ['#FFE08A', '#FFF3B0', '#FFD166', '#FFB86B', '#FFE08A', '#B8F2FF'];
  for (let i = 0; i < count; i++) {
    const tt = (i + 0.5) / count;
    const pos = curve.getPoint(tt);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: 0.95, fog: false }));
    bulb.position.set(pos.x, pos.y - 0.09, pos.z); bulb.scale.y = 1.15;
    bulb.userData = { isFairyBulb: true, phase: i * 0.7 + x1 * 0.3, base: 0.95 };
    parent.add(bulb);
  }
}

// ── ช่อลูกโป่งผูกกับเสา (เด้งไหวตามลม) ──
function addBalloonCluster(parent, x, y, z, colors = ['#FF4FA3', '#FFD600', '#00E5FF'], s = 1) {
  const g = new THREE.Group();
  colors.forEach((col, i) => {
    const bx = (i - (colors.length - 1) / 2) * 0.34;
    const by = 0.16 + (i % 2) * 0.3 + (i === 1 ? 0.12 : 0);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), new THREE.MeshStandardMaterial({ color: col, roughness: 0.28, metalness: 0.05 }));
    ball.position.set(bx, by, (i % 2) * 0.1 - 0.05); ball.scale.y = 1.18; ball.castShadow = true; g.add(ball);
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.1, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
    knot.position.set(bx, by - 0.35, (i % 2) * 0.1 - 0.05); knot.rotation.x = Math.PI; g.add(knot);
    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55 }));
    hi.position.set(bx - 0.09, by + 0.12, 0.22); g.add(hi);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, Math.abs(by - 0.35) + 0.55, 4), new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
    str.position.set(bx * 0.55, -0.3 + (by - 0.35) / 2, 0.02); str.rotation.z = -bx * 0.5; g.add(str);
  });
  g.position.set(x, y, z); g.scale.setScalar(s);
  g.userData = { isBalloon: true, baseY: y, phase: x * 0.6 + z * 0.3 };
  parent.add(g);
  return g;
}

// ── ป้อมไลฟ์การ์ด (หอไม้สีสด ด้านหลังขวา) ──
function addLifeguardTower(parent, x, z, rotY = 0, s = 1) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#f7f3ea', roughness: 0.78 });
  const woodWarm = new THREE.MeshStandardMaterial({ color: '#b89a76', roughness: 0.82 });
  const red = new THREE.MeshStandardMaterial({ color: '#e3a09a', roughness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.7 });
  const legH = 1.45, px = 0.62;
  for (const lx of [-px, px]) for (const lz of [-px, px]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, legH, 8), wood);
    leg.position.set(lx, legH / 2, lz); leg.castShadow = true; g.add(leg);
  }
  // ไม้ค้ำกากบาท
  for (const sgn of [-1, 1]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.75, 0.06), woodWarm);
    brace.position.set(0, legH * 0.52, sgn * (px - 0.05)); brace.rotation.z = sgn * 0.7; g.add(brace);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 1.66), woodWarm);
  deck.position.y = legH + 0.06; deck.castShadow = true; deck.receiveShadow = true; g.add(deck);
  // ห้อง cabin + หน้าต่าง + หลังคาแดง
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.0, 1.28), wood);
  cabin.position.y = legH + 0.62; cabin.castShadow = true; g.add(cabin);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.06), new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.15, metalness: 0.2 }));
  win.position.set(0, legH + 0.7, 0.65); g.add(win);
  const winTrim = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.54, 0.04), dark);
  winTrim.position.set(0, legH + 0.7, 0.63); g.add(winTrim);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.28, 0.72, 4), red);
  roof.rotation.y = Math.PI / 4; roof.position.y = legH + 1.48; roof.castShadow = true; g.add(roof);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 1.7), wood);
  roofTrim.position.y = legH + 1.12; g.add(roofTrim);
  // ราวระเบียงด้านหน้า + บันได
  for (const sx of [-0.7, 0.7]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 6), wood);
    rail.position.set(sx, legH + 0.36, 0.76); g.add(rail);
  }
  const railTop = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.05, 0.05), wood);
  railTop.position.set(0, legH + 0.6, 0.76); g.add(railTop);
  for (const sx of [-0.26, 0.26]) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.72, 6), wood);
    rung.position.set(sx, legH * 0.55, 0.86); rung.rotation.x = 0.22; g.add(rung);
  }
  for (let i = 0; i < 5; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.045, 0.09), woodWarm);
    step.position.set(0, 0.25 + i * 0.3, 0.86 - i * 0.075); g.add(step);
  }
  // ธงแดงบนยอด + ห่วงชูชีพ
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.25, 6), dark);
  pole.position.set(0, legH + 2.3, 0); g.add(pole);
  const flagShape = new THREE.Shape(); flagShape.moveTo(0, 0); flagShape.lineTo(0.55, 0.14); flagShape.lineTo(0, 0.28); flagShape.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), new THREE.MeshStandardMaterial({ color: '#e8a598', side: THREE.DoubleSide, roughness: 0.5 }));
  flag.position.set(0.03, legH + 2.25, 0); flag.userData = { isBuntingFlag: true, phase: 1.2, sway: 0.3 }; g.add(flag);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.07, 8, 18), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
  ring.position.set(-0.92, legH + 0.42, 0.35); ring.rotation.y = Math.PI / 2; g.add(ring);
  for (let k = 0; k < 4; k++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.074, 8, 6, 0.42), red);
    seg.position.copy(ring.position); seg.rotation.y = Math.PI / 2; seg.rotation.x = k * Math.PI / 2; g.add(seg);
  }
  g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(s);
  parent.add(g);
  return g;
}

// ── เปลญวนผ้าเชือกสีสันระหว่างเสาสองต้น ──
function addHammock(parent, ax, az, bx, bz, postH = 1.85) {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 });
  for (const [px, pz] of [[ax, az], [bx, bz]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, postH, 8), postMat);
    post.position.set(px, postH / 2, pz); post.castShadow = true; g.add(post);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.4 }));
    cap.position.set(px, postH + 0.02, pz); g.add(cap);
  }
  const ya = postH - 0.28, yb = postH - 0.28;
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(ax, ya, az),
    new THREE.Vector3((ax + bx) / 2, Math.min(ya, yb) - 0.85, (az + bz) / 2),
    new THREE.Vector3(bx, yb, bz)
  );
  // ผืนเปล: แถบริบบอนตามเส้นโค้ง กว้าง 0.68 + ลายแถบ
  const N = 18, halfW = 0.34;
  const dir = new THREE.Vector3(bx - ax, 0, bz - az);
  const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const tt = i / N;
    const pt = curve.getPoint(tt);
    const w = Math.sin(Math.min(1, tt * 6) * Math.PI / 2) * Math.sin(Math.min(1, (1 - tt) * 6) * Math.PI / 2) * 0.24 + halfW;
    pos.push(pt.x - perp.x * w, pt.y, pt.z - perp.z * w, pt.x + perp.x * w, pt.y, pt.z + perp.z * w);
    uv.push(tt * 4, 0, tt * 4, 1);
    if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: hammockStripeTexture(), side: THREE.DoubleSide, roughness: 0.82 }));
  cloth.castShadow = true; cloth.receiveShadow = true; g.add(cloth);
  // เชือกผูกปลาย
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.8 });
  for (const [px, pz, py] of [[ax, az, postH - 0.12], [bx, bz, postH - 0.12]]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 5), ropeMat);
    rope.position.set(px, py - 0.2, pz); g.add(rope);
  }
  parent.add(g);
  return g;
}

function hammockStripeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  const cols = ['#e9b49f', '#FFF7ED', '#a9cfdc', '#FFF7ED', '#e8b6c8', '#FFF7ED', '#e9d8a6', '#FFF7ED'];
  const bw = 256 / cols.length;
  cols.forEach((col, i) => { x.fillStyle = col; x.fillRect(i * bw, 0, bw + 1, 64); });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// ── กล่องเย็น + วิทยุบลูทูธ + ห่วงยางเป่าลมลอยน้ำ ──
function addCooler(parent, x, z, rot = 0, color = '#00B8D9') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.46, 0.52), new THREE.MeshStandardMaterial({ color, roughness: 0.45 }));
  body.position.y = 0.23; body.castShadow = true; g.add(body);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.56), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
  lid.position.y = 0.52; lid.castShadow = true; g.add(lid);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.6 }));
  handle.position.y = 0.62; g.add(handle);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.18, 10), new THREE.MeshStandardMaterial({ color: '#FF4FA3', roughness: 0.35 }));
  cup.position.set(0.25, 0.66, 0.08); g.add(cup);
  g.position.set(x, 0, z); g.rotation.y = rot;
  parent.add(g);
}

function addBoombox(parent, x, z, rot = 0) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.4, 0.22), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 }));
  body.position.y = 0.22; body.rotation.x = -0.22; body.castShadow = true; g.add(body);
  for (const sx of [-0.2, 0.2]) {
    const spk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.4 }));
    spk.rotation.x = Math.PI / 2 - 0.22; spk.position.set(sx, 0.23, 0.1); g.add(spk);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 6, 16), new THREE.MeshStandardMaterial({ color: '#FFD600', roughness: 0.4 }));
    ring.position.set(sx, 0.23, 0.105); ring.rotation.x = -0.22; g.add(ring);
  }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.55, 5), new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.3, metalness: 0.4 }));
  ant.position.set(0.31, 0.58, -0.04); ant.rotation.z = -0.35; g.add(ant);
  g.position.set(x, 0, z); g.rotation.y = rot;
  parent.add(g);
}

function addDonutFloat(parent, x, z, color = '#FF4FA3') {
  const g = new THREE.Group();
  const ringM = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.24, 12, 24), new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.02 }));
  ringM.rotation.x = Math.PI / 2; g.add(ringM);
  for (let k = 0; k < 4; k++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.246, 12, 6, 0.5), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    seg.rotation.x = Math.PI / 2; seg.rotation.z = k * Math.PI / 2 + 0.3; g.add(seg);
  }
  g.position.set(x, 0.18, z);
  g.userData = { isBoat: true, baseY: 0.18, baseRotZ: 0, phase: x * 0.4 + z * 0.2 };
  parent.add(g);
}

// ── รอยเท้าบนทรายจากจุดรวมพลไปบันไดลาน READY ──
function addFootprints(parent, x1, z1, x2, z2, steps = 7) {
  const dx = x2 - x1, dz = z2 - z1;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len, nz = dx / len;
  const ang = Math.atan2(dx, dz);
  const mat = new THREE.MeshBasicMaterial({ color: '#b59a72', transparent: true, opacity: 0.24, depthWrite: false });
  const geo = new THREE.CircleGeometry(0.16, 12);
  for (let i = 0; i < steps; i++) {
    const tt = (i + 0.5) / steps;
    for (const side of [-1, 1]) {
      // ฝั่งซ้าย/ขวาสลับกันเป็นจังหวะก้าว
      const off = side * 0.22 * (i % 2 === 0 ? 1 : -1);
      const sgn = side * (i % 2 === 0 ? 1 : -1);
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = -ang;
      m.scale.set(0.72, 1.35, 1);
      m.position.set(x1 + dx * tt + nx * off * sgn, 0.028, z1 + dz * tt + nz * off * sgn);
      m.renderOrder = 1;
      parent.add(m);
    }
  }
}

// ── แผ่นไม้ทางเดินเตี้ย ๆ (Stepping Plank): ไม้ 2 ซีกประกบ + หมุดหัวไม้ + เงาสัมผัส ──
function addSteppingPlank(parent, x, z, rot = 0, w = 1.6, d = 0.44) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#c99a5f', roughness: 0.86 });
  const woodDark = new THREE.MeshStandardMaterial({ color: '#a27342', roughness: 0.88 });
  for (const ox of [-(w / 4 + 0.015), w / 4 + 0.015]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w / 2 - 0.032, 0.055, d), wood);
    b.position.set(ox, 0.032, 0); b.castShadow = true; b.receiveShadow = true; g.add(b);
  }
  for (const sx of [-1, 1]) for (const sz of [-0.13, 0.13]) {
    const nail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.064, 7), woodDark);
    nail.position.set(sx * (w / 2 - 0.16), 0.034, sz); g.add(nail);
  }
  addContactShadow(g, 0, 0.02, w + 0.55, d + 0.6, 0.2, 0.012);
  g.position.set(x, 0, z); g.rotation.y = rot;
  parent.add(g);
  return g;
}

// ═══════════════════════════════════════════════════════════════════
//  ฉากใหม่: เกาะเขตร้อนทรงกลม (Tropical Atoll) + เทศกาลชายหาด (Tiki Beach Festival)
// ═══════════════════════════════════════════════════════════════════
const ATOLL_CZ = 3.4;
function atollOutlinePoints() {
  // เส้นรอบเกาะเรียบ (Catmull-Rom closed) — ด้านหลังใช้แนว shoreZ เดิมให้ท่าเรือ/คลังเดิมเข้ากัน
  const ctrl = [
    [-13.4, -3.35], [-12.0, shoreZ(12)], [-8.0, shoreZ(8)], [-4.0, shoreZ(4)], [0, shoreZ(0)],
    [4.0, shoreZ(4)], [8.0, shoreZ(8)], [12.0, shoreZ(12)], [13.4, -3.35],
    [15.2, -0.6], [15.85, 2.9], [14.65, 7.3], [11.35, 10.75], [6.4, 12.9], [0, 13.55],
    [-6.4, 12.9], [-11.35, 10.75], [-14.65, 7.3], [-15.85, 2.9], [-15.2, -0.6],
  ];
  const curve = new THREE.CatmullRomCurve3(ctrl.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal', 0.5);
  const pts = curve.getPoints(110);
  pts.pop(); // closed curve điểmสุดท้ายซ้ำจุดแรก
  return pts.map((v) => [v.x, v.z]);
}
const _atollBasePts = atollOutlinePoints();
function atollShape(scale = 1, cz = ATOLL_CZ) {
  const sh = new THREE.Shape();
  _atollBasePts.forEach(([x, z], i) => {
    const sx = x * scale;
    const sy = -(z - cz) * scale;
    if (i === 0) sh.moveTo(sx, sy); else sh.lineTo(sx, sy);
  });
  sh.closePath();
  return sh;
}
function atollLayerMesh(scale, y, mat, opts = {}) {
  const geo = new THREE.ShapeGeometry(atollShape(scale), 12);
  // ปรับ UV ให้ texture ทรายไม่ยืด
  const uv = geo.attributes.uv;
  if (opts.uvScale) {
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * opts.uvScale, uv.getY(i) * opts.uvScale);
  }
  const m = new THREE.Mesh(geo, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, y, ATOLL_CZ);
  m.receiveShadow = !!opts.receiveShadow;
  if (opts.userData) m.userData = opts.userData;
  return m;
}
function buildAtollOcean(parent) {
  // 1) ผืนทะเล 360° รอบเกาะ (vertex color เข้มไกล → ฟ้าใสใกล้)
  const geo = new THREE.PlaneGeometry(420, 420, 36, 36);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const cNear = new THREE.Color('#8ff5e0'), cMid = new THREE.Color('#0fa5a8'), cFar = new THREE.Color('#0a4a9c');
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i) - ATOLL_CZ);
    const tt = Math.min(1, Math.max(0, (r - 14) / 85));
    if (tt < 0.3) tmp.copy(cNear).lerp(cMid, tt / 0.3);
    else tmp.copy(cMid).lerp(cFar, (tt - 0.3) / 0.7);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ocean = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.22, color: '#ffffff' }));
  ocean.position.set(0, -0.055, ATOLL_CZ);
  ocean.receiveShadow = true;
  parent.add(ocean);

  // 2) โฟม/น้ำตื้นไล่ชั้นรอบเกาะ (วงแหวนตามรูปเกาะ — เห็นได้ทั้ง 360°)
  const layers = [
    { k: 1.03, y: -0.006, color: '#ffffff', op: 0.95, amp: 0.008, ph: 0.0 },
    { k: 1.065, y: -0.018, color: '#e6fbff', op: 0.62, amp: 0.010, ph: 1.4 },
    { k: 1.115, y: -0.031, color: '#9be7ff', op: 0.42, amp: 0.012, ph: 2.7 },
    { k: 1.18, y: -0.044, color: '#4fe0e0', op: 0.3, amp: 0.014, ph: 4.0 },
  ];
  layers.forEach((L, i) => {
    const m = atollLayerMesh(L.k, L.y, new THREE.MeshBasicMaterial({ color: L.color, transparent: true, opacity: L.op, depthWrite: false }), {
      userData: { isShoreFoam: true, baseK: L.k, amp: L.amp, phase: L.ph, baseOpacity: L.op },
    });
    m.renderOrder = 1 + i;
    parent.add(m);
  });

  // 2.5) เส้นคลื่น/ระลอกคลื่นบาง ๆ บนผืนน้ำรอบเกาะ (เพิ่มมิติผิวทะเล)
  const foamTex = foamTexture();
  foamTex.wrapS = foamTex.wrapT = THREE.RepeatWrapping;
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + (i % 3) * 0.18;
    const rad = 19.5 + (i % 4) * 2.6;
    const wLen = 5.5 + (i % 5) * 1.6;
    const streak = new THREE.Mesh(
      new THREE.PlaneGeometry(wLen, 0.42),
      new THREE.MeshBasicMaterial({ map: foamTex, transparent: true, opacity: 0.3 + (i % 3) * 0.08, depthWrite: false, color: '#e0f2fe' })
    );
    streak.rotation.x = -Math.PI / 2;
    streak.rotation.z = ang + Math.PI / 2 + (i % 2 ? 0.25 : -0.18);
    streak.position.set(Math.cos(ang) * rad, -0.035, ATOLL_CZ + Math.sin(ang) * rad * 0.86);
    streak.userData = { isFoam: true, phase: i * 1.3, baseZ: streak.position.z, baseOpacity: 0.2 + (i % 3) * 0.06, opAmp: 0.09, sway: 0.22 };
    parent.add(streak);
  }

  // 3) ประกายน้ำรอบเกาะ (จุดขาววิบวับบนผิวน้ำ)
  const sg = new THREE.CircleGeometry(0.1, 6);
  for (let i = 0; i < 42; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 17 + Math.random() * 22;
    const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }));
    m.position.set(Math.cos(a) * r, -0.035, ATOLL_CZ + Math.sin(a) * r * 0.9);
    m.rotation.x = -Math.PI / 2;
    m.scale.setScalar(0.7 + Math.random() * 1.0);
    m.userData = { isSparkle: true, phase: Math.random() * 6.28, speed: 1.3 + Math.random() * 1.6, base: 0.35 + Math.random() * 0.4 };
    parent.add(m);
  }
}
function buildAtollIsland(parent) {
  const g = new THREE.Group();
  g.name = 'atoll-island';
  // ผืนทรายเกาะกลม
  const sandTex = beachSandTexture(64, 46);
  sandTex.wrapS = sandTex.wrapT = THREE.RepeatWrapping;
  sandTex.repeat.set(1, 1);
  const sandMat = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.84, color: '#fff8e7' });
  const sand = atollLayerMesh(1, 0.0, sandMat, { uvScale: 0.055, receiveShadow: true });
  g.add(sand);
  // เนินทรายขอบเกาะ (depth): ขอบโค้งนุ่มขึ้นมาเล็กน้อยบริเวณด้านหน้า/ข้าง
  const rimMat = new THREE.MeshStandardMaterial({ color: '#f7e4bf', roughness: 0.9 });
  const rim = atollLayerMesh(0.985, 0.012, rimMat, { uvScale: 0.01 });
  rim.visible = false;
  g.add(rim);
  parent.add(g);
  return g;
}

// ── ที่วางแก้ว/มะพร้าวบนเคาน์เตอร์บาร์ ──
function addBarDrinks(parent, y, z) {
  const cols = ['#f3b58c', '#e8a9b8', '#9fd0dd', '#f1df9a'];
  cols.forEach((col, i) => {
    const gx = -0.95 + i * 0.34;
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.24, 10), new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, transparent: true, opacity: 0.92 }));
    glass.position.set(gx, y + 0.12, z + (i % 2) * 0.08); glass.castShadow = true; parent.add(glass);
    const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 5), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
    straw.position.set(gx + 0.03, y + 0.27, z + (i % 2) * 0.08); straw.rotation.z = -0.25; parent.add(straw);
  });
  // มะพร้าว + สับปะรด
  const coco = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshStandardMaterial({ color: '#86a873', roughness: 0.7 }));
  coco.position.set(0.55, y + 0.16, z); coco.castShadow = true; parent.add(coco);
  const cocoTop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.5 }));
  cocoTop.position.set(0.55, y + 0.32, z); parent.add(cocoTop);
  const straw2 = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.36, 5), new THREE.MeshStandardMaterial({ color: '#e8a9b8', roughness: 0.5 }));
  straw2.position.set(0.6, y + 0.48, z); straw2.rotation.z = -0.3; parent.add(straw2);
  const pine = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.3, 10), new THREE.MeshStandardMaterial({ color: '#dfc58a', roughness: 0.65 }));
  pine.position.set(1.02, y + 0.17, z); parent.add(pine);
  const leaves = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.26, 6), new THREE.MeshStandardMaterial({ color: '#8bae7d', roughness: 0.65 }));
  leaves.position.set(1.02, y + 0.44, z); parent.add(leaves);
}

// ── ซุ้มบาร์ทิกี้ริมชายหาด (เสาไผ่ หลังคาจาก แผงไม้ เคาน์เตอร์ เก้าอี้ 3 ตัว + ป้าย TIKI BAR + ไฟประดับ) ──
function addTikiBar(parent, x, z, rotY = 0) {
  const g = new THREE.Group();
  const bamboo = new THREE.MeshStandardMaterial({ color: '#b89a76', roughness: 0.84 });
  const bambooLight = new THREE.MeshStandardMaterial({ color: '#cdb391', roughness: 0.82 });
  const thatchTex = tentStripeTexture('#eadbc3', '#dbc9ad');
  const thatch = new THREE.MeshStandardMaterial({ color: '#eadbc3', roughness: 0.92, map: thatchTex });
  const thatchDark = new THREE.MeshStandardMaterial({ color: '#d8c4a6', roughness: 0.94, map: thatchTex });
  // เสาไผ่ 4 ต้น
  for (const [px, pz] of [[-1.45, -0.62], [1.45, -0.62], [-1.45, 0.62], [1.45, 0.62]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 2.35, 8), bamboo);
    post.position.set(px, 1.175, pz); post.castShadow = true; g.add(post);
    for (const ry of [0.6, 1.35, 1.95]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 5, 8), bambooLight);
      ring.rotation.x = Math.PI / 2; ring.position.set(px, ry, pz); g.add(ring);
    }
  }
  // หลังคาจาก 2 ชั้น
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.0, 4), thatch);
  roof1.rotation.y = Math.PI / 4; roof1.position.y = 2.78; roof1.castShadow = true; g.add(roof1);
  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.62, 4), thatchDark);
  roof2.rotation.y = Math.PI / 4; roof2.position.y = 3.28; roof2.castShadow = true; g.add(roof2);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: '#f1dfbd', roughness: 0.45 }));
  knob.position.y = 3.65; g.add(knob);
  // กันสาดจากด้านหน้า (ชายคา)
  const valance = new THREE.Mesh(new THREE.BoxGeometry(3.15, 0.26, 0.12), thatch);
  valance.position.set(0, 2.28, 0.75); valance.rotation.x = 0.12; valance.castShadow = true; g.add(valance);
  // แผงไม้ไผ่ด้านหลัง/ข้างหลังเคาน์เตอร์
  for (let i = 0; i < 9; i++) {
    const slat = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.05, 6), i % 2 ? bamboo : bambooLight);
    slat.position.set(-1.2 + i * 0.3, 0.55, -0.6); slat.castShadow = true; g.add(slat);
  }
  // เคาน์เตอร์บาร์
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.14, 0.68), new THREE.MeshStandardMaterial({ color: '#b89a76', roughness: 0.8 }));
  counterTop.position.set(0, 1.05, 0.3); counterTop.castShadow = true; counterTop.receiveShadow = true; g.add(counterTop);
  const front = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.92, 0.09), new THREE.MeshStandardMaterial({ color: '#a98c6b', roughness: 0.86 }));
  front.position.set(0, 0.54, 0.63); front.castShadow = true; g.add(front);
  for (let i = 0; i < 8; i++) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.9, 0.1), i % 2 ? thatchDark : bambooLight);
    trim.position.set(-1.26 + i * 0.36, 0.54, 0.64); g.add(trim);
  }
  // ป้าย TIKI BAR ด้านหน้า
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.69), new THREE.MeshBasicMaterial({ map: woodSignTexture('TIKI BAR', 'เครื่องดื่มสดชื่น', '#f2e2c4') }));
  sign.position.set(0, 1.78, 0.72); g.add(sign);
  addBarDrinks(g, 1.12, 0.28);
  // เก้าอี้ไม้ 3 ตัวหน้าเคาน์เตอร์
  const seatCols = ['#e8b4a6', '#f1dfbd', '#a9cbd9'];
  for (let i = 0; i < 3; i++) {
    const sx = -0.85 + i * 0.85;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.62, 8), bamboo);
    leg.position.set(sx, 0.31, 1.22); leg.castShadow = true; g.add(leg);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 14), new THREE.MeshStandardMaterial({ color: seatCols[i], roughness: 0.5 }));
    seat.position.set(sx, 0.68, 1.22); seat.castShadow = true; g.add(seat);
  }
  // ไฟประดับหน้าเคาน์เตอร์
  addStringLights(g, -1.45, 2.3, 0.72, 1.45, 2.3, 0.72, 0.16, 8);
  g.position.set(x, 0, z); g.rotation.y = rotY;
  parent.add(g);
  return g;
}

// ── ร้านเช่าเซิร์ฟบอร์ด (ชั้นไม้ + บอร์ด 3 แผ่นตั้งโชว์ + ห่วงชูชีพ + ป้าย) ──
function addSurfRack(parent, x, z, rotY = 0) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#b89a76', roughness: 0.84 });
  const woodL = new THREE.MeshStandardMaterial({ color: '#cdb391', roughness: 0.82 });
  for (const px of [-1.05, 1.05]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.14), wood);
    post.position.set(px, 1.175, 0); post.castShadow = true; g.add(post);
  }
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.13, 0.16), woodL);
  topBar.position.set(0, 2.05, 0); topBar.castShadow = true; g.add(topBar);
  const lowBar = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.11, 0.16), wood);
  lowBar.position.set(0, 0.45, 0); g.add(lowBar);
  const boards = [
    [-0.72, '#a9d6e5', '#fff7ed', -0.14],
    [0.0, '#f2e2c4', '#e9b8a1', 0.03],
    [0.72, '#eab0a0', '#fff7ed', 0.15],
  ];
  boards.forEach(([bx, col, stripe, tilt], i) => {
    const board = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.65, 6, 14), new THREE.MeshStandardMaterial({ color: col, roughness: 0.32 }));
    board.scale.set(1, 1, 0.16); board.position.set(bx, 1.42, 0.12 + i * 0.035); board.rotation.z = tilt; board.castShadow = true; g.add(board);
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.06), new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.4 }));
    st.position.set(bx - tilt * 1.1, 1.42, 0.2 + i * 0.035); st.rotation.z = tilt; g.add(st);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.58), new THREE.MeshBasicMaterial({ map: woodSignTexture('SURF RENT', 'เช่าบอร์ดโต้คลื่น', '#f2e2c4') }));
  sign.position.set(0, 2.36, 0.1); g.add(sign);
  // ห่วงชูชีพข้างชั้น
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 8, 20), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
  ring.position.set(-1.3, 1.25, 0.15); g.add(ring);
  for (let k = 0; k < 4; k++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.079, 8, 6, 0.45), new THREE.MeshStandardMaterial({ color: '#e8a598', roughness: 0.5 }));
    seg.position.copy(ring.position); seg.rotation.z = k * Math.PI / 2 + 0.2; g.add(seg);
  }
  g.position.set(x, 0, z); g.rotation.y = rotY;
  parent.add(g);
  return g;
}

// ── ซุ้มประตูเทศกาล (เสาไผ่ + คานคู่ + ป้าย ALOHA BEACH + โคมกระดาษ 3 ลูก) ──
function addFestivalArch(parent, x, z, w = 6.8, h = 3.05) {
  const g = new THREE.Group();
  const bamboo = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.82 });
  const bambooL = new THREE.MeshStandardMaterial({ color: '#d59a55', roughness: 0.78 });
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, h, 10), bamboo);
    post.position.set(sx * w / 2, h / 2, 0); post.castShadow = true; g.add(post);
    for (const ry of [0.45, 1.25, 2.1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 6, 10), bambooL);
      ring.rotation.x = Math.PI / 2; ring.position.set(sx * w / 2, ry, 0); g.add(ring);
    }
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshStandardMaterial({ color: '#FFD600', roughness: 0.35 }));
    cap.position.set(sx * w / 2, h + 0.1, 0); g.add(cap);
  }
  // คานไผ่คู่
  const beam1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, w + 0.9, 8), bamboo);
  beam1.rotation.z = Math.PI / 2; beam1.position.set(0, h - 0.15, 0); beam1.castShadow = true; g.add(beam1);
  const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, w + 0.5, 8), bambooL);
  beam2.rotation.z = Math.PI / 2; beam2.position.set(0, h - 0.48, 0); g.add(beam2);
  // ป้าย ALOHA BEACH ห้อยใต้คาน
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.25, 1.15), new THREE.MeshBasicMaterial({ map: woodSignTexture('ALOHA BEACH', 'ปาร์ตี้ชายหาด', '#FFD600') }));
  sign.position.set(0, h - 1.06, 0.08); g.add(sign);
  // โคมกระดาษ 3 ลูก + ไฟเส้นเล็ก
  const lcols = ['#FF4FA3', '#FFD600', '#00E5FF'];
  for (let i = 0; i < 3; i++) {
    const lx = -1.95 + i * 1.95;
    const ly = h - 0.02 - (i === 1 ? 0 : 0.04);
    const str = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 4), new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
    str.position.set(lx, h - 0.62, 0); g.add(str);
    const lan = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), new THREE.MeshStandardMaterial({ color: lcols[i], roughness: 0.45, emissive: lcols[i], emissiveIntensity: 0.25 }));
    lan.scale.y = 0.82; lan.position.set(lx, h - 0.92, 0); lan.castShadow = true; g.add(lan);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 10), new THREE.MeshStandardMaterial({ color: '#0B0B12', roughness: 0.5 }));
    cap.position.set(lx, h - 0.72, 0); g.add(cap);
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.008, 0.22, 5), new THREE.MeshStandardMaterial({ color: '#FFD600', roughness: 0.5 }));
    tassel.position.set(lx, h - 1.22, 0); g.add(tassel);
  }
  g.position.set(x, 0, z);
  parent.add(g);
  return g;
}

// ── คบเพลิงทิกี้ (เสาไผ่ + ตะเกียง/file เปลวไฟ + แสงเรือง) ──
function addTikiTorch(parent, x, z, h = 2.0) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, h, 8), new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.85 }));
  pole.position.y = h / 2; pole.castShadow = true; g.add(pole);
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 0.22, 8), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 }));
  basket.position.y = h + 0.05; g.add(basket);
  const flame = new THREE.Group();
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.44, 8), new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.95, fog: false }));
  f1.position.y = 0.22; flame.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 8), new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.98, fog: false }));
  f2.position.y = 0.16; flame.add(f2);
  flame.position.y = h + 0.16;
  flame.userData = { isFlame: true, phase: x * 1.3 + z * 0.7 };
  g.add(flame);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: '#ffb347', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.set(1.7, 1.7, 1); halo.position.y = h + 0.34;
  halo.userData = { isTorchHalo: true, phase: x * 2.1 + z, base: 0.55 };
  g.add(halo);
  g.position.set(x, 0, z);
  parent.add(g);
  return g;
}

// ── เต็นท์ผ้าใบลายทาง (4 เสา + หลังคาทรงปิรามิดลายแถบ + ชายคา + ธงยอด + โต๊ะของรางวัล) ──
function tentStripeTexture(c1 = '#FF4FA3', c2 = '#FFF7ED') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const x = c.getContext('2d');
  const n = 8, bw = 256 / n;
  for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? c2 : c1; x.fillRect(i * bw, 0, bw + 1, 256); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function addFestivalTent(parent, x, z, rotY = 0, c1 = '#FF4FA3', c2 = '#FFF7ED') {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#a16207', roughness: 0.82 });
  for (const [px, pz] of [[-1.45, -1.15], [1.45, -1.15], [-1.45, 1.15], [1.45, 1.15]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 2.35, 8), wood);
    post.position.set(px, 1.175, pz); post.castShadow = true; g.add(post);
  }
  const stripe = tentStripeTexture(c1, c2);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.15, 4), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.72, side: THREE.DoubleSide }));
  roof.rotation.y = Math.PI / 4; roof.position.y = 2.88; roof.castShadow = true; g.add(roof);
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.28, 3.25), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.72, side: THREE.DoubleSide }));
  skirt.position.y = 2.3; g.add(skirt);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 5), wood);
  pole.position.y = 3.6; g.add(pole);
  const flagShape = new THREE.Shape(); flagShape.moveTo(0, 0); flagShape.lineTo(0.55, 0.16); flagShape.lineTo(0, 0.32); flagShape.closePath();
  const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), new THREE.MeshStandardMaterial({ color: c1, side: THREE.DoubleSide, roughness: 0.5 }));
  flag.position.set(0.03, 3.72, 0); flag.userData = { isBuntingFlag: true, phase: 0.6 + x * 0.3, sway: 0.35 }; g.add(flag);
  // โต๊ะในเต็นท์ + กล่องของรางวัล
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.12, 0.8), new THREE.MeshStandardMaterial({ color: '#d59a55', roughness: 0.8 }));
  table.position.set(0, 0.85, -0.2); table.castShadow = true; g.add(table);
  for (const lx of [-0.7, 0.7]) {
    const lg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), wood);
    lg.position.set(lx, 0.4, -0.2); g.add(lg);
  }
  for (const [bx, col] of [[-0.45, '#FF4FA3'], [0.05, '#FFD600'], [0.5, '#00C2FF']]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 }));
    box.position.set(bx, 1.05, -0.16); box.castShadow = true; g.add(box);
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.07), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }));
    rib.position.set(bx, 1.05, -0.16); g.add(rib);
  }
  g.position.set(x, 0, z); g.rotation.y = rotY;
  parent.add(g);
  return g;
}

// ── ลังไม้ซ้อน (ของ.props ตกแต่งมุมฉาก) ──
function addCrateStack(parent, x, z, rot = 0) {
  const g = new THREE.Group();
  const woodM = new THREE.MeshStandardMaterial({ color: '#b89a76', roughness: 0.86 });
  const trim = new THREE.MeshStandardMaterial({ color: '#8d755a', roughness: 0.86 });
  const crate = (cx, cy, cz, s, r) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), woodM);
    c.position.set(cx, cy, cz); c.rotation.y = r; c.castShadow = true; c.receiveShadow = true; g.add(c);
    for (const ax of [-1, 1]) {
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(s + 0.04, 0.07, 0.07), trim);
      b1.position.set(cx, cy + ax * s * 0.38, cz + s * 0.47); b1.rotation.y = r; g.add(b1);
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(s + 0.04, 0.07, 0.07), trim);
      b2.position.set(cx + ax * s * 0.38, cy + s * 0.2, cz + s * 0.47); b2.rotation.y = r; g.add(b2);
    }
  };
  crate(-0.28, 0.33, 0, 0.66, 0.15);
  crate(0.42, 0.3, 0.1, 0.6, -0.25);
  crate(-0.05, 0.92, 0.04, 0.56, 0.4);
  g.position.set(x, 0, z); g.rotation.y = rot;
  parent.add(g);
}

// จำนวนผู้เล่นที่พร้อมบนลาน READY → แถบไฟนีออน/แสงเรืองสว่างขึ้น (0..1)
export function setReadyZoneEnergy(root, count = 0) {
  if (!root) return;
  root.userData.readyEnergy = Math.max(0, Math.min(1, count / 3));
}

// อัปเดตแอนิเมชันสิ่งมีชีวิตใน lobby (เรียกทุกเฟรมจาก App)
export function animateLobbyLife(root, t, dt) {
  if (!root) return;
  root.traverse((o) => {
    const u = o.userData;
    if (!u) return;
    if (u.isShoreFoam) {
      const k = 1 + Math.sin(t * 1.5 + (u.phase || 0)) * (u.amp || 0.008);
      o.scale.set(k, k, 1);
      o.material.opacity = (u.baseOpacity || 0.5) + Math.sin(t * 1.8 + (u.phase || 0) + 1) * 0.1;
    } else if (u.isFlame) {
      const fl = 1 + Math.sin(t * 11 + (u.phase || 0)) * 0.14 + Math.sin(t * 17 + (u.phase || 0) * 2) * 0.06;
      o.scale.set(1 / Math.sqrt(fl), fl, 1 / Math.sqrt(fl));
      o.rotation.z = Math.sin(t * 9 + (u.phase || 0)) * 0.08;
    } else if (u.isTorchHalo) {
      const tw = 0.5 + 0.5 * Math.sin(t * 7 + (u.phase || 0));
      o.material.opacity = (u.base || 0.5) * (0.72 + tw * 0.4);
      o.scale.setScalar(1.55 + tw * 0.25);
    } else if (u.isBalloon) {
      o.position.y = (u.baseY || 0) + Math.sin(t * 1.25 + (u.phase || 0)) * 0.11;
      o.rotation.z = Math.sin(t * 0.85 + (u.phase || 0)) * 0.07;
      o.rotation.x = Math.cos(t * 0.7 + (u.phase || 0)) * 0.04;
    } else if (u.isFairyBulb) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2.4 + (u.phase || 0));
      o.material.opacity = 0.55 + tw * 0.45;
      o.scale.setScalar(0.92 + tw * 0.2);
    } else if (u.isLanternGlow) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2.1 + (u.phase || 0));
      o.material.opacity = 0.72 + tw * 0.26;
      o.scale.setScalar(0.94 + tw * 0.12);
    } else if (u.isLanternHalo) {
      const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + (u.phase || 0));
      o.material.opacity = (u.base || 0.3) * (0.75 + tw * 0.5);
      o.scale.setScalar(0.9 + tw * 0.25);
    } else if (u.isReadyGlow) {
      const nrg = root.userData.readyEnergy || 0;
      const base = (u.baseOpacity ?? 0.2) + nrg * (u.boost ?? 0);
      o.material.opacity = Math.max(0, Math.min(1, base + Math.sin(t * (u.speed || 1.8) + (u.phase || 0)) * (u.opAmp ?? 0.05)));
    } else if (u.isPalm) {
      o.rotation.z = Math.sin(t * 0.85 + u.phase) * 0.04;
      o.rotation.x = Math.cos(t * 0.7 + u.phase * 1.3) * 0.025;
    } else if (u.isBuntingFlag) {
      o.rotation.y = Math.sin(t * 2.1 + (u.phase || 0)) * (u.sway || 0.22);
    } else if (u.isBoat) {
      o.position.y = (u.baseY || 0.1) + Math.sin(t * 1.35 + (u.phase || 0)) * 0.1;
      o.rotation.z = (u.baseRotZ || 0) + Math.sin(t * 1.05 + (u.phase || 0)) * 0.055;
      o.rotation.x = Math.sin(t * 0.9 + (u.phase || 0) + 1) * 0.035;
    } else if (u.isMovingBoat) {
      const range = 21;
      let px = u.x + u.dir * u.speed * t;
      px = ((px + range) % (range * 2)) - range;
      o.position.x = px;
      o.position.y = 0.1 + Math.sin(t * 1.5 + u.phase) * 0.1;
      o.rotation.z = Math.sin(t * 1.15 + u.phase) * 0.07;
      o.rotation.x = Math.sin(t * 0.85 + u.phase) * 0.04;
    } else if (u.isBuoy) {
      o.position.y = u.baseY + Math.sin(t * 1.7 + u.phase) * 0.07;
      o.rotation.z = Math.sin(t * 1.25 + u.phase) * 0.12;
    } else if (u.isGull) {
      const a = t * u.speed + u.phase;
      const px = u.cx + Math.cos(a) * u.rx;
      const pz = u.cz + Math.sin(a) * u.rz;
      o.position.set(px, u.y + Math.sin(t * 0.8 + u.phase) * 0.55, pz);
      const vx = -Math.sin(a) * u.rx;
      const vz = Math.cos(a) * u.rz;
      o.rotation.y = Math.atan2(vx, vz);
      const flap = 0.28 + Math.sin(t * 7.5 + u.phase) * 0.42;
      for (const w of u.wings) w.pivot.rotation.z = w.side * flap;
    } else if (u.isFish) {
      const cyc = (((t / u.period + u.phase) % 1) + 1) % 1;
      const win = 0.3;
      if (cyc < win) {
        const k = cyc / win;
        o.visible = true;
        o.position.set(u.x + (k - 0.5) * u.len * u.dir, 0.2 + Math.sin(k * Math.PI) * u.height, u.z);
        o.rotation.y = u.dir > 0 ? 0 : Math.PI;
        o.rotation.z = u.dir * Math.cos(k * Math.PI) * 0.85;
      } else {
        o.visible = false;
      }
    } else if (u.isSplash) {
      const cyc = (((t / u.period + u.phase) % 1) + 1) % 1;
      let sp = -1;
      if (cyc < 0.14) sp = cyc / 0.14;
      else if (cyc > 0.26 && cyc < 0.42) sp = (cyc - 0.26) / 0.16;
      if (sp >= 0) {
        o.material.opacity = (1 - sp) * 0.85;
        o.scale.setScalar(0.6 + sp * 2.4);
        const atEnd = cyc > 0.2;
        const edge = atEnd ? 0.5 * u.len * u.dir : -0.5 * u.len * u.dir;
        o.position.set(u.x + edge, 0.18, u.z);
      } else {
        o.material.opacity = 0;
      }
    } else if (u.isKite) {
      o.position.y = u.baseY + Math.sin(t * 1.1 + u.phase) * 0.5;
      o.rotation.z = Math.sin(t * 0.9 + u.phase) * 0.28;
      o.rotation.y = Math.sin(t * 0.6 + u.phase) * 0.35;
      o.rotation.x = Math.sin(t * 0.75 + u.phase * 1.4) * 0.12;
    } else if (u.isCrab) {
      o.position.x = u.baseX + Math.sin(t * 0.75 + u.phase) * 0.65;
      o.position.y = Math.abs(Math.sin(t * 6 + u.phase)) * 0.025;
      o.rotation.z = Math.sin(t * 6 + u.phase) * 0.04;
    } else if (u.isSparkle) {
      const tw = 0.5 + 0.5 * Math.sin(t * u.speed + u.phase);
      o.material.opacity = tw * u.base;
      o.scale.setScalar((0.5 + tw * 0.7) * (u.isSparkle === true ? 0.9 : 1));
    } else if (u.isPerchedGull) {
      // นกเกาะเสา: หันหัวสอดส่องซ้ายขวา + ขยับตัวเบา ๆ
      o.rotation.y = u.baseRotY + Math.sin(t * 0.6 + u.phase) * 0.5;
      o.position.y = u.baseY + Math.abs(Math.sin(t * 0.9 + u.phase)) * 0.03;
      if (u.head) u.head.rotation.y = Math.sin(t * 0.9 + u.phase * 1.3) * 0.35;
    } else if (u.isLighthouse) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.9 + u.phase);
      if (u.halo) {
        u.halo.material.opacity = 0.14 + pulse * 0.22;
        u.halo.scale.setScalar(0.9 + pulse * 0.22);
      }
    } else if (u.isLampHalo) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + u.phase);
      o.material.opacity = 0.16 + pulse * 0.12;
    } else if (u.isVsBadge) {
      o.position.y = (u.baseY || 0.8) + Math.sin(t * 2.1 + (u.phase || 0)) * 0.045;
    }
  });
}

export function buildLobby(activeMode = MODES[0], initialSettings = null) {
  const g = new THREE.Group();
  g.name = 'lobby';

  // ── 1. เกาะเขตร้อนทรงกลมกลางทะเล 360° + น้ำตื้น/โฟมวนรอบเกาะ (Tropical Atoll) ──
  buildAtollOcean(g);
  buildAtollIsland(g);

  // ── 2. ฟ้าโดมไล่เฉด + ดวงอาทิตย์ + เมฆลอย ──
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(160, 32, 20),
    new THREE.MeshBasicMaterial({ map: skyDomeTexture(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  skyDome.position.set(0, -6, -20);
  skyDome.renderOrder = -10;
  g.add(skyDome);

  // ดวงอาทิตย์ต่ำติดขอบฟ้าฝั่งขวา (ไม่ลอยสูงดึงสายตา) — โทนอบอุ่นชวนให้บรรยากาศชายทะเล
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(5.5, 24, 18), new THREE.MeshBasicMaterial({ color: '#fff3b0', fog: false }));
  sunMesh.position.set(40, 20, -140);
  g.add(sunMesh);
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 18), new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.25, fog: false, depthWrite: false }));
  sunHalo.position.copy(sunMesh.position);
  g.add(sunHalo);

  // เมฆลอยเป็นแนวยาวเหนือขอบฟ้า (อยู่โซนฟ้าด้านบน ~15% ของจอ) — เล็มสายตาไว้ที่ระดับขอบฟ้า ไม่ยกขึ้นสูง
  addCloud(g, -26, 15.5, -74, 2.6);
  addCloud(g, 11, 16.5, -86, 3.2);
  addCloud(g, 31, 14.6, -70, 2.4);
  addCloud(g, -48, 17.6, -104, 4.4);
  addCloud(g, 52, 16.6, -98, 4.0);
  addCloud(g, -8, 13.8, -60, 1.7);
  addCloud(g, 20, 13.6, -56, 1.6);
  addCloud(g, -44, 14.6, -34, 2.6);
  addCloud(g, 46, 15.2, -20, 2.9);
  addCloud(g, -34, 15.8, -64, 2.4);
  addCloud(g, 38, 16.0, -56, 2.2);

  // ── 3. (ทะเล 360° + โฟมรอบเกาะสร้างไว้ใน buildAtollOcean ด้านบนแล้ว) ──

  // ── 4. เกาะ + ประภาคาร (จุดนำสายตา) + เรือใบแล่น + ทุ่น ──
  addIsland(g, -6, -30.5, 2.3);
  addLighthouse(g, { x: -6.6, z: -30.9, baseY: 1.32, s: 1.0 });
  addIsland(g, 7.2, -35, 1.55);
  addIsland(g, -18, -47, 2.7);
  addIsland(g, 20, -54, 2.1);
  // เกาะเล็กข้างเกาะ (เห็นเป็นฉากหน้ามุมข้างเมื่อเลื่อนกล้อง)
  addIsland(g, -18.4, 6.2, 1.05);
  addIsland(g, 18.6, 7.0, 0.96);
  addIsland(g, -21.5, -7.5, 1.25);
  addIsland(g, 21.0, -8.5, 1.1);
  g.add(makeSailboat({ hullColor: '#ffffff', sailColor: '#FF3B30', sail2Color: '#FFD600', scale: 1.7, x: -5, z: -21, speed: 0.95, dir: 1, phase: 0.3 }));
  g.add(makeSailboat({ hullColor: '#FFD600', sailColor: '#2D5BFF', sail2Color: '#ffffff', scale: 1.25, x: 7, z: -27.5, speed: 0.7, dir: -1, phase: 1.7 }));
  [[-2.3, -10.9, '#FF3B30'], [2.7, -11.8, '#FFD600']].forEach(([bx, bz, c], i) => {
    const bu = new THREE.Group();
    const buoy = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }));
    buoy.position.y = 0.22; bu.add(buoy);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    top.position.y = 0.55; bu.add(top);
    bu.position.set(bx, 0, bz);
    bu.userData.isBuoy = true; bu.userData.baseY = 0; bu.userData.phase = i * 1.4;
    g.add(bu);
  });

  // ── 5. หัวหาด (headland) ซ้าย-ขวายื่นเข้าอ่าว + โขดหิน + ปาล์มเอน + เสาธง ──
  // หัวหาด (headland) ซ้าย-ขวาเยื้องออกไปริมขอบจอ — เป็นกรอบฉากริมทะเล ไม่บังโซน
  addDune(g, -12.5, -3.3, 2.7, 0.92, 2.2, '#fde68a');
  addDune(g, -13.2, -1.3, 2.1, 0.66, 1.7, '#fcd34d');
  addDune(g, -11.3, -3.5, 1.7, 0.55, 1.4, '#fef3c7');
  addDune(g, 12.5, -3.3, 2.7, 0.92, 2.2, '#fde68a');
  addDune(g, 13.2, -1.3, 2.1, 0.66, 1.7, '#fcd34d');
  addDune(g, 11.3, -3.5, 1.7, 0.55, 1.4, '#fef3c7');
  const rockMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92 });
  [[-12.0, -3.9, 0.5], [-13.6, -2.4, 0.62], [-11.0, -3.6, 0.28], [12.0, -3.9, 0.5], [13.6, -2.4, 0.62], [11.0, -3.6, 0.28]].forEach(([rx, rz, rs], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rs, 0), rockMat);
    rock.position.set(rx, 0.14 + rs * 0.22, rz);
    rock.rotation.set(i * 0.9, i * 1.7, i * 0.6);
    rock.scale.set(1.15, 0.72, 0.95);
    rock.castShadow = true; rock.receiveShadow = true;
    g.add(rock);
  });
  // (ไม่มีปาล์มกระจัดกระจายริมหัวหาด — รวมเป็นคู่หลังกลุ่มพร็อพซ้าย/ขวาแทน)
  const poleL = addBuntingPole(g, -11.3, -3.6, 3.2);
  const poleR = addBuntingPole(g, 11.3, -3.6, 3.2);

  // ── 6. ท่าเรือไม้กลางอ่าว · เรือสปีดโบ๊ทเทียบท่าฝั่งขวา · เรือพายฝั่งซ้าย · นกเกาะเสา · ป้ายธง ──
  const pier = addPier(g, { x: 0, zRoot: -3.15, zLandingEnd: -5.75, zEnd: -13.2, w: 2.5, landingW: 3.8, y: 0.36 });
  addSpeedBoat(g, { x: 3.55, z: -8.25, rotY: -1.02, s: 1.16 });
  addMooringRope(g, { x: 1.22, y: 0.5, z: -8.6 }, { x: 2.45, y: 0.62, z: -7.8 }, 0.22);
  addMooringRope(g, { x: 1.22, y: 0.5, z: -6.9 }, { x: 2.5, y: 0.58, z: -7.1 }, 0.16);
  addMooredRowboat(g, { x: -2.65, z: -8.75, rotY: 0.24, hullColor: '#FF3B30', accent: '#ffffff', s: 1.05 });
  addMooringRope(g, { x: -1.22, y: 0.5, z: -8.3 }, { x: -2.2, y: 0.56, z: -8.5 }, 0.16);
  const wp = pier.userData.walkPosts || [];
  [wp[2], wp[5], wp[3]].filter(Boolean).forEach((p, i) => {
    addPerchedGull(g, { x: p.x, y: p.top + 0.02, z: p.z, rotY: i === 0 ? 0.7 : i === 1 ? -0.8 : 0.35, s: 1.05 });
  });
  // ป้ายธงจากเสาหัวหาดซ้าย-ขวา พาดเข้าโคนเสาท่าเรือ (กรอบสายตาเหนือทางลงท่า)
  addBunting(g, poleL.x, poleL.y - 0.08, poleL.z, -1.77, 2.0, -3.3, 0.5, 19);
  addBunting(g, poleR.x, poleR.y - 0.08, poleR.z, 1.77, 2.0, -3.3, 0.5, 19);

  // ── 7. เรือหัวโทงเทียบฝั่งขวา + เซิร์ฟบอร์ดปักริมหัวหาด + โขดหินมนขนาบท่าเรือ ──
  addLongTailBoat(g, { x: 8.35, z: -7.15, rotY: 1.16, s: 0.92, baseY: 0.06 });
  addSurfboard(g, -12.0, -0.9, 0.5, '#FF2D87', '#ffffff');
  addSurfboard(g, 12.0, -0.8, -0.5, '#00E5FF', '#FFD600');
  addSmoothRocks(g, [-2.9, -4.45, 0.62], [-3.55, -4.95, 0.36], [-2.45, -5.05, 0.24]);
  addSmoothRocks(g, [2.85, -4.4, 0.66], [3.55, -4.9, 0.38], [2.35, -5.05, 0.22]);

  // ── 8. ลาน READY: ลานไม้แปดเหลี่ยมขอบมน + เสาไม้เตี้ย/เชือกป่าน (สร้างครั้งเดียว) + มงกุฎจาง/แถบไฟนีออน/ตาข่าย/ป้าย/ธง ตามโหมด ──
  buildReadyDeck(g);
  rebuildReadyZone(g, activeMode);

  // ── 9. จัดฉาก Negative Space 40%: ด้านหน้าลาน READY โล่ง + พร็อพ 2 กลุ่ม (ซ้ายบาร์/พักผ่อน · ขวากิจกรรม) + ปาล์มคู่หลังกลุ่ม ──
  // 9.1 ทางเดินหน้าเวที: ทรายโล่ง + รอยเท้าจาง ๆ + แผ่นไม้ทางเดินเตี้ย 3 แผ่น นำสายตาขึ้นลาน READY
  addFootprints(g, 0, 9.7, 0, 6.45, 6);
  addSteppingPlank(g, 0.02, 9.55, 0.05);
  addSteppingPlank(g, 0.06, 8.6, -0.04);
  addSteppingPlank(g, -0.03, 7.65, 0.03);
  // หอย/ดาวทะเลชิ้นเล็กข้างทางเดิน (ไม่กีดขวาง)
  addStarfish(g, -1.15, 8.95, 0.24, '#eec98a', 0.5);
  addShell(g, 1.12, 9.15, '#f4d2c2', 0.4, 1.15);
  addShell(g, -1.05, 7.95, '#f7e3c2', 1.1, 1.05);
  addStarfish(g, 1.08, 7.85, 0.22, '#efb487', 0.9);
  addShell(g, 1.25, 8.7, '#f0c3c9', 0.8, 1.0);

  // 9.1.5 เงาสัมผัสใต้พร็อพ (ช่วยให้ทุกชิ้นดูตั้งอยู่บนทรายจริง + เสริมเงาจากดวงอาทิตย์)
  addContactShadow(g, -8.9, 8.25, 5.4, 3.8, 0.22);     // Tiki Bar
  addContactShadow(g, -10.85, 8.95, 2.2, 2.0, 0.2);    // ลังไม้
  addContactShadow(g, -7.75, 9.35, 1.5, 1.2, 0.18);    // กล่องเย็น
  addContactShadow(g, -11.6, 5.85, 2.8, 2.6, 0.17);    // ร่ม
  addContactShadow(g, -10.55, 6.55, 1.5, 1.5, 0.18);   // เก้าอี้
  addContactShadow(g, -12.15, 6.85, 1.5, 1.5, 0.18);
  addContactShadow(g, -12.35, 5.6, 1.6, 1.6, 0.2);     // โต๊ะเครื่องดื่ม
  addContactShadow(g, -12.75, 3.5, 2.4, 2.2, 0.22);    // ปาล์มซ้าย (สูง)
  addContactShadow(g, -11.75, 4.05, 1.7, 1.6, 0.2);    // ปาล์มซ้าย (เตี้ย)
  addContactShadow(g, 9.15, 8.35, 3.9, 2.3, 0.22);     // ร้านเซิร์ฟบอร์ด
  addContactShadow(g, 12.85, 3.3, 2.4, 2.2, 0.22);     // ปาล์มขวา (สูง)
  addContactShadow(g, 11.85, 3.85, 1.7, 1.6, 0.2);     // ปาล์มขวา (เตี้ย)
  addContactShadow(g, 11.4, 7.65, 2.4, 2.2, 0.21);     // ปราสาททราย
  addContactShadow(g, 10.65, 9.45, 1.2, 1.1, 0.18);    // ลูกบอล
  addContactShadow(g, 10.25, 7.65, 1.3, 1.1, 0.18);    // กระเป๋า
  addContactShadow(g, 8.85, -2.1, 3.2, 3.0, 0.22);     // ป้อมไลฟ์การ์ด
  addContactShadow(g, 9.85, 3.85, 3.4, 1.8, 0.15);     // เปลญวน

  // 9.2 กลุ่มซ้าย (8–10 นาฬิกา): Tiki Bar + ลังไม้ + กล่องเย็น + ร่มชมพูพาสเทล/เก้าอี้ 2 ตัว/โต๊ะเครื่องดื่ม + ปาล์มคู่ด้านหลัง
  addTikiBar(g, -8.9, 8.25, 0.55);
  addCrateStack(g, -10.85, 8.95, 0.35);
  addCooler(g, -7.75, 9.35, 0.2, '#4ec3e8');
  addUmbrella(g, -11.6, 5.85, '#ff8fae', 1.02);
  addDeckChair(g, -10.55, 6.55, 0.55, '#ffc46b');
  addDeckChair(g, -12.15, 6.85, 0.35, '#6ec8ee');
  addDrinkTable(g, -12.35, 5.6, 0.2);
  addDune(g, -12.8, 3.55, 1.25, 0.3, 1.0, '#f5e3c2');
  addPalm(g, -12.75, 3.5, 1.18, 0.4, 0.04);
  addPalm(g, -11.75, 4.05, 0.78, 0.26, 0.04);
  addTropicalBush(g, -13.55, 4.35, 0.6, '#ff9ec4');
  addTropicalBush(g, -10.15, 9.95, 0.5, '#ffce74');

  // 9.3 กลุ่มขวา (2–4 นาฬิกา): ร้านเซิร์ฟบอร์ดพาสเทล + ปราสาททราย/ผ้าเช็ดตัว/ลูกบอล + เปลญวน/ไลฟ์การ์ด + ปาล์มคู่ด้านหลัง
  addSurfRack(g, 9.15, 8.35, -0.5);
  addDune(g, 12.25, 3.55, 1.2, 0.3, 0.98, '#f5e3c2');
  addPalm(g, 12.85, 3.3, 1.15, -0.4, 0.04);
  addPalm(g, 11.85, 3.85, 0.78, -0.26, 0.04);
  addBeachTowel(g, 10.45, 6.25, 0.12, '#4fc3ea', '#ffe08a');
  addSandcastle(g, 11.4, 7.65, 0.96);
  addBeachBag(g, 10.25, 7.65, 0.3, '#ffc452');
  addCrab(g, 10.55, 8.5, '#e59a88');
  addBeachBall(g, 10.65, 9.45);
  addHammock(g, 8.7, 0.95, 10.95, 3.85, 1.82);
  addLifeguardTower(g, 8.85, -2.1, -0.32, 0.95);
  addTropicalBush(g, 13.25, 4.55, 0.58, '#ffce74');
  addTropicalBush(g, 11.45, 9.75, 0.48, '#ff9ec4');

  // 9.4 ห่วงยางพาสเทลลอยน้ำข้างกลุ่มขวา (รวมไว้ฝั่งเดียว ไม่กระจายรอบเกาะ)
  addDonutFloat(g, 13.4, 10.05, '#ff9a84');
  addDonutFloat(g, 14.2, 9.15, '#6ecdf0');

  // 9.5 ของชิ้นเล็กเฉพาะในกลุ่ม (ไม่กระจายริมเกาะ)
  addStarfish(g, 10.85, 6.05, 0.22, '#e9d2a0', 0.5);
  addShell(g, 11.95, 8.4, '#f0d9d2', 0.6, 1.1);
  addShell(g, -9.85, 7.1, '#ecdfc8', 0.4, 1.1);

  // ── 10. ชีวิตริมทะเล: นกนางนวลบินวน • ปลากระโดด • ว่าว • ประกายน้ำ ──
  addSeagull(g, { cx: 0, cz: -15, rx: 7.5, rz: 3.4, y: 6.2, speed: 0.46, phase: 0, size: 1.3 });
  addSeagull(g, { cx: -3, cz: -22, rx: 9, rz: 4.2, y: 7.2, speed: 0.36, phase: 2.1, size: 1.05 });
  addSeagull(g, { cx: 3, cz: -18, rx: 5.5, rz: 2.6, y: 5.2, speed: 0.55, phase: 4.2, size: 0.9 });
  addJumpFish(g, { x: -3.2, z: -12.5, color: '#FF7A00', length: 2.2, dir: 1, period: 5.2, phase: 0.1, height: 1.45 });
  addJumpFish(g, { x: 3.6, z: -14.5, color: '#FF2D87', length: 2.4, dir: -1, period: 6.4, phase: 0.55, height: 1.55 });
  addJumpFish(g, { x: -6.0, z: -13.0, color: '#FFD600', length: 2.0, dir: 1, period: 7.2, phase: 0.35, height: 1.3 });
  addKite(g, { x: -5.8, y: 8.2, z: -16, color: '#FFD600', color2: '#FF3B30', size: 1.35, phase: 0.4 });
  addKite(g, { x: 6.6, y: 8.8, z: -17, color: '#00E5FF', color2: '#FF4FA3', size: 1.1, phase: 2.2 });
  addSeagull(g, { cx: 6, cz: -12, rx: 4.5, rz: 2.2, y: 5.6, speed: 0.62, phase: 1.1, size: 0.8 });
  addSeagull(g, { cx: -6, cz: -13, rx: 4, rz: 2.0, y: 6.6, speed: 0.5, phase: 3.4, size: 0.85 });
  addSeaSparkles(g);

  return g;
}

// ── textures ──
function artPosterTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 524;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 524);
  g.addColorStop(0, '#a855f7');
  g.addColorStop(1, '#7c3aed');
  x.fillStyle = g;
  x.fillRect(0, 0, 1024, 524);
  x.strokeStyle = '#fde047';
  x.lineWidth = 8;
  x.strokeRect(24, 24, 976, 476);
  x.textAlign = 'center';
  x.fillStyle = '#fde047';
  x.font = 'bold 68px ui-sans-serif, sans-serif';
  x.fillText('MODE 1', 512, 96);
  x.fillStyle = '#f5f3ff';
  x.font = 'bold 42px ui-sans-serif, sans-serif';
  x.fillText('ทดสอบความเร็วพิมพ์ภาษาอังกฤษ', 512, 160);
  x.font = 'bold 74px ui-sans-serif, sans-serif';
  x.fillStyle = 'rgba(255,255,255,0.9)';
  x.fillText('FAST · TYPE · GAME', 512, 268);
  // แป้นพิมพ์
  const kw = 64;
  const kh = 46;
  for (let r = 0; r < 3; r++) {
    const keys2 = r === 2 ? 6 : 8;
    const rowW = keys2 * kw;
    const rx = r === 2 ? 512 - rowW / 2 : 512 - rowW / 2 - (8 - keys2) * kw / 2 + (2 - r) * 10;
    for (let k = 0; k < keys2; k++) {
      const kx = rx + k * kw;
      const ky = 330 + r * (kh + 8);
      x.fillStyle = 'rgba(255,255,255,0.92)';
      x.beginPath();
      x.roundRect(kx + 3, ky, kw - 6, kh - 6, 8);
      x.fill();
      x.fillStyle = '#5b21b6';
      x.font = 'bold 22px sans-serif';
      x.fillText(String.fromCharCode(65 + r * 8 + k), kx + kw / 2, ky + kh / 2 + 7);
    }
  }
  // นาฬิกา
  x.strokeStyle = 'rgba(253,224,71,0.4)';
  x.lineWidth = 14;
  x.beginPath();
  x.arc(886, 120, 58, 0, Math.PI * 2);
  x.stroke();
  x.strokeStyle = '#fde047';
  x.beginPath();
  x.arc(886, 120, 58, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.7);
  x.stroke();
  x.fillStyle = '#fde047';
  x.font = 'bold 46px sans-serif';
  x.fillText('60s', 886, 138);
  x.fillStyle = '#c4b5fd';
  x.font = '30px sans-serif';
  x.fillText('คะแนน = ตัวอักษรถูก · คำยาวแต้มมาก', 512, 490);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rulesPosterTexture() {
  const c = document.createElement('canvas');
  c.width = 820;
  c.height = 576;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(124,58,237,0.55)';
  x.fillRect(0, 0, 820, 576);
  x.strokeStyle = 'rgba(253,224,71,0.7)';
  x.lineWidth = 10;
  x.strokeRect(28, 28, 820 - 56, 576 - 56);
  x.textAlign = 'center';
  x.fillStyle = '#fde047';
  x.font = 'bold 54px ui-sans-serif, sans-serif';
  x.fillText('📝 วิธีเล่น', 410, 92);
  const lines = [
    '1. เดินเข้าลานไม้ READY เพื่อพร้อม',
    '2. โฮสต์กด START GAME ที่แผงขวา',
    '3. พิมพ์คำภาษาอังกฤษให้ตรงคำที่โชว์',
    '4. ครบคำ = คะแนน (คำยาวแต้มมาก)',
    '5. แข่ง 60 วินาที ใครคะแนนสูงสุดชนะ',
    '6. คนไม่พร้อม = ผู้ชม (spectator)',
  ];
  x.textAlign = 'left';
  x.font = '30px ui-sans-serif, sans-serif';
  x.fillStyle = '#ffffff';
  lines.forEach((l, i) => x.fillText(l, 96, 188 + i * 62));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function edgeRingCanvas() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 590;
  const cx = c.getContext('2d');
  cx.strokeStyle = 'rgba(253,224,71,0.95)';
  cx.lineWidth = 16;
  const pad = 34;
  cx.strokeRect(pad, pad, c.width - pad * 2, c.height - pad * 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ═══════════════════════════════════════════════════════════════
//  แท่นรับรางวัลตอนจบเกม (3D):
//   - solo  : 3 อันดับ (ที่ 1 กลางสูงสุด / ที่ 2 ซ้าย / ที่ 3 ขวา)
//   - team  : ทุกคน — ทีมชนะอยู่ชั้นบนสุด, ทีมแพ้อยู่ชั้นล่าง
// ═══════════════════════════════════════════════════════════════
function podiumLabelTexture(text, { fontPx = 150, fill = '#ffffff', stroke = '#0b3b63', sub = '' } = {}) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.clearRect(0, 0, 512, 256);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  // fit
  let fs = fontPx;
  x.font = '900 ' + fs + 'px ui-sans-serif, sans-serif';
  let tw = x.measureText(text).width;
  if (tw > 460) { fs = Math.max(40, Math.floor(fs * 460 / tw)); x.font = '900 ' + fs + 'px ui-sans-serif, sans-serif'; }
  const ty = sub ? 150 : 132;
  x.lineJoin = 'round';
  x.lineWidth = Math.max(8, fs * 0.09);
  x.strokeStyle = stroke;
  x.strokeText(text, 256, ty);
  x.fillStyle = fill;
  x.fillText(text, 256, ty);
  if (sub) {
    x.font = '900 34px ui-sans-serif, sans-serif';
    x.lineWidth = 8;
    x.strokeStyle = stroke;
    x.strokeText(sub, 256, 52);
    x.fillStyle = '#fde047';
    x.fillText(sub, 256, 52);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function addPodiumBase(g, w, d, y = 0.1) {
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.2, d),
    new THREE.MeshStandardMaterial({ color: '#0b3b63', roughness: 0.6 })
  );
  base.position.set(0, 0.1, 0);
  base.receiveShadow = true;
  base.castShadow = true;
  g.add(base);
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.18, 0.07, d + 0.12),
    new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.3, metalness: 0.45 })
  );
  trim.position.set(0, 0.215, 0);
  g.add(trim);
}

const PODIUM_Y0 = 0.25;

function addPodiumStep(g, { x, z, w, d, h, color, tex }) {
  const topColor = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.28);
  const sideColor = new THREE.Color(color).multiplyScalar(0.82);
  const mat = new THREE.MeshStandardMaterial({ color: sideColor, roughness: 0.42, metalness: 0.18 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  box.position.set(x, PODIUM_Y0 + h / 2, z);
  box.castShadow = true;
  box.receiveShadow = true;
  g.add(box);
  // แผ่นหน้า (มีข้อความ/เลขอันดับ) — วางให้พ้นขอบฐานกันถูกบังจากมุมกล้องสูง
  const plateBottom = PODIUM_Y0 + Math.max(0.17, h * 0.5);
  const plateTop = PODIUM_Y0 + h - 0.04;
  const ph = Math.max(0.12, plateTop - plateBottom);
  const pw = Math.min(w * 0.92, ph * 2.0);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(pw, ph),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: false })
  );
  plate.position.set(x, plateBottom + ph / 2, z + d / 2 + 0.02);
  g.add(plate);
  // ขอบบนสีทอง + หน้าสีอ่อน
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08),
    new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.3, metalness: 0.4 })
  );
  cap.position.set(x, PODIUM_Y0 + h, z);
  cap.castShadow = true;
  cap.receiveShadow = true;
  g.add(cap);
  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.05, d - 0.05),
    new THREE.MeshStandardMaterial({ color: topColor, roughness: 0.5 })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.set(x, PODIUM_Y0 + h + 0.056, z);
  top.receiveShadow = true;
  g.add(top);
  return PODIUM_Y0 + h + 0.06;   // y ของพื้นผิวให้ตัวละครยืน
}

export function createResultPodium() {
  const g = new THREE.Group();
  g.name = 'resultPodium';
  g.visible = false;
  return g;
}

export function clearResultPodium(g) {
  if (!g) return;
  for (let i = g.children.length - 1; i >= 0; i--) {
    const o = g.children[i];
    g.remove(o);
    o.traverse((c) => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) {
        if (c.material.map) c.material.map.dispose();
        c.material.dispose();
      }
    });
  }
}

// spec solo: { mode:'solo' }                  → top 3
// spec team: { mode:'team', tiers:[{key,label,color,count,height,z}] } → ทุกคน
export function layoutResultPodium(g, spec) {
  clearResultPodium(g);
  const SP = 2.08;
  if (spec.mode === 'team') {
    const tiers = spec.tiers.map((t) => ({ ...t, w: Math.max(3.7, t.count * SP + 0.85), d: 2.35 }));
    const width = Math.max(...tiers.map((t) => t.w));
    const maxAbsZ = Math.max(...tiers.map((t) => Math.abs(t.z))) + 1.25;
    addPodiumBase(g, width + 1.3, maxAbsZ * 2 + 0.25);
    const slots = {};
    for (const t of tiers) {
      const tex = podiumLabelTexture(t.label, {
        fontPx: 92,
        fill: '#ffffff',
        stroke: '#1e1b4b',
        sub: t.sub || '',
      });
      const topY = addPodiumStep(g, { x: 0, z: t.z, w: t.w, d: t.d, h: t.height, color: t.color, tex });
      slots[t.key] = Array.from({ length: t.count }, (_, i) => ({
        x: (i - (t.count - 1) / 2) * SP,
        y: topY,
        z: t.z,
      }));
    }
    return { mode: 'team', width: width + 1.3, centerX: 0, slots };
  }
  // solo: 3 steps
  const sw = 2.52, gap = 0.06, d = 2.5;
  const defs = [
    { rank: 1, x: 0, h: 1.62, color: '#fbbf24', label: '1', sub: '👑 WINNER' },
    { rank: 2, x: -(sw + gap), h: 1.08, color: '#cbd5e1', label: '2', sub: '2nd' },
    { rank: 3, x: (sw + gap), h: 0.66, color: '#f59e0b', label: '3', sub: '3rd' },
  ];
  const width = sw * 3 + gap * 2;
  addPodiumBase(g, width + 1.2, d + 0.9);
  const slots = [];
  for (const df of defs) {
    const tex = podiumLabelTexture(df.label, { fontPx: 175, fill: '#ffffff', stroke: '#0b3b63', sub: df.sub });
    const topY = addPodiumStep(g, { x: df.x, z: 0, w: sw, d, h: df.h, color: df.color, tex });
    slots[df.rank - 1] = { x: df.x, y: topY, z: 0 };
  }
  return { mode: 'solo', width: width + 1.2, centerX: 0, slots };
}

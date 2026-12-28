// ── App: full loop (HOME→สร้าง/join→CUSTOMIZE→LOBBY free-roam→GAME/spectator) ──
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createCharacter, tickCharacter, hopCharacter, setBaseY, setHostCrown, setReadyBadge, setReadyRingColor, setHostCountBadge, makeEmojiSprite, setGhost, setCharacterName } from '../shared/game/character3d.js';
import { createRound } from '../minigame/registry.js';
import { BOSS_TUNE } from '../minigame/boss/index.js';
import {
  buildBooth, buildArena, buildLobby, PODS, BOSS_POS, BOSS_ZONE, BOSS_ATTACK_BOARD,
  LOBBY, READY_ZONE, SPAWN, inReadyZone, readyLaneOf, readyLaneSpot, readyZoneLayout, clampLobby, lobbySpawnSlot, animateLobbyLife, setReadyZoneEnergy,
  rebuildLobbyModePanels, createResultPodium, layoutResultPodium, plankTexture,
} from '../shared/game/world.js';
import { ScreenManager, toast, confetti } from '../shared/ui/ui.js';
import * as S from './screens.js';
import { PartyClient, resolvePartyHost } from '../shared/net/partyClient.js';
const { bossCanvasEl, ensureBossCanvas, syncBossCanvasSize } = S;
import { WORDS, ROUND, PRESETS, MODES, TOP_MODES, WORD_TIERS, DEFAULT_SETTINGS, BOSS_HP_CHOICES, EMOJI_CHOICES, COLOR_CHOICES, FACE_TINTS, PATTERNS, RANDOM_NAMES, topModeOf, modeLabel } from '../shared/config/presets.js';
import { audio, sfx } from '../shared/audio/audioManager.js';

const scene = new THREE.Scene();
// ฟ้ากราดิเอนต์เต็มจอ (ลึกกว่าเดิม)
{
  const bgc = document.createElement('canvas');
  bgc.width = 16; bgc.height = 256;
  const bx = bgc.getContext('2d');
  const bg = bx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, '#0a57a6');
  bg.addColorStop(0.4, '#0f8bd6');
  bg.addColorStop(0.78, '#35b4ea');
  bg.addColorStop(1, '#bfeafb');
  bx.fillStyle = bg;
  bx.fillRect(0, 0, 16, 256);
  const bgt = new THREE.CanvasTexture(bgc);
  bgt.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgt;
}
scene.fog = new THREE.Fog('#cfeeff', 40, 145);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('canvas'), antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
renderer.autoClear = false;   // Fight Boss แบ่งจอ 2 วิว: เคลียร์เองครั้งเดียวแล้วเรนเดอร์ 2 กล้อง

const FRUST = 7;
// มือถือแนวตั้ง (P0 responsive): จอ ≤820px และสูงกว่ากว้าง — ใช้เลย์เอาต์ "เวทีบน + แผงล่าง"
function isMobilePortrait() { return window.innerWidth <= 820 && window.innerHeight > window.innerWidth; }
// booth/home = กล้อง ortho เดิม | lobby/game = กล้อง perspective จริง (ได้มิติDepth ไม่แบนเหมือนภาพนิ่ง)
const orthoCam = new THREE.OrthographicCamera(-FRUST, FRUST, FRUST, -FRUST, 0.1, 100);
const perspCam = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
// Fight Boss: กล้อง 2 วิวสำหรับครึ่งซ้าย/ครึ่งขวาของจอ
const bossCamL = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
const bossCamR = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
let camera = orthoCam;
let controls;
const controlsO = new OrbitControls(orthoCam, renderer.domElement);
controlsO.enableDamping = true;
controlsO.dampingFactor = 0.1;
controlsO.minZoom = 1.2;
controlsO.maxZoom = 10;
controlsO.maxPolarAngle = Math.PI * 0.46;
controlsO.enabled = false;   // ใช้ระบบ pan/tilt เอง (ไม่หมุนกล้อง)
const controlsP = new OrbitControls(perspCam, renderer.domElement);
controlsP.enableDamping = true;
controlsP.dampingFactor = 0.08;
controlsP.minDistance = 7;
controlsP.maxDistance = 32;
controlsP.maxPolarAngle = Math.PI * 0.45;
controlsP.enablePan = false;
controlsP.enabled = false;
controls = controlsO;

// ── กล้องลอบบี้แบบ Diablo: มุม fix (ก้ม 27.5° เห็นหน้าตัวละครชัด), ล้อ zoom, ค่อยๆ ตามแนวลึก ──
const CAM_OFFSET_Y = 11.40, CAM_OFFSET_Z = 17.30;   // ก้ม 27.5° จากแนวนอน (atan((11.40−2.4)/17.30) ≈ 27.5°) ระยะเอียง ~19.5
const CAM = {
  target: new THREE.Vector3(0, 0, 0),
  offset: new THREE.Vector3(0, CAM_OFFSET_Y, CAM_OFFSET_Z),
  zoom: 0.375,  // อ่าวเสี้ยว: ลาน READY ไม้ฝั่งซ้าย + ท่าเรือ/เรือสปีดโบ๊ทกลาง + ปาล์ม/พร็อพขวา + ทะเล/เกาะ/ประภาคารติดขอบฟ้า
};
renderer.domElement.addEventListener('wheel', (e) => {
  if (phase !== 'lobby') return;
  e.preventDefault();
  CAM.zoom = Math.min(1.8, Math.max(0.28, CAM.zoom * (1 + (e.deltaY > 0 ? -0.12 : 0.12))));
}, { passive: false });

// ── กล้อง: ลากเพื่อ "เลื่อนซ้าย-ขวา" + "ก้ม-เงยเล็กน้อย" (ไม่หมุนหันกล้อง) + pinch/wheel ซูม ──
const LOBBY_PIVOT_Y = 2.4;
const LOBBY_OY = 9.0, LOBBY_OZ = 17.3;   // ระยะ offset ตั้งต้นจากจุดโฟกัส (สูง 9 · ถอยหลัง 17.3)
const LOBBY_PAN_MAX = 4.4, LOBBY_TILT_MAX = 0.16;
const lobbyView = { pan: 0, panT: 0, tilt: 0, tiltT: 0, pointers: new Map(), pinchDist: 0, pinchZoom: 0 };
function resetLobbyView() {
  lobbyView.pan = lobbyView.panT = 0;
  lobbyView.tilt = lobbyView.tiltT = 0;
  lobbyView.pointers.clear();
  lobbyView.pinchDist = 0;
}
function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// booth (home / join / customize): pan/tilt/zoom ผู้เล่น疊บน base pose (ไม่ใช้ OrbitControls หมุน)
const boothView = { pan: 0, panT: 0, tilt: 0, tiltT: 0, zoomMul: 1, pointers: new Map(), pinchDist: 0, pinchZoom: 0 };
function resetBoothView() {
  boothView.pan = boothView.panT = 0;
  boothView.tilt = boothView.tiltT = 0;
  boothView.zoomMul = 1;
  boothView.pointers.clear();
  boothView.pinchDist = 0;
}
function boothPanLimit() {
  if (phase === 'customize' && isMobilePortrait()) return 0.35;
  return phase === 'customize' ? 1.05 : 2.2;
}
function boothTiltMax() { return phase === 'customize' && isMobilePortrait() ? 0.055 : 0.11; }
function boothBaseZoom() { return (phase === 'customize' ? customBoothPose() : homeBoothPose()).zoom; }

// ใส่ค่า pan/tilt/zoom ของผู้เล่นทับ base pose (ทิศกล้องคงเดิม — pan = เลื่อนขนาน, tilt = ก้มเงยรอบแกนนอน)
function applyBoothUserView() {
  const base = phase === 'customize' ? customBoothPose() : homeBoothPose();
  const cam = base.camPos.clone(), tgt = base.target.clone();
  const flat = new THREE.Vector3(tgt.x - cam.x, 0, tgt.z - cam.z);
  if (flat.lengthSq() < 1e-8) flat.set(0, 0, -1);
  flat.normalize();
  const right = new THREE.Vector3().crossVectors(flat, new THREE.Vector3(0, 1, 0)).normalize();
  cam.addScaledVector(right, boothView.pan); tgt.addScaledVector(right, boothView.pan);
  const off = cam.clone().sub(tgt);
  off.applyAxisAngle(right, boothView.tilt);
  cam.copy(tgt).add(off);
  orthoCam.position.copy(cam);
  orthoCam.zoom = base.zoom * boothView.zoomMul;
  orthoCam.updateProjectionMatrix();
  orthoCam.lookAt(tgt);
  controlsO.target.copy(tgt);
  if (previewChar) { previewChar.position.x = base.previewX; previewChar.position.z = 0; }
}

renderer.domElement.style.touchAction = 'none';
function activeDragView() {
  if (phase === 'lobby' && !lobbyStart && !lobbyIntro.active) return lobbyView;
  if ((phase === 'home' || phase === 'join' || phase === 'customize') && !boothAnim) return boothView;
  return null;
}
renderer.domElement.addEventListener('pointerdown', (e) => {
  const V = activeDragView();
  if (!V) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  V.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch {}
  if (V.pointers.size === 2) {
    const pts = [...V.pointers.values()];
    V.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
    V.pinchZoom = V === lobbyView ? CAM.zoom : boothView.zoomMul;
  }
});
renderer.domElement.addEventListener('pointermove', (e) => {
  const isLobby = phase === 'lobby' && !lobbyStart && !lobbyIntro.active;
  const isBooth = (phase === 'home' || phase === 'join' || phase === 'customize') && !boothAnim;
  const V = isLobby ? lobbyView : isBooth ? boothView : null;
  if (!V) return;
  const pt = V.pointers.get(e.pointerId);
  if (!pt) return;
  const dx = e.clientX - pt.x, dy = e.clientY - pt.y;
  pt.x = e.clientX; pt.y = e.clientY;
  if (V.pointers.size === 2) {
    const pts = [...V.pointers.values()];
    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1;
    if (V.pinchDist > 0) {
      const ratio = d / V.pinchDist;
      if (isLobby) CAM.zoom = clampNum(V.pinchZoom * ratio, 0.28, 1.1);
      else boothView.zoomMul = clampNum(V.pinchZoom * ratio, 0.72, 1.45);
    }
    return;
  }
  if (e.pointerType === 'mouse' && e.buttons === 0) return;
  if (isLobby) {
    // 1:1 กับผิวทราย: ลากขวา = กล้องเลื่อนซ้าย (ฉากตามมือ), ลากขึ้น/ลง = ก้มเงยเล็กน้อย
    const chPx = renderer.domElement.clientHeight || window.innerHeight;
    const wpp = (2 * Math.tan((19 * Math.PI) / 180) * 19.5 / Math.max(0.12, CAM.zoom)) / Math.max(1, chPx);
    lobbyView.panT = clampNum(lobbyView.panT - dx * wpp, -LOBBY_PAN_MAX, LOBBY_PAN_MAX);
    lobbyView.tiltT = clampNum(lobbyView.tiltT + dy * 0.0022, -LOBBY_TILT_MAX, LOBBY_TILT_MAX);
  } else {
    const chPx = renderer.domElement.clientHeight || window.innerHeight;
    const pxW = (chPx * boothBaseZoom() * boothView.zoomMul) / (2 * FRUST);
    boothView.panT = clampNum(boothView.panT - dx / Math.max(1, pxW), -boothPanLimit(), boothPanLimit());
    boothView.tiltT = clampNum(boothView.tiltT + dy * 0.0024, -boothTiltMax(), boothTiltMax());
  }
});
const dragPointerEnd = (e) => {
  for (const V of [lobbyView, boothView]) {
    V.pointers.delete(e.pointerId);
    if (V.pointers.size < 2) V.pinchDist = 0;
  }
};
renderer.domElement.addEventListener('pointerup', dragPointerEnd);
renderer.domElement.addEventListener('pointercancel', dragPointerEnd);
renderer.domElement.addEventListener('lostpointercapture', dragPointerEnd);
renderer.domElement.addEventListener('dblclick', () => {
  if (phase === 'lobby' && !lobbyStart && !lobbyIntro.active) resetLobbyView();
  else if ((phase === 'home' || phase === 'join' || phase === 'customize') && !boothAnim) resetBoothView();
});
renderer.domElement.addEventListener('wheel', (e) => {
  if ((phase === 'home' || phase === 'join' || phase === 'customize') && !boothAnim) {
    e.preventDefault();
    boothView.zoomMul = clampNum(boothView.zoomMul * (e.deltaY > 0 ? 0.94 : 1.06), 0.72, 1.45);
  }
}, { passive: false });

// แนวนอนล็อกที่ 0: ลาน READY ฝั่งซ้าย + ฉากทะเล/ท่าเรือกลาง-ขวา สมดุลในเฟรม ไม่แกว่งตามตัวละคร
function lobbyCamX() { return 0; }
function clampCamTarget() {
  CAM.target.x = 0;
  // ล็อกแนว z ให้ทะเล/ประภาคารยังอยู่ในเฟรม และไม่เลื่อนหลุดไปไกลตอนผู้เล่นเดินสุดขอบหาด
  const maxZ = isMobilePortrait() ? 4.1 : 2.6;
  CAM.target.z = Math.max(-0.4, Math.min(maxZ, CAM.target.z));   // เพดาน 2.6: ตอนอยู่แถว spawn เฟรมสมดุลพอดี (ไม่เหลือทรายว่างด้านล่างเยอะ)
}

// กล้องติดตามตัวละครอย่างเดียว (ไม่มี pan) — คล่องสมูท
function followPlayer(dt) {
  if (!players[0]) return;
  const p = players[0].pos;
  const k = Math.min(1, dt * 10);
  CAM.target.x += (lobbyCamX(p.x) - CAM.target.x) * k;
  CAM.target.z += (p.z - CAM.target.z) * k;
  clampCamTarget();
}

const ambient = new THREE.AmbientLight('#fff6e6', 0.5);
scene.add(ambient);
const hemi = new THREE.HemisphereLight('#dff4ff', '#ffe3a8', 0.8);
scene.add(hemi);
// แดดอุ่นเฉียงจากด้านบนขวา (ด้านหลังขวาเล็กน้อย) → เงาทอดเฉียงลงบนทรายให้เห็นชัด
const sun = new THREE.DirectionalLight('#fff1cf', 3.0);
sun.position.set(13, 16, -3.5);
sun.castShadow = true;
sun.shadow.mapSize.width = 2048;
sun.shadow.mapSize.height = 2048;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 62;
sun.shadow.camera.left = -21;
sun.shadow.camera.right = 21;
sun.shadow.camera.top = 21;
sun.shadow.camera.bottom = -21;
sun.shadow.bias = -0.00045;
sun.shadow.normalBias = 0.028;
scene.add(sun);
// ไฟ補充ด้านหน้า (โทนอุ่นนวล) ให้หน้าตัวละคร/ป้ายยังสว่าง ไม่มืดเพราะแดดอยู่ด้านหลัง
const rim = new THREE.DirectionalLight('#cfeeff', 0.7);
rim.position.set(-8, 7, -7);
scene.add(rim);
const fill = new THREE.DirectionalLight('#fff4de', 0.75);
fill.position.set(2, 6, 14);
scene.add(fill);

// ── โลก: booth / lobby / arena สลับซ่อน ──
const booth = buildBooth();
const lobbyWorld = buildLobby();
const arena = buildArena();
const arenaDeck = arena.userData.deck;   // ดาดฟ้าหลัก (โหมดพิมพ์เร็ว) — โหมดบอสซ่อน แล้วใช้กระดานไม้ตัดขนาด = โซนหลบแทน
const resultPodium = createResultPodium();
arena.add(resultPodium);
const arenaCup = arena.getObjectByName('arenaCup');
const bossObj = arena.getObjectByName('boss');   // บอสโหมด Fight Boss (ซ่อนไว้ ยกเว้นโหมด boss)
const bossStage = arena.getObjectByName('bossStage');   // ฉากประชันจอมมารทะเล (โขดหิน/โทเท็ม/คบเพลิง) โชว์เฉพาะโหมด boss
const bossWave = arena.getObjectByName('bossWave');     // คลื่นยักษ์ของบอส (เลื่อน z ตาม atkPattern)
const bossMarks = arena.getObjectByName('bossMarks');   // กลุ่มจุดเตือนเลเซอร์/ระเบิด/กระสุนบนพื้น
const bossLaser = arena.getObjectByName('bossLaser');
const bossBomb = arena.getObjectByName('bossBomb');
const bossBombFill = arena.getObjectByName('bossBombFill');
const bossBulletsG = arena.getObjectByName('bossBullets');   // กลุ่มวงกระสุน salvo (3 นัด)
const bossFx = { hitT: 0, windT: 0, lungeT: 0, dieT: 0, celebrate: false };
function resetBossState() {
  if (arenaDeck) arenaDeck.visible = true;
  if (bossStage) bossStage.visible = false;
  if (bossWave) bossWave.visible = false;
  if (bossMarks) bossMarks.visible = false;
  if (bossObj) {
    bossObj.visible = false;
    bossObj.position.set(BOSS_POS.x, BOSS_POS.y, BOSS_POS.z);
    bossObj.rotation.set(0, 0, 0);
    bossObj.scale.set(1, 1, 1);
  }
  bossFx.hitT = 0; bossFx.windT = 0; bossFx.lungeT = 0; bossFx.dieT = 0; bossFx.celebrate = false;
  renderer.setScissorTest(false);
}
scene.add(booth, lobbyWorld, arena);
lobbyWorld.visible = false;
arena.visible = false;

const charHolder = new THREE.Group();
scene.add(charHolder);

// ── state ──
const sm = new ScreenManager(document.getElementById('ui'));
let phase = 'home';           // home | join | customize | lobby | countdown | game | done
let profile = { name: '', emoji: '😀', color: '#3b82f6', pattern: 'solid' };
let players = [];
let me = {};                  // { id, host, spectator, ready }
let roomCode = '';
let round = null;
// ── multiplayer (PartyServer): ห้องตามรหัส — ถ้าไม่ได้ตั้งค่า host จะเล่นคนเดียวออฟไลน์เหมือนเดิม ──
let net = null;              // PartyClient ที่ใช้งานอยู่ (null = ออฟไลน์/เล่นคนเดียว)
let netPid = null;           // pid ของเราในห้อง (server เป็นคนออกให้)
let netHostId = null;        // pid ของโฮสต์ห้อง
let netSnap = null;          // lobby snapshot ล่าสุดจาก server
let netLobbySig = '';        // ลายเซ็น roster ล่าสุด (ไว้เทียบว่าเปลี่ยนจนต้องวาด HUD ใหม่ไหม)
let netLastMove = '';        // ข้อความ move ล่าสุดที่ส่ง
let netMoveAccum = 0;        // ตัวจับเวลาส่ง move (throttle ~12 ครั้ง/วินาที)
let netStartPending = false; // ส่ง start ไปแล้ว รอ server ส่ง start กลับ
let netMultiNormal = false;  // กำลังเล่นโหมด "พิมพ์เร็วปกติ" แบบออนไลน์หลายคน (คะแนน/ผลรวมจาก server)
let netScoreAccum = 0;       // ตัวจับเวลาส่งคะแนน
let netResultFallback = null;// timer สำรอง: ถ้า server ไม่ส่งผลรวมกลับมา
let netLocalResults = null;  // ผลชั่วคราวของ local round (ไว้ fallback)
let netStartFallback = null; // timer ปลดล็อก netStartPending ถ้า server ไม่ตอบ
let netSelfPlaced = false;   // true = วางตำแหน่งตัวเองตามช่อง spawn จาก server แล้ว
let lobbyStart = null;          // หน้าจอ capture + นับถอยหลังก่อนเข้าเกม: { startAt, duration, image, onDone, lastN }
let netHostEditing = false;     // หัวห้อง (ออนไลน์) กำลังเปิดแผง CUSTOM อยู่
let netEditingSent = false;     // สถานะ editing ที่เราส่งไป server แล้ว
const START_CAPTURE_MS = 4200;  // แสดงหน้าจอ capture 4 วินาทีก่อนเข้าเกม
let settings = { ...DEFAULT_SETTINGS };  // โหมด/กติกา/เวลา ที่โฮสต์ตั้ง (CUSTOM panel)
let selectedTier = 'easy';          // ระดับคำที่ผู้เล่นเลือกใน Attack (ค่าเริ่มต้น = ง่ายสุด)
let lastTier = 'easy';
let arenaCamMode = 'play';          // play | results (แท่นรับรางวัล)
let lastPodiumInfo = null;
let ghostCount = 0;
let gameState = null;         // idle | countdown | playing | done
let countdown = 0;
let resultsShown = false;
let walkTick = 0;
let hudAccum = 0;

// ── 3D players ──
const playerObjs = new Map();  // id -> Group
let previewChar = null;
let previewSpin = null;      // (dir) => เปิดเมื่ออยู่ในหน้าจอแต่งตัว; null = ปิด (ใช้ Q/E หมุนตัวในล็อบบี้)
let previewYawAnim = null;   // { from, to, t, dur } หมุนโชว์ 360° แบบนุ่มนวล
let previewYawTarget = null; // มุมเป้าหมายเวลา กด ↺ / ↻ (เลื่อนนุ่ม ๆ)
let previewCheerTimer = null;
let boothAnim = null;        // tween กล้อง/ตำแหน่งตัวละครระหว่าง home ↔ customize
let leavingCustomize = false;

function disposeObj(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => {
      if (m.map && m.map.dispose) m.map.dispose();
      if (m.dispose) m.dispose();
    });
  });
}

function destroyPlayer(id) {
  const obj = playerObjs.get(id);
  if (obj) {
    charHolder.remove(obj);
    disposeObj(obj);
    playerObjs.delete(id);
  }
}

function upsertPlayer(p, pos) {
  const existing = playerObjs.get(p.id);
  const profileChanged = !existing || !existing.userData.profile ||
    existing.userData.profile.color !== p.color || existing.userData.profile.emoji !== p.emoji ||
    existing.userData.profile.name !== p.name || existing.userData.profile.pattern !== p.pattern ||
    existing.userData.profile.host !== p.host ||
    existing.userData.profile.faceTint !== (p.faceTint || '#ffffff');
  if (profileChanged) {
    if (existing) destroyPlayer(p.id);
    const c = createCharacter({ color: p.color, emoji: p.emoji, name: p.name, pattern: p.pattern, host: !!p.host, faceTint: p.faceTint || '#ffffff' });
    c.userData.profile = { color: p.color, emoji: p.emoji, name: p.name, pattern: p.pattern, host: !!p.host, faceTint: p.faceTint || '#ffffff' };
    playerObjs.set(p.id, c);
  } else {
    const c = playerObjs.get(p.id);
    const isHost = !!p.host;
    if (c.userData.profile.host !== isHost) setHostCrown(c, isHost);
  }
  const obj = playerObjs.get(p.id);
  obj.position.set(pos.x, pos.y, pos.z);
  setBaseY(obj, pos.y);
  if (!obj.parent) charHolder.add(obj);
  return obj;
}

function clearAllPlayers() {
  for (const [id, obj] of playerObjs) {
    charHolder.remove(obj);
    disposeObj(obj);
  }
  playerObjs.clear();
}

function clearPreview() {
  if (previewChar) {
    charHolder.remove(previewChar);
    disposeObj(previewChar);
    previewChar = null;
  }
}

function setPreview(profileObj, offX = -1.3) {
  clearPreview();
  previewChar = createCharacter(profileObj);
  previewChar.position.set(offX, 0.02, 0);
  previewChar.userData.ntBoost = 0.5;    // ป้ายชื่อพรีวิว (ยังเล็กกว่าล็อบบี้)
  resetPreviewMotion();
  if (previewChar.userData.nametag) previewChar.userData.nametag.scale.set(3.2 * 0.5, 0.8 * 0.5, 1);
  charHolder.add(previewChar);
}

// รีเซ็ตท่าทาง/การเคลื่อนไหวของพรีวิว (ไม่แตะ rotation.y — ให้ tween หรือผู้เล่นกำหนด)
function resetPreviewMotion() {
  if (!previewChar) return;
  const u = previewChar.userData;
  u.previewSpinV = 0;
  u.celebrate = false;
  u.hop.y = 0; u.hop.vy = 0; u.landT = 0; u.airFactor = 0;
  if (u.armL) u.armL.rotation.x = -0.15;
  if (u.armR) u.armR.rotation.x = -0.15;
  previewChar.rotation.x = 0;
  previewChar.rotation.z = 0;
  previewYawAnim = null;
  previewYawTarget = null;
  clearTimeout(previewCheerTimer);
}

function normalizeAngle(a) {
  let x = a;
  while (x > Math.PI) x -= Math.PI * 2;
  while (x < -Math.PI) x += Math.PI * 2;
  return x;
}

// ── tween กล้อง booth ระหว่างหน้า home ↔ หน้าแต่งตัว (ตัวละครเลื่อนต่อเนื่อง ไม่ตัดภาพ) ──
function easeInOutCubic(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

function homeBoothPose() {
  return { camPos: new THREE.Vector3(6, 5.5, 6), target: new THREE.Vector3(0, 1.6, 0), zoom: 3, previewX: -1.3, rotY: 0 };
}

function customBoothPose() {
  const vw = window.innerWidth, vh = window.innerHeight;
  if (isMobilePortrait()) {
    // มือถือแนวตั้ง: เวทีอยู่ด้านบน ~38% จอ — โมเดลอยู่กลางเวที เต็มตา
    const zoom = 2.6;
    const halfH = FRUST / zoom;
    const targetY = 0.5 * halfH;                 // เท้าอยู่ ~75% ของความสูงเวที
    return { camPos: new THREE.Vector3(0, 2.55, 6.4), target: new THREE.Vector3(0, targetY, 0), zoom, previewX: 0, rotY: 0 };
  }
  const zoom = (0.48 * 2 * FRUST) / 3.2;        // ตัวละครสูง ~48% ของความสูงจอ
  const panelW = Math.min(560, (vw <= 1366 ? 0.47 : 0.46) * vw);
  const padX = 0.022 * vw;
  const freeW = Math.max(240, vw - panelW - padX * 2);
  const stageCx = padX + freeW * 0.5;           // กึ่งกลางพื้นที่ว่างซ้ายของแผง
  const pxPerWorld = (vh * zoom) / (2 * FRUST);
  // ตัวละครยืนกลางแท่น (world x = 0) — ขยับเป้าหมายกล้องให้ 세계 0 ไปอยู่กึ่งกลางเวทีพอดี
  const tx = (vw / 2 - stageCx) / pxPerWorld;
  return { camPos: new THREE.Vector3(tx, 2.55, 6.4), target: new THREE.Vector3(tx, 1.25, 0), zoom, previewX: 0, rotY: 0 };
}

function boothPoseNow() {
  return {
    camPos: orthoCam.position.clone(),
    target: controlsO.target.clone(),
    zoom: orthoCam.zoom,
    previewX: previewChar ? previewChar.position.x : -1.3,
    rotY: previewChar ? previewChar.rotation.y : 0,
  };
}

function applyBoothPose(p) {
  orthoCam.position.copy(p.camPos);
  controlsO.target.copy(p.target);
  orthoCam.zoom = p.zoom;
  orthoCam.updateProjectionMatrix();
  orthoCam.lookAt(p.target);
  if (previewChar) {
    previewChar.position.x = p.previewX;
    previewChar.position.z = 0;
    previewChar.rotation.y = p.rotY;
    previewChar.rotation.x = 0;
    previewChar.rotation.z = 0;
  }
}

function startBoothTween(to, dur = 0.55, onDone = null) {
  const from = boothPoseNow();
  boothAnim = { from, to, t: 0, dur, onDone };
  controlsO.enabled = false;
  applyBoothPose(from);
}

function updateBoothTween(dt) {
  if (!boothAnim) return;
  const A = boothAnim;
  A.t += dt;
  const k = easeInOutCubic(Math.min(1, A.t / A.dur));
  const from = A.from, to = A.to;
  applyBoothPose({
    camPos: from.camPos.clone().lerp(to.camPos, k),
    target: from.target.clone().lerp(to.target, k),
    zoom: from.zoom + (to.zoom - from.zoom) * k,
    previewX: from.previewX + (to.previewX - from.previewX) * k,
    rotY: from.rotY + (to.rotY - from.rotY) * k,
  });
  if (A.t >= A.dur) {
    boothAnim = null;
    applyBoothPose(to);
    if (A.onDone) A.onDone();
  }
}

// อัปเดตตำแหน่ง UI ลอย (ป้ายชื่อ/ปุ่มสุ่ม/แถบแอคชั่น) ให้เกาะตำแหน่งจริงของตัวละครบนจอ
function updateCustomizeAnchors() {
  const rootEl = document.querySelector('.screen.custom');
  if (!rootEl || !previewChar) return;
  const cw = renderer.domElement.clientWidth || window.innerWidth;
  const ch = renderer.domElement.clientHeight || window.innerHeight;
  const px = previewChar.position.x, pz = previewChar.position.z;
  const proj = (x, y, z) => {
    const v = new THREE.Vector3(x, y, z).project(camera);
    return { x: (v.x * 0.5 + 0.5) * cw, y: (-v.y * 0.5 + 0.5) * ch };
  };
  const feet = proj(px, 0.0, pz);
  const l = proj(px - 1.08, 1.3, pz);
  const r = proj(px + 1.08, 1.3, pz);
  const st = rootEl.style;
  st.setProperty('--pv-x', feet.x.toFixed(1) + 'px');
  st.setProperty('--pv-feet-y', (feet.y + 12).toFixed(1) + 'px');
  st.setProperty('--pv-left', Math.min(l.x, r.x).toFixed(1) + 'px');
  st.setProperty('--pv-right', Math.max(l.x, r.x).toFixed(1) + 'px');
}

function startPreviewSpin() {
  if (!previewChar) return;
  previewYawTarget = null;
  const from = previewChar.rotation.y;
  previewYawAnim = { from, to: from + Math.PI * 2, t: 0, dur: 0.85 };
}

function rotatePreview(dir) {
  if (!previewChar) return;
  const base = previewYawAnim ? previewYawAnim.to : (previewYawTarget != null ? previewYawTarget : previewChar.rotation.y);
  previewYawAnim = null;
  previewYawTarget = base + dir * (Math.PI / 4);
}

// ── viewport: แยกพื้นที่เวที 3D (ซ้าย) กับแผงคำ (ขวา) ตอนอยู่ในเกม ──
const GAME_SIDE_MAX = 760, GAME_SIDE_MIN = 340, GAME_SIDE_FRAC = 0.46;
function isBossRound() { return !!(round && round.kind === 'boss'); }
// ความกว้าง panel ข้อมูล lobby (desktop only) — ต้องตรงกับ CSS var --panel-w
function lobbyPanelW(w = window.innerWidth) {
  return Math.min(640, Math.max(360, Math.round(w * 0.40)));
}
function stageMetrics() {
  const w = window.innerWidth, h = window.innerHeight;
  if (phase === 'lobby') {
    if (isMobilePortrait()) {
      const sw = w, sh = Math.round(h * 0.42);
      return { w, h, sw, sh, mobile: true, inGame: false, hasSide: false, boss: false, split: false, aspect: Math.max(0.2, sw / Math.max(1, sh)) };
    }
    const sw = Math.max(320, w - lobbyPanelW(w));
    return { w, h, sw, sh: h, mobile: false, inGame: false, hasSide: false, boss: false, split: false, aspect: Math.max(0.2, sw / Math.max(1, h)) };
  }
  if (phase === 'customize' && isMobilePortrait()) {
    const sw = w, sh = Math.round(h * 0.38);
    return { w, h, sw, sh, mobile: true, inGame: false, hasSide: false, boss: false, split: false, aspect: Math.max(0.2, sw / Math.max(1, sh)) };
  }
  if (phase !== 'game') return { w, h, sw: w, sh: h, mobile: false, inGame: false, hasSide: false, boss: false, split: false, aspect: Math.max(0.2, w / Math.max(1, h)) };
  // Fight Boss: แยกซ้าย/ขวาของจอ (scissor 2 วิว) — มือถือ: 3D อยู่ด้านบน เวทีแยกการ์ดซ้าย/ขวาด้านล่าง
  if (isBossRound()) {
    if (gameState === 'done') {
      return { w, h, sw: w, sh: h, mobile: w <= 820, inGame: true, hasSide: false, boss: true, split: false, aspect: Math.max(0.2, w / Math.max(1, h)) };
    }
    const mobile = w <= 820;
    if (mobile) {
      const sh = Math.round(h * 0.42);
      return { w, h, sw: w, sh, mobile: true, inGame: true, hasSide: false, boss: true, split: false, aspect: Math.max(0.2, w / Math.max(1, sh)) };
    }
    return { w, h, sw: w, sh: h, mobile: false, inGame: true, hasSide: false, boss: true, split: true, aspect: Math.max(0.2, (w / 2) / Math.max(1, h)) };
  }
  const mobile = w <= 820;
  const hasSide = !me.spectator || gameState === 'done';
  if (!hasSide) return { w, h, sw: w, sh: h, mobile: false, inGame: true, hasSide: false, boss: false, split: false, aspect: Math.max(0.2, w / Math.max(1, h)) };
  if (mobile) {
    const sh = Math.round(h * 0.54);
    return { w, h, sw: w, sh, mobile: true, inGame: true, hasSide: true, boss: false, split: false, aspect: Math.max(0.2, w / Math.max(1, sh)) };
  }
  const sideW = Math.min(GAME_SIDE_MAX, Math.max(GAME_SIDE_MIN, Math.round(w * GAME_SIDE_FRAC)));
  const sw = Math.max(200, w - sideW);
  return { w, h, sw, sh: h, mobile: false, inGame: true, hasSide: true, boss: false, split: false, aspect: Math.max(0.2, sw / Math.max(1, h)) };
}
function applyViewport() {
  const m = stageMetrics();
  if (phase === 'lobby') document.documentElement.style.setProperty('--panel-w', lobbyPanelW(m.w) + 'px');
  else document.documentElement.style.removeProperty('--panel-w');
  const bossMobile = isBossRound() && m.mobile && gameState !== 'done';
  if ((phase === 'lobby' || phase === 'customize' || bossMobile) && isMobilePortrait()) document.documentElement.style.setProperty('--stage-h', m.sh + 'px');
  else document.documentElement.style.removeProperty('--stage-h');
  renderer.setScissorTest(false);
  renderer.setSize(m.sw, m.sh);
  const cv = renderer.domElement;
  cv.style.position = 'absolute';
  cv.style.left = '0px';
  cv.style.top = '0px';
  orthoCam.left = -FRUST * m.aspect;
  orthoCam.right = FRUST * m.aspect;
  orthoCam.top = FRUST;
  orthoCam.bottom = -FRUST;
  orthoCam.updateProjectionMatrix();
  perspCam.aspect = m.aspect;
  perspCam.updateProjectionMatrix();
  document.body.classList.toggle('game-portrait', m.inGame && m.hasSide && !m.boss);
  document.body.classList.toggle('game-mobile', !!m.mobile);
  document.body.classList.toggle('boss-mode', !!m.boss);
  if (m.boss && gameState !== 'done') {
    applyBossCameras(m);
    return;
  }
  if (phase === 'game') {
    if (arenaCamMode === 'results' && gameState === 'done' && lastPodiumInfo) applyPodiumCamera(lastPodiumInfo);
    else if (arenaCamMode !== 'results') applyArenaCamera();
  }
}

// ── Fight Boss: กล้อง 2 วิว (ซ้าย/ขวา) + จัดกรอบอัตโนมัติไม่ให้ HUD บังตัวละคร ──
function fitPoints(cam, p, tg, pts, aspect, margins, fov = 40) {
  const f = [tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  f[0] /= fl; f[1] /= fl; f[2] /= fl;
  const rl = Math.hypot(f[2], f[0]);
  const r = [-f[2] / rl, 0, f[0] / rl];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const tan = Math.tan((fov * Math.PI) / 360);
  const ml = margins.l || 0.025, mr = margins.r || 0.025, mt = margins.t || 0.05, mb = margins.b || 0.05;
  // ขอบเขต NDC ที่มองเห็นได้จริง (เผื่อขอบบน/ล่างไม่เท่ากัน — HUD บังคนละส่วน)
  const xL = -(1 - 2 * ml), xR = 1 - 2 * mr;
  const yB = -(1 - 2 * mb), yT = 1 - 2 * mt;
  const proj = [];
  for (const pt of pts) {
    const dx = pt[0] - p[0], dy = pt[1] - p[1], dz = pt[2] - p[2];
    const z = dx * f[0] + dy * f[1] + dz * f[2];
    if (z <= 0.05) continue;
    const ux = (dx * r[0] + dy * r[1] + dz * r[2]) / (z * tan * aspect);
    const uy = (dx * u[0] + dy * u[1] + dz * u[2]) / (z * tan);
    proj.push([ux, uy]);
  }
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [ux, uy] of proj) {
    if (ux < minX) minX = ux; if (ux > maxX) maxX = ux;
    if (uy < minY) minY = uy; if (uy > maxY) maxY = uy;
  }
  // คำนวณ zoom จาก "ช่วง" ของกรอบจุดเทียบกับช่วงแถบที่ว่าง (ไม่ใช่เทียบจุดกับศูนย์กลาง) → ใช้พื้นที่จอเต็มที่
  let zoom = 1;
  if (proj.length) {
    const zx = (xR - xL) / Math.max(0.04, maxX - minX);
    const zy = (yT - yB) / Math.max(0.04, maxY - minY);
    zoom = Math.min(zx, zy);
  }
  zoom = Math.max(0.35, Math.min(2.6, zoom * 0.78));   // เว้นระยะขอบให้ฉากหายใจ (ไม่ชิดขอบ/ตัวใหญ่เกิน)
  // เลื่อนกล้อง+เป้าหมายตามแนว right/up ให้กรอบจุดอยู่กลางแถบที่ว่างจริง
  let px = p[0], py = p[1], pz = p[2], tx = tg[0], ty = tg[1], tz = tg[2];
  if (proj.length) {
    const dxWant = (xL + xR) / 2 - ((minX + maxX) / 2) * zoom;
    const dyWant = (yB + yT) / 2 - ((minY + maxY) / 2) * zoom;
    const zRef = Math.max(1, (tg[0] - p[0]) * f[0] + (tg[1] - p[1]) * f[1] + (tg[2] - p[2]) * f[2]);
    const dR = -dxWant * zRef * tan * aspect / zoom;
    const dU = -dyWant * zRef * tan / zoom;
    const shift = [r[0] * dR + u[0] * dU, r[1] * dR + u[1] * dU, r[2] * dR + u[2] * dU];
    px += shift[0]; py += shift[1]; pz += shift[2];
    tx += shift[0]; ty += shift[1]; tz += shift[2];
  }
  cam.fov = fov;
  cam.aspect = aspect;
  cam.position.set(px, py, pz);
  cam.zoom = zoom;
  cam.updateProjectionMatrix();
  cam.lookAt(tx, ty, tz);
  return cam.zoom;
}
function bossStagePoints() {
  const pts = [];
  const zx = (BOSS_ZONE.x0 + BOSS_ZONE.x1) / 2, zz = (BOSS_ZONE.z0 + BOSS_ZONE.z1) / 2;
  // โซนหลบฝั่งซ้าย (สี่เหลี่ยมกว้าง): มุม 4 + กลาง — ยืนได้ทุกจุด
  for (const x of [BOSS_ZONE.x0, zx, BOSS_ZONE.x1]) for (const z of [BOSS_ZONE.z0, zz, BOSS_ZONE.z1]) pts.push([x, 0.05, z], [x, 2.9, z]);
  // คลื่นยักษ์: จุดเริ่มหลังโซน + ขอบหน้าโซน (เผื่อยอดคลื่น)
  for (const x of [BOSS_ZONE.x0 - BOSS_TUNE.waveMarginX, zx, BOSS_ZONE.x1 + BOSS_TUNE.waveMarginX]) {
    pts.push([x, 0.05, BOSS_TUNE.waveZ0], [x, 2.2, BOSS_TUNE.waveZ0], [x, 0.05, BOSS_TUNE.waveZ1]);
  }
  // แท่นไม้ทีมโจมตีฝั่งขวา — BOSS_ATTACK_BOARD + คอลัมน์ผู้เล่น x 2.38..3.42, z -6.1..-1.3
  for (const x of [BOSS_ATTACK_BOARD.x0, BOSS_ATTACK_BOARD.x1]) for (const z of [BOSS_ATTACK_BOARD.z0, BOSS_ATTACK_BOARD.z1]) pts.push([x, 0.05, z], [x, 2.9, z]);
  for (const x of [2.38, 3.42]) for (const z of [-6.1, -1.3]) pts.push([x, 0.05, z], [x, 2.9, z]);
  // บอส (ตัว + หนวด + ป้ายชื่อ) — กว้าง ±3.45, สูงถึง 6.95
  for (const sx of [-3.45, 3.45]) for (const sy of [0.3, 6.95]) pts.push([sx, sy, BOSS_POS.z + 0.5]);
  // คบเพลิงริมเวที + ยอดโทเท็มทิกิ (โชว์เฉพาะโหมดบอส)
  for (const sx of [-4.6, 4.6]) { pts.push([sx, 0.3, -9.5], [sx, 4.05, -9.5]); }
  for (const sx of [-4.6, 4.6]) { pts.push([sx, 0.3, -11.4], [sx, 4.4, -11.4]); }
  return pts;
}
// ขอบเขตแนวตั้งที่ 3D โชว์ได้ (ไม่โดนการ์ด HUD บัง) — อ่านจาก DOM จริงของแต่ละฝั่ง
// ซ้าย: HUD ทั้งกอง (หัวข้อ+HP+รายชื่อ+กล่องเตือน+ฟีด) อยู่ด้านบน → เวที 3D ใช้พื้นที่ที่เหลือด้านล่างเต็ม ๆ
// ขวา: ใช้แถบเหนือการ์ดภารกิจ (ส่วนที่มองเห็นได้) — เวทีเป็นฉากหลังให้การ์ดภารกิจ
function bossViewMargins(side) {
  const def = side === 'L' ? { t: 0.28, b: 0.03 } : { t: 0.13, b: 0.03 };
  const half = document.querySelector(side === 'L' ? '.boss-half.boss-left' : '.boss-half.boss-right');
  if (!half) return { l: 0.035, r: 0.035, t: def.t, b: def.b };
  const rc = half.getBoundingClientRect();
  if (!rc.height) return { l: 0.035, r: 0.035, t: def.t, b: def.b };
  const sels = side === 'L' ? ['.bh-top', '.boss-alert', '.boss-feed'] : ['.bh-top'];
  let topBottom = rc.top;
  for (const s of sels) {
    const e = half.querySelector(s);
    if (!e) continue;
    const r = e.getBoundingClientRect();
    if (r.height > 0) topBottom = Math.max(topBottom, r.bottom);
  }
  let t = (topBottom - rc.top) / rc.height;
  let b = def.b;
  t = Math.max(0.02, Math.min(0.58, t + 0.02));
  if (t + b > 0.94) { const k = 0.94 / (t + b); t *= k; b *= k; }
  return { l: 0.035, r: 0.035, t, b };
}
function applyBossCameras(m = stageMetrics()) {
  const pts = bossStagePoints();
  if (m.split) {
    const aspect = Math.max(0.3, m.aspect);
    fitPoints(bossCamL, [-1.1, 9.8, 17.6], [-1.5, 0.3, -2.6], pts, aspect, bossViewMargins('L'), 40);
    fitPoints(bossCamR, [1.1, 9.8, 17.6], [1.5, 0.3, -2.6], pts, aspect, bossViewMargins('R'), 40);
  }
  // perspCam: ใช้กับมือถือ (3D ด้านบนเต็มความกว้าง) + ใช้คำนวณทิศทางหันหน้าของตัวละคร
  const mg = m.mobile ? { l: 0.03, r: 0.03, t: 0.04, b: 0.04 } : { l: 0.03, r: 0.03, t: 0.05, b: 0.05 };
  fitPoints(perspCam, [0, 11.5, 21.5], [0, -0.8, -2.4], pts, Math.max(0.3, m.aspect), mg, 40);
  controlsP.target.set(0, -0.8, -2.4);
}

// ── กล้องสนามแข่งแนวตั้ง: มุมมองคงที่ + คำนวณ zoom ให้พอดีเวที/วิญญาณตามสัดส่วนจอ ──
const ARENA_CAM = { y: 13, z: 19, ty: -0.5, fov: 40 };
function applyArenaCamera() {
  if (isBossRound()) { applyBossCameras(); return; }
  const m = stageMetrics();
  const A = Math.max(0.3, m.aspect);
  const p = [0, ARENA_CAM.y, ARENA_CAM.z];
  const tg = [0, ARENA_CAM.ty, 0];
  let f = [tg[0] - p[0], tg[1] - p[1], tg[2] - p[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  f = [f[0] / fl, f[1] / fl, f[2] / fl];
  const rl = Math.hypot(f[2], f[0]);
  const r = [-f[2] / rl, 0, f[0] / rl];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const tan = Math.tan((ARENA_CAM.fov * Math.PI) / 360);
  const fit = (pts, mx, top, bot) => {
    let zmax = 9;
    for (const pt of pts) {
      const dx = pt[0] - p[0], dy = pt[1] - p[1], dz = pt[2] - p[2];
      const z = dx * f[0] + dy * f[1] + dz * f[2];
      if (z <= 0.05) continue;
      const ux = (dx * r[0] + dy * r[1] + dz * r[2]) / (z * tan * A);
      const uy = (dx * u[0] + dy * u[1] + dz * u[2]) / (z * tan);
      const bx = (1 - 2 * mx) / Math.max(1e-5, Math.abs(ux));
      const bt = uy > 0 ? (1 - 2 * top) / uy : 9;
      const bb = uy < 0 ? (2 * bot - 1) / (-uy) : 9;
      zmax = Math.min(zmax, bx, bt, bb);
    }
    return zmax;
  };
  // เวที (portrait) + โพเดียมผู้เล่น + หัว/ป้ายชื่อแถวหน้า-หลัง
  const HW = 5.2, HD = 8.8, PX = 2.15, PZ = 6.6, HEAD_TOP = 3.25;
  const stagePts = [
    [-HW, 0, HD], [HW, 0, HD], [-HW, 0, -HD], [HW, 0, -HD],
    [-HW, 0, 0], [HW, 0, 0],
    [-PX, 0, -PZ], [PX, 0, -PZ], [-PX, 0, PZ], [PX, 0, PZ],
    [-PX, HEAD_TOP, -PZ], [PX, HEAD_TOP, -PZ], [-PX, HEAD_TOP, PZ], [PX, HEAD_TOP, PZ],
  ];
  // วิญญาณ (แถวหลังเวที) — เผื่อช่องไว้ทุกแถวที่อาจมี เพื่อไม่ให้กล้องกระโดด
  const ghostRows = Math.max(1, Math.ceil(ghostCount / GHOST_SLOTS.length));
  const ghostPts = [];
  for (let row = 0; row < ghostRows; row++) {
    const gz = -9.9 - row * 1.15;
    const gy = 0.62 + row * 1.15;
    for (const gx of [-4.5, 0, 4.5]) {
      ghostPts.push([gx, gy + 3.55, gz]);
      ghostPts.push([gx, gy, gz]);
    }
  }
  const zoom = Math.max(0.42, Math.min(1.8, Math.min(fit(stagePts, 0.03, 0.12, 0.975), fit(ghostPts, 0.02, 0.085, 0.975))));
  perspCam.fov = ARENA_CAM.fov;
  perspCam.aspect = A;
  perspCam.position.set(p[0], p[1], p[2]);
  perspCam.zoom = zoom;
  perspCam.updateProjectionMatrix();
  perspCam.lookAt(tg[0], tg[1], tg[2]);
  controlsP.target.set(tg[0], tg[1], tg[2]);
}

// ── กล้อง view ──
function cameraView(mode) {
  // ออกจากโหมดแสดงผลรางวัลทุกครั้งที่เปลี่ยนมุมกล้อง
  arenaCamMode = 'play';
  lastPodiumInfo = null;
  if (resultPodium) resultPodium.visible = false;
  if (arenaCup) arenaCup.visible = true;
  if (mode === 'lobby') {
    camera = perspCam;
    controls = controlsP;
    controlsO.enabled = false;
    controlsP.enabled = false;
    return;
  }
  if (mode === 'arena') {
    camera = perspCam; controls = controlsP;
    if (arenaCup) arenaCup.visible = false;
    controlsO.enabled = false; controlsP.enabled = false;
    applyArenaCamera();
    return;
  }
  camera = orthoCam; controls = controlsO;
  controlsO.enabled = false; controlsP.enabled = false;
  orthoCam.zoom = mode === 'podiumShot' ? 1 : 3;
  orthoCam.updateProjectionMatrix();
  if (mode === 'podiumShot') { orthoCam.position.set(-3.4, 2.4, -3.6); controlsO.target.set(-6.2, 1.3, -6.2); }
  else { orthoCam.position.set(6, 5.5, 6); controlsO.target.set(0, 1.6, 0); }
  orthoCam.lookAt(controlsO.target);
}

// ── free-roam input ──
const keys = new Set();
// ใช้ e.code (ตำแหน่งปุ่มจริง) แทน e.key — เล่นได้แม้คีย์บอร์ดตั้งภาษาไทย (e.key จะเป็น 'ไ','ฟ','หว','ก' แทน wasd)
const CODE_TOKEN = {
  KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd',
  ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright',
  Space: ' ', KeyQ: 'q', KeyE: 'e',
};
function keyToken(e) {
  if (e.code && CODE_TOKEN[e.code]) return CODE_TOKEN[e.code];
  const k = (e.key || '').toLowerCase();
  return k === 'spacebar' ? ' ' : k;
}

// ตอนนี้ผู้เล่นตัวจริงอยู่ฝั่งซ้ายของโหมด Fight Boss และกำลังเล่นอยู่หรือไม่ (คุมเดินหลบ + กระโดด)
function isBossDodgeNow() {
  return phase === 'game' && isBossRound() && round.state === 'playing' && gameState !== 'done' && !me.spectator && round.isLeft('you');
}
window.addEventListener('keydown', (e) => {
  const k = keyToken(e);
  const dodgeNow = isBossDodgeNow();
  if (phase === 'lobby' || dodgeNow) {
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
      keys.add(k);
    }
  }
  if (phase === 'lobby') {
    if (k === 'q') previewSpin ? previewSpin(1) : rotateLocal(1);
    if (k === 'e') previewSpin ? previewSpin(-1) : rotateLocal(-1);
  }
  if (k === ' ') {
    if (dodgeNow) {
      e.preventDefault();
      const obj = playerObjs.get('you');
      if (obj) hopCharacter(obj);
    } else if (phase === 'lobby') {
      e.preventDefault();
      if (previewSpin) { previewSpin(Math.random() < 0.5 ? 1 : -1); return; }
      const obj = playerObjs.get('you');
      if (obj) hopCharacter(obj);
    }
  }
  if (k === 'escape') onBackPressed();
});
window.addEventListener('keyup', (e) => {
  keys.delete(keyToken(e));
});

function eatKeys() { keys.clear(); }

// ── ปุ่มควบคุมบนจอ (มือถือ): จอยซ้ายเดิน + ปุ่มกระโดดขวา (วางในพื้นที่ฉาก 3D เหนือแผงเมนู) ──
const joy = { active: false, id: null, x: 0, y: 0 };
let padEl = null, padJoy = null, padKnob = null, padJump = null;
function resetJoy() {
  joy.active = false; joy.id = null; joy.x = 0; joy.y = 0;
  if (padKnob) padKnob.style.transform = '';
  if (padJoy) padJoy.classList.remove('drag');
}
function ensureLobbyPad() {
  if (padEl) return padEl;
  padEl = document.createElement('div');
  padEl.className = 'lobby-pad';
  padEl.innerHTML = '<div class="joy" aria-label="จอยเดิน"><div class="joy-knob"></div><span class="joy-ring"></span></div>'
    + '<button type="button" class="jump-btn" aria-label="กระโดด"><b class="jump-ico">⤒</b></button>';
  document.body.appendChild(padEl);
  padJoy = padEl.querySelector('.joy');
  padKnob = padEl.querySelector('.joy-knob');
  padJump = padEl.querySelector('.jump-btn');
  const R = 42;
  const setFromEvent = (e) => {
    const r = padJoy.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, R / d);
    const kx = dx * k, ky = dy * k;
    padKnob.style.transform = 'translate(' + kx.toFixed(1) + 'px,' + ky.toFixed(1) + 'px)';
    joy.x = kx / R; joy.y = ky / R;
  };
  padJoy.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    joy.active = true; joy.id = e.pointerId;
    try { padJoy.setPointerCapture(e.pointerId); } catch {}
    padJoy.classList.add('drag');
    setFromEvent(e);
  });
  padJoy.addEventListener('pointermove', (e) => { if (joy.active && e.pointerId === joy.id) setFromEvent(e); });
  const end = (e) => { if (joy.active && (!e || e.pointerId === joy.id)) resetJoy(); };
  padJoy.addEventListener('pointerup', end);
  padJoy.addEventListener('pointercancel', end);
  padJoy.addEventListener('lostpointercapture', end);
  padJump.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const obj = playerObjs.get('you');
    if (obj) { hopCharacter(obj); sfx.click(); }
  });
  return padEl;
}
function updateLobbyPad() {
  const bossDodge = isBossDodgeNow() && isMobilePortrait();
  const show = (phase === 'lobby' && !lobbyStart && !lobbyIntro.active && isMobilePortrait()) || bossDodge;
  if (!show && !padEl) return;
  ensureLobbyPad();
  const cur = padEl.classList.contains('on');
  if (show !== cur) padEl.classList.toggle('on', show);
  if (!show && joy.active) resetJoy();
}

function onBackPressed() {
  if (lobbyStart || boothAnim) return;   // กำลังนับถอยหลัง/กำลังเปลี่ยนฉาก — ปิดไม่ได้
  if (phase === 'customize') return;   // ใช้ปุ่ม ✓ ตกลงในหน้าต่างแต่งตัวแทน
  if (document.getElementById('audio-panel')) { hideAudioPanel(); return; }
  if (document.getElementById('controls-modal')) { closeControlsModal(); return; }
  if (document.getElementById('mode-panel')) { hideModePanel(); return; }
  if (phase === 'join') { renderHome(); return; }
  if (phase === 'customize' && lastScreenBefore === 'join') { renderJoin(); return; }
  if (phase === 'customize') { renderHome(); return; }
  if (phase === 'lobby') beginHomeTransition(() => renderHome());
}

let lastScreenBefore = 'home';

// โมเดลตกแต่งแท่น booth (ปาล์ม/ลูกโป่ง/เซิร์ฟบอร์ด/เมฆ) — โชว์ทุกหน้า booth (home / join / แต่งตัว)
function syncBoothDecor() {
  const deco = booth.getObjectByName('boothBigDecor');
  if (deco) deco.visible = true;
}

// ── หน้าจอหลัก ──
function renderHome() {
  quietToHome();
  netClose();
  S.unbindBoss();
  boothAnim = null; leavingCustomize = false; previewSpin = null;
  finishLobbyIntro();
  resetBoothView();
  phase = 'home';
  syncBoothDecor();
  audio.play('home');
  applyViewport();
  clearPreview();
  clearAllPlayers();
  eatKeys();
  booth.visible = true;
  lobbyWorld.visible = false;
  arena.visible = false;
  cameraView('booth');
  // เริ่มต้นครั้งแรก (ยังไม่มีชื่อ) → สุ่มลุค+ชื่อจากตัวอย่าง แล้วใส่ทั้ง profile และช่องกรอกให้ตรงกันทันที
  if (!profile.name) {
    const picked = PRESETS[['player', 'sunny', 'mika', 'boss'][Math.floor(Math.random() * 4)]];
    profile = { ...profile, ...picked };
  }
  setPreview(profile, -1.3);
  sm.show('home', () => S.homeScreen({
    draft: profile,
    setName: (n) => { profile = { ...profile, name: n }; if (previewChar) setCharacterName(previewChar, n); else setPreview(profile, -1.3); },
    onPreset: (p) => { profile = { ...profile, ...p }; setPreview(profile, -1.3); },
    onEdit: () => renderCustomize('home'),
    onCreate: () => {
      if (!profile.name) { renderCustomize('home'); return; }
      beginLobbyTransition(() => renderLobby(true));
    },
    onJoin: () => {
      if (!profile.name) { renderCustomize('join'); return; }
      renderJoin();
    },
  }));
  mountHomeAudioTools();
}

// ── ปุ่มเสียงหน้า home: ลำโพงเปิด/ปิดเสียงด่วน + ⚙ ตั้งค่าเสียง (วางบน body z-index สูง ไม่โดนแผงทับ) ──
const VOL_ICONS = '<svg class="ic-vol" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg><svg class="ic-vol-off" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>';
let homeToolsEl = null;
function ensureHomeAudioTools() {
  if (homeToolsEl) return homeToolsEl;
  const box = document.createElement('div');
  box.className = 'home-audio-tools';
  box.innerHTML = '<button type="button" class="hat-btn hat-mute" aria-label="เปิด/ปิดเสียง" title="ปิดเสียง">' + VOL_ICONS + '</button>'
    + '<button type="button" class="hat-btn hat-set" aria-label="ตั้งค่าเสียง" title="ตั้งค่าเสียง">⚙</button>'
    + '<button type="button" class="hat-btn hat-fs" aria-label="เปิดเต็มจอ" title="เปิดเต็มจอ">⛶</button>';
  document.body.appendChild(box);
  box.querySelector('.hat-mute').addEventListener('click', () => { audio.toggle(); refreshAudioIcons(); if (document.getElementById('audio-panel')) renderAudioPanel(); toast(audio.sfxOn || audio.musicOn ? 'เปิดเสียง' : 'ปิดเสียง', 800); });
  box.querySelector('.hat-set').addEventListener('click', () => { if (document.getElementById('audio-panel')) { hideAudioPanel(); return; } showAudioPanel(); refreshAudioIcons(); });
  box.querySelector('.hat-fs').addEventListener('click', () => { toggleFullscreen(); setTimeout(refreshFsIcons, 150); });
  homeToolsEl = box;
  return box;
}
function updateHomeAudioTools() {
  const show = phase === 'home';
  if (!show && !homeToolsEl) return;
  const el = ensureHomeAudioTools();
  const cur = el.classList.contains('on');
  if (show !== cur) el.classList.toggle('on', show);
}
function refreshAudioIcons() {
  const on = audio.sfxOn || audio.musicOn;
  if (homeToolsEl) {
    const m = homeToolsEl.querySelector('.hat-mute');
    if (m) { m.title = on ? 'ปิดเสียง' : 'เปิดเสียง'; m.classList.toggle('muted', !on); }
    const setBtn = homeToolsEl.querySelector('.hat-set');
    if (setBtn) setBtn.classList.toggle('open', !!document.getElementById('audio-panel'));
  }
  document.querySelectorAll('.gear-btn').forEach((g) => {
    g.classList.toggle('muted', !on);
    g.title = on ? 'ตั้งค่าเสียง (เปิดอยู่)' : 'ตั้งค่าเสียง (ปิดเสียง)';
  });
}
function mountHomeAudioTools() { ensureHomeAudioTools(); refreshAudioIcons(); }

// ── ปุ่มเปิดเต็มจอ ⛶: บนมือถือเบราว์เซอร์แถบ URL/เมนูกินพื้นที่ → กดแล้วเต็มจอทันที ──
function toggleFullscreen() {
  if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); }
  else if (document.documentElement.requestFullscreen) { document.documentElement.requestFullscreen().catch(() => {}); }
}
function refreshFsIcons() {
  const on = !!document.fullscreenElement;
  document.querySelectorAll('.hat-fs, .fs-btn').forEach((b) => {
    b.classList.toggle('fs-on', on);
    b.title = on ? 'ออกจากเต็มจอ' : 'เปิดเต็มจอ';
  });
}
if (typeof document !== 'undefined') document.addEventListener('fullscreenchange', refreshFsIcons);
let fsLobbyEl = null;
function updateFsButton() {
  const sup = !!(document.documentElement && document.documentElement.requestFullscreen);
  // มือถือ lobby: ปุ่ม ⛶ ลอยมุมขวาบนของฉาก 3D (พื้นที่ว่างเหนือแผง) · หน้า home มีปุ่มในแถวเครื่องมือแล้ว
  const show = sup && isMobilePortrait() && phase === 'lobby' && !lobbyStart && !lobbyIntro.active;
  if (!show && !fsLobbyEl) return;
  if (!fsLobbyEl) {
    fsLobbyEl = document.createElement('button');
    fsLobbyEl.type = 'button';
    fsLobbyEl.className = 'fs-btn';
    fsLobbyEl.textContent = '⛶';
    fsLobbyEl.title = 'เปิดเต็มจอ';
    fsLobbyEl.setAttribute('aria-label', 'เปิดเต็มจอ');
    fsLobbyEl.addEventListener('click', () => { toggleFullscreen(); setTimeout(refreshFsIcons, 150); });
    document.body.appendChild(fsLobbyEl);
  }
  fsLobbyEl.classList.toggle('on', show);
}

function renderJoin() {
  lastScreenBefore = 'home';
  netClose();
  S.unbindBoss();
  boothAnim = null; leavingCustomize = false; previewSpin = null;
  finishLobbyIntro();
  resetBoothView();
  phase = 'join';
  syncBoothDecor();
  applyViewport();
  eatKeys();
  booth.visible = true;
  lobbyWorld.visible = false;
  arena.visible = false;
  cameraView('booth');
  resetBoothView();
  if (previewChar) {
    previewChar.position.x = -1.3; previewChar.position.z = 0;
    previewChar.rotation.set(0, 0, 0);
    resetPreviewMotion();
    if (previewChar.userData.nametag) previewChar.userData.nametag.visible = true;
    applyBoothUserView();
  }
  sm.show('join', () => S.joinScreen({
    initial: '',
    onJoin: (code) => {
      roomCode = code;
      beginLobbyTransition(() => renderLobby(false));
    },
    onBack: () => renderHome(),
  }));
}

// ── เข้าหน้าแต่งตัว: ตัวละคร/กล้องเลื่อนนุ่ม ๆ ไปจุดยืนในหน้าแต่งตัวก่อน แล้วเมนูค่อยโผล่ ──
function renderCustomize(from = 'home') {
  if (boothAnim || leavingCustomize) return;
  if (phase === 'customize' && document.querySelector('.screen.custom')) return;
  lastScreenBefore = from;
  S.unbindBoss();
  phase = 'customize';
  applyViewport();
  syncBoothDecor();
  eatKeys();
  booth.visible = true;
  lobbyWorld.visible = false;
  arena.visible = false;
  camera = orthoCam;
  controls = controlsO;
  controlsO.enabled = false;
  controlsP.enabled = false;
  resetBoothView();
  previewSpin = (dir) => rotatePreview(dir);   // Q/E หมุนตัวละครในหน้าแต่งตัวได้

  // เฟดหน้าเดิมออก (home/join)
  const cur = sm.root.firstChild;
  if (cur) cur.classList.add('leaving');
  setTimeout(() => {
    if (phase === 'customize' && !document.querySelector('.custom-wrap')) sm.show('blank', () => null);
  }, 170);

  // ใช้ตัวละครเดิมต่อเนื่อง (ไม่ตัดภาพ) — ถ้ายังไม่มีค่อยสร้าง
  if (!previewChar) setPreview(profile.name ? profile : PRESETS.player, -1.3);
  else {
    resetPreviewMotion();
    if (previewChar.userData.nametag) previewChar.userData.nametag.visible = true;
  }
  startBoothTween(customBoothPose(), 0.62, () => showCustomizeScreen(from));
}

function showCustomizeScreen(from = 'home') {
  if (phase !== 'customize') return;
  sm.show('customize', () => S.customizeScreen({
    draft: { ...profile },
    doneLabel: (lastScreenBefore === 'join' || from === 'join') ? '✅ ไปเข้ารหัส' : '✅ ตกลง',
    onChange: (patch) => {
      if (phase !== 'customize') return;
      const keys = Object.keys(patch);
      const nameOnly = keys.length === 1 && keys[0] === 'name';
      profile = { ...profile, ...patch };
      if (nameOnly && previewChar) { setCharacterName(previewChar, profile.name); return; }
      const keepX = previewChar ? previewChar.position.x : customBoothPose().previewX;
      const rot = previewChar ? previewChar.rotation.y : 0;
      setPreview(profile, keepX);
      if (previewChar) previewChar.rotation.y = rot;
      const btn = document.querySelector('.custom-panel .confirm-btn');
      if (btn) btn.disabled = !profile.name;
    },
    onRandomize: () => {
      if (phase !== 'customize' || !previewChar) return;
      const pool = {
        emoji: EMOJI_CHOICES[Math.floor(Math.random() * EMOJI_CHOICES.length)],
        color: COLOR_CHOICES[Math.floor(Math.random() * COLOR_CHOICES.length)],
        faceTint: FACE_TINTS[Math.floor(Math.random() * FACE_TINTS.length)],
        pattern: PATTERNS[Math.floor(Math.random() * PATTERNS.length)].id,
        ...(profile.name ? {} : { name: RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)] }),
      };
      profile = { ...profile, ...pool };
      const keepX = previewChar.position.x;
      setPreview(profile, keepX);
      if (previewChar) startPreviewSpin();
      sfx.click();
      showCustomizeScreen(from);   // รีเฟรชแผง/แท็บ (ไม่แตะกล้องกับตัวละคร)
    },
    onSpin: (dir) => rotatePreview(dir),
    onEmote: (kind) => {
      if (!previewChar || boothAnim) return;
      const u = previewChar.userData;
      if (kind === 'hop') { hopCharacter(previewChar, 0); sfx.click(); }
      else if (kind === 'cheer') {
        u.celebrate = true; sfx.combo();
        clearTimeout(previewCheerTimer);
        previewCheerTimer = setTimeout(() => { if (previewChar) previewChar.userData.celebrate = false; }, 1500);
      } else if (kind === 'spin') { startPreviewSpin(); sfx.click(); }
    },
    onDone: () => leaveCustomize(),
  }));
  updateCustomizeAnchors();
}

// ── ออกจากหน้าแต่งตัว: เมนูเฟดออก ตัวละคร/กล้องเลื่อนกลับจุดเดิม แล้วค่อยแสดงหน้า home/join ──
function leaveCustomize() {
  if (phase !== 'customize' || boothAnim || leavingCustomize) return;
  const rootEl = document.querySelector('.screen.custom');
  if (!rootEl) return;
  leavingCustomize = true;
  previewSpin = null;
  rootEl.classList.add('leaving');
  resetPreviewMotion();
  startBoothTween(homeBoothPose(), 0.5, () => {
    leavingCustomize = false;
    if (lastScreenBefore === 'join') { renderJoin(); return; }
    renderHome();
  });
}

// ── lobby ──
// ── Scene transition เข้าลอบบี้: คลื่นซัดกวาดจอ → swap ฉากกลางคลื่น → กล้องบินลงหาด → neon power-up → panel slide-in ──
const REDUCED_MOTION = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// ── Geometric diagonal bars wipe: แท่งยาวเอียง 5 แท่ง 5 สี ขนาดไม่เท่ากัน วิ่งไถลทแยงทีละแท่ง ──
// dir +1 = เข้าหน้า lobby (ไถลลง-ขวา ↘) · dir −1 = กลับหน้า home (ย้อนด้าน: ไถลขึ้น-ซ้าย ↖)
// ความหนา (w): บางเส้นหนาขึ้นเป็น 2 เท่า เพื่อให้คลุมจอ desktop กว้าง ๆ ได้มิด (ผลรวม 2670px · ครอบ 2560 กว่า)
// เรียงจากซ้าย→ขวา: ม่วงอยู่กลางจอ — ฝั่งซ้าย (620+390=1010) ≈ ฝั่งขวา (420+600=1020) สมดุลกัน
const GEO_SPEC = [
  { w: 620, l: 2000, c: '#FFD100' },
  { w: 390, l: 1880, c: '#00B4F0' },
  { w: 680, l: 2400, c: '#8B2BFF' },
  { w: 420, l: 1980, c: '#FF3D3D' },
  { w: 600, l: 2280, c: '#00E39A' },
];
const GEO = (() => {
  const nb = GEO_SPEC.length, overlap = 10, rad = 28 * Math.PI / 180;
  const totalW = GEO_SPEC.reduce((a, b) => a + b.w, 0) - (nb - 1) * overlap;
  const bars = []; let acc = -totalW / 2;
  for (let k = 0; k < nb; k++) {
    const c = GEO_SPEC[k];
    bars.push({ k, w: c.w, l: c.l, c: c.c, s: acc + c.w / 2, M0: c.l / 2 + 760, el: null });
    acc += c.w - overlap;
  }
  const g = { nb, deg: 28, UX: Math.sin(rad), UY: Math.cos(rad), NX: Math.cos(rad), NY: -Math.sin(rad), bars,
    tin: 0.30, inStag: 0.028, hold: 0.05, outStag: 0.06, tout: 0.36, swap: 0.42 };
  g.exitStart = g.tin + (nb - 1) * g.inStag + g.hold;      // เริ่มไถลออกของแท่งคิวแรก
  g.total = g.exitStart + (nb - 1) * g.outStag + g.tout;  // ~1.06 วิ
  return g;
})();
let geoEl = null;
function ensureGeo() {
  if (geoEl) return geoEl;
  geoEl = document.createElement('div');
  geoEl.className = 'geo-wipe';
  for (const b of GEO.bars) {
    const d = document.createElement('div');
    d.className = 'gbar';
    d.style.width = b.w + 'px';
    d.style.height = b.l + 'px';
    d.style.marginLeft = (-b.w / 2) + 'px';
    d.style.marginTop = (-b.l / 2) + 'px';
    d.style.background = b.c;
    d.style.setProperty('--c', b.c);
    d.style.zIndex = b.k + 1;
    geoEl.appendChild(d);
    b.el = d;
  }
  document.body.appendChild(geoEl);
  return geoEl;
}
const easeOutCubic = (u) => 1 - Math.pow(1 - u, 3);
function geoOffset(t, b, dir) {
  const ord = dir > 0 ? b.k : (GEO.nb - 1 - b.k);   // ลำดับเหลื่อม: dir −1 กลับด้าน
  const dIn = ord * GEO.inStag, dOut = ord * GEO.outStag, M0 = b.M0;
  if (dir > 0) {
    if (t < dIn) return -M0;
    if (t < dIn + GEO.tin) return -M0 * (1 - easeOutCubic((t - dIn) / GEO.tin));
    if (t < GEO.exitStart + dOut) return 0;
    const u = (t - GEO.exitStart - dOut) / GEO.tout;
    return u >= 1 ? M0 : M0 * easeInOutCubic(u);
  }
  if (t < dIn) return M0;
  if (t < dIn + GEO.tin) return M0 * (1 - easeOutCubic((t - dIn) / GEO.tin));
  if (t < GEO.exitStart + dOut) return 0;
  const u = (t - GEO.exitStart - dOut) / GEO.tout;
  return u >= 1 ? -M0 : -M0 * easeInOutCubic(u);
}
function renderGeo(t, dir) {
  if (!geoEl) return;
  if (t <= 0 || t >= GEO.total) { geoEl.classList.remove('on'); return; }
  geoEl.classList.add('on');
  const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
  // จอแคบ (มือถือ) ย่อเฉพาะความหนาแท่ง (ความยาวคงเดิม กันหัว-ท้ายแท่งขาด) · จอกว้าง (desktop >1440) ขยายทั้งแท่งให้คลุมมิด
  const scW = Math.min(2.2, Math.max(0.46, window.innerWidth / 1440));
  const scL = Math.max(1, scW);
  for (const b of GEO.bars) {
    const m = geoOffset(t, b, dir);
    const x = cx + b.s * scW * GEO.NX + m * GEO.UX - cx;
    const y = cy + b.s * scW * GEO.NY + m * GEO.UY - cy;
    b.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(-' + GEO.deg + 'deg) scale(' + scW.toFixed(3) + ',' + scL.toFixed(3) + ')';
  }
}
function hideGeo() { if (geoEl) geoEl.classList.remove('on'); }

// ── ตัวช่วยจำวิธีบังคับบนหน้า transition (เดสก์ท็อปเท่านั้น): WASD + Spacebar โชว์เด่นกลางฉาก ค้าง 3 วิ แล้วเฟดออก ──
const ctrlHint = { active: false, t: 0, hold: 3.0 };
let ctrlHintEl = null;
function ensureCtrlHint() {
  if (ctrlHintEl) return ctrlHintEl;
  ctrlHintEl = document.createElement('div');
  ctrlHintEl.className = 'ctrl-hint';
  ctrlHintEl.innerHTML =
    '<div class="ch-wrap">'
    + '<div class="ch-group"><div class="ch-keys">'
    + '<div class="ch-row ch-row-top"><kbd class="ch-key ch-w">W</kbd></div>'
    + '<div class="ch-row"><kbd class="ch-key ch-a">A</kbd><kbd class="ch-key ch-s">S</kbd><kbd class="ch-key ch-d">D</kbd></div>'
    + '</div><div class="ch-lbl">เดิน</div></div>'
    + '<div class="ch-sep"></div>'
    + '<div class="ch-group"><kbd class="ch-key ch-space">Spacebar</kbd><div class="ch-lbl">กระโดด</div></div>'
    + '</div>';
  document.body.appendChild(ctrlHintEl);
  return ctrlHintEl;
}
function startCtrlHint() {
  if (isMobilePortrait()) return;             // มือถือมีจอย + ปุ่มกระโดดบนจออยู่แล้ว
  const el = ensureCtrlHint();
  ctrlHint.active = true; ctrlHint.t = 0;
  el.classList.remove('on', 'show');
  void el.offsetWidth;
  el.classList.add('show');
  requestAnimationFrame(() => el.classList.add('on'));
}
function stopCtrlHint() {
  if (!ctrlHint.active && (!ctrlHintEl || !ctrlHintEl.classList.contains('on'))) return;
  ctrlHint.active = false;
  if (ctrlHintEl) ctrlHintEl.classList.remove('on');
}
function updateCtrlHint(dt) {
  if (!ctrlHint.active) return;
  if (phase !== 'lobby' || lobbyStart) { stopCtrlHint(); return; }
  ctrlHint.t += dt;
  if (ctrlHint.t >= ctrlHint.hold) stopCtrlHint();
}
const lobbyIntro = { active: false, swapped: false, t: 0, ft: 0, fromPhase: null, runRender: null, fz: 0.36, fzZ: 2.6, dur: 1.0, swapT: GEO.swap };
// ── กลับหน้า home: คลื่นย้อนกลับ (ลงมาจากบน) → swap กลางคลื่น → กล้องบูธถอยสูงแล้วเลื่อนเข้าจุดปกติ + เมนู home slide-in ──
const homeIntro = { active: false, swapped: false, revealed: false, t: 0, runRender: null, swapT: GEO.swap, revealT: 0.72, endT: GEO.total };
function beginHomeTransition(runRender) {
  if (homeIntro.active) return;        // กันซ้ำระหว่าง intro
  stopCtrlHint();
  if (REDUCED_MOTION) { runRender(); return; }
  homeIntro.active = true;
  homeIntro.swapped = false; homeIntro.revealed = false;
  homeIntro.t = 0; homeIntro.runRender = runRender;
  document.body.classList.add('intro-home');
  ensureGeo();
  renderGeo(0.001, -1);
  sfx.leave();
  window.addEventListener('pointerdown', skipSceneIntro, true);
  window.addEventListener('keydown', skipSceneIntro, true);
}
function finishHomeIntro() {
  if (!homeIntro.active) return;
  homeIntro.active = false; homeIntro.runRender = null;
  hideGeo();
  if (!homeIntro.revealed) document.body.classList.remove('intro-home');
  window.removeEventListener('pointerdown', skipSceneIntro, true);
  window.removeEventListener('keydown', skipSceneIntro, true);
}
function swapHomeIntro() {
  if (homeIntro.swapped) return;
  homeIntro.swapped = true;
  const run = homeIntro.runRender; homeIntro.runRender = null;
  const ok = !!run && phase === 'lobby';
  if (ok) {
    run();                            // renderHome กลางคลื่น
    // กล้องบูธ: เริ่มถอยสูง/กว้าง แล้วค่อยเลื่อนเข้าจุดปกติ (booth tween 0.62 วิ)
    const to = homeBoothPose();
    const from = {
      camPos: to.camPos.clone().add(new THREE.Vector3(0, 1.5, 2.4)),
      target: to.target.clone(),
      zoom: to.zoom * 0.7,
      previewX: to.previewX, rotY: to.rotY,
    };
    applyBoothPose(from);
    startBoothTween(to, 0.62);
  }
  if (!ok) finishHomeIntro();
}
function skipHomeIntro() {
  if (!homeIntro.active) return;
  if (!homeIntro.swapped) swapHomeIntro();
  homeIntro.t = GEO.total;
  hideGeo();
  if (!homeIntro.revealed) { homeIntro.revealed = true; document.body.classList.remove('intro-home'); }
  boothAnim = null; applyBoothPose(homeBoothPose());   // กระโดดจบ tween
  finishHomeIntro();
}
function skipSceneIntro() {
  if (lobbyIntro.active) skipLobbyIntro();
  else if (homeIntro.active) skipHomeIntro();
}
function updateHomeIntro(dt) {
  if (!homeIntro.active) return;
  homeIntro.t += dt;
  renderGeo(homeIntro.t, -1);
  if (!homeIntro.swapped) {
    if (homeIntro.t >= homeIntro.swapT) swapHomeIntro();   // สลับตอนแท่งปิดเต็มจอ
    return;
  }
  if (!homeIntro.revealed && homeIntro.t >= homeIntro.revealT) {
    homeIntro.revealed = true;
    document.body.classList.remove('intro-home');       // เมนู home เลื่อนเข้า (คลื่นกำลังไหลลงพ้นจอ)
  }
  if (homeIntro.t >= homeIntro.endT) finishHomeIntro();
}
function beginLobbyTransition(runRender) {
  if (lobbyIntro.active) return;       // กันซ้ำระหว่าง intro
  if (REDUCED_MOTION) { runRender(); startCtrlHint(); return; }
  lobbyIntro.active = true;
  lobbyIntro.swapped = false;
  lobbyIntro.t = 0; lobbyIntro.ft = 0;
  lobbyIntro.fromPhase = phase;
  lobbyIntro.runRender = runRender;
  document.body.classList.add('intro-lobby');
  ensureGeo();
  renderGeo(0.001, 1);
  sfx.join();
  window.addEventListener('pointerdown', skipSceneIntro, true);
  window.addEventListener('keydown', skipSceneIntro, true);
}
function finishLobbyIntro() {
  if (!lobbyIntro.active) return;
  lobbyIntro.active = false;
  lobbyIntro.runRender = null;
  hideGeo();
  document.body.classList.remove('intro-lobby');
  window.removeEventListener('pointerdown', skipSceneIntro, true);
  window.removeEventListener('keydown', skipSceneIntro, true);
}
function swapLobbyIntro() {
  if (lobbyIntro.swapped) return;
  lobbyIntro.swapped = true;
  const run = lobbyIntro.runRender; lobbyIntro.runRender = null;
  const ok = !!run && phase === lobbyIntro.fromPhase;
  if (ok) run();                      // สลับฉากตอนคลื่นคลุมจอเต็ม
  if (ok) startCtrlHint();            // เดสก์ท็อป: โชว์ WASD + Spacebar ค้าง 3 วิ ระหว่างฉากเปิด
  // เมนูเลื่อนเข้ามาทันทีหลังคลื่นเปิด — ไม่ปล่อยแถบขวาโล่งรอตอนกล้องบิน
  if (ok) setTimeout(() => { if (lobbyIntro.active && lobbyIntro.swapped) document.body.classList.remove('intro-lobby'); }, 60);
  lobbyIntro.fz = CAM.zoom;           // ค่ากล้องปลายทาง (ก่อน fly เขียนทับ)
  lobbyIntro.fzZ = CAM.target.z;
  if (!ok) finishLobbyIntro();        // ผู้ใช้เปลี่ยนหน้าระหว่างทาง → ยกเลิก
}
function skipLobbyIntro() {
  if (!lobbyIntro.active) return;
  if (!lobbyIntro.swapped) swapLobbyIntro();
  lobbyIntro.ft = lobbyIntro.dur;     // จบ fly ทันที → ค่ากล้อง/energy ตรงรอบสุดท้าย
  lobbyIntro.t = GEO.total;
  finishLobbyIntro();
}
function updateLobbyIntro(dt) {
  if (!lobbyIntro.active) return;
  lobbyIntro.t += dt;
  renderGeo(lobbyIntro.t, 1);
  if (!lobbyIntro.swapped) {
    if (lobbyIntro.t >= lobbyIntro.swapT) swapLobbyIntro();
    return;
  }
  lobbyIntro.ft += dt;
  if (lobbyIntro.ft >= lobbyIntro.dur) finishLobbyIntro();
}

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

let lastLobbyMobile = null;
function syncLobbyMobileZoom(force = false) {
  const mob = isMobilePortrait();
  if (!force && lastLobbyMobile === mob) return;
  lastLobbyMobile = mob;
  if (phase !== 'lobby') return;
  CAM.zoom = mob ? 0.84 : 0.36;
  CAM.target.set(0, 0, mob ? 2.6 : 2.6);
  resetLobbyView();
}

function renderLobby(hostMode, keepCode = false) {
  quietToHome(); // reset timers/hooks
  phase = 'lobby';
  applyViewport();
  eatKeys();
  clearPreview();
  clearAllPlayers();
  booth.visible = false;
  lobbyWorld.visible = true;
  arena.visible = false;

  // reset สถานะรอบเก่าให้สะอาด (กันค้างจากผลรอบ)
  audio.play('lobby');
  gameState = null;
  round = null;
  countdown = 0;
  resultsShown = false;
  ghostCount = 0;
  arenaCamMode = 'play';
  lastPodiumInfo = null;
  clearFx();
  S.unbindBoss();
  if (bossCanvasEl) { bossCanvasEl.remove(); /* cleanup handled by S module */ }
  resetBossState();
  if (resultPodium) resultPodium.visible = false;
  if (arenaCup) arenaCup.visible = true;
  hideModePanel();
  cancelLobbyStart();
  netHostEditing = false; netEditingSent = false;

  lobbyElapsed = 0;
  resetLobbyView();
  if (hostMode) {
    if (!keepCode || !roomCode) roomCode = String(1000 + Math.floor(Math.random() * 9000));
  } else if (!roomCode) {
    roomCode = '1111';
  }
  // ไม่มีบอท/ผู้เล่นจำลองในล็อบบี้: มีเพียงผู้เล่นจริงคนนี้ (ผู้เล่นคนเดียว = โฮสต์ของห้อง)
  // หมายเหตุ: ยังไม่มี multiplayer server — เข้าห้องด้วยรหัสจะได้ห้องรหัสนั้นแต่ยังเล่นคนเดียว
  me = { id: 'you', host: true, spectator: false, ready: false, name: profile.name };
  CAM.target.set(0, 0, 2.6);   // อ่าวเสี้ยว: กล้องก้ม 27.5° เห็นหน้าตัวละครชัด — ทะเล/เกาะ/ประภาคารติดขอบฟ้าด้านบน ลาน READY ไม้ฝั่งซ้าย · ท่าเรือ/เรือกลาง · ปาล์ม/พร็อพขวา · วงผู้เล่นกลางล่าง
  CAM.zoom = 0.385;
  lastLobbyMobile = null;
  syncLobbyMobileZoom(true);
  CAM.offset.set(0, CAM_OFFSET_Y, CAM_OFFSET_Z);
  players = [
    {
      ...me, ...profile,
      pos: lobbySpawnSlot(0),
      color: profile.color, emoji: profile.emoji, pattern: profile.pattern,
      faceTint: profile.faceTint,
      ready: false,
      team: 'A',
    },
  ];
  upsertLobbyPlayers();
  cameraView('lobby');
  drawLobbyHud();

  // ── ออนไลน์ (PartyServer) ──
  netStartPending = false; netMultiNormal = false; netScoreAccum = 0;
  clearTimeout(netResultFallback); netResultFallback = null;
  clearTimeout(netStartFallback); netStartFallback = null;
  if (keepCode && net && net.live && net.room === roomCode) {
    // กลับเข้าห้องเดิม (กด "เล่นอีกรอบ") — ใช้ WebSocket เดิม + บอก server ว่ากลับ lobby แล้ว
    netLastMove = '';
    netStartPending = false;
    net.send({ t: 'backToLobby' });
    sendNetMove(true);
    if (netSnap) applyNetLobby(netSnap, true);
  } else {
    netClose();
    connectParty(hostMode);
  }
}

function upsertLobbyPlayers() {
  for (const p of players) {
    upsertPlayer(p, { x: p.pos.x, y: 0.02, z: p.pos.z });
  }
}

// อาร์กิวเมนต์ HUD ล็อบบี้ชุดเดียว (ใช้ทั้ง draw/refresh/รายคาบ)
function lobbyHudArgs() {
  const md = modeDef();
  const st = lobbyStartState();
  return {
    me: meFromProfile(),
    players,
    myReady: !!(players[0] && players[0].ready),
    teamMode: md.variant === 'team',
    bossMode: md.variant === 'boss',
    mode: md,
    settings,
    hostEditing: netHostEditing,
    startPending: st.pending,
    unsupported: st.unsupported,
    teamInvalid: st.teamInvalid,
  };
}

function drawLobbyHud() {
  sm.show('lobby', () => S.lobbyHud({
    players,
    room: roomCode,
    ...lobbyHudArgs(),
  }));
  const hud = sm.root.firstChild;
  if (hud && hud._quit) hud._quit.addEventListener('click', () => beginHomeTransition(() => renderHome()));
  if (hud && hud._gear) hud._gear.addEventListener('click', () => { hideModePanel(); showAudioPanel(); });
  if (hud && hud._help) hud._help.addEventListener('click', () => toggleControlsModal());
  if (hud && hud._customBtn) hud._customBtn.addEventListener('click', toggleModePanel);
  if (hud && hud._startBtn) hud._startBtn.addEventListener('click', () => requestStart());
  rebuildLobbyModePanels(lobbyWorld, modeDef(), settings);
  refreshAudioIcons();
}

function meFromProfile() {
  return {
    id: 'you',
    name: profile.name || 'You',
    emoji: profile.emoji,
    color: profile.color,
    pattern: profile.pattern,
    ready: me.ready,
    host: me.host,
    spectator: !!me.spectator,
  };
}

// ═══════════════════════════════════════════════════════════════════════
//  MULTIPLAYER (PartyServer) — lobby sync + เริ่มเกมพร้อมกัน + คะแนนโหมดปกติ
//  หลักการ: server (Durable Object) เป็นเจ้าของ lobby state; client ส่งแค่ move/settings/start/score/result
//  ไอดีผู้เล่น: server ใช้ pid → ฝั่ง client แปลงเป็น 'you' (ตัวเอง) หรือ 'p_<pid>' (คนอื่น)
// ═══════════════════════════════════════════════════════════════════════
function netClose() {
  if (net) { try { net.close(); } catch {} }
  net = null; netPid = null; netHostId = null; netSnap = null; netLobbySig = '';
  netLastMove = ''; netStartPending = false; netMultiNormal = false;
  netHostEditing = false; netEditingSent = false;
  clearTimeout(netResultFallback); netResultFallback = null;
  clearTimeout(netStartFallback); netStartFallback = null;
}

function netOnlineLobby() { return !!(net && net.live && netPid && phase === 'lobby'); }
function netAppId(pid) { return pid === netPid ? 'you' : 'p_' + pid; }
function randomRoomCode() { return String(1000 + Math.floor(Math.random() * 9000)); }

function connectParty(hostMode) {
  const host = resolvePartyHost();
  if (!host) return;   // ไม่ได้ตั้งค่า host → เล่นคนเดียวออฟไลน์เหมือนเดิม
  let attempt = 0;

  const tryConnect = () => {
    attempt++;
    const code = hostMode ? randomRoomCode() : roomCode;
    if (hostMode) roomCode = code;
    const client = new PartyClient();
    net = client;
    let welcomed = false;

    client.on('welcome', (m) => {
      if (net !== client) return;
      welcomed = true;
      netPid = m.pid; netHostId = m.hostId; netSelfPlaced = false;
      if (m.settings) Object.assign(settings, m.settings);
      me.host = (netPid === m.hostId);
      if (phase === 'lobby') { syncSelfHost(); drawLobbyHud(); }
      toast('🌐 เข้าห้อง ' + code + ' แล้ว' + (hostMode ? '' : ' · รอโฮสต์เริ่มเกม'), 1000);
    });
    client.on('lobby', (m) => { if (net === client) applyNetLobby(m); });
    client.on('start', (m) => { if (net === client) onNetStart(m); });
    client.on('scores', (m) => { if (net === client) applyNetScores(m); });
    client.on('results', (m) => { if (net === client) applyNetResults(m); });
    client.on('server_error', (m) => {
      if (net !== client) return;
      const c = m.code;
      if (c === 'room_taken' && hostMode && attempt < 6) {
        // สุ่มรหัสใหม่แล้วลองอีกครั้ง (ห้องเดิมมีคนอยู่)
        client.close(); net = null; netPid = null;
        tryConnect();
        return;
      }
      client.close(); net = null; netPid = null;
      if (c === 'room_taken') { toast('⚠️ สุ่มรหัสห้องไม่สำเร็จ ลองใหม่อีกครั้ง', 1500); return; }
      if (c === 'room_not_found') { toast('❌ ไม่พบห้องรหัส ' + roomCode, 1500); if (phase === 'lobby') renderJoin(); return; }
      if (c === 'room_busy') { toast('⏳ ห้องนี้กำลังเล่นเกมอยู่ ลองใหม่ภายหลัง', 1600); if (phase === 'lobby') renderJoin(); return; }
      if (c === 'room_full') { toast('👥 ห้องเต็มแล้ว (สูงสุด 12 คน)', 1600); if (phase === 'lobby') renderJoin(); return; }
      toast('⚠️ ' + c, 1200);
    });
    client.on('disconnected', () => {
      if (net !== client) return;
      const wasLobby = phase === 'lobby';
      net = null; netPid = null; netHostId = null; netMultiNormal = false;
      clearTimeout(netResultFallback); netResultFallback = null;
      if (!welcomed && !hostMode) { toast('❌ ต่อเซิร์ฟเวอร์ไม่ได้', 1600); if (wasLobby) renderJoin(); return; }
      if (wasLobby) {
        if (!hostMode) { toast('❌ หลุดจากห้อง', 1500); renderJoin(); return; }
        // โฮสต์หลุด → เล่นคนเดียวต่อได้
        me.host = true; syncSelfHost(); drawLobbyHud();
        toast('⚠️ หลุดจากเซิร์ฟเวอร์ — เล่นแบบเดี่ยวต่อได้', 1600);
      }
    });

    const pf = profile;
    client.connect(host, code, {
      create: hostMode,
      profile: { name: pf.name, emoji: pf.emoji, color: pf.color, pattern: pf.pattern, faceTint: pf.faceTint },
    });
  };
  tryConnect();
}

// ทำให้ตัวละครของเรามี/ไม่มีมงกุฎตรงกับสถานะโฮสต์
function syncSelfHost() {
  const mp = players[0];
  if (!mp || phase !== 'lobby') return;
  if (!!mp.host !== !!me.host) {
    mp.host = !!me.host;
    upsertPlayer(mp, { x: mp.pos.x, y: 0.02, z: mp.pos.z });
    setReadyBadge(playerObjs.get('you'), inReadyZone(mp.pos), readyRingColor(mp.team, mp.pos));
  }
}

// รับ lobby snapshot จาก server → อัปเดตเพื่อนร่วมห้อง (3D + HUD + settings)
function applyNetLobby(m, force = false) {
  if (!m || !Array.isArray(m.players)) return;
  netSnap = m;
  const prevSig = netLobbySig;
  const wasHost = me.host;
  netHostId = m.hostId;

  // settings: server เป็นเจ้าของ (โฮสต์แก้ในแผง CUSTOM แล้วส่งขึ้นไป)
  let settingsChanged = false;
  if (m.settings) {
    for (const k of ['modeId', 'teamRule', 'duration', 'bossHp']) {
      if (m.settings[k] !== undefined && settings[k] !== m.settings[k]) { settings[k] = m.settings[k]; settingsChanged = true; }
    }
  }
  const he = !!m.hostEditing;
  const hostEditingChanged = he !== netHostEditing;
  netHostEditing = he;
  if (phase !== 'lobby') return;   // ระหว่างเกม/ดูผล: เก็บ snapshot ไว้พอ

  me.host = (netPid === m.hostId);
  syncSelfHost();

  const mp = players[0];
  const myInReady = mp && inReadyZone(mp.pos);
  const seen = new Set(['you']);
  let changed = false;

  for (const sp of m.players) {
    if (sp.id === netPid) {
      // ตัวเรา: วางช่อง spawn ตามที่ server จัดให้ครั้งแรกก่อน (กันตัวซ้อนกัน), หลังจากนั้นใช้ตำแหน่งในเครื่อง
      if (mp && !netSelfPlaced) {
        netSelfPlaced = true;
        mp.pos.x = sp.x; mp.pos.z = sp.z;
        const o0 = playerObjs.get('you'); if (o0) o0.position.set(sp.x, 0.02, sp.z);
        netLastMove = '';
      }
      // ready/ตำแหน่งใช้ของในเครื่อง; รับ team จาก host ถ้าเราไม่ได้ยืนในโซน READY
      if (mp && !myInReady && (sp.team === 'A' || sp.team === 'B') && mp.team !== sp.team) { mp.team = sp.team; changed = true; }
      continue;
    }
    const id = 'p_' + sp.id;
    seen.add(id);
    let p = players.find((x) => x.id === id);
    const isHost = sp.id === m.hostId;
    if (!p) {
      p = { id, pid: sp.id, name: sp.name, emoji: sp.emoji, color: sp.color, pattern: sp.pattern, faceTint: sp.faceTint, host: isHost, ready: !!sp.ready, team: sp.team || 'A', isBot: false, wpm: 40, acc: 0.9, pos: { x: sp.x, z: sp.z }, tx: sp.x, tz: sp.z, trot: sp.rot || 0 };
      players.push(p);
      const obj = upsertPlayer(p, { x: sp.x, y: 0.02, z: sp.z });
      setReadyBadge(obj, !!sp.ready, readyRingColor(sp.team, { x: sp.x, z: sp.z }));
      if (obj) obj.rotation.y = sp.rot || 0;
      changed = true;
    } else {
      if (!!p.host !== isHost) {
        p.host = isHost;
        const obj = upsertPlayer(p, { x: p.pos.x, y: 0.02, z: p.pos.z });
        setReadyBadge(obj, !!p.ready, readyRingColor(p.team, p.pos));
        if (obj) obj.rotation.y = p.trot || 0;
        changed = true;
      }
      if (p.ready !== !!sp.ready) { p.ready = !!sp.ready; const obj = playerObjs.get(id); if (obj) setReadyBadge(obj, p.ready, readyRingColor(p.team, p.pos)); changed = true; }
      if (p.team !== sp.team) { p.team = sp.team; changed = true; }
      p.tx = sp.x; p.tz = sp.z; p.trot = sp.rot || 0;
    }
  }
  // ลบคนที่ออกไปแล้ว
  for (let i = players.length - 1; i >= 0; i--) {
    const p = players[i];
    if (p.id !== 'you' && !seen.has(p.id)) { destroyPlayer(p.id); players.splice(i, 1); changed = true; }
  }

  if (settingsChanged) {
    refreshModePanels(false);
    if (document.getElementById('mode-panel')) renderModePanel();
  }
  const sig = JSON.stringify([m.hostId, settings.modeId, settings.teamRule, settings.duration, settings.bossHp,
    players.map((p) => [p.id, p.name, p.emoji, p.color, p.pattern, p.team, !!p.ready, !!p.host])]);
  if (force || changed || settingsChanged || hostEditingChanged || sig !== prevSig || wasHost !== me.host) {
    netLobbySig = sig;
    drawLobbyHud();
  }
}

// ส่งตำแหน่ง/ready/team ของเราไป server (throttle)
function sendNetMove(force = false) {
  if (!netOnlineLobby()) return;
  const mp = players[0]; if (!mp) return;
  const youObj = playerObjs.get('you');
  const payload = {
    t: 'move',
    x: +(+mp.pos.x).toFixed(2), z: +(+mp.pos.z).toFixed(2),
    rot: youObj ? +(+youObj.rotation.y).toFixed(2) : 0,
    ready: !!mp.ready, team: mp.team === 'B' ? 'B' : 'A',
  };
  const key = JSON.stringify(payload);
  if (!force && key === netLastMove) return;
  if (!force && netMoveAccum < 0.08) return;
  netMoveAccum = 0;
  netLastMove = key;
  net.send(payload);
}

// โฮสต์แก้ settings/จัดทีมในแผง CUSTOM → ส่งขึ้น server
function netPushSettings() {
  if (!netOnlineLobby() || !me.host) return;
  const teams = {};
  for (const p of players) {
    if (p.id === 'you') teams[netPid] = p.team;
    else if (p.pid) teams[p.pid] = p.team;
  }
  net.send({ t: 'settings', settings: { modeId: settings.modeId, teamRule: settings.teamRule, duration: settings.duration, bossHp: settings.bossHp }, teams });
}

// server ส่งสัญญาณเริ่มเกม → ทุกคนเห็นหน้าจอ capture + นับถอยหลัง 4 วิพร้อมกัน แล้วเข้าเกม
function onNetStart(msg) {
  netStartPending = false;
  clearTimeout(netStartFallback); netStartFallback = null;
  if (phase !== 'lobby' || lobbyStart) return;
  if (msg.settings) Object.assign(settings, msg.settings);
  const now = Date.now();
  let startAt = Number(msg.startAt);
  if (!Number.isFinite(startAt) || startAt < now - 800) startAt = now + START_CAPTURE_MS;
  const duration = Math.max(1200, startAt - now);
  netHostEditing = false;
  enterStartSequence({
    startAt,
    duration,
    onDone: () => applyNetStartRoster(msg),
  });
}

// หลัง countdown จบ: แปลง roster จาก server เป็นผู้เล่น local แล้วเข้าเกมทันที (ไม่มี countdown ในเกมซ้ำ)
function applyNetStartRoster(msg) {
  if (phase !== 'lobby') return;
  if (msg.settings) Object.assign(settings, msg.settings);
  const roster = Array.isArray(msg.roster) ? msg.roster : [];
  const mp = players[0];
  const mapped = roster.map((r) => {
    const appId = netAppId(r.id);
    if (appId === 'you') {
      return { ...mp, ready: true, team: r.team || 'A', host: me.host, isBot: false, wpm: 40, acc: 0.9 };
    }
    return { id: appId, pid: r.id, name: r.name, emoji: r.emoji, color: r.color, pattern: r.pattern, faceTint: r.faceTint, host: false, ready: true, team: r.team || 'A', isBot: false, wpm: 40, acc: 0.9, pos: { x: 0, z: 10.55 } };
  });
  const inRoster = roster.some((r) => r.id === netPid);
  players = mapped;
  me.ready = inRoster;
  me.spectator = !inRoster;
  netMultiNormal = (msg.variant === 'normal' && roster.length > 1);
  netScoreAccum = 0;
  netLocalResults = null;
  beginGame({ instant: true });
  if (round) round._net = netMultiNormal ? 'normal-multi' : 'local-in-room';
}

// คะแนนเพื่อนร่วมห้อง (โหมดพิมพ์เร็วปกติ) — server กระจายมาเป็นระยะ
function applyNetScores(msg) {
  if (!netMultiNormal || !round || !msg || !msg.scores) return;
  if (phase !== 'game') return;
  for (const [pid, score] of Object.entries(msg.scores)) {
    const appId = netAppId(pid);
    if (appId === 'you') continue;   // คะแนนตัวเองใช้ค่าจริงในเครื่อง
    const st = round.stats && round.stats[appId];
    if (st) st.score = score;
    else if (round.stats) round.stats[appId] = { correct: 0, wrong: 0, words: 0, score };
  }
}

// ผลรวมจาก server (ทุกคนได้อันดับเดียวกัน)
function applyNetResults(msg) {
  if (!netMultiNormal || phase !== 'game' || !round || !Array.isArray(msg.results)) return;
  clearTimeout(netResultFallback); netResultFallback = null;
  const results = msg.results.map((r) => ({
    id: netAppId(r.id), name: r.name, emoji: r.emoji, color: r.color, faceTint: r.faceTint,
    words: r.words || 0, wpm: r.wpm || 0, acc: r.acc || 0, score: r.score || 0, rank: r.rank, isBot: false,
  }));
  if (gameState === 'done') {
    // แทนที่ผลชั่วคราวด้วยผลจริงจาก server
    if (round.results && round.results._fromServer) return;
    round.results = results;
    results._fromServer = true;
    setupResultsScene({ results });
    drawGame();
  } else {
    onRoundDone({ results });
  }
}

// ── เดิน: อัปเดตตำแหน่งผู้เล่นจากคีย์ (local) + follow ──
function updateWalk(dt) {
  if (phase !== 'lobby') return;
  if (lobbyStart) return;   // ระหว่างหน้าจอ capture/นับถอยหลัง: ล็อกการเดินไว้
  const mp = players[0]; // me
  if (!mp) return;
  const w = 7.6;   // ห้องใหญ่ขึ้น → เดินเร็วขึ้นตาม
  // TOP-DOWN มุมกล้องตรงใต้: W/↑ = เดินขึ้นจอ (เหนือ, -Z ห่างกล้อง), S/↓ = ลงจอ (ใต้, +Z เข้าหากล้อง)
  let mvX = 0;
  let mvZ = 0;
  if (keys.has('w') || keys.has('arrowup')) { mvZ -= 1; }
  if (keys.has('s') || keys.has('arrowdown')) { mvZ += 1; }
  if (keys.has('d') || keys.has('arrowright')) { mvX += 1; }
  if (keys.has('a') || keys.has('arrowleft')) { mvX -= 1; }
  if (joy.active) { mvX += joy.x; mvZ += joy.y; }   // จอยมือถือ (Analog: กดเบาเดินช้า กดสุดเดินเต็ม)
  if (mvX !== 0 || mvZ !== 0) {
    let len = Math.hypot(mvX, mvZ);
    if (len > 1) { mvX /= len; mvZ /= len; len = 1; }
    const dx2 = mvX * w;
    const dz2 = mvZ * w;
    mp.pos.x += dx2 * dt;
    mp.pos.z += dz2 * dt;
    const c = clampLobby(mp.pos.x, mp.pos.z);
    mp.pos.x = c.x;
    mp.pos.z = c.z;
    const obj = playerObjs.get('you');
    if (obj) {
      obj.position.set(mp.pos.x, 0.02, mp.pos.z);
      const dir = Math.atan2(dx2, dz2);
      lerpRotation(obj, dir, dt * 10);
    }
  }
  // พร้อมเฉพาะตอนยืนอยู่บนลาน READY — เดินออกจากลาน = หลุดพร้อมทันที (เรียลไทม์)
  const wasReady = mp.ready;
  const wasTeam = mp.team;
  const inReady = inReadyZone(mp.pos);
  mp.ready = inReady;
  me.ready = mp.ready;
  // โหมด team/boss: ลาน READY แบ่งซ้าย-ขวาด้วยตาข่ายวอลเลย์บอลกลางลาน — ยืนฝั่งไหน = ฝั่งนั้น
  // (เดินข้ามตาข่าย = เปลี่ยนฝั่ง · ไม่มีการย้ายตัวใครอัตโนมัติ)
  const mdNow = modeDef();
  const splitNow = mdNow.variant === 'team' || mdNow.variant === 'boss';
  if (inReady && splitNow) {
    const lane = readyLaneOf(mp.pos);
    if (lane && mp.team !== lane) mp.team = lane;
  }
  if (!wasReady && mp.ready) {
    sfx.ready();
    const pick = splitNow ? ' ' + (mp.team === 'A' ? mdNow.teamNames[0] : mdNow.teamNames[1]) : '';
    toast('✅ พร้อมแล้ว!' + pick, 1100);
    drawLobbyHud();
  } else if (wasReady && !mp.ready) {
    sfx.unready();
    toast('🚶 ออกจากลาน READY — ยังไม่พร้อม', 1000);
    drawLobbyHud();
  } else if (wasTeam !== mp.team && splitNow) {
    toast((mdNow.icon || '') + ' ' + (mp.team === 'A' ? mdNow.teamNames[0] : mdNow.teamNames[1]), 1100);
    drawLobbyHud();
  }
  // ติ๊กเขียวในกรอบชื่อ: โชว์เฉพาะตอนยืนบนลาน READY (เดินออก = เอาออก)
  const youObj = playerObjs.get('you');
  if (youObj) {
    const curBadge = youObj.userData.profile ? youObj.userData.profile.ready : false;
    const inZoneNow = inReadyZone(mp.pos);
    const ringCol = readyRingColor(mp.team, mp.pos);
    if (curBadge !== inZoneNow) setReadyBadge(youObj, inZoneNow, ringCol);
    else if (inZoneNow) setReadyRingColor(youObj, ringCol);
  }
  // ── multiplayer: ส่งตำแหน่ง/ready/team ของเรา + lerp ตัวละครเพื่อนตาม snapshot ──
  if (netOnlineLobby()) {
    netMoveAccum += dt;
    sendNetMove();
    for (const p of players) {
      if (p.id === 'you' || p.tx == null) continue;
      const o = playerObjs.get(p.id);
      if (!o) continue;
      const k = Math.min(1, dt * 12);
      o.position.x += (p.tx - o.position.x) * k;
      o.position.z += (p.tz - o.position.z) * k;
      p.pos.x = o.position.x; p.pos.z = o.position.z;
      if (p.trot != null) {
        let d = p.trot - o.rotation.y;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        o.rotation.y += d * k;
      }
    }
  }
}

let localRot = 0;
function rotateLocal(sign) {
  localRot += sign * 0.45;
  const obj = playerObjs.get('you');
  if (obj) obj.rotation.y = localRot;
}
function lerpRotation(obj, target, alpha) {
  const cur = obj.rotation.y;
  let diff = target - cur;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  obj.rotation.y = cur + diff * Math.min(1, alpha);
}

let lobbyElapsed = 0;

const escHtml = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function modeDef() { return MODES.find(m => m.id === settings.modeId) || MODES[0]; }

// สีวงแหวน Ready ใต้เท้า: โหมดปกติ เขียวมินต์ / โหมดทีม-บอส สีแดง-น้ำเงินตามฝั่ง (จาก readyZoneLayout)
function readyRingColor(team, pos) {
  const lay = readyZoneLayout(modeDef());
  if (!lay.split) return lay.neon || '#2BFFD0';
  const lane = (pos && readyLaneOf(pos)) || (team === 'B' ? 'B' : 'A');
  const h = lay.halves.find((x) => x.team === lane) || lay.halves[0];
  return h.neon || h.color || '#ffffff';
}

function autoAssignTeams() {
  players.forEach((p, i) => { p.team = i % 2 === 0 ? 'A' : 'B'; });
}
function ensureBothTeams() {
  if (players.length < 2) return;
  if (!players.some(p => p.team !== 'B')) players[0].team = 'A';
  if (!players.some(p => p.team === 'B')) players[1].team = 'B';
}
function swapTeams() {
  players.forEach((p) => { p.team = p.team === 'B' ? 'A' : 'B'; });
  ensureBothTeams();
}
function togglePlayerTeam(id) {
  const p = players.find(x => x.id === id);
  if (!p) return;
  p.team = p.team === 'B' ? 'A' : 'B';
  ensureBothTeams();
}

function modeDurationLabel(sec) {
  const m = sec / 60;
  return (Number.isInteger(m) ? m : m.toFixed(1)) + ' นาที';
}

// โหมด team/boss: คนที่ยืนอยู่ในแถบ READY อยู่แล้ว → ยึดครึ่งที่ยืนเป็นฝั่งของตัวเอง (ไม่ย้ายตัวใคร)
function syncReadyLanes() {
  const v = modeDef().variant;
  if (v !== 'team' && v !== 'boss') return;
  for (const p of players) {
    const lane = readyLaneOf(p.pos);
    if (lane) p.team = lane;
  }
}
// ตัวละครคนอื่นที่ "พร้อม" และยืนในเลนอยู่แล้ว → จัดช่องในเลนของทีมใหม่หลังโฮสต์กดสลับทีม/สลับฝั่งใน CUSTOM
// (ผู้เล่นจริง p.id === 'you' ไม่ถูกย้าย — เดินเลือกฝั่งเอง; ถ้าย้ายทีมใน panel ตอนยืนเลน ระบบจะยึดฝั่งที่ยืน)
function seatReadyBots() {
  const v = modeDef().variant;
  if (v !== 'team' && v !== 'boss') return;
  const counts = { A: 0, B: 0 };
  for (const p of players) {
    if (p.id === 'you' || !p.ready || !inReadyZone(p.pos)) continue;
    const lane = p.team === 'B' ? 'B' : 'A';
    const s = readyLaneSpot(lane, counts[lane]++);
    p.pos.x = s.x; p.pos.z = s.z;
    const obj = playerObjs.get(p.id);
    if (obj) obj.position.set(s.x, 0.02, s.z);
  }
}

function refreshModePanels(syncLanes = true) {
  const md = modeDef();
  rebuildLobbyModePanels(lobbyWorld, md, settings);   // อัปเดตแถบ READY (สี/แบ่งครึ่งทีม) ตามโหมด
  if (syncLanes) syncReadyLanes();
  if (sm.current === 'lobby' && sm.root.firstChild) {
    S.refreshLobbyHud(sm.root.firstChild, lobbyHudArgs());
  }
}

function renderModePanel() {
  const div = document.getElementById('mode-panel');
  if (!div) return;
  const md = modeDef();
  const top = topModeOf(md);
  let html = '<div class="mp-head">⚙ ตั้งค่าโหมดเกม</div>';
  html += '<div class="mp-group-label">โหมดหลัก</div>';
  html += '<div class="mp-modes mp-modes-2">' + TOP_MODES.map((t) => {
    const sel = t.id === top.id;
    const mc = t.id === 'boss' ? '#b91c1c' : '#1368ce';
    return '<button type="button" class="mp-mode mp-top-mode' + (sel ? ' sel' : '') + '" data-act="group" data-val="' + t.id + '" style="--mc:' + mc + '"><span class="mp-mode-ico">' + t.icon + '</span><span class="mp-mode-txt">' + t.name + '</span>' + (sel ? '<b>✓</b>' : '') + '</button>';
  }).join('') + '</div>';
  if (top.id === 'typing') {
    html += '<div class="mp-group-label">โหมดย่อยของ "' + top.name + '"</div>';
    html += '<div class="mp-modes mp-modes-3 mp-submodes">' + MODES.filter((m) => m.group === 'typing').map((m) => {
      const sel = m.id === settings.modeId;
      return '<button type="button" class="mp-mode mp-sub-mode' + (sel ? ' sel' : '') + '" data-act="mode" data-val="' + m.id + '" style="--mc:' + m.color + '"><span class="mp-mode-ico">' + m.icon + '</span><span class="mp-mode-txt">' + m.name + '</span>' + (sel ? '<b>✓</b>' : '') + '</button>';
    }).join('') + '</div>';
  } else {
    html += '<div class="mp-sub-note">👹 Fight Boss เป็นโหมดแยกต่างหาก — ไม่มีโหมดย่อย</div>';
  }
  html += '<div class="mp-desc">' + md.desc + '</div>';
  if (md.variant === 'attack' || md.variant === 'team') {
    html += '<div class="mp-row"><span class="mp-row-label">กติกา</span><div class="mp-pills">';
    const rules = md.variant === 'team'
      ? [['time', '🏁 เวลารวม'], ['hp', '❤️ HP = เวลา']]
      : [['hp', '❤️ HP = เวลา']];
    for (const [rid, rl] of rules) {
      const sel = md.variant === 'team' ? settings.teamRule === rid : true;
      html += '<button type="button" class="mp-pill' + (sel ? ' sel' : '') + '" data-act="rule" data-val="' + rid + '"' + (md.variant === 'attack' ? ' disabled' : '') + '>' + rl + '</button>';
    }
    html += '</div></div>';
    const durLabel = (md.variant === 'attack' || (md.variant === 'team' && settings.teamRule === 'hp')) ? 'เวลา = HP เริ่มต้น' : 'เวลารวม';
    html += '<div class="mp-row"><span class="mp-row-label">' + durLabel + '</span><div class="mp-stepper">'
      + '<button type="button" data-act="dur" data-val="-30">−</button>'
      + '<b>' + modeDurationLabel(settings.duration) + '</b>'
      + '<button type="button" data-act="dur" data-val="30">+</button></div></div>';
    if (md.variant === 'team') {
      html += '<div class="mp-row"><span class="mp-row-label">จัดทีม</span><div class="mp-pills"><button type="button" class="mp-pill" data-act="shuffle">🔀 สลับทีมทั้งหมด</button></div></div>';
      html += '<div class="mp-teamlist">';
      players.forEach(p => {
        const A = p.team !== 'B';
        html += '<button type="button" class="mp-player ' + (A ? 'A' : 'B') + '" data-act="pteam" data-val="' + escHtml(p.id) + '"><span class="mp-player-name">' + (p.host ? '👑 ' : '') + escHtml(p.name) + '</span><span class="mp-player-team">' + (A ? '🔴 แดง' : '🔵 น้ำเงิน') + ' ⇄</span></button>';
      });
      html += '</div>';
    }
  } else if (md.variant === 'boss') {
    html += '<div class="mp-row"><span class="mp-row-label">👹 HP บอส</span><div class="mp-pills">';
    BOSS_HP_CHOICES.forEach((hp) => {
      const sel = Number(settings.bossHp || 800) === hp;
      html += '<button type="button" class="mp-pill' + (sel ? ' sel' : '') + '" data-act="bosshp" data-val="' + hp + '">' + hp + '</button>';
    });
    html += '</div></div>';
    html += '<div class="mp-row"><span class="mp-row-label">🛡️ ซ้าย = หลบ • ⚔️ ขวา = โจมตี</span><div class="mp-pills"><button type="button" class="mp-pill" data-act="shuffle">🔀 สลับฝั่งทั้งหมด</button></div></div>';
    html += '<div class="mp-teamlist">';
    players.forEach(p => {
      const isLeft = p.team !== 'B';
      html += '<button type="button" class="mp-player ' + (isLeft ? 'A' : 'B') + '" data-act="pteam" data-val="' + escHtml(p.id) + '"><span class="mp-player-name">' + (p.host ? '👑 ' : '') + escHtml(p.name) + '</span><span class="mp-player-team">' + (isLeft ? '🛡️ ซ้าย' : '⚔️ ขวา') + ' ⇄</span></button>';
    });
    html += '</div>';
  }
  const noteTxt = md.variant === 'normal' ? '⏱️ ปกติ 1 นาที — ต่างคนต่างพิมพ์'
    : md.variant === 'attack' ? '⚔️ Deadmatch — ทุกคนสู้กันเอง HP = เวลา'
    : md.variant === 'team' ? '🤝 Team Fight — แดง vs น้ำเงิน (ตั้งทีมด้านบนได้ · ต้องมีผู้เล่นพร้อม ≥ 2 คน ครบทั้ง 2 ทีม)'
    : '👹 Fight Boss — ซ้ายหลบ (คนเยอะ HP กลางเยอะ) • ขวาทำภารกิจลด HP บอส';
  html += '<div class="mp-note">' + escHtml(noteTxt) + '</div>';
  html += '<button type="button" class="mp-close" data-act="close">ปิด</button>';
  div.innerHTML = html;
}

function onModePanelClick(e) {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const act = b.dataset.act, val = b.dataset.val;
  if (act === 'close') { hideModePanel(); return; }
  if (act === 'group') {
    if (val === 'boss') { settings.modeId = 'boss'; ensureBothTeams(); }
    else if (topModeOf(modeDef()).id !== 'typing') settings.modeId = 'normal';
  } else if (act === 'mode') {
    settings.modeId = val;
    if (val === 'team' || val === 'boss') ensureBothTeams();
  }
  else if (act === 'rule') settings.teamRule = val;
  else if (act === 'bosshp') settings.bossHp = Number(val) || 800;
  else if (act === 'dur') settings.duration = Math.min(600, Math.max(60, settings.duration + Number(val)));
  else if (act === 'shuffle') swapTeams();
  else if (act === 'pteam') togglePlayerTeam(val);
  else return;
  refreshModePanels(act === 'mode' || act === 'group');
  if ((act === 'shuffle' || act === 'pteam') && !netOnlineLobby()) seatReadyBots();
  renderModePanel();
  if (netOnlineLobby() && me.host) netPushSettings();   // โฮสต์ออนไลน์: กระจาย settings/ทีมให้ทุกคนในห้อง
  if (act === 'mode' || act === 'group') toast((modeDef().icon || '') + ' ' + modeLabel(modeDef()), 900);
}

// โฮสต์ (ออนไลน์) เปิด/ปิดแผง CUSTOM → บอก server เพื่อให้เพื่อนเห็น "หัวห้องกำลังตั้งค่าโหมด…"
function setHostEditing(on) {
  const want = !!on && !!me.host && netOnlineLobby();
  if (want === netEditingSent) return;
  netEditingSent = want;
  if (net && net.live) net.send({ t: 'editing', on: want });
}

// ── ปุ่ม ? : ป๊อปอัปวิธีบังคับ (เดิน/กระโดด/กล้อง) — ซ่อนไว้ในปุ่มช่วยเหลือ ไม่เปลืองที่แผง ──
const CTRL_MODAL_GROUPS = [
  { ico: '💻', name: 'คอมพิวเตอร์', items: [
    { keys: ['W', 'A', 'S', 'D'], act: 'เดิน' },
    { keys: ['Space'], act: 'กระโดด' },
    { keys: ['ลากเมาส์'], act: 'เลื่อนกล้อง' },
    { keys: ['Q', 'E'], act: 'หมุนตัว' },
  ] },
  { ico: '📱', name: 'มือถือ', items: [
    { keys: ['🕹️ จอยซ้าย'], act: 'เดิน' },
    { keys: ['⤒'], act: 'กระโดด' },
    { keys: ['👆 ลากจอ'], act: 'เลื่อนกล้อง' },
  ] },
];
function renderControlsModal() {
  let div = document.getElementById('controls-modal');
  if (!div) {
    div = document.createElement('div');
    div.id = 'controls-modal';
    div.className = 'controls-modal';
    div.innerHTML = '<div class="cm-backdrop"></div><div class="cm-card" role="dialog" aria-label="วิธีบังคับ">'
      + '<div class="cm-head"><span class="cm-ico">?</span><span class="cm-title">วิธีบังคับ</span><button type="button" class="cm-close" aria-label="ปิด">✕</button></div>'
      + '<div class="cm-body"></div>'
      + '<div class="cm-tip">👣 เดินเข้าโซน <b>READY</b> บนลานไม้ = พร้อมเล่น</div>'
      + '</div>';
    document.body.appendChild(div);
    div.addEventListener('click', (e) => { if (e.target === div || e.target.closest('.cm-backdrop') || e.target.closest('.cm-close')) closeControlsModal(); });
  }
  const body = div.querySelector('.cm-body');
  body.replaceChildren();
  for (const { ico, name, items } of CTRL_MODAL_GROUPS) {
    const grp = document.createElement('div');
    grp.className = 'cm-group';
    const gh = document.createElement('div');
    gh.className = 'cm-group-head';
    gh.textContent = ico + ' ' + name;
    grp.appendChild(gh);
    const ol = document.createElement('ol');
    ol.className = 'cm-list';
    items.forEach(({ keys, act }, i) => {
      const li = document.createElement('li');
      const num = document.createElement('span'); num.className = 'cm-num'; num.textContent = String(i + 1); li.appendChild(num);
      const ks = document.createElement('span'); ks.className = 'cm-keys';
      for (const k of keys) { const kb = document.createElement('kbd'); kb.className = 'cm-k' + (/^[A-Za-z0-9 ]{1,6}$/.test(k) ? '' : ' cm-txt'); kb.textContent = k; ks.appendChild(kb); }
      li.appendChild(ks);
      const ac = document.createElement('span'); ac.className = 'cm-act'; ac.textContent = act; li.appendChild(ac);
      ol.appendChild(li);
    });
    grp.appendChild(ol);
    body.appendChild(grp);
  }
  return div;
}
function showControlsModal() {
  hideModePanel();
  hideAudioPanel();
  renderControlsModal().classList.add('on');
}
function closeControlsModal() {
  const div = document.getElementById('controls-modal');
  if (div) div.remove();
}
function toggleControlsModal() {
  if (document.getElementById('controls-modal')) { closeControlsModal(); return; }
  showControlsModal();
}

function toggleModePanel() {
  if (phase !== 'lobby' || !me.host) return;
  if (document.getElementById('mode-panel')) { hideModePanel(); return; }
  hideAudioPanel();
  netEditingSent = false;
  showModePanel(true);
}

function hideModePanel() {
  const div = document.getElementById('mode-panel');
  if (!div) return;
  div.remove();
  if (netEditingSent) setHostEditing(false);
  if (sm.current === 'lobby' && sm.root.firstChild && sm.root.firstChild._customBtn) sm.root.firstChild._customBtn.classList.remove('is-open');
}

function showModePanel(show) {
  if (!show) { hideModePanel(); return; }
  let div = document.getElementById('mode-panel');
  if (!div) {
    div = document.createElement('div');
    div.id = 'mode-panel';
    div.className = 'mode-panel';
    div.addEventListener('click', onModePanelClick);
    document.body.appendChild(div);
  }
  renderModePanel();
  if (sm.current === 'lobby' && sm.root.firstChild && sm.root.firstChild._customBtn) sm.root.firstChild._customBtn.classList.add('is-open');
  if (me.host && netOnlineLobby()) setHostEditing(true);
}

// ── แผงตั้งค่าเสียง ──
const AP_IC = {
  vol: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
  sfx: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M4 9v6h4l5 5V4L7 9H4z"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>',
  music: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>',
  info: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M11 7h2v2h-2V7zm0 4h2v6h-2v-6zm1-9a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z"/></svg>',
};
function apRowHtml({ act, ico, name, sub, on, vol }) {
  const pct = Math.round(vol * 100);
  return '<div class="ap-sec">'
    + '<div class="ap-row">'
    + '<span class="ap-ico ap-ico-' + act + '">' + ico + '</span>'
    + '<div class="ap-info"><div class="ap-name">' + name + '</div><div class="ap-sub">' + sub + '</div></div>'
    + '<button type="button" class="ap-switch' + (on ? ' on' : '') + '" data-act="' + act + 'Toggle" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + name + '"><i></i></button>'
    + '</div>'
    + '<div class="ap-slider-row">'
    + '<input type="range" class="ap-slider" min="0" max="100" step="1" value="' + pct + '" data-act="' + act + 'Vol" style="--p:' + pct + '">'
    + '<span class="ap-val" data-val="' + act + '">' + pct + '%</span>'
    + '</div>'
    + '</div>';
}
function renderAudioPanel() {
  const div = document.getElementById('audio-panel');
  if (!div) return;
  div.innerHTML = '<div class="ap-backdrop" data-act="close"></div>'
    + '<div class="ap-card" role="dialog" aria-label="ตั้งค่าเสียง">'
    + '<div class="ap-head">'
    + '<span class="ap-head-ico">' + AP_IC.vol + '</span>'
    + '<div class="ap-head-txt"><b>ตั้งค่าเสียง</b><span>เสียงประกอบเกม</span></div>'
    + '<button type="button" class="ap-close" data-act="close" aria-label="ปิด">✕</button>'
    + '</div>'
    + apRowHtml({ act: 'sfx', ico: AP_IC.sfx, name: 'เสียงเอฟเฟกต์', sub: 'คลิก · ถูก/ผิด · นับถอยหลัง · ชนะ', on: audio.sfxOn, vol: audio.sfxVol })
    + apRowHtml({ act: 'music', ico: AP_IC.music, name: 'เพลงพื้นหลัง', sub: 'หน้าแรก · ล็อบบี้ · ระหว่างเล่น', on: audio.musicOn, vol: audio.musicVol })
    + '<div class="ap-note"><span class="ap-note-ico">' + AP_IC.info + '</span><span>ปิดทั้งสองสวิตช์ = งดเสียงทั้งหมด</span></div>'
    + '</div>';
  const sliders = div.querySelectorAll('.ap-slider');
  sliders.forEach((s) => {
    const which = s.dataset.act;   // sfxVol | musicVol
    s.addEventListener('input', () => {
      const val = Number(s.value);
      if (which === 'sfxVol') audio.sfxVol = val / 100; else audio.musicVol = val / 100;
      s.style.setProperty('--p', val);
      const lab = div.querySelector('.ap-val[data-val="' + which.slice(0, -3) + '"]');
      if (lab) lab.textContent = val + '%';
      syncAudioPanelUI();
    });
  });
  syncAudioPanelUI();
}
// อัปเดตสวิตช์/เปอร์เซ็นต์ในแผงโดยไม่สร้างใหม่ (คงการลากสไลเดอร์ลื่น)
function syncAudioPanelUI() {
  const div = document.getElementById('audio-panel');
  if (!div) return;
  const setSw = (act, on) => {
    const sw = div.querySelector('.ap-switch[data-act="' + act + '"]');
    if (!sw) return;
    sw.classList.toggle('on', !!on);
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
  };
  setSw('sfxToggle', audio.sfxOn);
  setSw('musicToggle', audio.musicOn);
  const vSfx = Math.round(audio.sfxVol * 100), vMus = Math.round(audio.musicVol * 100);
  const labS = div.querySelector('.ap-val[data-val="sfx"]'); if (labS) labS.textContent = vSfx + '%';
  const labM = div.querySelector('.ap-val[data-val="music"]'); if (labM) labM.textContent = vMus + '%';
  const slS = div.querySelector('.ap-slider[data-act="sfxVol"]'); if (slS) { slS.value = vSfx; slS.style.setProperty('--p', vSfx); }
  const slM = div.querySelector('.ap-slider[data-act="musicVol"]'); if (slM) { slM.value = vMus; slM.style.setProperty('--p', vMus); }
  refreshAudioIcons();
}
function onAudioPanelClick(e) {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  if (act === 'close') { hideAudioPanel(); return; }
  if (act === 'sfxToggle') {
    const next = !audio.sfxOn;
    if (next && audio.sfxVol <= 0) audio.sfxVol = 0.48;   // เปิดกลับมาแล้วเมื่อปิดเพราะลาก 0 → คืนระดับเริ่มต้น
    audio.sfxOn = next;
    syncAudioPanelUI();
    return;
  }
  if (act === 'musicToggle') {
    const next = !audio.musicOn;
    if (next && audio.musicVol <= 0) audio.musicVol = 0.22;
    audio.musicOn = next;
    syncAudioPanelUI();
    return;
  }
}

function hideAudioPanel() {
  const div = document.getElementById('audio-panel');
  if (div) div.remove();
  refreshAudioIcons();
}

function showAudioPanel() {
  let div = document.getElementById('audio-panel');
  if (!div) {
    div = document.createElement('div');
    div.id = 'audio-panel';
    div.className = 'audio-panel';
    div.addEventListener('click', onAudioPanelClick);
    document.body.appendChild(div);
  }
  renderAudioPanel();
}

// ═══════════════════════════════════════════════════════════════════════
//  START FLOW — โฮสต์กด START GAME ที่แผงขวา → หน้าจอ capture 4 วิ (ทุกคนเห็น) → เข้าเกมทันที
// ═══════════════════════════════════════════════════════════════════════
function lobbyStartState() {
  const mp = players[0];
  const myReady = !!(mp && mp.ready);
  const online = netOnlineLobby();
  const others = players.filter((p) => p.id !== 'you').length;
  const variant = modeDef().variant;
  const unsupported = online && others > 0 && variant !== 'normal';
  // โหมด Team Fight: ต้องมีผู้เล่นพร้อม ≥ 2 คน และต้องมีครบทั้ง 2 ทีม (แดง/น้ำเงิน) — คนเดียวหรือทีมเดียวเริ่มไม่ได้
  let teamInvalid = false;
  if (variant === 'team') {
    const rp = players.filter((p) => p.ready);
    const hasA = rp.some((p) => p.team !== 'B');
    const hasB = rp.some((p) => p.team === 'B');
    teamInvalid = rp.length < 2 || !hasA || !hasB;
  }
  return {
    myReady,
    unsupported,
    teamInvalid,
    pending: !!(netStartPending || lobbyStart),
    canStart: !!(me.host && myReady && !netStartPending && !lobbyStart && !unsupported && !teamInvalid),
  };
}

// ถ่ายภาพหน้าจอล็อบบี้ 3D ล่าสุดเก็บไว้โชว์เป็น "ภาพ capture" บนหน้าจอรอโหลด
function captureLobbyImage() {
  try {
    const sz = renderer.getSize(new THREE.Vector2());
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, sz.x, sz.y);
    renderer.clear();
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL('image/jpeg', 0.86);
  } catch { return ''; }
}

function cleanupStartOverlay() {
  const el = document.getElementById('start-capture');
  if (el) el.remove();
}

// ยกเลิกหน้าจอเริ่มเกม (ไม่เรียก onDone) — ใช้ตอนออกจากล็อบบี้/เริ่มเกม
function cancelLobbyStart() {
  lobbyStart = null;
  cleanupStartOverlay();
}

function buildStartOverlay({ image, mode, readyPlayers }) {
  cleanupStartOverlay();
  const md = mode || modeDef();
  const total = Math.max(1, players.length);
  const ready = (readyPlayers && readyPlayers.length) ? readyPlayers : players.filter((p) => p.ready);
  const avatars = ready.slice(0, 12).map((p) =>
    `<span class="sc-ava" style="--pc:${escHtml(p.color || '#2D5BFF')}">${escHtml(p.emoji || '🙂')}</span>`).join('');
  const ov = document.createElement('div');
  ov.id = 'start-capture';
  ov.className = 'start-capture';
  const bgStyle = image ? ` style="background-image:url('${image}')"` : '';
  const imgTag = image ? `<img src="${image}" alt="">` : `<div class="sc-photo-ph">🏖️</div>`;
  ov.innerHTML =
    `<div class="sc-bg${image ? '' : ' sc-bg-ph'}"${bgStyle}></div>` +
    `<div class="sc-veil"></div>` +
    `<div class="sc-photo">` +
      imgTag +
      `<div class="sc-photo-cap"><span>📸 LOBBY CAPTURE</span><b>ROOM #${escHtml(roomCode)}</b></div>` +
    `</div>` +
    `<div class="sc-center">` +
      `<div class="sc-loading">กำลังโหลดมินิเกม<i class="sc-dot"></i><i class="sc-dot"></i><i class="sc-dot"></i></div>` +
      `<div class="sc-mode" style="--mc:${escHtml(md.color || '#FFD600')}"><span class="sc-mode-ico">${(topModeOf(md).id === 'typing' ? topModeOf(md).icon : md.icon) || '🎮'}</span>${escHtml(modeLabel(md))}</div>` +
      `<div class="sc-num">4</div>` +
      `<div class="sc-bar"><i></i></div>` +
      `<div class="sc-roster">${avatars}<span class="sc-roster-lbl">พร้อม ${ready.length}/${total} คน</span></div>` +
    `</div>`;
  document.body.appendChild(ov);
}

// เริ่มหน้าจอ capture + นับถอยหลัง (ใช้ทั้งออฟไลน์และออนไลน์)
function enterStartSequence({ startAt, duration = START_CAPTURE_MS, onDone, image = null }) {
  if (lobbyStart) return;
  hideModePanel();
  hideAudioPanel();
  eatKeys();
  const snap = image !== null ? image : captureLobbyImage();
  buildStartOverlay({ image: snap, mode: modeDef(), readyPlayers: players.filter((p) => p.ready).map((p) => ({ ...p })) });
  lobbyStart = { startAt, duration, image: snap, onDone, lastN: 0 };
  if (sm.current === 'lobby' && sm.root.firstChild) S.refreshLobbyHud(sm.root.firstChild, lobbyHudArgs());
  updateLobbyStart();
}

// เรียกทุกเฟรม: อัปเดตตัวเลขนับถอยหลัง + แถบเวลา แล้วเข้าเกมเมื่อครบ 4 วิ
function updateLobbyStart() {
  if (!lobbyStart) return;
  const L = lobbyStart;
  const remainMs = L.startAt - Date.now();
  const ov = document.getElementById('start-capture');
  if (ov) {
    const total = Math.max(1, Math.round(L.duration / 1000));
    const n = Math.max(1, Math.min(total, Math.ceil(remainMs / 1000)));
    if (n !== L.lastN) {
      L.lastN = n;
      const numEl = ov.querySelector('.sc-num');
      if (numEl) {
        numEl.textContent = String(n);
        numEl.classList.remove('pop'); void numEl.offsetWidth; numEl.classList.add('pop');
      }
      sfx.countdown(n);
    }
    const bar = ov.querySelector('.sc-bar i');
    if (bar) {
      const elapsed = Math.max(0, Math.min(1, 1 - remainMs / L.duration));
      bar.style.width = (elapsed * 100).toFixed(1) + '%';
    }
  }
  if (remainMs <= 0) {
    const done = L.onDone;
    cancelLobbyStart();
    if (done) done();
  }
}

// โฮสต์กด START GAME ที่แผงขวา (ไม่ต้องเดินไปจุดไหนต่อ)
function requestStart() {
  if (phase !== 'lobby' || lobbyStart) return;
  if (!me.host) return;
  const st = lobbyStartState();
  if (st.unsupported) {
    toast('⚠️ ห้องออนไลน์หลายคน: ตอนนี้รองรับเฉพาะโหมด "พิมพ์เร็ว · ปกติ" (โหมดอื่นกำลังทำ)', 2400);
    return;
  }
  if (st.teamInvalid) {
    const rp = players.filter((p) => p.ready);
    toast('🤝 โหมด Team Fight: ต้องมีผู้เล่นพร้อมอย่างน้อย 2 คน และอยู่ครบทั้ง 2 ทีม (' + (rp.some((p) => p.team !== 'B') ? '' : 'ขาดทีมแดง ') + (rp.some((p) => p.team === 'B') ? '' : 'ขาดทีมน้ำเงิน') + ')', 2600);
    return;
  }
  if (!st.myReady) {
    toast('👣 เดินเข้าโซน READY บนลานไม้ก่อน จึงจะกดเริ่มเกมได้', 1500);
    return;
  }
  if (netStartPending) return;
  hideModePanel();
  if (netOnlineLobby()) {
    netStartPending = true;
    net.send({ t: 'start' });
    toast('🚀 กำลังเริ่มเกม…', 900);
    clearTimeout(netStartFallback);
    netStartFallback = setTimeout(() => { netStartPending = false; if (phase === 'lobby' && !lobbyStart) drawLobbyHud(); }, 2500);
    drawLobbyHud();
    return;
  }
  enterStartSequence({
    startAt: Date.now() + START_CAPTURE_MS,
    duration: START_CAPTURE_MS,
    onDone: () => beginGame({ instant: true }),
  });
}

function followLocal() {
  controls.target.set(SPAWN.x, 0, SPAWN.z);
  camera.position.set(SPAWN.x + 9, 9.5, SPAWN.z + 10);
  controls.update();
}

// ── Attack events: ดาเมจ/ฮีล/โจมตี/คัดออก + จบรอบ ──
const activeProjectiles = [];
function playerName(id) {
  if (!round || !round.players) return id;
  const p = round.players.find(x => x.id === id);
  return p ? p.name : id;
}

function hitCharacter(obj, strength = 0.22) {
  if (!obj) return;
  obj.userData.shakeT = 0.24;
  obj.userData.shakeStr = strength;
  obj.userData.hitT = 0.26;
}
function koCharacter(obj) {
  if (!obj) return;
  const u = obj.userData;
  if (u.ghost || u.dying != null) return;
  u.ko = true;
  u.dying = 0;            // เวลาที่ผ่านไปของแอนิเมชัน HP หมด (วินาที)
  u.dyingDur = 1.05;
  u.dyingLift = 0;
  u.koDir = Math.random() < 0.5 ? -1 : 1;
  u.throwT = 0; u.hitT = 0;
  u.hop.y = 0; u.hop.vy = 0; u.landT = 0;
  u.celebrate = false;
  // ระเบิดตอน HP หมด (เด้งขึ้นเหนือหัว)
  spawnBurst(new THREE.Vector3(obj.position.x, (u.baseY || 0) + 2.6, obj.position.z), '💥', 1.0, { rise: 1.3, dur: 0.7, grow: 1.1, spin: 1 });
}

// ── แอนิเมชันตอน HP หมด: กระแทก–ลอย-spin → ร่วงนอน → ลอยขึ้นเป็นวิญญาณ ──
function updateDying(obj, dt) {
  const u = obj.userData;
  if (u.dying == null) return;
  u.dying += dt;
  const k = Math.min(1, u.dying / u.dyingDur);
  if (k < 0.3) {
    const q = k / 0.3;
    u.dyingLift = Math.sin(q * Math.PI * 0.5) * 1.15;
    obj.rotation.y += dt * 17;
    obj.rotation.z = q * 0.5 * (u.koDir || 1);
    obj.scale.x = 1 - q * 0.12;
    obj.scale.z = 1 - q * 0.12;
    obj.scale.y = 1 + q * 0.12;
  } else if (k < 0.62) {
    const q = (k - 0.3) / 0.32;
    u.dyingLift = Math.cos(q * Math.PI * 0.5) * 1.15;
    obj.rotation.y += dt * 8;
    obj.rotation.z = (0.5 + q * 0.85) * (u.koDir || 1);
  } else {
    const q = (k - 0.62) / 0.38;
    u.dyingLift = q * 0.5;
    obj.rotation.z = 1.35 * (u.koDir || 1) * (1 - q);
    obj.scale.x = 0.88 - q * 0.08;
    obj.scale.z = 0.88 - q * 0.08;
  }
  obj.position.y = (u.baseY || 0) + (u.dyingLift || 0);
  if (k >= 1) {
    u.dying = null;
    u.ko = false;
    u.dyingLift = 0;
    finalizeGhost(obj);
  }
}

// ── เอฟเฟกต์ชั่วคราว (💥 ตอน HP หมด / 👻 ตอนกลายเป็นวิญญาณ) ──
const activeFx = [];
function spawnBurst(worldPos, emoji, size = 1, opts = {}) {
  const sp = makeEmojiSprite(emoji, { size: 128 });
  sp.position.copy(worldPos);
  sp.scale.set(size, size, 1);
  sp.material.transparent = true;
  sp.material.opacity = 1;
  charHolder.add(sp);
  activeFx.push({
    sprite: sp, t: 0,
    dur: opts.dur || 0.8,
    rise: opts.rise != null ? opts.rise : 0.9,
    grow: opts.grow != null ? opts.grow : 0.9,
    spin: opts.spin || 0,
    startScale: size,
  });
}
function spawnScoreFloat(worldPos, text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const x = c.getContext('2d');
  x.font = '900 78px ui-sans-serif, "Segoe UI", sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.lineWidth = 18; x.strokeStyle = '#0B0B12'; x.strokeText(text, 128, 66);
  x.lineWidth = 8; x.strokeStyle = '#ffffff'; x.strokeText(text, 128, 66);
  x.fillStyle = '#FFD600'; x.fillText(text, 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  sp.position.copy(worldPos);
  sp.scale.set(1.5, 0.75, 1);
  sp.renderOrder = 20;
  charHolder.add(sp);
  activeFx.push({ sprite: sp, float: true, t: 0, dur: 1.05, rise: 1.5, startScale: 1.5 });
}
function updateFx(dt) {
  for (let i = activeFx.length - 1; i >= 0; i--) {
    const f = activeFx[i];
    f.t += dt;
    const k = Math.min(1, f.t / f.dur);
    if (f.float) {
      f.sprite.position.y += f.rise * dt * (1 - k * 0.55);
      const pop = k < 0.18 ? 0.5 + 0.62 * (k / 0.18) : 1.12 - 0.12 * ((k - 0.18) / 0.82);
      f.sprite.scale.set(f.startScale * pop, f.startScale * 0.5 * pop, 1);
      f.sprite.material.opacity = k < 0.62 ? 1 : Math.max(0, 1 - (k - 0.62) / 0.38);
    } else {
      f.sprite.position.y += f.rise * dt * (1 - k * 0.6);
      const sc = f.startScale * (1 + k * f.grow);
      f.sprite.scale.set(sc, sc, 1);
      f.sprite.material.opacity = k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.4);
    }
    if (f.spin) f.sprite.material.rotation = k * f.spin * Math.PI;
    if (f.ring) { f.sprite.material.opacity = Math.max(0, (1 - k) * 0.85); }
    if (k >= 1) {
      charHolder.remove(f.sprite);
      if (f.sprite.material.map) f.sprite.material.map.dispose();
      f.sprite.material.dispose();
      if (f.ring && f.sprite.geometry) f.sprite.geometry.dispose();
      activeFx.splice(i, 1);
    }
  }
}
function clearFx() {
  for (const f of activeFx) {
    charHolder.remove(f.sprite);
    if (f.sprite.material.map) f.sprite.material.map.dispose();
    f.sprite.material.dispose();
    if (f.ring && f.sprite.geometry) f.sprite.geometry.dispose();
  }
  activeFx.length = 0;
}

// ── บอส 3D: ลอยตัวช้า ๆ + เงื้อก่อนโจมตี + พุ่งกระแทก + สั่นตอนโดน + ล้มตอนแพ้/เด้งตอนชนะ ──
function updateBoss(dt, t) {
  if (!bossObj || !bossObj.visible) return;
  const fx = bossFx;
  let x = BOSS_POS.x, y = BOSS_POS.y + Math.sin(t * 2.1) * 0.16, z = BOSS_POS.z;
  let sx = 1, sy = 1, sz = 1, rz = 0, rx = 0;
  if (fx.celebrate) { y += Math.abs(Math.sin(t * 5.0)) * 1.1; rz = Math.sin(t * 5.0) * 0.12; }
  if (fx.windT > 0) {
    fx.windT = Math.max(0, fx.windT - dt);
    const k = Math.min(1, fx.windT / 0.45);
    rx = -0.28 * k; y += 0.55 * k; sx = 1 + 0.12 * k; sy = 1 + 0.08 * k;
  }
  if (fx.lungeT > 0) {
    fx.lungeT = Math.max(0, fx.lungeT - dt);
    const q = 1 - fx.lungeT / 0.45;
    const s = Math.sin(q * Math.PI);
    z += s * 2.4; rx = s * 0.38; sy = 1 - s * 0.1; sx = 1 + s * 0.1;
  }
  if (fx.hitT > 0) {
    fx.hitT = Math.max(0, fx.hitT - dt);
    const k = fx.hitT / 0.32;
    sx *= 1 + 0.09 * k; sy *= 1 - 0.07 * k; rz += Math.sin(t * 55) * 0.06 * k;
  }
  if (fx.dieT > 0) {
    fx.dieT = Math.max(0, fx.dieT - dt);
    const k = 1 - fx.dieT / 1.25;
    rz = 1.1 * k; y -= 1.5 * k * k; sy *= 1 - 0.2 * k;
  } else if (round && round.kind === 'boss' && round.winner === 'win' && gameState === 'done') {
    y = BOSS_POS.y - 1.5; rz = 1.1; sy = 0.8;
  }
  bossObj.position.set(x, y, z);
  bossObj.rotation.set(rx, 0, rz);
  bossObj.scale.set(sx, sy, sz);
  // หนวดยักษ์ขยับคล้ายคลื่นทะเล
  const tents = bossObj.userData.tentacles;
  if (tents) {
    for (const tb of tents) {
      const ph = tb.userData.phase || 0;
      tb.rotation.z = Math.sin(t * 1.7 + ph) * 0.085;
      tb.rotation.x = Math.cos(t * 1.25 + ph) * 0.06;
    }
  }

  // ── เอฟเฟกต์โจมตีบอส: คลื่นยักษ์ (telegraph ขึ้นริ้ว → firing กลิ้งเข้าหา) + จุดเตือนบนพื้น ──
  const pat = (round && round.kind === 'boss' && round.state === 'playing' && gameState !== 'done') ? round.atkPattern : null;
  const telegraph = !!(pat && round.atkState === 'telegraph');
  const firing = !!(pat && round.atkState === 'firing');
  if (bossWave) {
    const waveOn = !!(pat && pat.type === 'wave' && (telegraph || firing));
    if (!waveOn) { if (bossWave.visible) bossWave.visible = false; }
    else {
      bossWave.visible = true;
      const cx = (pat.x0 + pat.x1) / 2, w = pat.x1 - pat.x0;
      const parts = bossWave.userData.parts;
      if (parts) parts.scale.x = w;
      const blobs = bossWave.userData.blobs;
      if (blobs) for (const b of blobs) b.position.x = b.userData.frac * w;
      if (telegraph) {
        const k = Math.max(0, Math.min(1, 1 - round.telegraphLeft() / Math.max(0.25, round.atkTelegraphDur || BOSS_TUNE.waveTelegraph)));
        bossWave.position.set(cx, 0.02, pat.z0 - 0.55 + k * 0.3);
        bossWave.scale.set(1, 0.26 + k * 1.04 + Math.sin(t * 17) * 0.035, 1);
        bossWave.rotation.x = 0;
      } else {
        const wz = round.waveZ ? round.waveZ() : pat.z0;
        bossWave.position.set(cx, 0.02 + Math.sin(t * 21) * 0.04, wz - 0.25);
        bossWave.scale.set(1, 1.3 + Math.sin(t * 13) * 0.045, 1);
        bossWave.rotation.x = 0;
      }
    }
  }
  if (bossMarks) {
    const showM = !!(pat && pat.type !== 'wave' && (telegraph || firing));
    bossMarks.visible = showM;
    if (showM) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 16);
      const op = firing ? 0.95 : 0.58 + 0.32 * pulse;
      const isL = pat.type === 'laser', isB = pat.type === 'bomb', isBu = pat.type === 'bullet';
      if (bossLaser) {
        bossLaser.visible = isL;
        if (isL) {
          const len = Math.hypot(pat.x2 - pat.x1, pat.z2 - pat.z1);
          bossLaser.position.set((pat.x1 + pat.x2) / 2, 0.04, (pat.z1 + pat.z2) / 2);
          bossLaser.rotation.set(-Math.PI / 2, 0, pat.horz ? 0 : Math.PI / 2);
          bossLaser.scale.set(len, 1, 1);
          bossLaser.material.opacity = op;
        }
      }
      if (bossBomb) {
        bossBomb.visible = isB; if (bossBombFill) bossBombFill.visible = isB;
        if (isB) {
          bossBomb.position.set(pat.x, 0.042, pat.z); bossBomb.scale.set(pat.r, pat.r, 1); bossBomb.material.opacity = op;
          const sc = pat.r * (0.92 + 0.08 * pulse);
          bossBombFill.position.set(pat.x, 0.038, pat.z); bossBombFill.scale.set(sc, sc, 1);
          bossBombFill.material.opacity = firing ? 0.52 : 0.2 + 0.2 * pulse;
        }
      }
      if (bossBulletsG) {
        const shots = isBu ? (pat.shots || [{ x: pat.tx, z: pat.tz }]) : [];
        const br = (pat && pat.r) || BOSS_TUNE.bulletRadius || 0.95;
        bossBulletsG.children.forEach((b, i) => {
          const sh = shots[i];
          b.visible = !!sh;
          if (!sh) return;
          const sc = br * (firing ? 0.94 + 0.1 * pulse : 1);
          b.position.set(sh.x, 0, sh.z);
          b.scale.set(sc, 1, sc);
          const ud = b.userData;
          if (ud.ring) ud.ring.material.opacity = op;
          if (ud.fill) ud.fill.material.opacity = firing ? 0.45 : 0.17 + 0.15 * pulse;
        });
      }
    }
  }
}

// ── Fight Boss: ฝั่งหลบเดินหลบในโซนเล็ก (WASD/ลูกศร/จอย) + กระโดดข้ามคลื่น + sync ตำแหน่งบอท/ความสูงกระโดดเข้า round ──
function updateBossDodge(dt) {
  if (phase !== 'game' || !round || round.kind !== 'boss' || round.state !== 'playing' || gameState === 'done') return;
  const youObj = playerObjs.get('you');
  if (youObj && !me.spectator && round.isLeft('you')) {
    let mvX = 0, mvZ = 0;
    if (keys.has('w') || keys.has('arrowup')) mvZ -= 1;
    if (keys.has('s') || keys.has('arrowdown')) mvZ += 1;
    if (keys.has('d') || keys.has('arrowright')) mvX += 1;
    if (keys.has('a') || keys.has('arrowleft')) mvX -= 1;
    if (joy.active) { mvX += joy.x; mvZ += joy.y; }
    if (mvX !== 0 || mvZ !== 0) {
      const len = Math.hypot(mvX, mvZ);
      if (len > 1) { mvX /= len; mvZ /= len; }
      const cur = round.leftPositions.get('you') || { x: youObj.position.x, z: youObj.position.z };
      const p = round.updateLeftPos('you', cur.x + mvX * BOSS_TUNE.leftMoveSpeed * dt, cur.z + mvZ * BOSS_TUNE.leftMoveSpeed * dt);
      youObj.position.x = p.x; youObj.position.z = p.z;
    }
  }
  // บอทฝั่งซ้าย: ขยับตัวตาม leftPositions ใน round + กระโดดข้ามคลื่นเอง
  const pat = round.atkPattern;
  for (const id of round.leftIds) {
    const o = playerObjs.get(id); if (!o) continue;
    if (id !== 'you') {
      const pos = round.leftPositions.get(id);
      if (pos) { o.position.x = pos.x; o.position.z = pos.z; }
      if (pat && pat.type === 'wave' && round.atkState === 'firing') {
        const ud = o.userData;
        if (ud.waveAtkId !== pat.atkId) {
          ud.waveAtkId = pat.atkId;
          ud.waveJumped = false;
          const tArr = (pos ? pos.z - pat.z0 : 3) / pat.speed;
          const willDodge = Math.random() < 0.84;
          ud.waveJumpAt = willDodge ? Math.max(0.05, tArr - (0.3 + Math.random() * 0.14)) : 999;
        }
        const elapsed = round.clock - round.atkStartAt;
        if (!ud.waveJumped && elapsed >= ud.waveJumpAt) {
          ud.waveJumped = true;
          hopCharacter(o);
        }
      }
    }
    round.setLeftAir(id, (o.userData.hop && o.userData.hop.y) || 0);
  }
}

// ── วิญญาณ: ออกไปลอยอยู่นอกพื้นที่แข่ง (ขอบซ้าย/ขวาของเวที) ──
// วิญญาณรวมตัวเป็นแถวด้านหลังเวที (นอกพื้นที่แข่ง) — เห็นชัดจากกล้องทุกขนาดจอ
// แถว 0: 10 ตำแหน่ง (z = -6.3), แถว 1: 10 ตำแหน่งลอยสูงกว่า (z = -8.6)
// ช่องวิญญาณ: แถวด้านหลังเวทีแนวตั้ง (นอกพื้นที่แข่ง) เรียงจากกลางออกสองข้าง
const GHOST_SLOTS = (() => {
  const n = 10, sp = 1.0, mid = (n - 1) / 2;
  const xs = Array.from({ length: n }, (_, i) => (i - mid) * sp);
  const out = [];
  for (let k = 0; k < n / 2; k++) { out.push(xs[n / 2 - 1 - k]); out.push(xs[n / 2 + k]); }
  return out;
})();
function ghostSlotPosition(idx) {
  const row = Math.floor(idx / GHOST_SLOTS.length);
  const col = idx % GHOST_SLOTS.length;
  return { x: GHOST_SLOTS[col], z: -9.9 - row * 1.15, lift: row * 1.15 };
}
function finalizeGhost(obj) {
  const u = obj.userData;
  const idx = ghostCount++;
  const slot = ghostSlotPosition(idx);
  u.ghostTarget = slot;
  u.ghostSlot = idx;
  obj.rotation.set(0, obj.rotation.y, 0);
  obj.scale.set(1, 1, 1);
  setGhost(obj, true);
  setBaseY(obj, 0.62 + (slot.lift || 0));
  spawnBurst(new THREE.Vector3(obj.position.x, 1.3, obj.position.z), '👻', 0.95, { rise: 0.8, dur: 0.9, grow: 0.55 });
  if (round) S.refreshHUD(sm.root, { round });
}
function updateGhostMove(obj, dt) {
  const u = obj.userData;
  if (!u.ghost || !u.ghostTarget) return;
  const dx = u.ghostTarget.x - obj.position.x;
  const dz = u.ghostTarget.z - obj.position.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.06) {
    obj.position.x = u.ghostTarget.x;
    obj.position.z = u.ghostTarget.z;
    u.ghostTarget = null;
    return;
  }
  const sp = Math.min(d, 5.4 * dt);
  obj.position.x += (dx / d) * sp;
  obj.position.z += (dz / d) * sp;
}

// รีเซ็ตตัวละครกลับเป็นสถานะมีชีวิต (ก่อนเริ่มเกม / วางบนแท่นรางวัล)
function resetCharacterState(obj) {
  const u = obj.userData;
  u.dying = null; u.dyingLift = 0; u.ko = false;
  u.ghostTarget = null; u.ghostSlot = null; u.celebrate = false;
  u.throwT = 0; u.hitT = 0; u.shakeT = 0; u.landT = 0;
  u.hop.y = 0; u.hop.vy = 0;
  if (u.ghost) setGhost(obj, false);
  obj.visible = true;
  obj.scale.set(1, 1, 1);
  obj.rotation.set(0, obj.rotation.y, 0);
  setBaseY(obj, 0.02);
}

// ── แท่นรับรางวัลตอนจบเกม: 3D podium + กล้องโฟกัสฝั่งซ้าย (ตารางอยู่ฝั่งขวา) ──
function applyPodiumCamera(info) {
  if (!info) return;
  const m = stageMetrics();
  const aspect = Math.max(0.4, m.aspect);
  const narrow = m.mobile;
  const cx = info.centerX || 0;
  const isTeam = info.mode === 'team';
  const isBossLose = info.mode === 'bossLose';        // Fight Boss: บอสชนะ → โชว์บอสตัวใหญ่กลางจอ
  const camY = isBossLose ? 10.5 : (isTeam ? 9.6 : 6.6);
  const camZ = isBossLose ? 19.5 : (isTeam ? 12.6 : 15.0);
  const ty = narrow ? 0.5 : (isBossLose ? 2.4 : (isTeam ? 2.3 : 2.0));
  const lookZ = isBossLose ? -5.2 : 0;
  const dist = Math.hypot(camY - ty, camZ - lookZ);
  perspCam.fov = 40;
  const naturalHalfW = dist * Math.tan((perspCam.fov * Math.PI / 180) / 2) * aspect;
  const zone = 0.9;                            // ใช้พื้นที่เวทีฝั่งซ้ายเกือบเต็ม
  const H = isBossLose ? 9.0 : Math.max(4.6, (info.width / (zone * 2)) * 1.06);
  const zoom = Math.max(0.4, Math.min(1.8, naturalHalfW / H));
  perspCam.position.set(cx, camY, camZ);
  perspCam.zoom = zoom;
  perspCam.updateProjectionMatrix();
  perspCam.lookAt(cx, ty, lookZ);
  controlsP.target.set(cx, ty, lookZ);
}

function placeCharOnPodium(obj, slot, cheer) {
  if (!obj || !slot) return;
  resetCharacterState(obj);
  obj.userData.celebrate = !!cheer;
  obj.position.set(slot.x, slot.y, slot.z);
  setBaseY(obj, slot.y);
  obj.visible = true;
}

function setupResultsScene(data) {
  if (!round) return;
  const results = data.results || [];
  const isTeam = round.kind === 'attack' && round.teams && round.teamsOut && round.teamWin;
  for (const [, obj] of playerObjs) { obj.visible = false; obj.userData.celebrate = false; }
  let info;
  if (isTeam) {
    const win = round.teamsOut[0];
    const lose = round.teamsOut[1];
    const cleanName = (nm) => String(nm || '').replace(/^[^\p{L}\p{N}]+/u, '') || 'TEAM';
    const tiers = [{
      key: 'win', label: cleanName(win.name), color: win.color,
      count: Math.max(1, win.ids.length), height: 1.72, z: -2.25, sub: '🏆 WINNERS',
    }];
    if (lose) tiers.push({
      key: 'lose', label: cleanName(lose.name), color: lose.color,
      count: Math.max(1, lose.ids.length), height: 0.62, z: 1.75, sub: 'RUNNERS-UP',
    });
    info = layoutResultPodium(resultPodium, { mode: 'team', tiers });
    for (const t of round.teamsOut) {
      const key = (lose && t.name === lose.name) ? 'lose' : 'win';
      const slots = info.slots[key];
      if (!slots) continue;
      t.ids.forEach((id, i) => {
        const obj = playerObjs.get(id);
        if (obj && slots[i]) placeCharOnPodium(obj, slots[i], key === 'win');
      });
    }
  } else {
    info = layoutResultPodium(resultPodium, { mode: 'solo' });
    results.slice(0, 3).forEach((r, i) => {
      const obj = playerObjs.get(r.id);
      if (obj && info.slots[i]) placeCharOnPodium(obj, info.slots[i], i === 0);
    });
  }
  resultPodium.visible = true;
  if (arenaCup) arenaCup.visible = false;
  lastPodiumInfo = info;
  arenaCamMode = 'results';
  controlsP.enabled = false;
  camera = perspCam;
  controls = controlsP;
  applyPodiumCamera(info);
}

function handleAttackEvent(ev, data) {
  if (ev === 'attack') {
    data.to.forEach(tid => {
      const from = playerObjs.get(data.from);
      const tgt = playerObjs.get(tid);
      if (from && tgt && !tgt.userData.ghost && tgt.visible) throwAtTarget(from, tgt, data.tier);
    });
    return;
  }
  if (ev === 'damage') {
    const tgt = playerObjs.get(data.id);
    if (data.fromId) {
      // การโจมตี: ตัวเป้าจะโดนตอน projectile วิ่งถึง
    } else if (tgt && !tgt.userData.ghost) {
      hitCharacter(tgt, 0.16);
    }
    if (data.id === 'you') {
      sfx.damage();
      // โดนโจมตี/เลือดลด → หน้าจอแฟลชแดง
      flashScreen(data.fromId ? '#ef4444' : '#f97316', data.fromId ? 0.36 : 0.2);
    }
    if (data.fromId === 'you') toast('💥 ' + playerName(data.id) + ' โดน -' + Math.round(data.dmg), 650);
    return;
  }
  if (ev === 'elim') {
    const tgt = playerObjs.get(data.id);
    if (tgt) koCharacter(tgt);
    if (data.id === 'you') {
      const root = sm.current === 'game' ? sm.root.firstChild : null;
      if (root && root._resetTypingInput) root._resetTypingInput();
      flashScreen('#ef4444', 0.55);
      toast('💀 HP หมด! กลายเป็นวิญญาณ 👻', 1500);
    } else if (data.fromId === 'you') {
      toast('☠️ ' + playerName(data.id) + ' หมดพลัง!', 900);
    }
    return;
  }
  if (ev === 'heal') {
    if (data.id === 'you') {
      sfx.heal();
      flashScreen('#22c55e', 0.15);
      if (data.amount > 0) toast('💚 ฟื้น HP +' + Math.round(data.amount), 650);
    } else {
      const o = playerObjs.get(data.id);
      if (o) hopCharacter(o);
    }
    return;
  }
  if (ev === 'miss') {
    if (data.id === 'you') {
      const root = sm.current === 'game' ? sm.root.firstChild : null;
      if (root && root._resetTypingInput) root._resetTypingInput();
      flashScreen('#f97316', 0.22);
      if (data.locked) toast('⏰ ไม่ทัน! HP -' + data.hpLoss + ' • ล็อกระดับ 4–5', 1200);
      else toast('⏰ ไม่ทัน! โดนลงโทษ', 800);
    }
    return;
  }
  if (ev === 'unlock') {
    if (data.id === 'you') toast('🔓 ปลดล็อกระดับ 4–5 แล้ว!', 800);
    return;
  }
  if (ev === 'wrong') {
    if (data.id === 'you') flashScreen('#f97316', 0.1);
    return;
  }
  if (ev === 'word') {
    const o = playerObjs.get(data.id);
    if (o) {
      // คะแนนลอยเหนือหัว (+N): โหมดพิมพ์เร็วใช้ผลต่างคะแนนจริง, โหมดอื่นประมาณตามระดับคำ
      let pts = 10;
      if (typeof data.score === 'number') {
        const prev = o.userData.lastWordScore;
        pts = Math.max(1, data.score - (typeof prev === 'number' ? prev : data.score - String(data.word || '').length * 2));
        o.userData.lastWordScore = data.score;
      } else if (data.tier) {
        pts = { easy: 10, medium: 15, hard: 20, elite: 25, boss: 30 }[data.tier] || 10;
      }
      spawnScoreFloat(new THREE.Vector3(o.position.x + 0.72, o.position.y + 3.15, o.position.z), '+' + pts);
      if (data.id !== 'you') {
        hopCharacter(o);
        spawnBurst(new THREE.Vector3(o.position.x, o.position.y + 1.25, o.position.z), '💦', 0.8, { rise: 0.7, dur: 0.55, grow: 0.5 });
      }
    }
    return;
  }
  if (ev === 'char' && data.ok) {
    const o = playerObjs.get(data.id);
    if (o) {
      // วงแหวนฟองคลื่นขาวกระจายรอบฐานทุก 3 ตัวอักษร
      o.userData.charsSinceFx = (o.userData.charsSinceFx || 0) + 1;
      if (o.userData.charsSinceFx % 3 === 0) {
        const mx = new THREE.Mesh(
          new THREE.TorusGeometry(0.55, 0.07, 8, 30),
          new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false })
        );
        mx.rotation.x = Math.PI / 2;
        mx.position.set(o.position.x, 0.14, o.position.z);
        charHolder.add(mx);
        activeFx.push({ sprite: mx, ring: true, t: 0, dur: 0.55, rise: 0.4, grow: 1.05, startScale: 1 });
      }
    }
    return;
  }
  if (ev === 'done') {
    for (const [, pillar] of pillarFx.pillars) pillar.userData.h = 0;   // เริ่มเกมใหม่ → แท่นคืนพื้น
    for (const [, o] of playerObjs) o.userData.lastWordScore = 0;
    // ออนไลน์โหมดพิมพ์เร็วปกติ (หลายคน): ส่งผลของเราให้ server แล้วรอผลรวมจาก server
    if (round && round._net === 'normal-multi') {
      netLocalResults = data && data.results ? data.results : null;
      if (!me.spectator && round.stats && round.stats.you) {
        const mine = (data && data.results || []).find((x) => x.id === 'you') || {};
        if (net) net.send({ t: 'result', score: mine.score || 0, words: mine.words || 0, wpm: mine.wpm || 0, acc: mine.acc || 0 });
      }
      clearTimeout(netResultFallback);
      netResultFallback = setTimeout(() => {
        // server ไม่ตอบ (หลุด?) → โชว์ผลเท่าที่มีในเครื่อง
        if (phase === 'game' && gameState !== 'done' && netLocalResults) onRoundDone({ results: netLocalResults });
      }, 2600);
      return;
    }
    onRoundDone(data);
    return;
  }
}

// ══ Fight Boss: events → 3D/UI effects ══
const BOSS_HIT_EMOJI = { type: '⌨️', quiz: '❓', math: '🧮', sequence: '🎮', collect: '🧺' };
function handleBossEvent(ev, data) {
  if (ev === 'bossHit') {
    bossFx.hitT = 0.32;
    const from = playerObjs.get(data.id);
    if (from) throwToBoss(from, BOSS_HIT_EMOJI[data.type] || '💥');
    spawnBurst(new THREE.Vector3(BOSS_POS.x + (Math.random() - 0.5) * 2.4, BOSS_POS.y + 1.2, BOSS_POS.z + 2.3), '💥', 1.15, { rise: 1.0, dur: 0.6, grow: 0.9 });
    if (data.id === 'you') { flashScreen('#fde047', 0.16); toast('💥 ' + data.label + ' สำเร็จ! บอส −' + data.dmg, 800); }
    return;
  }
  if (ev === 'mFail') {
    if (data.id === 'you') {
      flashScreen('#f97316', 0.26);
      toast('❌ ' + (data.reason === 'timeout' ? 'หมดเวลา!' : 'ทำผิด!') + ' รอภารกิจใหม่ 10 วิ', 1300);
    } else {
      const o = playerObjs.get(data.id);
      if (o) { o.userData.shakeT = 0.22; o.userData.shakeStr = 0.1; }
    }
    return;
  }
  if (ev === 'bossTelegraph') {
    // ไม่เด้ง toast กลางจอ (จะบังฉากหลบฝั่งซ้าย) — ใช้กล่องเตือนในแผงซ้าย + เงื้อตัวของบอสแทน
    bossFx.windT = 0.55;
    return;
  }
  if (ev === 'bossFiring') {
    bossFx.windT = 0; bossFx.lungeT = 0.45; bossFx.hitT = 0.12;
    return;
  }
  if (ev === 'bossAttack') {
    bossFx.windT = 0; bossFx.hitT = 0.2;
    const hitIco = data.type === 'wave' ? '💦' : '💥';
    if (data.dodgedIds) for (const id of data.dodgedIds) {
      const o = playerObjs.get(id);
      if (o) { hopCharacter(o); spawnBurst(new THREE.Vector3(o.position.x, 2.4, o.position.z), '💨', 0.9, { rise: 0.9, dur: 0.55, grow: 0.6 }); }
    }
    if (data.hitIds) for (const id of data.hitIds) {
      const o = playerObjs.get(id);
      if (o) {
        o.userData.hitT = 0.3; o.userData.shakeT = 0.26; o.userData.shakeStr = 0.2;
        spawnBurst(new THREE.Vector3(o.position.x, 2.3, o.position.z), hitIco, 0.95, { rise: 0.8, dur: 0.55, grow: 0.8 });
      }
    }
    if (round && round.isLeft && round.isLeft('you') && !me.spectator && data.hitIds) {
      // ผลลัพธ์แสดงในกล่องเตือน + ตัวละคร/เอฟเฟกต์อยู่แล้ว (ไม่บังฉากกลางจอ)
      if (data.hitIds.includes('you')) flashScreen('#ef4444', 0.4);
      else flashScreen('#22c55e', 0.16);
    }
    return;
  }
  if (ev === 'done') { onBossDone(data); return; }
}

function onBossDone(data) {
  if (gameState === 'done' && round && round.results === data.results) return;
  gameState = 'done';
  eatKeys(); resetJoy();
  if (bossWave) bossWave.visible = false;
  if (bossMarks) bossMarks.visible = false;
  round.results = data.results;
  round.winner = data.winner;
  const you = data.results.find(r => r.id === 'you');
  if (data.winner === 'win') {
    if (!me.spectator) toast(you && you.rank === 1 ? '🏆 MVP! ปราบบอสสำเร็จ!' : '🏆 ปราบบอสสำเร็จ!', 1900);
    spawnConfetti();
  } else {
    toast('💀 บอสเป็นฝ่ายชนะ! สู้ใหม่รอบหน้า', 1900);
  }
  setupBossResultsScene(data);
  drawGame();
}

function setupBossResultsScene(data) {
  for (const [, obj] of playerObjs) { obj.visible = false; obj.userData.celebrate = false; }
  const results = data.results || [];
  let info;
  if (data.winner === 'win') {
    info = layoutResultPodium(resultPodium, { mode: 'solo' });
    results.slice(0, 3).forEach((r, i) => {
      const obj = playerObjs.get(r.id);
      if (obj && info.slots[i]) placeCharOnPodium(obj, info.slots[i], i === 0);
    });
    if (arenaDeck) arenaDeck.visible = true;   // ผลรางวัล: คืนดาดฟ้าให้โพเดียมตั้งได้
    resultPodium.visible = true;
    bossFx.dieT = 1.25; bossFx.celebrate = false;
  } else {
    info = { mode: 'bossLose', width: 15, centerX: 0 };
    resultPodium.visible = false;
    bossFx.celebrate = true; bossFx.dieT = 0;
  }
  if (arenaCup) arenaCup.visible = false;
  if (bossObj) bossObj.visible = true;
  lastPodiumInfo = info;
  arenaCamMode = 'results';
  controlsP.enabled = false;
  camera = perspCam;
  controls = controlsP;
  applyPodiumCamera(info);
}

function onRoundDone(data) {
  if (gameState === 'done' && round && round.results === data.results) return;
  gameState = 'done';
  round.results = data.results;
  audio.play('results');
  if (data.teams) { round.teamsOut = data.teams; round.teamWin = data.teamWin; }
  if (round.kind === 'attack' && data.teamWin) {
    const myTeam = round.teams && round.teams.find(t => t.ids.includes('you'));
    const won = !!(myTeam && myTeam.name === data.teamWin.name);
    if (!me.spectator) toast(won ? '🏆 ทีมคุณชนะเลิศ!' : '💪 ทีมคุณแพ้ — สู้ใหม่รอบหน้า!', 1900);
  } else if (round.kind === 'attack') {
    if (!me.spectator) {
      const you = data.results.find(r => r.id === 'you');
      if (you && you.rank === 1) toast('🏆 ผู้รอดคนสุดท้าย!', 1800);
      else if (you && you.rank <= 3) toast('🥳 ติด TOP 3!', 1400);
      else toast('จบรอบ! ดูตารางผล 👀', 1400);
    } else toast('👀 จบรอบ! (คุณเป็น spectator)', 1400);
  } else if (!me.spectator) {
    const you = data.results.find(r => r.id === 'you');
    if (you && you.rank === 1) toast('🏆 ชนะเลิศ!', 1700);
    else if (you && you.rank <= 3) toast('🥳 ติด TOP 3!', 1400);
    else toast('จบรอบ! ดูตารางผล 👀', 1400);
  } else toast('👀 จบรอบ! (คุณเป็น spectator)', 1400);
  setupResultsScene(data);
  spawnConfetti();
  drawGame();
}

// ── โยนของใส่เป้า (projectile วิ่งเป็นเส้นโค้ง + ตัวโจมตีเอนตัวขว้าง + ตัวเป้าโดนกระแทก) ──
function throwAtTarget(fromObj, toObj, tierId) {
  const tier = WORD_TIERS.find(t => t.id === tierId) || WORD_TIERS[2];
  const sprite = makeEmojiSprite(tier.icon, { size: 128 });
  sprite.scale.set(1.15, 1.15, 1);
  const from = fromObj.position.clone(); from.y += 2.3;
  const to = toObj.position.clone(); to.y += 1.45;
  sprite.position.copy(from);
  charHolder.add(sprite);
  activeProjectiles.push({
    sprite, toObj, from, to, t: 0,
    dur: 0.4 + Math.random() * 0.1,
    arc: 1.2 + Math.random() * 0.6,
  });
  fromObj.userData.throwT = 0.34;      // ท่าขว้าง: เอนตัว + กระโดด
  hopCharacter(fromObj);
}

// โยนของใส่บอส (visual only — ดาเมจคิดในเกมแล้ว)
function throwToBoss(fromObj, emoji = '💥') {
  const sprite = makeEmojiSprite(emoji, { size: 128 });
  sprite.scale.set(1.05, 1.05, 1);
  const from = fromObj.position.clone(); from.y += 2.3;
  const to = new THREE.Vector3(BOSS_POS.x + (Math.random() - 0.5) * 1.8, BOSS_POS.y + 0.5, BOSS_POS.z + 2.0);
  sprite.position.copy(from);
  charHolder.add(sprite);
  activeProjectiles.push({ sprite, toObj: null, from, to, t: 0, dur: 0.36 + Math.random() * 0.08, arc: 1.0 + Math.random() * 0.5 });
  fromObj.userData.throwT = 0.34;
  hopCharacter(fromObj);
}

function updateProjectiles(dt) {
  for (let i = activeProjectiles.length - 1; i >= 0; i--) {
    const pr = activeProjectiles[i];
    pr.t += dt / pr.dur;
    const k = Math.min(1, pr.t);
    const e = k * k * (3 - 2 * k);
    pr.sprite.position.x = pr.from.x + (pr.to.x - pr.from.x) * e;
    pr.sprite.position.z = pr.from.z + (pr.to.z - pr.from.z) * e;
    pr.sprite.position.y = pr.from.y + (pr.to.y - pr.from.y) * e + Math.sin(k * Math.PI) * pr.arc;
    const sc = 1.15 + Math.sin(k * Math.PI) * 0.5;
    pr.sprite.scale.set(sc, sc, 1);
    if (k >= 1) {
      charHolder.remove(pr.sprite);
      if (pr.sprite.material) pr.sprite.material.dispose();
      activeProjectiles.splice(i, 1);
      if (pr.toObj) hitCharacter(pr.toObj, 0.24);
    }
  }
}

// คอนเฟตตีตอนจบเกม: ใส่ในเลเยอร์ชั่วคราว (ห้ามส่ง document.body เข้าไป เพราะ confetti จะลบ element นั้นทิ้งตอนจบ)
function spawnConfetti(count = 140) {
  const layer = document.createElement('div');
  layer.className = 'fx-layer';
  document.body.appendChild(layer);
  confetti(layer, count);
}

function flashScreen(color, opacity = 0.35) {
  let fel = document.getElementById('damage-flash');
  if (!fel) {
    fel = document.createElement('div');
    fel.id = 'damage-flash';
    document.body.appendChild(fel);
  }
  fel.style.background = color;
  fel.style.opacity = String(opacity);
  clearTimeout(fel._t);
  fel._t = setTimeout(() => { fel.style.opacity = '0'; }, 120);
}

// ── เลือกระดับคำ (Attack / Team Attack) ──
function selectTier(tierId) {
  if (!WORD_TIERS.some(t => t.id === tierId)) return;
  selectedTier = tierId;
  lastTier = tierId;
  if (round && round.kind === 'attack' && round.state === 'playing') {
    const p = round.players.find(x => x.id === 'you');
    if (p && p.alive) round.pickWord('you', tierId);
  }
  const root = sm.current === 'game' ? sm.root.firstChild : null;
  if (root) {
    if (root._resetTypingInput) root._resetTypingInput();
    const inp = root.querySelector('.typing-input');
    if (inp) inp.focus();
  }
  updateTierChipsUI();
}

function updateTierChipsUI() {
  const root = sm.current === 'game' ? sm.root.firstChild : null;
  if (!root) return;
  root.querySelectorAll('.tier-card').forEach((b) => b.classList.toggle('sel', b.dataset.tier === selectedTier));
}

// ── จัดตำแหน่งตัวละครบนเวทีแนวตั้ง: team = คอลัมน์ซ้ายแดง/ขวาน้ำเงิน, FFA = ครึ่งวงกลมสองแถวสับหว่าง (เกมโชว์) ──
function arenaPositions(readyPlayers, variant, teams) {
  const map = {};
  const spreadZ = (i, n) => n <= 1 ? 0 : (i - (n - 1) / 2) * Math.min(3.3, (2 * 6.5) / (n - 1));
  if (variant === 'team' && teams) {
    const place = (list, side) => {
      list.forEach((p, i) => { map[p.id] = { x: side * 2.15, z: spreadZ(i, list.length) }; });
    };
    place(readyPlayers.filter(p => teams[0].ids.includes(p.id)), -1);
    place(readyPlayers.filter(p => teams[1].ids.includes(p.id)), 1);
  } else if (readyPlayers.length > 6) {
    // U-shape สองแถวสับหว่าง: แถวหน้า 6 ช่องกลาง, แถวหลัง 6 ช่องกว้างขึ้น — กล้องเห็นทุกคน
    readyPlayers.forEach((p, i) => {
      if (i < 6) {
        const xs = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5];
        map[p.id] = { x: xs[i % 6], z: 1.8 };
      } else {
        const j = i - 6;
        const xs = [-2.8, -1.7, -0.6, 0.6, 1.7, 2.8];
        map[p.id] = { x: xs[(j + 3) % 6], z: -1.6 - Math.floor(j / 6) * 0.2 };
      }
    });
  } else {
    const n = readyPlayers.length;
    const rows = Math.ceil(n / 2);
    readyPlayers.forEach((p, i) => {
      const row = Math.floor(i / 2), col = i % 2;
      map[p.id] = { x: col === 0 ? -2.6 : 2.6, z: spreadZ(row, rows) };
    });
  }
  return map;
}

// ── เเท่นไม้ยกสูงแต่ละช่อง (เกมโชว์แบบ Rising Pillars): คะแนนยิ่งเยอะแท่นยิ่งสูง ──
// ── แท่นไม้ยกสูงรายคน (Rising Tiki Pillars): แท่นไม้กระดาน + ขอบทอง + ฐานไม้เข้ม — สูงตามคะแนน ──
const pillarFx = { pillars: new Map(), mats: null };
const PILLAR_W = 2.3, PILLAR_CAP = 0.14;
function ensurePillarMats() {
  if (pillarFx.mats) return pillarFx.mats;
  const tex = plankTexture();
  tex.repeat.set(1, 1);
  pillarFx.mats = {
    body: new THREE.MeshStandardMaterial({ color: '#e3bd8a', roughness: 0.65, map: tex }),
    cap: new THREE.MeshStandardMaterial({ color: '#ffd257', roughness: 0.35, metalness: 0.25, emissive: '#ffb01f', emissiveIntensity: 0.35 }),
    skirt: new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.8 }),
    band: new THREE.MeshStandardMaterial({ color: '#f7e0b0', roughness: 0.7, emissive: '#ffcf7a', emissiveIntensity: 0.12 }),
  };
  return pillarFx.mats;
}
function ensureArenaPillars() {
  const mats = ensurePillarMats();
  for (const [id, obj] of playerObjs) {
    if (!pillarFx.pillars.has(id)) {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(PILLAR_W, 1, PILLAR_W), mats.body);
      body.castShadow = true; body.receiveShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(PILLAR_W + 0.14, PILLAR_CAP, PILLAR_W + 0.14), mats.cap);
      cap.castShadow = true;
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(PILLAR_W + 0.2, 0.2, PILLAR_W + 0.2), mats.skirt);
      skirt.receiveShadow = true;
      const band = new THREE.Mesh(new THREE.BoxGeometry(PILLAR_W + 0.04, 0.09, PILLAR_W + 0.04), mats.band);
      grp.add(body, cap, skirt, band);
      grp.userData = { h: 0, body, cap, skirt, band };
      grp.position.set(obj.position.x, 0, obj.position.z);
      grp.visible = false;
      arena.add(grp);
      pillarFx.pillars.set(id, grp);
    }
  }
  // ล้างแท่นของผู้เล่นที่ออกจากห้อง
  for (const [id, pillar] of [...pillarFx.pillars]) {
    if (!playerObjs.has(id)) { arena.remove(pillar); pillarFx.pillars.delete(id); }
  }
}
function updateArenaPillars(dt) {
  if (!arena.visible || phase !== 'game' || !round) return;
  const boss = round.kind === 'boss';
  ensureArenaPillars();
  const playing = !boss && round.state === 'playing' && gameState !== 'done' && arenaCamMode !== 'results';
  for (const [id, pillar] of pillarFx.pillars) {
    const obj = playerObjs.get(id);
    const score = playing && obj && obj.visible && round.stats && round.stats[id] ? round.stats[id].score : 0;
    const target = boss ? 0 : (score > 0 ? 0.34 + Math.min(1.8, score * 0.05) : 0);
    const cur = pillar.userData.h || 0;
    const next = cur + (target - cur) * Math.min(1, dt * 7);
    pillar.userData.h = next;
    if (next < 0.04) {
      if (pillar.visible) pillar.visible = false;
      continue;
    }
    pillar.visible = true;
    if (playing && obj && obj.visible) pillar.position.set(obj.position.x, 0, obj.position.z);
    const u = pillar.userData;
    u.body.scale.y = next;
    u.body.position.y = next / 2;
    u.cap.position.y = next + PILLAR_CAP / 2;
    u.skirt.position.y = 0.1;
    u.band.position.y = Math.max(0.2, next * 0.58);
    if (playing && obj && obj.visible) {
      const y = 0.02 + next + PILLAR_CAP;
      obj.position.y = y;
      setBaseY(obj, y);
    }
  }
  // ซ่อนวงช่องยืน (medallion) ที่อยู่ใต้ตัวละคร/แท่นยก
  const pods = arena.userData.pods || [];
  for (const pod of pods) {
    if (arenaCamMode === 'results' || round.kind === 'boss') { if (pod.visible) pod.visible = false; continue; }
    let hide = false;
    for (const [, o] of playerObjs) {
      if (!o.visible || o.userData.ghost) continue;
      if (Math.hypot(o.position.x - pod.position.x, o.position.z - pod.position.z) < 1.62) { hide = true; break; }
    }
    if (!hide) {
      for (const [, p] of pillarFx.pillars) {
        if (p.visible && Math.hypot(p.position.x - pod.position.x, p.position.z - pod.position.z) < 1.9) { hide = true; break; }
      }
    }
    pod.visible = !hide;
  }
}

// ── อารมณ์เวที: Golden Hour + คลื่นเร็วใน 10 วิท้าย (Final Rush) ──
const arenaMood = { k: 0, applied: false };
const MOOD = {
  sun: new THREE.Color('#fff1cf'), sunHot: new THREE.Color('#ff9a45'),
  hemiSky: new THREE.Color('#dff4ff'), hemiSkyHot: new THREE.Color('#ffd39a'),
  hemiGround: new THREE.Color('#ffe3a8'), hemiGroundHot: new THREE.Color('#ffb27a'),
  amb: new THREE.Color('#fff6e6'), ambHot: new THREE.Color('#ffe0b0'),
  fog: new THREE.Color('#cfeeff'), fogHot: new THREE.Color('#ffd6a6'),
  waterEm: new THREE.Color('#000000'), waterEmHot: new THREE.Color('#ff9c4a'),
  sky: new THREE.Color('#ffffff'), skyHot: new THREE.Color('#ffe0b8'),
};
function applyArenaMood(k) {
  const e = k * k * (3 - 2 * k);
  sun.color.copy(MOOD.sun).lerp(MOOD.sunHot, e);
  sun.intensity = 3.0 + 0.45 * e;
  hemi.color.copy(MOOD.hemiSky).lerp(MOOD.hemiSkyHot, e);
  hemi.groundColor.copy(MOOD.hemiGround).lerp(MOOD.hemiGroundHot, e);
  ambient.color.copy(MOOD.amb).lerp(MOOD.ambHot, e);
  scene.fog.color.copy(MOOD.fog).lerp(MOOD.fogHot, e);
  renderer.toneMappingExposure = 1.14 - 0.05 * e;
  const w = arena.userData.water;
  if (w && w.mat) {
    w.mat.emissive.copy(MOOD.waterEm).lerp(MOOD.waterEmHot, e);
    w.mat.emissiveIntensity = 0.24 * e;
  }
  const back = arena.getObjectByName('arenaBackdrop');
  if (back && back.material) back.material.color.copy(MOOD.sky).lerp(MOOD.skyHot, e);
  arenaMood.applied = k > 0.002;
}
function updateArenaLife(t, dt) {
  if (!arena.visible || phase !== 'game' || arenaCamMode === 'results') {
    if (arenaMood.applied) { arenaMood.k = 0; applyArenaMood(0); }
    return;
  }
  const w = arena.userData.water;
  const isBossNow = !!(round && round.kind === 'boss');
  const bossShowdown = isBossNow && round.state === 'playing' && gameState !== 'done';
  const canRush = bossShowdown || (phase === 'game' && round && round.kind !== 'boss' && round.state === 'playing' && gameState !== 'done' && (round.duration || 0) >= 12 && round.timeLeft != null && round.timeLeft > 0 && round.timeLeft <= 10);
  arenaMood.k += ((canRush ? 1 : 0) - arenaMood.k) * Math.min(1, dt * (canRush ? 2.4 : 4.5));
  let k = arenaMood.k;
  if (Math.abs(k - (canRush ? 1 : 0)) < 0.001) { k = canRush ? 1 : 0; arenaMood.k = k; }
  applyArenaMood(k);
  if (w && w.tex) {
    w.tex.offset.y = (w.tex.offset.y + dt * (0.035 + k * 0.17)) % 1;
    w.tex.offset.x = Math.sin(t * (0.35 + k * 1.6)) * (0.025 + k * 0.035);
  }
  const foams = arena.userData.foams || [];
  for (const f of foams) {
    const u = f.userData;
    f.material.opacity = Math.max(0, u.baseOpacity + Math.sin(t * (1.5 + k * 5) + u.phase) * u.opAmp);
    f.position.x = u.baseX + Math.sin(t * (0.7 + k * 1.4) + u.phase) * 0.35;
  }
  // ต้นปาล์ม/ธงตุงตุง/โคมไฟ ในฉากขยับแบบเดียวกับ lobby
  animateLobbyLife(arena, t, dt);
}

// ── ตำแหน่งผู้เล่นโหมด Fight Boss: ฝั่งซ้ายโซนหลบสี่เหลี่ยมกว้าง (x ∈ [-4.85, 0.45], z ∈ [-6.85, -3.15]) / ฝั่งขวา x=+2.9 (โจมตี) ──
function bossPositions(readyPlayers, leftIds, rightIds) {
  const map = {};
  const XL = (BOSS_TUNE.leftZoneXMin + BOSS_TUNE.leftZoneXMax) / 2;
  const ZL = (BOSS_TUNE.leftZoneZMin + BOSS_TUNE.leftZoneZMax) / 2;
  const LW = BOSS_TUNE.leftZoneXMax - BOSS_TUNE.leftZoneXMin;
  const XR = 2.9, Z_CENTER = -3.75, Z_STEP = 1.5, Z_SPAN = 4.6;
  const spread = (i, n) => n <= 1 ? Z_CENTER : Z_CENTER + (i - (n - 1) / 2) * Math.min(Z_STEP, Z_SPAN / (n - 1));
  const left = readyPlayers.filter(p => leftIds.includes(p.id));
  const right = readyPlayers.filter(p => rightIds.includes(p.id));
  left.forEach((p, i) => {
    // กระจายตามแนวกว้าง (คอลัมน์ x) สลับ 2 แถวหน้า/หลัง — ใช้พื้นที่สี่เหลี่ยมผืนผ้าเต็มที่
    const n = left.length;
    const sp = n > 1 ? Math.min(1.25, (LW - 1.3) / (n - 1)) : 0;
    const x = XL + (i - (n - 1) / 2) * sp;
    const z = ZL + (n > 1 && (i % 2) ? 0.8 : (n > 1 ? -0.8 : 0.45));
    const c = { x: Math.max(BOSS_TUNE.leftZoneXMin + 0.5, Math.min(BOSS_TUNE.leftZoneXMax - 0.5, x)), z: Math.max(BOSS_TUNE.leftZoneZMin + 0.5, Math.min(BOSS_TUNE.leftZoneZMax - 0.5, z)) };
    map[p.id] = c;
  });
  right.forEach((p, i) => {
    const colX = right.length > 1 ? XR + ((i % 2) ? 0.52 : -0.52) : XR;
    map[p.id] = { x: colX, z: Math.max(-6.1, Math.min(-1.3, spread(i, right.length))) };
  });
  return map;
}

// ── เริ่มเกม ──
function beginGame(opts = {}) {
  if (phase !== 'lobby') return;
  hideModePanel();
  quietToHome();   // ปิดแผง/หน้าจอ capture ที่ค้างอยู่ (ถ้ามี)

  // แบ่ง ready / spectator
  const readyPlayers = players.filter((p) => p.ready);
  const specPlayers = players.filter((p) => !p.ready);
  if (readyPlayers.length === 0) readyPlayers.push(players[0]);
  const meReady = me.ready;
  me.spectator = !meReady;

  const md = modeDef();
  const variant = md.variant;                       // normal | attack | team
  const dur = variant === 'normal' ? ROUND.sec : settings.duration;
  const rule = variant === 'attack' ? 'hp' : (variant === 'team' ? settings.teamRule : 'hp');

  // ทีม (team mode): ใช้ทีมที่จัดใน lobby; ถ้ายังไม่มีหรือทีมว่าง → แบ่งอัตโนมัติ
  let teams = null;
  if (variant === 'team') {
    readyPlayers.forEach((p) => { if (p.team !== 'A' && p.team !== 'B') p.team = 'A'; });
    const a0 = readyPlayers.filter(p => p.team === 'A'), b0 = readyPlayers.filter(p => p.team === 'B');
    if (!a0.length || !b0.length || readyPlayers.length < 2) {
      readyPlayers.forEach((p, i) => { p.team = i % 2 === 0 ? 'A' : 'B'; });
    }
    teams = [
      { name: md.teamNames[0], color: '#ef4444', ids: readyPlayers.filter(p => p.team === 'A').map(p => p.id) },
      { name: md.teamNames[1], color: '#3b82f6', ids: readyPlayers.filter(p => p.team === 'B').map(p => p.id) },
    ];
  }

  // Fight Boss: แบ่งฝั่งซ้าย (ทีม A = หลบ) / ฝั่งขวา (ทีม B = โจมตี)
  let bossLeftIds = null, bossRightIds = null;
  if (variant === 'boss') {
    readyPlayers.forEach((p) => { if (p.team !== 'A' && p.team !== 'B') p.team = 'A'; });
    let a0 = readyPlayers.filter(p => p.team === 'A'), b0 = readyPlayers.filter(p => p.team === 'B');
    if (readyPlayers.length === 1) {
      readyPlayers[0].team = 'B';
      a0 = []; b0 = [readyPlayers[0]];
    } else if (!a0.length || !b0.length) {
      readyPlayers.forEach((p, i) => { p.team = i % 2 === 0 ? 'A' : 'B'; });
      a0 = readyPlayers.filter(p => p.team === 'A'); b0 = readyPlayers.filter(p => p.team === 'B');
    }
    bossLeftIds = a0.map(p => p.id);
    bossRightIds = b0.map(p => p.id);
  }

  // วางตัวละครบนเวที
  const posMap = variant === 'boss'
    ? bossPositions(readyPlayers, bossLeftIds, bossRightIds)
    : arenaPositions(readyPlayers, variant, teams);
  readyPlayers.forEach((p) => {
    const pos = posMap[p.id] || { x: 0, z: 0 };
    p.podPos = { x: pos.x, z: pos.z };
    const obj = playerObjs.get(p.id);
    if (obj) {
      obj.position.set(pos.x, 0.02, pos.z);
      setBaseY(obj, 0.02);
      obj.userData.ko = false;
      obj.rotation.z = 0; obj.rotation.x = 0;
    }
  });
  specPlayers.forEach((p, i) => {
    const obj = playerObjs.get(p.id);
    if (obj) {
      const side = i % 2 === 0 ? 1 : -1;
      const row = Math.floor(i / 2);
      obj.position.set(side * 6.35, 0.02, Math.max(-6.5, Math.min(6.5, -4.2 + row * 1.7)));
      setBaseY(obj, 0.02);
    }
  });
  // reset สถานะ KO / ท่าทาง / ป้ายสถานะลอบบี้ของทุกตัว
  for (const [, obj] of playerObjs) {
    obj.userData.ko = false; obj.rotation.z = 0; obj.rotation.x = 0;
    obj.userData.throwT = 0; obj.userData.hitT = 0; obj.userData.shakeT = 0;
    setReadyBadge(obj, false);
    setHostCountBadge(obj, null);
    setHostCrown(obj, false);
  }

  ghostCount = 0;
  for (const [, pillar] of pillarFx.pillars) pillar.userData.h = 0;
  clearFx();
  for (const [, obj] of playerObjs) resetCharacterState(obj);
  phase = 'game';
  eatKeys();
  booth.visible = false;
  lobbyWorld.visible = false;
  arena.visible = true;
  if (arenaDeck) arenaDeck.visible = variant !== 'boss';   // โหมดบอส: ตัดดาดฟ้าหลักออก เหลือกระดานไม้โซนหลบ + แท่นทีมโจมตี
  if (bossStage) bossStage.visible = variant === 'boss';
  if (bossWave) bossWave.visible = false;
  if (bossMarks) bossMarks.visible = false;
  if (bossObj) {
    bossObj.visible = variant === 'boss';
    bossObj.position.set(BOSS_POS.x, BOSS_POS.y, BOSS_POS.z);
    bossObj.rotation.set(0, 0, 0);
    bossObj.scale.set(1, 1, 1);
  }
  bossFx.hitT = 0; bossFx.windT = 0; bossFx.lungeT = 0; bossFx.dieT = 0; bossFx.celebrate = false;
  renderer.setScissorTest(false);
  cameraView('arena');

  selectedTier = lastTier || 'easy';
  // สร้าง round ผ่าน registry ของมินิเกม (src/minigames/registry.js) — เพิ่มมินิเกมใหม่ที่ registry + คลาส Round ของเกมนั้น
  const roster = readyPlayers.map((p) => ({
    id: p.id, name: p.name, isBot: p.isBot, wpm: p.wpm, acc: p.acc,
    emoji: p.emoji, color: p.color, faceTint: p.faceTint || '#ffffff',
    team: variant === 'boss'
      ? (bossLeftIds.includes(p.id) ? 'A' : 'B')
      : (teams ? (teams[0].ids.includes(p.id) ? 'A' : 'B') : null),
  }));
  round = createRound(variant, {
    words: WORDS, roundSec: ROUND.sec, duration: dur, rule, teams, initialTier: selectedTier,
    bossHp: Number(settings.bossHp) || 800, bossLeftIds, bossRightIds,
    players: roster,
    onEvent: variant === 'boss' ? (ev, data) => handleBossEvent(ev, data) : (ev, data) => handleAttackEvent(ev, data),
  });

  if (round) round._net = netMultiNormal ? 'normal-multi' : 'local-in-room';
  if (round && variant === 'boss') {
    for (const id of bossLeftIds) { const pp = posMap[id]; if (pp) round.updateLeftPos(id, pp.x, pp.z); }
  }
  if (opts.instant) {
    // หน้าจอ capture 4 วิทำหน้าที่นับถอยหลังให้แล้ว → เข้าเกมทันที
    gameState = 'playing';
    countdown = 0;
    round.start();
    sfx.start();
    audio.play('game');
    drawGame();
  } else {
    gameState = 'countdown';
    countdown = 3.2;
    drawGame();
  }
}

// ── game UI ──
function drawGame() {
  sm.show('game', () => S.gameScreen({
    players,
    cards: scoreCards(),
    round,
    state: gameState,
    countdown,
    me: meFromProfile(),
    spectators: players.filter((p) => !p.ready && p.id !== 'you'),
    selectedTier,
  }));
  applyViewport();
  if (round && round.kind === 'boss') {
    if (gameState === 'playing' && !me.spectator) S.bindBoss(sm.root.firstChild, round);
    else S.unbindBoss();
  } else if (gameState === 'playing' && !me.spectator && round) {
    S.bindTyping(sm.root.firstChild, round, () => { if (round && round.state === 'playing') S.refreshHUD(sm.root, { round }); });
  }
  if (gameState === 'done') {
    const again = sm.root.firstChild?.querySelector('[data-again]');
    if (again) again.addEventListener('click', () => {
      beginLobbyTransition(() => renderLobby(me.host, true));   // กลับ lobby ห้องเดิม (คงรหัสห้อง) + reset state
    });
  }
}

function scoreCards() {
  const cards = {};
  if (!round) return cards;
  if (round.kind === 'attack' && round.players) {
    for (const p of round.players) cards[p.id] = Math.round(p.hp);
    return cards;
  }
  if (!round.stats) return cards;
  for (const p of players) cards[p.id] = round.stats[p.id] ? round.stats[p.id].score : 0;
  return cards;
}

// ── พักสถานะล็อบบี้/เกมตอนออกหน้า (จุดเรียกเดียวกันทุกทาง) ──
function quietToHome() {
  hideAudioPanel();
  hideModePanel();
  closeControlsModal();
  cancelLobbyStart();
}

// ── resize ──
function onResize() {
  applyViewport();
  if (phase === 'lobby') syncLobbyMobileZoom();
  if (phase === 'customize' && !boothAnim && previewChar && document.querySelector('.screen.custom')) {
    applyBoothUserView();
    updateCustomizeAnchors();
  }
}
window.addEventListener('resize', onResize);
onResize();

// ── loop ──
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;

  if (boothAnim) updateBoothTween(dt);
  if (lobbyIntro.active) updateLobbyIntro(dt);
  if (homeIntro.active) updateHomeIntro(dt);
  updateLobbyPad();
  updateCtrlHint(dt);
  updateHomeAudioTools();
  updateFsButton();
  if (!boothAnim && (phase === 'home' || phase === 'join' || phase === 'customize')) {
    const kb = Math.min(1, dt * 12);
    boothView.pan += (boothView.panT - boothView.pan) * kb;
    boothView.tilt += (boothView.tiltT - boothView.tilt) * kb;
    applyBoothUserView();
  }
  if (booth.visible) animateLobbyLife(booth, t, dt);
  if (arena.visible) updateArenaPillars(dt);
  updateArenaLife(t, dt);

  if (phase === 'lobby') {
    // fly-in: กล้องเริ่มสูง/ไกล/กว้าง แล้วบินลงหาดเข้าสู่มุมไอโซเมตริก (ค้างไว้จนจบ intro)
    const flying = lobbyIntro.active && lobbyIntro.swapped;
    let ix = 0, iy = 0, iz = 0;
    if (flying) {
      const kf = easeInOutCubic(Math.min(1, lobbyIntro.ft / lobbyIntro.dur));
      const inv = 1 - kf;
      CAM.zoom = lobbyIntro.fz * (0.42 + 0.58 * kf);
      CAM.target.z = lobbyIntro.fzZ - 4.5 * inv;
      ix = -4 * inv; iy = 10 * inv; iz = 3 * inv;
    }
    if (!flying) followPlayer(dt);
    // กล้องเลื่อนซ้าย-ขวา (pan) + ก้มเงยเล็กน้อย (tilt รอบแกนนอน) — ไม่หัน/หมุนมุมกล้อง
    const kv = Math.min(1, dt * 10);
    lobbyView.pan += (lobbyView.panT - lobbyView.pan) * kv;
    lobbyView.tilt += (lobbyView.tiltT - lobbyView.tilt) * kv;
    const lct = Math.cos(lobbyView.tilt), lst = Math.sin(lobbyView.tilt);
    const loy = LOBBY_OY * lct - LOBBY_OZ * lst;
    const loz = LOBBY_OY * lst + LOBBY_OZ * lct;
    const lcamX = CAM.target.x + lobbyView.pan;
    perspCam.position.set(lcamX + ix, LOBBY_PIVOT_Y + loy + iy, CAM.target.z + loz + iz);
    perspCam.zoom = CAM.zoom;
    perspCam.fov = 38;
    perspCam.updateProjectionMatrix();
    perspCam.lookAt(lcamX + ix * 0.4, LOBBY_PIVOT_Y + iy * 0.18, CAM.target.z);
    // สิ่งมีชีวิตในฉาก: นกนางนวล ปลากระโดด ว่าว ต้นปาล์มไหว เรือโคลง
    if (lobbyWorld) {
      if (flying) {
        // neon power-up: แสงลาน READY วูบขึ้นแรงตอนกล้องบินลง แล้วค่อยจางกลับค่าปกติ
        const ke = Math.min(1, lobbyIntro.ft / lobbyIntro.dur);
        lobbyWorld.userData.readyEnergy = Math.sin(Math.PI * Math.min(1, ke * 1.06)) * 1.7;
      } else {
        let rc = 0;
        for (const p of players) if (p.ready) rc++;
        setReadyZoneEnergy(lobbyWorld, rc);
      }
      animateLobbyLife(lobbyWorld, t, dt);
    }
    // คลื่นทะเล + เมฆลอย + ใบไม้ไหว (มีมิติ)
    if (lobbyWorld) {
      lobbyWorld.traverse((o) => {
        if (o.userData && o.userData.isOcean && o.geometry) {
          const pos = o.geometry.attributes.position;
          if (pos) for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);   // local z: −60 (ไกล) .. +60 (ขอบฝั่ง)
            // fade คลื่นเป็น 0 ใกล้ขอบฝั่ง เพื่อต่อกับผืนน้ำตื้นอ่าวเสี้ยว (bay ribbon) แบบไร้รอยต่อ
            const fade = Math.max(0, Math.min(1, (50 - z) / 14));
            const y = (Math.sin(x * 0.55 + t * 1.5) * 0.22 + Math.cos(z * 0.8 + t * 2.0) * 0.16) * fade;
            pos.setY(i, y);
          }
          pos.needsUpdate = true;
          o.geometry.computeVertexNormals();
        }
        if (o.userData && o.userData.isCloud) {
          o.position.x += o.userData.drift * dt;
          if (o.position.x > 34) o.position.x = -34;
        }
        if (o.userData && o.userData.isFoam) {
          const u = o.userData, m = o.material;
          if (m) m.opacity = Math.max(0, (u.baseOpacity ?? 0.55) + Math.sin(t * 1.6 + (u.phase || 0)) * (u.opAmp ?? 0.1));
          if (u.sway) o.position.z = (u.baseZ || 0) + Math.sin(t * 1.1 + (u.phase || 0)) * u.sway;
        }
      });
    }
  } else if (arenaCamMode === 'results') {
    // โหมดแท่นรับรางวัล: ล็อกกล้อง perspective ที่ตั้งไว้ (controls ปิด)
    if (phase === 'game' && gameState === 'done' && lastPodiumInfo) applyPodiumCamera(lastPodiumInfo);
  } else {
    // ระหว่างแข่ง: กล้องสนามแนวตั้งคำนวณ zoom ให้พอดีเวที/วิญญาณตามขนาดพื้นที่เวที
    applyArenaCamera();
  }

  updateWalk(dt);
  updateLobbyStart();
  updateBoss(dt, t);

  // กล้อง perspective: ป้ายชื่อต้องเล็กลงกว่าตอน ortho ไม่งั้นบังกันมิด
  const ntBoost = phase === 'lobby' ? 0.7 : 0.78;
  for (const [id, obj] of playerObjs) {
    obj.userData.ntBoost = ntBoost;
    tickCharacter(obj, t, dt);
    if (obj.userData.shakeT > 0) {
      const st = obj.userData;
      st.shakeT = Math.max(0, (st.shakeT || 0) - dt);
      const s = Math.sin(performance.now() * 0.045) * (st.shakeStr || 0.12) * (st.shakeT / 0.24);
      obj.position.x += s;
      obj.position.z += Math.cos(performance.now() * 0.05) * s * 0.7;
    }
    // ท่าขว้างของ: เอนตัวไปข้างหน้า
    if (obj.userData.throwT > 0) {
      const st = obj.userData;
      st.throwT = Math.max(0, st.throwT - dt);
      const q = Math.sin((1 - st.throwT / 0.34) * Math.PI);
      obj.rotation.x = q * 0.45;
    } else {
      obj.rotation.x *= 0.78;
    }
    // KO: ล้มลงนอน (ถ้าไม่ได้อยู่ระหว่างแอนิเมชันกลายเป็นวิญญาณ)
    if (obj.userData.ko && obj.userData.dying == null) {
      const targetZ = 1.32 * (obj.userData.koDir || 1);
      obj.rotation.z += (targetZ - obj.rotation.z) * Math.min(1, dt * 7);
    }
    updateDying(obj, dt);
    updateGhostMove(obj, dt);
    if (phase === 'game' && !obj.userData.ghost && !obj.userData.celebrate) {
      obj.rotation.y = Math.atan2(camera.position.x - obj.position.x, camera.position.z - obj.position.z);
    }
  }
  updateFx(dt);

  if (previewChar) {
    const pv = previewChar.userData;
    if (!boothAnim && phase === 'customize') {
      if (previewYawAnim) {
        previewYawAnim.t += dt;
        const k = Math.min(1, previewYawAnim.t / previewYawAnim.dur);
        const e = 1 - Math.pow(1 - k, 3);
        previewChar.rotation.y = previewYawAnim.from + (previewYawAnim.to - previewYawAnim.from) * e;
        if (k >= 1) { previewChar.rotation.y = normalizeAngle(previewYawAnim.to); previewYawAnim = null; }
      } else if (previewYawTarget != null) {
        const d = previewYawTarget - previewChar.rotation.y;
        previewChar.rotation.y += d * Math.min(1, dt * 14);
        if (Math.abs(d) < 0.01) { previewChar.rotation.y = normalizeAngle(previewYawTarget); previewYawTarget = null; }
      }
    }
    if (pv.celebrate && phase !== 'customize') pv.celebrate = false;
    tickCharacter(previewChar, t, dt);
  }
  if (phase === 'customize' && !boothAnim) updateCustomizeAnchors();

  if (gameState === 'countdown') {
    countdown -= dt;
    const cdEl = document.querySelector('.countdown.big');
    const n = Math.ceil(countdown);
    if (cdEl) {
      const prevN = Number(cdEl.textContent) || 0;
      if (n !== prevN && n >= 1 && n <= 3) sfx.countdown(n);
      cdEl.textContent = String(n);
    }
    if (countdown <= 0) {
      gameState = 'playing';
      round.start();
      sfx.start();
      audio.play('game');
      if (!me.spectator) {
        const input = document.querySelector('.typing-input');
        if (input) input.focus();
      }
      drawGame();
    }
  }

  updateBossDodge(dt);
  if (round && round.state === 'playing') {
    round.tick(dt);
    if (round.kind === 'boss' && round.state === 'playing') round.checkHit();
    hudAccum += dt;
    if (hudAccum > 0.05) {
      hudAccum = 0;
      S.refreshHUD(sm.root, { round });
    }
    // ออนไลน์โหมดพิมพ์เร็วปกติ: ส่งคะแนนของเราให้ server เป็นระยะ (server กระจายให้ทุกคน)
    if (netMultiNormal && !me.spectator && net && net.live && round.kind === 'typing') {
      netScoreAccum += dt;
      if (netScoreAccum >= 0.25) {
        netScoreAccum = 0;
        net.send({ t: 'score', score: round.stats && round.stats.you ? round.stats.you.score : 0 });
      }
    }
  }

  // lobby HUD refresh เบาๆ (ทุก 0.2s — อัปเดตปุ่ม START/จำนวนพร้อม/สถานะหัวห้อง)
  if (phase === 'lobby') {
    hudAccum += dt;
    if (hudAccum > 0.2) {
      hudAccum = 0;
      if (sm.current === 'lobby' && !lobbyStart) S.refreshLobbyHud(sm.root.firstChild, lobbyHudArgs());
    }
  }

  updateProjectiles(dt);
  // Fight Boss (เดสก์ท็อป): แบ่งจอ 2 วิว ซ้าย/ขวาด้วย scissor — มือถือ/หน้าอื่นเรนเดอร์ปกติ
  if (phase === 'game' && round && round.kind === 'boss' && gameState !== 'done' && arenaCamMode !== 'results' && window.innerWidth > 820) {
    const w = window.innerWidth, h = window.innerHeight, half = Math.floor(w / 2);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, half, h);
    renderer.setScissor(0, 0, half, h);
    renderer.render(scene, bossCamL);
    renderer.setViewport(half, 0, w - half, h);
    renderer.setScissor(half, 0, w - half, h);
    renderer.render(scene, bossCamR);
    renderer.setScissorTest(false);
  } else {
    renderer.setScissorTest(false);
    const sz = renderer.getSize(new THREE.Vector2());
    renderer.setViewport(0, 0, sz.x, sz.y);
    renderer.clear();
    renderer.render(scene, camera);
  }
}
animate();

// debug hook
window.__gameDebug = {
  get phase() { return phase; },
  get camera() { return perspCam; },
  get players() { return players; },
  get round() { return round; },
  get me() { return me; },
  get playerObjs() { return playerObjs; },
  get room() { return roomCode; },
  get profile() { return { ...profile }; },
  get previewShellColor() {
    if (!previewChar || !previewChar.userData.faceShell) return null;
    return previewChar.userData.faceShell.material.color.getStyle();
  },
  get previewX() { return previewChar ? previewChar.position.x : null; },
  get boothAnim() { return !!boothAnim; },
  seekGeo: (t, dir) => { ensureGeo(); renderGeo(t, dir); return GEO.total; },
  get ctrlHint() { return { active: ctrlHint.active, t: +ctrlHint.t.toFixed(2), on: !!(ctrlHintEl && ctrlHintEl.classList.contains('on')), show: !!(ctrlHintEl && ctrlHintEl.classList.contains('show')) }; },
  introState: () => ({ active: lobbyIntro.active, swapped: lobbyIntro.swapped, t: +lobbyIntro.t.toFixed(2), ft: +lobbyIntro.ft.toFixed(2), zoom: +CAM.zoom.toFixed(3), camY: +perspCam.position.y.toFixed(2), geo: geoEl ? geoEl.className : '', bodyCls: document.body.className }),
  homeState: () => ({ active: homeIntro.active, swapped: homeIntro.swapped, revealed: homeIntro.revealed, t: +homeIntro.t.toFixed(2), phase, geo: geoEl ? geoEl.className : 'none', home: !!document.querySelector('.home-panel') }),
  get lobbyView() { return { pan: +lobbyView.pan.toFixed(3), panT: +lobbyView.panT.toFixed(3), tilt: +lobbyView.tilt.toFixed(3), tiltT: +lobbyView.tiltT.toFixed(3), cam: perspCam.position.toArray().map(n => +n.toFixed(2)) }; },
  get boothView() { return { pan: +boothView.pan.toFixed(3), panT: +boothView.panT.toFixed(3), tilt: +boothView.tilt.toFixed(3), tiltT: +boothView.tiltT.toFixed(3), zoomMul: +boothView.zoomMul.toFixed(3) }; },
  get previewTransform() { return previewChar ? { x: +previewChar.position.x.toFixed(3), ry: +previewChar.rotation.y.toFixed(3), celebrate: !!previewChar.userData.celebrate } : null; },
  get camPose() { return { pos: orthoCam.position.toArray().map(n => +n.toFixed(2)), target: controlsO.target.toArray().map(n => +n.toFixed(2)), zoom: +orthoCam.zoom.toFixed(3), camera: camera === orthoCam ? 'ortho' : 'persp' }; },
  get previewChar() { return previewChar; },
  get previewName() { return previewChar ? previewChar.userData.profile.name : null; },
  get camTarget() { return { x: CAM.target.x, z: CAM.target.z }; },
  get camZoom() { return CAM.zoom; },
  setPhase: (p) => { phase = p; },
  // debug/test: เพิ่มผู้เล่นปลอมผ่านเส้นทางเดียวกับผู้เล่นจริง (upsertPlayer) เพื่อตรวจเลย์เอาต์ 12 คน
  spawnFake: (n = 11) => {
    for (let i = 0; i < n; i++) {
      const id = 'fb' + (players.length + i);
      players.push({ id, pid: null, name: 'Bot' + (i + 1), emoji: '🐱', color: '#ff8fae', faceTint: '#ffffff', host: false, ready: true, team: 'A', isBot: false, pos: { x: 0, z: 2 }, tx: 0, tz: 0, trot: 0 });
      upsertPlayer(players[players.length - 1], { x: 0, y: 0.02, z: 2 });
    }
    if (sm.current === 'lobby') S.refreshLobbyHud(sm.root.firstChild, lobbyHudArgs());
    return players.length;
  },
  get settings() { return { ...settings }; },
  get selectedTier() { return selectedTier; },
  selectTier: (id) => selectTier(id),
  setMode: (id, patch = {}) => { settings.modeId = id; Object.assign(settings, patch); refreshModePanels(); },
  get modePanelOpen() { return !!document.getElementById('mode-panel'); },
  forceStart: () => beginGame({ instant: true }),
  start: () => requestStart(),
  get lobbyStart() { return lobbyStart ? { remain: Math.round(lobbyStart.startAt - Date.now()) } : null; },
  get startState() { return lobbyStartState(); },
  setReady: (v) => { const mp = players[0]; if (!mp) return; mp.ready = !!v; me.ready = !!v; drawLobbyHud(); },
  toggleModePanel: () => toggleModePanel(),
  redrawLobby: () => { drawLobbyHud(); return true; },
  setInfoTab: (t) => { const h = sm.root.firstChild; if (h && h._setInfoTab) h._setInfoTab(t); },
  finish: () => {
    if (!round) return;
    if (round.kind === 'boss') { if (round.state === 'playing') round.finish('win'); return; }
    if (round.state === 'playing') round.timeLeft = 0;
  },
  bossLose: () => { if (round && round.kind === 'boss' && round.state === 'playing') round.finish('lose'); },
  bossSetHp: (n) => { if (round && round.kind === 'boss') round.bossHp = Math.max(1, n); },
  get bossSnap() {
    if (!round || round.kind !== 'boss') return null;
    return { clock: +round.clock.toFixed(2), bossHp: round.bossHp, bossHpMax: round.bossHpMax, leftHp: Math.round(round.leftHp), leftHpMax: round.leftHpMax, atkState: round.atkState, atkPattern: round.atkPattern ? round.atkPattern.type : null, nextAtkIn: +round.nextAttackIn().toFixed(2), youSide: round.isLeft('you') ? 'left' : (round.isRight('you') ? 'right' : 'none'), youPos: round.leftPositions.get('you'), mission: round.missions.you ? JSON.parse(JSON.stringify(round.missions.you)) : null, cd: +round.cooldownLeft('you').toFixed(2), teamQuiz: round.teamQuiz ? { state: round.teamQuiz.state, answers: round.teamQuiz.answers.size } : null, stats: JSON.parse(JSON.stringify(round.stats)), winner: round.winner };
  },
  // ตำแหน่งบนจอ (พิกเซล) ของวัตถุ/ผู้เล่น - ใช้ดีบักกล้อง
  project: (idOrObj) => {
    const o = typeof idOrObj === 'string' ? playerObjs.get(idOrObj) : idOrObj;
    if (!o) return null;
    const v = new THREE.Vector3();
    o.getWorldPosition(v);
    v.y += 1.2;
    v.project(camera);
    return { x: Math.round((v.x * 0.5 + 0.5) * window.innerWidth), y: Math.round((-v.y * 0.5 + 0.5) * window.innerHeight), z: +v.z.toFixed(3), w: window.innerWidth, h: window.innerHeight };
  },
  get bossZoneSnap() {
    const zg = arena.getObjectByName('bossZone');
    const ag = arena.getObjectByName('bossAttackDeck');
    if (!zg) return null;
    const plank = zg.children.find(c => c.type === 'Mesh' && c.material && c.material.map);
    const aplank = ag ? ag.children.find(c => c.type === 'Mesh' && c.material && c.material.map) : null;
    return { visible: zg.visible, children: zg.children.length, plank: !!plank, plankMap: !!(plank && plank.material.map), plankSize: plank ? [plank.geometry.parameters.width, plank.geometry.parameters.height] : null, attackDeck: ag ? { visible: ag.visible, size: aplank ? [aplank.geometry.parameters.width, aplank.geometry.parameters.height] : null } : null, deckVisible: !!(arenaDeck && arenaDeck.visible), bossStage: !!(arena.getObjectByName('bossStage') && arena.getObjectByName('bossStage').visible) };
  },
  get camInfo() { return { pos: camera.position.toArray().map(n => +n.toFixed(2)), zoom: camera.zoom, fov: camera.isPerspectiveCamera ? camera.fov : null, aspect: +camera.aspect.toFixed(3), ctrlEnabled: controlsP.enabled }; },
  // ย้ายผู้เล่นไปจุด (เทสต์/มอด)
  tp: (x, z) => {
    const mp = players[0];
    if (!mp) return false;
    const c = clampLobby(x, z);
    mp.pos.x = c.x; mp.pos.z = c.z;
    const obj = playerObjs.get('you');
    if (obj) obj.position.set(c.x, 0.02, c.z);
    return true;
  },
};

renderHome();
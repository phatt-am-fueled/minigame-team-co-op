// ── โหมด Fight Boss — ฝั่งซ้าย bullet-hell (หลบเลเซอร์/ระเบิด/กระสุน) / ฝั่งขวาทำภารกิจลด HP บอส ──
import { WORDS_BY_TIER } from '../../shared/config/presets.js';
import { QUIZ_BANK } from './quizBank.js';
import { BOSS_POS, BOSS_ZONE } from '../../shared/game/world.js';

export const BOSS_TUNE = {
  missionLimit: 10,
  cooldown: 10,
  atkInterval: 5.5,
  laserDmg: 25,
  bombDmg: 40,
  bulletDmg: 15,
  waveDmg: 30,
  leftMoveSpeed: 5.6,
  // โซนหลบฝั่งซ้าย = สี่เหลี่ยมผืนผ้าแนวกว้าง 5.3 × 3.7 (world.js BOSS_ZONE — ใช้ร่วมกับแผ่นพื้นโซนในฉาก 3D)
  leftZoneXMin: BOSS_ZONE.x0,
  leftZoneXMax: BOSS_ZONE.x1,
  leftZoneZMin: BOSS_ZONE.z0,
  leftZoneZMax: BOSS_ZONE.z1,
  laserTelegraph: 0.85,
  laserDuration: 1.2,
  laserHitHalf: 0.45,
  bombTelegraph: 1.2,
  bombRadius: 1.3,
  bulletTelegraph: 0.85,
  bulletRadius: 0.95,
  bulletDuration: 0.35,
  // คลื่นยักษ์กว้างทั้งโซน กลิ้งจากหลังโซน (–8.0) เลยขอบหน้า (–2.0) — ต้องกระโดดข้ามเท่านั้น
  waveMarginX: 0.65,
  waveTelegraph: 1.2,
  waveSpeed: 6.8,
  waveZ0: -8.0,
  waveZ1: -2.0,
  waveHitDepth: 0.5,
  waveClearHeight: 0.6,
  leftBase: 100,
  leftPer: 80,
  firstAttackAt: 4.8,
};

export const MISSION_LABEL = { type: 'พิมพ์เร็ว', quiz: 'ตอบคำถาม', math: 'คิดเลขเร็ว', sequence: 'กดปุ่มตามลำดับ', collect: 'เดินเก็บของ' };
export const MISSION_ICON = { type: '⌨️', quiz: '❓', math: '🧮', sequence: '🎮', collect: '🧺' };
const MISSION_BASE_DMG = { type: 26, quiz: 34, math: 24, sequence: 28, collect: 32 };
const MISSION_WEIGHTS = [['type', 0.24], ['quiz', 0.24], ['collect', 0.2], ['math', 0.16], ['sequence', 0.16]];
export const SEQ_DIRS = ['up', 'down', 'left', 'right'];
const COLLECT_ICONS = ['⭐', '🍎', '🍋', '💎', '🍒'];

function shuffleArr(a) { const arr = a.slice(); for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

const ZONE_CX = (BOSS_TUNE.leftZoneXMin + BOSS_TUNE.leftZoneXMax) / 2;
const ZONE_CZ = (BOSS_TUNE.leftZoneZMin + BOSS_TUNE.leftZoneZMax) / 2;
function clampZone(x, z, pad = 0) {
  return {
    x: Math.max(BOSS_TUNE.leftZoneXMin + pad, Math.min(BOSS_TUNE.leftZoneXMax - pad, x)),
    z: Math.max(BOSS_TUNE.leftZoneZMin + pad, Math.min(BOSS_TUNE.leftZoneZMax - pad, z)),
  };
}
function pickNearPlayerX(positions) {
  const pts = [...positions.values()];
  if (!pts.length) return clampZone(ZONE_CX + (Math.random() - 0.5) * 1.6, ZONE_CZ, 0.25).x;
  const p = pts[Math.floor(Math.random() * pts.length)];
  return clampZone(p.x + (Math.random() - 0.5) * 0.8, p.z, 0.25).x;
}
function pickNearPlayerZ(positions) {
  const pts = [...positions.values()];
  if (!pts.length) return clampZone(ZONE_CX, BOSS_TUNE.leftZoneZMin + 0.4 + Math.random() * (BOSS_TUNE.leftZoneZMax - BOSS_TUNE.leftZoneZMin - 0.8), 0).z;
  const p = pts[Math.floor(Math.random() * pts.length)];
  return clampZone(p.x, p.z + (Math.random() - 0.5) * 0.8, 0.25).z;
}
function randomNearPlayer(positions) {
  const pts = [...positions.values()];
  if (!pts.length) return clampZone(ZONE_CX + (Math.random() - 0.5) * 1.6, ZONE_CZ + (Math.random() - 0.5) * 1.4, 0.4);
  const pick = pts[Math.floor(Math.random() * pts.length)];
  return clampZone(pick.x + (Math.random() - 0.5) * 1.2, pick.z + (Math.random() - 0.5) * 1.2, 0.4);
}

export class BossRound {
  constructor({ bossHp = 800, players, leftIds = [], rightIds = [], quizBank = QUIZ_BANK, quiz = true, onEvent }) {
    this.kind = 'boss';
    this.onEvent = onEvent || (() => {});
    this.bossHpMax = Math.max(100, Math.round(bossHp));
    this.bossHp = this.bossHpMax;
    this.players = players.map(p => ({ ...p }));
    const ids = new Set(this.players.map(p => p.id));
    this.leftIds = leftIds.filter(id => ids.has(id));
    this.rightIds = rightIds.filter(id => ids.has(id));
    for (const p of this.players) if (!this.leftIds.includes(p.id) && !this.rightIds.includes(p.id)) this.rightIds.push(p.id);
    this.leftHpMax = Math.round(BOSS_TUNE.leftBase + BOSS_TUNE.leftPer * this.leftIds.length);
    this.leftHp = this.leftHpMax;
    this.quizBank = quizBank || [];
    this.useQuiz = quiz !== false && this.quizBank.length > 0;
    this.clock = 0;
    this.state = 'idle';
    this.uid = 0;
    this.missions = {};
    this.cooldownUntil = {};
    this.nextMissionAt = {};
    this.stats = {};
    this._streams = { type: { list: shuffleArr([...(WORDS_BY_TIER.easy || []), ...(WORDS_BY_TIER.medium || [])]), idx: 0 } };
    this._quizOrder = shuffleArr(this.quizBank.map((_, i) => i));
    this._quizPtr = 0;
    // Bullet-hell attack state
    this.atkState = 'idle';
    this.atkNextAt = BOSS_TUNE.firstAttackAt;
    this.atkPattern = null;
    this.lastAtk = null;
    this.atkCount = 0;
    this.leftPositions = new Map();
    this.leftAir = new Map();          // ความสูงกระโดดปัจจุบันรายคน (App อัปเดตจากฟิสิกส์ตัวละคร)
    this.atkSeq = 0;
    this.atkStartAt = 0;
    this.atkTelegraphDur = 0;
    this.botSkill = {}; this.botPanic = {};
    for (const p of this.players) if (this.isLeft(p.id) && p.id !== 'you') this.botSkill[p.id] = 0.78 + Math.random() * 0.22;
    this.damagedThisRound = new Set();
    // Team quiz state
    this.teamQuiz = null;
    this.log = [];
    this.lastHitAt = -9;
    this.winner = null;
    this.results = null;
    for (const p of this.players) {
      this.missions[p.id] = null;
      this.cooldownUntil[p.id] = 0;
      this.nextMissionAt[p.id] = 0;
      this.stats[p.id] = { success: 0, fails: 0, dmg: 0, dodges: 0, hits: 0 };
    }
  }

  _p(id) { return this.players.find(p => p.id === id); }
  isLeft(id) { return this.leftIds.includes(id); }
  isRight(id) { return this.rightIds.includes(id); }
  missionOf(id) { return this.missions[id] || null; }
  cooldownLeft(id) { return Math.max(0, (this.cooldownUntil[id] || 0) - this.clock); }
  missionLeft(id) { const m = this.missions[id]; return m ? Math.max(0, m.deadline - this.clock) : 0; }
  telegraphLeft() { return this.atkState === 'telegraph' ? Math.max(0, this.atkNextAt - this.clock) : 0; }
  nextAttackIn() { return Math.max(0, this.atkNextAt - this.clock); }
  _log(text, kind = 'info') { this.log.push({ t: this.clock, text, kind }); if (this.log.length > 8) this.log.shift(); }

  start() {
    this.clock = 0;
    this.state = 'playing';
    this.atkState = 'idle';
    this.atkNextAt = BOSS_TUNE.firstAttackAt;
    this.atkPattern = null;
    this.lastAtk = null;
    this.atkStartAt = 0;
    this.atkTelegraphDur = 0;
    this.leftAir.clear();
    this.damagedThisRound.clear();
    this.teamQuiz = null;
    for (const p of this.players) {
      this.stats[p.id] = { success: 0, fails: 0, dmg: 0, dodges: 0, hits: 0 };
      this.cooldownUntil[p.id] = 0;
      this.nextMissionAt[p.id] = p.isBot ? 0.4 + Math.random() * 1.4 : 0;
    }
    const human = this.players.find(p => p.id === 'you');
    if (human && this.isRight('you')) this._nextMission('you');
  }

  // ── ภารกิจ ──
  _nextWord() { const st = this._streams.type; if (!st.list.length) return 'cat'; if (st.idx >= st.list.length) { st.list = shuffleArr(st.list); st.idx = 0; } return st.list[st.idx++]; }
  _nextQuiz() {
    const bank = this.quizBank; if (!bank.length) return null;
    if (this._quizPtr >= this._quizOrder.length) { this._quizOrder = shuffleArr(bank.map((_, i) => i)); this._quizPtr = 0; }
    const entry = bank[this._quizOrder[this._quizPtr++]]; const src = entry[0], q = entry[1], opts = entry[2], ans = entry[3];
    const order = shuffleArr([0, 1, 2, 3]); const shuffled = order.map(i => opts[i]); return { src, q, opts: shuffled, ans: order.indexOf(ans) };
  }
  _genMath() {
    const kind = Math.floor(Math.random() * 4);
    if (kind === 0) { const a = 12 + Math.floor(Math.random() * 78), b = 11 + Math.floor(Math.random() * 79); return { text: a + ' + ' + b, ans: String(a + b) }; }
    if (kind === 1) { let a = 40 + Math.floor(Math.random() * 60), b = 11 + Math.floor(Math.random() * 39); if (b > a - 10) b = a - 10; return { text: a + ' − ' + b, ans: String(a - b) }; }
    if (kind === 2) { const a = 2 + Math.floor(Math.random() * 8), b = 2 + Math.floor(Math.random() * 8); return { text: a + ' × ' + b, ans: String(a * b) }; }
    const b = 2 + Math.floor(Math.random() * 8), q = 2 + Math.floor(Math.random() * 8); return { text: (b * q) + ' ÷ ' + b, ans: String(q) };
  }
  _pickMissionType() {
    const list = this.useQuiz ? MISSION_WEIGHTS : MISSION_WEIGHTS.filter(([t]) => t !== 'quiz');
    let r = Math.random(), acc = 0; for (const [t, w] of list) { acc += w; if (r <= acc) return t; } return 'type';
  }

  // ── ทีมควิซ — ฝั่งขวาทั้งหมดตอบพร้อมกัน เลือกคำตอบที่คนตอบมากที่สุด × bonus ──
  _startTeamQuiz() {
    const aliveRight = this.rightIds.filter(id => this._p(id) && !this.missions[id]);
    if (aliveRight.length < 1) return;
    if (this.teamQuiz) this._endTeamQuiz('timeout');
    const q = this._nextQuiz(); if (!q) return;
    this.teamQuiz = { uid: ++this.uid, q: q.q, opts: q.opts, ans: q.ans, src: q.src, answers: new Map(), deadline: this.clock + BOSS_TUNE.missionLimit, state: 'active' };
    for (const id of aliveRight) {
      this.missions[id] = { uid: this.teamQuiz.uid, type: 'quiz', label: MISSION_LABEL.quiz, icon: MISSION_ICON.quiz, limit: BOSS_TUNE.missionLimit, deadline: this.teamQuiz.deadline, state: 'active', teamQuiz: true };
      if (this._p(id).isBot) { const m = this.missions[id]; m._botAt = this.clock + 2.5 + Math.random() * (BOSS_TUNE.missionLimit - 3.5); }
    }
    this.onEvent('teamQuiz', { uid: this.teamQuiz.uid, q: q.q, opts: q.opts, src: q.src, limit: BOSS_TUNE.missionLimit });
  }
  _answerBotTeamQuiz(id) {
    const p = this._p(id); if (!p || !this.teamQuiz || this.teamQuiz.state !== 'active') return;
    const acc = Math.min(0.85, Math.max(0.25, (p.acc || 0.92) * 0.7));
    this.teamQuiz.answers.set(id, Math.random() < acc ? this.teamQuiz.ans : Math.floor(Math.random() * 4));
  }
  _endTeamQuiz(reason = 'done') {
    const tq = this.teamQuiz; if (!tq || tq.state !== 'active') return; tq.state = 'done';
    const counts = [0, 0, 0, 0]; const voters = [];
    for (const [id, idx] of tq.answers) { if (idx >= 0 && idx < 4) { counts[idx]++; voters.push({ id, idx }); } }
    let bestIdx = 0, bestCount = 0; for (let i = 0; i < 4; i++) if (counts[i] > bestCount) { bestCount = counts[i]; bestIdx = i; }
    if (bestCount === 0) { for (const id of this.rightIds) if (this.missions[id] && this.missions[id].uid === tq.uid) this._fail(id, 'timeout'); this.teamQuiz = null; return; }
    const correct = bestIdx === tq.ans;
    const multiplier = Math.min(5, Math.max(1, 1 + bestCount * 0.4));
    for (const v of voters) {
      const id = v.id; this.missions[id] = null;
      if (v.idx === tq.ans) {
        const dmg = Math.round(10 * multiplier); this.stats[id].success++; this.stats[id].dmg += dmg;
        this.bossHp = Math.max(0, this.bossHp - dmg);
        this._log(this._p(id).name + ' ตอบถูก! −' + dmg + ' (×' + multiplier.toFixed(1) + ')', 'hit');
        this.onEvent('bossHit', { id, dmg, type: 'quiz', label: MISSION_LABEL.quiz, hp: this.bossHp, hpMax: this.bossHpMax, speed: 0.5, by: this._p(id).name });
      } else {
        this.stats[id].fails++; this.cooldownUntil[id] = this.clock + BOSS_TUNE.cooldown; this.nextMissionAt[id] = this.cooldownUntil[id];
        this._log(this._p(id).name + ' ตอบผิด • รอ 10 วิ', 'fail');
        this.onEvent('mFail', { id, type: 'quiz', label: MISSION_LABEL.quiz, reason: 'wrong', by: this._p(id).name });
      }
      if (this.bossHp <= 0) { this.finish('win'); break; }
    }
    this.onEvent('teamQuizDone', { q: tq.q, correct, bestIdx, bestCount, multiplier, totalRight: voters.length, totalDmg: correct ? (bestCount * Math.round(10 * multiplier)) : 0 });
    this.teamQuiz = null;
  }
  answerTeamQuiz(optIdx) {
    const tq = this.teamQuiz; const id = 'you';
    if (!tq || tq.state !== 'active') return 'idle';
    if (tq.answers.has(id)) return 'already';
    tq.answers.set(id, optIdx);
    if (this.rightIds.every(rid => { const m = this.missions[rid]; return !m || m.uid !== tq.uid || tq.answers.has(rid); })) this._endTeamQuiz('done');
    return 'ok';
  }

  _nextMission(id) {
    if (this.state !== 'playing') return null;
    const p = this._p(id); if (!p || !this.isRight(id)) return null;
    const type = this._pickMissionType();
    if (type === 'quiz') { this._startTeamQuiz(); return null; }
    const m = { uid: ++this.uid, type, label: MISSION_LABEL[type], icon: MISSION_ICON[type], limit: BOSS_TUNE.missionLimit, deadline: this.clock + BOSS_TUNE.missionLimit, state: 'active' };
    if (type === 'type') m.word = this._nextWord();
    else if (type === 'math') Object.assign(m, this._genMath());
    else if (type === 'sequence') { const len = 4 + (Math.random() < 0.45 ? 1 : 0); m.seq = Array.from({ length: len }, () => SEQ_DIRS[Math.floor(Math.random() * 4)]); m.pos = 0; }
    else if (type === 'collect') {
      m.cols = 6; m.rows = 3; m.need = 3; m.got = 0; m.walker = p.emoji || '🙂';
      const cells = []; for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) cells.push({ x, y });
      const order = shuffleArr(cells); m.wx = order[0].x; m.wy = order[0].y;
      const icons = shuffleArr(COLLECT_ICONS); m.items = order.slice(1, 1 + m.need).map((c, i) => ({ x: c.x, y: c.y, icon: icons[i % icons.length] }));
    }
    this.missions[id] = m; m.startedAt = this.clock;
    if (p.isBot) this._scheduleBot(p, m);
    this.onEvent('mStart', { id, type: m.type, label: m.label, uid: m.uid });
    return m;
  }
  _scheduleBot(p, m) {
    const skill = Math.min(1.3, Math.max(0.5, (p.wpm || 35) / 48));
    const tBase = { type: 1.7 + (m.word ? m.word.length * 0.17 : 1.2), quiz: 4.2, math: 2.6, sequence: 3.8, collect: 4.6 }[m.type];
    const need = (tBase / skill) * (0.85 + Math.random() * 0.3);
    const probBase = { type: 0.74, quiz: 0.6, math: 0.7, sequence: 0.68, collect: 0.66 }[m.type];
    const prob = Math.min(0.93, probBase * (0.55 + (p.acc || 0.92) * 0.5) * (0.7 + skill * 0.35));
    m._botFail = Math.random() > prob || need > BOSS_TUNE.missionLimit - 0.5;
    m._botAt = this.clock + (m._botFail ? BOSS_TUNE.missionLimit - 0.35 + Math.random() * 0.3 : Math.max(0.9, need));
  }

  _complete(id) {
    const m = this.missions[id]; if (!m || m.state !== 'active') return;
    const p = this._p(id); const st = this.stats[id];
    const left = Math.max(0, m.deadline - this.clock); const speed = Math.max(0, Math.min(1, left / m.limit));
    const base = MISSION_BASE_DMG[m.type] || 26; const dmg = Math.max(1, Math.round(base * (1 + 0.9 * speed)));
    st.success++; st.dmg += dmg; this.missions[id] = null; this.lastHitAt = this.clock;
    this.bossHp = Math.max(0, this.bossHp - dmg);
    this._log((p ? p.name : id) + ' ทำ ' + m.label + ' สำเร็จ −' + dmg, 'hit');
    this.onEvent('bossHit', { id, dmg, type: m.type, label: m.label, hp: this.bossHp, hpMax: this.bossHpMax, speed, by: p ? p.name : id });
    if (this.bossHp <= 0) { this.finish('win'); return; }
    if (p.isBot) this.nextMissionAt[id] = this.clock + 0.7 + Math.random() * 0.9;
    else { this.cooldownUntil[id] = 0; this.nextMissionAt[id] = this.clock; this._nextMission(id); }
  }
  _fail(id, reason = 'wrong') {
    const m = this.missions[id]; if (!m || m.state !== 'active') return;
    const p = this._p(id); this.stats[id].fails++; this.missions[id] = null;
    this.cooldownUntil[id] = this.clock + BOSS_TUNE.cooldown; this.nextMissionAt[id] = this.cooldownUntil[id];
    this._log((p ? p.name : id) + ' ' + (reason === 'timeout' ? 'หมดเวลา' : 'ทำผิด') + ' • รอ 10 วิ', 'fail');
    this.onEvent('mFail', { id, type: m.type, label: m.label, reason, by: p ? p.name : id });
  }

  typeInput(id, value) {
    const m = this.missions[id]; if (!m || m.type !== 'type' || m.state !== 'active') return 'idle';
    const v = String(value || '').toLowerCase().replace(/[^a-z]/g, '');
    if (v === m.word) { this._complete(id); return 'done'; }
    if (m.word.startsWith(v)) return 'ok';
    this._fail(id, 'wrong'); return 'fail';
  }
  mathInput(id, value) {
    const m = this.missions[id]; if (!m || m.type !== 'math' || m.state !== 'active') return 'idle';
    const v = String(value || '').replace(/[^0-9]/g, '');
    if (v === m.ans) { this._complete(id); return 'done'; }
    if (m.ans.startsWith(v)) return 'ok';
    this._fail(id, 'wrong'); return 'fail';
  }
  answerQuiz(id, idx) {
    const m = this.missions[id]; if (!m || m.type !== 'quiz' || m.state !== 'active') return 'idle';
    if (idx === m.ans) { this._complete(id); return 'done'; }
    this._fail(id, 'wrong'); return 'fail';
  }
  pressSeq(id, dir) {
    const m = this.missions[id]; if (!m || m.type !== 'sequence' || m.state !== 'active') return 'idle';
    if (m.seq[m.pos] === dir) { m.pos++; if (m.pos >= m.seq.length) { this._complete(id); return 'done'; } return 'ok'; }
    this._fail(id, 'wrong'); return 'fail';
  }
  moveCollect(id, dx, dy) {
    const m = this.missions[id]; if (!m || m.type !== 'collect' || m.state !== 'active') return 'idle';
    const nx = Math.max(0, Math.min(m.cols - 1, m.wx + dx)), ny = Math.max(0, Math.min(m.rows - 1, m.wy + dy));
    if (nx === m.wx && ny === m.wy) return 'ok';
    m.wx = nx; m.wy = ny;
    const hit = m.items.findIndex(it => it.x === nx && it.y === ny);
    if (hit >= 0) { m.items.splice(hit, 1); m.got++; if (m.got >= m.need) { this._complete(id); return 'done'; } }
    return 'ok';
  }

  // ── Bullet hell: คลื่นยักษ์ (กระโดดข้าม) / เลเซอร์ / ระเบิด / กระสุน ──
  _nextPattern() {
    const types = []; const nLeft = this.leftIds.length;
    if (nLeft >= 2) { types.push('wave', 'wave', 'laser', 'bomb'); }
    if (nLeft >= 1) { types.push('wave', 'wave', 'bomb', 'bullet'); }
    types.push('bullet');
    return types[Math.floor(Math.random() * types.length)];
  }
  _genLaser() {
    // โซนกว้าง: เลเซอร์แนวตั้ง (คอลัมน์) ออกบ่อยกว่า — หลบซ้าย/ขวาได้เต็มที่ · แนวนอนเป็นแถบกว้าง หลบขึ้น/ลง
    const horz = Math.random() < 0.34;
    // เว้นระยะหัวเลเซอร์ ≥ 1.0 จากขอบโซน เพื่อให้มีที่หลบทั้งสองฝั่งเสมอ
    const z = horz ? clampZone(ZONE_CX, pickNearPlayerZ(this.leftPositions), 1.0).z : ZONE_CZ;
    const x = !horz ? clampZone(pickNearPlayerX(this.leftPositions), ZONE_CZ, 1.0).x : ZONE_CX;
    return {
      type: 'laser', horz,
      x1: horz ? BOSS_TUNE.leftZoneXMin : x, z1: horz ? z : BOSS_TUNE.leftZoneZMin,
      x2: horz ? BOSS_TUNE.leftZoneXMax : x, z2: horz ? z : BOSS_TUNE.leftZoneZMax,
    };
  }
  _genBomb() { const c = randomNearPlayer(this.leftPositions); return { type: 'bomb', x: c.x, z: c.z, r: BOSS_TUNE.bombRadius }; }
  _genBullet() {
    // พุ่งเป้าผู้เล่น 1 คน + ยิงสมทบสองข้างเยื้องหน้า/หลัง (ซิกแซก) รวม 3 นัด — หลบด้วยการขยับออกจากวงหรือแทรกช่อง
    const alive = [...this.leftPositions.entries()].filter(([id]) => this.leftIds.includes(id));
    const target = alive.length ? alive[Math.floor(Math.random() * alive.length)][1] : { x: ZONE_CX, z: ZONE_CZ };
    const r = BOSS_TUNE.bulletRadius;
    const t = clampZone(target.x, target.z, 0.5);
    const shots = [{ x: t.x, z: t.z }];
    const dx = 1.75, dz = 0.85 * (Math.random() < 0.5 ? 1 : -1);
    const s1 = clampZone(t.x - dx, t.z + dz, 0.35);
    const s2 = clampZone(t.x + dx, t.z - dz, 0.35);
    if (Math.hypot(s1.x - t.x, s1.z - t.z) > 0.6) shots.push({ x: s1.x, z: s1.z });
    if (Math.hypot(s2.x - t.x, s2.z - t.z) > 0.6 && (!shots[1] || Math.hypot(s2.x - shots[1].x, s2.z - shots[1].z) > 0.6)) shots.push({ x: s2.x, z: s2.z });
    return { type: 'bullet', fromX: BOSS_POS.x + (Math.random() - 0.5) * 6, fromZ: BOSS_POS.z + 2, tx: t.x, tz: t.z, shots, r };
  }
  _genWave() {
    return {
      type: 'wave', atkId: ++this.atkSeq,
      x0: BOSS_TUNE.leftZoneXMin - BOSS_TUNE.waveMarginX, x1: BOSS_TUNE.leftZoneXMax + BOSS_TUNE.waveMarginX,
      z0: BOSS_TUNE.waveZ0, z1: BOSS_TUNE.waveZ1, speed: BOSS_TUNE.waveSpeed,
    };
  }
  waveZ() {
    const pat = this.atkPattern;
    if (!pat || pat.type !== 'wave') return 999;
    return pat.z0 + (this.clock - this.atkStartAt) * pat.speed;
  }

  _launchAttack() {
    const type = this._nextPattern();
    const pat = type === 'wave' ? this._genWave() : type === 'laser' ? this._genLaser() : type === 'bomb' ? this._genBomb() : this._genBullet();
    this.atkPattern = pat;
    this.atkState = 'telegraph';
    const tele = pat.type === 'wave' ? BOSS_TUNE.waveTelegraph : pat.type === 'laser' ? BOSS_TUNE.laserTelegraph : pat.type === 'bomb' ? BOSS_TUNE.bombTelegraph : BOSS_TUNE.bulletTelegraph;
    this.atkTelegraphDur = tele;
    this.atkNextAt = this.clock + tele;
    this.damagedThisRound.clear();
    // บอทบางตัวพลาดจังหวะหลบได้ (ทำให้การต่อสู้ดูเป็นธรรมชาติ)
    this.botPanic = {};
    for (const id of this.leftIds) if (id !== 'you') this.botPanic[id] = Math.random() < 0.12;
    this.onEvent('bossTelegraph', { pattern: pat });
  }
  _detonateAttack() {
    this.atkState = 'firing';
    this.atkStartAt = this.clock;
    const pat = this.atkPattern;
    const dur = !pat ? 0.3 : pat.type === 'laser' ? BOSS_TUNE.laserDuration : pat.type === 'wave' ? (pat.z1 - pat.z0) / pat.speed : pat.type === 'bullet' ? BOSS_TUNE.bulletDuration : 0.3;
    this.atkNextAt = this.clock + dur;
    this.onEvent('bossFiring', { pattern: pat });
  }
  checkHit() {
    if (!this.atkPattern || this.atkState !== 'firing') return;
    const pat = this.atkPattern;
    for (const id of this.leftIds) {
      if (this.damagedThisRound.has(id)) continue;
      const pos = this.leftPositions.get(id); if (!pos) continue;
      let hit = false;
      if (pat.type === 'laser') hit = pat.horz ? Math.abs(pos.z - pat.z1) < BOSS_TUNE.laserHitHalf : Math.abs(pos.x - pat.x1) < BOSS_TUNE.laserHitHalf;
      else if (pat.type === 'bomb') hit = Math.hypot(pos.x - pat.x, pos.z - pat.z) < pat.r;
      else if (pat.type === 'bullet') {
        const br = pat.r || BOSS_TUNE.bulletRadius;
        const shots = pat.shots || [{ x: pat.tx, z: pat.tz }];
        hit = shots.some(s => Math.hypot(pos.x - s.x, pos.z - s.z) < br);
      }
      else if (pat.type === 'wave') {
        const air = this.leftAir.get(id) || 0;
        hit = Math.abs(pos.z - this.waveZ()) < BOSS_TUNE.waveHitDepth && air < BOSS_TUNE.waveClearHeight;
      }
      if (hit) { this.damagedThisRound.add(id); this.stats[id].hits++; }
    }
  }
  _finishAttack() {
    if (!this.atkPattern) { this.atkState = 'idle'; this.atkNextAt = this.clock + BOSS_TUNE.atkInterval; return; }
    const pat = this.atkPattern;
    const hitIds = [...this.damagedThisRound];
    const dodgedIds = this.leftIds.filter(id => !this.damagedThisRound.has(id));
    const perDmg = pat.type === 'wave' ? BOSS_TUNE.waveDmg : pat.type === 'laser' ? BOSS_TUNE.laserDmg : pat.type === 'bomb' ? BOSS_TUNE.bombDmg : BOSS_TUNE.bulletDmg;
    const dmg = hitIds.length * perDmg;
    for (const id of dodgedIds) this.stats[id].dodges++;
    this.leftHp = Math.max(0, this.leftHp - dmg);
    this.atkCount++;
    this.lastAtk = { dmg, dodged: dodgedIds.length, total: this.leftIds.length, at: this.clock, dodgedIds, hitIds, type: pat.type };
    this.atkState = 'cleanup'; this.atkNextAt = this.clock + 0.3; this.atkPattern = null;
    const label = { wave: '🌊 คลื่นยักษ์', laser: '⚡ เลเซอร์', bomb: '💣 ระเบิด', bullet: '🎯 กระสุน' }[pat.type] || pat.type;
    this._log(label + ' −' + dmg + ' (' + dodgedIds.length + ' หลบ/' + this.leftIds.length + ')', 'atk');
    this.onEvent('bossAttack', { dmg, dodgedIds, hitIds, dodged: dodgedIds.length, total: this.leftIds.length, leftHp: this.leftHp, leftHpMax: this.leftHpMax, type: pat.type });
    if (this.leftHp <= 0) this.finish('lose');
  }
  updateLeftPos(id, x, z) {
    const c = clampZone(x, z, 0);
    this.leftPositions.set(id, c);
    return c;
  }
  setLeftAir(id, y) { this.leftAir.set(id, Math.max(0, Number(y) || 0)); }
  // หาจุดปลอดภัยใกล้ตัวที่สุดในโซน (สุ่มหาละเอียดรอบตัว) — ใช้กับระเบิด/กระสุนหลายนัดในโซนผืนผ้า
  _bestEscape(pos, circles, extra = 0.35) {
    let best = { x: pos.x, z: pos.z }, bestScore = -Infinity;
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2, rad = 0.7 + (i % 4) * 0.42;
      const c = clampZone(pos.x + Math.cos(a) * rad, pos.z + Math.sin(a) * rad, 0.32);
      let clear = 99;
      for (const s of circles) clear = Math.min(clear, Math.hypot(c.x - s.x, c.z - s.z) - (s.r + extra));
      const score = clear * 5 - Math.hypot(c.x - pos.x, c.z - pos.z) * 0.22;
      if (score > bestScore) { bestScore = score; best = c; }
    }
    return best;
  }
  _botDodgeMove(id, dt) {
    const pos = this.leftPositions.get(id);
    if (!pos) return { x: ZONE_CX, z: ZONE_CZ };
    const pat = this.atkPattern;
    if (!pat || this.botPanic[id]) return { x: pos.x, z: pos.z };
    const spd = BOSS_TUNE.leftMoveSpeed * (this.botSkill[id] || 0.9) * dt;
    let t = { x: pos.x, z: pos.z };
    if (pat.type === 'wave') return { x: pos.x, z: pos.z };   // คลื่นต้องกระโดดข้าม (App สั่ง hop)
    if (pat.type === 'laser') {
      if (pat.horz) { const away = pos.z >= pat.z1 ? 1 : -1; t = clampZone(pos.x, pat.z1 + away * 1.1, 0.32); }
      else { const away = pos.x >= pat.x1 ? 1 : -1; t = clampZone(pat.x1 + away * 1.1, pos.z, 0.32); }
    } else if (pat.type === 'bomb') {
      t = this._bestEscape(pos, [{ x: pat.x, z: pat.z, r: pat.r }]);
    } else if (pat.type === 'bullet') {
      const shots = (pat.shots || [{ x: pat.tx, z: pat.tz }]).map(s => ({ x: s.x, z: s.z, r: pat.r || BOSS_TUNE.bulletRadius }));
      t = this._bestEscape(pos, shots);
    }
    const dx = t.x - pos.x, dz = t.z - pos.z, d = Math.hypot(dx, dz);
    if (d < 0.02) return { x: pos.x, z: pos.z };
    const step = Math.min(d, spd);
    return { x: pos.x + (dx / d) * step, z: pos.z + (dz / d) * step };
  }

  tick(dt) {
    if (this.state !== 'playing') return;
    this.clock += dt;
    // 0) ขยับบอทฝั่งซ้ายหลบในโซนเล็ก (ผู้เล่นจริงคุมเองผ่าน App)
    for (const id of this.leftIds) {
      if (id === 'you') continue;
      const cur = this.leftPositions.get(id);
      if (!cur) { this.leftPositions.set(id, { x: ZONE_CX, z: ZONE_CZ }); continue; }
      const np = this._botDodgeMove(id, dt);
      if (np && (np.x !== cur.x || np.z !== cur.z)) this.updateLeftPos(id, np.x, np.z);
    }
    // 1) Missions for right side
    for (const id of this.rightIds) {
      let m = this.missions[id];
      if (!m) {
        if (this.clock >= (this.cooldownUntil[id] || 0) && this.clock >= (this.nextMissionAt[id] || 0)) { this._nextMission(id); m = this.missions[id]; }
        if (!m) continue;
      }
      if (this._p(id).isBot && m.teamQuiz) {
        if (this.clock >= m._botAt && this.teamQuiz && this.teamQuiz.uid === m.uid && !this.teamQuiz.answers.has(id)) {
          this._answerBotTeamQuiz(id);
          if (this.rightIds.every(rid => { const rm = this.missions[rid]; return !rm || rm.uid !== this.teamQuiz.uid || this.teamQuiz.answers.has(rid); })) this._endTeamQuiz('done');
        }
      } else if (this._p(id).isBot) {
        if (this.clock >= m._botAt) { if (m._botFail) this._fail(id, 'wrong'); else this._complete(id); }
      } else if (this.clock >= m.deadline) {
        this._fail(id, 'timeout');
      }
      if (this.state !== 'playing') return;
    }
    // 2) Boss attack cycle
    if (this.atkState === 'idle') { if (this.clock >= this.atkNextAt) this._launchAttack(); }
    else if (this.atkState === 'telegraph') { if (this.clock >= this.atkNextAt) this._detonateAttack(); }
    else if (this.atkState === 'firing') { if (this.clock >= this.atkNextAt) this._finishAttack(); }
    else if (this.atkState === 'cleanup') { if (this.clock >= this.atkNextAt) { this.atkState = 'idle'; this.atkNextAt = this.clock + BOSS_TUNE.atkInterval; } }
    // 3) Team quiz deadline
    if (this.teamQuiz && this.teamQuiz.state === 'active' && this.clock >= this.teamQuiz.deadline) this._endTeamQuiz('timeout');
  }

  finish(result = 'win') {
    if (this.state === 'done') return;
    this.state = 'done';
    if (this.teamQuiz) { this.teamQuiz.state = 'done'; this.teamQuiz = null; }
    this.winner = result === 'lose' ? 'lose' : 'win';
    const rows = this.players.map(p => {
      const st = this.stats[p.id] || { success: 0, fails: 0, dmg: 0, dodges: 0, hits: 0 };
      const side = this.isLeft(p.id) ? 'left' : 'right';
      return { id: p.id, name: p.name, emoji: p.emoji, color: p.color, faceTint: p.faceTint || '#ffffff', isBot: !!p.isBot,
        side, team: side === 'left' ? 'A' : 'B', missions: st.success + st.fails, success: st.success, fails: st.fails,
        dmg: Math.round(st.dmg), dodges: st.dodges, hits: st.hits };
    });
    rows.sort((a, b) => (b.dmg - a.dmg) || (b.dodges - a.dodges) || (b.success - a.success));
    rows.forEach((r, i) => { r.rank = i + 1; });
    this.results = rows;
    this.onEvent('done', { results: rows, winner: this.winner, bossHp: Math.round(this.bossHp), bossHpMax: this.bossHpMax, leftHp: Math.round(this.leftHp), leftHpMax: this.leftHpMax });
  }
}

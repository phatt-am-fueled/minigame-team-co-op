// ── มินิเกม: Attack (FFA) + Team Attack — ใช้ engine เดียวกัน คนละ rule/teams ──
import { WORD_TIERS, WORDS_BY_TIER } from '../../shared/config/presets.js';
import { shuffle } from '../shuffle.js';

// ── engine โหมด 2/3: Attack & Team Attack ──
//   rule 'hp'   : HP = เวลา (HP เริ่ม = duration, ลด 1/วินาที) — เหลือรอดคน/ทีมสุดท้ายชนะ
//   rule 'time' : เวลารวม (นาฬิกาเดินถึง duration) — จบแล้วเทียบ HP รวม (ทีม) / HP (เดี่ยว)
//   ใช้กับได้ทั้ง FFA (teams = null) และ Team Attack (teams = [แดง, น้ำเงิน])
export class AttackRound {
  // คำของทั้ง 5 ระดับถูกสุ่มไว้พร้อมกันและแสดงตลอดเวลา (tierSlots[id][tierId])
  // ผู้เล่นเลือกได้ว่าจะพิมพ์คำไหน (activeTier) — พิมพ์ครบแล้วช่องนั้นสุ่มคำใหม่ทันที
  constructor({ words, duration = 180, rule = 'hp', players, teams = null, onEvent, initialTier = 'easy' }) {
    this.kind = 'attack';
    this.words = words || [];
    this.duration = duration;
    this.rule = rule;
    this.hpStart = rule === 'hp' ? duration : 100;
    this.hpDecay = rule === 'hp' ? 1 : 0.28;
    this.players = players.map(p => ({ ...p, hp: this.hpStart, alive: true }));
    this.teams = teams;
    this.onEvent = onEvent || (() => {});
    this.initialTier = WORD_TIERS.some(t => t.id === initialTier) ? initialTier : 'easy';
    this.clock = 0;
    this.timeLeft = duration;
    this.tierSlots = {};     // id → { easy:{word,progress,deadline}, medium:{...}, ... }
    this.activeTier = {};    // id → ระดับคำที่ล็อกอยู่ (กำลังพิมพ์) หรือ null
    this.lock = {};          // id → ระดับคำที่ล็อกอยู่ (เหมือน activeTier; ใช้ปลดล็อกเมื่อครบคำ/ลบหมด)
    this.locked = {};        // id → Set<tierId> ระดับคำที่ถูกล็อกชั่วคราว (4–5 หมดเวลา → พิมพ์ 1–3 เพื่อปลด)
    this.charCount = {};
    this.stats = {};
    this._streams = {};
    this.teamsOut = null;
    this.teamWin = null;
    this.state = 'idle';
  }
  _p(id) { return this.players.find(x => x.id === id); }
  _alive(id) { const p = this._p(id); return !!(p && p.alive); }
  _tier(tierId) { return WORD_TIERS.find(t => t.id === tierId); }
  isLocked(id, tierId) { const s = this.locked[id]; return !!(s && s.has(tierId)); }
  // ปลดล็อกระดับ 4–5 (เมื่อพิมพ์คำระดับ 1–3 สำเร็จ) — สุ่มคำใหม่ + เวลาใหม่
  _unlockHeavy(id) {
    const s = this.locked[id];
    if (!s || !s.size) return;
    const slots = this.tierSlots[id];
    const tiers = [...s];
    for (const tid of tiers) {
      s.delete(tid);
      const sl = slots && slots[tid];
      if (sl) { sl.word = this._pickForSlot(id, tid); sl.progress = 0; sl.deadline = null; }
    }
    this.onEvent('unlock', { id, tiers });
  }

  // สุ่มคำถัดไปของแต่ละระดับ (คละวนซ้ำไม่ให้ซ้ำติดกัน)
  // taken = เซ็ตตัวอักษรแรกที่มีคำอื่นใช้อยู่แล้ว (กัน 5 ตัวเลือกขึ้นต้นซ้ำกัน)
  _nextWordForTier(tierId, taken = null) {
    let st = this._streams[tierId];
    if (!st) {
      const pool = (WORDS_BY_TIER[tierId] && WORDS_BY_TIER[tierId].length) ? WORDS_BY_TIER[tierId].slice() : this.words.slice();
      st = this._streams[tierId] = { list: shuffle(pool), idx: 0 };
    }
    const total = st.list.length;
    if (!total) return '';
    const bad = taken && taken.size > 0;
    let tries = total;
    let pick = null;
    while (tries-- > 0) {
      if (st.idx >= total) { st.list = shuffle(st.list); st.idx = 0; }
      const w = st.list[st.idx++];
      if (!bad || !w || !taken.has(w[0].toLowerCase())) { pick = w; break; }
    }
    if (pick == null) {
      if (st.idx >= total) { st.list = shuffle(st.list); st.idx = 0; }
      pick = st.list[st.idx++];
    }
    return pick;
  }
  _newSlot(tierId, taken = null) {
    return { word: this._nextWordForTier(tierId, taken), progress: 0, deadline: null };
  }
  // สุ่มคำใหม่ให้ช่อง tierId โดยตัวแรกไม่ซ้ำกับอีก 4 ช่องของคนนั้น
  _pickForSlot(id, tierId) {
    const slots = this.tierSlots[id] || {};
    const taken = new Set();
    for (const t of WORD_TIERS) {
      if (t.id === tierId) continue;
      const s = slots[t.id];
      if (s && s.word) taken.add(s.word[0].toLowerCase());
    }
    return this._nextWordForTier(tierId, taken);
  }
  slotFor(id, tierId) {
    const slots = this.tierSlots[id];
    return slots ? (slots[tierId] || null) : null;
  }
  currentTier(id) {
    if (!this._alive(id)) return null;
    const t = this.activeTier[id];
    return (t && this.tierSlots[id] && this.tierSlots[id][t]) ? t : null;
  }
  currentWord(id) {
    const t = this.currentTier(id);
    return t ? this.tierSlots[id][t].word : '';
  }
  progress(id) {
    const t = this.currentTier(id);
    return t ? this.tierSlots[id][t].progress : 0;
  }
  // ตัวอักษรถัดไปที่ต้องพิมพ์ (ใช้เช็คช่องว่างของประโยค / แสดงผล)
  expectedChar(id) {
    const t = this.currentTier(id);
    if (!t) return '';
    const tw = this.tierSlots[id][t];
    return tw ? (tw.word[tw.progress] || '') : '';
  }
  scoreOf(id) {
    const p = this._p(id), st = this.stats[id];
    if (!p || !st) return 0;
    return Math.round(p.hp + st.dmg * 1.2 + st.heal * 0.8 + (p.alive ? 200 : 0));
  }
  start() {
    this.clock = 0;
    this.timeLeft = this.duration;
    this.state = 'playing';
    this._streams = {};
    for (const p of this.players) {
      p.hp = this.hpStart; p.alive = true;
      const slots = {};
      this.tierSlots[p.id] = slots;
      // 5 ตัวเลือกเริ่มต้นต้องขึ้นต้นด้วยตัวอักษรต่างกันทั้งหมด
      const taken = new Set();
      for (const tier of WORD_TIERS) {
        const slot = this._newSlot(tier.id, taken);
        if (slot.word) taken.add(slot.word[0].toLowerCase());
        slots[tier.id] = slot;
      }
      // เริ่มเกมยังไม่มีคำไหนถูกล็อก — ล็อกเมื่อผู้เล่นเริ่มพิมพ์ตัวแรก
      this.activeTier[p.id] = null;
      this.lock[p.id] = null;
      this.locked[p.id] = new Set();
      this.charCount[p.id] = 0;
      this.stats[p.id] = { correct: 0, wrong: 0, words: 0, dmg: 0, heal: 0, dmgtaken: 0, misses: 0 };
      p._nextAct = 1.0 + Math.random() * 2.4;
      p._actAt = null;
      p._tierId = null;
    }
  }
  // เลือกช่องคำที่จะพิมพ์ (ทุกคำแสดงอยู่แล้ว) — คงความคืบหน้าของแต่ละคำไว้
  pickWord(id, tierId) {
    if (this.state !== 'playing') return null;
    if (!this._alive(id)) return null;
    if (this.isLocked(id, tierId)) return null;   // 4–5 ถูกล็อกอยู่ พิมพ์ได้เฉพาะ 1–3
    const tier = this._tier(tierId);
    const slots = this.tierSlots[id];
    if (!tier || !slots || !slots[tierId]) return null;
    const prev = this.activeTier[id];
    const slot = slots[tierId];
    if (prev && prev !== tierId && slots[prev]) { slots[prev].progress = 0; slots[prev].deadline = null; }
    this.activeTier[id] = tierId;
    this.lock[id] = tierId;
    // ทุกระดับที่มีเวลาจำกัด (ง่าย 6 วิ / ยากมาก 4 วิ / ยากสุด 4 วิ) เริ่มจับเวลาเมื่อเริ่มพิมพ์ตัวแรก
    slot.deadline = tier.deadlineSec ? this.clock + tier.deadlineSec : null;
    if (prev !== tierId) this.onEvent('pick', { id, tier: tierId, word: slot.word });
    return slot.word;
  }
  // ปลดล็อกคำ (ผู้เล่นลบข้อความจนหมด) — คืนความคืบหน้าของคำนั้น และหยุดเวลาคำง่าย
  unlock(id) {
    if (this.state !== 'playing') return;
    const prev = this.activeTier[id];
    if (!prev) return;
    const slots = this.tierSlots[id];
    if (slots && slots[prev]) { slots[prev].progress = 0; slots[prev].deadline = null; }
    this.activeTier[id] = null;
    this.lock[id] = null;
    this.charCount[id] = 0;
    this.onEvent('unpick', { id, tier: prev });
  }
  typeChar(id, ch) {
    if (this.state !== 'playing') return false;
    const tierId = this.currentTier(id);
    if (!tierId) return false;
    const tw = this.tierSlots[id][tierId];
    const tier = this._tier(tierId);
    if (!tw || !tier || tw.progress >= tw.word.length) return false;
    if (ch === tw.word[tw.progress]) {
      tw.progress++;
      this.charCount[id] = tw.progress;
      this.stats[id].correct++;
      if (tw.progress >= tw.word.length) this._resolveSlot(id, tierId);
      this.onEvent('char', { id, ok: true, tier: tierId });
      return true;
    }
    // พิมพ์ผิด: คิดทันทีตามระดับ (ง่าย = -3)
    this.stats[id].wrong++;
    this.onEvent('wrong', { id, tier: tier.id });
    if (tier.hpOnWrong) this._damage(id, Math.abs(tier.hpOnWrong), 'พิมพ์ผิด', null);
    return false;
  }
  backspace() { /* ไม่ต้องลบ เพราะตัวอักษรถอยหลังไม่ถูกนับ */ }

  // พิมพ์ครบคำของช่องหนึ่ง → เกิดเอฟเฟกต์ตามระดับ + สุ่มคำใหม่แทนทันที
  _resolveSlot(id, tierId) {
    const p = this._p(id);
    const slots = this.tierSlots[id];
    const tw = slots && slots[tierId];
    const tier = this._tier(tierId);
    if (!p || !p.alive || !tw || !tier) return;
    const doneWord = tw.word;
    const st = this.stats[id];
    st.words++;
    if (tier.heal) {
      const before = p.hp;
      p.hp = Math.min(this.hpStart, p.hp + tier.heal);
      const gained = p.hp - before;
      st.heal += gained;
      this.onEvent('heal', { id, amount: Math.round(gained), hp: p.hp });
    }
    if (tier.dmg) {
      const targets = this._getTargets(id, tier.target);
      targets.forEach(tid => this._damage(tid, tier.dmg, 'attack', id));
      if (targets.length) this.onEvent('attack', { from: id, to: targets, dmg: tier.dmg, tier: tier.id });
    }
    this.onEvent('word', { id, word: doneWord, tier: tier.id });
    // สุ่มคำใหม่ให้ช่องนี้ (ทุกช่องยังมีคำของตัวเองเสมอ) — ตัวแรกไม่ซ้ำกับอีก 4 ช่อง
    tw.word = this._pickForSlot(id, tierId);
    tw.progress = 0;
    tw.deadline = null;
    this.charCount[id] = 0;
    if (this.lock[id] === tierId) {
      // พิมพ์ครบคำ → ปลดล็อก ให้เลือกคำถัดไปได้ทันที
      this.lock[id] = null;
      if (this.activeTier[id] === tierId) this.activeTier[id] = null;
    }
    // พิมพ์คำระดับ 1–3 สำเร็จ → ปลดล็อกระดับ 4–5 (ได้คำใหม่ + เวลาใหม่)
    if (tierId === 'easy' || tierId === 'medium' || tierId === 'hard') this._unlockHeavy(id);
  }
  _miss(id, tierId) {
    const p = this._p(id);
    const tier = this._tier(tierId || this.activeTier[id]);
    if (!tier) return;
    const slots = this.tierSlots[id];
    const tw = slots && slots[tier.id];
    if (!tw) return;
    const st = this.stats[id];
    if (st) st.misses++;
    const penalty = Math.abs(tier.hpOnMiss || 0);
    if (penalty && this._alive(id)) this._damage(id, penalty, tier.deadlineSec ? 'ไม่ทัน' : 'พลาด', null);
    this.onEvent('miss', { id, tier: tier.id, hpLoss: penalty, locked: !!tier.lockOnMiss });
    if (tier.deadlineSec) {
      // หมดเวลาคำของระดับนี้ → สุ่มคำใหม่ + ปลดล็อกช่องพิมพ์
      tw.word = this._pickForSlot(id, tier.id);
      tw.progress = 0;
      tw.deadline = null;
      this.charCount[id] = 0;
      if (this.lock[id] === tier.id) {
        this.lock[id] = null;
        if (this.activeTier[id] === tier.id) this.activeTier[id] = null;
      }
      // ระดับ 4–5 เป็นกลุ่มเดียวกัน: ถ้าหมดเวลา → ล็อกทั้ง 4 และ 5 (พิมพ์ได้แค่ 1–3 ก่อน)
      if (tier.lockOnMiss) {
        if (!this.locked[id]) this.locked[id] = new Set();
        if (this._alive(id)) {
          for (const hid of ['elite', 'boss']) {
            if (this.locked[id].has(hid)) continue;
            this.locked[id].add(hid);
            const hsl = slots && slots[hid];
            if (hsl) { hsl.progress = 0; hsl.deadline = null; }
            this.onEvent('lock', { id, tier: hid });
          }
        }
      }
      // บอทที่กำลังจะพิมพ์คำนี้อยู่ → ยกเลิกแอ็กชันแล้วรอรอบถัดไป
      if (p && p.isBot && p._tierId === tier.id) {
        p._tierId = null; p._actAt = null;
        p._nextAct = this.clock + 1.0 + Math.random() * 1.6;
      }
    }
  }
  _getTargets(fromId, target) {
    if (target === 'self' || !target) return [];
    const p = this._p(fromId);
    if (!p) return [];
    const team = this.teams ? this.teams.find(t => t.ids.includes(fromId)) : null;
    const enemies = this.players.filter(x => x.id !== fromId && x.alive && (!team || !team.ids.includes(x.id)));
    if (!enemies.length) return [];
    const rand = () => enemies[Math.floor(Math.random() * enemies.length)].id;
    if (target === 'random') return [rand()];
    if (target === 'all') return enemies.map(x => x.id);
    if (target === 'adjacent') {
      // คนข้างเคียงบน/ล่างตามลำดับที่นั่ง (ข้ามคนตาย) และต้องเป็นศัตรู
      const all = this.players;
      const idx = all.findIndex(x => x.id === fromId);
      const out = [];
      for (const dir of [-1, 1]) {
        for (let j = idx + dir; j >= 0 && j < all.length; j += dir) {
          const q = all[j];
          if (!q.alive || q.id === fromId) continue;
          if (!team || !team.ids.includes(q.id)) { out.push(q.id); break; }
        }
      }
      return out.length ? out : [rand()];
    }
    return [];
  }
  _damage(id, dmg, reason, fromId) {
    const p = this._p(id);
    if (!p || !p.alive) return;
    p.hp = Math.max(0, p.hp - dmg);
    this.stats[id].dmgtaken += dmg;
    if (fromId && this.stats[fromId]) this.stats[fromId].dmg += dmg;
    if (p.hp <= 0) {
      p.alive = false;
      this.charCount[id] = 0;
      this.onEvent('elim', { id, reason, fromId, hp: 0 });
    } else {
      this.onEvent('damage', { id, dmg, hp: p.hp, reason, fromId });
    }
  }
  tick(dt) {
    if (this.state !== 'playing') return;
    this.clock += dt;
    this.timeLeft -= dt;
    // HP ลดตลอดเวลา
    for (const p of this.players) {
      if (!p.alive) continue;
      p.hp = Math.max(0, p.hp - this.hpDecay * dt);
      if (p.hp <= 0) {
        p.alive = false;
        this.charCount[p.id] = 0;
        this.onEvent('elim', { id: p.id, reason: 'หมดพลัง', fromId: null, hp: 0 });
      }
    }
    // คำที่มีเวลาจำกัด (ง่าย 6 วิ / ยากมาก 4 วิ / ยากสุด 4 วิ): ครบเวลา = miss
    for (const p of this.players) {
      if (!p.alive) continue;
      const tid = this.activeTier[p.id];
      if (!tid) continue;
      const tier = this._tier(tid);
      const sl = this.tierSlots[p.id] && this.tierSlots[p.id][tid];
      if (tier && tier.deadlineSec && sl && sl.deadline != null && this.clock >= sl.deadline) this._miss(p.id, tid);
    }
    if (this._checkEnd()) return;
    // บอท: เลือกระดับคำเอง พิมพ์ตามความยาวของคำในช่องนั้น
    for (const p of this.players) {
      if (!p.isBot || !p.alive) continue;
      if (p._actAt != null) {
        if (this.clock >= p._actAt) {
          p._actAt = null;
          const tierId = p._tierId || 'medium';
          const tier = this._tier(tierId);
          const speedFactor = Math.min(1.4, Math.max(0.7, (p.wpm || 35) / 36));
          if (tier) {
            const acc = p.acc || 0.93;
            if (tier.id === 'easy') {
              if (Math.random() < 0.8) this._resolveSlot(p.id, tier.id); else this._miss(p.id, tier.id);
            } else if (Math.random() < acc) {
              this._resolveSlot(p.id, tier.id);
            } else {
              this._miss(p.id, tier.id);
            }
          }
          p._tierId = null;
          p._nextAct = this.clock + (1.2 + Math.random() * 2.0) / speedFactor;
        }
      } else if (this.clock >= p._nextAct) {
        // บอทเอียงไปทางโจมตีเล็กน้อย + เลือกเฉพาะระดับที่ยังไม่ถูกล็อกและพิมพ์ทันเวลาจำกัด
        const w = [0.10, 0.18, 0.30, 0.24, 0.18];
        const cps = ((p.wpm || 35) * 5 / 60) * (0.8 + Math.random() * 0.4);
        const cands = [];
        WORD_TIERS.forEach((t, i) => {
          if (this.isLocked(p.id, t.id)) return;
          const sl = this.tierSlots[p.id] && this.tierSlots[p.id][t.id];
          const chars = sl && sl.word ? sl.word.length : 4;
          const est = Math.max(0.75, chars / Math.max(1.2, cps) + 0.55);
          if (t.deadlineSec && est > t.deadlineSec * 0.92) return;  // คำนี้น่าจะไม่ทันเวลา
          cands.push({ t, i, w: w[i], est });
        });
        if (!cands.length) {
          const fallback = WORD_TIERS.find((t) => !this.isLocked(p.id, t.id) && !t.deadlineSec);
          if (fallback) {
            const sl = this.tierSlots[p.id] && this.tierSlots[p.id][fallback.id];
            const chars = sl && sl.word ? sl.word.length : 4;
            cands.push({ t: fallback, i: WORD_TIERS.indexOf(fallback), w: 1, est: Math.max(0.75, chars / Math.max(1.2, cps) + 0.55) });
          }
        }
        if (cands.length) {
          const total = cands.reduce((s, c) => s + c.w, 0);
          let r = Math.random() * total, pick = cands[0];
          for (const c of cands) { r -= c.w; if (r <= 0) { pick = c; break; } }
          const word = this.pickWord(p.id, pick.t.id);
          if (word != null) {
            p._tierId = pick.t.id;
            p._actAt = this.clock + pick.est;
          } else {
            p._nextAct = this.clock + 0.4;
          }
        }
      }
    }
    this._checkEnd();
  }
  _checkEnd() {
    const alive = this.players.filter(p => p.alive);
    if (this.rule === 'hp') {
      if (alive.length <= 1 || this.timeLeft <= 0) { this.finish(); return true; }
    } else {
      if (this.timeLeft <= 0 || alive.length === 0) { this.finish(); return true; }
    }
    return false;
  }
  finish() {
    if (this.state === 'done') return;
    this.state = 'done';
    let teamWin = null, teamsOut = null;
    if (this.teams) {
      teamsOut = this.teams.map(t => {
        const members = this.players.filter(p => t.ids.includes(p.id));
        const alive = members.filter(p => p.alive);
        const hp = alive.reduce((s, p) => s + p.hp, 0);
        const dmg = members.reduce((s, p) => s + (this.stats[p.id]?.dmg || 0), 0);
        const score = hp + alive.length * 40 + dmg * 0.6;
        return { name: t.name, color: t.color, ids: t.ids, alive: alive.length, total: members.length,
          hp: Math.round(hp), dmg: Math.round(dmg), score: Math.round(score) };
      });
      teamsOut.sort((a, b) => b.score - a.score);
      teamWin = teamsOut[0];
    }
    const results = this.players.map(p => {
      const st = this.stats[p.id] || { dmg: 0, heal: 0, dmgtaken: 0, words: 0, misses: 0 };
      const team = this.teams ? this.teams.find(t => t.ids.includes(p.id)) : null;
      const score = Math.round(p.hp + (p.alive ? 200 : 0) + st.dmg * 1.2 + st.heal * 0.8);
      return { id: p.id, name: p.name, emoji: p.emoji, color: p.color, faceTint: p.faceTint || '#ffffff',
        isBot: !!p.isBot, hp: Math.round(p.hp), alive: p.alive, dmg: Math.round(st.dmg), heal: Math.round(st.heal),
        words: st.words, score, team: team ? team.name : null, teamColor: team ? team.color : null,
        teamWon: !!(team && teamWin && teamWin.name === team.name) };
    });
    results.sort((a, b) => (Number(!!b.teamWon) - Number(!!a.teamWon)) || (b.score - a.score));
    results.forEach((r, i) => r.rank = i + 1);
    this.results = results;
    this.teamsOut = teamsOut;
    this.teamWin = teamWin;
    this.onEvent('done', { results, teams: teamsOut, teamWin });
  }
}

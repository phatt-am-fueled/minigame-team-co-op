// ── ตัวอย่างโครงคลาส Round สำหรับมินิเกมใหม่ (คัดลอกไปแก้ใน src/minigames/<ชื่อเกม>/) ──
// กติกา: คลาสนี้ต้องเป็น logic ล้วน — ห้าม import Three.js หรือแตะ DOM
// ดูของจริง: src/minigames/typing/TypingRound.js (สั้นสุด), AttackRound.js, boss/BossRound.js
//
// ชื่อคลาส/kind อาจตั้งเป็นอะไรก็ได้ แต่ต้องตรงกับที่คุณ branch ใน screens.js และ App.js

export class SampleRound {
  // ctx จาก registry.createRound(): { players, duration, onEvent, … }
  constructor({ players, duration = 60, onEvent }) {
    this.kind = 'sample';                    // ใช้ใน screens.js: if (round.kind === 'sample') …
    this.players = players.map((p) => ({ ...p }));   // [{ id, name, isBot, wpm, acc, emoji, color, faceTint, team? }]
    this.duration = duration;
    this.onEvent = onEvent || (() => {});
    this.state = 'idle';                     // idle → playing → done
    this.timeLeft = duration;
    this.stats = {};                         // ต้องมี stats[id].score ถ้าให้ scoreCards() ใช้
    this.results = [];
    this._acc = {};                          // ตัวจับเวลาส่วนตัวของ AI (ไม่ใช้ Date.now())
  }

  start() {
    this.state = 'playing';
    this.timeLeft = this.duration;
    for (const p of this.players) {
      this.stats[p.id] = { score: 0 };
      this._acc[p.id] = 0;
    }
  }

  // เรียกทุกเฟรมจาก App.js เฉพาะตอน state === 'playing' — dt เป็นวินาที (0.016–0.05)
  tick(dt) {
    if (this.state !== 'playing') return;
    this.timeLeft -= dt;

    // ตัวอย่าง AI: สุ่มจังหวะทำงานตาม wpm/acc ของแต่ละตัว
    for (const p of this.players) {
      if (!p.isBot) continue;
      this._acc[p.id] += dt;
      const every = Math.max(0.35, 60 / Math.max(10, p.wpm || 40) * 2.2);
      while (this._acc[p.id] >= every) {
        this._acc[p.id] -= every;
        if (Math.random() < (p.acc || 0.9)) this._score(p.id, 10);
      }
    }

    if (this.timeLeft <= 0) this.finish();
  }

  // ตัวอย่าง input จากผู้เล่นจริง (เรียกจาก screens.js/App.js เช่น ตอนคลิก/กดปุ่ม)
  action(id, payload) {
    if (this.state !== 'playing') return false;
    const ok = Math.random() < 0.9;          // แทนด้วยการตรวจกฎจริง
    if (ok) {
      this._score(id, 10);
      this.onEvent('hit', { id, payload });
    } else {
      this.onEvent('miss', { id, payload });
    }
    return ok;
  }

  _score(id, points) {
    if (!this.stats[id]) return;
    this.stats[id].score += points;
  }

  // จบรอบครั้งเดียว: ตั้ง state = 'done' แล้วยิง event 'done'
  finish() {
    if (this.state !== 'playing') return;
    this.state = 'done';
    this.timeLeft = Math.max(0, this.timeLeft);
    this.results = this.players
      .map((p) => ({ id: p.id, name: p.name, score: this.stats[p.id] ? this.stats[p.id].score : 0 }))
      .sort((a, b) => b.score - a.score);
    this.onEvent('done', { results: this.results });
  }
}

/* ──────────────────────────────────────────────────────────────
   ตัวอย่างการลงทะเบียน (src/minigames/registry.js):
     import { SampleRound } from './sample/SampleRound.js';
     case 'sample': return new SampleRound({ players: ctx.players, duration: ctx.duration, onEvent: ctx.onEvent });

   ตัวอย่างการเพิ่มโหมด (src/config/presets.js → MODES):
     { id: 'sample', name: 'Sample', icon: '🧪', color: '#0ea5e9', durSec: 60,
       desc: '…', rules: ['…'], variant: 'sample', teams: false },

   ตัวอย่าง event ใน beginGame() (src/app/App.js):
     onEvent: variant === 'sample' ? (ev, data) => handleSampleEvent(ev, data) : …
   และใน screens.js: gameScreen() → if (round.kind === 'sample') return sampleScreen(...)
   ────────────────────────────────────────────────────────────── */

# Adding a Minigame — คู่มือเพิ่มมินิเกมใหม่

คู่มือนี้พาทำมินิเกมใหม่ตั้งแต่ศูนย์จนเล่นได้ในล็อบบี้ โดยไม่ต้องแก้สถาปัตยกรรมหลัก  
ตัวอย่างในเอกสารใช้ชื่อเกมสมมติ **"Memory"** (`variant: 'memory'`)

> หลักการ: **logic ของเกมอยู่ในคลาส Round** · **หน้าตา HUD อยู่ใน screens.js** · **App.js ทำหน้าที่เป็นตัวเชื่อม**  
> อย่าเขียนกติกาเกมลงใน App.js หรือ screens.js โดยตรง

---

## 0. ภาพรวมว่าต้องแตะไฟล์ไหน

| ขั้น | ไฟล์ | ทำอะไร |
|---|---|---|
| 1 | `src/shared/config/presets.js` | เพิ่มโหมดใน `MODES` (ให้โผล่ในแผง CUSTOM + lobby) |
| 2 | `src/minigame/<game>/index.js` | สร้างคลาส Round (กติกา/lูป/ผู้ชนะ) |
| 3 | `src/minigame/registry.js` | ลงทะเบียน `variant → คลาส` |
| 4 | `src/app/App.js` | ต่อใน `beginGame()` / event handler / `drawGame()` (ถ้าต้องมีกล้อง/เอฟเฟกต์พิเศษ) |
| 5 | `src/app/screens.js` + `src/shared/ui/style.css` | HUD/หน้าจอเกมของโหมดใหม่ |
| 6 | `src/shared/game/world.js` (ถ้าจำเป็น) | ของประดับฉากในสนามแข่ง (`buildArena`) |
| 7 | ทดสอบ + อัปเดตเอกสาร | checklist ด้านล่าง |

---

## 1. เพิ่มโหมดใน `MODES` — `src/shared/config/presets.js`

```js
export const MODES = [
  // … โหมดเดิม …
  { id: 'memory', name: 'Memory', icon: '🧠', color: '#0ea5e9', durSec: 90,
    desc: 'เปิดไพ่จับคู่ให้ครบก่อนเวลาหมด',
    rules: ['คลิกไพ่ 2 ใบให้เหมือนกัน', 'จับคู่ได้ = +คะแนน', 'ครบ 90 วินาที ใครคะแนนสูงสุดชนะ'],
    variant: 'memory',          // สำคัญ: ต้องตรงกับ key ใน registry และที่ใช้ใน App.js
    teams: false },              // true ถ้าโหมดนี้ต้องแบ่งทีม A/B (มี teamNames/teamColors ด้วย)
];
```

- `id` = ค่าที่เก็บใน `settings.modeId` · `variant` = ชนิด engine ที่ใช้ (ใช้ใน `beginGame()`, `refreshModePanels()`, `readyZoneLayout()`)
- `icon`/`color` ใช้ในแผง CUSTOM (ปุ่มโหมด) · `desc`/`rules` แสดงในแผงข้อมูลฝั่งขวาของล็อบบี้และแผงตั้งค่า
- ถ้าโหมดมีค่าตั้งเพิ่ม (เช่น จำนวนไพ่) → เพิ่ม field ใน `DEFAULT_SETTINGS` และเพิ่มปุ่มใน `renderModePanel()` (`App.js`)

---

## 2. สร้างคลาส Round — `src/minigame/memory/index.js`

คัดลอกจาก `docs/examples/SampleRound.js` แล้วเขียนกติกาจริง โครงที่ระบบคาดหวัง:

```js
export class MemoryRound {
  constructor({ players, duration, onEvent }) {
    this.kind = 'memory';              // ใช้เลือก HUD ใน screens.js
    this.players = players.map(p => ({ ...p }));   // [{ id, name, isBot, emoji, ... }]
    this.duration = duration;
    this.onEvent = onEvent || (() => {});
    this.state = 'idle';               // idle → playing → done
    this.timeLeft = duration;
    this.stats = {};                   // ต้องมี stats[id].score ถ้าให้ scoreCards() ใช้
  }

  start() {
    this.state = 'playing';
    for (const p of this.players) this.stats[p.id] = { score: 0 };
    // สุ่มไพ่ ฯลฯ
  }

  tick(dt) {
    if (this.state !== 'playing') return;
    this.timeLeft -= dt;
    // เดิน AI ของ p.isBot (สุ่ม tiempo/ความแม่นจาก p.wpm, p.acc)
    // เช็คเงื่อนไขจบ → this.finish()
    if (this.timeLeft <= 0) this.finish();
  }

  // input จากผู้เล่นจริง (App/screens เรียกให้)
  flipCard(id, cardIdx) { /* ตรวจกฎ → onEvent(...) */ }

  finish() {
    if (this.state !== 'playing') return;
    this.state = 'done';
    this.timeLeft = Math.max(0, this.timeLeft);
    this.results = this.players
      .map(p => ({ id: p.id, name: p.name, score: this.stats[p.id]?.score || 0 }))
      .sort((a, b) => b.score - a.score);       // ดูรูปแบบ results ของ TypingRound/AttackRound
    this.onEvent('done', { results: this.results });
  }
}
```

### กติกาการเขียน Round
- **ห้าม import Three.js หรือแตะ DOM** ใน cls Round (pure logic) → จะย้ายไปรันบน server ได้ในอนาคต
- ฟิสิกส์/เวลา: ใช้ `dt` ที่ระบบส่งให้ `tick(dt)` เท่านั้น (ไม่ใช้ `Date.now()`/`setInterval`)
- ผู้เล่น **ห้ามถูกลบ** ออกจาก `this.players` — ถ้ามี "ตาย/หมดสิทธิ์" ให้ใช้ field เช่น `alive:false` (ดู `AttackRound`)
- ใช้ `this.onEvent(type, data)` แจ้งเหตุการณ์ให้ App ไปเล่น effect/HUD
- จบรอบ **ครั้งเดียว**: ตั้ง `this.state = 'done'` แล้วยิง `this.onEvent('done', {...})` (กันเรียกซ้ำ)
- รูปแบบ `results`: array ของ `{ id, name, score, … }` เรียงคะแนนมาก→น้อย (ใช้ต่อกับโพเดียม/ตารางคะแนน)
- โหมดทีม: ส่ง `teams` เข้า constructor → ตอนจบส่ง `{ results, teams, teamWin }` (ดู `AttackRound`)
- ข้อความทุกอย่างที่ผู้เล่นเห็น = **ภาษาไทย** (หลีกเลี่ยงการผสมอังกฤษใน UI ยกเว้นศัพท์เทคนิค/ชื่อโหมด)

---

## 3. ลงทะเบียน — `src/minigame/registry.js`

```js
import { MemoryRound } from './memory/MemoryRound.js';
import { TypingRound } from './typing/TypingRound.js';
// …

export const ROUND_CLASSES = {
  // … ของเดิม …
  memory: MemoryRound,
};

export function createRound(variant, ctx) {
  switch (variant) {
    // … เคสเดิม …
    case 'memory':
      return new MemoryRound({ players: ctx.players, duration: ctx.duration, onEvent: ctx.onEvent });
    default:
      // fallback: ยังไม่มีเกมของ variant นี้ → เล่นโหมด normal แทนพร้อม warn
      return new TypingRound({ words: ctx.words, duration: ctx.roundSec, players: ctx.players, onEvent: ctx.onEvent });
  }
}
```

`ctx` ที่ส่งเข้ามามี: `{ words, roundSec, duration, rule, teams, initialTier, bossHp, bossLeftIds, bossRightIds, players, onEvent }`

---

## 4. ต่อเข้า `App.js`

### 4.1 เริ่มเกม — `beginGame()`
- `const dur = variant === 'normal' ? ROUND.sec : settings.duration;` → ถ้าอยากให้ค่าเริ่มต้นไม่เท่ากัน เพิ่มเงื่อนไข (เช่น `variant === 'memory' ? md.durSec : …`)
- `roster` ถูกส่งเข้า `createRound` แล้ว — ถ้าโหมดคุณมี field เฉพาะ (เช่น ทีม) ให้ใส่ใน `roster` ตรงนั้น
- วางตำแหน่งบนเวที: `arenaPositions(readyPlayers, variant, teams)` — ถ้าโหมดใหม่ต้องการผังเฉพาะ ให้เพิ่ม branch คล้าย `bossPositions()`
- ซ่อน/โชว์ของฉาก: - `bossObj.visible = variant === 'boss'` → เพิ่มการเปิด/ปิดของตกแต่งของคุณถ้ามี

### 4.2 รับ event — สร้าง `handleMemoryEvent(ev, data)` แล้วส่งเข้า `onEvent` ใน `createRound` call
```js
// ใน beginGame()
onEvent: variant === 'boss' ? (ev, data) => handleBossEvent(ev, data)
      : variant === 'memory' ? (ev, data) => handleMemoryEvent(ev, data)
      : (ev, data) => handleAttackEvent(ev, data),
```

```js
function handleMemoryEvent(ev, data) {
  const r = round;
  if (ev === 'flip') { /* เล่นเสียง/animation ไพ่ */ }
  if (ev === 'done') {
    gameState = 'done';
    setupMemoryResultsScene(data);      // อย่างน้อยให้เรียกแบบเดียวกับ onRoundDone(data)
  }
}
```

### 4.3 หน้าจอเกม — `drawGame()` + `animate()`
- `drawGame()` เรียก `S.gameScreen({...})` — ใน `screens.js` เพิ่ม branch `if (round.kind === 'memory') return memoryScreen(...)`
- `animate()`: หลัง `round.tick(dt)` มีลูป `S.refreshHUD(...)` — ถ้า HUD ต้องอัปเดตบ่อย ให้จัดการใน `refreshHUD` (ดู `refreshAttackHUD`/`refreshBossHUD`)
- input ของผู้เล่นจริง (คีย์บอร์ด/คลิก) — ดู `bindTyping` / `bindBoss` ท้าย `screens.js` และจุดที่ `drawGame()` เรียก `S.bind…`

### 4.4 รีเซ็ตตอนออกจากเกม
- `quietToHome()` / `clearFx()` / `resetCharacterState()` — ถ้าโหมดมี object 3D เพิ่มเติม ให้ซ่อน/รีเซ็ตใน `animate()` หรือตอน `beginGame`/`quietToHome`

---

## 5. HUD/หน้าจอ — `src/app/screens.js` (+ `style.css`)

- `gameScreen({ players, cards, round, state, countdown, me, spectators, selectedTier })` — เลือกเลย์เอาต์ตาม `round.kind`:
  - `'typing'` → ช่องคำกลางจอ (ดู `roundWordUI`)
  - `'attack'` → การ์ดผู้เล่น + คำ 5 ระดับ (`refreshAttackHUD`)
  - `'boss'` → `bossScreen` แยกซ้าย/ขวา
  - **เพิ่ม** `round.kind === 'memory'` → เขียน `memoryScreen()` ของคุณเอง (สร้าง DOM ผ่าน `el()` จาก `ui.js`)
- `refreshHUD(uiRoot, { round })` — อัปเดตตัวเลข/สถานะทุกเฟรม (ต้อง idempotent ไม่สร้าง DOM ใหม่ทั้งจอทุกครั้ง)
- `state === 'countdown'` → แสดง overlay นับ 3-2-1 (มีคลาส `.countdown` ให้ใช้)
- `state === 'done'` → ตารางคะแนน (`buildBossResults` เป็นตัวอย่าง)
- CSS: ใช้ตัวแปรสี/เงาแบบ neo-brutalist เดิมใน `style.css` (ขอบดำหนา, hard shadow, ตัวหนา, สีสด) — ตั้งชื่อคลาสขึ้นต้นด้วย `mem-` กันชน

---

## 6. ฉาก 3D (ถ้าต้องการ)

- `src/shared/game/world.js` → `buildArena()` สร้างสนามกลางที่ใช้ร่วมกัน (เวทีม่วง + บูท 4 มุม + หลุม 10 ตำแหน่ง `PODS`) — ถ้าโหมดใหม่อยู่บนสนามเดียวกันก็ไม่ต้องแก้อะไร
- อยากได้ของประดับเฉพาะโหมด: เพิ่ม group ใน `buildArena()` แล้วเปิด/ปิดใน `beginGame()` ตาม `variant` (เหมือน `bossObj`)
- ตัวละคร/โมเดลใหม่: `src/shared/game/character3d.js` (ต้องทดสอบประสิทธิภาพ เพราะมี 10+ ตัว)

---

## 7. เช็กลิสต์ทดสอบก่อนเปิด PR

- [ ] `npm run dev` → เข้าห้องโหมดใหม่จากแผง CUSTOM ได้ (ปุ่มโหมดแสดงชื่อ/ไอคอน/กติกาถูก)
- [ ] โฮสต์ยืน **READY** → กด **START GAME** ที่แผงขวา → หน้าจอ capture นับถอยหลัง 4 วิ → เล่นได้จริง → จบ → ขึ้นผล/โพเดียม → กลับ lobby ได้
- [ ] เล่นแบบ **ไม่พร้อม** (spectator) แล้วไม่พัง
- [ ] ทดสอบรอบที่มีผู้เล่น 2+ คน (ถ้าโหมดรองรับ) หรือใช้ `round.players` จำลองใน console → คะแนน/ผู้ชนะถูกต้อง
- [ ] กดออกกลางเกม (Esc / ปุ่มย้อนกลับ) แล้วเข้าใหม่ได้ ไม่มี state ค้าง
- [ ] ไม่มี error ใน DevTools console
- [ ] `npm run build` ผ่าน
- [ ] อัปเดตเอกสาร: `README.md` (ตารางโหมด) + `docs/ARCHITECTURE.md` (event ใหม่ ถ้ามี)

## 8. ข้อควรระวัง (Do / Don't)

| ✅ ควรทำ | ❌ หลีกเลี่ยง |
|---|---|
| เก็บกติกาใน Round class | เขียน if/else กติกาใน App.js หรือ screens.js |
| ใช้ `dt` ใน `tick()` | `setInterval` / `Date.now()` ใน Round |
| `onEvent` แจ้งเหตุการณ์ แล้วให้ App เล่น effect | เรียก Three.js/DOM จากใน Round |
| ข้อความ UI ภาษาไทย กระชับ | ใส่ข้อความอังกฤษยาวในหน้าเกม |
| เพิ่ม CSS class นำหน้าด้วยชื่อโหมด | แก้ class กลาง (`.card`, `.btn`, `.pill`) ที่โหมดอื่นใช้ |
| เพิ่ม dependency เมื่อจำเป็นจริงและปรึกษาทีมก่อน | ดึง library หนัก ๆ (physics/state framework) มาเพื่อเกมเดียว |
| ทดสอบ spectator + ผู้เล่นหลายคน (ถ้ารองรับ) | ทดสอบแค่ทางเดียวแล้วเปิด PR |

## 9. เกี่ยวกับโหมดออนไลน์ (PartyServer multiplayer)

 multiplayer v1 รองรับเฉพาะ **โหมดพิมพ์เร็วปกติ (`variant: 'normal'`)** — โหมดอื่นในห้องที่มีผู้เล่นหลายคนจะถูกบล็อกที่ปุ่ม START พร้อมข้อความ  
ถ้าจะทำให้มินิเกมใหม่ออนไลน์ได้ ต้องออกแบบการ sync ผ่าน server (`server/index.js` — ดูหัวข้อ 7.5 ใน `docs/ARCHITECTURE.md`):
1. เพิ่ม variant ที่รองรับใน `server/index.js` (ตอนนี้ `MODE_VARIANTS` มี normal/attack/team/boss แต่ game loop รองรับแค่ normal)
2. กำหนดข้อความ/สถานะที่ต้อง sync (ตำแหน่ง, คะแนน, HP, ผู้ชนะ) + ใครเป็นเจ้าของ state (server หรือ client)
3. เพิ่ม event ใน protocol (`score`/`result` เป็นตัวอย่าง) และส่งจาก client ตอน `state === 'playing'`/`done`
4. เตรียม fallback ฝั่ง client เผื่อหลุดจาก server (`netResultFallback` เป็นตัวอย่าง)

ระหว่างที่ยังไม่รองรับออนไลน์: โหมดนั้นยังเล่นได้ปกติเมื่อเล่นคนเดียว (รวมถึงห้องออนไลน์ที่มีคนเดียว)

มีคำถามเรื่องโครงสร้าง → ดู `docs/ARCHITECTURE.md` หรือเปิด issue ถามใน repo

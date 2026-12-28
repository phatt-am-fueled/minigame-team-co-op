# Architecture — ภาพรวมระบบ

เอกสารนี้สรุปว่าโค้ดแต่ละส่วนทำอะไร และรอบเกม (round) ไหลยังไง เพื่อให้ทีมเพิ่มฟีเจอร์/มินิเกมได้โดยไม่พังของเดิม

## 1. ภาพรวม

```text
index.html
  └─ src/main.js            import style.css + App.js
       └─ src/app/App.js    "สมอง" ของเกม (state machine + 3D loop + wiring ทุกอย่าง)
            ├─ config/presets.js        ข้อมูลตั้งต้น: MODES, WORD_TIERS, WORDS, ตัวละคร, DEFAULT_SETTINGS
            ├─ game/world.js            ฉาก 3D: lobby, arena, podium
            ├─ game/character3d.js      ตัวละคร chibi 3D + ป้ายชื่อ/มงกุฎ/ป้ายพร้อม + ทา texture ลายผิว
            ├─ game/emoji-render.js     อีโมจิ → canvas texture
            ├─ game/skinPatterns.js     ลายผิว 26 แบบ (procedural canvas tile) + dataURL ตัวอย่าง
            ├─ app/screens.js           หน้าจอ HTML ทั้งหมด (home, customize, lobby HUD, game HUD, results)
            ├─ app/ui.js                helper: el(), ScreenManager, toast(), confetti()
            └─ minigames/registry.js    variant → คลาส Round (TypingRound / AttackRound / BossRound)
```

**หลักคิดสำคัญ:** แยก 3 ชั้น
| ชั้น | ไฟล์ | หน้าที่ |
|---|---|---|
| กติกาเกม (logic ล้วน ไม่แตะ DOM/3D) | `src/minigame/**` | คิดคะแนน/HP/เวลา/ผู้ชนะ ผ่าน `onEvent` |
| นำเสนอ (DOM/HUD) | `src/app/screens.js` + `style.css` | วาดหน้าจอตาม `round` และ `gameState` |
| โลก 3D + การเชื่อมทุกอย่าง | `src/app/App.js` + `src/game/**` | ฉาก ตัวละคร กล้อง effect และเรียกใช้ Round |

## 2. State machine ใน App.js

`phase` (หน้าจอหลัก):
```text
home ──► customize ──► lobby ──► game ──► results ──► lobby
  └────► join ───────► customize
```

`gameState` (เฉพาะช่วง `phase === 'game'`):
```text
countdown (3.2 วิ) ──► playing ──► done (podium + ตารางคะแนน)
```

- `beginGame()` — อ่าน `modeDef().variant`, จัด ready/spectator, จัดทีม, วางตำแหน่งตัวละคร (`arenaPositions()` / `bossPositions()`), สร้าง `round = createRound(variant, …)` แล้วเข้า `countdown`
- `animate()` — ทุกเฟรม: `round.tick(dt)` เมื่อ `playing` → เรียก `S.refreshHUD()` เป็นระยะ
- event จาก Round (`onEvent(ev, data)`) → เข้า `handleAttackEvent()` หรือ `handleBossEvent()` → เล่น effect 3D (hit, projectile, burst), อัปเดต HUD, และจบรอบที่ event `done` (`onRoundDone` / `onBossDone`)
- `setupResultsScene()` / `setupBossResultsScene()` → โพเดียม + กล้อง → กลับ lobby

## 3. สัญญา (contract) ของ Round

ทุกมินิเกมเป็นคลาส JavaScript ธรรมดา (ไม่ import Three.js / DOM) โครงขั้นต่ำ:

```js
export class ExampleRound {
  constructor({ players, duration, onEvent }) {
    this.kind = 'example';         // ใช้ใน screens.js (branch HUD) และ App.js
    this.players = players;        // [{ id, name, isBot, wpm, acc, emoji, color, team? }]
    this.onEvent = onEvent || (() => {});
    this.state = 'idle';           // idle → playing → done
    this.timeLeft = duration;
  }
  start() { this.state = 'playing'; }        // เรียกหลัง countdown จบ
  tick(dt) { /* ลดเวลา/เดิน AI/เช็คจบ → เรียก onEvent(...) */ }
  // รับ input ของผู้เล่นจริง (เรียกจาก App/screens) เช่น typeChar(id, ch), press(id, key)
  // จบรอบ: this.results = [...]; this.state='done'; this.onEvent('done', { results });
}
```

ดูตัวอย่างจริง: `src/minigame/typing/TypingRound.js` (เล็กสุด ~85 บรรทัด) · `AttackRound.js` · `boss/BossRound.js`  
ดูโครงเริ่มต้น: `docs/examples/SampleRound.js`

### event ที่มีอยู่
| Round | event | ความหมาย |
|---|---|---|
| TypingRound | `char`, `word`, `done` | พิมพ์ถูก/ผิด, ครบคำ, จบรอบ (`{results}`) |
| AttackRound | `pick`, `unpick`, `char`, `wrong`, `word`, `miss`, `heal`, `attack`, `damage`, `elim`, `lock`, `unlock`, `done` | ทุกอย่างเกี่ยวกับ HP/โจมตี/คัดออก; `done` ส่ง `{results, teams, teamWin}` |
| BossRound | `mStart`, `mFail`, `bossHit`, `bossTelegraph`, `bossFiring`, `bossAttack`, `teamQuiz`, `teamQuizDone`, `done` | ภารกิจ/ดาเมจบอส/การโจมตีฝั่งหลบ; `done` ส่ง `{results, winner, bossHp, leftHp, …}` |

## 4. `round` ที่ผูกกับ UI/3D (ข้อตกลงร่วม)
- `round.kind` → `'typing' | 'attack' | 'boss'` (ใช้เลือกเลย์เอาต์ HUD ใน `screens.js` และเงื่อนไขใน `App.js`)
- `round.players` — array ผู้เล่นพร้อม id เดียวกับ `players` ใน lobby (`'you'` = ผู้เล่นเครื่องนี้/โฮสต์; ล็อบบี้ปัจจุบันมีผู้เล่นจริงเพียงคนเดียว ไม่มีบอท)
- `round.state`, `round.timeLeft`, `round.results`, `round.winner`, `round.teamsOut`, `round.teamWin`, `round.stats[id].score`
- `scoreCards()` ใน App.js ใช้ `round.stats` / `round.players[].hp` วาดการ์ดคะแนนบน HUD

## 5. ข้อมูลตั้งต้น — `src/shared/config/presets.js`
| export | ใช้ทำอะไร |
|---|---|
| `TOP_MODES` | โหมดหลัก 2 โหมด: `typing` (พิมพ์เร็ว — มีโหมดย่อย) · `boss` (Fight Boss — โหมดแยก) |
| `MODES` | รายการโหมด/โหมดย่อย — `id` (normal/attack/team/boss เดิม), `group` (`typing`/`boss`), `name` (ปกติ/Deadmatch/Team Fight/Fight Boss), `icon`, `color`, `durSec`, `desc`, `rules`, `variant`, `teams`, `teamNames`, `teamColors`; helper `topModeOf(mode)`, `modeLabel(mode)` |
| `DEFAULT_SETTINGS` | ค่าเริ่มต้น: `modeId`, `teamRule`, `duration`, `bossHp` |
| `WORD_TIERS`, `WORDS_BY_TIER`, `WORDS` | คำ 5 ระดับสำหรับ Attack/Team และคำโหมดปกติ |
| `BOSS_HP_CHOICES` | ตัวเลือก HP บอสในแผง CUSTOM |
| `PRESETS`, `EMOJI_CHOICES`, `COLOR_CHOICES`, `FACE_TINTS`, `PATTERNS` | ตัวละคร/หน้าตาเริ่มต้น — `EMOJI_CHOICES` 31 หน้า (3 หมวด), `FACE_TINTS` 12 สี, `PATTERNS` = `SKIN_PATTERNS` 26 ลาย (texture ทาบหัว/ตัว/แขน/ขา ผ่าน `bodyMat.map`+`legMat.map`) |

## 6. ฉาก 3D — `src/shared/game/world.js`
- `buildBooth()`, `buildLobby(mode, settings)`, `buildArena()`, `createResultPodium()`
- **โซนในล็อบบี้:** `READY_ZONE {x:0,z:2.0,w:11.4,d:6.4}` + `READY_CHAMFER 1.8` → **ลานไม้แปดเหลี่ยมขอบมน (Circular Beach Deck v9)** กลางเกาะ (โหมดทีม/บอสแบ่งซ้าย A / ขวา B ด้วยตาข่ายกลางลาน x = 0) · `inReadyZone` ตรวจเป็นรูปแปดเหลี่ยม (มุมเฉียงพ้นเขต) · สล็อตเกิด `SPAWN_SLOTS` z≈10.55–11.15 บนทรายหน้าลาน · ไม่มีแผ่น START/CUSTOM บนหาด (อยู่บนแผงขวาทั้งหมด)
- `clampLobby(x,z)` จำกัดพื้นที่เดิน, `lobbySpawnSlot(i)` ช่องเกิด 12 ช่อง, `readyLaneOf(p)` → `'A'|'B'|null` (ซ้าย/ขวาของตาข่ายกลางลาน), `readyLaneSpot(lane,k)` → ช่องยืน 2×5 ต่อฝั่ง · รั้วเชือกเสาหลายต้นรอบขอบลานกว้าง (เว้นช่องทางเข้าหน้ากลาง 3.8 ยูนิต) · ready เป็นแบบเรียลไทม์ (ยืนบนลาน = พร้อม, เดินออก = หลุดทันที)
- `rebuildLobbyModePanels(lobby, mode, settings)` → `rebuildReadyZone` อัปเดต **มงกุฎจาง + แถบไฟนีออน + ตาข่าย/ป้าย/ธง** บนลาน READY ตามโหมด (เขียวมินต์ #2BFFD0 / ซ้ายแดง-ขวาน้ำเงิน / ซ้ายฟ้า-ขวาแดง) โดยไม่สร้างฉากใหม่ — **ไม่มีตัวหนังสือดำกลางพื้นและไม่มีป้ายไม้ตั้งพื้นข้างลานแล้ว** — แสดงคำโหมดบน **แผ่นป้ายพื้นเข้มแบบ hero card** (`readyDeckPlateTexture`: rounded rect #1b2730→#0B0B12 + accent glow/shadow + accent border 13px + inner white line + grid จาง, plane กว้าง w×ลึก w×0.625 ที่ y .074) ซ้อนด้วยคำตัวหนังสือขาวสว่างเรืองแสง (`readyDeckLabelTexture`: มงกุฎขาว+ขอบ accent, ตัวอักษรขาว #fff ขอบ accent + shadowBlur accent, ขีด accent + ดาว 3 ดวง, plane กว้าง wl×ลึก wl×0.97 ที่ y .08 → ชดเชยกล้องก้มต่ำ): โหมดปกติ `READY` (แป้น 5.35 / คำ 4.45, สีเขียวมินต์), โหมดทีม/บอส `TEAM A` / `TEAM B` ครึ่งละชุด (แป้น 4.45 / คำ 3.5) — แทนป้ายไม้ `addWoodSign` ที่ลบออกจาก rebuildReadyZone; แถบไฟนีออน (`addNeon`: CatmullRom closed ตามขอบแปดเหลี่ยม + TubeGeometry แกน 0.048 สว่าง + ฮาโล additive 2 ชั้น) วิ่งรอบขอบในโหมดปกติ หรือครึ่งซ้าย/ขวาแยกสีในโหมดทีม/บอส; `setReadyZoneEnergy(lobby, readyCount)` (เรียกทุกเฟรมใน lobby loop) → `userData.readyEnergy 0..1` (count/3) ทำให้ `isReadyGlow` (นีออน + ออร่าใต้ลาน) สว่างขึ้นเมื่อมีคนยืนพร้อม; ธงเล็ก 2 ต้นด้านหลังลาน (x ±2.85, z RZ.z−hd−0.82)
- **`buildReadyDeck` (v9):** ฐานExtrudeแปดเหลี่ยมเตี้ย (hw+0.26, top y .05) + แผ่นไม้ระแนง Extrude (hw 5.7, hd 3.2, chamfer 1.8, top y .06; `deckPlankTexture` โทนไม้ซีด #e6c79a..#f0d8b4, UV ระดับโลก repeat 1/7.4 × 1/3.2) + กรอบไม้ ShapeGeometry ring (y .068) + ขั้นบันได 2 ขั้นหน้า (z 5.6/5.94) + เสาไม้เตี้ย 10 ต้น (8 มุมแปดเหลี่ยม + 2 ข้างช่องเข้า x ±1.9) ราวเชือกป่าน TubeGeometry 9 ช่วง เปิดช่องเข้ากลาง 3.8 หน่วย; helper `readyOctagonPts`/`readyOctagonShape`
- ฉากประกอบ: ลานไม้ + รั้วเชือก (`buildReadyDeck`), ท่าเรือกลางอ่าว + เรือสปีดโบ๊ทผูกท่า/เรือพาย, เรือหัวโทงฝั่งขวา, โขดหินมนขนาบท่าเรือ, โฟมคลื่นริมหาด, ร่ม/เก้าอี้/โต๊ะเครื่องดื่มริมซ้าย, ปาล์มเอน + ปราสาททราย/ผ้าเช็ดตัว/ลูกบอลริมขวา
- ฉากโทนทะเล: อ่าวเสี้ยว `shoreZ(x)`, ท่าเรือไม้, เกาะ+ประภาคาร, เรือใบ, เมฆ, พระอาทิตย์, พร็อพชายหาด — กล้องล็อบบี้ก้ม 27.5° (`CAM_OFFSET_Y/Z` ใน App.js) เพื่อเห็นหน้าตัวละครชัดและให้เส้นขอบฟ้าติดขอบบน

### 6.1 หน้าต่างแต่งตัว (customize v4 — ทรานซิชันลื่น + UI ลอยตามตัว)
- **เข้า/ออก:** `renderCustomize(from)` เฟดหน้าเดิมออก → `startBoothTween(customBoothPose(), 0.62, showCustomizeScreen)` เลื่อนกล้อง ortho + ตัวละคร (previewChar ตัวเดิม) ไปจุดยืนหน้าแต่งตัว → ค่อยสร้างเมนู (`showCustomizeScreen`) พร้อม CSS animation; กด ✓ → `leaveCustomize()` เพิ่ม `.leaving` ให้เมนูเฟด → tween กลับ `homeBoothPose()` (0.5 วิ) → ค่อยเรียก `renderHome()` / `renderJoin()`. `boothAnim; leavingCustomize` กันกดซ้ำ/ESC ระหว่างเปลี่ยนฉาก
- **กล้อง booth:** `cameraView('booth')` ตั้ง `orthoCam.zoom = 3` (บ้าน), `controlsO.minZoom = 1.2, maxZoom = 10`; `customBoothPose()` คำนวณ zoom ≈ (`0.48 × 2×FRUST / 3.2`), คง `previewX = 0` (ตัวละครยืนกลางแท่น) แล้วเลื่อน `target.x`/`camPos.x` ของกล้องให้พิกัดโลก x=0 ไปอยู่กึ่งกลางพื้นที่ว่างซ้ายของแผง (คำนวณจากความกว้างแผงจริง — ตรงกันทุกความกว้างจอ 1280→1920+)
- **UI ลอยตามโมเดล (`updateCustomizeAnchors()` ทุกเฟรม):** project ตำแหน่ง previewChar ด้วยกล้อง → CSS vars บน `.screen.custom`: `--pv-x` (feet x / แถบแอคชั่น), `--pv-feet-y` (ใต้เท้า), `--pv-left`/`--pv-right` (ขอบซ้าย-ขวาตัว) ให้ `.dice-btn`, `.custom-dock` เกาะตำแหน่งจริง (ไม่ทับโมเดล); resize ระหว่างหน้าแต่งตัวจะ snap pose ใหม่
- **ช่องชื่ออยู่ในหน้าต่างเมนู (`.custom-name-row` บนสุดของแผง ข้างแท็บ)** — พิมพ์แล้วป้ายชื่อ 3D เหนือหัวโมเดลอัปเดตตามทันที (ไม่มีป้าย HTML ลอยซ้อน) · **🎲 สุ่มลุค** อยู่ล่างซ้ายนอกโมเดล (สุ่ม emoji/color/faceTint/pattern + ตั้งชื่อสุ่มถ้ายังว่าง + หมุนโชว์ 360°) · **แถบแอคชั่นใต้เท้า:** ↺/↻ หมุน 45° แบบ smooth (`previewYawTarget`), กระโดด (`hopCharacter(previewChar, 0)` — ไม่สะสม tilt), ดีใจ (`celebrate` 1.5 วิ + กระโดดเบา ๆ), หมุนโชว์ (`previewYawAnim` 0→2π ease-out จบกลับทิศเดิม)
- **แผงขวา 3 แท็บ:** ① ใบหน้า (preset 4 ชิป + emoji 31 แบบ การ์ดวงกลมพาสเทลตามสีเส้นหน้า, การ์ด selected เหลือง, tooltip ชื่ออารมณ์) ② สี (tint 12 + body 12 วงกลมแถวละ 6) ③ ลวดลาย (26 แบบ + ภาพตัวอย่างจาก `skinPatternDataURL(id, bodyColor)`)
- เลือกของ → `onChange(patch)` → App `setPreview(profile, keepX)` (สร้างตัวละครใหม่ เก็บมุมหมุนเดิม + ซ่อน 3D nametag); `customizeScreen` เก็บ `cur` แล้ว `refresh()` วาดการ์ด/สวอชใหม่
- **ลายผิว:** `applyPatternTexture(bodyMat, legMat, pattern, bodyColor)` ทา CanvasTexture (tile 512) บน `bodyMat` (หัว/ลำตัว/แขน/หู/จุก) + `legMat` (ขา) ผ่าน `bodyMat.map` / `legMat.map` ตาม `SKIN_PATTERN_REPEAT`

### 6.2 ฉากหาด (& ลากกล้องได้ทุกหน้า)
- **ฉาก lobby v7 — Tropical Atoll × Tiki Beach Festival (world.js):**
  - เกาะเขตร้อนทรงกลมกลางทะเล 360°: `atollShape(scale)` สร้างเส้นรอบเกาะเรียบด้วย Catmull-Rom closed (ด้านหลังใช้ `shoreZ` เดิมให้ท่าเรือ/เรือ/ทุ่นเดิมเข้ากัน) → `buildAtollIsland` (ShapeGeometry ทราย + UV 0.055) และ `buildAtollOcean` (ผืนทะเล 420×420 vertex color เข้มไกล→ฟ้าใสใกล้ + แถบโฟม/น้ำตื้น 4 ชั้น `.isShoreFoam` เต้นจังหวะ + คลื่นเส้น foam 16 เส้น + ประกายน้ำ 42 จุด) — แทน sand plane + buildOcean เดิม
  - `clampLobby`: เพิ่มวงรีกันตกขอบเกาะด้านหน้า/ข้าง (center z 3.4, RX 14.2, RZ 9.45) ทับบนกติกา shoreZ/pier funnel เดิม — spawn/ลาน READY/ทางเดินเดิมใช้ได้
  - **จัดวางแบบ Negative Space 40% + พร็อพ 2 กลุ่ม + พาสเทล (v8):**
  - **ด้านหน้า/กลางเวทีโล่ง:** เอา festival arch, คบเพลิง, เสาไฟ+ไฟประดับทางเข้า, ลูกโป่ง, เต็นท์, มุมปิกนิก/เสื่อ/กล่องเย็นกลางทาง, ร่มฟ้า/เก้าอี้ขวาหน้า และของกระจายตามขอบออกทั้งหมด — เหลือเพียงรอยเท้าจาง ๆ (`.addFootprints` opacity .24) จากจุดเกิดถึงบันได READY
  - **กลุ่มซ้าย (8–10 นาฬิกา):** `addTikiBar(-8.9,8.25)` (หลังคาจาก cream/stripe, ไม้ไผ่โทนน้ำตาลอ่อน, ป้าย TIKI BAR ครีม) + `addCrateStack` + `addCooler` + `addUmbrella` ชมพูพาสเทล (-11.6,5.85) + `addDeckChair` 2 ตัว (ครีม/ฟ้าอ่อน) + `addDrinkTable` + ปาล์มคู่ด้านหลัง (-12.75,3.5 สูง / -11.75,4.05 เตี้ย) + พุ่มไม้ 2 จุด
  - **กลุ่มขวา (2–4 นาฬิกา):** `addSurfRack(9.15,8.35)` บอร์ดพาสเทล (ฟ้า/ครีม/คอรัล) + `addBeachTowel` ฟ้า-ครีม + `addSandcastle` ทรายอมเบจ + `addBeachBag` ครีม + ลูกบอลพาสเทล + ปูโทนคอรัล + `addHammock` ลายพาสเทล + `addLifeguardTower` (หลังคาคอรัลอ่อน) + ปาล์มคู่ด้านหลัง (12.85,3.3 / 11.85,3.85) + พุ่มไม้ 2 จุด + ห่วงยางพาสเทลลอยน้ำ 2 อันข้างกลุ่ม (13.4,10.05 / 14.2,9.15)
  - **ปาล์มบนเกาะเหลือ 4 ต้น (2 คู่):** ลบปาล์มหัวหาด 4 ต้นและปาล์มวงแหวน ±14.2 ออก — เปิดโล่งด้านหน้าและด้านหลังตรงท่าเรือ
  - **ลด saturation:** พาเลตต์พาสเทล/เอิร์ธโทนใน helper: sandcastle (#ecd39a/#d9b77c), beach ball (#f1d68a/#e8a598), bunting 6 สีพาสเทล, hammock stripe 4 สีพาสเทล, lifeguard roof/flag (#e3a09a/#e8a598), Tiki bar wood/thatch/sign/stools, bar drinks, surf rack boards/sign/life-ring, crates, drink table, cooler (#9fc3d4), footprints (#b59a72 opacity .24) — สีสดเหลือเฉพาะลาน READY (มินต์/แดง-น้ำเงิน/ธง) และตัวละครผู้เล่น
  - **ฉากหลังคงเดิม:** ท่าเรือ+เรือ+โขดหิน, ไลฟ์การ์ด, เปลญวน, เกาะไกล+ประภาคาร, เกาะเล็กในน้ำ 4 เกาะ, โฟม/ทะเล 360°

- **ฉาก lobby v10 — แสง สี และดีเทล (feat/lobby-light-color-detail):**
  - **แสง/เงา (App.js):** Ambient #ffe8c4 0.3 · Hemisphere #c4ebff/#f2c778 0.58 · Sun Directional #fff1cf 3.0 ตำแหน่ง (13,16,−3.5) map 2048 shadow camera ±21 far 62 bias −0.00045 normalBias 0.028 → เงาเฉียงชัดแต่ไม่ทึบ (v10.1 ปรับตามฟีดแบ็ก: โทนสดใสขึ้น) · Ambient #fff6e6 0.5 · Hemisphere #dff4ff/#ffe3a8 0.8 · rim #cfeeff 0.7 · fill #fff4de 0.75 (2,6,14) · exposure 1.14; background gradient #0a57a6→#0f8bd6→#35b4ea→#bfeafb, fog #cfeeff 40..145
  - **สีธรรมชาติ (world.js):** ทรายอุ่นทอง (beachSandTexture gradient #ecc073→#f6d48e→#fadc9d→#eec67b + ริ้วทราย 34 เส้น/`ลอนสั้น 46`+ grains; sandMat color #ffe4ae) · ทะเล 360° สีฟ้าลึก→เขียวมรกต→น้ำใส (#8ff5e0→#0fa5a8→#0a4a9c, tt<0.3 teal) + roughness .2 metalness .22 · skyDome ไล่ฟ้าเข้มขึ้น · ใบปาล์มเขียวสด #12b76a/#2ed47f · พื้นลานไม้โทนน้ำตาลอุ่น (deckPlankTexture #c68a4f..#daa56c, topMat #ffe9d2, ฐาน #6b4526, กรอบ #7d512c, เสา #7a5636) 
  - **Scene transition กลับหน้า home (v11.1 · reverse):** `beginHomeTransition(runRender)` — คลื่นย้อนกลับ `swSweepDown .9s` (วิ่งลงมาจากขอบบน → ปกคลุมช่วง 40–65% → ไหลลงพ้นจอ) + sfx.leave() · swap ที่ 0.45s → renderHome + `startBoothTween(homeBoothPose, 0.62)` จากมุมสูง/กว้าง (camPos +1.5y/+2.4z, zoom ×0.7) ถอยลงจุดปกติ · home panel slide-in (body.intro-home, translateX −56px) ที่ 0.66s · จบ 1.18s · skip ด้วย pointerdown/keydown → กระโดดจบ tween ทันที (skipSceneIntro เป็นตัวกลางให้ทั้ง lobby/home) · **panel slide-in (v2):** ไม่มี sea rail แล้ว (ผู้ใช้ feedback: พื้นที่เติมดูเหมือนโหลดไม่เสร็จ) — `body.intro-lobby` ซ่อน `.lobby-hud` เฉพาะช่วงคลื่นคลุมจอ (begin → swap+60ms) แล้วเลิก class ทันทีที่คลื่นเปิด → เมนูเลื่อนเข้าปกติ (opacity .4s, translateX 64px / มือถือ translateY, .5s) ระหว่างกล้องยังบินลง (1.0s) จึงไม่เห็นแถบขวาโล่ง · แถบหลังแผงกันไว้ด้วย `body.intro-lobby { background: #0a57a6 }` เฉพาะช่วงสั้น ๆ ก่อนแผงเลื่อนทับ · pointer-events:none กันคลิกปุ่มที่ยังมองไม่เห็น

**Audio settings migration v2 (v11.17):** ผู้เล่นที่เคยกด M ปิดเสียงไว้จะค้าง `mm_audio = {sfxOn:false,musicOn:false}` ใน localStorage ทำให้หน้า home เงียบถาวรหลังลบปุ่ม M · แก้ `loadSettings()`: เก็บ `SETTINGS_VERSION = 2` ใน saveSettings; ถ้าข้อมูลเดิมไม่มี `v >= 2` → รีเซ็ตเป็นเปิดเสียงทั้งสอง (sfxOn/musicOn true, vol .48/.22) แล้ว save ใหม่ · ถ้า v>=2 (ผู้ใช้ตั้งใจ mute ผ่านปุ่ม) → เคารพค่าที่บันทึก · ตรวจ: stale v1 → เล่นเพลงทันที + LS กลายเป็น v2 เปิด; v2 muted → เงียบตามที่ตั้ง + ปุ่มโชว์ 🔇 + กดเปิดแล้วเล่นต่อ ✓

**Lobby BGM audible + remove M shortcut (v11.16):** (1) `bgmPatterns.lobby` เขียนใหม่จาก sine pad ที่เงียบสนิท (og 0.025 × mainG 0.06) → ลูปมาร์มบา/อูคูเลเล่ผ่อนคลาย 92 BPM 16 ขั้น C–Am–F–G (out 0.8, melody triangle 0.085 dur .36, octave sine .018, bass .1 dur .62, chord strum .04 dur .5) เล่นต่อเนื่อง 5.2 วิ/ลูป · ตรวจ oscillator 11/วิ ทั้ง home และ lobby, ปิดเพลง 0, เปิดต่อ 9 · (2) **ลบปุ่ม M ออกทุกที่**: ไม่มี `KeyM` ใน `CODE_TOKEN`, ลบ handler `k === 'm'`, ลบแถว `M เปิด/ปิดเสียง` ใน `CTRL_MODAL_GROUPS` (เหลือ 4 ข้อคอม), ลบข้อความ 'กด M ในล็อบบี้' ใน `.ap-note` — เหลือปุ่มลำโพงหน้า home + ⚙ ใน lobby

**Audio panel v2 + volume fix (v11.15):** สไลเดอร์เสียงทำให้เพลงหายถาวร (slider 0 → `musicOn=false` แล้วเลื่อนกลับไม่ resume) · แก้ `set sfxVol`/`set musicVol` ให้ <=0 ปิดสวิตช์ + (music) `stopBGM()`, >0 เปิดสวิตช์คืน + `resumeBGM()` · แผงตั้งค่าใหม่ `#audio-panel.audio-panel` (ไม่ใช้ `.mode-panel` แล้ว): backdrop + `.ap-card` — header `.ap-head` (ไอคอนลำโพง SVG ในกรอบเหลือง + subtitle 'เสียงประกอบเกม' + ปุ่ม ✕), แต่ละแถว `.ap-sec`: `.ap-ico` SVG (sfx=คลื่นเสียง / music=โน้ต), ชื่อ+คำอธิบายย่อย, **สวิตช์ `.ap-switch`** (เขียวมินต์/ปุ่มเหลืองเลื่อน), **สไลเดอร์ `.ap-slider`** (progress เหลืองตาม `--p` + thumb กลมขอบดำ) + `.ap-val` เปอร์เซ็นต์ขวา · `.ap-note` ไอคอน info + ข้อความ 'ปิดทั้งสองสวิตช์ = งดเสียงทั้งหมด' · `syncAudioPanelUI()` อัปเดตสวิตช์/ตัวเลข/สไลเดอร์/ไอคอนโดยไม่ rebuild ระหว่างลาก · คลิก backdrop/✕ ปิด · Toggle เปิดกลับตอน volume 0 → คืนค่า default (sfx .48 / music .22) · ทดสอบ: slider music 0 → delta 0 + switch off; 50 → switch on + delta 11; toggle off/on 0→11; backdrop close ✓

**Audio resume fix (v11.14):** ปิดเสียงแล้วเปิดใหม่เพลงไม่กลับ — `stopBGM()` ล้าง `_bgmId=null` แล้ว `toggle()`/`musicOn=true` ไม่รู้จะเล่นเพลงอะไรต่อ · เพิ่ม `_lastBgmId` (จำใน `playBGM(id)` แม้ตอน `_musicOn=false`) + `resumeBGM()` — `audio.toggle()` ตอนเปิดคืนค่าเรียก `resumeBGM()`, `set musicOn(true)` ก็เรียก `resumeBGM()` · ตรวจ oscillator: home 11/วิ → mute 0 → unmute 15/วิ → musicToggle off 0 → on 15/วิ

**Home audio tools v2 (v11.13):** `.home-audio-tools` ย้ายไป append บน `document.body` (ไม่ใช่ใน `.screen.home` แล้ว) z-index 400 แสดงเมื่อ phase==='home' (`updateHomeAudioTools()` ทุกเฟรม) — กันปัญหา stacking/pointer ของ `.screen.home`; ไอคอนลำโพงเปลี่ยนเป็น SVG มาตรฐาน Material `volume_up` / `volume_off` (`.ic-vol`/`.ic-vol-off`, สลับด้วย class `.muted` ทั้ง `.hat-mute` และ `.gear-btn` ใน lobby ผ่าน `refreshAudioIcons()`) · **คาเมร่าลากไม่ได้บางจุด**: `#ui > .screen.home .home-panel { pointer-events: none; }` + `.home-panel .home-form { pointer-events: auto; }` — เดิม `.home-panel` กิน pointer ทั้งคอลัมน์ขวา (desktop) และทั้งจอมือถือ ทำให้ลากกล้องไม่ได้; ตอนนี้ลากได้ทั่วฉากนอกฟอร์ม (พิสูจน์: drag ขวา 1200,150 ได้ pan −0.37; มือถือ drag (200,280) ได้ pan −0.32) · `.hat-btn { pointer-events: auto }`

**Home audio tools (v11.12):** `mountHomeAudioTools()` (เรียกท้าย `renderHome()`) แทรก `.home-audio-tools` (fixed top-right, pointer-events auto) เข้า `.screen.home` — ปุ่ม `.hat-mute` (SVG ลำโพง, คลิก `audio.toggle()` เปิด/ปิดทั้ง SFX+เพลง, state `.muted` แดง+ขีดฆ่า) + `.hat-set` ⚙ (`showAudioPanel()`/`hideAudioPanel()`, `.open` เหลือง) · `refreshHomeAudioTools()` อัปเดตไอคอนทุกครั้งที่ `renderAudioPanel`/toggle/สลับเพลง; `hideAudioPanel` ก็เรียก refresh · CSS `.home-audio-tools/.hat-btn` + มือถือ 40px

**Home BGM (v11.11 · จบสมบูรณ์แบบนุ่มนวล):** `bgmPatterns.home` 110 BPM 3 ท่อน 16 ขั้น (A C เมเจอร์ · B Dm–Am–F–G · C Am–F–G → C) + เว้น 6 ขั้น (~1.6 วิ) — **ลบ crash/kick/chime spike**; ท่อน C ปิดด้วย cadence G→C: โน้ต `C5` ค้าง 1.35 วิ + ประกาย `C6` เบา ๆ (0.045) + คอร์ด `C4 E4 G4 C5` strum ค้าง 1.3 วิ + เบส `C3` 1.25 วิ + echo `E5`/`G5` หลัง 2–3 จังหวะ + ยกดังก่อนปิดแค่ +18% → รู้สึกเป็นเพลงจบ (ไม่ตัด abruptly) แล้วเงียบสั้น ๆ ก่อนวนท่อน A

**Control hint บน transition (v11.7):** `.ctrl-hint` (fixed, `right: var(--panel-w, 0px)` = กลางฉาก 3D, z-index 55, pointer-events none) — การ์ดดำขอบเหลือง `.ch-wrap` มีคีย์ `W A S D` (แถวบน W / ล่าง A S D) + `Spacebar` กว้าง + ป้ายไทย 'เดิน' / 'กระโดด' · เรียก `startCtrlHint()` ตอน `swapLobbyIntro()` (และกรณี REDUCED_MOTION) → ค้าง `ctrlHint.hold = 3.0s` นับใน `updateCtrlHint(dt)` ทุกเฟรม → `stopCtrlHint()` เฟดออก .45s · หยุดทันทีเมื่อ `phase !== 'lobby' || lobbyStart` หรือ `beginHomeTransition` · **ไม่แสดงบนมือถือ** (`isMobilePortrait()` return + CSS display none) เพราะมีจอย/ปุ่มกระโดดอยู่แล้ว · debug `__gameDebug.ctrlHint` · ปุ่ม `?` (modal) ยังอยู่ไว้ดูซ้ำได้

**Lobby panel v2 (v11.6 — 2 โซนหลัก):** `screens.js lobbyHud()` จัดใหม่ — (1) Top bar: ROOM + `lp-head-sp` + 🔊 gear + `?` `.help-btn` + ✕ (เอา me-name ออก) · (2) Hero card `.lp-modecard`: ไอคอน+ชื่อโหมด+subBadge + `.lp-hero-meta` chips (เวลา/รูปแบบ) + CUSTOM/lock · (3) `.lp-info-card` กล่องเดียวแบบแท็บ `.lp-info-tabs` (กติกา default / วิธีเล่น) สลับด้วย `_setInfoTab('rules'|'how')` — ตัดกล่อง desc สีเหลืองออก · (4) `team-list` กล่องผู้เล่น `flex:1` + `.team-rows` grid 2 คอลัมน์ 6 แถว ไม่มี max-height · (5) `.lp-action` เหลือปุ่ม START เดียว ข้อความสถานะอยู่ในปุ่ม (`is-hint` "เดินเข้าโซน READY เพื่อเริ่ม", `is-warn` unsupported/teamInvalid, armed "START GAME") ไม่มี `.lp-status` แถบดำ · ตัวเลขพร้อมใช้ `พร้อม ready/total` ทั้ง tt-ready และปุ่ม · ปุ่ม `?` เปิด `.controls-modal` (สร้างใน App.js `showControlsModal()` — `CTRL_MODAL_GROUPS`: กลุ่ม 💻 คอมพิวเตอร์ / 📱 มือถือ แสดงเป็นลิสต์มีเลขข้อ `.cm-list li` = เลข `.cm-num` + คีย์ `.cm-k` (คีย์ข้อความใช้ `.cm-txt`) + คำอธิบาย `.cm-act` ชิดขวา + tip READY), ปิดด้วย ✕/backdrop/Escape (`onBackPressed`) และ `quietToHome` · `refreshLobbyModeInfo` ไม่มี descText แล้ว · debug `redrawLobby()`, `setInfoTab(t)`

**Lobby controls (v11.5):** (1) คีย์บอร์ดใช้ `e.code` ผ่าน `CODE_TOKEN` (`keyToken(e)`) แทน `e.key` — WASD/ลูกศร/Space/Q/E ใช้ได้แม้คีย์บอร์ดภาษาไทย (`KeyW`→'w' ฯลฯ) · (2) มือถือ portrait: `.lobby-pad` (จอย `.joy` ซ้าย + ปุ่ม `.jump-btn` ขวา วางในโซนฉาก 3D `bottom: calc(100dvh - var(--stage-h) + …)`) แสดงเมื่อ `phase==='lobby' && !lobbyStart && !lobbyIntro.active && isMobilePortrait()` (`updateLobbyPad()` ทุกเฟรม) — จอยเป็น analog (`joy.x/y` ∈ [-1,1]) ป้อนเข้า `updateWalk` (รวมกับคีย์, normalize ถ้า len>1), ปล่อย = หยุด; ปุ่มกระโดดเรียก `hopCharacter` · (3) การ์ด `lp-ctl-card` (CONTROLS) ในแผง lobby: แถว 💻 W A S D เดิน / Space กระโดด / ลากเมาส์ เลื่อนกล้อง / Q E หมุนตัว และ 📱 จอยซ้ายเดิน / ⤒ กระโดด / ลากจอเลื่อนกล้อง — บนมือถือ `order:1` ขึ้นก่อนกติกา

**Team Fight start guard (v11.4):** `lobbyStartState()` เพิ่ม `teamInvalid` — เมื่อ variant เป็น `team` ต้องมีผู้เล่น `ready` ≥ 2 คน และมีครบทั้ง 2 ทีม (A: `p.team !== 'B'`, B: `p.team === 'B'`) ไม่งั้น START ถูก disable (`canStart=false`), `refreshLobbyHud` แสดงข้อความเตือนโหมด Team Fight, `requestStart()` กันซ้ำ + toast บอกทีมที่ขาด, note ในแผง CUSTOM อัปเดตเงื่อนไข; debug `__gameDebug.startState` คืนค่าสถานะ

**Scene transition (v11.3 · geometric diagonal bars):** คลื่น/sea rail ถูกถอดออกทั้งหมด (ดู log v11/v11.1 ด้านล่างเป็นประวัติ) — ตัว遮盖จอตอนนี้คือ `.geo-wipe` (`ensureGeo()/renderGeo(t, dir)` ใน App.js, สไตล์ใน style.css): แท่งยาวเอียง **5 แท่ง 5 สี** (`GEO_SPEC`: เรียงซ้าย→ขวา: #FFD100 620×2000, #00B4F0 390×1880, **#8B2BFF 680×2400 (กลางจอ — ฝั่งซ้าย 620+390=1010 ≈ ฝั่งขวา 420+600=1020)**, #FF3D3D 420×1980, #00E39A 600×2280 — เส้นบาง 3 เส้นหนาขึ้น 2 เท่า ผลรวมกว้าง 2670px คลุมจอ 2560 ได้มิด) ปลายมนแคปซูล (border-radius 999px) + ปลายครีม `#FFF4DC` มีจุดกลมสีแท่ง (dipped look) + sheen บาง (ขาว 14% ซ้าย → คล้ำ 22% ขวา) + ขอบดำ 4px + **เงา 2 ชั้น**: hard shadow `box-shadow: 22px 22px 0 #0B0B12` + soft `filter: drop-shadow(0 16px 18px rgba(11,11,18,.5))` · เอียง 28° ทั้งแถบ · วิ่งตามแนวแท่ง (u = (sin28°, cos28°)) ผ่าน CSS transform translate+rotate+scale ต่อเฟรม (ไม่ใช้ CSS animation) · **dir +1 (เข้า lobby)**: ไถลลง-ขวา ↘ เข้า 0.30 วิ (easeOutCubic) เหลื่อม 0.028/แท่ง → swap ฉากที่ 0.42 (ปิดเต็มจอ) → ไถลออก 0.36 วิ (easeInOutCubic) เหลื่อม 0.06/แท่ง (exitStart 0.462, total ~1.062) · **dir −1 (กลับ home)**: ย้อนด้าน ไถลขึ้น-ซ้าย ↖ ลำดับเหลื่อมกลับด้าน (`ord = nb-1-k`) · สเกลแท่ง `scW = clamp(innerWidth/1440, 0.46, 2.2)` ความหนา, `scL = max(1, scW)` ความยาว (มือถือย่อเฉพาะความหนา ไม่ให้หัว-ท้ายขาด · จอ >1440 ขยายทั้งแท่ง) · `GEO.total` = 1.062 ใช้เป็น endT ของ homeIntro, lobbyIntro.swapT = GEO.swap, homeIntro.revealT 0.72 · หลัง swap lobby ยังมีกล้องบินลง 1.0 วิ + readyEnergy pulse + panel slide-in (body.intro-lobby) · หลัง swap home ยังมี booth tween 0.62 + home panel slide-in (body.intro-home) · skip = ซ่อน geo ทันที (skipSceneIntro), REDUCED_MOTION ข้ามหมด · debug `__gameDebug.introState()/homeState()` มีฟิลด์ `geo` + `seekGeo(t, dir)` ไว้ตรวจเฟรมคลุมจอ · preview ต้นแบบ: `design/geo-bars-preview.html`

**Scene transition กลับหน้า home (v11.1 · reverse):** `beginHomeTransition(runRender)` — คลื่นย้อนกลับ `swSweepDown .9s` (วิ่งลงมาจากขอบบน → ปกคลุมช่วง 40–65% → ไหลลงพ้นจอ) + sfx.leave() · swap ที่ 0.45s → renderHome + `startBoothTween(homeBoothPose, 0.62)` จากมุมสูง/กว้าง (camPos +1.5y/+2.4z, zoom ×0.7) ถอยลงจุดปกติ · home panel slide-in (body.intro-home, translateX −56px) ที่ 0.66s · จบ 1.18s · skip ด้วย pointerdown/keydown → กระโดดจบ tween ทันที (skipSceneIntro เป็นตัวกลางให้ทั้ง lobby/home) · **panel slide-in (v2):** ไม่มี sea rail แล้ว (ผู้ใช้ feedback: พื้นที่เติมดูเหมือนโหลดไม่เสร็จ) — `body.intro-lobby` ซ่อน `.lobby-hud` เฉพาะช่วงคลื่นคลุมจอ (begin → swap+60ms) แล้วเลิก class ทันทีที่คลื่นเปิด → เมนูเลื่อนเข้าปกติ (opacity .4s, translateX 64px / มือถือ translateY, .5s) ระหว่างกล้องยังบินลง (1.0s) จึงไม่เห็นแถบขวาโล่ง · แถบหลังแผงกันไว้ด้วย `body.intro-lobby { background: #0a57a6 }` เฉพาะช่วงสั้น ๆ ก่อนแผงเลื่อนทับ · pointer-events:none กันคลิกปุ่มที่ยังมองไม่เห็น

**Scene transition เข้าลอบบี้ (v11 · full package):** `beginLobbyTransition(runRender)` ใน App.js — ลำดับ: (1) **Wave wipe** .scene-wipe (style.css, z-index 500) div .sw สูง 260% ไล่สีน้ำ #17a8d8→#083f7d + ขอบฟองขาว/มรกตซ้อน 2 ชั้น วิ่ง swSweep .85s cubic-bezier(ปกคลุมจอช่วง 32–61% ของแอนิเมชัน) + sfx.join() · (2) **swap กลางคลื่น** ที่ swapT 0.30s → renderLobby (ซ่อน home, แสดง lobbyWorld, ตั้งกล้อง) · (3) **Camera fly-in 1.0s** easeInOutCubic: zoom fz×0.42→fz, target.z fzZ−4.5→fzZ, offset (−4,+10,+3)→0 → เห็นทั้งเกาะจากสูงแล้วบินลงมุมไอโซเมตริก (perspCam.position/lookAt บวก offset) · (4) **Neon power-up**: readyEnergy = sin(π·k)×1.7 วูบตอนบินลงแล้วจางกลับ · (5) **Panel slide-in**: body.intro-lobby ซ่อน .lobby-hud (opacity0/translateX 64px, มือถือ translateY) → เลิก class = เลื่อนเข้าพร้อม transition .5s · แถบขวาใต้แผง (canvas แคบกว่าจอ) ย้อม body.intro-lobby เป็น #0a57a6 + pointer-events:none กันคลิกปุ่มมืด · **Skip** ด้วย pointerdown/keydown (capture) → จบ fly ทันที · **REDUCED_MOTION** (prefers-reduced-motion) → ข้ามทั้งหมดเรนเดอร์ปกติ · cleanup ใน renderHome/renderJoin · ใช้กับ 3 จุดเรียก: onCreate, onJoin, เล่นอีกรอบ (backToLobby) · debug: `__gameDebug.introState()`

**ทราย v10.2 (ตามฟีดแบ็ก):** คืน gradient เดิมสว่าง #f6e0ad→#fdeec4→#fef3d2→#f9e4b0 + sandMat #fff8e7 (คงริ้ว/เม็ดทรายละเอียดไว้) · พร็อพข้างอิ่มสีขึ้น: ร่ม #ff8fae, เก้าอี้ #ffc46b/#6ec8ee, กล่องเย็น #4ec3e8, ผ้าเช็ดตัว #4fc3ea/#ffe08a, กระเป๋า #ffc452, พุ่มดอก #ff9ec4/#ffce74, ห่วงยาง #ff9a84/#6ecdf0, dune กลับ #f5e3c2 · กล้อง zoom 0.36 (มือถือ 0.84) ซูมเข้าเล็กน้อย

**READY zone v10.1:** ขยายเป็น 13.4×7.4 (x ±6.7 · z −1.2..6.2 · z center 2.5) ตามฟีดแบ็ก "พื้นที่ ready เล็กไป" — แผ่นป้ายป้าย READY 5.3/ TEAM 5.3+ป้าย 4.3, ธงมุมลาน hw×0.5, ธงทีม dz ±1.7, กล้อง lobby zoom 0.345 (มือถือ 0.8) เก็บเฟรมครบ · contact shadow ลด opacity ~0.65× (ฐานลาน 0.26, พร็อพ 0.15–0.22)

**Contact shadows:** `contactShadowTexture()` (radial blob ดำจาง) + `addContactShadow(parent,x,z,w,d,opacity,y,rot)` — ใต้ฐานลานแปดเหลี่ยม (w+4.6,d+3.6,op .42) · ใต้พร็อพซ้าย-ขวา 17 จุด · ใต้แผ่นไม้ทางเดิน 3 แผ่น
  - **ทีม A/B (rebuildReadyZone split):** `addHalfWash` ย้อมพื้นครึ่งซ้าย/ขวาสี accent จาง opacity .15 (clipPolyHalfX ตัดครึ่ง octagon) · `addTeamBanner` ธงหางเหยี่ยว 4 ต้น (2/ฝั่ง ที่ x ±(hw+0.9), z RZ.z±1.35; texture ตัวอักษร A/B + ดาว; red left/blue right · boss สลับสีตาม layout) · `addTeamDivider` แทนตาข่ายวอลเลย์บอล: เสาไม้เตี้ย 2 ปลาย + เชือกกั้นห้อยโค้ง + เส้นไฟเรืองแสงทอง (`addGlowLine` isReadyGlow 3 ชั้น) + ป้าย VS กลาง (`vsBadgeTexture`, isVsBadge bob)
  - **วงแหวน Ready ใต้เท้า (character3d.js):** `readyRingTexture()` (4 ส่วนโค้งเรืองแสง + วงใน + จุดประกาย) plane 2.2×2.2 additive ที่ y .05 ใน group ตัวละคร (ไม่ปน ghost tint เพราะเพิ่มหลัง stampMaterialBases) — `setReadyBadge(group, ready, ringColor)` เปิด/ปิด + ตั้งสี, `setReadyRingColor` เปลี่ยนสีตอนข้ามฝั่ง, `tickCharacter` หมุนช้า (1.15 rad/s) + pulse + ชดเชย y ให้อยู่บนพื้นเวลา hop/bob; App.js `readyRingColor(team,pos)` ดึงสีจาก readyZoneLayout (ปกติ #2BFFD0 / ทีม-บอสตามฝั่ง)
  - **Foreground ทรายด้านหน้า:** `addSteppingPlank` 3 แผ่น (z 9.55, 8.6, 7.65; ไม้ 2 ซีก + หมุด + เงาสัมผัส) + หอย/ดาวทะเลชิ้นเล็ก 5 จุดข้างทางเดิน (x ±1.0–1.25) + รอยเท้าเดิม
- **booth (home/join/customize):** `buildBooth` มีชิ้นเล็กบนแท่น (ball/starfish/shell/bush) + กลุ่ม `boothBigDecor` (ปาล์ม/ลูกโป่ง/เซิร์ฟบอร์ด/เมฆ) แสดงทุกหน้า booth (`syncBoothDecor()` ตั้ง visible=true เสมอ — home/join/แต่งตัว); `animateLobbyLife(booth,...)` เรียกทุกเฟรมที่ booth.visible
- **ลากกล้อง (มือถือ+เดสก์ท็อป) — เลื่อนซ้าย-ขวา + ก้มเงยเล็กน้อย "ไม่หมุนมุม/hันกล้อง":** `#ui > .lobby-hud/.screen.home/.screen.join/.screen.custom { pointer-events:none }` + แผง/ปุ่ม auto; CSS `canvas{touch-action:none}`; ใช้ pointer events ชุดเดียวบน `renderer.domElement` (mouse + touch + pinch), OrbitControls ปิดถาวร (`controlsO.enabled=false`, ไม่เรียก update)
  - lobby: `lobbyView {pan,panT,tilt,tiltT}` — ลากซ้าย/ขวาเลื่อนกล้องขนานแกน X (`camX = lookAtX = CAM.target.x + pan`, clamp ±3.2 world, แปลง px→world ตาม zoom/ระยะ), ลากขึ้น/ลง tilt หมุน offset รอบแกน X (`±0.13 rad ≈ 7.5°`, สูตร y'=9cosθ−17.3sinθ · z'=9sinθ+17.3cosθ) → เงย/ก้มอย่างเดียว ไม่มี yaw; wheel เดิม + pinch ปรับ CAM.zoom (0.28–1.1); dblclick reset
  - booth (home/join/customize): `boothView {pan,panT,tilt,tiltT,zoomMul}` ทับ base pose (`homeBoothPose` / `customBoothPose`) ใน `applyBoothUserView()` ทุกเฟรม: pan เลื่อน cam+target ตามเวกเตอร์ขวาในระนาบ XZ (clamp ±1.05 customize / ±2.2 home), tilt หมุน offset รอบแกนขวา ±0.11 rad ( เงย/ก้ม ไม่เปลี่ยน yaw), wheel/pinch ปรับ zoomMul 0.72–1.45; dblclick reset; `resetBoothView()` ทุกครั้งเข้า home/join/customize; anchors UI (`--pv-*`) อัปเดตตามกล้องที่เลื่อน
- **โหมดหลัก/โหมดย่อย + คำอธิบายแยกกรอบ:** การ์ดโหมดเป็น **hero banner พื้นเข้ม** (radial accent + ink) ไอคอนเหลือง 62px + ชื่อโหมดหลักตัวใหญ่ขาว (พิมพ์เร็ว / Fight Boss) + `.lp-sub-badge` สี accent (ปกติ / Deadmatch / Team Fight; ซ่อนเมื่อ Boss) + ปุ่ม CUSTOM ขาว — ไม่มี kicker/meta/desc ใน hero; meta chips (`.lp-meta-row`) + คำอธิบาย (`.lp-desc-box`) + ข้อกติกา อยู่ในกรอบขาว "กติกา" ด้านล่างทั้งหมด; แผง CUSTOM: หัวข้อ "โหมดหลัก" (2 ปุ่ม: พิมพ์เร็ว / Fight Boss) → ถ้าเลือกพิมพ์เร็วโชว์ "โหมดย่อยของ 'พิมพ์เร็ว'" (ปกติ/Deadmatch/Team Fight) ถ้า Boss โชว์ `.mp-sub-note` ว่าเป็นโหมดแยก; capture overlay ใช้ `modeLabel(md)` + ไอคอนโหมดหลัก; id/variant เดิม (normal/attack/team/boss) คงไว้ทั้ง client/server/registry
- **UI polish:** HOW TO เหลือ 3 ข้อสั้น (ขึ้นลาน/รอ START/พิมพ์ไว); รายชื่อผู้เล่นอยู่ใน `.team-rows` (grid 2 คอลัมน์, `max-height:180px` + scroll ภายในเกิน 6 แถว, แถวกระชับ 25px — ครบ 12 คน 6 แถวพอดีไม่ต้อง scroll ที่ 1440×900; มือถือ 180px scroll); `.row-dot` จุดสถานะ: เทา = ยังไม่พร้อม · พร้อม = เขียวสด `#4ade80` ขอบเข้ม + วงแหวนขาว + เรืองแสงเต้นจังหวะ `rowDotPulse`; การ์ดขอบเขียวเมื่อพร้อม; โหมด normal ใช้ไอคอน `Aa` (`.lp-hero-ico.is-glyph` พื้นเหลือง ตัวดำ); การ์ด/ระยะห่างใน `.lp-scroll` กระชับขึ้นเล็กน้อย

### 6.3 Responsive มือถือแนวตั้ง (P0 — ≤820px portrait)
- `isMobilePortrait()` = `innerWidth <= 820 && innerHeight > innerWidth`; `stageMetrics` ตัด canvas เฉพาะเวที: lobby สูง 42% จอ, customize สูง 38% จอ (เกมเดิมมี mobile แล้ว); `applyViewport` ตั้ง CSS var `--stage-h` เป็น px ของเวที
- **Lobby:** `.lobby-panel` เป็น bottom sheet (`top: var(--stage-h); bottom:0; width:100%`) + `lp-head`/`.lp-modecard`/`.lp-card`/`.lp-action`/`.start-btn` ย่อขนาด, ซ่อน `.lp-how-card` (เหลือกดิกา+ผู้เล่น), `CAM.zoom` มือถือ 0.9 + `clampCamTarget` maxZ 4.1 (`syncLobbyMobileZoom()` ทั้งตอนเข้า lobby และ resize) → เห็นทั้งลาน READY และตัวผู้เล่นจุดเกิดเหนือแผง; ลากนิ้ว pan/tilt บนเวทีได้ (wpp คิดจาก canvas height)
- **Customize:** `.custom-wrap` เป็น column `padding-top: var(--stage-h)` → `.custom-panel` เต็มกว้าง berada ใต้เวที (flex fill), `.custom-pane` scroll ภายใน, tabs 3 ช่อง, emoji 6 คอลัมน์ aspect 1, pattern 6 คอลัมน์ (img `height:auto` aspect 1 — แก้รูปยืด desktop ด้วย), swatch 6 คอลัมน์, confirm เต็มกว้าง; `.dice-btn` 62px, dock ย่อปุ่ม padding/font ให้กว้าง ≤390; `customBoothPose()` มือถือ: zoom 2.6, targetY = 0.5×halfH (เท้าที่ 75% ของเวที 321px), previewX 0; `updateCustomizeAnchors` ใช้ `renderer.domElement.clientWidth/Height` ไม่ใช่ innerWidth/Height; `boothPanLimit` มือถือ customize ±0.35, tilt ±0.055; `renderCustomize` เรียก `applyViewport()` เพื่อย่อ canvas เป็นเวทีก่อน tween
- **Modal panels:** `@media (max-width:820px)` `.mode-panel` กลางจอ `left/top:50%`, กว้าง `100vw-20px`, max-height 86dvh, `mp-modes` 2 คอลัมน์, `mp-mode` แนวนอน, `mp-close` เต็มกว้าง, `ap-slider` เต็มกว้าง, `ap-toggle` ≥38px — ใช้ทั้ง CUSTOM และตั้งค่าเสียง
- **ตรวจแล้ว:** 390×844 customize (canvas 390×321, panel y321..836, name row y333..373, dice 59..121×173..235, dock 15..375×251..293, confirm bottom 823, emoji 6 cols ~53px, pattern tile 54×67, no horizontal overflow), lobby (canvas 390×354, panel 354..844, start bottom 835, player visible above panel, ready state + green row dot, mode panel x10..380 w370, audio panel x10..380), start flow capture→playing ทำงาน; desktop 1440×900 ไม่เปลี่ยน (canvas 864×900/panel 576, custom panel 560, pattern 7 cols 59×59, stage-h ว่าง); 0 console errors

## 7. กล้อง/เลย์เอาต์
- เดสก์ท็อปเท่านั้น: เวที 3D ซ้าย ~60% + แผงข้อมูลขวา 40% (`lobbyPanelW()` / `applyViewport()` ใน App.js)
- `perspCam` = กล้องเกม (lobby/arena/podium สลับด้วย `cameraView()`), `camera` อื่น ๆ สำหรับร้านแต่งตัว (`booth`)
- โหมด boss ใช้ scissor แบ่งจอ 2 วิวซ้าย/ขวา (`applyBossCameras()`)

## 7.5 Multiplayer — PartyServer (Cloudflare Workers + Durable Objects)

```text
client (src/shared/net/partyClient.js)               worker (server/index.js)
  WebSocket  wss://<worker>/parties/game-room/<roomCode>  ──►  GameRoom extends PartyServer.Server (1 DO ต่อ 1 ห้อง)
  ส่ง: join / move / settings / editing / start / score / result / backToLobby
  รับ: welcome / lobby / start / scores / results / error
```

- **เปิดใช้เมื่อ:** มีค่า host (`VITE_PARTY_HOST` ตอน build, หรือ `localStorage.mm_party_host`, หรือ `?party=<host>` สำหรับ dev) — ถ้าไม่ตั้ง จะเล่นคนเดียวออฟไลน์เหมือนเดิม
- **id แปลงฝั่ง client:** server ออก pid (สั้น ๆ) → `'you'` สำหรับตัวเอง, `'p_<pid>'` สำหรับคนอื่น (โค้ดเกม/UI ยังใช้ `'you'` เป็นผู้เล่นเครื่องนี้)
- **Server เป็นเจ้าของ:** lobby snapshot (players/pos/rot/ready/team/settings/hostId) — ส่ง 8Hz เมื่อมีการเคลื่อนไหว/เปลี่ยนแปลง; host = คนแรกที่เข้า, ถ้า host ออกจากห้อง คนถัดไปเป็น host; ห้องเต็ม 12 คน; รหัสห้อง 4 หลัก (`create:true` จะได้ `room_taken` ถ้าห้องไม่ว่าง → client สุ่มใหม่; `create:false` ห้องว่าง → `room_not_found`)
- **เริ่มเกม:** โฮสต์พร้อมบนลาน READY → กดปุ่ม START GAME ที่แผงขวา → ส่ง `start` → server ตรวจว่ามีคน ready อย่างน้อย 1 คน, ตั้ง `startAt = now + 4200ms`, ส่ง `start { roster (เฉพาะคน ready), settings, variant }` ให้ทุกคน → ทุก client แสดงหน้าจอ **Lobby Capture** (ภาพ canvas ล่าสุด + นับถอยหลัง 4→3→2→1 ตาม `startAt`) 4 วินาที → เรียก `beginGame({ instant: true })` พร้อมกัน (ไม่มี countdown ในเกมซ้ำ)
- **สถานะหัวห้องตั้งค่า:** client ส่ง `editing {on}` ตอนโฮสต์เปิด/ปิดแผง CUSTOM → server ใส่ `hostEditing` ใน lobby snapshot → คนอื่นเห็น "หัวห้องกำลังตั้งค่าโหมด…"
- **โหมดพิมพ์เร็วปกติ (multiplayer):** แต่ละเครื่องรัน `TypingRound` ของตัวเอง (คำสุ่มอิสระ — โหมดนี้ต่างคนต่างพิมพ์) ส่ง `score` ทุก 0.25 วิ (server กระจายเป็น `scores` ทุก ~150ms), ตอนจบส่ง `result {score,words,wpm,acc}`; server รวมเมื่อครบทุกคนหรือเลยเวลา +1.5 วิ → ส่ง `results {results(ranked)}` → client แสดงผล/โพเดียมจาก server (`applyNetResults`)
- **โหมดอื่น (attack/team/boss):** ในห้องออนไลน์ที่มีคนเดียว เล่นได้ปกติแบบ local (`round._net = 'local-in-room'`); ถ้ามีหลายคน จะถูกบล็อกที่ START พร้อมข้อความ (ยังไม่ซิงก์เกมเพลย์)
- **ฟังก์ชันหลัก:** `netOnlineLobby()`, `applyNetLobby()`, `sendNetMove()`, `netPushSettings()`, `onNetStart()`, `applyNetScores()`, `applyNetResults()` ใน `App.js`; ตัวแปร state ขึ้นต้น `net*`
- **รัน/ดีพลอย:** `npm run party:dev` (wrangler dev :8787) · `npm run party:deploy` (ต้อง `npx wrangler login` ครั้งแรก) · ตั้ง `VITE_PARTY_HOST` ใน Vercel

## 8. Debug hook — `window.__gameDebug`
ใช้ใน console/Playwright ตอนเทสต์ (ไม่ต้องแก้โค้ด):
`phase`, `players`, `round`, `me`, `profile`, `settings`, `selectedTier`, `camInfo`, `camZoom`, `camTarget`, `bossSnap`
• `setPhase(p)` • `setMode(id)` • `selectTier(id)` • `start()` (กด START ผ่าน logic จริง) • `forceStart()` (เริ่มเกมทันที) • `lobbyStart` • `setReady(v)` • `toggleModePanel()` • `finish()` / `bossLose()` / `bossSetHp(n)` • `tp(x,z)` (ย้ายตัวเรา) • `project(idOrObj)` (พิกัดจอ) • `preview*`

## 9. ข้อจำกัดที่รู้อยู่ (หนี้ทางเทคนิค)
- **Multiplayer v1 (PartyServer):** lobby + เริ่มเกม + คะแนน/ผลของโหมดพิมพ์เร็วปกติเท่านั้นที่ซิงก์; โหมด Attack/Team/Boss ในห้องหลายคนยังไม่ซิงก์ (เล่นได้คนเดียว), ยังไม่มี reconnect อัตโนมัติ/แอนิเมชันตัวละครระหว่างแข่ง; ไม่มีบอท/ผู้เล่นจำลอง; ถ้าไม่ตั้งค่า `VITE_PARTY_HOST` จะเล่นคนเดียวออฟไลน์เหมือนเดิม
- `App.js` ยังเป็นไฟล์ใหญ่ (~2,000 บรรทัด) รวมหลายหน้าที่ — เวลาแก้ควรหาหัวข้อ `// ──` ในไฟล์
- `screens.js` เป็น DOM string/imperative ทั้งหมด (ไม่ใช้ framework) — รักษารูปแบบเดิม
- โหมด `team`/`attack` ใช้ engine ร่วมกัน (`AttackRound`) ต่างกันที่ `teams` และ `rule`
- ยังไม่มี unit test อัตโนมัติ — ใช้ checklist ใน `CONTRIBUTING.md` + `__gameDebug`

## 10. บันทึกการเปลี่ยนแปลงล่าสุด (PR #4 — สาขา `feat/mobile-ux-game-hud-mr`)

- **เวทีพิมพ์เร็วธีม "เกาะกลางน้ำสไตล์เกมโชว์"** (`world.js` `buildArena`, 2026-12-28):
  - ทะเลลากูน `waveTexture()` + เลื่อน offset ในเกม (คลื่นเร่ง + โทน Golden Hour ใน 10 วิท้ายผ่าน `updateArenaLife`/`applyArenaMood`) · diamond grid จาง · โฟมวนรอบดาดฟ้า 3 ชั้น (`foamCollarMesh`, ใช้ `isShoreFoam` ของ `animateLobbyLife`)
  - ฉากหลังขอบฟ้า painterly `arenaSkyTexture()` บนระนาบ `arenaBackdrop` (z=−64) + `addCloud` · เกาะไกลทรายโค้ง+เนินหญ้า+ปาล์ม 5 ต้น+ร่ม+เซิร์ฟบอร์ด+บอล+โฟม (`arenaFarShore`) · `addIsland` 2 เกาะ · `addBunting`
  - ซุ้มทิกิไม้ไผ่ 4 มุม `addTikiHut` (เสา/ระเบียง/หลังคาจาก 2 ชั้น/โคม/ป้าย) + สะพานไม้สั้น · ทุ่น 4 จุด recolors ดอกไม้
  - ช่องยืน `pods` เป็นกลุ่ม (`arena.userData.pods`): วงไม้+ขอบทอง+เลข; ซ่อนอัตโนมัติเมื่อมีคนยืน/แท่นยกทับ และซ่อนทั้งหมดตอนผลรางวัล
  - `plankTexture` export ให้ `App.js` ทำแท่นไม้ยกสูง
- **แท่นยกสูงรายคน (Rising Tiki Pillars)** (`App.js` `pillarFx`/`ensureArenaPillars`/`updateArenaPillars`): กลุ่ม body (แผ่นไม้) + cap ทอง + base skirt + band; สูง `0.34 + min(1.8, score*0.05)`, lerp; ยกตัวละครตาม; skip โหมด boss; reset ตอน `done`/เริ่มใหม่
- **เอฟเฟกต์:** `word` event → ตัวอักษรลอย 3D `+N` (`spawnScoreFloat`, คะแนนจริงจาก `data.score`) + 💦 ที่ตัวอื่น; `char` ok → วง ripple ขาวทุก 3 ตัว; `updateFx` รองรับ `f.float`; `done`/reset ล้าง `lastWordScore`
- **เลย์เอาต์ 12 คน (FFA):** `arenaPositions` เป็นตัว U 2 แถว (หน้า 6 z=1.8 x=−2.5..2.5; หลัง 6 z=−1.6 x=±2.8, ±1.7, ±0.6)
- **HUD ฝั่งขวาโหมดปกติ:** `.game-side.normal-side` น้ำเงินสด `#2D5BFF` + จุด + เหลือง/ดำ, การ์ดคำครีมขอบดำมีลายจุดจาง + จำกัดความสูง, `.nw-*` ทั้งชุด; ผลรางวัล/ปุ่ม/ตารางเปลี่ยนเป็นฟ้า–เหลือง–ดำ; ลบพื้นม่วงในเกม (`body.game-portrait`, `body.boss-mode`, `.game-side`, `podiumLabelTexture`, `makeNumberSprite`)
- **Lobby:** การ์ดชวนเพื่อน `.lp-invite` (รหัสห้อง + ปุ่มคัดลอก + สถานะคัดลอกแล้ว) แสดงในแท็บผู้เล่นเมื่อผู้เล่น < 4 คน (`screens.js` `lobbyHud`/`refreshLobbyHud`)
- **Debug:** `__gameDebug` เพิ่ม `spawnFake`, `camera`; คง `bossObj` = `arena.getObjectByName('boss')`, `arenaCup`, `resultPodium` เดิม
- **ตรวจแล้ว (Playwright 1440×900 + 390×844):** lobby/arena/float/golden/results 0 console errors; pillar y 0→~2.3; 12-player U-layout; boss result→lobby; `node --check` + `vite build` ผ่าน
- **Fight Boss redesign — Kraken King + โซนหลบกว้าง/กระดานไม้ + ตัดดาดฟ้าหลักออก** (`world.js`, `boss/index.js`, `App.js`, `screens.js`, `style.css`, `character3d.js`):
  - **บอส:** เปลี่ยนเป็น "จอมมารทะเล | Kraken King" (เขียวทะเล #0f7f8c / ปะการัง #ff6255 / ทอง) + ฉากเกาะโขดหิน/โทเท็มทิกิ/คบเพลิง/ธงตุงตุง/ทุ่น (`buildBossStage`, ซ่อนยกเว้นโหมด boss); คงชื่อ object `boss` และ `BOSS_POS` เดิม
  - **โซนหลบ = กระดานไม้ตัดขนาดเท่าพื้นที่หลบ:** `BOSS_ZONE = { x0:-4.85, x1:0.45, z0:-6.85, z1:-3.15 }` → สี่เหลี่ยมผืนผ้าแนวกว้าง 5.3 × 3.7 (อัตราส่วน ≈ 1.43:1) ใช้ร่วมกับ `BOSS_TUNE` (`leftZoneXMin/XMax/ZMin/ZMax`); `plankBoard()` สร้างกระดาน plank ยกขอบหนา 0.032 + กรอบไม้เข้ม 4 ด้าน + เส้นสีในกรอบ + หมุดมุม (โซนหลบ: เส้นทอง+หมุดทอง 4 มุม; แท่นทีมโจมตี: เส้นส้มปะการัง) + โฟมคลื่น 2 ชั้นรอบกระดาน; ลาย plank ต่อเนื่องกับดาดฟ้าหลักเป๊ะ (`repeat=(w·5/ARENA.w, d·3/ARENA.d)`, `offset=((x0+ARENA.w/2)/ARENA.w·5, 1.5−3·z1/ARENA.d)`)
  - **ตัดดาดฟ้าหลักในโหมดบอส:** `buildArena` รวมดาดฟ้า/ราว/เส้น/โพเดียมช่อง/สะพาน/ต้นไม้/โฟม$ในกลุ่ม `arenaDeck` (`arena.userData.deck`); `beginGame` ตั้ง `arenaDeck.visible = variant !== 'boss'` → โหมดบอสเหลือแค่กระดานไม้โซนหลบ (ตัดเท่าพื้นที่หลบ) + `BOSS_ATTACK_BOARD = { x0:1.5, x1:4.4, z0:-6.9, z1:-0.9 }` (แท่นไม้ 2.9×6.0 ให้ทีมโจมตีฝั่งขวายืน) ลอยบนลากูน; `resetBossState` คืนดาดฟ้า; ผลรางวัลโหมดบอส (ชนะ) คืน `arenaDeck` ให้โพเดียม (ฐานโพเดียมเปลี่ยนเป็นกรมท่า `#0b3b63`); `bossStagePoints` ใช้ขอบกระดานทั้งสองเป็นกรอบกล้อง (เลื่อนเข้าใกล้ฉากขึ้น)
  - **ท่าโจมตีปรับให้เข้ากับโซนกว้าง:** `leftMoveSpeed 5.6`; laser `laserTelegraph 0.85 / laserDuration 1.2 / laserHitHalf 0.45` แถบกว้าง 0.9 ตรง hitbox แนวนอน 34% / แนวตั้ง 66% (เว้นระยะ ≥1.0 จากขอบโซนทั้งสองฝั่ง); bomb `bombTelegraph 1.2 / r 1.3`; bullet = salvo ได้ถึง 3 นัด (`pat.shots`, `r 0.95`, `bulletDuration 0.35`) ยิงเป้าหลัก + สองข้างซิกแซก; wave กว้างทั้งโซน `x0/x1 = โซน ± waveMarginX 0.65` กลิ้ง z −8.0→−2.0 (`waveSpeed 6.8, waveHitDepth 0.5, waveClearHeight 0.6, waveDmg 30, waveTelegraph 1.2`)
  - **บอทหลบ:** `_bestEscape(pos, circles)` สุ่ม 32 จุดรอบตัวเลือกที่ห่างจากวงอันตราย + ระยะเดิน; ใช้กับ bomb/bullet; laser เลื่อน 1.1 พ้นแนวลำแสง; wave กระโดดข้าม (84% สำเร็จ, panic 12%)
  - **jump:** `hopCharacter vy = 10.6` จุดสูงสุด ≈2.16 (`HOP_H`), ลอยเหนือ `waveClearHeight` ≈0.69 วิ → กระโดดข้ามคลื่นได้
  - **มุมมอง/กล้อง:** `bossStagePoints` ครอบคลุมโซน 3×3 + ขอบคลื่น + คอลัมน์ฝั่งขวา (x 2.38/3.42, z −6.1..−1.3) + บอส/คบเพลิง/โทเท็ม; `fitPoints` เพิ่มการเลื่อนกล้อง+เป้าหมายให้กรอบจุดอยู่กลางแถบว่างจริง (margin `t/b/l/r`) และ `zoom × 0.78`; `bossViewMargins` อ่านตำแหน่ง HUD จริง (ซ้าย: top+alert+feed, ขวา: top)
  - **HUD/การ์ดภารกิจใหม่ (โทนเดียวกับเกม — กระดานงานเหลืองปิดมุม + ตาราง blueprint จาง + เส้นประ):** การ์ดภารกิจทุกชนิด (`buildBossMissionWidget`: type/math/sequence/collect/quiz) + ทีมควิซ (`mis.board`: กติกา 3 บรรทัด + ตัวเลือกพร้อมมิเตอร์โหวต `--m` + จุดผู้เล่น `.qz-dots` แทนชื่อ) + cooldown; **ไม่แสดงชื่อผู้เล่น** ในแผงขวา/แผงซ้าย/กล่องเตือน — ใช้ชิปโพเดียมรูปย่อ (`.pod-row .pod-mini`) และชิปสถานะหลบ (`.chip.chip-mini` รูปย่อ+สถานะ) แทน; สถานะเด็กหลบใน watch-mode ย้ายไป HUD ฝั่งซ้าย
  - **กล่องเตือน/คลื่น:** `.alert-warn.is-wave` (`.alert-firing`), ข้อความ wave ระบุ "กว้างทั้งโซน/กระโดดข้าม"; ยกเลิก toast กลางจอตอน boss telegraph/attack (บังฉากหลบ), ใช้ flash screen + กล่องเตือนแทน
  - **การ์ดโจทย์ math:** แก้บั๊กตัวอักษร `<i>?</i>` โผล่เป็นข้อความ (สร้าง element `<i>` จริง)
  - **Debug:** `__gameDebug.bossZoneSnap` (ตรวจ plank/bossStage) และ `bossSnap` เดิม
  - **ตรวจแล้ว:** `bosswave.cjs` (เดสก์ท็อป+มือถือ: กระโดดข้ามคลื่น/ไม่กระโดดโดน/เดินเต็มโซน x −4.85..0.45 z −6.85..−3.15), `bosswide.cjs` (laser แนวนอน/ตั้ง, bomb, bullet salvo + สุ่ม 9 ท่า บอทหลบได้), `bossui4.cjs` (การ์ด math/ทีมควิซ+โหวต/จุด), `test-full4.cjs` (solo right flow→results→again→lobby + home), `test-12p.cjs` (12p U-layout) — 0 console errors; `node --check` + `vite build` ผ่าน


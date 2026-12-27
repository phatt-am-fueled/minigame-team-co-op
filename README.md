# 🎉 Party Minigames — Team Co-op

เว็บ **ปาร์ตี้มินิเกม 3D** เล่นบนเดสก์ท็อป รองรับ 12 คนต่อห้อง — ภาษาไทยทั้งเกม  
สแต็ก: **Three.js + Vite + PartyServer (Cloudflare Workers)** — โฮสต์หน้าเว็บที่ **Vercel**

> 🟢 **ออนไลน์แล้วที่ [minigame-team-co-op.vercel.app](https://minigame-team-co-op.vercel.app)**

---

## 🚀 การติดตั้งและรันในเครื่อง

ต้องการ **Node.js 18+** และ npm

```bash
npm install
npm run dev        # dev server → http://localhost:5173
npm run build      # build ลง dist/
```

เปิดเบราว์เซอร์เดสก์ท็อป (ออกแบบสำหรับจอกว้าง ≥ 820px)

---

## 🔧 Stack และเครื่องมือที่ใช้

| ชั้น | เครื่องมือ | หน้าที่ |
|---|---|---|
| **Frontend** | [Three.js](https://threejs.org/) 0.170 | ฉาก 3D, ตัวละคร chibi, แสง/เงา/แอนิเมชัน |
| | [Vite](https://vite.dev/) 6 | dev server + bundler (HMR เร็ว, tree-shaking) |
| | JavaScript ES Modules | ไม่มี TypeScript, ไม่มีเฟรมเวิร์ก — import/export โดยตรง |
| **Deploy หน้าเว็บ** | [Vercel](https://vercel.com) | โฮสต์ static site (HTML/CSS/JS/Three.js) — build + deploy จาก GitHub push |
| **Multiplayer Server** | [PartyServer](https://partyserver.dev) + [Cloudflare Workers](https://workers.cloudflare.com) | ห้องตามรหัส 4 หลัก (1 Durable Object/ห้อง), sync ตำแหน่ง/READY/ทีม/เริ่มเกม/คะแนน — WebSocket แบบ stateful |
| **Deploy Server** | [Wrangler](https://developers.cloudflare.com/workers/wrangler/) | deploy worker ขึ้น Cloudflare Workers |
| **ฟอนต์** | [Kanit](https://fonts.google.com/specimen/Kanit) (Google Fonts) | ฟอนต์ไทยหลักทั้งเกม |

### ทำไมใช้ Vercel + Cloudflare Workers

- **Vercel**: เหมาะกับ static frontend (HTML + JS + CSS) — deploy ฟรีทุก push, CDN ทั่วโลก, SSL อัตโนมัติ
- **Cloudflare Workers + Durable Objects**: stateful WebSocket server แบบ serverless — 1 ห้อง = 1 Durable Object, เก็บสถานะผู้เล่นทั้งหมดใน memory, รองรับฟรี 100K requests/วัน (รวมข้อความ WebSocket), latency ต่ำเพราะ worker รันใกล้ผู้ใช้ที่สุด

---

## 🎮 วิธีเล่น

- **ใส่ชื่อ → 🆕 สร้างห้อง** (ได้รหัส 4 หลัก) → แชร์รหัสให้เพื่อน หรือ **เล่นคนเดียว**
- เพื่อนใส่ชื่อ → **🔑 เข้าร่วมห้องด้วยรหัส** → ใส่รหัส → อยู่ในห้องเดียวกัน
- เดิน: `W A S D` หรือลูกศร · หมุน: `Q` / `E` · กระโดด: `Space` · ซูม: ล้อเมาส์
- **READY** (ลานไม้แปดเหลี่ยมขอบมนกลางเกาะ Tropical Atoll — ไม้ระแนงโทนซีด กรอบไม้ เสาไม้เตี้ย/เชือกป่าน บันได 2 ขั้นทางเข้า; แผ่นป้ายพื้นเข้มขอบนีออน + คำ READY / TEAM A-B ตัวขาวเรืองแสงบนลานไม้ (ไม่มีป้ายไม้ตั้งพื้น) + **แถบไฟนีออนเรืองแสงรอบขอบ**: เขียวมินต์โหมดปกติ / ซีกซ้ายแดง-ขวาน้ำเงินโหมดทีม-บอส และสว่างขึ้นเมื่อมีคนขึ้นลาน): ยืนบนลาน = พร้อม (เดินออก = หลุดพร้อมทันที) — โหมดทีม/บอสมีตาข่ายวอลเลย์บอลกลางลาน เดินข้ามฝั่ง = เปลี่ยนทีม
- **CUSTOM** (ปุ่ม ⚙ บนการ์ดโหมดในแผงขวา): โฮสต์กดเพื่อเลือกโหมด/ตั้งกติกา/จัดทีม — คนอื่นเห็นชิป "🔒 หัวห้องตั้งค่าโหมด" (หรือ "👑 หัวห้องกำลังตั้งค่าโหมด…")
- **START GAME** (ปุ่มเหลืองแถบล่างของแผงขวา — โฮสต์เท่านั้น): ต้องพร้อมบนลาน READY ก่อน แล้วกดเริ่มได้เลย → ทุกคนเห็นหน้าจอ **Lobby Capture** (ภาพหน้าจอล็อบบี้ + นับถอยหลัง 4→3→2→1) 4 วินาที แล้วเข้าเกมพร้อมกันทันที
- คนไม่พร้อม = ผู้ชม (ดูเพื่อนเล่น)

---

## 🎮 โหมดเกม

| โหมด | วิธีเล่น |
|---|---|
**โหมดหลัก 2 โหมด:** **พิมพ์เร็ว** (มี 3 โหมดย่อย: ปกติ / Deadmatch / Team Fight) และ **Fight Boss** (โหมดแยก)

| โหมด | วิธีเล่น |
|---|---|
| ⌨️ **พิมพ์เร็ว — ปกติ** | ต่างคนต่างพิมพ์คำ 60 วิ — ใครคะแนนสูงสุดชนะ |
| ⚔️ **พิมพ์เร็ว — Deadmatch** | เดธแมตช์ FFA — ทุกคนสู้กัน, HP = เวลา, เลือกระดับคำเพื่อโจมตี/ฮีล/ป้องกัน |
| 🤝 **พิมพ์เร็ว — Team Fight** | 🔴 แดง vs 🔵 น้ำเงิน — ใช้ engine Attack แบบทีม |
| 👹 **Fight Boss** (โหมดแยก) | ฝั่งหลบ 🛡️ ป้องกัน vs ฝั่งโจมตี ⚔️ ทำภารกิจลด HP บอส |

---

## 🧩 จะเพิ่มมินิเกมใหม่ทำยังไง

Project นี้ถูกออกแบบให้ **เพิ่มมินิเกมใหม่ได้โดยไม่ต้องแก้ core logic** — มินิเกม = คลาส `Round` ที่สืบทอดจากโครงกลาง (`BaseRound`) แล้ว register ใน `registry.js`

**📖 คู่มือฉบับเต็ม: [docs/ADDING_A_MINIGAME.md](docs/ADDING_A_MINIGAME.md)**

### 5 ขั้นตอนสั้น ๆ

1. **เพิ่มโหมดใน MODES** → `src/shared/config/presets.js` — ชื่อ, ไอคอน, กติกา, variant
2. **สร้างคลาส XxxRound** → `src/minigame/<ชื่อ>/index.js` — logic เกม (ห้ามแตะ DOM/Three.js)
3. **ลงทะเบียน** → `src/minigame/registry.js` — variant → คลาส
4. **ต่อเข้ากับ App** → `beginGame()` / event handler / `drawGame()`
5. **เขียน HUD + CSS** → `screens.js` / `style.css` — neo-brutalist style

### ตัวอย่าง reference

มินิเกมที่มีอยู่ใน `src/minigame/` (เริ่มอ่านจากง่ายไปยาก):

| มินิเกม | โฟลเดอร์ | เหมาะเริ่มต้น |
|---|---|---|
| พิมพ์เร็ว — ปกติ | `text-typing/index.js` | ✅ เรียบง่ายที่สุด — timer, input, score, result |
| พิมพ์เร็ว — Deadmatch (FFA) | `attack/index.js` | HP, ระดับคำ, AI bots |
| Fight Boss | `boss/index.js` | หลายภารกิจ, cooldown, 2 ฝั่ง, quiz bank |

### กฎสำคัญในการเขียนมินิเกม

| ✅ ควรทำ | ❌ หลีกเลี่ยง |
|---|---|
| เก็บกติกาใน Round class | เขียน if/else กติกาใน App.js หรือ screens.js |
| ใช้ `dt` ใน `tick(dt)` | `setInterval` / `Date.now()` ใน Round |
| สื่อสารผ่าน `onEvent(type, data)` | เรียก Three.js/DOM จากใน Round |
| ข้อความ UI ภาษาไทย กระชับ | ใส่ข้อความอังกฤษยาวในหน้าเกม |
| เพิ่ม CSS class prefix เฉพาะเกม | แก้ class กลาง (`.card`, `.btn`) ที่เกมอื่นใช้ |
| `results` = `[{ id, name, score, … }]` เรียงมาก→น้อย | ส่งข้อมูลคนละ format กับที่มี |

---

## 📁 โครงสร้างโปรเจกต์

```text
.
├─ index.html                      # entry HTML (fonts + canvas + #ui)
├─ package.json                    # scripts: dev, build, party:dev, party:deploy
├─ wrangler.jsonc                  # config Cloudflare Worker (PartyServer)
├─ server/
│  └─ index.js                     # GameRoom Durable Object (lobby/start/คะแนน)
├─ .env.example                    # ตัวอย่าง env: VITE_PARTY_HOST
├─ docs/
│  ├─ ARCHITECTURE.md              # ภาพรวม architecture + lifecycle ของรอบเกม
│  ├─ ADDING_A_MINIGAME.md         # คู่มือเพิ่มมินิเกม (step-by-step + code)
│  └─ examples/SampleRound.js      # โครงคลาส Round ตัวอย่าง
├─ src/
│  ├─ main.js                      # entry: import CSS + App
│  │
│  ├─ shared/                      # 🔹 ของใช้ร่วมกันทั้งโปรเจกต์
│  │  ├─ game/
│  │  │  ├─ world.js               # ฉาก 3D: ล็อบบี้, สนามแข่ง, โพเดียม
│  │  │  ├─ character3d.js         # ตัวละคร chibi 3D (สร้าง/อนิเมชัน/ป้าย/มงกุฎ/ทา texture ลายผิว)
│  │  │  ├─ emoji-render.js        # render อีโมจิ → canvas/texture
│  │  │  ├─ skinPatterns.js        # ลายผิว 26 แบบ (procedural canvas: ทาบทั้งหัว/ตัว/แขน/ขา) + ภาพตัวอย่าง
│  │  │  └─ emoji-svg.js           # SVG data ของอีโมจิหน้า
│  │  ├─ config/
│  │  │  └─ presets.js             # MODES, WORDS, สี/ตัวละคร, DEFAULT_SETTINGS
│  │  ├─ net/
│  │  │  └─ partyClient.js         # WebSocket client (PartyClient)
│  │  ├─ ui/
│  │  │  ├─ ui.js                  # DOM helper (el, ScreenManager, toast, confetti)
│  │  │  └─ style.css              # CSS หลัก (neo-brutalist, font, responsive)
│  │  └─ assets/audio/             # (ใหม่) ไฟล์เสียง (BGM, SFX)
│  │
│  ├─ app/                         # 🔹 App shell (กำลังแยกเป็น welcome/lobby/game)
│  │  ├─ App.js                    # state machine หลัก + 3D loop + multiplayer sync
│  │  └─ screens.js                # หน้าจอ/HUD ทั้งหมด (HTML overlay)
│  │
│  └─ minigame/                    # 🔹 มินิเกม (1 folder = 1 เกม)
│     ├─ registry.js               # register minigame (variant → คลาส Round)
│     ├─ shuffle.js                # util ร่วม (สับไพ่, จัดทีม)
│     ├─ text-typing/index.js      # โหมดพิมพ์เร็วปกติ (TypingRound)
│     ├─ attack/index.js           # โหมด Attack/Team (AttackRound)
│     └─ boss/
│        ├─ index.js               # โหมด Fight Boss (BossRound)
│        └─ quizBank.js            # คลังคำถาม Quiz
└─ .github/PULL_REQUEST_TEMPLATE.md
```

---

## 🌐 Multiplayer — วิธีต่อ PartyServer

### ภาพรวม

```text
ผู้เล่น ──wss──►  PartyServer worker (Cloudflare Workers)
  ▲                 GameRoom (Durable Object ต่อ 1 ห้อง)
  │                 lobby: ผู้เล่น/pos/rot/ready/team
Vercel              settings: โหมด/เวลา/HP บอส
(static files)      game: คะแนน/ผล/อันดับ
```

- **ไม่ตั้งค่า server** = เล่นคนเดียวออฟไลน์ (ทุกโหมด)
- **ตั้งค่า server** = เล่นหลายคนผ่านเน็ต (พิมพ์เร็ว · ปกติ; โหมดอื่นกำลังทำ)

### ทดสอบในเครื่อง (2 แท็บ)

```bash
npm run party:dev     # เทอร์มินัล 1 — worker → ws://localhost:8787
npm run dev           # เทอร์มินัล 2 — http://localhost:5173
```

เปิด `http://localhost:5173/?party=localhost:8787` 2 แท็บ → สร้างห้อง/เข้ารหัส

### Deploy server (Cloudflare Workers)

```bash
npx wrangler login          # ล็อกอิน Cloudflare (ครั้งแรก)
npm run party:deploy        # deploy → URL เช่น *.workers.dev
```

จากนั้นที่ **Vercel Dashboard** → Project Settings → Environment Variables:

```text
VITE_PARTY_HOST = <worker-host>.workers.dev
```

Redeploy Vercel → เล่นออนไลน์ได้ทันที (หรือต่อท้าย URL ด้วย `?party=<host>` ทดสอบชั่วคราว)

### ฟีเจอร์ที่ sync แล้ว

| ฟีเจอร์ | สถานะ |
|---|---|
| ห้องรหัส 4 หลัก, สร้าง/เข้า/ออก, โฮสต์, ห้องเต็ม 12 คน | ✅ |
| ตำแหน่ง/READY/ทีม/ตั้งค่าโหมด | ✅ |
| โฮสต์เริ่มเกม → ทุกคนเข้าเกมเวลาเดียวกัน (countdown) | ✅ |
| พิมพ์เร็ว · ปกติ: คะแนนสด + ผลรวม/อันดับจาก server | ✅ |
| Deadmatch / Team Fight / Fight Boss ในห้องหลายคน | ⏳ กำลังทำ |
| ตัวละคร/แอนิเมชันระหว่างแข่ง, reconnect อัตโนมัติ | ⏳ กำลังทำ |

---

## 🛠 อ้างอิง

- [Three.js docs](https://threejs.org/docs/)
- [PartyServer](https://partyserver.dev) — ไลบรารี Durable Object stateful server
- [Cloudflare Workers](https://workers.cloudflare.com) — รัน PartyServer ฟรี
- [Wrangler](https://developers.cloudflare.com/workers/wrangler/) — CLI deploy/monitor Workers
- [Vercel](https://vercel.com/docs) — โฮสต์ static site ฟรี

## 🤝 Contributing

- [CONTRIBUTING.md](CONTRIBUTING.md) — branching, code style, PR checklist
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — architecture overview
- เปิด PR ด้วย template ที่มีให้
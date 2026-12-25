# 🎉 Party Minigames — Team Co-op

เว็บ **ปาร์ตี้มินิเกม 3D** เล่นบนเดสก์ท็อป (เบราว์เซอร์) รองรับผู้เล่น 10+ คนในห้องเดียว — ภาษาไทยทั้งเกม  
สแต็ก: **Three.js + Vite + JavaScript (ES Modules)** ไม่มีเฟรมเวิร์ก ไม่มี TypeScript

> **สถานะปัจจุบัน:** โปรโตไทป์เล่นได้ในเครื่องเดียว — ในห้องมีเฉพาะผู้เล่นจริง (ไม่มีบอท/ผู้เล่นจำลอง) ผู้เล่นคนเดียวเป็นโฮสต์ของห้อง  
> ระบบผู้เล่นหลายคนจริง (game server) ยังไม่ได้ต่อ — ดูแผนใน [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## 🚀 เริ่มต้นใช้งาน

ต้องมี **Node.js 18+** (แนะนำ 20+) และ npm

```bash
npm install        # ติดตั้ง dependencies (three, vite)
npm run dev        # เปิด dev server → http://localhost:5173
npm run build      # build production ลง dist/
npm run preview    # เปิดดูไฟล์ที่ build แล้ว
```

เปิดด้วยเบราว์เซอร์เดสก์ท็อป (ออกแบบสำหรับจอเดสก์ท็อปกว้าง ≥ 820px, ไม่รองรับมือถือ)

---

## 🎮 โหมดเกมที่มีตอนนี้

| โหมด | `variant` | รูปแบบ |
|---|---|---|
| ⌨️ พิมพ์เร็ว ปกติ | `normal` | ต่างคนต่างพิมพ์ 60 วินาที ใครคะแนนสูงสุดชนะ |
| ⚔️ Attack | `attack` | FFA — HP = เวลา พิมพ์คำ 5 ระดับเพื่อโจมตี/ฮีล/ป้องกัน |
| 🤝 Team Attack | `team` | 🔴 แดง vs 🔵 น้ำเงิน (ใช้ engine ของ Attack) |
| 👹 Fight Boss | `boss` | ฝั่งหลบ 🛡️ vs ฝั่งโจมตี ⚔️ + ภารกิจ 5 แบบ ลด HP บอส |

### วิธีเล่นในล็อบบี้
- เดิน: `W A S D` หรือลูกศร · หมุนตัวละคร: `Q` / `E` · กระโดด: `Space` · ซูม: ล้อเมาส์
- **READY** (แผ่นใหญ่ฝั่งซ้าย): ยืน = พร้อม (พร้อมค้าง) — โหมด team/boss แผ่นแบ่งครึ่งบน-ล่าง: ครึ่งบน = ทีม A, ครึ่งล่าง = ทีม B
- **CUSTOM** (วงน้ำเงินฝั่งขวาล่าง): ยืนเพื่อเปิดแผงตั้งค่าโหมด/กติกา/จัดทีม
- **START GAME** (วงเหลืองฝั่งขวาบน): โฮสต์ยืนค้าง 3 วินาที = เริ่มเกม
- คนที่ไม่พร้อม = ผู้ชม (spectator)

---

## 📁 โครงสร้างโปรเจกต์

```text
.
├─ index.html                  # entry HTML (fonts + canvas + #ui)
├─ package.json
├─ docs/
│  ├─ ARCHITECTURE.md          # ภาพรวมสถาปัตยกรรม + lifecycle ของรอบเกม
│  ├─ ADDING_A_MINIGAME.md     # คู่มือเพิ่มมินิเกมใหม่ (สำหรับทีม)
│  └─ examples/SampleRound.js  # โครงคลาส Round ตัวอย่าง
├─ src/
│  ├─ main.js                  # entry: import CSS + App
│  ├─ app/
│  │  ├─ App.js                # state machine, 3D loop, lobbies, ต่อ event ของ round
│  │  ├─ screens.js            # หน้าจอ/HUD ทั้งหมด (HTML overlay)
│  │  ├─ ui.js                 # DOM helper (el, ScreenManager, toast, confetti)
│  │  └─ style.css             # สไตล์ทั้งหมด (Neo-Brutalist Arcade)
│  ├─ config/
│  │  └─ presets.js            # MODES, WORD_TIERS, WORDS, สี/ตัวละคร, DEFAULT_SETTINGS
│  ├─ game/
│  │  ├─ world.js              # ฉาก 3D: ล็อบบี้ (อ่าวเสี้ยว+ท่าเรือ), สนามแข่ง, โพเดียม
│  │  ├─ character3d.js        # ตัวละคร chibi 3D (สร้าง/อนิเมชัน/ป้ายชื่อ)
│  │  ├─ emoji-render.js       # วาดอีโมจิ → canvas/texture
│  │  └─ emoji-svg.js          # ข้อมูล SVG ของอีโมจิหน้าที่ใช้ในเกม
│  └─ minigames/
│     ├─ registry.js           # variant → คลาส Round (จุดลงทะเบียนมินิเกม)
│     ├─ shuffle.js            # util ร่วม (สับไพ่)
│     ├─ typing/
│     │  ├─ TypingRound.js     # โหมด normal
│     │  └─ AttackRound.js     # โหมด attack + team
│     └─ boss/
│        ├─ BossRound.js       # โหมด boss
│        └─ quizBank.js        # คลังคำถาม Quiz (ข้อมูล)
└─ .github/PULL_REQUEST_TEMPLATE.md
```

---

## 🧩 จะเพิ่มมินิเกมใหม่ทำยังไง

อ่านคู่มือทีละขั้นพร้อมโค้ดตัวอย่าง: **[docs/ADDING_A_MINIGAME.md](docs/ADDING_A_MINIGAME.md)**

สรุปสั้น ๆ:
1. เพิ่มโหมดใน `MODES` ที่ `src/config/presets.js` (`variant` ใหม่)
2. สร้างคลาส `XxxRound` ใน `src/minigames/<ชื่อเกม>/` (มี `kind`, `start()`, `tick(dt)`, `state`, `onEvent('done', …)`)
3. ลงทะเบียนใน `src/minigames/registry.js`
4. ต่อ `App.js` (`beginGame` / event handler) + HUD ใน `screens.js` (+ CSS)
5. ทดสอบทุกเส้นทาง (โฮสต์ / ผู้เล่น / ผู้ชม) แล้วอัปเดตเอกสาร

---

## 🤝 การทำงานเป็นทีม

- อ่าน [CONTRIBUTING.md](CONTRIBUTING.md) — branching, สไตล์โค้ด, checklist ก่อนเปิด PR
- แนวทางสถาปัตยกรรม/ข้อตกลง: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- เปิด PR ด้วย template ที่มีให้ (สรุปการเปลี่ยนแปลง + วิธีทดสอบ + checklist)

## 🛠 เทคนิคที่ใช้
- [Three.js](https://threejs.org/) 0.170 — ฉาก 3D/ตัวละคร
- [Vite](https://vite.dev/) 6 — dev server + bundler
- ฟอนต์ Kanit (Google Fonts) · ไอคอน/อีโมจิเป็น SVG ฝังในโปรเจกต์

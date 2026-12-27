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

## 🧩 จะเพิ่มมินิเกมใหม่ทำยังไง

Project นี้ถูกออกแบบให้ **เพิ่มมินิเกมใหม่ได้โดยไม่ต้องแก้ core logic** — มินิเกม = คลาส `Round` ที่สืบทอดจากโครงกลาง (`BaseRound`) แล้ว register ใน `registry.js`

**📖 คู่มือฉบับเต็ม: [docs/ADDING_A_MINIGAME.md](docs/ADDING_A_MINIGAME.md)**

### 5 ขั้นตอนสั้น ๆ

1. **เพิ่มโหมดใน MODES** → `src/shared/config/presets.js` — ชื่อ, ไอคอน, กติกา, variant
2. **สร้างคลาส XxxRound** → `src/minigame/<ชื่อ>/index.js` — logic เกม (ห้ามแตะ DOM/Three.js)
3. **ลงทะเบียน** → `src/minigame/registry.js` — variant → คลาส
4. **ต่อเข้ากับ App** → `beginGame()` / event handler / `drawGame()`
5. **เขียน HUD + CSS** → `screens.js` / `style.css` — neo-brutalist style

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
- **ตั้งค่า server** = เล่นหลายคนผ่านเน็ต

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
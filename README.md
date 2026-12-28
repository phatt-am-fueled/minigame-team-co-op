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
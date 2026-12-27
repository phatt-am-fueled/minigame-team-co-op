# Contributing — แนวทางทำงานร่วมกัน

ยินดีต้อนรับทีมที่จะมาช่วยทำมินิเกม/ฟีเจอร์เพิ่ม! อ่านเอกสารนี้ก่อนเริ่มแก้โค้ด

## 1. เริ่มต้นในเครื่อง
```bash
git clone <repo-url>
cd team-coop-game   # หรือชื่อโฟลเดอร์ที่ clone มา
npm install
npm run dev         # http://localhost:5173 (เล่นคนเดียวออฟไลน์)
```
ต้องมี Node.js 18+ (แนะนำ 20+) และใช้เบราว์เซอร์เดสก์ท็อป

ถ้าจะทดสอบ **multiplayer (PartyServer)** ในเครื่อง (ต้องมี 2 แท็บ):
```bash
npm run party:dev   # worker ที่ ws://localhost:8787 (wrangler dev) — เทอร์มินัลแยก
npm run dev
# เปิด http://localhost:5173/?party=localhost:8787 ทั้ง 2 แท็บ แล้วสร้างห้อง/เข้าด้วยรหัส
```
แก้ worker (`server/index.js`) หรือ client (`src/shared/net/partyClient.js`) → ทดสอบทั้ง 2 แท็บก่อนเปิด PR (ดูกล่อง "Multiplayer" ใน README)

## 2. โครงสร้างงาน / Branch
- ทำงานบน branch ใหม่เสมอ ตั้งชื่อสื่อความหมาย:
  - `feat/<ชื่อมินิเกมหรือฟีเจอร์>` เช่น `feat/memory-minigame`, `feat/lobby-emote`
  - `fix/<อาการสั้น ๆ>` เช่น `fix/ready-zone-overlap`
  - `docs/<หัวข้อ>` เช่น `docs/adding-minigame`
- แตก branch จาก `main` ล่าสุด แล้วเปิด Pull Request เข้า `main`
- 1 PR = 1 เรื่อง (อย่าเผลอรวม refactor ใหญ่กับฟีเจอร์ใหม่ใน PR เดียว)
- ห้าม push ตรงเข้า `main`

## 3. สไตล์โค้ด (ตามโค้ดเดิมในโปรเจกต์)
- **JavaScript ES Modules** (import/export), ไม่มี TypeScript, ไม่มี framework
- 2 spaces, อัปเดตอัตโนมัติด้วย `.editorconfig` (UTF-8, LF)
- ใช้ single quotes `'…'` และใส่ `;` ปิดคำสั่ง
- ตั้งชื่อไฟล์: คลาส/component ขึ้นต้นตัวใหญ่ (`TypingRound.js`, `App.js`) — ไฟล์ util/config ตัวเล็ก (`presets.js`, `ui.js`)
- คอมเมนต์อธิบาย "ทำไม" เป็นภาษาไทยได้ (โค้ดเดิมคอมเมนต์ไทย) — ส่วนชื่อตัวแปร/ฟังก์ชันใช้อังกฤษ
- UI ทั้งหมดเป็น **ภาษาไทย** (ปุ่ม/ป้าย/คำอธิบาย) · สไตล์ **Neo-Brutalist Arcade**: สีทึบ ขอบดำหนา เงาแข็ง ตัวหนา
- ค่า/สี/ข้อความที่ใช้ซ้ำ ให้ดึงจาก `src/shared/config/presets.js` หรือค่าคงที่ด้านบนไฟล์ อย่า hardcode กระจัดกระจาย
- ไม่เพิ่ม dependency ใหม่ (เช่น framework/state/utility library) โดยไม่ปรึกษาทีมก่อน — โปรเจกต์ตั้งใจให้เบา (three + vite)

## 4. ข้อตกลงสถาปัตยกรรม (สำคัญ)
- **กติกาเกม ต้องอยู่ในคลาส Round** (`src/minigame/**`) เท่านั้น — ห้ามผูกกับ DOM/Three.js
- `src/app/App.js` = ตัวเชื่อม (state machine, ฉาก, เรียก Round, รับ event ไปทำ effect/HUD)
- `src/app/screens.js` = DOM/HUD ทั้งหมด (ไม่เก็บ state เกม)
- `src/game/**` = โลก 3D/ตัวละคร/อีโมจิ
- `src/shared/config/presets.js` = ข้อมูลตั้งต้น/รายการโหมด (โหมดใหม่อยู่ใน `MODES`)
- ลงทะเบียนมินิเกมที่ `src/minigame/registry.js`
- รายละเอียดทั้งหมด + คู่มือเพิ่มมินิเกม: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · [docs/ADDING_A_MINIGAME.md](docs/ADDING_A_MINIGAME.md)

## 5. Commit message
ใช้รูปแบบสั้น ๆ เข้าใจได้:
```text
feat(minigames): add memory match round
fix(lobby): keep READY label readable when 10 players stand on it
docs: explain round contract for new minigames
```
หลีกเลี่ยงการรวม commit ที่ไม่เกี่ยวกันเป็นก้อนเดียว (ถ้าเป็นไปได้)

## 6. Definition of Done (เช็คก่อนเปิด PR)
- [ ] `npm run build` ผ่าน
- [ ] เปิด `npm run dev` ทดสอบด้วยมือ:
  - [ ] โหมดที่แก้/เพิ่ม: host ยืน READY → กด START GAME ที่แผงขวา → หน้าจอ capture 4 วิ → เล่นจริง → จบ → กลับ lobby ได้
  - [ ] กรณีไม่พร้อม (spectator) ไม่พัง
  - [ ] โหมดอื่นทั้ง 3 โหมดเดิม (`normal`, `attack`, `team`, `boss`) ยังเล่นได้ตามปกติ
  - [ ] DevTools console ไม่มี error
- [ ] ไม่มีไฟล์ขยะติดมา (ดู `.gitignore` — ห้าม commit `node_modules/`, `dist/`, ไฟล์ส่วนตัว/ภาพชั่วคราว)
- [ ] อัปเดตเอกสารถ้าเปลี่ยนพฤติกรรม/เพิ่มโหมด (`README.md`, `docs/ARCHITECTURE.md`)
- [ ] ระบุวิธีทดสอบในคำอธิบาย PR (ใช้ template ที่ให้ไว้)

## 7. การรีวิว
- ผู้เขียนอธิบายว่าเปลี่ยนอะไร ทำไม และทดสอบยังไง
- ผู้รีวิวเน้น: กติกาเกมอยู่ใน Round หรือไม่ · ไม่กระทบโหมดอื่น · UI ภาษาไทย/สไตล์ตรงกัน · ประสิทธิภาพยังลื่น (10+ ตัวละคร)
- ควรมีผู้อนุมัติอย่างน้อย 1 คนก่อน merge (squash merge แนะนำ)

## 8. Branch protection & Release (tag)

- `main` ถูก protect (ruleset): **ต้องเปิด Pull Request เข้า `main` เท่านั้น** — push ตรง/force push/ลบ branch ไม่ได้
- PR ต้องผ่าน build และレビュー (ขอ 0 approval สำหรับ repo เดี่ยว; ถ้าทีมใหญ่ขึ้นเพิ่ม required approvals ได้ที่ Settings → Rules)
- **Vercel deploy production เฉพาะ tag** ขึ้นต้นด้วย `v` (เช่น `v1.2.0`) — merge PR เข้า `main` แล้วยังไม่อัปเว็บจนกว่าจะ push tag:

```bash
git checkout main && git pull
git tag v1.2.0
git push origin v1.2.0   # → GitHub Actions "Production tag deployment" → Vercel production
```

- ต้องมี secrets ใน GitHub Actions: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (ดู README)
- Worker (PartyServer) แยกต่างหาก: `npm run party:deploy` เมื่อแก้ `server/index.js`

## 8. ต้องการความช่วยเหลือ
- อ่าน `docs/ARCHITECTURE.md` ก่อนถาม
- เปิด issue ใน repo (อธิบายอาการ/ขั้นตอนทำให้เกิด/ภาพหน้าจอถ้ามี)

// ── Minigame registry: จุดเดียวที่รวม "โหมด → คลาสที่สร้างรอบเกม" ──
// เพิ่มมินิเกมใหม่:
//   1) เพิ่มโหมดใน MODES ที่ src/config/presets.js (id + variant + กติกา/สี/ป้าย)
//   2) สร้างคลาส Round ของเกมนั้นใน src/minigames/<ชื่อเกม>/ (ดู docs/ADDING_A_MINIGAME.md)
//   3) import + เพิ่มเคสใน createRound() ด้านล่าง
//   4) ต่อ HUD/หน้าจอใน src/app/screens.js และเงื่อนไขเริ่มเกมใน src/app/App.js (beginGame)
import { TypingRound } from './typing/TypingRound.js';
import { AttackRound } from './typing/AttackRound.js';
import { BossRound } from './boss/BossRound.js';

// variant (ใน presets.js) → คลาสมินิเกม
export const ROUND_CLASSES = {
  normal: TypingRound,   // พิมพ์เร็วปกติ (1 นาที)
  attack: AttackRound,   // FFA — HP = เวลา
  team: AttackRound,     // Team Attack — ใช้ engine เดียวกับ attack แต่ teams = [แดง, น้ำเงิน]
  boss: BossRound,       // Fight Boss — ฝั่งหลบ/ฝั่งโจมตี + ภารกิจ
};

// สร้าง round ตาม variant| ctx = { words, roundSec, duration, rule, teams, initialTier, bossHp, bossLeftIds, bossRightIds, players, onEvent }
export function createRound(variant, ctx) {
  const { words, roundSec, duration, rule, teams, initialTier, bossHp, bossLeftIds, bossRightIds, players, onEvent } = ctx;
  switch (variant) {
    case 'normal':
      return new TypingRound({ words, duration: roundSec, players, onEvent });
    case 'attack':
    case 'team':
      return new AttackRound({ words, duration, rule, teams, initialTier, players, onEvent });
    case 'boss':
      return new BossRound({ bossHp, coverAll: true, players, leftIds: bossLeftIds, rightIds: bossRightIds, onEvent });
    default:
      console.warn('[minigames] ไม่รู้จัก variant "' + variant + '" — fallback เป็นโหมดพิมพ์เร็วปกติ');
      return new TypingRound({ words, duration: roundSec, players, onEvent });
  }
}

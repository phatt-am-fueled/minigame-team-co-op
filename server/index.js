// ── PartyServer Worker: ห้องเกมมินิเกม (1 ห้อง = 1 Durable Object) ──
// หน้าที่: จัดการ lobby แบบเรียลไทม์ (ผู้เล่น/ตำแหน่ง/READY/ทีม/ตั้งค่า), เริ่มเกมพร้อมกัน,
//          และรวมคะแนน/ผลของโหมด "พิมพ์เร็วปกติ" (แต่ละเครื่องรัน TypingRound ของตัวเอง แล้วส่งคะแนนเข้ามา)
// รันในเครื่อง: npm run party:dev  ·  ขึ้น Cloudflare: npm run party:deploy
import { routePartykitRequest, Server } from "partyserver";

const MAX_PLAYERS = 12;
const MODE_VARIANTS = { normal: "normal", attack: "attack", team: "team", boss: "boss" };
const TEAM_RULES = ["time", "hp"];
const BOSS_HP = [400, 600, 800, 1200, 1600];
const START_CAPTURE_MS = 4200;   // หน้าจอ capture 4 วิก่อนเข้าเกม (ตรงกับ client)
// ช่องเกิด 12 ช่อง (ตรงกับ SPAWN_SLOTS ฝั่ง client) — เรียงแถวหน้า/หลัง
const SPAWN_SLOTS = [
  { x: 0, z: 11.15 }, { x: -1.6, z: 11.12 }, { x: 1.6, z: 11.12 },
  { x: -3.15, z: 11.05 }, { x: 3.15, z: 11.05 },
  { x: -0.85, z: 10.62 }, { x: 0.85, z: 10.62 }, { x: -1.7, z: 10.58 }, { x: 1.7, z: 10.58 },
  { x: -2.55, z: 10.55 }, { x: 2.55, z: 10.55 }, { x: 0, z: 10.6 },
];

const clampNum = (v, lo, hi, dflt) => (Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : dflt);
const cleanStr = (v, max, dflt) => {
  const str = typeof v === "string" ? v.trim().slice(0, max) : "";
  return str || dflt;
};
const cleanColor = (v, dflt) => (/^#[0-9a-fA-F]{3,8}$/.test(String(v)) ? String(v) : dflt);
const cleanPattern = (v) => (["solid", "stripe", "dot", "star"].includes(v) ? v : "solid");
const makePid = (players) => {
  for (let i = 0; i < 20; i++) {
    const pid = Math.random().toString(36).slice(2, 7);
    if (pid.length >= 4 && !players.has(pid)) return pid;
  }
  return "p" + Date.now().toString(36);
};

export class GameRoom extends Server {
  // เก็บ state ในหน่วยความจำของ Durable Object (ห้องมีชีวิตเมื่อมีคนต่ออยู่)
  init() {
    if (this._ready) return;
    this._ready = true;
    this.hostId = null;
    this.settings = { modeId: "normal", teamRule: "time", duration: 180, bossHp: 800 };
    this.players = new Map();   // pid → { id, name, emoji, color, pattern, faceTint, x, z, rot, ready, team, joinedAt, connId }
    this.conns = new Map();     // connection.id → pid
    this.phase = "lobby";       // lobby | game
    this.hostEditing = false;   // หัวห้องกำลังเปิดแผง CUSTOM อยู่ (ให้เพื่อนเห็นสถานะ)
    this.game = null;
    this.dirty = false;
    this._timer = null;
    this._joinDeadlines = new Map();   // conn.id → timeout (ปิดถ้าไม่ส่ง join ภายใน 8 วิ)
  }

  onStart() {
    this.init();
  }

  onConnect(connection) {
    this.init();
    const to = setTimeout(() => {
      if (!this.conns.has(connection.id)) {
        try { connection.close(4001, "no join"); } catch {}
      }
    }, 8000);
    this._joinDeadlines.set(connection.id, to);
  }

  onClose(connection) {
    this.init();
    const t = this._joinDeadlines.get(connection.id);
    if (t) { clearTimeout(t); this._joinDeadlines.delete(connection.id); }
    const pid = this.conns.get(connection.id);
    if (!pid) return;
    this.conns.delete(connection.id);
    this.players.delete(pid);
    if (this.game) { delete this.game.scores[pid]; delete this.game.results[pid]; }
    if (this.hostId === pid) {
      const next = [...this.players.values()].sort((a, b) => a.joinedAt - b.joinedAt)[0];
      this.hostId = next ? next.id : null;
      this.hostEditing = false;
    }
    if (this.players.size === 0) {
      this.stopTimer();
      this.phase = "lobby";
      this.game = null;
      this.hostId = null;
      this.hostEditing = false;
      this.dirty = false;
      return;
    }
    this.broadcastLobby();
  }

  onMessage(connection, raw) {
    this.init();
    let msg;
    try { msg = JSON.parse(typeof raw === "string" ? raw : String(raw)); } catch { return; }
    if (!msg || typeof msg !== "object") return;
    const pid = this.conns.get(connection.id);

    if (msg.t === "join") return this.handleJoin(connection, msg);
    if (!pid) return;
    const me = this.players.get(pid);
    if (!me) return;

    switch (msg.t) {
      case "move": {
        if (typeof msg.x === "number" && Number.isFinite(msg.x)) me.x = clampNum(msg.x, -20, 20, me.x);
        if (typeof msg.z === "number" && Number.isFinite(msg.z)) me.z = clampNum(msg.z, -20, 20, me.z);
        if (typeof msg.rot === "number" && Number.isFinite(msg.rot)) me.rot = msg.rot;
        if (typeof msg.ready === "boolean") me.ready = msg.ready;
        if (msg.team === "A" || msg.team === "B") me.team = msg.team;
        this.dirty = true;
        break;
      }
      case "settings": {
        if (pid !== this.hostId || this.phase !== "lobby") return;
        const s = msg.settings || {};
        if (s.modeId in MODE_VARIANTS) this.settings.modeId = s.modeId;
        if (TEAM_RULES.includes(s.teamRule)) this.settings.teamRule = s.teamRule;
        if (Number.isFinite(+s.duration)) this.settings.duration = Math.round(clampNum(s.duration, 60, 600, this.settings.duration));
        if (Number.isFinite(+s.bossHp)) { const hp = Math.round(+s.bossHp); if (BOSS_HP.includes(hp)) this.settings.bossHp = hp; }
        if (msg.teams && typeof msg.teams === "object") {
          for (const [id, team] of Object.entries(msg.teams)) {
            const p = this.players.get(id);
            if (p && (team === "A" || team === "B")) p.team = team;
          }
        }
        this.broadcastLobby();
        break;
      }
      case "editing": {
        if (pid !== this.hostId || this.phase !== "lobby") return;
        this.hostEditing = !!msg.on;
        this.broadcastLobby();
        break;
      }
      case "start": {
        if (pid !== this.hostId || this.phase !== "lobby") return;
        const ready = [...this.players.values()].filter((p) => p.ready).sort((a, b) => a.joinedAt - b.joinedAt);
        if (!ready.length) { this.send(connection, { t: "error", code: "no_ready" }); return; }
        const variant = MODE_VARIANTS[this.settings.modeId] || "normal";
        const duration = variant === "normal" ? 60 : 180;
        const roster = ready.map((p) => ({
          id: p.id, name: p.name, emoji: p.emoji, color: p.color, pattern: p.pattern,
          faceTint: p.faceTint, ready: true, team: p.team,
        }));
        this.phase = "game";
        this.hostEditing = false;
        this.game = {
          variant, duration, roster,
          startAt: Date.now() + START_CAPTURE_MS,
          scores: {}, results: {}, scoreDirty: false, lastScoresSent: 0,
        };
        this.sendAll({
          t: "start", startAt: this.game.startAt, duration, variant,
          settings: { ...this.settings }, roster,
        });
        this.ensureTimer();
        break;
      }
      case "score": {
        const g = this.game;
        if (!g || g.variant !== "normal" || !g.roster.some((x) => x.id === pid)) return;
        if (Date.now() < g.startAt) return;
        g.scores[pid] = clampNum(msg.score, 0, 100000, 0);
        g.scoreDirty = true;
        break;
      }
      case "result": {
        const g = this.game;
        if (!g || !g.roster.some((r) => r.id === pid)) return;
        g.results[pid] = {
          score: Math.round(clampNum(msg.score, 0, 100000, 0)),
          words: Math.round(clampNum(msg.words, 0, 10000, 0)),
          wpm: Math.round(clampNum(msg.wpm, 0, 400, 0)),
          acc: Math.round(clampNum(msg.acc, 0, 1, 0) * 100) / 100,
        };
        if (g.scoreDirty) { this.broadcastScores(); g.scoreDirty = false; }
        break;
      }
      case "backToLobby": {
        if (pid !== this.hostId && this.players.size > 1) return;
        if (this.phase === "game") {
          this.phase = "lobby";
          this.game = null;
          this.hostEditing = false;
          this.broadcastLobby();
        }
        break;
      }
      case "ping": {
        this.send(connection, { t: "pong", at: msg.at });
        break;
      }
    }
  }

  // ── helpers ──
  send(connection, obj) {
    try { connection.send(JSON.stringify(obj)); } catch {}
  }

  // หมายเหตุ: PartyServer มีเมธอด broadcast(string) อยู่แล้ว — sendAll ไว้ส่ง object (JSON.stringify ให้)
  sendAll(obj, exclude = []) {
    try { this.broadcast(JSON.stringify(obj), exclude); } catch {}
  }

  handleJoin(connection, msg) {
    if (this.conns.has(connection.id)) return;
    const create = !!msg.create;
    if (this.phase !== "lobby") { this.send(connection, { t: "error", code: "room_busy" }); return; }
    if (create && this.players.size > 0) { this.send(connection, { t: "error", code: "room_taken" }); return; }
    if (!create && this.players.size === 0) { this.send(connection, { t: "error", code: "room_not_found" }); return; }
    if (this.players.size >= MAX_PLAYERS) { this.send(connection, { t: "error", code: "room_full" }); return; }

    const pf = msg.profile || {};
    const pid = makePid(this.players);
    const idx = this.players.size;
    const slot = SPAWN_SLOTS[Math.min(idx, SPAWN_SLOTS.length - 1)];
    const p = {
      id: pid,
      name: cleanStr(pf.name, 14, "Player"),
      emoji: cleanStr(pf.emoji, 8, "😀"),
      color: cleanColor(pf.color, "#3b82f6"),
      pattern: cleanPattern(pf.pattern),
      faceTint: cleanColor(pf.faceTint, "#ffffff"),
      x: slot.x, z: slot.z, rot: 0,
      ready: false,
      team: idx % 2 === 0 ? "A" : "B",
      joinedAt: Date.now(),
      connId: connection.id,
    };
    this.players.set(pid, p);
    this.conns.set(connection.id, pid);
    const jt = this._joinDeadlines.get(connection.id);
    if (jt) { clearTimeout(jt); this._joinDeadlines.delete(connection.id); }
    if (!this.hostId || !this.players.has(this.hostId)) this.hostId = pid;

    this.send(connection, {
      t: "welcome", pid, room: this.name, hostId: this.hostId,
      settings: { ...this.settings }, phase: this.phase,
    });
    this.broadcastLobby();
    this.ensureTimer();
  }

  lobbySnapshot() {
    return {
      t: "lobby",
      hostId: this.hostId,
      hostEditing: !!this.hostEditing,
      settings: { ...this.settings },
      players: [...this.players.values()]
        .sort((a, b) => a.joinedAt - b.joinedAt)
        .map((p) => ({
          id: p.id, name: p.name, emoji: p.emoji, color: p.color, pattern: p.pattern, faceTint: p.faceTint,
          x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, rot: Math.round(p.rot * 100) / 100,
          ready: !!p.ready, team: p.team,
        })),
    };
  }

  broadcastLobby() {
    if (this.phase !== "lobby") return;
    this.dirty = false;
    this.sendAll(this.lobbySnapshot());
  }

  broadcastScores() {
    const g = this.game;
    if (!g) return;
    g.lastScoresSent = Date.now();
    const scores = {};
    for (const r of g.roster) scores[r.id] = Math.round(g.scores[r.id] || 0);
    this.sendAll({ t: "scores", scores });
  }

  ensureTimer() {
    if (this._timer) return;
    this._timer = setInterval(() => this.tick(), 100);
  }

  stopTimer() {
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
  }

  tick() {
    const now = Date.now();
    const g = this.game;
    if (this.phase === "game" && g) {
      if (g.variant === "normal") {
        const elapsed = now - g.startAt;
        if (elapsed >= 0) {
          if (g.scoreDirty && now - g.lastScoresSent >= 150) {
            this.broadcastScores();
            g.scoreDirty = false;
          }
          const allDone = g.roster.every((r) => g.results[r.id]);
          if (allDone || elapsed >= g.duration * 1000 + 1500) this.finalizeNormal();
        }
      } else if (now - g.startAt > 15 * 60 * 1000) {
        // กันห้องค้าง: โหมดเดี่ยว (ที่ไม่ใช่ normal) กลับ lobby อัตโนมัติหลัง 15 นาที
        this.phase = "lobby";
        this.game = null;
        this.broadcastLobby();
      }
      return;
    }
    if (this.phase === "lobby" && this.dirty) {
      this.dirty = false;
      this.sendAll(this.lobbySnapshot());
    }
  }

  finalizeNormal() {
    const g = this.game;
    if (!g) return;
    const durMin = Math.max(g.duration / 60, 0.1);
    const results = g.roster.map((r) => {
      const res = g.results[r.id];
      if (res) return { ...r, ...res };
      const score = Math.round(g.scores[r.id] || 0);
      const words = Math.max(0, Math.round(score / 6));
      return {
        ...r, score, words,
        wpm: Math.round((score / 5) / durMin),
        acc: 0,
      };
    });
    results.sort((a, b) => b.score - a.score);
    results.forEach((r, i) => { r.rank = i + 1; });
    this.sendAll({ t: "results", results, duration: g.duration, variant: g.variant, settings: { ...this.settings } });
    this.phase = "lobby";
    this.game = null;
    this.broadcastLobby();
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/health") {
      return Response.json({ ok: true, service: "minigame-party", rooms: ":room" });
    }
    const routed = await routePartykitRequest(request, env);
    if (routed) return routed;
    return new Response("Not Found", { status: 404 });
  },
};

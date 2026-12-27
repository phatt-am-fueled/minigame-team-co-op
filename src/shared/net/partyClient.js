// ── PartyServer client: WebSocket ไปยัง Cloudflare Worker (1 ห้อง = 1 Durable Object ตามรหัสห้อง) ──
// ตั้งค่า host ของ worker: VITE_PARTY_HOST (ตอน build) หรือ localStorage 'mm_party_host' หรือ ?party=localhost:8787
const LS_HOST = 'mm_party_host';

export function resolvePartyHost() {
  try {
    const qs = new URLSearchParams(location.search).get('party');
    if (qs !== null) {
      if (qs) localStorage.setItem(LS_HOST, qs);
      else localStorage.removeItem(LS_HOST);
    }
    const saved = localStorage.getItem(LS_HOST);
    if (saved) return saved.replace(/^https?:\/\//, '').replace(/\/$/, '');
  } catch {}
  return String(import.meta.env.VITE_PARTY_HOST || '').trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
}

export function partyEnabled() { return !!resolvePartyHost(); }

export class PartyClient {
  constructor() {
    this.ws = null;
    this.pid = null;
    this.room = '';
    this.handlers = {};
    this._closedByUs = false;
  }
  on(type, fn) { (this.handlers[type] || (this.handlers[type] = [])).push(fn); return this; }
  _emit(type, msg) {
    for (const fn of this.handlers[type] || []) {
      try { fn(msg); } catch (e) { console.error('[party]', type, e); }
    }
  }
  get live() { return !!(this.ws && this.ws.readyState === 1 && this.pid); }

  connect(host, room, { create = false, profile = {} } = {}) {
    this.close();
    this._closedByUs = false;
    this.pid = null;
    this.room = room;
    // https → wss, http (dev) → ws; ถ้า host ระบุ scheme มาให้ใช้ตามนั้น
    let proto = location.protocol === 'https:' ? 'wss' : 'ws';
    let h = host;
    if (/^wss?:\/\//.test(host)) { proto = host.startsWith('wss') ? 'wss' : 'ws'; h = host.replace(/^wss?:\/\//, ''); }
    const url = proto + '://' + h + '/parties/game-room/' + encodeURIComponent(room);
    let ws;
    try { ws = new WebSocket(url); } catch (e) { this._emit('disconnected', { error: true }); return; }
    this.ws = ws;
    ws.onopen = () => { this._raw({ t: 'join', create, profile }); };
    ws.onmessage = (e) => {
      let msg;
      try { msg = JSON.parse(e.data); } catch { return; }
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'error') { this._emit('server_error', msg); return; }
      if (msg.t === 'welcome') this.pid = msg.pid;
      this._emit(msg.t, msg);
    };
    ws.onclose = () => {
      const mine = this.ws === ws;
      if (mine) this.ws = null;
      this.pid = null;
      if (mine && !this._closedByUs) this._emit('disconnected', {});
    };
    ws.onerror = () => { /* onclose จะตามมา */ };
  }
  _raw(o) { try { if (this.ws && this.ws.readyState === 1) { this.ws.send(JSON.stringify(o)); return true; } } catch {} return false; }
  send(o) { return this._raw(o); }
  close() {
    this._closedByUs = true;
    this.pid = null;
    try { if (this.ws) this.ws.close(); } catch {}
    this.ws = null;
  }
}

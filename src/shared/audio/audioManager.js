// ── AudioManager: Web Audio API procedural SFX + BGM ──
// ไม่พึ่งไฟล์ภายนอก — สร้างเสียงจาก waveforms/envelopes/filters ล้วน ๆ
// ปรับระดับ/ปิดเปิดผ่าน AudioSettings UI ในเกม
// 
// ใช้: import { audio, sfx } from '../shared/audio/audioManager.js'
//      sfx.click() / sfx.correct() / audio.toggle() ฯลฯ
//      audio.loadSettings() — เรียกตอน init (localStorage)
//      audio.playing / audio.sfxOn / audio.musicOn / audio.sfxVol / audio.musicVol

const STORAGE_KEY = 'mm_audio';

let ctx = null;
function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// ── master ──
const master = { sfx: null, music: null };

function ensureMaster() {
  const c = getCtx();
  if (!master.sfx) {
    master.sfx = c.createGain();
    master.sfx.gain.value = 0.48;
    master.sfx.connect(c.destination);
  }
  if (!master.music) {
    master.music = c.createGain();
    master.music.gain.value = 0.22;
    master.music.connect(c.destination);
  }
  return c;
}

// ── settings (localStorage) ──
let _sfxOn = true;
let _musicOn = true;
let _sfxVol = 0.48;
let _musicVol = 0.22;

const SETTINGS_VERSION = 2;   // v2: เลิกใช้ปุ่ม M (ล้างสถานะปิดเสียงค้างจากเวอร์ชันก่อนให้เสียงกลับมาเป็นค่าเริ่มต้น)
function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const v = JSON.parse(raw);
      if (v && v.v >= SETTINGS_VERSION) {
        _sfxOn = v.sfxOn ?? true;
        _musicOn = v.musicOn ?? true;
        _sfxVol = v.sfxVol ?? 0.48;
        _musicVol = v.musicVol ?? 0.22;
      } else {
        // ข้อมูลเก่า (ก่อนมี v): รีเซ็ตเป็นเปิดเสียงทั้งสองอย่าง แล้วบันทึกเป็น v2
        _sfxOn = true; _musicOn = true; _sfxVol = 0.48; _musicVol = 0.22;
        saveSettings();
      }
    }
  } catch (_) { /* ignore */ }
  applySettings();
}

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      v: SETTINGS_VERSION, sfxOn: _sfxOn, musicOn: _musicOn, sfxVol: _sfxVol, musicVol: _musicVol,
    }));
  } catch (_) { /* ignore */ }
}

function applySettings() {
  if (master.sfx) {
    master.sfx.gain.value = _sfxOn ? _sfxVol : 0;
  }
  if (master.music) {
    master.music.gain.value = _musicOn ? _musicVol : 0;
  }
}

// ── helpers ──
function tone(c, { freq = 440, type = 'square', dur = 0.1, vol = 0.3, ramp = -1, pan = 0 } = {}) {
  if (!Number.isFinite(freq) || !Number.isFinite(dur) || !Number.isFinite(vol)) return;
  ensureMaster();
  const now = c.currentTime;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(vol, now + 0.005);
  if (ramp > 0) {
    g.gain.setValueAtTime(vol, now + dur - ramp);
    g.gain.linearRampToValueAtTime(0, now + dur);
  } else {
    g.gain.setValueAtTime(0, now + dur - 0.008);
  }
  let dest = master.sfx;
  if (pan !== 0) {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    osc.connect(g);
    g.connect(p);
    p.connect(dest);
  } else {
    osc.connect(g);
    g.connect(dest);
  }
  osc.start(now);
  osc.stop(now + dur + 0.02);
  return { osc, g };
}

function noise(c, { dur = 0.08, vol = 0.2, ramp = -1, lopass = 8000 } = {}) {
  ensureMaster();
  const now = c.currentTime;
  const N = 2;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * (dur + 0.02)), c.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2) - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const flt = c.createBiquadFilter();
  flt.type = 'lowpass';
  flt.frequency.value = lopass;
  const g = c.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(vol, now + 0.003);
  g.gain.setValueAtTime(0, now + dur);
  src.connect(flt);
  flt.connect(g);
  g.connect(master.sfx);
  src.start(now);
  src.stop(now + dur + 0.02);
}

// two-tone: note1 → note2 (used for confirm/enter)
function twoTone(c, f1, f2, dur = 0.16, gap = 0.04, type = 'triangle') {
  ensureMaster();
  const now = c.currentTime;
  const h = (dur - gap) / 2;
  // tone 1
  (() => {
    const osc = c.createOscillator(); osc.type = type; osc.frequency.value = f1;
    const g = c.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(0.2, now+0.004); g.gain.setValueAtTime(0, now+h);
    osc.connect(g); g.connect(master.sfx); osc.start(now); osc.stop(now+h+0.02);
  })();
  // tone 2
  (() => {
    const osc = c.createOscillator(); osc.type = type; osc.frequency.value = f2;
    const g = c.createGain(); g.gain.setValueAtTime(0, now+h); g.gain.linearRampToValueAtTime(0.2, now+h+0.004); g.gain.setValueAtTime(0, now+dur);
    osc.connect(g); g.connect(master.sfx); osc.start(now+h); osc.stop(now+dur+0.02);
  })();
}

// ── SFX library ──
export const sfx = {
  click() { if (!_sfxOn) return; const c = getCtx(); tone(c, { freq: 880, type: 'sine', dur: 0.06, vol: 0.15 }); },
  hover() { if (!_sfxOn) return; const c = getCtx(); tone(c, { freq: 520, type: 'sine', dur: 0.04, vol: 0.07 }); },
  join() { if (!_sfxOn) return; const c = getCtx(); twoTone(c, 440, 660, 0.24, 0.05, 'triangle'); },
  leave() { if (!_sfxOn) return; const c = getCtx(); twoTone(c, 520, 330, 0.28, 0.06, 'sine'); },
  ready() {
    if (!_sfxOn) return;
    const c = getCtx();
    twoTone(c, 523, 784, 0.2, 0.03, 'triangle');
    setTimeout(() => tone(c, { freq: 1047, type: 'sine', dur: 0.12, vol: 0.13 }), 180);
  },
  unready() { if (!_sfxOn) return; const c = getCtx(); tone(c, { freq: 350, type: 'triangle', dur: 0.14, vol: 0.12, ramp: 0.06 }); },
  countdown(n) {
    // n = 3,2,1 → 1 ฟ้องสั้น
    if (!_sfxOn) return;
    const c = getCtx();
    tone(c, { freq: n === 1 ? 880 : 440, type: 'square', dur: 0.12, vol: 0.18 });
  },
  start() {
    if (!_sfxOn) return;
    const c = getCtx();
    // fanfare-like chord burst
    tone(c, { freq: 523, type: 'triangle', dur: 0.5, vol: 0.18 });
    tone(c, { freq: 659, type: 'triangle', dur: 0.5, vol: 0.14 });
    tone(c, { freq: 784, type: 'triangle', dur: 0.7, vol: 0.15 });
    tone(c, { freq: 1047, type: 'sine', dur: 1.0, vol: 0.12 });
  },
  typeChar() { if (!_sfxOn) return; const c = getCtx(); tone(c, { freq: 660, type: 'sine', dur: 0.025, vol: 0.06 }); },
  typeBack() { if (!_sfxOn) return; const c = getCtx(); tone(c, { freq: 330, type: 'sine', dur: 0.025, vol: 0.05 }); },
  correct() {
    if (!_sfxOn) return;
    const c = getCtx();
    tone(c, { freq: 587, type: 'triangle', dur: 0.12, vol: 0.16 });
    setTimeout(() => tone(c, { freq: 784, type: 'sine', dur: 0.14, vol: 0.11 }), 100);
  },
  wrong() { if (!_sfxOn) return; const c = getCtx(); noise(c, { dur: 0.15, vol: 0.16, lopass: 2000 }); },
  scoreUp() { if (!_sfxOn) return; const c = getCtx(); tone(c, { freq: 1200, type: 'sine', dur: 0.07, vol: 0.09 }); },
  combo(n) {
    // n = combo count; pitch climbs
    if (!_sfxOn) return;
    const c = getCtx();
    const base = 440 + Math.min(n, 8) * 55;
    tone(c, { freq: base, type: 'square', dur: 0.1, vol: 0.15 });
  },
  damage() { if (!_sfxOn) return; const c = getCtx(); noise(c, { dur: 0.18, vol: 0.22, lopass: 3000 }); },
  heal() {
    if (!_sfxOn) return;
    const c = getCtx();
    for (let i = 0; i < 3; i++) {
      setTimeout(() => tone(c, { freq: 400 + i * 120, type: 'sine', dur: 0.18, vol: 0.1 }), i * 80);
    }
  },
  bossHit() { if (!_sfxOn) return; const c = getCtx(); noise(c, { dur: 0.25, vol: 0.3, lopass: 5000 }); },
  bossDefeat() {
    if (!_sfxOn) return;
    const c = getCtx();
    // descending victory chord
    tone(c, { freq: 784, type: 'triangle', dur: 0.6, vol: 0.17 });
    setTimeout(() => tone(c, { freq: 523, type: 'triangle', dur: 0.8, vol: 0.15 }), 400);
    setTimeout(() => tone(c, { freq: 392, type: 'triangle', dur: 1.0, vol: 0.13 }), 800);
  },
  win() {
    if (!_sfxOn) return;
    const c = getCtx();
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(c, { freq: f, type: 'triangle', dur: 0.3, vol: 0.14 }), i * 120);
    });
  },
  lose() {
    if (!_sfxOn) return;
    const c = getCtx();
    tone(c, { freq: 196, type: 'triangle', dur: 0.5, vol: 0.14 });
    setTimeout(() => tone(c, { freq: 165, type: 'triangle', dur: 0.7, vol: 0.12 }), 400);
  },
  podium() { sfx.win(); },
  error() { if (!_sfxOn) return; const c = getCtx(); noise(c, { dur: 0.2, vol: 0.22, lopass: 1500 }); },
};

// ── BGM: looping procedural music ──
let bgmSrc = null;
let bgmGain = null;
let _bgmId = null;  // which bgm is playing
let _lastBgmId = null;  // เพลงล่าสุดที่ควรเล่น (คงไว้เพื่อเล่นต่อหลังปิด→เปิดเสียง)

const bgmPatterns = {
  // home: เพลงสั้นจบสมบูรณ์ 3 ท่อน (A–B–C) โทนมาร์มบา/อูคูเลเล่สดใส — ท่อน C ปิดด้วย cadence G→C แบบนุ่มนวล
  // (ไม่มี crash/kick) คอร์ด C major ค้างยาวแล้วจางเอง + เว้นช่วงสั้น ๆ ก่อนวนใหม่ให้รู้สึกเป็น "เพลงจบ" ไม่ใช่ตัด abruptly
  home(c) {
    const BPM = 110, eighth = 60 / BPM / 2;
    const A2 = 110.0, C3 = 130.81, D3 = 146.83, F3 = 174.61, G3 = 196.0;
    const A3 = 220.0, B3 = 246.94, C4 = 261.63, D4 = 293.66, E4 = 329.63, F4 = 349.23, G4 = 392.0, A4 = 440.0, B4 = 493.88;
    const C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99, A5 = 880.0, C6 = 1046.5;
    const Z = 0;
    // ท่อนละ 16 ขั้น (2 ห้อง) — ท่อน C เป็นท่อนปิด: G (ขั้น 8–11) → C major ค้างยาว (ขั้น 12) แล้วปล่อยเสียงก้อง
    const SECTIONS = [
      { // A — C เมเจอร์ ลัลล้า
        melody: [C5, E5, G5, E5, F5, A5, G5, E5, D5, F5, A5, G5, E5, G5, C5, Z],
        bass:   [C3, Z, Z, Z, F3, Z, Z, Z, G3, Z, Z, Z, C3, Z, Z, G3],
        chords: { 0: [C4, E4], 4: [F4, A4], 8: [G4, B4], 12: [C4, E4] },
        dur: 0.26, oct: 0.035, bassDur: 0.32,
      },
      { // B — Dm–Am–F–G ขี้เล่นขึ้น
        melody: [D5, F5, A5, F5, C5, E5, A5, E5, C5, F5, A5, F5, B4, D5, G5, D5],
        bass:   [D3, Z, Z, Z, A2, Z, Z, Z, F3, Z, Z, Z, G3, Z, Z, Z],
        chords: { 0: [D4, F4], 4: [A3, C4], 8: [F4, A4], 12: [G4, B4] },
        dur: 0.2, oct: 0.045, bassDur: 0.24,
      },
      { // C — Am–F–G → C (ท่อนปิดสมบูรณ์: ทำนองไล่ลงมาจบที่ C5 ค้างยาว)
        melody: [E5, A5, G5, E5, F5, A5, G5, F5, D5, G5, F5, D5, C5, Z, Z, Z],
        bass:   [A2, Z, Z, Z, F3, Z, Z, Z, G3, Z, Z, Z, C3, Z, Z, Z],
        chords: { 0: [A3, C4], 4: [F4, A4], 8: [G4, B4], 12: [C4, E4, G4, C5] },
        dur: 0.26, oct: 0.03, bassDur: 0.32, final: true,
      },
    ];
    const REST_STEPS = 6;         // เว้นช่วงสั้น ๆ ~1.6 วิ ให้คอร์ดปิดท้ายค้างแล้วเงียบพอดีก่อนวนท่อน A
    const CYCLE = SECTIONS.length * 16 + REST_STEPS;
    const now0 = c.currentTime;
    const out = c.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(0.9, now0 + 0.5);
    out.connect(master.music);
    const pluck = (freq, when, dur, vol, type) => {
      if (!freq) return;
      const osc = c.createOscillator();
      osc.type = type || 'triangle';
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(vol, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0006, when + dur);
      osc.connect(g); g.connect(out);
      osc.start(when); osc.stop(when + dur + 0.04);
    };
    let step = 0;
    let nextAt = now0 + 0.06;
    const schedule = () => {
      const horizon = c.currentTime + 0.22;
      while (nextAt < horizon) {
        const pos = step % CYCLE;
        const when = nextAt;
        if (pos < SECTIONS.length * 16) {
          const sec = SECTIONS[Math.floor(pos / 16)];
          const i = pos % 16;
          const last = sec.final && i === 12;
          // ท่อนปิด: ขั้น 8–11 ยกนิดเดียว (+18% สูงสุด) ไม่กระชาก
          const lift = sec.final && i >= 8 && i <= 11 ? 1 + (i - 8) * 0.045 : 1;
          const f = sec.melody[i];
          if (last) {
            // ── จังหวะปิดสมบูรณ์แบบนุ่มนวล (G → C): โน้ต C5 ค้างยาว + คอร์ด C major strum + เบส C3 ยาว ──
            pluck(C5, when, 1.35, 0.16, 'triangle');
            pluck(C6, when + 0.02, 0.95, 0.045, 'sine');          // ประกายอ๊อกเทฟเบา ๆ
            const ch = sec.chords[i];
            ch.forEach((n, k) => pluck(n, when + k * 0.016, 1.3, 0.068, 'triangle'));
            pluck(C3, when, 1.25, 0.19, 'sine');
            // echo กระดิ่งเบา ๆ ตอนท้ายโน้ต (ท่อนที่สองของหางเสียง) ให้รู้สึก "จบ" แบบเพลงกล่องดนตรี
            pluck(E5, when + eighth * 2, 0.5, 0.055, 'sine');
            pluck(G5, when + eighth * 3, 0.6, 0.045, 'sine');
          } else {
            pluck(f, when, sec.dur, 0.15 * lift, 'triangle');
            if (f) pluck(f * 2, when, 0.12, sec.oct * lift, 'sine');
            pluck(sec.bass[i], when, sec.bassDur, 0.2 * lift, 'sine');
            const ch = sec.chords[i];
            if (ch) ch.forEach((n, k) => pluck(n, when + k * 0.014, 0.2, 0.058, 'triangle'));
          }
        }
        // pos >= 48: เว้นช่วง — หางเสียงคอร์ด C ค้างและจางตาม envelope เองก่อนวนท่อน A
        nextAt += eighth;
        step++;
      }
    };
    schedule();
    const timer = setInterval(schedule, 60);
    bgmGain = out; bgmSrc = null;
    return () => { clearInterval(timer); try { out.disconnect(); } catch (_) { /* ignore */ } };
  },
  // lobby: เวอร์ชันนุ่มผ่อนคลายของธีม home — มาร์มบาเบา ๆ C–Am–F–G + เบส + คอร์ดอูคูเลเล่ (92 BPM, ลูป 5.2 วิ)
  lobby(c) {
    const BPM = 92, eighth = 60 / BPM / 2;
    const A2 = 110.0, C3 = 130.81, F3 = 174.61, G3 = 196.0;
    const A3 = 220.0, B3 = 246.94, C4 = 261.63, E4 = 329.63, F4 = 349.23, G4 = 392.0, A4 = 440.0, B4 = 493.88;
    const C5 = 523.25, D5 = 587.33, E5 = 659.25, F5 = 698.46, G5 = 783.99;
    const Z = 0;
    const melody = [E5, G5, C5, G5, E5, A4, C5, E5, F4, A4, C5, F5, D5, G4, B4, D5];
    const bass = [C3, Z, Z, Z, A2, Z, Z, Z, F3, Z, Z, Z, G3, Z, Z, Z];
    const chords = { 0: [C4, E4], 4: [A3, C4], 8: [F4, A4], 12: [G4, B4] };
    const now0 = c.currentTime;
    const out = c.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(0.8, now0 + 0.8);
    out.connect(master.music);
    const pluck = (freq, when, dur, vol, type) => {
      if (!freq) return;
      const osc = c.createOscillator();
      osc.type = type || 'triangle';
      osc.frequency.value = freq;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(vol, when + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0006, when + dur);
      osc.connect(g); g.connect(out);
      osc.start(when); osc.stop(when + dur + 0.04);
    };
    let idx = 0;
    let nextAt = now0 + 0.06;
    const schedule = () => {
      const horizon = c.currentTime + 0.22;
      while (nextAt < horizon) {
        const i = idx % 16, when = nextAt;
        pluck(melody[i], when, 0.36, 0.085, 'triangle');
        if (melody[i]) pluck(melody[i] * 2, when, 0.18, 0.018, 'sine');
        pluck(bass[i], when, 0.62, 0.1, 'sine');
        const ch = chords[i];
        if (ch) ch.forEach((n, k) => pluck(n, when + k * 0.014, 0.5, 0.04, 'triangle'));
        nextAt += eighth;
        idx++;
      }
    };
    schedule();
    const timer = setInterval(schedule, 60);
    bgmGain = out; bgmSrc = null;
    return () => { clearInterval(timer); try { out.disconnect(); } catch (_) { /* ignore */ } };
  },
  // game: energetic pulse
  game(c) {
    const osc = c.createOscillator(); osc.type = 'sawtooth';
    osc.frequency.value = 110;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.05, c.currentTime + 0.8);
    // subtle pulse
    const lfo = c.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 4;
    const lfoG = c.createGain(); lfoG.gain.value = 10;
    lfo.connect(lfoG); lfoG.connect(osc.frequency); lfo.start();
    const flt = c.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 600;
    osc.connect(flt); flt.connect(g); g.connect(master.music);
    osc.start();
    bgmGain = g; bgmSrc = osc;
    return () => { osc.stop(); lfo.stop(); };
  },
  // results: mellow chord
  results(c) {
    const now = c.currentTime;
    const osc = c.createOscillator(); osc.type = 'triangle';
    osc.frequency.value = 196; // G3
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.linearRampToValueAtTime(0.07, now + 1.2);
    osc.connect(g); g.connect(master.music);
    osc.start();
    bgmGain = g; bgmSrc = osc;
    return () => osc.stop();
  },
};

let bgmStop = null;

function playBGM(id) {
  if (id && bgmPatterns[id]) _lastBgmId = id;   // จำเพลงปัจจุบันไว้เสมอ แม้ตอนปิดเสียง
  if (id === _bgmId) return;
  stopBGM();
  if (!_musicOn) return;
  const c = getCtx();
  ensureMaster();
  const pattern = bgmPatterns[id];
  if (pattern) {
    bgmStop = pattern(c);
    _bgmId = id;
  }
}
function resumeBGM() {
  if (!_musicOn || _bgmId) return;
  if (_lastBgmId && bgmPatterns[_lastBgmId]) playBGM(_lastBgmId);
}

function stopBGM() {
  if (bgmStop) { bgmStop(); bgmStop = null; }
  bgmSrc = null;
  bgmGain = null;
  _bgmId = null;
}

// ── public API ──
export const audio = {
  get sfxOn() { return _sfxOn; },
  get musicOn() { return _musicOn; },
  get sfxVol() { return _sfxVol; },
  get musicVol() { return _musicVol; },
  get playing() { return !!_bgmId; },

  loadSettings,
  saveSettings,

  set sfxOn(v) { _sfxOn = !!v; applySettings(); saveSettings(); },
  set musicOn(v) { _musicOn = !!v; applySettings(); saveSettings(); if (!v) stopBGM(); else resumeBGM(); },
  set sfxVol(v) {
    _sfxVol = Math.min(1, Math.max(0, Number(v)));
    if (_sfxVol <= 0 && _sfxOn) _sfxOn = false;      // ลากถึง 0 = ปิดสวิตช์
    else if (_sfxVol > 0 && !_sfxOn) _sfxOn = true;  // ลากกลับขึ้น = เปิดสวิตช์คืน
    applySettings(); saveSettings();
  },
  set musicVol(v) {
    _musicVol = Math.min(1, Math.max(0, Number(v)));
    if (_musicVol <= 0 && _musicOn) { _musicOn = false; stopBGM(); }
    else if (_musicVol > 0 && !_musicOn) { _musicOn = true; }
    applySettings(); saveSettings();
    if (_musicOn) resumeBGM();     // เปิดสไลเดอร์เพลงกลับขึ้นมา → เล่นต่อทันที
  },

  play(id) { playBGM(id); },
  stop() { stopBGM(); },

  // master toggle / unmute
  toggle() {
    if (_sfxOn || _musicOn) { _sfxOn = false; _musicOn = false; stopBGM(); }
    else {
      _sfxOn = true; _musicOn = true;
      applySettings(); saveSettings();
      resumeBGM();          // เปิดเสียงกลับ → เล่นเพลงเดิมต่อทันที
      return;
    }
    applySettings(); saveSettings();
  },
};

// auto-init context on first user gesture
if (typeof window !== 'undefined') {
  const resume = () => { getCtx(); loadSettings(); };
  ['click', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, resume, { once: true }));
}
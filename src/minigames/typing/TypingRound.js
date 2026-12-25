// ── มินิเกม: โหมดพิมพ์เร็วปกติ (normal) — ต่างคนต่างพิมพ์ 1 นาที ──
import { shuffle } from '../shuffle.js';

// ── engine โหมด 1: พิมพ์เร็ว ปกติ (ต่างคนต่างพิมพ์ 1 นาที) ──
export class TypingRound {
  constructor({ words, duration, players, onEvent }) {
    this.kind = 'typing';
    this.words = words || [];
    this.duration = duration;
    this.players = players.map(p => ({ ...p }));
    this.onEvent = onEvent || (() => {});
    this.state = 'idle';
  }
  start() {
    this.stream = shuffle(this.words);
    this.timeLeft = this.duration;
    this.wordIdx = {}; this.charCount = {}; this.stats = {};
    this.state = 'playing';
    for (const p of this.players) {
      p.botCharTimer = Math.random();
      this.wordIdx[p.id] = 0;
      this.charCount[p.id] = 0;
      this.stats[p.id] = { score: 0, correct: 0, wrong: 0, words: 0 };
    }
  }
  currentWord(id) { return this.stream ? this.stream[this.wordIdx[id]] : ''; }
  scoreOf(id) { return this.stats[id] ? this.stats[id].score : 0; }
  typeChar(id, ch) {
    if (this.state !== 'playing') return false;
    const word = this.currentWord(id);
    if (!word || this.charCount[id] >= word.length) return false;
    if (ch === word[this.charCount[id]]) {
      this.charCount[id]++;
      const st = this.stats[id];
      st.correct++; st.score += 1;
      this.onEvent('char', { id, ok: true, at: this.charCount[id], word });
      if (this.charCount[id] >= word.length) {
        this.charCount[id] = 0; this.wordIdx[id]++; st.words++;
        st.score += word.length;
        this.onEvent('word', { id, word, score: st.score, words: st.words });
      }
      return true;
    }
    this.stats[id].wrong++;
    this.onEvent('char', { id, ok: false, at: this.charCount[id], word });
    return false;
  }
  backspace(id) { if (this.state === 'playing' && this.charCount[id] > 0) this.charCount[id]--; }
  tick(dt) {
    if (this.state !== 'playing') return;
    this.timeLeft -= dt;
    for (const p of this.players) {
      if (!p.isBot) continue;
      p.botCharTimer += dt * ((p.wpm || 30) * 5 / 60) * (0.85 + Math.sin(p.botCharTimer * 7) * 0.1);
      let n = Math.floor(p.botCharTimer); p.botCharTimer -= n;
      while (n-- > 0) {
        const word = this.currentWord(p.id);
        if (!word) break;
        const st = this.stats[p.id];
        if (Math.random() < (p.acc || 0.9)) {
          this.charCount[p.id]++; st.correct++; st.score += 1;
          if (this.charCount[p.id] >= word.length) {
            this.charCount[p.id] = 0; this.wordIdx[p.id]++; st.words++;
            st.score += word.length;
            this.onEvent('word', { id: p.id, word, score: st.score, words: st.words });
          }
        } else { st.wrong++; }
      }
    }
    if (this.timeLeft <= 0) this.finish();
  }
  finish() {
    if (this.state === 'done') return;
    this.state = 'done';
    const results = this.players.map(p => {
      const st = this.stats[p.id];
      const wpm = (st.correct / 5) / (this.duration / 60);
      const acc = st.correct + st.wrong > 0 ? st.correct / (st.correct + st.wrong) : 1;
      return { id: p.id, name: p.name, emoji: p.emoji, color: p.color, faceTint: p.faceTint,
        isBot: !!p.isBot, words: st.words, wpm: Math.round(wpm), acc, score: st.score };
    });
    results.sort((a, b) => b.score - a.score);
    results.forEach((r, i) => r.rank = i + 1);
    this.results = results;
    this.onEvent('done', { results });
  }
}

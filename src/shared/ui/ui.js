// ── Screen manager + DOM helpers ──

export function el(tag, className, text) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

const overlays = new Set();

export class ScreenManager {
  constructor(root) {
    this.root = root;
    this.current = null;
    this.stack = [];
  }

  show(name, build) {
    this.stack = [];
    this._replace(build);
    this.current = name;
    return this.root.firstChild;
  }

  push(name, build) {
    this._replace(build);
    this.current = name;
  }

  pop() {
    this._replace(this.stack.pop() || null);
  }

  canPop() {
    return this.stack.length > 0;
  }

  _replace(build) {
    for (const o of overlays) o.remove();
    overlays.clear();
    const elx = build ? build() : null;
    this.root.replaceChildren();
    if (elx) this.root.appendChild(elx);
  }
}

export function toast(text, ms = 900) {
  const t = el('div', 'toast', text);
  document.body.appendChild(t);
  overlays.add(t);
  setTimeout(() => {
    t.classList.add('hide');
    setTimeout(() => {
      t.remove();
      overlays.delete(t);
    }, 300);
  }, ms);
}

export function confetti(elx, n = 120) {
  const colors = ['#f43f5e', '#22c55e', '#3b82f6', '#f59e0b', '#a855f7', '#e2e8f0'];
  for (let i = 0; i < n; i++) {
    const c = el('i', 'confetti');
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[i % colors.length];
    c.style.width = c.style.height = 6 + Math.random() * 6 + 'px';
    c.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    c.style.animationDuration = 2.4 + Math.random() * 2.2 + 's';
    c.style.animationDelay = Math.random() * 0.8 + 's';
    elx.appendChild(c);
  }
  setTimeout(() => elx.remove(), 4000);
}
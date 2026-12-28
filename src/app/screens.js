// ── หน้าจอทั้งหมด (emoji เป็นเส้นขาวดำย้อมสีได้ทุกจุด) ──
import { EMOJI_CHOICES, COLOR_CHOICES, FACE_TINTS, PATTERNS, PRESETS, WORD_TIERS, TOP_MODES, topModeOf, modeLabel } from '../shared/config/presets.js';
import { skinPatternDataURL } from '../shared/game/skinPatterns.js';
import { emojiPreviewURL } from '../shared/game/emoji-render.js';
import { el } from '../shared/ui/ui.js';
// bossCanvasEl removed
import { BOSS_TUNE } from '../minigame/boss/index.js';
import { sfx } from '../shared/audio/audioManager.js';

// img ของเส้นอีโมจิ
export function emojiImg(emoji, { color = '#ffffff', size = 32, cls = '', bg = 'rgba(30,41,59,0.9)' } = {}) {
  const img = el('img', cls || 'emoji-img');
  img.alt = emoji;
  img.width = size;
  img.height = size;
  img.src = emojiPreviewURL(emoji, { size: Math.max(64, size * 2), color, bg });
  return img;
}

// ── HOME ──
export function homeScreen({ onCreate, onJoin, onEdit, setName, draft }) {
  const root = el('div', 'screen home');
  const wrap = el('div', 'home-wrap');

  // ซ้าย: เวทีตัวละคร 3D
  wrap.appendChild(el('div', 'home-stage'));

  // ขวา: พาเนลหลัก
  const col = el('div', 'home-panel');
  col.appendChild(el('div', 'logo', 'PARTY MINIGAMES'));
  col.appendChild(el('div', 'slogan', 'เกมปาร์ตี้ co-op · เล่นกัน 10+ คนในบราวเซอร์'));

  // การ์ดฟอร์มกระจก — ทุกปุ่มกว้าง/สูงเท่ากัน
  const form = el('div', 'home-form');

  const nameWrap = el('div', 'name-quick');
  nameWrap.appendChild(el('label', null, 'ชื่อของคุณ'));
  const nameInput = el('input', null);
  nameInput.type = 'text';
  nameInput.maxLength = 12;
  nameInput.placeholder = 'ชื่อเล่น (≤12 ตัว)';
  nameInput.value = draft?.name || '';
  nameInput.addEventListener('input', () => setName(nameInput.value.trim().slice(0, 12)));
  nameWrap.appendChild(nameInput);
  form.appendChild(nameWrap);

  const btnCreate = el('button', 'home-btn home-main', '🆕 สร้างห้อง');
  btnCreate.addEventListener('click', () => onCreate());
  form.appendChild(btnCreate);

  const btnJoin = el('button', 'home-btn home-sub', '🔑 เข้าร่วมห้องด้วยรหัส');
  btnJoin.addEventListener('click', () => onJoin());
  form.appendChild(btnJoin);

  const divider = el('div', 'home-divider');
  divider.appendChild(el('span', null, 'หรือ'));
  form.appendChild(divider);

  // ปุ่มแต่งตัว — สไตล์ทอง เด่น มีตัวอย่างอีโมจิ 4 ตัว
  const dress = el('button', 'home-btn dress-btn');
  dress.appendChild(el('span', 'dress-label', '🎨 แต่งตัวละคร'));
  const dRow = el('div', 'dress-previews');
  for (const [, p] of Object.entries(PRESETS)) {
    dRow.appendChild(emojiImg(p.emoji, { color: p.faceTint, size: 22 }));
  }
  dress.appendChild(dRow);
  dress.appendChild(el('span', 'dress-arrow', '→'));
  dress.addEventListener('click', () => onEdit());
  form.appendChild(dress);

  col.appendChild(form);
  wrap.appendChild(col);
  root.appendChild(wrap);
  return root;
}

// ── JOIN ──
export function joinScreen({ initial, onJoin, onBack }) {
  const root = el('div', 'screen join');
  root.appendChild(el('h2', 'screen-title', '🔑 เข้าร่วมห้อง'));
  root.appendChild(el('p', 'hint', 'รหัสห้อง 4 หลักอยู่ที่หัวห้อง (บนจอของโฮสต์)'));
  const codeInput = el('input', 'code-input');
  codeInput.type = 'text';
  codeInput.maxLength = 4;
  codeInput.inputMode = 'numeric';
  codeInput.pattern = '[0-9]*';
  codeInput.placeholder = 'XXXX';
  codeInput.value = initial || '';
  const onGo = () => {
    const v = codeInput.value.replace(/[^0-9]/g, '').padStart(4, '0').slice(-4);
    if (v.length === 4) onJoin(v);
    else codeInput.classList.add('shake');
  };
  codeInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
  });
  codeInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') onGo(); });
  root.appendChild(codeInput);
  const btns = el('div', 'home-actions');
  const ok = el('button', 'primary big', 'เข้าไปเลย');
  ok.addEventListener('click', onGo);
  btns.appendChild(ok);
  const back = el('button', 'link-btn', '← กลับ');
  back.addEventListener('click', onBack);
  btns.appendChild(back);
  root.appendChild(btns);
  return root;
}

// ── CUSTOMIZE ──
const EMOJI_LABELS = {
  '😒': 'เหล่ตา / ไม่สนใจ', '😜': 'แลบลิ้นขยิบตา', '😏': 'ยิ้มเจ้าเล่ห์', '😱': 'ตกใจสุดขีด', '🤪': 'ปั่นประสาท',
  '😺': 'แมวเหมียว', '🤩': 'ตาวาวประกาย', '😠': 'แก้มป่องงอน', '😴': 'หลับปุ๋ย', '🥰': 'ยิ้มหวานใจละลาย',
  '😍': 'ตาหัวใจ', '🥳': 'ปาร์ตี้', '😋': 'อร่อยยิ้ม', '😝': 'แลบลิ้น', '😊': 'เขินยิ้ม', '😉': 'ขยิบตา',
  '🥺': 'ตาปริบๆ', '😵': 'มึนงง X_X', '😖': 'ขมวดคิ้ว ><', '🤓': 'เนิร์ด', '🫡': 'วันทยหัตถ์', '😤': 'หงุดหงิด',
  '🤔': 'คิดหนัก', '😇': 'เทวดา', '🤗': 'กอด', '😀': 'ยิ้มกว้าง', '😄': 'ยิ้มทั้งหน้า', '😁': 'ยิ้มเขี้ยว',
  '😂': 'หัวเราะ tears', '🙂': 'ยิ้มบาง', '😎': 'เท่แว่นดำ',
};

export function customizeScreen({ draft, onChange, onRandomize, onSpin, onEmote, onDone, doneLabel = '✓ ตกลง' }) {
  const root = el('div', 'screen custom');
  const wrap = el('div', 'custom-wrap');

  // ค่าเริ่มต้น normalize เผื่อ profile ยังไม่เคยเลือก
  let cur = { faceTint: '#ffffff', pattern: 'solid', ...draft };

  // ══ เวที 3D: UI ลอยตามตำแหน่งตัวละคร (App คำนวณ CSS vars --pv-* ทุกเฟรม) ══
  const stage = el('div', 'custom-stage');

  // 🎲 สุ่มลุค
  const dice = el('button', 'dice-btn', '');
  dice.type = 'button';
  dice.title = 'สุ่มลุคใหม่ (หน้า/สี/ลาย)';
  dice.append(el('span', 'dice-ico', '🎲'), el('span', 'dice-lbl', 'สุ่มลุค'));
  dice.addEventListener('click', () => { if (typeof onRandomize === 'function') onRandomize(); });
  stage.appendChild(dice);

  // แถบแอคชั่นใต้เท้า
  const dock = el('div', 'custom-dock');
  const dbtn = (ico, txt, title, fn) => {
    const bb = el('button', 'dock-btn');
    bb.type = 'button';
    bb.title = title;
    bb.append(el('span', 'db-ico', ico), el('span', 'db-txt', txt));
    bb.addEventListener('click', fn);
    return bb;
  };
  dock.appendChild(dbtn('↺', 'หมุนซ้าย', 'หมุนซ้าย 45° (ดูด้านข้าง/หลัง)', () => onSpin && onSpin(-1)));
  dock.appendChild(dbtn('↻', 'หมุนขวา', 'หมุนขวา 45° (ดูด้านข้าง/หลัง)', () => onSpin && onSpin(1)));
  dock.appendChild(el('span', 'dock-sep'));
  dock.appendChild(dbtn('⬆', 'กระโดด', 'กระโดด', () => onEmote && onEmote('hop')));
  dock.appendChild(dbtn('✨', 'ดีใจ', 'ท่าดีใจ', () => onEmote && onEmote('cheer')));
  dock.appendChild(dbtn('🔄', 'หมุนโชว์', 'หมุนโชว์ลุค 1 รอบ', () => onEmote && onEmote('spin')));
  stage.appendChild(dock);
  wrap.appendChild(stage);

  // ══ แผงขวา: ช่องชื่อ + 3 แท็บ ══
  const panel = el('div', 'custom-panel');

  // ชื่อผู้เล่น (อยู่ในหน้าต่างเมนู — ตัวละครด้านซ้ายมีป้ายชื่อ 3D อัปเดตตามขณะพิมพ์)
  const nameRow = el('label', 'custom-name-row');
  nameRow.appendChild(el('span', 'cnr-label', '✏️ ชื่อผู้เล่น'));
  const nameInput = el('input', null);
  nameInput.type = 'text';
  nameInput.maxLength = 12;
  nameInput.placeholder = 'ใส่ชื่อเล่น (≤12 ตัว)';
  nameInput.autocomplete = 'off';
  nameInput.value = cur.name || '';
  nameRow.appendChild(nameInput);
  panel.appendChild(nameRow);

  const tabs = el('div', 'custom-tabs');
  const tabDefs = [
    ['face', '😀 ใบหน้า'],
    ['color', '🎨 สี'],
    ['pattern', '🩹 ลวดลาย'],
  ];
  const tabBtns = {};
  for (const [key, label] of tabDefs) {
    const tb = el('button', 'custom-tab', label);
    tb.type = 'button';
    tb.addEventListener('click', () => setTab(key));
    tabBtns[key] = tb;
    tabs.appendChild(tb);
  }
  panel.appendChild(tabs);

  const body = el('div', 'custom-tab-body');
  const facePane = el('div', 'custom-pane');
  const colorPane = el('div', 'custom-pane');
  const patternPane = el('div', 'custom-pane');
  patternPane.hidden = true;
  colorPane.hidden = true;
  body.append(facePane, colorPane, patternPane);
  panel.appendChild(body);

  const setTab = (which) => {
    for (const [key] of tabDefs) {
      tabBtns[key].classList.toggle('sel', key === which);
      ({ face: facePane, color: colorPane, pattern: patternPane })[key].hidden = key !== which;
    }
  };
  setTab('face');

  const cpLabel = (txt, small = '') => {
    const row = el('div', 'cp-label');
    row.appendChild(el('span', null, txt));
    if (small) row.appendChild(el('small', null, small));
    return row;
  };

  // ── แท็บ 1: พรีเซ็ต + หน้าอีโมจิ ──
  facePane.appendChild(cpLabel('✨ เริ่มจากตัวอย่าง'));
  const presRow = el('div', 'preset-row');
  facePane.appendChild(presRow);

  facePane.appendChild(cpLabel('😀 หน้าอีโมจิ', EMOJI_CHOICES.length + ' แบบ'));
  const emojiWrap = el('div', 'emoji-grid');
  facePane.appendChild(emojiWrap);

  // ── แท็บ 2: สีเส้นหน้า + สีลำตัว ──
  colorPane.appendChild(cpLabel('🎨 สีเส้นหน้า (หน้าจอ Visor)', FACE_TINTS.length + ' สี'));
  const tintWrap = el('div', 'swatch-grid');
  const tintBtns = [];
  for (const c of FACE_TINTS) {
    const bb = el('button', 'swatch');
    bb.type = 'button';
    bb.style.background = c;
    bb.title = c;
    bb.addEventListener('click', () => apply({ faceTint: c }));
    tintBtns.push({ c, bb });
    tintWrap.appendChild(bb);
  }
  colorPane.appendChild(tintWrap);

  colorPane.appendChild(cpLabel('🧸 สีลำตัว', COLOR_CHOICES.length + ' สี'));
  const colorWrap = el('div', 'swatch-grid');
  const colorBtns = [];
  for (const c of COLOR_CHOICES) {
    const bb = el('button', 'swatch');
    bb.type = 'button';
    bb.style.background = c;
    bb.title = c;
    bb.addEventListener('click', () => apply({ color: c }));
    colorBtns.push({ c, bb });
    colorWrap.appendChild(bb);
  }
  colorPane.appendChild(colorWrap);

  // ── แท็บ 3: ลายผิว ──
  patternPane.appendChild(cpLabel('🩹 ลายผิว', PATTERNS.length + ' แบบ · แตะเพื่อเลือก'));
  const patGrid = el('div', 'pattern-grid');
  patternPane.appendChild(patGrid);

  // ── ปุ่มยืนยัน ──
  const actions = el('div', 'actions');
  const ok = el('button', 'primary big confirm-btn', '✓ ' + doneLabel.replace(/^✅\s*/, ''));
  ok.type = 'button';
  ok.addEventListener('click', onDone);
  actions.appendChild(ok);
  panel.appendChild(actions);

  function renderPresets() {
    presRow.replaceChildren();
    for (const [, p] of Object.entries(PRESETS)) {
      const isSel = p.emoji === cur.emoji && p.color === cur.color && p.pattern === cur.pattern;
      const chip = el('button', 'chip' + (isSel ? ' sel' : ''));
      chip.type = 'button';
      chip.style.setProperty('--c', p.color);
      const iconCol = isSel ? '#ffffff' : ((p.faceTint && p.faceTint !== '#ffffff') ? p.faceTint : p.color);
      chip.appendChild(emojiImg(p.emoji, { color: iconCol, size: 22, bg: null }));
      chip.appendChild(el('span', null, p.name));
      chip.addEventListener('click', () => apply({ ...p }));
      presRow.appendChild(chip);
    }
  }
  function renderEmoji() {
    emojiWrap.replaceChildren();
    const ink = cur.faceTint === '#ffffff' ? cur.color : cur.faceTint;
    for (const em of EMOJI_CHOICES) {
      const bb = el('button', 'emoji-btn' + (em === cur.emoji ? ' sel' : ''));
      bb.type = 'button';
      bb.title = EMOJI_LABELS[em] || em;
      bb.style.setProperty('--ec', ink);
      bb.appendChild(emojiImg(em, { color: ink, size: 48, bg: null }));
      bb.addEventListener('click', () => apply({ emoji: em }));
      emojiWrap.appendChild(bb);
    }
  }
  function renderSwatches() {
    for (const { c, bb } of tintBtns) bb.classList.toggle('sel', c === cur.faceTint);
    for (const { c, bb } of colorBtns) bb.classList.toggle('sel', c === cur.color);
  }
  function renderPatterns() {
    patGrid.replaceChildren();
    for (const p of PATTERNS) {
      const bb = el('button', 'pattern-tile' + (p.id === cur.pattern ? ' sel' : ''));
      bb.type = 'button';
      bb.title = p.label;
      const img = document.createElement('img');
      img.alt = p.label;
      img.width = 80; img.height = 80;
      img.src = skinPatternDataURL(p.id, cur.color, 96);
      bb.appendChild(img);
      bb.appendChild(el('span', 'pt-label', p.label));
      bb.addEventListener('click', () => apply({ pattern: p.id }));
      patGrid.appendChild(bb);
    }
  }
  function refresh() {
    renderPresets();
    renderSwatches();
    renderEmoji();
    renderPatterns();
    if (document.activeElement !== nameInput) nameInput.value = cur.name || '';
    ok.disabled = !cur.name;
  }
  function apply(patch) {
    cur = { ...cur, ...patch };
    onChange(patch);
    refresh();
  }

  nameInput.addEventListener('input', () => {
    cur.name = nameInput.value.trim().slice(0, 12);
    onChange({ name: cur.name });
    ok.disabled = !cur.name;
  });

  refresh();
  wrap.appendChild(panel);
  root.appendChild(wrap);
  return root;
}

// ── LOBBY HUD: panel ข้อมูลโหมด 40% ฝั่งขวา (Bold & Vibrant / Neo-Brutalist, desktop) ──
export function lobbyHud({ players, room, me, myReady = false, teamMode = false, bossMode = false, mode = null, settings = null, hostEditing = false, startPending = false, unsupported = false, teamInvalid = false }) {
  const root = el('div', 'lobby-hud');
  root.dataset.variant = mode ? mode.variant : 'normal';

  const panel = el('aside', 'lobby-panel');

  // ── 1) Top bar: ROOM + 🔊 + ? (วิธีบังคับ) + ✕ ──
  const head = el('div', 'lp-head');
  const code = el('div', 'room-code');
  code.append(el('span', 'rc-label', 'ROOM'), el('b', null, '#' + room));
  head.appendChild(code);
  head.appendChild(el('div', 'lp-head-sp'));
  const gear = el('button', 'gear-btn', '');
  gear.innerHTML = '<svg class="ic-vol" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg><svg class="ic-vol-off" viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path fill="currentColor" d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>';
  gear.type = 'button';
  gear.title = 'ตั้งค่าเสียง';
  head.appendChild(gear);
  const help = el('button', 'help-btn', '?');
  help.type = 'button';
  help.title = 'วิธีบังคับ: เดิน / กระโดด / กล้อง';
  help.setAttribute('aria-label', 'วิธีบังคับ');
  head.appendChild(help);
  const quit = el('button', 'quit-btn', '✕');
  quit.type = 'button';
  quit.title = 'ออกจากห้อง';
  head.appendChild(quit);
  panel.appendChild(head);
  root._gear = gear;
  root._help = help;

  // ── scroll body ──
  const scroll = el('div', 'lp-scroll');

  // ── 2) Hero card: โหมดหลัก + แท็กทั้งหมดในกล่องเดียว ──
  const modeCard = el('section', 'lp-card lp-modecard');
  const mcHead = el('div', 'lp-mc-head');
  const heroIco = el('div', 'lp-hero-ico', '🎮');
  const heroMain = el('div', 'lp-hero-main');
  const heroNameRow = el('div', 'lp-hero-name-row');
  const heroName = el('div', 'lp-hero-name', '');
  const subBadge = el('span', 'lp-sub-badge', '');
  heroNameRow.append(heroName, subBadge);
  heroMain.append(heroNameRow);
  mcHead.append(heroIco, heroMain);
  if (me.host) {
    const cbtn = el('button', 'lp-custom-btn', '⚙ CUSTOM');
    cbtn.type = 'button';
    cbtn.title = 'ตั้งค่าโหมด / กติกา / จัดทีม';
    if (hostEditing) cbtn.classList.add('is-open');
    mcHead.appendChild(cbtn);
    root._customBtn = cbtn;
  } else {
    const lock = el('div', 'lp-lock-chip', '🔒 หัวห้องตั้งค่าโหมด');
    mcHead.appendChild(lock);
    root._lockChip = lock;
  }
  const metaRow = el('div', 'lp-hero-meta');
  modeCard.append(mcHead, metaRow);
  scroll.appendChild(modeCard);

  // ── 3) Tabbed info box: ผู้เล่น (ค่าเริ่มต้น) | กติกา | วิธีเล่น — ผู้เล่นเห็นเพื่อนในห้อง+สถานะพร้อมก่อนกติกาที่ซ้ำ ๆ ──
  const infoCard = el('section', 'lp-card lp-info-card');
  const tabBar = el('div', 'lp-info-tabs');
  tabBar.setAttribute('role', 'tablist');
  const mkTab = (id, label, count) => {
    const t = el('button', 'lp-info-tab', '');
    t.type = 'button'; t.setAttribute('role', 'tab');
    t.dataset.tab = id;
    t.appendChild(el('span', 'lt-name', label));
    let cntEl = null;
    if (count !== undefined) {
      cntEl = el('i', 'lt-count', count);
      t.appendChild(cntEl);
    }
    tabBar.appendChild(t);
    return { btn: t, countEl: cntEl };
  };
  const tabPlayers = mkTab('players', 'ผู้เล่น', '0/12');
  tabPlayers.btn.classList.add('sel');
  tabPlayers.btn.setAttribute('aria-selected', 'true');
  const tabRules = mkTab('rules', 'กติกา');
  const tabHow = mkTab('how', 'วิธีเล่น');

  // แท็บผู้เล่น: หัว + ตารางรายชื่อ (เหมือนการ์ดเดิม แต่ย้ายเข้าแท็บ)
  const panePlayers = el('div', 'lp-info-pane lp-info-players');
  const teamTitle = el('div', 'team-title');
  teamTitle.append(el('span', 'tt-main', 'ผู้เล่น'), el('span', 'tt-ready', 'พร้อม 0/0'));
  const rowsWrap = el('div', 'team-rows');
  // การ์ดชวนเพื่อน: รหัสห้อง + ปุ่มคัดลอก (โชว์เมื่อผู้เล่น < 4 คน)
  const invite = el('div', 'lp-invite');
  invite.append(el('div', 'lp-invite-ico', '📣'));
  const invTxt = el('div', 'lp-invite-txt');
  invTxt.append(el('div', 'lp-invite-title', 'ชวนเพื่อนมาเล่นด้วยกัน'), el('div', 'lp-invite-sub', 'ส่งรหัสห้องนี้ให้เพื่อน · รองรับสูงสุด 12 คน'));
  const codeBtn = el('button', 'lp-invite-code', '#' + room);
  codeBtn.type = 'button';
  codeBtn.title = 'คัดลอกรหัสห้อง';
  let codeTimer = 0;
  codeBtn.addEventListener('click', async () => {
    const txt = '#' + room;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(txt);
      else {
        const ta = document.createElement('textarea');
        ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      codeBtn.textContent = 'คัดลอกแล้ว ✓';
      codeBtn.classList.add('copied');
    } catch {
      codeBtn.textContent = '#' + room;
    }
    clearTimeout(codeTimer);
    codeTimer = setTimeout(() => { codeBtn.textContent = '#' + room; codeBtn.classList.remove('copied'); }, 1500);
  });
  invite.append(invTxt, codeBtn);
  invite.hidden = players.length >= 4;
  panePlayers.append(teamTitle, rowsWrap, invite);
  root._inviteCard = invite;
  const rulesPane = el('div', 'lp-info-pane lp-info-rules');
  rulesPane.hidden = true;
  const rulesUl = el('ul', 'lp-rules');
  rulesPane.appendChild(rulesUl);
  const howPane = el('div', 'lp-info-pane lp-info-how');
  howPane.hidden = true;
  const howOl = el('ol', 'lp-steps');
  howPane.appendChild(howOl);
  infoCard.append(tabBar, panePlayers, rulesPane, howPane);
  scroll.appendChild(infoCard);
  root._teamList = panePlayers;
  root._teamMode = teamMode;
  root._bossMode = bossMode;
  root._playersTabCount = tabPlayers.countEl;
  appendTeamRows(panePlayers, players, teamMode, bossMode);
  const setInfoTab = (tab) => {
    for (const [id, t] of [['players', tabPlayers], ['rules', tabRules], ['how', tabHow]]) {
      const sel = id === tab;
      t.btn.classList.toggle('sel', sel);
      t.btn.setAttribute('aria-selected', String(sel));
    }
    panePlayers.hidden = tab !== 'players';
    rulesPane.hidden = tab !== 'rules';
    howPane.hidden = tab !== 'how';
    root._infoTab = tab;
  };
  tabPlayers.btn.addEventListener('click', () => setInfoTab('players'));
  tabRules.btn.addEventListener('click', () => setInfoTab('rules'));
  tabHow.btn.addEventListener('click', () => setInfoTab('how'));
  root._infoTab = 'players';

  panel.appendChild(scroll);

  // ── 5) Bottom bar: ปุ่ม START GAME (ข้อความสถานะอยู่ในปุ่ม) / ป้ายรอหัวห้อง ──
  const foot = el('div', 'lp-action');
  if (me.host) {
    const btn = el('button', 'start-btn', '');
    btn.type = 'button';
    const sbPlay = el('span', 'sb-play', '▶');
    const sbLabel = el('span', 'sb-label', 'START GAME');
    const cnt = el('span', 'sb-count', 'พร้อม 0/' + Math.max(1, players.length));
    btn.append(sbPlay, sbLabel, cnt);
    root._startBtn = btn;
    root._startLabel = sbLabel;
    root._startCount = cnt;
    foot.appendChild(btn);
  } else {
    const pill = el('div', 'lp-wait-pill', '');
    pill.appendChild(el('span', 'wp-line', '⏳ รอหัวห้องกด START GAME'));
    root._waitPill = pill;
    foot.appendChild(pill);
  }
  panel.appendChild(foot);

  root.appendChild(panel);
  root._quit = quit;
  root._setInfoTab = setInfoTab;
  root._modeInfo = { heroIco, heroName, subBadge, metaRow, rulesUl, howOl, sig: '' };
  if (mode) refreshLobbyModeInfo(root, mode, settings);
  refreshLobbyHud(root, { me, players, myReady, teamMode, bossMode, mode, settings, hostEditing, startPending, unsupported, teamInvalid });
  return root;
}

function appendTeamRows(team, players, teamMode = false, bossMode = false) {
  const title = team.querySelector('.team-title');
  const rowsWrap = team.querySelector('.team-rows');
  if (rowsWrap) rowsWrap.replaceChildren();
  else for (const row of team.querySelectorAll('.team-row')) row.remove();
  const rows = [];
  for (const p of players) {
    const row = el('div', 'team-row' + (p.ready ? ' ready' : ''));
    row.dataset.id = p.id;
    if (bossMode) {
      const isB = p.team === 'B';
      const tb = el('span', 'row-team ' + (isB ? 'boss-right' : 'boss-left'), isB ? '⚔' : '🛡');
      row.appendChild(tb);
    } else if (teamMode) {
      const tb = el('span', 'row-team ' + (p.team === 'B' ? 'B' : 'A'), p.team === 'B' ? 'B' : 'A');
      row.appendChild(tb);
    }
    row.appendChild(emojiImg(p.emoji, { color: p.faceTint, size: 18 }));
    row.appendChild(el('span', 'row-name', p.name + (p.isBot ? ' (AI)' : '')));
    row.appendChild(el('span', 'row-dot'));
    row.appendChild(p.host ? el('span', 'row-crown', '👑') : el('span', 'row-status', p.ready ? '✓' : '·'));
    rows.push(row);
  }
  const shown = players.filter((p) => !p.isBot).length;
  const readyCnt = players.filter((p) => p.ready).length;
  if (title) {
    title.replaceChildren(
      el('span', 'tt-main', 'ผู้เล่น ' + shown + '/12'),
      el('span', 'tt-ready', 'พร้อม ' + readyCnt + '/' + players.length)
    );
    if (rowsWrap) rowsWrap.append(...rows);
    else title.after(...rows);
  } else if (rowsWrap) {
    rowsWrap.append(...rows);
  } else {
    rows.forEach((r) => team.appendChild(r));
  }
}

const HOW_TO_STEPS = [
  'เดินขึ้นลานไม้ตรงกลางเพื่อ "พร้อมเล่น"',
  'รอหัวห้องกด START GAME ด้านล่าง',
  'พิมพ์คำให้ไวและถูกต้องที่สุดในเวลาที่กำหนด',
];

function modeMetaLine(mode, settings) {
  if (!mode) return '';
  if (mode.variant === 'attack') return 'HP = เวลา · ' + (settings ? settings.duration / 60 : 1) + ' นาที';
  if (mode.variant === 'team') return (settings && settings.teamRule === 'hp' ? 'HP = เวลา' : 'เวลารวม') + ' · ' + (settings ? settings.duration / 60 : 1) + ' นาที';
  if (mode.variant === 'boss') return 'HP บอส ' + ((settings && settings.bossHp) || 800) + ' · ซ้ายหลบ / ขวาโจมตี';
  return '1 นาที · ต่างคนต่างพิมพ์';
}

export function refreshLobbyModeInfo(hud, mode, settings) {
  if (!hud || !hud._modeInfo || !mode) return;
  const mi = hud._modeInfo;
  const meta = modeMetaLine(mode, settings);
  const top = topModeOf(mode);
  const isBoss = top.id === 'boss';
  const sig = [top.id, top.name, mode.variant, mode.id, mode.name, mode.icon, mode.desc, (mode.rules || []).join('|'), meta].join('§');
  hud.dataset.variant = mode.variant || 'normal';
  if (mi.sig === sig) return;
  mi.sig = sig;
  mi.heroIco.textContent = mode.icon || top.icon || '🎮';
  mi.heroIco.classList.toggle('is-glyph', /^[A-Za-z0-9]{1,3}$/.test(mode.icon || ''));
  mi.heroName.textContent = top.name || mode.name || '';
  if (mi.subBadge) {
    mi.subBadge.textContent = isBoss ? '' : (mode.name || '');
    mi.subBadge.hidden = isBoss;
    mi.subBadge.classList.toggle('is-boss', isBoss);
  }
  if (mi.metaRow) {
    mi.metaRow.replaceChildren();
    meta.split('·').map((s) => s.trim()).filter(Boolean).forEach((part, i) => {
      mi.metaRow.appendChild(el('span', 'lp-chip' + (i === 0 ? ' lp-chip-hot' : ''), part));
    });
  }
  if (hud._modeCardTitle !== undefined) hud._modeCardTitle = mode.desc || '';
  mi.rulesUl.replaceChildren();
  for (const r of (mode.rules || []).slice(0, 6)) {
    const li = el('li');
    li.appendChild(el('span', 'lp-li-mark', '▸'));
    li.appendChild(el('span', 'lp-li-text', r));
    mi.rulesUl.appendChild(li);
  }
  mi.howOl.replaceChildren();
  HOW_TO_STEPS.forEach((s, i) => {
    const li = el('li');
    li.appendChild(el('span', 'lp-step-n', String(i + 1).padStart(2, '0')));
    li.appendChild(el('span', 'lp-li-text', s));
    mi.howOl.appendChild(li);
  });
}

export function refreshLobbyHud(hud, { me, players, myReady = false, teamMode = false, bossMode = false, mode = null, settings = null, hostEditing = false, startPending = false, unsupported = false, teamInvalid = false }) {
  if (!hud) return;
  if (mode) refreshLobbyModeInfo(hud, mode, settings);
  const team = hud._teamList;
  if (team) appendTeamRows(team, players, teamMode, bossMode);
  if (hud._inviteCard) hud._inviteCard.hidden = players.length >= 4;
  if (hud._playersTabCount) {
    const shown = players.filter((p) => !p.isBot).length;
    const txt = shown + '/12';
    if (hud._playersTabCount.textContent !== txt) hud._playersTabCount.textContent = txt;
  }

  const total = Math.max(1, players.length);
  const readyCount = players.filter((p) => p.ready).length;

  // การ์ดโหมด (ฝั่งผู้เล่นคนอื่น): ล็อก / หัวห้องกำลังตั้งค่าโหมด…
  if (hud._lockChip) {
    const txt = hostEditing ? '👑 หัวห้องกำลังตั้งค่าโหมด…' : '🔒 หัวห้องตั้งค่าโหมด';
    if (hud._lockChip.textContent !== txt) hud._lockChip.textContent = txt;
    hud._lockChip.classList.toggle('editing', !!hostEditing);
  }

  // แถวล่าง: ข้อความสถานะอยู่ในตัวปุ่ม START GAME เลย (ไม่มีการ์ดสถานะแยก) / ป้ายรอหัวห้อง
  if (me.host) {
    const canStart = !!(myReady && !startPending && !unsupported && !teamInvalid);
    let label = 'START GAME', mode = '';
    if (startPending) { label = '🚀 กำลังเริ่มเกม…'; mode = 'warn'; }
    else if (unsupported) { label = 'ออนไลน์: เล่นได้เฉพาะโหมดปกติ'; mode = 'warn'; }
    else if (teamInvalid) { label = 'ต้องมีผู้เล่น 2+ คน ครบ 2 ทีม'; mode = 'warn'; }
    else if (!myReady) { label = 'เดินเข้าโซน READY เพื่อเริ่ม'; mode = 'hint'; }
    if (hud._startBtn) {
      if (hud._startBtn.disabled === canStart) hud._startBtn.disabled = !canStart;
      hud._startBtn.classList.toggle('armed', canStart);
      hud._startBtn.classList.toggle('is-hint', mode === 'hint');
      hud._startBtn.classList.toggle('is-warn', mode === 'warn');
      hud._startBtn.title = mode === 'hint' ? 'เดินเข้าโซน READY บนลานไม้ก่อน จึงจะกดเริ่มเกมได้' : '';
    }
    if (hud._startLabel && hud._startLabel.textContent !== label) hud._startLabel.textContent = label;
    if (hud._startCount) {
      const txt = 'พร้อม ' + readyCount + '/' + total;
      if (hud._startCount.textContent !== txt) hud._startCount.textContent = txt;
    }
  }
  if (hud._waitPill) {
    const pillTxt = hostEditing ? '⚙️ หัวห้องกำลังตั้งค่าโหมด…' : (myReady ? '✅ พร้อมแล้ว — รอหัวห้องเริ่มเกม' : '⏳ รอหัวห้องกด START GAME');
    const line = hud._waitPill.querySelector('.wp-line') || hud._waitPill;
    if (line.textContent !== pillTxt) line.textContent = pillTxt;
    hud._waitPill.classList.toggle('is-ready', !!(myReady && !hostEditing));
    hud._waitPill.classList.toggle('is-editing', !!(hostEditing && !myReady));
  }
}

// ── GAME ──
export function gameScreen({ players, cards, round, state, countdown, me, spectators = [], selectedTier = 'easy', onPickTier = null }) {
  if (round && round.kind === 'boss') return bossScreen({ players, round, state, countdown, me, spectators });
  const root = el('div', 'screen game');
  if (state) root.classList.add('game-' + state);
  const isAttack = !!(round && round.kind === 'attack');
  if (isAttack) root.classList.add('attack');
  if (!me.spectator || state === 'done') root.classList.add('has-side');
  root._pickTier = onPickTier;
  root._scores = {};
  root._hp = {};

  // ══ ซ้าย: บริเวณเวทีแข่ง 3D (canvas วาดอยู่ตรงนี้) — HUD ลอยอยู่เหนือเวที ══
  const stage = el('div', 'game-stage');
  const top = el('div', 'game-top');

  if (isAttack && round.teams) {
    // ── Team Attack: แถบ HP สองทีม ──
    const wrap = el('div', 'attack-teams');
    root._teams = [];
    round.teams.forEach((t, i) => {
      const side = i === 0 ? 'A' : 'B';
      const card = el('div', 'team-card team-' + side);
      card.style.setProperty('--tc', t.color);
      const headT = el('div', 'team-card-head');
      headT.appendChild(el('span', 'team-card-name', t.name));
      const hpEl = el('span', 'team-hp-num', 'HP');
      headT.appendChild(hpEl);
      card.appendChild(headT);
      const bar = el('div', 'team-hp-bar');
      const fill = el('i');
      bar.appendChild(fill);
      card.appendChild(bar);
      const aliveEl = el('div', 'team-alive', '');
      card.appendChild(aliveEl);
      wrap.appendChild(card);
      root._teams.push({ ids: t.ids, card, hpEl, fill, aliveEl });
      if (i === 0) wrap.appendChild(el('div', 'vs-badge', 'VS'));
    });
    top.appendChild(wrap);
  } else {
    // ── การ์ดรายคน (คะแนน หรือ HP) ──
    const pointsWrap = el('div', 'points-wrap' + (isAttack ? ' attack-points' : ''));
    for (const p of (isAttack ? round.players : players)) {
      if (!isAttack && !me.spectator && p.id === 'you') continue;   // คะแนนของเราอยู่ใน HUD ฝั่งขวาแล้ว
      const c = el('div', 'point-card');
      c.style.setProperty('--c', p.color);
      c.appendChild(emojiImg(p.emoji, { color: p.faceTint, size: 16 }));
      const name = el('div', 'point-name', p.name);
      if (p.isBot) name.appendChild(el('span', 'ai-tag', 'AI'));
      c.appendChild(name);
      if (isAttack) {
        const hpEl = el('div', 'point-score hp-num', '100');
        c.appendChild(hpEl);
        const bar = el('div', 'mini-hp-bar');
        const fill = el('i');
        bar.appendChild(fill);
        c.appendChild(bar);
        root._hp[p.id] = { card: c, hpEl, fill };
      } else {
        const sc = el('div', 'point-score', String(cards[p.id] || 0));
        c.appendChild(sc);
        root._scores[p.id] = sc;
      }
      pointsWrap.appendChild(c);
    }
    top.appendChild(pointsWrap);
  }
  stage.appendChild(top);

  if (me.spectator) {
    stage.appendChild(el('div', 'spectate-tag', '👀 SPECTATOR — ดูเพื่อนเล่นเพลินๆ'));
    if (spectators.length > 1) {
      stage.appendChild(el('div', 'spectate-extra', 'คนดูคนอื่น: ' + spectators.map((x) => x.name).join(', ')));
    }
  }
  if (state === 'countdown') {
    stage.appendChild(el('div', 'countdown big', String(Math.ceil(countdown || 3))));
  }
  root.appendChild(stage);

  // ══ ขวา: แผงคำที่จะพิมพ์ — Attack เห็นครบ 5 ระดับ (ยากสุดอยู่บน → ง่ายสุดอยู่ล่าง) / โหมดปกติเห็นคำเดียว ══
  if (!me.spectator && (state === 'playing' || state === 'countdown')) {
    if (isAttack) {
      const side = el('div', 'game-side attack-side');
      const headSide = el('div', 'side-head');
      headSide.appendChild(el('span', 'side-title', '⌨️ พิมพ์คำที่ต้องการ'));
      const timerWrap = el('div', 'side-timer');
      const tTxt = el('span', 'timer-text', fmtTime(round.duration || 0));
      const tBar = el('div', 'time-bar');
      const tFill = el('i');
      tBar.appendChild(tFill);
      timerWrap.appendChild(tTxt);
      timerWrap.appendChild(tBar);
      headSide.appendChild(timerWrap);
      side.appendChild(headSide);

      const list = el('div', 'tier-list');
      root._tierList = list;
      root._tierCards = {};
      // เรียงจากยากสุด (5) ขึ้นบน ลงมาถึงง่ายสุด (1) ล่างสุด
      WORD_TIERS.slice().reverse().forEach((t) => {
        const card = el('div', 'tier-card');
        card.dataset.tier = t.id;
        card.style.setProperty('--t', t.color);
        card.title = 'ระดับ ' + t.key + ' ' + t.name + ' — ' + t.desc;
        card.appendChild(el('span', 'tier-key', t.key));
        const wordEl = el('div', 'tier-word tier-word-' + t.id);
        if (state === 'playing') {
          const slot = round.slotFor ? round.slotFor('you', t.id) : null;
          renderTierWord(wordEl, slot ? slot.word : '', slot ? slot.progress : 0);
        } else {
          wordEl.appendChild(el('span', 'tw-hint', 'พร้อมเมื่อเริ่มเกม…'));
        }
        card.appendChild(wordEl);
        card.appendChild(el('span', 'tc-x', '✕'));
        if (t.deadlineSec) {
          const ebar = el('div', 'easy-bar');
          ebar.appendChild(el('i'));
          card.appendChild(ebar);
        }
        list.appendChild(card);
        root._tierCards[t.id] = { card, wordEl, snap: '' };
      });
      side.appendChild(list);

      const dock = el('div', 'side-dock');
      const wordHint = el('div', 'typing-word', state === 'playing' ? '⌨️ พิมพ์ตัวแรกของคำที่ต้องการ' : 'เตรียมตัวให้พร้อม!');
      dock.appendChild(wordHint);
      if (state === 'playing') {
        const input = el('input', 'typing-input');
        input.type = 'text';
        input.autocapitalize = 'off';
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.placeholder = 'พิมพ์ตรงนี้…';
        dock.appendChild(input);
        root._typingUI = { word: wordHint, input };
      }
      side.appendChild(dock);
      side._timerText = tTxt;
      side._timerFill = tFill;
      root.appendChild(side);
    } else if (state === 'playing') {
      // ── โหมดปกติ: HUD เวลา/คะแนน/คอมโบ → การ์ดคำใหญ่ → ช่องพิมพ์ (ฝั่งขวา) ──
      const side = el('div', 'game-side normal-side');
      const box = roundWordUI(round, false);
      side.appendChild(box._hud);
      side.appendChild(box._card);
      const dock = el('div', 'side-dock');
      const wordHint = el('div', 'typing-word', '🎯 พิมพ์คำในแผงนี้ให้ครบ!');
      dock.appendChild(wordHint);
      const input = el('input', 'typing-input');
      input.type = 'text';
      input.autocapitalize = 'off';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.placeholder = 'พิมพ์ตรงนี้…';
      dock.appendChild(input);
      side.appendChild(dock);
      root._typingUI = { word: wordHint, input };
      root._nw = { card: box._card, comboEl: box._combo, scoreEl: box._score, chars: box._chars, next: box._next, fill: box._fill, timer: box._timer, lastWord: box._lastWord };
      root._comboN = 0;
      root.appendChild(side);
    } else {
      const side = el('div', 'game-side normal-side');
      const box = el('div', 'side-countdown');
      box.appendChild(el('div', 'side-title', '⌨️ โหมดพิมพ์เร็ว'));
      box.appendChild(el('div', 'side-sub', 'พิมพ์คำที่แสดงในแผงนี้ให้ครบ เร็วที่สุดใน 60 วินาที!'));
      side.appendChild(box);
      root.appendChild(side);
    }
  }

  if (state === 'done' && round && round.results) {
    const res = el('div', 'results side-panel');
    const isAtkDone = round.kind === 'attack';
    if (isAtkDone && round.teamsOut && round.teamWin) {
      res.appendChild(el('h3', 'res-title', '🏆 ' + round.teamWin.name + ' ชนะ!'));
      const ts = el('div', 'res-teams');
      round.teamsOut.forEach((t) => {
        const c = el('div', 'res-team' + (t.name === round.teamWin.name ? ' win' : ''));
        c.style.setProperty('--tc', t.color);
        c.appendChild(el('b', null, t.name));
        c.appendChild(el('span', null, 'HP ' + t.hp + ' • เหลือ ' + t.alive + '/' + t.total + ' • ดาเมจ ' + t.dmg));
        ts.appendChild(c);
      });
      res.appendChild(ts);
    } else if (isAtkDone) {
      res.appendChild(el('h3', 'res-title', '🏆 สรุปผล Deadmatch'));
    } else {
      res.appendChild(el('h3', 'res-title', '🏆 อันดับคะแนน'));
    }
    const table = el('table', 'res-table');
    const tbody = el('tbody');
    if (isAtkDone) {
      table.innerHTML = '<thead><tr><th></th><th>ผู้เล่น</th><th>HP</th><th>ดาเมจ</th><th>ฮีล</th><th>สถานะ</th></tr></thead>';
      round.results.forEach((r) => {
        const classes = [];
        if (r.id === 'you') classes.push('you-row');
        if (r.isBot) classes.push('bot-row');
        const tr = el('tr', classes.join(' '));
        tr.appendChild(el('td', null, String(r.rank)));
        const who = el('td');
        if (r.teamColor) {
          const dot = el('span', 'team-dot');
          dot.style.background = r.teamColor;
          who.appendChild(dot);
        }
        who.appendChild(emojiImg(r.emoji, { color: r.faceTint || '#ffffff', size: 20 }));
        who.appendChild(el('span', null, ' ' + r.name + (r.teamWon ? ' 🏆' : '')));
        tr.appendChild(who);
        tr.appendChild(el('td', null, String(r.hp)));
        tr.appendChild(el('td', null, String(r.dmg)));
        tr.appendChild(el('td', null, String(r.heal)));
        tr.appendChild(el('td', null, !isAtkDone || r.alive || r.hp > 0 ? '💚 รอด' : '💀 หมด'));
        tbody.appendChild(tr);
      });
    } else {
      table.innerHTML = '<thead><tr><th></th><th>ผู้เล่น</th><th>คำ</th><th>WPM</th><th>แม่น</th><th>คะแนน</th></tr></thead>';
      round.results.forEach((r) => {
        const tr = el('tr', r.id === 'you' ? 'you-row' : r.isBot ? 'bot-row' : '');
        tr.appendChild(el('td', null, String(r.rank)));
        const who = el('td');
        who.appendChild(emojiImg(r.emoji, { color: r.faceTint || '#ffffff', size: 20 }));
        who.appendChild(el('span', null, ' ' + r.name));
        tr.appendChild(who);
        tr.appendChild(el('td', null, String(r.words)));
        tr.appendChild(el('td', null, String(r.wpm)));
        tr.appendChild(el('td', null, Math.round(r.acc * 100) + '%'));
        tr.appendChild(el('td', 'score-num', String(r.score)));
        tbody.appendChild(tr);
      });
    }
    table.appendChild(tbody);
    res.appendChild(table);
    const again = el('button', 'primary big', '🔁 เล่นอีกครั้ง (กลับลอบบี้)');
    again.dataset.again = '1';
    res.appendChild(again);
    root.appendChild(res);
  }

  return root;
}

function roundWordUI(round, isAttack = false) {
  const c = el('div', 'round-word-box');

  // ── HUD แถบบน: เวลา + หลอดเวลา ⏱ | คะแนนรวม ⭐ | ป้าย Combo 🔥 ──
  const hud = el('div', 'nw-hud');
  const timeBox = el('div', 'nw-time');
  const timer = el('span', 'timer-text', isAttack ? '3:00' : '60s');
  const tBar = el('div', 'time-bar');
  const tFill = el('i', null);
  tFill.style.width = '100%';
  tBar.appendChild(tFill);
  timeBox.append(timer, tBar);
  hud.appendChild(timeBox);
  const scoreBox = el('div', 'nw-score');
  scoreBox.appendChild(el('span', 'nw-score-ico', '⭐'));
  const scoreVal = el('b', 'nw-score-val', '0');
  scoreBox.appendChild(scoreVal);
  scoreBox.appendChild(el('span', 'nw-score-lbl', 'คะแนน'));
  hud.appendChild(scoreBox);
  const combo = el('div', 'combo-badge', '');
  hud.appendChild(combo);
  c._hud = hud;

  // ── การ์ดคำกลาง: ตัวอักษรสีตามสถานะ + แท็กคำถัดไป ──
  const card = el('div', 'nw-word-card');
  const wordRow = el('span', 'nw-card-chars');
  const word = round.currentWord('you');
  const prog = isAttack ? round.progress('you') : round.charCount.you;
  if (word) {
    for (let i = 0; i < word.length; i++) {
      wordRow.appendChild(el('span', 'ch' + (i < prog ? ' done' : i === prog ? ' now' : ''), word[i]));
    }
  } else if (isAttack) {
    wordRow.appendChild(el('span', 'ch-hint', 'เลือกคำด้านล่าง (กด 1-5) แล้วพิมพ์เลย!'));
  }
  card.appendChild(wordRow);
  const next = el('span', 'round-next', '');
  card.appendChild(next);
  c._card = card;

  c._chars = wordRow;
  c._next = next;
  c._fill = tFill;
  c._timer = timer;
  c._score = scoreVal;
  c._combo = combo;
  c._isAttack = isAttack;
  c._lastWord = word || '';
  c._snap = '';
  return c;
}

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

function renderTierWord(wordEl, word, progress) {
  wordEl.replaceChildren();
  if (!word) {
    wordEl.appendChild(el('span', 'tw-hint', '…'));
    return;
  }
  let group = null;
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    const state = i < progress ? ' done' : i === progress ? ' now' : '';
    if (ch === ' ') {
      group = null;
      wordEl.appendChild(el('span', 'tw-ch space' + state, ' '));
      continue;
    }
    // จัดกลุ่มตัวอักษรเป็นคำ (ไม่ตัดคำกลางคำ ยกเว้นคำยาวเกินการ์ด)
    if (!group) { group = el('span', 'tw-word'); wordEl.appendChild(group); }
    group.appendChild(el('span', 'tw-ch' + state, ch));
  }
}

function refreshAttackHUD(screen, round) {
  // การ์ด HP รายคน (FFA)
  if (screen._hp) {
    for (const [id, c] of Object.entries(screen._hp)) {
      const p = round.players.find((x) => x.id === id);
      if (!p) continue;
      c.hpEl.textContent = String(Math.round(p.hp));
      c.fill.style.width = Math.max(0, Math.min(100, (p.hp / round.hpStart) * 100)) + '%';
      c.card.classList.toggle('dead', !p.alive);
      c.card.classList.toggle('low', p.alive && p.hp < round.hpStart * 0.25);
    }
  }
  // แถบ HP รวมทีม
  if (screen._teams) {
    for (const tc of screen._teams) {
      const members = round.players.filter((x) => tc.ids.includes(x.id));
      const alive = members.filter((x) => x.alive);
      const hp = alive.reduce((s, x) => s + x.hp, 0);
      const max = Math.max(1, members.length * round.hpStart);
      tc.hpEl.textContent = 'HP ' + Math.round(hp);
      tc.fill.style.width = Math.max(0, Math.min(100, (hp / max) * 100)) + '%';
      tc.aliveEl.textContent = 'เหลือ ' + alive.length + '/' + members.length + ' คน';
      tc.card.classList.toggle('team-dead', alive.length === 0);
      tc.card.classList.toggle('team-low', alive.length > 0 && hp / max < 0.25);
    }
  }
  const you = round.players.find((x) => x.id === 'you');
  const youAlive = !!(you && you.alive);
  const activeTier = round.currentTier('you');

  // เวลาในแผงขวา
  const side = screen.querySelector('.game-side.attack-side');
  if (side && side._timerText) {
    side._timerText.textContent = fmtTime(round.timeLeft);
    const pctT = Math.max(0, Math.min(1, round.timeLeft / Math.max(1, round.duration)));
    side._timerFill.style.width = (pctT * 100) + '%';
    side._timerFill.classList.toggle('low', pctT < 0.2);
    side._timerText.classList.toggle('low', pctT < 0.2);
  }

  // การ์ดคำทั้ง 5 ระดับ (โชว์พร้อมกันตลอดเวลา เรียงยาก→ง่าย) — ล็อกคำที่กำลังพิมพ์ คำอื่นจางลง
  const lockedTier = youAlive ? activeTier : null;
  if (screen._tierList) screen._tierList.classList.toggle('locked', !!lockedTier);
  if (screen._tierCards) {
    for (const t of WORD_TIERS) {
      const ref = screen._tierCards[t.id];
      if (!ref) continue;
      const slot = round.slotFor ? round.slotFor('you', t.id) : null;
      const word = slot ? slot.word : '';
      const prog = slot ? slot.progress : 0;
      const sel = lockedTier === t.id;
      const locked = !!(round.isLocked && round.isLocked('you', t.id));
      ref.card.classList.toggle('sel', sel);
      ref.card.classList.toggle('dead', !youAlive);
      ref.card.classList.toggle('locked', locked && youAlive);
      const snap = word + '|' + prog;
      if (ref.snap !== snap) {
        ref.snap = snap;
        renderTierWord(ref.wordEl, word, prog);
      }
      if (t.deadlineSec) {
        const secs = slot && slot.deadline != null ? Math.max(0, slot.deadline - round.clock) : null;
        const timing = !!(sel && secs != null);
        ref.card.classList.toggle('urgent', !!(timing && secs < (t.id === 'easy' ? 2.2 : 1.4)));
        ref.card.classList.toggle('timing', timing);
        const fill = ref.card.querySelector('.easy-bar i');
        if (fill) {
          const frac = timing ? Math.max(0, Math.min(1, secs / (t.deadlineSec || 6))) : 0;
          fill.style.width = (frac * 100) + '%';
        }
      }
    }
  }

  // ข้อความแนะนำเหนือช่องพิมพ์
  const hint = screen._typingUI && screen._typingUI.word;
  if (hint) {
    if (!youAlive) hint.textContent = '💀 คุณหมดพลังแล้ว — กำลังดูเพื่อนๆ สู้กัน';
    else {
      const t = WORD_TIERS.find((x) => x.id === activeTier);
      const heavyLocked = !!(round.isLocked && (round.isLocked('you', 'elite') || round.isLocked('you', 'boss')));
      if (t) {
        const timeNote = t.deadlineSec ? ' • ' + t.deadlineSec + ' วิ' : '';
        hint.textContent = '🔒 กำลังพิมพ์ระดับ ' + t.key + timeNote + ' • ลบให้หมดเพื่อเปลี่ยนคำ';
      } else if (heavyLocked) {
        hint.textContent = '🚫 ระดับ 4–5 ถูกล็อก — พิมพ์คำระดับ 1–3 เพื่อปลดล็อก';
      } else {
        hint.textContent = '⌨️ พิมพ์ตัวแรกของคำที่ต้องการ (4–5 มีเวลา 4 วิ)';
      }
    }
  }
}

// ═══════════════════════════════════════════════════════════════════
//  FIGHT BOSS — แบ่งจอ 2 ฝั่ง: ซ้าย (ฝั่งหลบ / HP กองกลาง) • ขวา (ฝั่งโจมตี / HP บอส + ภารกิจ)
// ═══════════════════════════════════════════════════════════════════
const SEQ_ICON = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' };
const SEQ_TH = { up: 'ขึ้น', down: 'ลง', left: 'ซ้าย', right: 'ขวา' };

function bossScreen({ players, round, state, countdown, me, spectators = [] }) {
  unbindBoss();
  const root = el('div', 'screen game boss');
  if (state) root.classList.add('game-' + state);
  root.classList.add('you-' + (me.spectator ? 'spec' : (round.isLeft && round.isLeft('you') ? 'left' : 'right')));
  root._round = round;
  if (state === 'done') { buildBossResults(root, round, me); return root; }
  const split = el('div', 'boss-split');

  // ── ฝั่งซ้าย: ทีมป้องกัน (หลบการโจมตี / HP กองกลาง) ──
  const left = el('section', 'boss-half boss-left');
  const lTop = el('div', 'bh-top');
  const lHead = el('div', 'bh-title-row');
  lHead.appendChild(el('span', 'bh-ico', '🛡️'));
  const lTxt = el('div', 'bh-txt');
  lTxt.appendChild(el('div', 'bh-title', 'ฝั่งซ้าย · ทีมป้องกัน'));
  lTxt.appendChild(el('div', 'bh-sub', 'คอยหลบการโจมตีของบอส • คนเยอะ HP กลางยิ่งเยอะ'));
  lHead.appendChild(lTxt);
  lTop.appendChild(lHead);
  const poolRow = el('div', 'pool-row');
  poolRow.appendChild(el('span', 'pool-label', '❤️ HP กองกลาง'));
  const poolNum = el('span', 'pool-num', String(round.leftHpMax));
  poolRow.appendChild(poolNum);
  lTop.appendChild(poolRow);
  const poolBar = el('div', 'pool-bar');
  const poolFill = el('i');
  poolFill.style.width = '100%';
  poolBar.appendChild(poolFill);
  lTop.appendChild(poolBar);
  lTop.appendChild(el('div', 'bh-meta', 'คนป้องกัน ' + round.leftIds.length + ' คน • ' + round.leftIds.length + ' × 80 + 100 HP'));
  const roster = el('div', 'boss-roster');
  lTop.appendChild(roster);
  left.appendChild(lTop);
  const alertBox = el('div', 'boss-alert');
  left.appendChild(alertBox);
  split.appendChild(left);

  const chips = round.leftIds.map((id) => {
    const p = round.players.find(x => x.id === id);
    if (!p) return null;
    const chip = el('div', 'chip' + (id === 'you' ? ' is-you' : ''));
    chip.appendChild(emojiImg(p.emoji, { color: p.faceTint || '#ffffff', size: 18 }));
    chip.appendChild(el('span', 'chip-name', p.name));
    const status = el('span', 'chip-status', 'พร้อม');
    chip.appendChild(status);
    roster.appendChild(chip);
    return { id, chip, status };
  }).filter(Boolean);
  if (!chips.length) roster.appendChild(el('div', 'chip-empty', 'ยังไม่มีคนอยู่ฝั่งซ้าย'));

  // ── ฝั่งขวา: ทีมโจมตี (HP บอส + ภารกิจ + ฟีด) ──
  const right = el('section', 'boss-half boss-right');
  const rTop = el('div', 'bh-top');
  const rHead = el('div', 'bh-title-row');
  rHead.appendChild(el('span', 'bh-ico', '⚔️'));
  const rTxt = el('div', 'bh-txt');
  rTxt.appendChild(el('div', 'bh-title', 'ฝั่งขวา · ทีมโจมตี'));
  rTxt.appendChild(el('div', 'bh-sub', 'ทำภารกิจให้ไว ลด HP บอส • ทำเร็ว = ดาเมจแรง รัว ๆ'));
  rHead.appendChild(rTxt);
  rTop.appendChild(rHead);
  const bossRow = el('div', 'bossbar-row');
  bossRow.appendChild(el('span', 'boss-emoji', '👹'));
  bossRow.appendChild(el('span', 'boss-name', 'จอมมารบอส'));
  const bossNum = el('span', 'boss-hp-num', round.bossHp + ' / ' + round.bossHpMax);
  bossRow.appendChild(bossNum);
  rTop.appendChild(bossRow);
  const bossBar = el('div', 'boss-hp-bar');
  const bossFill = el('i');
  bossFill.style.width = '100%';
  bossBar.appendChild(bossFill);
  rTop.appendChild(bossBar);
  right.appendChild(rTop);
  const feed = el('div', 'boss-feed empty');
  right.appendChild(feed);
  const mission = el('div', 'boss-mission');
  right.appendChild(mission);
  if (me.spectator) right.appendChild(el('div', 'boss-spec-badge', '👀 SPECTATOR — ดูเพื่อน ๆ สู้บอส'));
  split.appendChild(right);
  root.appendChild(split);
  root.appendChild(el('div', 'boss-seam'));

  root._bossL = { poolNum, poolFill, poolBar, roster, alert: alertBox, chips };
  root._bossR = { bossNum, bossFill, bossBar, feed, mission, lastFeed: null, lastHitAt: null };

  if (state === 'countdown') {
    alertBox.appendChild(el('div', 'alert-idle', '⚠️ บอสกำลังมา…'));
    if (!me.spectator && round.isRight('you')) {
      const ph = el('div', 'mis mis-wait');
      ph.appendChild(el('div', 'mis-big', '⚔️'));
      ph.appendChild(el('div', 'mis-prompt', 'ภารกิจแรกจะปรากฏเมื่อเริ่มเกม!'));
      mission.appendChild(ph);
    } else {
      const ph = el('div', 'mis mis-wait');
      ph.appendChild(el('div', 'mis-big', '🛡️'));
      ph.appendChild(el('div', 'mis-prompt', me.spectator ? 'คุณเป็นผู้ชม — ดูเพื่อน ๆ สู้บอส' : 'คุณอยู่ฝั่งซ้าย — เตรียมกด SPACE หลบให้ทัน!'));
      mission.appendChild(ph);
    }
    if (me.spectator) root.appendChild(el('div', 'spectate-tag', '👀 SPECTATOR — ดูเพื่อนเล่นเพลินๆ'));
    split.appendChild(el('div', 'countdown big', String(Math.ceil(countdown || 3))));
  }
  return root;
}

// ── สร้าง/อัปเดต การ์ดภารกิจของผู้เล่น (ฝั่งขวา) ──
function buildBossMissionWidget(box, round, m) {
  box.className = 'boss-mission';
  box.replaceChildren();
  box._input = null; box._words = null; box._grid = null; box._colSnap = ''; box._mtype = m.type;
  const card = el('div', 'mis mis-' + m.type);
  card.dataset.mtype = m.type;
  const head = el('div', 'mis-head');
  head.appendChild(el('span', 'mis-kind', m.icon + ' ' + m.label));
  const timeWrap = el('span', 'mis-time');
  timeWrap.appendChild(el('b', null, Math.max(0, m.deadline - round.clock).toFixed(1)));
  timeWrap.appendChild(document.createTextNode(' วิ'));
  head.appendChild(timeWrap);
  card.appendChild(head);
  const bar = el('div', 'mis-bar');
  bar.appendChild(el('i'));
  card.appendChild(bar);
  const body = el('div', 'mis-body');
  card.appendChild(body);

  if (m.type === 'type') {
    body.appendChild(el('div', 'mis-prompt', '⌨️ พิมพ์คำนี้ให้ครบก่อนหมดเวลา!'));
    const wordEl = el('div', 'mis-word');
    for (let i = 0; i < m.word.length; i++) wordEl.appendChild(el('span', 'mw-ch' + (i === 0 ? ' now' : ''), m.word[i]));
    body.appendChild(wordEl);
    const input = el('input', 'typing-input mis-input');
    input.type = 'text'; input.autocomplete = 'off'; input.autocapitalize = 'off'; input.spellcheck = false;
    input.placeholder = 'พิมพ์ที่นี่…';
    body.appendChild(input);
    box._words = wordEl; box._input = input;
    input.addEventListener('input', () => {
      const clean = input.value.toLowerCase().replace(/[^a-z]/g, '');
      if (clean !== input.value) input.value = clean;
      const res = round.typeInput('you', clean);
      if (res === 'fail') input.value = '';
      updateBossMissionLive(box, round, m);
    });
    setTimeout(() => { try { input.focus(); } catch (e) {} }, 30);
  } else if (m.type === 'math') {
    body.appendChild(el('div', 'mis-prompt', '🧮 แก้โจทย์ให้ถูกต้อง!'));
    body.appendChild(el('div', 'mis-math-q', m.text + ' = ?'));
    const input = el('input', 'typing-input mis-input');
    input.type = 'text'; input.inputMode = 'numeric'; input.autocomplete = 'off'; input.spellcheck = false;
    input.placeholder = 'พิมพ์คำตอบ (ตัวเลข)';
    body.appendChild(input);
    box._input = input;
    input.addEventListener('input', () => {
      const clean = input.value.replace(/[^0-9]/g, '');
      if (clean !== input.value) input.value = clean;
      const res = round.mathInput('you', clean);
      if (res === 'fail') input.value = '';
      updateBossMissionLive(box, round, m);
    });
    setTimeout(() => { try { input.focus(); } catch (e) {} }, 30);
  } else if (m.type === 'quiz' && m.teamQuiz) {
    // Team quiz: ทุกคนในทีมตอบพร้อมกัน — แสดงคำถาม + ตัวเลือก
    const tq = round.teamQuiz;
    if (!tq) return;
    const qwrap = el('div', 'mis-quiz team-quiz');
    const qmeta = el('div', 'qz-meta');
    qmeta.appendChild(el('span', 'qz-src ' + (tq.src === 'AWS' ? 'aws' : 'genai'), tq.src === 'AWS' ? '☁️ AWS' : '✨ GenAI'));
    const cnt = tq.answers.size;
    const total = round.rightIds.length;
    qmeta.appendChild(el('span', 'qz-hint', 'ทีมทั้งหมดตอบพร้อมกัน! ตอบแล้ว ' + cnt + '/' + total));
    qwrap.appendChild(qmeta);
    qwrap.appendChild(el('div', 'qz-q', tq.q));
    const opts = el('div', 'qz-opts');
    tq.opts.forEach((text, idx) => {
      const voted = tq.answers.get('you') === idx;
      const otherCount = [...tq.answers.values()].filter(v => v === idx).length;
      const b = el('button', 'qz-opt' + (voted ? ' voted' : ''));
      b.type = 'button';
      b.dataset.opt = String(idx);
      b.appendChild(el('b', 'qz-letter', 'ABCD'[idx]));
      b.appendChild(el('span', 'qz-text', text));
      if (otherCount > 0 && !voted) b.appendChild(el('span', 'qz-votes', '🗳 ' + otherCount));
      if (voted) b.appendChild(el('span', 'qz-votes', '✓ เลือกแล้ว'));
      b.addEventListener('click', () => { round.answerTeamQuiz(idx); });
      opts.appendChild(b);
    });
    qwrap.appendChild(opts);
    // Live results: show current vote distribution
    const live = el('div', 'qz-live');
    for (let i = 0; i < 4; i++) {
      const bar = el('div', 'qz-live-bar');
      const fill = el('i');
      const cnt_i = [...tq.answers.values()].filter(v => v === i).length;
      fill.style.width = total > 0 ? (cnt_i / total * 100) + '%' : '0%';
      fill.title = 'ตอบ ' + cnt_i + ' คน';
      bar.appendChild(el('span', 'qz-live-label', 'ABCD'[i]));
      bar.appendChild(fill);
      bar.appendChild(el('span', 'qz-live-num', String(cnt_i)));
      live.appendChild(bar);
    }
    qwrap.appendChild(live);
    body.appendChild(qwrap);
    box._tqUid = tq.uid;
    box._tqCnt = cnt;
  } else if (m.type === 'quiz') {
    // Fallback: individual quiz (ควรจะไม่เกิดแล้ว)
    const q = m;
    const qwrap = el('div', 'mis-quiz');
    const qmeta = el('div', 'qz-meta');
    qmeta.appendChild(el('span', 'qz-src genai', '✨ Quiz'));
    qmeta.appendChild(el('span', 'qz-hint', 'เลือกคำตอบที่ถูก (กด 1–4 ได้)'));
    qwrap.appendChild(qmeta);
    qwrap.appendChild(el('div', 'qz-q', q.q || ''));
    const opts = el('div', 'qz-opts');
    (q.opts || []).forEach((text, idx) => {
      const b = el('button', 'qz-opt');
      b.type = 'button';
      b.dataset.opt = String(idx);
      b.appendChild(el('b', 'qz-letter', 'ABCD'[idx]));
      b.appendChild(el('span', 'qz-text', text));
      b.addEventListener('click', () => { round.answerQuiz('you', idx); });
      opts.appendChild(b);
    });
    qwrap.appendChild(opts);
    body.appendChild(qwrap);
  } else if (m.type === 'sequence') {
    body.appendChild(el('div', 'mis-prompt', '🎮 กดปุ่มลูกศรตามลำดับให้ครบ! (คีย์บอร์ดหรือคลิก)'));
    const seq = el('div', 'seq-target');
    m.seq.forEach((d, i) => seq.appendChild(el('span', 'seq-step' + (i === 0 ? ' now' : ''), SEQ_ICON[d])));
    body.appendChild(seq);
    const pad = el('div', 'dir-pad');
    [['', 'up', ''], ['left', 'down', 'right']].forEach((row) => {
      row.forEach((d) => {
        if (!d) { pad.appendChild(el('span', 'pad-spacer')); return; }
        const b = el('button', 'dir-btn');
        b.type = 'button';
        b.appendChild(el('span', 'dir-ico', SEQ_ICON[d]));
        b.appendChild(el('small', null, SEQ_TH[d]));
        b.addEventListener('click', () => { round.pressSeq('you', d); });
        pad.appendChild(b);
      });
    });
    body.appendChild(pad);
  } else if (m.type === 'collect') {
    body.appendChild(el('div', 'mis-prompt', '🧺 เดินไปหยิบของให้ครบ ' + m.need + ' ชิ้น! (ลูกศร / WASD หรือคลิกปุ่ม)'));
    const wrap = el('div', 'mis-collect');
    const cInfo = el('div', 'col-info', 'เก็บแล้ว 0 / ' + m.need);
    wrap.appendChild(cInfo);
    const grid = el('div', 'col-grid');
    grid.style.gridTemplateColumns = 'repeat(' + m.cols + ', 1fr)';
    for (let i = 0; i < m.cols * m.rows; i++) grid.appendChild(el('div', 'col-cell'));
    wrap.appendChild(grid);
    const pad = el('div', 'dir-pad dir-pad-mini');
    [['', 'up', ''], ['left', 'down', 'right']].forEach((row) => {
      row.forEach((d) => {
        if (!d) { pad.appendChild(el('span', 'pad-spacer')); return; }
        const b = el('button', 'dir-btn');
        b.type = 'button';
        b.appendChild(el('span', 'dir-ico', SEQ_ICON[d]));
        b.addEventListener('click', () => {
          round.moveCollect('you', d === 'left' ? -1 : d === 'right' ? 1 : 0, d === 'up' ? -1 : d === 'down' ? 1 : 0);
        });
        pad.appendChild(b);
      });
    });
    wrap.appendChild(pad);
    body.appendChild(wrap);
    box._grid = grid; box._colSnap = '';
  }
  box.appendChild(card);
  updateBossMissionLive(box, round, m);
}

function buildBossCooldown(box, cd) {
  box.className = 'boss-mission';
  box.replaceChildren();
  box._input = null; box._words = null; box._grid = null; box._colSnap = ''; box._mtype = 'cd';
  const card = el('div', 'mis mis-cooldown');
  const head = el('div', 'mis-head');
  head.appendChild(el('span', 'mis-kind', '❌ พลาด! รอภารกิจใหม่'));
  const tw = el('span', 'mis-time');
  tw.appendChild(el('b', null, Math.max(0, cd).toFixed(1)));
  tw.appendChild(document.createTextNode(' วิ'));
  head.appendChild(tw);
  card.appendChild(head);
  const bar = el('div', 'mis-bar');
  bar.appendChild(el('i'));
  card.appendChild(bar);
  const body = el('div', 'mis-body mis-cd-body');
  body.appendChild(el('div', 'mis-cd-big', '⏳ ' + Math.ceil(Math.max(0, cd))));
  body.appendChild(el('div', 'mis-prompt', 'ทำผิด/หมดเวลา → เสียเวลา 10 วินาที แล้วค่อยได้ภารกิจใหม่'));
  card.appendChild(body);
  box.appendChild(card);
}

function updateBossMissionLive(box, round, m) {
  if (!m) return;
  const left = Math.max(0, m.deadline - round.clock);
  const t = box.querySelector('.mis-time b'); if (t) t.textContent = left.toFixed(1);
  const fill = box.querySelector('.mis-bar i'); if (fill) fill.style.width = Math.max(0, Math.min(100, (left / m.limit) * 100)) + '%';
  const card = box.querySelector('.mis'); if (card) card.classList.toggle('low', left < 3);
  if (m.type === 'type' && box._words) {
    const n = ((box._input && box._input.value) || '').length;
    if (box._colSnap !== 't' + n) {
      box._colSnap = 't' + n;
      Array.prototype.forEach.call(box._words.children, (ch, i) => { ch.className = 'mw-ch' + (i < n ? ' done' : i === n ? ' now' : ''); });
    }
  } else if (m.type === 'sequence') {
    const steps = box.querySelectorAll('.seq-step');
    if (steps.length !== m.seq.length) return;
    Array.prototype.forEach.call(steps, (s, i) => { s.className = 'seq-step' + (i < m.pos ? ' done' : i === m.pos ? ' now' : ''); });
  } else if (m.type === 'collect' && box._grid) {
    const snap = m.wx + ',' + m.wy + ',' + m.got + ':' + m.items.map(it => it.x + ',' + it.y).join(';');
    if (box._colSnap !== snap) {
      box._colSnap = snap;
      for (let y = 0; y < m.rows; y++) for (let x = 0; x < m.cols; x++) {
        const cell = box._grid.children[y * m.cols + x];
        if (!cell) continue;
        let txt = '', cls = 'col-cell';
        if (m.wx === x && m.wy === y) { txt = m.walker; cls += ' walker'; }
        else { const it = m.items.find(o => o.x === x && o.y === y); if (it) { txt = it.icon; cls += ' item'; } }
        if (cell.textContent !== txt) cell.textContent = txt;
        if (cell.className !== cls) cell.className = cls;
      }
      const info = box.querySelector('.col-info');
      if (info) info.textContent = 'เก็บแล้ว ' + m.got + ' / ' + m.need;
    }
  }
}

function refreshBossMission(screen, round, youOnRight) {
  const box = screen._bossR.mission;
  if (!box) return;
  if (!youOnRight) {
    // ผู้เล่นอยู่ฝั่งซ้าย/spectator → โชว์สถานะทีมโจมตีแต่ละคน
    const snap = round.rightIds.map(id => {
      const m = round.missionOf(id);
      return id + ':' + (m ? m.uid + ':' + m.type : 'cd' + Math.ceil(round.cooldownLeft(id)));
    }).join('|');
    if (box._key !== 'watch:' + snap) {
      box._key = 'watch:' + snap;
      box.className = 'boss-mission is-watch';
      box._input = null; box._words = null; box._grid = null;
      box.replaceChildren();
      const card = el('div', 'mis mis-watch');
      const h = el('div', 'mis-head');
      h.appendChild(el('span', 'mis-kind', '⚔️ ทีมโจมตีกำลังบุกบอส'));
      card.appendChild(h);
      const list = el('div', 'watch-list');
      round.rightIds.forEach((id) => {
        const p = round.players.find(x => x.id === id);
        if (!p) return;
        const row = el('div', 'watch-row');
        row.dataset.id = id;
        row.appendChild(emojiImg(p.emoji, { color: p.faceTint || '#ffffff', size: 22 }));
        row.appendChild(el('span', 'watch-name', p.name + (p.isBot ? ' (AI)' : '')));
        row.appendChild(el('span', 'watch-state', ''));
        list.appendChild(row);
      });
      card.appendChild(list);
      card.appendChild(el('div', 'mis-foot', 'แต่ละคนมีภารกิจของตัวเอง — ทำสำเร็จ = บอสโดนดาเมจ • ทำเร็ว = ดาเมจแรง'));
      box.appendChild(card);
    }
    const rows = box.querySelectorAll('.watch-row');
    Array.prototype.forEach.call(rows, (row) => {
      const id = row.dataset.id;
      const m = round.missionOf(id);
      const st = row.querySelector('.watch-state');
      if (!st) return;
      const txt = m ? (m.icon + ' ' + m.label + ' • ' + Math.max(0, m.deadline - round.clock).toFixed(1) + ' วิ') : ('⏳ รอ ' + Math.ceil(round.cooldownLeft(id)) + ' วิ');
      if (st.textContent !== txt) st.textContent = txt;
      const want = 'watch-state' + (m ? '' : ' cd');
      if (st.className !== want) st.className = want;
    });
    return;
  }
  const m = round.missionOf('you');
  if (m) {
    if (box._key !== 'm:' + m.uid) {
      box._key = 'm:' + m.uid;
      buildBossMissionWidget(box, round, m);
    }
    updateBossMissionLive(box, round, m);
  } else {
    if (box._key !== 'cd') {
      box._key = 'cd';
      buildBossCooldown(box, round.cooldownLeft('you'));
    }
    const secs = round.cooldownLeft('you');
    const t = box.querySelector('.mis-time b'); if (t) t.textContent = secs.toFixed(1);
    const fill = box.querySelector('.mis-bar i'); if (fill) fill.style.width = Math.max(0, Math.min(100, (secs / BOSS_TUNE.cooldown) * 100)) + '%';
    const big = box.querySelector('.mis-cd-big'); if (big) big.textContent = '⏳ ' + Math.ceil(secs);
  }
}

function refreshBossAlert(screen, round, youOnLeft) {
  const box = screen._bossL && screen._bossL.alert;
  if (!box) return;
  const warn = round.atkState === 'telegraph';
  const firing = round.atkState === 'firing';
  const last = round.lastAtk;
  const showResult = !warn && !firing && last && (round.clock - last.at) < 2.6;
  let key;
  if (warn) key = 'warn:' + (youOnLeft ? 'go' : 'watch');
  else if (firing) key = 'fire';
  else if (showResult) key = 'res:' + last.at;
  else key = 'idle:' + (youOnLeft ? 'you' : 'watch');
  if (box._key !== key) {
    box._key = key;
    box.replaceChildren();
    if (warn) {
      const wrap = el('div', 'alert-warn');
      const t = el('div', 'alert-title');
      const pat = round.atkPattern;
      const rLabel = pat ? (pat.type === 'laser' ? '⚡ เลเซอร์' : pat.type === 'bomb' ? '💣 ระเบิด' : '🎯 กระสุน') : '⚠️';
      const rInfo = pat && pat.type === 'laser' ? (pat.horz ? 'แนวนอน' : 'แนวตั้ง') : '';
      t.appendChild(document.createTextNode(rLabel + ' ' + rInfo + ' ' + (warn ? 'กำลังจะโจมตี! ' : 'ยิงแล้ว! ')));
      if (warn) t.appendChild(el('span', 'alert-sec', round.telegraphLeft().toFixed(1) + ' วิ'));
      wrap.appendChild(t);
      const bar = el('div', 'alert-bar');
      bar.appendChild(el('i'));
      wrap.appendChild(bar);
      if (youOnLeft) {
        wrap.appendChild(el('div', 'alert-sub', '⬆️⬇️⬅️➡️ ขยับหลบด้วย WASD หรือลูกศร!'));
      } else {
        wrap.appendChild(el('div', 'alert-sub', 'ทีมฝั่งซ้ายกำลังขยับหลบ…'));
      }
      box.appendChild(wrap);
    } else if (showResult) {
      const wrap = el('div', 'alert-result');
      wrap.appendChild(el('div', 'alert-title', '💥 บอสโจมตี! โดน −' + last.dmg + ' HP กลาง'));
      let sub = 'หลบได้ ' + last.dodged + '/' + last.total + ' คน';
      if (youOnLeft) sub += last.youDodged ? ' • คุณหลบได้ 💨' : ' • คุณโดน 💥';
      wrap.appendChild(el('div', 'alert-sub', sub));
      box.appendChild(wrap);
    } else {
      const wrap = el('div', 'alert-idle');
      const t = el('div', 'alert-title');
      t.appendChild(document.createTextNode('บอสจะโจมตีใน '));
      t.appendChild(el('b', 'alert-next', round.nextAttackIn().toFixed(1) + ' วิ'));
      wrap.appendChild(t);
      wrap.appendChild(el('div', 'alert-sub', youOnLeft ? 'รอสัญญาณเตือน แล้วกด SPACE หรือปุ่มหลบให้ทัน' : 'ฝั่งซ้ายต้องหลบการโจมตีให้ได้'));
      box.appendChild(wrap);
    }
  }
  if (warn || firing) {
    const sec = box.querySelector('.alert-sec'); if (sec) sec.textContent = warn ? round.telegraphLeft().toFixed(1) + ' วิ' : '';
    const fill = box.querySelector('.alert-bar i'); if (fill) fill.style.width = warn ? Math.max(0, Math.min(100, (round.telegraphLeft() / 0.8) * 100)) + '%' : '100%';
    box.classList.add('is-warn');
  } else box.classList.remove('is-warn');
  if (!warn && !showResult) {
    const n = box.querySelector('.alert-next'); if (n) n.textContent = round.nextAttackIn().toFixed(1) + ' วิ';
  }
  box.classList.toggle('is-result', !!showResult);
}

function refreshBossHUD(screen, round) {
  const L = screen._bossL, R = screen._bossR;
  if (!L || !R) return;
  const you = round.players.find(p => p.id === 'you');
  const youOnLeft = !!(you && round.isLeft('you'));
  const youOnRight = !!(you && round.isRight('you'));
  // ฝั่งซ้าย: HP กองกลาง + roster + alert
  const poolPct = Math.max(0, Math.min(100, (round.leftHp / Math.max(1, round.leftHpMax)) * 100));
  const poolTxt = Math.max(0, Math.ceil(round.leftHp)) + ' / ' + round.leftHpMax;
  if (L.poolNum.textContent !== poolTxt) L.poolNum.textContent = poolTxt;
  L.poolFill.style.width = poolPct + '%';
  L.poolBar.classList.toggle('low', poolPct < 30);
  if (L.chips) {
    const showAfter = round.atkState === 'idle' && round.lastAtk && (round.clock - round.lastAtk.at) < 2.4;
    L.chips.forEach((c) => {
      let txt = 'พร้อม', cls = 'chip' + (c.id === 'you' ? ' is-you' : '');
      if (round.atkState === 'telegraph' || round.atkState === 'firing') { txt = 'หลบ…'; cls += ' wait'; }
      else if (showAfter) { const hit = round.lastAtk && round.lastAtk.hitIds && round.lastAtk.hitIds.includes(c.id); txt = hit ? 'โดน 💥' : 'หลบ ✓'; cls += hit ? ' bad' : ' ok'; }
      if (c.status.textContent !== txt) c.status.textContent = txt;
      if (c.chip.className !== cls) c.chip.className = cls;
    });
  }
  refreshBossAlert(screen, round, youOnLeft);
  // ฝั่งขวา: HP บอส
  const bp = Math.max(0, Math.min(100, (round.bossHp / Math.max(1, round.bossHpMax)) * 100));
  const bTxt = Math.max(0, Math.ceil(round.bossHp)) + ' / ' + round.bossHpMax;
  if (R.bossNum.textContent !== bTxt) R.bossNum.textContent = bTxt;
  R.bossFill.style.width = bp + '%';
  R.bossBar.classList.toggle('low', bp < 25);
  const hitRecent = round.lastHitAt != null && (round.clock - round.lastHitAt) < 0.35;
  R.bossBar.classList.toggle('hit', hitRecent);
  // ฟีดเหตุการณ์ล่าสุด
  const recent = round.log.slice(-3).reverse();
  const fkey = recent.map(e => e.text).join('|');
  if (fkey !== R.lastFeed) {
    R.lastFeed = fkey;
    R.feed.replaceChildren();
    recent.forEach(e => R.feed.appendChild(el('div', 'feed-row ' + (e.kind || 'info'), e.text)));
    R.feed.classList.toggle('empty', recent.length === 0);
  }
  // ภารกิจ — team quiz UI built in refreshBossMission
  
  // พลิก mission box เป็น team quiz UI เมื่อมีทีมควิซทำงานอยู่
  const tq = round.teamQuiz;
  if (tq && tq.state === 'active') {
    const box = screen._bossR.mission;
    if (box) {
      if (box._tqUid !== tq.uid || box._mqMode !== 'teamQuiz') {
        box._mqMode = 'teamQuiz';
        box._tqUid = tq.uid;
        box._tqCnt = -1;
        box.replaceChildren();
        const tqWrap = el('div', 'mis mis-quiz team-quiz');
        const head = el('div', 'mis-head');
        head.appendChild(el('span', 'mis-kind', '❓ ทีมควิซ — ทุกคนตอบพร้อมกัน!'));
        const timeWrap = el('span', 'mis-time');
        timeWrap.appendChild(el('b', null, Math.max(0, tq.deadline - round.clock).toFixed(1)));
        timeWrap.appendChild(document.createTextNode(' วิ'));
        head.appendChild(timeWrap);
        tqWrap.appendChild(head);
        const bar = el('div', 'mis-bar');
        const fill = el('i');
        bar.appendChild(fill);
        tqWrap.appendChild(bar);
        const body = el('div', 'mis-body');
        const qw = el('div', 'mis-quiz');
        const qm = el('div', 'qz-meta');
        qm.appendChild(el('span', 'qz-src ' + (tq.src === 'AWS' ? 'aws' : 'genai'), tq.src === 'AWS' ? '☁️ AWS' : '✨ GenAI'));
        qm.appendChild(el('span', 'qz-hint', 'ตอบแล้ว ' + tq.answers.size + '/' + round.rightIds.length));
        qw.appendChild(qm);
        qw.appendChild(el('div', 'qz-q', tq.q));
        const opts = el('div', 'qz-opts');
        tq.opts.forEach((text, idx) => {
          const voted = tq.answers.get('you') === idx;
          const otherCnt = [...tq.answers.values()].filter(v => v === idx).length;
          const b = el('button', 'qz-opt' + (voted ? ' voted' : ''));
          b.type = 'button';
          b.dataset.opt = String(idx);
          b.appendChild(el('b', 'qz-letter', 'ABCD'[idx]));
          b.appendChild(el('span', 'qz-text', text));
          if (voted) b.appendChild(el('span', 'qz-votes', '✓ เลือกแล้ว'));
          else b.appendChild(el('span', 'qz-votes', '🗳 ' + otherCnt));
          b.addEventListener('click', () => { round.answerTeamQuiz(idx); });
          opts.appendChild(b);
        });
        qw.appendChild(opts);
        const live = el('div', 'qz-live');
        for (let i = 0; i < 4; i++) {
          const cnt_i = [...tq.answers.values()].filter(v => v === i).length;
          const lbar = el('div', 'qz-live-bar');
          const lfill = el('i');
          lfill.style.width = round.rightIds.length > 0 ? (cnt_i / round.rightIds.length * 100) + '%' : '0%';
          lbar.appendChild(el('span', 'qz-live-label', 'ABCD'[i]));
          lbar.appendChild(lfill);
          lbar.appendChild(el('span', 'qz-live-num', String(cnt_i)));
          live.appendChild(lbar);
        }
        qw.appendChild(live);
        body.appendChild(qw);
        tqWrap.appendChild(body);
        box.appendChild(tqWrap);
        box._tqUid = tq.uid;
        box._tqCnt = tq.answers.size;
      } else {
        // update live bars and counts
        const tqNow = round.teamQuiz;
        if (box._tqCnt !== tqNow.answers.size) {
          box._tqCnt = tqNow.answers.size;
          const hint = box.querySelector('.qz-hint');
          if (hint) hint.textContent = 'ตอบแล้ว ' + tqNow.answers.size + '/' + round.rightIds.length;
          const lBars = box.querySelectorAll('.qz-live-bar');
          lBars.forEach((lb, i) => {
            const cnt_i = [...tqNow.answers.values()].filter(v => v === i).length;
            const fillEl = lb.querySelector('i');
            const numEl = lb.querySelector('.qz-live-num');
            if (fillEl) fillEl.style.width = round.rightIds.length > 0 ? (cnt_i / round.rightIds.length * 100) + '%' : '0%';
            if (numEl) numEl.textContent = String(cnt_i);
          });
          const voted = tqNow.answers.get('you');
          const btns = box.querySelectorAll('.qz-opt');
          btns.forEach((b, i) => b.classList.toggle('voted', voted === i));
          const timeEl = box.querySelector('.mis-time b');
          if (timeEl) timeEl.textContent = Math.max(0, tqNow.deadline - round.clock).toFixed(1);
          const fillBar = box.querySelector('.mis-bar i');
          if (fillBar) fillBar.style.width = Math.max(0, Math.min(100, (Math.max(0, tqNow.deadline - round.clock) / BOSS_TUNE.missionLimit) * 100)) + '%';
        }
      }
    }
    return;  // skip normal mission refresh when team quiz is active
  }
  refreshBossMission(screen, round, youOnRight);
}

// Boss telegraph canvas removed

let bossKeyHandler = null;
export function unbindBoss() {
  if (bossKeyHandler) { window.removeEventListener('keydown', bossKeyHandler); bossKeyHandler = null; }
}
// คีย์บอร์ดโหมด Fight Boss: ฝั่งซ้าย Space = หลบ • ฝั่งขวา 1–4 = ตอบ Quiz / ลูกศร-WASD = กดลำดับ-เดินเก็บของ
export function bindBoss(root, round) {
  unbindBoss();
  if (!root || !round) return;
  bossKeyHandler = (e) => {
    if (round.state !== 'playing') return;
    const tag = (e.target && e.target.tagName) || '';
    const inInput = tag === 'INPUT' || tag === 'TEXTAREA';
    const k = e.key;
    const kl = k.toLowerCase();
    // ฝั่งซ้าย: Space / Enter = หลบ
    if (round.isLeft('you')) {
      // movement handled by App via WASD/arrows
      return;
    }
    const m = round.missionOf('you');
    if (!m) return;
    if (m.type === 'quiz') {
      let idx = -1;
      if (k >= '1' && k <= '4') idx = Number(k) - 1;
      else if (kl === 'a' || kl === 'b' || kl === 'c' || kl === 'd') idx = 'abcd'.indexOf(kl);
      if (idx >= 0) { e.preventDefault(); round.answerQuiz('you', idx); }
    } else if (m.type === 'sequence' || m.type === 'collect') {
      if (inInput) return;
      let dir = null;
      if (k === 'ArrowUp' || kl === 'w') dir = 'up';
      else if (k === 'ArrowDown' || kl === 's') dir = 'down';
      else if (k === 'ArrowLeft' || kl === 'a') dir = 'left';
      else if (k === 'ArrowRight' || kl === 'd') dir = 'right';
      if (!dir) return;
      e.preventDefault();
      if (m.type === 'sequence') round.pressSeq('you', dir);
      else round.moveCollect('you', dir === 'left' ? -1 : dir === 'right' ? 1 : 0, dir === 'up' ? -1 : dir === 'down' ? 1 : 0);
    }
  };
  window.addEventListener('keydown', bossKeyHandler);
}

function buildBossResults(root, round, me) {
  const results = round.results || [];
  const winner = round.winner || 'win';
  const res = el('div', 'results boss-results');
  res.appendChild(el('h3', 'res-title', winner === 'win' ? '🏆 ปราบบอสสำเร็จ!' : '💀 บอสเป็นฝ่ายชนะ!'));
  const summ = el('div', 'boss-res-sum');
  const b1 = el('div', 'res-stat ' + (winner === 'win' ? 'good' : 'bad'));
  b1.appendChild(el('span', 'res-stat-l', '👹 HP บอส'));
  b1.appendChild(el('b', null, Math.max(0, Math.round(round.bossHp || 0)) + ' / ' + round.bossHpMax));
  summ.appendChild(b1);
  const b2 = el('div', 'res-stat ' + (winner === 'win' ? 'good' : 'bad'));
  b2.appendChild(el('span', 'res-stat-l', '🛡️ HP กองกลาง'));
  b2.appendChild(el('b', null, Math.max(0, Math.round(round.leftHp || 0)) + ' / ' + round.leftHpMax));
  summ.appendChild(b2);
  res.appendChild(summ);
  const table = el('table', 'res-table');
  table.innerHTML = '<thead><tr><th></th><th>ผู้เล่น</th><th>ฝั่ง</th><th>สำเร็จ</th><th>พลาด</th><th>ดาเมจ</th><th>หลบ</th></tr></thead>';
  const tbody = el('tbody');
  results.forEach((r) => {
    const tr = el('tr', r.id === 'you' ? 'you-row' : r.isBot ? 'bot-row' : '');
    tr.appendChild(el('td', null, String(r.rank)));
    const who = el('td');
    who.appendChild(emojiImg(r.emoji, { color: r.faceTint || '#ffffff', size: 20 }));
    who.appendChild(el('span', null, ' ' + r.name + (winner === 'win' && r.rank === 1 ? ' 🏆' : '')));
    tr.appendChild(who);
    tr.appendChild(el('td', null, r.side === 'left' ? '🛡️ ซ้าย' : '⚔️ ขวา'));
    tr.appendChild(el('td', null, String(r.success)));
    tr.appendChild(el('td', null, String(r.fails)));
    tr.appendChild(el('td', 'score-num', String(r.dmg)));
    tr.appendChild(el('td', null, String(r.dodges)));
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  res.appendChild(table);
  const again = el('button', 'primary big', '🔁 เล่นอีกครั้ง (กลับลอบบี้)');
  again.dataset.again = '1';
  res.appendChild(again);
  root.appendChild(res);
}

export function refreshHUD(uiRoot, { round }) {
  if (!uiRoot || !uiRoot.firstChild) return;
  const screen = uiRoot.firstChild;
  if (!round || round.state !== 'playing') return;
  if (round.kind === 'boss') { refreshBossHUD(screen, round); return; }
  if (round.kind === 'attack') { refreshAttackHUD(screen, round); return; }
  if (screen._scores) {
    for (const [id, sc] of Object.entries(screen._scores)) {
      const st = round.stats[id];
      if (st) sc.textContent = String(st.score);
    }
  }
  const nw = screen._nw;
  if (nw && !screen.classList.contains('spectating')) {
    const word = round.currentWord('you');
    if (word) {
      const chars = nw.chars;
      const prog = round.charCount.you;
      if (chars && (nw.lastWord !== word || chars.childElementCount !== word.length)) {
        nw.lastWord = word;
        chars.replaceChildren();
        for (let i = 0; i < word.length; i++) {
          chars.appendChild(el('span', 'ch' + (i < prog ? ' done' : i === prog ? ' now' : ''), word[i]));
        }
      } else if (chars) {
        for (let i = 0; i < word.length; i++) {
          const cls = i < prog ? 'ch done' : i === prog ? 'ch now' : 'ch';
          if (chars.children[i] && chars.children[i].className !== cls) chars.children[i].className = cls;
        }
      }
      const nxt = round.stream[round.wordIdx.you + 1];
      const tagTxt = nxt ? ('ถัดไป: ' + nxt) : '';
      if (nw.next.textContent !== tagTxt) nw.next.textContent = tagTxt;
    }
    const pct = Math.max(0, round.timeLeft / round.duration);
    nw.fill.style.width = (pct * 100) + '%';
    nw.fill.classList.toggle('low', pct < 0.25);
    const t0 = Math.max(0, Math.ceil(round.timeLeft));
    nw.timer.textContent = (t0 < 10 ? '⏱ 0' : '⏱ ') + t0 + 's';
    nw.timer.classList.toggle('low', t0 <= 10);
    if (round.stats && round.stats.you) {
      const sc = String(round.stats.you.score);
      if (nw.scoreEl.textContent !== sc) nw.scoreEl.textContent = sc;
    }
  }
  // Combo badge (โหมดปกติ): อิงจาก _comboN ที่ bindTyping นับไว้
  if (screen._nw && screen._nw.comboEl) {
    const combo = typeof screen._comboN === 'number' ? screen._comboN : 0;
    updateComboBadge(screen, combo);
  }
}

function updateComboBadge(root, combo) {
  const el = root._nw && root._nw.comboEl;
  if (!el) return;
  const show = combo >= 2;
  el.classList.toggle('show', show);
  if (show) el.textContent = 'x' + combo + ' 🔥';
}
function popWordCard(root, gain) {
  const card = root._nw && root._nw.card;
  if (!card) return;
  card.classList.remove('pop');
  void card.offsetWidth;
  card.classList.add('pop');
  setTimeout(() => card.classList.remove('pop'), 420);
  // ตัวเลขคะแนนลอยขึ้น
  const f = el('span', 'nw-float', '+' + gain);
  card.appendChild(f);
  setTimeout(() => f.remove(), 850);
}

export function bindTyping(root, round, onSync = null) {
  const ui = root._typingUI;
  if (!ui) return;
  const input = ui.input;
  const isAttack = round.kind === 'attack';
  input.value = '';
  root._typed = 0;
  root._prev = '';
  const sync = () => { if (typeof onSync === 'function') onSync(); };
  root._resetTypingInput = () => { input.value = ''; root._typed = 0; root._prev = ''; };
  input.focus();

  const shakeInput = () => {
    input.classList.remove('shake');
    void input.offsetWidth;
    input.classList.add('shake');
  };
  const setInput = (val) => {
    if (input.value !== val) input.value = val;
    root._typed = val.length;
    root._prev = val;
    try {
      if (document.activeElement === input) {
        const n = input.value.length;
        input.setSelectionRange(n, n);
      }
    } catch {}
  };
  const warnThai = () => {
    ui.word.textContent = '⌨️ ใช้แป้นภาษาอังกฤษ (EN) เท่านั้น!';
    shakeInput();
    sfx.wrong();
    setInput('');
    sync();
  };

  input.addEventListener('input', () => {
    if (round.state !== 'playing') return;

    // ══ Attack: พิมพ์ตัวแรก = ล็อกคำนั้น (คำอื่นจาง/พิมพ์ไม่ได้) • ลบจนหมด = ปลดล็อก ══
    if (isAttack) {
      const you = round.players.find((p) => p.id === 'you');
      if (!you || !you.alive) { setInput(''); sync(); return; }
      const raw = input.value.replace(/[^a-zA-Z ]/g, '');
      const prev = root._prev || '';
      let cp = 0;
      while (cp < raw.length && cp < prev.length && raw[cp] === prev[cp]) cp++;

      // ไม่มีตัวอักษรใหม่ (ลบ/กดตัวที่ไม่รับ) — ถ้าลบจนหมดให้ปลดล็อกคำ
      if (cp >= raw.length) {
        setInput(raw);
        if (raw.length === 0 && round.currentTier('you')) round.unlock('you');
        sync();
        return;
      }
      // แทนที่ข้อความเดิมทั้งหมด → เริ่มจากสถานะว่าง (ปลดล็อกก่อน)
      if (cp === 0 && prev.length > 0 && round.currentTier('you')) round.unlock('you');

      let buf = raw.slice(0, cp);
      const added = raw.slice(cp);
      for (const chRaw of added) {
        const ch = chRaw.toLowerCase();
        if (!round.currentTier('you')) {
          // ยังไม่ล็อกคำ: ตัวอักษรนี้ต้องเป็นตัวแรกของคำใดคำหนึ่งใน 5 ตัวเลือก
          if (ch === ' ') continue;
          const hit = WORD_TIERS.find((t) => {
            if (round.isLocked && round.isLocked('you', t.id)) return false;
            const s = round.slotFor('you', t.id);
            return s && s.word && s.word[0].toLowerCase() === ch;
          });
          if (!hit || round.pickWord('you', hit.id) == null) { buf = ''; shakeInput(); sfx.wrong(); break; }
        }
        // เว้นวรรคที่ตำแหน่งไม่ตรง ข้ามไป (เช่น วางข้อความยาว)
        if (ch === ' ' && round.expectedChar('you') !== ' ') continue;
        const beforeWord = round.currentWord('you'), beforeProg = round.progress('you');
        round.typeChar('you', ch);
        sfx.typeChar();
        // ครบคำ → คำในช่องนั้นถูกสุ่มใหม่ + ปลดล็อกแล้ว → ล้างบัฟเฟอร์
        if (round.currentWord('you') !== beforeWord || round.progress('you') < beforeProg) { sfx.correct(); buf = ''; break; }
        buf += chRaw === ' ' ? ' ' : ch;
      }
      setInput(buf);
      sync();
      return;
    }

    // ══ โหมดปกติ ══ บัฟเฟอร์ = ตัวอักษรที่พิมพ์ถูกของ "คำปัจจุบัน" เท่านั้น — ครบคำล้างช่องทันที
    const v = input.value;
    const prev = root._prev || '';
    let cp = 0;
    while (cp < v.length && cp < prev.length && v[cp].toLowerCase() === prev[cp].toLowerCase()) cp++;
    // ส่วนที่ถูกลบ (ลากเลือกแล้วพิมพ์ทับ / ลบด้วยวิธีอื่นนอก keydown)
    if (cp < prev.length) {
      const removed = prev.length - cp;
      for (let i = 0; i < removed; i++) {
        if ((round.charCount.you || 0) > 0) round.backspace('you');
      }
      sfx.typeBack();
    }
    let buf = prev.slice(0, cp);
    const added = v.slice(cp);
    let thai = false;
    for (const chRaw of added) {
      if (chRaw === ' ') continue;
      if (!/[a-z]/i.test(chRaw)) { thai = true; break; }
      const ch = chRaw.toLowerCase();
      const beforeWord = round.currentWord('you');
      const ok = round.typeChar('you', ch);
      if (ok) {
        // ครบคำ → ล้างบัฟเฟอร์รอคำถัดไปทันที (ตัวอักษรที่เหลือในชุดเดียวกันจะเริ่มคำใหม่)
        if (round.currentWord('you') !== beforeWord) {
          sfx.correct(); buf = '';
          if (!isAttack) {
            root._comboN = (root._comboN || 0) + 1;
            updateComboBadge(root, root._comboN);
            popWordCard(root, beforeWord.length + 1);
          }
        }
        else { sfx.typeChar(); buf += ch; }
      } else {
        // ตัวอักษรผิด: ไม่เก็บลงช่อง (เกมไม่นับความคืบหน้า) + สั่นเตือน + ขอบแดงชั่วคราว + คอมโบแตก
        shakeInput();
        input.classList.add('err');
        clearTimeout(input._errT);
        input._errT = setTimeout(() => input.classList.remove('err'), 420);
        if (!isAttack) { root._comboN = 0; updateComboBadge(root, 0); }
        sfx.wrong();
      }
    }
    if (thai) { warnThai(); return; }
    setInput(buf);
    sync();
  });

  input.addEventListener('keydown', (e) => {
    if (round.state !== 'playing') return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (!isAttack) {
        if ((root._prev || '').length > 0) {
          const next = root._prev.slice(0, -1);
          round.backspace('you');
          sfx.typeBack();
          setInput(next);
          sync();
        }
      } else if (input.value.length) {
        // attack: ลบข้อความในช่องทีละตัว; ลบจนหมด = ปลดล็อกคำ (ความคืบหน้าของคำนั้นรีเซ็ต)
        const next = input.value.slice(0, -1);
        setInput(next);
        if (next.length === 0 && round.currentTier('you')) round.unlock('you');
        sync();
      }
      return;
    }
    if (e.key === ' ') {
      const expectSpace = isAttack && round.expectedChar && round.expectedChar('you') === ' ';
      if (!expectSpace) e.preventDefault();
    }
  });
}

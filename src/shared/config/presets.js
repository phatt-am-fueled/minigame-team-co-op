// ── แม่แบบ/ตัวเลือก/บอท/คลังคำ ──
import { FACE_EMOJI } from '../game/emoji-svg.js';
import { SKIN_PATTERNS } from '../game/skinPatterns.js';

export const PRESETS = {
  player: { name: 'Player', emoji: '😀', color: '#3b82f6', pattern: 'solid' },
  sunny:  { name: 'Sunny',  emoji: '😎', color: '#ef4444', pattern: 'stripe' },
  mika:   { name: 'Mika',   emoji: '🤪', color: '#22c55e', pattern: 'dot' },
  boss:   { name: 'Boss',   emoji: '🤩', color: '#a855f7', pattern: 'star' },
};

// หน้าอีโมจิ = หน้าคนเท่านั้น (24 แบบ — user: ห้ามสัตว์/สิ่งของ)
export const EMOJI_CHOICES = FACE_EMOJI;

export const COLOR_CHOICES = [
  '#3b82f6', '#ef4444', '#22c55e', '#a855f7', '#f97316', '#06b6d4',
  '#f43f5e', '#84cc16', '#6366f1', '#f59e0b', '#ec4899', '#14b8a6',
];

// 12 สี (แถวละ 6 เท่ากับสีลำตัว) — สีขอบหน้าจอ/เส้นหน้า
export const FACE_TINTS = [
  '#ffffff', '#1f2933', '#3b82f6', '#22c55e', '#ef4444', '#fbbf24',
  '#e879f9', '#67e8f9', '#f97316', '#a3e635', '#a855f7', '#f472b6',
];

// ลายผิว 26 แบบ (สร้าง texture procedural ใน src/shared/game/skinPatterns.js)
export const PATTERNS = SKIN_PATTERNS;

export const RANDOM_NAMES = ['Noob', 'Chaos', 'Pom', 'Kid', 'Jub', 'Bibi', 'Mona', 'Tao'];

// ── โหมดเกม: "พิมพ์เร็ว" แยกเป็น 3 รูปแบบด้านใน ──
//   normal = ต่างคนต่างพิมพ์ 1 นาที | attack = ทุกคนสู้กันเอง (HP = เวลา) | team = แดง vs น้ำเงิน
// โหมดหลัก 2 โหมด: "พิมพ์เร็ว" (มีโหมดย่อย ปกติ / Deadmatch / Team Fight) และ "Fight Boss" (โหมดแยก)
export const TOP_MODES = [
  { id: 'typing', name: 'พิมพ์เร็ว', icon: 'Aa',
    desc: 'พิมพ์คำภาษาอังกฤษให้ไวและถูกต้อง ครบคำได้คะแนน — มีโหมดย่อย 3 แบบ: ปกติ / Deadmatch / Team Fight' },
  { id: 'boss', name: 'Fight Boss', icon: '👹',
    desc: 'โหมดแยกต่างหากจากพิมพ์เร็ว — แบ่ง 2 ฝั่งหน้าจอ: ซ้ายคอยหลบการโจมตีของบอส ขวาทำภารกิจลด HP บอส' },
];

// โหมดย่อย/โหมดเกม (id + variant เดิมใช้ต่อในเกม/server — เปลี่ยนแค่ชื่อที่แสดงและ group)
export const MODES = [
  { id: 'normal', group: 'typing', name: 'ปกติ', icon: 'Aa', color: '#1368ce', durSec: 60,
    desc: 'ต่างคนต่างพิมพ์คำให้ครบภายใน 1 นาที ใครคะแนนสูงสุดชนะ',
    rules: ['พิมพ์คำให้ตรงกับคำที่โชว์', 'ครบคำ = คะแนน (คำยาวแต้มมาก)', 'ครบ 1 นาที ใครคะแนนสูงสุดชนะ'],
    variant: 'normal', teams: false },
  { id: 'attack', group: 'typing', name: 'Deadmatch', icon: '⚔️', color: '#ef4444', durSec: 180,
    desc: 'เดธแมตช์ทุกคนสู้กันเอง — HP = เวลา (ลดตลอดเวลา) คนสุดท้ายที่เหลือรอดชนะ!',
    rules: ['พิมพ์ตัวแรกของคำเพื่อเลือกระดับ 1–5', 'ง่าย = ไม่เกิดอะไร (6 วิ ไม่ทัน -15, ผิด -3)', 'ปานกลาง = ฟื้น HP +5', 'ยาก = โจมตีศัตรูสุ่ม 1 คน -18', 'ยากมาก = 2 คำ • 4 วิ ไม่ทัน -15 + ล็อก 4–5', 'ยากสุด = ประโยค • 4 วิ ไม่ทัน -20 + ล็อก 4–5'],
    variant: 'attack', teams: false },
  { id: 'team', group: 'typing', name: 'Team Fight', icon: '🤝', color: '#7c3aed', durSec: 180,
    desc: '🔴 แดง vs 🔵 น้ำเงิน — ทีมไหนรอดหรือ HP เหลือมากกว่าชนะ!',
    rules: ['พิมพ์คำ 5 ระดับเหมือนกันทั้งสองทีม', 'เป้าโจมตี = ทีมตรงข้าม', 'ระดับ 4–5 มีเวลา 4 วินาที (ไม่ทันเสีย HP + ล็อก)', 'เลือกกติกา: เวลารวม หรือ HP = เวลา', 'จัดทีม/สลับทีมได้ที่โฮสต์'],
    variant: 'team', teams: true, teamNames: ['🔴 ทีมแดง', '🔵 ทีมน้ำเงิน'], teamColors: ['#ef4444', '#3b82f6'] },
  { id: 'boss', group: 'boss', name: 'Fight Boss', icon: '👹', color: '#b91c1c', durSec: 0,
    desc: 'แบ่ง 2 ฝั่งหน้าจอ: ซ้ายคอยหลบการโจมตีของบอส ขวาทำภารกิจลด HP บอส',
    rules: ['ซ้าย = หลบการโจมตี • คนเยอะ HP กลางยิ่งเยอะ', 'ขวา = ทำภารกิจ 10 วิ ลด HP บอส (ทำเร็ว = ดาเมจแรง)', 'ทำผิด/หมดเวลา = รอภารกิจใหม่ 10 วิ', 'ภารกิจ: พิมพ์เร็ว • Quiz • เดินเก็บของ • คิดเลข • กดปุ่ม', 'บอสตาย = ชนะ • HP กลางหมด = บอสชนะ', 'โฮสต์ตั้ง HP บอส + จัดฝั่งได้ที่ CUSTOM'],
    variant: 'boss', teams: true, teamNames: ['🛡️ ฝั่งซ้าย', '⚔️ ฝั่งขวา'], teamColors: ['#3b82f6', '#ef4444'] },
];

// helper: โหมดหลักของโหมดนั้น + ชื่อที่แสดงรวม ("พิมพ์เร็ว · ปกติ" / "Fight Boss")
export function topModeOf(mode) {
  return TOP_MODES.find((t) => t.id === (mode && mode.group ? mode.group : 'typing')) || TOP_MODES[0];
}
export function modeLabel(mode) {
  if (!mode) return '';
  const top = topModeOf(mode);
  return top.id === 'boss' ? (mode.name || top.name) : top.name + ' · ' + (mode.name || '');
}

// ตัวเลือก HP บอส (โฮสต์เลือกได้ในโหมด Fight Boss)
export const BOSS_HP_CHOICES = [400, 600, 800, 1200, 1600];

export const DEFAULT_SETTINGS = {
  modeId: 'normal',     // normal | attack | team | boss
  teamRule: 'time',     // team: 'time' (เวลารวม สุดท้ายดู HP รวม) | 'hp' (HP = เวลา, เหลือรอดทีมสุดท้าย)
  duration: 180,        // วินาที (team ปกติ 3 นาที; attack/team-hp = ค่าเริ่มต้นของ HP = เวลา)
  bossHp: 800,          // Fight Boss: HP บอส (โฮสต์เลือกได้จาก BOSS_HP_CHOICES)
};

// ชนิดคำ 5 ระดับ (ใช้ใน Attack / Team Attack)
export const WORD_TIERS = [
  { id: 'easy',   key: '1', name: 'ง่าย',     icon: '🛡️', color: '#22c55e', len: '3–4 ตัวอักษร', short: 'ไม่ทำอะไร', desc: 'ไม่เกิดอะไร • ไม่ทัน -15 • พิมพ์ผิด -3', hpOnMiss: -15, hpOnWrong: -3, deadlineSec: 6, target: 'self', dmg: 0 },
  { id: 'medium', key: '2', name: 'ปานกลาง', icon: '💚', color: '#3b82f6', len: '5–6 ตัวอักษร', short: 'ฟื้น HP +5', desc: 'ฟื้นฟู HP +5', hpOnMiss: 0, hpOnWrong: 0, target: 'self', dmg: 0, heal: 5 },
  { id: 'hard',   key: '3', name: 'ยาก',     icon: '🎯', color: '#f97316', len: '7–8 ตัวอักษร', short: 'สุ่ม 1 คน -18', desc: 'โจมตีศัตรูสุ่ม 1 คน -18', hpOnMiss: 0, hpOnWrong: 0, target: 'random', dmg: 18 },
  { id: 'elite',  key: '4', name: 'ยากมาก',  icon: '💢', color: '#ef4444', len: '2 คำ', short: 'คนข้างเคียง -20', desc: 'โจมตีศัตรูคนข้างเคียง (บน/ล่าง) -20 • 4 วิ ไม่ทัน -15 + ล็อก 4–5', hpOnMiss: -15, hpOnWrong: 0, deadlineSec: 4, lockOnMiss: true, target: 'adjacent', dmg: 20 },
  { id: 'boss',   key: '5', name: 'ยากสุด',  icon: '💥', color: '#a855f7', len: 'ประโยค', short: 'AoE ทั้งทีม -14', desc: 'โจมตีศัตรูทุกคน (AoE) -14 • 4 วิ ไม่ทัน -20 + ล็อก 4–5', hpOnMiss: -20, hpOnWrong: 0, deadlineSec: 4, lockOnMiss: true, target: 'all', dmg: 14 },
];

// ── คลังคำ 5 ระดับ แบ่งตามความยาว: ง่ายสุด = คำเดียวสั้น ๆ → ยากสุด = ประโยคเต็ม ──
export const WORDS_BY_TIER = {
  easy: [
    'cat', 'dog', 'sun', 'run', 'fun', 'big', 'red', 'top', 'box', 'cup',
    'pen', 'hat', 'map', 'bus', 'egg', 'ice', 'jam', 'key', 'leg', 'net',
    'owl', 'pig', 'sea', 'toy', 'win', 'yes', 'zoo', 'bird', 'cake', 'fish',
    'frog', 'milk', 'moon', 'star', 'tree', 'blue', 'book', 'door', 'duck', 'fire',
    'gold', 'hand', 'jump', 'king', 'lake', 'lion', 'love', 'nice', 'rain', 'ship',
    'song', 'wind', 'wood', 'ball', 'bell', 'card', 'city', 'farm', 'fast', 'game',
    'girl', 'good', 'help', 'home', 'hope', 'kind', 'kite', 'lamp', 'leaf', 'line',
    'long', 'mile', 'name', 'open', 'park', 'play', 'road', 'rock', 'rose', 'safe',
    'sail', 'salt', 'sand', 'shop', 'slow', 'snow', 'soft', 'soup', 'team', 'tent',
    'time', 'town', 'wall', 'warm', 'wave', 'wild', 'wolf', 'word', 'work',
  ],
  medium: [
    'apple', 'bread', 'chair', 'dance', 'dream', 'earth', 'field', 'flame', 'floor', 'fruit',
    'glass', 'grape', 'green', 'happy', 'heart', 'honey', 'house', 'juice', 'lemon', 'light',
    'magic', 'mango', 'money', 'month', 'mouse', 'music', 'night', 'ocean', 'onion', 'paper',
    'party', 'peace', 'peach', 'phone', 'piano', 'pilot', 'pizza', 'plant', 'plate', 'queen',
    'quick', 'quiet', 'radio', 'river', 'robot', 'round', 'salad', 'sheep', 'shelf', 'shell',
    'shine', 'shirt', 'shoes', 'short', 'sight', 'skill', 'sleep', 'small', 'smart', 'smile',
    'snake', 'sound', 'space', 'speak', 'speed', 'sport', 'stand', 'start', 'steam', 'steel',
    'stick', 'stone', 'storm', 'story', 'study', 'sugar', 'sunny', 'super', 'sweet', 'table',
    'taste', 'teach', 'thank', 'think', 'three', 'tiger', 'tired', 'today', 'tooth', 'tower',
    'track', 'train', 'treat', 'truck', 'trust', 'truth', 'uncle', 'under', 'value', 'video',
    'visit', 'voice', 'water', 'wheel', 'where', 'which', 'white', 'whole', 'woman', 'worry',
    'worth', 'write', 'wrong', 'young', 'youth', 'school', 'orange', 'banana', 'garden', 'pencil',
    'window', 'dinner', 'winter', 'summer', 'spring', 'temple', 'cookie', 'monkey', 'bridge', 'castle',
    'wizard', 'ticket', 'cloudy', 'bright', 'gentle', 'yellow', 'silent', 'smooth', 'island', 'planet',
    'rocket', 'flower', 'forest', 'animal', 'bottle', 'circle', 'dragon', 'market', 'family', 'letter',
    'number', 'people', 'mother', 'father', 'sister', 'purple', 'silver', 'butter', 'candle', 'camera',
    'carpet', 'cheese', 'cherry', 'church', 'coffee', 'corner', 'cotton', 'cousin', 'danger', 'dollar',
    'donkey', 'drawer', 'driver', 'engine', 'fabric', 'falcon', 'famous', 'farmer', 'finger', 'folder',
    'follow', 'friend', 'future', 'galaxy', 'garlic', 'gather', 'ginger', 'guitar', 'hammer', 'handle',
    'harbor', 'health', 'helmet', 'hidden', 'honest', 'horror', 'hunter', 'jungle', 'kitten', 'ladder',
    'laptop', 'launch', 'leader', 'legend', 'listen', 'little', 'lizard', 'lonely', 'magnet', 'manner',
    'marble', 'margin', 'master', 'meadow', 'melody', 'memory', 'mental', 'method', 'middle', 'mirror',
    'modern', 'museum', 'narrow', 'nation', 'native', 'nature', 'needle', 'nephew', 'nobody', 'noodle',
    'normal', 'notice', 'object', 'office', 'online', 'option', 'origin', 'output', 'oxygen', 'oyster',
    'palace', 'parent', 'parrot', 'peanut', 'pebble', 'pepper', 'period', 'person', 'pickle', 'picnic',
    'pigeon', 'pillow', 'pirate', 'player', 'plenty', 'pocket', 'poetry', 'poison', 'police', 'policy',
    'polish', 'potato', 'powder', 'prefer', 'pretty', 'prince', 'prison', 'profit', 'proper', 'public',
    'puddle', 'puppet', 'pursue', 'puzzle', 'rabbit', 'racket', 'random', 'rather', 'reason', 'recipe',
    'record', 'reduce', 'reform', 'refuse', 'regard', 'regret', 'reject', 'relate', 'relief', 'remain',
    'remind', 'remote', 'remove', 'render', 'rental', 'repair', 'repeat', 'report', 'rescue', 'resort',
    'result', 'retail', 'retain', 'retire', 'return', 'reveal', 'review', 'revolt', 'reward', 'rhythm',
    'ribbon', 'riddle', 'ripple', 'ritual', 'robust', 'rodent', 'roller', 'rubber', 'rugged', 'rumble',
    'runner', 'rustic', 'saddle', 'sailor', 'salary', 'salmon', 'sample', 'sandal', 'saving', 'scarce',
    'scheme', 'screen', 'script', 'season', 'second', 'secret', 'sector', 'secure', 'select', 'senior',
    'sensor', 'server', 'settle', 'shadow', 'shield', 'shiver', 'should', 'shrimp', 'signal', 'singer',
    'single', 'sketch', 'slider', 'slogan', 'soccer', 'social', 'socket', 'sodium', 'sonnet', 'sorrow',
    'source', 'speech', 'sphere', 'spider', 'spirit', 'sponge', 'spouse', 'sprint', 'square', 'squash',
    'stable', 'staple', 'statue', 'status', 'steady', 'stereo', 'sticky', 'stolen', 'stormy', 'strain',
    'strand', 'stream', 'street', 'stress', 'strict', 'strike', 'string', 'stroll', 'strong', 'studio',
    'sturdy', 'submit', 'subtle', 'sudden', 'suffer', 'summit', 'sunset', 'supper', 'supply', 'surely',
    'switch', 'symbol', 'system', 'tablet', 'tackle', 'tailor', 'talent', 'target', 'tattoo', 'teapot',
    'tender', 'tennis', 'thanks', 'thirst', 'thrill', 'throat', 'timber', 'tissue', 'toffee', 'toilet',
    'tomato', 'tongue', 'toward',
  ],
  hard: [
    'airport', 'amazing', 'ancient', 'another', 'attempt', 'balance', 'balcony', 'baseball', 'battery', 'because',
    'bedroom', 'believe', 'benefit', 'bicycle', 'billion', 'blanket', 'blossom', 'brother', 'cabinet', 'captain',
    'careful', 'central', 'century', 'certain', 'channel', 'chapter', 'charity', 'chicken', 'climate', 'collect',
    'college', 'comfort', 'command', 'company', 'compare', 'compete', 'complex', 'concert', 'connect', 'contain',
    'content', 'contest', 'context', 'control', 'convert', 'correct', 'counter', 'country', 'courage', 'culture',
    'curious', 'current', 'curtain', 'customer', 'daughter', 'declare', 'delight', 'deliver', 'dentist', 'deposit',
    'deserve', 'destroy', 'develop', 'digital', 'discuss', 'disease', 'dismiss', 'display', 'distance', 'district',
    'dolphin', 'domestic', 'download', 'drawing', 'dynamic', 'eastern', 'economy', 'edition', 'educate', 'element',
    'elevator', 'emotion', 'empower', 'endless', 'english', 'enhance', 'evening', 'exactly', 'example', 'excited',
    'exclude', 'exhibit', 'explain', 'explore', 'express', 'extreme', 'factory', 'fantasy', 'fashion', 'feature',
    'fifteen', 'finally', 'finance', 'finding', 'fishing', 'fitness', 'foreign', 'forever', 'formula', 'fortune',
    'forward', 'freedom', 'further', 'gallery', 'general', 'genuine', 'gesture', 'glacier', 'glimpse', 'forgive',
    'graceful', 'graphic', 'gravity', 'greater', 'grocery', 'harmony', 'harvest', 'healthy', 'history', 'holiday',
    'horizon', 'however', 'hundred', 'imagine', 'improve', 'include', 'indicate', 'industry', 'initial', 'inquiry',
    'insight', 'inspect', 'inspire', 'install', 'instant', 'instead', 'involve', 'journey', 'justice', 'kingdom',
    'kitchen', 'landing', 'largely', 'leading', 'leather', 'lecture', 'leisure', 'library', 'license', 'limited',
    'machine', 'manager', 'massive', 'maximum', 'measure', 'medical', 'mention', 'message', 'million', 'mineral',
    'minimum', 'mission', 'mixture', 'monster', 'morning', 'musical', 'mystery', 'natural', 'neither', 'nervous',
    'nothing', 'obvious', 'offense', 'officer', 'operate', 'opinion', 'organic', 'outcome', 'outside', 'pancake',
    'parking', 'partner', 'passage', 'passion', 'patient', 'pattern', 'perfect', 'perform', 'perhaps', 'picture',
    'pioneer', 'plastic', 'plateau', 'popular', 'portion', 'poverty', 'precise', 'predict', 'premium', 'prepare',
    'present', 'prevent', 'privacy', 'private', 'problem', 'produce', 'product', 'project', 'promise', 'protect',
    'protein', 'provide', 'publish', 'pumpkin', 'purpose', 'qualify', 'quickly', 'rainbow', 'reading', 'reality',
    'realize', 'receipt', 'receive', 'recover', 'regular', 'related', 'release', 'require', 'respond', 'restore',
    'routine', 'sailing', 'satisfy', 'science', 'section', 'segment', 'serious', 'service', 'session', 'setting',
    'several', 'shallow', 'silence', 'similar', 'singing', 'sixteen', 'skating', 'society', 'soldier', 'speaker',
    'special', 'sponsor', 'stadium', 'station', 'stomach', 'storage', 'strange', 'stretch', 'student', 'subject',
    'success', 'suggest', 'summary', 'support', 'suppose', 'supreme', 'surface', 'surgery', 'surplus', 'sweater',
    'teacher', 'teenage', 'tension', 'thought', 'through', 'thunder', 'tornado', 'traffic', 'tragedy', 'trainer',
    'trouble', 'tuition', 'typical', 'uniform', 'unknown', 'unusual', 'upgrade', 'utility', 'vaccine', 'various',
    'vehicle', 'version', 'veteran', 'village', 'vintage', 'visitor', 'vitamin', 'waiting', 'weather', 'website',
    'wedding', 'weekend', 'welcome', 'welfare', 'western', 'whereas', 'whisper', 'willing', 'winning', 'witness',
    'working', 'writing', 'written', 'younger',
  ],
  elite: [
    'fresh water', 'open window', 'happy family', 'green garden', 'golden sunrise', 'quiet morning', 'blue ocean', 'warm sunshine',
    'soft blanket', 'bright future', 'tall mountain', 'long journey', 'sweet honey', 'clean kitchen', 'small village', 'busy market',
    'brave soldier', 'clever student', 'gentle breeze', 'silent night', 'silver moon', 'purple flower', 'yellow lemon', 'orange juice',
    'paper plane', 'pencil case', 'school bag', 'coffee shop', 'summer holiday', 'winter morning', 'autumn leaves', 'spring season',
    'river bank', 'deep valley', 'high tower', 'ancient castle', 'secret garden', 'magic mirror', 'lucky number', 'perfect score',
    'friendly neighbor', 'careful driver', 'healthy breakfast', 'delicious dinner', 'favorite movie', 'exciting game', 'simple answer', 'correct spelling',
    'careless mistake', 'useful advice', 'strong coffee', 'fresh bread', 'sweet mango', 'cold shower', 'hot chocolate', 'green apple',
    'small island', 'long bridge', 'fast train', 'night market', 'city library', 'music lesson', 'guitar string', 'piano player',
    'happy ending', 'great idea', 'loud music', 'bright light', 'heavy rain', 'light wind', 'white cloud', 'dark forest',
    'empty room', 'crowded street', 'famous singer', 'young doctor', 'kind teacher', 'best friend', 'first prize', 'morning walk',
    'evening news', 'weekend trip', 'birthday party', 'picnic basket', 'water bottle', 'plastic bag', 'shopping list', 'phone number',
    'email address', 'secret code', 'safe journey', 'good morning', 'free time', 'hard work', 'team spirit', 'daily routine',
    'favorite song', 'funny story', 'tall building', 'quiet corner', 'sweet dream', 'golden medal', 'silver ring', 'modern art',
    'local market', 'public park', 'busy street', 'small garden', 'fresh salad', 'spicy soup', 'sweet orange', 'cold water',
    'warm jacket', 'new shoes', 'blue jeans', 'red scarf', 'black umbrella', 'white shirt', 'strong wind', 'bright moon',
  ],
  boss: [
    'the cat is on the mat', 'i like to play with my friends', 'we are going to the beach today', 'the quick brown fox jumps high', 'practice makes perfect every day', 'never give up on your big dreams', 'a cup of tea makes me happy', 'let us dance under the bright stars', 'the sun rises in the east', 'please bring your umbrella today',
    'two little birds are singing a song', 'my dog loves to chase the red ball', 'we won the game and had fun', 'do not forget to drink water', 'the library is quiet and full of books', 'i want to learn to play guitar', 'the train leaves at nine o clock', 'cookies are baking in the hot oven', 'the rainbow appears after the rain', 'keep calm and carry on with your work',
    'every morning i walk to the park', 'teamwork makes the dream work', 'reading books opens the door to knowledge', 'the little boat sailed across the sea', 'we planted flowers in the sunny garden', 'time flies when you are having fun', 'a friend in need is a friend indeed', 'look before you leap into the pool', 'the stars are shining in the night sky', 'my mom bakes the best apple pie',
    'we saw a dolphin jump in the sea', 'the teacher gave us fun homework', 'i always brush my teeth before bed', 'the red bus stops right over there', 'he plays the piano very well', 'she draws a big yellow sun', 'the ocean waves are soft and cool', 'birds fly south when winter comes', 'we share our snacks at lunch', 'happy children love to sing and dance',
    'the rocket flies high into space', 'blue whales sing songs in the deep sea', 'laugh out loud and stay healthy', 'always believe in your own magic',
  ],
};

export const ROUND = { sec: 60 };

export const WORDS = [
  'the','and','for','are','but','not','you','all','can','had','her','was','one','our',
  'time','work','word','play','game','team','fast','type','hand','love','life','food','city','song',
  'house','water','light','sound','world','happy','lucky','music','pizza','apple','grape','mango','tiger','river',
  'school','friend','orange','purple','silver','window','market','animal','banana','bottle','circle','dragon',
  'ocean','planet','rocket','flower','forest','garden','dinner','travel','winter','summer','spring','temple',
  'morning','number','letter','answer','people','family','island','cookie','monkey','pencil','bridge','castle',
  'wizard','ticket','cloudy','bright','gentle','yellow','silent','strong','smooth',
  'weather','chicken','welcome','between','country','picture','station','holiday','kitchen','million',
  'honest','brave','clever','modern','recent','simple','hungry','sleepy','chunky',
  'bicycle','student','monster','because','courage','freedom','dolphin','fashion','gallery','history',
  'january','giraffe','jumping','keyboard','lighter','machine','nervous','octopus','package','quarter',
  'republic','sandwich','tomorrow','umbrella','vacation','elephant','birthday','champion',
  'adventure','beautiful','challenge','different','difficult','education','happiness','important',
  'knowledge','landscape','moonlight','necessary','operation','perfection','question','remarkable',
  'spectacular','technology','university','wonderful','vocabulary','experience',
  'communication','extraordinary','imagination','kindergarten','organization','underestimate','unbelievable',
];
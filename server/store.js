// 本地数据层：data/state.json，结构按多用户预留（users.<userId>）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'state.json');

// 表达本 SRS 间隔（天）：stage -> 下次复习间隔
const INTERVALS = [0, 1, 3, 7, 14, 30];
// 单词本记忆曲线间隔（天）：stage 1..8
export const WORD_INTERVALS = [0, 1, 2, 4, 7, 15, 30, 60, 120];

export function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + dd;
}

export function addDays(dateStr, n) {
  const parts = dateStr.split('-').map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() + n);
  return todayStr(dt);
}

export function defaultState() {
  return {
    version: 2,
    createdAt: new Date().toISOString(),
    cefr: { level: null, score: 0, history: [] },
    skills: { accuracy: 0, range: 0, tone: 0, vocab: 0, samples: 0 },
    errorTags: {},
    days: {},
    expressions: [],
    reviews: [],
    placement: { done: false, level: null, score: 0, correct: 0, total: 0, takenAt: null },
    words: [],
    wordReviews: [],
    wordDaily: { date: '', count: 0 },
    activeScenario: 'vegas',
    customScenarios: [],
  };
}

// 兼容旧数据：补齐后面新增的字段
export function normalizeState(raw) {
  const st = raw && typeof raw === 'object' ? raw : {};
  if (typeof st.version !== 'number') st.version = 1;
  if (!st.createdAt) st.createdAt = new Date().toISOString();
  if (!st.cefr || typeof st.cefr !== 'object') st.cefr = { level: null, score: 0, history: [] };
  if (!Array.isArray(st.cefr.history)) st.cefr.history = [];
  if (!st.skills || typeof st.skills !== 'object') st.skills = { accuracy: 0, range: 0, tone: 0, vocab: 0, samples: 0 };
  for (const k of ['accuracy', 'range', 'tone', 'vocab', 'samples']) {
    if (typeof st.skills[k] !== 'number') st.skills[k] = 0;
  }
  if (!st.errorTags || typeof st.errorTags !== 'object' || Array.isArray(st.errorTags)) st.errorTags = {};
  if (!st.days || typeof st.days !== 'object' || Array.isArray(st.days)) st.days = {};
  if (!Array.isArray(st.expressions)) st.expressions = [];
  if (!Array.isArray(st.reviews)) st.reviews = [];
  if (!st.placement || typeof st.placement !== 'object') {
    st.placement = { done: false, level: null, score: 0, correct: 0, total: 0, takenAt: null };
  }
  if (!Array.isArray(st.words)) st.words = [];
  if (!Array.isArray(st.wordReviews)) st.wordReviews = [];
  if (!st.wordDaily || typeof st.wordDaily !== 'object') st.wordDaily = { date: '', count: 0 };

  // ---- 多场景迁移（v1 单场景 vegas -> v2 场景前缀键） ----
  // 旧进度键 "1" -> "vegas:1"；新键统一为 "<scenarioId>:<dayId>"
  const migratedDays = {};
  for (const [k, v] of Object.entries(st.days)) {
    const key = String(k).includes(':') ? String(k) : 'vegas:' + k;
    if (!(key in migratedDays)) migratedDays[key] = v;
  }
  st.days = migratedDays;

  // 旧表达 id "d1-2" -> "vegas:d1-2"，并补齐 scenarioId
  st.expressions = st.expressions
    .filter((e) => e && typeof e === 'object')
    .map((e) => {
      const scenarioId = typeof e.scenarioId === 'string' && e.scenarioId ? e.scenarioId : 'vegas';
      let id = String(e.id || '');
      if (!id.includes(':')) id = scenarioId + ':' + id;
      return { ...e, id, scenarioId };
    });

  if (typeof st.activeScenario !== 'string' || !st.activeScenario.trim()) st.activeScenario = 'vegas';
  if (!Array.isArray(st.customScenarios)) st.customScenarios = [];
  st.customScenarios = st.customScenarios.filter(
    (s) => s && typeof s === 'object' && typeof s.id === 'string' && typeof s.title === 'string' && Array.isArray(s.days) && s.days.length
  );
  if (typeof st.version !== 'number' || st.version < 2) st.version = 2;
  return st;
}

function loadAll() {
  try {
    const parsed = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (parsed && parsed.users) return parsed;
  } catch (e) { /* first run */ }
  return { version: 1, users: { local: defaultState() } };
}

function saveAll(all) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(all, null, 2));
}

export function getState(userId = 'local') {
  const all = loadAll();
  if (!all.users[userId]) {
    all.users[userId] = defaultState();
    saveAll(all);
  }
  return normalizeState(all.users[userId]);
}

export function setState(state, userId = 'local') {
  const all = loadAll();
  all.users[userId] = normalizeState(state);
  saveAll(all);
  return all.users[userId];
}

export function resetState(userId = 'local') {
  const all = loadAll();
  all.users[userId] = defaultState();
  saveAll(all);
  return all.users[userId];
}

export function dueExpressions(state, onDate = todayStr()) {
  return state.expressions
    .filter((e) => e.due <= onDate)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}

export function vocabScore(state) {
  const list = state.expressions || [];
  if (!list.length) return 0;
  let sum = 0;
  for (const e of list) {
    if (e.stage >= 3) sum += 1;
    else if (e.stage === 2) sum += 0.6;
    else sum += 0.3;
  }
  return Math.round((sum / list.length) * 100);
}

export function applyReview(state, results) {
  const today = todayStr();
  let correct = 0;
  for (const r of results) {
    const ex = state.expressions.find((e) => e.id === r.id);
    if (!ex) continue;
    if (r.correct) {
      ex.stage = Math.min(5, (ex.stage || 1) + 1);
      correct += 1;
    } else {
      ex.stage = 1;
      ex.misses = (ex.misses || 0) + 1;
    }
    ex.due = addDays(today, INTERVALS[Math.min(ex.stage, INTERVALS.length - 1)]);
    ex.lastReviewedAt = new Date().toISOString();
  }
  state.reviews.push({ date: today, total: results.length, correct });
  state.reviews = state.reviews.slice(-60);
  state.skills.vocab = vocabScore(state);
  return state;
}

// ---------- 单词本 SRS（记忆曲线） ----------

export function dueWords(state, onDate = todayStr()) {
  return (state.words || [])
    .filter((w) => w && w.due <= onDate)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
}

export function applyWordReview(state, results) {
  const today = todayStr();
  let correct = 0;
  let total = 0;
  for (const r of results || []) {
    const w = (state.words || []).find((x) => x.id === r.id);
    if (!w) continue;
    total += 1;
    if (r.correct) {
      w.stage = Math.min(8, (w.stage || 1) + 1);
      correct += 1;
    } else {
      w.stage = 1;
      w.lapses = (w.lapses || 0) + 1;
    }
    w.due = addDays(today, WORD_INTERVALS[Math.min(w.stage, 8)]);
    w.lastReviewedAt = new Date().toISOString();
  }
  if (total) {
    state.wordReviews = (Array.isArray(state.wordReviews) ? state.wordReviews : []).slice(-59);
    state.wordReviews.push({ date: today, total, correct });
  }
  return state;
}

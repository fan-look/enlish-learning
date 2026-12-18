// 本地数据层：data/state.json，结构按多用户预留（users.<userId>）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'state.json');

// SRS 间隔（天）：stage -> 下次复习间隔
const INTERVALS = [0, 1, 3, 7, 14, 30];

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
    version: 1,
    createdAt: new Date().toISOString(),
    cefr: { level: null, score: 0, history: [] },
    skills: { accuracy: 0, range: 0, tone: 0, vocab: 0, samples: 0 },
    errorTags: {},
    days: {},
    expressions: [],
    reviews: [],
  };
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
  return all.users[userId];
}

export function setState(state, userId = 'local') {
  const all = loadAll();
  all.users[userId] = state;
  saveAll(all);
  return state;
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

// 轻量账号体系：用户名 + 密码（scrypt 加盐哈希）、会话 token、项目 key（pk_...）。
// 数据存 data/accounts.json（已 gitignore）；登录后学习数据仍写入 data/state.json 的 users.<账号 id>。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const FILE = path.join(DATA_DIR, 'accounts.json');
const SESSION_DAYS = 30;

function load() {
  try {
    const p = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (p && typeof p === 'object') {
      return {
        version: 1,
        users: p.users && typeof p.users === 'object' ? p.users : {},
        sessions: p.sessions && typeof p.sessions === 'object' ? p.sessions : {},
      };
    }
  } catch (e) { /* first run */ }
  return { version: 1, users: {}, sessions: {} };
}

function save(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

function fail(code, message, status = 400) {
  const e = new Error(message);
  e.code = code;
  e.status = status;
  return e;
}

export function publicUser(u) {
  return { id: u.id, username: u.username, createdAt: u.createdAt, projectKey: u.projectKey };
}

function findByName(db, username) {
  const key = String(username || '').trim().toLowerCase();
  return Object.values(db.users).find((u) => u.usernameKey === key) || null;
}

export function findById(db, id) {
  return db.users[id] || null;
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 32).toString('hex');
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function newProjectKey() {
  return 'pk_' + crypto.randomBytes(16).toString('hex');
}

function createSession(db, user) {
  const token = 'sess_' + crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  db.sessions[hashToken(token)] = {
    userId: user.id,
    createdAt: now,
    expiresAt: now + SESSION_DAYS * 24 * 3600 * 1000,
  };
  // 顺手清理过期会话
  for (const [k, s] of Object.entries(db.sessions)) {
    if (!s || !s.expiresAt || s.expiresAt < now) delete db.sessions[k];
  }
  return token;
}

export function registerUser(username, password) {
  const name = String(username || '').trim();
  if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]{2,20}$/.test(name)) {
    throw fail('bad_username', '用户名 2–20 位，只能用字母、数字、下划线或中文');
  }
  const pass = String(password || '');
  if (pass.length < 6 || pass.length > 72) throw fail('bad_password', '密码至少 6 位（最多 72 位）');
  const db = load();
  if (findByName(db, name)) throw fail('username_taken', '这个用户名已经被注册了', 409);
  const salt = crypto.randomBytes(16).toString('hex');
  const user = {
    id: 'u_' + crypto.randomBytes(6).toString('hex'),
    username: name,
    usernameKey: name.toLowerCase(),
    salt,
    hash: hashPassword(pass, salt),
    projectKey: newProjectKey(),
    createdAt: new Date().toISOString(),
  };
  db.users[user.id] = user;
  const token = createSession(db, user);
  save(db);
  return { token, user: publicUser(user) };
}

export function loginUser(username, password) {
  const db = load();
  const user = findByName(db, username);
  const pass = String(password || '');
  if (!user) throw fail('bad_credentials', '用户名或密码不正确', 401);
  const got = Buffer.from(hashPassword(pass, user.salt), 'hex');
  const want = Buffer.from(user.hash, 'hex');
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) {
    throw fail('bad_credentials', '用户名或密码不正确', 401);
  }
  const token = createSession(db, user);
  save(db);
  return { token, user: publicUser(user) };
}

export function loginWithKey(key) {
  const k = String(key || '').trim();
  if (!k) throw fail('key_required', '请填写项目 key');
  const db = load();
  const user = Object.values(db.users).find((u) => u.projectKey && u.projectKey === k);
  if (!user) throw fail('bad_key', '项目 key 无效', 401);
  const token = createSession(db, user);
  save(db);
  return { token, user: publicUser(user) };
}

// 支持会话 token（sess_...）和项目 key（pk_...）两种 Bearer 凭据
export function userByToken(token) {
  const t = String(token || '').trim();
  if (!t) return null;
  const db = load();
  if (t.startsWith('pk_')) {
    const u = Object.values(db.users).find((x) => x.projectKey && x.projectKey === t);
    return u || null;
  }
  const s = db.sessions[hashToken(t)];
  if (!s || !s.expiresAt || s.expiresAt < Date.now()) return null;
  return db.users[s.userId] || null;
}

export function logoutToken(token) {
  const t = String(token || '').trim();
  if (!t || !t.startsWith('sess_')) return;
  const db = load();
  const h = hashToken(t);
  if (db.sessions[h]) {
    delete db.sessions[h];
    save(db);
  }
}

export function rotateProjectKey(userId) {
  const db = load();
  const u = db.users[userId];
  if (!u) throw fail('no_user', '账号不存在', 404);
  u.projectKey = newProjectKey();
  save(db);
  return publicUser(u);
}

export function userCount() {
  const db = load();
  return Object.keys(db.users).length;
}

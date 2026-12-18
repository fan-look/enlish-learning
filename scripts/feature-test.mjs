// 功能回归测试：账号 / 项目 key / 同步 / 定级测评 / 单词本 SRS
// 用法：先启动测试服务（建议用临时 DATA_DIR 和独立 PORT），再 node scripts/feature-test.mjs
//   BASE 环境变量可指定服务地址，默认 http://localhost:8791
import { QUESTIONS } from '../server/placement.js';

const BASE = process.env.BASE || 'http://localhost:8791';
let pass = 0;
let fail = 0;
const failures = [];

function check(name, cond, extra) {
  if (cond) { pass += 1; console.log('  ✓ ' + name); }
  else { fail += 1; failures.push(name); console.log('  ✗ ' + name + (extra ? ' — ' + JSON.stringify(extra) : '')); }
}

async function call(method, path, body, token) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  let data = null;
  try { data = await res.json(); } catch (e) { /* ignore */ }
  return { status: res.status, data };
}

const uname = 'tester_' + Date.now().toString(36);

// 1) 匿名本地状态
let r = await call('GET', '/api/state');
check('GET /api/state 200 且带 placement/words 默认字段', r.status === 200 && r.data.state.placement && Array.isArray(r.data.state.words) && r.data.state.words.length === 0, { status: r.status });
check('未登录时 mode=demo 且 wordsSummary 存在', r.data.mode === 'demo' && r.data.wordsSummary && r.data.wordsSummary.total === 0, r.data.wordsSummary);

// 2) 定级测评
r = await call('GET', '/api/placement');
const qs = r.data.questions || [];
check('GET /api/placement 返回 12 题且不泄露答案', r.status === 200 && qs.length === 12 && qs.every((q) => q.answer === undefined && Array.isArray(q.options) && q.options.length === 4), { n: qs.length });
r = await call('POST', '/api/placement/submit', { answers: [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3] });
check('全错 → A1', r.status === 200 && r.data.result.level === 'A1' && r.data.state.state.placement.done === true, r.data.result && r.data.result.level);
const full = QUESTIONS.map((q) => q.answer);
r = await call('POST', '/api/placement/submit', { answers: full });
check('全对 → C1 且写入 cefr.level', r.status === 200 && r.data.result.level === 'C1' && r.data.state.state.cefr.level === 'C1' && r.data.state.state.placement.correct === 12, r.data.result && { level: r.data.result.level, state: r.data.state.cefr });
const half = QUESTIONS.map((q) => (q.level === 'A2' || q.level === 'B1' ? q.answer : -1));
r = await call('POST', '/api/placement/submit', { answers: half });
check('只答对 A2/B1 → B1', r.status === 200 && r.data.result.level === 'B1', r.data.result && r.data.result.level);
r = await call('POST', '/api/placement/submit', { answers: [0, 0] });
check('未答完 → 400 incomplete', r.status === 400 && r.data.error === 'incomplete', r.data);

// 3) 单词本（本地）
r = await call('GET', '/api/words');
check('GET /api/words 按 B1 级别给出 8 个新词', r.status === 200 && r.data.plan.level === 'B1' && r.data.plan.dailyNew === 8 && r.data.newBatch.length === 8, r.data.plan);
const batch = r.data.newBatch.map((w) => w.word);
r = await call('POST', '/api/words/learn', { results: [{ word: batch[0], known: true }, { word: batch[1], known: false }, { word: 'not-a-real-word', known: true }] });
check('学新词：收录 2 个（忽略词表外的词）', r.status === 200 && r.data.added === 2 && r.data.payload.words.length === 2, { added: r.data.added, total: r.data.payload.words.length });
const wKnown = r.data.payload.words.find((w) => w.word === batch[0]);
const wNew = r.data.payload.words.find((w) => w.word === batch[1]);
check('认识 → 阶段 2 且 2 天后复习；不认识 → 阶段 1 且明天复习', wKnown.stage === 2 && wNew.stage === 1 && wKnown.due > wNew.due, { known: wKnown.stage + ' ' + wKnown.due, unknown: wNew.stage + ' ' + wNew.due });
check('今日新词计数 = 2，剩余 6 个新词', r.data.payload.plan.learnedToday === 2 && r.data.payload.plan.remainingToday === 6 && r.data.payload.newBatch.length === 6, r.data.payload.plan);
r = await call('POST', '/api/words/learn', { results: batch.slice(2).map((w) => ({ word: w, known: true })) });
check('每日上限生效：再学最多 6 个', r.status === 200 && r.data.added === 6 && r.data.payload.plan.remainingToday === 0 && r.data.payload.newBatch.length === 0, { added: r.data.added, plan: r.data.payload.plan });
r = await call('POST', '/api/words/add', { word: 'resort fee', zh: '度假村费', source: 'material' });
check('材料点词加入单词本', r.status === 200 && r.data.added === true && r.data.word.source === 'material' && r.data.word.stage === 1, r.data.word && { source: r.data.word.source, stage: r.data.word.stage });
const matId = r.data.word.id;
r = await call('POST', '/api/words/add', { word: 'Resort Fee', zh: '重复', source: 'material' });
check('重复加入去重（大小写不敏感）', r.status === 200 && r.data.added === false && r.data.existing === true, r.data);
r = await call('POST', '/api/words/add', { word: 'escalate', source: 'manual' });
check('手动添加词表中的词会补齐音标/释义/级别', r.status === 200 && r.data.word.zh === '升级处理；上报' && r.data.word.level === 'C1' && r.data.word.phonetic, r.data.word && { zh: r.data.word.zh, level: r.data.word.level });
r = await call('POST', '/api/words/remove', { id: matId });
check('移除单词', r.status === 200 && r.data.removed === true && !r.data.payload.words.some((w) => w.id === matId), { removed: r.data.removed });

// 4) 账号 / 登录
r = await call('POST', '/api/auth/register', { username: uname, password: 'secret123' });
check('注册成功并返回会话 token + 项目 key', r.status === 200 && r.data.token && r.data.token.startsWith('sess_') && r.data.user.projectKey && r.data.user.projectKey.startsWith('pk_'), { status: r.status, error: r.data && r.data.error });
const user = r.data.user;
const token = r.data.token;
const projectKey = user.projectKey;
r = await call('POST', '/api/auth/register', { username: uname, password: 'secret123' });
check('重复用户名 → 409', r.status === 409 && r.data.error === 'username_taken', { status: r.status });
r = await call('POST', '/api/auth/register', { username: 'x', password: '123' });
check('非法用户名/密码 → 400', r.status === 400, { status: r.status });
r = await call('POST', '/api/auth/login', { username: uname, password: 'wrong-pass' });
check('错误密码 → 401', r.status === 401 && r.data.error === 'bad_credentials', { status: r.status });
r = await call('POST', '/api/auth/login', { username: uname, password: 'secret123' });
check('正确密码登录成功', r.status === 200 && r.data.token && r.data.user.id === user.id, { status: r.status });
r = await call('GET', '/api/auth/me', undefined, token);
check('session token 可读取当前用户', r.status === 200 && r.data.user && r.data.user.id === user.id, r.data);
r = await call('GET', '/api/auth/me', undefined, projectKey);
check('项目 key 作为 Bearer 也能识别用户', r.status === 200 && r.data.user && r.data.user.id === user.id, r.data);
r = await call('POST', '/api/auth/key', { key: projectKey });
check('用项目 key 登录获得新会话', r.status === 200 && r.data.token && r.data.token.startsWith('sess_') && r.data.user.id === user.id, { status: r.status });
const keyToken = r.data.token;
r = await call('POST', '/api/auth/key', { key: 'pk_invalid' });
check('无效项目 key → 401', r.status === 401 && r.data.error === 'bad_key', { status: r.status });

// 5) 登录后的数据隔离
r = await call('GET', '/api/state', undefined, token);
check('新账号状态是空的（与本地隔离）', r.status === 200 && r.data.state.words.length === 0 && r.data.state.placement.done === false, { words: r.data.state.words.length, placement: r.data.state.placement });
r = await call('GET', '/api/sync/pull');
check('无凭据调用 sync/pull → 401', r.status === 401, { status: r.status });

// 6) 登录后走一遍定级 + 单词本 + 到期复习
r = await call('POST', '/api/placement/submit', { answers: full }, token);
check('账号定级 C1 → 每日新词 12', r.status === 200 && r.data.state.state.placement.level === 'C1' && r.data.state.wordsSummary.dailyNew === 12, r.data.state && r.data.state.wordsSummary);
r = await call('GET', '/api/words', undefined, token);
const b2 = r.data.newBatch.map((w) => w.word);
r = await call('POST', '/api/words/learn', { results: [{ word: b2[0], known: false }] }, token);
const wid = r.data.payload.words[0].id;
check('账号收录 1 个新词', r.status === 200 && r.data.payload.words.length === 1, { n: r.data.payload.words.length });
// 用项目 key 拉取 → 把该词到期日改到今天 → 推回 → 复习
r = await call('GET', '/api/sync/pull', undefined, projectKey);
check('项目 key 拉取到账号状态', r.status === 200 && r.data.state && r.data.state.words.length === 1 && r.data.user.username === uname, { status: r.status, words: r.data.state && r.data.state.words.length });
const pulled = r.data.state;
pulled.words[0].due = '2000-01-01';
r = await call('POST', '/api/sync/push', { state: pulled }, projectKey);
check('项目 key 推送状态成功（覆盖保存）', r.status === 200 && r.data.ok === true && r.data.state.wordsSummary.due === 1, { status: r.status, summary: r.data.state && r.data.state.wordsSummary });
r = await call('POST', '/api/sync/push', { state: { foo: 'bar' } }, projectKey);
check('推送非法 state → 400', r.status === 400 && r.data.error === 'bad_state', { status: r.status });
r = await call('POST', '/api/sync/push', {}, projectKey);
check('缺少 state → 400 state_required', r.status === 400 && r.data.error === 'state_required', { status: r.status });
r = await call('POST', '/api/words/review', { results: [{ id: wid, mode: 'recognition', correct: true }] }, token);
const rv = r.data.payload.words[0];
check('到期复习答对：阶段 1→2，下次 2 天后', r.status === 200 && rv.stage === 2 && rv.lastReviewedAt && rv.due > '2020-01-01', { stage: rv.stage, due: rv.due });
r = await call('GET', '/api/words', undefined, token);
check('复习后今日待复习清零', r.status === 200 && r.data.stats.due === 0 && r.data.stats.reviews === 1, r.data.stats);
// 再到期，这次答错 → 回到阶段 1
r = await call('GET', '/api/sync/pull', undefined, token);
const st2 = r.data.state;
st2.words[0].due = '2000-01-01';
await call('POST', '/api/sync/push', { state: st2 }, token);
r = await call('POST', '/api/words/review', { results: [{ id: wid, mode: 'recognition', correct: false }] }, token);
const rv2 = r.data.payload.words[0];
check('答错回到阶段 1 且明后天再说', r.status === 200 && rv2.stage === 1 && rv2.lapses === 1, { stage: rv2.stage, lapses: rv2.lapses });

// 7) 本地进度推送到账号（push-local）
r = await call('POST', '/api/sync/push-local', {}, token);
check('push-local 后账号包含本地单词本数据', r.status === 200 && r.data.state.state.words.length >= 8 && r.data.state.state.placement.done === true, { words: r.data.state && r.data.state.state && r.data.state.state.words.length });

// 8) 轮换 key 与登出
r = await call('POST', '/api/auth/rotate-key', {}, token);
const newKey = r.data.user && r.data.user.projectKey;
check('轮换项目 key 生成新 key', r.status === 200 && newKey && newKey !== projectKey, { status: r.status });
r = await call('GET', '/api/sync/pull', undefined, projectKey);
check('旧项目 key 失效 → 401', r.status === 401, { status: r.status });
r = await call('GET', '/api/sync/pull', undefined, newKey);
check('新项目 key 可用', r.status === 200 && r.data.state.words.length >= 8, { status: r.status });
r = await call('POST', '/api/auth/logout', {}, token);
r = await call('GET', '/api/auth/me', undefined, token);
check('登出后会话失效', r.status === 200 && r.data.user === null, r.data);
r = await call('GET', '/api/auth/me', undefined, keyToken);
check('其它会话不受影响', r.status === 200 && r.data.user && r.data.user.id === user.id, r.data);

console.log('\n' + (fail ? 'FAILED' : 'ALL PASSED') + ': ' + pass + ' passed, ' + fail + ' failed');
if (fail) { console.log('Failures: ' + failures.join(' | ')); process.exit(1); }

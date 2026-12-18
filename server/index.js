import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  getScenario, listScenarioSummaries, resolveRequestedScenario, daySummariesOf, normalizeCustomScenario, ScenarioError,
} from './scenarios.js';
import { chatJSON, llmEnabled, llmInfo, readSettings, writeSettings, maskedLocal, localConfig, envConfig } from './llm.js';
import {
  getState, setState, resetState, todayStr, addDays,
  dueExpressions, applyReview, vocabScore, normalizeState, applyWordReview,
} from './store.js';
import { placementQuestions, scorePlacement, LEVEL_INFO } from './placement.js';
import { WORD_BANK, makeWordId, initialWordEntry, buildWordsPayload, dailyNewTarget } from './wordbank.js';
import * as auth from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const app = express();
app.use(express.json({ limit: '1mb' }));

// ---------- 账号 / 凭据解析 ----------
// Authorization: Bearer <会话 token | 项目 key>；没有凭据时落到本地匿名用户 'local'
app.use((req, res, next) => {
  const h = String(req.headers.authorization || '');
  const token = h.toLowerCase().startsWith('bearer ') ? h.slice(7).trim() : '';
  req.authToken = token || null;
  req.user = token ? auth.userByToken(token) : null;
  req.userId = req.user ? req.user.id : 'local';
  next();
});

function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'unauthorized', message: '请先登录，或在 Authorization 头里带上项目 key' });
  next();
}

function authError(res, e) {
  const status = e && e.status ? e.status : 400;
  return res.status(status).json({ error: (e && e.code) || 'auth_error', message: (e && e.message) || '操作失败' });
}

// ---------- 工具 ----------

const STOP = new Set(['a','an','the','to','of','in','on','at','for','is','are','was','were','be','been','being','i','you','we','they','it','this','that','these','those','my','our','your','his','her','its','their','and','or','but','so','with','about','as','by','from','have','has','had','do','does','did','will','would','can','could','should','may','might','not','no','yes','if','then','there','here','what','which','who','when','where','how','why','me','him','them','us','am','just','very','too','also','up','out','into','over','than']);

function tokenize(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter((t) => t && t.length > 1 && !STOP.has(t));
}

function countWords(s) {
  return String(s || '').trim().split(/\s+/).filter(Boolean).length;
}

function clampScore(x, dflt) {
  const n = Number(x);
  if (!Number.isFinite(n)) return dflt;
  return Math.max(0, Math.min(100, Math.round(n)));
}

function localVerdict(answer, prompt) {
  const a = String(answer || '').trim().toLowerCase();
  if (!a) return { verdict: null, comment: null };
  const toks = tokenize(a);
  if (!toks.length) return { verdict: 'off', comment: '还没写出完整英文，先试着写一句。' };
  const hitAccept = (prompt.accept || []).some((k) => a.includes(String(k).toLowerCase()));
  const nat = tokenize(prompt.native);
  const shared = toks.filter((t) => nat.includes(t)).length;
  const ratio = shared / Math.max(1, Math.min(toks.length, nat.length));
  if (hitAccept && ratio >= 0.35) return { verdict: 'natural', comment: '关键词抓得很准，和母语说法已经很接近。' };
  if (hitAccept || ratio >= 0.3) return { verdict: 'close', comment: '意思到了，但说法还能更地道 —— 对照母语版本看看差在哪。' };
  if (ratio < 0.12) return { verdict: 'off', comment: '和母语说法差得比较远，看看人家用的是什么词。' };
  return { verdict: 'close', comment: '意思大概能懂，不过母语者一般不会这么写。' };
}

// ---------- 状态 ----------

function publicState(uid = 'local') {
  const s = getState(uid);
  const today = todayStr();
  const wp = buildWordsPayload(s, today);
  return {
    state: s,
    due: dueExpressions(s, today).map((e) => ({ id: e.id, en: e.en, zh: e.zh, note: e.note, day: e.day, scenarioId: e.scenarioId || 'vegas' })),
    scenarios: listScenarioSummaries(s),
    activeScenario: s.activeScenario || 'vegas',
    today,
    mode: llmEnabled() ? 'llm' : 'demo',
    llm: llmInfo(),
    model: llmInfo().model,
    wordsSummary: {
      total: wp.stats.total, due: wp.stats.due, mastered: wp.stats.mastered,
      learnedToday: wp.plan.learnedToday, dailyNew: wp.plan.dailyNew, remainingToday: wp.plan.remainingToday,
    },
  };
}

// ---------- 批改 ----------

const GRADE_SYSTEM = [
  '你是一位英语写作教练，专教中国学习者在各种真实场景（旅行、职场、日常生活等）里真正用得上的英文。',
  '你批改的是任务型短写作（邮件、短信、留言）。原则：',
  '1) 只挑最重要的 1–3 条来改，别把每处小毛病都拎出来；没有明显问题就少给或不给。',
  '2) 区分三类：grammar（语法错）、tone（语气/得体度）、word_choice（用词/搭配）。',
  '3) native 必须是母语者在同样情境下真的会写的那句 —— 自然、贴合场景，不一定更长更难。',
  '4) your 必须是学生原文里原样的一段，不要改写；why 用中文一句话点出差别。',
  '5) 严厉但友善，不虚夸。',
  '6) 如果学生写的完全跑题或不成句，offTopic 设为 true，items 留空，summary 说明原因。',
  '只输出 JSON，格式：',
  '{"cefr":"A2|B1|B2","scores":{"accuracy":0-100,"range":0-100,"tone":0-100},"summary":"中文总评≤60字，指出最大的一个问题","praise":"中文，具体指出一个写得好的点≤40字","offTopic":false,"items":[{"your":"原文片段","native":"母语者会写的那句","why":"中文一句话","type":"grammar|tone|word_choice","tag":"article|tense|preposition|collocation|register|politeness|structure|word_choice|other"}]}',
  '评分参考：accuracy 看语法准确度；range 看词汇与句式丰富度；tone 看礼貌与正式度是否贴合场景。A2 约 30–50 分，B1 约 50–70，B2 约 70–85。',
].join('\n');

function buildGradeUser(scenario, day, text) {
  const lines = [];
  lines.push('学习场景：' + scenario.title + (scenario.tag ? '（' + scenario.tag + '）' : ''));
  lines.push('场景：Day ' + day.id + '「' + day.title + '」— ' + day.subtitle);
  lines.push('写作任务：' + day.write.brief);
  lines.push('要点：' + day.write.checklist.join('；'));
  lines.push('参考表达（母语者版本，可借用）：');
  for (const t of day.takeaway) lines.push('- ' + t.en + '  （' + t.zh + '）');
  lines.push('学生写的（' + countWords(text) + ' 词）：');
  lines.push(text);
  return lines.join('\n');
}

function normalizeFeedback(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const sc = r.scores && typeof r.scores === 'object' ? r.scores : {};
  const items = (Array.isArray(r.items) ? r.items : []).slice(0, 3).map((it) => ({
    your: String(it.your || '').slice(0, 220),
    native: String(it.native || '').slice(0, 260),
    why: String(it.why || '').slice(0, 140),
    type: ['grammar', 'tone', 'word_choice'].includes(it.type) ? it.type : 'grammar',
    tag: String(it.tag || 'other').slice(0, 24),
  })).filter((it) => it.native);
  return {
    cefr: ['A2', 'B1', 'B2'].includes(r.cefr) ? r.cefr : null,
    scores: {
      accuracy: clampScore(sc.accuracy, 55),
      range: clampScore(sc.range, 55),
      tone: clampScore(sc.tone, 60),
    },
    summary: String(r.summary || '').slice(0, 220),
    praise: String(r.praise || '').slice(0, 180),
    offTopic: Boolean(r.offTopic),
    items,
    demo: false,
  };
}

// 没配模型 key 时的规则版演示批改（明确标注 demo）
function fallbackFeedback(day, text, reason) {
  const words = countWords(text);
  const lower = String(text || '').toLowerCase();
  const items = [];
  const polite = /\b(please|kindly|could you|would you|thank|thanks|appreciate|just to confirm)\b/.test(lower);
  if (!polite) {
    items.push({
      your: '（全文没有出现 please / could you / thank you）',
      native: 'Could you… / Just to confirm… 开头，结尾加 Thank you!',
      why: '邮件和消息里礼貌标记不能省，这是得体度问题',
      type: 'tone',
      tag: 'politeness',
    });
  }
  if (/\bcan i\b/.test(lower)) {
    items.push({
      your: 'Can I…',
      native: 'Could I… / Is there any chance of…',
      why: '请求类表达用 Could I 或 any chance of 更委婉',
      type: 'tone',
      tag: 'politeness',
    });
  }
  if (!items.length && day.takeaway[0]) {
    items.push({
      your: '（规则版演示只做基础检查，没有逐句批改）',
      native: day.takeaway[0].en,
      why: '这是本场景最该用上的表达：' + day.takeaway[0].note,
      type: 'word_choice',
      tag: 'collocation',
    });
  }
  const short = words < Math.round(day.write.minWords * 0.8);
  return {
    cefr: null,
    scores: {
      accuracy: clampScore(56 + (words >= day.write.minWords ? 6 : 0) + (short ? -6 : 0), 58),
      range: clampScore(54 + Math.min(8, Math.round(words / 12)), 55),
      tone: clampScore(polite ? 66 : 54, 60),
    },
    summary: '演示模式：沙箱里没有配置模型 key，这份批改只做了字数与礼貌用语的基础规则检查。设置 DEEPSEEK_API_KEY 重启后，会给出语法 / 语气逐条批改和 CEFR 评估。',
    praise: words >= day.write.minWords ? '篇幅够，把任务要点覆盖到了。' : '已经开始动笔了，把还没覆盖的要点补上会更完整。',
    offTopic: false,
    items: items.slice(0, 3),
    demo: true,
    demoReason: reason || null,
  };
}

async function gradeWriting(scenario, day, text) {
  if (!llmEnabled()) return fallbackFeedback(day, text, 'no_key');
  try {
    const raw = await chatJSON(GRADE_SYSTEM, buildGradeUser(scenario, day, text), { temperature: 0.25 });
    return normalizeFeedback(raw);
  } catch (e) {
    console.error('[grade] llm failed:', e.message);
    return fallbackFeedback(day, text, 'llm_error');
  }
}

// ---------- 学习模型 ----------

function applyGrade(state, scenario, day, text, feedback) {
  const today = todayStr();
  const key = scenario.id + ':' + day.id;
  state.days[key] = {
    status: 'graded',
    writing: text,
    feedback,
    score: feedback.scores.accuracy,
    gradedAt: new Date().toISOString(),
  };

  const have = new Set(state.expressions.map((e) => e.id));
  day.takeaway.forEach((t, i) => {
    const id = scenario.id + ':d' + day.id + '-' + (i + 1);
    if (have.has(id)) return;
    state.expressions.push({
      id, scenarioId: scenario.id, day: day.id, en: t.en, zh: t.zh, note: t.note,
      stage: 1, due: addDays(today, 1), createdAt: new Date().toISOString(),
      misses: 0, lastReviewedAt: null,
    });
  });

  const sk = state.skills;
  const a = feedback.scores;
  const blend = (old, nv) => (sk.samples > 0 ? Math.round(old * 0.5 + nv * 0.5) : nv);
  sk.accuracy = blend(sk.accuracy, a.accuracy);
  sk.range = blend(sk.range, a.range);
  sk.tone = blend(sk.tone, a.tone);
  sk.samples = (sk.samples || 0) + 1;
  sk.vocab = vocabScore(state);

  const sc = Math.round((sk.accuracy + sk.range + sk.tone) / 3);
  const lv = feedback.cefr || (sc < 42 ? 'A2' : sc < 68 ? 'B1' : 'B2');
  state.cefr.level = lv;
  state.cefr.score = sc;
  state.cefr.history = (state.cefr.history || []).slice(-29);
  state.cefr.history.push({ date: today, level: lv, score: sc, dayId: day.id, scenarioId: scenario.id });

  for (const it of feedback.items) {
    const tag = it.tag || 'other';
    state.errorTags[tag] = (state.errorTags[tag] || 0) + 1;
  }
  return state;
}

// ---------- 路由 ----------

app.get('/api/state', (req, res) => {
  res.json(publicState(req.userId));
});

// ---------- 场景 ----------

// 从 ?scenario= / body.scenario / body.scenarioId 解析场景；没传时用当前激活场景
function scenarioContext(req) {
  const st = getState(req.userId);
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const raw = body.scenario !== undefined ? body.scenario : (body.scenarioId !== undefined ? body.scenarioId : undefined);
  const requested = raw !== undefined ? raw : (req.query.scenario !== undefined ? req.query.scenario : req.query.scenarioId);
  const picked = resolveRequestedScenario(st, requested);
  return { st, scenario: picked.scenario, notFound: picked.notFound };
}

function pickDay(scenario, id) {
  if (!scenario) return null;
  return scenario.days.find((d) => String(d.id) === String(id)) || null;
}

app.get('/api/scenarios', (req, res) => {
  const st = getState(req.userId);
  res.json({ scenarios: listScenarioSummaries(st), activeScenario: st.activeScenario || 'vegas' });
});

app.post('/api/scenarios/active', (req, res) => {
  const id = String((req.body && req.body.id) || '').trim();
  const st = getState(req.userId);
  const sc = getScenario(st, id);
  if (!sc) return res.status(404).json({ error: 'no_such_scenario', message: '找不到这个场景：' + id });
  st.activeScenario = sc.id;
  setState(st, req.userId);
  res.json({ ok: true, activeScenario: sc.id, state: publicState(req.userId) });
});

app.get('/api/scenarios/:id', (req, res) => {
  const st = getState(req.userId);
  const sc = getScenario(st, req.params.id);
  if (!sc) return res.status(404).json({ error: 'no_such_scenario', message: '找不到这个场景' });
  res.json({ scenario: { ...sc, source: sc.source || 'builtin' } });
});

// 通过 Skill / MCP / 脚本添加自定义场景（需要登录会话或项目 key）
app.post('/api/scenarios', requireUser, (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const raw = body.scenario && typeof body.scenario === 'object' ? body.scenario : body;
    const normalized = normalizeCustomScenario(raw);
    const st = getState(req.userId);
    const list = Array.isArray(st.customScenarios) ? st.customScenarios.slice() : [];
    const idx = list.findIndex((s) => s && s.id === normalized.id);
    const created = idx < 0;
    if (created) list.push(normalized);
    else list[idx] = normalized;
    st.customScenarios = list;
    if (body.activate === true) st.activeScenario = normalized.id;
    setState(st, req.userId);
    const next = getState(req.userId);
    const summary = listScenarioSummaries(next).find((s) => s.id === normalized.id) || null;
    res.json({ ok: true, created, scenario: summary, state: publicState(req.userId) });
  } catch (e) {
    if (e instanceof ScenarioError || (e && e.status)) {
      return res.status(e.status || 400).json({ error: e.code || 'bad_scenario', message: e.message });
    }
    console.error('[scenarios] add failed:', e);
    res.status(500).json({ error: 'server_error', message: '保存场景失败' });
  }
});

app.delete('/api/scenarios/:id', requireUser, (req, res) => {
  const id = String(req.params.id || '');
  const st = getState(req.userId);
  const existing = getScenario(st, id);
  if (existing && existing.source === 'builtin') {
    return res.status(400).json({ error: 'builtin_scenario', message: '内置场景不能删除' });
  }
  const before = (st.customScenarios || []).length;
  st.customScenarios = (st.customScenarios || []).filter((s) => s && s.id !== id);
  if (st.customScenarios.length === before) {
    return res.status(404).json({ error: 'no_such_scenario', message: '找不到这个自定义场景' });
  }
  const prefix = id + ':';
  for (const k of Object.keys(st.days)) if (k.startsWith(prefix)) delete st.days[k];
  st.expressions = (st.expressions || []).filter((e) => (e.scenarioId || 'vegas') !== id);
  if (st.activeScenario === id) st.activeScenario = 'vegas';
  setState(st, req.userId);
  res.json({ ok: true, removed: true, state: publicState(req.userId) });
});

// ---------- 每日内容（按场景） ----------

app.get('/api/days', (req, res) => {
  const { scenario, notFound } = scenarioContext(req);
  if (notFound || !scenario) return res.status(404).json({ error: 'no_such_scenario', message: '找不到这个场景' });
  res.json({
    scenarioId: scenario.id,
    scenario: {
      id: scenario.id, title: scenario.title, short: scenario.short,
      tag: scenario.tag, level: scenario.level, subtitle: scenario.subtitle,
    },
    days: daySummariesOf(scenario),
  });
});

app.get('/api/days/:id', (req, res) => {
  const { st, scenario, notFound } = scenarioContext(req);
  if (notFound || !scenario) return res.status(404).json({ error: 'no_such_scenario', message: '找不到这个场景' });
  const day = pickDay(scenario, req.params.id);
  if (!day) return res.status(404).json({ error: 'no_such_day' });
  res.json({
    day,
    progress: st.days[scenario.id + ':' + day.id] || null,
    scenario: { id: scenario.id, title: scenario.title },
  });
});

const DISCOVER_SYSTEM = [
  '你在帮中国学习者对比“他自己写的英文”和“母语者会怎么说”。',
  '只输出 JSON：{"items":[{"verdict":"natural|close|off","comment":"中文≤30字，具体指出差在哪（用词/语法/礼貌程度/信息缺失），不要泛泛而谈"}]}',
  'items 按题目顺序一一对应。判定：natural = 母语者听到完全自然；close = 意思对但不够地道或有小错；off = 意思偏差或明显不自然。',
].join('\n');

app.post('/api/days/:id/discover', async (req, res) => {
  const { scenario, notFound } = scenarioContext(req);
  if (notFound || !scenario) return res.status(404).json({ error: 'no_such_scenario', message: '找不到这个场景' });
  const day = pickDay(scenario, req.params.id);
  if (!day) return res.status(404).json({ error: 'no_such_day' });
  const answers = Array.isArray(req.body && req.body.answers) ? req.body.answers.map((a) => String(a == null ? '' : a)) : [];
  const items = day.discover.prompts.map((p) => ({ native: p.native, note: p.note, verdict: null, comment: null }));
  let mode = 'local';

  if (llmEnabled()) {
    try {
      const lines = [];
      day.discover.prompts.forEach((p, i) => {
        lines.push('题' + (i + 1) + ' 中文原意：' + p.zh);
        lines.push('母语者说法：' + p.native);
        lines.push('学生写法：' + (answers[i] || '（空）'));
        lines.push('');
      });
      const out = await chatJSON(DISCOVER_SYSTEM, lines.join('\n'), { temperature: 0.2, timeoutMs: 30000 });
      const arr = Array.isArray(out && out.items) ? out.items : [];
      arr.slice(0, items.length).forEach((o, i) => {
        if (!o || typeof o !== 'object') return;
        if (!String(answers[i] || '').trim()) return;
        items[i].verdict = ['natural', 'close', 'off'].includes(o.verdict) ? o.verdict : 'close';
        items[i].comment = String(o.comment || '').slice(0, 120);
      });
      mode = 'llm';
    } catch (e) {
      console.error('[discover] llm failed:', e.message);
    }
  }
  if (mode === 'local') {
    day.discover.prompts.forEach((p, i) => {
      const v = localVerdict(answers[i], p);
      items[i].verdict = v.verdict;
      items[i].comment = v.comment;
    });
  }
  res.json({ items, mode });
});

app.post('/api/days/:id/grade', async (req, res) => {
  const { st, scenario, notFound } = scenarioContext(req);
  if (notFound || !scenario) return res.status(404).json({ error: 'no_such_scenario', message: '找不到这个场景' });
  const day = pickDay(scenario, req.params.id);
  if (!day) return res.status(404).json({ error: 'no_such_day' });
  const text = String((req.body && req.body.text) || '').trim();
  if (countWords(text) < 8) return res.status(400).json({ error: 'too_short', message: '至少写一两句话再交。' });
  if (text.length > 4000) return res.status(400).json({ error: 'too_long' });

  const feedback = await gradeWriting(scenario, day, text);
  const state = applyGrade(st, scenario, day, text, feedback);
  setState(state, req.userId);
  res.json({ feedback, day: day.id, scenarioId: scenario.id, state: publicState(req.userId) });
});

app.post('/api/days/:id/complete', (req, res) => {
  const { st, scenario, notFound } = scenarioContext(req);
  if (notFound || !scenario) return res.status(404).json({ error: 'no_such_scenario', message: '找不到这个场景' });
  const day = pickDay(scenario, req.params.id);
  if (!day) return res.status(404).json({ error: 'no_such_day' });
  const rec = st.days[scenario.id + ':' + day.id];
  if (!rec || rec.status !== 'graded') return res.status(400).json({ error: 'not_graded' });
  rec.status = 'done';
  rec.completedAt = new Date().toISOString();
  setState(st, req.userId);
  res.json({ state: publicState(req.userId) });
});

app.post('/api/review/submit', (req, res) => {
  const results = Array.isArray(req.body && req.body.results)
    ? req.body.results.filter((r) => r && typeof r.id === 'string').map((r) => ({ id: r.id, correct: Boolean(r.correct) }))
    : [];
  const state = applyReview(getState(req.userId), results);
  setState(state, req.userId);
  res.json({ state: publicState(req.userId) });
});

app.post('/api/reset', (req, res) => {
  resetState(req.userId);
  res.json({ state: publicState(req.userId) });
});

// ---------- 模型设置（两种来源：本地 token / 项目 key） ----------

function settingsPayload() {
  const s = readSettings();
  return {
    source: s.source,
    local: maskedLocal(s.local),
    envAvailable: Boolean(envConfig()),
    llm: llmInfo(),
  };
}

app.get('/api/settings', (req, res) => {
  res.json(settingsPayload());
});

app.post('/api/settings', (req, res) => {
  const body = req.body || {};
  writeSettings({ source: body.source, local: body.local });
  res.json({ ...settingsPayload(), state: publicState(req.userId) });
});

app.post('/api/settings/test', async (req, res) => {
  const cur = readSettings();
  const input = (req.body && req.body.local) || {};
  const merged = {
    protocol: input.protocol || cur.local.protocol,
    baseUrl: input.baseUrl || cur.local.baseUrl,
    model: input.model || cur.local.model,
    token: input.token ? String(input.token).trim() : cur.local.token,
  };
  const cfg = localConfig({ local: merged });
  if (!cfg) return res.status(400).json({ ok: false, error: '先把 Base URL、模型名、Token 填完整' });
  const t0 = Date.now();
  try {
    const out = await chatJSON('你是连接测试助手，只输出 JSON。', '只输出 JSON：{"ok":true}', {
      config: cfg, temperature: 0, timeoutMs: 25000, maxTokens: 256,
    });
    res.json({ ok: true, latencyMs: Date.now() - t0, reply: JSON.stringify(out).slice(0, 120) });
  } catch (e) {
    res.json({ ok: false, latencyMs: Date.now() - t0, error: String((e && e.message) || e).slice(0, 240) });
  }
});

// ---------- 定级测评（2 分钟） ----------

app.get('/api/placement', (req, res) => {
  const st = getState(req.userId);
  res.json({ questions: placementQuestions(), placement: st.placement || null, levelInfo: LEVEL_INFO });
});

app.post('/api/placement/submit', (req, res) => {
  const answers = Array.isArray(req.body && req.body.answers) ? req.body.answers : [];
  const total = placementQuestions().length;
  if (answers.filter((x) => Number.isInteger(x)).length < total) {
    return res.status(400).json({ error: 'incomplete', message: '还有题目没答，答完再提交' });
  }
  const result = scorePlacement(answers);
  const st = getState(req.userId);
  st.placement = {
    done: true, level: result.level, score: result.score, correct: result.correct, total: result.total,
    tiers: result.tiers, takenAt: new Date().toISOString(),
  };
  st.cefr.level = result.level;
  st.cefr.score = result.score;
  st.cefr.history = (st.cefr.history || []).slice(-29);
  st.cefr.history.push({ date: todayStr(), level: result.level, score: result.score, source: 'placement' });
  setState(st, req.userId);
  res.json({ result, state: publicState(req.userId) });
});

// ---------- 单词本 ----------

app.get('/api/words', (req, res) => {
  res.json(buildWordsPayload(getState(req.userId), todayStr()));
});

app.post('/api/words/add', (req, res) => {
  const b = req.body || {};
  const raw = String(b.word || '').trim().slice(0, 80);
  if (!raw) return res.status(400).json({ error: 'word_required', message: '缺少要加入的单词' });
  const key = raw.toLowerCase().replace(/\s+/g, ' ');
  const st = getState(req.userId);
  const existing = (st.words || []).find((w) => String(w.word || '').toLowerCase().replace(/\s+/g, ' ') === key);
  if (existing) return res.json({ added: false, existing: true, word: existing, payload: buildWordsPayload(st, todayStr()) });
  const bank = WORD_BANK.find((w) => w.word.toLowerCase() === key) || null;
  const entry = initialWordEntry(raw, {
    bank, zh: b.zh, phonetic: b.phonetic, example: b.example, level: b.level, source: b.source || 'manual',
  });
  entry.id = makeWordId(bank ? bank.word : raw);
  st.words.push(entry);
  setState(st, req.userId);
  res.json({ added: true, word: entry, payload: buildWordsPayload(st, todayStr()) });
});

app.post('/api/words/remove', (req, res) => {
  const id = String((req.body && req.body.id) || '');
  const st = getState(req.userId);
  const before = st.words.length;
  st.words = st.words.filter((w) => w.id !== id);
  if (st.words.length !== before) setState(st, req.userId);
  res.json({ removed: st.words.length !== before, payload: buildWordsPayload(st, todayStr()), state: publicState(req.userId) });
});

app.post('/api/words/learn', (req, res) => {
  const raw = Array.isArray(req.body && req.body.results) ? req.body.results : [];
  const st = getState(req.userId);
  const today = todayStr();
  const level = (st.placement && st.placement.level) || (st.cefr && st.cefr.level) || 'B1';
  const dailyNew = dailyNewTarget(level);
  const learned = st.wordDaily && st.wordDaily.date === today ? Number(st.wordDaily.count) || 0 : 0;
  let remaining = Math.max(0, dailyNew - learned);
  const have = new Set((st.words || []).map((w) => String(w.word || '').toLowerCase()));
  let added = 0;
  for (const r of raw) {
    if (remaining <= 0) break;
    const bank = WORD_BANK.find((w) => w.word === String((r && r.word) || ''));
    if (!bank || have.has(bank.word.toLowerCase())) continue;
    st.words.push(initialWordEntry(bank.word, { bank, source: 'wordlist', known: Boolean(r.known) }));
    have.add(bank.word.toLowerCase());
    added += 1;
    remaining -= 1;
  }
  st.wordDaily = { date: today, count: learned + added };
  if (added) setState(st, req.userId);
  res.json({ added, payload: buildWordsPayload(st, todayStr()), state: publicState(req.userId) });
});

app.post('/api/words/review', (req, res) => {
  const results = Array.isArray(req.body && req.body.results)
    ? req.body.results.filter((r) => r && typeof r.id === 'string').map((r) => ({ id: r.id, correct: Boolean(r.correct) }))
    : [];
  const st = applyWordReview(getState(req.userId), results);
  setState(st, req.userId);
  res.json({ payload: buildWordsPayload(st, todayStr()), state: publicState(req.userId) });
});

// ---------- 账号：注册 / 登录 / 项目 key ----------

app.post('/api/auth/register', (req, res) => {
  try {
    const b = req.body || {};
    const out = auth.registerUser(b.username, b.password);
    res.json({ token: out.token, user: out.user, state: publicState(out.user.id) });
  } catch (e) { authError(res, e); }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const b = req.body || {};
    const out = auth.loginUser(b.username, b.password);
    res.json({ token: out.token, user: out.user, state: publicState(out.user.id) });
  } catch (e) { authError(res, e); }
});

app.post('/api/auth/key', (req, res) => {
  try {
    const b = req.body || {};
    const out = auth.loginWithKey(b.key);
    res.json({ token: out.token, user: out.user, state: publicState(out.user.id) });
  } catch (e) { authError(res, e); }
});

app.post('/api/auth/logout', (req, res) => {
  if (req.authToken) auth.logoutToken(req.authToken);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ user: req.user ? auth.publicUser(req.user) : null });
});

app.post('/api/auth/rotate-key', requireUser, (req, res) => {
  try {
    const u = auth.rotateProjectKey(req.user.id);
    res.json({ user: auth.publicUser(u) });
  } catch (e) { authError(res, e); }
});

// ---------- 数据同步 API（可用项目 key 调用，类似 skill / MCP 的关联方式） ----------

app.get('/api/sync/pull', requireUser, (req, res) => {
  res.json({ user: { id: req.user.id, username: req.user.username }, exportedAt: new Date().toISOString(), state: getState(req.user.id) });
});

app.post('/api/sync/push', requireUser, (req, res) => {
  const body = req.body || {};
  const incoming = body.state && typeof body.state === 'object' && !Array.isArray(body.state) ? body.state : null;
  if (!incoming) {
    return res.status(400).json({ error: 'state_required', message: '请求体需要 {"state": {...}}，可先 GET /api/sync/pull 拿到当前数据再修改推送' });
  }
  if (!incoming.days || typeof incoming.days !== 'object' || Array.isArray(incoming.days)) {
    return res.status(400).json({ error: 'bad_state', message: 'state 结构不像本应用的数据（缺少 days 对象）' });
  }
  const allowed = ['version', 'createdAt', 'cefr', 'skills', 'errorTags', 'days', 'expressions', 'reviews', 'placement', 'words', 'wordReviews', 'wordDaily', 'activeScenario', 'customScenarios'];
  const clean = {};
  for (const k of allowed) if (incoming[k] !== undefined) clean[k] = incoming[k];
  setState(clean, req.user.id);
  res.json({ ok: true, user: { id: req.user.id, username: req.user.username }, state: publicState(req.user.id) });
});

// 把本地未登录（匿名）的进度复制到当前登录账号（界面里的“推送本地进度到账号”）
app.post('/api/sync/push-local', requireUser, (req, res) => {
  const local = JSON.parse(JSON.stringify(getState('local')));
  setState(local, req.user.id);
  res.json({ ok: true, state: publicState(req.user.id) });
});

// ---------- 静态资源（build 后） ----------

const dist = path.join(ROOT, 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(dist, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 8787);
app.listen(PORT, () => {
  const info = llmInfo();
  console.log('[lingoscene] http://localhost:' + PORT + '  mode=' + (info.enabled ? 'llm(' + info.source + ':' + info.model + ')' : 'demo'));
});

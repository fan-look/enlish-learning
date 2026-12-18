// 多场景注册表：内置场景（vegas / office / cafe）+ 用户自定义场景（state.customScenarios）
import { days as vegasDays } from './content.js';
import { officeDays, cafeDays } from './scenarios-extra.js';

export class ScenarioError extends Error {
  constructor(message, code = 'bad_scenario') {
    super(message);
    this.name = 'ScenarioError';
    this.status = 400;
    this.code = code;
  }
}

const BUILTINS = [
  {
    id: 'vegas',
    title: '拉斯维加斯七日',
    short: '拉斯维加斯',
    tag: '旅行',
    level: 'A2–B2',
    subtitle: '七天，从订房邮件到退房账单',
    description: '把一整趟拉斯维加斯旅行用英语走一遍：预订、落地、入住、吃饭、看秀、参团、退房。',
    heroKicker: 'LAS VEGAS · 7-DAY ENGLISH TRIP',
    heroTitle: 'LAS VEGAS',
    heroSub: '七天，从订房邮件到退房账单 —— 先把整趟旅行用英语走一遍。每天读一份真实材料，写一段回复，带走五个表达。',
    days: vegasDays,
  },
  {
    id: 'office',
    title: '职场新人周',
    short: '职场新人',
    tag: '职场',
    level: 'B1–B2',
    subtitle: '入职第一周：欢迎信、站会、请假、报销',
    description: '从回复第一封欢迎信到提交差旅报销，练熟职场第一周最常用的英文邮件和消息。',
    heroKicker: 'FIRST WEEK AT WORK · 4-DAY OFFICE ENGLISH',
    heroTitle: 'OFFICE WEEK',
    heroSub: '入职第一周，四天把最常遇到的职场英文走一遍：回欢迎信、参加站会、临时请假、差旅报销。',
    days: officeDays,
  },
  {
    id: 'cafe',
    title: '咖啡店与餐厅',
    short: '咖啡店与餐厅',
    tag: '生活',
    level: 'A2–B1',
    subtitle: '点单、订位、上错菜、结账分账',
    description: '咖啡馆和餐厅里最实用的四天：定制饮品、电话订位、处理上错的菜、结账分账。',
    heroKicker: 'CAFÉ & RESTAURANT · 4-DAY EVERYDAY ENGLISH',
    heroTitle: 'CAFÉ & TABLE',
    heroSub: '在咖啡店和餐厅里，四天练完从点单到结账的全部对话：定制饮品、电话订位、上错菜、分账走人。',
    days: cafeDays,
  },
];

const BUILTIN_IDS = new Set(BUILTINS.map((s) => s.id));
const BUILTINS_FULL = BUILTINS.map((s) => ({ ...s, source: 'builtin' }));

export function builtinScenarios() {
  return BUILTINS_FULL;
}

export function daySummariesOf(scenario) {
  return (scenario.days || []).map((d) => ({
    id: d.id,
    tag: d.tag,
    title: d.title,
    subtitle: d.subtitle,
    readShort: d.readShort,
    writeShort: d.writeShort,
  }));
}

function storedCustom(state) {
  const raw = state && Array.isArray(state.customScenarios) ? state.customScenarios : [];
  return raw
    .filter((s) => s && typeof s === 'object' && typeof s.id === 'string' && typeof s.title === 'string' && Array.isArray(s.days) && s.days.length)
    .map((s) => ({ ...s, source: 'custom' }));
}

export function getScenario(state, id) {
  const key = String(id || '').trim();
  if (!key) return null;
  const builtin = BUILTINS_FULL.find((s) => s.id === key);
  if (builtin) return builtin;
  return storedCustom(state).find((s) => s.id === key) || null;
}

// 显式传了 scenario 参数但找不到时返回 notFound；没传则回落到当前激活场景（默认 vegas）
export function resolveRequestedScenario(state, requested) {
  if (requested !== undefined && requested !== null && String(requested).trim() !== '') {
    const sc = getScenario(state, requested);
    if (!sc) return { scenario: null, notFound: true };
    return { scenario: sc, notFound: false };
  }
  const active = getScenario(state, state && state.activeScenario);
  return { scenario: active || getScenario(state, 'vegas'), notFound: false };
}

function summarize(sc, state) {
  const prefix = sc.id + ':';
  const days = sc.days || [];
  let doneCount = 0;
  let nextDay = null;
  for (const d of days) {
    const rec = state && state.days ? state.days[prefix + d.id] : null;
    if (rec && rec.status === 'done') doneCount += 1;
    else if (nextDay === null) nextDay = d.id;
  }
  return {
    id: sc.id,
    title: sc.title,
    short: sc.short || sc.title,
    tag: sc.tag || '自定义',
    level: sc.level || 'A2–B2',
    subtitle: sc.subtitle || '',
    description: sc.description || '',
    heroKicker: sc.heroKicker || '',
    heroTitle: sc.heroTitle || sc.title,
    heroSub: sc.heroSub || sc.description || sc.subtitle || '',
    source: sc.source || 'builtin',
    dayCount: days.length,
    doneCount,
    nextDay,
    days: daySummariesOf(sc),
  };
}

export function listScenarioSummaries(state) {
  const all = [...BUILTINS_FULL, ...storedCustom(state)];
  return all.map((sc) => summarize(sc, state));
}

// ---------- 自定义场景校验 ----------

function text(v, max) {
  return String(v === undefined || v === null ? '' : v).trim().slice(0, max);
}

function requireText(v, max, label) {
  const s = text(v, max);
  if (!s) throw new ScenarioError('缺少「' + label + '」', 'missing_field');
  return s;
}

function clampInt(v, min, max, dflt) {
  const n = Number(v);
  if (!Number.isFinite(n)) return dflt;
  return Math.max(min, Math.min(max, Math.round(n)));
}

const MATERIAL_KINDS = ['email', 'sms', 'paper', 'menu', 'terms', 'bill', 'notice', 'chat', 'letter', 'receipt', 'note'];

function normalizeDay(raw, index) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ScenarioError('第 ' + (index + 1) + ' 天不是对象', 'bad_day');
  }
  const n = index + 1;
  const title = requireText(raw.title, 40, '第 ' + n + ' 天的 title');
  const subtitle = text(raw.subtitle, 90);

  const mat = raw.material && typeof raw.material === 'object' ? raw.material : {};
  const kind = MATERIAL_KINDS.includes(mat.kind) ? mat.kind : 'note';
  const body = text(mat.body, 4000);
  if (!body) throw new ScenarioError('第 ' + n + ' 天的 material.body 不能为空', 'bad_material');
  if (body.length < 10) throw new ScenarioError('第 ' + n + ' 天的材料正文太短（至少 10 个字符）', 'bad_material');
  const material = {
    kind,
    label: text(mat.label, 24) || kind.toUpperCase(),
    body,
  };
  if (kind === 'email') {
    material.from = text(mat.from, 80);
    material.subject = text(mat.subject, 120);
  } else {
    material.title = text(mat.title, 120) || title;
  }
  const glosses = {};
  if (mat.glosses && typeof mat.glosses === 'object' && !Array.isArray(mat.glosses)) {
    let count = 0;
    for (const [k, v] of Object.entries(mat.glosses)) {
      if (count >= 30) break;
      const key = text(k, 60);
      if (!key) continue;
      glosses[key] = text(v, 160);
      count += 1;
    }
  }
  material.glosses = glosses;

  const disc = raw.discover && typeof raw.discover === 'object' ? raw.discover : {};
  const promptsRaw = Array.isArray(disc.prompts) ? disc.prompts : [];
  if (!promptsRaw.length) throw new ScenarioError('第 ' + n + ' 天缺少 discover.prompts（至少 1 句）', 'bad_discover');
  if (promptsRaw.length > 5) throw new ScenarioError('第 ' + n + ' 天的 discover.prompts 最多 5 句', 'bad_discover');
  const prompts = promptsRaw.map((p, i) => {
    const o = p && typeof p === 'object' ? p : {};
    const zh = requireText(o.zh, 200, '第 ' + n + ' 天第 ' + (i + 1) + ' 句的 zh');
    const native = requireText(o.native, 300, '第 ' + n + ' 天第 ' + (i + 1) + ' 句的 native');
    const accept = (Array.isArray(o.accept) ? o.accept : [])
      .map((a) => text(a, 60)).filter(Boolean).slice(0, 8);
    return { zh, native, note: text(o.note, 200), accept };
  });

  const w = raw.write && typeof raw.write === 'object' ? raw.write : {};
  const brief = requireText(w.brief, 800, '第 ' + n + ' 天的 write.brief');
  const checklist = (Array.isArray(w.checklist) ? w.checklist : [])
    .map((c) => text(c, 140)).filter(Boolean).slice(0, 8);
  const minWords = clampInt(w.minWords, 10, 300, 40);
  const maxWords = clampInt(w.maxWords, minWords + 10, 500, Math.max(100, minWords + 60));
  const write = { brief, checklist, minWords, maxWords };

  const tkRaw = Array.isArray(raw.takeaway) ? raw.takeaway : [];
  if (!tkRaw.length) throw new ScenarioError('第 ' + n + ' 天缺少 takeaway（至少 1 个表达）', 'bad_takeaway');
  if (tkRaw.length > 8) throw new ScenarioError('第 ' + n + ' 天的 takeaway 最多 8 个表达', 'bad_takeaway');
  const takeaway = tkRaw.map((t, i) => {
    const o = t && typeof t === 'object' ? t : {};
    const en = requireText(o.en, 240, '第 ' + n + ' 天第 ' + (i + 1) + ' 个 takeaway 的 en');
    const zh = requireText(o.zh, 200, '第 ' + n + ' 天第 ' + (i + 1) + ' 个 takeaway 的 zh');
    return { en, zh, note: text(o.note, 180) };
  });

  return {
    id: n,
    tag: text(raw.tag, 14) || ('Day ' + n),
    title,
    subtitle,
    readShort: text(raw.readShort, 24) || '读材料',
    writeShort: text(raw.writeShort, 24) || '写回复',
    material,
    discover: {
      lead: text(disc.lead, 200) || '读完材料，先自己用英文把这些句子写出来，再对母语者的说法。',
      prompts,
    },
    write,
    takeaway,
  };
}

export function normalizeCustomScenario(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ScenarioError('请求体需要场景对象', 'bad_scenario');
  }
  let id = text(raw.id, 40).toLowerCase();
  if (id) {
    id = id.replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').replace(/-{2,}/g, '-');
    if (id.length < 2) throw new ScenarioError('场景 id 至少要 2 个字符（小写字母、数字、连字符）', 'bad_id');
    if (id.length > 30) throw new ScenarioError('场景 id 最多 30 个字符', 'bad_id');
  } else {
    throw new ScenarioError('缺少场景 id（小写字母、数字、连字符，如 job-interview）', 'missing_id');
  }
  if (BUILTIN_IDS.has(id)) {
    throw new ScenarioError('id「' + id + '」是内置场景，请换一个 id', 'builtin_id');
  }

  const title = requireText(raw.title, 40, 'title');
  const description = text(raw.description, 240);
  const subtitle = text(raw.subtitle, 90) || description.slice(0, 60);

  if (!Array.isArray(raw.days) || !raw.days.length) {
    throw new ScenarioError('场景至少要有 1 天内容', 'bad_days');
  }
  if (raw.days.length > 14) {
    throw new ScenarioError('一个场景最多 14 天', 'bad_days');
  }
  const days = raw.days.map((d, i) => normalizeDay(d, i));

  const heroTitle = text(raw.heroTitle, 40) || title;
  const heroSub = text(raw.heroSub, 240) || description || subtitle;
  const heroKicker = text(raw.heroKicker, 80) || ('CUSTOM SCENARIO · ' + days.length + '-DAY ENGLISH');

  return {
    id,
    title,
    short: text(raw.short, 20) || title.slice(0, 12),
    tag: text(raw.tag, 14) || '自定义',
    level: text(raw.level, 16) || 'A2–B2',
    subtitle,
    description,
    heroKicker,
    heroTitle,
    heroSub,
    days,
  };
}

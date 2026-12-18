// 模型接入：支持两种来源（可切换）
//  - 本地 token（套餐）：界面里填 baseUrl + model + token，存在 data/settings.json（gitignored）
//  - 项目 key：环境变量 DEEPSEEK_API_KEY / LLM_API_KEY（+ LLM_BASE_URL / LLM_MODEL）
// 协议：openai（/chat/completions）与 anthropic（/v1/messages）都支持。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');

const DEFAULT_LOCAL = { protocol: 'openai', baseUrl: '', model: '', token: '' };

export function readSettings() {
  try {
    const p = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    const local = p && p.local ? p.local : {};
    return {
      source: ['auto', 'env', 'local'].includes(p.source) ? p.source : 'auto',
      local: {
        protocol: local.protocol === 'anthropic' ? 'anthropic' : 'openai',
        baseUrl: String(local.baseUrl || ''),
        model: String(local.model || ''),
        token: String(local.token || ''),
      },
    };
  } catch (e) {
    return { source: 'auto', local: { ...DEFAULT_LOCAL } };
  }
}

export function writeSettings(next) {
  const cur = readSettings();
  const n = next || {};
  const nl = n.local || {};
  const local = {
    protocol: nl.protocol === 'anthropic' ? 'anthropic' : nl.protocol === 'openai' ? 'openai' : cur.local.protocol,
    baseUrl: nl.baseUrl !== undefined ? String(nl.baseUrl).trim() : cur.local.baseUrl,
    model: nl.model !== undefined ? String(nl.model).trim() : cur.local.model,
    // 空 token 表示保持原值（界面上不回显 token）
    token: nl.token ? String(nl.token).trim() : cur.local.token,
  };
  const out = { source: ['auto', 'env', 'local'].includes(n.source) ? n.source : cur.source, local };
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(out, null, 2));
  return out;
}

export function maskedLocal(local) {
  const l = local || {};
  const t = String(l.token || '');
  return {
    protocol: l.protocol === 'anthropic' ? 'anthropic' : 'openai',
    baseUrl: l.baseUrl || '',
    model: l.model || '',
    hasToken: Boolean(t),
    tokenHint: t ? t.slice(-4) : '',
  };
}

export function envConfig() {
  const token = process.env.LLM_API_KEY || process.env.DEEPSEEK_API_KEY || '';
  if (!token) return null;
  return {
    source: 'env',
    protocol: 'openai',
    baseUrl: process.env.LLM_BASE_URL || 'https://api.deepseek.com/v1',
    token,
    model: process.env.LLM_MODEL || 'deepseek-chat',
  };
}

export function localConfig(settings) {
  const l = (settings && settings.local) || {};
  if (!l.token || !l.baseUrl || !l.model) return null;
  return {
    source: 'local',
    protocol: l.protocol === 'anthropic' ? 'anthropic' : 'openai',
    baseUrl: String(l.baseUrl).trim(),
    token: String(l.token).trim(),
    model: String(l.model).trim(),
  };
}

// auto：本地 token 优先，没有再退回环境变量
export function activeConfig() {
  const s = readSettings();
  const loc = localConfig(s);
  const env = envConfig();
  if (s.source === 'local') return loc;
  if (s.source === 'env') return env;
  return loc || env || null;
}

export function llmEnabled() { return Boolean(activeConfig()); }
export function llmModel() { const c = activeConfig(); return c ? c.model : null; }

export function llmInfo() {
  const c = activeConfig();
  if (!c) return { enabled: false, source: 'none', protocol: null, model: null, baseUrl: null };
  return { enabled: true, source: c.source, protocol: c.protocol, model: c.model, baseUrl: c.baseUrl };
}

export async function chatJSON(system, user, opts = {}) {
  const cfg = opts.config || activeConfig();
  if (!cfg) throw new Error('NO_LLM_CONFIG');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs || 45000);
  try {
    if (cfg.protocol === 'anthropic') return await callAnthropic(cfg, system, user, opts, ctrl.signal);
    return await callOpenAI(cfg, system, user, opts, ctrl.signal);
  } finally {
    clearTimeout(timer);
  }
}

function openaiUrl(base) {
  const b = String(base || '').replace(/\/+$/, '');
  return (/\/v\d+$/.test(b) ? b : b + '/v1') + '/chat/completions';
}

function anthropicUrl(base) {
  const b = String(base || '').replace(/\/+$/, '');
  return (/\/v\d+$/.test(b) ? b : b + '/v1') + '/messages';
}

async function callOpenAI(cfg, system, user, opts, signal) {
  const res = await fetch(openaiUrl(cfg.baseUrl), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + cfg.token },
    body: JSON.stringify({
      model: cfg.model,
      temperature: opts.temperature == null ? 0.3 : opts.temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
    signal,
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error('LLM_HTTP_' + res.status + ': ' + t.slice(0, 160));
  }
  const data = await res.json();
  const content = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
  return parseLoose(content);
}

async function callAnthropic(cfg, system, user, opts, signal) {
  const res = await fetch(anthropicUrl(cfg.baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': cfg.token,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: cfg.model,
      max_tokens: opts.maxTokens || 1600,
      temperature: opts.temperature == null ? 0.3 : opts.temperature,
      system,
      messages: [{ role: 'user', content: user }],
    }),
    signal,
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error('LLM_HTTP_' + res.status + ': ' + t.slice(0, 160));
  }
  const data = await res.json();
  let content = '';
  if (data && Array.isArray(data.content)) {
    content = data.content.filter((c) => c && c.type === 'text').map((c) => c.text || '').join('\n');
  }
  return parseLoose(content);
}

function parseLoose(s) {
  if (!s) throw new Error('LLM_EMPTY');
  try { return JSON.parse(s); } catch (e) { /* next */ }
  const i = s.indexOf('{');
  const j = s.lastIndexOf('}');
  if (i >= 0 && j > i) {
    try { return JSON.parse(s.slice(i, j + 1)); } catch (e) { /* next */ }
  }
  throw new Error('LLM_BAD_JSON');
}

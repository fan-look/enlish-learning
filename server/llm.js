// 轻量 LLM 客户端：OpenAI 兼容协议（默认 DeepSeek）。
// 环境变量：DEEPSEEK_API_KEY 或 LLM_API_KEY；LLM_BASE_URL；LLM_MODEL

const KEY = process.env.LLM_API_KEY || process.env.DEEPSEEK_API_KEY || '';
const BASE = (process.env.LLM_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
const MODEL = process.env.LLM_MODEL || 'deepseek-chat';

export function llmEnabled() { return Boolean(KEY); }
export function llmModel() { return MODEL; }

export async function chatJSON(system, user, opts = {}) {
  if (!KEY) throw new Error('NO_LLM_KEY');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs || 45000);
  try {
    const res = await fetch(BASE + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + KEY },
      body: JSON.stringify({
        model: MODEL,
        temperature: opts.temperature == null ? 0.3 : opts.temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      throw new Error('LLM_HTTP_' + res.status + ': ' + t.slice(0, 160));
    }
    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '';
    return parseLoose(content);
  } finally {
    clearTimeout(timer);
  }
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

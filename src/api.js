const TOKEN_KEY = 'lingoscene_token';
const LEGACY_TOKEN_KEY = 'vegas_token';
let token = '';
try {
  token = localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY) || '';
} catch (e) { /* ignore */ }

export function getToken() { return token; }
export function setToken(next) {
  token = next ? String(next) : '';
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(LEGACY_TOKEN_KEY);
    }
  } catch (e) { /* ignore */ }
}
export function clearToken() { setToken(''); }

async function req(method, url, body) {
  const opts = { method, headers: {} };
  if (token) opts.headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(url, opts);
  } catch (e) {
    throw new Error('连不上后端服务 —— 先确认 npm run server 已经启动');
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* not json */ }
  if (!res.ok) {
    const err = new Error((data && (data.message || data.error)) || ('请求失败 ' + res.status));
    err.status = res.status;
    err.code = data && data.error;
    throw err;
  }
  return data;
}

function withScenario(url, scenarioId) {
  if (!scenarioId) return url;
  return url + (url.includes('?') ? '&' : '?') + 'scenario=' + encodeURIComponent(scenarioId);
}

export const state = () => req('GET', '/api/state');

// ---------- 场景 ----------
export const scenarios = () => req('GET', '/api/scenarios');
export const scenario = (id) => req('GET', '/api/scenarios/' + encodeURIComponent(id));
export const setActiveScenario = (id) => req('POST', '/api/scenarios/active', { id });
export const addScenario = (scenarioObj, activate) => req('POST', '/api/scenarios', { scenario: scenarioObj, activate: Boolean(activate) });
export const deleteScenario = (id) => req('DELETE', '/api/scenarios/' + encodeURIComponent(id));

// ---------- 每日内容 ----------
export const days = (scenarioId) => req('GET', withScenario('/api/days', scenarioId));
export const day = (id, scenarioId) => req('GET', withScenario('/api/days/' + id, scenarioId));
export const discover = (id, answers, scenarioId) => req('POST', '/api/days/' + id + '/discover', { answers, scenario: scenarioId || undefined });
export const grade = (id, text, scenarioId) => req('POST', '/api/days/' + id + '/grade', { text, scenario: scenarioId || undefined });
export const complete = (id, scenarioId) => req('POST', '/api/days/' + id + '/complete', { scenario: scenarioId || undefined });
export const review = (results) => req('POST', '/api/review/submit', { results });
export const reset = () => req('POST', '/api/reset', {});
export const settings = () => req('GET', '/api/settings');
export const saveSettings = (body) => req('POST', '/api/settings', body);
export const testSettings = (body) => req('POST', '/api/settings/test', body);

// ---------- 定级测评 ----------
export const placement = () => req('GET', '/api/placement');
export const submitPlacement = (answers) => req('POST', '/api/placement/submit', { answers });

// ---------- 单词本 ----------
export const words = () => req('GET', '/api/words');
export const addWord = (w) => req('POST', '/api/words/add', w);
export const removeWord = (id) => req('POST', '/api/words/remove', { id });
export const learnWords = (results) => req('POST', '/api/words/learn', { results });
export const reviewWords = (results) => req('POST', '/api/words/review', { results });

// ---------- 账号 & 同步 ----------
export const me = () => req('GET', '/api/auth/me');
export const register = (username, password) => req('POST', '/api/auth/register', { username, password });
export const login = (username, password) => req('POST', '/api/auth/login', { username, password });
export const keyLogin = (key) => req('POST', '/api/auth/key', { key });
export const logout = () => req('POST', '/api/auth/logout', {});
export const rotateKey = () => req('POST', '/api/auth/rotate-key', {});
export const pushLocal = () => req('POST', '/api/sync/push-local', {});
export const syncPull = () => req('GET', '/api/sync/pull');
export const syncPush = (stateObj) => req('POST', '/api/sync/push', { state: stateObj });

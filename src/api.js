async function req(method, url, body) {
  const opts = { method, headers: {} };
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
  if (!res.ok) throw new Error((data && (data.message || data.error)) || ('请求失败 ' + res.status));
  return data;
}

export const state = () => req('GET', '/api/state');
export const days = () => req('GET', '/api/days');
export const day = (id) => req('GET', '/api/days/' + id);
export const discover = (id, answers) => req('POST', '/api/days/' + id + '/discover', { answers });
export const grade = (id, text) => req('POST', '/api/days/' + id + '/grade', { text });
export const complete = (id) => req('POST', '/api/days/' + id + '/complete', {});
export const review = (results) => req('POST', '/api/review/submit', { results });
export const reset = () => req('POST', '/api/reset', {});
export const settings = () => req('GET', '/api/settings');
export const saveSettings = (body) => req('POST', '/api/settings', body);
export const testSettings = (body) => req('POST', '/api/settings/test', body);

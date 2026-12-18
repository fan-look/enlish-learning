// 多场景 / 自定义场景 / 旧数据迁移 / MCP stdio 回归测试
// 用法：先在独立端口和临时 DATA_DIR 启动服务，再 node scripts/scenario-test.mjs
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const BASE = process.env.BASE || 'http://localhost:8791';
let pass = 0;
let fail = 0;
const failures = [];

function check(name, cond, extra) {
  if (cond) { pass += 1; console.log('  ✓ ' + name); }
  else { fail += 1; failures.push(name); console.log('  ✗ ' + name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); }
}

async function call(method, p, body, token) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + p, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  let data = null;
  try { data = await res.json(); } catch (e) { /* ignore */ }
  return { status: res.status, data };
}

const custom = {
  id: 'customs-test',
  title: '测试海关场景',
  tag: '测试',
  level: 'A2–B1',
  subtitle: '两天测试场景',
  description: '用于回归测试的自定义场景',
  days: [
    {
      tag: '第一天',
      title: '申报单',
      subtitle: '填表',
      material: {
        kind: 'paper', label: 'FORM', title: 'Declaration',
        body: 'All arriving travelers must complete one declaration form.',
        glosses: { declaration: '申报单' },
      },
      discover: {
        prompts: [{ zh: '这个需要申报吗？', native: 'Do I need to declare this?', note: 'declare + 物品', accept: ['declare'] }],
      },
      write: { brief: '写一段短信说明申报事项', checklist: ['说明要申报'], minWords: 20, maxWords: 60 },
      takeaway: [
        { en: 'Do I need to declare this?', zh: '这个需要申报吗？', note: 'declare + 物品' },
        { en: 'I have nothing to declare.', zh: '我没有要申报的。', note: 'nothing to declare 高频' },
      ],
    },
    {
      tag: '第二天',
      title: '海关问话',
      subtitle: '回答来意',
      material: {
        kind: 'sms', title: 'Officer text',
        body: 'Please have your passport and return ticket ready at the counter.',
        glosses: { 'return ticket': '返程机票' },
      },
      discover: {
        prompts: [{ zh: '我是来旅游的。', native: "I'm here on vacation.", note: 'on vacation 表目的', accept: ['vacation'] }],
      },
      write: { brief: '写一段回答说明旅行计划', checklist: ['说明来意', '说明停留时间'], minWords: 20, maxWords: 60 },
      takeaway: [{ en: "I'm here on vacation.", zh: '我是来旅游的。', note: 'on vacation 表目的' }],
    },
  ],
};

// ---------- 1) 内置场景 ----------
let r = await call('GET', '/api/state');
const sc0 = (r.data.scenarios || []);
check('GET /api/state 内置 3 个场景（vegas/office/cafe）',
  r.status === 200 && sc0.length === 3 && sc0.map((s) => s.id).join(',') === 'vegas,office,cafe',
  sc0.map((s) => s.id));
check('场景摘要带天数与进度：vegas 7 天 / office 4 天 / cafe 4 天',
  sc0[0].dayCount === 7 && sc0[1].dayCount === 4 && sc0[2].dayCount === 4 && sc0.every((s) => s.doneCount === 0 && s.nextDay === 1 && s.days.length === s.dayCount),
  sc0.map((s) => [s.id, s.dayCount, s.nextDay]));
check('默认 activeScenario = vegas 且 customScenarios 为空',
  r.data.activeScenario === 'vegas' && Array.isArray(r.data.state.customScenarios) && r.data.state.customScenarios.length === 0,
  { active: r.data.activeScenario, custom: r.data.state.customScenarios });

r = await call('GET', '/api/days?scenario=office');
check('GET /api/days?scenario=office 返回 4 天且标题为职场新人周',
  r.status === 200 && r.data.scenarioId === 'office' && r.data.days.length === 4 && r.data.scenario.title === '职场新人周',
  { id: r.data.scenarioId, n: r.data.days && r.data.days.length });
r = await call('GET', '/api/days?scenario=cafe');
check('GET /api/days?scenario=cafe 返回 4 天', r.status === 200 && r.data.scenarioId === 'cafe' && r.data.days.length === 4, r.data.scenarioId);
r = await call('GET', '/api/days?scenario=not-exist');
check('不存在的场景 → 404 no_such_scenario', r.status === 404 && r.data.error === 'no_such_scenario', r.data);
r = await call('GET', '/api/days');
check('不传 scenario 默认使用激活场景 vegas（7 天）', r.status === 200 && r.data.scenarioId === 'vegas' && r.data.days.length === 7, r.data.scenarioId);

r = await call('GET', '/api/days/1?scenario=office');
check('GET /api/days/1?scenario=office 返回入职欢迎信', r.status === 200 && r.data.day.title === '入职欢迎信' && r.data.scenario.id === 'office', r.data.day && r.data.day.title);

// ---------- 2) 切换活跃场景 ----------
r = await call('POST', '/api/scenarios/active', { id: 'office' });
check('切换激活场景为 office', r.status === 200 && r.data.activeScenario === 'office' && r.data.state.activeScenario === 'office', r.data && r.data.activeScenario);
r = await call('GET', '/api/days');
check('切换后 GET /api/days 默认返回 office（4 天）', r.status === 200 && r.data.scenarioId === 'office' && r.data.days.length === 4, r.data.scenarioId);
r = await call('POST', '/api/scenarios/active', { id: 'nope' });
check('切换到不存在的场景 → 404', r.status === 404 && r.data.error === 'no_such_scenario', r.data);
await call('POST', '/api/scenarios/active', { id: 'vegas' });

// ---------- 3) 自定义场景权限与校验 ----------
r = await call('POST', '/api/scenarios', { scenario: custom });
check('匿名添加自定义场景 → 401', r.status === 401, r.status);

const uname = 'sc_' + Date.now().toString(36);
r = await call('POST', '/api/auth/register', { username: uname, password: 'secret123' });
check('注册测试账号成功', r.status === 200 && r.data.token && r.data.user.projectKey, r.data && r.data.error);
const token = r.data.token;
const key = r.data.user.projectKey;

r = await call('POST', '/api/scenarios', { scenario: { ...custom, id: 'vegas' } }, key);
check('自定义场景占用内置 id → 400 builtin_id', r.status === 400 && r.data.error === 'builtin_id', r.data);
r = await call('POST', '/api/scenarios', { scenario: { id: 'customs-test', title: '缺' } }, key);
check('缺少 days → 400', r.status === 400 && r.data.error === 'bad_days', r.data);
r = await call('POST', '/api/scenarios', { scenario: { ...custom, days: [{ ...custom.days[0], material: { kind: 'paper', body: '' } }] } }, key);
check('material.body 为空 → 400 bad_material', r.status === 400 && r.data.error === 'bad_material', r.data);
r = await call('POST', '/api/scenarios', { scenario: { ...custom, id: 'Bad ID!' } }, key);
check('id 自动规范化为 slug（Bad ID! → bad-id）', r.status === 200 && r.data.scenario.id === 'bad-id', r.data && r.data.scenario && r.data.scenario.id);
if (r.status === 200) await call('DELETE', '/api/scenarios/bad-id', undefined, key);

r = await call('POST', '/api/scenarios', { scenario: custom }, key);
check('项目 key 添加自定义场景成功（created=true，2 天，source=custom）',
  r.status === 200 && r.data.created === true && r.data.scenario.id === 'customs-test' && r.data.scenario.dayCount === 2 && r.data.scenario.source === 'custom',
  r.data && (r.data.message || r.data.scenario));
check('添加后默认不改变 activeScenario（仍 vegas）', r.data.state && r.data.state.activeScenario === 'vegas', r.data.state && r.data.state.activeScenario);
check('state.customScenarios 落在账号里且匿名 local 看不到',
  r.data.state.state.customScenarios.length === 1 && r.data.state.state.customScenarios[0].id === 'customs-test',
  r.data.state.state.customScenarios.map((s) => s.id));

r = await call('GET', '/api/state');
const listAnon = r.data.scenarios || [];
check('匿名用户仍只见 3 个内置场景', listAnon.length === 3 && !listAnon.some((s) => s.id === 'customs-test'), listAnon.map((s) => s.id));

r = await call('GET', '/api/scenarios', undefined, token);
const mine = (r.data.scenarios || []).find((s) => s.id === 'customs-test');
check('账号列表包含 customs-test 且带 2 天摘要', Boolean(mine) && mine.dayCount === 2 && mine.days.length === 2 && mine.days[0].title === '申报单', mine && mine.days);

// ---------- 4) 自定义场景学习流程 ----------
r = await call('GET', '/api/days?scenario=customs-test', undefined, token);
check('自定义场景 days 接口返回 2 天', r.status === 200 && r.data.scenarioId === 'customs-test' && r.data.days.length === 2 && r.data.scenario.title === '测试海关场景', r.data && r.data.days);
r = await call('GET', '/api/days/1?scenario=customs-test', undefined, token);
check('自定义场景 Day 1 返回申报单', r.status === 200 && r.data.day.title === '申报单' && r.data.day.material.kind === 'paper', r.data && r.data.day && r.data.day.title);
r = await call('POST', '/api/days/1/discover', { answers: ['Do I need to declare this'], scenario: 'customs-test' }, token);
check('自定义场景抓表达：返回 native 与点评', r.status === 200 && r.data.items.length === 1 && r.data.items[0].native === 'Do I need to declare this?' && r.data.items[0].verdict, r.data);

r = await call('POST', '/api/days/1/grade', {
  text: 'Hello, I need to declare some fruit and gifts in my bag. Please let me know how to fill in the form.',
  scenario: 'customs-test',
}, token);
const graded = r.status === 200 ? r.data : null;
check('自定义场景批改成功（演示模式）', Boolean(graded) && graded.feedback && graded.feedback.demo === true && graded.scenarioId === 'customs-test', r.data && r.data.error);
check('进度写入 customs-test:1 而不是覆盖其他场景', Boolean(graded) && graded.state.state.days['customs-test'] === undefined && graded.state.state.days['customs-test:1'] && graded.state.state.days['customs-test:1'].status === 'graded' && !graded.state.state.days['1'], graded && Object.keys(graded.state.state.days));
const ex1 = graded ? graded.state.state.expressions.find((e) => e.id === 'customs-test:d1-1') : null;
const ex2 = graded ? graded.state.state.expressions.find((e) => e.id === 'customs-test:d1-2') : null;
check('takeaway 进表达本，id 带场景前缀且带 scenarioId', Boolean(ex1 && ex2) && ex1.scenarioId === 'customs-test' && ex1.day === 1 && ex1.en === 'Do I need to declare this?', graded && graded.state.state.expressions.map((e) => e.id));
check('CEFR 历史记录带 scenarioId', Boolean(graded) && graded.state.state.cefr.history.slice(-1)[0].scenarioId === 'customs-test', graded && graded.state.state.cefr.history.slice(-1));

r = await call('POST', '/api/days/1/complete', { scenario: 'customs-test' }, token);
check('完成自定义场景 Day 1', r.status === 200 && r.data.state.state.days['customs-test:1'].status === 'done', r.status);
r = await call('GET', '/api/scenarios', undefined, token);
const afterDone = (r.data.scenarios || []).find((s) => s.id === 'customs-test');
check('场景摘要进度更新为 1/2 且 nextDay=2', afterDone && afterDone.doneCount === 1 && afterDone.nextDay === 2, afterDone && { done: afterDone.doneCount, next: afterDone.nextDay });

r = await call('GET', '/api/days?scenario=vegas', undefined, token);
check('vegas 进度与自定义场景互不影响（vegas 仍 7 天，无 vegas:1）', r.status === 200 && r.data.days.length === 7, r.data && r.data.days && r.data.days.length);
r = await call('GET', '/api/state', undefined, token);
check('账号 vegas:1 未因自定义场景批改而产生', !r.data.state.days['vegas:1'], Object.keys(r.data.state.days));

// ---------- 5) 同步接口与旧数据迁移 ----------
r = await call('GET', '/api/sync/pull', undefined, key);
check('sync/pull 含 activeScenario / customScenarios', r.status === 200 && r.data.state.activeScenario === 'vegas' && r.data.state.customScenarios.length === 1, r.data.state && { active: r.data.state.activeScenario, n: r.data.state.customScenarios.length });
const pulled = r.data.state;
pulled.days['vegas:1'] = pulled.days['customs-test:1'];
delete pulled.days['customs-test:1'];
pulled.days['2'] = { status: 'graded', score: 50, writing: 'old' };
pulled.expressions.push({ id: 'd1-1', day: 1, en: 'old expression', zh: '旧表达', note: '', stage: 1, due: '2099-01-01' });
r = await call('POST', '/api/sync/push', { state: pulled }, token);
const pushed = r.status === 200 ? r.data.state.state : null;
check('sync/push 旧单场景数据自动迁移：days "2" → "vegas:2"，"1" 保留含义', r.status === 200 && Boolean(pushed.days['vegas:2']) && !pushed.days['2'] && Boolean(pushed.days['vegas:1']), pushed && Object.keys(pushed.days));
check('旧表达 id d1-1 → vegas:d1-1 且补 scenarioId', Boolean(pushed) && pushed.expressions.some((e) => e.id === 'vegas:d1-1' && e.scenarioId === 'vegas') && !pushed.expressions.some((e) => e.id === 'd1-1'), pushed && pushed.expressions.map((e) => e.id));
check('sync/push 保留 customScenarios', Boolean(pushed) && pushed.customScenarios.length === 1, pushed && pushed.customScenarios.length);

// ---------- 6) 覆盖更新 / 激活 / 删除 ----------
const updated = JSON.parse(JSON.stringify(custom));
updated.title = '测试海关场景 v2';
r = await call('POST', '/api/scenarios', { scenario: updated, activate: true }, token);
check('同 id 再次提交是覆盖更新并 activate 切为当前场景', r.status === 200 && r.data.created === false && r.data.scenario.title === '测试海关场景 v2' && r.data.state.activeScenario === 'customs-test', r.data && { created: r.data.created, active: r.data.state && r.data.state.activeScenario });
r = await call('GET', '/api/days', undefined, token);
check('激活后默认 days 返回 customs-test（2 天）', r.status === 200 && r.data.scenarioId === 'customs-test' && r.data.days.length === 2, r.data && r.data.scenarioId);

r = await call('DELETE', '/api/scenarios/vegas', undefined, token);
check('删除内置场景 → 400 builtin_scenario', r.status === 400 && r.data.error === 'builtin_scenario', r.data);
r = await call('DELETE', '/api/scenarios/customs-test', undefined, token);
check('删除自定义场景成功且 activeScenario 回落到 vegas', r.status === 200 && r.data.removed === true && r.data.state.activeScenario === 'vegas', r.data && { removed: r.data.removed, active: r.data.state && r.data.state.activeScenario });
check('删除后清理该场景进度与表达',
  !Object.keys(r.data.state.state.days).some((k) => k.startsWith('customs-test:')) && !r.data.state.state.expressions.some((e) => e.scenarioId === 'customs-test'),
  { days: Object.keys(r.data.state.state.days), ex: r.data.state.state.expressions.map((e) => e.id) });
check('删除后场景列表不再包含 customs-test', !r.data.state.scenarios.some((s) => s.id === 'customs-test'), r.data.state.scenarios.map((s) => s.id));
r = await call('DELETE', '/api/scenarios/customs-test', undefined, token);
check('重复删除 → 404 no_such_scenario', r.status === 404 && r.data.error === 'no_such_scenario', r.data);

// ---------- 7) MCP stdio server ----------
function startMcp() {
  const child = spawn(process.execPath, [path.join(ROOT, 'integrations', 'mcp-server.mjs')], {
    env: { ...process.env, LINGOSCENE_URL: BASE, LINGOSCENE_PROJECT_KEY: key },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const pending = new Map();
  let seq = 0;
  const rl = readline.createInterface({ input: child.stdout });
  rl.on('line', (line) => {
    let msg;
    try { msg = JSON.parse(line); } catch (e) { return; }
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  });
  child.stderr.on('data', () => {});
  return {
    request(method, params) {
      seq += 1;
      const id = seq;
      const payload = { jsonrpc: '2.0', id, method };
      if (params !== undefined) payload.params = params;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve });
        child.stdin.write(JSON.stringify(payload) + '\n');
        setTimeout(() => {
          if (pending.has(id)) { pending.delete(id); reject(new Error('MCP timeout: ' + method)); }
        }, 8000);
      });
    },
    notify(method, params) {
      const payload = { jsonrpc: '2.0', method };
      if (params !== undefined) payload.params = params;
      child.stdin.write(JSON.stringify(payload) + '\n');
    },
    close() { try { child.stdin.end(); } catch (e) {} setTimeout(() => { try { child.kill(); } catch (e) {} }, 100); },
  };
}

const mcp = startMcp();
try {
  let m = await mcp.request('initialize', { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'scenario-test', version: '1.0.0' } });
  check('MCP initialize 返回 serverInfo 与 tools 能力', Boolean(m.result) && m.result.serverInfo.name === 'lingoscene' && m.result.capabilities.tools !== undefined, m.error || m.result);
  mcp.notify('notifications/initialized');
  m = await mcp.request('tools/list');
  const names = (m.result && m.result.tools || []).map((t) => t.name);
  check('MCP tools/list 含 5 个工具', ['list_scenarios', 'add_scenario', 'delete_scenario', 'set_active_scenario', 'get_learning_profile'].every((n) => names.includes(n)), names);

  m = await mcp.request('tools/call', { name: 'list_scenarios', arguments: {} });
  const listed = JSON.parse(m.result.content[0].text);
  check('MCP list_scenarios 返回 3 个内置场景', listed.scenarios.length === 3 && listed.scenarios.every((s) => s.source === 'builtin') && listed.activeScenario === 'vegas', listed.scenarios.map((s) => s.id));

  const mcpScenario = JSON.parse(JSON.stringify(custom));
  mcpScenario.id = 'mcp-customs';
  mcpScenario.title = 'MCP 添加的场景';
  m = await mcp.request('tools/call', { name: 'add_scenario', arguments: { scenario: mcpScenario, activate: true } });
  const added = JSON.parse(m.result.content[0].text);
  check('MCP add_scenario 成功创建并激活', !m.result.isError && added.created === true && added.scenario.id === 'mcp-customs' && added.activeScenario === 'mcp-customs', m.result.content[0].text.slice(0, 200));

  m = await mcp.request('tools/call', { name: 'list_scenarios', arguments: {} });
  const listed2 = JSON.parse(m.result.content[0].text);
  check('MCP list_scenarios 能看到新场景与激活状态', listed2.scenarios.length === 4 && listed2.scenarios.some((s) => s.id === 'mcp-customs') && listed2.activeScenario === 'mcp-customs', listed2.scenarios.map((s) => s.id));

  m = await mcp.request('tools/call', { name: 'get_learning_profile', arguments: {} });
  const prof = JSON.parse(m.result.content[0].text);
  check('MCP get_learning_profile 返回档案与场景进度', !m.result.isError && prof.cefr && Array.isArray(prof.scenarios) && prof.scenarios.length === 4 && prof.activeScenario === 'mcp-customs', prof && prof.scenarios);

  m = await mcp.request('tools/call', { name: 'set_active_scenario', arguments: { id: 'cafe' } });
  const act = JSON.parse(m.result.content[0].text);
  check('MCP set_active_scenario 切换为 cafe', !m.result.isError && act.activeScenario === 'cafe', m.result.content[0].text.slice(0, 120));

  m = await mcp.request('tools/call', { name: 'add_scenario', arguments: { scenario: { ...mcpScenario, id: 'vegas' } } });
  check('MCP add_scenario 使用内置 id 返回 isError', m.result.isError === true && /内置场景/.test(m.result.content[0].text), m.result.content[0].text.slice(0, 160));

  m = await mcp.request('tools/call', { name: 'delete_scenario', arguments: { id: 'mcp-customs' } });
  const del = JSON.parse(m.result.content[0].text);
  check('MCP delete_scenario 删除成功', !m.result.isError && del.removed === true && del.deletedId === 'mcp-customs', m.result.content[0].text.slice(0, 160));

  m = await mcp.request('tools/call', { name: 'no_such_tool', arguments: {} });
  check('MCP 未知工具 → JSON-RPC -32602', m.error && m.error.code === -32602, m.error);

  m = await mcp.request('no/such/method');
  check('MCP 未知方法 → JSON-RPC -32601', m.error && m.error.code === -32601, m.error);
} finally {
  mcp.close();
}

// 收尾：账号数据清理（关键字/场景已删，无需额外操作）
console.log('\n' + (fail ? 'FAILED' : 'ALL PASSED') + ': ' + pass + ' passed, ' + fail + ' failed');
if (fail) { console.log('Failures: ' + failures.join(' | ')); process.exit(1); }

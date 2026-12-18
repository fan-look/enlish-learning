#!/usr/bin/env node
// 语景 LingoScene MCP server（stdio、零依赖）
// 环境变量：
//   LINGOSCENE_URL            服务地址，默认 http://localhost:8787
//   LINGOSCENE_PROJECT_KEY    项目 key（pk_...，在网页右上角「登录 / 同步」里复制）
import readline from 'node:readline';

const BASE = (process.env.LINGOSCENE_URL || 'http://localhost:8787').replace(/\/+$/, '');
const KEY = (process.env.LINGOSCENE_PROJECT_KEY || '').trim();

function log(...args) {
  console.error('[lingoscene-mcp]', ...args);
}

const AUTH_HINT = '需要有效的项目 key：请设置环境变量 LINGOSCENE_PROJECT_KEY（在语景网页右上角「登录 / 同步」里复制 pk_ 开头的项目 key）。';

async function callApi(method, path, body) {
  const headers = {};
  if (KEY) headers.Authorization = 'Bearer ' + KEY;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (e) {
    throw new Error('连不上语景服务 ' + BASE + '：' + (e && e.message ? e.message : e) + '（确认 npm start 已启动）');
  }
  let data = null;
  try { data = await res.json(); } catch (e) { /* not json */ }
  if (!res.ok) {
    const raw = (data && (data.message || data.error)) || ('请求失败 ' + res.status);
    if (res.status === 401) throw new Error(AUTH_HINT + '（服务端返回：' + raw + '）');
    throw new Error(raw);
  }
  return data;
}

const TOOLS = [
  {
    name: 'list_scenarios',
    description: '列出语景 LingoScene 的全部学习场景（内置 vegas / office / cafe 以及当前账号的自定义场景），包含每天摘要、完成进度与下一个待学日。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    async run() {
      const data = await callApi('GET', '/api/scenarios');
      return {
        activeScenario: data.activeScenario,
        scenarios: (data.scenarios || []).map((s) => ({
          id: s.id,
          title: s.title,
          tag: s.tag,
          level: s.level,
          subtitle: s.subtitle,
          source: s.source,
          dayCount: s.dayCount,
          doneCount: s.doneCount,
          nextDay: s.nextDay,
          days: s.days,
        })),
      };
    },
  },
  {
    name: 'add_scenario',
    description: '给当前账号添加（或同 id 覆盖更新）一个自定义英语学习场景。scenario 需包含 id、title、days[]；每天含 material、discover.prompts、write、takeaway。完整 schema 见仓库 integrations/skill/SKILL.md。',
    inputSchema: {
      type: 'object',
      properties: {
        scenario: {
          type: 'object',
          description: '场景对象：{ id, title, tag?, level?, subtitle?, description?, days: [{ tag?, title, subtitle?, material, discover: { prompts: [...] }, write, takeaway }] }',
        },
        activate: { type: 'boolean', description: '添加后是否立即设为当前活跃场景' },
      },
      required: ['scenario'],
      additionalProperties: false,
    },
    async run(args) {
      const scenario = args && args.scenario;
      if (!scenario || typeof scenario !== 'object' || Array.isArray(scenario)) {
        throw new Error('缺少 scenario 对象');
      }
      const data = await callApi('POST', '/api/scenarios', { scenario, activate: args.activate === true });
      return {
        ok: data.ok,
        created: data.created,
        scenario: data.scenario,
        activeScenario: data.state && data.state.activeScenario,
        message: (data.created ? '已创建' : '已更新') + '自定义场景「' + (data.scenario ? data.scenario.title : scenario.title) + '」',
      };
    },
  },
  {
    name: 'delete_scenario',
    description: '删除当前账号的一个自定义场景（连同该场景下的每日进度和收藏表达）。内置场景不可删除。',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: '自定义场景 id' } },
      required: ['id'],
      additionalProperties: false,
    },
    async run(args) {
      const id = args && args.id ? String(args.id) : '';
      if (!id) throw new Error('缺少场景 id');
      const data = await callApi('DELETE', '/api/scenarios/' + encodeURIComponent(id));
      return { ok: data.ok, removed: data.removed, deletedId: id, activeScenario: data.state && data.state.activeScenario };
    },
  },
  {
    name: 'set_active_scenario',
    description: '把某个已存在的场景设为当前账号的活跃场景。',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string', description: '场景 id' } },
      required: ['id'],
      additionalProperties: false,
    },
    async run(args) {
      const id = args && args.id ? String(args.id) : '';
      if (!id) throw new Error('缺少场景 id');
      const data = await callApi('POST', '/api/scenarios/active', { id });
      return { ok: data.ok, activeScenario: data.activeScenario };
    },
  },
  {
    name: 'get_learning_profile',
    description: '读取当前账号的学习档案摘要：CEFR 级别、写作三维分、定级结果、单词本统计、待复习数量以及各场景进度。',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    async run() {
      const data = await callApi('GET', '/api/state');
      const st = data.state || {};
      return {
        today: data.today,
        mode: data.mode,
        activeScenario: data.activeScenario,
        cefr: st.cefr || null,
        skills: st.skills || null,
        placement: st.placement || null,
        wordsSummary: data.wordsSummary || null,
        dueExpressions: (data.due || []).length,
        expressionTotal: (st.expressions || []).length,
        scenarios: (data.scenarios || []).map((s) => ({
          id: s.id, title: s.title, doneCount: s.doneCount, dayCount: s.dayCount, nextDay: s.nextDay,
        })),
      };
    },
  },
];

const TOOL_MAP = new Map(TOOLS.map((t) => [t.name, t]));

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + '\n');
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined && msg.id !== null;
  const method = msg.method;
  if (!method || typeof method !== 'string') {
    if (hasId) send({ jsonrpc: '2.0', id: msg.id, error: { code: -32600, message: 'Invalid Request' } });
    return;
  }
  if (!hasId) return; // 通知不需要回复

  const id = msg.id;
  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'lingoscene', version: '1.0.0' },
      },
    });
    return;
  }
  if (method === 'ping') {
    send({ jsonrpc: '2.0', id, result: {} });
    return;
  }
  if (method === 'tools/list') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        tools: TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })),
      },
    });
    return;
  }
  if (method === 'tools/call') {
    const params = msg.params && typeof msg.params === 'object' ? msg.params : {};
    const tool = TOOL_MAP.get(params.name);
    if (!tool) {
      send({ jsonrpc: '2.0', id, error: { code: -32602, message: 'Unknown tool: ' + String(params.name || '') } });
      return;
    }
    try {
      const out = await tool.run(params.arguments && typeof params.arguments === 'object' ? params.arguments : {});
      send({ jsonrpc: '2.0', id, result: { content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] } });
    } catch (e) {
      send({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: '错误：' + String((e && e.message) || e) }], isError: true },
      });
    }
    return;
  }
  if (method === 'resources/list') {
    send({ jsonrpc: '2.0', id, result: { resources: [] } });
    return;
  }
  if (method === 'prompts/list') {
    send({ jsonrpc: '2.0', id, result: { prompts: [] } });
    return;
  }
  send({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found: ' + method } });
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const text = line.trim();
  if (!text) return;
  let msg;
  try {
    msg = JSON.parse(text);
  } catch (e) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
    return;
  }
  if (Array.isArray(msg)) {
    Promise.all(msg.map((m) => handleMessage(m))).catch((e) => log('batch failed:', e));
    return;
  }
  handleMessage(msg).catch((e) => log('handler failed:', e));
});
rl.on('close', () => { process.exit(0); });
log('started · BASE=' + BASE + (KEY ? ' · key=已配置' : ' · key=未配置'));

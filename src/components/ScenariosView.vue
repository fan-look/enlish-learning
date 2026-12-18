<script setup>
import { ref, computed } from 'vue';
import * as api from '../api.js';

const props = defineProps({ payload: Object, account: Object });
const emit = defineEmits(['open', 'updated', 'login']);

const list = computed(() => props.payload.scenarios || []);
const onlyMine = ref(false);
const err = ref('');
const busyId = ref('');
const showGuide = ref(false);

const builtinCount = computed(() => list.value.filter((s) => s.source !== 'custom').length);
const customCount = computed(() => list.value.filter((s) => s.source === 'custom').length);
const shown = computed(() => (onlyMine.value ? list.value.filter((s) => s.source === 'custom') : list.value));
const completed = computed(() => list.value.filter((s) => s.dayCount > 0 && s.doneCount === s.dayCount).length);
const activeId = computed(() => props.payload.activeScenario || 'vegas');

function pct(sc) {
  if (!sc.dayCount) return 0;
  return Math.max(0, Math.min(100, Math.round((sc.doneCount / sc.dayCount) * 100)));
}

function open(sc) {
  emit('open', sc.id);
}

async function remove(sc) {
  if (typeof window !== 'undefined') {
    const ok = window.confirm('删除自定义场景「' + sc.title + '」？它在这个场景下的进度和收藏表达也会一起删除。');
    if (!ok) return;
  }
  err.value = '';
  busyId.value = sc.id;
  try {
    const res = await api.deleteScenario(sc.id);
    emit('updated', res.state);
  } catch (e) {
    err.value = e.message || '删除失败';
  }
  busyId.value = '';
}
</script>

<template>
  <section class="hero sc-hero">
    <div class="hero-kicker">LINGOSCENE · MULTI-SCENARIO ENGLISH</div>
    <h1 class="hero-title sc-hero-title">语景</h1>
    <p class="hero-sub">选一个场景，把英语真的用一遍。每天读一份真实材料、写一段回复、带走五个表达；也可以让 Skill 或 MCP 帮你加自己的场景。</p>
    <div class="hero-stats sc-hero-stats">
      <div class="hs"><b>{{ list.length }}</b><span>可选场景</span></div>
      <div class="hs"><b>{{ builtinCount }}/{{ customCount }}</b><span>内置 / 自定义</span></div>
      <div class="hs"><b :class="{ hot: completed > 0 }">{{ completed }}</b><span>已走完场景</span></div>
      <div class="hs"><b>{{ payload.state.cefr.level || '—' }}</b><span>当前级别</span></div>
    </div>
  </section>

  <section>
    <div class="sec-head">
      <h2 class="sec-title">选择场景</h2>
      <div class="sc-tabs">
        <button type="button" class="chip sc-tab" :class="{ next: !onlyMine }" @click="onlyMine = false">全部 {{ list.length }}</button>
        <button type="button" class="chip sc-tab" :class="{ next: onlyMine }" @click="onlyMine = true">我添加的 {{ customCount }}</button>
      </div>
    </div>

    <div v-if="err" class="err-line">{{ err }}</div>

    <div v-if="shown.length" class="scenario-grid">
      <article
        v-for="sc in shown"
        :key="sc.id"
        class="scenario-card"
        :class="{ active: sc.id === activeId, custom: sc.source === 'custom' }"
      >
        <div class="sc-top">
          <span class="chip">{{ sc.tag }}</span>
          <span class="chip">{{ sc.level }}</span>
          <span class="chip" :class="{ done: sc.source === 'custom' }">{{ sc.source === 'custom' ? '自定义' : '内置' }}</span>
          <span v-if="sc.id === activeId" class="chip next">上次在学</span>
        </div>
        <button type="button" class="sc-body" @click="open(sc)">
          <div class="sc-title">{{ sc.title }}</div>
          <div class="sc-sub">{{ sc.subtitle }}</div>
          <div class="sc-desc">{{ sc.description }}</div>
          <div class="sc-progress">
            <span class="sc-bar"><i :style="{ width: pct(sc) + '%' }"></i></span>
            <span class="sc-pct">{{ sc.doneCount }}/{{ sc.dayCount }} 天</span>
          </div>
          <div class="sc-foot">
            <span v-if="sc.nextDay" class="sc-next">下一个：Day {{ sc.nextDay }} · {{ (sc.days.find((d) => d.id === sc.nextDay) || {}).title || '' }}</span>
            <span v-else class="sc-next done">这个场景已经走完</span>
            <span class="sc-go">进入场景 →</span>
          </div>
        </button>
        <div v-if="sc.source === 'custom'" class="sc-actions">
          <button type="button" class="link-btn danger" :disabled="busyId === sc.id" @click="remove(sc)">
            {{ busyId === sc.id ? '删除中…' : '删除这个自定义场景' }}
          </button>
        </div>
      </article>
    </div>
    <div v-else class="panel empty">
      <p>{{ onlyMine ? '还没有你自己添加的场景。' : '暂时没有可用场景。' }}</p>
      <p class="panel-lead">看看下面的「添加你自己的场景」，用 Skill、MCP 或 API 都能加。</p>
    </div>
  </section>

  <section class="add-scenario">
    <div class="sec-head">
      <h2 class="sec-title">添加你自己的场景</h2>
      <span class="sec-note">自定义场景保存到你的账号，只对你可见</span>
    </div>
    <div class="add-card">
      <p class="add-lead">
        任何「读材料 → 抓表达 → 写回复 → 批改 → 复习」的主题都能做成场景，比如海关入境、租房看房、看医生、面试。
        下面三种方式都是调用同一个接口：<code>POST /api/scenarios</code>。
      </p>
      <div class="add-grid">
        <div class="add-way">
          <div class="add-way-title"><span class="tk-n">1</span>用 Skill</div>
          <p>把仓库里的 <code>integrations/skill/SKILL.md</code> 放进你的 Skill 目录，让 AI 按里面的 schema 生成场景并提交。</p>
          <pre class="code-block">LINGOSCENE_URL=http://localhost:8787
LINGOSCENE_PROJECT_KEY=pk_你的项目key</pre>
          <p class="add-note">对 AI 说：「用语景的 Skill 帮我加一个海关入境的 3 天场景」。</p>
        </div>
        <div class="add-way">
          <div class="add-way-title"><span class="tk-n">2</span>用 MCP</div>
          <p>在 MCP 客户端里配置 <code>integrations/mcp-server.mjs</code>（示例配置见 <code>integrations/mcp.config.example.json</code>）。</p>
          <pre class="code-block">node integrations/mcp-server.mjs
# env: LINGOSCENE_URL / LINGOSCENE_PROJECT_KEY</pre>
          <p class="add-note">工具：list_scenarios、add_scenario、delete_scenario、set_active_scenario、get_learning_profile。</p>
        </div>
        <div class="add-way">
          <div class="add-way-title"><span class="tk-n">3</span>直接调 API</div>
          <p>带上项目 key 作为 Bearer，请求体为 <code>{"scenario": {...}}</code>。</p>
          <pre class="code-block">POST /api/scenarios
Authorization: Bearer pk_你的项目key
{"scenario": {"id": "customs",
  "title": "海关入境", "days": [...]}}</pre>
          <p class="add-note">完整字段和示例见 <code>integrations/README.md</code>。</p>
        </div>
      </div>

      <div class="add-account">
        <template v-if="account">
          <span class="add-ok">当前账号 <b>{{ account.username }}</b>：项目 key 在右上角「{{ account.username }}」里可以复制。</span>
        </template>
        <template v-else>
          <span class="add-warn">还没有登录 —— Skill / MCP / API 添加场景需要先登录拿到项目 key。</span>
          <button type="button" class="btn btn-ghost btn-sm" @click="emit('login')">去登录 / 注册</button>
        </template>
        <button type="button" class="link-btn" @click="showGuide = !showGuide">{{ showGuide ? '收起字段说明' : '查看场景字段说明' }}</button>
      </div>

      <div v-if="showGuide" class="add-guide">
        <ul>
          <li><code>id</code>：小写字母、数字、连字符（2–30 位），不能和内置场景 <code>vegas</code> / <code>office</code> / <code>cafe</code> 重名。</li>
          <li><code>title</code>（必填）、<code>tag</code>、<code>level</code>、<code>subtitle</code>、<code>description</code>、<code>short</code>。</li>
          <li><code>days</code>：1–14 天。每天包含 <code>tag / title / subtitle / readShort / writeShort</code>、<code>material</code>（<code>kind / label / body</code>，email 用 <code>from + subject</code>，其余用 <code>title</code>，可选 <code>glosses</code>）、<code>discover.prompts</code>（1–5 句，每句 <code>zh / native / note / accept[]</code>）、<code>write</code>（<code>brief / checklist / minWords / maxWords</code>）、<code>takeaway</code>（1–8 个 <code>en / zh / note</code>）。</li>
          <li>提交后返回 <code>{ ok, created, scenario, state }</code>；同 id 再次提交会覆盖更新，<code>activate: true</code> 可顺便切为当前场景。</li>
          <li>删除自定义场景：<code>DELETE /api/scenarios/:id</code>（内置场景不可删除）。</li>
        </ul>
      </div>
    </div>
  </section>
</template>

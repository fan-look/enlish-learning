<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import * as api from './api.js';
import ScenariosView from './components/ScenariosView.vue';
import HomeView from './components/HomeView.vue';
import LessonView from './components/LessonView.vue';
import BankView from './components/BankView.vue';
import WordsView from './components/WordsView.vue';
import ProfileView from './components/ProfileView.vue';
import PlacementView from './components/PlacementView.vue';
import SettingsModal from './components/SettingsModal.vue';
import AccountModal from './components/AccountModal.vue';

const view = ref('scenarios');
const dayId = ref(null);
const dayScenarioId = ref('vegas');
const homeScenarioId = ref('vegas');
const payload = ref(null);
const loading = ref(true);
const bootErr = ref('');
const showSettings = ref(false);
const showAccount = ref(false);
const account = ref(null);

const scenarios = computed(() => (payload.value && payload.value.scenarios) || []);
const activeScenario = computed(() => (payload.value && payload.value.activeScenario) || 'vegas');
const activeSummary = computed(() => scenarios.value.find((s) => s.id === activeScenario.value) || scenarios.value[0] || null);
const homeScenario = computed(() => scenarios.value.find((s) => s.id === homeScenarioId.value) || activeSummary.value);
const dueCount = computed(() => (payload.value ? payload.value.due.length : 0));
const wordDueCount = computed(() => {
  if (!payload.value) return 0;
  if (payload.value.wordsSummary) return payload.value.wordsSummary.due || 0;
  const today = payload.value.today;
  return ((payload.value.state && payload.value.state.words) || []).filter((w) => w.due <= today).length;
});
const placementDone = computed(() => Boolean(payload.value && payload.value.state && payload.value.state.placement && payload.value.state.placement.done));

async function refresh() {
  payload.value = await api.state();
}

onMounted(async () => {
  try {
    if (api.getToken()) {
      try {
        const m = await api.me();
        if (m && m.user) account.value = m.user;
        else api.clearToken();
      } catch (e) {
        if (e.status === 401) api.clearToken();
      }
    }
    await refresh();
    homeScenarioId.value = activeScenario.value;
    view.value = placementDone.value ? 'scenarios' : 'placement';
  } catch (e) {
    bootErr.value = e.message || '加载失败';
  }
  loading.value = false;
});

watch(view, () => {
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
});

function openDay(id, scenarioId) {
  dayScenarioId.value = scenarioId || activeScenario.value;
  homeScenarioId.value = dayScenarioId.value;
  dayId.value = id;
  view.value = 'lesson';
}
async function openScenario(id) {
  homeScenarioId.value = id;
  view.value = 'home';
  if (id !== activeScenario.value) {
    try {
      const res = await api.setActiveScenario(id);
      if (res && res.state) payload.value = res.state;
    } catch (e) { /* 切换激活失败不阻断浏览，下次进入课程仍会带上 scenarioId */ }
  }
}
function go(v) {
  if (!placementDone.value) { view.value = 'placement'; return; }
  view.value = v;
}
function onUpdated(next) {
  if (next) payload.value = next;
}
async function exitLesson() {
  view.value = 'home';
  try { await refresh(); } catch (e) { /* 保留旧数据 */ }
}
function startPlacement() {
  view.value = 'placement';
}
function onPlacementDone(next) {
  if (next) payload.value = next;
  view.value = 'scenarios';
}
async function onAccountChanged(user) {
  account.value = user || null;
  showAccount.value = false;
  try {
    await refresh();
    view.value = placementDone.value ? 'scenarios' : 'placement';
  } catch (e) {
    bootErr.value = e.message || '加载失败';
  }
}
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="wrap topbar-in">
        <div class="brand" @click="go('scenarios')">
          <span class="brand-mark">语</span>
          <div>
            <div class="brand-name">语景 LingoScene</div>
            <div class="brand-sub">AI 英语场景学习</div>
          </div>
        </div>
        <nav class="nav">
          <button :class="{ active: view === 'scenarios' || view === 'home' || view === 'lesson' }" @click="go('scenarios')">场景</button>
          <button :class="{ active: view === 'bank' }" @click="go('bank')">
            表达本<span v-if="dueCount" class="dot">{{ dueCount }}</span>
          </button>
          <button :class="{ active: view === 'words' }" @click="go('words')">
            单词本<span v-if="wordDueCount" class="dot">{{ wordDueCount }}</span>
          </button>
          <button :class="{ active: view === 'profile' }" @click="go('profile')">档案</button>
        </nav>
        <button v-if="payload" type="button" class="mode-chip acct-chip" :class="{ demo: !account }" title="账号与项目 key 同步" @click="showAccount = true">
          <span class="acct-dot" :class="{ on: !!account }"></span>{{ account ? account.username : '登录 / 同步' }}
        </button>
        <button v-if="payload" type="button" class="mode-chip" :class="{ demo: payload.mode !== 'llm' }" title="点击设置模型来源" @click="showSettings = true">
          ⚙ {{ payload.mode === 'llm' ? '模型已连接' : '演示模式' }}
        </button>
      </div>
    </header>

    <main class="wrap main">
      <div v-if="loading" class="boot">正在加载场景…</div>
      <div v-else-if="bootErr" class="boot">{{ bootErr }}</div>
      <template v-else-if="payload">
        <PlacementView v-if="view === 'placement'" :payload="payload" @done="onPlacementDone" />
        <ScenariosView v-else-if="view === 'scenarios'" :payload="payload" :account="account" @open="openScenario" @updated="onUpdated" @login="showAccount = true" />
        <HomeView v-else-if="view === 'home' && homeScenario" :payload="payload" :scenario="homeScenario" @open="openDay" @go="go" />
        <LessonView v-else-if="view === 'lesson'" :day-id="dayId" :scenario-id="dayScenarioId" :payload="payload" @exit="exitLesson" @updated="onUpdated" />
        <BankView v-else-if="view === 'bank'" :payload="payload" @open="openDay" />
        <WordsView v-else-if="view === 'words'" :payload="payload" @updated="onUpdated" />
        <ProfileView v-else-if="view === 'profile'" :payload="payload" @placement="startPlacement" />
      </template>
    </main>

    <footer class="foot wrap">语景 LingoScene · 本地运行 · 数据保存在 data/state.json · 多场景 + 账号 / 项目 key 同步</footer>

    <SettingsModal v-if="showSettings" :payload="payload" @close="showSettings = false" @updated="onUpdated" />
    <AccountModal v-if="showAccount" :user="account" @close="showAccount = false" @changed="onAccountChanged" />
  </div>
</template>

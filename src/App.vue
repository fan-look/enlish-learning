<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import * as api from './api.js';
import HomeView from './components/HomeView.vue';
import LessonView from './components/LessonView.vue';
import BankView from './components/BankView.vue';
import ProfileView from './components/ProfileView.vue';
import SettingsModal from './components/SettingsModal.vue';

const view = ref('home');
const dayId = ref(null);
const payload = ref(null);
const days = ref([]);
const loading = ref(true);
const bootErr = ref('');
const showSettings = ref(false);

const dueCount = computed(() => (payload.value ? payload.value.due.length : 0));

async function refresh() {
  const [s, d] = await Promise.all([api.state(), api.days()]);
  payload.value = s;
  days.value = d.days;
}

onMounted(async () => {
  try {
    await refresh();
  } catch (e) {
    bootErr.value = e.message || '加载失败';
  }
  loading.value = false;
});

watch(view, () => {
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
});

function openDay(id) {
  dayId.value = id;
  view.value = 'lesson';
}
function go(v) {
  view.value = v;
}
function onUpdated(next) {
  if (next) payload.value = next;
}
async function exitLesson() {
  view.value = 'home';
  try { await refresh(); } catch (e) { /* 保留旧数据 */ }
}
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="wrap topbar-in">
        <div class="brand" @click="go('home')">
          <span class="brand-mark">V7</span>
          <div>
            <div class="brand-name">VEGAS 七日</div>
            <div class="brand-sub">英语旅行手账</div>
          </div>
        </div>
        <nav class="nav">
          <button :class="{ active: view === 'home' }" @click="go('home')">行程</button>
          <button :class="{ active: view === 'bank' }" @click="go('bank')">
            表达本<span v-if="dueCount" class="dot">{{ dueCount }}</span>
          </button>
          <button :class="{ active: view === 'profile' }" @click="go('profile')">档案</button>
        </nav>
        <button v-if="payload" type="button" class="mode-chip" :class="{ demo: payload.mode !== 'llm' }" title="点击设置模型来源" @click="showSettings = true">
          ⚙ {{ payload.mode === 'llm' ? '模型已连接' : '演示模式' }}
        </button>
      </div>
    </header>

    <main class="wrap main">
      <div v-if="loading" class="boot">正在走进入境大厅…</div>
      <div v-else-if="bootErr" class="boot">{{ bootErr }}</div>
      <template v-else-if="payload">
        <HomeView v-if="view === 'home'" :payload="payload" :days="days" @open="openDay" @go="go" />
        <LessonView v-else-if="view === 'lesson'" :day-id="dayId" :payload="payload" @exit="exitLesson" @updated="onUpdated" />
        <BankView v-else-if="view === 'bank'" :payload="payload" @open="openDay" />
        <ProfileView v-else :payload="payload" :days="days" />
      </template>
    </main>

    <footer class="foot wrap">本地运行 · 数据保存在 data/state.json · 你的英文只留在这台机器上</footer>

    <SettingsModal v-if="showSettings" :payload="payload" @close="showSettings = false" @updated="onUpdated" />
  </div>
</template>

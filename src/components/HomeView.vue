<script setup>
import { computed } from 'vue';
import { pad2 } from '../labels.js';

const props = defineProps({ payload: Object, scenario: Object });
const emit = defineEmits(['open', 'go']);

const st = computed(() => props.payload.state);
const days = computed(() => props.scenario.days || []);
const doneCount = computed(() => props.scenario.doneCount || 0);
const nextDay = computed(() => {
  const ds = st.value.days || {};
  return days.value.find((d) => {
    const r = ds[props.scenario.id + ':' + d.id];
    return !r || r.status !== 'done';
  }) || null;
});
const expTotal = computed(() => st.value.expressions.length);
const mastered = computed(() => st.value.expressions.filter((e) => e.stage >= 3).length);
const dueCount = computed(() => props.payload.due.length);
const cefr = computed(() => st.value.cefr.level);

function recOf(id) {
  return (st.value.days || {})[props.scenario.id + ':' + id] || null;
}
function statusOf(id) {
  const r = recOf(id);
  if (!r) return 'new';
  return r.status === 'done' ? 'done' : 'progress';
}
function scoreOf(id) {
  const r = recOf(id);
  return r ? r.score : 0;
}
</script>

<template>
  <button class="back back-top" @click="emit('go', 'scenarios')">← 全部场景</button>

  <section class="hero">
    <div class="hero-kicker">{{ scenario.heroKicker }}</div>
    <h1 class="hero-title">{{ scenario.heroTitle }}</h1>
    <p class="hero-sub">{{ scenario.heroSub }}</p>
    <div class="scenario-meta">
      <span class="chip">{{ scenario.tag }}</span>
      <span class="chip">{{ scenario.level }}</span>
      <span class="chip">{{ scenario.source === 'custom' ? '自定义场景' : '内置场景' }}</span>
      <span class="chip">{{ scenario.dayCount }} 天 · {{ scenario.subtitle }}</span>
    </div>
    <div class="hero-row">
      <button class="btn btn-primary" @click="nextDay ? emit('open', nextDay.id, scenario.id) : emit('go', 'bank')">
        {{ nextDay ? '继续 Day ' + nextDay.id + ' · ' + nextDay.title : '本场景走完了 · 去复习表达' }}
        <span aria-hidden="true">→</span>
      </button>
      <div class="hero-stats">
        <div class="hs"><b>{{ doneCount }}/{{ days.length }}</b><span>已走完</span></div>
        <div class="hs"><b>{{ mastered }}/{{ expTotal }}</b><span>表达掌握</span></div>
        <div class="hs"><b :class="{ hot: dueCount > 0 }">{{ dueCount }}</b><span>今日待复习</span></div>
        <div class="hs"><b>{{ cefr || '—' }}</b><span>当前级别</span></div>
      </div>
    </div>
  </section>

  <section>
    <div class="sec-head">
      <h2 class="sec-title">{{ scenario.title }} · 行程</h2>
      <span class="sec-note">共 {{ days.length }} 天 · 一天一站 · 每站 10 分钟</span>
    </div>
    <div class="day-list">
      <button
        v-for="d in days"
        :key="d.id"
        class="day-card"
        :class="{ 'is-done': statusOf(d.id) === 'done', 'is-next': nextDay && nextDay.id === d.id && statusOf(d.id) !== 'done' }"
        @click="emit('open', d.id, scenario.id)"
      >
        <span class="day-num">{{ pad2(d.id) }}</span>
        <span class="day-main">
          <span class="day-top"><span class="day-tag">{{ d.tag }}</span><span class="day-title">{{ d.title }}</span></span>
          <span class="day-sub">{{ d.subtitle }}</span>
          <span class="day-meta">读 {{ d.readShort }} · 写 {{ d.writeShort }}</span>
        </span>
        <span class="day-side">
          <span v-if="statusOf(d.id) === 'done'" class="chip done">已完成 · {{ scoreOf(d.id) }}</span>
          <span v-else-if="statusOf(d.id) === 'progress'" class="chip next">已批改 · 去看看</span>
          <span v-else class="chip">未开始</span>
        </span>
      </button>
    </div>
  </section>
</template>

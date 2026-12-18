<script setup>
import { computed } from 'vue';
import { STAGE_LABELS } from '../labels.js';

const props = defineProps({ payload: Object });
const emit = defineEmits(['open']);

const list = computed(() => {
  const arr = [...props.payload.state.expressions];
  arr.sort((a, b) => (a.day - b.day) || (a.id < b.id ? -1 : 1));
  return arr;
});
const total = computed(() => list.value.length);
const mastered = computed(() => list.value.filter((e) => e.stage >= 4).length);
const dueCount = computed(() => props.payload.due.length);

function dueText(e) {
  if (e.due <= props.payload.today) return '今天该复习';
  return '下次复习 ' + e.due.slice(5).replace('-', '/');
}
</script>

<template>
  <section>
    <div class="sec-head">
      <h2 class="sec-title">表达本</h2>
      <span class="sec-note">共 {{ total }} 条 · 掌握 {{ mastered }} · 今日待复习 {{ dueCount }}</span>
    </div>

    <div v-if="!list.length" class="panel empty">
      <p>表达本还是空的。</p>
      <p class="panel-lead">每完成一天的写作，那 5 个母语表达会自动进来，第二天开场先复习。</p>
      <button class="btn btn-primary" @click="emit('open', 1)">从 Day 1 开始 →</button>
    </div>

    <div v-else class="ex-list">
      <div v-for="e in list" :key="e.id" class="ex-card" :class="{ due: e.due <= payload.today }">
        <div class="ex-main">
          <div class="ex-en">{{ e.en }}</div>
          <div class="ex-zh">{{ e.zh }}</div>
          <div class="ex-note">{{ e.note }}</div>
        </div>
        <div class="ex-side">
          <span class="chip" :class="{ done: e.stage >= 4, next: e.due <= payload.today }">Day {{ e.day }} · {{ STAGE_LABELS[e.stage] || '新学' }}</span>
          <span class="ex-due">{{ dueText(e) }}</span>
        </div>
      </div>
    </div>
  </section>
</template>

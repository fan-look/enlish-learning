<script setup>
import { computed } from 'vue';
import { TAG_LABELS, pad2 } from '../labels.js';

const props = defineProps({ payload: Object, days: Array });

const st = computed(() => props.payload.state);
const cefr = computed(() => st.value.cefr);
const sk = computed(() => st.value.skills);
const bars = computed(() => [
  { label: '准确 accuracy', v: sk.value.accuracy },
  { label: '丰富 range', v: sk.value.range },
  { label: '得体 tone', v: sk.value.tone },
  { label: '词汇 vocab', v: sk.value.vocab },
]);
const tags = computed(() =>
  Object.entries(st.value.errorTags || {})
    .map(([k, v]) => ({ k, v, label: TAG_LABELS[k] || k }))
    .sort((a, b) => b.v - a.v)
);
const dayRows = computed(() => {
  const ds = st.value.days || {};
  return props.days
    .filter((d) => ds[d.id])
    .map((d) => {
      const r = ds[d.id];
      return {
        id: d.id, tag: d.tag, title: d.title, score: r.score, status: r.status,
        date: String(r.completedAt || r.gradedAt || '').slice(0, 10),
      };
    });
});
const cefrNote = computed(() => {
  const s = sk.value.samples || 0;
  if (!s) return '还没有写作记录 —— 完成 Day 1 的写作，这里就会给出第一次评估。';
  return '基于 ' + s + ' 次写作滚动评估 · 不做测试题，水平直接从你写的东西里估';
});
const expStats = computed(() => {
  const all = st.value.expressions || [];
  return {
    total: all.length,
    mastered: all.filter((e) => e.stage >= 4).length,
    due: props.payload.due.length,
    reviews: (st.value.reviews || []).length,
  };
});
</script>

<template>
  <section>
    <div class="sec-head">
      <h2 class="sec-title">学习者档案</h2>
      <span class="sec-note">水平从写作里估 · 不做测试题</span>
    </div>

    <div class="profile-grid">
      <div class="pf-card">
        <div class="pf-cefr">
          <div class="pf-badge">{{ cefr.level || '—' }}</div>
          <div>
            <div style="font-size: 14px">{{ cefr.level ? '当前级别 · 综合分 ' + cefr.score : '待评估' }}</div>
            <div class="pf-sub">{{ cefrNote }}</div>
          </div>
        </div>
        <div class="bars">
          <div v-for="b in bars" :key="b.label" class="bar-row">
            <span class="bl">{{ b.label }}</span>
            <span class="bar"><i :style="{ width: Math.max(2, b.v) + '%' }"></i></span>
            <span class="bv">{{ b.v }}</span>
          </div>
        </div>
      </div>

      <div class="pf-card">
        <div class="sec-note" style="margin-bottom: 12px">表达本</div>
        <div class="hero-stats" style="gap: 22px">
          <div class="hs"><b>{{ expStats.total }}</b><span>已收藏表达</span></div>
          <div class="hs"><b>{{ expStats.mastered }}</b><span>已掌握</span></div>
          <div class="hs"><b>{{ expStats.due }}</b><span>今日待复习</span></div>
          <div class="hs"><b>{{ expStats.reviews }}</b><span>复习次数</span></div>
        </div>
        <div class="sec-note" style="margin: 22px 0 10px">常错点台账</div>
        <div v-if="tags.length" class="tag-cloud">
          <span v-for="t in tags" :key="t.k" class="tag-pill">{{ t.label }}<b>×{{ t.v }}</b></span>
        </div>
        <div v-else class="empty-line">还没有错题记录 —— 批改之后这里会开始积累你的高频错误类型。</div>
      </div>
    </div>

    <div class="pf-card" style="margin-top: 14px">
      <div class="sec-note" style="margin-bottom: 8px">每日记录</div>
      <div v-if="!dayRows.length" class="empty-line">还没有完成的写作。去走 Day 1 吧。</div>
      <div v-for="r in dayRows" :key="r.id" class="hist-row">
        <span class="hist-d">{{ pad2(r.id) }}</span>
        <span class="hist-t">{{ r.tag }} · {{ r.title }} <span class="sec-note">{{ r.status === 'done' ? '已完成' : '已批改' }} · {{ r.date }}</span></span>
        <span class="hist-s">{{ r.score }}</span>
      </div>
    </div>
  </section>
</template>

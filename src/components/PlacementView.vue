<script setup>
import { ref, computed, onMounted } from 'vue';
import * as api from '../api.js';

const props = defineProps({ payload: Object });
const emit = defineEmits(['done']);

const loading = ref(true);
const err = ref('');
const questions = ref([]);
const levelInfo = ref({});
const stage = ref('intro'); // intro | quiz | result
const idx = ref(0);
const answers = ref([]);
const chosen = ref(null);
const submitting = ref(false);
const result = ref(null);
const lastState = ref(null);

const existing = computed(() => (props.payload && props.payload.state && props.payload.state.placement) || null);

onMounted(async () => {
  try {
    const r = await api.placement();
    questions.value = r.questions || [];
    levelInfo.value = r.levelInfo || {};
    answers.value = questions.value.map(() => null);
  } catch (e) {
    err.value = e.message || '加载测评失败';
  }
  loading.value = false;
});

const q = computed(() => questions.value[idx.value] || null);
const percent = computed(() => (questions.value.length ? Math.round((idx.value / questions.value.length) * 100) : 0));
const resultInfo = computed(() => (result.value ? levelInfo.value[result.value.level] || { label: result.value.level, desc: '' } : null));

function start() {
  answers.value = questions.value.map(() => null);
  idx.value = 0;
  chosen.value = null;
  result.value = null;
  lastState.value = null;
  err.value = '';
  stage.value = 'quiz';
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
}
function pick(i) {
  // 点「下一题」之前都允许改选
  chosen.value = i;
  answers.value[idx.value] = i;
}
function next() {
  if (chosen.value === null || submitting.value) return;
  if (idx.value + 1 < questions.value.length) {
    idx.value += 1;
    chosen.value = answers.value[idx.value] === undefined ? null : answers.value[idx.value];
  } else {
    submit();
  }
}
function prev() {
  if (idx.value === 0) { stage.value = 'intro'; return; }
  idx.value -= 1;
  chosen.value = answers.value[idx.value] === undefined ? null : answers.value[idx.value];
}
async function submit() {
  if (submitting.value) return;
  submitting.value = true;
  err.value = '';
  try {
    const res = await api.submitPlacement(answers.value);
    result.value = res.result;
    lastState.value = res.state;
    stage.value = 'result';
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  } catch (e) {
    err.value = e.message || '提交失败';
  }
  submitting.value = false;
}
function finish() { emit('done', lastState.value); }
</script>

<template>
  <section class="place">
    <div v-if="loading" class="panel">正在准备测评…</div>
    <div v-else-if="!questions.length" class="panel">测评加载失败：{{ err || '没有题目' }}</div>

    <div v-else-if="stage === 'intro'" class="panel place-intro">
      <div class="place-kicker">PLACEMENT · 先认识一下你的水平</div>
      <h2 class="panel-title">2 分钟快速定级</h2>
      <p class="panel-lead">{{ questions.length }} 道选择题（词汇 · 语法 · 情景 · 阅读），从 A2 到 C1 由易到难。答完立刻给出你的 CEFR 初始级别，用来决定每日新词数量和起点。</p>
      <ul class="place-points">
        <li>凭第一反应选，不用查资料</li>
        <li>不知道就选一个最像的，约 2 分钟完成</li>
        <li>级别只决定起点，之后的写作批改和复习会继续修正</li>
      </ul>
      <div v-if="existing && existing.done" class="place-existing">当前级别：<b>{{ existing.level }}</b> · 上次测评 {{ existing.score }} 分</div>
      <div class="row-actions">
        <button class="btn btn-primary" @click="start">{{ existing && existing.done ? '重新测评' : '开始测评' }} →</button>
      </div>
    </div>

    <div v-else-if="stage === 'quiz' && q" class="panel place-quiz">
      <div class="place-bar-row">
        <span class="sec-note">第 {{ idx + 1 }} / {{ questions.length }} 题</span>
        <span class="sec-note">{{ q.skill }} · {{ q.level }}</span>
      </div>
      <div class="place-bar"><i :style="{ width: Math.max(4, percent) + '%' }"></i></div>
      <h2 class="place-q">{{ q.q }}</h2>
      <div class="place-opts">
        <button v-for="(opt, i) in q.options" :key="i" type="button" class="place-opt" :class="{ sel: chosen === i }" @click="pick(i)">
          <span class="place-opt-idx">{{ String.fromCharCode(65 + i) }}</span>{{ opt }}
        </button>
      </div>
      <div v-if="err" class="err-line">{{ err }}</div>
      <div class="row-actions">
        <button class="btn btn-ghost btn-sm" @click="prev">← 上一题</button>
        <button class="btn btn-primary btn-sm" :disabled="chosen === null || submitting" @click="next">
          {{ idx + 1 === questions.length ? (submitting ? '出结果中…' : '提交并查看结果') : '下一题 →' }}
        </button>
      </div>
    </div>

    <div v-else-if="stage === 'result' && result" class="panel place-result">
      <div class="place-kicker">YOUR STARTING LEVEL</div>
      <div class="place-result-top">
        <div class="pf-badge">{{ result.level }}</div>
        <div>
          <h2 class="panel-title">{{ resultInfo ? resultInfo.label : result.level }}</h2>
          <div class="sec-note">答对 {{ result.correct }} / {{ result.total }} 题 · 加权得分 {{ result.score }}</div>
        </div>
      </div>
      <p class="panel-lead" style="margin-top: 14px">{{ resultInfo ? resultInfo.desc : '' }}</p>
      <div class="place-tiers">
        <div v-for="(t, lv) in result.tiers" :key="lv" class="place-tier">
          <b>{{ lv }}</b><span>{{ t.correct }} / {{ t.total }}</span>
        </div>
      </div>
      <div class="modal-hint">已按这个级别设定每日新词上限（A1 4 / A2 6 / B1 8 / B2 10 / C1 12）。继续在各个场景里学习时，写作批改会继续更新你的档案。</div>
      <div class="row-actions">
        <button class="btn btn-primary" @click="finish">开始学习 →</button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import * as api from '../api.js';
import MaterialCard from './MaterialCard.vue';
import { TAG_LABELS, TYPE_LABELS, VERDICT_LABELS, pad2 } from '../labels.js';

const props = defineProps({ dayId: [Number, String], scenarioId: [Number, String], payload: Object });
const emit = defineEmits(['exit', 'updated']);

const day = ref(null);
const err = ref('');
const loading = ref(true);
const step = ref('read');

// —— 复习 ——
const due = ref([]);
const rIdx = ref(0);
const rInput = ref('');
const rOutcome = ref(null);
const rHint = ref(false);
const rResults = ref([]);
const rBusy = ref(false);

// —— 抓表达 ——
const answers = ref([]);
const revealed = ref([]);
const discoverResp = ref(null);
const dLoading = ref(false);
const dErr = ref('');

// —— 写作 ——
const text = ref('');
const grading = ref(false);
const wErr = ref('');
const feedback = ref(null);

const curDue = computed(() => due.value[rIdx.value] || null);
const words = computed(() => (text.value.trim() ? text.value.trim().split(/\s+/).length : 0));
const steps = computed(() => {
  const s = [];
  if (due.value.length) s.push({ key: 'review', label: '复习' });
  s.push({ key: 'read', label: '读材料' }, { key: 'discover', label: '抓表达' }, { key: 'write', label: '写回复' }, { key: 'feedback', label: '批改' });
  return s;
});
const stepIdx = computed(() => steps.value.findIndex((s) => s.key === step.value));
function pillClass(i) {
  if (i < stepIdx.value) return 'done';
  if (i === stepIdx.value) return 'active';
  return '';
}

const rHintText = computed(() => {
  if (!curDue.value) return '';
  return curDue.value.en.split(/\s+/).map((w) => (w.length > 2 ? w[0] + '…' : w)).join(' ');
});

const canSubmit = computed(() => words.value >= 10 && !grading.value);

watch(step, () => {
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
});

onMounted(async () => {
  try {
    const res = await api.day(props.dayId, props.scenarioId);
    day.value = res.day;
    due.value = (props.payload && props.payload.due ? props.payload.due : []).slice(0, 6);
    answers.value = res.day.discover.prompts.map(() => '');
    revealed.value = res.day.discover.prompts.map(() => false);
    step.value = due.value.length ? 'review' : 'read';
  } catch (e) {
    err.value = e.message || '加载失败';
  }
  loading.value = false;
});

// ---------- 复习 ----------

const STOP = new Set(['a','an','the','to','of','in','on','at','for','is','are','was','were','be','been','i','you','we','they','it','this','that','my','our','your','and','or','but','so','with','about','as','by','from','have','has','had','do','does','did','will','would','can','could','should','may','might','not','no','yes','if','then','there','here','what','which','who','when','where','how','why','me','him','them','us','am','just','very','too','also','up','out','into','over','than']);

function norm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function keyTokens(s) {
  return norm(s).split(' ').filter((t) => t.length > 1 && !STOP.has(t));
}

function checkReview() {
  const cur = curDue.value;
  if (!cur || rOutcome.value) return;
  const got = norm(rInput.value);
  if (!got) return;
  const target = norm(cur.en);
  let ok = got === target;
  if (!ok) {
    const kw = keyTokens(cur.en);
    const gotKw = keyTokens(rInput.value);
    const hitKw = kw.filter((k) => got.includes(k)).length;
    const hit = gotKw.filter((k) => target.includes(k)).length;
    const ratio = kw.length ? hitKw / kw.length : 0;
    const gotRatio = gotKw.length ? hit / gotKw.length : 0;
    ok = ratio >= 0.7 && gotRatio >= 0.5;
  }
  rOutcome.value = ok ? 'ok' : 'no';
  rResults.value.push({ id: cur.id, correct: ok });
}

async function nextReview() {
  if (rIdx.value + 1 >= due.value.length) {
    await finishReview();
    return;
  }
  rIdx.value += 1;
  rInput.value = '';
  rOutcome.value = null;
  rHint.value = false;
}

async function finishReview() {
  if (rBusy.value) return;
  rBusy.value = true;
  try {
    if (rResults.value.length) {
      const res = await api.review(rResults.value);
      emit('updated', res.state);
    }
  } catch (e) { /* 不阻断今日流程 */ }
  rBusy.value = false;
  step.value = 'read';
}

function skipReview() {
  due.value = [];
  step.value = 'read';
}

// ---------- 抓表达 ----------

function dItem(i) {
  if (!discoverResp.value || !discoverResp.value.items) return null;
  return discoverResp.value.items[i] || null;
}
function verdictOf(i) {
  const hasAnswer = answers.value[i] && answers.value[i].trim();
  const it = dItem(i);
  return hasAnswer && it && it.verdict ? it.verdict : null;
}

async function reveal(i) {
  if (revealed.value[i]) return;
  if (dLoading.value) return;
  const hasAnswer = String(answers.value[i] || '').trim().length > 0;
  const needCall = !discoverResp.value || (hasAnswer && !(dItem(i) && dItem(i).verdict));
  if (needCall) {
    dLoading.value = true;
    dErr.value = '';
    try {
      discoverResp.value = await api.discover(props.dayId, answers.value, props.scenarioId);
    } catch (e) {
      dErr.value = e.message || '对答案失败，请重试';
      dLoading.value = false;
      return;
    }
    dLoading.value = false;
  }
  revealed.value[i] = true;
}

// ---------- 写作 ----------

async function submitWriting() {
  if (!canSubmit.value) return;
  grading.value = true;
  wErr.value = '';
  try {
    const res = await api.grade(props.dayId, text.value, props.scenarioId);
    feedback.value = res.feedback;
    emit('updated', res.state);
    step.value = 'feedback';
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  } catch (e) {
    wErr.value = e.message || '批改失败，请重试';
  }
  grading.value = false;
}

function backToWrite() {
  step.value = 'write';
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
}

async function finishDay() {
  try {
    const res = await api.complete(props.dayId, props.scenarioId);
    emit('updated', res.state);
  } catch (e) { /* 已完成后重复点击，不阻断 */ }
  emit('exit');
}
</script>

<template>
  <div>
    <div class="lesson-top">
      <button class="back" @click="emit('exit')">← 返回场景</button>
      <div v-if="day" class="lesson-kicker">DAY {{ pad2(day.id) }} · {{ day.tag }} · {{ day.title }}</div>
      <div v-if="day" class="stepper">
        <span v-for="(s, i) in steps" :key="s.key" class="step-pill" :class="pillClass(i)">
          <span v-if="i < stepIdx">✓</span><span v-else>{{ i + 1 }}</span>{{ s.label }}
        </span>
      </div>
    </div>

    <div v-if="loading" class="panel">正在加载今天的内容…</div>
    <div v-else-if="err" class="panel">加载失败：{{ err }}</div>

    <template v-else-if="day">
      <!-- 复习 -->
      <section v-if="step === 'review' && curDue" class="panel">
        <div class="panel-lead">开场复习 · {{ rIdx + 1 }} / {{ due.length }} —— 看中文，把英文写出来</div>
        <h2 class="rv-zh">{{ curDue.zh }}</h2>
        <input
          class="rv-input"
          v-model="rInput"
          @keyup.enter="checkReview"
          :disabled="!!rOutcome"
          placeholder="用英文写出来…"
          autocomplete="off"
          spellcheck="false"
        />
        <div v-if="rHint && !rOutcome" class="rv-hint">首字母提示：{{ rHintText }}</div>
        <div v-if="rOutcome" class="rv-result" :class="rOutcome">
          <div class="rv-verdict">{{ rOutcome === 'ok' ? '✓ 对了' : '✗ 差一点 —— 正确写法：' }}</div>
          <div v-if="rOutcome === 'no'" class="rv-answer">{{ curDue.en }}</div>
          <div class="rv-note">{{ curDue.note }}</div>
        </div>
        <div class="row-actions">
          <template v-if="!rOutcome">
            <button class="btn btn-primary btn-sm" :disabled="!rInput.trim()" @click="checkReview">检查</button>
            <button v-if="!rHint" class="btn btn-ghost btn-sm" @click="rHint = true">看首字母提示</button>
          </template>
          <button v-else class="btn btn-primary btn-sm" @click="nextReview">
            {{ rIdx + 1 >= due.length ? '完成复习，进入今日内容 →' : '下一个 →' }}
          </button>
          <button v-if="!rOutcome" class="link-btn" @click="skipReview">跳过复习</button>
        </div>
      </section>

      <!-- 读材料 -->
      <section v-if="step === 'read'" class="panel">
        <h2 class="panel-title">先读材料</h2>
        <p class="panel-lead">带底色的词点一下看意思。读的时候留意两件事：它在说什么？潜台词是什么？</p>
        <MaterialCard :material="day.material" />
        <div class="row-actions">
          <button class="btn btn-primary" @click="step = 'discover'">读完了，去抓表达 →</button>
        </div>
      </section>

      <!-- 抓表达 -->
      <section v-if="step === 'discover'" class="panel">
        <h2 class="panel-title">母语者会怎么说？</h2>
        <p class="panel-lead">{{ day.discover.lead }}</p>
        <div v-for="(p, i) in day.discover.prompts" :key="i" class="dp">
          <div class="dp-zh"><span class="dp-idx">{{ i + 1 }}</span><span>{{ p.zh }}</span></div>
          <textarea
            class="dp-input"
            rows="2"
            v-model="answers[i]"
            placeholder="先自己写一句（写不出来也可以直接对答案）"
            spellcheck="false"
          ></textarea>
          <div class="row-actions tight">
            <button v-if="!revealed[i]" class="btn btn-ghost btn-sm" :disabled="dLoading" @click="reveal(i)">
              {{ dLoading ? '对答案中…' : '对答案' }}
            </button>
          </div>
          <div v-if="revealed[i] && dItem(i)" class="dp-reveal">
            <span v-if="verdictOf(i)" class="verdict" :class="verdictOf(i)">{{ VERDICT_LABELS[verdictOf(i)] }}</span>
            <div v-if="verdictOf(i) && dItem(i).comment" class="dp-comment">{{ dItem(i).comment }}</div>
            <div class="dp-native">{{ dItem(i).native }}</div>
            <div class="dp-note">{{ dItem(i).note }}</div>
          </div>
        </div>
        <div v-if="dErr" class="err-line">{{ dErr }}</div>
        <div class="row-actions">
          <button class="btn btn-primary" @click="step = 'write'">去写回复 →</button>
        </div>
      </section>

      <!-- 写回复 -->
      <section v-if="step === 'write'" class="panel">
        <h2 class="panel-title">轮到你写了</h2>
        <p class="brief">{{ day.write.brief }}</p>
        <ul class="checklist"><li v-for="c in day.write.checklist" :key="c">{{ c }}</li></ul>
        <textarea class="wt" v-model="text" placeholder="Type your reply in English…" spellcheck="false"></textarea>
        <div class="wt-foot">
          <span class="wc">已写 <b>{{ words }}</b> 词 · 建议 {{ day.write.minWords }}–{{ day.write.maxWords }} 词</span>
          <button class="btn btn-primary" :disabled="!canSubmit" @click="submitWriting">
            {{ grading ? 'AI 正在看…' : '交给 AI 批改 →' }}
          </button>
        </div>
        <div v-if="words > 0 && words < 10" class="hint-line">再多写两句（至少 10 词）</div>
        <div v-if="wErr" class="err-line">{{ wErr }}</div>
      </section>

      <!-- 批改 -->
      <section v-if="step === 'feedback' && feedback" class="panel">
        <div class="fb-head">
          <div class="fb-cefr">
            <b>{{ feedback.cefr || '—' }}</b>
            <span>{{ feedback.demo ? '演示模式 · 未做正式评估' : '本次写作 · CEFR 估计' }}</span>
          </div>
          <div class="fb-scores">
            <div class="fb-sc"><b>{{ feedback.scores.accuracy }}</b><span>准确 accuracy</span></div>
            <div class="fb-sc"><b>{{ feedback.scores.range }}</b><span>丰富 range</span></div>
            <div class="fb-sc"><b>{{ feedback.scores.tone }}</b><span>得体 tone</span></div>
          </div>
        </div>

        <div v-if="feedback.demo" class="demo-note">
          演示模式：后端没检测到模型 key（DEEPSEEK_API_KEY），下面只是规则版检查。配置 key 后重启后端，才是真正的逐条批改。
        </div>

        <p class="fb-summary">{{ feedback.summary }}</p>
        <p v-if="feedback.praise" class="fb-praise">{{ feedback.praise }}</p>

        <template v-if="feedback.items && feedback.items.length">
          <div class="fb-sec">最该改的 {{ feedback.items.length }} 处</div>
          <div v-for="(it, i) in feedback.items" :key="i" class="fb-item">
            <div class="fb-item-top">
              <span class="fb-type" :class="it.type">{{ TYPE_LABELS[it.type] || it.type }}</span>
              <span class="fb-tag">{{ TAG_LABELS[it.tag] || it.tag }}</span>
            </div>
            <div class="fb-line"><span class="lb">你写的</span><span class="fb-your">{{ it.your }}</span></div>
            <div class="fb-line"><span class="lb">母语者</span><span class="fb-native">{{ it.native }}</span></div>
            <div class="fb-why">{{ it.why }}</div>
          </div>
        </template>
        <div v-else-if="!feedback.demo && !feedback.offTopic" class="fb-sec">没有需要改的地方 —— 这一版可以直接发出去。</div>

        <div class="fb-sec">今日带走 · 已进表达本</div>
        <div class="tk">
          <div v-for="(t, i) in day.takeaway" :key="i" class="tk-item">
            <span class="tk-n">{{ i + 1 }}</span>
            <div>
              <div class="tk-en">{{ t.en }}</div>
              <div class="tk-zh">{{ t.zh }} · {{ t.note }}</div>
            </div>
          </div>
        </div>

        <div class="row-actions">
          <button class="btn btn-primary" @click="finishDay">完成今日，返回场景</button>
          <button class="btn btn-ghost" @click="backToWrite">再改一版</button>
        </div>
      </section>
    </template>
  </div>
</template>

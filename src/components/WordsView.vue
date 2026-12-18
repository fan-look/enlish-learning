<script setup>
import { ref, computed, onMounted } from 'vue';
import * as api from '../api.js';
import { WORD_STAGE_LABELS, WORD_SOURCE_LABELS } from '../labels.js';

defineProps({ payload: Object });
const emit = defineEmits(['updated']);

const loading = ref(true);
const err = ref('');
const data = ref(null);
const mode = ref('list'); // list | review | learn | done
const queue = ref([]);
const qi = ref(0);
const results = ref([]);
const summary = ref(null);
const card = ref(null);
const answered = ref(false);
const picked = ref(null);
const typed = ref('');
const saving = ref(false);
const msg = ref('');

const words = computed(() => (data.value ? data.value.words : []));
const dueList = computed(() => (data.value ? data.value.due : []));
const newBatch = computed(() => (data.value ? data.value.newBatch : []));
const stats = computed(() => (data.value ? data.value.stats : { total: 0, due: 0, mastered: 0, learning: 0, material: 0, reviews: 0 }));
const plan = computed(() => (data.value ? data.value.plan : { level: '—', dailyNew: 0, learnedToday: 0, remainingToday: 0, bankRemaining: 0 }));
const curve = computed(() => (data.value ? data.value.curve : ''));

const cur = computed(() => queue.value[qi.value] || null);
const sortedWords = computed(() => {
  const arr = [...words.value];
  arr.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) || String(a.word).localeCompare(String(b.word)));
  return arr;
});

onMounted(load);

async function load() {
  loading.value = true;
  err.value = '';
  try { data.value = await api.words(); } catch (e) { err.value = e.message || '加载单词本失败'; }
  loading.value = false;
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function resetCard() {
  answered.value = false;
  picked.value = null;
  typed.value = '';
  card.value = null;
  const entry = cur.value;
  if (!entry) return;
  if (mode.value === 'learn') {
    card.value = { entry, type: 'learn' };
    return;
  }
  const type = (entry.stage || 1) <= 2 ? 'recognition' : 'spelling';
  if (type === 'recognition') {
    const pool = [];
    for (const w of words.value) if (w.id !== entry.id && w.zh) pool.push(w.zh);
    for (const w of newBatch.value) if (w.zh) pool.push(w.zh);
    const distractors = shuffle([...new Set(pool)].filter((z) => z !== entry.zh)).slice(0, 3);
    const options = shuffle([{ zh: entry.zh, correct: true }, ...distractors.map((z) => ({ zh: z, correct: false }))]);
    card.value = { entry, type, options };
  } else {
    const hint = String(entry.word || '').split(/\s+/).map((w) => (w ? w[0] + ' _'.repeat(Math.max(0, w.length - 1)) : '')).join('   ');
    card.value = { entry, type: 'spelling', hint };
  }
}

function startReview() {
  if (!dueList.value.length) return;
  queue.value = [...dueList.value];
  qi.value = 0;
  results.value = [];
  summary.value = null;
  msg.value = '';
  mode.value = 'review';
  resetCard();
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
}

function startLearn() {
  if (!newBatch.value.length) return;
  queue.value = [...newBatch.value];
  qi.value = 0;
  results.value = [];
  summary.value = null;
  msg.value = '';
  mode.value = 'learn';
  resetCard();
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
}

function chooseOption(opt) {
  if (answered.value || !card.value) return;
  picked.value = opt;
  answered.value = true;
  results.value.push({ id: card.value.entry.id, mode: 'recognition', correct: Boolean(opt.correct) });
}

function normText(s) {
  return String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim();
}

function submitSpelling() {
  if (answered.value || !card.value) return;
  if (!typed.value.trim()) return;
  answered.value = true;
  const correct = normText(typed.value) === normText(card.value.entry.word);
  picked.value = { correct };
  results.value.push({ id: card.value.entry.id, mode: 'spelling', correct });
}

function rateLearn(known) {
  if (!card.value || saving.value) return;
  results.value.push({ word: card.value.entry.word, known });
  nextCard();
}

async function nextCard() {
  if (qi.value + 1 < queue.value.length) {
    qi.value += 1;
    resetCard();
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
    return;
  }
  await finishSession();
}

async function finishSession() {
  if (saving.value) return;
  saving.value = true;
  msg.value = '';
  const kind = mode.value;
  const res = results.value.slice();
  const correct = res.filter((r) => (kind === 'learn' ? r.known : r.correct)).length;
  try {
    let out;
    if (kind === 'review') out = await api.reviewWords(res.map((r) => ({ id: r.id, mode: r.mode, correct: r.correct })));
    else out = await api.learnWords(res);
    data.value = out.payload;
    emit('updated', out.state);
    summary.value = { kind, total: res.length, correct };
    mode.value = 'done';
    if (typeof window !== 'undefined') window.scrollTo(0, 0);
  } catch (e) {
    msg.value = e.message || '保存结果失败';
  }
  saving.value = false;
}

function backToList() {
  mode.value = 'list';
  queue.value = [];
  card.value = null;
  resetCard();
}

async function removeWord(id) {
  try {
    const out = await api.removeWord(id);
    data.value = out.payload;
    emit('updated', out.state);
  } catch (e) {
    msg.value = e.message || '移除失败';
  }
}

function sourceLabel(w) { return WORD_SOURCE_LABELS[w.source] || w.source || ''; }
function stageLabel(w) { return WORD_STAGE_LABELS[w.stage] || '新学'; }
function dueText(w) {
  const today = data.value ? data.value.today : '';
  if (w.due <= today) return '今天该复习';
  return '下次复习 ' + w.due.slice(5).replace('-', '/');
}
</script>

<template>
  <section>
    <div class="sec-head">
      <h2 class="sec-title">单词本</h2>
      <span class="sec-note">按记忆曲线复习 · {{ curve }}</span>
    </div>

    <div v-if="loading" class="panel">正在翻开单词本…</div>
    <div v-else-if="err" class="panel">加载失败：{{ err }} <button class="link-btn" @click="load">重试</button></div>
    <template v-else-if="data">
      <!-- 列表 -->
      <template v-if="mode === 'list'">
        <div class="wd-hero">
          <div class="wd-stat"><b>{{ stats.total }}</b><span>已收录</span></div>
          <div class="wd-stat"><b :class="{ hot: stats.due > 0 }">{{ stats.due }}</b><span>今日待复习</span></div>
          <div class="wd-stat"><b>{{ plan.learnedToday }}/{{ plan.dailyNew }}</b><span>今日新词</span></div>
          <div class="wd-stat"><b>{{ stats.mastered }}</b><span>已掌握</span></div>
          <div class="wd-stat"><b>{{ plan.level }}</b><span>当前级别词表</span></div>
        </div>

        <div class="panel wd-actions">
          <div class="wd-act-main">
            <button class="btn btn-primary" :disabled="!dueList.length" @click="startReview">开始复习{{ dueList.length ? '（' + dueList.length + '）' : '' }} →</button>
            <button class="btn btn-ghost" :disabled="!newBatch.length" @click="startLearn">{{ plan.remainingToday > 0 ? '学今日新词（' + newBatch.length + '）' : '今日新词已学完' }}</button>
          </div>
          <div class="wd-act-note">
            <template v-if="!stats.total">单词本还是空的：读材料时点高亮的词 → 「＋ 加入单词本」，或者点上面「学今日新词」按 {{ plan.level }} 级别词表开始。</template>
            <template v-else>学习中 {{ stats.learning }} · 已掌握 {{ stats.mastered }}（阶段 ≥ 6）· 词表还剩 {{ plan.bankRemaining }} 个新词</template>
          </div>
        </div>
        <div v-if="msg" class="err-line">{{ msg }}</div>

        <div v-if="!words.length" class="panel empty" style="margin-top: 14px">
          <p>还没有收录任何单词。</p>
          <p class="panel-lead">在场景材料里点高亮的词可以加入单词本；也可以直接学今天的新词。</p>
        </div>
        <div v-else class="wd-list">
          <div v-for="w in sortedWords" :key="w.id" class="wd-row" :class="{ due: w.due <= data.today }">
            <div class="wd-row-main">
              <div class="wd-row-top">
                <span class="wd-w">{{ w.word }}</span>
                <span v-if="w.phonetic" class="wd-ph">{{ w.phonetic }}</span>
                <span class="chip">{{ sourceLabel(w) }}</span>
                <span v-if="w.level" class="chip">{{ w.level }}</span>
              </div>
              <div class="wd-row-zh">{{ w.pos ? w.pos + ' ' : '' }}{{ w.zh || '（释义待补充）' }}</div>
              <div v-if="w.example" class="wd-row-ex">{{ w.example }}</div>
            </div>
            <div class="wd-row-side">
              <span class="chip" :class="{ done: w.stage >= 6, next: w.due <= data.today }">{{ stageLabel(w) }}</span>
              <span class="wd-due">{{ dueText(w) }}</span>
              <button class="link-btn" type="button" title="移出单词本" @click="removeWord(w.id)">移除</button>
            </div>
          </div>
        </div>
      </template>

      <!-- 复习 -->
      <div v-else-if="mode === 'review' && card" class="panel wd-session">
        <div class="wd-sess-head">
          <span class="sec-note">{{ qi + 1 }} / {{ queue.length }}</span>
          <span class="chip next">{{ card.type === 'spelling' ? '拼写' : '认词' }} · {{ stageLabel(card.entry) }}</span>
        </div>

        <template v-if="card.type === 'recognition'">
          <div class="wd-big">{{ card.entry.word }}</div>
          <div v-if="card.entry.phonetic" class="wd-ph">{{ card.entry.phonetic }}</div>
          <div class="wd-prompt">选出正确的中文意思</div>
          <div class="wd-opts">
            <button
              v-for="(opt, i) in card.options" :key="i" type="button" class="wd-opt"
              :class="{ right: answered && opt.correct, wrong: answered && picked === opt && !opt.correct }"
              :disabled="answered" @click="chooseOption(opt)"
            >{{ opt.zh }}</button>
          </div>
          <div v-if="answered" class="rv-result" :class="picked && picked.correct ? 'ok' : 'no'">
            <div class="rv-verdict">{{ picked && picked.correct ? '✓ 选对了' : '✗ 没选对' }}</div>
            <div class="rv-answer">{{ card.entry.word }} —— {{ card.entry.zh }}</div>
            <div v-if="card.entry.example" class="rv-note">{{ card.entry.example }}</div>
          </div>
        </template>

        <template v-else>
          <div class="wd-prompt">根据中文和提示，拼出英文</div>
          <div class="wd-meaning">{{ card.entry.pos ? card.entry.pos + ' ' : '' }}{{ card.entry.zh }}</div>
          <div class="wd-hint">{{ card.hint }}</div>
          <input
            class="rv-input" v-model="typed" :disabled="answered" @keyup.enter="submitSpelling"
            placeholder="输入英文单词或短语…" autocomplete="off" spellcheck="false"
          />
          <div v-if="answered" class="rv-result" :class="picked && picked.correct ? 'ok' : 'no'">
            <div class="rv-verdict">{{ picked && picked.correct ? '✓ 拼写正确' : '✗ 拼写有误 —— 正确写法：' }}</div>
            <div class="rv-answer">{{ card.entry.word }}</div>
            <div v-if="card.entry.example" class="rv-note">{{ card.entry.example }}</div>
          </div>
        </template>

        <div v-if="msg" class="err-line">{{ msg }}</div>
        <div class="row-actions">
          <button v-if="card.type === 'spelling' && !answered" class="btn btn-primary btn-sm" :disabled="!typed.trim()" @click="submitSpelling">检查</button>
          <button v-if="answered" class="btn btn-primary btn-sm" :disabled="saving" @click="nextCard">{{ qi + 1 === queue.length ? (saving ? '结算中…' : '完成本轮 →') : '下一个 →' }}</button>
          <button class="link-btn" @click="backToList">先退出</button>
        </div>
      </div>

      <!-- 学新词 -->
      <div v-else-if="mode === 'learn' && card" class="panel wd-session">
        <div class="wd-sess-head">
          <span class="sec-note">新词 {{ qi + 1 }} / {{ queue.length }}</span>
          <span class="chip next">{{ plan.level }} 词表</span>
        </div>
        <div class="wd-big">{{ card.entry.word }}</div>
        <div v-if="card.entry.phonetic" class="wd-ph">{{ card.entry.phonetic }}</div>
        <div class="wd-meaning">{{ card.entry.pos ? card.entry.pos + ' ' : '' }}{{ card.entry.zh }}</div>
        <div v-if="card.entry.example" class="wd-ex">{{ card.entry.example }}</div>
        <div class="wd-prompt">认识这个词吗？</div>
        <div class="row-actions">
          <button class="btn btn-primary btn-sm" :disabled="saving" @click="rateLearn(true)">认识（2 天后复习）</button>
          <button class="btn btn-ghost btn-sm" :disabled="saving" @click="rateLearn(false)">不认识（明天再见）</button>
          <button class="link-btn" @click="backToList">先退出</button>
        </div>
        <div v-if="msg" class="err-line">{{ msg }}</div>
      </div>

      <!-- 本轮结果 -->
      <div v-else-if="mode === 'done' && summary" class="panel wd-session">
        <div class="place-kicker">{{ summary.kind === 'review' ? 'REVIEW DONE' : 'NEW WORDS LEARNED' }}</div>
        <h2 class="panel-title">{{ summary.kind === 'review' ? '本轮复习完成' : '今日新词已收录' }}</h2>
        <p class="panel-lead">
          {{ summary.kind === 'review'
            ? '答对 ' + summary.correct + ' / ' + summary.total + ' · 答对的词已按记忆曲线排好下一次，答错的回到第 1 级明天再见。'
            : '已收录 ' + summary.total + ' 个新词（其中认识 ' + summary.correct + ' 个）· 认识的 2 天后复习，不认识的明天复习。' }}
        </p>
        <div class="row-actions">
          <button class="btn btn-primary" @click="backToList">返回单词本 →</button>
        </div>
      </div>
    </template>
  </section>
</template>

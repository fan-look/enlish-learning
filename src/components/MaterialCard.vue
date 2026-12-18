<script setup>
import { computed, ref, watch } from 'vue';
import * as api from '../api.js';

const props = defineProps({ material: { type: Object, required: true } });
const active = ref(null);
const addState = ref('idle'); // idle | saving | done
const addErr = ref('');

watch(active, () => {
  addState.value = 'idle';
  addErr.value = '';
});

const keys = computed(() => Object.keys(props.material.glosses || {}).sort((a, b) => b.length - a.length));
const keyMap = computed(() => {
  const m = {};
  for (const k of keys.value) m[k.toLowerCase()] = k;
  return m;
});

function esc(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function segs(src) {
  const s = String(src || '');
  if (!s || !keys.value.length) return [{ t: s, k: null }];
  const re = new RegExp('(' + keys.value.map(esc).join('|') + ')', 'gi');
  const out = [];
  for (const p of s.split(re)) {
    if (!p) continue;
    out.push({ t: p, k: keyMap.value[p.toLowerCase()] || null });
  }
  return out;
}

const kind = computed(() => props.material.kind || 'paper');
const titleSegs = computed(() => segs(props.material.title || ''));
const bodySegs = computed(() => segs(props.material.body || ''));

async function addToWordbook() {
  if (!active.value) return;
  if (addState.value === 'saving' || addState.value === 'done') return;
  addState.value = 'saving';
  addErr.value = '';
  try {
    await api.addWord({
      word: active.value,
      zh: props.material.glosses[active.value] || '',
      source: 'material',
    });
    addState.value = 'done';
  } catch (e) {
    addState.value = 'idle';
    addErr.value = e.message || '加入失败';
  }
}
</script>

<template>
  <div>
    <div v-if="kind === 'sms'" class="mat-sms">
      <div class="sms-meta"><span class="sms-dot"></span>{{ material.label }} · 来自 {{ material.from }}</div>
      <div class="sms-bubble"><template v-for="(s, i) in bodySegs" :key="i"><button v-if="s.k" class="gl" type="button" @click="active = s.k">{{ s.t }}</button><span v-else>{{ s.t }}</span></template></div>
    </div>

    <div v-else class="mat-paper" :class="'mat-' + kind">
      <div class="mat-label">{{ material.label }}</div>
      <template v-if="kind === 'email'">
        <div class="mat-meta">From: {{ material.from }}</div>
        <div class="mat-subject">{{ material.subject }}</div>
        <div class="mat-rule"></div>
      </template>
      <template v-else>
        <div class="mat-subject mat-doc-title"><template v-for="(s, i) in titleSegs" :key="i"><button v-if="s.k" class="gl" type="button" @click="active = s.k">{{ s.t }}</button><span v-else>{{ s.t }}</span></template></div>
        <div class="mat-rule"></div>
      </template>
      <div class="mat-body"><template v-for="(s, i) in bodySegs" :key="i"><button v-if="s.k" class="gl" type="button" @click="active = s.k">{{ s.t }}</button><span v-else>{{ s.t }}</span></template></div>
    </div>

    <div v-if="active" class="gloss-pop" @click.self="active = null">
      <div class="gloss-card">
        <div class="gloss-word">{{ active }}</div>
        <div class="gloss-zh">{{ material.glosses[active] }}</div>
        <div v-if="addErr" class="err-line" style="margin: 0 0 10px">{{ addErr }}</div>
        <div class="row-actions" style="margin-top: 0">
          <button class="btn btn-primary btn-sm" :disabled="addState === 'saving' || addState === 'done'" @click="addToWordbook">
            {{ addState === 'done' ? '✓ 已加入单词本' : addState === 'saving' ? '加入中…' : '＋ 加入单词本' }}
          </button>
          <button class="btn btn-ghost btn-sm" @click="active = null">知道了</button>
        </div>
      </div>
    </div>
  </div>
</template>

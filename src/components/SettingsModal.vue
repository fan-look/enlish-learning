<script setup>
import { ref, computed, onMounted } from 'vue';
import * as api from '../api.js';

const props = defineProps({ payload: Object });
const emit = defineEmits(['close', 'updated']);

const loading = ref(true);
const saving = ref(false);
const testing = ref(false);
const msg = ref('');
const msgType = ref('');
const testResult = ref(null);

const source = ref('auto');
const protocol = ref('openai');
const baseUrl = ref('');
const model = ref('');
const token = ref('');
const hasToken = ref(false);
const tokenHint = ref('');
const envAvailable = ref(false);

const llm = computed(() => (props.payload && props.payload.llm) || { enabled: false });

onMounted(async () => {
  try {
    const s = await api.settings();
    source.value = s.source;
    protocol.value = s.local.protocol || 'openai';
    baseUrl.value = s.local.baseUrl || '';
    model.value = s.local.model || '';
    hasToken.value = s.local.hasToken;
    tokenHint.value = s.local.tokenHint || '';
    envAvailable.value = s.envAvailable;
  } catch (e) {
    msg.value = e.message || '读取设置失败';
    msgType.value = 'err';
  }
  loading.value = false;
});

async function save() {
  if (saving.value) return;
  saving.value = true;
  msg.value = '';
  msgType.value = '';
  try {
    const res = await api.saveSettings({
      source: source.value,
      local: {
        protocol: protocol.value,
        baseUrl: baseUrl.value.trim(),
        model: model.value.trim(),
        token: token.value,
      },
    });
    hasToken.value = res.local.hasToken;
    tokenHint.value = res.local.tokenHint;
    token.value = '';
    emit('updated', res.state);
    if (res.llm.enabled) {
      msg.value = '已保存 · 当前生效：' + (res.llm.source === 'local' ? '本地 token' : '项目 key') + ' · ' + res.llm.model + '（' + res.llm.protocol + '）';
      msgType.value = 'ok';
    } else {
      msg.value = '已保存 · 当前还是演示模式（没有可用的 key / token，或所选来源没配置）';
      msgType.value = 'err';
    }
  } catch (e) {
    msg.value = e.message || '保存失败';
    msgType.value = 'err';
  }
  saving.value = false;
}

async function test() {
  if (testing.value) return;
  testing.value = true;
  testResult.value = null;
  try {
    const res = await api.testSettings({
      local: {
        protocol: protocol.value,
        baseUrl: baseUrl.value.trim(),
        model: model.value.trim(),
        token: token.value,
      },
    });
    testResult.value = res;
  } catch (e) {
    testResult.value = { ok: false, error: e.message || '测试失败' };
  }
  testing.value = false;
}
</script>

<template>
  <div class="modal-back" @click.self="emit('close')">
    <div class="modal">
      <div class="modal-head">
        <h3>模型设置</h3>
        <button class="link-btn" @click="emit('close')">关闭 ✕</button>
      </div>
      <p class="panel-lead" style="margin-bottom: 12px">批改和「对答案」都要用一个模型。两种来源都支持，随时切换；都不配就是演示模式。</p>

      <div v-if="loading" class="empty-line">读取设置中…</div>
      <template v-else>
        <div class="src-opts">
          <button class="src-opt" type="button" :class="{ on: source === 'auto' }" @click="source = 'auto'">
            <b>自动</b><span>本地 token 优先，没有再退回项目 key</span>
          </button>
          <button class="src-opt" type="button" :class="{ on: source === 'local' }" @click="source = 'local'">
            <b>本地 token（套餐）</b><span>填套餐给的接口地址 + token</span>
          </button>
          <button class="src-opt" type="button" :class="{ on: source === 'env' }" @click="source = 'env'">
            <b>项目 key</b><span>环境变量 DEEPSEEK_API_KEY</span>
          </button>
        </div>

        <div class="field-row">
          <div class="field">
            <label>协议</label>
            <select v-model="protocol">
              <option value="openai">OpenAI 兼容（/chat/completions）</option>
              <option value="anthropic">Anthropic 兼容（/v1/messages）</option>
            </select>
          </div>
          <div class="field">
            <label>模型名</label>
            <input v-model="model" placeholder="如 deepseek-chat / MiniMax-M2" spellcheck="false" />
          </div>
        </div>
        <div class="field">
          <label>Base URL</label>
          <input v-model="baseUrl" placeholder="如 https://api.deepseek.com/v1 或 https://api.minimaxi.com/anthropic" spellcheck="false" />
        </div>
        <div class="field">
          <label>Token</label>
          <input
            v-model="token"
            type="password"
            :placeholder="hasToken ? '已保存（尾号 ' + tokenHint + '），留空 = 不改' : '粘贴套餐或平台的 token'"
            spellcheck="false"
            autocomplete="off"
          />
        </div>

        <div class="row-actions" style="margin-top: 4px">
          <button class="btn btn-primary btn-sm" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存并应用' }}</button>
          <button class="btn btn-ghost btn-sm" :disabled="testing" @click="test">{{ testing ? '测试中…' : '测试连接' }}</button>
        </div>

        <div v-if="msg" class="modal-msg" :class="msgType">{{ msg }}</div>
        <div v-if="testResult" class="modal-msg" :class="testResult.ok ? 'ok' : 'err'">
          <template v-if="testResult.ok">✓ 连接成功 · {{ testResult.latencyMs }} ms · 返回：{{ testResult.reply }}</template>
          <template v-else>✗ 连不上：{{ testResult.error }}</template>
        </div>

        <div class="modal-hint">
          当前生效：{{ llm.enabled ? (llm.source === 'local' ? '本地 token' : '项目 key') + ' · ' + llm.model + '（' + (llm.protocol || 'openai') + '）' : '演示模式（未配置）' }} · 环境变量 key：{{ envAvailable ? '已设置' : '未设置' }}<br />
          · 本地 token 存在 data/settings.json（已 gitignore，不会提交）<br />
          · 套餐多为 OpenAI 或 Anthropic 兼容：把文档里的 base URL、模型名、token 填进来；不确定用哪种协议就两个各测一次<br />
          · 保存后立即生效，不用重启后端
        </div>
      </template>
    </div>
  </div>
</template>

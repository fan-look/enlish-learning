<script setup>
import { ref, computed } from 'vue';
import * as api from '../api.js';

const props = defineProps({ user: Object });
const emit = defineEmits(['close', 'changed']);

const current = ref(props.user || null);
const tab = ref('login'); // login | register | key
const username = ref('');
const password = ref('');
const password2 = ref('');
const keyInput = ref('');
const busy = ref(false);
const msg = ref('');
const msgType = ref('');
const copied = ref(false);
const showKey = ref(false);

const maskedKey = computed(() => {
  const k = current.value && current.value.projectKey;
  if (!k) return '';
  return k.slice(0, 7) + '…' + k.slice(-4);
});

async function submit() {
  if (busy.value) return;
  msg.value = '';
  msgType.value = '';
  const name = username.value.trim();
  const pass = password.value;
  if (tab.value !== 'key' && !name) { msg.value = '请填写用户名'; msgType.value = 'err'; return; }
  if (tab.value === 'register' && pass !== password2.value) { msg.value = '两次输入的密码不一致'; msgType.value = 'err'; return; }
  busy.value = true;
  try {
    let res;
    if (tab.value === 'login') res = await api.login(name, pass);
    else if (tab.value === 'register') res = await api.register(name, pass);
    else res = await api.keyLogin(keyInput.value.trim());
    api.setToken(res.token);
    current.value = res.user;
    emit('changed', res.user);
  } catch (e) {
    msg.value = e.message || '操作失败';
    msgType.value = 'err';
  }
  busy.value = false;
}

async function logout() {
  try { await api.logout(); } catch (e) { /* ignore */ }
  api.clearToken();
  current.value = null;
  emit('changed', null);
}

async function rotate() {
  if (busy.value) return;
  if (typeof window !== 'undefined' && !window.confirm('重新生成后，旧的项目 key 立即失效，需要更新到你的 skill / MCP / 脚本里。继续吗？')) return;
  busy.value = true;
  msg.value = '';
  msgType.value = '';
  try {
    const res = await api.rotateKey();
    current.value = res.user;
    copied.value = false;
    showKey.value = false;
    msg.value = '已生成新的项目 key';
    msgType.value = 'ok';
  } catch (e) {
    msg.value = e.message || '生成失败';
    msgType.value = 'err';
  }
  busy.value = false;
}

async function pushLocal() {
  if (busy.value) return;
  if (typeof window !== 'undefined' && !window.confirm('会用“未登录时本地进度”覆盖当前账号里的数据（账号里已有的进度会被替换）。继续吗？')) return;
  busy.value = true;
  msg.value = '';
  msgType.value = '';
  try {
    await api.pushLocal();
    msg.value = '已把本地进度推送到账号';
    msgType.value = 'ok';
    emit('changed', current.value);
  } catch (e) {
    msg.value = e.message || '推送失败';
    msgType.value = 'err';
  }
  busy.value = false;
}

async function copyKey() {
  const k = current.value && current.value.projectKey;
  if (!k) return;
  try {
    await navigator.clipboard.writeText(k);
    copied.value = true;
  } catch (e) {
    showKey.value = true;
    msg.value = '复制失败，请手动选中复制';
    msgType.value = 'err';
  }
}
</script>

<template>
  <div class="modal-back" @click.self="emit('close')">
    <div class="modal">
      <div class="modal-head">
        <h3>{{ current ? '账号与同步' : '登录 / 注册' }}</h3>
        <button class="link-btn" @click="emit('close')">关闭 ✕</button>
      </div>

      <template v-if="!current">
        <p class="panel-lead" style="margin-bottom: 12px">不登录也能用，数据留在这台机器上。登录后学习记录归到你的账号，还可以用「项目 key」通过 API 推送/拉取数据（给 skill、MCP 或脚本用）。</p>
        <div class="src-opts">
          <button class="src-opt" type="button" :class="{ on: tab === 'login' }" @click="tab = 'login'; msg = ''"><b>登录</b><span>用户名 + 密码</span></button>
          <button class="src-opt" type="button" :class="{ on: tab === 'register' }" @click="tab = 'register'; msg = ''"><b>注册</b><span>2 秒建一个本地账号</span></button>
          <button class="src-opt" type="button" :class="{ on: tab === 'key' }" @click="tab = 'key'; msg = ''"><b>项目 key 登录</b><span>用已发出的 pk_ 关联</span></button>
        </div>

        <template v-if="tab !== 'key'">
          <div class="field">
            <label>用户名</label>
            <input v-model="username" placeholder="2–20 位，字母 / 数字 / 下划线 / 中文" autocomplete="username" spellcheck="false" @keyup.enter="submit" />
          </div>
          <div class="field">
            <label>密码</label>
            <input v-model="password" type="password" placeholder="至少 6 位" :autocomplete="tab === 'register' ? 'new-password' : 'current-password'" @keyup.enter="submit" />
          </div>
          <div v-if="tab === 'register'" class="field">
            <label>确认密码</label>
            <input v-model="password2" type="password" placeholder="再输一次" autocomplete="new-password" @keyup.enter="submit" />
          </div>
        </template>
        <div v-else class="field">
          <label>项目 key</label>
          <input v-model="keyInput" placeholder="pk_…" autocomplete="off" spellcheck="false" @keyup.enter="submit" />
        </div>

        <div class="row-actions">
          <button class="btn btn-primary btn-sm" :disabled="busy" @click="submit">{{ busy ? '请稍候…' : tab === 'register' ? '注册并登录' : tab === 'key' ? '用 key 登录' : '登录' }}</button>
        </div>
        <div v-if="msg" class="modal-msg" :class="msgType">{{ msg }}</div>
        <div class="modal-hint">
          账号信息存在本机 data/accounts.json（已 gitignore）；密码用 scrypt 加盐哈希保存，不会明文存储。<br />
          「项目 key 登录」适合：项目/其它设备把你的账号关联 key 发过来，粘贴即可接着用同一份学习数据。
        </div>
      </template>

      <template v-else>
        <div class="acct-user">
          <div class="acct-avatar">{{ current.username.slice(0, 1).toUpperCase() }}</div>
          <div>
            <b>{{ current.username }}</b>
            <div class="sec-note">已登录 · 学习记录归到这个账号</div>
          </div>
        </div>

        <div class="acct-label">项目 key（用于 API 关联 / 推送数据）</div>
        <div class="key-box">
          <code>{{ showKey ? current.projectKey : maskedKey }}</code>
          <div class="key-actions">
            <button class="btn btn-ghost btn-sm" type="button" @click="showKey = !showKey">{{ showKey ? '隐藏' : '显示' }}</button>
            <button class="btn btn-ghost btn-sm" type="button" @click="copyKey">{{ copied ? '✓ 已复制' : '复制' }}</button>
          </div>
        </div>

        <div class="row-actions">
          <button class="btn btn-primary btn-sm" :disabled="busy" @click="pushLocal">把本地进度推送到账号</button>
          <button class="btn btn-ghost btn-sm" :disabled="busy" @click="rotate">重新生成 key</button>
          <button class="btn btn-ghost btn-sm" :disabled="busy" @click="logout">退出登录</button>
        </div>
        <div v-if="msg" class="modal-msg" :class="msgType">{{ msg }}</div>

        <div class="modal-hint">
          外部工具（skill / MCP / 脚本）带上 <code>Authorization: Bearer &lt;项目 key&gt;</code> 即可读写你的学习数据：<br />
          · <code>GET /api/sync/pull</code> 拉取完整状态（档案、表达本、单词本）<br />
          · <code>POST /api/sync/push</code> 推送 <code>{"state": {…}}</code> 覆盖保存<br />
          · 登录后在本页「把本地进度推送到账号」会把未登录时的进度复制进来（覆盖账号现有数据）<br />
          · 所有数据仍在本机 data/state.json 的 users.&lt;账号 id&gt; 下
        </div>
      </template>
    </div>
  </div>
</template>

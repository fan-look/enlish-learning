# VEGAS 七日 · 英语旅行手账

一个**网页本地的 AI 英语学习工具**：假设你要去拉斯维加斯玩七天，从订房邮件到退房账单，每天一站，把整趟旅行用英语先走一遍。

- **读**：每天一份「真实感材料」——酒店确认邮件、接驳车短信、入住单、牛排馆菜单、票务条款、参团确认、退房账单；带底色的词点一下看中文。
- **抓表达**：3 个中文场景句，先自己写英文，再对母语者的说法（带点评）。
- **写**：一段任务型短写作（60–100 词邮件/短信/留言）。
- **批改**：AI 最多挑 3 处最该改的，区分语法 / 语气 / 用词，给「你写的 → 母语者会写 → 为什么」，并估 CEFR（A2/B1/B2）。
- **隔天复习**：每天带走的 5 个表达进表达本，第二天开场先复习（看中文写英文），间隔重复排期（1 → 3 → 7 → 14 → 30 天）。
- **学习者档案**：CEFR、写作三维分（准确 / 丰富 / 得体）、词汇分、常错点台账、每日记录。

## 跑起来

需要 Node 22+。

```bash
npm install
npm run build
npm start          # http://localhost:8787
```

### 两种模型来源（都支持，界面里随时切）

点右上角的「演示模式 / 模型已连接」打开 **模型设置**，三选一：

1. **本地 token（套餐）** —— 直接填套餐给的 Base URL、模型名、Token；协议支持 **OpenAI 兼容**（/chat/completions）和 **Anthropic 兼容**（/v1/messages）。点「测试连接」→「保存并应用」立即生效，不用重启。配置存在 data/settings.json（已 gitignore，不会提交，界面不回显 token）。
2. **项目 key（环境变量）** —— DEEPSEEK_API_KEY 或 LLM_API_KEY（可选 LLM_BASE_URL、LLM_MODEL）。
3. **自动**（默认）—— 本地 token 配了就用它，否则用环境变量。

两种都没配也能跑：**演示模式** —— 流程全通，但批改只是字数 + 礼貌用语的规则检查，页面会明确标出。

```bash
# 项目 key 模式示例
export DEEPSEEK_API_KEY=sk-...
export LLM_BASE_URL=https://api.deepseek.com/v1   # 可选
export LLM_MODEL=deepseek-chat                     # 可选
npm start
```

> 本地 token 模式（套餐）：打开 http://localhost:8787 → 右上角「演示模式」→ 选「本地 token（套餐）」→ 填协议 / 模型名 / Base URL / Token → 测试连接 → 保存并应用。
> 没套餐时想验证这条链路，可用假模型：`node scripts/mock-llm.mjs` 监听 9999（同时支持两种协议），Base URL 填 http://localhost:9999/v1，Token 随便填。

开发模式（热更新，前端 5173 代理到后端 8787）：

```bash
npm run server   # 终端 1
npm run web      # 终端 2
```

## 七天行程

| Day | 场景 | 读什么 | 写什么 |
|---|---|---|---|
| 01 行前 | 预订确认邮件 | Resort fee、提前入住、免费取消线 | 回酒店确认预订、问 early check-in |
| 02 落地 | 接机拼车短信 | Shared shuttle、flat fare | 回短信告诉司机你在 4 号门 |
| 03 入住 | 前台入住单 | 押金是 hold 不是扣款 | 问 hold 何时释放、请求换安静房 |
| 04 吃饭 | 牛排馆菜单 | à la carte、gratuity、dress code | 发订位消息、问配菜和着装 |
| 05 看秀 | 票务条款 | 售出不退、迟到不保证入场、包尺寸 | 问迟到能否入场、能否换日期 |
| 06 一日游 | 大峡谷参团确认 | 48 小时改期线、rain or shine | 写改期邮件（有人生病） |
| 07 退房 | 退房账单 | mini bar、late checkout | 写账单更正邮件（两瓶水没动过） |

## 学习者模型

- **CEFR**：基于每次批改的滚动平均（<42 → A2，<68 → B1，其余 B2），不是测试题估的。
- **写作三维分**：accuracy / range / tone，每次批改后 EMA（0.5 权重）更新。
- **词汇分**：表达按 SRS 阶段加权（新学 0.3 / 熟悉 0.6 / 巩固及以上 1.0）。
- **常错点台账**：批改里每条问题的 tag（冠词、时态、介词、搭配、正式度、礼貌策略……）累计。
- **SRS**：阶段 1→5，间隔 1 / 3 / 7 / 14 / 30 天；答对升一级，答错退回阶段 1（明天再见）。

## 项目结构

```text
server/
  content.js    # 七天场景内容（材料、术语标注、场景句、写作任务、表达）
  llm.js        # 模型接入：本地 token（套餐）/ 项目 key；OpenAI + Anthropic 协议
  store.js      # 本地数据层 data/state.json，结构按多用户预留
  index.js      # Express：状态、发现、批改、完成、复习、模型设置
src/
  App.vue               # 顶栏 + 四个视图切换 + 模型设置入口
  components/
    HomeView.vue        # 行程 + 进度
    LessonView.vue      # 复习 → 读 → 抓表达 → 写 → 批改
    MaterialCard.vue    # 材料渲染（邮件/短信/菜单/条款/账单/纸张）+ 点词查义
    BankView.vue        # 表达本
    ProfileView.vue     # 学习者档案
    SettingsModal.vue   # 模型设置：来源切换 / 测试连接 / 保存
  style.css
data/state.json         # 运行时生成（已 gitignore）
data/settings.json      # 本地 token 配置（已 gitignore）
```

## API

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | /api/state | 学习者状态 + 今日待复习 + 模型状态 |
| GET | /api/days | 行程摘要 |
| GET | /api/days/:id | 某天完整内容 |
| POST | /api/days/:id/discover | 对答案 + 点评 |
| POST | /api/days/:id/grade | 批改 + 更新学习者模型 |
| POST | /api/days/:id/complete | 完成今日 |
| POST | /api/review/submit | 提交复习结果、推进 SRS |
| POST | /api/reset | 清空本地状态 |
| GET | /api/settings | 当前模型来源（token 打码）与环境变量是否可用 |
| POST | /api/settings | 保存来源与本地 token 配置（立即生效） |
| POST | /api/settings/test | 用表单里的配置试连一次模型 |

## 边界与后续

- **语音是第二阶段**：交互通道以后加；场景、学习者模型、表达本不用动。
- **单人本地**：数据在 data/state.json，结构带 users 维度，将来换 SQLite/Postgres 不动逻辑；后端接口也能直接套到 harness 上做多用户。
- 演示模式（无 key）的分数不是真实评估，页面已标注。
- 环境变量：DEEPSEEK_API_KEY / LLM_API_KEY、LLM_BASE_URL、LLM_MODEL、PORT、DATA_DIR。
- 模型来源：界面「模型设置」里的本地 token（存 data/settings.json）或环境变量，二选一或自动；协议支持 OpenAI 兼容与 Anthropic 兼容。
- 开发辅助：scripts/check-content.mjs（内容校验）、scripts/mock-llm.mjs（假模型，两种协议）、scripts/shots.cjs、scripts/review-test.cjs、scripts/settings-test.cjs（Playwright 走查）。

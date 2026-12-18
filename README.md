# 语景 LingoScene · AI 英语场景学习

一个**多场景 + AI 的英语学习网站**（本地运行）：每个场景都是若干天的真实英语任务 —— 读一份材料、抓几句母语表达、写一段回复、AI 批改、进表达本按记忆曲线复习。

- **多场景**：内置「拉斯维加斯七日」「职场新人周」「咖啡店与餐厅」，在「场景」页选择、随时切换；学习进度按「场景:天」隔离。
- **AI 批改**：最多挑 3 处最该改的，区分语法 / 语气 / 用词，给「你写的 → 母语者会写 → 为什么」，并估 CEFR（A2/B1/B2）。
- **表达本**：每天带走 5 个表达，按间隔重复复习（1 → 3 → 7 → 14 → 30 天）。
- **2 分钟快速定级**：12 道选择题估出 CEFR 初始级别，决定词表起点和每日新词上限。
- **单词本**：材料里点高亮词可加入；也支持分级词表（A2/B1/B2/C1 各 20 词），按记忆曲线复习（1 → 2 → 4 → 7 → 15 → 30 → 60 → 120 天）。
- **本地账号 + 项目 key + 同步 API**：不登录照常用；登录后数据按账号隔离，项目 key 可给 Skill / MCP / 脚本读写学习数据。
- **用 Skill 和 MCP 添加自定义场景**：让 AI 按 schema 生成新场景（如海关入境、租房看房）并写入网站，见 `integrations/README.md`。

## 跑起来

需要 Node 22+。

```bash
npm install
npm run build
npm start          # http://localhost:8787
```

### 两种模型来源（界面里随时切）

点右上角的「演示模式 / 模型已连接」打开 **模型设置**，三选一：

1. **本地 token（套餐）**：填 Base URL、模型名、Token；协议支持 OpenAI 兼容（/chat/completions）和 Anthropic 兼容（/v1/messages）。测试连接 → 保存并应用，立即生效。配置存在 data/settings.json（已 gitignore，界面不回显 token）。
2. **项目 key（环境变量）**：DEEPSEEK_API_KEY 或 LLM_API_KEY（可选 LLM_BASE_URL、LLM_MODEL）。
3. **自动**（默认）：本地 token 配了就用它，否则用环境变量。

都没配也能跑：**演示模式** —— 流程全通，批改只是字数 + 礼貌用语的规则检查，页面会明确标注。

```bash
# 项目 key 模式示例
export DEEPSEEK_API_KEY=sk-...
export LLM_BASE_URL=https://api.deepseek.com/v1   # 可选
export LLM_MODEL=deepseek-chat                     # 可选
npm start
```

开发模式（热更新）：`npm run server` + `npm run web`（5173 代理到 8787）；或 `npm run mcp` 启动 MCP server。

## 内置场景

| 场景 | id | 天数 | 主题 |
|---|---|---|---|
| 拉斯维加斯七日 | `vegas` | 7 | 旅行：预订确认邮件、接机短信、入住单、牛排馆菜单、票务条款、参团确认、退房账单 |
| 职场新人周 | `office` | 4 | 职场：入职欢迎信、每日站会、临时请假、差旅报销 |
| 咖啡店与餐厅 | `cafe` | 4 | 生活：咖啡店点单、餐厅订位、上错菜了、结账与分账 |

每天固定四步：读材料（高亮词看中文、可加入单词本）→ 抓表达（中文场景句先写再对母语说法）→ 写回复（AI 批改）→ 带走 5 个表达（进表达本）。

## 自定义场景：Skill / MCP / API

三种方式都调用同一个接口：`POST /api/scenarios`（需要登录账号的项目 key）。

- **Skill**：`integrations/skill/SKILL.md`（YAML frontmatter + 完整字段 schema、约束和挖空示例）。设置 `LINGOSCENE_URL` / `LINGOSCENE_PROJECT_KEY` 后，让 AI 按 Skill 生成场景并提交。
- **MCP**：`integrations/mcp-server.mjs`（stdio、零第三方依赖），示例配置 `integrations/mcp.config.example.json`。工具：`list_scenarios` / `add_scenario` / `delete_scenario` / `set_active_scenario` / `get_learning_profile`。
- **直接 API**：`curl -X POST -H "Authorization: Bearer pk_..." -H "Content-Type: application/json" -d @scenario.json http://localhost:8787/api/scenarios`。

自定义场景保存在账号的 `state.customScenarios`，只对本人可见；不能占用内置场景 id，也不能删除内置场景；删除自定义场景会连带清理它的进度和收藏表达。字段限制和示例见 `integrations/README.md` 与网站「场景」页底部说明。

## 账号、项目 key 与同步 API

- **不登录**：数据存在 `data/state.json` 的 `users.local`，内置场景功能完整（但不能添加自定义场景）。
- **注册 / 登录**：顶栏「登录 / 同步」→ 注册（用户名 2–20 位 + 密码至少 6 位）。密码用 scrypt 加盐哈希存在 `data/accounts.json`（gitignore），会话 token 30 天有效。
- **项目 key**：注册即生成 `pk_...`，可在弹窗里复制/重新生成（旧 key 立即失效），也可用项目 key 登录。
- **把本地进度推送到账号**：登录后点顶栏用户名 →「把本地进度推送到账号」。
- **对外同步 API**：`GET /api/sync/pull` 拉取完整 state，`POST /api/sync/push` 覆盖推送（字段白名单校验，含 `activeScenario` / `customScenarios`）。

## 学习者模型

- **定级测评**：12 题（A2×2 / B1×3 / B2×4 / C1×3，带权重），按各难度答对门槛判定 A1–C1；结果写入 `state.placement` 和 `cefr`。
- **CEFR**：写作批改滚动平均更新（<42 → A2，<68 → B1，其余 B2）。
- **写作三维分**：accuracy / range / tone，每次批改 EMA（0.5 权重）更新。
- **常错点台账**：批改里每条问题的 tag 累计。
- **表达本 SRS**：阶段 1→5，间隔 1 / 3 / 7 / 14 / 30 天；答对升级，答错退回阶段 1。
- **单词本 SRS**：阶段 1..8 对应 1 / 2 / 4 / 7 / 15 / 30 / 60 / 120 天；每日新词上限按级别 A1 4 / A2 6 / B1 8 / B2 10 / C1 12。
- **多场景数据键**：每日进度 `state.days["<scenarioId>:<dayId>"]`；表达 id `<scenarioId>:d<dayId>-<n>`（旧版单场景数据在读取时自动迁移为 `vegas:` 前缀）。

## 项目结构

```text
server/
  content.js           # 内置场景 vegas（7 天）
  scenarios-extra.js   # 内置场景 office（4 天）、cafe（4 天）
  scenarios.js         # 多场景注册表、摘要、自定义场景校验
  llm.js               # 模型接入：本地 token / 项目 key；OpenAI + Anthropic 协议
  store.js             # 本地数据层（多用户 + SRS + 场景/旧数据迁移）
  placement.js         # 2 分钟定级题库与评分
  wordbank.js          # 分级词表（80 词）与单词本汇总
  auth.js              # 账号（scrypt）、会话 token、项目 key
  index.js             # Express：场景、状态、批改、复习、设置、定级、单词本、账号、同步
integrations/
  skill/SKILL.md       # 用 Skill 添加自定义场景
  mcp-server.mjs       # stdio MCP server（零依赖）
  mcp.config.example.json
  README.md            # Skill / MCP / API 使用说明
src/
  App.vue              # 顶栏 + 视图切换 + 账号/模型入口
  components/
    ScenariosView.vue  # 场景选择 + 自定义场景说明/删除
    HomeView.vue       # 当前场景的行程与进度
    LessonView.vue     # 复习 → 读 → 抓表达 → 写 → 批改（按场景）
    MaterialCard.vue   # 材料渲染 + 点词看义 + 加入单词本
    BankView.vue       # 表达本（带场景标注）
    WordsView.vue      # 单词本：概览、认词/拼写复习、学新词、词列表
    PlacementView.vue  # 2 分钟定级测评
    ProfileView.vue    # 学习者档案 + 每日记录 + 单词本统计
    SettingsModal.vue  # 模型设置
    AccountModal.vue   # 登录/注册/项目 key
  api.js / labels.js / style.css
scripts/
  check-content.mjs    # 三个内置场景内容校验
  feature-test.mjs     # 账号/同步/定级/单词本 42 项回归
  scenario-test.mjs    # 多场景/迁移/自定义场景/MCP 55 项回归
```

## API

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | /api/state | 状态 + 场景摘要 + 今日待复习 + 模型状态 + 单词本汇总 |
| GET | /api/scenarios | 全部场景摘要（内置 + 自定义）与当前激活场景 |
| GET | /api/scenarios/:id | 单个场景完整内容 |
| POST | /api/scenarios | 添加/覆盖自定义场景（需项目 key；`{ scenario, activate? }`） |
| DELETE | /api/scenarios/:id | 删除自定义场景（内置不可删） |
| POST | /api/scenarios/active | 切换当前激活场景 `{ id }` |
| GET | /api/days?scenario= | 某场景的每日摘要（缺省用激活场景） |
| GET | /api/days/:id?scenario= | 某天完整内容 |
| POST | /api/days/:id/discover | 对答案 + 点评（body 带 `scenario`，下同） |
| POST | /api/days/:id/grade | 批改 + 更新学习者模型 |
| POST | /api/days/:id/complete | 完成今日 |
| POST | /api/review/submit | 提交表达复习结果、推进 SRS |
| POST | /api/reset | 清空当前用户状态 |
| GET/POST | /api/settings、/api/settings/test | 模型来源与连通性测试 |
| GET | /api/placement | 定级题目（不含答案）+ 当前结果 |
| POST | /api/placement/submit | 提交 12 题答案 |
| GET | /api/words | 单词本完整数据 |
| POST | /api/words/add、/remove、/learn、/review | 加入 / 移除 / 学新词 / 复习 |
| POST | /api/auth/register、/login、/key、/logout、/rotate-key | 账号与项目 key |
| GET | /api/auth/me | 当前登录用户 |
| GET | /api/sync/pull | 用项目 key/会话拉取完整 state |
| POST | /api/sync/push | 覆盖推送 `{ state }` |
| POST | /api/sync/push-local | 本地匿名进度复制到当前账号 |

## 测试

```powershell
npm run check:content      # 校验三个内置场景内容（glosses 命中、accept、write、takeaway）

# 终端 1：独立端口 8791 + 临时 DATA_DIR（不碰正式 data/）
$env:DATA_DIR = Join-Path $env:TEMP ('lingoscene-test-' + (Get-Date -Format 'HHmmss')); $env:PORT='8791'; node server/index.js

# 终端 2：两套回归（42 + 55 项）
$env:BASE='http://localhost:8791'; node scripts/feature-test.mjs; node scripts/scenario-test.mjs
```

## 边界与后续

- 语音是后续阶段：交互通道以后加；场景、学习者模型、表达本、单词本不用动。
- 账号是本机轻量实现；多设备共享需要把服务部署到一台机器上。
- 演示模式（无 key）的分数不是真实评估，页面已标注。
- 环境变量：DEEPSEEK_API_KEY / LLM_API_KEY、LLM_BASE_URL、LLM_MODEL、PORT、DATA_DIR；集成用 LINGOSCENE_URL、LINGOSCENE_PROJECT_KEY。
- 其他辅助脚本：scripts/mock-llm.mjs（假模型）、scripts/shots.cjs、scripts/review-test.cjs、scripts/settings-test.cjs。

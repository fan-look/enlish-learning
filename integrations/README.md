# 语景 LingoScene · 扩展集成（Skill / MCP / API）

三种方式底层都调用同一个接口：`POST /api/scenarios`（需要项目 key）。

## 1. 准备项目 key

1. 打开网站（默认 http://localhost:8787），先完成 2 分钟定级测评。
2. 右上角「登录 / 同步」→ 注册或登录一个账号。
3. 在账号弹窗里复制 `pk_` 开头的项目 key。

## 2. Skill

把 `integrations/skill/SKILL.md` 复制到你的 Skill 目录（或作为项目 Skill 挂载），设置环境变量：

```bash
export LINGOSCENE_URL=http://localhost:8787      # 可选，默认就是这个地址
export LINGOSCENE_PROJECT_KEY=pk_你的项目key
```

然后对 AI 说：「用语景的 Skill 帮我加一个 3 天的海关入境场景」。Skill 里包含完整字段 schema、限制和示例。

## 3. MCP Server

`integrations/mcp-server.mjs` 是一个零第三方依赖的 stdio MCP server（Node 22+，使用内置 fetch）。

参考 `integrations/mcp.config.example.json` 在你的 MCP 客户端里配置（把绝对路径和项目 key 换成你自己的）：

```json
{
  "mcpServers": {
    "lingoscene": {
      "command": "node",
      "args": ["D:/0bingotech/Enlish-learning/integrations/mcp-server.mjs"],
      "env": {
        "LINGOSCENE_URL": "http://localhost:8787",
        "LINGOSCENE_PROJECT_KEY": "pk_你的项目key"
      }
    }
  }
}
```

提供的工具：

| 工具 | 作用 |
|---|---|
| `list_scenarios` | 列出内置 + 自定义场景、每天摘要和学习进度 |
| `add_scenario` | 添加或覆盖一个自定义场景（`{ scenario, activate? }`） |
| `delete_scenario` | 删除自定义场景（连同进度与收藏表达） |
| `set_active_scenario` | 切换当前活跃场景 |
| `get_learning_profile` | 读取 CEFR、三维分、定级、单词本统计与场景进度 |

## 4. 直接调 API

```bash
KEY=pk_你的项目key

# 场景列表
curl -s -H "Authorization: Bearer $KEY" http://localhost:8787/api/scenarios

# 添加自定义场景
curl -s -X POST http://localhost:8787/api/scenarios \
  -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
  -d @scenario.json

# 删除自定义场景
curl -s -X DELETE -H "Authorization: Bearer $KEY" http://localhost:8787/api/scenarios/customs
```

`scenario.json` 的结构见 `integrations/skill/SKILL.md` 或网站「场景」页底部的字段说明。

## 说明与边界

- 自定义场景保存在账号的 `state.customScenarios` 里；匿名本地用户（`local`）没有项目 key，不能在网页上直接添加，登录后即可。
- 内置场景 `vegas` / `office` / `cafe` 的 id 不能被自定义场景占用，也不能删除。
- 同 id 再次提交是覆盖更新（`created: false`），会保留该场景已有学习进度键（`<id>:<day>`）。
- 删除场景会同时清理该场景的 `state.days` 进度键和 `expressions` 表达（学习历史中的 `reviews` 保留）。

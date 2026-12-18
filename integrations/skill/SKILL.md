---
name: lingoscene-scenarios
description: 给本机运行的「语景 LingoScene」AI 英语学习网站添加、更新或删除自定义学习场景。当用户想新增一个英语场景（如海关入境、租房、看医生、求职面试）并写入语景网站、查看已有场景或学习档案时使用。通过本机 HTTP API 操作，需要环境变量 LINGOSCENE_PROJECT_KEY。
---

# 语景 LingoScene · 自定义场景 Skill

语景是一个多场景 AI 英语学习网站：每个场景由若干天组成，每天包含「读材料 → 抓表达 → 写回复 → AI 批改 → 表达本复习」。

## 环境变量

| 变量 | 说明 | 默认 |
|---|---|---|
| `LINGOSCENE_URL` | 语景后端地址 | `http://localhost:8787` |
| `LINGOSCENE_PROJECT_KEY` | 账号的项目 key（`pk_...`），在网页右上角「登录 / 同步」里复制 | 无（写操作必填） |

只从环境变量读取 key，不要向用户索要明文，也不要在回复里回显 key。

## 常用操作

```bash
# 查看已有场景（内置 + 自定义）与进度
curl -s "$LINGOSCENE_URL/api/scenarios"

# 查看学习档案摘要
curl -s -H "Authorization: Bearer $LINGOSCENE_PROJECT_KEY" "$LINGOSCENE_URL/api/state"

# 添加 / 更新自定义场景（同 id 覆盖更新；activate=true 顺便设为当前场景）
curl -s -X POST "$LINGOSCENE_URL/api/scenarios" \
  -H "Authorization: Bearer $LINGOSCENE_PROJECT_KEY" \
  -H "Content-Type: application/json" \
  -d '{"activate": true, "scenario": { ...场景对象... }}'

# 删除自定义场景（内置 vegas / office / cafe 不可删除）
curl -s -X DELETE -H "Authorization: Bearer $LINGOSCENE_PROJECT_KEY" \
  "$LINGOSCENE_URL/api/scenarios/<id>"
```

## 场景对象 schema

```json
{
  "id": "customs",
  "title": "海关入境",
  "short": "海关入境",
  "tag": "旅行",
  "level": "A2–B1",
  "subtitle": "一句话副标题",
  "description": "给场景卡片看的两句话介绍",
  "heroKicker": "CUSTOMS · 2-DAY ENGLISH（可选）",
  "heroTitle": "CUSTOMS（可选）",
  "heroSub": "场景首页导语（可选）",
  "days": [
    {
      "tag": "入境",
      "title": "海关问话",
      "subtitle": "一句话副标题",
      "readShort": "入境问答单（可选）",
      "writeShort": "写一段回答（可选）",
      "material": {
        "kind": "email | sms | paper | menu | terms | bill | notice | chat | letter | receipt | note",
        "label": "CUSTOMS FORM",
        "title": "非 email 用 title；kind=email 时改用 from + subject",
        "from": "officer@cbp.example",
        "subject": "入境材料清单",
        "body": "材料正文，至少 10 个字符",
        "glosses": { "point of entry": "入境口岸", "declare": "申报" }
      },
      "discover": {
        "lead": "读完材料，用英文回答这几句话，再对母语者说法。",
        "prompts": [
          {
            "zh": "中文原意",
            "native": "母语者会说的英文",
            "note": "一句中文点评",
            "accept": ["关键词1", "关键词2"]
          }
        ]
      },
      "write": {
        "brief": "写作任务说明",
        "checklist": ["要点 1", "要点 2"],
        "minWords": 40,
        "maxWords": 120
      },
      "takeaway": [
        { "en": "母语表达", "zh": "中文意思", "note": "用法提示" }
      ]
    }
  ]
}
```

### 字段约束（服务端会校验，违反返回 400）

- `id`：小写字母、数字、连字符，2–30 位；不能使用内置 id `vegas` / `office` / `cafe`。
- `title`：必填，≤ 40 字符；`tag` ≤ 14；`level` ≤ 16（如 `A2–B1`）；`subtitle` ≤ 90；`description` ≤ 240。
- `days`：1–14 天，编号由服务端按顺序重排为 1..N。
- 每天：
  - `title` 必填 ≤ 40；`subtitle` ≤ 90；`tag` ≤ 14。
  - `material.body` 必填（10–4000 字符）；`kind=email` 用 `from` + `subject`，其它 kind 用 `title`；`glosses` 最多 30 条，键要原样出现在 `title/subject/body` 里（大小写不敏感），否则材料里不会高亮。
  - `discover.prompts`：1–5 句，每句 `zh`、`native` 必填，`accept` 最多 8 个关键词（给本地规则批改用）。
  - `write`：`brief` 必填 ≤ 800；`checklist` 最多 8 条；`minWords` 10–300；`maxWords` 要比 `minWords` 大且 ≤ 500。
  - `takeaway`：1–8 个表达，每个 `en`、`zh` 必填、`note` 可选。

## 示例：添加一个「海关入境」场景

```json
{
  "activate": true,
  "scenario": {
    "id": "customs",
    "title": "海关入境",
    "tag": "旅行",
    "level": "A2–B1",
    "subtitle": "从填申报单到回答海关问话",
    "description": "两天练完入境美国最常遇到的两段英文：申报单和海关问话。",
    "days": [
      {
        "tag": "机上",
        "title": "海关申报单",
        "subtitle": "每个空到底要不要填？",
        "material": {
          "kind": "paper",
          "label": "CBP DECLARATION",
          "title": "U.S. Customs Declaration",
          "body": "Each arriving traveler must complete one declaration. Declare all fruits, vegetables, and food. The total value of goods purchased abroad must be declared. Only one written declaration is required per family.",
          "glosses": {
            "declaration": "申报单",
            "declare": "申报（主动说明）",
            "purchased abroad": "在国外购买的"
          }
        },
        "discover": {
          "lead": "用英文写出这几句话，再对母语者的说法。",
          "prompts": [
            { "zh": "这个空我不会填，能帮我一下吗？", "native": "I'm not sure how to fill in this section — could you help me?", "note": "fill in this section 比 fill this 更具体。", "accept": ["how to fill", "not sure", "help me"] },
            { "zh": "我带了这些水果，需要申报吗？", "native": "I have some fruit with me — do I need to declare it?", "note": "declare it 直接点出要申报的东西。", "accept": ["declare", "fruit", "need to"] }
          ]
        },
        "write": {
          "brief": "给同行的家人写一段 40–80 词的短信：说明申报单每人一份，问水果和礼物要不要申报。",
          "checklist": ["说明每人填一份申报单", "问水果要不要申报", "问礼物怎么算价值"],
          "minWords": 30,
          "maxWords": 90
        },
        "takeaway": [
          { "en": "Do I need to declare this?", "zh": "这个需要申报吗？", "note": "declare + 物品，入境高频句" },
          { "en": "I'm not sure how to fill in this section.", "zh": "这个空我不确定怎么填。", "note": "fill in + 具体栏目" }
        ]
      }
    ]
  }
}
```

## 生成场景的工作流

1. 先问清主题、目标天数（1–14）、学习者水平（A2/B1/B2）和想练的表达；没特别要求时默认 3–4 天、A2–B1。
2. 为每天写一份真实感材料（邮件/短信/单据/菜单/条款等），至少 5 个 `glosses` 标注，3 个中文场景句（每句给 `accept` 关键词）。
3. 写一个任务型短写作（`brief` + `checklist`），每天 5 个 `takeaway` 表达。
4. 调用 `POST /api/scenarios` 提交；如果返回 400，按 `message` 修正字段后重试。
5. 成功后告诉用户场景已添加，可在网站「场景」页看到并进入学习；提示可点击「我添加的」筛选或删除。

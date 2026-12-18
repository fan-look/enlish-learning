// 额外内置场景：职场新人周（office）、咖啡店与餐厅（cafe）
// 每天的结构与 content.js 的 Vegas 场景一致。

export const officeDays = [
  {
    id: 1,
    tag: '周一',
    title: '入职欢迎信',
    subtitle: '第一封回复，怎么写得专业又自然',
    readShort: '入职欢迎邮件',
    writeShort: '回信确认入职信息',
    material: {
      kind: 'email',
      label: 'WELCOME EMAIL',
      from: 'hr@northwind.example',
      subject: 'Welcome to Northwind — your first week',
      body: `Hi Alex,

Welcome to Northwind! We're glad to have you on the Product team.

Your first day is Monday, June 3. Please arrive at the front desk by 9:30 AM — your badge will be ready for pickup. IT has already set up your laptop, and you'll get your email login during orientation.

An onboarding session will be held from 10:00 to 11:30 in Meeting Room B. After lunch, your team lead, Maya, will walk you through the tools we use and introduce you to the rest of the team.

Could you reply by Friday to confirm that these times work for you? If you have any questions before then, feel free to reach out.

Best regards,
Jordan Lee
People Team, Northwind`,
      glosses: {
        'front desk': '前台（大厅接待处）',
        'pickup': '领取；领取处',
        'orientation': '入职介绍；入门培训',
        'onboarding session': '入职培训会',
        'walk you through': '带着你过一遍（逐步讲解）',
        'feel free to reach out': '随时联系我（礼貌收尾）',
      },
    },
    discover: {
      lead: '读完欢迎信，用英文回复这三句话，再对母语者的说法。',
      prompts: [
        {
          zh: '谢谢欢迎！周一九点半到前台没问题。',
          native: "Thanks for the warm welcome — 9:30 at the front desk on Monday works for me.",
          note: "'works for me' 表示时间合适，比只说 OK 自然得多。",
          accept: ['works for me', '9:30', 'front desk', 'monday'],
        },
        {
          zh: '想确认一下：入职培训在 B 会议室吗？',
          native: 'Just to confirm — is the onboarding session in Meeting Room B?',
          note: "'Just to confirm —' 开头，礼貌确认细节。",
          accept: ['meeting room b', 'onboarding', 'just to confirm', 'confirm'],
        },
        {
          zh: '请问第一周我需要带什么材料吗？',
          native: 'Is there anything I should bring in my first week?',
          note: "'Is there anything I should…?' 问需求时很地道。",
          accept: ['anything i should bring', 'bring', 'first week', 'should bring'],
        },
      ],
    },
    write: {
      brief: '给 HR 回一封邮件（50–80 词）：感谢欢迎，确认周一九点半到前台，确认入职培训时间地点，并问第一周需要带什么。',
      checklist: ['感谢欢迎并确认到场时间', '确认 onboarding 的时间 / 地点', '询问第一周要带的材料'],
      minWords: 35,
      maxWords: 110,
    },
    takeaway: [
      { en: 'Thanks for the warm welcome — Monday at 9:30 works for me.', zh: '谢谢欢迎 —— 周一 9:30 我这边没问题。', note: 'works for me = 时间对我合适' },
      { en: 'Just to confirm — is the onboarding session in Meeting Room B?', zh: '确认一下：入职培训是在 B 会议室吗？', note: 'Just to confirm — 礼貌确认细节' },
      { en: 'Is there anything I should bring on my first day?', zh: '第一天我需要带什么东西吗？', note: 'Is there anything I should…? 问需求' },
      { en: 'I look forward to meeting the team.', zh: '期待和团队见面。', note: '正式邮件收尾，look forward to + doing' },
      { en: 'Feel free to reach out if you need anything else.', zh: '还需要什么随时联系我。', note: 'reach out = 联系，邮件常用收尾' },
    ],
  },
  {
    id: 2,
    tag: '周二',
    title: '每日站会',
    subtitle: '昨天 / 今天 / 卡点，三句话讲清进度',
    readShort: '站会提醒消息',
    writeShort: '写一段站会同步',
    material: {
      kind: 'sms',
      label: 'SLACK DM · 站会提醒',
      from: 'Maya Chen (Team Lead)',
      body: `Morning! Quick reminder about our daily stand-up at 10:00 — please keep it to two minutes per person.

Share three things: what you finished yesterday, what you're working on today, and anything blocking you. If you're stuck on something, say so — someone on the team can usually help right away.

Also, we're slightly behind on the Q3 launch checklist, so please flag any risks early rather than waiting until Friday.`,
      glosses: {
        'stand-up': '站会（每日简短进度会）',
        'blocking you': '卡住你的事（阻碍进展）',
        'stuck on': '卡在……上',
        'behind on': '在……上落后',
        'flag any risks': '尽早指出风险',
        'checklist': '清单',
      },
    },
    discover: {
      lead: '用英文在站会上说这三句话。',
      prompts: [
        {
          zh: '昨天我把登录页面的初稿做完了。',
          native: 'Yesterday I finished the first draft of the login page.',
          note: '完成某事用 finished + 名词，简单直接。',
          accept: ['finished', 'first draft', 'login page', 'yesterday'],
        },
        {
          zh: '今天我准备测试支付流程。',
          native: "Today I'm going to test the payment flow.",
          note: 'be going to 表示今天的计划。',
          accept: ['test', 'payment flow', 'today', 'going to'],
        },
        {
          zh: '我卡在接口文档上，可能需要后端同事帮忙。',
          native: "I'm blocked on the API docs — I might need a hand from the backend team.",
          note: 'be blocked on = 被……卡住；a hand = 帮手。',
          accept: ['blocked on', 'api docs', 'need a hand', 'backend'],
        },
      ],
    },
    write: {
      brief: '写一段站会同步（40–70 词）：昨天完成了什么，今天要做什么，目前卡在哪里、需要谁帮忙。',
      checklist: ['昨天完成的一件事', '今天要做的一件事', '卡点 + 请求谁的帮助'],
      minWords: 25,
      maxWords: 100,
    },
    takeaway: [
      { en: 'Yesterday I finished the first draft of the login page.', zh: '昨天我完成了登录页的初稿。', note: 'first draft = 初稿' },
      { en: "Today I'm going to test the payment flow.", zh: '今天我要测试支付流程。', note: 'be going to 表示计划' },
      { en: "I'm blocked on the API docs — I might need a hand.", zh: '我卡在接口文档上，可能需要帮手。', note: 'blocked on = 卡在……；need a hand = 需要帮忙' },
      { en: 'Nothing is blocking me at the moment.', zh: '目前没有卡住我的事。', note: 'blocking me = 卡住我的' },
      { en: "I'll keep the team posted on my progress.", zh: '我会随时向团队同步进度。', note: 'keep sb posted = 随时告知进展' },
    ],
  },
  {
    id: 3,
    tag: '周三',
    title: '临时请假',
    subtitle: '用英文请一天假：理由、交接、时间都给清',
    readShort: '请假政策',
    writeShort: '写一封请假邮件',
    material: {
      kind: 'paper',
      label: 'LEAVES & TIME OFF · 员工手册',
      title: 'HOW TO REQUEST TIME OFF',
      body: `ANNUAL LEAVE & PERSONAL DAYS

Full-time employees receive 12 days of paid annual leave and 5 personal days each year. A single day off should be requested at least two working days in advance.

To request time off, email your manager with the date, the reason (brief is fine), and who will cover your tasks while you are out. For unplanned leave, notify your manager as soon as possible by email or chat.

Sick leave: no advance notice is needed. Please let your manager know before 10:00 AM if possible. A doctor's note is required only for leave of three days or more.`,
      glosses: {
        'paid annual leave': '带薪年假',
        'personal days': '事假；个人假期',
        'working days in advance': '提前几个工作日',
        'cover your tasks': '临时接手你的工作',
        'unplanned leave': '突发请假（非计划内）',
        'notify': '通知',
        "doctor's note": '病假条；医生证明',
      },
    },
    discover: {
      lead: '按员工手册，用英文说这三句请假相关的话。',
      prompts: [
        {
          zh: '我明天需要请一天事假，家里有点急事。',
          native: 'I need to take a personal day tomorrow — I have a family matter to deal with.',
          note: 'take a personal day = 请一天事假。',
          accept: ['personal day', 'take a day off', 'tomorrow', 'family matter'],
        },
        {
          zh: '我想确认一下：请假需要提前几天申请？',
          native: 'Could you confirm how many working days in advance I need to request leave?',
          note: 'in advance = 提前。',
          accept: ['how many working days', 'in advance', 'advance', 'request leave'],
        },
        {
          zh: '我不在的时候，李娜会帮忙接手我的任务。',
          native: "Lina has agreed to cover my tasks while I'm out.",
          note: 'cover my tasks = 接手工作；while I am out = 我不在的时候。',
          accept: ['cover my tasks', 'lina', 'while i am out', "while i'm out"],
        },
      ],
    },
    write: {
      brief: '写一封请假邮件给经理（50–80 词）：说明请假日期和简短原因，请对方批准，并说明谁会在你不在时接手工作。',
      checklist: ['说明请假日期与原因', '礼貌请求批准', '说明由谁接手工作'],
      minWords: 35,
      maxWords: 110,
    },
    takeaway: [
      { en: "I'd like to request a personal day on Friday.", zh: '我想申请周五请一天事假。', note: 'request a day off = 申请请假' },
      { en: 'I have a family matter to deal with.', zh: '我有点家事要处理。', note: 'deal with = 处理；原因可以简短带过' },
      { en: "Lina has agreed to cover my tasks while I'm out.", zh: '我不在的时候李娜会接手我的任务。', note: 'cover my tasks = 接手工作' },
      { en: 'Could you confirm whether a doctor’s note is required?', zh: '能确认一下是否需要病假条吗？', note: 'required = 需要；必需' },
      { en: 'Thanks for your understanding.', zh: '感谢理解。', note: '请假 / 道歉邮件常用收尾' },
    ],
  },
  {
    id: 4,
    tag: '周四',
    title: '差旅报销',
    subtitle: 'receipt、expense report 和截止日期',
    readShort: '报销提醒',
    writeShort: '写一封报销说明邮件',
    material: {
      kind: 'paper',
      label: 'FINANCE · 报销提醒',
      title: 'EXPENSE CLAIMS — Q2 DEADLINE',
      body: `EXPENSE CLAIMS — QUARTERLY REMINDER

All expense reports for Q2 must be submitted by Friday, June 28. Late claims will roll over to the next quarter and may not be reimbursed until July.

Please attach a clear photo or PDF of every receipt. Claims over $100 without a receipt will not be approved. Meals during business travel are covered up to $60 per day; alcohol is not covered.

To submit a claim, fill out the Expense Form in the finance portal and enter the cost center code for your team. If you're unsure which code to use, ask your manager before submitting.

Questions? Email finance@northwind.example.`,
      glosses: {
        'expense reports': '报销单',
        'roll over to': '顺延到……',
        'reimbursed': '报销（款）',
        'receipt': '收据；发票',
        'will not be approved': '不予批准',
        'cost center code': '成本中心代码',
      },
    },
    discover: {
      lead: '用英文说说报销这三件事。',
      prompts: [
        {
          zh: '请问我上周出差的餐费还能报销吗？',
          native: 'Can I still claim the meals from my business trip last week?',
          note: 'claim = 报销；申领（口语里比 reimburse 常用）。',
          accept: ['claim', 'meals', 'business trip', 'last week'],
        },
        {
          zh: '我把收据拍照附在邮件里了。',
          native: "I've attached photos of the receipts to this email.",
          note: 'attach … to this email = 附在邮件里。',
          accept: ['attached', 'receipts', 'photos'],
        },
        {
          zh: '我想确认一下这笔费用应该用哪个成本中心代码。',
          native: 'Could you confirm which cost center code I should use for this expense?',
          note: 'which + 名词 + I should use，很地道的确认句式。',
          accept: ['which cost center code', 'cost center', 'which code'],
        },
      ],
    },
    write: {
      brief: '写一封邮件给财务（50–80 词）：说明你要提交上周出差的报销，列出餐费和交通费，说明收据已附上，并确认应该填哪个成本中心代码。',
      checklist: ['说明报销事项（上周出差）', '列出费用并说明收据已附上', '确认成本中心代码'],
      minWords: 35,
      maxWords: 110,
    },
    takeaway: [
      { en: "I'd like to submit an expense claim for last week's business trip.", zh: '我想提交上周出差的报销申请。', note: 'submit an expense claim = 提交报销' },
      { en: "I've attached photos of the receipts to this email.", zh: '我把收据的照片附在这封邮件里了。', note: 'attach A to B = 把 A 附在 B' },
      { en: 'Could you confirm which cost center code I should use?', zh: '能确认一下我该用哪个成本中心代码吗？', note: 'which … I should use 委婉确认' },
      { en: 'Is alcohol covered by the meal allowance?', zh: '餐补包含酒水吗？', note: 'be covered by = 包含在……里' },
      { en: 'Please let me know if you need anything else.', zh: '还需要什么请告诉我。', note: '邮件收尾万能句' },
    ],
  },
];

export const cafeDays = [
  {
    id: 1,
    tag: '第 1 天',
    title: '咖啡店点单',
    subtitle: '燕麦拿铁、少冰、带走，怎么说',
    readShort: '咖啡店菜单',
    writeShort: '写一段点单对话',
    material: {
      kind: 'menu',
      label: 'ROAST & CO. · 咖啡菜单',
      title: 'ROAST & CO. — DRINKS MENU',
      body: `ROAST & CO. — DRINKS MENU

ESPRESSO BAR
Espresso  3.5
Americano  4.0
Flat white  4.8
Latte  5.0
Cappuccino  4.9
Mocha  5.4

MILK OPTIONS
Whole milk · Oat milk (+0.6) · Almond milk (+0.6) · Soy milk (+0.6)
Extra shot (+0.8) · Decaf (no charge)

SYRUPS
Vanilla · Caramel · Hazelnut (+0.5 each)

PASTRIES
Butter croissant  3.2
Almond croissant  3.8
Cinnamon roll  4.0
Banana bread  3.5

ALL DRINKS AVAILABLE HOT OR ICED. PLEASE TELL US IF YOU HAVE ANY ALLERGIES.`,
      glosses: {
        'Flat white': '澳白（浓缩咖啡 + 少量奶泡）',
        'Oat milk': '燕麦奶',
        'Extra shot': '多加一份浓缩',
        'Decaf': '低因咖啡',
        'no charge': '不收费',
        'SYRUPS': '糖浆',
        'ALLERGIES': '过敏（食物过敏）',
      },
    },
    discover: {
      lead: '你站在咖啡店柜台前，用英文说这三句。',
      prompts: [
        {
          zh: '我要一杯大杯燕麦拿铁，少冰，带走。',
          native: 'Could I get a large iced oat latte, with less ice, to go?',
          note: '点单用 Could I get… 最自然；to go = 带走。',
          accept: ['could i get', 'oat latte', 'oat milk', 'to go', 'less ice'],
        },
        {
          zh: '可以多加一份浓缩吗？',
          native: 'Could you add an extra shot?',
          note: 'add an extra shot = 多加一份浓缩。',
          accept: ['add', 'extra shot'],
        },
        {
          zh: '这里是可以续杯的吗？',
          native: 'Do you do free refills here?',
          note: 'free refills = 免费续杯（美式常见）。',
          accept: ['free refills', 'refill', 'free refill'],
        },
      ],
    },
    write: {
      brief: '写一段你在咖啡店点单的对话（40–70 词）：打招呼、点一杯大杯冰拿铁加燕麦奶、少冰带走、加一份浓缩，最后问多少钱。',
      checklist: ['打招呼并点饮品（杯型、冷热、奶类）', '提出少冰 + 加浓缩', '问价格 / 确认带走'],
      minWords: 20,
      maxWords: 100,
    },
    takeaway: [
      { en: 'Could I get a large iced latte with oat milk, please?', zh: '我要一杯大杯冰拿铁，换燕麦奶。', note: 'Could I get… 点单万能句' },
      { en: 'Less ice, and could you add an extra shot?', zh: '少冰，再多加一份浓缩。', note: 'extra shot = 多加浓缩' },
      { en: 'For here or to go? — To go, please.', zh: '堂食还是带走？—— 带走，谢谢。', note: 'for here = 堂食；to go = 带走' },
      { en: "I'll have the almond croissant as well.", zh: '我还要一个杏仁可颂。', note: "I'll have… = 我要……（点单自然说法）" },
      { en: 'Is it sweet? I think I’ll go with the banana bread.', zh: '甜吗？那我要香蕉面包吧。', note: 'go with = 选；要' },
    ],
  },
  {
    id: 2,
    tag: '第 2 天',
    title: '餐厅订位',
    subtitle: '订位、晚到、换露台座位',
    readShort: '订位确认短信',
    writeShort: '写一条订位短信',
    material: {
      kind: 'sms',
      label: 'SMS · 订位确认',
      from: 'Harvest Table · +1 (555) 013-2288',
      body: `Harvest Table: Your table for 2 is confirmed for Fri, May 16 at 7:00 PM.
We hold reservations for 15 minutes after the booking time. If you're running late, reply to let us know.
We have both indoor and patio seating. Let us know if you'd prefer the patio.
Dress code: smart casual. Outside food and drinks are not allowed.`,
      glosses: {
        'hold reservations': '保留预订（超时可能取消）',
        'running late': '要迟到了；晚到',
        'patio seating': '露台座位',
        'Dress code': '着装要求',
        'smart casual': '商务休闲装',
        'Outside food and drinks': '外带食物和饮料',
      },
    },
    discover: {
      lead: '你要去这家餐厅吃饭，用英文说这三句。',
      prompts: [
        {
          zh: '我们订了晚上 7 点的位，两个人。',
          native: 'We have a reservation for two at 7 PM.',
          note: 'have a reservation for + 人数 + 时间，报位最自然。',
          accept: ['reservation', '7', 'two', 'for two'],
        },
        {
          zh: '我们可能会晚到 10 分钟，能帮我们保留座位吗？',
          native: "We're running about 10 minutes late — could you hold our table for us?",
          note: 'running late = 要迟到；hold our table = 保留座位。',
          accept: ['running late', 'hold our table', 'hold the table', '10 minutes late'],
        },
        {
          zh: '我们想要露台的位置，可以吗？',
          native: 'Could we sit on the patio, if it’s available?',
          note: 'if it’s available = 如果有位置的话，很礼貌。',
          accept: ['patio', 'sit', 'available'],
        },
      ],
    },
    write: {
      brief: '写一条短信给餐厅（40–60 词）：确认你今晚 7 点两人的订位，说会晚到 10 分钟请保留座位，并问能否安排露台座位。',
      checklist: ['确认订位信息', '说会晚到并请保留座位', '问能否坐露台'],
      minWords: 20,
      maxWords: 90,
    },
    takeaway: [
      { en: 'We have a reservation for two at 7 PM.', zh: '我们订了晚上 7 点两位。', note: 'have a reservation for… 报订位' },
      { en: "We're running about 10 minutes late.", zh: '我们大概会晚到 10 分钟。', note: 'running late = 要迟到' },
      { en: 'Could you hold our table for us?', zh: '能帮我们保留一下座位吗？', note: 'hold a table = 留位' },
      { en: 'Could we sit on the patio instead?', zh: '我们可以换到露台坐吗？', note: 'instead = 换成；改为' },
      { en: 'Is there any chance of a window table?', zh: '有没有可能给个靠窗的位子？', note: 'any chance of + 名词，委婉请求' },
    ],
  },
  {
    id: 3,
    tag: '第 3 天',
    title: '上错菜了',
    subtitle: '礼貌地指出问题，把菜换对',
    readShort: '点单小票与情况',
    writeShort: '写一段沟通',
    material: {
      kind: 'paper',
      label: 'ORDER TICKET · 点单小票',
      title: 'ORDER TICKET — TABLE 12',
      body: `ORDER TICKET — TABLE 12    Server: Ben    7:42 PM
1 × Chicken burger (no onions)   14.0
1 × Caesar salad, dressing on the side   11.0
1 × Mushroom pasta   15.0
1 × Sparkling water   3.5
—
Guest note: The pasta arrived with chicken in it, but the order was for mushroom pasta.
We asked for no onions on the burger, but it came with onions.`,
      glosses: {
        'no onions': '不要洋葱',
        'dressing on the side': '酱汁另放（不拌进去）',
        'arrived with': '上来的时候带有……',
        'came with onions': '端上来时带了洋葱',
        'order was for': '点的本来是……',
      },
    },
    discover: {
      lead: '菜上错了，用英文礼貌地跟服务员说这三句。',
      prompts: [
        {
          zh: '不好意思，我点的是蘑菇意面，不是鸡肉意面。',
          native: "Excuse me, I think I ordered the mushroom pasta, not the chicken one.",
          note: 'I think I ordered… 比直接说 You are wrong 委婉得多。',
          accept: ['i think i ordered', 'mushroom pasta', 'not the chicken', 'ordered the mushroom'],
        },
        {
          zh: '这个汉堡里有洋葱，但我们说了不要洋葱。',
          native: 'This burger has onions in it, but we asked for it without onions.',
          note: 'ask for it without… = 要求不要放……。',
          accept: ['onions', 'without onions', 'asked for'],
        },
        {
          zh: '能麻烦帮我们换一份吗？',
          native: 'Could you swap it for us, please?',
          note: 'swap = 换（口语常用）。',
          accept: ['swap', 'replace', 'change it'],
        },
      ],
    },
    write: {
      brief: '写一段话给服务员（40–70 词）：礼貌指出蘑菇意面里出现了鸡肉、汉堡带了洋葱，说明你们点单时要求过不要洋葱，请对方帮忙换一份。',
      checklist: ['指出意面和点单不符', '指出汉堡有洋葱、之前要求不要', '礼貌请求更换'],
      minWords: 20,
      maxWords: 100,
    },
    takeaway: [
      { en: 'Excuse me, I think I ordered the mushroom pasta.', zh: '不好意思，我点的是蘑菇意面。', note: 'I think I ordered… 委婉纠错' },
      { en: 'We asked for it without onions.', zh: '我们点的时候说了不要洋葱。', note: 'ask for it without… = 要求不放……' },
      { en: 'Could you swap it for us, please?', zh: '能帮我们换一份吗？', note: 'swap = 交换；更换' },
      { en: 'No worries, take your time.', zh: '没关系，慢慢来。', note: 'take your time = 不着急' },
      { en: 'We’d rather not have it, actually.', zh: '其实我们还是不要这份了。', note: 'would rather not = 宁愿不要，语气委婉' },
    ],
  },
  {
    id: 4,
    tag: '第 4 天',
    title: '结账与分账',
    subtitle: 'AA、服务费、小费，一句说清',
    readShort: '餐厅账单',
    writeShort: '写一段结账对话',
    material: {
      kind: 'bill',
      label: 'RECEIPT · 账单',
      title: 'HARVEST TABLE — RECEIPT · TABLE 12',
      body: `HARVEST TABLE — RECEIPT   Table 12

Chicken burger   14.0
Caesar salad   11.0
Mushroom pasta   15.0
Sparkling water   3.5

Subtotal   43.5
Tax   4.0
Service charge (18%)   7.8
TOTAL   55.3

We accept card, tap, and cash.
The service charge is shared among the team and goes to your server.
We do not split bills automatically — please tell your server if you'd like to pay separately.`,
      glosses: {
        'Subtotal': '小计（税前）',
        'Service charge (18%)': '服务费（18%）',
        'split bills': '分账；分开结账',
        'pay separately': '各付各的',
        'tap': '刷卡；手机碰一碰支付',
        'goes to': '归……所有（给到……）',
      },
    },
    discover: {
      lead: '吃完饭要结账，用英文说这三句。',
      prompts: [
        {
          zh: '麻烦结账，可以分开付吗？',
          native: 'Could we get the bill, please? Could we pay separately?',
          note: 'pay separately = 分开付。',
          accept: ['bill', 'pay separately', 'split'],
        },
        {
          zh: '服务费已经包含在账单里了吗？',
          native: 'Is the service charge already included in the bill?',
          note: 'be included in… = 包含在……里。',
          accept: ['service charge', 'included in the bill', 'already included'],
        },
        {
          zh: '可以刷卡吗？我们想再加一点小费。',
          native: "Can we pay by card? We'd like to leave a little extra for the tip.",
          note: 'leave extra for the tip = 额外留点小费。',
          accept: ['pay by card', 'leave', 'extra', 'tip'],
        },
      ],
    },
    write: {
      brief: '写一段结账对话（40–70 词）：要账单、问服务费是否已包含、说想分开付，并问能不能刷卡、想额外加点小费。',
      checklist: ['要账单并问服务费', '说明要分开付', '问能否刷卡 + 加小费'],
      minWords: 20,
      maxWords: 100,
    },
    takeaway: [
      { en: 'Could we get the bill, please?', zh: '麻烦结账。', note: 'get the bill = 拿账单（英式常 check）' },
      { en: 'Could we pay separately?', zh: '我们可以分开付吗？', note: 'pay separately = 分开结账' },
      { en: 'Is the service charge already included?', zh: '服务费已经包含在账单里了吗？', note: 'be included = 已包含' },
      { en: 'Can we pay by card?', zh: '可以刷卡吗？', note: 'pay by card = 刷卡支付' },
      { en: "We'd like to leave a little extra for the tip.", zh: '我们想额外留一点小费。', note: 'leave extra for the tip = 额外给小费' },
    ],
  },
];

// 拉斯维加斯七日 · 场景内容（读 → 抓表达 → 写 → 批改 → 进 SRS）

export const days = [
  {
    id: 1,
    tag: '行前',
    title: '预订确认邮件',
    subtitle: 'Resort fee 到底是什么？',
    readShort: '酒店确认邮件',
    writeShort: '回酒店确认预订',
    material: {
      kind: 'email',
      label: 'HOTEL EMAIL',
      from: 'reservations@grandmesa.example',
      subject: 'Your reservation — Grand Mesa Hotel & Casino',
      body: `Dear Guest,

Thank you for choosing the Grand Mesa Hotel & Casino. Your reservation is confirmed.

Confirmation number: GM-482917
Check-in: Fri, Mar 14 — from 4:00 PM. Early check-in is subject to availability.
Check-out: Mon, Mar 17 — by 11:00 AM.
Room: 1 King, Strip view.

A daily resort fee of $39 plus tax applies to every night of your stay. The fee covers Wi-Fi, fitness center access, and local calls.

Free cancellation up to 72 hours before arrival. Within 72 hours, the first night is non-refundable.

We look forward to welcoming you to Las Vegas.

Warm regards,
Grand Mesa Reservations`,
      glosses: {
        'resort fee': '度假村费 —— 拉斯维加斯酒店几乎都收的强制费用，按晚算，通常不含税',
        'plus tax': '另加税（税在标价之外另算）',
        'subject to availability': '视房态而定 —— 有空房才给，不保证',
        'non-refundable': '不可退（即使在免费取消期内取消，这一晚的钱也要收）',
        '72 hours': '72 小时（免费取消的截止线）',
      },
    },
    discover: {
      lead: '读完材料，先自己用英文把这三句话写出来，再对母语者的说法。',
      prompts: [
        {
          zh: '我们下午 2 点到 —— 有没有可能提前入住？',
          native: "We're arriving around 2 PM — is there any chance of an early check-in?",
          note: "'any chance of + 名词' 比 'Can I…' 委婉得多，酒店很吃这一套。",
          accept: ['early check-in', 'early check in', 'any chance'],
        },
        {
          zh: '想确认一下：resort fee 是每晚都要收吗？',
          native: 'Just to confirm — is the resort fee charged per night?',
          note: "'Just to confirm —' 开头是邮件里最常用的确认句式，客气又明确。",
          accept: ['per night', 'charged per night', 'just to confirm'],
        },
        {
          zh: '能麻烦确认一下：总价里含不含税？',
          native: 'Could you confirm whether taxes are included in the total?',
          note: "'whether' 引出不确定的 yes/no 问题，比 'if' 更书面。",
          accept: ['whether', 'taxes', 'included in the total'],
        },
      ],
    },
    write: {
      brief: '给酒店回一封邮件（60–100 词）：报上确认号确认预订，说你们下午 2 点左右到、问能否提前入住，再确认 resort fee 是不是每晚都收、含不含税。',
      checklist: ['报确认号，确认预订', '告知 2 PM 到，问 early check-in', '确认 resort fee 按晚收、是否含税'],
      minWords: 45,
      maxWords: 130,
    },
    takeaway: [
      { en: 'is there any chance of an early check-in?', zh: '有没有可能提前入住？', note: "any chance of + 名词，请求类邮件的万能软化剂" },
      { en: 'Just to confirm — is the resort fee charged per night?', zh: '确认一下：resort fee 是每晚都收吗？', note: 'Just to confirm — 万能开场，既客气又明确' },
      { en: 'Could you confirm whether taxes are included in the total?', zh: '能确认一下总价是否含税吗？', note: 'whether 用于不确定的 yes / no 问题' },
      { en: 'Early check-in is subject to availability.', zh: '提前入住视房态而定。', note: 'subject to availability = 看情况，不保证' },
      { en: 'A daily resort fee of $39 plus tax applies.', zh: '每晚 39 美元的度假村费，另加税。', note: 'plus tax = 税在标价之外另算' },
    ],
  },

  {
    id: 2,
    tag: '落地',
    title: '接机拼车短信',
    subtitle: '在 4 号门等车，怎么回短信',
    readShort: '接驳车确认短信',
    writeShort: '回一条短信给司机',
    material: {
      kind: 'sms',
      label: 'SMS',
      from: '+1 (702) 555-0148',
      body: `Vegas Shuttle Co.: Your shared shuttle is confirmed.

Pickup: Terminal 1, Level 0, Door 4 — look for the white van.
Once you've collected your bags, text us here and we'll send the next van.
Wait time can be up to 25 minutes.
Flat fare: $14 per person, payable by card or cash. No need to tip on card.`,
      glosses: {
        'shared shuttle': '拼车接驳巴士（多人共乘，比打车便宜）',
        'collected your bags': '取完行李',
        'up to 25 minutes': '最长可能 25 分钟',
        'Flat fare': '一口价（不按里程跳表）',
        'payable by card or cash': '可刷卡或付现',
      },
    },
    discover: {
      lead: '你刚下飞机，拖着箱子站在 4 号门。用英文回这三句话。',
      prompts: [
        {
          zh: '我拿完行李了，在 4 号门等。',
          native: "I've got my bags — I'm waiting at Door 4.",
          note: "口语里 'I've got…' = 我拿到了；短信别写 'I have collected my luggage'，太正式。",
          accept: ['bags', 'door 4', "i've got"],
        },
        {
          zh: '大概要等多久？',
          native: 'Any idea how long the wait is?',
          note: "'Any idea…?' 比 'How long…?' 听起来更像闲聊，不催人。",
          accept: ['how long', 'wait'],
        },
        {
          zh: '你们能刷卡吗？',
          native: 'Do you take cards?',
          note: "问能不能刷卡最地道就是 'Do you take cards / cash?'。",
          accept: ['take cards', 'card', 'credit card'],
        },
      ],
    },
    write: {
      brief: '回一条短信给接驳车公司（40–70 词）：说你已经拿完行李了、在 4 号门等，问大概要等多久，顺带确认能不能刷卡。',
      checklist: ['已拿完行李、在 4 号门', '问等候时间', '确认能否刷卡'],
      minWords: 25,
      maxWords: 90,
    },
    takeaway: [
      { en: "I've got my bags — I'm waiting at Door 4.", zh: '行李拿到了，我在 4 号门等。', note: "I've got = 我有 / 我拿到了，口语高频" },
      { en: 'Any idea how long the wait is?', zh: '大概要等多久？', note: 'Any idea… 很自然的催问方式' },
      { en: 'Do you take cards?', zh: '能刷卡吗？', note: 'take cards / cash 是地道问法' },
      { en: 'Flat fare: $14 per person.', zh: '一口价：每人 14 美元。', note: 'flat fare = 固定价，不跳表' },
      { en: 'Wait time can be up to 25 minutes.', zh: '等候时间最长可能 25 分钟。', note: 'up to = 最多可达' },
    ],
  },

  {
    id: 3,
    tag: '入住',
    title: '前台入住单',
    subtitle: '押金是 hold，不是扣款',
    readShort: '入住单 · 押金与费用',
    writeShort: '给酒店发消息问押金、换房',
    material: {
      kind: 'paper',
      label: 'FRONT DESK · 入住单',
      title: 'GRAND MESA HOTEL & CASINO — GUEST STAY SUMMARY',
      body: `Room 1812 · 1 King · Strip view

DEPOSIT  A hold of $100 per night will be placed on your card at check-in. It is released 3–5 business days after checkout.

RESORT FEE  $39 per night, plus 13.38% tax.

PARKING  self-parking $20 per day · valet $40 per day

HOUSEKEEPING  daily, 9 AM – 4 PM. Hang the Privacy sign if you'd rather skip.

POOL & GYM  Level 4, open 7 AM – 10 PM

Questions? Dial 0 from your room phone.`,
      glosses: {
        'hold of $100 per night': '每晚 $100 的预授权冻结（不是扣款，但会先占你的信用额度）',
        'released': '解除（冻结的额度会回到卡里）',
        'business days': '工作日（不含周末）',
        'self-parking': '自助停车',
        'valet': '代客泊车',
        'HOUSEKEEPING': '客房清洁',
        'Dial 0': '拨 0（用房间电话打前台内线）',
      },
    },
    discover: {
      lead: '你在前台拿到这张入住单。用英文把下面三句问清楚。',
      prompts: [
        {
          zh: '那笔押金什么时候解冻？',
          native: 'When will the hold be released?',
          note: 'hold = 预授权冻结；release = 解冻。这两个词对了，前台秒懂。',
          accept: ['hold', 'released', 'when'],
        },
        {
          zh: '能给我换一间安静点、离电梯远点的房吗？',
          native: 'Could I get a quieter room, away from the elevators?',
          note: "get = 给我；补充要求放句尾最自然：away from…",
          accept: ['quieter', 'quiet', 'elevator', 'away from'],
        },
        {
          zh: '停车是自助还是代客？',
          native: 'Is parking self-park or valet?',
          note: '选择题直接并列两个词，不用完整句子。',
          accept: ['self-park', 'valet', 'self parking'],
        },
      ],
    },
    write: {
      brief: '给酒店发一条消息（60–90 词）：确认你看懂了账单 —— 押金是每晚 $100 的预授权、不是扣款；问清 hold 什么时候释放；请求换一间离电梯远一点的安静房。',
      checklist: ['确认押金是预授权（hold）不是扣款', '问什么时候释放', '请求换安静房 / 远离电梯'],
      minWords: 45,
      maxWords: 120,
    },
    takeaway: [
      { en: 'When will the hold be released?', zh: '押金什么时候解冻？', note: 'hold = 预授权冻结，release = 解冻' },
      { en: 'Could I get a quieter room, away from the elevators?', zh: '能换一间安静点、离电梯远点的房吗？', note: 'Could I get… 是请求换房的固定开头' },
      { en: 'A hold of $100 per night will be placed on your card.', zh: '每晚 $100 的押金会预授权在你的卡上。', note: 'place a hold on… = 在卡上做预授权' },
      { en: 'It is released 3–5 business days after checkout.', zh: '退房后 3–5 个工作日解冻。', note: 'business days = 工作日' },
      { en: 'Is parking self-park or valet?', zh: '停车是自助还是代客？', note: '并列两个选项就能问出选择题' },
    ],
  },

  {
    id: 4,
    tag: '吃饭',
    title: '牛排馆订位',
    subtitle: '菜单里的 à la carte 和 gratuity',
    readShort: '牛排馆菜单与订位规则',
    writeShort: '给餐厅发订位消息',
    material: {
      kind: 'menu',
      label: 'RESTAURANT · 菜单与订位',
      title: 'CUT & EMBER — STEAKHOUSE · Menu & Reservations',
      body: `STEAKS  (served à la carte; sides sold separately)
Ribeye 16oz  — 62
New York Strip 14oz  — 54
Filet Mignon 8oz  — 58

SIDES
Creamed spinach 12 · Truffle fries 14 · Charred broccoli 11

GOOD TO KNOW
· Reservations are held for 15 minutes.
· Parties of 6 or more: 18% gratuity added automatically.
· Dress code: business casual — no flip-flops, no tank tops.
· We are a cashless restaurant.`,
      glosses: {
        'à la carte': '单点（每样菜单独计价，不配配菜）',
        'sides': '配菜',
        'held for 15 minutes': '只为你保留 15 分钟',
        'gratuity': '小费 / 服务费',
        'business casual': '商务休闲装（不穿拖鞋、背心）',
        'cashless': '不收现金，只刷卡',
      },
    },
    discover: {
      lead: '你想周五晚上去吃这家牛排。用英文把这三句写出来。',
      prompts: [
        {
          zh: '周五晚上 7 点，两个人，还有位吗？',
          native: 'Do you have a table for two on Friday at 7?',
          note: "table for two 是订位的标准说法，不用 seats 或 places。",
          accept: ['table for two', 'table', 'friday', '7'],
        },
        {
          zh: '配菜是含在里面的，还是另外单点？',
          native: 'Are sides included, or are they à la carte?',
          note: '两个选项用 or 连起来问，最清楚。',
          accept: ['sides', 'included', 'a la carte', 'à la carte'],
        },
        {
          zh: '我们可能会晚到 15 分钟左右。',
          native: 'We might be running about 15 minutes late.',
          note: "be running late 是 '要迟到了' 的地道说法；about 15 minutes = 大概 15 分钟。",
          accept: ['running late', '15 minutes late', 'late'],
        },
      ],
    },
    write: {
      brief: '给餐厅发一条订位消息（60–90 词）：2 位，周五晚 7 点；想要安静点的桌子；问配菜是不是单点、有没有着装要求；也说明你们可能晚到 15 分钟。',
      checklist: ['时间人数：2 位，周五 7 点', '问配菜是否单点、着装要求', '说明可能晚到 15 分钟'],
      minWords: 45,
      maxWords: 120,
    },
    takeaway: [
      { en: 'Do you have a table for two on Friday at 7?', zh: '周五 7 点有两人位吗？', note: 'table for two 是订位标准说法' },
      { en: 'Are sides included, or are they à la carte?', zh: '配菜是包含的，还是单点？', note: 'or 连两个选项，问得最清楚' },
      { en: 'We might be running about 15 minutes late.', zh: '我们可能会晚到 15 分钟左右。', note: 'be running late 是地道说法' },
      { en: 'Reservations are held for 15 minutes.', zh: '订位只保留 15 分钟。', note: 'hold a reservation = 保留订位' },
      { en: 'Parties of 6 or more: 18% gratuity added automatically.', zh: '6 人及以上自动加收 18% 服务费。', note: 'gratuity = 小费 / 服务费' },
    ],
  },

  {
    id: 5,
    tag: '看秀',
    title: '票务条款',
    subtitle: '售出不退、迟到不保证入场',
    readShort: '演出票务条款',
    writeShort: '给票务写一封邮件',
    material: {
      kind: 'terms',
      label: 'TICKET TERMS · 票务条款',
      title: 'STARLIGHT THEATER — TICKET TERMS',
      body: `Show: "Midnight Illusion" · Fri 8:00 PM · Orch Row H, Seats 12–13

· All sales are final. Tickets are non-refundable and cannot be exchanged for another date.
· Doors open 60 minutes before showtime. Late seating is not guaranteed — if you arrive after the show begins, an usher will seat you at the next suitable break.
· No re-entry once you leave the theater.
· Bags larger than 12 × 12 inches are not permitted. No coat check available.
· Prices are dynamic and may change at any time.

Need help? Reply to this email.`,
      glosses: {
        'All sales are final': '售出概不退换（最终条款）',
        'non-refundable': '不可退款',
        'exchanged': '更换（换成另一天的票）',
        'Late seating': '迟到的入场（演出开始后补位入场）',
        'usher': '引座员',
        'No re-entry': '出场后不能再进',
        'dynamic': '动态的（价格随需求浮动）',
        'Orch': 'orchestra 的缩写，池座',
      },
    },
    discover: {
      lead: '看完票务条款，你有点担心会迟到。用英文问这三句。',
      prompts: [
        {
          zh: '这票能退，或者换到别的日期吗？',
          native: 'Are tickets refundable, or can they be exchanged for another date?',
          note: 'refundable / exchange 是票务的两个核心词。',
          accept: ['refundable', 'exchange', 'another date'],
        },
        {
          zh: '如果我们迟到了，还能进去吗？',
          native: "If we're late, will we still be able to get in?",
          note: 'get in = 进场，口语里比 enter 常用得多。',
          accept: ['late', 'get in', 'still'],
        },
        {
          zh: '包有尺寸限制吗？',
          native: 'Is there a size limit on bags?',
          note: 'size limit on… 是问限制的固定说法。',
          accept: ['size limit', 'bags', 'limit'],
        },
      ],
    },
    write: {
      brief: '给票务回一封邮件（60–100 词）：说明你们当晚可能迟到 15–20 分钟，问还能不能入场；问包有没有尺寸限制、大包放哪儿；顺带问能不能换到另一天。语气礼貌，但把情况说清楚。',
      checklist: ['说明可能迟到 15–20 分钟，问能否入场', '问包尺寸限制', '问能否换日期'],
      minWords: 45,
      maxWords: 130,
    },
    takeaway: [
      { en: 'Are tickets refundable, or can they be exchanged for another date?', zh: '票能退，或换到别的日期吗？', note: 'refundable / exchange 是票务核心词' },
      { en: "If we're late, will we still be able to get in?", zh: '迟到了还能进吗？', note: 'get in = 进场' },
      { en: 'Is there a size limit on bags?', zh: '包有尺寸限制吗？', note: 'size limit on… 固定搭配' },
      { en: 'Late seating is not guaranteed.', zh: '迟到不保证能入场。', note: 'late seating = 演出开始后的补位入场' },
      { en: 'All sales are final.', zh: '售出概不退换。', note: 'final sale = 不退不换' },
    ],
  },

  {
    id: 6,
    tag: '一日游',
    title: '大峡谷参团确认',
    subtitle: '48 小时改期线、风雨无阻',
    readShort: '大峡谷参团确认邮件',
    writeShort: '给旅行社写改期邮件',
    material: {
      kind: 'email',
      label: 'TOUR CONFIRMATION · 参团确认',
      from: 'tours@canyondaytrips.example',
      subject: 'Pickup details — Grand Canyon Day Tour, Sat',
      body: `Hi,

Your Grand Canyon day tour is confirmed for Saturday.

PICKUP: 6:15 AM — north entrance of your hotel (on Flamingo Rd side). Please be there 10 minutes early. We cannot wait for late guests, and no-shows are charged in full.

WHAT TO BRING: layers — it's 15°F colder at the rim. Closed-toe shoes required. Lunch is included; vegetarian option available if you tell us 24 hours ahead.

CHANGES: free changes up to 48 hours before departure. Inside 48 hours, rescheduling costs $25 per person. Tours run rain or shine.

See you Saturday,
Canyon Day Trips`,
      glosses: {
        'north entrance': '北门（酒店在 Flamingo Rd 那一侧的入口）',
        'no-shows': '放鸽子 / 没出现的人',
        'charged in full': '全额收费',
        'layers': '多层穿搭（方便穿脱）',
        'rim': '（峡谷）边缘',
        'Closed-toe shoes': '包脚鞋（不能穿拖鞋、凉鞋）',
        'rain or shine': '风雨无阻',
        'rescheduling': '改期',
      },
    },
    discover: {
      lead: '出发前一天，同行的人有点不舒服。用英文问这三句。',
      prompts: [
        {
          zh: '确认一下：是周六早上 6:15 在酒店北门接，对吧？',
          native: "Just to confirm — pickup is at 6:15 AM at the hotel's north entrance, right?",
          note: '确认信息：陈述句 + right? 是最自然的确认方式。',
          accept: ['6:15', 'north entrance', 'confirm', 'pickup'],
        },
        {
          zh: '要是有人生病了，能改期吗？',
          native: 'Is there any way to reschedule if someone gets sick?',
          note: "'Is there any way to…' 是请求破例的万能句式。",
          accept: ['reschedule', 'any way', 'sick'],
        },
        {
          zh: '下雨也照常出发吗？',
          native: 'Does the tour still run if it rains?',
          note: 'run 在这里指运营 / 发团，不是跑步。',
          accept: ['rain', 'still run', 'run'],
        },
      ],
    },
    write: {
      brief: '给旅行社回一封邮件（60–100 词）：确认周六 6:15 酒店北门接；说明同行的一个人不舒服，问能不能改到后天（在 48 小时内，愿意付 $25/人的改期费）；顺带问改期后午餐的素食选项怎么算。',
      checklist: ['确认 pickup 时间地点', '说明有人不舒服、问能否改到后天', '接受 48 小时内 $25/人 改期费'],
      minWords: 45,
      maxWords: 130,
    },
    takeaway: [
      { en: "Just to confirm — pickup is at 6:15 AM at the hotel's north entrance, right?", zh: '确认一下：周六 6:15 酒店北门接，对吧？', note: '陈述句 + right? 最自然的确认' },
      { en: 'Is there any way to reschedule if someone gets sick?', zh: '要是有人病了，能改期吗？', note: 'Is there any way to… 请求破例' },
      { en: 'Does the tour still run if it rains?', zh: '下雨也照常发团吗？', note: 'run 在这里指运营 / 发团' },
      { en: 'Tours run rain or shine.', zh: '风雨无阻。', note: 'rain or shine 固定说法' },
      { en: 'Free changes up to 48 hours before departure.', zh: '出发前 48 小时（或更早）可免费改期。', note: 'up to + 时间 = 截至……为止' },
    ],
  },

  {
    id: 7,
    tag: '退房',
    title: '退房账单',
    subtitle: 'Mini bar 没动过，怎么要回来',
    readShort: '退房账单（Folio）',
    writeShort: '写一封账单更正邮件',
    material: {
      kind: 'bill',
      label: 'FOLIO · 退房账单',
      title: 'GRAND MESA HOTEL & CASINO — FOLIO',
      body: `Room 1812 · 3 nights

Room charge              $  0.00  (prepaid)
Resort fee (3 × $39)     $117.00
Resort fee tax           $ 15.67
Mini bar                 $ 28.00  (2 × sparkling water @ $14)
Late checkout            $ 50.00

TOTAL DUE                $210.67

Something wrong? Reply to this email and we'll take a look.`,
      glosses: {
        'FOLIO': '账单明细（酒店用词）',
        'prepaid': '已预付',
        'Mini bar': '迷你吧',
        'sparkling water': '气泡水',
        'Late checkout': '延迟退房',
      },
    },
    discover: {
      lead: '退房前你扫一眼账单：那两瓶气泡水根本没动过。用英文说这三句。',
      prompts: [
        {
          zh: '迷你吧那两瓶水我们没动过 —— 能把它从账单里去掉吗？',
          native: "We didn't touch the minibar — could you take those two waters off the bill?",
          note: 'take… off the bill = 从账单里删掉；touch 在这里 = 动过。',
          accept: ['minibar', 'mini bar', 'off the bill', "didn't touch"],
        },
        {
          zh: '能延迟到下午 2 点退房吗？',
          native: 'Could we get a late checkout — say, 2 PM?',
          note: 'say, 2 PM = 就 2 点吧，口语里用 say 引出具体数字。',
          accept: ['late checkout', '2 pm', '2pm'],
        },
        {
          zh: '能给我发一份逐项列明的收据吗？',
          native: 'Could you email me an itemized receipt?',
          note: 'itemized receipt = 逐项列明的收据。',
          accept: ['itemized', 'receipt'],
        },
      ],
    },
    write: {
      brief: '给酒店写一封账单更正邮件（70–110 词）：账单上 2 瓶气泡水不是你们用的，请移除；问 late checkout $50 是按什么收的；请对方回复一封更正后的逐项账单。',
      checklist: ['指出 minibar 两瓶水不是你们用的，要求移除', '问 late checkout $50 这笔费用', '要求发一份更正后的逐项账单'],
      minWords: 50,
      maxWords: 140,
    },
    takeaway: [
      { en: "We didn't touch the minibar — could you take those two waters off the bill?", zh: '迷你吧那两瓶水我们没动过 —— 能把它从账单里去掉吗？', note: 'take… off the bill = 从账单删掉' },
      { en: 'Could we get a late checkout — say, 2 PM?', zh: '能延迟到下午 2 点退房吗？', note: 'say + 具体时间，很口语' },
      { en: 'Could you email me an itemized receipt?', zh: '能发我一份逐项收据吗？', note: 'itemized = 逐项列明的' },
      { en: 'Something looks off on my bill.', zh: '我账单上有一项好像不对。', note: 'look off = 看起来不对劲' },
      { en: 'Could you take a look and get back to me?', zh: '能看一下然后回复我吗？', note: 'get back to me = 回复我' },
    ],
  },
];

export function getDay(id) {
  return days.find((d) => String(d.id) === String(id)) || null;
}

export function daySummaries() {
  return days.map((d) => ({
    id: d.id,
    tag: d.tag,
    title: d.title,
    subtitle: d.subtitle,
    readShort: d.readShort,
    writeShort: d.writeShort,
  }));
}

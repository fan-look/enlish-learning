// 分级高频词表（A2 / B1 / B2 / C1 各 20 个）+ 今日新词计划与数据汇总。
import { todayStr, addDays, WORD_INTERVALS } from './store.js';

export const WORD_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const LEVEL_RANK = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 };

// 每日新词上限（按当前级别）
export const DAILY_NEW = { A1: 4, A2: 6, B1: 8, B2: 10, C1: 12 };

export function dailyNewTarget(level) {
  return DAILY_NEW[level] || 8;
}

// 记忆曲线间隔（天）来自 store.js 的 WORD_INTERVALS（阶段 1..8）
export const WORD_CURVE_TEXT = '1 → 2 → 4 → 7 → 15 → 30 → 60 → 120 天（答对升一级，答错回到第 1 级）';

export const WORD_BANK = [
  // ---------- A2 ----------
  { word: 'book', phonetic: '/bʊk/', pos: 'v.', zh: '预订', level: 'A2', example: "I'd like to book a table for two." },
  { word: 'order', phonetic: '/ˈɔːrdər/', pos: 'v.', zh: '点（餐）；订购', level: 'A2', example: 'We ordered two coffees and a sandwich.' },
  { word: 'ticket', phonetic: '/ˈtɪkɪt/', pos: 'n.', zh: '票；入场券', level: 'A2', example: 'I bought a ticket for the show.' },
  { word: 'luggage', phonetic: '/ˈlʌɡɪdʒ/', pos: 'n.', zh: '行李', level: 'A2', example: 'Our luggage is still at the airport.' },
  { word: 'flight', phonetic: '/flaɪt/', pos: 'n.', zh: '航班', level: 'A2', example: 'My flight arrives at 2 p.m.' },
  { word: 'receipt', phonetic: '/rɪˈsiːt/', pos: 'n.', zh: '收据；小票', level: 'A2', example: 'Could I have a receipt, please?' },
  { word: 'bill', phonetic: '/bɪl/', pos: 'n.', zh: '账单', level: 'A2', example: 'Could we have the bill, please?' },
  { word: 'tip', phonetic: '/tɪp/', pos: 'n.', zh: '小费', level: 'A2', example: 'How much should we tip the driver?' },
  { word: 'cash', phonetic: '/kæʃ/', pos: 'n.', zh: '现金', level: 'A2', example: 'Do you accept cash?' },
  { word: 'change', phonetic: '/tʃeɪndʒ/', pos: 'v.', zh: '更换；改变', level: 'A2', example: 'Can I change my reservation to Friday?' },
  { word: 'arrive', phonetic: '/əˈraɪv/', pos: 'v.', zh: '到达', level: 'A2', example: 'We arrive in Las Vegas on Friday.' },
  { word: 'depart', phonetic: '/dɪˈpɑːrt/', pos: 'v.', zh: '出发；离开', level: 'A2', example: 'The shuttle departs every 20 minutes.' },
  { word: 'breakfast', phonetic: '/ˈbrekfəst/', pos: 'n.', zh: '早餐', level: 'A2', example: 'Is breakfast included in the price?' },
  { word: 'floor', phonetic: '/flɔːr/', pos: 'n.', zh: '楼层', level: 'A2', example: 'Our room is on the fifth floor.' },
  { word: 'nearby', phonetic: '/ˌnɪrˈbaɪ/', pos: 'adj.', zh: '附近的', level: 'A2', example: 'Is there a pharmacy nearby?' },
  { word: 'wait', phonetic: '/weɪt/', pos: 'v.', zh: '等待', level: 'A2', example: 'We waited 25 minutes for the van.' },
  { word: 'leave', phonetic: '/liːv/', pos: 'v.', zh: '离开；留下', level: 'A2', example: 'We leave the hotel on Monday.' },
  { word: 'quiet', phonetic: '/ˈkwaɪət/', pos: 'adj.', zh: '安静的', level: 'A2', example: 'Could we have a quiet room, please?' },
  { word: 'reservation', phonetic: '/ˌrezərˈveɪʃən/', pos: 'n.', zh: '预订', level: 'A2', example: 'I have a reservation under the name Li.' },
  { word: 'check in', phonetic: '/tʃek ɪn/', pos: 'phr.', zh: '办理入住', level: 'A2', example: 'We can check in after 4 p.m.' },

  // ---------- B1 ----------
  { word: 'confirm', phonetic: '/kənˈfɜːrm/', pos: 'v.', zh: '确认', level: 'B1', example: 'Could you confirm whether taxes are included?' },
  { word: 'available', phonetic: '/əˈveɪləbl/', pos: 'adj.', zh: '可用的；有空的', level: 'B1', example: 'Is a quiet room available tonight?' },
  { word: 'include', phonetic: '/ɪnˈkluːd/', pos: 'v.', zh: '包含', level: 'B1', example: 'Does the price include breakfast?' },
  { word: 'refund', phonetic: '/ˈriːfʌnd/', pos: 'n.', zh: '退款', level: 'B1', example: 'You can get a full refund within 72 hours.' },
  { word: 'cancel', phonetic: '/ˈkænsəl/', pos: 'v.', zh: '取消', level: 'B1', example: 'I need to cancel my reservation.' },
  { word: 'charge', phonetic: '/tʃɑːrdʒ/', pos: 'v.', zh: '收费；收取', level: 'B1', example: 'The hotel charges a daily resort fee.' },
  { word: 'fee', phonetic: '/fiː/', pos: 'n.', zh: '费用', level: 'B1', example: 'There is a $39 resort fee per night.' },
  { word: 'shuttle', phonetic: '/ˈʃʌtl/', pos: 'n.', zh: '接驳车；班车', level: 'B1', example: 'The hotel shuttle runs every 30 minutes.' },
  { word: 'pickup', phonetic: '/ˈpɪkʌp/', pos: 'n.', zh: '接送；上车点', level: 'B1', example: 'Our pickup point is at Door 4.' },
  { word: 'delay', phonetic: '/dɪˈleɪ/', pos: 'n./v.', zh: '延误；耽搁', level: 'B1', example: 'The flight was delayed by two hours.' },
  { word: 'destination', phonetic: '/ˌdestɪˈneɪʃən/', pos: 'n.', zh: '目的地', level: 'B1', example: 'The Grand Canyon is our final destination.' },
  { word: 'passport', phonetic: '/ˈpæspɔːrt/', pos: 'n.', zh: '护照', level: 'B1', example: 'Please keep your passport with you.' },
  { word: 'schedule', phonetic: '/ˈskedʒuːl/', pos: 'n.', zh: '时间表；时刻表', level: 'B1', example: 'Let me check the shuttle schedule.' },
  { word: 'prefer', phonetic: '/prɪˈfɜːr/', pos: 'v.', zh: '更喜欢；宁愿', level: 'B1', example: "I'd prefer a room away from the elevator." },
  { word: 'request', phonetic: '/rɪˈkwest/', pos: 'n./v.', zh: '请求；要求', level: 'B1', example: 'We have a special request for a late check-out.' },
  { word: 'attraction', phonetic: '/əˈtrækʃən/', pos: 'n.', zh: '景点；吸引人的地方', level: 'B1', example: "The Strip is the city's most famous attraction." },
  { word: 'direction', phonetic: '/dəˈrekʃən/', pos: 'n.', zh: '方向；路线说明', level: 'B1', example: 'Could you give me directions to the casino?' },
  { word: 'snack', phonetic: '/snæk/', pos: 'n.', zh: '零食；小吃', level: 'B1', example: 'We stopped for a quick snack.' },
  { word: 'tour', phonetic: '/tʊr/', pos: 'n.', zh: '游览；观光团', level: 'B1', example: 'We booked a day tour to the Grand Canyon.' },
  { word: 'aisle', phonetic: '/aɪl/', pos: 'n.', zh: '过道；靠过道的座位', level: 'B1', example: 'Could we get an aisle seat?' },

  // ---------- B2 ----------
  { word: 'availability', phonetic: '/əˌveɪləˈbɪləti/', pos: 'n.', zh: '可用性；空房情况', level: 'B2', example: 'Early check-in is subject to availability.' },
  { word: 'non-refundable', phonetic: '/ˌnɒn rɪˈfʌndəbl/', pos: 'adj.', zh: '不可退款的', level: 'B2', example: 'The cheapest rate is non-refundable.' },
  { word: 'hold', phonetic: '/hoʊld/', pos: 'n.', zh: '预授权冻结；暂扣', level: 'B2', example: 'The hotel placed a $100 hold on my card.' },
  { word: 'release', phonetic: '/rɪˈliːs/', pos: 'v.', zh: '释放；解除（冻结）', level: 'B2', example: 'The hold will be released within 5 business days.' },
  { word: 'gratuity', phonetic: '/ɡrəˈtuːəti/', pos: 'n.', zh: '小费；服务费', level: 'B2', example: 'An 18% gratuity is added to the bill.' },
  { word: 'complimentary', phonetic: '/ˌkɑːmplɪˈmentri/', pos: 'adj.', zh: '免费赠送的', level: 'B2', example: 'Complimentary Wi-Fi is included in the resort fee.' },
  { word: 'amenity', phonetic: '/əˈmenəti/', pos: 'n.', zh: '便利设施', level: 'B2', example: "The hotel's amenities include a gym and a pool." },
  { word: 'itinerary', phonetic: '/aɪˈtɪnəreri/', pos: 'n.', zh: '行程单；旅行计划', level: 'B2', example: 'Our itinerary includes three nights in Las Vegas.' },
  { word: 'confirmation', phonetic: '/ˌkɑːnfərˈmeɪʃən/', pos: 'n.', zh: '确认；确认号', level: 'B2', example: 'Please keep your confirmation number.' },
  { word: 'waive', phonetic: '/weɪv/', pos: 'v.', zh: '免除（费用）', level: 'B2', example: 'The hotel waived the late check-out fee.' },
  { word: 'policy', phonetic: '/ˈpɑːləsi/', pos: 'n.', zh: '政策；规定', level: 'B2', example: 'What is the cancellation policy?' },
  { word: 'exchange', phonetic: '/ɪksˈtʃeɪndʒ/', pos: 'v.', zh: '更换；兑换', level: 'B2', example: 'Tickets can be exchanged for another date.' },
  { word: 'seating', phonetic: '/ˈsiːtɪŋ/', pos: 'n.', zh: '座位安排；入座', level: 'B2', example: 'Late seating is not guaranteed.' },
  { word: 'admission', phonetic: '/ədˈmɪʃən/', pos: 'n.', zh: '入场；入场费', level: 'B2', example: 'Admission is included in the ticket price.' },
  { word: 'deposit', phonetic: '/dɪˈpɑːzɪt/', pos: 'n.', zh: '押金；定金', level: 'B2', example: "A deposit of one night's stay is required." },
  { word: 'overcharge', phonetic: '/ˌoʊvərˈtʃɑːrdʒ/', pos: 'v.', zh: '多收费；多收钱', level: 'B2', example: 'I think we were overcharged for the mini bar.' },
  { word: 'dispute', phonetic: '/dɪˈspjuːt/', pos: 'v.', zh: '对……提出异议', level: 'B2', example: "I'd like to dispute two charges on my bill." },
  { word: 'upgrade', phonetic: '/ˈʌpɡreɪd/', pos: 'n./v.', zh: '升级（房型等）', level: 'B2', example: 'We were upgraded to a suite at no extra cost.' },
  { word: 'peak', phonetic: '/piːk/', pos: 'adj.', zh: '高峰的；旺季的', level: 'B2', example: 'Prices are higher during peak season.' },
  { word: 'round-trip', phonetic: '/ˌraʊnd ˈtrɪp/', pos: 'adj.', zh: '往返的', level: 'B2', example: 'A round-trip shuttle ticket costs $28.' },

  // ---------- C1 ----------
  { word: 'discretionary', phonetic: '/dɪˈskreʃəneri/', pos: 'adj.', zh: '酌情决定的', level: 'C1', example: 'The resort fee is discretionary and can be waived.' },
  { word: 'compensation', phonetic: '/ˌkɑːmpenˈseɪʃən/', pos: 'n.', zh: '补偿；赔偿', level: 'C1', example: 'We offered a free night as compensation.' },
  { word: 'reimbursement', phonetic: '/ˌriːɪmˈbɜːrsmənt/', pos: 'n.', zh: '报销；退款', level: 'C1', example: 'Please allow 7 days for reimbursement.' },
  { word: 'discrepancy', phonetic: '/dɪˈskrepənsi/', pos: 'n.', zh: '不符；出入', level: 'C1', example: "There's a discrepancy between the bill and what we ordered." },
  { word: 'validate', phonetic: '/ˈvælɪdeɪt/', pos: 'v.', zh: '确认有效；使生效', level: 'C1', example: 'Could you validate our parking ticket?' },
  { word: 'liability', phonetic: '/ˌlaɪəˈbɪləti/', pos: 'n.', zh: '责任；法律责任', level: 'C1', example: 'The hotel accepts no liability for lost items.' },
  { word: 'courtesy', phonetic: '/ˈkɜːrtəsi/', pos: 'n.', zh: '礼貌；好意', level: 'C1', example: 'The hotel provides a shuttle as a courtesy.' },
  { word: 'excursion', phonetic: '/ɪkˈskɜːrʒən/', pos: 'n.', zh: '短途游；远足', level: 'C1', example: 'The canyon excursion lasts about ten hours.' },
  { word: 'reschedule', phonetic: '/ˌriːˈskedʒuːl/', pos: 'v.', zh: '改期', level: 'C1', example: "We'd like to reschedule the tour due to illness." },
  { word: 'forfeit', phonetic: '/ˈfɔːrfɪt/', pos: 'v.', zh: '放弃；被罚没', level: 'C1', example: 'If you cancel late, you forfeit the deposit.' },
  { word: 'surcharge', phonetic: '/ˈsɜːrtʃɑːrdʒ/', pos: 'n.', zh: '附加费', level: 'C1', example: 'A 10% surcharge applies on weekends.' },
  { word: 'inclusive', phonetic: '/ɪnˈkluːsɪv/', pos: 'adj.', zh: '包含在内的', level: 'C1', example: 'The rate is all-inclusive, including meals and drinks.' },
  { word: 'oversight', phonetic: '/ˈoʊvərsaɪt/', pos: 'n.', zh: '疏忽；遗漏', level: 'C1', example: 'The extra charge was an oversight on our part.' },
  { word: 'rectify', phonetic: '/ˈrektɪfaɪ/', pos: 'v.', zh: '改正；纠正', level: 'C1', example: 'We will rectify the error immediately.' },
  { word: 'authorize', phonetic: '/ˈɔːθəraɪz/', pos: 'v.', zh: '授权；批准', level: 'C1', example: 'The front desk authorized a late check-out.' },
  { word: 'withhold', phonetic: '/wɪðˈhoʊld/', pos: 'v.', zh: '暂扣；扣留', level: 'C1', example: 'The hotel may withhold part of the deposit.' },
  { word: 'incidental', phonetic: '/ˌɪnsɪˈdentl/', pos: 'adj.', zh: '附带的；杂项的', level: 'C1', example: 'Incidental charges will be settled at checkout.' },
  { word: 'revise', phonetic: '/rɪˈvaɪz/', pos: 'v.', zh: '修改；修订', level: 'C1', example: 'Could you revise the bill to remove these charges?' },
  { word: 'accommodate', phonetic: '/əˈkɑːmədeɪt/', pos: 'v.', zh: '满足（请求）；容纳', level: 'C1', example: "We'll do our best to accommodate your request." },
  { word: 'escalate', phonetic: '/ˈeskəleɪt/', pos: 'v.', zh: '升级处理；上报', level: 'C1', example: "I'd like to escalate this issue to a manager." },
];

function wordKey(s) {
  return String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function makeWordId(word) {
  return 'w-' + wordKey(word).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function initialWordEntry(word, extra = {}) {
  const today = todayStr();
  const known = Boolean(extra.known);
  const bank = extra.bank || null;
  const token = wordKey(word);
  return {
    id: makeWordId(token),
    word: bank ? bank.word : String(word).trim().slice(0, 80),
    phonetic: bank ? bank.phonetic : String(extra.phonetic || '').slice(0, 60),
    pos: bank ? bank.pos : String(extra.pos || '').slice(0, 16),
    zh: String(extra.zh || (bank ? bank.zh : '')).slice(0, 220),
    example: bank ? bank.example : String(extra.example || '').slice(0, 220),
    level: bank ? bank.level : (WORD_LEVELS.includes(extra.level) ? extra.level : null),
    source: ['material', 'wordlist', 'manual', 'placement'].includes(extra.source) ? extra.source : 'manual',
    stage: known ? 2 : 1,
    due: addDays(today, known ? WORD_INTERVALS[2] : WORD_INTERVALS[1]),
    lapses: 0,
    lastReviewedAt: null,
    createdAt: new Date().toISOString(),
  };
}

export function buildWordsPayload(state, today = todayStr()) {
  const words = Array.isArray(state.words) ? state.words : [];
  const level = (state.placement && state.placement.level) || (state.cefr && state.cefr.level) || 'B1';
  const dailyNew = dailyNewTarget(level);
  const learnedToday = state.wordDaily && state.wordDaily.date === today ? Number(state.wordDaily.count) || 0 : 0;
  const remainingToday = Math.max(0, dailyNew - learnedToday);
  const have = new Set(words.map((w) => wordKey(w.word)));
  const userRank = LEVEL_RANK[level] || 3;
  const candidates = WORD_BANK
    .filter((w) => !have.has(wordKey(w.word)))
    .sort((a, b) => {
      const da = Math.abs(LEVEL_RANK[a.level] - userRank);
      const db = Math.abs(LEVEL_RANK[b.level] - userRank);
      return da - db || LEVEL_RANK[a.level] - LEVEL_RANK[b.level] || a.word.localeCompare(b.word);
    });
  const newBatch = candidates.slice(0, remainingToday).map((w) => ({ ...w }));
  const due = words
    .filter((w) => w.due <= today)
    .sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  const stats = {
    total: words.length,
    due: due.length,
    mastered: words.filter((w) => (w.stage || 1) >= 6).length,
    learning: words.filter((w) => (w.stage || 1) < 6).length,
    material: words.filter((w) => w.source === 'material').length,
    reviews: (Array.isArray(state.wordReviews) ? state.wordReviews : []).length,
  };
  return {
    words,
    due,
    newBatch,
    stats,
    plan: { level, dailyNew, learnedToday, remainingToday, bankRemaining: candidates.length },
    curve: WORD_CURVE_TEXT,
    intervals: WORD_INTERVALS,
    today,
  };
}

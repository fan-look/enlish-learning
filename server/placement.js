// 2 分钟快速定级测评：12 道选择题（A2/B1/B2/C1），按加权结果给初始 CEFR 级别。

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const LEVEL_INFO = {
  A1: { label: '入门 A1', desc: '能看懂最简单的单词和短句。先从基础词和 Day 1 的读材料开始，慢慢来。' },
  A2: { label: '基础 A2', desc: '日常场景能应付简单交流。建议先把旅行高频词和固定表达打牢。' },
  B1: { label: '进阶 B1', desc: '能处理常见旅行与生活场景。重点补准确度和更地道的表达。' },
  B2: { label: '中高级 B2', desc: '表达比较流利，能对付大多数场景。重点打磨语气、细节和高级词汇。' },
  C1: { label: '高级 C1', desc: '表达自如，能处理复杂条款和正式沟通。重点在精准与得体。' },
};

// answer：正确选项下标（0-3）
export const QUESTIONS = [
  {
    id: 'q1', level: 'A2', skill: '词汇',
    q: "Could we ___ a table for two at 7 p.m.?",
    options: ['book', 'sell', 'pay', 'take'], answer: 0,
    explain: 'book a table = 订桌；book 作动词是“预订”。',
  },
  {
    id: 'q2', level: 'A2', skill: '语法',
    q: "There ___ a lot of restaurants near the hotel.",
    options: ['is', 'are', 'was', 'has'], answer: 1,
    explain: 'a lot of restaurants 是复数，there be 用 are。',
  },
  {
    id: 'q3', level: 'B1', skill: '词汇',
    q: "The hotel charges a daily resort ___ of $39.",
    options: ['fee', 'money', 'price', 'fare'], answer: 0,
    explain: 'resort fee = 度假村费；fare 多指车费/票价。',
  },
  {
    id: 'q4', level: 'B1', skill: '语法',
    q: "If I ___ you, I'd book the tickets in advance.",
    options: ['am', 'was', 'were', 'had been'], answer: 2,
    explain: 'If I were you 是虚拟语气的固定说法，表示“如果我是你”。',
  },
  {
    id: 'q5', level: 'B1', skill: '情景',
    q: "Could you ___ whether breakfast is included in the price?",
    options: ['confirm', 'say', 'speak', 'tell'], answer: 0,
    explain: 'confirm whether… = 确认是否……；say/speak/tell 都不接 whether 作这种宾语。',
  },
  {
    id: 'q6', level: 'B2', skill: '词汇',
    q: "The tickets are non-refundable, but they can be ___ for another date.",
    options: ['exchanged', 'changed', 'replaced', 'transferred'], answer: 0,
    explain: 'exchanged for another date 是票务场景的常见说法（换日期）。',
  },
  {
    id: 'q7', level: 'B2', skill: '语法',
    q: "By the time we ___ the hotel, the restaurant had already closed.",
    options: ['reached', 'reach', 'have reached', 'had reached'], answer: 0,
    explain: 'by the time 引导的时间状语从句用一般过去时，主句用过去完成时。',
  },
  {
    id: 'q8', level: 'B2', skill: '词汇',
    q: "The front desk put a $100 ___ on my credit card; it will be released after checkout.",
    options: ['hold', 'fee', 'check', 'deposit'], answer: 0,
    explain: 'put a hold on a card = 预授权冻结，不是真正扣款。',
  },
  {
    id: 'q9', level: 'B2', skill: '阅读',
    q: "Your reservation is subject to availability. What does this mean?",
    options: [
      'Your room is guaranteed.',
      'Your room is only confirmed if one is still free.',
      'You must pay an extra fee.',
      'You can arrive at any time.',
    ], answer: 1,
    explain: 'subject to availability = 视房态而定，有空房才给，不保证。',
  },
  {
    id: 'q10', level: 'C1', skill: '词汇',
    q: "The resort waived the late checkout fee as a gesture of ___.",
    options: ['goodwill', 'generosity', 'politeness', 'gratitude'], answer: 0,
    explain: 'a gesture of goodwill = 表示好意的姿态，是固定搭配。',
  },
  {
    id: 'q11', level: 'C1', skill: '语法',
    q: "Not until we arrived at the airport ___ that our flight had been cancelled.",
    options: ['did we learn', 'we learned', 'we did learn', 'had we learned'], answer: 0,
    explain: 'Not until 位于句首时，主句要部分倒装：did we learn。',
  },
  {
    id: 'q12', level: 'C1', skill: '阅读',
    q: "The tour operates rain or shine, and rescheduling within 48 hours of departure costs a 50% fee. Which is true?",
    options: [
      'Tours are cancelled in bad weather.',
      'You can reschedule for free before departure.',
      'Changing the date one day before departure costs half the tour price.',
      'The tour leaves only if it does not rain.',
    ], answer: 2,
    explain: 'rain or shine = 风雨无阻；出发前 48 小时内改期收 50% 费用。',
  },
];

const WEIGHTS = { A1: 1, A2: 1, B1: 2, B2: 3, C1: 4 };

export function placementQuestions() {
  return QUESTIONS.map((q) => ({ id: q.id, level: q.level, skill: q.skill, q: q.q, options: q.options }));
}

export function scorePlacement(answers) {
  const arr = Array.isArray(answers) ? answers : [];
  const tiers = {};
  let correct = 0;
  let weighted = 0;
  let maxWeighted = 0;
  for (const q of QUESTIONS) {
    const t = tiers[q.level] || (tiers[q.level] = { correct: 0, total: 0 });
    t.total += 1;
    maxWeighted += WEIGHTS[q.level];
    const pick = arr[QUESTIONS.indexOf(q)];
    if (Number.isInteger(pick) && pick === q.answer) {
      t.correct += 1;
      correct += 1;
      weighted += WEIGHTS[q.level];
    }
  }
  const a2 = tiers.A2 ? tiers.A2.correct : 0;
  const b1 = tiers.B1 ? tiers.B1.correct : 0;
  const b2 = tiers.B2 ? tiers.B2.correct : 0;
  const c1 = tiers.C1 ? tiers.C1.correct : 0;
  let level = 'A1';
  if (a2 >= 1) level = 'A2';
  if (a2 >= 1 && b1 >= 2) level = 'B1';
  if (a2 >= 1 && b1 >= 2 && b2 >= 2) level = 'B2';
  if (a2 >= 1 && b1 >= 2 && b2 >= 3 && c1 >= 2) level = 'C1';
  const score = Math.round((weighted / Math.max(1, maxWeighted)) * 100);
  return {
    level,
    score,
    correct,
    total: QUESTIONS.length,
    answered: arr.filter((x) => Number.isInteger(x)).length,
    tiers,
    info: LEVEL_INFO[level],
  };
}

export const TAG_LABELS = {
  article: '冠词',
  tense: '时态',
  preposition: '介词',
  collocation: '搭配',
  register: '正式度',
  politeness: '礼貌策略',
  structure: '句子结构',
  word_choice: '用词',
  other: '其他',
};

export const TYPE_LABELS = { grammar: '语法', tone: '语气', word_choice: '用词' };
export const VERDICT_LABELS = { natural: '很地道', close: '接近了', off: '差得远' };
export const STAGE_LABELS = ['', '新学', '熟悉', '巩固', '掌握', '熟练'];

// 单词本记忆曲线阶段（1..8）
export const WORD_STAGE_LABELS = ['', '新学', '初记', '熟悉', '巩固', '熟记', '掌握', '熟练', '长期'];
export const WORD_SOURCE_LABELS = { material: '材料点词', wordlist: '分级词表', manual: '手动添加', placement: '定级' };

export function pad2(n) {
  return n < 10 ? '0' + n : String(n);
}

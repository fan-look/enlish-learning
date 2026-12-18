import http from 'node:http';

function buildReply(bodyText) {
  if (bodyText.includes('题1 中文原意')) {
    return { items: [
      { verdict: 'natural', comment: '很自然，any chance of 用对了。' },
      { verdict: 'close', comment: '意思对，但 per night 比 every night 更贴近酒店措辞。' },
      { verdict: 'off', comment: '空着没写。' },
    ] };
  }
  if (bodyText.includes('连接测试')) {
    return { ok: true };
  }
  return {
    cefr: 'B1',
    scores: { accuracy: 78, range: 70, tone: 82 },
    summary: '整体清楚得体，主要是时态和搭配可以更准。',
    praise: 'is there any chance of 用得很地道。',
    offTopic: false,
    items: [
      { your: 'I would like to confirm my reservation', native: "I'd like to confirm my reservation", why: '邮件里口语缩写更自然', type: 'word_choice', tag: 'register' },
      { your: 'We will arrive around 2 PM.', native: "We're arriving around 2 PM.", why: '用现在进行时表示已安排好的行程', type: 'grammar', tag: 'tense' },
      { your: 'whether taxes are included?', native: 'whether taxes are included in the total?', why: '补上 in the total 更完整', type: 'word_choice', tag: 'collocation' },
      { your: '4th item should be dropped', native: 'x', why: 'should not appear', type: 'grammar', tag: 'other' },
    ],
  };
}

const server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    let body = {};
    try { body = JSON.parse(raw); } catch (e) { /* ignore */ }
    let text = '';
    if (Array.isArray(body.messages)) text += body.messages.map((m) => m.content || '').join('\n');
    if (typeof body.system === 'string') text += '\n' + body.system;

    const out = buildReply(text);
    res.writeHead(200, { 'Content-Type': 'application/json' });

    if (req.url && req.url.includes('/messages')) {
      // Anthropic 兼容响应
      res.end(JSON.stringify({ id: 'msg_mock', type: 'message', role: 'assistant', content: [{ type: 'text', text: JSON.stringify(out) }] }));
    } else {
      // OpenAI 兼容响应
      res.end(JSON.stringify({ id: 'cmpl_mock', choices: [{ index: 0, message: { role: 'assistant', content: JSON.stringify(out) }, finish_reason: 'stop' }] }));
    }
  });
});
server.listen(9999, () => console.log('mock-llm on 9999 (openai + anthropic)'));

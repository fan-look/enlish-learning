import { builtinScenarios } from '../server/scenarios.js';

function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

let bad = 0;
for (const sc of builtinScenarios()) {
  console.log('\n== scenario', sc.id, '|', sc.title, '| days', sc.days.length);
  const seen = new Set();
  for (const d of sc.days) {
    if (seen.has(d.id)) { bad++; console.log('DUP day id', d.id); }
    seen.add(d.id);
    const body = (d.material.title || '') + ' ' + (d.material.subject || '') + ' ' + d.material.body;
    for (const k of Object.keys(d.material.glosses || {})) {
      const hit = new RegExp('(' + esc(k) + ')', 'i').test(body);
      if (!hit) { bad++; console.log('MISS gloss', sc.id, d.id, k); }
    }
    const accepts = d.discover.prompts.every((p) => p.accept && p.accept.length);
    const writeOk = d.write && d.write.brief && Array.isArray(d.write.checklist) && d.write.checklist.length > 0
      && Number(d.write.minWords) > 0 && Number(d.write.maxWords) > d.write.minWords;
    const takeOk = Array.isArray(d.takeaway) && d.takeaway.length >= 1 && d.takeaway.length <= 8
      && d.takeaway.every((t) => t.en && t.zh);
    const promptOk = d.discover && Array.isArray(d.discover.prompts) && d.discover.prompts.length >= 1 && d.discover.prompts.length <= 5;
    if (!accepts) { bad++; console.log('BAD accept', sc.id, d.id); }
    if (!writeOk) { bad++; console.log('BAD write', sc.id, d.id); }
    if (!takeOk) { bad++; console.log('BAD takeaway', sc.id, d.id); }
    if (!promptOk) { bad++; console.log('BAD prompts', sc.id, d.id); }
    console.log('day', d.id, '|', d.title, '| glosses', Object.keys(d.material.glosses || {}).length, '| prompts', d.discover.prompts.length, '| take', d.takeaway.length, '| accept', accepts);
  }
}
console.log('\nbad', bad);
if (bad) process.exit(1);

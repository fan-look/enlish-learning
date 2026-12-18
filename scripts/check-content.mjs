import { days } from '../server/content.js';

function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

let bad = 0;
for (const d of days) {
  const body = (d.material.title || '') + ' ' + d.material.body;
  for (const k of Object.keys(d.material.glosses || {})) {
    const hit = new RegExp('(' + esc(k) + ')', 'i').test(body);
    if (!hit) { bad++; console.log('MISS', d.id, k); }
  }
  const accepts = d.discover.prompts.every((p) => p.accept && p.accept.length);
  console.log('day', d.id, '| glosses', Object.keys(d.material.glosses).length, '| prompts', d.discover.prompts.length, '| take', d.takeaway.length, '| accept', accepts);
}
console.log('bad', bad);

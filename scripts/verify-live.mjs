// 线上跑着的服务冒烟检查：标题 / 静态资源 / 多场景接口
const base = (process.env.BASE || 'http://localhost:8787').replace(/\/+$/, '');
let bad = 0;
function ok(name, cond, extra) {
  if (cond) console.log('  ✓ ' + name);
  else { bad++; console.log('  ✗ ' + name + (extra !== undefined ? ' — ' + JSON.stringify(extra) : '')); }
}

const html = await (await fetch(base + '/')).text();
const title = (html.match(/<title>([^<]+)<\/title>/) || [])[1] || '';
const js = (html.match(/assets\/[^"']+\.js/) || [])[0] || '';
const css = (html.match(/assets\/[^"']+\.css/) || [])[0] || '';
ok('首页标题为 语景 LingoScene', /语景 LingoScene/.test(title), title);
const jsRes = js ? await fetch(base + '/' + js) : null;
const cssRes = css ? await fetch(base + '/' + css) : null;
ok('JS/CSS 资源可访问（200）', Boolean(jsRes && jsRes.status === 200 && cssRes && cssRes.status === 200), { js, css });

const st = await (await fetch(base + '/api/state')).json();
const sc = await (await fetch(base + '/api/scenarios')).json();
ok('GET /api/state 带 scenarios 与 activeScenario', Array.isArray(st.scenarios) && st.scenarios.length >= 3 && typeof st.activeScenario === 'string', { active: st.activeScenario });
const builtinIds = (sc.scenarios || []).filter((s) => s.source === 'builtin').map((s) => s.id).join(',');
ok('内置场景 vegas,office,cafe 都在', builtinIds === 'vegas,office,cafe', builtinIds);
const vegas = await (await fetch(base + '/api/days')).json();
const off = await (await fetch(base + '/api/days?scenario=office')).json();
const cafe = await (await fetch(base + '/api/days?scenario=cafe')).json();
ok('vegas 7 天 / office 4 天 / cafe 4 天', vegas.days && vegas.days.length === 7 && off.days && off.days.length === 4 && cafe.days && cafe.days.length === 4, { vegas: vegas.days && vegas.days.length, office: off.days && off.days.length, cafe: cafe.days && cafe.days.length });
ok('office 第一天为入职欢迎信', off.days && off.days[0] && off.days[0].title === '入职欢迎信', off.days && off.days[0]);
ok('cafe 第一天为咖啡店点单', cafe.days && cafe.days[0] && cafe.days[0].title === '咖啡店点单', cafe.days && cafe.days[0]);
ok('正式数据已迁移到 state.version >= 2', Number(st.state.version) >= 2, st.state.version);

console.log('\n' + (bad ? 'LIVE CHECK FAILED' : 'LIVE CHECK PASSED'));
if (bad) process.exit(1);

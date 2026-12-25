/* 6.10 辖域与变元：三层页面的交互。数学全部来自 scope_math.js。 */
(function () {
  'use strict';
  const M = window.ScopeMath, level = window.SCOPE_LEVEL, $ = id => document.getElementById(id);
  const el = (tag, attrs, ...children) => { const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) { if (k === 'on') n.addEventListener('click', v); else if (v !== null && v !== undefined) n.setAttribute(k, v); }
    n.append(...children.filter(c => c !== null && c !== undefined)); return n; };
  const fill = (id, ...children) => $(id).replaceChildren(...children.filter(c => c !== null && c !== undefined && c !== false));
  const text = (...parts) => el('p', { class: 'sb-text' }, ...parts), code = s => el('code', {}, s);
  const FORMULAS = {
    basic: ['∀xP(x)→Q(x)', '∀x(P(x)→Q(x))', '∃xR(x,y)', '∀x(P(x)→∃yR(x,y))', '∀x(P(x)∨∃yR(x,y))→Q(x)', '∀xP(x)∧∃xQ(x)', '∃y(R(x,y)∧∀xP(x))'],
    standard: ['∀x(P(x)→∃yR(x,y))', '∀xP(x)→Q(x)', '∃yR(x,y)', '∀x(P(x)→R(x,y))', '∀xP(x)∧∃xQ(x)'],
    extend: ['∀x(P(x)→R(x,y))', '∀x(P(x)→∃yR(x,y))', '∃yR(x,y)∧P(z)', '∀xP(x)∧Q(x)', '∀x(P(x)∧∃xQ(x))'],
  }[level];
  let formula = FORMULAS[0], marks = {}, checked = false, action = 'rename', target = null, name = null, params = new Set(), world = {};
  const NAMES = { P: '出席', Q: '发言', R: '认识' };

  function picker() {
    fill('controls', el('div', { class: 'control-group' }, el('label', { for: 'sbPick' }, '选择公式'),
      (() => { const s = el('select', { id: 'sbPick' }, ...FORMULAS.map(f => el('option', { value: f }, f))); s.value = formula;
        s.addEventListener('change', () => { formula = s.value; reset(); }); return s; })()));
    const rows = [['约束出现', '落在同名量词的辖域里'], ['自由出现', '没有同名量词管它'], ['闭式', '没有任何自由出现的公式']];
    fill('legendPanel', el('div', { class: 'legend-title' }, '判断依据'), el('div', { class: 'legend-grid' },
      ...rows.map(([a, b]) => el('div', { class: 'legend-item' }, el('span', { class: 'sym' }, a), el('span', { class: 'desc' }, b)))));
  }
  function reset() { marks = {}; checked = false; target = null; name = null; params = new Set(); world = {}; draw(); }

  function scopeList(a) {
    return el('ul', { class: 'sb-scopes' }, ...a.quantifiers.map(q => el('li', {}, code(q.symbol + q.variable), ' 的辖域是 ',
      code(a.tokens.slice(q.from, q.to).join('')), q.binds ? '，约束了 ' + q.binds + ' 处 ' + q.variable + '。' : '，其中没有受它约束的 ' + q.variable + '。')));
  }

  function drawBasic() {
    const a = M.analyse(formula), byAt = new Map(a.occurrences.map(o => [o.at, o])), count = a.occurrences.length;
    fill('stage1', el('div', { class: 'sb-formula', role: 'group', 'aria-label': '公式 ' + formula + '，逐处标注变元' }, ...a.tokens.map((t, i) => {
      const o = byAt.get(i); if (!o) return el('span', {}, t);
      const mark = marks[i], wrong = checked && mark !== (o.free ? 'free' : 'bound'), nth = a.occurrences.indexOf(o) + 1;
      return el('button', { type: 'button', class: 'occ ' + (mark || '') + (wrong ? ' wrong' : ''),
        'aria-label': '第 ' + nth + ' 处，变元 ' + t + '，' + (mark === 'free' ? '自由' : mark === 'bound' ? '约束' : '未标注') + (wrong ? '，需要再想' : ''),
        on: () => { marks[i] = mark === 'bound' ? 'free' : 'bound'; checked = false; draw(i); }, 'data-at': i }, t,
        el('small', {}, mark === 'free' ? '自由' : mark === 'bound' ? '约束' : '点我'));
    })));
    const done = Object.keys(marks).length === count;
    fill('stage2', el('div', { class: 'sb-row' }, el('button', { type: 'button', class: 'sb-btn main', on: () => { checked = true; draw(); $('stage3').focus(); } }, '检查标注'),
      el('button', { type: 'button', class: 'sb-btn', on: reset }, '重新标注')), text('已标 ' + Object.keys(marks).length + ' / ' + count + ' 处。再点一次可以在“约束”和“自由”之间切换。'));
    if (!checked) return fill('stage3', text('标完之后点“检查标注”，这里会说明每一处的理由。'));
    if (!done) return fill('stage3', text('还有 ' + (count - Object.keys(marks).length) + ' 处没有标。每一处都要单独判断，同一个字母也可能有两种身份。'));
    const bad = a.occurrences.filter(o => marks[o.at] !== (o.free ? 'free' : 'bound'));
    const why = o => { const same = a.quantifiers.find(q => q.variable === o.variable), q = a.quantifiers[o.boundBy];
      return '第 ' + (a.occurrences.indexOf(o) + 1) + ' 处的 ' + o.variable + (o.free ? (same ? ' 在 ' + same.symbol + same.variable + ' 的辖域之外，是自由出现。' : ' 没有同名的量词，是自由出现。')
        : ' 在 ' + q.symbol + q.variable + ' 的辖域里，是约束出现。'); };
    fill('stage3', text(bad.length ? '有 ' + bad.length + ' 处要再想。' : '全部正确。' + (a.closed ? '这个公式没有自由出现，是闭式。' : '自由出现的变元有 ' + a.free.join('、') + '，所以它不是闭式。')),
      ...(bad.length ? bad : a.occurrences).map(o => text(why(o))), bad.length ? null : scopeList(a));
  }

  function worldText(w, one, two, safe) {
    const rel = Object.entries(w.relations).map(([k, cells]) => { const yes = Object.keys(cells).filter(c => cells[c]);
      return k + ' 成立的有 ' + (yes.length ? yes.map(c => c.includes(',') ? '（' + c.replace(',', '，') + '）' : c).join('、') : '无'); });
    const env = Object.entries(w.env).map(([k, v]) => k + ' 取 ' + v);
    return [text('看一个只有甲、乙两个个体的小世界：' + rel.concat(env).join('；') + '。'),
      text('这时 ', code(one), ' 为' + (w.values[0] ? '真' : '假') + '，', code(two), ' 为' + (w.values[1] ? '真' : '假') + '。' + (safe ? '硬代入得到的不是该有的结果。' : '意思已经变了。'))];
  }

  function drawStandard() {
    const a = M.analyse(formula), choices = action === 'rename' ? a.quantifiers.map(q => [q.index, q.symbol + q.variable + '（第 ' + (q.index + 1) + ' 个量词）']) : a.free.map(v => [v, '自由变元 ' + v]);
    if (target === null || !choices.some(c => c[0] === target)) target = choices.length ? choices[0][0] : null;
    const button = (label, on, pressed) => el('button', { type: 'button', class: 'sb-btn', 'aria-pressed': String(pressed), on }, label);
    fill('stage1', el('div', { class: 'sb-formula' }, formula), scopeList(a));
    fill('stage2', el('div', { class: 'sb-row', role: 'group', 'aria-label': '选择操作' },
        button('约束变元换名', () => { action = 'rename'; target = null; name = null; draw(); }, action === 'rename'), button('自由变元代入', () => { action = 'substitute'; target = null; name = null; draw(); }, action === 'substitute')),
      choices.length ? el('div', { class: 'sb-row', role: 'group', 'aria-label': '选择对象' }, ...choices.map(([id, label]) => button(label, () => { target = id; name = null; draw(); }, id === target))) : text('这个公式是闭式，没有自由变元可以代入。换一个公式试试。'),
      choices.length ? el('div', { class: 'sb-row', role: 'group', 'aria-label': '换成' }, el('span', {}, '换成'), ...['x', 'y', 'z', 'w'].filter(v => v !== (action === 'rename' ? a.quantifiers[target].variable : target)).map(v => button(v, () => { name = v; draw(); }, v === name))) : null);
    if (target === null || name === null) return fill('stage3', text('选好对象和新名字，这里会判断能不能这样改。'));
    const r = action === 'rename' ? M.rename(formula, target, name) : M.substitute(formula, target, name);
    if (r.ok) return fill('stage3', text('可以。改后是 ', code(r.formula), '，共改动 ' + r.changed + ' 处' + (action === 'rename' ? '，量词后的变元也一起改。' : '。只改自由出现，受量词约束的同名变元不动。')),
      text(action === 'rename' ? '新名字没有在这个量词的辖域里出现过，所以每一处仍由原来的量词约束。' : '代入的 ' + name + ' 没有落进 ' + name + ' 的量词辖域，仍然自由。'));
    // 换名与原式比较；代入与“先换名再代入”的正确结果比较，因为合法的代入本来就可以和原式不同。
    const safe = action === 'rename' ? null : M.substituteSafely(formula, target, name), right = safe ? safe.formula : formula, w = M.distinguish(right, r.naive);
    fill('stage3', text(action === 'rename' ? '不能换成 ' + name + '。这个量词的辖域里已经有 ' + name + '，硬换会让两个不同的变元变成同一个。' : '不能直接代入。' + target + ' 的位置在 ' + r.capturedBy + ' 的辖域里，代入后 ' + name + ' 会被它约束住。'),
      text('硬改的结果是 ', code(r.naive), '。'), safe ? text('正确的做法是先换名，得到 ', code(safe.before), '，再代入，得到 ', code(safe.formula), '。') : null, ...(w ? worldText(w, right, r.naive, safe) : [text('在两个个体的小世界里没有找到真假不同的例子，但这一步仍不符合换名规则。')]),
      action === 'rename' ? text('换一个辖域里没有出现过的名字即可。') : null);
  }

  function drawExtend() {
    const a = M.analyse(formula), all = [...new Set(a.occurrences.map(o => o.variable))].sort(), sig = M.signature(a.tree), D = ['甲', '乙', '丙'];
    fill('stage1', el('div', { class: 'sb-formula' }, formula), text('把它写成程序时，哪些变元要作为函数的参数传进来？'),
      el('div', { class: 'sb-row', role: 'group', 'aria-label': '选择参数' }, ...all.map(v => el('button', { type: 'button', class: 'sb-btn', 'aria-pressed': String(params.has(v)),
        on: () => { if (params.has(v)) params.delete(v); else params.add(v); checked = false; draw(); } }, v)),
        el('button', { type: 'button', class: 'sb-btn main', on: () => { checked = true; draw(); } }, '核对参数')));
    const right = params.size === a.free.length && a.free.every(v => params.has(v));
    if (!checked) { fill('stage2', text('先作出选择。不需要参数时，直接点“核对参数”。')); return fill('stage3', text('核对正确后，可以在小世界里运行它。')); }
    if (!right) { const extra = [...params].filter(v => !a.free.includes(v)), miss = a.free.filter(v => !params.has(v));
      fill('stage2', text((extra.length ? extra.join('、') + ' 由量词给出取值，相当于循环变量，不用传入。' : '') + (miss.length ? miss.join('、') + ' 有自由出现，没有谁给它取值，必须传入。' : ''))); return fill('stage3', text('改好参数再核对。')); }
    fill('stage2', el('pre', { class: 'sb-code', tabindex: '0', 'aria-label': '对应的 Python 函数' }, M.toPython(formula)),
      text(a.free.length ? '自由变元 ' + a.free.join('、') + ' 成了参数，受约束的变元成了 for 后面的循环变量。' : '公式是闭式，函数不需要参数，给定小世界后只有一个答案。'),
      a.quantifiers.some((q, i) => a.quantifiers.some((p, j) => j < i && p.variable === q.variable && q.at > p.from && q.at < p.to)) ? text('内层的同名变元遮住了外层的，和程序里内层循环变量遮住外层变量一样。') : null);
    const cell = (k, key) => el('td', {}, el('button', { type: 'button', class: 'sb-btn', 'aria-pressed': String(!!(world[k] || {})[key]), 'aria-label': k + '（' + key + '）' + ((world[k] || {})[key] ? '为真' : '为假'),
      on: () => { world[k] = world[k] || {}; world[k][key] = !world[k][key]; draw(); } }, (world[k] || {})[key] ? '真' : '假'));
    for (const k of Object.keys(sig)) world[k] = world[k] || {};
    const tables = Object.keys(sig).sort().map(k => el('table', { class: 'sb-world' }, el('caption', {}, k + (sig[k] === 1 ? '（x）：x ' + NAMES[k] : '（x，y）：x ' + NAMES[k] + ' y')),
      el('tbody', {}, ...(sig[k] === 1 ? [el('tr', {}, ...D.map(d => el('th', { scope: 'col' }, d))), el('tr', {}, ...D.map(d => cell(k, d)))]
        : [el('tr', {}, el('td', {}, ''), ...D.map(d => el('th', { scope: 'col' }, d))), ...D.map(r => el('tr', {}, el('th', { scope: 'row' }, r), ...D.map(c => cell(k, r + ',' + c))))]))));
    const runs = a.free.reduce((rows, v) => rows.flatMap(e => D.map(d => Object.assign({}, e, { [v]: d }))), [{}]);
    const results = runs.map(env => (a.free.length ? 'F(' + a.free.map(v => env[v]).join('，') + ')' : 'F()') + ' 为' + (M.evaluate(a.tree, D, world, env) ? '真' : '假'));
    fill('stage3', el('div', { class: 'sb-row' }, ...tables), text('运行结果：' + results.join('；') + '。'));
  }

  function draw(focusAt) {
    ({ basic: drawBasic, standard: drawStandard, extend: drawExtend })[level]();
    if (focusAt !== undefined) { const b = document.querySelector('[data-at="' + focusAt + '"]'); if (b) b.focus(); }
  }
  picker(); draw();
})();

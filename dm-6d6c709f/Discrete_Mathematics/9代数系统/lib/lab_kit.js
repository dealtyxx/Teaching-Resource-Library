/* 判断型小实验的公共界面：选条件 → 作出判断 → 核对 → 看到理由。数学全部来自 algebra_math.js。
   每个实验写成 { controls, view(s, K), ask(s), judge(s, a), reveal(s, a, K) }，judge 只返回文字，可在 Node 中检查。 */
(function (root) {
  'use strict';
  const el = (tag, attrs, ...kids) => { const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) if (k === 'on') n.addEventListener('click', v); else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v === true ? '' : v);
    n.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false)); return n; };
  const text = (...parts) => el('p', { class: 'lab-text' }, ...parts);
  /** 运算表：mark(a, b) 返回要强调的格子的说明文字，没有则返回空。 */
  function cayley(els, op, options) {
    const o = Object.assign({ symbol: '∗', label: x => String(x), mark: () => '', note: () => '' }, options);
    const cell = (a, b) => { const m = o.mark(a, b), x = op(a, b); return el('td', { class: m ? 'hot' : null, title: m || null }, o.label(x), o.note(x) ? el('small', {}, o.note(x)) : null); };
    return el('div', { class: 'lab-scroll', tabindex: '0', role: 'region', 'aria-label': o.caption || '运算表' }, el('table', { class: 'lab-table' },
      o.caption ? el('caption', {}, o.caption) : null,
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, o.symbol), els.map(b => el('th', { scope: 'col' }, o.label(b))))),
      el('tbody', {}, els.map(a => el('tr', {}, el('th', { scope: 'row' }, o.label(a)), els.map(b => cell(a, b)))))));
  }
  const rows = (head, body, caption) => el('div', { class: 'lab-scroll', tabindex: '0', role: 'region', 'aria-label': caption }, el('table', { class: 'lab-table' }, el('caption', {}, caption),
    el('thead', {}, el('tr', {}, head.map(h => el('th', { scope: 'col' }, h)))), el('tbody', {}, body.map(r => el('tr', { class: r.hot ? 'hot' : null }, (r.cells || r).map((c, i) => el(i ? 'td' : 'th', i ? {} : { scope: 'row' }, c)))))));
  /** 方块纹样；changed 中的格子加粗框并在朗读文字里说明。 */
  const SYMBOL = { '·': '空', '●': '圆', '◆': '菱', '■': '方' };
  const pattern = (lines, caption, changed) => el('figure', { class: 'lab-pattern' }, el('div', { class: 'lab-cells', style: '--n:' + lines.length, role: 'img',
    'aria-label': caption + '：' + lines.map((r, i) => '第 ' + (i + 1) + ' 行 ' + [...r].map(x => SYMBOL[x] || x).join('、')).join('；') },
  lines.flatMap((r, i) => [...r].map((x, j) => el('span', { class: (x === '·' ? 'blank' : 'mark') + (changed && changed.has(i + ',' + j) ? ' changed' : '') }, x === '·' ? '' : x)))), el('figcaption', {}, caption));
  const K = { el, text, cayley, rows, pattern };

  /** 没有 host 时用页面外壳里现成的位置；有 host 时在其中自建控件、题目和结果。 */
  function places(host) {
    const $ = id => document.getElementById(id);
    if (!host) return { controls: $('controls'), board: $('vizArea'), card: document.querySelector('.result-card'), formula: $('formulaText'), verdict: $('resultValue'), extra: $('resultExtra') };
    const p = { controls: el('div', { class: 'lab-controls' }), board: el('div', {}), formula: el('div', {}), verdict: el('div', {}), extra: el('div', {}) };
    p.card = el('div', { class: 'lab-card' }, p.formula, p.verdict, p.extra); host.classList.add('lab-host'); host.append(p.controls, p.board, p.card); return p;
  }
  let serial = 0;
  function mount(lab, host) {
    const at = places(host), s = {}, answers = {}, own = 'lab' + (++serial) + '-';
    const view = el('div', { class: 'lab-view' }), ask = el('div', { class: 'lab-ask' }), more = el('div', { class: 'lab-more' });
    const check = el('button', { type: 'button', class: 'lab-btn main', on: judge }, '核对'), again = el('button', { type: 'button', class: 'lab-btn', on: () => { clear(); drawAsk(); } }, '重新选择');
    const { formula, verdict, extra } = at; formula.classList.add('lab-formula'); verdict.classList.add('lab-verdict'); extra.classList.add('lab-extra');
    at.board.classList.add('lab-board'); at.board.replaceChildren(view, ask, el('div', { class: 'lab-row' }, check, again), more);
    at.card.setAttribute('role', 'status');

    at.controls.classList.add('lab-controls'); at.controls.replaceChildren(...(lab.controls || []).map(c => {
      s[c.id] = c.value;
      const out = el('small', {}, c.options ? (c.hint || '') : String(c.value)), id = own + c.id;
      const input = c.options ? el('select', { id }, c.options.map(([v, t]) => el('option', { value: v }, t))) : el('input', { id, type: 'range', min: c.min, max: c.max, step: 1 });
      input.value = c.value;
      input.addEventListener(c.options ? 'change' : 'input', () => { s[c.id] = c.options ? input.value : +input.value; if (!c.options) out.textContent = input.value; clear(); draw(); });
      return el('div', { class: 'control-group lab-control' }, el('label', { for: id }, el('span', {}, c.label), out), input);
    }));

    function clear() { for (const k of Object.keys(answers)) delete answers[k]; formula.textContent = lab.start || '先作出判断，再点“核对”。'; verdict.textContent = '等待判断'; verdict.classList.remove('good'); extra.replaceChildren(text('核对以后，这里说明理由。')); more.replaceChildren(); }
    function drawAsk() {
      ask.replaceChildren(...lab.ask(s).map(q => {
        if (q.multi) answers[q.id] = [];
        const buttons = q.options.map(([v, t]) => el('button', { type: 'button', class: 'lab-btn', 'aria-pressed': 'false', on: () => {
          if (q.multi) { const at = answers[q.id].indexOf(v); if (at < 0) answers[q.id].push(v); else answers[q.id].splice(at, 1); } else answers[q.id] = v;
          buttons.forEach((b, i) => { const w = q.options[i][0]; b.setAttribute('aria-pressed', String(q.multi ? answers[q.id].includes(w) : answers[q.id] === w)); }); } }, t));
        return el('fieldset', {}, el('legend', {}, q.prompt, q.multi ? el('small', {}, '可以多选') : null), el('div', { class: 'lab-row' }, buttons));
      }));
    }
    function draw() { view.replaceChildren(...[lab.view(s, K)].flat().filter(Boolean)); drawAsk(); }
    function judge() {
      const open = lab.ask(s).find(q => !q.multi && answers[q.id] === undefined);
      if (open) { verdict.textContent = '还没有选'; extra.replaceChildren(text('先回答：' + open.prompt)); return; }
      const r = lab.judge(s, answers);
      formula.textContent = r.formula; verdict.textContent = (r.ok ? '✓ ' : '✗ ') + r.title; verdict.classList.toggle('good', r.ok);
      extra.replaceChildren(...r.notes.map(n => text(n)));
      more.replaceChildren(...(lab.reveal ? [lab.reveal(s, answers, K)].flat().filter(Boolean) : []));
    }
    clear(); draw();
  }
  root.AlgebraLab = { mount, K };
  root.ALGEBRA_LABS = root.ALGEBRA_LABS || {};
  if (typeof document === 'object') document.addEventListener('DOMContentLoaded', () => { const lab = root.ALGEBRA_LABS[root.ALGEBRA_LAB]; if (lab) mount(lab);
    document.querySelectorAll('[data-algebra-lab]').forEach(h => mount(root.ALGEBRA_LABS[h.dataset.algebraLab], h)); });
  if (typeof module === 'object' && module.exports) module.exports = root.AlgebraLab;
})(typeof window === 'object' ? window : globalThis);
